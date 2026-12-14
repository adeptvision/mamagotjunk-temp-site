// On phones, the existing concierge opens only from the menu.
if (!location.pathname.includes('staff')) {
  const selector = 'script[data-widget-id="6ab609a815c2d16d1378b458"]';
  if (!document.querySelector(selector)) {
    const script = document.createElement('script');
    script.src = 'https://widgets.leadconnectorhq.com/loader.js';
    script.dataset.resourcesUrl = 'https://widgets.leadconnectorhq.com/chat-widget/loader.js';
    script.dataset.widgetId = '6ab609a815c2d16d1378b458';
    document.body.append(script);
  }

  const link = document.querySelector('.mgj-chat-link');
  const menu = document.querySelector('.mgj-menu-toggle');
  const mobile = matchMedia('(max-width: 850px)');
  const launcher = host => host?.shadowRoot?.querySelector('.lc_text-widget--bubble');
  const isOpen = host => !!host?.shadowRoot?.querySelector('.lc_text-widget--active');
  let observedHost;
  let observer;
  let pendingOpen;
  const cancelPendingOpen = () => {
    if (pendingOpen) clearTimeout(pendingOpen.timer);
    pendingOpen = undefined;
  };
  mobile.addEventListener('change', cancelPendingOpen);
  menu?.addEventListener('click', cancelPendingOpen);
  const connect = () => {
    const host = document.querySelector('chat-widget');
    if (!launcher(host)) return null;
    if (host === observedHost) return host;
    observer?.disconnect();
    const sync = () => {
      const open = isOpen(host);
      const wasOpen = host.hasAttribute('data-mgj-chat-open');
      if (open) cancelPendingOpen();
      host.toggleAttribute('data-mgj-chat-open', open);
      if (wasOpen && !open && mobile.matches &&
          [document.body, host].includes(document.activeElement)) menu?.focus();
    };
    observer = new MutationObserver(sync);
    observer.observe(host.shadowRoot, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    observedHost = host;
    sync();
    return host;
  };

  if (link && menu) {
    if (!connect()) {
      let tries = 0;
      const poll = setInterval(() => {
        if (connect() || ++tries >= 120) clearInterval(poll);
      }, 250);
    }
    link.addEventListener('click', event => {
      if (!mobile.matches || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const host = connect();
      const button = launcher(host);
      if (!button) return; // Contact page remains available if the widget is unavailable.
      event.preventDefault();
      if (menu.getAttribute('aria-expanded') === 'true') menu.click();
      menu.focus();
      if (!isOpen(host)) {
        cancelPendingOpen();
        const request = {};
        pendingOpen = request;
        request.timer = setTimeout(() => {
          if (pendingOpen !== request) return;
          cancelPendingOpen();
          if (mobile.matches && !isOpen(host)) location.assign(link.href);
        }, 1200);
        // The launcher can be clicked programmatically while the host stays hidden.
        // Only show it when the provider actually opens its panel.
        button.click();
        if (isOpen(host)) {
          cancelPendingOpen();
          host.setAttribute('data-mgj-chat-open', '');
        }
      }
    });
  }
  document.querySelectorAll('.chat-availability').forEach(element => element.remove());
}
