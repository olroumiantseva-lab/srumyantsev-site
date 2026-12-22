import { runDocumentAnalysis, runLetterDraft, type DocumentFull, type LetterFull } from "./llm.ts";

export interface TelegramEnv {
  DB: D1Database;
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

const MAX_DOWNLOAD_BYTES = 8 * 1024 * 1024;
const TG_API_BASE = "https://api.telegram.org";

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
        { text: "Оформить доступ (399 ₽)", url: "https://srumyantsev.ru/tools/subscription/#tg" },
      ],
    ],
  };
}

function paywallKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "Подключить бота на 30 дней — 399 ₽", url: "https://srumyantsev.ru/tools/subscription/#tg" }],
      [{ text: "Абонемент «Всё включено» — 999 ₽", url: "https://srumyantsev.ru/tools/subscription/#all" }],
      [{ text: "У меня уже есть код", callback_data: "action:enter_code" }],
    ],
  };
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

async function getOrInitSession(env: TelegramEnv, tgUserId: string) {
  await env.DB.prepare(
    `INSERT OR IGNORE INTO telegram_sessions (telegram_user_id, mode) VALUES (?, 'document')`,
  )
    .bind(tgUserId)
    .run();
  return env.DB.prepare(
    "SELECT telegram_user_id, mode, last_run_id, last_update_id FROM telegram_sessions WHERE telegram_user_id = ?",
  )
    .bind(tgUserId)
    .first<{
      telegram_user_id: string;
      mode: "document" | "letter";
      last_run_id: string | null;
      last_update_id: number | null;
    }>();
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
      message: "Код не найден или срок его действия закончился. Проверьте 6 цифр или оформите подписку на srumyantsev.ru/tools/subscription/.",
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
    message: `${label} активирован до ${until}.\n\nПришлите фото документа, текст или голосовое сообщение — сразу разберу.`,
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
      await env.DB.prepare("UPDATE telegram_sessions SET mode = 'document', updated_at = datetime('now') WHERE telegram_user_id = ?")
        .bind(tgUserId)
        .run();
      await sendHtml(token, chatId, "Режим: <b>Разбор документа</b>.\nПришлите фотографию бумаги, квитанции, письма или вставьте текст целиком.");
      return;
    }

    if (data === "mode:letter") {
      await env.DB.prepare("UPDATE telegram_sessions SET mode = 'letter', updated_at = datetime('now') WHERE telegram_user_id = ?")
        .bind(tgUserId)
        .run();
      await sendHtml(token, chatId, "Режим: <b>Подготовка письма</b>.\nОпишите в одном сообщении или голосом: кому пишем, что случилось и чего хотите добиться (можно добавить фото).");
      return;
    }

    if (data === "action:enter_code") {
      await sendHtml(token, chatId, "Отправьте сюда 6-значный код доступа ответным сообщением (например, <code>123456</code>).");
      return;
    }

    if (data === "action:upsell_letter") {
      const sub = await getActiveSubscription(env, tgUserId);
      if (!sub) {
        await sendHtml(token, chatId, "Чтобы подготовить ответное письмо по этому документу в боте, подключите доступ на 30 дней.", paywallKeyboard());
        return;
      }
      const runId = session?.last_run_id;
      if (!runId) {
        await sendHtml(token, chatId, "Сначала пришлите документ или фото для разбора.");
        return;
      }
      const run = await env.DB.prepare("SELECT id, source_text, full_json, upsell_letter_json FROM runs WHERE id = ?")
        .bind(runId)
        .first<{ id: string; source_text: string | null; full_json: string; upsell_letter_json: string | null }>();
      if (!run) {
        await sendHtml(token, chatId, "Не нашёл последний разбор. Пришлите документ заново.");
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

  if (text.startsWith("/start")) {
    const startCode = text.replace(/^\/start\s*/i, "").trim();
    if (/^\d{6}$/.test(startCode)) {
      const bound = await bindAccessCode(env, tgUserId, startCode);
      await sendHtml(token, chatId, escapeHtml(bound.message), bound.ok ? mainMenuKeyboard() : paywallKeyboard());
      return;
    }
    const sub = await getActiveSubscription(env, tgUserId);
    const trialUsed = await hasUsedTrial(env, tgUserId);
    const statusLine = sub
      ? `Ваш доступ активен до ${String(sub.expires_at).slice(0, 10)}.`
      : trialUsed
        ? "Бесплатная задача уже использована. Можно подключить безлимит на 30 дней или ввести код доступа."
        : "Первая задача в боте — бесплатно (без карты).";
    await sendHtml(
      token,
      chatId,
      `<b>Помощник «Дед, помоги»</b>\n\n` +
        `Пришлите сюда фото документа, текст письма или голосовое сообщение — разберу простыми словами или подготовлю спокойный ответ.\n\n` +
        `${escapeHtml(statusLine)}\n\n` +
        `Выберите режим кнопкой ниже или просто отправьте материал:`,
      mainMenuKeyboard(),
    );
    return;
  }

  if (text === "/status") {
    const sub = await getActiveSubscription(env, tgUserId);
    if (sub) {
      await sendHtml(token, chatId, `Доступ активен до <b>${escapeHtml(String(sub.expires_at).slice(0, 10))}</b>. Просто отправьте документ, фото или вопрос.`, mainMenuKeyboard());
    } else {
      const trialUsed = await hasUsedTrial(env, tgUserId);
      await sendHtml(
        token,
        chatId,
        trialUsed
          ? "Бесплатная задача уже использована. Подключите доступ на 30 дней за 399 ₽ или отправьте 6-значный код."
          : "У вас доступна 1 бесплатная задача в боте. Пришлите фото документа, текст или вопрос.",
        trialUsed ? paywallKeyboard() : mainMenuKeyboard(),
      );
    }
    return;
  }

  if (text === "/doc") {
    await env.DB.prepare("UPDATE telegram_sessions SET mode = 'document', updated_at = datetime('now') WHERE telegram_user_id = ?").bind(tgUserId).run();
    await sendHtml(token, chatId, "Переключил на <b>Разбор документа</b>. Пришлите фото или текст документа.");
    return;
  }

  if (text === "/letter") {
    await env.DB.prepare("UPDATE telegram_sessions SET mode = 'letter', updated_at = datetime('now') WHERE telegram_user_id = ?").bind(tgUserId).run();
    await sendHtml(token, chatId, "Переключил на <b>Подготовку письма</b>. Опишите ситуацию или приложите фото.");
    return;
  }

  if (/^\d{6}$/.test(text)) {
    const bound = await bindAccessCode(env, tgUserId, text);
    await sendHtml(token, chatId, escapeHtml(bound.message), bound.ok ? mainMenuKeyboard() : paywallKeyboard());
    return;
  }

  const sub = await getActiveSubscription(env, tgUserId);
  const trialUsed = sub ? false : await hasUsedTrial(env, tgUserId);
  if (!sub && trialUsed) {
    await sendHtml(
      token,
      chatId,
      "Ваша 1 бесплатная задача в боте уже использована.\n\nЧтобы разбирать документы и писать письма без ограничений 30 дней, подключите доступ за 399 ₽ (или введите 6-значный код, если уже оплатили на сайте).",
      paywallKeyboard(),
    );
    return;
  }

  const apiKey = env.OPENAI_API_KEY?.trim() || "";
  const model = env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";
  if (!apiKey) {
    await sendHtml(token, chatId, "Сервис временно настраивается. Попробуйте чуть позже.");
    return;
  }

  await tgCall(token, "sendChatAction", { chat_id: chatId, action: "typing" });

  let inputText = text || msg.caption?.trim() || "";
  const images: string[] = [];

  try {
    if (msg.photo && msg.photo.length > 0) {
      const largest = msg.photo[msg.photo.length - 1];
      const { buffer } = await downloadTelegramFile(token, largest.file_id);
      images.push(`data:image/jpeg;base64,${arrayBufferToBase64(buffer)}`);
    } else if (msg.document) {
      const mime = (msg.document.mime_type || "").toLowerCase();
      if (/^image\/(jpeg|png|webp)$/.test(mime)) {
        const { buffer } = await downloadTelegramFile(token, msg.document.file_id);
        images.push(`data:${mime};base64,${arrayBufferToBase64(buffer)}`);
      } else if (mime === "text/plain") {
        const { buffer } = await downloadTelegramFile(token, msg.document.file_id);
        inputText = [inputText, new TextDecoder("utf-8").decode(buffer)].filter(Boolean).join("\n\n");
      } else {
        await sendHtml(
          token,
          chatId,
          "В Telegram лучше присылать фотографии страниц или обычный текст. Многостраничный PDF или файл Word удобно загрузить на сайте <a href=\"https://srumyantsev.ru/tools/document/\">srumyantsev.ru/tools/document/</a> — там документ прочитается целиком.",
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
    const msgText = err instanceof Error && err.message === "FILE_TOO_LARGE"
      ? "Файл слишком большой для Telegram (до 8 МБ). Сфотографируйте страницы по очереди или загрузите файл на srumyantsev.ru/tools/document/."
      : "Не удалось загрузить файл из Telegram. Попробуйте отправить его ещё раз или скопировать текст.";
    await sendHtml(token, chatId, msgText);
    return;
  }

  if (!inputText && images.length === 0) {
    await sendHtml(token, chatId, "Пришлите фото документа, текст или голосовое сообщение.", mainMenuKeyboard());
    return;
  }

  const mode: "document" | "letter" = session?.mode === "letter" ? "letter" : "document";
  const runId = crypto.randomUUID();
  const clientToken = crypto.randomUUID();

  const analysis =
    mode === "letter"
      ? await runLetterDraft(apiKey, model, { kind: "letter", text: inputText, images, userContext: "" })
      : await runDocumentAnalysis(apiKey, model, { kind: "document", text: inputText, images, userContext: "Фокус: plain" });

  await env.DB.prepare(
    `INSERT INTO runs (id, kind, client_token, source_text, has_images, user_context, preview_json, full_json, status, paid_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'paid', datetime('now'))`,
  )
    .bind(
      runId,
      mode,
      clientToken,
      inputText.slice(0, 30000),
      images.length > 0 ? 1 : 0,
      `tg:${tgUserId}`,
      JSON.stringify(analysis.preview),
      JSON.stringify(analysis.full),
    )
    .run();

  if (!sub) {
    await env.DB.prepare("INSERT OR IGNORE INTO telegram_trials (telegram_user_id, run_id) VALUES (?, ?)")
      .bind(tgUserId, runId)
      .run();
  }

  await env.DB.prepare("UPDATE telegram_sessions SET last_run_id = ?, updated_at = datetime('now') WHERE telegram_user_id = ?")
    .bind(runId, tgUserId)
    .run();

  if (mode === "letter") {
    await sendHtml(token, chatId, formatLetterMessage(analysis.full as LetterFull), mainMenuKeyboard());
  } else {
    const docButtons = {
      inline_keyboard: [
        [{ text: "Написать ответное письмо по документу", callback_data: "action:upsell_letter" }],
        [{ text: "Переключиться на новое письмо", callback_data: "mode:letter" }],
      ],
    };
    await sendHtml(token, chatId, formatDocMessage(analysis.full as DocumentFull), docButtons);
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
