/* HighVisc-GS project page: lazy video loading, tabs, synced state comparison, nav highlight. No dependencies. */
(function () {
  'use strict';
  var V = 'assets/videos/scenes/', P = 'assets/images/posters/';

  // ---------------- scene data (clips built by tools/build_assets.py) ----------------
  var GROUPS = [
    { label: 'Temperature', scenes: [
      { id: 'honey', name: 'Honey lifted by a spoon', cap: 'Honey filaments at different temperatures.',
        cells: [['honey_15', '15 °C'], ['honey_60', '60 °C']] },
      { id: 'candle', name: 'Candle', cap: 'Wax flow at different temperatures; in the last clip the candle cools from 50 to 20 °C during the simulation.',
        cells: [['candle_50', '50 °C'], ['candle_20', '20 °C'], ['candle_cool', '50 → 20 °C', 'cooling']] },
      { id: 'burger', name: 'Cheese melting on a burger', cap: 'Cheese melting under gravity.',
        cells: [['burger_40', '40 °C'], ['burger_70', '70 °C']] },
      { id: 'fork', name: 'Cheese lifted by a fork', cap: 'Warmer cheese forms long threads; cooler cheese deforms as a sheet. The 90 °C parameters are extrapolated from 70 °C.',
        cells: [['fork_40', '40 °C'], ['fork_70', '70 °C'], ['fork_90', '90 °C', 'extrapolated']] }
    ] },
    { label: 'Degree of cure', scenes: [
      { id: 'lift', name: 'Resin lifted by a rod', cap: 'Resin lifting at different degrees of cure α.',
        cells: [['lift_a010', 'α = 0.10'], ['lift_a029', 'α = 0.29'], ['lift_a040', 'α = 0.40']] },
      { id: 'stir', name: 'Resin stirred with a rod', cap: 'Resin stirring at different degrees of cure α.',
        cells: [['stir_a010', 'α = 0.10'], ['stir_a029', 'α = 0.29'], ['stir_a040', 'α = 0.40']] }
    ] },
    { label: 'Water content', scenes: [
      { id: 'roll', name: 'Dough rolled with a rolling pin', cap: 'Dough rolling at different initial water contents; the deformation changes gradually.',
        cells: [['roll_40', '40 %'], ['roll_43', '43 %'], ['roll_46', '46 %'], ['roll_49', '49 %'], ['roll_52', '52 %']] },
      { id: 'stamp', name: 'Dough stamped', cap: 'Stamping leaves a local imprint; the drier dough keeps a clearer imprint.',
        cells: [['stamp_40', '40 %'], ['stamp_52', '52 %']] },
      { id: 'hang', name: 'Dough rope hanging', cap: 'A dough rope sagging under gravity.',
        cells: [['hang_40', '40 %'], ['hang_52', '52 %']] },
      { id: 'pull', name: 'Dough rope pulled', cap: 'The same rope pulled at both ends.',
        cells: [['pull_40', '40 %'], ['pull_52', '52 %']] }
    ] }
  ];

  // ---------------- lazy video loading: load + play only while visible ----------------
  function load(v) {
    if (!v.getAttribute('src') && v.dataset.src) { v.src = v.dataset.src; v.load(); }
  }
  function inActivePanel(v) {
    var p = v.closest('.panel');
    return !p || p.classList.contains('active');
  }
  function tryPlay(v) {
    var pr = v.play();
    if (pr && pr.catch) pr.catch(function () {});
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting && inActivePanel(v)) {
        load(v);
        if (v.classList.contains('autoplay-once')) {
          if (!v.dataset.played) { v.dataset.played = '1'; tryPlay(v); }
        } else { tryPlay(v); }
      } else if (!v.paused) { v.pause(); }
    });
  }, { threshold: 0.25 });
  document.querySelectorAll('video[data-src]').forEach(function (v) { io.observe(v); });

  // ---------------- tabs ----------------
  document.querySelectorAll('.tabs').forEach(function (tabs) {
    var ns = tabs.dataset.tabs;
    tabs.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      tabs.querySelectorAll('button').forEach(function (x) { x.classList.toggle('active', x === b); });
      document.querySelectorAll('[data-panel^="' + ns + ':"]').forEach(function (p) {
        var on = p.dataset.panel === ns + ':' + b.dataset.tab;
        p.classList.toggle('active', on);
        p.querySelectorAll('video').forEach(function (v) {
          if (on) { load(v); v.currentTime = 0; tryPlay(v); } else { v.pause(); }
        });
      });
    });
  });

  // ---------------- synced state comparison ----------------
  var picker = document.getElementById('scene-picker');
  var grid = document.getElementById('scene-grid');
  var titleEl = document.getElementById('scene-title');
  var capEl = document.getElementById('scene-caption');
  var playBtn = document.getElementById('sync-play');
  var speedBtn = document.getElementById('sync-speed');
  var vids = [], paused = false, rate = 1, restartTimer = null, stageVisible = false;

  function setPlayIcon() { playBtn.textContent = paused ? '▶' : '❚❚'; }
  function playAll() {
    if (paused || !stageVisible) return;
    vids.forEach(function (v) { v.playbackRate = rate; tryPlay(v); });
  }
  function restartAll() {
    clearTimeout(restartTimer);
    vids.forEach(function (v) { v.pause(); v.currentTime = 0; });
    playAll();
  }
  function onEnded() {
    // shorter clips hold their last frame; restart together once every clip has finished
    if (vids.every(function (v) { return v.ended; })) { restartTimer = setTimeout(restartAll, 700); }
  }
  function show(scene) {
    clearTimeout(restartTimer);
    vids.forEach(function (v) { v.pause(); v.removeAttribute('src'); v.load(); });
    grid.innerHTML = ''; vids = [];
    titleEl.textContent = scene.name; capEl.textContent = scene.cap;
    var n = scene.cells.length;
    var maxW = n >= 5 ? 1100 : n === 4 ? 1000 : n === 3 ? 840 : 620;
    grid.style.gridTemplateColumns = 'repeat(' + n + ', minmax(0, ' + Math.round(maxW / n) + 'px))';
    if (window.matchMedia('(max-width: 640px)').matches && n > 2) grid.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
    scene.cells.forEach(function (c) {
      var fig = document.createElement('figure'); fig.className = 'scene-cell';
      var v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      v.poster = P + c[0] + '.jpg'; v.src = V + c[0] + '.mp4';
      v.addEventListener('ended', onEnded);
      var cap = document.createElement('figcaption');
      cap.textContent = c[1];
      if (c[2]) { var s = document.createElement('small'); s.textContent = c[2]; cap.appendChild(s); }
      fig.appendChild(v); fig.appendChild(cap); grid.appendChild(fig); vids.push(v);
    });
    // start together once every clip can play
    var ready = 0;
    vids.forEach(function (v) {
      v.addEventListener('canplay', function once() {
        v.removeEventListener('canplay', once);
        if (++ready === vids.length) restartAll();
      });
    });
  }
  GROUPS.forEach(function (g, gi) {
    var row = document.createElement('div'); row.className = 'picker-row';
    var lab = document.createElement('span'); lab.className = 'picker-label'; lab.textContent = g.label;
    row.appendChild(lab);
    g.scenes.forEach(function (s, si) {
      var b = document.createElement('button'); b.className = 'chip'; b.textContent = s.name;
      if (gi === 0 && si === 0) b.classList.add('active');
      b.addEventListener('click', function () {
        picker.querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('active', x === b); });
        show(s);
      });
      row.appendChild(b);
    });
    picker.appendChild(row);
  });
  playBtn.addEventListener('click', function () {
    paused = !paused; setPlayIcon();
    if (paused) vids.forEach(function (v) { v.pause(); }); else playAll();
  });
  document.getElementById('sync-restart').addEventListener('click', function () { paused = false; setPlayIcon(); restartAll(); });
  speedBtn.addEventListener('click', function () {
    rate = rate === 1 ? 0.5 : 1; speedBtn.textContent = (rate === 1 ? '1' : '0.5') + '×';
    vids.forEach(function (v) { v.playbackRate = rate; });
  });
  new IntersectionObserver(function (es) {
    stageVisible = es[0].isIntersecting;
    if (stageVisible) playAll(); else vids.forEach(function (v) { v.pause(); });
  }, { threshold: 0.2 }).observe(grid);
  show(GROUPS[0].scenes[0]);

  // ---------------- nav highlight ----------------
  var links = {};
  document.querySelectorAll('.topbar nav a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
  var navObs = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting && links[e.target.id]) {
        Object.keys(links).forEach(function (k) { links[k].classList.toggle('on', k === e.target.id); });
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section[id]').forEach(function (s) { navObs.observe(s); });

  // ---------------- copy bibtex ----------------
  var copyBtn = document.getElementById('copy-bib');
  copyBtn.addEventListener('click', function () {
    var t = document.getElementById('bib-text').textContent;
    var done = function () { copyBtn.textContent = 'Copied'; setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1500); };
    if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(t).then(done, fallback); } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
  });
})();
