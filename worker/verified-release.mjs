// worker/ydb/operations.json
var operations_default = {
  "INSERT INTO free_trials (email, kind, run_id, ip_hash) VALUES (?, ?, ?, ?)": {
    id: "4e5d267fcb262465f0b4",
    query: "INSERT INTO free_trials (email, kind, run_id, ip_hash, id, created_at) VALUES ($p0, $p1, $p2, $p3, $newid, $now);",
    types: [
      "Utf8",
      "Utf8",
      "Utf8?",
      "Utf8"
    ],
    auto: [
      [
        "newid"
      ]
    ],
    guard: null,
    select: false
  },
  "INSERT INTO orders (product_id, run_id, email, amount_kopecks, status, is_test, tg_chat_id) VALUES (?, ?, ?, ?, 'pending', ?, ?)": {
    id: "2b7763a0e37b3c201bcc",
    query: 'INSERT INTO orders (product_id, run_id, email, amount_kopecks, status, is_test, tg_chat_id, id, created_at) VALUES ($p0, $p1, $p2, $p3, "pending"u, $p4, $p5, $newid, $now);',
    types: [
      "Utf8",
      "Utf8?",
      "Utf8",
      "Int64",
      "Int64",
      "Utf8?"
    ],
    auto: [
      [
        "newid"
      ]
    ],
    guard: null,
    select: false
  },
  "INSERT INTO runs (id, kind, client_token, source_text, has_images, user_context, preview_json, full_json, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'preview')": {
    id: "47b00cd7839cc3936436",
    query: 'INSERT INTO runs (id, kind, client_token, source_text, has_images, user_context, preview_json, full_json, status, upsell_paid, created_at) VALUES ($p0, $p1, $p2, $p3, $p4, $p5, $p6, $p7, "preview"u, 0l, $now);',
    types: [
      "Utf8",
      "Utf8",
      "Utf8",
      "Utf8",
      "Int64",
      "Utf8",
      "Utf8",
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "INSERT INTO runs (id, kind, client_token, source_text, has_images, user_context, preview_json, full_json, status, paid_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)": {
    id: "6fe37aaf97a4dc176cbf",
    query: "INSERT INTO runs (id, kind, client_token, source_text, has_images, user_context, preview_json, full_json, status, paid_at, upsell_paid, created_at) VALUES ($p0, $p1, $p2, $p3, $p4, $p5, $p6, $p7, $p8, NULL, 0l, $now);",
    types: [
      "Utf8",
      "Utf8",
      "Utf8",
      "Utf8",
      "Int64",
      "Utf8",
      "Utf8",
      "Utf8",
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "INSERT INTO runs (id, kind, client_token, source_text, has_images, user_context, preview_json, full_json, status, paid_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))": {
    id: "f12e1d836090da6a5666",
    query: "INSERT INTO runs (id, kind, client_token, source_text, has_images, user_context, preview_json, full_json, status, paid_at, upsell_paid, created_at) VALUES ($p0, $p1, $p2, $p3, $p4, $p5, $p6, $p7, $p8, $now, 0l, $now);",
    types: [
      "Utf8",
      "Utf8",
      "Utf8",
      "Utf8",
      "Int64",
      "Utf8",
      "Utf8",
      "Utf8",
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "INSERT INTO subscriptions (id, order_id, product_id, email, access_code, status, expires_at) VALUES (?, ?, ?, ?, ?, 'active', datetime('now', '+' || ? || ' days'))": {
    id: "5f9f9c5499a138c0102b",
    query: 'INSERT INTO subscriptions (id, order_id, product_id, email, access_code, status, expires_at, starts_at) VALUES ($p0, $p1, $p2, $p3, $p4, "active"u, $expiry, $now);',
    types: [
      "Utf8",
      "Int64",
      "Utf8",
      "Utf8",
      "Utf8?",
      "Int64"
    ],
    auto: [
      [
        "expiry",
        5
      ]
    ],
    guard: null,
    select: false
  },
  "INSERT OR IGNORE INTO telegram_sessions (telegram_user_id, mode) VALUES (?, 'document')": {
    id: "ed365e0b73fe7ff79080",
    query: 'INSERT INTO telegram_sessions (telegram_user_id, mode, updated_at) VALUES ($p0, "document"u, $now);',
    types: [
      "Utf8"
    ],
    auto: [],
    guard: "telegram_sessions",
    select: false
  },
  "INSERT OR IGNORE INTO telegram_trials (telegram_user_id, run_id) VALUES (?, ?)": {
    id: "c8c1b92f8f0f9e4eb36c",
    query: "INSERT INTO telegram_trials (telegram_user_id, run_id, created_at) VALUES ($p0, $p1, $now);",
    types: [
      "Utf8",
      "Utf8?"
    ],
    auto: [],
    guard: "telegram_trials",
    select: false
  },
  "SELECT * FROM orders WHERE id = ?": {
    id: "d38d7a7c8744c802ab1c",
    query: "SELECT * FROM orders WHERE id = $p0;",
    types: [
      "Int64"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT COUNT(*) AS cnt FROM free_trials WHERE ip_hash = ? AND created_at > datetime('now', '-24 hours')": {
    id: "51110786fca379769920",
    query: "SELECT COUNT(*) AS cnt FROM free_trials WHERE ip_hash = $p0 AND created_at > $yesterday;",
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT COUNT(*) as cnt FROM products WHERE active = 1": {
    id: "96d9b0143a6d791991cd",
    query: "SELECT COUNT(*) as cnt FROM products WHERE active = 1;",
    types: [],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id FROM free_trials WHERE email = ? AND kind = ?": {
    id: "198f58301e2fb657642c",
    query: "SELECT id FROM free_trials WHERE email = $p0 AND kind = $p1;",
    types: [
      "Utf8",
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id FROM free_trials WHERE email = ? AND kind = ? LIMIT 1": {
    id: "194e1179387265bbf620",
    query: "SELECT id FROM free_trials WHERE email = $p0 AND kind = $p1 LIMIT 1;",
    types: [
      "Utf8",
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id FROM runs WHERE id = ?": {
    id: "e9e5691c36f2d49e8cf6",
    query: "SELECT id FROM runs WHERE id = $p0;",
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id FROM runs WHERE id = ? AND client_token = ?": {
    id: "20bdbfea83f7eb887b53",
    query: "SELECT id FROM runs WHERE id = $p0 AND client_token = $p1;",
    types: [
      "Utf8",
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id FROM subscriptions WHERE access_code = ? LIMIT 1": {
    id: "b3939155c7ffab641278",
    query: "SELECT id FROM subscriptions WHERE access_code = $p0 LIMIT 1;",
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id, kind, client_token, full_json, upsell_letter_json, status, upsell_paid FROM runs WHERE id = ?": {
    id: "7206672d0792346add5b",
    query: "SELECT id, kind, client_token, full_json, upsell_letter_json, status, upsell_paid FROM runs WHERE id = $p0;",
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id, kind, full_json FROM runs WHERE id = ?": {
    id: "6d6e710c1c96ac6831b2",
    query: "SELECT id, kind, full_json FROM runs WHERE id = $p0;",
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id, kind, full_json, status FROM runs WHERE id = ?": {
    id: "6cfb8d5835e70f10d9b3",
    query: "SELECT id, kind, full_json, status FROM runs WHERE id = $p0;",
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id, kind, full_json, upsell_letter_json, status, upsell_paid FROM runs WHERE id = ? AND client_token = ?": {
    id: "1e3915128f1c84ea4509",
    query: "SELECT id, kind, full_json, upsell_letter_json, status, upsell_paid FROM runs WHERE id = $p0 AND client_token = $p1;",
    types: [
      "Utf8",
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id, name, receipt_name, amount_kopecks, currency, entitlement_type, duration_days, active FROM products WHERE id = ? AND active = 1": {
    id: "ed318e7449734b493741",
    query: "SELECT id, name, receipt_name, amount_kopecks, currency, entitlement_type, duration_days, active FROM products WHERE id = $p0 AND active = 1;",
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id, product_id, status, expires_at FROM subscriptions WHERE access_code = ? AND status = 'active' AND expires_at > datetime('now')": {
    id: "1365df498679a6086cd0",
    query: 'SELECT id, product_id, status, expires_at FROM subscriptions WHERE access_code = $p0 AND status = "active"u AND expires_at > $now;',
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id, product_id, telegram_user_id, expires_at FROM subscriptions WHERE access_code = ? AND status = 'active' AND expires_at > datetime('now') LIMIT 1": {
    id: "15b6d4ae8f5d77e77963",
    query: 'SELECT id, product_id, telegram_user_id, expires_at FROM subscriptions WHERE access_code = $p0 AND status = "active"u AND expires_at > $now LIMIT 1;',
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id, product_id, telegram_user_id, expires_at FROM subscriptions WHERE order_id = ? LIMIT 1": {
    id: "7a360d8fff8199d05956",
    query: "SELECT id, product_id, telegram_user_id, expires_at FROM subscriptions WHERE order_id = $p0 LIMIT 1;",
    types: [
      "Int64"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id, product_id, telegram_user_id, expires_at FROM subscriptions WHERE telegram_user_id = ? AND product_id IN ('tg_bot_299', 'all_access_999') AND status = 'active' AND expires_at > datetime('now') ORDER BY expires_at DESC LIMIT 1": {
    id: "14c80ccb0043b5f8e423",
    query: 'SELECT id, product_id, telegram_user_id, expires_at FROM subscriptions WHERE telegram_user_id = $p0 AND product_id IN ("tg_bot_299"u, "all_access_999"u) AND status = "active"u AND expires_at > $now ORDER BY expires_at DESC LIMIT 1;',
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id, source_text, full_json, upsell_letter_json FROM runs WHERE id = ?": {
    id: "413e106d795234effdb5",
    query: "SELECT id, source_text, full_json, upsell_letter_json FROM runs WHERE id = $p0;",
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id, source_text, full_json, upsell_paid, upsell_letter_json FROM runs WHERE id = ?": {
    id: "e16d8409ff84589c4c9e",
    query: "SELECT id, source_text, full_json, upsell_paid, upsell_letter_json FROM runs WHERE id = $p0;",
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT id, source_text, full_json, upsell_paid, upsell_letter_json FROM runs WHERE id = ? AND client_token = ?": {
    id: "b184b2ffdc0eb110dfd6",
    query: "SELECT id, source_text, full_json, upsell_paid, upsell_letter_json FROM runs WHERE id = $p0 AND client_token = $p1;",
    types: [
      "Utf8",
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT last_run_id FROM telegram_sessions WHERE telegram_user_id = ?": {
    id: "fcde0b53dc4552a40448",
    query: "SELECT last_run_id FROM telegram_sessions WHERE telegram_user_id = $p0;",
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT o.id, o.product_id, o.run_id, o.email, o.amount_kopecks, o.status, o.is_test, o.access_code, o.tg_chat_id, p.entitlement_type, p.duration_days FROM orders o JOIN products p ON p.id = o.product_id WHERE o.id = ?": {
    id: "292c049900e6f53c95fc",
    query: "SELECT o.id AS id, o.product_id AS product_id, o.run_id AS run_id, o.email AS email, o.amount_kopecks AS amount_kopecks, o.status AS status, o.is_test AS is_test, o.access_code AS access_code, o.tg_chat_id AS tg_chat_id, p.entitlement_type AS entitlement_type, p.duration_days AS duration_days FROM orders o JOIN products p ON p.id = o.product_id WHERE o.id = $p0;",
    types: [
      "Int64"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT telegram_user_id FROM telegram_sessions WHERE telegram_user_id = ?": {
    id: "2186ca17862177182598",
    query: "SELECT telegram_user_id FROM telegram_sessions WHERE telegram_user_id = $p0;",
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT telegram_user_id FROM telegram_trials WHERE telegram_user_id = ?": {
    id: "fad79ff93ae257e713fa",
    query: "SELECT telegram_user_id FROM telegram_trials WHERE telegram_user_id = $p0;",
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT telegram_user_id FROM telegram_trials WHERE telegram_user_id = ? LIMIT 1": {
    id: "a62ea9386094c08d9997",
    query: "SELECT telegram_user_id FROM telegram_trials WHERE telegram_user_id = $p0 LIMIT 1;",
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "SELECT telegram_user_id, mode, email, awaiting_state, pending_json, last_run_id, last_update_id FROM telegram_sessions WHERE telegram_user_id = ?": {
    id: "acf0d13ddfff6d12e0bb",
    query: "SELECT telegram_user_id, mode, email, awaiting_state, pending_json, last_run_id, last_update_id FROM telegram_sessions WHERE telegram_user_id = $p0;",
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: true
  },
  "UPDATE orders SET status = 'succeeded', access_code = ?, paid_at = datetime('now') WHERE id = ?": {
    id: "033cfb3f8d6b06e9acc7",
    query: 'UPDATE orders SET status = "succeeded"u, access_code = $p0, paid_at = $now WHERE id = $p1;',
    types: [
      "Utf8?",
      "Int64"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE runs SET status = 'paid', paid_at = COALESCE(paid_at, datetime('now')) WHERE id = ?": {
    id: "9bc04c188b783453c84b",
    query: 'UPDATE runs SET status = "paid"u, paid_at = COALESCE(paid_at, $now) WHERE id = $p0;',
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE runs SET status = 'paid', paid_at = datetime('now') WHERE id = ?": {
    id: "cfe5f53b56313ee84a86",
    query: 'UPDATE runs SET status = "paid"u, paid_at = $now WHERE id = $p0;',
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE runs SET status = 'paid', upsell_paid = 1, paid_at = COALESCE(paid_at, datetime('now')) WHERE id = ?": {
    id: "16d5ade43241561f3f3d",
    query: 'UPDATE runs SET status = "paid"u, upsell_paid = 1l, paid_at = COALESCE(paid_at, $now) WHERE id = $p0;',
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE runs SET upsell_letter_json = ? WHERE id = ?": {
    id: "7a25acfd7d61050a87d6",
    query: "UPDATE runs SET upsell_letter_json = $p0 WHERE id = $p1;",
    types: [
      "Utf8",
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE runs SET upsell_paid = 1 WHERE id = ?": {
    id: "53780def717a33f34a3e",
    query: "UPDATE runs SET upsell_paid = 1l WHERE id = $p0;",
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE runs SET upsell_paid = 1, upsell_letter_json = ? WHERE id = ?": {
    id: "a511de7e71d3ef70f735",
    query: "UPDATE runs SET upsell_paid = 1l, upsell_letter_json = $p0 WHERE id = $p1;",
    types: [
      "Utf8",
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE subscriptions SET telegram_user_id = ? WHERE id = ?": {
    id: "37810ab08c028a308044",
    query: "UPDATE subscriptions SET telegram_user_id = $p0 WHERE id = $p1;",
    types: [
      "Utf8",
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE subscriptions SET telegram_user_id = COALESCE(telegram_user_id, ?) WHERE order_id = ?": {
    id: "285e824afc8fd49efbc2",
    query: "UPDATE subscriptions SET telegram_user_id = COALESCE(telegram_user_id, $p0) WHERE order_id = $p1;",
    types: [
      "Utf8",
      "Int64"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE telegram_sessions SET awaiting_state = 'email', pending_json = ?, updated_at = datetime('now') WHERE telegram_user_id = ?": {
    id: "6fd73695ecdeff29b746",
    query: 'UPDATE telegram_sessions SET awaiting_state = "email"u, pending_json = $p0, updated_at = $now WHERE telegram_user_id = $p1;',
    types: [
      "Utf8",
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE telegram_sessions SET awaiting_state = 'email', updated_at = datetime('now') WHERE telegram_user_id = ?": {
    id: "a470506bb04c12be9fe3",
    query: 'UPDATE telegram_sessions SET awaiting_state = "email"u, updated_at = $now WHERE telegram_user_id = $p0;',
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE telegram_sessions SET awaiting_state = NULL, pending_json = ?, updated_at = datetime('now') WHERE telegram_user_id = ?": {
    id: "1d80d307ef404d059490",
    query: "UPDATE telegram_sessions SET awaiting_state = NULL, pending_json = $p0, updated_at = $now WHERE telegram_user_id = $p1;",
    types: [
      "Utf8",
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE telegram_sessions SET awaiting_state = NULL, pending_json = NULL, updated_at = datetime('now') WHERE telegram_user_id = ?": {
    id: "92dad6b237c1dd728e42",
    query: "UPDATE telegram_sessions SET awaiting_state = NULL, pending_json = NULL, updated_at = $now WHERE telegram_user_id = $p0;",
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE telegram_sessions SET email = ?, awaiting_state = NULL, updated_at = datetime('now') WHERE telegram_user_id = ?": {
    id: "ea34b981558b7874d5a7",
    query: "UPDATE telegram_sessions SET email = $p0, awaiting_state = NULL, updated_at = $now WHERE telegram_user_id = $p1;",
    types: [
      "Utf8",
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE telegram_sessions SET last_run_id = ?, updated_at = datetime('now') WHERE telegram_user_id = ?": {
    id: "b2373e925232b89d5aec",
    query: "UPDATE telegram_sessions SET last_run_id = $p0, updated_at = $now WHERE telegram_user_id = $p1;",
    types: [
      "Utf8",
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE telegram_sessions SET last_update_id = ?, updated_at = datetime('now') WHERE telegram_user_id = ?": {
    id: "652e4463b406b81643d7",
    query: "UPDATE telegram_sessions SET last_update_id = $p0, updated_at = $now WHERE telegram_user_id = $p1;",
    types: [
      "Int64",
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE telegram_sessions SET mode = 'document', awaiting_state = NULL, pending_json = NULL, updated_at = datetime('now') WHERE telegram_user_id = ?": {
    id: "d0cdd0a496b428dac26c",
    query: 'UPDATE telegram_sessions SET mode = "document"u, awaiting_state = NULL, pending_json = NULL, updated_at = $now WHERE telegram_user_id = $p0;',
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  },
  "UPDATE telegram_sessions SET mode = 'letter', awaiting_state = NULL, pending_json = NULL, updated_at = datetime('now') WHERE telegram_user_id = ?": {
    id: "d295a357e00308d4458d",
    query: 'UPDATE telegram_sessions SET mode = "letter"u, awaiting_state = NULL, pending_json = NULL, updated_at = $now WHERE telegram_user_id = $p0;',
    types: [
      "Utf8"
    ],
    auto: [],
    guard: null,
    select: false
  }
};

// worker/src/storage.ts
var encoder = new TextEncoder();
var hex = (b) => Array.from(new Uint8Array(b), (v) => v.toString(16).padStart(2, "0")).join("");
var fromHex = (s) => new Uint8Array(s.match(/../g).map((x) => parseInt(x, 16)));
var YdbStorage = class {
  constructor(url, secret) {
    this.url = url;
    this.secret = secret;
  }
  url;
  secret;
  async rpc(data) {
    if (!/^https:\/\/functions\.yandexcloud\.net\/[a-z0-9]+$/.test(this.url || "") || !/^[a-f0-9]{64}$/.test(this.secret || "")) throw new Error("STORAGE_CONFIG");
    const body = JSON.stringify(data), ts = String(Date.now());
    const key = await crypto.subtle.importKey("raw", fromHex(this.secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const signature = hex(await crypto.subtle.sign("HMAC", key, encoder.encode(ts + "\n" + body)));
    const res = await fetch(this.url, { method: "POST", redirect: "manual", headers: { "Content-Type": "application/json", "X-Ded-Ts": ts, "X-Ded-Signature": signature }, body, signal: AbortSignal.timeout(15e3) });
    if (!res.ok) throw new Error("STORAGE_UNAVAILABLE");
    const payload = await res.json();
    if (!payload.ok) throw new Error("STORAGE_UNAVAILABLE");
    return payload.result;
  }
  prepare(sql) {
    const key = sql.trim().replace(/\s+/g, " ");
    const op = operations_default[key];
    if (!op) throw new Error("UNKNOWN_STORAGE_OPERATION");
    const exec = (args) => {
      if (args.length !== op.types.length) throw new Error("BAD_STORAGE_PARAMETERS");
      return this.rpc({ op: "query", id: op.id, args });
    };
    const bound = (args) => ({
      first: async () => (await exec(args)).rows[0] || null,
      run: async () => ({ success: true, meta: (await exec(args)).meta })
    });
    return { ...bound([]), bind: (...args) => bound(args) };
  }
  fulfill(id, amount, isTest) {
    return this.rpc({ op: "fulfill", id, amount, isTest });
  }
  claimFree(email, kind, runId, clientToken, ipHash) {
    return this.rpc({ op: "claimFree", email, kind, runId, clientToken, ipHash });
  }
};

// worker/src/robokassa.ts
var encoder2 = new TextEncoder();
async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder2.encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
function kopecksToOutSum(value) {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error("INVALID_AMOUNT");
  }
  return (value / 100).toFixed(2);
}
function normalizeOutSum(value) {
  if (!/^\d+(?:\.\d+)?$/.test(value)) return null;
  const [rubles, fraction = ""] = value.split(".");
  const kopecks = fraction.slice(0, 2).padEnd(2, "0");
  if (fraction.slice(2).replace(/0/g, "") !== "") return null;
  return `${rubles}.${kopecks}`;
}
function sortedShpParts(shp = {}) {
  return Object.entries(shp).filter(([key, val]) => key.startsWith("Shp_") && val !== "").sort(([left], [right]) => left.localeCompare(right)).map(([key, value]) => `${key}=${value}`);
}
async function paymentSignature(login, outSum, invId, password1, encodedReceipt, shp = {}) {
  const parts = [login, outSum, invId];
  if (encodedReceipt) parts.push(encodedReceipt);
  parts.push(password1, ...sortedShpParts(shp));
  return await sha256Hex(parts.join(":"));
}
async function resultSignature(outSum, invId, password2, shp = {}) {
  return await sha256Hex([outSum, invId, password2, ...sortedShpParts(shp)].join(":"));
}
async function successSignature(outSum, invId, password1, shp = {}) {
  return await sha256Hex([outSum, invId, password1, ...sortedShpParts(shp)].join(":"));
}
function collectShp(params) {
  const result = {};
  for (const [key, value] of params.entries()) {
    if (key.startsWith("Shp_")) result[key] = value;
  }
  return result;
}
function constantTimeEqual(left, right) {
  const a = encoder2.encode(left.toLowerCase());
  const b = encoder2.encode(right.toLowerCase());
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
function buildSmzReceipt(receiptName, amountKopecks) {
  const cleanName = receiptName.trim().slice(0, 128);
  if (!cleanName) throw new Error("EMPTY_RECEIPT_NAME");
  if (!Number.isInteger(amountKopecks) || amountKopecks <= 0) {
    throw new Error("INVALID_RECEIPT_SUM");
  }
  return JSON.stringify({
    items: [
      {
        name: cleanName,
        quantity: 1,
        sum: amountKopecks / 100,
        payment_method: "full_payment",
        payment_object: "service",
        tax: "none"
      }
    ]
  });
}

// worker/src/llm.ts
var OPENAI_URL = "https://api.openai.com/v1/responses";
var DOCUMENT_RESULT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "document_type",
    "title",
    "summary",
    "plain_points",
    "deadlines",
    "amounts",
    "risks",
    "next_steps",
    "uncertainties"
  ],
  properties: {
    document_type: {
      type: "string",
      enum: ["bill", "notice", "contract", "letter", "medical", "bank", "instruction", "other"]
    },
    title: { type: "string", minLength: 1 },
    summary: { type: "string", minLength: 1 },
    plain_points: { type: "array", items: { type: "string" } },
    deadlines: { type: "array", items: { type: "string" } },
    amounts: { type: "array", items: { type: "string" } },
    risks: { type: "array", items: { type: "string" } },
    next_steps: { type: "array", items: { type: "string" } },
    uncertainties: { type: "array", items: { type: "string" } }
  }
};
var LETTER_RESULT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "subject",
    "opening",
    "key_points",
    "missing_info",
    "body",
    "attachments",
    "checks_before_send",
    "sending_steps"
  ],
  properties: {
    subject: { type: "string", minLength: 1 },
    opening: { type: "string", minLength: 1 },
    key_points: { type: "array", items: { type: "string" } },
    missing_info: { type: "array", items: { type: "string" } },
    body: { type: "string", minLength: 1 },
    attachments: { type: "array", items: { type: "string" } },
    checks_before_send: { type: "array", items: { type: "string" } },
    sending_steps: { type: "array", items: { type: "string" } }
  }
};
var GOAL_INSTRUCTIONS = {
  plain: "\u0413\u043B\u0430\u0432\u043D\u044B\u0439 \u0430\u043A\u0446\u0435\u043D\u0442 \u0432 summary: \u043F\u0440\u043E\u0441\u0442\u044B\u043C \u0447\u0435\u043B\u043E\u0432\u0435\u0447\u0435\u0441\u043A\u0438\u043C \u044F\u0437\u044B\u043A\u043E\u043C \u043E\u0431\u044A\u044F\u0441\u043D\u0438, \u0447\u0442\u043E \u044D\u0442\u043E \u0437\u0430 \u0431\u0443\u043C\u0430\u0433\u0430, \u043E\u0442 \u043A\u043E\u0433\u043E \u043E\u043D\u0430, \u043A\u0430\u043A\u0438\u0435 \u0441\u0443\u043C\u043C\u044B \u0438 \u0441\u0440\u043E\u043A\u0438 \u0432 \u043D\u0435\u0439 \u0443\u043A\u0430\u0437\u0430\u043D\u044B.",
  wants: "\u0413\u043B\u0430\u0432\u043D\u044B\u0439 \u0430\u043A\u0446\u0435\u043D\u0442 \u0432 summary: \u043F\u0440\u044F\u043C\u043E \u043E\u0442\u0432\u0435\u0442\u044C, \u043A\u0442\u043E, \u0447\u0435\u0433\u043E \u0438\u043C\u0435\u043D\u043D\u043E \u043E\u0442 \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0430 \u0445\u043E\u0447\u0435\u0442 \u0438\u043B\u0438 \u0442\u0440\u0435\u0431\u0443\u0435\u0442, \u043A\u0430\u043A\u0443\u044E \u0441\u0443\u043C\u043C\u0443 \u0438\u043B\u0438 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435 \u0436\u0434\u0451\u0442 \u0438 \u043A \u043A\u0430\u043A\u043E\u043C\u0443 \u0441\u0440\u043E\u043A\u0443.",
  actions: "\u0413\u043B\u0430\u0432\u043D\u044B\u0439 \u0430\u043A\u0446\u0435\u043D\u0442 \u0432 summary: \u043D\u0430\u0437\u043E\u0432\u0438 \u0433\u043B\u0430\u0432\u043D\u043E\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435 \u0438\u043B\u0438 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0443, \u0441 \u043A\u043E\u0442\u043E\u0440\u043E\u0439 \u0441\u0442\u043E\u0438\u0442 \u043D\u0430\u0447\u0430\u0442\u044C \u043F\u0440\u044F\u043C\u043E \u0441\u0435\u0439\u0447\u0430\u0441, \u0441 \u0443\u0447\u0451\u0442\u043E\u043C \u0442\u043E\u0447\u043D\u044B\u0445 \u0441\u0443\u043C\u043C \u0438 \u0441\u0440\u043E\u043A\u043E\u0432 \u0438\u0437 \u0442\u0435\u043A\u0441\u0442\u0430.",
  attention: "\u0413\u043B\u0430\u0432\u043D\u044B\u0439 \u0430\u043A\u0446\u0435\u043D\u0442 \u0432 summary: \u0441\u0440\u0430\u0437\u0443 \u0432\u044B\u0434\u0435\u043B\u0438 \u0441\u0430\u043C\u044B\u0439 \u0432\u0430\u0436\u043D\u044B\u0439 \u0440\u0438\u0441\u043A, \u0441\u043F\u043E\u0440\u043D\u043E\u0435 \u043C\u0435\u0441\u0442\u043E, \u043F\u0435\u043D\u044E \u0438\u043B\u0438 \u0441\u043A\u0440\u044B\u0442\u043E\u0435 \u0443\u0441\u043B\u043E\u0432\u0438\u0435, \u043A\u043E\u0442\u043E\u0440\u043E\u0435 \u043D\u0435\u043B\u044C\u0437\u044F \u043F\u0440\u043E\u043F\u0443\u0441\u0442\u0438\u0442\u044C, \u0441 \u0442\u043E\u0447\u043D\u044B\u043C\u0438 \u0446\u0438\u0444\u0440\u0430\u043C\u0438."
};
function extractGoalHint(userContext) {
  const match = userContext.match(/Фокус:\s*(plain|wants|actions|attention)/i);
  const code = match ? match[1].toLowerCase() : "plain";
  return GOAL_INSTRUCTIONS[code] || GOAL_INSTRUCTIONS.plain;
}
function buildUserContent(input, extraPrompt) {
  const parts = [
    {
      type: "input_text",
      text: [
        extraPrompt,
        input.userContext ? `\u041A\u043E\u043D\u0442\u0435\u043A\u0441\u0442 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F: ${input.userContext}` : "",
        input.text ? `\u0422\u0435\u043A\u0441\u0442 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430 / \u0441\u0438\u0442\u0443\u0430\u0446\u0438\u0438:
${input.text}` : ""
      ].filter(Boolean).join("\n\n")
    }
  ];
  for (const img of input.images.slice(0, 10)) {
    if (typeof img === "string" && img.startsWith("data:image/")) {
      parts.push({ type: "input_image", image_url: img });
    }
  }
  for (const file of (input.files || []).slice(0, 3)) {
    if (file && typeof file.fileData === "string" && file.fileData.startsWith("data:application/pdf;base64,")) {
      parts.push({
        type: "input_file",
        filename: file.filename || "document.pdf",
        file_data: file.fileData
      });
    }
  }
  return parts;
}
async function callOpenAIJson(apiKey, model, instructions, content, schemaDef) {
  const textFormat = schemaDef ? {
    format: {
      type: "json_schema",
      name: schemaDef.name,
      strict: true,
      schema: schemaDef.schema
    }
  } : { format: { type: "json_object" } };
  const response = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      store: false,
      instructions,
      input: [{ role: "user", content }],
      text: textFormat
    })
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`OPENAI_HTTP_${response.status}: ${errText.slice(0, 200)}`);
  }
  const data = await response.json();
  const rawText = data.output_text || data.output?.flatMap((o) => o.content ?? []).map((c) => c.text ?? "").join("") || "";
  if (!rawText) throw new Error("OPENAI_EMPTY_RESPONSE");
  return JSON.parse(rawText);
}
async function runDocumentAnalysis(apiKey, model, input) {
  const goalHint = extractGoalHint(input.userContext);
  const instructions = [
    "\u0422\u044B \u043F\u043E\u043C\u043E\u0433\u0430\u0435\u0448\u044C \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0443 45+ \u0441\u043F\u043E\u043A\u043E\u0439\u043D\u043E \u0438 \u0442\u043E\u0447\u043D\u043E \u0440\u0430\u0437\u043E\u0431\u0440\u0430\u0442\u044C\u0441\u044F \u0432 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0435 \u0438\u043B\u0438 \u0444\u043E\u0442\u043E \u0441 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0430.",
    "\u041F\u0438\u0448\u0438 \u043F\u0440\u043E\u0441\u0442\u044B\u043C \u0440\u0443\u0441\u0441\u043A\u0438\u043C \u044F\u0437\u044B\u043A\u043E\u043C, \u043A\u043E\u0440\u043E\u0442\u043A\u0438\u043C\u0438 \u043F\u043E\u043D\u044F\u0442\u043D\u044B\u043C\u0438 \u0444\u0440\u0430\u0437\u0430\u043C\u0438, \u0431\u0435\u0437 \u043A\u0430\u043D\u0446\u0435\u043B\u044F\u0440\u0438\u0442\u0430 \u0438 \u0441\u043B\u043E\u0436\u043D\u044B\u0445 \u044E\u0440\u0438\u0434\u0438\u0447\u0435\u0441\u043A\u0438\u0445 \u0448\u0442\u0430\u043C\u043F\u043E\u0432.",
    "\u041D\u0435 \u0432\u044B\u0434\u0443\u043C\u044B\u0432\u0430\u0439 \u0444\u0430\u043A\u0442\u044B, \u0441\u0443\u043C\u043C\u044B, \u0434\u0430\u0442\u044B, \u0440\u0435\u043A\u0432\u0438\u0437\u0438\u0442\u044B \u0438 \u0441\u0442\u0430\u0442\u044C\u0438 \u0437\u0430\u043A\u043E\u043D\u0430, \u043A\u043E\u0442\u043E\u0440\u044B\u0445 \u043D\u0435\u0442 \u0432\u043E \u0432\u0445\u043E\u0434\u043D\u044B\u0445 \u0434\u0430\u043D\u043D\u044B\u0445.",
    "\u0415\u0441\u043B\u0438 \u0444\u043E\u0442\u043E \u043D\u0435\u0447\u0451\u0442\u043A\u043E\u0435, \u0447\u0430\u0441\u0442\u044C \u0442\u0435\u043A\u0441\u0442\u0430 \u043E\u0431\u0440\u0435\u0437\u0430\u043D\u0430 \u0438\u043B\u0438 \u043D\u0435 \u0445\u0432\u0430\u0442\u0430\u0435\u0442 \u043E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u0439 (\u0440\u0430\u0441\u0447\u0451\u0442\u0430, \u0434\u043E\u0433\u043E\u0432\u043E\u0440\u0430, \u043F\u043E\u043A\u0430\u0437\u0430\u043D\u0438\u0439, \u0440\u0435\u043A\u0432\u0438\u0437\u0438\u0442\u043E\u0432) - \u043F\u0440\u044F\u043C\u043E \u043F\u0435\u0440\u0435\u0447\u0438\u0441\u043B\u0438 \u044D\u0442\u043E \u0432 uncertainties.",
    goalHint,
    "\u0412 summary (2-3 \u043A\u043E\u0440\u043E\u0442\u043A\u0438\u0445 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0434\u043B\u044F \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u043E\u0433\u043E \u043F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0430) \u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u043E \u043D\u0430\u0437\u043E\u0432\u0438 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044E/\u0441\u0442\u043E\u0440\u043E\u043D\u0443, \u043A\u043B\u044E\u0447\u0435\u0432\u0443\u044E \u0441\u0443\u043C\u043C\u0443 \u0438 \u043A\u0440\u0430\u0439\u043D\u0438\u0439 \u0441\u0440\u043E\u043A \u0438\u0437 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430, \u0435\u0441\u043B\u0438 \u043E\u043D\u0438 \u0442\u0430\u043C \u0435\u0441\u0442\u044C.",
    "\u0412 next_steps \u043D\u0435 \u0441\u043E\u0432\u0435\u0442\u0443\u0439 \u0431\u0435\u0437\u0434\u0443\u043C\u043D\u043E \u043E\u043F\u043B\u0430\u0447\u0438\u0432\u0430\u0442\u044C \u0441\u043F\u043E\u0440\u043D\u0443\u044E \u0434\u043E\u043F\u043B\u0430\u0442\u0443, \u0448\u0442\u0440\u0430\u0444 \u0438\u043B\u0438 \u043F\u0435\u0440\u0435\u0440\u0430\u0441\u0447\u0451\u0442: \u0435\u0441\u043B\u0438 \u043D\u0435 \u043F\u043E\u043A\u0430\u0437\u0430\u043D\u043E \u043E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u0435 \u0438\u043B\u0438 \u0440\u0430\u0441\u0447\u0451\u0442, \u043F\u0435\u0440\u0432\u044B\u043C \u0448\u0430\u0433\u043E\u043C \u043F\u0440\u0435\u0434\u043B\u0430\u0433\u0430\u0439 \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0440\u0430\u0441\u0447\u0451\u0442, \u0437\u0430\u043F\u0440\u043E\u0441\u0438\u0442\u044C \u0434\u0435\u0442\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u044E \u0438\u043B\u0438 \u0441\u0432\u0435\u0440\u0438\u0442\u044C \u043F\u043E\u043A\u0430\u0437\u0430\u043D\u0438\u044F \u0434\u043E \u043A\u0440\u0430\u0439\u043D\u0435\u0433\u043E \u0441\u0440\u043E\u043A\u0430.",
    "\u0414\u043B\u044F \u043C\u0435\u0434\u0438\u0446\u0438\u043D\u0441\u043A\u0438\u0445 \u0431\u0443\u043C\u0430\u0433 (medical) \u043F\u0440\u044F\u043C\u043E \u043D\u0430\u043F\u043E\u043C\u0438\u043D\u0430\u0439 \u043E\u0431\u0441\u0443\u0434\u0438\u0442\u044C \u0432\u044B\u0432\u043E\u0434\u044B \u0441 \u043B\u0435\u0447\u0430\u0449\u0438\u043C \u0432\u0440\u0430\u0447\u043E\u043C \u0438 \u043D\u0435 \u043C\u0435\u043D\u044F\u0442\u044C \u043B\u0435\u0447\u0435\u043D\u0438\u0435 \u0441\u0430\u043C\u043E\u0441\u0442\u043E\u044F\u0442\u0435\u043B\u044C\u043D\u043E."
  ].join(" ");
  const full = await callOpenAIJson(
    apiKey,
    model,
    instructions,
    buildUserContent(input, "\u0420\u0430\u0437\u0431\u0435\u0440\u0438 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u0439 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442 \u0438\u043B\u0438 \u0444\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u0438 \u0441\u0442\u0440\u043E\u0433\u043E \u043F\u043E \u0441\u0445\u0435\u043C\u0435."),
    { name: "document_analyzer_result", schema: DOCUMENT_RESULT_SCHEMA }
  );
  const summaryText = Array.isArray(full.summary) ? full.summary.join(" ") : String(full.summary || "\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u0430\u043D.");
  full.summary = summaryText;
  const preview = {
    title: full.title || "\u0420\u0430\u0437\u0431\u043E\u0440 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430",
    summary: summaryText,
    risks_count: Array.isArray(full.risks) ? full.risks.length : 0,
    actions_count: Array.isArray(full.next_steps) ? full.next_steps.length : 0,
    deadlines_count: Array.isArray(full.deadlines) ? full.deadlines.length : 0,
    amounts_count: Array.isArray(full.amounts) ? full.amounts.length : 0
  };
  return { preview, full };
}
async function runLetterDraft(apiKey, model, input) {
  const instructions = [
    "\u0422\u044B \u043F\u043E\u043C\u043E\u0433\u0430\u0435\u0448\u044C \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0443 45+ \u0441\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0441\u043F\u043E\u043A\u043E\u0439\u043D\u043E\u0435, \u0442\u0432\u0451\u0440\u0434\u043E\u0435 \u0438 \u0433\u0440\u0430\u043C\u043E\u0442\u043D\u043E\u0435 \u043F\u0438\u0441\u044C\u043C\u043E, \u043F\u0440\u0435\u0442\u0435\u043D\u0437\u0438\u044E \u0438\u043B\u0438 \u043E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u0435 \u0432 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044E.",
    "\u041D\u0438\u043A\u043E\u0433\u0434\u0430 \u043D\u0435 \u043F\u0440\u0438\u0434\u0443\u043C\u044B\u0432\u0430\u0439 \u0434\u0430\u0442\u044B, \u0441\u0443\u043C\u043C\u044B, \u043D\u043E\u043C\u0435\u0440\u0430 \u0434\u043E\u0433\u043E\u0432\u043E\u0440\u043E\u0432, \u0430\u0434\u0440\u0435\u0441\u0430 \u0438\u043B\u0438 \u0441\u0442\u0430\u0442\u044C\u0438 \u0437\u0430\u043A\u043E\u043D\u0430, \u043A\u043E\u0442\u043E\u0440\u044B\u0445 \u043D\u0435\u0442 \u0432\u043E \u0432\u0445\u043E\u0434\u043D\u044B\u0445 \u0434\u0430\u043D\u043D\u044B\u0445 - \u0432\u043C\u0435\u0441\u0442\u043E \u043E\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u0443\u044E\u0449\u0438\u0445 \u0434\u0430\u043D\u043D\u044B\u0445 \u0441\u0442\u0430\u0432\u044C \u043F\u043E\u043C\u0435\u0442\u043A\u0443 \u0432 \u043A\u0432\u0430\u0434\u0440\u0430\u0442\u043D\u044B\u0445 \u0441\u043A\u043E\u0431\u043A\u0430\u0445 \u0432\u0440\u043E\u0434\u0435 [\u0443\u043A\u0430\u0437\u0430\u0442\u044C \u043D\u043E\u043C\u0435\u0440 \u0434\u043E\u0433\u043E\u0432\u043E\u0440\u0430] \u0438\u043B\u0438 [\u0443\u043A\u0430\u0437\u0430\u0442\u044C \u0434\u0430\u0442\u0443].",
    "\u041D\u0435 \u0443\u0433\u0430\u0434\u044B\u0432\u0430\u0439 \u043F\u043E\u043B \u0437\u0430\u044F\u0432\u0438\u0442\u0435\u043B\u044F: \u043F\u0438\u0448\u0438 \u0431\u0435\u0437\u043B\u0438\u0447\u043D\u044B\u043C \u0438\u043B\u0438 \u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u044B\u043C \u043E\u0431\u043E\u0440\u043E\u0442\u043E\u043C (\xAB\u041C\u043D\u043E\u044E \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u043E...\xBB, \xAB\u041F\u0440\u043E\u0448\u0443 \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C...\xBB, \xAB\u041E\u0431\u0440\u0430\u0449\u0430\u044E\u0441\u044C \u043F\u043E \u0432\u043E\u043F\u0440\u043E\u0441\u0443...\xBB), \u0435\u0441\u043B\u0438 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C \u0441\u0430\u043C \u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043B \u043F\u043E\u043B.",
    "\u0417\u0430\u043F\u0440\u0435\u0449\u0435\u043D\u044B \u0448\u0442\u0430\u043C\u043F\u044B \u0438 \u043F\u0443\u0441\u0442\u044B\u0435 \u0444\u0440\u0430\u0437\u044B \u0432\u0440\u043E\u0434\u0435 \xAB\u0432 \u043A\u0440\u0430\u0442\u0447\u0430\u0439\u0448\u0438\u0435 \u0441\u0440\u043E\u043A\u0438\xBB, \xAB\u043F\u043E\u043B\u043D\u043E\u0439 \u0438 \u043F\u0440\u043E\u0437\u0440\u0430\u0447\u043D\u043E\u0439 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u0438\xBB, \xAB\u0431\u043B\u0430\u0433\u043E\u0434\u0430\u0440\u044E \u0437\u0430 \u043F\u043E\u043D\u0438\u043C\u0430\u043D\u0438\u0435 \u0438 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u0447\u0435\u0441\u0442\u0432\u043E\xBB, \xAB\u0432 \u043F\u0435\u0440\u0435\u0432\u043E\u0434\u0435 \u043D\u0430 \u0441\u0447\u0451\u0442\xBB, \xAB\u0438\u043D\u044B\u0445 \u0448\u0442\u0440\u0430\u0444\u043D\u044B\u0445 \u0441\u0430\u043D\u043A\u0446\u0438\u0439\xBB.",
    "\u0421\u043E\u0431\u043B\u044E\u0434\u0430\u0439 \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0439 \u0442\u043E\u043D (\u0441\u043F\u043E\u043A\u043E\u0439\u043D\u043E \u0438 \u0434\u0435\u043B\u043E\u0432\u043E / \u0442\u0432\u0451\u0440\u0434\u043E \u0438 \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u043E / \u043F\u043E-\u0447\u0435\u043B\u043E\u0432\u0435\u0447\u0435\u0441\u043A\u0438 / \u043E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u043E).",
    "\u0412 opening \u043D\u0430\u043F\u0438\u0448\u0438 \u043F\u0435\u0440\u0432\u044B\u0435 2-3 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u044F \u0434\u043B\u044F \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u043E\u0433\u043E \u0444\u0440\u0430\u0433\u043C\u0435\u043D\u0442\u0430: \u0441\u0440\u0430\u0437\u0443 \u043F\u043E \u0434\u0435\u043B\u0443, \u043A\u043E\u043C\u0443 \u0438 \u0437\u0430\u0447\u0435\u043C \u043E\u0431\u0440\u0430\u0449\u0430\u0435\u043C\u0441\u044F, \u0431\u0435\u0437 \u0432\u043E\u0434\u044B.",
    "\u0412 key_points \u043F\u0435\u0440\u0435\u0447\u0438\u0441\u043B\u0438 2-5 \u043A\u043E\u043D\u043A\u0440\u0435\u0442\u043D\u044B\u0445 \u0441\u043C\u044B\u0441\u043B\u043E\u0432\u044B\u0445 \u043E\u043F\u043E\u0440 \u043F\u0438\u0441\u044C\u043C\u0430 (\u0444\u0430\u043A\u0442\u044B \u0438 \u0442\u0440\u0435\u0431\u043E\u0432\u0430\u043D\u0438\u044F, \u043D\u0430 \u043A\u043E\u0442\u043E\u0440\u044B\u0445 \u0434\u0435\u0440\u0436\u0438\u0442\u0441\u044F \u043F\u043E\u0437\u0438\u0446\u0438\u044F).",
    "\u0412 missing_info \u043F\u0435\u0440\u0435\u0447\u0438\u0441\u043B\u0438 0-4 \u043A\u043E\u043D\u043A\u0440\u0435\u0442\u043D\u044B\u0435 \u0432\u0435\u0449\u0438, \u043A\u043E\u0442\u043E\u0440\u044B\u0445 \u043D\u0435 \u0445\u0432\u0430\u0442\u0430\u0435\u0442 \u0432 \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0438 \u0438 \u0441\u0442\u043E\u0438\u0442 \u0432\u043F\u0438\u0441\u0430\u0442\u044C \u043F\u0435\u0440\u0435\u0434 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u043E\u0439 (\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440: \u043D\u043E\u043C\u0435\u0440 \u043B\u0438\u0446\u0435\u0432\u043E\u0433\u043E \u0441\u0447\u0451\u0442\u0430, \u0434\u0430\u0442\u0430 \u043A\u0432\u0438\u0442\u0430\u043D\u0446\u0438\u0438, \u0430\u0434\u0440\u0435\u0441 \u043E\u0431\u044A\u0435\u043A\u0442\u0430).",
    "\u0412 body \u0434\u0430\u0439 \u0433\u043E\u0442\u043E\u0432\u044B\u0439 \u0442\u0435\u043A\u0441\u0442 \u0441 \u0448\u0430\u043F\u043A\u043E\u0439 (\u041A\u043E\u043C\u0443: ... / \u041E\u0442: [\u0424\u0418\u041E, \u0430\u0434\u0440\u0435\u0441, \u0442\u0435\u043B\u0435\u0444\u043E\u043D \u0438\u043B\u0438 \u044D\u043B. \u043F\u043E\u0447\u0442\u0430]), \u044F\u0441\u043D\u043E\u0439 \u0441\u0442\u0440\u0443\u043A\u0442\u0443\u0440\u043E\u0439 \u0442\u0440\u0435\u0431\u043E\u0432\u0430\u043D\u0438\u0439 \u0438 \u043A\u043E\u043D\u043A\u0440\u0435\u0442\u043D\u044B\u043C \u0441\u0440\u043E\u043A\u043E\u043C \u043E\u0442\u0432\u0435\u0442\u0430 [\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, \u0432 \u0442\u0435\u0447\u0435\u043D\u0438\u0435 10 \u0440\u0430\u0431\u043E\u0447\u0438\u0445 \u0434\u043D\u0435\u0439].",
    "\u0412 checks_before_send \u0434\u0430\u0439 3-5 \u043F\u0440\u0435\u0434\u043C\u0435\u0442\u043D\u044B\u0445 \u043F\u0440\u043E\u0432\u0435\u0440\u043E\u043A \u043F\u043E \u0444\u0430\u043A\u0442\u0430\u043C \u0438\u043C\u0435\u043D\u043D\u043E \u044D\u0442\u043E\u0433\u043E \u043F\u0438\u0441\u044C\u043C\u0430 (\u043D\u0438\u043A\u0430\u043A\u0438\u0445 \u043E\u0431\u0449\u0438\u0445 \u0441\u043E\u0432\u0435\u0442\u043E\u0432 \u0432\u0440\u043E\u0434\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438 \u043E\u0440\u0444\u043E\u0433\u0440\u0430\u0444\u0438\u0438 \u0438\u043B\u0438 \u0434\u0435\u043B\u043E\u0432\u043E\u0433\u043E \u0441\u0442\u0438\u043B\u044F).",
    "\u0412 sending_steps \u0434\u0430\u0439 2-4 \u043F\u0440\u0430\u043A\u0442\u0438\u0447\u043D\u044B\u0445 \u0448\u0430\u0433\u0430, \u043A\u0430\u043A \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043F\u0438\u0441\u044C\u043C\u043E \u0438 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 (\u0447\u0435\u0440\u0435\u0437 \u043E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u044B\u0439 \u0441\u0430\u0439\u0442 \u0438\u043B\u0438 \u043B\u0438\u0447\u043D\u044B\u0439 \u043A\u0430\u0431\u0438\u043D\u0435\u0442, \u044D\u043B\u0435\u043A\u0442\u0440\u043E\u043D\u043D\u043E \u0438\u043B\u0438 \u0437\u0430\u043A\u0430\u0437\u043D\u044B\u043C \u043F\u0438\u0441\u044C\u043C\u043E\u043C \u0441 \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0435\u043C, \u0432\u0442\u043E\u0440\u043E\u0439 \u044D\u043A\u0437\u0435\u043C\u043F\u043B\u044F\u0440 \u0441 \u043E\u0442\u043C\u0435\u0442\u043A\u043E\u0439)."
  ].join(" ");
  const raw = await callOpenAIJson(
    apiKey,
    model,
    instructions,
    buildUserContent(input, "\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u044C \u043F\u0440\u043E\u0435\u043A\u0442 \u0432\u0430\u0436\u043D\u043E\u0433\u043E \u043F\u0438\u0441\u044C\u043C\u0430 \u043F\u043E \u044D\u0442\u0438\u043C \u0444\u0430\u043A\u0442\u0430\u043C \u0438 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u0430\u043C \u0441\u0442\u0440\u043E\u0433\u043E \u043F\u043E \u0441\u0445\u0435\u043C\u0435."),
    { name: "important_letter_result", schema: LETTER_RESULT_SCHEMA }
  );
  const keyPoints = Array.isArray(raw.key_points) ? raw.key_points.filter(Boolean) : [];
  const missingInfo = Array.isArray(raw.missing_info) ? raw.missing_info.filter(Boolean) : [];
  const checks = Array.isArray(raw.checks_before_send) ? raw.checks_before_send.filter(Boolean) : [];
  const body = raw.body || "";
  const opening = raw.opening || body.split(/(?<=[.!?])\s+/).slice(0, 3).join(" ").slice(0, 350);
  const preview = {
    subject: raw.subject || "\u041F\u0440\u043E\u0435\u043A\u0442 \u043E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u044F",
    opening,
    key_points: keyPoints,
    missing_info: missingInfo,
    arguments_count: keyPoints.length || Math.max(2, Math.min(5, body.split("\n\n").length)),
    checks_count: checks.length || 3
  };
  const full = {
    subject: raw.subject || "\u041F\u0440\u043E\u0435\u043A\u0442 \u043E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u044F",
    key_points: keyPoints,
    missing_info: missingInfo,
    body,
    attachments: Array.isArray(raw.attachments) ? raw.attachments.filter(Boolean) : [],
    checks_before_send: checks,
    sending_steps: Array.isArray(raw.sending_steps) ? raw.sending_steps.filter(Boolean) : []
  };
  return { preview, full };
}

// worker/src/orders.ts
async function createCheckoutOrder(env, input) {
  const email = String(input.email || "").trim().toLowerCase();
  const productId = String(input.productId || "").trim();
  const runId = input.runId ? String(input.runId).trim() : null;
  const tgChatId = input.tgChatId ? String(input.tgChatId).trim() : null;
  const product = await env.DB.prepare(
    "SELECT id, name, receipt_name, amount_kopecks, currency, entitlement_type, duration_days, active FROM products WHERE id = ? AND active = 1"
  ).bind(productId).first();
  if (!product) {
    return { ok: false, status: 404, error: "PRODUCT_NOT_FOUND", message: "\u0412\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0439 \u0442\u0430\u0440\u0438\u0444 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D." };
  }
  if (product.entitlement_type === "run_unlock" || product.entitlement_type === "upsell_letter") {
    if (!runId) {
      return { ok: false, status: 400, error: "RUN_REQUIRED", message: "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442 \u0438\u043B\u0438 \u043E\u043F\u0438\u0448\u0438\u0442\u0435 \u0441\u0438\u0442\u0443\u0430\u0446\u0438\u044E." };
    }
    const runRow = tgChatId ? await env.DB.prepare("SELECT id FROM runs WHERE id = ?").bind(runId).first() : await env.DB.prepare("SELECT id FROM runs WHERE id = ? AND client_token = ?").bind(runId, input.clientToken || "").first();
    if (!runRow) {
      return { ok: false, status: 404, error: "RUN_NOT_FOUND", message: "\u0427\u0435\u0440\u043D\u043E\u0432\u0438\u043A \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D. \u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442 \u0435\u0449\u0451 \u0440\u0430\u0437." };
    }
  }
  const isTest = env.APP_ENV !== "production";
  const login = env.ROBOKASSA_MERCHANT_LOGIN?.trim() || "";
  const password1 = (isTest ? env.ROBOKASSA_TEST_PASSWORD_1 : env.ROBOKASSA_PASSWORD_1)?.trim() || "";
  if (!login || !password1) {
    return { ok: false, status: 500, error: "SERVER_CONFIG", message: "\u041E\u043F\u043B\u0430\u0442\u0430 \u043F\u043E\u043A\u0430 \u043D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D\u0430." };
  }
  const insertResult = await env.DB.prepare(
    `INSERT INTO orders (product_id, run_id, email, amount_kopecks, status, is_test, tg_chat_id)
     VALUES (?, ?, ?, ?, 'pending', ?, ?)`
  ).bind(product.id, runId, email, product.amount_kopecks, isTest ? 1 : 0, tgChatId).run();
  const orderId = String(insertResult.meta.last_row_id);
  const outSum = kopecksToOutSum(product.amount_kopecks);
  const receipt = buildSmzReceipt(product.receipt_name, product.amount_kopecks);
  const encodedReceipt = encodeURIComponent(receipt);
  const shp = runId ? { Shp_run: runId } : {};
  const signature = await paymentSignature(login, outSum, orderId, password1, encodedReceipt, shp);
  const paymentUrl = new URL("https://auth.robokassa.ru/Merchant/Index.aspx");
  paymentUrl.searchParams.set("MerchantLogin", login);
  paymentUrl.searchParams.set("OutSum", outSum);
  paymentUrl.searchParams.set("InvId", orderId);
  paymentUrl.searchParams.set("Description", product.name);
  paymentUrl.searchParams.set("Email", email);
  paymentUrl.searchParams.set("Receipt", encodedReceipt);
  for (const [k, v] of Object.entries(shp)) paymentUrl.searchParams.set(k, v);
  paymentUrl.searchParams.set("SignatureValue", signature);
  if (isTest) paymentUrl.searchParams.set("IsTest", "1");
  return {
    ok: true,
    payment_url: paymentUrl.toString(),
    order_id: orderId,
    product_id: product.id,
    amount_kopecks: product.amount_kopecks
  };
}

// worker/src/docx.ts
var EOCD_SIG = 101010256;
var CD_SIG = 33639248;
var LFH_SIG = 67324752;
function decodeXmlEntities(text) {
  return text.replace(/&#x([0-9a-fA-F]+);/g, (_, hex2) => {
    const code = parseInt(hex2, 16);
    return Number.isFinite(code) ? String.fromCodePoint(code) : "";
  }).replace(/&#(\d+);/g, (_, dec) => {
    const code = parseInt(dec, 10);
    return Number.isFinite(code) ? String.fromCodePoint(code) : "";
  }).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}
function xmlToPlainText(xml) {
  const withBreaks = xml.replace(/<w:tab\b[^>]*\/>/g, "	").replace(/<w:(?:br|cr)\b[^>]*\/>/g, "\n").replace(/<\/w:tc>/g, " | ").replace(/<\/w:(?:p|tr)>/g, "\n").replace(/<[^>]+>/g, "");
  return decodeXmlEntities(withBreaks).replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n[ \t]+/g, "\n").replace(/[ \t]*\|[ \t]*\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
async function inflateRaw(data) {
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  const out = await new Response(stream).arrayBuffer();
  return new Uint8Array(out);
}
function parseCentralDirectory(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const minPos = Math.max(0, bytes.length - 65557);
  let eocdOffset = -1;
  for (let pos = bytes.length - 22; pos >= minPos; pos--) {
    if (view.getUint32(pos, true) === EOCD_SIG) {
      const commentLen = view.getUint16(pos + 20, true);
      if (pos + 22 + commentLen === bytes.length) {
        eocdOffset = pos;
        break;
      }
    }
  }
  if (eocdOffset < 0) throw new Error("INVALID_DOCX_ARCHIVE");
  const entryCount = view.getUint16(eocdOffset + 10, true);
  let offset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder("utf-8");
  const entries = [];
  for (let i = 0; i < entryCount; i++) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== CD_SIG) break;
    const compressionMethod = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const fileNameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    const localHeaderOffset = view.getUint32(offset + 42, true);
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + fileNameLen));
    entries.push({ name, compressionMethod, compressedSize, localHeaderOffset });
    offset += 46 + fileNameLen + extraLen + commentLen;
  }
  return entries;
}
async function readZipEntryText(bytes, entry) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const lfh = entry.localHeaderOffset;
  if (lfh + 30 > bytes.length || view.getUint32(lfh, true) !== LFH_SIG) {
    throw new Error("INVALID_DOCX_ENTRY");
  }
  const lfNameLen = view.getUint16(lfh + 26, true);
  const lfExtraLen = view.getUint16(lfh + 28, true);
  const dataStart = lfh + 30 + lfNameLen + lfExtraLen;
  const dataEnd = dataStart + entry.compressedSize;
  if (dataEnd > bytes.length) throw new Error("INVALID_DOCX_SIZE");
  const slice = bytes.subarray(dataStart, dataEnd);
  let raw;
  if (entry.compressionMethod === 0) {
    raw = slice;
  } else if (entry.compressionMethod === 8) {
    raw = await inflateRaw(slice);
  } else {
    throw new Error("UNSUPPORTED_DOCX_COMPRESSION");
  }
  return new TextDecoder("utf-8").decode(raw);
}
async function extractDocxText(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const entries = parseCentralDirectory(bytes);
  const mainEntry = entries.find((e) => e.name === "word/document.xml");
  if (!mainEntry) throw new Error("DOCX_DOCUMENT_XML_NOT_FOUND");
  const parts = [];
  const mainXml = await readZipEntryText(bytes, mainEntry);
  const mainText = xmlToPlainText(mainXml);
  if (mainText) parts.push(mainText);
  const footnoteEntry = entries.find((e) => e.name === "word/footnotes.xml");
  if (footnoteEntry) {
    const fnXml = await readZipEntryText(bytes, footnoteEntry);
    const fnText = xmlToPlainText(fnXml);
    if (fnText) parts.push(fnText);
  }
  return parts.join("\n\n").trim();
}

// worker/src/telegram.ts
var MAX_DOWNLOAD_BYTES = 8 * 1024 * 1024;
var TG_API_BASE = "https://api.telegram.org";
var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var ALLOWED_BOT_PRODUCTS = /* @__PURE__ */ new Set([
  "doc_explain_299",
  "letter_full_299",
  "letter_upsell_99",
  "tg_bot_299",
  "all_access_999"
]);
function escapeHtml(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 32768;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}
async function tgCall(token, method, payload) {
  const res = await fetch(`${TG_API_BASE}/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return res.json().catch(() => ({ ok: false }));
}
function splitTelegramText(text, maxLen = 3800) {
  if (text.length <= maxLen) return [text];
  const chunks = [];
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
async function sendHtml(token, chatId, html, replyMarkup) {
  const parts = splitTelegramText(html);
  for (let i = 0; i < parts.length; i++) {
    const isLast = i === parts.length - 1;
    await tgCall(token, "sendMessage", {
      chat_id: chatId,
      text: parts[i],
      parse_mode: "HTML",
      disable_web_page_preview: true,
      ...isLast && replyMarkup ? { reply_markup: replyMarkup } : {}
    });
  }
}
async function downloadTelegramFile(token, fileId) {
  const info = await tgCall(token, "getFile", { file_id: fileId });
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
async function transcribeVoice(apiKey, buffer, fileName, mimeType) {
  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mimeType || "audio/ogg" }), fileName || "voice.ogg");
  form.append("model", "whisper-1");
  form.append("language", "ru");
  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form
  });
  if (!res.ok) throw new Error(`OPENAI_AUDIO_${res.status}`);
  const data = await res.json();
  return (data.text || "").trim();
}
function mainMenuKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: "\u0420\u0430\u0437\u043E\u0431\u0440\u0430\u0442\u044C \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442", callback_data: "mode:document" },
        { text: "\u041D\u0430\u043F\u0438\u0441\u0430\u0442\u044C \u043F\u0438\u0441\u044C\u043C\u043E", callback_data: "mode:letter" }
      ],
      [
        { text: "\u0412\u0432\u0435\u0441\u0442\u0438 \u043A\u043E\u0434 \u0434\u043E\u0441\u0442\u0443\u043F\u0430", callback_data: "action:enter_code" },
        { text: "\u0422\u0430\u0440\u0438\u0444\u044B (99 / 399 / 999 \u20BD)", callback_data: "action:plans" }
      ]
    ]
  };
}
function plansKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "\u0411\u0435\u0437\u043B\u0438\u043C\u0438\u0442 \u0432 \u0431\u043E\u0442\u0435 \u043D\u0430 30 \u0434\u043D\u0435\u0439 \u2014 399 \u20BD", callback_data: "pay:tg_bot_299" }],
      [{ text: "\u0410\u0431\u043E\u043D\u0435\u043C\u0435\u043D\u0442 \xAB\u0412\u0441\u0451 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u043E\xBB \u2014 999 \u20BD", callback_data: "pay:all_access_999" }],
      [{ text: "\u0423 \u043C\u0435\u043D\u044F \u0443\u0436\u0435 \u0435\u0441\u0442\u044C \u043A\u043E\u0434", callback_data: "action:enter_code" }]
    ]
  };
}
function previewPaywallKeyboard(kind) {
  const singleProduct = kind === "letter" ? "letter_full_299" : "doc_explain_299";
  const singleLabel = kind === "letter" ? "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043F\u043E\u043B\u043D\u043E\u0435 \u043F\u0438\u0441\u044C\u043C\u043E \u2014 99 \u20BD" : "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043F\u043E\u043B\u043D\u044B\u0439 \u0440\u0430\u0437\u0431\u043E\u0440 \u2014 99 \u20BD";
  return {
    inline_keyboard: [
      [{ text: singleLabel, callback_data: `pay:${singleProduct}` }],
      [{ text: "\u0411\u0435\u0437\u043B\u0438\u043C\u0438\u0442 \u0432 \u0431\u043E\u0442\u0435 \u043D\u0430 30 \u0434\u043D\u0435\u0439 \u2014 399 \u20BD", callback_data: "pay:tg_bot_299" }],
      [{ text: "\u0410\u0431\u043E\u043D\u0435\u043C\u0435\u043D\u0442 \xAB\u0412\u0441\u0451 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u043E\xBB \u2014 999 \u20BD", callback_data: "pay:all_access_999" }],
      [{ text: "\u0423 \u043C\u0435\u043D\u044F \u0443\u0436\u0435 \u0435\u0441\u0442\u044C \u043A\u043E\u0434", callback_data: "action:enter_code" }]
    ]
  };
}
function upsellPaywallKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u0438\u0442\u044C \u043E\u0442\u0432\u0435\u0442\u043D\u043E\u0435 \u043F\u0438\u0441\u044C\u043C\u043E \u2014 99 \u20BD", callback_data: "pay:letter_upsell_99" }],
      [{ text: "\u0411\u0435\u0437\u043B\u0438\u043C\u0438\u0442 \u0432 \u0431\u043E\u0442\u0435 \u043D\u0430 30 \u0434\u043D\u0435\u0439 \u2014 399 \u20BD", callback_data: "pay:tg_bot_299" }],
      [{ text: "\u0410\u0431\u043E\u043D\u0435\u043C\u0435\u043D\u0442 \xAB\u0412\u0441\u0451 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u043E\xBB \u2014 999 \u20BD", callback_data: "pay:all_access_999" }],
      [{ text: "\u0423 \u043C\u0435\u043D\u044F \u0443\u0436\u0435 \u0435\u0441\u0442\u044C \u043A\u043E\u0434", callback_data: "action:enter_code" }]
    ]
  };
}
function docResultKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "\u041D\u0430\u043F\u0438\u0441\u0430\u0442\u044C \u043E\u0442\u0432\u0435\u0442\u043D\u043E\u0435 \u043F\u0438\u0441\u044C\u043C\u043E \u043F\u043E \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0443", callback_data: "action:upsell_letter" }],
      [{ text: "\u041F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0438\u0442\u044C\u0441\u044F \u043D\u0430 \u043D\u043E\u0432\u043E\u0435 \u043F\u0438\u0441\u044C\u043C\u043E", callback_data: "mode:letter" }]
    ]
  };
}
function productLabel(productId) {
  switch (productId) {
    case "doc_explain_299":
      return { title: "\u041F\u043E\u043B\u043D\u044B\u0439 \u0440\u0430\u0437\u0431\u043E\u0440 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430", priceRub: 99 };
    case "letter_full_299":
      return { title: "\u041F\u043E\u043B\u043D\u044B\u0439 \u0442\u0435\u043A\u0441\u0442 \u043F\u0438\u0441\u044C\u043C\u0430", priceRub: 99 };
    case "letter_upsell_99":
      return { title: "\u041E\u0442\u0432\u0435\u0442\u043D\u043E\u0435 \u043F\u0438\u0441\u044C\u043C\u043E \u043F\u043E \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0443", priceRub: 99 };
    case "tg_bot_299":
      return { title: "\u041F\u043E\u043C\u043E\u0449\u043D\u0438\u043A \u0432 Telegram \u043D\u0430 30 \u0434\u043D\u0435\u0439", priceRub: 399 };
    case "all_access_999":
      return { title: "\u0410\u0431\u043E\u043D\u0435\u043C\u0435\u043D\u0442 \xAB\u0412\u0441\u0451 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u043E\xBB \u043D\u0430 30 \u0434\u043D\u0435\u0439", priceRub: 999 };
    default:
      return { title: "\u041E\u043F\u043B\u0430\u0442\u0430 \u0441\u0435\u0440\u0432\u0438\u0441\u0430", priceRub: 99 };
  }
}
async function getActiveSubscription(env, tgUserId) {
  return env.DB.prepare(
    `SELECT id, product_id, telegram_user_id, expires_at
     FROM subscriptions
     WHERE telegram_user_id = ?
       AND product_id IN ('tg_bot_299', 'all_access_999')
       AND status = 'active'
       AND expires_at > datetime('now')
     ORDER BY expires_at DESC
     LIMIT 1`
  ).bind(tgUserId).first();
}
async function hasUsedTrial(env, tgUserId) {
  const row = await env.DB.prepare("SELECT telegram_user_id FROM telegram_trials WHERE telegram_user_id = ? LIMIT 1").bind(tgUserId).first();
  return Boolean(row);
}
async function getOrInitSession(env, tgUserId) {
  await env.DB.prepare(
    `INSERT OR IGNORE INTO telegram_sessions (telegram_user_id, mode) VALUES (?, 'document')`
  ).bind(tgUserId).run();
  return env.DB.prepare(
    "SELECT telegram_user_id, mode, email, awaiting_state, pending_json, last_run_id, last_update_id FROM telegram_sessions WHERE telegram_user_id = ?"
  ).bind(tgUserId).first();
}
async function clearPendingState(env, tgUserId) {
  await env.DB.prepare(
    "UPDATE telegram_sessions SET awaiting_state = NULL, pending_json = NULL, updated_at = datetime('now') WHERE telegram_user_id = ?"
  ).bind(tgUserId).run();
}
async function bindAccessCode(env, tgUserId, code) {
  const sub = await env.DB.prepare(
    `SELECT id, product_id, telegram_user_id, expires_at
     FROM subscriptions
     WHERE access_code = ?
       AND status = 'active'
       AND expires_at > datetime('now')
     LIMIT 1`
  ).bind(code).first();
  if (!sub) {
    return {
      ok: false,
      message: "\u041A\u043E\u0434 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D \u0438\u043B\u0438 \u0441\u0440\u043E\u043A \u0435\u0433\u043E \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044F \u0437\u0430\u043A\u043E\u043D\u0447\u0438\u043B\u0441\u044F. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 6 \u0446\u0438\u0444\u0440 \u0438\u043B\u0438 \u043E\u0444\u043E\u0440\u043C\u0438\u0442\u0435 \u0434\u043E\u0441\u0442\u0443\u043F \u043F\u0440\u044F\u043C\u043E \u0437\u0434\u0435\u0441\u044C \u043F\u043E \u043A\u043D\u043E\u043F\u043A\u0435 \u043D\u0438\u0436\u0435."
    };
  }
  if (sub.product_id !== "tg_bot_299" && sub.product_id !== "all_access_999") {
    return {
      ok: false,
      message: "\u042D\u0442\u043E\u0442 \u043A\u043E\u0434 \u043D\u0435 \u043F\u043E\u0434\u0445\u043E\u0434\u0438\u0442 \u0434\u043B\u044F Telegram-\u0431\u043E\u0442\u0430."
    };
  }
  if (sub.telegram_user_id && sub.telegram_user_id !== tgUserId) {
    return {
      ok: false,
      message: "\u042D\u0442\u043E\u0442 \u043A\u043E\u0434 \u0443\u0436\u0435 \u043F\u0440\u0438\u0432\u044F\u0437\u0430\u043D \u043A \u0434\u0440\u0443\u0433\u043E\u043C\u0443 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0443 Telegram. \u041E\u0434\u0438\u043D \u043A\u043E\u0434 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u0435\u0442 \u0434\u043B\u044F \u043E\u0434\u043D\u043E\u0433\u043E \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F."
    };
  }
  if (!sub.telegram_user_id) {
    await env.DB.prepare("UPDATE subscriptions SET telegram_user_id = ? WHERE id = ?").bind(tgUserId, sub.id).run();
  }
  const until = String(sub.expires_at || "").slice(0, 10);
  const label = sub.product_id === "all_access_999" ? "\u0410\u0431\u043E\u043D\u0435\u043C\u0435\u043D\u0442 \xAB\u0412\u0441\u0451 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u043E\xBB" : "\u0414\u043E\u0441\u0442\u0443\u043F \u043A \u043F\u043E\u043C\u043E\u0449\u043D\u0438\u043A\u0443 \u0432 Telegram";
  return {
    ok: true,
    message: `${label} \u0430\u043A\u0442\u0438\u0432\u0438\u0440\u043E\u0432\u0430\u043D \u0434\u043E ${until}.

\u041F\u0440\u0438\u0448\u043B\u0438\u0442\u0435 \u0444\u043E\u0442\u043E, PDF, Word (.docx), \u0442\u0435\u043A\u0441\u0442 \u0438\u043B\u0438 \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u2014 \u0441\u0440\u0430\u0437\u0443 \u0440\u0430\u0437\u0431\u0435\u0440\u0443.`
  };
}
function formatList(title, items) {
  if (!items || !items.length) return "";
  return `

<b>${escapeHtml(title)}</b>
` + items.map((item) => `\u2022 ${escapeHtml(item)}`).join("\n");
}
function formatDocMessage(doc) {
  return `<b>${escapeHtml(doc.title || "\u0420\u0430\u0437\u0431\u043E\u0440 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430")}</b>

${escapeHtml(doc.summary || "")}` + formatList("\u0413\u043B\u0430\u0432\u043D\u043E\u0435 \u043F\u0440\u043E\u0441\u0442\u044B\u043C\u0438 \u0441\u043B\u043E\u0432\u0430\u043C\u0438", doc.plain_points) + formatList("\u0421\u0440\u043E\u043A\u0438", doc.deadlines) + formatList("\u0421\u0443\u043C\u043C\u044B", doc.amounts) + formatList("\u0420\u0438\u0441\u043A\u0438 \u0438 \u0441\u043F\u043E\u0440\u043D\u044B\u0435 \u043C\u0435\u0441\u0442\u0430", doc.risks) + formatList("\u0427\u0442\u043E \u0434\u0435\u043B\u0430\u0442\u044C \u0434\u0430\u043B\u044C\u0448\u0435", doc.next_steps) + formatList("\u0427\u0442\u043E \u043F\u0435\u0440\u0435\u043F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C", doc.uncertainties);
}
function formatDocPreviewMessage(preview) {
  const details = [];
  if (preview.amounts_count > 0) details.push(`\u0441\u0443\u043C\u043C: ${preview.amounts_count}`);
  if (preview.deadlines_count > 0) details.push(`\u0441\u0440\u043E\u043A\u043E\u0432: ${preview.deadlines_count}`);
  if (preview.risks_count > 0) details.push(`\u0440\u0438\u0441\u043A\u043E\u0432: ${preview.risks_count}`);
  if (preview.actions_count > 0) details.push(`\u0448\u0430\u0433\u043E\u0432: ${preview.actions_count}`);
  const countsLine = details.length ? `

\u0412 \u043F\u043E\u043B\u043D\u043E\u043C \u0440\u0430\u0437\u0431\u043E\u0440\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E: ${details.join(", ")}.` : "";
  return `<b>\u041F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440: ${escapeHtml(preview.title || "\u0420\u0430\u0437\u0431\u043E\u0440 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430")}</b>

${escapeHtml(preview.summary || "")}${countsLine}

\u0411\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u0430\u044F \u0437\u0430\u0434\u0430\u0447\u0430 \u0443\u0436\u0435 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u043D\u0430. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u043F\u043E\u043B\u043D\u044B\u0439 \u0440\u0430\u0437\u0431\u043E\u0440 \u0437\u0430 99 \u20BD \u0438\u043B\u0438 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u0435 \u0431\u0435\u0437\u043B\u0438\u043C\u0438\u0442 \u2014 \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442 \u043F\u0440\u0438\u0434\u0451\u0442 \u043F\u0440\u044F\u043C\u043E \u0441\u044E\u0434\u0430 \u0432 \u0447\u0430\u0442 \u0441\u0440\u0430\u0437\u0443 \u043F\u043E\u0441\u043B\u0435 \u043E\u043F\u043B\u0430\u0442\u044B.`;
}
function formatLetterMessage(letter) {
  return `<b>\u0422\u0435\u043C\u0430: ${escapeHtml(letter.subject || "\u041F\u0440\u043E\u0435\u043A\u0442 \u043E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u044F")}</b>

${escapeHtml(letter.body || "")}` + formatList("\u0427\u0442\u043E \u0441\u0442\u043E\u0438\u0442 \u0432\u043F\u0438\u0441\u0430\u0442\u044C \u043F\u0435\u0440\u0435\u0434 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u043E\u0439", letter.missing_info) + formatList("\u0427\u0442\u043E \u043F\u0440\u0438\u043B\u043E\u0436\u0438\u0442\u044C", letter.attachments) + formatList("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043F\u0435\u0440\u0435\u0434 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u043E\u0439", letter.checks_before_send) + formatList("\u041A\u0430\u043A \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0438 \u0437\u0430\u0444\u0438\u043A\u0441\u0438\u0440\u043E\u0432\u0430\u0442\u044C", letter.sending_steps);
}
function formatLetterPreviewMessage(preview) {
  return `<b>\u041F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440 \u043F\u0438\u0441\u044C\u043C\u0430: ${escapeHtml(preview.subject || "\u041F\u0440\u043E\u0435\u043A\u0442 \u043E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u044F")}</b>

${escapeHtml(preview.opening || "")}` + formatList("\u041E\u0441\u043D\u043E\u0432\u043D\u044B\u0435 \u043F\u0443\u043D\u043A\u0442\u044B \u0432 \u043F\u043E\u043B\u043D\u043E\u043C \u0442\u0435\u043A\u0441\u0442\u0435", preview.key_points) + `

\u0411\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u0430\u044F \u0437\u0430\u0434\u0430\u0447\u0430 \u0443\u0436\u0435 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u043D\u0430. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u043F\u043E\u043B\u043D\u044B\u0439 \u0442\u0435\u043A\u0441\u0442 \u043F\u0438\u0441\u044C\u043C\u0430 \u0437\u0430 99 \u20BD \u0438\u043B\u0438 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u0435 \u0431\u0435\u0437\u043B\u0438\u043C\u0438\u0442 \u2014 \u0433\u043E\u0442\u043E\u0432\u043E\u0435 \u043F\u0438\u0441\u044C\u043C\u043E \u043F\u0440\u0438\u0434\u0451\u0442 \u043F\u0440\u044F\u043C\u043E \u0441\u044E\u0434\u0430 \u0432 \u0447\u0430\u0442 \u0441\u0440\u0430\u0437\u0443 \u043F\u043E\u0441\u043B\u0435 \u043E\u043F\u043B\u0430\u0442\u044B.`;
}
async function sendPaymentLink(env, token, chatId, email, productId, runId) {
  const checkout = await createCheckoutOrder(env, {
    email,
    productId,
    runId,
    tgChatId: String(chatId)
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
    `<b>${escapeHtml(info.title)} \u2014 ${priceRub} \u20BD</b>

\u0427\u0435\u043A \u043F\u0440\u0438\u0434\u0451\u0442 \u043D\u0430 <code>${escapeHtml(email)}</code>.
\u041D\u0430\u0436\u043C\u0438\u0442\u0435 \u043A\u043D\u043E\u043F\u043A\u0443 \u043D\u0438\u0436\u0435 \u0434\u043B\u044F \u043E\u043F\u043B\u0430\u0442\u044B \u0447\u0435\u0440\u0435\u0437 Robokassa \u2014 \u0441\u0440\u0430\u0437\u0443 \u043F\u043E\u0441\u043B\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442 \u043F\u0440\u0438\u0434\u0451\u0442 \u043F\u0440\u044F\u043C\u043E \u0441\u044E\u0434\u0430 \u0432 \u0447\u0430\u0442.`,
    {
      inline_keyboard: [
        [{ text: `\u041E\u043F\u043B\u0430\u0442\u0438\u0442\u044C ${priceRub} \u20BD`, url: checkout.payment_url }],
        [{ text: "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u043F\u043E\u0447\u0442\u0443 \u0434\u043B\u044F \u0447\u0435\u043A\u0430", callback_data: "action:change_email" }]
      ]
    }
  );
}
async function unlockPreviewRunInChat(env, token, chatId, runId) {
  const run = await env.DB.prepare(
    "SELECT id, kind, full_json, status FROM runs WHERE id = ?"
  ).bind(runId).first();
  if (!run || run.status !== "preview") return false;
  await env.DB.prepare("UPDATE runs SET status = 'paid', paid_at = datetime('now') WHERE id = ?").bind(run.id).run();
  if (run.kind === "letter") {
    await sendHtml(token, chatId, formatLetterMessage(JSON.parse(run.full_json)), mainMenuKeyboard());
  } else {
    await sendHtml(token, chatId, formatDocMessage(JSON.parse(run.full_json)), docResultKeyboard());
  }
  return true;
}
async function deliverTelegramOrder(env, order, accessCode) {
  const token = env.TELEGRAM_BOT_TOKEN?.trim() || "";
  const rawChatId = String(order.tg_chat_id || "").trim();
  if (!token || !rawChatId || !/^-?\d+$/.test(rawChatId)) return;
  const chatId = Number(rawChatId);
  const tgUserId = rawChatId;
  if (order.entitlement_type === "run_unlock" && order.run_id) {
    const run = await env.DB.prepare("SELECT id, kind, full_json FROM runs WHERE id = ?").bind(order.run_id).first();
    if (!run) return;
    if (run.kind === "letter") {
      await sendHtml(
        token,
        chatId,
        `\u041E\u043F\u043B\u0430\u0442\u0430 \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u0430!

${formatLetterMessage(JSON.parse(run.full_json))}`,
        mainMenuKeyboard()
      );
    } else {
      await sendHtml(
        token,
        chatId,
        `\u041E\u043F\u043B\u0430\u0442\u0430 \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u0430!

${formatDocMessage(JSON.parse(run.full_json))}`,
        docResultKeyboard()
      );
    }
    return;
  }
  if (order.entitlement_type === "upsell_letter" && order.run_id) {
    const run = await env.DB.prepare(
      "SELECT id, source_text, full_json, upsell_letter_json FROM runs WHERE id = ?"
    ).bind(order.run_id).first();
    if (!run) return;
    let letter;
    if (run.upsell_letter_json) {
      letter = JSON.parse(run.upsell_letter_json);
    } else {
      const apiKey = env.OPENAI_API_KEY?.trim() || "";
      const model = env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";
      if (!apiKey) {
        await sendHtml(token, chatId, "\u041E\u043F\u043B\u0430\u0442\u0430 \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u0430! \u041D\u0430\u0436\u043C\u0438\u0442\u0435 \u043A\u043D\u043E\u043F\u043A\u0443 \xAB\u041D\u0430\u043F\u0438\u0441\u0430\u0442\u044C \u043E\u0442\u0432\u0435\u0442\u043D\u043E\u0435 \u043F\u0438\u0441\u044C\u043C\u043E \u043F\u043E \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0443\xBB \u0435\u0449\u0451 \u0440\u0430\u0437 \u0447\u0435\u0440\u0435\u0437 \u043C\u0438\u043D\u0443\u0442\u0443.");
        return;
      }
      await tgCall(token, "sendChatAction", { chat_id: chatId, action: "typing" });
      const drafted = await runLetterDraft(apiKey, model, {
        kind: "letter",
        text: `${run.source_text || ""}

\u0420\u0430\u0437\u0431\u043E\u0440 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430:
${run.full_json}`,
        images: [],
        userContext: ""
      });
      letter = drafted.full;
      await env.DB.prepare("UPDATE runs SET upsell_letter_json = ? WHERE id = ?").bind(JSON.stringify(letter), run.id).run();
    }
    await sendHtml(token, chatId, `\u041E\u043F\u043B\u0430\u0442\u0430 \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u0430!

${formatLetterMessage(letter)}`, mainMenuKeyboard());
    return;
  }
  if (order.entitlement_type === "subscription") {
    await env.DB.prepare(
      "UPDATE subscriptions SET telegram_user_id = COALESCE(telegram_user_id, ?) WHERE order_id = ?"
    ).bind(tgUserId, order.id).run();
    const sub = await env.DB.prepare(
      "SELECT id, product_id, telegram_user_id, expires_at FROM subscriptions WHERE order_id = ? LIMIT 1"
    ).bind(order.id).first();
    const until = String(sub?.expires_at || "").slice(0, 10);
    const label = order.product_id === "all_access_999" ? "\u0410\u0431\u043E\u043D\u0435\u043C\u0435\u043D\u0442 \xAB\u0412\u0441\u0451 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u043E\xBB" : "\u0414\u043E\u0441\u0442\u0443\u043F \u043A \u043F\u043E\u043C\u043E\u0449\u043D\u0438\u043A\u0443 \u0432 Telegram";
    const codeLine = accessCode ? `
\u0412\u0430\u0448 6-\u0437\u043D\u0430\u0447\u043D\u044B\u0439 \u043A\u043E\u0434 \u0434\u043E\u0441\u0442\u0443\u043F\u0430: <code>${escapeHtml(accessCode)}</code>` + (order.product_id === "all_access_999" ? " (\u043F\u043E \u043D\u0435\u043C\u0443 \u043C\u043E\u0436\u043D\u043E \u0432\u0445\u043E\u0434\u0438\u0442\u044C \u0438 \u043D\u0430 \u0441\u0430\u0439\u0442\u0435 srumyantsev.ru/tools/login/)." : ".") : "";
    await sendHtml(
      token,
      chatId,
      `\u041E\u043F\u043B\u0430\u0442\u0430 \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u0430!

<b>${label}</b> \u0430\u043A\u0442\u0438\u0432\u0438\u0440\u043E\u0432\u0430\u043D${until ? ` \u0434\u043E ${escapeHtml(until)}` : ""}.${codeLine}

\u041F\u0440\u0438\u0441\u044B\u043B\u0430\u0439\u0442\u0435 \u0444\u043E\u0442\u043E, PDF, Word (.docx), \u0442\u0435\u043A\u0441\u0442 \u0438\u043B\u0438 \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u044B\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u2014 \u0432\u0441\u0451 \u043E\u0442\u043A\u0440\u044B\u0442\u043E \u0431\u0435\u0437 \u043E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D\u0438\u0439.`,
      mainMenuKeyboard()
    );
    const session = await env.DB.prepare(
      "SELECT last_run_id FROM telegram_sessions WHERE telegram_user_id = ?"
    ).bind(tgUserId).first();
    if (session?.last_run_id) {
      await unlockPreviewRunInChat(env, token, chatId, session.last_run_id);
    }
  }
}
async function processTelegramUpdate(env, update) {
  const token = env.TELEGRAM_BOT_TOKEN?.trim() || "";
  if (!token) return;
  if (update.callback_query) {
    const cq = update.callback_query;
    const tgUserId2 = String(cq.from.id);
    const chatId2 = cq.message?.chat.id ?? cq.from.id;
    await tgCall(token, "answerCallbackQuery", { callback_query_id: cq.id });
    const data = cq.data || "";
    const session2 = await getOrInitSession(env, tgUserId2);
    if (session2?.last_update_id === update.update_id) return;
    await env.DB.prepare("UPDATE telegram_sessions SET last_update_id = ?, updated_at = datetime('now') WHERE telegram_user_id = ?").bind(update.update_id, tgUserId2).run();
    if (data === "mode:document") {
      await env.DB.prepare("UPDATE telegram_sessions SET mode = 'document', awaiting_state = NULL, pending_json = NULL, updated_at = datetime('now') WHERE telegram_user_id = ?").bind(tgUserId2).run();
      await sendHtml(token, chatId2, "\u0420\u0435\u0436\u0438\u043C: <b>\u0420\u0430\u0437\u0431\u043E\u0440 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430</b>.\n\u041F\u0440\u0438\u0448\u043B\u0438\u0442\u0435 \u0444\u043E\u0442\u043E, PDF, Word (.docx), \u0442\u0435\u043A\u0441\u0442 \u0438\u043B\u0438 \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435.");
      return;
    }
    if (data === "mode:letter") {
      await env.DB.prepare("UPDATE telegram_sessions SET mode = 'letter', awaiting_state = NULL, pending_json = NULL, updated_at = datetime('now') WHERE telegram_user_id = ?").bind(tgUserId2).run();
      await sendHtml(token, chatId2, "\u0420\u0435\u0436\u0438\u043C: <b>\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0430 \u043F\u0438\u0441\u044C\u043C\u0430</b>.\n\u041E\u043F\u0438\u0448\u0438\u0442\u0435 \u0432 \u043E\u0434\u043D\u043E\u043C \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0438 \u0438\u043B\u0438 \u0433\u043E\u043B\u043E\u0441\u043E\u043C: \u043A\u043E\u043C\u0443 \u043F\u0438\u0448\u0435\u043C, \u0447\u0442\u043E \u0441\u043B\u0443\u0447\u0438\u043B\u043E\u0441\u044C \u0438 \u0447\u0435\u0433\u043E \u0445\u043E\u0442\u0438\u0442\u0435 \u0434\u043E\u0431\u0438\u0442\u044C\u0441\u044F (\u043C\u043E\u0436\u043D\u043E \u0434\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0444\u043E\u0442\u043E, PDF \u0438\u043B\u0438 Word).");
      return;
    }
    if (data === "action:enter_code") {
      await clearPendingState(env, tgUserId2);
      await sendHtml(token, chatId2, "\u041E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u0441\u044E\u0434\u0430 6-\u0437\u043D\u0430\u0447\u043D\u044B\u0439 \u043A\u043E\u0434 \u0434\u043E\u0441\u0442\u0443\u043F\u0430 \u043E\u0442\u0432\u0435\u0442\u043D\u044B\u043C \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435\u043C (\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, <code>123456</code>).");
      return;
    }
    if (data === "action:plans") {
      await clearPendingState(env, tgUserId2);
      await sendHtml(
        token,
        chatId2,
        `<b>\u0422\u0430\u0440\u0438\u0444\u044B \u043F\u043E\u043C\u043E\u0449\u043D\u0438\u043A\u0430 \xAB\u0414\u0435\u0434, \u043F\u043E\u043C\u043E\u0433\u0438\xBB</b>

\u2022 <b>1-\u044F \u0437\u0430\u0434\u0430\u0447\u0430</b> \u2014 \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u043E
\u2022 <b>\u0420\u0430\u0437\u043E\u0432\u044B\u0439 \u0440\u0430\u0437\u0431\u043E\u0440 \u0438\u043B\u0438 \u043F\u0438\u0441\u044C\u043C\u043E</b> \u2014 99 \u20BD (\u043F\u0440\u0438\u0441\u044B\u043B\u0430\u0439\u0442\u0435 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442, \u043F\u043E\u043A\u0430\u0436\u0443 \u043F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440 \u0438 \u043A\u043D\u043E\u043F\u043A\u0443 \u043E\u043F\u043B\u0430\u0442\u044B)
\u2022 <b>\u0411\u0435\u0437\u043B\u0438\u043C\u0438\u0442 \u0432 Telegram \u043D\u0430 30 \u0434\u043D\u0435\u0439</b> \u2014 399 \u20BD
\u2022 <b>\u0410\u0431\u043E\u043D\u0435\u043C\u0435\u043D\u0442 \xAB\u0412\u0441\u0451 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u043E\xBB (\u0431\u043E\u0442 + \u0441\u0430\u0439\u0442 \u043D\u0430 30 \u0434\u043D\u0435\u0439)</b> \u2014 999 \u20BD`,
        plansKeyboard()
      );
      return;
    }
    if (data === "action:change_email") {
      await env.DB.prepare(
        "UPDATE telegram_sessions SET awaiting_state = 'email', updated_at = datetime('now') WHERE telegram_user_id = ?"
      ).bind(tgUserId2).run();
      await sendHtml(token, chatId2, "\u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u043D\u043E\u0432\u0443\u044E \u044D\u043B\u0435\u043A\u0442\u0440\u043E\u043D\u043D\u0443\u044E \u043F\u043E\u0447\u0442\u0443 \u0434\u043B\u044F \u0447\u0435\u043A\u0430 (\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, <code>name@mail.ru</code>).");
      return;
    }
    if (data.startsWith("pay:")) {
      const productId = data.slice(4).trim();
      if (!ALLOWED_BOT_PRODUCTS.has(productId)) {
        await sendHtml(token, chatId2, "\u0412\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0439 \u0442\u0430\u0440\u0438\u0444 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D.", plansKeyboard());
        return;
      }
      const needsRun = productId === "doc_explain_299" || productId === "letter_full_299" || productId === "letter_upsell_99";
      const runId2 = needsRun ? session2?.last_run_id || null : null;
      if (needsRun && !runId2) {
        await sendHtml(token, chatId2, "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043F\u0440\u0438\u0448\u043B\u0438\u0442\u0435 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442, \u0444\u043E\u0442\u043E \u0438\u043B\u0438 \u043E\u043F\u0438\u0448\u0438\u0442\u0435 \u0441\u0438\u0442\u0443\u0430\u0446\u0438\u044E \u2014 \u043F\u043E\u0442\u043E\u043C \u043E\u0442\u043A\u0440\u043E\u0435\u043C \u043E\u043F\u043B\u0430\u0442\u0443.");
        return;
      }
      const pending = { product_id: productId, run_id: runId2 };
      if (session2?.email && EMAIL_PATTERN.test(session2.email)) {
        await env.DB.prepare(
          "UPDATE telegram_sessions SET awaiting_state = NULL, pending_json = ?, updated_at = datetime('now') WHERE telegram_user_id = ?"
        ).bind(JSON.stringify(pending), tgUserId2).run();
        await sendPaymentLink(env, token, chatId2, session2.email, productId, runId2);
        return;
      }
      await env.DB.prepare(
        "UPDATE telegram_sessions SET awaiting_state = 'email', pending_json = ?, updated_at = datetime('now') WHERE telegram_user_id = ?"
      ).bind(JSON.stringify(pending), tgUserId2).run();
      await sendHtml(
        token,
        chatId2,
        "\u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0432\u0430\u0448\u0443 \u044D\u043B\u0435\u043A\u0442\u0440\u043E\u043D\u043D\u0443\u044E \u043F\u043E\u0447\u0442\u0443 \u0434\u043B\u044F \u0447\u0435\u043A\u0430 (\u043E\u0434\u043D\u0438\u043C \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435\u043C, \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440 <code>name@mail.ru</code>) \u2014 \u0441\u0440\u0430\u0437\u0443 \u043F\u0440\u0438\u0448\u043B\u044E \u0441\u0441\u044B\u043B\u043A\u0443 \u043D\u0430 \u043E\u043F\u043B\u0430\u0442\u0443."
      );
      return;
    }
    if (data === "action:upsell_letter") {
      const runId2 = session2?.last_run_id;
      if (!runId2) {
        await sendHtml(token, chatId2, "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043F\u0440\u0438\u0448\u043B\u0438\u0442\u0435 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442 \u0438\u043B\u0438 \u0444\u043E\u0442\u043E \u0434\u043B\u044F \u0440\u0430\u0437\u0431\u043E\u0440\u0430.");
        return;
      }
      const run = await env.DB.prepare("SELECT id, source_text, full_json, upsell_paid, upsell_letter_json FROM runs WHERE id = ?").bind(runId2).first();
      if (!run) {
        await sendHtml(token, chatId2, "\u041D\u0435 \u043D\u0430\u0448\u0451\u043B \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0439 \u0440\u0430\u0437\u0431\u043E\u0440. \u041F\u0440\u0438\u0448\u043B\u0438\u0442\u0435 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442 \u0437\u0430\u043D\u043E\u0432\u043E.");
        return;
      }
      const sub2 = await getActiveSubscription(env, tgUserId2);
      if (!sub2 && run.upsell_paid !== 1) {
        await sendHtml(
          token,
          chatId2,
          "\u041E\u0442\u0432\u0435\u0442\u043D\u043E\u0435 \u043F\u0438\u0441\u044C\u043C\u043E \u043F\u043E \u044D\u0442\u043E\u043C\u0443 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0443 \u0441\u0442\u043E\u0438\u0442 99 \u20BD (\u0438\u043B\u0438 \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u043E \u0441 \u043F\u043E\u0434\u043F\u0438\u0441\u043A\u043E\u0439 \u043D\u0430 30 \u0434\u043D\u0435\u0439). \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0432\u0430\u0440\u0438\u0430\u043D\u0442 \u043D\u0438\u0436\u0435:",
          upsellPaywallKeyboard()
        );
        return;
      }
      if (run.upsell_letter_json) {
        await sendHtml(token, chatId2, formatLetterMessage(JSON.parse(run.upsell_letter_json)));
        return;
      }
      const apiKey2 = env.OPENAI_API_KEY?.trim() || "";
      const model2 = env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";
      if (!apiKey2) return;
      await tgCall(token, "sendChatAction", { chat_id: chatId2, action: "typing" });
      const letter = await runLetterDraft(apiKey2, model2, {
        kind: "letter",
        text: `${run.source_text || ""}

\u0420\u0430\u0437\u0431\u043E\u0440 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430:
${run.full_json}`,
        images: [],
        userContext: ""
      });
      await env.DB.prepare("UPDATE runs SET upsell_paid = 1, upsell_letter_json = ? WHERE id = ?").bind(JSON.stringify(letter.full), run.id).run();
      await sendHtml(token, chatId2, formatLetterMessage(letter.full));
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
  await env.DB.prepare("UPDATE telegram_sessions SET last_update_id = ?, updated_at = datetime('now') WHERE telegram_user_id = ?").bind(update.update_id, tgUserId).run();
  const text = (msg.text || "").trim();
  const hasAttachment = Boolean(msg.photo && msg.photo.length > 0 || msg.document || msg.voice || msg.audio);
  if (text.startsWith("/start")) {
    await clearPendingState(env, tgUserId);
    const startCode = text.replace(/^\/start\s*/i, "").trim();
    if (/^\d{6}$/.test(startCode)) {
      const bound = await bindAccessCode(env, tgUserId, startCode);
      await sendHtml(token, chatId, escapeHtml(bound.message), bound.ok ? mainMenuKeyboard() : plansKeyboard());
      return;
    }
    const sub2 = await getActiveSubscription(env, tgUserId);
    const trialUsed2 = await hasUsedTrial(env, tgUserId);
    const statusLine = sub2 ? `\u0412\u0430\u0448 \u0434\u043E\u0441\u0442\u0443\u043F \u0430\u043A\u0442\u0438\u0432\u0435\u043D \u0434\u043E ${String(sub2.expires_at).slice(0, 10)}.` : trialUsed2 ? "\u0411\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u0430\u044F \u0437\u0430\u0434\u0430\u0447\u0430 \u0443\u0436\u0435 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u043D\u0430. \u0414\u0430\u043B\u044C\u0448\u0435 \u2014 \u0440\u0430\u0437\u043E\u0432\u043E 99 \u20BD \u0438\u043B\u0438 \u0431\u0435\u0437\u043B\u0438\u043C\u0438\u0442 \u043E\u0442 399 \u20BD \u043D\u0430 30 \u0434\u043D\u0435\u0439." : "\u041F\u0435\u0440\u0432\u0430\u044F \u0437\u0430\u0434\u0430\u0447\u0430 \u0432 \u0431\u043E\u0442\u0435 \u2014 \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u043E (\u0431\u0435\u0437 \u043A\u0430\u0440\u0442\u044B).";
    await sendHtml(
      token,
      chatId,
      `<b>\u041F\u043E\u043C\u043E\u0449\u043D\u0438\u043A \xAB\u0414\u0435\u0434, \u043F\u043E\u043C\u043E\u0433\u0438\xBB</b>

\u041F\u0440\u0438\u0448\u043B\u0438\u0442\u0435 \u0441\u044E\u0434\u0430 \u0444\u043E\u0442\u043E \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430, PDF, \u0444\u0430\u0439\u043B Word (.docx), \u0442\u0435\u043A\u0441\u0442 \u043F\u0438\u0441\u044C\u043C\u0430 \u0438\u043B\u0438 \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u2014 \u0440\u0430\u0437\u0431\u0435\u0440\u0443 \u043F\u0440\u043E\u0441\u0442\u044B\u043C\u0438 \u0441\u043B\u043E\u0432\u0430\u043C\u0438 \u0438\u043B\u0438 \u043F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043B\u044E \u0441\u043F\u043E\u043A\u043E\u0439\u043D\u044B\u0439 \u043E\u0442\u0432\u0435\u0442.

${escapeHtml(statusLine)}

\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0440\u0435\u0436\u0438\u043C \u043A\u043D\u043E\u043F\u043A\u043E\u0439 \u043D\u0438\u0436\u0435 \u0438\u043B\u0438 \u043F\u0440\u043E\u0441\u0442\u043E \u043E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B:`,
      mainMenuKeyboard()
    );
    return;
  }
  if (text === "/status") {
    await clearPendingState(env, tgUserId);
    const sub2 = await getActiveSubscription(env, tgUserId);
    if (sub2) {
      await sendHtml(token, chatId, `\u0414\u043E\u0441\u0442\u0443\u043F \u0430\u043A\u0442\u0438\u0432\u0435\u043D \u0434\u043E <b>${escapeHtml(String(sub2.expires_at).slice(0, 10))}</b>. \u041F\u0440\u043E\u0441\u0442\u043E \u043E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442, \u0444\u043E\u0442\u043E, PDF, Word \u0438\u043B\u0438 \u0432\u043E\u043F\u0440\u043E\u0441.`, mainMenuKeyboard());
    } else {
      const trialUsed2 = await hasUsedTrial(env, tgUserId);
      await sendHtml(
        token,
        chatId,
        trialUsed2 ? "\u0411\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u0430\u044F \u0437\u0430\u0434\u0430\u0447\u0430 \u0443\u0436\u0435 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u043D\u0430. \u041F\u0440\u0438\u0448\u043B\u0438\u0442\u0435 \u043D\u043E\u0432\u044B\u0439 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442 \u0434\u043B\u044F \u0440\u0430\u0437\u043E\u0432\u043E\u0433\u043E \u0440\u0430\u0437\u0431\u043E\u0440\u0430 \u0437\u0430 99 \u20BD, \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u0435 \u0431\u0435\u0437\u043B\u0438\u043C\u0438\u0442 \u043D\u0430 30 \u0434\u043D\u0435\u0439 \u0438\u043B\u0438 \u043E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 6-\u0437\u043D\u0430\u0447\u043D\u044B\u0439 \u043A\u043E\u0434." : "\u0423 \u0432\u0430\u0441 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430 1 \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u0430\u044F \u0437\u0430\u0434\u0430\u0447\u0430 \u0432 \u0431\u043E\u0442\u0435. \u041F\u0440\u0438\u0448\u043B\u0438\u0442\u0435 \u0444\u043E\u0442\u043E, PDF, Word (.docx), \u0442\u0435\u043A\u0441\u0442 \u0438\u043B\u0438 \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435.",
        trialUsed2 ? plansKeyboard() : mainMenuKeyboard()
      );
    }
    return;
  }
  if (text === "/pay" || text === "/tariffs") {
    await clearPendingState(env, tgUserId);
    await sendHtml(
      token,
      chatId,
      `<b>\u0422\u0430\u0440\u0438\u0444\u044B \u043F\u043E\u043C\u043E\u0449\u043D\u0438\u043A\u0430 \xAB\u0414\u0435\u0434, \u043F\u043E\u043C\u043E\u0433\u0438\xBB</b>

\u2022 <b>\u0420\u0430\u0437\u043E\u0432\u044B\u0439 \u0440\u0430\u0437\u0431\u043E\u0440 \u0438\u043B\u0438 \u043F\u0438\u0441\u044C\u043C\u043E</b> \u2014 99 \u20BD (\u043F\u0440\u043E\u0441\u0442\u043E \u043E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442)
\u2022 <b>\u0411\u0435\u0437\u043B\u0438\u043C\u0438\u0442 \u0432 Telegram \u043D\u0430 30 \u0434\u043D\u0435\u0439</b> \u2014 399 \u20BD
\u2022 <b>\u0410\u0431\u043E\u043D\u0435\u043C\u0435\u043D\u0442 \xAB\u0412\u0441\u0451 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u043E\xBB (\u0431\u043E\u0442 + \u0441\u0430\u0439\u0442)</b> \u2014 999 \u20BD`,
      plansKeyboard()
    );
    return;
  }
  if (text === "/doc") {
    await env.DB.prepare("UPDATE telegram_sessions SET mode = 'document', awaiting_state = NULL, pending_json = NULL, updated_at = datetime('now') WHERE telegram_user_id = ?").bind(tgUserId).run();
    await sendHtml(token, chatId, "\u041F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0438\u043B \u043D\u0430 <b>\u0420\u0430\u0437\u0431\u043E\u0440 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430</b>. \u041F\u0440\u0438\u0448\u043B\u0438\u0442\u0435 \u0444\u043E\u0442\u043E, PDF, Word (.docx) \u0438\u043B\u0438 \u0442\u0435\u043A\u0441\u0442 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430.");
    return;
  }
  if (text === "/letter") {
    await env.DB.prepare("UPDATE telegram_sessions SET mode = 'letter', awaiting_state = NULL, pending_json = NULL, updated_at = datetime('now') WHERE telegram_user_id = ?").bind(tgUserId).run();
    await sendHtml(token, chatId, "\u041F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0438\u043B \u043D\u0430 <b>\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0443 \u043F\u0438\u0441\u044C\u043C\u0430</b>. \u041E\u043F\u0438\u0448\u0438\u0442\u0435 \u0441\u0438\u0442\u0443\u0430\u0446\u0438\u044E \u0438\u043B\u0438 \u043F\u0440\u0438\u043B\u043E\u0436\u0438\u0442\u0435 \u0444\u043E\u0442\u043E/\u0444\u0430\u0439\u043B.");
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
        "\u041F\u043E\u0445\u043E\u0436\u0435, \u0432 \u0430\u0434\u0440\u0435\u0441\u0435 \u043E\u043F\u0435\u0447\u0430\u0442\u043A\u0430. \u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u043F\u043E\u0447\u0442\u0443 \u0432 \u0444\u043E\u0440\u043C\u0430\u0442\u0435 <code>name@mail.ru</code> (\u0438\u043B\u0438 \u043E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u0444\u0430\u0439\u043B/\u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442, \u0435\u0441\u043B\u0438 \u043F\u0435\u0440\u0435\u0434\u0443\u043C\u0430\u043B\u0438)."
      );
      return;
    }
    let pending = null;
    if (session.pending_json) {
      try {
        pending = JSON.parse(session.pending_json);
      } catch {
        pending = null;
      }
    }
    await env.DB.prepare(
      "UPDATE telegram_sessions SET email = ?, awaiting_state = NULL, updated_at = datetime('now') WHERE telegram_user_id = ?"
    ).bind(emailCandidate, tgUserId).run();
    if (pending && ALLOWED_BOT_PRODUCTS.has(pending.product_id)) {
      await sendPaymentLink(env, token, chatId, emailCandidate, pending.product_id, pending.run_id);
    } else {
      await sendHtml(
        token,
        chatId,
        `\u041F\u043E\u0447\u0442\u0443 <code>${escapeHtml(emailCandidate)}</code> \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u043B. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0442\u0430\u0440\u0438\u0444 \u0438\u043B\u0438 \u043E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442:`,
        plansKeyboard()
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
    await sendHtml(token, chatId, "\u0421\u0435\u0440\u0432\u0438\u0441 \u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E \u043D\u0430\u0441\u0442\u0440\u0430\u0438\u0432\u0430\u0435\u0442\u0441\u044F. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0447\u0443\u0442\u044C \u043F\u043E\u0437\u0436\u0435.");
    return;
  }
  await tgCall(token, "sendChatAction", { chat_id: chatId, action: "typing" });
  let inputText = text || msg.caption?.trim() || "";
  const images = [];
  const files = [];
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
        const imgMime = /^image\/(jpeg|png|webp)$/.test(mime) ? mime : ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
        images.push(`data:${imgMime};base64,${arrayBufferToBase64(buffer)}`);
      } else if (mime === "application/pdf" || ext === "pdf") {
        const { buffer } = await downloadTelegramFile(token, msg.document.file_id);
        files.push({
          filename: fileName || "document.pdf",
          fileData: `data:application/pdf;base64,${arrayBufferToBase64(buffer)}`
        });
      } else if (mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" || ext === "docx") {
        const { buffer } = await downloadTelegramFile(token, msg.document.file_id);
        const extracted = await extractDocxText(buffer);
        if (!extracted) {
          await sendHtml(
            token,
            chatId,
            "\u0412 \u044D\u0442\u043E\u043C \u0444\u0430\u0439\u043B\u0435 Word \u043D\u0435 \u043D\u0430\u0448\u043B\u043E\u0441\u044C \u0442\u0435\u043A\u0441\u0442\u0430 (\u0432\u043E\u0437\u043C\u043E\u0436\u043D\u043E, \u0432\u043D\u0443\u0442\u0440\u0438 \u0442\u043E\u043B\u044C\u043A\u043E \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0438). \u041F\u0435\u0440\u0435\u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u0435 \u0435\u0433\u043E \u0432 PDF \u0438\u043B\u0438 \u043F\u0440\u0438\u0448\u043B\u0438\u0442\u0435 \u0444\u043E\u0442\u043E \u0441\u0442\u0440\u0430\u043D\u0438\u0446."
          );
          return;
        }
        inputText = [inputText, extracted].filter(Boolean).join("\n\n");
      } else if (mime === "application/msword" || ext === "doc") {
        await sendHtml(
          token,
          chatId,
          "\u0421\u0442\u0430\u0440\u044B\u0439 \u0444\u043E\u0440\u043C\u0430\u0442 Word (.doc) \u043D\u0435 \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u043D\u0430\u043F\u0440\u044F\u043C\u0443\u044E. \u041F\u0435\u0440\u0435\u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u0435 \u0444\u0430\u0439\u043B \u043A\u0430\u043A .docx \u0438\u043B\u0438 .pdf \u2014 \u043B\u0438\u0431\u043E \u043F\u0440\u0438\u0448\u043B\u0438\u0442\u0435 \u0444\u043E\u0442\u043E \u0441\u0442\u0440\u0430\u043D\u0438\u0446."
        );
        return;
      } else if (mime === "text/plain" || ext === "txt") {
        const { buffer } = await downloadTelegramFile(token, msg.document.file_id);
        inputText = [inputText, new TextDecoder("utf-8").decode(buffer)].filter(Boolean).join("\n\n");
      } else {
        await sendHtml(
          token,
          chatId,
          "\u041F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u044E \u0444\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u0438, PDF, \u0444\u0430\u0439\u043B\u044B Word (.docx), \u043E\u0431\u044B\u0447\u043D\u044B\u0439 \u0442\u0435\u043A\u0441\u0442 \u0438 \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u044B\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F."
        );
        return;
      }
    } else if (msg.voice || msg.audio) {
      const audioObj = msg.voice || msg.audio;
      const { buffer, filePath } = await downloadTelegramFile(token, audioObj.file_id);
      const transcript = await transcribeVoice(apiKey, buffer, filePath.split("/").pop() || "voice.ogg", audioObj.mime_type || "audio/ogg");
      if (!transcript) {
        await sendHtml(token, chatId, "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0440\u0430\u0437\u043E\u0431\u0440\u0430\u0442\u044C \u0441\u043B\u043E\u0432\u0430 \u043D\u0430 \u0437\u0430\u043F\u0438\u0441\u0438. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u0442\u044C \u0447\u0443\u0442\u044C \u0431\u043B\u0438\u0436\u0435 \u043A \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D\u0443 \u0438\u043B\u0438 \u043F\u0440\u0438\u0441\u043B\u0430\u0442\u044C \u0442\u0435\u043A\u0441\u0442\u043E\u043C.");
        return;
      }
      inputText = [inputText, transcript].filter(Boolean).join("\n\n");
    }
  } catch (err) {
    const code = err instanceof Error ? err.message : "";
    const msgText = code === "FILE_TOO_LARGE" ? "\u0424\u0430\u0439\u043B \u0441\u043B\u0438\u0448\u043A\u043E\u043C \u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u0434\u043B\u044F Telegram (\u0434\u043E 8 \u041C\u0411). \u0421\u0444\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u0440\u0443\u0439\u0442\u0435 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \u043F\u043E \u043E\u0447\u0435\u0440\u0435\u0434\u0438 \u0438\u043B\u0438 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0444\u0430\u0439\u043B \u043D\u0430 srumyantsev.ru/tools/document/." : code.includes("DOCX") ? "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u044D\u0442\u043E\u0442 \u0444\u0430\u0439\u043B Word. \u041F\u0435\u0440\u0435\u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u0435 \u0435\u0433\u043E \u043A\u0430\u043A .docx \u0438\u043B\u0438 PDF \u2014 \u043B\u0438\u0431\u043E \u043F\u0440\u0438\u0448\u043B\u0438\u0442\u0435 \u0444\u043E\u0442\u043E \u0441\u0442\u0440\u0430\u043D\u0438\u0446." : "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u0444\u0430\u0439\u043B \u0438\u0437 Telegram. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0435\u0433\u043E \u0435\u0449\u0451 \u0440\u0430\u0437 \u0438\u043B\u0438 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0442\u0435\u043A\u0441\u0442.";
    await sendHtml(token, chatId, msgText);
    return;
  }
  if (!inputText && images.length === 0 && files.length === 0) {
    await sendHtml(token, chatId, "\u041F\u0440\u0438\u0448\u043B\u0438\u0442\u0435 \u0444\u043E\u0442\u043E \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430, PDF, Word (.docx), \u0442\u0435\u043A\u0441\u0442 \u0438\u043B\u0438 \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435.", mainMenuKeyboard());
    return;
  }
  const mode = session?.mode === "letter" ? "letter" : "document";
  const runId = crypto.randomUUID();
  const clientToken = crypto.randomUUID();
  const analysis = mode === "letter" ? await runLetterDraft(apiKey, model, { kind: "letter", text: inputText, images, files, userContext: "" }) : await runDocumentAnalysis(apiKey, model, { kind: "document", text: inputText, images, files, userContext: "\u0424\u043E\u043A\u0443\u0441: plain" });
  const runStatus = isPaidAccess ? "paid" : "preview";
  await env.DB.prepare(
    `INSERT INTO runs (id, kind, client_token, source_text, has_images, user_context, preview_json, full_json, status, paid_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ${isPaidAccess ? "datetime('now')" : "NULL"})`
  ).bind(
    runId,
    mode,
    clientToken,
    inputText.slice(0, 3e4),
    images.length > 0 || files.length > 0 ? 1 : 0,
    `tg:${tgUserId}`,
    JSON.stringify(analysis.preview),
    JSON.stringify(analysis.full),
    runStatus
  ).run();
  if (isPaidAccess && !sub) {
    await env.DB.prepare("INSERT OR IGNORE INTO telegram_trials (telegram_user_id, run_id) VALUES (?, ?)").bind(tgUserId, runId).run();
  }
  await env.DB.prepare("UPDATE telegram_sessions SET last_run_id = ?, updated_at = datetime('now') WHERE telegram_user_id = ?").bind(runId, tgUserId).run();
  if (!isPaidAccess) {
    const previewHtml = mode === "letter" ? formatLetterPreviewMessage(analysis.preview) : formatDocPreviewMessage(analysis.preview);
    await sendHtml(token, chatId, previewHtml, previewPaywallKeyboard(mode));
    return;
  }
  if (mode === "letter") {
    await sendHtml(token, chatId, formatLetterMessage(analysis.full), mainMenuKeyboard());
  } else {
    await sendHtml(token, chatId, formatDocMessage(analysis.full), docResultKeyboard());
  }
}
async function handleTelegramWebhook(request, env, ctx) {
  const expectedSecret = env.TELEGRAM_WEBHOOK_SECRET?.trim() || "";
  if (!expectedSecret) {
    return new Response("Bot webhook not configured", { status: 503 });
  }
  const gotSecret = request.headers.get("X-Telegram-Bot-Api-Secret-Token") || "";
  if (gotSecret !== expectedSecret) {
    return new Response("Forbidden", { status: 403 });
  }
  const update = await request.json().catch(() => null);
  if (!update || typeof update.update_id !== "number") {
    return new Response("Bad Request", { status: 400 });
  }
  ctx.waitUntil(
    processTelegramUpdate(env, update).catch((err) => {
      console.error("Telegram update error:", err instanceof Error ? err.message : String(err));
    })
  );
  return new Response("OK", { status: 200 });
}

// worker/src/index.ts
function buildBotUrl(env, code) {
  const username = (env.TELEGRAM_BOT_USERNAME || "").trim().replace(/^@/, "");
  if (!username) return "";
  return code ? `https://t.me/${username}?start=${encodeURIComponent(code)}` : `https://t.me/${username}`;
}
var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = (env.ALLOWED_ORIGINS || "https://srumyantsev.ru").split(",").map((s) => s.trim()).filter(Boolean);
  const allowOrigin = allowed.includes(origin) ? origin : allowed[0] || "https://srumyantsev.ru";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
function jsonResponse(request, env, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      ...corsHeaders(request, env)
    }
  });
}
function textResponse(body, status = 200) {
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
  });
}
async function hashIp(request) {
  const ip = request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() || "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`ded-trial:${ip}`));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function fulfillOrder(env, order, ctx) {
  const fulfilled = await env.DB.fulfill(order.id, order.amount_kopecks, order.is_test === 1);
  const accessCode = fulfilled.access_code;
  if (!fulfilled.changed) return accessCode;
  if (order.tg_chat_id) {
    const deliver = deliverTelegramOrder(env, order, accessCode).catch((err) => {
      console.error("Telegram delivery error:", err instanceof Error ? err.message : String(err));
    });
    if (ctx && typeof ctx.waitUntil === "function") {
      ctx.waitUntil(deliver);
    } else {
      await deliver;
    }
  }
  return accessCode;
}
var index_default = {
  async fetch(request, bindings, ctx) {
    const env = { ...bindings, DB: new YdbStorage(bindings.YDB_STORAGE_URL, bindings.YDB_STORAGE_SECRET) };
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === "/api/telegram/webhook" && request.method === "POST") {
      return handleTelegramWebhook(request, env, ctx);
    }
    try {
      if (path === "/api/health" && request.method === "GET") {
        const productsCount = await env.DB.prepare("SELECT COUNT(*) as cnt FROM products WHERE active = 1").first();
        return jsonResponse(request, env, {
          ok: true,
          env: env.APP_ENV || "test",
          products: productsCount?.cnt ?? 0
        });
      }
      if (path === "/api/preview" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const kind = body.kind === "letter" ? "letter" : "document";
        const text = String(body.text || "").trim().slice(0, 3e4);
        const images = Array.isArray(body.images) ? body.images.slice(0, 10) : [];
        const userContext = String(body.user_context || "").trim().slice(0, 1e3);
        if (!text && images.length === 0) {
          return jsonResponse(request, env, { error: "EMPTY_INPUT", message: "\u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0444\u043E\u0442\u043E \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430, PDF \u0438\u043B\u0438 \u0432\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u0442\u0435\u043A\u0441\u0442." }, 400);
        }
        const apiKey = env.OPENAI_API_KEY?.trim() || "";
        const model = env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";
        if (!apiKey) {
          return jsonResponse(request, env, { error: "SERVER_CONFIG", message: "\u0418\u0418-\u0441\u0435\u0440\u0432\u0438\u0441 \u043F\u043E\u043A\u0430 \u043D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D." }, 500);
        }
        const analysis = kind === "letter" ? await runLetterDraft(apiKey, model, { kind, text, images, userContext }) : await runDocumentAnalysis(apiKey, model, { kind, text, images, userContext });
        const runId = crypto.randomUUID();
        const clientToken = crypto.randomUUID();
        await env.DB.prepare(
          `INSERT INTO runs (id, kind, client_token, source_text, has_images, user_context, preview_json, full_json, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'preview')`
        ).bind(
          runId,
          kind,
          clientToken,
          text.slice(0, 3e4),
          images.length > 0 ? 1 : 0,
          userContext,
          JSON.stringify(analysis.preview),
          JSON.stringify(analysis.full)
        ).run();
        return jsonResponse(request, env, {
          run_id: runId,
          client_token: clientToken,
          kind,
          preview: analysis.preview
        });
      }
      if (path === "/api/checkout" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const email = String(body.email || "").trim().toLowerCase();
        const productId = String(body.product_id || "").trim();
        const runId = body.run_id ? String(body.run_id).trim() : null;
        if (!emailPattern.test(email) || email.length > 320) {
          return jsonResponse(request, env, { error: "INVALID_EMAIL", message: "\u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0430\u0434\u0440\u0435\u0441 \u044D\u043B\u0435\u043A\u0442\u0440\u043E\u043D\u043D\u043E\u0439 \u043F\u043E\u0447\u0442\u044B \u0434\u043B\u044F \u0447\u0435\u043A\u0430." }, 400);
        }
        const checkout = await createCheckoutOrder(env, { email, productId, runId, clientToken: String(body.client_token || "") });
        if (!checkout.ok) {
          return jsonResponse(request, env, { error: checkout.error, message: checkout.message }, checkout.status);
        }
        return jsonResponse(request, env, {
          payment_url: checkout.payment_url,
          order_id: checkout.order_id,
          product_id: checkout.product_id,
          amount_kopecks: checkout.amount_kopecks
        });
      }
      if (path === "/api/robokassa/result" && (request.method === "POST" || request.method === "GET")) {
        const params = request.method === "POST" ? new URLSearchParams(await request.text()) : url.searchParams;
        const rawOutSum = params.get("OutSum") ?? "";
        const outSum = normalizeOutSum(rawOutSum);
        const invId = params.get("InvId") ?? "";
        const signature = params.get("SignatureValue") ?? "";
        const isTest = env.APP_ENV !== "production" && params.get("IsTest") === "1";
        const shp = collectShp(params);
        if (!outSum || !/^\d+$/.test(invId) || !/^[0-9a-f]{64}$/i.test(signature)) {
          return textResponse("bad request", 400);
        }
        const password2 = (isTest ? env.ROBOKASSA_TEST_PASSWORD_2 : env.ROBOKASSA_PASSWORD_2)?.trim() || "";
        if (!password2) return textResponse("server config", 500);
        const expected = await resultSignature(rawOutSum, invId, password2, shp);
        if (!constantTimeEqual(signature, expected)) {
          return textResponse("bad signature", 403);
        }
        const order = await env.DB.prepare(
          `SELECT o.id, o.product_id, o.run_id, o.email, o.amount_kopecks, o.status, o.is_test, o.access_code, o.tg_chat_id,
                  p.entitlement_type, p.duration_days
           FROM orders o
           JOIN products p ON p.id = o.product_id
           WHERE o.id = ?`
        ).bind(Number(invId)).first();
        if (!order || outSum !== kopecksToOutSum(order.amount_kopecks) || Boolean(order.is_test) !== isTest) {
          return textResponse("order mismatch", 409);
        }
        await fulfillOrder(env, order, ctx);
        return textResponse(`OK${invId}`, 200);
      }
      if (path === "/api/result" && request.method === "GET") {
        const orderId = url.searchParams.get("order_id") || "";
        const runId = url.searchParams.get("run_id") || "";
        const clientToken = url.searchParams.get("client_token") || "";
        const accessCode = url.searchParams.get("access_code") || "";
        if (orderId) {
          let order = await env.DB.prepare(
            `SELECT o.id, o.product_id, o.run_id, o.email, o.amount_kopecks, o.status, o.is_test, o.access_code, o.tg_chat_id,
                    p.entitlement_type, p.duration_days
             FROM orders o JOIN products p ON p.id = o.product_id
             WHERE o.id = ?`
          ).bind(Number(orderId)).first();
          if (!order) return jsonResponse(request, env, { error: "ORDER_NOT_FOUND" }, 404);
          const rawOutSum = url.searchParams.get("out_sum") ?? url.searchParams.get("OutSum") ?? "";
          const sig1 = url.searchParams.get("signature_value") ?? url.searchParams.get("SignatureValue") ?? "";
          const useTest = env.APP_ENV !== "production" && order.is_test === 1;
          const password1 = (useTest ? env.ROBOKASSA_TEST_PASSWORD_1 : env.ROBOKASSA_PASSWORD_1)?.trim() || "";
          const shp = collectShp(url.searchParams);
          if (Object.keys(shp).length === 0 && order.run_id) shp.Shp_run = order.run_id;
          const signed = Boolean(password1 && /^[0-9a-f]{64}$/i.test(sig1) && normalizeOutSum(rawOutSum) === kopecksToOutSum(order.amount_kopecks) && constantTimeEqual(sig1, await successSignature(rawOutSum, String(order.id), password1, shp)));
          let owner = false;
          if (order.run_id && clientToken) {
            owner = Boolean(await env.DB.prepare("SELECT id FROM runs WHERE id = ? AND client_token = ?").bind(order.run_id, clientToken).first());
          }
          if (!signed && !owner) return jsonResponse(request, env, { error: "FORBIDDEN" }, 403);
          if (order.status !== "succeeded") {
            return jsonResponse(request, env, { status: order.status, ready: false });
          }
          if (order.entitlement_type === "subscription") {
            return jsonResponse(request, env, {
              ready: true,
              status: "succeeded",
              product_id: order.product_id,
              access_code: order.access_code,
              bot_url: buildBotUrl(env, order.access_code)
            });
          }
          if (order.run_id) {
            const run = await env.DB.prepare(
              "SELECT id, kind, client_token, full_json, upsell_letter_json, status, upsell_paid FROM runs WHERE id = ?"
            ).bind(order.run_id).first();
            if (!run || !signed && run.client_token !== clientToken) {
              return jsonResponse(request, env, { error: "FORBIDDEN" }, 403);
            }
            return jsonResponse(request, env, {
              ready: true,
              status: "succeeded",
              run_id: run.id,
              kind: run.kind,
              result: JSON.parse(run.full_json),
              upsell_paid: run.upsell_paid === 1,
              upsell_letter: run.upsell_letter_json ? JSON.parse(run.upsell_letter_json) : null
            });
          }
        }
        if (runId && clientToken) {
          const run = await env.DB.prepare(
            "SELECT id, kind, full_json, upsell_letter_json, status, upsell_paid FROM runs WHERE id = ? AND client_token = ?"
          ).bind(runId, clientToken).first();
          if (!run) return jsonResponse(request, env, { error: "NOT_FOUND" }, 404);
          if (run.status !== "paid") return jsonResponse(request, env, { ready: false, status: run.status }, 402);
          return jsonResponse(request, env, {
            ready: true,
            run_id: run.id,
            kind: run.kind,
            result: JSON.parse(run.full_json),
            upsell_paid: run.upsell_paid === 1,
            upsell_letter: run.upsell_letter_json ? JSON.parse(run.upsell_letter_json) : null
          });
        }
        if (accessCode) {
          const sub = await env.DB.prepare(
            "SELECT id, product_id, status, expires_at FROM subscriptions WHERE access_code = ? AND status = 'active' AND expires_at > datetime('now')"
          ).bind(accessCode.trim()).first();
          if (!sub) return jsonResponse(request, env, { error: "INVALID_CODE" }, 404);
          return jsonResponse(request, env, {
            ready: true,
            subscription: sub,
            bot_url: buildBotUrl(env, accessCode.trim())
          });
        }
        return jsonResponse(request, env, { error: "BAD_REQUEST" }, 400);
      }
      if (path === "/api/unlock-with-code" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const code = String(body.access_code || "").trim();
        if (!/^\d{6}$/.test(code)) {
          return jsonResponse(request, env, { error: "INVALID_CODE", message: "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 6-\u0437\u043D\u0430\u0447\u043D\u044B\u0439 \u043A\u043E\u0434 \u0434\u043E\u0441\u0442\u0443\u043F\u0430." }, 400);
        }
        const sub = await env.DB.prepare(
          "SELECT id, product_id, status, expires_at FROM subscriptions WHERE access_code = ? AND status = 'active' AND expires_at > datetime('now')"
        ).bind(code).first();
        if (!sub) {
          return jsonResponse(request, env, { error: "INVALID_CODE", message: "\u041A\u043E\u0434 \u0434\u043E\u0441\u0442\u0443\u043F\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D \u0438\u043B\u0438 \u0441\u0440\u043E\u043A \u0435\u0433\u043E \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044F \u0438\u0441\u0442\u0451\u043A." }, 404);
        }
        if (sub.product_id !== "all_access_999") {
          return jsonResponse(
            request,
            env,
            { error: "PLAN_NOT_ELIGIBLE", message: "\u042D\u0442\u043E\u0442 \u043A\u043E\u0434 \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u0435\u0442 \u043F\u043E\u043C\u043E\u0449\u043D\u0438\u043A\u0430 \u0432 Telegram. \u0414\u043B\u044F \u0441\u0435\u0440\u0432\u0438\u0441\u043E\u0432 \u043D\u0430 \u0441\u0430\u0439\u0442\u0435 \u043D\u0443\u0436\u0435\u043D \u0440\u0430\u0437\u043E\u0432\u044B\u0439 \u043F\u043B\u0430\u0442\u0451\u0436 \u0438\u043B\u0438 \u0430\u0431\u043E\u043D\u0435\u043C\u0435\u043D\u0442 \u0437\u0430 999 \u20BD." },
            403
          );
        }
        const run = await env.DB.prepare(
          "SELECT id, kind, full_json, upsell_letter_json, status, upsell_paid FROM runs WHERE id = ? AND client_token = ?"
        ).bind(String(body.run_id || "").trim(), String(body.client_token || "").trim()).first();
        if (!run) {
          return jsonResponse(request, env, { error: "NOT_FOUND", message: "\u0427\u0435\u0440\u043D\u043E\u0432\u0438\u043A \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D. \u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B \u0435\u0449\u0451 \u0440\u0430\u0437." }, 404);
        }
        await env.DB.prepare("UPDATE runs SET status = 'paid', upsell_paid = 1, paid_at = COALESCE(paid_at, datetime('now')) WHERE id = ?").bind(run.id).run();
        return jsonResponse(request, env, {
          ready: true,
          run_id: run.id,
          kind: run.kind,
          result: JSON.parse(run.full_json),
          upsell_paid: true,
          upsell_letter: run.upsell_letter_json ? JSON.parse(run.upsell_letter_json) : null,
          subscription: sub
        });
      }
      if (path === "/api/claim-free" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const email = String(body.email || "").trim().toLowerCase();
        const runId = String(body.run_id || "").trim();
        const clientToken = String(body.client_token || "").trim();
        if (!emailPattern.test(email) || email.length > 320) {
          return jsonResponse(request, env, { error: "INVALID_EMAIL", message: "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0430\u0434\u0440\u0435\u0441 \u044D\u043B\u0435\u043A\u0442\u0440\u043E\u043D\u043D\u043E\u0439 \u043F\u043E\u0447\u0442\u044B." }, 400);
        }
        const run = await env.DB.prepare(
          "SELECT id, kind, full_json, upsell_letter_json, status, upsell_paid FROM runs WHERE id = ? AND client_token = ?"
        ).bind(runId, clientToken).first();
        if (!run) {
          return jsonResponse(request, env, { error: "NOT_FOUND", message: "\u0427\u0435\u0440\u043D\u043E\u0432\u0438\u043A \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D. \u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u044C\u0442\u0435 \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u044B\u0439 \u0444\u0440\u0430\u0433\u043C\u0435\u043D\u0442 \u0435\u0449\u0451 \u0440\u0430\u0437." }, 404);
        }
        if (run.status === "paid") {
          return jsonResponse(request, env, {
            ready: true,
            free_trial: true,
            run_id: run.id,
            kind: run.kind
          });
        }
        const claim = await env.DB.claimFree(email, run.kind, run.id, clientToken, await hashIp(request));
        if (claim === "used") return jsonResponse(request, env, {
          error: "TRIAL_ALREADY_USED",
          message: "\u041F\u0435\u0440\u0432\u044B\u0439 \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u044B\u0439 \u0440\u0430\u0437\u0431\u043E\u0440 \u0443\u0436\u0435 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u043D. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0440\u0430\u0437\u043E\u0432\u044B\u0439 \u0440\u0430\u0437\u0431\u043E\u0440 \u0438\u043B\u0438 \u0430\u0431\u043E\u043D\u0435\u043C\u0435\u043D\u0442."
        }, 409);
        if (claim === "rate") return jsonResponse(request, env, {
          error: "TRIAL_RATE_LIMIT",
          message: "\u041B\u0438\u043C\u0438\u0442 \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u044B\u0445 \u0440\u0430\u0437\u0431\u043E\u0440\u043E\u0432 \u043D\u0430 \u0441\u0435\u0433\u043E\u0434\u043D\u044F \u0438\u0441\u0447\u0435\u0440\u043F\u0430\u043D."
        }, 429);
        if (claim !== "ok") return jsonResponse(request, env, { error: "NOT_FOUND" }, 404);
        return jsonResponse(request, env, {
          ready: true,
          free_trial: true,
          run_id: run.id,
          kind: run.kind
        });
      }
      if (path === "/api/upsell-letter" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const run = await env.DB.prepare(
          "SELECT id, source_text, full_json, upsell_paid, upsell_letter_json FROM runs WHERE id = ? AND client_token = ?"
        ).bind(body.run_id || "", body.client_token || "").first();
        if (!run) return jsonResponse(request, env, { error: "NOT_FOUND" }, 404);
        if (run.upsell_paid !== 1) return jsonResponse(request, env, { error: "PAYMENT_REQUIRED" }, 402);
        if (run.upsell_letter_json) {
          return jsonResponse(request, env, { ready: true, letter: JSON.parse(run.upsell_letter_json) });
        }
        const apiKey = env.OPENAI_API_KEY?.trim() || "";
        const model = env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";
        if (!apiKey) return jsonResponse(request, env, { error: "SERVER_CONFIG" }, 500);
        const letter = await runLetterDraft(apiKey, model, {
          kind: "letter",
          text: `${run.source_text || ""}

\u0420\u0430\u0437\u0431\u043E\u0440 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430:
${run.full_json}`,
          images: [],
          userContext: String(body.user_context || "").trim()
        });
        await env.DB.prepare("UPDATE runs SET upsell_letter_json = ? WHERE id = ?").bind(JSON.stringify(letter.full), run.id).run();
        return jsonResponse(request, env, { ready: true, letter: letter.full });
      }
      return jsonResponse(request, env, { error: "NOT_FOUND" }, 404);
    } catch (error) {
      return jsonResponse(
        request,
        env,
        { error: "INTERNAL_ERROR", message: "\u041E\u0448\u0438\u0431\u043A\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0430. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u043F\u043E\u0437\u0436\u0435." },
        500
      );
    }
  }
};
export {
  index_default as default
};
