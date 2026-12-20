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

  const readImageAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Не удалось прочитать фото.'));
      reader.readAsDataURL(file);
    });

  const collectImages = async () => {
    const files = Array.from(fileInput?.files || []);
    const imageFiles = files.filter((f) => /^image\/(jpeg|png|webp)$/i.test(f.type)).slice(0, 10);
    const urls = [];
    for (const f of imageFiles) {
      try {
        urls.push(await readImageAsDataUrl(f));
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

      const p = d.preview || {};
      document.getElementById('preview-title').textContent = p.subject ? `Тема: ${p.subject}` : 'Начало письма готово';
      document.getElementById('preview-opening').textContent = p.opening || '';
      const teaserList = document.getElementById('preview-teaser-list');
      if (teaserList) {
        teaserList.innerHTML = [
          `<li>Полный текст письма без канцелярита (${p.arguments_count || 3} смысловых блока)</li>`,
          `<li>Список приложений и что проверить перед отправкой (${p.checks_count || 3} пункта)</li>`,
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
        body: JSON.stringify({ email, product_id: 'letter_full_299', run_id: runId }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.payment_url) throw new Error(d.message || 'Не удалось создать платёж.');
      if (d.order_id) localStorage.setItem(`ded_order_run_${d.order_id}`, runId);
      fire('important_letter_checkout', { run_id: runId });
      location.assign(d.payment_url);
    } catch (x) {
      pe.textContent = x instanceof Error ? x.message : 'Не удалось создать платёж.';
      btn.disabled = false;
      btn.textContent = 'Открыть полный текст — 299 ₽';
    }
  });
})();
