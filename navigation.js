const header = document.querySelector('.mgj-header');
if (header) {
  const toggle = header.querySelector('.mgj-menu-toggle');
  const links = header.querySelector('.mgj-primary');
  const mobile = matchMedia('(max-width: 850px)');
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const setOpen = open => toggle.setAttribute('aria-expanded', String(open));
  header.dataset.enhanced = '';

  toggle.addEventListener('click', () => setOpen(!isOpen()));
  header.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobile.matches && isOpen()) {
      setOpen(false);
      toggle.focus();
      event.preventDefault();
    }
  });
  header.addEventListener('focusout', event => {
    if (isOpen() && event.relatedTarget && !header.contains(event.relatedTarget)) setOpen(false);
  });
  document.addEventListener('click', event => {
    if (isOpen() && !header.contains(event.target)) {
      if (links.contains(document.activeElement)) toggle.focus();
      setOpen(false);
    }
  });
  mobile.addEventListener('change', () => {
    if (mobile.matches && links.contains(document.activeElement)) toggle.focus();
    setOpen(false);
  });
  window.addEventListener('pageshow', () => setOpen(false));
}
