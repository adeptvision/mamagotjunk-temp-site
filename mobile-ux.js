/* Mama Got Junk — mobile sticky CTA + chat placement (Spec 5).
   Screens <= 768px only. Desktop (> 768px) is untouched.
   - Adds a fixed bar: "Get a Free Quote" | "Chat" | "Call".
   - "Chat" opens the existing LeadConnector widget (same widget ID, same
     behavior); the floating launcher and greeting bubble are hidden on phones
     so nothing floats over page content or form controls.
   - The bar slides away while a form field has focus (on-screen keyboard)
     and while the chat window is open.
   - Any width: while focus is inside the quote/careers form, the chat greeting
     bubble is hidden so it can't sit on top of form controls.
   If the chat widget never loads, or its markup changes, the Chat button stays
   hidden and the widget falls back to its normal floating launcher. */
(()=>{
  const MQ = window.matchMedia('(max-width: 768px)');
  const body = document.body;
  if (!body || document.querySelector('.mgj-mobile-bar')) return;

  /* ---------- Bar ---------- */
  const bar = document.createElement('nav');
  bar.className = 'mgj-mobile-bar';
  bar.setAttribute('aria-label', 'Quick actions');
  bar.innerHTML =
    '<a class="mgj-bar-quote" href="/quote.html#quoteForm">Get a Free Quote</a>' +
    '<button type="button" class="mgj-bar-chat" aria-label="Chat with Mama, available 24/7" hidden>' +
      '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/></svg>Chat</button>' +
    '<a class="mgj-bar-call" href="tel:+18776258657" aria-label="Call Mama Got Junk at 877-MAJUNKS">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>Call</a>';
  body.appendChild(bar);
  body.classList.add('mgj-bar-ready');
  const chatBtn = bar.querySelector('.mgj-bar-chat');

  const reasons = new Set();
  let chatHost = null, chatRoot = null, chatOk = false, formFocus = false;
  const render = () => {
    const hidden = !MQ.matches || reasons.size > 0;
    body.classList.toggle('mgj-bar-hidden', hidden);
    bar.toggleAttribute('inert', hidden);
    if (hidden) bar.setAttribute('aria-hidden', 'true'); else bar.removeAttribute('aria-hidden');
    if (chatHost) {
      chatHost.toggleAttribute('data-mgj-phone', MQ.matches && chatOk);
      chatHost.toggleAttribute('data-mgj-formfocus', formFocus);
    }
  };
  const set = (why, on) => { on ? reasons.add(why) : reasons.delete(why); render(); };

  /* Slide the bar away while a field has focus (keyboard open) */
  const isField = el => el && el.matches && el.matches('input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=file]), select, textarea, [contenteditable="true"]');
  /* Any width: while focus is inside the quote or careers form, hide the chat greeting bubble */
  const inForm = el => !!(el && el.closest && el.closest('#quoteForm, #careersForm'));
  document.addEventListener('focusin', e => { formFocus = inForm(e.target); if (isField(e.target)) set('typing', true); else render(); });
  document.addEventListener('focusout', () => setTimeout(() => { formFocus = inForm(document.activeElement); set('typing', isField(document.activeElement)); }, 0));

  const menus = [...document.querySelectorAll('details.mama-mobile')];
  const menuSync = () => set('menu', menus.some(menu => menu.open));
  menus.forEach(menu => menu.addEventListener('toggle', menuSync));
  menuSync();

  /* ---------- Chat widget ---------- */
  const CHAT_CSS = `
:host([data-mgj-phone]) .lc_text-widget--prompt { display: none !important; }
:host([data-mgj-formfocus]) .lc_text-widget--prompt { display: none !important; }
:host([data-mgj-phone]) .lc_text-widget:not(.lc_text-widget--active) .lc_text-widget--bubble { display: none !important; }`;
  const launcher = () => chatRoot && chatRoot.querySelector('.lc_text-widget--bubble');
  chatBtn.addEventListener('click', () => {
    const b = launcher();
    if (b) b.click();
  });
  const wireChat = host => {
    const root = host.shadowRoot;
    if (!root || !root.querySelector('.lc_text-widget--bubble')) return false; // not rendered yet / markup changed
    if (!root.getElementById('mgj-mobile-ux')) {
      const s = document.createElement('style');
      s.id = 'mgj-mobile-ux';
      s.textContent = CHAT_CSS;
      root.appendChild(s);
    }
    if (chatHost !== host) {
      chatHost = host; chatRoot = root;
      const check = () => {
        const w = root.querySelector('.lc_text-widget');
        const ok = chatOk = !!root.querySelector('.lc_text-widget--bubble');
        chatBtn.hidden = !ok; // if the launcher disappears, fall back to the widget's own UI
        set('chat', !!(w && w.classList.contains('lc_text-widget--active')));
        if (ok && !root.getElementById('mgj-mobile-ux')) wireChat(host); // widget re-rendered
      };
      new MutationObserver(check).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
      check();
    }
    render();
    return true;
  };
  const findChat = () => {
    const host = document.querySelector('chat-widget');
    return host ? wireChat(host) : false;
  };
  if (!findChat()) {
    let tries = 0;
    const timer = setInterval(() => { if (findChat() || ++tries > 120) clearInterval(timer); }, 250);
  }

  (MQ.addEventListener ? MQ.addEventListener('change', render) : MQ.addListener(render));
  render();
})();
