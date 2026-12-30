import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import worker from "./storage-test-adapter.mjs";
import { extractDocxText } from "../src/docx.ts";
import { resultSignature } from "../src/robokassa.ts";
import { processTelegramUpdate } from "../src/telegram.ts";

const TEST_PRODUCTS = {
  letter_upsell_99: {
    id: "letter_upsell_99",
    name: "Подготовка проекта письма (допродажа к документу)",
    receipt_name: "Подготовка проекта письма",
    amount_kopecks: 9900,
    currency: "RUB",
    entitlement_type: "upsell_letter",
    duration_days: null,
    active: 1,
  },
  doc_explain_299: {
    id: "doc_explain_299",
    name: "Разбор документа",
    receipt_name: "Разбор документа",
    amount_kopecks: 9900,
    currency: "RUB",
    entitlement_type: "run_unlock",
    duration_days: null,
    active: 1,
  },
  letter_full_299: {
    id: "letter_full_299",
    name: "Подготовка проекта письма",
    receipt_name: "Подготовка проекта письма",
    amount_kopecks: 9900,
    currency: "RUB",
    entitlement_type: "run_unlock",
    duration_days: null,
    active: 1,
  },
  tg_bot_299: {
    id: "tg_bot_299",
    name: "Доступ к сервису на 30 дней",
    receipt_name: "Доступ к сервису на 30 дней",
    amount_kopecks: 39900,
    currency: "RUB",
    entitlement_type: "subscription",
    duration_days: 30,
    active: 1,
  },
  all_access_999: {
    id: "all_access_999",
    name: "Месячный абонемент сервиса «Дед, помоги» на 30 дней",
    receipt_name: "Месячный абонемент сервиса «Дед, помоги» на 30 дней",
    amount_kopecks: 99900,
    currency: "RUB",
    entitlement_type: "subscription",
    duration_days: 30,
    active: 1,
  },
};

function buildStoredZip(files) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const [name, content] of Object.entries(files)) {
    const nameBytes = encoder.encode(name);
    const dataBytes = encoder.encode(content);

    const local = new Uint8Array(30 + nameBytes.length + dataBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(8, 0, true); // stored
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    local.set(dataBytes, 30 + nameBytes.length);
    localParts.push(local);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(10, 0, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centralParts.push(central);

    offset += local.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, centralParts.length, true);
  ev.setUint16(10, centralParts.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  const total = offset + centralSize + eocd.length;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const part of [...localParts, ...centralParts, eocd]) {
    out.set(part, pos);
    pos += part.length;
  }
  return out.buffer;
}

function createMockDb() {
  const runs = new Map([
    [
      "run-doc-1",
      {
        id: "run-doc-1",
        kind: "document",
        client_token: "tok-doc-1",
        source_text: "Уведомление",
        full_json: JSON.stringify({ title: "Тест", summary: "Суть" }),
        upsell_letter_json: null,
        status: "preview",
        upsell_paid: 0,
      },
    ],
    [
      "run-letter-1",
      {
        id: "run-letter-1",
        kind: "letter",
        client_token: "tok-let-1",
        source_text: "Ситуация",
        full_json: JSON.stringify({ subject: "Письмо", body: "Текст" }),
        upsell_letter_json: null,
        status: "preview",
        upsell_paid: 0,
      },
    ],
  ]);

  const freeTrials = [];
  const orders = new Map();
  let nextOrderId = 500;
  const subscriptions = new Map([
    [
      "991122",
      {
        id: "sub-1",
        order_id: 1,
        product_id: "tg_bot_299",
        access_code: "991122",
        telegram_user_id: null,
        status: "active",
        expires_at: "2099-01-01 00:00:00",
      },
    ],
  ]);
  const tgSessions = new Map();
  const tgTrials = new Map();

  return {
    runs,
    orders,
    freeTrials,
    subscriptions,
    tgSessions,
    tgTrials,
    prepare(sql) {
      let args = [];
      const stmt = {
        bind(...b) {
          args = b;
          return stmt;
        },
        async first() {
          if (sql.includes("FROM products WHERE id = ?")) {
            return TEST_PRODUCTS[args[0]] || null;
          }
          if (sql.includes("FROM orders o") && sql.includes("JOIN products p")) {
            const ord = orders.get(Number(args[0]));
            if (!ord) return null;
            const prod = TEST_PRODUCTS[ord.product_id];
            return {
              ...ord,
              entitlement_type: prod.entitlement_type,
              duration_days: prod.duration_days,
            };
          }
          if (sql.includes("FROM runs WHERE id = ? AND client_token = ?")) {
            const r = runs.get(args[0]);
            return r && r.client_token === args[1] ? r : null;
          }
          if (sql.includes("FROM runs WHERE id = ?")) {
            return runs.get(args[0]) || null;
          }
          if (sql.includes("FROM free_trials WHERE email = ? AND kind = ?")) {
            return freeTrials.find((t) => t.email === args[0] && t.kind === args[1]) || null;
          }
          if (sql.includes("COUNT(*) AS cnt FROM free_trials WHERE ip_hash = ?")) {
            const cnt = freeTrials.filter((t) => t.ip_hash === args[0]).length;
            return { cnt };
          }
          if (sql.includes("FROM subscriptions") && sql.includes("access_code = ?")) {
            const s = subscriptions.get(args[0]);
            return s && s.status === "active" ? s : null;
          }
          if (sql.includes("FROM subscriptions") && sql.includes("order_id = ?")) {
            for (const s of subscriptions.values()) {
              if (s.order_id === args[0]) return s;
            }
            return null;
          }
          if (sql.includes("FROM subscriptions") && sql.includes("telegram_user_id = ?")) {
            for (const s of subscriptions.values()) {
              if (s.telegram_user_id === args[0] && s.status === "active") return s;
            }
            return null;
          }
          if (sql.includes("FROM telegram_trials WHERE telegram_user_id = ?")) {
            return tgTrials.get(args[0]) || null;
          }
          if (sql.includes("FROM telegram_sessions WHERE telegram_user_id = ?")) {
            return tgSessions.get(args[0]) || null;
          }
          return null;
        },
        async run() {
          if (sql.startsWith("INSERT INTO free_trials")) {
            freeTrials.push({ email: args[0], kind: args[1], run_id: args[2], ip_hash: args[3] });
          } else if (sql.startsWith("INSERT INTO runs")) {
            runs.set(args[0], {
              id: args[0],
              kind: args[1],
              client_token: args[2],
              source_text: args[3],
              has_images: args[4],
              user_context: args[5],
              preview_json: args[6],
              full_json: args[7],
              status: args[8] || "paid",
              upsell_paid: 0,
              upsell_letter_json: null,
            });
          } else if (sql.startsWith("INSERT INTO orders")) {
            const id = ++nextOrderId;
            orders.set(id, {
              id,
              product_id: args[0],
              run_id: args[1],
              email: args[2],
              amount_kopecks: args[3],
              status: "pending",
              is_test: args[4],
              tg_chat_id: args[5] ?? null,
              access_code: null,
            });
            return { meta: { last_row_id: id, changes: 1 } };
          } else if (sql.startsWith("INSERT INTO subscriptions")) {
            subscriptions.set(args[4], {
              id: args[0],
              order_id: args[1],
              product_id: args[2],
              email: args[3],
              access_code: args[4],
              telegram_user_id: null,
              status: "active",
              expires_at: "2099-02-01 00:00:00",
            });
          } else if (sql.startsWith("UPDATE orders SET status = 'succeeded'")) {
            const ord = orders.get(args[1]);
            if (ord) {
              ord.status = "succeeded";
              ord.access_code = args[0];
            }
          } else if (sql.startsWith("UPDATE runs SET status = 'paid'")) {
            const r = runs.get(args[0]);
            if (r) r.status = "paid";
          } else if (sql.startsWith("INSERT OR IGNORE INTO telegram_trials")) {
            if (!tgTrials.has(args[0])) tgTrials.set(args[0], { telegram_user_id: args[0], run_id: args[1] });
          } else if (sql.includes("INSERT OR IGNORE INTO telegram_sessions")) {
            if (!tgSessions.has(args[0])) {
              tgSessions.set(args[0], {
                telegram_user_id: args[0],
                mode: "document",
                email: null,
                awaiting_state: null,
                pending_json: null,
                last_run_id: null,
                last_update_id: null,
              });
            }
          } else if (sql.includes("UPDATE telegram_sessions SET last_update_id = ?")) {
            const s = tgSessions.get(args[1]);
            if (s) s.last_update_id = args[0];
          } else if (sql.includes("UPDATE telegram_sessions SET last_run_id = ?")) {
            const s = tgSessions.get(args[1]);
            if (s) s.last_run_id = args[0];
          } else if (sql.includes("UPDATE telegram_sessions SET awaiting_state = NULL, pending_json = NULL")) {
            const s = tgSessions.get(args[0]);
            if (s) {
              s.awaiting_state = null;
              s.pending_json = null;
            }
          } else if (sql.includes("UPDATE telegram_sessions SET awaiting_state = 'email', pending_json = ?")) {
            const s = tgSessions.get(args[1]);
            if (s) {
              s.awaiting_state = "email";
              s.pending_json = args[0];
            }
          } else if (sql.includes("UPDATE telegram_sessions SET awaiting_state = NULL, pending_json = ?")) {
            const s = tgSessions.get(args[1]);
            if (s) {
              s.awaiting_state = null;
              s.pending_json = args[0];
            }
          } else if (sql.includes("UPDATE telegram_sessions SET email = ?, awaiting_state = NULL")) {
            const s = tgSessions.get(args[1]);
            if (s) {
              s.email = args[0];
              s.awaiting_state = null;
            }
          } else if (sql.includes("UPDATE subscriptions SET telegram_user_id = COALESCE")) {
            for (const s of subscriptions.values()) {
              if (s.order_id === args[1] && !s.telegram_user_id) s.telegram_user_id = args[0];
            }
          } else if (sql.includes("UPDATE subscriptions SET telegram_user_id = ?")) {
            for (const s of subscriptions.values()) {
              if (s.id === args[1]) s.telegram_user_id = args[0];
            }
          }
          return { meta: { changes: 1 } };
        },
      };
      return stmt;
    },
  };
}

test("schema.sql defines free_trials, telegram_trials, and telegram_sessions", () => {
  const schema = fs.readFileSync(path.join(import.meta.dirname, "..", "schema.sql"), "utf8");
  assert.match(schema, /CREATE TABLE IF NOT EXISTS free_trials/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS telegram_trials/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS telegram_sessions/);
});

test("POST /api/claim-free allows 1st free document and 1st free letter per email, blocks repeat", async () => {
  const db = createMockDb();
  const env = { DB: db, ALLOWED_ORIGINS: "https://srumyantsev.ru" };
  const ctx = { waitUntil() {} };

  const req1 = new Request("https://api.test/api/claim-free", {
    method: "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": "1.2.3.4" },
    body: JSON.stringify({ email: "user@example.com", run_id: "run-doc-1", client_token: "tok-doc-1" }),
  });
  const res1 = await worker.fetch(req1, env, ctx);
  assert.equal(res1.status, 200);
  const d1 = await res1.json();
  assert.equal(d1.free_trial, true);
  assert.equal(db.runs.get("run-doc-1").status, "paid");

  // Second document with same email is rejected with 409
  db.runs.set("run-doc-2", { ...db.runs.get("run-doc-1"), id: "run-doc-2", client_token: "tok-doc-2", status: "preview" });
  const req2 = new Request("https://api.test/api/claim-free", {
    method: "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": "1.2.3.4" },
    body: JSON.stringify({ email: "user@example.com", run_id: "run-doc-2", client_token: "tok-doc-2" }),
  });
  const res2 = await worker.fetch(req2, env, ctx);
  assert.equal(res2.status, 409);

  // First letter with same email succeeds
  const req3 = new Request("https://api.test/api/claim-free", {
    method: "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": "1.2.3.4" },
    body: JSON.stringify({ email: "user@example.com", run_id: "run-letter-1", client_token: "tok-let-1" }),
  });
  const res3 = await worker.fetch(req3, env, ctx);
  assert.equal(res3.status, 200);
});

test("Telegram webhook verifies secret token fail-closed and binds access_code once per user", async () => {
  const db = createMockDb();
  const envNoSecret = { DB: db };
  const noSecRes = await worker.fetch(
    new Request("https://api.test/api/telegram/webhook", { method: "POST", body: "{}" }),
    envNoSecret,
    { waitUntil() {} },
  );
  assert.equal(noSecRes.status, 503);

  const env = { DB: db, TELEGRAM_WEBHOOK_SECRET: "sec-123", TELEGRAM_BOT_TOKEN: "tok-123" };
  const badSecRes = await worker.fetch(
    new Request("https://api.test/api/telegram/webhook", {
      method: "POST",
      headers: { "X-Telegram-Bot-Api-Secret-Token": "wrong" },
      body: "{}",
    }),
    env,
    { waitUntil() {} },
  );
  assert.equal(badSecRes.status, 403);

  const sent = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith("https://api.telegram.org")) {
      sent.push({ url: String(url), body: JSON.parse(init.body) });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    return origFetch(url, init);
  };

  try {
    await processTelegramUpdate(env, {
      update_id: 101,
      message: { message_id: 1, from: { id: 555001 }, chat: { id: 555001, type: "private" }, text: "/start 991122" },
    });
    assert.equal(db.subscriptions.get("991122").telegram_user_id, "555001");
    assert.match(sent[0].body.text, /активирован/i);

    await processTelegramUpdate(env, {
      update_id: 102,
      message: { message_id: 2, from: { id: 999002 }, chat: { id: 999002, type: "private" }, text: "991122" },
    });
    assert.equal(db.subscriptions.get("991122").telegram_user_id, "555001");
    assert.match(sent[1].body.text, /привязан к другому/i);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("extractDocxText extracts paragraphs and footnotes from DOCX archive", async () => {
  const docxBuf = buildStoredZip({
    "word/document.xml":
      "<w:document><w:body><w:p><w:r><w:t>Договор &amp; счёт № 12</w:t></w:r></w:p><w:p><w:r><w:t>Сумма 5 400 руб.</w:t></w:r></w:p></w:body></w:document>",
    "word/footnotes.xml":
      "<w:footnotes><w:footnote><w:p><w:r><w:t>Оплата до 25 числа</w:t></w:r></w:p></w:footnote></w:footnotes>",
  });
  const text = await extractDocxText(docxBuf);
  assert.match(text, /Договор & счёт № 12/);
  assert.match(text, /Сумма 5 400 руб\./);
  assert.match(text, /Оплата до 25 числа/);
});

test("Telegram bot handles PDF/DOCX files and completes in-bot 99 RUB payment with auto-delivery", async () => {
  const db = createMockDb();
  const env = {
    DB: db,
    APP_ENV: "test",
    OPENAI_API_KEY: "test-key",
    TELEGRAM_BOT_TOKEN: "tok-123",
    ROBOKASSA_MERCHANT_LOGIN: "ded_test",
    ROBOKASSA_TEST_PASSWORD_1: "test_pass_1",
    ROBOKASSA_TEST_PASSWORD_2: "test_pass_2",
  };

  const docxBuf = buildStoredZip({
    "word/document.xml": "<w:document><w:body><w:p><w:r><w:t>Претензия по ЖКХ на 3 200 руб.</w:t></w:r></w:p></w:body></w:document>",
  });
  const pdfBytes = new TextEncoder().encode("%PDF-1.4\nTest PDF");

  const sent = [];
  const openaiBodies = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.endsWith("/getFile")) {
      const body = JSON.parse(init.body);
      const filePath = body.file_id === "pdf-1" ? "docs/act.pdf" : "docs/claim.docx";
      return new Response(JSON.stringify({ ok: true, result: { file_path: filePath, file_size: 200 } }), { status: 200 });
    }
    if (u.includes("/file/bot")) {
      return new Response(u.endsWith(".pdf") ? pdfBytes : docxBuf, { status: 200 });
    }
    if (u.startsWith("https://api.telegram.org")) {
      sent.push({ url: u, body: JSON.parse(init.body) });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (u === "https://api.openai.com/v1/responses") {
      openaiBodies.push(JSON.parse(init.body));
      return new Response(
        JSON.stringify({
          output_text: JSON.stringify({
            document_type: "notice",
            title: "Разбор уведомления",
            summary: "Нужно проверить начисление 3 200 руб.",
            plain_points: ["Указана задолженность 3 200 руб."],
            deadlines: ["До 30 декабря"],
            amounts: ["3 200 руб."],
            risks: ["Возможны пени"],
            next_steps: ["Сверить квитанцию"],
            uncertainties: [],
          }),
        }),
        { status: 200 },
      );
    }
    return origFetch(url, init);
  };

  try {
    // 1. First free task with PDF file
    await processTelegramUpdate(env, {
      update_id: 201,
      message: {
        message_id: 10,
        from: { id: 777001 },
        chat: { id: 777001, type: "private" },
        document: { file_id: "pdf-1", file_name: "act.pdf", mime_type: "application/pdf", file_size: 200 },
      },
    });
    assert.equal(openaiBodies.length, 1);
    const pdfPart = openaiBodies[0].input[0].content.find((p) => p.type === "input_file");
    assert.ok(pdfPart, "PDF must be passed as input_file");
    assert.equal(pdfPart.filename, "act.pdf");
    assert.ok(pdfPart.file_data.startsWith("data:application/pdf;base64,"));
    assert.equal(db.tgTrials.has("777001"), true);
    const firstReply = sent.filter((s) => s.url.endsWith("/sendMessage")).at(-1);
    assert.match(firstReply.body.text, /Разбор уведомления/);

    // 2. Second task (DOCX) after trial used -> preview + pay buttons
    await processTelegramUpdate(env, {
      update_id: 202,
      message: {
        message_id: 11,
        from: { id: 777001 },
        chat: { id: 777001, type: "private" },
        document: {
          file_id: "docx-1",
          file_name: "claim.docx",
          mime_type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          file_size: 200,
        },
      },
    });
    assert.equal(openaiBodies.length, 2);
    assert.match(openaiBodies[1].input[0].content[0].text, /Претензия по ЖКХ на 3 200 руб\./);
    const previewReply = sent.filter((s) => s.url.endsWith("/sendMessage")).at(-1);
    assert.match(previewReply.body.text, /Предпросмотр/);
    assert.equal(previewReply.body.reply_markup.inline_keyboard[0][0].callback_data, "pay:doc_explain_299");

    // 3. Click pay:doc_explain_299 -> asks email
    await processTelegramUpdate(env, {
      update_id: 203,
      callback_query: {
        id: "cb-1",
        from: { id: 777001 },
        message: { chat: { id: 777001 }, message_id: 12 },
        data: "pay:doc_explain_299",
      },
    });
    const askEmailReply = sent.filter((s) => s.url.endsWith("/sendMessage")).at(-1);
    assert.match(askEmailReply.body.text, /электронную почту/i);

    // 4. Send email -> creates order with tg_chat_id and sends Robokassa link
    await processTelegramUpdate(env, {
      update_id: 204,
      message: {
        message_id: 13,
        from: { id: 777001 },
        chat: { id: 777001, type: "private" },
        text: "client@example.ru",
      },
    });
    assert.equal(db.orders.size, 1);
    const order = [...db.orders.values()][0];
    assert.equal(order.tg_chat_id, "777001");
    assert.equal(order.product_id, "doc_explain_299");
    const payLinkReply = sent.filter((s) => s.url.endsWith("/sendMessage")).at(-1);
    assert.match(payLinkReply.body.reply_markup.inline_keyboard[0][0].url, /robokassa\.ru/);

    // 5. Robokassa ResultURL -> auto-delivers full analysis to Telegram chat
    const sig = await resultSignature("99.00", String(order.id), "test_pass_2", { Shp_run: order.run_id });
    const cbRes = await worker.fetch(
      new Request("https://api.test/api/robokassa/result", {
        method: "POST",
        body: new URLSearchParams({
          OutSum: "99.00",
          InvId: String(order.id),
          SignatureValue: sig,
          IsTest: "1",
          Shp_run: order.run_id,
        }),
      }),
      env,
    );
    assert.equal(cbRes.status, 200);
    const deliveredReply = sent.filter((s) => s.url.endsWith("/sendMessage")).at(-1);
    assert.match(deliveredReply.body.text, /Оплата получена/);
    assert.match(deliveredReply.body.text, /Разбор уведомления/);
    assert.match(deliveredReply.body.text, /Сверить квитанцию/);

    // 6. Subscription 999 purchase using saved email -> auto-binds telegram_user_id and sends 6-digit code
    await processTelegramUpdate(env, {
      update_id: 205,
      callback_query: {
        id: "cb-2",
        from: { id: 777001 },
        message: { chat: { id: 777001 }, message_id: 14 },
        data: "pay:all_access_999",
      },
    });
    assert.equal(db.orders.size, 2);
    const subOrder = [...db.orders.values()][1];
    assert.equal(subOrder.product_id, "all_access_999");
    assert.equal(subOrder.tg_chat_id, "777001");

    const subSig = await resultSignature("999.00", String(subOrder.id), "test_pass_2");
    const subCb = await worker.fetch(
      new Request("https://api.test/api/robokassa/result", {
        method: "POST",
        body: new URLSearchParams({
          OutSum: "999.00",
          InvId: String(subOrder.id),
          SignatureValue: subSig,
          IsTest: "1",
        }),
      }),
      env,
    );
    assert.equal(subCb.status, 200);
    const boundSub = [...db.subscriptions.values()].find((s) => s.order_id === subOrder.id);
    assert.ok(boundSub, "Subscription must be created");
    assert.equal(boundSub.telegram_user_id, "777001");
    const subDelivered = sent.filter((s) => s.url.endsWith("/sendMessage")).at(-1);
    assert.match(subDelivered.body.text, /Абонемент «Всё включено»/);
    assert.match(subDelivered.body.text, new RegExp(boundSub.access_code));
  } finally {
    globalThis.fetch = origFetch;
  }
});
