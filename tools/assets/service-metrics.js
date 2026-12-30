(() => {
  'use strict';
  // Never send form contents, order/run IDs, account codes, or query attribution.
  // Skip pages with query strings entirely, including old campaign links: the
  // counter itself could otherwise collect the full page location.
  if (location.search || location.hash) return;
  const id = 111385663;
  if (typeof window.ym !== 'function') {
    window.ym = function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = Date.now();
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + id;
    document.head.appendChild(script);
    window.ym(id, 'init', {defer:true, webvisor:false, clickmap:false, trackLinks:false, accurateTrackBounce:false});
  }
  const products = new Set(['doc_explain_299','letter_full_299','tg_bot_299','all_access_999','letter_upsell_99']);
  const focuses = new Set(['plain','wants','actions','attention','neutral','firm','warm','official']);
  const goals = new Set(['document_preview_start','document_preview_ready','document_preview_error','document_preview_pay_click','document_free_claim',
    'important_letter_free_start','important_letter_preview_ready','important_letter_free_claim','important_letter_checkout','checkout_start','checkout_error']);
  window.dedServiceTrack = (goal, params = {}) => {
    if (!goals.has(goal) || location.search || location.hash) return;
    const safe = {};
    if (products.has(params.product)) safe.product = params.product;
    if (focuses.has(params.goal)) safe.goal = params.goal;
    if (typeof params.has_images === 'boolean') safe.has_images = params.has_images;
    window.ym(id, 'reachGoal', goal, safe);
  };
})();
