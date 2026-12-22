(() => {
  const buttons = [...document.querySelectorAll('.guide-filters button[data-filter]')];
  const situationCards = [...document.querySelectorAll('.situation-card[data-situation]')];
  const quickButtons = [...document.querySelectorAll('.guide-toggle-btn[data-quick-toggle]')];
  const searchInput = document.getElementById('guide-search-input');
  const clearSearchBtn = document.getElementById('guide-search-clear');
  const resetAllBtn = document.getElementById('guide-reset-all');
  const emptyResetBtn = document.getElementById('guide-empty-reset');
  const emptyBox = document.getElementById('guide-empty-state');
  const cards = [...document.querySelectorAll('[data-guide-card]')];
  const groups = [...document.querySelectorAll('.guide-group')];
  const levels = [...document.querySelectorAll('.guide-level')];
  const status = document.querySelector('.filter-status');

  if (!cards.length) return;

  const state = {
    category: 'all',
    situation: null,
    search: '',
    quick: null,
  };

  const countWord = (count) => {
    const lastTwo = count % 100;
    const last = count % 10;
    if (lastTwo >= 11 && lastTwo <= 14) return 'гайдов';
    if (last === 1) return 'гайд';
    if (last >= 2 && last <= 4) return 'гайда';
    return 'гайдов';
  };

  const getCardMeta = (card) => {
    const url = card.querySelector('h3 a')?.getAttribute('href') || '';
    const title = card.querySelector('h3')?.textContent || '';
    const desc = card.querySelector('p')?.textContent || '';
    const badge = card.querySelector('.guide-badge')?.textContent || '';
    const minutesMatch = (card.querySelector('small')?.textContent || '').match(/\d+/);
    const minutes = minutesMatch ? Number(minutesMatch[0]) : 99;
    return {
      url,
      category: card.dataset.category || '',
      level: card.dataset.level || '',
      type: card.dataset.type || '',
      minutes,
      haystack: `${title} ${desc} ${badge}`.toLowerCase(),
    };
  };

  const metaByCard = new Map(cards.map((card) => [card, getCardMeta(card)]));

  const matchesSituation = (situation, meta) => {
    if (!situation) return true;
    if (situation === 'docs') {
      return (
        meta.category === 'Документы и информация' ||
        /vrach|analiz|retsept|lekarst|instrukts|pismo|dogovor|arhiv|kommunalka|reviziy|neispravnost|kod-oshibki|elektrichesk/.test(meta.url)
      );
    }
    if (situation === 'safety') {
      return (
        meta.category === 'Проверка и безопасность' ||
        /pismo|obrashchen|moshennik|dipfeyk|golosov|prover|sovet|otkazyv|skuchn|sravnit-tovary|predlozheniya-masterov/.test(meta.url)
      );
    }
    if (situation === 'start') {
      return (
        meta.category === 'Начать с ИИ' ||
        (meta.level === '0' && meta.type === 'route') ||
        /nauchit-blizkogo|smartfon/.test(meta.url)
      );
    }
    if (situation === 'work') {
      return (
        meta.category === 'Работа и деньги' ||
        meta.category === 'Система работы' ||
        /tablits|smet|tarif|rezyum|profess|dlinnye|proekt|obyavlen/.test(meta.url)
      );
    }
    return true;
  };

  const applyFilter = () => {
    const query = state.search.trim().toLowerCase();
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    let visibleCount = 0;

    for (const card of cards) {
      const meta = metaByCard.get(card);
      const okCat = state.category === 'all' || meta.category === state.category;
      const okSit = matchesSituation(state.situation, meta);
      const okQuick =
        !state.quick ||
        (state.quick === 'route' && meta.type === 'route') ||
        (state.quick === 'fast' && meta.minutes <= 12);
      const okQuery = !tokens.length || tokens.every((token) => meta.haystack.includes(token));

      const show = okCat && okSit && okQuick && okQuery;
      card.hidden = !show;
      if (show) visibleCount += 1;
    }

    for (const group of groups) {
      group.hidden = ![...group.querySelectorAll('[data-guide-card]')].some((card) => !card.hidden);
    }
    for (const level of levels) {
      level.hidden = ![...level.querySelectorAll('.guide-group')].some((group) => !group.hidden);
    }

    for (const btn of buttons) {
      btn.setAttribute('aria-pressed', String((btn.dataset.filter || 'all') === state.category));
    }
    for (const sitBtn of situationCards) {
      sitBtn.setAttribute('aria-pressed', String(sitBtn.dataset.situation === state.situation));
    }
    for (const qBtn of quickButtons) {
      qBtn.setAttribute('aria-pressed', String(qBtn.dataset.quickToggle === state.quick));
    }

    const hasAnyFilter = Boolean(state.situation || state.quick || query || state.category !== 'all');
    if (clearSearchBtn) clearSearchBtn.hidden = !query;
    if (resetAllBtn) resetAllBtn.hidden = !hasAnyFilter;
    if (emptyBox) emptyBox.hidden = visibleCount > 0;

    if (status) {
      if (!hasAnyFilter) {
        status.textContent = `Показаны все ${cards.length} ${countWord(cards.length)}`;
      } else {
        const activeSituation = situationCards.find((btn) => btn.dataset.situation === state.situation);
        const sitTitle = activeSituation?.querySelector('strong')?.textContent || '';
        const parts = [`Показано: ${visibleCount} ${countWord(visibleCount)}`];
        if (sitTitle) parts.push(`ситуация «${sitTitle}»`);
        if (state.category !== 'all') parts.push(`раздел «${state.category}»`);
        if (state.quick === 'route') parts.push('только маршруты');
        if (state.quick === 'fast') parts.push('до 12 минут');
        if (query) parts.push(`поиск «${state.search.trim()}»`);
        status.textContent = parts.join(' · ');
      }
    }
  };

  const resetAll = () => {
    state.category = 'all';
    state.situation = null;
    state.quick = null;
    state.search = '';
    if (searchInput) searchInput.value = '';
    applyFilter();
  };

  for (const btn of buttons) {
    btn.addEventListener('click', () => {
      const next = btn.dataset.filter || 'all';
      if (next === 'all') {
        resetAll();
        return;
      }
      state.category = next;
      state.situation = null;
      state.quick = null;
      applyFilter();
    });
  }

  for (const sitBtn of situationCards) {
    sitBtn.addEventListener('click', () => {
      const sit = sitBtn.dataset.situation || '';
      state.situation = state.situation === sit ? null : sit;
      state.category = 'all';
      applyFilter();
    });
  }

  for (const qBtn of quickButtons) {
    qBtn.addEventListener('click', () => {
      const mode = qBtn.dataset.quickToggle || '';
      state.quick = state.quick === mode ? null : mode;
      applyFilter();
    });
  }

  searchInput?.addEventListener('input', () => {
    state.search = searchInput.value;
    applyFilter();
  });

  clearSearchBtn?.addEventListener('click', () => {
    state.search = '';
    if (searchInput) {
      searchInput.value = '';
      searchInput.focus();
    }
    applyFilter();
  });

  resetAllBtn?.addEventListener('click', resetAll);
  emptyResetBtn?.addEventListener('click', resetAll);
})();
