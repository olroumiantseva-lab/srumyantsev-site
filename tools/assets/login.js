(() => {
  const form = document.getElementById('code-login-form');
  if (!form) return;
  const input = document.getElementById('access-code');
  const errorBox = document.getElementById('login-error');
  const successBox = document.getElementById('login-success');
  const statusText = document.getElementById('login-status-text');
  const webActions = document.getElementById('login-web-actions');
  const tgActions = document.getElementById('login-tg-actions');
  const submit = form.querySelector('button[type="submit"]');
  const logoutBtn = document.getElementById('login-logout');

  const apiUrl = (window.__API_CONFIG__ && window.__API_CONFIG__.workerUrl) || '';

  const productLabel = (id) =>
    id === 'all_access_999'
      ? 'Абонемент «Дед, помоги» (все сервисы на сайте и бот на 30 дней)'
      : id === 'tg_bot_299'
        ? 'Доступ к помощнику в Telegram на 30 дней'
        : 'Подписка активна';

  const checkCode = async (code) => {
    errorBox.textContent = '';
    if (!/^\d{6}$/.test(code)) {
      errorBox.textContent = 'Введите 6-значный код доступа из цифр.';
      input.focus();
      return;
    }
    if (!apiUrl) {
      errorBox.textContent = 'Сервис проверки кода временно недоступен.';
      return;
    }

    submit.disabled = true;
    const prevLabel = submit.textContent;
    submit.textContent = 'Проверяем код…';
    try {
      const res = await fetch(`${apiUrl}/api/result?access_code=${encodeURIComponent(code)}`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ready || !data.subscription) {
        throw new Error('Код не найден или срок его действия закончился.');
      }
      localStorage.setItem('ded_access_code', code);
      form.classList.add('hidden');
      const exp = String(data.subscription.expires_at || '').slice(0, 10);
      statusText.textContent = `${productLabel(data.subscription.product_id)}. Действует до ${exp || 'конца периода'}. Код сохранён в этом браузере.`;
      const hasWebAccess = data.subscription.product_id === 'all_access_999';
      const tgBtn = document.getElementById('login-tg-btn');
      if (tgBtn && data.bot_url) tgBtn.href = data.bot_url;
      webActions?.classList.toggle('hidden', !hasWebAccess);
      tgActions?.classList.toggle('hidden', hasWebAccess);
      successBox.classList.remove('hidden');
      successBox.focus();
    } catch (err) {
      errorBox.textContent = err instanceof Error ? err.message : 'Не удалось проверить код.';
    } finally {
      submit.disabled = false;
      submit.textContent = prevLabel;
    }
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    checkCode(String(input.value || '').trim());
  });

  logoutBtn?.addEventListener('click', () => {
    localStorage.removeItem('ded_access_code');
    successBox.classList.add('hidden');
    form.classList.remove('hidden');
    input.value = '';
    input.focus();
  });

  const saved = localStorage.getItem('ded_access_code') || '';
  if (/^\d{6}$/.test(saved)) {
    input.value = saved;
    checkCode(saved);
  }
})();
