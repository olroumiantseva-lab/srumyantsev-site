(() => {
  const initMobileNav = () => {
    const header = document.querySelector('.site-header');
    if (!header) return;

    let toggle = header.querySelector('.mobile-nav-toggle');
    let panel = document.getElementById('mobile-nav-panel');

    if (!toggle) {
      toggle = document.createElement('button');
      toggle.className = 'mobile-nav-toggle';
      toggle.type = 'button';
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-controls', 'mobile-nav-panel');
      toggle.setAttribute('aria-label', 'Открыть меню');
      toggle.innerHTML = '<span class="mobile-nav-toggle-lines" aria-hidden="true"><span></span><span></span><span></span></span>';
      header.appendChild(toggle);
    }

    if (!panel) {
      const desktopLinks = Array.from(header.querySelectorAll('nav[aria-label="Главное меню"] a'));
      if (!desktopLinks.length) return;
      panel = document.createElement('div');
      panel.className = 'mobile-nav-panel';
      panel.id = 'mobile-nav-panel';
      panel.setAttribute('role', 'navigation');
      panel.setAttribute('aria-label', 'Мобильное меню');
      panel.hidden = true;
      desktopLinks.forEach((sourceLink) => {
        const link = document.createElement('a');
        link.className = 'mobile-nav-link';
        link.href = sourceLink.getAttribute('href') || '#';
        link.textContent = sourceLink.textContent.trim();
        panel.appendChild(link);
      });
      header.appendChild(panel);
    }

    const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';

    const setOpen = (open, { restoreFocus = false } = {}) => {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      panel.hidden = !open;
      if (!open && restoreFocus) {
        toggle.focus();
      }
    };

    toggle.addEventListener('click', () => {
      setOpen(!isOpen());
    });

    panel.addEventListener('click', (event) => {
      if (event.target.closest('a')) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isOpen()) {
        setOpen(false, { restoreFocus: true });
      }
    });

    document.addEventListener('click', (event) => {
      if (isOpen() && !header.contains(event.target)) {
        setOpen(false);
      }
    });

    const desktopMedia = window.matchMedia('(min-width: 801px)');
    const handleMediaChange = (event) => {
      if (event.matches && isOpen()) {
        setOpen(false);
      }
    };

    if (typeof desktopMedia.addEventListener === 'function') {
      desktopMedia.addEventListener('change', handleMediaChange);
    } else if (typeof desktopMedia.addListener === 'function') {
      desktopMedia.addListener(handleMediaChange);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMobileNav);
  } else {
    initMobileNav();
  }
})();
