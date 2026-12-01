// Header scroll state, mobile menu, active nav, hero board carousel.
(function () {
  var path = location.pathname.replace(/\/+$/, '') || '/';
  if (/\/index\.html$/i.test(path)) path = path.replace(/\/index\.html$/i, '') || '/';
  else if (/\.html$/i.test(path)) path = path.replace(/\.html$/i, '');
  if (path !== location.pathname) history.replaceState(null, '', path + location.search + location.hash);

  var header = document.querySelector('.site-header');
  document.querySelectorAll('.site-header .nav, .site-header .mobile-nav .inner').forEach(function (nav) {
    if (nav.querySelector('[data-nav="/live"]')) return;
    var link = document.createElement('a');
    link.href = '/live'; link.dataset.nav = '/live'; link.textContent = 'Live';
    var cta = nav.querySelector('.cta');
    nav.insertBefore(link, cta || null);
  });
  function onScroll() { if (header) header.classList.toggle('scrolled', window.scrollY > 10); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var btn = document.querySelector('.menu-btn');
  var mobile = document.querySelector('.mobile-nav');
  if (btn && mobile) {
    btn.addEventListener('click', function () { mobile.classList.toggle('open'); });
    mobile.addEventListener('click', function (e) { if (e.target.tagName === 'A') mobile.classList.remove('open'); });
  }

  document.querySelectorAll('[data-nav]').forEach(function (a) {
    if (a.getAttribute('data-nav') === path) a.classList.add('active');
  });

  // ----- hero board carousel -----
  var board = document.querySelector('.board');
  if (!board) return;
  var slides = Array.prototype.slice.call(board.querySelectorAll('.slide'));
  var dots = Array.prototype.slice.call(board.querySelectorAll('.board-dots button'));
  var creditEl = board.querySelector('.board-credit');
  var credits = slides.map(function (s) { return s.getAttribute('data-credit') || ''; });
  var i = 0, timer = null, DURATION = 7000;

  function show(n) {
    i = (n + slides.length) % slides.length;
    slides.forEach(function (s, k) {
      var active = k === i;
      s.classList.toggle('is-active', active);
      s.setAttribute('aria-hidden', String(!active));
    });
    dots.forEach(function (d, k) {
      var active = k === i;
      d.classList.toggle('on', active);
      d.setAttribute('aria-current', active ? 'true' : 'false');
    });
    if (creditEl) creditEl.textContent = window.atomI18n ? window.atomI18n.translate(credits[i]) : credits[i];
  }
  function next() { show(i + 1); }
  function prev() { show(i - 1); }
  function start() { stop(); timer = window.setInterval(next, DURATION); }
  function stop() { if (timer) window.clearInterval(timer); timer = null; }
  function go(n) { show(n); start(); }

  function refreshWinnerWall() {
    var wall = board.querySelector('.winner-wall');
    if (!wall || typeof window.ATOM_CONTEST_API_BASE !== 'string') return;
    var api;
    try {
      api = new URL(window.ATOM_CONTEST_API_BASE);
      if (api.protocol !== 'https:' || api.pathname.replace(/\/$/, '') !== '/api/art-contest') return;
    } catch (_) { return; }

    fetch(api.href.replace(/\/$/, '') + '/state', { cache: 'no-store', credentials: 'omit' })
      .then(function (response) { if (!response.ok) throw new Error('Contest archive unavailable'); return response.json(); })
      .then(function (data) {
        if (!Array.isArray(data.archive)) return;
        // Archive entries are winners; runnerUp is deliberately excluded.
        var urls = data.archive.map(function (entry) {
          if (!entry || typeof entry.imageUrl !== 'string') return null;
          try {
            var url = new URL(entry.imageUrl);
            return url.origin === api.origin && !url.search && !url.hash
              && /^\/api\/art-contest\/images\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(url.pathname)
              ? url.href : null;
          } catch (_) { return null; }
        }).filter(Boolean);
        if (!urls.length) return;
        if (urls.length === wall.children.length && urls.every(function (url, index) {
          return wall.children[index].src === url;
        })) return;
        return Promise.all(urls.map(function (url) {
          return new Promise(function (resolve) {
            var image = new Image();
            image.alt = '';
            image.decoding = 'async';
            image.onload = function () { resolve(image); };
            image.onerror = function () { resolve(null); };
            image.src = url;
          });
        })).then(function (images) {
          if (images.some(function (image) { return !image; })) return;
          wall.style.setProperty('--winner-count', String(images.length));
          wall.replaceChildren.apply(wall, images);
        });
      }).catch(function () { /* Keep the three published winners already in the slide. */ });
  }

  var rightBtn = board.querySelector('.board-edge.right .arrow');
  var leftBtn = board.querySelector('.board-edge.left .arrow');
  if (rightBtn) rightBtn.addEventListener('click', function () { go(i + 1); });
  if (leftBtn) leftBtn.addEventListener('click', function () { go(i - 1); });
  dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); }); });

  var info = board.querySelector('.board-info');
  var attrib = board.querySelector('.board-attrib');
  if (info && attrib) {
    info.addEventListener('click', function (e) {
      e.stopPropagation();
      attrib.hidden = !attrib.hidden;
    });
    document.addEventListener('click', function (e) {
      if (!attrib.hidden && !attrib.contains(e.target) && e.target !== info) attrib.hidden = true;
    });
  }

  board.addEventListener('mouseenter', stop);
  board.addEventListener('mouseleave', start);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });

  show(0);
  refreshWinnerWall();
  if (window.atomI18n) window.atomI18n.subscribe(function () { show(i); });
  start();
})();
