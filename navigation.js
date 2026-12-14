const header = document.querySelector('.mgj-header');
if (header) {
  const toggle = header.querySelector('.mgj-menu-toggle');
  const links = header.querySelector('.mgj-primary');
  const services = header.querySelector('.mgj-services');
  const summary = services.querySelector('summary');
  const mobile = matchMedia('(max-width: 850px)');
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const setOpen = open => {
    toggle.setAttribute('aria-expanded', String(open));
    if (!open) services.open = false;
  };
  header.dataset.enhanced = '';

  toggle.addEventListener('click', () => setOpen(!isOpen()));
  header.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (services.open && services.contains(event.target)) {
      services.open = false;
      summary.focus();
      event.preventDefault();
    } else if (mobile.matches && isOpen()) {
      setOpen(false);
      toggle.focus();
      event.preventDefault();
    }
  });
  header.addEventListener('focusout', event => {
    if (!event.relatedTarget) return;
    if (isOpen() && !header.contains(event.relatedTarget)) setOpen(false);
    else if (!mobile.matches && services.open && !services.contains(event.relatedTarget)) services.open = false;
  });
  document.addEventListener('click', event => {
    if (isOpen() && !header.contains(event.target)) {
      if (links.contains(document.activeElement)) toggle.focus();
      setOpen(false);
    } else if (services.open && !services.contains(event.target)) {
      if (services.contains(document.activeElement)) summary.focus();
      services.open = false;
    }
  });
  mobile.addEventListener('change', () => {
    if (mobile.matches && links.contains(document.activeElement)) toggle.focus();
    else if (!mobile.matches && services.contains(document.activeElement)) summary.focus();
    setOpen(false);
  });
  window.addEventListener('pageshow', () => setOpen(false));
}
