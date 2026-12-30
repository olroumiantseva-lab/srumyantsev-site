(function () {
  "use strict";
  const forms = document.querySelectorAll("[data-payment-form]");
  if (!forms.length) return;

  const track = (name, data = {}) => window.dedServiceTrack?.(name, {product:data.product});

  forms.forEach((form) => {
    const submit = form.querySelector("[data-payment-submit]");
    const errorBox = form.querySelector("[data-payment-error]");
    const idleLabel = submit ? submit.textContent : "Оплатить";

    function showError(message) {
      if (!errorBox) return;
      errorBox.textContent = message;
      errorBox.classList.remove("hidden");
    }

    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (errorBox) errorBox.classList.add("hidden");
      if (!form.reportValidity()) return;

      const apiUrl =
        (window.__API_CONFIG__ && window.__API_CONFIG__.workerUrl) ||
        (window.__SUPABASE_CONFIG__ && window.__SUPABASE_CONFIG__.url) ||
        "";

      const formData = new FormData(form);
      const email = String(formData.get("email") || "").trim().toLowerCase();
      const productId =
        form.getAttribute("data-product-id") ||
        String(formData.get("product_id") || "").trim() ||
        "doc_explain_299";

      const runId =
        form.getAttribute("data-run-id") ||
        localStorage.getItem("ded_active_run_id") ||
        null;

      if (!apiUrl) {
        showError("Оплата пока не настроена. Напишите Сергею в Telegram.");
        return;
      }

      if (submit) {
        submit.disabled = true;
        submit.textContent = "Создаём платёж…";
      }

      try {
        const response = await fetch(`${apiUrl}/api/checkout`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            product_id: productId,
            run_id: productId === "tg_bot_299" || productId === "all_access_999" ? null : runId,
            client_token: productId === "tg_bot_299" || productId === "all_access_999" ? null : (runId ? localStorage.getItem(`ded_client_token_${runId}`) : null),
          }),
        });
        const payload = await response.json().catch(function () {
          return {};
        });
        if (!response.ok || !payload.payment_url) {
          throw new Error(payload.message || "Не удалось создать платёж.");
        }
        if (payload.order_id && runId && productId !== "tg_bot_299" && productId !== "all_access_999") {
          localStorage.setItem(`ded_order_run_${payload.order_id}`, runId);
        }
        track("checkout_start", { product: productId, order_id: payload.order_id });
        window.location.assign(payload.payment_url);
      } catch (error) {
        showError(error instanceof Error ? error.message : "Не удалось создать платёж. Попробуйте ещё раз.");
        track("checkout_error", { product: productId });
        if (submit) {
          submit.disabled = false;
          submit.textContent = idleLabel;
        }
      }
    });
  });
})();
