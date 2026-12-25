/* Lazarus Grimm: things slide in as you reach them, and layers move at different speeds as you scroll.
   Without this file, or with reduced motion on, the page is simply there. */
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  if (window.LGAlive && !LGAlive.running()) return;   // motion was paused from the footer
  var root = document.documentElement, wide = matchMedia('(min-width: 900px)');
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  /* ---- Sliding in ---- */
  var waiting = [];
  // from: left, right, up or zoom. gap: milliseconds between neighbours.
  function slide(sel, from, gap, start) {
    all(sel).filter(function (el) { return !el.closest('.slide'); }).forEach(function (el, i) {
      el.classList.add('slide', 'from-' + (typeof from === 'function' ? from(i) : from));
      el.style.setProperty('--wait', (start || 0) + (typeof gap === 'function' ? gap(i) : i * (gap || 0)) + 'ms');
      waiting.push(el);
    });
  }
  function few(ms, n) { return function (i) { return i % n * ms; }; }   // stagger, but never keep a long list waiting
  var cols = wide.matches ? 3 : 2;
  slide('.hero-in > .hero-cover', 'zoom', 0);
  slide('.hero-text > *', 'right', 110, 250);
  slide('.album-grid > li', function (i) { return wide.matches ? 'up' : i % 2 ? 'right' : 'left'; }, function (i) { return i % cols * 130; });
  slide('.story-text > *:not(h2)', 'left', 120, 120);
  slide('.story > .alive, .story > img', 'right', 0);
  slide('.home-press > li', 'left', 130);
  slide('.home-more .feed-box', 'right', 0, 150);
  slide('.home-more .text-link', 'up', 0, 200);
  slide('.follow-links > a', 'up', 100);

  // Page openings
  slide('.page-head > *, .wide > h1, .blog-hero > *', 'left', 130);
  slide('.about-intro > div > *', 'left', 160, 100);
  slide('.about-intro > .alive, .about-intro > img', 'right', 0);
  slide('.page-sections > a', 'up', 80, 300);
  slide('.lyr-album-header > .lyr-album-cover', 'zoom', 0);
  slide('.lyr-album-info > *', 'right', 110, 200);
  slide('.blog-post > .blog-series-tag, .blog-post > .blog-post-title, .blog-post > .blog-post-song, .blog-post > .blog-byline', 'left', 110);

  // Album pages
  slide('.album-about > .scripture, .album-about > .scripture-ref', 'left', 140);
  slide('.album-about > p', 'up', 90);
  slide('.tracks li', 'right', few(55, 8));
  slide('.lyric-sample > *', 'dark', 160);
  slide('.track-notes > li', 'up', 0);

  // About: only the lines that are set apart move. The story itself holds still to be read.
  slide('.bio-quote', 'left', 0);
  slide('.bio-impact', 'dark', 0);
  slide('.disco-row > :first-child', 'left', 0);
  slide('.disco-row > :last-child', 'right', 0, 120);

  // Collaborations, Featured, Feed
  slide('.collab-song > .collab-play, .collab-artist-in > img', 'left', 0);
  slide('.collab-song > .collab-text > *', 'right', few(100, 6), 120);
  slide('.collab-album > .alive, .collab-album > img', 'right', 0);
  slide('.collab-album > .collab-text > *', 'left', few(100, 6), 120);
  slide('.collab-artist .collab-text', 'up', 0);
  slide('.collab-covers > a', 'up', 130);
  slide('.press-lead > .press-text > *', 'right', few(100, 6), 120);
  slide('.press-links li', 'left', 90);
  slide('.feed-left, .feed-right > section', 'up', 140);

  // Lyrics and blog lists. The words of a song or a post never move.
  slide('.lyr-track-heading', 'left', few(60, 8));
  slide('.post-list > li', 'left', few(70, 6));
  slide('.blog-lyric', 'left', 0);

  slide('main h2, .site-footer h2', 'dark', 0);

  // Each piece arrives once, the first time you scroll down to it. Anything you are already past is simply there.
  var KINDS = ['slide', 'in', 'from-left', 'from-right', 'from-up', 'from-zoom', 'from-dark'];
  function rest(el) { clearTimeout(el.tidy); io.unobserve(el); KINDS.forEach(function (k) { el.classList.remove(k); }); }
  function show(el) {
    if (!el.classList.contains('slide') || el.classList.contains('in')) return;
    el.classList.add('in'); io.unobserve(el);
    // Tidy up afterwards so hover effects have the element to themselves.
    el.tidy = setTimeout(function () { rest(el); }, 1500 + parseInt(el.style.getPropertyValue('--wait'), 10));
  }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) {
    if (e.isIntersecting) show(e.target); else if (e.boundingClientRect.bottom < 80) rest(e.target);
  }); }, { rootMargin: '0px 0px -7% 0px', threshold: .05 });
  function passed() { waiting.forEach(function (el) { if (el.classList.contains('slide') && !el.classList.contains('in') && el.getBoundingClientRect().bottom < 80) rest(el); }); }
  waiting.forEach(function (el) { el.kind = KINDS.filter(function (k) { return el.classList.contains(k); }); });
  // At the end of the page there is no more scrolling to wait for, so bring in whatever is left on screen.
  function ending() { if (scrollY + innerHeight >= root.scrollHeight - 6) waiting.forEach(function (el) { if (el.getClientRects().length && el.getBoundingClientRect().top < innerHeight + 90) show(el); }); }
  function begin() { requestAnimationFrame(function () { passed(); waiting.forEach(function (el) { if (el.classList.contains('slide')) io.observe(el); }); ending(); }); }
  // On a slow connection the page may have been readable for a while already. Never take words away from someone reading them.
  var seen = performance.getEntriesByName && performance.getEntriesByName('first-contentful-paint')[0];
  if (seen && performance.now() - seen.startTime > 700) waiting.forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight) rest(el); });
  begin();
  // Anyone moving through by keyboard sees what they land on at once.
  document.addEventListener('focusin', function (e) { var el = e.target.closest('.slide'); if (el) show(el); });

  /* ---- Parallax ---- */
  // depth: how many pixels a layer drifts across one screen of scrolling. ref never moves, so it is what we measure.
  var layers = [];
  function layer(sel, ref, depth, wideOnly) {
    all(sel).forEach(function (el, i) { layers.push({ el: el, ref: el.closest(ref) || el, depth: typeof depth === 'function' ? depth(i) : depth, wide: wideOnly, y: 0, far: -9, done: false, hero: ref === '.hero' }); });
  }
  layer('.hero > .hero-backdrop', '.hero', 205);
  layer('.hero > .embers', '.hero', 110);
  layer('.hero-in > .hero-cover', '.hero', 95, true);
  layer('.hero-text', '.hero', 20, true);
  layer('.home .album-grid > li', '.album-grid', function (i) { return [0, -40, 22][i % 3]; }, true);
  layer('.story .alive > img, .story .alive > canvas', '.alive', .05);  // under 1 means a share of the picture's own height
  layer('.story-text', '.story', -44, true);
  layer('.disco-row > .alive', '.disco-row', -26, true);
  layer('.collab-album > .alive', '.collab-album', -36, true);
  layer('.home-more > div:nth-child(2)', '.home-more', -50, true);

  // A fuse along the bottom of the header burns down as you read.
  var header = document.querySelector('.site-header'), fuse = document.createElement('div');
  fuse.className = 'fuse'; fuse.setAttribute('aria-hidden', 'true'); fuse.innerHTML = '<i></i><b></b>'; header.appendChild(fuse);
  var burnt = 0, most = 0, was = scrollY, up = false;

  var busy = false, last = 0;
  function frame(now) {
    var vh = innerHeight, k = 1 - Math.pow(.0015, Math.min(.05, (now - last) / 1000 || .016)), moving = false, paused = !root.classList.contains('is-alive'), rects = new Map();
    last = now; up = scrollY < was - 1; was = scrollY; if (up) passed(); ending();
    layers.forEach(function (l) { if (!rects.has(l.ref)) rects.set(l.ref, l.ref.getBoundingClientRect()); });
    var max = root.scrollHeight - vh, done = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    layers.forEach(function (l) {
      var r = rects.get(l.ref), to = 0;
      if (!paused && (!l.wide || wide.matches)) {
        // Only the first trip down moves things. The hero drifts as you leave it, until you turn back or it is gone.
        // Everything else drifts into place, then stays put.
        var p;
        if (l.hero) { if (up || r.bottom < 0) l.done = true; p = l.done ? 0 : Math.max(0, scrollY) / vh; }
        else { l.far = Math.max(l.far, (vh / 2 - (r.top + r.height / 2)) / vh); p = Math.min(0, l.far); }
        to = Math.max(-1.1, Math.min(1.1, p)) * l.depth * (Math.abs(l.depth) < 1 ? r.height : 1);
      }
      if (r.bottom < -300 || r.top > vh + 300) { if (l.y !== to) { l.y = to; l.el.style.translate = '0 ' + to.toFixed(1) + 'px'; } return; }
      if (Math.abs(to - l.y) < .15) { if (l.y === to) return; l.y = to; } else { l.y += (to - l.y) * k; moving = true; }
      l.el.style.translate = '0 ' + l.y.toFixed(1) + 'px';
    });
    most = Math.max(most, done); done = most;   // a fuse doesn't unburn
    burnt += (done - burnt) * k; if (Math.abs(done - burnt) > .0005) moving = true; else burnt = done;
    fuse.style.setProperty('--burnt', burnt.toFixed(4));
    if (moving) requestAnimationFrame(frame); else busy = false;
  }
  function wake() { if (!busy) { busy = true; last = performance.now(); requestAnimationFrame(frame); } }
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake);
  new MutationObserver(wake).observe(root, { attributes: true, attributeFilter: ['class'] });
  root.classList.add('scrolls'); wake();

  // Leaving and coming back with the Back button can bring the old page back as it was, so start it over.
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    waiting.forEach(function (el) { rest(el); el.kind.forEach(function (k) { el.classList.add(k); }); });
    layers.forEach(function (l) { l.far = -9; l.done = false; }); burnt = most = 0; was = scrollY; up = false;
    if (window.LGAlive) LGAlive.replay();
    begin(); wake();
  });
})();
