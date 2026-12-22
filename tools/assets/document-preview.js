(() => {
  'use strict';

  const METRIKA_ID = 111385663;
  const ensureMetrika = () => {
    if (typeof window.ym === 'function') return;
    window.ym = function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = Date.now();
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://mc.yandex.ru/metrika/tag.js';
    document.head.appendChild(script);
    window.ym(METRIKA_ID, 'init', {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
    });
  };
  ensureMetrika();

  const query = new URLSearchParams(location.search);
  let attributionSource = String(query.get('from') || '').trim();
  let attributionPlacement = String(query.get('placement') || '').trim();
  try {
    if (attributionSource) sessionStorage.setItem('ded.document.source', attributionSource);
    else attributionSource = sessionStorage.getItem('ded.document.source') || '';
    if (attributionPlacement) sessionStorage.setItem('ded.document.placement', attributionPlacement);
    else attributionPlacement = sessionStorage.getItem('ded.document.placement') || '';
  } catch {}

  const form = document.getElementById('document-preview-form');
  if (!form) return;
  const source = document.getElementById('source-text');
  const paste = document.getElementById('source-paste');
  const fileInput = document.getElementById('document-file');
  const errorBox = document.getElementById('preview-error');
  const submit = document.getElementById('preview-submit');
  const result = document.getElementById('preview-result');
  const summary = document.getElementById('preview-summary');
  const analysis = document.getElementById('preview-analysis');
  const teaser = document.getElementById('preview-teaser');
  const paid = document.getElementById('preview-paid');

  const attribution = () => ({
    source: attributionSource || 'direct',
    placement: attributionPlacement || '',
    product: 'doc_explain_299',
  });
  const track = (goal, params = {}) => {
    if (typeof window.ym === 'function') window.ym(METRIKA_ID, 'reachGoal', goal, { ...attribution(), ...params });
  };
  const setError = (message) => {
    errorBox.textContent = message;
    errorBox.classList.toggle('hidden', !message);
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

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setError('');
    const text = String(paste?.value || source?.value || '').trim();
    const images = await collectImages();

    if (!text && images.length === 0) {
      setError('Сначала добавьте фото документа с телефона, PDF или вставьте текст.');
      return;
    }

    const goal = String(new FormData(form).get('preview-goal') || 'plain');
    const apiUrl =
      (window.__API_CONFIG__ && window.__API_CONFIG__.workerUrl) ||
      (window.__SUPABASE_CONFIG__ && window.__SUPABASE_CONFIG__.url) ||
      '';

    if (!apiUrl) {
      setError('Сервис временно недоступен.');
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
        throw new Error(data.message || 'Не удалось выполнить предварительный разбор.');
      }

      localStorage.setItem('ded_active_run_id', data.run_id);
      if (data.client_token) localStorage.setItem(`ded_client_token_${data.run_id}`, data.client_token);

      const preview = data.preview || {};
      summary.textContent = preview.title || 'Предварительный разбор готов';
      analysis.textContent = preview.summary || '';
      teaser.replaceChildren();
      const teaserItems = [
        `Риски и спорные места (найдено: ${preview.risks_count ?? 'несколько'})`,
        `Конкретные следующие шаги (пунктов: ${preview.actions_count ?? 'несколько'})`,
        'Сроки, суммы и список того, что важно перепроверить',
      ];
      for (const item of teaserItems) {
        const li = document.createElement('li');
        li.textContent = item;
        teaser.append(li);
      }

      const payForm = paid?.querySelector('[data-payment-form]');
      payForm?.setAttribute('data-run-id', data.run_id);
      payForm?.setAttribute('data-product-id', 'doc_explain_299');

      result.classList.remove('hidden');
      paid.classList.remove('hidden');
      result.scrollIntoView({ behavior: 'smooth', block: 'start' });
      track('document_preview_ready', { goal, run_id: data.run_id });
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Не удалось выполнить предварительный разбор.');
      track('document_preview_error', { goal });
    } finally {
      submit.disabled = false;
      submit.textContent = 'Показать бесплатный фрагмент разбора';
    }
  });

  paid?.querySelector('[data-payment-submit]')?.addEventListener('click', () => {
    track('document_preview_pay_click');
  });

  const codeForm = document.getElementById('document-code-form');
  const codeInput = document.getElementById('document-access-code');
  const codeErr = document.getElementById('document-code-error');
  const codeBox = document.getElementById('document-code-box');
  if (codeInput) {
    const saved = localStorage.getItem('ded_access_code') || '';
    if (/^\d{6}$/.test(saved)) {
      codeInput.value = saved;
      if (codeBox) codeBox.open = true;
    }
  }
  codeForm?.addEventListener('submit', async (event) => {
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
    } catch (err) {
      if (codeErr) {
        codeErr.textContent = err instanceof Error ? err.message : 'Ошибка проверки кода.';
        codeErr.classList.remove('hidden');
      }
      if (btn) { btn.disabled = false; btn.textContent = 'Открыть по коду абонемента'; }
    }
  });
})();
