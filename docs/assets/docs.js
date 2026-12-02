// Docs site scripts: the Copy button, the search palette (Ctrl+K / Cmd+K) and the "On this page" scroll-spy.
(function () {
  'use strict';
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var mac = /Mac|iPhone|iPad/.test(navigator.platform || '');
  if (mac) document.querySelectorAll('.kbd').forEach(function (k) { k.textContent = '⌘ K'; });

  // Contents button (narrow screens): opens and closes the sidebar nav.
  var navbtn = document.querySelector('.navbtn'), side = document.getElementById('side');
  if (navbtn && side) {
    navbtn.addEventListener('click', function () {
      var open = side.classList.toggle('open');
      navbtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Copy
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var done = function () { b.textContent = 'Copied'; clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = 'Copy'; }, 1600); };
      try { navigator.clipboard.writeText(b.getAttribute('data-copy')).then(done, done); } catch (e) { done(); }
    });
  });

  // Search palette
  var indexUrl = document.body.getAttribute('data-search');
  if (indexUrl) {
    var data = null, veil, input, res, hits = [], sel = 0, back = null;
    var load = function () {
      if (!data) data = fetch(indexUrl).then(function (r) { return r.json(); }).catch(function () { return []; });
      return data;
    };
    var build = function () {
      veil = document.createElement('div');
      veil.className = 'veil';
      veil.hidden = true;
      veil.innerHTML = '<div class="pal" role="dialog" aria-modal="true" aria-label="Search the manual">' +
        '<label for="q" class="sr">Search</label>' +
        '<input id="q" type="search" placeholder="Search pages and sections" autocomplete="off" spellcheck="false" role="combobox" aria-controls="hits" aria-expanded="true">' +
        '<div class="res" id="hits" role="listbox"></div></div>';
      document.body.appendChild(veil);
      input = veil.querySelector('input');
      res = veil.querySelector('.res');
      veil.addEventListener('click', function (e) { if (e.target === veil) close(); });
      res.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
      input.addEventListener('input', update);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          if (hits.length) { sel = (sel + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; draw(); }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (hits[sel]) { close(); location.href = hits[sel].u; }
        }
      });
    };
    var draw = function () {
      var q = input.value.trim();
      res.innerHTML = hits.length
        ? hits.map(function (h, i) {
          return '<a class="hit' + (i === sel ? ' sel' : '') + '" role="option" aria-selected="' + (i === sel) + '" href="' + esc(h.u) + '"><b>' + esc(h.t) + '</b><i>' + esc(h.p) + '</i>' + (h.d ? '<span>' + esc(h.d) + '</span>' : '') + '</a>';
        }).join('')
        : '<div class="none">Nothing found for "' + esc(q) + '". Try a tab name, like Performance or Outfits.</div>';
      var on = res.querySelector('.sel');
      if (on) on.scrollIntoView({ block: 'nearest' });
    };
    var update = function () {
      load().then(function (list) {
        var q = input.value.trim().toLowerCase();
        var words = q.split(/\s+/).filter(Boolean);
        if (!words.length) {
          hits = list.filter(function (e) { return e.k === 'page'; });
        } else {
          hits = list.map(function (e) {
            var all = (e.t + ' ' + e.p + ' ' + e.d).toLowerCase();
            if (!words.every(function (w) { return all.indexOf(w) >= 0; })) return null;
            var t = e.t.toLowerCase();
            var score = (t.indexOf(q) === 0 ? 4 : t.indexOf(q) >= 0 ? 2 : 0) + (e.k === 'page' ? 1 : 0);
            return [score, e];
          }).filter(Boolean).sort(function (a, b) { return b[0] - a[0]; }).map(function (x) { return x[1]; }).slice(0, 50);
        }
        sel = 0;
        draw();
      });
    };
    var open = function () {
      if (!veil) build();
      if (!veil.hidden) return;
      back = document.activeElement;
      veil.hidden = false;
      input.value = '';
      update();
      input.focus();
    };
    var close = function () {
      if (!veil || veil.hidden) return;
      veil.hidden = true;
      if (back && back.focus) back.focus();
    };
    document.querySelectorAll('[data-open-search]').forEach(function (b) { b.addEventListener('click', open); });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); open(); }
      else if (e.key === 'Escape') close();
    });
  }

  // On this page: scroll-spy with a sliding marker
  var toc = document.querySelector('.toc');
  if (toc) {
    var links = Array.prototype.slice.call(toc.querySelectorAll('a'));
    var bead = toc.querySelector('.bead');
    var heads = links.map(function (a) { return document.getElementById(decodeURIComponent(a.hash.slice(1))); });
    var current = -1;
    var set = function (i) {
      if (i === current) return;
      current = i;
      links.forEach(function (a, k) { a.classList.toggle('on', k === i); });
      // Rows can wrap to two lines, so the marker follows the row's real position and height.
      var a = links[i];
      bead.style.transform = 'translateY(' + (a.offsetTop + 5) + 'px)';
      bead.style.height = (a.offsetHeight - 10) + 'px';
    };
    var pick = function () {
      var line = window.innerHeight * 0.35, i = 0;
      heads.forEach(function (h, k) { if (h && h.getBoundingClientRect().top <= line) i = k; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) i = heads.length - 1;
      set(i);
    };
    links.forEach(function (a, k) { a.addEventListener('click', function () { set(k); }); });
    // The rail is hidden on narrow windows; place the marker again when it can show (or rows rewrap).
    window.addEventListener('resize', function () { var i = current; current = -1; set(Math.max(i, 0)); });
    if ('IntersectionObserver' in window) {
      // Every block of the page is watched, not only the headings, so a long jump (Page Down, a link) still updates.
      var io = new IntersectionObserver(pick, { rootMargin: '0px 0px -65% 0px' });
      document.querySelectorAll('.main > *').forEach(function (el) { io.observe(el); });
      // The last sections may never reach the top third; the page end marks the last one.
      var end = document.querySelector('.pn');
      if (end) new IntersectionObserver(pick, { threshold: [0, 0.25, 0.5, 0.75, 1] }).observe(end);
    }
    pick();
  }
})();
