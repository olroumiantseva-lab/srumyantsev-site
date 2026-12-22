import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import worker from "../src/index.ts";
import { processTelegramUpdate } from "../src/telegram.ts";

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
  const subscriptions = new Map([
    [
      "991122",
      {
        id: "sub-1",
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
          if (sql.includes("FROM runs WHERE id = ? AND client_token = ?")) {
            const r = runs.get(args[0]);
            return r && r.client_token === args[1] ? r : null;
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
          } else if (sql.startsWith("UPDATE runs SET status = 'paid'")) {
            const r = runs.get(args[0]);
            if (r) r.status = "paid";
          } else if (sql.includes("INSERT OR IGNORE INTO telegram_sessions")) {
            if (!tgSessions.has(args[0])) {
              tgSessions.set(args[0], { telegram_user_id: args[0], mode: "document", last_run_id: null, last_update_id: null });
            }
          } else if (sql.includes("UPDATE telegram_sessions SET last_update_id = ?")) {
            const s = tgSessions.get(args[1]);
            if (s) s.last_update_id = args[0];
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
