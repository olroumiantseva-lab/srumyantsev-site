import { extractDocxText } from "./docx.ts";
import {
  runDocumentAnalysis,
  runLetterDraft,
  type AnalyzeFile,
  type DocumentFull,
  type DocumentPreview,
  type LetterFull,
  type LetterPreview,
} from "./llm.ts";
import { createCheckoutOrder, type CheckoutEnv } from "./orders.ts";

export interface TelegramEnv extends CheckoutEnv {
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_WEBHOOK_SECRET?: string;
  TELEGRAM_BOT_USERNAME?: string;
}

type TelegramUser = {
  id: number;
  first_name?: string;
  username?: string;
};

type TelegramPhotoSize = {
  file_id: string;
  file_size?: number;
  width?: number;
  height?: number;
};

type TelegramMessage = {
  message_id: number;
  from?: TelegramUser;
  chat: { id: number; type: string };
  text?: string;
  caption?: string;
  photo?: TelegramPhotoSize[];
  document?: { file_id: string; file_name?: string; mime_type?: string; file_size?: number };
  voice?: { file_id: string; mime_type?: string; file_size?: number; duration?: number };
  audio?: { file_id: string; mime_type?: string; file_size?: number; duration?: number };
};

type TelegramCallbackQuery = {
  id: string;
  from: TelegramUser;
  message?: { chat: { id: number }; message_id: number };
  data?: string;
};

export type TelegramUpdate = {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
};

type SubRow = {
  id: string;
  product_id: string;
  telegram_user_id: string | null;
  expires_at: string;
};

type SessionRow = {
  telegram_user_id: string;
  mode: "document" | "letter";
  email: string | null;
  awaiting_state: string | null;
  pending_json: string | null;
  last_run_id: string | null;
  last_update_id: number | null;
};

type PendingCheckout = {
  product_id: string;
  run_id: string | null;
};

export type TelegramOrderDeliverable = {
  id: number;
  product_id: string;
  run_id: string | null;
  entitlement_type: string;
  tg_chat_id?: string | null;
};

const MAX_DOWNLOAD_BYTES = 8 * 1024 * 1024;
const TG_API_BASE = "https://api.telegram.org";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ALLOWED_BOT_PRODUCTS = new Set([
  "doc_explain_299",
  "letter_full_299",
  "letter_upsell_99",
  "tg_bot_299",
  "all_access_999",
]);

function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function tgCall(token: string, method: string, payload: Record<string, unknown>) {
  const res = await fetch(`${TG_API_BASE}/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json().catch(() => ({ ok: false }));
}

function splitTelegramText(text: string, maxLen = 3800): string[] {
  if (text.length <= maxLen) return [text];
  const chunks: string[] = [];
  let rest = text;
  while (rest.length > maxLen) {
    let splitAt = rest.lastIndexOf("\n\n", maxLen);
    if (splitAt < maxLen * 0.4) splitAt = rest.lastIndexOf("\n", maxLen);
    if (splitAt < maxLen * 0.4) splitAt = maxLen;
    chunks.push(rest.slice(0, splitAt).trim());
    rest = rest.slice(splitAt).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

async function sendHtml(
  token: string,
  chatId: number,
  html: string,
  replyMarkup?: Record<string, unknown>,
) {
  const parts = splitTelegramText(html);
  for (let i = 0; i < parts.length; i++) {
    const isLast = i === parts.length - 1;
    await tgCall(token, "sendMessage", {
      chat_id: chatId,
      text: parts[i],
      parse_mode: "HTML",
      disable_web_page_preview: true,
      ...(isLast && replyMarkup ? { reply_markup: replyMarkup } : {}),
    });
  }
}

async function downloadTelegramFile(
  token: string,
  fileId: string,
): Promise<{ buffer: ArrayBuffer; filePath: string }> {
  const info = (await tgCall(token, "getFile", { file_id: fileId })) as {
    ok?: boolean;
    result?: { file_path?: string; file_size?: number };
  };
  const filePath = info.result?.file_path || "";
  if (!info.ok || !filePath) throw new Error("TG_GET_FILE_FAILED");
  if ((info.result?.file_size ?? 0) > MAX_DOWNLOAD_BYTES) {
    throw new Error("FILE_TOO_LARGE");
  }
  const fileRes = await fetch(`${TG_API_BASE}/file/bot${token}/${filePath}`);
  if (!fileRes.ok) throw new Error("TG_FILE_DOWNLOAD_FAILED");
  const buffer = await fileRes.arrayBuffer();
  if (buffer.byteLength > MAX_DOWNLOAD_BYTES) throw new Error("FILE_TOO_LARGE");
  return { buffer, filePath };
}

async function transcribeVoice(
  apiKey: string,
  buffer: ArrayBuffer,
  fileName: string,
  mimeType: string,
): Promise<string> {
  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mimeType || "audio/ogg" }), fileName || "voice.ogg");
  form.append("model", "whisper-1");
  form.append("language", "ru");

  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });
  if (!res.ok) throw new Error(`OPENAI_AUDIO_${res.status}`);
  const data = (await res.json()) as { text?: string };
  return (data.text || "").trim();
}

function mainMenuKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: "Разобрать документ", callback_data: "mode:document" },
        { text: "Написать письмо", callback_data: "mode:letter" },
      ],
      [
        { text: "Ввести код доступа", callback_data: "action:enter_code" },
        { text: "Тарифы (99 / 399 / 999 ₽)", callback_data: "action:plans" },
      ],
    ],
  };
}

function plansKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "Безлимит в боте на 30 дней — 399 ₽", callback_data: "pay:tg_bot_299" }],
      [{ text: "Абонемент «Всё включено» — 999 ₽", callback_data: "pay:all_access_999" }],
      [{ text: "У меня уже есть код", callback_data: "action:enter_code" }],
    ],
  };
}

function previewPaywallKeyboard(kind: "document" | "letter") {
  const singleProduct = kind === "letter" ? "letter_full_299" : "doc_explain_299";
  const singleLabel =
    kind === "letter" ? "Открыть полное письмо — 99 ₽" : "Открыть полный разбор — 99 ₽";
  return {
    inline_keyboard: [
      [{ text: singleLabel, callback_data: `pay:${singleProduct}` }],
      [{ text: "Безлимит в боте на 30 дней — 399 ₽", callback_data: "pay:tg_bot_299" }],
      [{ text: "Абонемент «Всё включено» — 999 ₽", callback_data: "pay:all_access_999" }],
      [{ text: "У меня уже есть код", callback_data: "action:enter_code" }],
    ],
  };
}

function upsellPaywallKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "Подготовить ответное письмо — 99 ₽", callback_data: "pay:letter_upsell_99" }],
      [{ text: "Безлимит в боте на 30 дней — 399 ₽", callback_data: "pay:tg_bot_299" }],
      [{ text: "Абонемент «Всё включено» — 999 ₽", callback_data: "pay:all_access_999" }],
      [{ text: "У меня уже есть код", callback_data: "action:enter_code" }],
    ],
  };
}

function docResultKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "Написать ответное письмо по документу", callback_data: "action:upsell_letter" }],
      [{ text: "Переключиться на новое письмо", callback_data: "mode:letter" }],
    ],
  };
}

function productLabel(productId: string): { title: string; priceRub: number } {
  switch (productId) {
    case "doc_explain_299":
      return { title: "Полный разбор документа", priceRub: 99 };
    case "letter_full_299":
      return { title: "Полный текст письма", priceRub: 99 };
    case "letter_upsell_99":
      return { title: "Ответное письмо по документу", priceRub: 99 };
    case "tg_bot_299":
      return { title: "Помощник в Telegram на 30 дней", priceRub: 399 };
    case "all_access_999":
      return { title: "Абонемент «Всё включено» на 30 дней", priceRub: 999 };
    default:
      return { title: "Оплата сервиса", priceRub: 99 };
  }
}

async function getActiveSubscription(env: TelegramEnv, tgUserId: string): Promise<SubRow | null> {
  return env.DB.prepare(
    `SELECT id, product_id, telegram_user_id, expires_at
     FROM subscriptions
     WHERE telegram_user_id = ?
       AND product_id IN ('tg_bot_299', 'all_access_999')
       AND status = 'active'
       AND expires_at > datetime('now')
     ORDER BY expires_at DESC
     LIMIT 1`,
  )
    .bind(tgUserId)
    .first<SubRow>();
}

async function hasUsedTrial(env: TelegramEnv, tgUserId: string): Promise<boolean> {
  const row = await env.DB.prepare("SELECT telegram_user_id FROM telegram_trials WHERE telegram_user_id = ? LIMIT 1")
    .bind(tgUserId)
    .first<{ telegram_user_id: string }>();
  return Boolean(row);
}

async function getOrInitSession(env: TelegramEnv, tgUserId: string): Promise<SessionRow | null> {
  await env.DB.prepare(
    `INSERT OR IGNORE INTO telegram_sessions (telegram_user_id, mode) VALUES (?, 'document')`,
  )
    .bind(tgUserId)
    .run();
  return env.DB.prepare(
    "SELECT telegram_user_id, mode, email, awaiting_state, pending_json, last_run_id, last_update_id FROM telegram_sessions WHERE telegram_user_id = ?",
  )
    .bind(tgUserId)
    .first<SessionRow>();
}

async function clearPendingState(env: TelegramEnv, tgUserId: string): Promise<void> {
  await env.DB.prepare(
    "UPDATE telegram_sessions SET awaiting_state = NULL, pending_json = NULL, updated_at = datetime('now') WHERE telegram_user_id = ?",
  )
    .bind(tgUserId)
    .run();
}

async function bindAccessCode(
  env: TelegramEnv,
  tgUserId: string,
  code: string,
): Promise<{ ok: boolean; message: string }> {
  const sub = await env.DB.prepare(
    `SELECT id, product_id, telegram_user_id, expires_at
     FROM subscriptions
     WHERE access_code = ?
       AND status = 'active'
       AND expires_at > datetime('now')
     LIMIT 1`,
  )
    .bind(code)
    .first<SubRow>();

  if (!sub) {
    return {
      ok: false,
      message: "Код не найден или срок его действия закончился. Проверьте 6 цифр или оформите доступ прямо здесь по кнопке ниже.",
    };
  }

  if (sub.product_id !== "tg_bot_299" && sub.product_id !== "all_access_999") {
    return {
      ok: false,
      message: "Этот код не подходит для Telegram-бота.",
    };
  }

  if (sub.telegram_user_id && sub.telegram_user_id !== tgUserId) {
    return {
      ok: false,
      message: "Этот код уже привязан к другому аккаунту Telegram. Один код действует для одного пользователя.",
    };
  }

  if (!sub.telegram_user_id) {
    await env.DB.prepare("UPDATE subscriptions SET telegram_user_id = ? WHERE id = ?")
      .bind(tgUserId, sub.id)
      .run();
  }

  const until = String(sub.expires_at || "").slice(0, 10);
  const label = sub.product_id === "all_access_999" ? "Абонемент «Всё включено»" : "Доступ к помощнику в Telegram";
  return {
    ok: true,
    message: `${label} активирован до ${until}.\n\nПришлите фото, PDF, Word (.docx), текст или голосовое сообщение — сразу разберу.`,
  };
}

function formatList(title: string, items?: string[]): string {
  if (!items || !items.length) return "";
  return `\n\n<b>${escapeHtml(title)}</b>\n` + items.map((item) => `• ${escapeHtml(item)}`).join("\n");
}

function formatDocMessage(doc: DocumentFull): string {
  return (
    `<b>${escapeHtml(doc.title || "Разбор документа")}</b>\n\n` +
    `${escapeHtml(doc.summary || "")}` +
    formatList("Главное простыми словами", doc.plain_points) +
    formatList("Сроки", doc.deadlines) +
    formatList("Суммы", doc.amounts) +
    formatList("Риски и спорные места", doc.risks) +
    formatList("Что делать дальше", doc.next_steps) +
    formatList("Что перепроверить", doc.uncertainties)
  );
}

function formatDocPreviewMessage(preview: DocumentPreview): string {
  const details: string[] = [];
  if (preview.amounts_count > 0) details.push(`сумм: ${preview.amounts_count}`);
  if (preview.deadlines_count > 0) details.push(`сроков: ${preview.deadlines_count}`);
  if (preview.risks_count > 0) details.push(`рисков: ${preview.risks_count}`);
  if (preview.actions_count > 0) details.push(`шагов: ${preview.actions_count}`);
  const countsLine = details.length ? `\n\nВ полном разборе найдено: ${details.join(", ")}.` : "";
  return (
    `<b>Предпросмотр: ${escapeHtml(preview.title || "Разбор документа")}</b>\n\n` +
    `${escapeHtml(preview.summary || "")}${countsLine}\n\n` +
    `Бесплатная задача уже использована. Откройте полный разбор за 99 ₽ или подключите безлимит — результат придёт прямо сюда в чат сразу после оплаты.`
  );
}

function formatLetterMessage(letter: LetterFull): string {
  return (
    `<b>Тема: ${escapeHtml(letter.subject || "Проект обращения")}</b>\n\n` +
    `${escapeHtml(letter.body || "")}` +
    formatList("Что стоит вписать перед отправкой", letter.missing_info) +
    formatList("Что приложить", letter.attachments) +
    formatList("Проверить перед отправкой", letter.checks_before_send) +
    formatList("Как отправить и зафиксировать", letter.sending_steps)
  );
}

function formatLetterPreviewMessage(preview: LetterPreview): string {
  return (
    `<b>Предпросмотр письма: ${escapeHtml(preview.subject || "Проект обращения")}</b>\n\n` +
    `${escapeHtml(preview.opening || "")}` +
    formatList("Основные пункты в полном тексте", preview.key_points) +
    `\n\nБесплатная задача уже использована. Откройте полный текст письма за 99 ₽ или подключите безлимит — готовое письмо придёт прямо сюда в чат сразу после оплаты.`
  );
}

async function sendPaymentLink(
  env: TelegramEnv,
  token: string,
  chatId: number,
  email: string,
  productId: string,
  runId: string | null,
): Promise<void> {
  const checkout = await createCheckoutOrder(env, {
    email,
    productId,
    runId,
    tgChatId: String(chatId),
  });

  if (!checkout.ok) {
    await sendHtml(token, chatId, escapeHtml(checkout.message));
    return;
  }

  const info = productLabel(productId);
  const priceRub = Math.round(checkout.amount_kopecks / 100);
  await sendHtml(
    token,
    chatId,
    `<b>${escapeHtml(info.title)} — ${priceRub} ₽</b>\n\n` +
      `Чек придёт на <code>${escapeHtml(email)}</code>.\n` +
      `Нажмите кнопку ниже для оплаты через Robokassa — сразу после подтверждения результат придёт прямо сюда в чат.`,
    {
      inline_keyboard: [
        [{ text: `Оплатить ${priceRub} ₽`, url: checkout.payment_url }],
        [{ text: "Изменить почту для чека", callback_data: "action:change_email" }],
      ],
    },
  );
}

async function unlockPreviewRunInChat(
  env: TelegramEnv,
  token: string,
  chatId: number,
  runId: string,
): Promise<boolean> {
  const run = await env.DB.prepare(
    "SELECT id, kind, full_json, status FROM runs WHERE id = ?",
  )
    .bind(runId)
    .first<{ id: string; kind: "document" | "letter"; full_json: string; status: string }>();

  if (!run || run.status !== "preview") return false;

  await env.DB.prepare("UPDATE runs SET status = 'paid', paid_at = datetime('now') WHERE id = ?")
    .bind(run.id)
    .run();

  if (run.kind === "letter") {
    await sendHtml(token, chatId, formatLetterMessage(JSON.parse(run.full_json) as LetterFull), mainMenuKeyboard());
  } else {
    await sendHtml(token, chatId, formatDocMessage(JSON.parse(run.full_json) as DocumentFull), docResultKeyboard());
  }
  return true;
}

export async function deliverTelegramOrder(
  env: TelegramEnv,
  order: TelegramOrderDeliverable,
  accessCode: string | null,
): Promise<void> {
  const token = env.TELEGRAM_BOT_TOKEN?.trim() || "";
  const rawChatId = String(order.tg_chat_id || "").trim();
  if (!token || !rawChatId || !/^-?\d+$/.test(rawChatId)) return;

  const chatId = Number(rawChatId);
  const tgUserId = rawChatId;

  if (order.entitlement_type === "run_unlock" && order.run_id) {
    const run = await env.DB.prepare("SELECT id, kind, full_json FROM runs WHERE id = ?")
      .bind(order.run_id)
      .first<{ id: string; kind: "document" | "letter"; full_json: string }>();
    if (!run) return;

    if (run.kind === "letter") {
      await sendHtml(
        token,
        chatId,
        `Оплата получена!\n\n${formatLetterMessage(JSON.parse(run.full_json) as LetterFull)}`,
        mainMenuKeyboard(),
      );
    } else {
      await sendHtml(
        token,
        chatId,
        `Оплата получена!\n\n${formatDocMessage(JSON.parse(run.full_json) as DocumentFull)}`,
        docResultKeyboard(),
      );
    }
    return;
  }

  if (order.entitlement_type === "upsell_letter" && order.run_id) {
    const run = await env.DB.prepare(
      "SELECT id, source_text, full_json, upsell_letter_json FROM runs WHERE id = ?",
    )
      .bind(order.run_id)
      .first<{ id: string; source_text: string | null; full_json: string; upsell_letter_json: string | null }>();
    if (!run) return;

    let letter: LetterFull;
    if (run.upsell_letter_json) {
      letter = JSON.parse(run.upsell_letter_json) as LetterFull;
    } else {
      const apiKey = env.OPENAI_API_KEY?.trim() || "";
      const model = env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";
      if (!apiKey) {
        await sendHtml(token, chatId, "Оплата получена! Нажмите кнопку «Написать ответное письмо по документу» ещё раз через минуту.");
        return;
      }
      await tgCall(token, "sendChatAction", { chat_id: chatId, action: "typing" });
      const drafted = await runLetterDraft(apiKey, model, {
        kind: "letter",
        text: `${run.source_text || ""}\n\nРазбор документа:\n${run.full_json}`,
        images: [],
        userContext: "",
      });
      letter = drafted.full;
      await env.DB.prepare("UPDATE runs SET upsell_letter_json = ? WHERE id = ?")
        .bind(JSON.stringify(letter), run.id)
        .run();
    }

    await sendHtml(token, chatId, `Оплата получена!\n\n${formatLetterMessage(letter)}`, mainMenuKeyboard());
    return;
  }

  if (order.entitlement_type === "subscription") {
    await env.DB.prepare(
      "UPDATE subscriptions SET telegram_user_id = COALESCE(telegram_user_id, ?) WHERE order_id = ?",
    )
      .bind(tgUserId, order.id)
      .run();

    const sub = await env.DB.prepare(
      "SELECT id, product_id, telegram_user_id, expires_at FROM subscriptions WHERE order_id = ? LIMIT 1",
    )
      .bind(order.id)
      .first<SubRow>();

    const until = String(sub?.expires_at || "").slice(0, 10);
    const label =
      order.product_id === "all_access_999"
        ? "Абонемент «Всё включено»"
        : "Доступ к помощнику в Telegram";
    const codeLine = accessCode
      ? `\nВаш 6-значный код доступа: <code>${escapeHtml(accessCode)}</code>` +
        (order.product_id === "all_access_999" ? " (по нему можно входить и на сайте srumyantsev.ru/tools/login/)." : ".")
      : "";

    await sendHtml(
      token,
      chatId,
      `Оплата получена!\n\n<b>${label}</b> активирован${until ? ` до ${escapeHtml(until)}` : ""}.${codeLine}\n\nПрисылайте фото, PDF, Word (.docx), текст или голосовые сообщения — всё открыто без ограничений.`,
      mainMenuKeyboard(),
    );

    const session = await env.DB.prepare(
      "SELECT last_run_id FROM telegram_sessions WHERE telegram_user_id = ?",
    )
      .bind(tgUserId)
      .first<{ last_run_id: string | null }>();

    if (session?.last_run_id) {
      await unlockPreviewRunInChat(env, token, chatId, session.last_run_id);
    }
  }
}

export async function processTelegramUpdate(env: TelegramEnv, update: TelegramUpdate): Promise<void> {
  const token = env.TELEGRAM_BOT_TOKEN?.trim() || "";
  if (!token) return;

  if (update.callback_query) {
    const cq = update.callback_query;
    const tgUserId = String(cq.from.id);
    const chatId = cq.message?.chat.id ?? cq.from.id;
    await tgCall(token, "answerCallbackQuery", { callback_query_id: cq.id });

    const data = cq.data || "";
    const session = await getOrInitSession(env, tgUserId);
    if (session?.last_update_id === update.update_id) return;
    await env.DB.prepare("UPDATE telegram_sessions SET last_update_id = ?, updated_at = datetime('now') WHERE telegram_user_id = ?")
      .bind(update.update_id, tgUserId)
      .run();

    if (data === "mode:document") {
      await env.DB.prepare("UPDATE telegram_sessions SET mode = 'document', awaiting_state = NULL, pending_json = NULL, updated_at = datetime('now') WHERE telegram_user_id = ?")
        .bind(tgUserId)
        .run();
      await sendHtml(token, chatId, "Режим: <b>Разбор документа</b>.\nПришлите фото, PDF, Word (.docx), текст или голосовое сообщение.");
      return;
    }

    if (data === "mode:letter") {
      await env.DB.prepare("UPDATE telegram_sessions SET mode = 'letter', awaiting_state = NULL, pending_json = NULL, updated_at = datetime('now') WHERE telegram_user_id = ?")
        .bind(tgUserId)
        .run();
      await sendHtml(token, chatId, "Режим: <b>Подготовка письма</b>.\nОпишите в одном сообщении или голосом: кому пишем, что случилось и чего хотите добиться (можно добавить фото, PDF или Word).");
      return;
    }

    if (data === "action:enter_code") {
      await clearPendingState(env, tgUserId);
      await sendHtml(token, chatId, "Отправьте сюда 6-значный код доступа ответным сообщением (например, <code>123456</code>).");
      return;
    }

    if (data === "action:plans") {
      await clearPendingState(env, tgUserId);
      await sendHtml(
        token,
        chatId,
        `<b>Тарифы помощника «Дед, помоги»</b>\n\n` +
          `• <b>1-я задача</b> — бесплатно\n` +
          `• <b>Разовый разбор или письмо</b> — 99 ₽ (присылайте документ, покажу предпросмотр и кнопку оплаты)\n` +
          `• <b>Безлимит в Telegram на 30 дней</b> — 399 ₽\n` +
          `• <b>Абонемент «Всё включено» (бот + сайт на 30 дней)</b> — 999 ₽`,
        plansKeyboard(),
      );
      return;
    }

    if (data === "action:change_email") {
      await env.DB.prepare(
        "UPDATE telegram_sessions SET awaiting_state = 'email', updated_at = datetime('now') WHERE telegram_user_id = ?",
      )
        .bind(tgUserId)
        .run();
      await sendHtml(token, chatId, "Напишите новую электронную почту для чека (например, <code>name@mail.ru</code>).");
      return;
    }

    if (data.startsWith("pay:")) {
      const productId = data.slice(4).trim();
      if (!ALLOWED_BOT_PRODUCTS.has(productId)) {
        await sendHtml(token, chatId, "Выбранный тариф не найден.", plansKeyboard());
        return;
      }

      const needsRun =
        productId === "doc_explain_299" ||
        productId === "letter_full_299" ||
        productId === "letter_upsell_99";
      const runId = needsRun ? session?.last_run_id || null : null;

      if (needsRun && !runId) {
        await sendHtml(token, chatId, "Сначала пришлите документ, фото или опишите ситуацию — потом откроем оплату.");
        return;
      }

      const pending: PendingCheckout = { product_id: productId, run_id: runId };
      if (session?.email && EMAIL_PATTERN.test(session.email)) {
        await env.DB.prepare(
          "UPDATE telegram_sessions SET awaiting_state = NULL, pending_json = ?, updated_at = datetime('now') WHERE telegram_user_id = ?",
        )
          .bind(JSON.stringify(pending), tgUserId)
          .run();
        await sendPaymentLink(env, token, chatId, session.email, productId, runId);
        return;
      }

      await env.DB.prepare(
        "UPDATE telegram_sessions SET awaiting_state = 'email', pending_json = ?, updated_at = datetime('now') WHERE telegram_user_id = ?",
      )
        .bind(JSON.stringify(pending), tgUserId)
        .run();
      await sendHtml(
        token,
        chatId,
        "Напишите вашу электронную почту для чека (одним сообщением, например <code>name@mail.ru</code>) — сразу пришлю ссылку на оплату.",
      );
      return;
    }

    if (data === "action:upsell_letter") {
      const runId = session?.last_run_id;
      if (!runId) {
        await sendHtml(token, chatId, "Сначала пришлите документ или фото для разбора.");
        return;
      }
      const run = await env.DB.prepare("SELECT id, source_text, full_json, upsell_paid, upsell_letter_json FROM runs WHERE id = ?")
        .bind(runId)
        .first<{ id: string; source_text: string | null; full_json: string; upsell_paid: number; upsell_letter_json: string | null }>();
      if (!run) {
        await sendHtml(token, chatId, "Не нашёл последний разбор. Пришлите документ заново.");
        return;
      }

      const sub = await getActiveSubscription(env, tgUserId);
      if (!sub && run.upsell_paid !== 1) {
        await sendHtml(
          token,
          chatId,
          "Ответное письмо по этому документу стоит 99 ₽ (или бесплатно с подпиской на 30 дней). Выберите вариант ниже:",
          upsellPaywallKeyboard(),
        );
        return;
      }

      if (run.upsell_letter_json) {
        await sendHtml(token, chatId, formatLetterMessage(JSON.parse(run.upsell_letter_json) as LetterFull));
        return;
      }
      const apiKey = env.OPENAI_API_KEY?.trim() || "";
      const model = env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";
      if (!apiKey) return;
      await tgCall(token, "sendChatAction", { chat_id: chatId, action: "typing" });
      const letter = await runLetterDraft(apiKey, model, {
        kind: "letter",
        text: `${run.source_text || ""}\n\nРазбор документа:\n${run.full_json}`,
        images: [],
        userContext: "",
      });
      await env.DB.prepare("UPDATE runs SET upsell_paid = 1, upsell_letter_json = ? WHERE id = ?")
        .bind(JSON.stringify(letter.full), run.id)
        .run();
      await sendHtml(token, chatId, formatLetterMessage(letter.full));
      return;
    }
    return;
  }

  const msg = update.message;
  if (!msg || !msg.from) return;

  const tgUserId = String(msg.from.id);
  const chatId = msg.chat.id;
  const session = await getOrInitSession(env, tgUserId);
  if (session?.last_update_id === update.update_id) return;
  await env.DB.prepare("UPDATE telegram_sessions SET last_update_id = ?, updated_at = datetime('now') WHERE telegram_user_id = ?")
    .bind(update.update_id, tgUserId)
    .run();

  const text = (msg.text || "").trim();
  const hasAttachment = Boolean((msg.photo && msg.photo.length > 0) || msg.document || msg.voice || msg.audio);

  if (text.startsWith("/start")) {
    await clearPendingState(env, tgUserId);
    const startCode = text.replace(/^\/start\s*/i, "").trim();
    if (/^\d{6}$/.test(startCode)) {
      const bound = await bindAccessCode(env, tgUserId, startCode);
      await sendHtml(token, chatId, escapeHtml(bound.message), bound.ok ? mainMenuKeyboard() : plansKeyboard());
      return;
    }
    const sub = await getActiveSubscription(env, tgUserId);
    const trialUsed = await hasUsedTrial(env, tgUserId);
    const statusLine = sub
      ? `Ваш доступ активен до ${String(sub.expires_at).slice(0, 10)}.`
      : trialUsed
        ? "Бесплатная задача уже использована. Дальше — разово 99 ₽ или безлимит от 399 ₽ на 30 дней."
        : "Первая задача в боте — бесплатно (без карты).";
    await sendHtml(
      token,
      chatId,
      `<b>Помощник «Дед, помоги»</b>\n\n` +
        `Пришлите сюда фото документа, PDF, файл Word (.docx), текст письма или голосовое сообщение — разберу простыми словами или подготовлю спокойный ответ.\n\n` +
        `${escapeHtml(statusLine)}\n\n` +
        `Выберите режим кнопкой ниже или просто отправьте материал:`,
      mainMenuKeyboard(),
    );
    return;
  }

  if (text === "/status") {
    await clearPendingState(env, tgUserId);
    const sub = await getActiveSubscription(env, tgUserId);
    if (sub) {
      await sendHtml(token, chatId, `Доступ активен до <b>${escapeHtml(String(sub.expires_at).slice(0, 10))}</b>. Просто отправьте документ, фото, PDF, Word или вопрос.`, mainMenuKeyboard());
    } else {
      const trialUsed = await hasUsedTrial(env, tgUserId);
      await sendHtml(
        token,
        chatId,
        trialUsed
          ? "Бесплатная задача уже использована. Пришлите новый документ для разового разбора за 99 ₽, подключите безлимит на 30 дней или отправьте 6-значный код."
          : "У вас доступна 1 бесплатная задача в боте. Пришлите фото, PDF, Word (.docx), текст или голосовое сообщение.",
        trialUsed ? plansKeyboard() : mainMenuKeyboard(),
      );
    }
    return;
  }

  if (text === "/pay" || text === "/tariffs") {
    await clearPendingState(env, tgUserId);
    await sendHtml(
      token,
      chatId,
      `<b>Тарифы помощника «Дед, помоги»</b>\n\n` +
        `• <b>Разовый разбор или письмо</b> — 99 ₽ (просто отправьте документ)\n` +
        `• <b>Безлимит в Telegram на 30 дней</b> — 399 ₽\n` +
        `• <b>Абонемент «Всё включено» (бот + сайт)</b> — 999 ₽`,
      plansKeyboard(),
    );
    return;
  }

  if (text === "/doc") {
    await env.DB.prepare("UPDATE telegram_sessions SET mode = 'document', awaiting_state = NULL, pending_json = NULL, updated_at = datetime('now') WHERE telegram_user_id = ?").bind(tgUserId).run();
    await sendHtml(token, chatId, "Переключил на <b>Разбор документа</b>. Пришлите фото, PDF, Word (.docx) или текст документа.");
    return;
  }

  if (text === "/letter") {
    await env.DB.prepare("UPDATE telegram_sessions SET mode = 'letter', awaiting_state = NULL, pending_json = NULL, updated_at = datetime('now') WHERE telegram_user_id = ?").bind(tgUserId).run();
    await sendHtml(token, chatId, "Переключил на <b>Подготовку письма</b>. Опишите ситуацию или приложите фото/файл.");
    return;
  }

  if (/^\d{6}$/.test(text)) {
    await clearPendingState(env, tgUserId);
    const bound = await bindAccessCode(env, tgUserId, text);
    await sendHtml(token, chatId, escapeHtml(bound.message), bound.ok ? mainMenuKeyboard() : plansKeyboard());
    if (bound.ok && session?.last_run_id) {
      await unlockPreviewRunInChat(env, token, chatId, session.last_run_id);
    }
    return;
  }

  if (session?.awaiting_state === "email" && !hasAttachment) {
    const emailCandidate = text.toLowerCase();
    if (!EMAIL_PATTERN.test(emailCandidate) || emailCandidate.length > 320) {
      await sendHtml(
        token,
        chatId,
        "Похоже, в адресе опечатка. Напишите почту в формате <code>name@mail.ru</code> (или отправьте файл/документ, если передумали).",
      );
      return;
    }

    let pending: PendingCheckout | null = null;
    if (session.pending_json) {
      try {
        pending = JSON.parse(session.pending_json) as PendingCheckout;
      } catch {
        pending = null;
      }
    }

    await env.DB.prepare(
      "UPDATE telegram_sessions SET email = ?, awaiting_state = NULL, updated_at = datetime('now') WHERE telegram_user_id = ?",
    )
      .bind(emailCandidate, tgUserId)
      .run();

    if (pending && ALLOWED_BOT_PRODUCTS.has(pending.product_id)) {
      await sendPaymentLink(env, token, chatId, emailCandidate, pending.product_id, pending.run_id);
    } else {
      await sendHtml(
        token,
        chatId,
        `Почту <code>${escapeHtml(emailCandidate)}</code> сохранил. Выберите тариф или отправьте документ:`,
        plansKeyboard(),
      );
    }
    return;
  }

  if (session?.awaiting_state) {
    await clearPendingState(env, tgUserId);
  }

  const sub = await getActiveSubscription(env, tgUserId);
  const trialUsed = sub ? false : await hasUsedTrial(env, tgUserId);
  const isPaidAccess = Boolean(sub) || !trialUsed;

  const apiKey = env.OPENAI_API_KEY?.trim() || "";
  const model = env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";
  if (!apiKey) {
    await sendHtml(token, chatId, "Сервис временно настраивается. Попробуйте чуть позже.");
    return;
  }

  await tgCall(token, "sendChatAction", { chat_id: chatId, action: "typing" });

  let inputText = text || msg.caption?.trim() || "";
  const images: string[] = [];
  const files: AnalyzeFile[] = [];

  try {
    if (msg.photo && msg.photo.length > 0) {
      const largest = msg.photo[msg.photo.length - 1];
      const { buffer } = await downloadTelegramFile(token, largest.file_id);
      images.push(`data:image/jpeg;base64,${arrayBufferToBase64(buffer)}`);
    } else if (msg.document) {
      const mime = (msg.document.mime_type || "").toLowerCase();
      const fileName = (msg.document.file_name || "").trim();
      const ext = fileName.includes(".") ? fileName.toLowerCase().split(".").pop() || "" : "";

      if (/^image\/(jpeg|png|webp)$/.test(mime) || ["jpg", "jpeg", "png", "webp"].includes(ext)) {
        const { buffer } = await downloadTelegramFile(token, msg.document.file_id);
        const imgMime = /^image\/(jpeg|png|webp)$/.test(mime)
          ? mime
          : ext === "png"
            ? "image/png"
            : ext === "webp"
              ? "image/webp"
              : "image/jpeg";
        images.push(`data:${imgMime};base64,${arrayBufferToBase64(buffer)}`);
      } else if (mime === "application/pdf" || ext === "pdf") {
        const { buffer } = await downloadTelegramFile(token, msg.document.file_id);
        files.push({
          filename: fileName || "document.pdf",
          fileData: `data:application/pdf;base64,${arrayBufferToBase64(buffer)}`,
        });
      } else if (
        mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
        ext === "docx"
      ) {
        const { buffer } = await downloadTelegramFile(token, msg.document.file_id);
        const extracted = await extractDocxText(buffer);
        if (!extracted) {
          await sendHtml(
            token,
            chatId,
            "В этом файле Word не нашлось текста (возможно, внутри только картинки). Пересохраните его в PDF или пришлите фото страниц.",
          );
          return;
        }
        inputText = [inputText, extracted].filter(Boolean).join("\n\n");
      } else if (mime === "application/msword" || ext === "doc") {
        await sendHtml(
          token,
          chatId,
          "Старый формат Word (.doc) не открывается напрямую. Пересохраните файл как .docx или .pdf — либо пришлите фото страниц.",
        );
        return;
      } else if (mime === "text/plain" || ext === "txt") {
        const { buffer } = await downloadTelegramFile(token, msg.document.file_id);
        inputText = [inputText, new TextDecoder("utf-8").decode(buffer)].filter(Boolean).join("\n\n");
      } else {
        await sendHtml(
          token,
          chatId,
          "Поддерживаю фотографии, PDF, файлы Word (.docx), обычный текст и голосовые сообщения.",
        );
        return;
      }
    } else if (msg.voice || msg.audio) {
      const audioObj = msg.voice || msg.audio!;
      const { buffer, filePath } = await downloadTelegramFile(token, audioObj.file_id);
      const transcript = await transcribeVoice(apiKey, buffer, filePath.split("/").pop() || "voice.ogg", audioObj.mime_type || "audio/ogg");
      if (!transcript) {
        await sendHtml(token, chatId, "Не удалось разобрать слова на записи. Попробуйте записать чуть ближе к микрофону или прислать текстом.");
        return;
      }
      inputText = [inputText, transcript].filter(Boolean).join("\n\n");
    }
  } catch (err) {
    const code = err instanceof Error ? err.message : "";
    const msgText =
      code === "FILE_TOO_LARGE"
        ? "Файл слишком большой для Telegram (до 8 МБ). Сфотографируйте страницы по очереди или загрузите файл на srumyantsev.ru/tools/document/."
        : code.includes("DOCX")
          ? "Не удалось прочитать этот файл Word. Пересохраните его как .docx или PDF — либо пришлите фото страниц."
          : "Не удалось загрузить файл из Telegram. Попробуйте отправить его ещё раз или скопировать текст.";
    await sendHtml(token, chatId, msgText);
    return;
  }

  if (!inputText && images.length === 0 && files.length === 0) {
    await sendHtml(token, chatId, "Пришлите фото документа, PDF, Word (.docx), текст или голосовое сообщение.", mainMenuKeyboard());
    return;
  }

  const mode: "document" | "letter" = session?.mode === "letter" ? "letter" : "document";
  const runId = crypto.randomUUID();
  const clientToken = crypto.randomUUID();

  const analysis =
    mode === "letter"
      ? await runLetterDraft(apiKey, model, { kind: "letter", text: inputText, images, files, userContext: "" })
      : await runDocumentAnalysis(apiKey, model, { kind: "document", text: inputText, images, files, userContext: "Фокус: plain" });

  const runStatus = isPaidAccess ? "paid" : "preview";

  await env.DB.prepare(
    `INSERT INTO runs (id, kind, client_token, source_text, has_images, user_context, preview_json, full_json, status, paid_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ${isPaidAccess ? "datetime('now')" : "NULL"})`,
  )
    .bind(
      runId,
      mode,
      clientToken,
      inputText.slice(0, 30000),
      images.length > 0 || files.length > 0 ? 1 : 0,
      `tg:${tgUserId}`,
      JSON.stringify(analysis.preview),
      JSON.stringify(analysis.full),
      runStatus,
    )
    .run();

  if (isPaidAccess && !sub) {
    await env.DB.prepare("INSERT OR IGNORE INTO telegram_trials (telegram_user_id, run_id) VALUES (?, ?)")
      .bind(tgUserId, runId)
      .run();
  }

  await env.DB.prepare("UPDATE telegram_sessions SET last_run_id = ?, updated_at = datetime('now') WHERE telegram_user_id = ?")
    .bind(runId, tgUserId)
    .run();

  if (!isPaidAccess) {
    const previewHtml =
      mode === "letter"
        ? formatLetterPreviewMessage(analysis.preview as LetterPreview)
        : formatDocPreviewMessage(analysis.preview as DocumentPreview);
    await sendHtml(token, chatId, previewHtml, previewPaywallKeyboard(mode));
    return;
  }

  if (mode === "letter") {
    await sendHtml(token, chatId, formatLetterMessage(analysis.full as LetterFull), mainMenuKeyboard());
  } else {
    await sendHtml(token, chatId, formatDocMessage(analysis.full as DocumentFull), docResultKeyboard());
  }
}

export async function handleTelegramWebhook(
  request: Request,
  env: TelegramEnv,
  ctx: ExecutionContext,
): Promise<Response> {
  const expectedSecret = env.TELEGRAM_WEBHOOK_SECRET?.trim() || "";
  if (!expectedSecret) {
    return new Response("Bot webhook not configured", { status: 503 });
  }
  const gotSecret = request.headers.get("X-Telegram-Bot-Api-Secret-Token") || "";
  if (gotSecret !== expectedSecret) {
    return new Response("Forbidden", { status: 403 });
  }

  const update = (await request.json().catch(() => null)) as TelegramUpdate | null;
  if (!update || typeof update.update_id !== "number") {
    return new Response("Bad Request", { status: 400 });
  }

  ctx.waitUntil(
    processTelegramUpdate(env, update).catch((err) => {
      console.error("Telegram update error:", err instanceof Error ? err.message : String(err));
    }),
  );

  return new Response("OK", { status: 200 });
}
