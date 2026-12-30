(() => {
  'use strict';

  const form = document.getElementById('document-preview-form');
  if (!form) return;
  const source = document.getElementById('source-text');
  const paste = document.getElementById('source-paste');
  const fileInput = document.getElementById('document-file');
  const errorBox = document.getElementById('preview-error');
  const submit = document.getElementById('preview-submit');
  const paid = document.getElementById('preview-paid');

  const track = (name, data = {}) => window.dedServiceTrack?.(name, {product:'doc_explain_299', goal:data.goal, has_images:data.has_images});
  const setError = (message) => {
    errorBox.textContent = message;
    errorBox.classList.toggle('hidden', !message);
    if (message) { errorBox.focus(); errorBox.scrollIntoView({block:'center', behavior:'smooth'}); }
  };

  paste?.addEventListener('input', () => {
    window.__DED_DOCUMENT_IMAGES__ = [];
    if (source) source.value = paste.value;
    document.getElementById('file-summary')?.classList.add('hidden');
    for (const id of ['file-error', 'file-status']) {
      const element = document.getElementById(id);
      if (element) element.textContent = '';
    }
    setError('');
  });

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
    if (Array.isArray(window.__DED_DOCUMENT_IMAGES__) && window.__DED_DOCUMENT_IMAGES__.length > 0) {
      return window.__DED_DOCUMENT_IMAGES__.slice(0, 10);
    }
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
  const startEmail = document.getElementById('document-start-email');
  const startCode = document.getElementById('document-start-code');
  const startConsent = document.getElementById('document-start-consent');
  const startOffer = document.getElementById('document-start-offer');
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
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled || awaitingAccess) return;
    const accessError = validateAccess();
    if (accessError) { setError(accessError); return; }
    setError('');
    const text = String(paste?.value || source?.value || '').trim();
    submit.disabled = true;
    const images = await collectImages().catch(() => []);

    if (!text && images.length === 0) {
      setError('Сначала добавьте фото документа с телефона, PDF или вставьте текст.');
      submit.disabled = false;
      return;
    }

    const goal = String(new FormData(form).get('preview-goal') || 'plain');
    const apiUrl =
      (window.__API_CONFIG__ && window.__API_CONFIG__.workerUrl) ||
      (window.__SUPABASE_CONFIG__ && window.__SUPABASE_CONFIG__.url) ||
      '';

    if (!apiUrl) {
      setError('Сервис временно недоступен.');
      submit.disabled = false;
      return;
    }

    submit.disabled = true;
    submit.textContent = 'Разбираем документ…';
    track('document_preview_start', { goal, has_images: images.length > 0 });

    try {
      const response = await fetch(`${apiUrl}/api/preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'document',
          text,
          images,
          user_context: `Фокус: ${goal}`,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.run_id) {
        throw new Error(data.message || 'Не удалось выполнить разбор.');
      }

      localStorage.setItem('ded_active_run_id', data.run_id);
      if (data.client_token) localStorage.setItem(`ded_client_token_${data.run_id}`, data.client_token);

      track('document_preview_ready', {goal});
      const payForm = paid?.querySelector('[data-payment-form]');
      payForm?.setAttribute('data-run-id', data.run_id);
      payForm?.setAttribute('data-product-id', 'doc_explain_299');
      paid.classList.add('hidden');
      freeBox.classList.remove('hidden');
      const paymentError = document.getElementById('important-letter-payment-error') || paid.querySelector('[data-payment-error]');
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
      paid.classList.remove('hidden');
      awaitingAccess = true;
      const visibleError = [freeErr, codeErr, paymentError].find(el => el && el.textContent && !el.classList.contains('hidden'));
      if (visibleError) { visibleError.setAttribute('tabindex','-1'); visibleError.focus(); }
      paid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Не удалось выполнить разбор.');
      track('document_preview_error', { goal });
    } finally {
      submit.disabled = awaitingAccess;
      submit.textContent = awaitingAccess ? 'Результат готов — выберите доступ ниже' : 'Получить полный разбор';
    }
  });

  paid?.querySelector('[data-payment-submit]')?.addEventListener('click', () => {
    track('document_preview_pay_click');
  });

  const codeForm = document.getElementById('document-code-form');
  const codeInput = document.getElementById('document-access-code');
  const codeErr = document.getElementById('document-code-error');
  const codeBox = document.getElementById('document-code-box');
  const freeBox = document.getElementById('document-free-box');
  const freeForm = document.getElementById('document-free-form');
  const freeEmail = document.getElementById('document-free-email');
  const freeSubmit = document.getElementById('document-free-submit');
  const freeErr = document.getElementById('document-free-error');
  const savedCode = localStorage.getItem('ded_access_code') || '';
  const hasSavedCode = /^\d{6}$/.test(savedCode);



  if (codeInput && hasSavedCode) {
    codeInput.value = savedCode;
    if (codeBox) codeBox.open = true;
  }

  const openFree = async (event) => {
    event.preventDefault();
    if (freeErr) { freeErr.textContent = ''; freeErr.classList.add('hidden'); }
    if (freeSubmit?.disabled) return;
    if (!freeForm.checkValidity()) return;
    const runId = localStorage.getItem('ded_active_run_id') || '';
    const clientToken = runId ? (localStorage.getItem(`ded_client_token_${runId}`) || '') : '';
    const email = String(freeEmail?.value || '').trim().toLowerCase();
    const apiUrl = (window.__API_CONFIG__ && window.__API_CONFIG__.workerUrl) || '';
    if (!runId || !clientToken || !apiUrl) {
      if (freeErr) { freeErr.textContent = 'Сначала подготовьте полный разбор.'; freeErr.classList.remove('hidden'); }
      return;
    }
    if (freeSubmit) { freeSubmit.disabled = true; freeSubmit.textContent = 'Открываем бесплатный разбор…'; }
    try {
      const res = await fetch(`${apiUrl}/api/claim-free`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, run_id: runId, client_token: clientToken }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409) {
        localStorage.setItem('ded_trial_used_document', '1');
        if (freeBox) freeBox.classList.add('hidden');
        if (freeSubmit) { freeSubmit.disabled = false; }
        const payErr = paid?.querySelector('[data-payment-error]');
        if (payErr) { payErr.textContent = data.message || 'Бесплатный разбор для этой почты уже использовался.'; payErr.classList.remove('hidden'); }
        const payEmail = paid?.querySelector('#payment-email');
        if (payEmail) payEmail.value = email;
        return;
      }
      if (!res.ok || !data.ready) throw new Error(data.message || 'Не удалось открыть бесплатный разбор.');
      localStorage.setItem('ded_trial_used_document', '1');
      track('document_free_claim', { run_id: runId });
      location.assign(`/tools/payment/complete/?run_id=${encodeURIComponent(runId)}&mode=free`);
      return true;
    } catch (err) {
      if (freeErr) {
        freeErr.textContent = err instanceof Error ? err.message : 'Ошибка открытия бесплатного разбора.';
        freeErr.classList.remove('hidden');
        if (awaitingAccess) { freeErr.setAttribute('tabindex','-1'); freeErr.focus(); freeErr.scrollIntoView({block:'center',behavior:'smooth'}); }
      }
      if (freeSubmit) { freeSubmit.disabled = false; freeSubmit.textContent = 'Открыть 1-й полный разбор бесплатно'; }
    }
  };
  freeForm?.addEventListener('submit', openFree);
  document.getElementById('document-new-task')?.addEventListener('click', () => {
    awaitingAccess = false;
    paid.classList.add('hidden');
    submit.disabled = false;
    submit.textContent = 'Получить полный разбор';
    if (freeSubmit) { freeSubmit.disabled = false; }
    form.scrollIntoView({behavior:'smooth', block:'start'});
  });
  const openCode = async (event) => {
    event.preventDefault();
    if (codeErr) { codeErr.textContent = ''; codeErr.classList.add('hidden'); }
    const code = String(codeInput?.value || '').trim();
    const runId = localStorage.getItem('ded_active_run_id') || '';
    const clientToken = runId ? (localStorage.getItem(`ded_client_token_${runId}`) || '') : '';
    const apiUrl = (window.__API_CONFIG__ && window.__API_CONFIG__.workerUrl) || '';
    if (!/^\d{6}$/.test(code)) {
      if (codeErr) { codeErr.textContent = 'Введите 6-значный код абонемента.'; codeErr.classList.remove('hidden'); }
      return;
    }
    const btn = codeForm.querySelector('button[type="submit"]');
    if (btn?.disabled) return;
    if (btn) { btn.disabled = true; btn.textContent = 'Открываем…'; }
    try {
      const res = await fetch(`${apiUrl}/api/unlock-with-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_code: code, run_id: runId, client_token: clientToken }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ready) throw new Error(data.message || 'Не удалось открыть по коду.');
      localStorage.setItem('ded_access_code', code);
      location.assign(`/tools/payment/complete/?run_id=${encodeURIComponent(runId)}`);
      return true;
    } catch (err) {
      if (codeErr) {
        codeErr.textContent = err instanceof Error ? err.message : 'Ошибка проверки кода.';
        codeErr.classList.remove('hidden');
      }
      if (btn) { btn.disabled = false; btn.textContent = 'Открыть по коду абонемента'; }
    }
  };
  codeForm?.addEventListener('submit', openCode);
})();
