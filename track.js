// Google Analytics events for Lazarus Grimm. Loaded on every page, after the Google tag.
//   listen_click: someone clicked through to an album on Apple Music, Spotify or YouTube (album, service),
//                 or to one song from a blog post (song, album, service)
//   lyrics_open:  someone opened a song on a lyrics page (song, album), once per song per page view
// When a new album goes on the site, add its Spotify, Apple Music and YouTube ids below.
// Lanterns to the Line has no YouTube id because the album isn't on YouTube yet.
(function() {
  var ALBUMS = {
    '5v93ZSp6FFMuP6RFXxJsf6': 'Destroying Your Legacy',   '1822207094': 'Destroying Your Legacy',
    '17uzCOequ9eUtK2NISRY4Z': 'Quiet Place',              '1850345584': 'Quiet Place',
    '4RwUvt1lRMbZYoWZxwc1ti': 'ShadowWork',               '1859870775': 'ShadowWork',
    '4HsPcK6gN8QL9glFF3gvJt': 'Lanterns to the Line',     '1874811021': 'Lanterns to the Line',
    '50uGs8U3UyDaS7G9bcBBoy': 'Wake Up',                  '6768191024': 'Wake Up',
    '0QGWnKEyh9rI3YWGlAAHKm': 'The New Design',           '6819595922': 'The New Design',
    '7MxA8B7uE4octGROQAplna': 'Woe Unto the Devourers',   '6833252462': 'Woe Unto the Devourers',
    'OLAK5uy_kJ5PDKxe0oIpPBFmTGZIPtgbUgxz-7QN8': 'Woe Unto the Devourers',
    '4lsZm7wenm6It4HXiSXmjG': 'She Remembers',            '6798608832': 'She Remembers',
    'MPREb_2NQ4y7RKJZ9': 'She Remembers', // YouTube Music
    'OLAK5uy_kjWfONty_TaRN7J27UVp5zUx0cDOW5HqM': 'The New Design',
    'OLAK5uy_mu41Kmzo4eryk-mSIJC-4Z8kuGW3ljjOc': 'Wake Up',
    'OLAK5uy_lPuc-1npbuxSVFPOxHNkCyJ09K4kD4lh8': 'ShadowWork',
    'OLAK5uy_nhsireFOrCZuTx3nKwzyYoK0AcPW-y4Pw': 'Quiet Place',
    'OLAK5uy_nqCc-YL0Poi451IoHgUMa79y32meUOtYQ': 'Destroying Your Legacy'
  };
  var LYRICS_PAGES = {
    'destroying-your-legacy': 'Destroying Your Legacy',
    'quiet-place': 'Quiet Place',
    'shadowwork': 'ShadowWork',
    'lanterns-to-the-line': 'Lanterns to the Line',
    'wake-up': 'Wake Up',
    'the-new-design': 'The New Design',
    'woe-unto-the-devourers': 'Woe Unto the Devourers'
  };
  var SERVICES = { 'open.spotify.com': 'Spotify', 'music.apple.com': 'Apple Music', 'www.youtube.com': 'YouTube', 'music.youtube.com': 'YouTube Music' };

  function send(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params);
  }

  // ── Music links ── (auxclick covers middle-click "open in new tab")
  function onLink(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;
    var link = e.target.closest && e.target.closest('a[href]');
    var service = link && SERVICES[link.hostname];
    if (!service) return;
    var id = link.pathname.split('/').filter(Boolean).pop();
    if (link.dataset.song) { // links to one song: blog posts, Featured, Collaborations
      send('listen_click', { song: link.dataset.song, album: link.dataset.album, service: service });
      return;
    }
    if (service === 'YouTube') {
      id = new URLSearchParams(link.search).get('list');
      if (!id) return; // the channel link in the header and footer isn't an album
    }
    send('listen_click', { album: ALBUMS[id] || 'Other', service: service });
  }
  document.addEventListener('click', onLink);
  document.addEventListener('auxclick', onLink);

  // ── Songs opened on lyrics pages ──
  var page = location.pathname.match(/lyrics-([a-z0-9-]+?)(?:\.html)?$/);
  if (!page) return;
  var album = LYRICS_PAGES[page[1]] || page[1];
  var seen = {};

  function opened(track) {
    if (!track || !track.classList.contains('open') || seen[track.id]) return;
    seen[track.id] = true;
    var title = track.querySelector('.lyr-track-title');
    send('lyrics_open', { song: title ? title.textContent.trim() : track.id, album: album });
  }

  // The page's own click handler runs first, so the track is already open here.
  document.addEventListener('click', function(e) {
    var header = e.target.closest && e.target.closest('.lyr-track-header');
    if (header) opened(header.closest('.lyr-track'));
  });

  // Links straight to a song (page.html#album--song) open it without a click.
  function fromHash() {
    var hash = location.hash.slice(1);
    if (hash) opened(document.getElementById(hash));
  }
  fromHash();
  window.addEventListener('hashchange', fromHash);
})();
