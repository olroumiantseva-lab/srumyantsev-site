import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import worker from "./storage-test-adapter.mjs";
import {
  buildSmzReceipt,
  kopecksToOutSum,
  normalizeOutSum,
  paymentSignature,
  resultSignature,
  successSignature,
} from "../src/robokassa.ts";

const PRODUCTS = {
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

function createMockDb() {
  const runs = new Map();
  const orders = new Map();
  const subscriptions = new Map();
  let nextOrderId = 100;

  runs.set("run-doc-1", {
    id: "run-doc-1",
    kind: "document",
    client_token: "token-doc-1",
    source_text: "Договор аренды",
    full_json: JSON.stringify({ title: "Разбор", summary: "Итог", plain_points: ["Пункт 1"] }),
    upsell_letter_json: null,
    status: "preview",
    upsell_paid: 0,
  });

  return {
    runs,
    orders,
    subscriptions,
    prepare(sql) {
      let bound = [];
      return {
        bind(...args) {
          bound = args;
          return this;
        },
        async first() {
          if (sql.includes("COUNT(*) as cnt FROM products")) {
            return { cnt: Object.keys(PRODUCTS).length };
          }
          if (sql.includes("FROM products WHERE id = ?")) {
            return PRODUCTS[bound[0]] || null;
          }
          if (sql.includes("SELECT id FROM runs WHERE id = ?")) {
            return runs.has(bound[0]) ? { id: bound[0] } : null;
          }
          if (sql.includes("FROM orders o") && sql.includes("JOIN products p")) {
            const ord = orders.get(Number(bound[0]));
            if (!ord) return null;
            const prod = PRODUCTS[ord.product_id];
            return {
              ...ord,
              is_test: ord.is_test ?? 1,
              entitlement_type: prod.entitlement_type,
              duration_days: prod.duration_days,
            };
          }
          if (sql.includes("FROM runs WHERE id = ?")) {
            return runs.get(bound[0]) || null;
          }
          if (sql.includes("FROM subscriptions WHERE access_code = ?")) {
            return [...subscriptions.values()].find((s) => s.access_code === bound[0]) || null;
          }
          return null;
        },
        async run() {
          if (sql.startsWith("INSERT INTO orders")) {
            const id = ++nextOrderId;
            orders.set(id, {
              id,
              product_id: bound[0],
              run_id: bound[1],
              email: bound[2],
              amount_kopecks: bound[3],
              status: "pending",
              is_test: bound[4],
              access_code: null,
            });
            return { meta: { last_row_id: id } };
          }
          if (sql.startsWith("INSERT INTO subscriptions")) {
            subscriptions.set(bound[0], {
              id: bound[0],
              order_id: bound[1],
              product_id: bound[2],
              email: bound[3],
              access_code: bound[4],
              status: "active",
              expires_at: "2027-01-20",
            });
            return { meta: {} };
          }
          if (sql.startsWith("UPDATE runs SET status = 'paid'")) {
            const r = runs.get(bound[0]);
            if (r) r.status = "paid";
            return { meta: {} };
          }
          if (sql.startsWith("UPDATE runs SET upsell_paid = 1")) {
            const r = runs.get(bound[0]);
            if (r) r.upsell_paid = 1;
            return { meta: {} };
          }
          if (sql.startsWith("UPDATE orders SET status = 'succeeded'")) {
            const ord = orders.get(bound[1]);
            if (ord) {
              ord.status = "succeeded";
              ord.access_code = bound[0];
            }
            return { meta: {} };
          }
          return { meta: {} };
        },
      };
    },
  };
}

test("schema.sql contains all 5 matrix products with exact SMZ receipt names", () => {
  const schema = readFileSync(resolve(import.meta.dirname, "../schema.sql"), "utf8");
  for (const prod of Object.values(PRODUCTS)) {
    assert.ok(schema.includes(`'${prod.id}'`), `Missing ${prod.id} in schema.sql`);
    assert.ok(schema.includes(`'${prod.receipt_name}'`), `Missing receipt_name ${prod.receipt_name}`);
    assert.ok(schema.includes(String(prod.amount_kopecks)), `Missing amount ${prod.amount_kopecks}`);
  }
});

test("buildSmzReceipt formats valid NPhD/54-FZ JSON without extra wording", () => {
  const raw = buildSmzReceipt("Разбор документа", 9900);
  const parsed = JSON.parse(raw);
  assert.deepEqual(parsed, {
    items: [
      {
        name: "Разбор документа",
        quantity: 1,
        sum: 99,
        payment_method: "full_payment",
        payment_object: "service",
        tax: "none",
      },
    ],
  });
});

test("Robokassa signatures and OutSum normalization match SHA-256 spec", async () => {
  assert.equal(normalizeOutSum("299"), "299.00");
  assert.equal(normalizeOutSum("99.00"), "99.00");
  assert.equal(kopecksToOutSum(99900), "999.00");

  const sig = await paymentSignature("test_login", "299.00", "101", "pass1", "encReceipt", {
    Shp_run: "run-1",
  });
  assert.match(sig, /^[0-9a-f]{64}$/);
});

test("End-to-end checkout -> Robokassa webhook -> instant result without email link", async () => {
  const db = createMockDb();
  const env = {
    DB: db,
    APP_ENV: "test",
    ALLOWED_ORIGINS: "https://srumyantsev.ru",
    ROBOKASSA_MERCHANT_LOGIN: "ded_test",
    ROBOKASSA_TEST_PASSWORD_1: "test_pass_1",
    ROBOKASSA_TEST_PASSWORD_2: "test_pass_2",
  };

  // 1. Health
  const healthRes = await worker.fetch(new Request("https://api.test/api/health"), env);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.products, 5);

  // 2. Checkout for doc_explain_299
  const checkoutRes = await worker.fetch(
    new Request("https://api.test/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://srumyantsev.ru" },
      body: JSON.stringify({
        email: "user@example.ru",
        product_id: "doc_explain_299",
        run_id: "run-doc-1",
        client_token: "token-doc-1",
      }),
    }),
    env,
  );
  assert.equal(checkoutRes.status, 200);
  const checkout = await checkoutRes.json();
  assert.equal(checkout.amount_kopecks, 9900);

  const payUrl = new URL(checkout.payment_url);
  assert.equal(payUrl.searchParams.get("OutSum"), "99.00");
  assert.equal(payUrl.searchParams.get("IsTest"), "1");
  const receiptJson = JSON.parse(decodeURIComponent(payUrl.searchParams.get("Receipt")));
  assert.equal(receiptJson.items[0].name, "Разбор документа");

  // 3. Reject forged Robokassa callback
  const forgedRes = await worker.fetch(
    new Request("https://api.test/api/robokassa/result", {
      method: "POST",
      body: new URLSearchParams({
        OutSum: "99.00",
        InvId: checkout.order_id,
        SignatureValue: "0".repeat(64),
        IsTest: "1",
        Shp_run: "run-doc-1",
      }),
    }),
    env,
  );
  assert.equal(forgedRes.status, 403);

  // 4. Reject amount tampering
  const tamperedSig = await resultSignature("49.00", checkout.order_id, "test_pass_2", {
    Shp_run: "run-doc-1",
  });
  const tamperedRes = await worker.fetch(
    new Request("https://api.test/api/robokassa/result", {
      method: "POST",
      body: new URLSearchParams({
        OutSum: "49.00",
        InvId: checkout.order_id,
        SignatureValue: tamperedSig,
        IsTest: "1",
        Shp_run: "run-doc-1",
      }),
    }),
    env,
  );
  assert.equal(tamperedRes.status, 409);

  // 5. Valid Robokassa callback -> OK<InvId>
  const validSig = await resultSignature("99.00", checkout.order_id, "test_pass_2", {
    Shp_run: "run-doc-1",
  });
  const callbackRes = await worker.fetch(
    new Request("https://api.test/api/robokassa/result", {
      method: "POST",
      body: new URLSearchParams({
        OutSum: "99.00",
        InvId: checkout.order_id,
        SignatureValue: validSig,
        IsTest: "1",
        Shp_run: "run-doc-1",
      }),
    }),
    env,
  );
  assert.equal(callbackRes.status, 200);
  assert.equal(await callbackRes.text(), `OK${checkout.order_id}`);

  // 6. Instant result fetch without email link
  const resultRes = await worker.fetch(
    new Request(`https://api.test/api/result?order_id=${checkout.order_id}&client_token=token-doc-1`),
    env,
  );
  assert.equal(resultRes.status, 200);
  const resultData = await resultRes.json();
  assert.equal(resultData.ready, true);
  assert.equal(resultData.result.title, "Разбор");

  // 7. Subscription 999 creates 6-digit access_code
  const subCheckoutRes = await worker.fetch(
    new Request("https://api.test/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "sub@example.ru", product_id: "all_access_999" }),
    }),
    env,
  );
  const subCheckout = await subCheckoutRes.json();
  const subSig = await resultSignature("999.00", subCheckout.order_id, "test_pass_2");
  const subCb = await worker.fetch(
    new Request("https://api.test/api/robokassa/result", {
      method: "POST",
      body: new URLSearchParams({
        OutSum: "999.00",
        InvId: subCheckout.order_id,
        SignatureValue: subSig,
        IsTest: "1",
      }),
    }),
    env,
  );
  assert.equal(subCb.status, 200);

  const denied = await worker.fetch(new Request(`https://api.test/api/result?order_id=${subCheckout.order_id}`), env);
  assert.equal(denied.status, 403);
  const subSuccessSig = await successSignature("999.00", subCheckout.order_id, "test_pass_1");
  const subRes = await worker.fetch(
    new Request(`https://api.test/api/result?order_id=${subCheckout.order_id}&OutSum=999.00&SignatureValue=${subSuccessSig}`),
    env,
  );
  const subData = await subRes.json();
  assert.equal(subData.ready, true);
  assert.match(subData.access_code, /^\d{6}$/);

  // 8. Unlock another preview run using 999 subscription access_code
  runsSetForUnlock: {
    db.runs.set("run-doc-2", {
      id: "run-doc-2",
      kind: "document",
      client_token: "token-doc-2",
      source_text: "Квитанция ЖКХ",
      full_json: JSON.stringify({ title: "Разбор квитанции", summary: "Итог", plain_points: ["Пункт 1"] }),
      upsell_letter_json: null,
      status: "preview",
      upsell_paid: 0,
    });
    const unlockRes = await worker.fetch(
      new Request("https://api.test/api/unlock-with-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          access_code: subData.access_code,
          run_id: "run-doc-2",
          client_token: "token-doc-2",
        }),
      }),
      env,
    );
    assert.equal(unlockRes.status, 200);
    const unlockData = await unlockRes.json();
    assert.equal(unlockData.ready, true);
    assert.equal(unlockData.upsell_paid, true);
    assert.equal(unlockData.result.title, "Разбор квитанции");
  }
});

test("SuccessURL verifies ownership without granting access before ResultURL", async () => {
  const db = createMockDb();
  const env = {
    DB: db,
    APP_ENV: "test",
    ALLOWED_ORIGINS: "https://srumyantsev.ru",
    ROBOKASSA_MERCHANT_LOGIN: "ded_test",
    ROBOKASSA_TEST_PASSWORD_1: "test_pass_1",
    ROBOKASSA_TEST_PASSWORD_2: "test_pass_2",
  };

  const checkoutRes = await worker.fetch(
    new Request("https://api.test/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "user@example.ru", product_id: "doc_explain_299", run_id: "run-doc-1", client_token: "token-doc-1" }),
    }),
    env,
  );
  const checkout = await checkoutRes.json();
  const sig1 = await successSignature("99.00", checkout.order_id, "test_pass_1", { Shp_run: "run-doc-1" });

  const resultRes = await worker.fetch(
    new Request(
      `https://api.test/api/result?order_id=${checkout.order_id}&client_token=token-doc-1&OutSum=99.00&SignatureValue=${sig1}&Shp_run=run-doc-1`,
    ),
    env,
  );
  assert.equal(resultRes.status, 200);
  const data = await resultRes.json();
  assert.equal(data.ready, false);
  assert.equal(data.status, "pending");
});
