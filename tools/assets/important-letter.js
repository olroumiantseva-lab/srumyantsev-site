(() => {
  const apiUrl =
    (window.__API_CONFIG__ && window.__API_CONFIG__.workerUrl) ||
    (window.__SUPABASE_CONFIG__ && window.__SUPABASE_CONFIG__.url) ||
    '';

  const form = document.getElementById('important-letter-form');
  if (!form) return;

  const err = document.getElementById('letter-error');
  const submit = document.getElementById('letter-submit');
  const buy = document.getElementById('letter-buy');
  const fileInput = document.getElementById('letter-file');
  let runId = '';

  const fire = (name, data = {}) => window.dedServiceTrack?.(name, {product:'letter_full_299', goal:data.tone, has_images:data.has_images});

  const compressImage = (file) =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        try {
          const max = 1600;
          const scale = Math.min(1, max / Math.max(image.naturalWidth || 1, image.naturalHeight || 1));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          const ctx = canvas.getContext('2d', { alpha: false });
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } finally {
          URL.revokeObjectURL(url);
        }
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Не удалось прочитать фото.'));
      };
      image.src = url;
    });

  const collectImages = async () => {
    const files = Array.from(fileInput?.files || []);
    const imageFiles = files.filter((f) => /^image\/(jpeg|png|webp)$/i.test(f.type)).slice(0, 10);
    const urls = [];
    for (const f of imageFiles) {
      try {
        urls.push(await compressImage(f));
      } catch {}
    }
    return urls;
  };

  let awaitingAccess = false;
  const startEmail = document.getElementById('letter-start-email');
  const startCode = document.getElementById('letter-start-code');
  const startConsent = document.getElementById('letter-start-consent');
  const startOffer = document.getElementById('letter-start-offer');
  const storedCode = localStorage.getItem('ded_access_code') || '';
  if (/^\d{6}$/.test(storedCode)) startCode.value = storedCode;
  const validateAccess = () => {
    const code = String(startCode.value || '').trim();
    const email = String(startEmail.value || '').trim().toLowerCase();
    if (!startConsent.checked) return 'Подтвердите согласие на обработку персональных данных.';
    if (!startOffer.checked) return 'Примите условия оферты.';
    if (code && !/^\d{6}$/.test(code)) return 'Введите 6-значный код абонемента.';
    if (!code && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Введите электронную почту или код абонемента.';
    return '';
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submit.disabled || awaitingAccess) return;
    const accessError = validateAccess();
    if (accessError) { err.textContent = accessError; err.classList.remove('hidden'); err.focus(); err.scrollIntoView({block:'center', behavior:'smooth'}); return; }
    err.classList.add('hidden');
    err.textContent = '';

    const recipient = document.getElementById('recipient').value.trim();
    const situation = document.getElementById('situation').value.trim();
    const goal = document.getElementById('goal').value.trim();
    const facts = document.getElementById('facts').value.trim();
    const tone = form.querySelector('[name="tone"]:checked')?.value || 'neutral';
    submit.disabled = true;
    const images = await collectImages().catch(() => []);

    if (!recipient || (situation.length < 12 && images.length === 0) || goal.length < 5) {
      err.textContent = 'Укажите, кому пишете, что произошло (или приложите фото документа) и чего хотите добиться.';
      err.classList.remove('hidden'); err.focus(); err.scrollIntoView({block:'center', behavior:'smooth'});
      submit.disabled = false;
      return;
    }

    submit.disabled = true;
    submit.textContent = 'Готовим письмо…';
    fire('important_letter_free_start', { tone, has_images: images.length > 0 });

    try {
      const combinedText = [
        `Кому: ${recipient}`,
        situation ? `Ситуация: ${situation}` : '',
        `Цель: ${goal}`,
        facts ? `Факты и документы: ${facts}` : '',
        `Тон: ${tone}`,
      ]
        .filter(Boolean)
        .join('\n');

      const r = await fetch(`${apiUrl}/api/preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'letter', text: combinedText, images, user_context: `Тон: ${tone}` }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.run_id) throw new Error(d.message || 'Не удалось подготовить письмо.');

      runId = d.run_id;
      localStorage.setItem('ded_active_run_id', runId);
      if (d.client_token) localStorage.setItem(`ded_client_token_${runId}`, d.client_token);

      fire('important_letter_preview_ready', {tone});
      buy.classList.add('hidden');
      freeBox.classList.remove('hidden');
      const paymentError = document.getElementById('important-letter-payment-error') || buy.querySelector('[data-payment-error]');
      if (paymentError) paymentError.textContent = '';
      freeEmail.value = String(startEmail.value || '').trim();
      codeInput.value = String(startCode.value || '').trim();
      let opened = false;
      if (codeInput.value) {
        codeBox.open = true;
        opened = await openCode({preventDefault() {}});
      } else {
        codeBox.open = false;
        opened = await openFree({preventDefault() {}});
      }
      if (opened) return;
      buy.classList.remove('hidden');
      awaitingAccess = true;
      const visibleError = [freeErr, codeErr, paymentError].find(el => el && el.textContent && !el.classList.contains('hidden'));
      if (visibleError) { visibleError.setAttribute('tabindex','-1'); visibleError.focus(); }
      buy.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (x) {
      err.textContent = x instanceof Error ? x.message : 'Не удалось подготовить письмо.';
      err.classList.remove('hidden'); err.focus(); err.scrollIntoView({block:'center', behavior:'smooth'});
    } finally {
      submit.disabled = awaitingAccess;
      submit.textContent = awaitingAccess ? 'Результат готов — выберите доступ ниже' : 'Получить полное письмо';
    }
  });

  document.getElementById('important-letter-payment-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pe = document.getElementById('important-letter-payment-error');
    const btn = document.getElementById('important-letter-pay');
    const email = document.getElementById('important-letter-email').value.trim().toLowerCase();
    pe.textContent = '';

    if (!runId) {
      pe.textContent = 'Сначала подготовьте задачу.';
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      pe.textContent = 'Проверьте адрес электронной почты.';
      return;
    }
    if (!document.getElementById('important-letter-consent').checked) {
      pe.textContent = 'Нужно принять условия.';
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Создаём платёж…';
    try {
      const r = await fetch(`${apiUrl}/api/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, product_id: 'letter_full_299', run_id: runId, client_token: localStorage.getItem(`ded_client_token_${runId}`) }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.payment_url) throw new Error(d.message || 'Не удалось создать платёж.');
      if (d.order_id) localStorage.setItem(`ded_order_run_${d.order_id}`, runId);
      fire('important_letter_checkout', { run_id: runId });
      location.assign(d.payment_url);
    } catch (x) {
      pe.textContent = x instanceof Error ? x.message : 'Не удалось создать платёж.';
      btn.disabled = false;
      btn.textContent = 'Открыть полный текст — 99 ₽';
    }
  });

  const codeForm = document.getElementById('letter-code-form');
  const codeInput = document.getElementById('letter-access-code');
  const codeErr = document.getElementById('letter-code-error');
  const codeBox = document.getElementById('letter-code-box');
  const freeBox = document.getElementById('letter-free-box');
  const freeForm = document.getElementById('letter-free-form');
  const freeEmail = document.getElementById('letter-free-email');
  const freeSubmit = document.getElementById('letter-free-submit');
  const freeErr = document.getElementById('letter-free-error');
  const savedCode = localStorage.getItem('ded_access_code') || '';
  const hasSavedCode = /^\d{6}$/.test(savedCode);



  if (codeInput && hasSavedCode) {
    codeInput.value = savedCode;
    if (codeBox) codeBox.open = true;
  }

  const openFree = async (e) => {
    e.preventDefault();
    if (freeErr) { freeErr.textContent = ''; freeErr.classList.add('hidden'); }
    if (freeSubmit?.disabled) return;
    if (!freeForm.checkValidity()) return;
    const email = String(freeEmail?.value || '').trim().toLowerCase();
    const clientToken = runId ? (localStorage.getItem(`ded_client_token_${runId}`) || '') : '';
    if (!runId || !clientToken) {
      if (freeErr) { freeErr.textContent = 'Сначала подготовьте задачу.'; freeErr.classList.remove('hidden'); }
      return;
    }
    if (freeSubmit) { freeSubmit.disabled = true; freeSubmit.textContent = 'Открываем полное письмо…'; }
    try {
      const r = await fetch(`${apiUrl}/api/claim-free`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, run_id: runId, client_token: clientToken }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.status === 409) {
        localStorage.setItem('ded_trial_used_letter', '1');
        if (freeBox) freeBox.classList.add('hidden');
        if (freeSubmit) { freeSubmit.disabled = false; }
        const pe = document.getElementById('important-letter-payment-error');
        if (pe) pe.textContent = d.message || 'Бесплатное письмо для этой почты уже открывалось.';
        const payEmail = document.getElementById('important-letter-email');
        if (payEmail) payEmail.value = email;
        return;
      }
      if (!r.ok || !d.ready) throw new Error(d.message || 'Не удалось открыть бесплатное письмо.');
      localStorage.setItem('ded_trial_used_letter', '1');
      fire('important_letter_free_claim', { run_id: runId });
      location.assign(`/tools/payment/complete/?run_id=${encodeURIComponent(runId)}&mode=free`);
      return true;
    } catch (ex) {
      if (freeErr) {
        freeErr.textContent = ex instanceof Error ? ex.message : 'Ошибка открытия бесплатного письма.';
        freeErr.classList.remove('hidden');
        if (awaitingAccess) { freeErr.setAttribute('tabindex','-1'); freeErr.focus(); freeErr.scrollIntoView({block:'center',behavior:'smooth'}); }
      }
      if (freeSubmit) { freeSubmit.disabled = false; freeSubmit.textContent = 'Открыть 1-е полное письмо бесплатно'; }
    }
  };
  freeForm?.addEventListener('submit', openFree);
  document.getElementById('letter-new-task')?.addEventListener('click', () => {
    awaitingAccess = false;
    buy.classList.add('hidden');
    submit.disabled = false;
    submit.textContent = 'Получить полное письмо';
    if (freeSubmit) { freeSubmit.disabled = false; }
    form.scrollIntoView({behavior:'smooth', block:'start'});
  });
  const openCode = async (e) => {
    e.preventDefault();
    if (codeErr) { codeErr.textContent = ''; codeErr.classList.add('hidden'); }
    const code = String(codeInput?.value || '').trim();
    const clientToken = runId ? (localStorage.getItem(`ded_client_token_${runId}`) || '') : '';
    if (!runId) {
      if (codeErr) { codeErr.textContent = 'Сначала подготовьте задачу.'; codeErr.classList.remove('hidden'); }
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      if (codeErr) { codeErr.textContent = 'Введите 6-значный код абонемента.'; codeErr.classList.remove('hidden'); }
      return;
    }
    const btn = codeForm.querySelector('button[type="submit"]');
    if (btn?.disabled) return;
    if (btn) { btn.disabled = true; btn.textContent = 'Открываем…'; }
    try {
      const r = await fetch(`${apiUrl}/api/unlock-with-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_code: code, run_id: runId, client_token: clientToken }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ready) throw new Error(d.message || 'Не удалось открыть по коду.');
      localStorage.setItem('ded_access_code', code);
      location.assign(`/tools/payment/complete/?run_id=${encodeURIComponent(runId)}`);
      return true;
    } catch (ex) {
      if (codeErr) {
        codeErr.textContent = ex instanceof Error ? ex.message : 'Ошибка проверки кода.';
        codeErr.classList.remove('hidden');
      }
      if (btn) { btn.disabled = false; btn.textContent = 'Открыть по коду абонемента'; }
    }
  };
  codeForm?.addEventListener('submit', openCode);
})();
