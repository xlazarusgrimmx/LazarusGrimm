/* Shrinks the header on scroll, opens the Music and News menus, and opens and closes the hamburger menu on phones and tablets. */
(function () {
  var header = document.querySelector('.site-header');
  var button = header && header.querySelector('.menu-toggle');
  if (!button) return;
  var wide = window.matchMedia('(min-width: 961px)');

  function onScroll() {
    var y = window.scrollY;
    if (y > 40) header.classList.add('scrolled');
    else if (y < 10) header.classList.remove('scrolled');
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Music and News */
  var groups = Array.prototype.map.call(header.querySelectorAll('.menu-group'), function (el) {
    var g = { el: el, btn: el.querySelector('button'), open: false, hovered: false, timer: 0 };
    g.set = function (open) {
      clearTimeout(g.timer);
      g.open = open;
      if (!open) g.hovered = false;
      el.classList.toggle('open', open);
      g.btn.setAttribute('aria-expanded', String(open));
      if (open) groups.forEach(function (o) { if (o !== g) o.set(false); });
    };
    g.btn.addEventListener('click', function () {
      // The mouse already opened it on the way in, so the first click keeps it open.
      if (g.open && g.hovered) { g.hovered = false; return; }
      g.set(!g.open);
    });
    el.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse' || !wide.matches) return;
      clearTimeout(g.timer);
      if (!g.open) { g.set(true); g.hovered = true; }
    });
    el.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse' || !wide.matches) return;
      g.timer = setTimeout(function () { g.set(false); }, 250);
    });
    el.addEventListener('focusout', function (e) {
      if (wide.matches && e.relatedTarget && !el.contains(e.relatedTarget)) g.set(false);
    });
    return g;
  });
  function closeGroups() { groups.forEach(function (g) { g.set(false); }); }

  /* Hamburger */
  function setOpen(open) {
    header.classList.toggle('menu-open', open);
    button.setAttribute('aria-expanded', String(open));
    if (!open) closeGroups();
  }
  function isOpen() { return header.classList.contains('menu-open'); }

  button.addEventListener('click', function () { setOpen(!isOpen()); });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var g = groups.filter(function (o) { return o.open; })[0];
    if (g) { var inside = g.el.contains(document.activeElement); g.set(false); if (inside) g.btn.focus(); }
    else if (isOpen()) { setOpen(false); button.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (!header.contains(e.target) || e.target.closest('.site-header a')) setOpen(false);
  });
  header.addEventListener('focusout', function (e) {
    if (isOpen() && e.relatedTarget && !header.contains(e.relatedTarget)) setOpen(false);
  });
  wide.addEventListener('change', function () { setOpen(false); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) setOpen(false); });
})();
