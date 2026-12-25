/* Shrinks the header on scroll, and opens and closes the hamburger menu on phones and tablets. */
(function () {
  var header = document.querySelector('.site-header');
  var button = header && header.querySelector('.menu-toggle');
  if (!button) return;

  function onScroll() {
    var y = window.scrollY;
    if (y > 40) header.classList.add('scrolled');
    else if (y < 10) header.classList.remove('scrolled');
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function setOpen(open) {
    header.classList.toggle('menu-open', open);
    button.setAttribute('aria-expanded', String(open));
  }
  function isOpen() { return header.classList.contains('menu-open'); }

  button.addEventListener('click', function () { setOpen(!isOpen()); });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) { setOpen(false); button.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (isOpen() && (!header.contains(e.target) || e.target.closest('.site-header a'))) setOpen(false);
  });
  header.addEventListener('focusout', function (e) {
    if (isOpen() && e.relatedTarget && !header.contains(e.relatedTarget)) setOpen(false);
  });
  window.matchMedia('(min-width: 1141px)').addEventListener('change', function () { setOpen(false); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) setOpen(false); });
})();
