(() => {
  const apiUrl =
    (window.__API_CONFIG__ && window.__API_CONFIG__.workerUrl) ||
    (window.__SUPABASE_CONFIG__ && window.__SUPABASE_CONFIG__.url) ||
    '';

  const form = document.getElementById('important-letter-form');
  if (!form) return;

  const err = document.getElementById('letter-error');
  const submit = document.getElementById('letter-submit');
  const preview = document.getElementById('letter-preview');
  const buy = document.getElementById('letter-buy');
  const fileInput = document.getElementById('letter-file');
  let runId = '';

  const q = new URLSearchParams(location.search);
  let source = String(q.get('from') || '').trim();
  let placement = String(q.get('placement') || '').trim();
  try {
    if (source) sessionStorage.setItem('ded.letter.source', source);
    else source = sessionStorage.getItem('ded.letter.source') || '';
    if (placement) sessionStorage.setItem('ded.letter.placement', placement);
    else placement = sessionStorage.getItem('ded.letter.placement') || '';
  } catch {}

  const fire = (goal, params = {}) => {
    const payload = { product: 'letter_full_299', source: source || 'direct', placement, ...params };
    if (typeof window.dedTrack === 'function') window.dedTrack(goal, payload);
    else if (typeof window.ym === 'function') window.ym(111385663, 'reachGoal', goal, payload);
  };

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

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.classList.add('hidden');
    err.textContent = '';

    const recipient = document.getElementById('recipient').value.trim();
    const situation = document.getElementById('situation').value.trim();
    const goal = document.getElementById('goal').value.trim();
    const facts = document.getElementById('facts').value.trim();
    const tone = form.querySelector('[name="tone"]:checked')?.value || 'neutral';
    const images = await collectImages();

    if (!recipient || (situation.length < 12 && images.length === 0) || goal.length < 5) {
      err.textContent = 'Укажите, кому пишете, что произошло (или приложите фото документа) и чего хотите добиться.';
      err.classList.remove('hidden');
      return;
    }

    submit.disabled = true;
    submit.textContent = 'Готовим фрагмент…';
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

      const pluralWord = (n, one, two, many) => {
        const mod100 = n % 100;
        const mod10 = n % 10;
        if (mod100 >= 11 && mod100 <= 14) return many;
        if (mod10 === 1) return one;
        if (mod10 >= 2 && mod10 <= 4) return two;
        return many;
      };
      const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const p = d.preview || {};
      document.getElementById('preview-title').textContent = p.subject ? `Тема: ${p.subject}` : 'Начало письма готово';
      document.getElementById('preview-opening').textContent = p.opening || '';
      const missingWrap = document.getElementById('preview-missing-wrap');
      const missingList = document.getElementById('preview-missing-list');
      if (missingWrap && missingList) {
        const missing = Array.isArray(p.missing_info) ? p.missing_info.filter(Boolean) : [];
        if (missing.length) {
          missingList.innerHTML = missing.map((item) => `<li>${esc(item)}</li>`).join('');
          missingWrap.classList.remove('hidden');
        } else {
          missingList.innerHTML = '';
          missingWrap.classList.add('hidden');
        }
      }
      const teaserList = document.getElementById('preview-teaser-list');
      if (teaserList) {
        const argsCount = Number(p.arguments_count) || 3;
        const checksCount = Number(p.checks_count) || 3;
        const argsWord = pluralWord(argsCount, 'смысловой блок', 'смысловых блока', 'смысловых блоков');
        const checksWord = pluralWord(checksCount, 'пункт', 'пункта', 'пунктов');
        const keyPoints = Array.isArray(p.key_points) ? p.key_points.filter(Boolean) : [];
        teaserList.innerHTML = [
          `<li>Полный текст письма без канцелярита (${argsCount} ${argsWord}${keyPoints.length ? `: ${esc(keyPoints.slice(0, 2).join('; '))}` : ''})</li>`,
          `<li>Список приложений и что проверить перед отправкой (${checksCount} ${checksWord})</li>`,
          '<li>Пошаговая подсказка, как отправить и зафиксировать обращение</li>',
        ].join('');
      }

      preview.classList.remove('hidden');
      buy.classList.remove('hidden');
      fire('important_letter_preview_ready', { tone });
      preview.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (x) {
      err.textContent = x instanceof Error ? x.message : 'Не удалось подготовить письмо.';
      err.classList.remove('hidden');
    } finally {
      submit.disabled = false;
      submit.textContent = 'Показать бесплатный фрагмент';
    }
  });

  document.getElementById('important-letter-payment-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pe = document.getElementById('important-letter-payment-error');
    const btn = document.getElementById('important-letter-pay');
    const email = document.getElementById('important-letter-email').value.trim().toLowerCase();
    pe.textContent = '';

    if (!runId) {
      pe.textContent = 'Сначала подготовьте бесплатный фрагмент.';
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

  const syncLetterSubUi = () => {
    const trialUsed = localStorage.getItem('ded_trial_used_letter') === '1';
    if (freeBox) freeBox.classList.toggle('hidden', hasSavedCode || trialUsed);
    if (hasSavedCode) {
      const headerLogin = document.querySelector('a.header-action-link[href="/tools/login/"]');
      if (headerLogin) headerLogin.textContent = 'Абонемент активен';
      const banner = document.createElement('p');
      banner.className = 'small';
      banner.style.cssText = 'margin:0;padding:10px 14px;border-radius:10px;background:#eaf4ee;border:1px solid #b8d8c4;color:#11241e;font-weight:600';
      banner.textContent = 'Код абонемента уже сохранён в этом браузере. После фрагмента сразу откройте полное письмо без оплаты.';
      form.prepend(banner);
    }
  };
  syncLetterSubUi();

  if (codeInput && hasSavedCode) {
    codeInput.value = savedCode;
    if (codeBox) codeBox.open = true;
  }

  freeForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (freeErr) { freeErr.textContent = ''; freeErr.classList.add('hidden'); }
    if (!freeForm.reportValidity()) return;
    const email = String(freeEmail?.value || '').trim().toLowerCase();
    const clientToken = runId ? (localStorage.getItem(`ded_client_token_${runId}`) || '') : '';
    if (!runId || !clientToken) {
      if (freeErr) { freeErr.textContent = 'Сначала подготовьте бесплатный фрагмент.'; freeErr.classList.remove('hidden'); }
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
        const pe = document.getElementById('important-letter-payment-error');
        if (pe) pe.textContent = d.message || 'Бесплатное письмо для этой почты уже открывалось.';
        const payEmail = document.getElementById('important-letter-email');
        if (payEmail && !payEmail.value) payEmail.value = email;
        return;
      }
      if (!r.ok || !d.ready) throw new Error(d.message || 'Не удалось открыть бесплатное письмо.');
      localStorage.setItem('ded_trial_used_letter', '1');
      fire('important_letter_free_claim', { run_id: runId });
      location.assign(`/tools/payment/complete/?run_id=${encodeURIComponent(runId)}&mode=free`);
    } catch (ex) {
      if (freeErr) {
        freeErr.textContent = ex instanceof Error ? ex.message : 'Ошибка открытия бесплатного письма.';
        freeErr.classList.remove('hidden');
      }
      if (freeSubmit) { freeSubmit.disabled = false; freeSubmit.textContent = 'Открыть 1-е полное письмо бесплатно'; }
    }
  });
  codeForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (codeErr) { codeErr.textContent = ''; codeErr.classList.add('hidden'); }
    const code = String(codeInput?.value || '').trim();
    const clientToken = runId ? (localStorage.getItem(`ded_client_token_${runId}`) || '') : '';
    if (!runId) {
      if (codeErr) { codeErr.textContent = 'Сначала подготовьте бесплатный фрагмент.'; codeErr.classList.remove('hidden'); }
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      if (codeErr) { codeErr.textContent = 'Введите 6-значный код абонемента.'; codeErr.classList.remove('hidden'); }
      return;
    }
    const btn = codeForm.querySelector('button[type="submit"]');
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
    } catch (ex) {
      if (codeErr) {
        codeErr.textContent = ex instanceof Error ? ex.message : 'Ошибка проверки кода.';
        codeErr.classList.remove('hidden');
      }
      if (btn) { btn.disabled = false; btn.textContent = 'Открыть по коду абонемента'; }
    }
  });
})();
