// Live feeds on feed.html (Facebook and TikTok) and the homepage (TikTok). Each one loads only when it is close to the screen. If one can't load
// (an ad blocker, for example), a line with a pointer to the site takes its place.
(function() {
  function feed(selector, site, load) {
    var box = document.querySelector(selector);
    if (!box) return;
    function ready() {
      box.classList.remove('feed-failed');
      var line = box.querySelector('.feed-message');
      if (line) line.remove();
    }
    function start() {
      var shown = load(box, ready);
      setTimeout(function() {
        if (shown()) return;
        var line = document.createElement('p');
        line.className = 'feed-message';
        line.textContent = 'The feed didn\u2019t load here. You can still see everything on ' + site + '.';
        box.appendChild(line);
        box.classList.add('feed-failed');
      }, 8000);
    }
    if (!('IntersectionObserver' in window)) return start();
    new IntersectionObserver(function(entries, observer) {
      if (!entries.some(function(e) { return e.isIntersecting; })) return;
      observer.disconnect();
      start();
    }, { rootMargin: '400px' }).observe(box);
  }

  feed('.feed-facebook', 'Facebook', function(box, ready) {
    var width = Math.max(180, Math.min(500, Math.floor(box.clientWidth)));
    var frame = document.createElement('iframe');
    frame.title = 'Lazarus Grimm on Facebook';
    frame.width = width;
    frame.height = 960;
    frame.src = 'https://www.facebook.com/plugins/page.php?href=' + encodeURIComponent(box.dataset.page) +
      '&tabs=timeline&width=' + width + '&height=960&small_header=true&adapt_container_width=true&hide_cover=true&show_facepile=false';
    var loaded = false, blocked = false;
    frame.addEventListener('load', function() { loaded = true; if (!blocked) ready(); });
    box.appendChild(frame);
    // A blocked frame still reports "load", so ask separately whether Facebook can be reached.
    fetch(frame.src, { method: 'HEAD', mode: 'no-cors', credentials: 'omit' }).catch(function() { blocked = true; });
    return function() { return loaded && !blocked; };
  });

  // This is the frame TikTok's embed.js would make. embed.js itself is left out because its
  // US version asks for a file that doesn't exist (404 on Dec 24, 2026), so no feed appears.
  feed('.feed-tiktok', 'TikTok', function(box, ready) {
    var quote = box.querySelector('blockquote');
    var frame = document.createElement('iframe');
    frame.title = 'Lazarus Grimm on TikTok';
    frame.name = '__tt_embed__v1';
    frame.setAttribute('sandbox', 'allow-popups allow-popups-to-escape-sandbox allow-scripts allow-same-origin allow-top-navigation-by-user-activation');
    frame.src = 'https://www.tiktok.com/embed/@' + quote.dataset.uniqueId + '?lang=en-US&referrer=' + encodeURIComponent(location.href);
    // When the feed is ready, TikTok sends a message saying how tall it is. No message means no feed.
    var shown = false;
    window.addEventListener('message', function(e) {
      if (e.source !== frame.contentWindow || e.origin !== 'https://www.tiktok.com') return;
      var height = 0;
      try { height = Number(JSON.parse(e.data).height); } catch (err) {}
      if (!(height > 0)) return;
      frame.style.height = height + 'px';
      box.style.minHeight = 0;
      shown = true;
      ready();
    });
    quote.hidden = true;
    box.appendChild(frame);
    return function() { return shown; };
  });
})();
