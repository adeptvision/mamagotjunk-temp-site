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
  const connect = () => {
    const host = document.querySelector('chat-widget');
    if (!launcher(host)) return null;
    if (host === observedHost) return host;
    observer?.disconnect();
    const sync = () => {
      const open = isOpen(host);
      const wasOpen = host.hasAttribute('data-mgj-chat-open');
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
        host.setAttribute('data-mgj-chat-open', '');
        button.click();
        // If the provider fails to open, use the same contact fallback.
        setTimeout(() => {
          if (!isOpen(host) && host.hasAttribute('data-mgj-chat-open')) {
            host.removeAttribute('data-mgj-chat-open');
            location.assign(link.href);
          }
        }, 1200);
      }
    });
  }
  document.querySelectorAll('.chat-availability').forEach(element => element.remove());
}
