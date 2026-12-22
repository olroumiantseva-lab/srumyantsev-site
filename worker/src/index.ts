import {
  buildSmzReceipt,
  collectShp,
  constantTimeEqual,
  kopecksToOutSum,
  normalizeOutSum,
  paymentSignature,
  type ProductRow,
  resultSignature,
  successSignature,
} from "./robokassa.ts";
import { runDocumentAnalysis, runLetterDraft } from "./llm.ts";
import { handleTelegramWebhook } from "./telegram.ts";

export interface Env {
  DB: D1Database;
  APP_ENV?: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
  ALLOWED_ORIGINS?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_WEBHOOK_SECRET?: string;
  TELEGRAM_BOT_USERNAME?: string;
  ROBOKASSA_MERCHANT_LOGIN?: string;
  ROBOKASSA_PASSWORD_1?: string;
  ROBOKASSA_PASSWORD_2?: string;
  ROBOKASSA_TEST_PASSWORD_1?: string;
  ROBOKASSA_TEST_PASSWORD_2?: string;
}

function buildBotUrl(env: Env, code?: string | null): string {
  const username = (env.TELEGRAM_BOT_USERNAME || "").trim().replace(/^@/, "");
  if (!username) return "";
  return code ? `https://t.me/${username}?start=${encodeURIComponent(code)}` : `https://t.me/${username}`;
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get("Origin") || "";
  const allowed = (env.ALLOWED_ORIGINS || "https://srumyantsev.ru")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const allowOrigin = allowed.includes(origin) ? origin : allowed[0] || "https://srumyantsev.ru";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

function jsonResponse(request: Request, env: Env, data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(request, env),
    },
  });
}

function textResponse(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function generateAccessCode(): string {
  const num = crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000;
  return String(num);
}

async function hashIp(request: Request): Promise<string> {
  const ip =
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`ded-trial:${ip}`));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

type OrderFulfillRow = {
  id: number;
  product_id: string;
  run_id: string | null;
  email: string;
  amount_kopecks: number;
  status: string;
  is_test?: number;
  access_code?: string | null;
  entitlement_type: string;
  duration_days: number | null;
};

async function fulfillOrder(env: Env, order: OrderFulfillRow): Promise<string | null> {
  if (order.status === "succeeded") return order.access_code ?? null;

  let accessCode: string | null = null;
  if (order.entitlement_type === "subscription") {
    accessCode = generateAccessCode();
    const days = order.duration_days || 30;
    await env.DB.prepare(
      `INSERT INTO subscriptions (id, order_id, product_id, email, access_code, status, expires_at)
       VALUES (?, ?, ?, ?, ?, 'active', datetime('now', '+' || ? || ' days'))`,
    )
      .bind(crypto.randomUUID(), order.id, order.product_id, order.email, accessCode, days)
      .run();
  } else if (order.entitlement_type === "run_unlock" && order.run_id) {
    await env.DB.prepare("UPDATE runs SET status = 'paid', paid_at = datetime('now') WHERE id = ?")
      .bind(order.run_id)
      .run();
  } else if (order.entitlement_type === "upsell_letter" && order.run_id) {
    await env.DB.prepare("UPDATE runs SET upsell_paid = 1 WHERE id = ?")
      .bind(order.run_id)
      .run();
  }

  await env.DB.prepare(
    "UPDATE orders SET status = 'succeeded', access_code = ?, paid_at = datetime('now') WHERE id = ?",
  )
    .bind(accessCode, order.id)
    .run();

  return accessCode;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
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
        const productsCount = await env.DB.prepare("SELECT COUNT(*) as cnt FROM products WHERE active = 1").first<{ cnt: number }>();
        return jsonResponse(request, env, {
          ok: true,
          env: env.APP_ENV || "test",
          products: productsCount?.cnt ?? 0,
        });
      }

      if (path === "/api/preview" && request.method === "POST") {
        const body = (await request.json().catch(() => ({}))) as {
          kind?: "document" | "letter";
          text?: string;
          images?: string[];
          user_context?: string;
        };

        const kind = body.kind === "letter" ? "letter" : "document";
        const text = String(body.text || "").trim().slice(0, 30000);
        const images = Array.isArray(body.images) ? body.images.slice(0, 10) : [];
        const userContext = String(body.user_context || "").trim().slice(0, 1000);

        if (!text && images.length === 0) {
          return jsonResponse(request, env, { error: "EMPTY_INPUT", message: "Загрузите фото документа, PDF или вставьте текст." }, 400);
        }

        const apiKey = env.OPENAI_API_KEY?.trim() || "";
        const model = env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";
        if (!apiKey) {
          return jsonResponse(request, env, { error: "SERVER_CONFIG", message: "ИИ-сервис пока не настроен." }, 500);
        }

        const analysis =
          kind === "letter"
            ? await runLetterDraft(apiKey, model, { kind, text, images, userContext })
            : await runDocumentAnalysis(apiKey, model, { kind, text, images, userContext });

        const runId = crypto.randomUUID();
        const clientToken = crypto.randomUUID();

        await env.DB.prepare(
          `INSERT INTO runs (id, kind, client_token, source_text, has_images, user_context, preview_json, full_json, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'preview')`,
        )
          .bind(
            runId,
            kind,
            clientToken,
            text.slice(0, 30000),
            images.length > 0 ? 1 : 0,
            userContext,
            JSON.stringify(analysis.preview),
            JSON.stringify(analysis.full),
          )
          .run();

        return jsonResponse(request, env, {
          run_id: runId,
          client_token: clientToken,
          kind,
          preview: analysis.preview,
        });
      }

      if (path === "/api/checkout" && request.method === "POST") {
        const body = (await request.json().catch(() => ({}))) as {
          email?: string;
          product_id?: string;
          run_id?: string | null;
        };

        const email = String(body.email || "").trim().toLowerCase();
        const productId = String(body.product_id || "").trim();
        const runId = body.run_id ? String(body.run_id).trim() : null;

        if (!emailPattern.test(email) || email.length > 320) {
          return jsonResponse(request, env, { error: "INVALID_EMAIL", message: "Проверьте адрес электронной почты для чека." }, 400);
        }

        const product = await env.DB.prepare(
          "SELECT id, name, receipt_name, amount_kopecks, currency, entitlement_type, duration_days, active FROM products WHERE id = ? AND active = 1",
        )
          .bind(productId)
          .first<ProductRow>();

        if (!product) {
          return jsonResponse(request, env, { error: "PRODUCT_NOT_FOUND", message: "Выбранный тариф не найден." }, 404);
        }

        if (product.entitlement_type === "run_unlock" || product.entitlement_type === "upsell_letter") {
          if (!runId) {
            return jsonResponse(request, env, { error: "RUN_REQUIRED", message: "Сначала загрузите документ или опишите ситуацию." }, 400);
          }
          const runRow = await env.DB.prepare("SELECT id FROM runs WHERE id = ?").bind(runId).first<{ id: string }>();
          if (!runRow) {
            return jsonResponse(request, env, { error: "RUN_NOT_FOUND", message: "Черновик не найден. Загрузите документ ещё раз." }, 404);
          }
        }

        const isTest = env.APP_ENV !== "production";
        const login = env.ROBOKASSA_MERCHANT_LOGIN?.trim() || "";
        const password1 = (isTest ? env.ROBOKASSA_TEST_PASSWORD_1 : env.ROBOKASSA_PASSWORD_1)?.trim() || "";
        if (!login || !password1) {
          return jsonResponse(request, env, { error: "SERVER_CONFIG", message: "Оплата пока не настроена." }, 500);
        }

        const insertResult = await env.DB.prepare(
          `INSERT INTO orders (product_id, run_id, email, amount_kopecks, status, is_test)
           VALUES (?, ?, ?, ?, 'pending', ?)`,
        )
          .bind(product.id, runId, email, product.amount_kopecks, isTest ? 1 : 0)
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

        return jsonResponse(request, env, {
          payment_url: paymentUrl.toString(),
          order_id: orderId,
          product_id: product.id,
          amount_kopecks: product.amount_kopecks,
        });
      }

      if (path === "/api/robokassa/result" && (request.method === "POST" || request.method === "GET")) {
        const params =
          request.method === "POST"
            ? new URLSearchParams(await request.text())
            : url.searchParams;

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
          `SELECT o.id, o.product_id, o.run_id, o.email, o.amount_kopecks, o.status, o.is_test, o.access_code,
                  p.entitlement_type, p.duration_days
           FROM orders o
           JOIN products p ON p.id = o.product_id
           WHERE o.id = ?`,
        )
          .bind(Number(invId))
          .first<OrderFulfillRow>();

        if (!order || outSum !== kopecksToOutSum(order.amount_kopecks)) {
          return textResponse("order mismatch", 409);
        }

        await fulfillOrder(env, order);

        return textResponse(`OK${invId}`, 200);
      }

      if (path === "/api/result" && request.method === "GET") {
        const orderId = url.searchParams.get("order_id") || "";
        const runId = url.searchParams.get("run_id") || "";
        const clientToken = url.searchParams.get("client_token") || "";
        const accessCode = url.searchParams.get("access_code") || "";

        if (orderId) {
          let order = await env.DB.prepare(
            `SELECT o.id, o.product_id, o.run_id, o.email, o.amount_kopecks, o.status, o.is_test, o.access_code,
                    p.entitlement_type, p.duration_days
             FROM orders o JOIN products p ON p.id = o.product_id
             WHERE o.id = ?`,
          )
            .bind(Number(orderId))
            .first<OrderFulfillRow>();

          if (!order) return jsonResponse(request, env, { error: "ORDER_NOT_FOUND" }, 404);

          if (order.status !== "succeeded") {
            // Резервное подтверждение по подписи SuccessURL (Пароль №1), если ResultURL ещё в пути.
            const rawOutSum = url.searchParams.get("out_sum") ?? url.searchParams.get("OutSum") ?? "";
            const sig1 = url.searchParams.get("signature_value") ?? url.searchParams.get("SignatureValue") ?? "";
            const normalizedSum = normalizeOutSum(rawOutSum);
            const useTest = env.APP_ENV !== "production" && order.is_test === 1;
            const password1 = (useTest ? env.ROBOKASSA_TEST_PASSWORD_1 : env.ROBOKASSA_PASSWORD_1)?.trim() || "";
            if (normalizedSum && /^[0-9a-f]{64}$/i.test(sig1) && password1 && normalizedSum === kopecksToOutSum(order.amount_kopecks)) {
              const shp = collectShp(url.searchParams);
              if (Object.keys(shp).length === 0 && order.run_id) shp.Shp_run = order.run_id;
              const expectedSuccess = await successSignature(rawOutSum, String(order.id), password1, shp);
              if (constantTimeEqual(sig1, expectedSuccess)) {
                const code = await fulfillOrder(env, order);
                order = { ...order, status: "succeeded", access_code: code };
              }
            }
          }

          if (order.status !== "succeeded") {
            return jsonResponse(request, env, { status: order.status, ready: false });
          }

          if (order.entitlement_type === "subscription") {
            return jsonResponse(request, env, {
              ready: true,
              status: "succeeded",
              product_id: order.product_id,
              access_code: order.access_code,
              bot_url: buildBotUrl(env, order.access_code),
            });
          }

          if (order.run_id) {
            const run = await env.DB.prepare(
              "SELECT id, kind, client_token, full_json, upsell_letter_json, status, upsell_paid FROM runs WHERE id = ?",
            )
              .bind(order.run_id)
              .first<{
                id: string;
                kind: string;
                client_token: string;
                full_json: string;
                upsell_letter_json: string | null;
                status: string;
                upsell_paid: number;
              }>();

            if (!run || (clientToken && run.client_token !== clientToken)) {
              return jsonResponse(request, env, { error: "FORBIDDEN" }, 403);
            }

            return jsonResponse(request, env, {
              ready: true,
              status: "succeeded",
              run_id: run.id,
              kind: run.kind,
              result: JSON.parse(run.full_json),
              upsell_paid: run.upsell_paid === 1,
              upsell_letter: run.upsell_letter_json ? JSON.parse(run.upsell_letter_json) : null,
            });
          }
        }

        if (runId && clientToken) {
          const run = await env.DB.prepare(
            "SELECT id, kind, full_json, upsell_letter_json, status, upsell_paid FROM runs WHERE id = ? AND client_token = ?",
          )
            .bind(runId, clientToken)
            .first<{
              id: string;
              kind: string;
              full_json: string;
              upsell_letter_json: string | null;
              status: string;
              upsell_paid: number;
            }>();

          if (!run) return jsonResponse(request, env, { error: "NOT_FOUND" }, 404);
          if (run.status !== "paid") return jsonResponse(request, env, { ready: false, status: run.status }, 402);

          return jsonResponse(request, env, {
            ready: true,
            run_id: run.id,
            kind: run.kind,
            result: JSON.parse(run.full_json),
            upsell_paid: run.upsell_paid === 1,
            upsell_letter: run.upsell_letter_json ? JSON.parse(run.upsell_letter_json) : null,
          });
        }

        if (accessCode) {
          const sub = await env.DB.prepare(
            "SELECT id, product_id, status, expires_at FROM subscriptions WHERE access_code = ? AND status = 'active' AND expires_at > datetime('now')",
          )
            .bind(accessCode.trim())
            .first<{ id: string; product_id: string; status: string; expires_at: string }>();
          if (!sub) return jsonResponse(request, env, { error: "INVALID_CODE" }, 404);
          return jsonResponse(request, env, {
            ready: true,
            subscription: sub,
            bot_url: buildBotUrl(env, accessCode.trim()),
          });
        }

        return jsonResponse(request, env, { error: "BAD_REQUEST" }, 400);
      }

      if (path === "/api/unlock-with-code" && request.method === "POST") {
        const body = (await request.json().catch(() => ({}))) as {
          access_code?: string;
          run_id?: string;
          client_token?: string;
        };

        const code = String(body.access_code || "").trim();
        if (!/^\d{6}$/.test(code)) {
          return jsonResponse(request, env, { error: "INVALID_CODE", message: "Введите 6-значный код доступа." }, 400);
        }

        const sub = await env.DB.prepare(
          "SELECT id, product_id, status, expires_at FROM subscriptions WHERE access_code = ? AND status = 'active' AND expires_at > datetime('now')",
        )
          .bind(code)
          .first<{ id: string; product_id: string; status: string; expires_at: string }>();

        if (!sub) {
          return jsonResponse(request, env, { error: "INVALID_CODE", message: "Код доступа не найден или срок его действия истёк." }, 404);
        }

        if (sub.product_id !== "all_access_999") {
          return jsonResponse(
            request,
            env,
            { error: "PLAN_NOT_ELIGIBLE", message: "Этот код открывает помощника в Telegram. Для сервисов на сайте нужен разовый платёж или абонемент за 999 ₽." },
            403,
          );
        }

        const run = await env.DB.prepare(
          "SELECT id, kind, full_json, upsell_letter_json, status, upsell_paid FROM runs WHERE id = ? AND client_token = ?",
        )
          .bind(String(body.run_id || "").trim(), String(body.client_token || "").trim())
          .first<{
            id: string;
            kind: string;
            full_json: string;
            upsell_letter_json: string | null;
            status: string;
            upsell_paid: number;
          }>();

        if (!run) {
          return jsonResponse(request, env, { error: "NOT_FOUND", message: "Черновик не найден. Загрузите материал ещё раз." }, 404);
        }

        await env.DB.prepare("UPDATE runs SET status = 'paid', upsell_paid = 1, paid_at = COALESCE(paid_at, datetime('now')) WHERE id = ?")
          .bind(run.id)
          .run();

        return jsonResponse(request, env, {
          ready: true,
          run_id: run.id,
          kind: run.kind,
          result: JSON.parse(run.full_json),
          upsell_paid: true,
          upsell_letter: run.upsell_letter_json ? JSON.parse(run.upsell_letter_json) : null,
          subscription: sub,
        });
      }

      if (path === "/api/claim-free" && request.method === "POST") {
        const body = (await request.json().catch(() => ({}))) as {
          email?: string;
          run_id?: string;
          client_token?: string;
        };

        const email = String(body.email || "").trim().toLowerCase();
        const runId = String(body.run_id || "").trim();
        const clientToken = String(body.client_token || "").trim();

        if (!emailPattern.test(email) || email.length > 320) {
          return jsonResponse(request, env, { error: "INVALID_EMAIL", message: "Введите корректный адрес электронной почты." }, 400);
        }

        const run = await env.DB.prepare(
          "SELECT id, kind, full_json, upsell_letter_json, status, upsell_paid FROM runs WHERE id = ? AND client_token = ?",
        )
          .bind(runId, clientToken)
          .first<{
            id: string;
            kind: string;
            full_json: string;
            upsell_letter_json: string | null;
            status: string;
            upsell_paid: number;
          }>();

        if (!run) {
          return jsonResponse(request, env, { error: "NOT_FOUND", message: "Черновик не найден. Подготовьте бесплатный фрагмент ещё раз." }, 404);
        }

        if (run.status === "paid") {
          return jsonResponse(request, env, {
            ready: true,
            free_trial: true,
            run_id: run.id,
            kind: run.kind,
          });
        }

        const existingEmail = await env.DB.prepare(
          "SELECT id FROM free_trials WHERE email = ? AND kind = ? LIMIT 1",
        )
          .bind(email, run.kind)
          .first<{ id: number }>();

        if (existingEmail) {
          return jsonResponse(
            request,
            env,
            {
              error: "TRIAL_ALREADY_USED",
              message: "На эту почту бесплатный разбор для этого сервиса уже открывался. Оплатите разовый разбор (99 ₽) или войдите по коду абонемента.",
            },
            409,
          );
        }

        const ipHash = await hashIp(request);
        const recentIp = await env.DB.prepare(
          "SELECT COUNT(*) AS cnt FROM free_trials WHERE ip_hash = ? AND created_at > datetime('now', '-24 hours')",
        )
          .bind(ipHash)
          .first<{ cnt: number }>();

        if ((recentIp?.cnt ?? 0) >= 4) {
          return jsonResponse(
            request,
            env,
            {
              error: "TRIAL_RATE_LIMIT",
              message: "С этого подключения сегодня уже открывали бесплатные разборы. Вы можете оплатить разовый разбор (99 ₽) или открыть по коду абонемента.",
            },
            429,
          );
        }

        await env.DB.prepare(
          "INSERT INTO free_trials (email, kind, run_id, ip_hash) VALUES (?, ?, ?, ?)",
        )
          .bind(email, run.kind, run.id, ipHash)
          .run();

        await env.DB.prepare(
          "UPDATE runs SET status = 'paid', paid_at = COALESCE(paid_at, datetime('now')) WHERE id = ?",
        )
          .bind(run.id)
          .run();

        return jsonResponse(request, env, {
          ready: true,
          free_trial: true,
          run_id: run.id,
          kind: run.kind,
        });
      }

      if (path === "/api/upsell-letter" && request.method === "POST") {
        const body = (await request.json().catch(() => ({}))) as {
          run_id?: string;
          client_token?: string;
          user_context?: string;
        };

        const run = await env.DB.prepare(
          "SELECT id, source_text, full_json, upsell_paid, upsell_letter_json FROM runs WHERE id = ? AND client_token = ?",
        )
          .bind(body.run_id || "", body.client_token || "")
          .first<{
            id: string;
            source_text: string | null;
            full_json: string;
            upsell_paid: number;
            upsell_letter_json: string | null;
          }>();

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
          text: `${run.source_text || ""}\n\nРазбор документа:\n${run.full_json}`,
          images: [],
          userContext: String(body.user_context || "").trim(),
        });

        await env.DB.prepare("UPDATE runs SET upsell_letter_json = ? WHERE id = ?")
          .bind(JSON.stringify(letter.full), run.id)
          .run();

        return jsonResponse(request, env, { ready: true, letter: letter.full });
      }

      return jsonResponse(request, env, { error: "NOT_FOUND" }, 404);
    } catch (error) {
      return jsonResponse(
        request,
        env,
        { error: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Ошибка сервера" },
        500,
      );
    }
  },
};
