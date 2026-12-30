import {
  buildSmzReceipt,
  kopecksToOutSum,
  paymentSignature,
  type ProductRow,
} from "./robokassa.ts";

import type { YdbStorage } from "./storage.ts";

export interface CheckoutEnv {
  DB: YdbStorage;
  APP_ENV?: string;
  ROBOKASSA_MERCHANT_LOGIN?: string;
  ROBOKASSA_PASSWORD_1?: string;
  ROBOKASSA_TEST_PASSWORD_1?: string;
}

export type CreateCheckoutInput = {
  email: string;
  productId: string;
  runId: string | null;
  tgChatId?: string | null;
  clientToken?: string;
};

export type CreateCheckoutResult =
  | {
      ok: true;
      payment_url: string;
      order_id: string;
      product_id: string;
      amount_kopecks: number;
    }
  | {
      ok: false;
      status: number;
      error: string;
      message: string;
    };

export async function createCheckoutOrder(
  env: CheckoutEnv,
  input: CreateCheckoutInput,
): Promise<CreateCheckoutResult> {
  const email = String(input.email || "").trim().toLowerCase();
  const productId = String(input.productId || "").trim();
  const runId = input.runId ? String(input.runId).trim() : null;
  const tgChatId = input.tgChatId ? String(input.tgChatId).trim() : null;

  const product = await env.DB.prepare(
    "SELECT id, name, receipt_name, amount_kopecks, currency, entitlement_type, duration_days, active FROM products WHERE id = ? AND active = 1",
  )
    .bind(productId)
    .first<ProductRow>();

  if (!product) {
    return { ok: false, status: 404, error: "PRODUCT_NOT_FOUND", message: "Выбранный тариф не найден." };
  }

  if (product.entitlement_type === "run_unlock" || product.entitlement_type === "upsell_letter") {
    if (!runId) {
      return { ok: false, status: 400, error: "RUN_REQUIRED", message: "Сначала загрузите документ или опишите ситуацию." };
    }
    const runRow = tgChatId
      ? await env.DB.prepare("SELECT id FROM runs WHERE id = ?").bind(runId).first<{ id: string }>()
      : await env.DB.prepare("SELECT id FROM runs WHERE id = ? AND client_token = ?").bind(runId, input.clientToken || "").first<{ id: string }>();
    if (!runRow) {
      return { ok: false, status: 404, error: "RUN_NOT_FOUND", message: "Черновик не найден. Загрузите документ ещё раз." };
    }
  }

  const isTest = env.APP_ENV !== "production";
  const login = env.ROBOKASSA_MERCHANT_LOGIN?.trim() || "";
  const password1 = (isTest ? env.ROBOKASSA_TEST_PASSWORD_1 : env.ROBOKASSA_PASSWORD_1)?.trim() || "";
  if (!login || !password1) {
    return { ok: false, status: 500, error: "SERVER_CONFIG", message: "Оплата пока не настроена." };
  }

  const insertResult = await env.DB.prepare(
    `INSERT INTO orders (product_id, run_id, email, amount_kopecks, status, is_test, tg_chat_id)
     VALUES (?, ?, ?, ?, 'pending', ?, ?)`,
  )
    .bind(product.id, runId, email, product.amount_kopecks, isTest ? 1 : 0, tgChatId)
    .run();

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
    amount_kopecks: product.amount_kopecks,
  };
}
