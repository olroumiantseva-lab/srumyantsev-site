(() => {
  const buttons = [...document.querySelectorAll("[data-filter]")];
  const cards = [...document.querySelectorAll("[data-guide-card]")];
  const groups = [...document.querySelectorAll(".guide-group")];
  const levels = [...document.querySelectorAll(".guide-level")];
  const status = document.querySelector(".filter-status");
  if (!buttons.length || !cards.length) return;

  const hasVisibleCard = (container) =>
    [...container.querySelectorAll("[data-guide-card]")].some((card) => !card.hidden);

  const syncContainers = (containers, showAll) => {
    for (const container of containers) {
      container.hidden = showAll ? false : !hasVisibleCard(container);
    }
  };

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      const showAll = filter === "all";
      let visible = 0;
      for (const card of cards) {
        const show = showAll || card.dataset.category === filter;
        card.hidden = !show;
        if (show) visible += 1;
      }
      syncContainers(groups, showAll);
      syncContainers(levels, showAll);
      for (const candidate of buttons) candidate.setAttribute("aria-pressed", String(candidate === button));
      if (status) {
        status.textContent = showAll
          ? `Показаны все ${visible} гайдов`
          : `${filter}: ${visible}`;
      }
    });
  }
})();
