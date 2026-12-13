/* ════════════════════════════════════════════════════════════════════
   JOURNALS: the Projects section is three worn journals on a desk.
   Scroll takes them down one at a time, each from its own angle:
   Anchored lifts off the stack, Supporting rises from below, and the
   Archive is found lying flat. Click one and it opens; scroll or swipe
   to turn its pages. Click a project and its page tears out and unfolds
   into the case file; close it and the sheet folds back and is stitched in.
   Built in CSS 3D, so every page is real, readable, clickable HTML.
   window.Journals = { openBook, close, go, fold, reading }
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var PROJECTS = window.PROJECTS || [], SC = window.SHOWCASE || {}, Viz = window.Viz, MEM = window.Memory, SG = window.Signal;
  var track = document.getElementById('jrTrack');
  if (!track || !Viz || !PROJECTS.length) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var stage = $('.jr-sticky', track), scene = $('.jr-scene', track), world = $('.jr-world', track);
  var readEl = $('.jr-read', track), railEl = $('.jr-rail', track), hintEl = $('.jr-hint', track), outroEl = $('.jr-outro', track), turnEl = $('.jr-turn', track), srEl = $('.jr-sr', track);
  var root = document.documentElement, esc = Viz.esc, CAT = Viz.CAT_LABEL || {};
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function still() { return reduce || root.classList.contains('calm'); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function smoother(t) { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }
  function inOut(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function modalOpen() { var m = document.getElementById('projectModal'); return !!(m && m.classList.contains('open')); }

  /* ───────── textures: noise drawn once into small tiles (SVG noise re-rasters at every scale) ───────── */
  (function textures() {
    function tile(n, cell, fill) {
      var c = document.createElement('canvas'); c.width = c.height = n;
      var x = c.getContext('2d'); if (!x) return null;
      if (cell > 1) {   // soft, low-frequency blots: random cells, scaled up smooth
        var m = document.createElement('canvas'); m.width = m.height = Math.ceil(n / cell);
        var mx = m.getContext('2d'), d = mx.createImageData(m.width, m.height);
        for (var i = 0; i < d.data.length; i += 4) fill(d.data, i);
        mx.putImageData(d, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(m, 0, 0, n, n);
      } else { var e = x.createImageData(n, n); for (var j = 0; j < e.data.length; j += 4) fill(e.data, j); x.putImageData(e, 0, 0); }
      try { return 'url(' + c.toDataURL('image/png') + ')'; } catch (er) { return null; }
    }
    var grain = tile(128, 1, function (d, i) { d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = Math.random() * 80; });
    var pebble = tile(192, 6, function (d, i) { d[i] = 255; d[i + 1] = 242; d[i + 2] = 225; d[i + 3] = Math.random() * 34; });
    var paper = tile(160, 1, function (d, i) { var v = Math.random(); d[i] = 92; d[i + 1] = 68; d[i + 2] = 40; d[i + 3] = v * v * 46; });
    if (grain) root.style.setProperty('--grain', grain);
    if (pebble) root.style.setProperty('--pebble', pebble);
    if (paper) root.style.setProperty('--paper-grain', paper);
  })();

  /* ───────── what goes in which journal ───────── */
  var byId = {}; PROJECTS.forEach(function (p) { byId[p.id] = p; });
  var spot = {}; (SC.flagship || []).concat(SC.supporting || []).forEach(function (id) { spot[id] = 1; });
  function pick(ids) { return (ids || []).map(function (id) { return byId[id]; }).filter(Boolean); }
  var ORDER = { longterm: 0, academic: 1, casual: 2 };
  var rest = PROJECTS.map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return !spot[x.p.id]; })
    .sort(function (a, b) { return ((ORDER[a.p.category] || 0) - (ORDER[b.p.category] || 0)) || a.i - b.i; }).map(function (x) { return x.p; });
  var ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  var BOOKS = [
    { key: 'anchored', num: 'I', title: 'Anchored', kick: 'the three I stand behind', desc: 'The long-running work I keep building. Each gets a spread: the screens on the left, the story on the right.', items: pick(SC.flagship) },
    { key: 'supporting', num: 'II', title: 'Supporting', kick: 'systems that carry weight', desc: 'Finished systems that sit beside the anchors, one to a page.', items: pick(SC.supporting) },
    { key: 'archive', num: 'III', title: 'Archive', kick: 'recovered', desc: 'Everything else, kept as it was written. Pages you haven\'t read yet are water-damaged until you open them.', items: rest }
  ].filter(function (b) { return b.items.length; });
  var NB = BOOKS.length;
  if (!NB) return;
  function read(id) { return MEM ? (MEM.repaired ? MEM.repaired(id) : MEM.recovered(id)) : false; }

  /* ───────── the pages ───────── */
  function shots(p) { return (p.media && p.media.shots) || []; }
  function printHtml(s, p, cls, r) {
    return '<figure class="jr-print ' + (s.frame === 'desktop' ? 'desk' : 'phone') + ' ' + cls + '" style="--rot:' + r + 'deg"><span class="jr-photo"><img src="' + esc(s.src) + '" alt="' + esc(p.short + ': ' + s.title) + '" loading="lazy" decoding="async" draggable="false"></span>' +
      '<figcaption>' + esc(s.title) + '</figcaption><i class="jr-tape" aria-hidden="true"></i></figure>';
  }
  function cardPrint(p, cls, r) {
    return '<figure class="jr-print card ' + cls + '" style="--rot:' + r + 'deg"><span class="jr-photo"><b>' + esc(p.short) + '</b><small>' + esc(p.tagline || CAT[p.category] || '') + '</small></span><figcaption>title card</figcaption><i class="jr-tape" aria-hidden="true"></i></figure>';
  }
  function prints(p, max) {
    var sh = shots(p), desk = sh.filter(function (s) { return s.frame === 'desktop'; }), ph = sh.filter(function (s) { return s.frame !== 'desktop'; });
    if (!sh.length) return { n: 'card', html: cardPrint(p, 'solo', -2) };
    if (max === 1) {
      if (desk.length) return { n: 'one', html: printHtml(desk[0], p, 'solo', -2.2) + (ph[0] ? printHtml(ph[0], p, 'ph-r', 5) : '') };
      return { n: 'fan', html: ph.slice(0, 3).map(function (s, k) { return printHtml(s, p, 'fan' + k, [-7, 1.5, 6.5][k]); }).join('') };
    }
    if (desk.length && ph.length) return { n: 'mixed', html: printHtml(desk[0], p, 'big', -2.4) + printHtml(ph[0], p, 'ph-r', 4.5) + (desk[1] ? printHtml(desk[1], p, 'small-l', 3) : ph[1] ? printHtml(ph[1], p, 'ph-l', -5) : '') };
    if (desk.length) return { n: 'desks', html: printHtml(desk[0], p, 'big', -2.4) + (desk[1] ? printHtml(desk[1], p, 'mid-r', 3.2) : '') + (desk[2] ? printHtml(desk[2], p, 'small-l', -4) : '') };
    return { n: 'fan', html: ph.slice(0, 3).map(function (s, k) { return printHtml(s, p, 'fan' + k, [-7, 1.5, 6.5][k]); }).join('') };
  }
  function stamp(p) { return '<span class="jr-stamp" data-s="' + esc(p.status) + '">' + esc(p.status) + '</span>'; }
  function nextTag(p) { return p.next ? '<span class="jr-nx" title="' + esc(p.next.detail || '') + '">' + esc(p.next.label) + '</span>' : ''; }
  function tags(p, n) {
    var t = []; Object.keys(p.stack || {}).forEach(function (k) { var v = (p.stack[k] || [])[0]; if (v && t.indexOf(v) < 0) t.push(v); });
    return '<p class="jr-tags">' + t.slice(0, n).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</p>';
  }
  function tearBtn(p, label) { return '<button type="button" class="jr-tear" data-id="' + esc(p.id) + '" aria-label="' + esc(label + ': ' + p.title) + '"><span>' + esc(label) + '</span><i aria-hidden="true">→</i></button>'; }
  var UL = '<svg class="jr-ul" viewBox="0 0 200 8" preserveAspectRatio="none" aria-hidden="true"><path d="M2 5.5 C 40 2.5, 80 7, 120 4 S 180 3.5, 198 5"/></svg>';
  function clip(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).replace(/[\s,;:]+\S*$/, '') + '…' : s; }
  function ticks(v) { var h = ''; for (var i = 0; i < 10; i++) h += '<s class="' + (i < Math.round(v / 10) ? 'on' : '') + '"></s>'; return h; }

  function plate(b) {
    return { cls: 'plate', html: '<div class="jr-plate"><svg class="jr-rings" viewBox="-50 -50 100 100" aria-hidden="true"><use href="#lt-rings"/></svg><p class="jr-ex">ex libris</p><p class="jr-owner">Kenneth Cueto</p><span class="jr-rule" aria-hidden="true"></span>' +
      '<h3 class="jr-ptitle">' + esc(b.title) + '</h3><p class="jr-pdesc">' + esc(b.desc) + '</p><p class="jr-vol">vol. ' + b.num + ' · ' + b.items.length + ' ' + (b.items.length === 1 ? 'project' : 'projects') + '</p></div>' };
  }
  function tocPage(b) { return { cls: 'toc', toc: true, html: '' }; }
  function tocHtml(b) {
    var arch = b.key === 'archive';
    return '<p class="jr-k">' + (arch ? 'recovered' : 'vol. ' + b.num) + '</p><h4 class="jr-t">' + (arch ? 'Index' : 'Contents') + '</h4>' + UL +
      '<ol class="jr-toc">' + b.items.map(function (p, i) {
        var pg = b.pageOf[p.id];
        return '<li><button type="button" data-pg="' + pg + '" data-id="' + esc(p.id) + '"><b>' + (arch ? esc(p.glyph) : ROMAN[i]) + '</b><span>' + esc(arch ? p.short : p.title) + '</span><i aria-hidden="true"></i><em>p. ' + pg + '</em></button></li>';
      }).join('') + '</ol>' +
      (arch ? '<p class="jr-meter"><span><b class="jr-mn">0</b> of ' + b.items.length + ' read</span><i aria-hidden="true"><i></i></i></p>' : '<p class="jr-hand">turn the page, or pick one</p>');
  }
  function anchorPages(b) {
    var pages = [plate(b), tocPage(b)];
    b.items.forEach(function (p, i) {
      var pr = prints(p, 3), n = shots(p).length;
      pages.push({ cls: 'shots', id: p.id, html: '<p class="jr-k">' + esc(p.short) + ' · plate ' + ROMAN[i] + '</p><div class="jr-prints ' + pr.n + '">' + pr.html + '</div><p class="jr-hand">' + (n ? n + ' screens taped in' : 'no screens yet, just the title card') + '</p>' });
      var feats = (p.features || []).slice(0, 3);
      var tally = p.progress != null ? '<div class="jr-tally"><span>progress</span><i aria-hidden="true">' + ticks(p.progress) + '</i><b>' + p.progress + '%</b></div>' : '';
      pages.push({ cls: 'story', id: p.id, html: '<p class="jr-k">Anchor · ' + ROMAN[i] + '</p><h4 class="jr-t">' + esc(p.title) + '</h4>' + UL +
        '<div class="jr-meta">' + stamp(p) + nextTag(p) + '</div>' + (p.byline ? '<p class="jr-by">' + esc(p.byline) + '</p>' : '') +
        '<p class="jr-pitch">' + esc(p.pitch) + '</p><ul class="jr-feats">' + feats.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' + tally + tags(p, 4) +
        '<div class="jr-perf" aria-hidden="true"></div>' + tearBtn(p, 'Tear out the case file') });
    });
    return pages;
  }
  function supportPages(b) {
    var pages = [plate(b)];
    b.items.forEach(function (p, i) {
      var pr = prints(p, 1);
      pages.push({ cls: 'single', id: p.id, html: '<p class="jr-k">Supporting · ' + ROMAN[i] + '</p><div class="jr-prints ' + pr.n + '">' + pr.html + '</div>' +
        '<h4 class="jr-t">' + esc(p.title) + '</h4>' + UL + '<div class="jr-meta">' + stamp(p) + nextTag(p) + '</div><p class="jr-pitch">' + esc(clip(p.pitch, 230)) + '</p>' + tags(p, 4) +
        '<div class="jr-perf" aria-hidden="true"></div>' + tearBtn(p, 'Tear out the case file') });
    });
    return pages;
  }
  function entry(p) {
    var tl = p.timeline || [], when = tl[0] && tl[0].date ? tl[0].date : '';
    var st = '--sx:' + (20 + Math.random() * 60).toFixed(0) + '%;--sy:' + (25 + Math.random() * 45).toFixed(0) + '%;--sr:' + (9 + Math.random() * 9).toFixed(1) + ';--sb:' + (25 + Math.random() * 50).toFixed(0) + '%';
    return '<article class="jr-entry" data-id="' + esc(p.id) + '" style="' + st + '"><p class="jr-k">' + esc(CAT[p.category] || p.category) + (when ? ' · ' + esc(when) : '') + '</p>' +
      '<div class="jr-ink"><h4 class="jr-t sm"><span class="jr-gl" aria-hidden="true">' + esc(p.glyph) + '</span>' + esc(p.short) + '</h4><div class="jr-meta">' + stamp(p) + '<span class="jr-tick">read</span></div>' +
      '<p class="jr-pitch">' + esc(clip(p.pitch, 150)) + '</p>' + tags(p, 3) + '</div>' + tearBtn(p, 'Read it') + '</article>';
  }
  function archivePages(b) {
    var pages = [tocPage(b)];
    for (var i = 0; i < b.items.length; i += 2) {
      var two = b.items.slice(i, i + 2);
      pages.push({ cls: 'entries', ids: two.map(function (p) { return p.id; }), html: two.map(entry).join('<span class="jr-sep" aria-hidden="true"></span>') });
    }
    return pages;
  }
  var NOTES = { cls: 'notes', html: '<p class="jr-k">notes</p>' }, BLANK = { cls: 'blank', html: '' }, ENDP = { cls: 'endpaper', html: '' };

  BOOKS.forEach(function (b) {
    b.pages = b.key === 'anchored' ? anchorPages(b) : b.key === 'supporting' ? supportPages(b) : archivePages(b);
    b.pageOf = {};
    b.pages.forEach(function (pg, i) {
      pg.n = i;
      if (pg.id && b.pageOf[pg.id] == null) b.pageOf[pg.id] = i;
      (pg.ids || []).forEach(function (id) { if (b.pageOf[id] == null) b.pageOf[id] = i; });
    });
    b.pages.forEach(function (pg) { if (pg.toc) pg.html = tocHtml(b); });
  });

  /* ───────── sizes ───────── */
  var RATIO = 1.36, PERSP = 1500;
  var vw = 0, vh = 0, W = 400, H = 544, T0 = 26, single = false;
  function measure() {
    vw = window.innerWidth; vh = window.innerHeight;
    var was = single;
    single = vw < 760 || (vw < 1000 && vw < vh);
    var room = still() ? 90 : 0;   // still: the title and the rail sit above the open journal
    W = single ? Math.min(vw * 0.9, (vh - 200 - room) / RATIO, 470) : Math.min(vw * 0.88 / 2, 610, (vh - 170 - room) / RATIO);
    W = Math.max(220, Math.round(W)); H = Math.round(W * RATIO); T0 = Math.round(W * 0.064);
    return was !== single;
  }

  /* ───────── the books, in the DOM ───────── */
  function layout(b) {
    var pg = b.pages.slice(), L = { leaves: [] }, j;
    if (!single) {
      L.coverIn = pg[0];
      var r = pg.slice(1); if (r.length % 2 === 0) r.push({ cls: 'notes', html: NOTES.html, n: pg.length });
      var k = (r.length - 1) / 2;
      for (j = 0; j < k; j++) L.leaves.push({ f: r[2 * j], b: r[2 * j + 1] });
      L.board = r[r.length - 1]; L.spreads = k + 1;
      L.spreadOf = function (i) { return Math.floor(i / 2); };
    } else {
      L.coverIn = ENDP;
      for (j = 0; j < pg.length - 1; j++) L.leaves.push({ f: pg[j], b: BLANK });
      L.board = pg[pg.length - 1]; L.spreads = pg.length;
      L.spreadOf = function (i) { return i; };
    }
    L.total = b.pages.length;
    return L;
  }
  function face(pg, side, extra) {
    pg = pg || BLANK;
    return '<div class="jr-face jr-paper ' + side + ' ' + extra + '"' + (pg.id ? ' data-id="' + esc(pg.id) + '"' : '') + '><div class="jr-pg ' + pg.cls + '">' + pg.html + '</div>' +
      (pg.n ? '<span class="jr-folio" aria-hidden="true">' + pg.n + '</span>' : '') + '</div>';
  }
  function coverArt(b) {
    var n = b.items.length;
    if (b.key === 'anchored') return '<span class="jr-tool" aria-hidden="true"></span><i class="jr-corner tl"></i><i class="jr-corner tr"></i><i class="jr-corner bl"></i><i class="jr-corner br"></i>' +
      '<span class="jr-cv-txt"><span class="jr-cv-num">I</span><b class="jr-cv-title">Anchored</b><span class="jr-cv-rule"></span><small class="jr-cv-sub">the three I stand behind</small></span>';
    if (b.key === 'supporting') return '<span class="jr-label"><span class="jr-cv-num">II</span><b class="jr-cv-title">Supporting</b><small class="jr-cv-sub">systems that carry weight · ' + n + '</small></span><i class="jr-band" aria-hidden="true"></i>';
    return '<i class="jr-stain a"></i><i class="jr-stain b"></i><i class="jr-stain c"></i><span class="jr-cv-txt"><span class="jr-cv-num">III</span><b class="jr-cv-title">Archive</b><small class="jr-cv-sub">recovered · ' + n + '</small></span><i class="jr-string" aria-hidden="true"></i><i class="jr-dog" aria-hidden="true"></i>';
  }
  function buildBook(b, k) {
    var L = b.L = layout(b), el = b.el || document.createElement('div');
    el.className = 'jr-book jr-' + b.key + ' shut'; el.dataset.k = k;
    var html = '<div class="jr-board"><div class="jr-face jr-mat out" aria-hidden="true"></div>' + face(L.board, 'r', 'in') + '</div>' +
      '<div class="jr-edge fore" aria-hidden="true"></div><div class="jr-edge top" aria-hidden="true"></div><div class="jr-edge bot" aria-hidden="true"></div>';
    L.leaves.forEach(function (lf, j) { html += '<div class="jr-leaf" data-j="' + j + '">' + face(lf.f, 'r', 'front') + face(lf.b, 'l', 'back') + '</div>'; });
    html += '<div class="jr-cover"><div class="jr-face jr-mat out jr-cv" role="button" tabindex="0" aria-label="Open the ' + esc(b.title) + ' journal (' + b.items.length + ' projects)">' + coverArt(b) + '<i class="jr-sheen" aria-hidden="true"></i></div>' + face(L.coverIn, 'l', 'in') + '</div>' +
      '<div class="jr-spine jr-mat" aria-hidden="true"><span class="jr-sp-band"></span><b>' + esc(b.title) + '</b><span class="jr-sp-num">' + b.num + '</span><span class="jr-sp-band"></span></div>' +
      (b.key === 'anchored' ? '<i class="jr-ribbon" aria-hidden="true"></i>' : '');
    el.innerHTML = html;
    el.style.width = W + 'px'; el.style.height = H + 'px'; el.style.marginLeft = (-W / 2) + 'px'; el.style.marginTop = (-H / 2) + 'px';
    el.style.setProperty('--u', (W / 100).toFixed(3) + 'px');
    b.el = el; b.cover = $('.jr-cover', el); b.board = $('.jr-board', el); b.sheen = $('.jr-sheen', el); b.leafEls = $$('.jr-leaf', el);
    b.spread = 0; b.T = -1; b.ca = 999;
    b.faces = { coverIn: $('.jr-cover > .in', el), boardIn: $('.jr-board > .in', el) };
    return el;
  }
  var shadows = [], desk, scrim;
  function buildWorld() {
    world.innerHTML = '';
    world.style.setProperty('--bw', W + 'px'); world.style.setProperty('--bh', H + 'px');
    desk =document.createElement('div'); desk.className = 'jr-desk'; desk.setAttribute('aria-hidden', 'true'); world.appendChild(desk);
    shadows = BOOKS.map(function () { var s = document.createElement('div'); s.className = 'jr-shadow'; s.setAttribute('aria-hidden', 'true'); world.appendChild(s); return s; });
    var dust = '';
    for (var i = 0; i < 10; i++) {
      var x = (Math.random() - 0.5) * 3.6, y = -Math.random() * 1.5, z = (Math.random() - 0.5) * 2.6;
      dust += '<i class="jr-mote" style="--x:' + x.toFixed(3) + ';--y:' + y.toFixed(3) + ';--z:' + z.toFixed(3) + ';--d:' + (7 + Math.random() * 9).toFixed(1) + 's;--dl:' + (-Math.random() * 12).toFixed(1) + 's"><i></i></i>';
    }
    var motes = document.createElement('div'); motes.className = 'jr-motes'; motes.setAttribute('aria-hidden', 'true'); motes.innerHTML = dust; world.appendChild(motes);
    BOOKS.forEach(function (b, k) { world.appendChild(buildBook(b, k)); });
    scrim = document.createElement('div'); scrim.className = 'jr-scrim'; scrim.setAttribute('aria-hidden', 'true'); world.appendChild(scrim);
    BOOKS.forEach(function (b) { setBook(b, T0, 0, true); markFaces(b); });
    paintRead();
  }

  /* covers, boards and leaves inside one book */
  function leafZ(b, j, flipped, T) { return flipped ? T / 2 + 1.6 + j * 1.1 : T / 2 - 1 - j * 0.9; }
  function setLeaves(b, T) {
    b.leafEls.forEach(function (el, j) {
      if (el._anim) return;
      var f = j < b.spread;
      el.style.transform = 'translateZ(' + leafZ(b, j, f, T).toFixed(2) + 'px) rotateY(' + (f ? -180 : 0) + 'deg)';
    });
  }
  function setBook(b, T, ca, force) {
    if (force || Math.abs(T - b.T) > 0.05) {
      b.T = T; b.el.style.setProperty('--t', T.toFixed(2) + 'px');
      b.board.style.transform = 'translateZ(' + (-T / 2).toFixed(2) + 'px)';
      setLeaves(b, T); force = true;
    }
    if (force || Math.abs(ca - b.ca) > 0.02) {
      b.ca = ca; b.cover.style.transform = 'translateZ(' + (T / 2).toFixed(2) + 'px) rotateY(' + ca.toFixed(2) + 'deg)';
      b.el.classList.toggle('shut', ca > -1.5 && b.spread === 0 && !b.el.classList.contains('reading'));
    }
  }
  function animLeaf(b, j, d, delay, dur) {
    var el = b.leafEls[j]; if (!el) return;
    var T = b.T, zt = T / 2 + 2 + b.leafEls.length * 0.7, a0 = d > 0 ? 0 : -180, a1 = d > 0 ? -180 : 0, mid = (a0 + a1) / 2, lift = W * 0.07;
    if (el._anim) { var o = el._anim; el._anim = null; o.cancel(); }
    el.style.transform = 'translateZ(' + leafZ(b, j, d > 0, T).toFixed(2) + 'px) rotateY(' + a1 + 'deg)';
    if (!el.animate || still()) return;
    el.classList.add('turning');
    var anim = el.animate([
      { transform: 'translateZ(' + zt + 'px) rotateY(' + a0 + 'deg)' },
      { transform: 'translateZ(' + (zt + lift) + 'px) rotateY(' + mid + 'deg) skewY(' + (d > 0 ? -2.4 : 2.4) + 'deg)', offset: 0.5 },
      { transform: 'translateZ(' + zt + 'px) rotateY(' + a1 + 'deg)' }
    ], { duration: dur || 820, delay: delay || 0, easing: 'cubic-bezier(.42,0,.3,1)', fill: 'backwards' });
    el._anim = anim;
    anim.onfinish = function () { if (el._anim === anim) { el._anim = null; el.classList.remove('turning'); setLeaves(b, b.T); } };
  }
  function faceList(b) {
    var f = [b.faces.coverIn];
    b.leafEls.forEach(function (el) { f.push($('.front', el)); f.push($('.back', el)); });
    f.push(b.faces.boardIn); return f;
  }
  function visibleFaces(b) {
    var s = b.spread, L = b.L, left = s === 0 ? b.faces.coverIn : $('.back', b.leafEls[s - 1]), right = s >= L.spreads - 1 ? b.faces.boardIn : $('.front', b.leafEls[s]);
    return single ? [right] : [left, right];
  }
  function markFaces(b) {
    var open = b.el.classList.contains('reading') || (mode === 'still' && BOOKS[staticK] === b), vis = open ? visibleFaces(b) : [];
    faceList(b).forEach(function (f) {
      if (!f) return;
      var on = vis.indexOf(f) >= 0;
      if (on) { f.removeAttribute('inert'); f.removeAttribute('aria-hidden'); } else { f.setAttribute('inert', ''); f.setAttribute('aria-hidden', 'true'); }
    });
  }

  /* ───────── the walk: camera shots and where each journal is ───────── */
  function P(x, y, z, rx, ry, rz) { return { x: x, y: y, z: z, rx: rx, ry: ry, rz: rz }; }
  function lp(a, b, t) { return P(mix(a.x, b.x, t), mix(a.y, b.y, t), mix(a.z, b.z, t), mix(a.rx, b.rx, t), mix(a.ry, b.ry, t), mix(a.rz, b.rz, t)); }
  function lc(a, b, t) { var c = {}; for (var k in a) c[k] = mix(a[k], b[k], t); return c; }
  function Dof(s) { return PERSP * (1 / s - 1); }
  var HERO = [], KEYS = [], CENT = [0.255, 0.495, 0.735], CAMI = { tx: 0, ty: 0, tz: 0, pitch: 0, yaw: 0, roll: 0, s: 1, lx: 0, ly: 0 };
  function buildKeys() {
    var T = T0, s = function (f) { return vh * f / H; };
    var ST = [P(0.05 * W, -2.5 * T, 0.03 * H, 90, 0, -13), P(-0.05 * W, -1.5 * T, -0.03 * H, 90, 0, -4), P(0.06 * W, -0.5 * T, 0.04 * H, 90, 0, 7)];
    var HE = [P(0, -0.82 * H, 0.22 * H, 5, -34, -2.5), P(0.05 * W, -0.74 * H, 0.2 * H, -13, 31, 2.5), P(0, -0.5 * T, 0.16 * H, 90, 0, -5)];
    var PX = vw / (2 * s(single ? 0.4 : 0.64)) + 0.8 * W + (single ? 0 : vw * 0.13 / s(0.64));   // far enough to clear the frame
    var PK = [P(-PX, -0.5 * T, 0.1 * H, 90, 0, 11), P(PX, -0.5 * T, 0, 90, 0, -8), HE[2]];
    var OUT = [P(-1.28 * W, -0.5 * T, 0.04 * H, 90, 0, 7), P(1.28 * W, -0.5 * T, -0.02 * H, 90, 0, -5), HE[2]];
    var sH = s(single ? 0.38 : 0.62), sF = s(single ? 0.4 : 0.64);
    var lx = single ? 0 : vw * 0.13, ly = single ? -vh * 0.16 : 0;
    var sOut = Math.min(s(0.34), vw * 0.92 / (3.9 * W)), sStack = Math.min(s(0.44), vw * 0.8 / (1.4 * W));
    function C(t, pitch, yaw, roll, sc, lens) { return { tx: t.x, ty: t.y, tz: t.z, pitch: pitch, yaw: yaw, roll: roll, s: sc, lx: lens ? lx : 0, ly: lens ? ly : 0 }; }
    var stackC = { x: 0, y: -1.5 * T, z: 0 }, outC = { x: 0, y: -T, z: 0 };
    var hold = [HE[0], HE[1], HE[2]]; HERO = HE;
    // with fewer than three journals, the walk still works: missing ones stay in the stack
    KEYS = [
      { p: 0, c: C(stackC, -76, -22, 0, sStack * 0.82), b: [ST[0], ST[1], ST[2]] },
      { p: 0.07, c: C(stackC, -46, -8, 0, sStack), b: [ST[0], ST[1], ST[2]] },
      { p: 0.2, c: C(hold[0], -9, 7, -1.2, sH, 1), b: [HE[0], ST[1], ST[2]] },
      { p: 0.31, c: C(hold[0], -4, -5, 0.8, sH * 1.05, 1), b: [HE[0], ST[1], ST[2]] },
      { p: 0.44, c: C(hold[1], 12, -7, 1.6, sH, 1), b: [PK[0], HE[1], ST[2]] },
      { p: 0.55, c: C(hold[1], 7, 5, -0.6, sH * 1.05, 1), b: [PK[0], HE[1], ST[2]] },
      { p: 0.68, c: C(hold[2], -84, 4, 0, sF, 1), b: [PK[0], PK[1], HE[2]] },
      { p: 0.79, c: C(hold[2], -55, -14, 1.6, sF * 0.95, 1), b: [PK[0], PK[1], HE[2]] },
      { p: 0.92, c: C(outC, -46, 0, 0, sOut), b: OUT },
      { p: 1, c: C(outC, -51, -5, 0, sOut * 0.96), b: OUT }
    ];
  }
  function readPose() { return P(single ? 0 : W / 2, mode === 'still' ? (single ? 52 : 46) : (single ? -14 : -6), 0, 2.5, 0, 0); }
  var focusK = 0, nearK = -1, readA = 0, outA = 0, inA = 1, railP = 0;
  function plan(p) {
    var i = 0; while (i < KEYS.length - 2 && p >= KEYS[i + 1].p) i++;
    var A = KEYS[i], B = KEYS[i + 1], t = smoother((p - A.p) / Math.max(1e-4, B.p - A.p)), arc = Math.sin(Math.PI * t), moved = 0;
    var c = lc(A.c, B.c, t);
    var raw = clamp((p - A.p) / Math.max(1e-4, B.p - A.p), 0, 1);
    var poses = A.b.map(function (pa, k) {
      var pb = B.b[k], d = Math.hypot(pb.x - pa.x, pb.y - pa.y, pb.z - pa.z) / H;
      if (d <= 0.2) return lp(pa, pb, t);
      // a journal in flight swings up and over; the one leaving goes first, the next one follows
      var leaving = pa === HERO[k], tt = leaving ? smoother(raw / 0.72) : smoother((raw - 0.28) / 0.72), a2 = Math.sin(Math.PI * tt);
      var q = lp(pa, pb, tt), m = Math.min(1, d); moved = Math.max(moved, m);
      q.y -= 0.45 * H * m * a2; q.ry += (pb.x < pa.x ? -1 : 1) * 28 * m * a2; q.rz += (k % 2 ? 8 : -8) * m * a2; q.rx -= 12 * m * a2;
      q.z += (leaving ? -0.5 : 0.25) * H * m * a2;
      return q;
    });
    if (moved) { c.s *= 1 - 0.16 * moved * arc; c.pitch -= 8 * moved * arc; }
    var best = 0, bd = 9;
    for (var k = 0; k < NB; k++) { var dd = Math.abs(p - CENT[k]); if (dd < bd) { bd = dd; best = k; } }
    focusK = best; nearK = bd < 0.07 ? best : -1;
    readA = clamp(1 - (bd - 0.06) / 0.035, 0, 1);
    outA = smooth((p - 0.865) / 0.05); inA = 1 - smooth((p - 0.1) / 0.07);
    railP = clamp((p - 0.2) / (0.79 - 0.2), 0, 1);
    return { c: c, b: poses };
  }
  function span() { return Math.max(1, track.offsetHeight - window.innerHeight); }
  function progress() { var r = track.getBoundingClientRect(); return clamp(-r.top / span(), 0, 1); }
  function scrollToP(p, smoothly) {
    var top = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.round(top + p * span()), behavior: smoothly && !still() ? 'smooth' : 'instant' });
  }

  /* ───────── transforms ───────── */
  function f2(v) { return v.toFixed(2); }
  function camT(c) {
    return 'translateZ(' + f2(-Dof(c.s)) + 'px) rotateZ(' + f2(c.roll) + 'deg) rotateX(' + f2(c.pitch) + 'deg) rotateY(' + f2(c.yaw) + 'deg) translate3d(' + f2(-c.tx) + 'px,' + f2(-c.ty) + 'px,' + f2(-c.tz) + 'px)';
  }
  function poseT(q) { return 'translate3d(' + f2(q.x) + 'px,' + f2(q.y) + 'px,' + f2(q.z) + 'px) rotateY(' + f2(q.ry) + 'deg) rotateX(' + f2(q.rx) + 'deg) rotateZ(' + f2(q.rz) + 'deg)'; }
  function shadowOf(k, q, T, away) {
    var s = shadows[k]; if (!s) return;
    var flat = clamp(Math.abs(q.rx) / 90, 0, 1), h = Math.max(0, -q.y - mix(H / 2, T / 2, flat)), hn = clamp(h / (1.3 * H), 0, 1);
    var sy = mix(T * 2.2 / H, 1, flat), sc = 1 + hn * 0.5, ang = mix(q.ry, q.rz, flat);
    s.style.transform = 'translate3d(' + f2(q.x) + 'px,-0.5px,' + f2(q.z) + 'px) rotateX(90deg) rotateZ(' + f2(ang) + 'deg) scale(' + f2(sc) + ',' + f2(sy * sc) + ')';
    s.style.opacity = ((0.62 - 0.5 * hn) * (1 - away)).toFixed(3);
  }

  /* ───────── state ───────── */
  var mode = 'walk', cur = -1, o = 0, oDir = 0, after = 0, pendingOpen = -1, pendingT = 0, staticK = 0;
  var pS = -1, raf = 0, lastT = 0, time = 0, inView = false, hoverK = -1, hv = [0, 0, 0], lastFocus = -1, hintGone = false;
  function lock(on) {
    document.body.style.overflow = on ? 'hidden' : (modalOpen() ? 'hidden' : '');
    root.classList.toggle('jr-reading', on);
  }
  function frame(now) {
    raf = 0;
    if (!inView || document.hidden) return;
    var dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
    var calm = still();
    if (!calm) time += dt;
    var pT = progress();
    if (pS < 0 || calm) pS = pT; else pS += (pT - pS) * (1 - Math.exp(-dt * 5));
    if (oDir) {
      o = clamp(o + oDir * dt / (oDir > 0 ? 1.3 : 1.0), 0, 1);
      if (oDir > 0 && o >= 1) { oDir = 0; mode = 'open'; opened(); }
      else if (oDir < 0 && o <= 0) { oDir = 0; closed(); }
    }
    if (pendingOpen >= 0 && mode === 'walk') {
      if (Math.abs(pS - CENT[pendingOpen]) < 0.006) { var k0 = pendingOpen; pendingOpen = -1; openBook(k0); }
      else if (now - pendingT > 2400) pendingOpen = -1;
    }
    var st = mode === 'still' ? null : plan(pS), eo = inOut(o);
    var c = st ? st.c : CAMI;
    if (st && cur >= 0) c = lc(c, CAMI, eo);
    if (mode === 'still') c = CAMI;
    var breathe = (1 - eo) * (calm ? 0 : 1);
    c = lc(c, c, 0); c.yaw += 0.7 * Math.sin(time * 0.23) * breathe; c.pitch += 0.45 * Math.sin(time * 0.31) * breathe;
    world.style.transform = camT(c);
    scene.style.transform = 'translate3d(' + f2(c.lx) + 'px,' + f2(c.ly) + 'px,0)';
    var away = cur >= 0 ? eo : 0;
    BOOKS.forEach(function (b, k) {
      var q, T = T0, ca = 0;
      hv[k] += (((hoverK === k && mode === 'walk' && nearK === k) ? 1 : 0) - hv[k]) * (1 - Math.exp(-dt * 10));
      if (mode === 'still') {
        q = readPose(); T = 6; ca = -180;
        b.el.style.visibility = k === staticK ? '' : 'hidden';
      } else {
        q = st.b[k] || st.b[st.b.length - 1];
        if (k === cur) {
          var rp = readPose(); q = lp(q, rp, eo); q.z += 0.12 * H * Math.sin(Math.PI * eo);
          T = mix(T0, 6, smooth(o / 0.5)); ca = -180 * smoother((o - 0.36) / 0.64);
        } else if (away) { q = lp(q, q, 0); q.y += away * 1.9 * H; q.z -= away * 380; }
        q.y -= hv[k] * 0.03 * H; ca += -10 * hv[k];
        b.el.style.visibility = away > 0.985 && k !== cur ? 'hidden' : '';
      }
      b.el.style.transform = poseT(q);
      setBook(b, T, ca);
      if (b.sheen) b.sheen.style.setProperty('--sh', f2(50 + q.ry * 1.6 + q.rz * 2 + (q.rx > 45 ? 18 : 0)) + '%');
      shadowOf(k, q, T, mode === 'still' ? 1 : (k === cur ? eo : away));
    });
    if (desk) { desk.style.transform = 'translate3d(0,' + f2((mode === 'still' ? 1 : away) * 1.9 * H) + 'px,0) rotateX(90deg)'; }
    if (scrim) { var sa = mode === 'still' ? 0 : away * 0.82; scrim.style.opacity = sa.toFixed(3); scrim.style.visibility = sa > 0.005 ? '' : 'hidden'; }
    if (mode !== 'still') {
      if (focusK !== lastFocus) { lastFocus = focusK; paintRead(true); }
      stage.style.setProperty('--read', (readA * (1 - eo)).toFixed(3));
      stage.style.setProperty('--outro', (outA * (1 - eo)).toFixed(3));
      stage.style.setProperty('--intro', inA.toFixed(3));
      stage.style.setProperty('--rail', railP.toFixed(4));
      stage.style.setProperty('--open', eo.toFixed(3));
      stage.classList.toggle('can-open', nearK >= 0 && mode === 'walk');
      if (!hintGone && pS > 0.16) { hintGone = true; if (hintEl) hintEl.classList.add('gone'); }
    }
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && inView) { lastT = 0; raf = requestAnimationFrame(frame); } }

  /* ───────── opening, turning, closing ───────── */
  function openBook(k) {
    if (k < 0 || k >= NB) return;
    if (still()) { showStatic(k); return; }
    if (mode !== 'walk') return;
    var near = Math.abs(pS - CENT[k]) < 0.012 && Math.abs(progress() - CENT[k]) < 0.012;
    if (!near) { pendingOpen = k; pendingT = performance.now(); scrollToP(CENT[k], true); kick(); return; }
    var b = BOOKS[k];
    pendingOpen = -1; cur = k; mode = 'opening'; oDir = 1;
    b.spread = 0; b.el.classList.add('reading'); b.el.classList.remove('shut'); setLeaves(b, b.T); fitPages(b);
    lock(true); stage.classList.add('reading'); markFaces(b);
    if (MEM) { MEM.note('open', 'journal:' + b.key); if (b.key === 'archive') MEM.note('open', 'archive'); }
    paintTurn(); kick();
  }
  /* every page must fit: shrink its type a step at a time, then drop the least important lines */
  function fitPages(b) {
    if (!b || !b.el) return;
    $$('.jr-pg', b.el).forEach(function (pg) {
      if (!pg.clientHeight) return;
      var fz = 1; pg.style.removeProperty('--fz');
      $$('[data-cut]', pg).forEach(function (x) { x.hidden = false; x.removeAttribute('data-cut'); });
      while (pg.scrollHeight > pg.clientHeight + 1 && fz > 0.8) { fz -= 0.04; pg.style.setProperty('--fz', fz.toFixed(2)); }
      var cuts = $$('.jr-feats li', pg).slice(2).concat($$('.jr-tags span', pg).slice(2), $$('.jr-by, .jr-hand', pg));
      while (pg.scrollHeight > pg.clientHeight + 1 && cuts.length) { var c = cuts.shift(); c.hidden = true; c.setAttribute('data-cut', ''); }
    });
  }
  function opened() {
    var b = BOOKS[cur]; markFaces(b); paintTurn();
    var x = $('.jr-next', turnEl); if (x) x.focus({ preventScroll: true });
  }
  function closeBook(dir) {
    if (mode !== 'open') return;
    var b = BOOKS[cur]; mode = 'closing'; after = dir || 0;
    var wait = 0;
    if (b.spread > 0) {   // put the turned pages back before the cover comes down
      var n = b.spread; b.spread = 0;
      for (var j = n - 1; j >= 0; j--) animLeaf(b, j, -1, (n - 1 - j) * 80, 560);
      wait = 560 + (n - 1) * 80;
    }
    markFaces(b);
    setTimeout(function () { oDir = -1; kick(); }, wait);
  }
  function closed() {
    var k = cur, b = BOOKS[k];
    mode = 'walk'; cur = -1; b.el.classList.remove('reading'); b.el.classList.add('shut'); markFaces(b);
    lock(false); stage.classList.remove('reading');
    var cv = $('.jr-cv', b.el);
    if (after) {
      var target = after > 0 ? (k + 1 < NB ? CENT[k + 1] : 0.955) : (k - 1 >= 0 ? CENT[k - 1] : 0.035);
      after = 0; scrollToP(target, true);
    } else if (cv) cv.focus({ preventScroll: true });
  }
  function goSpread(s) {
    var b = BOOKS[cur]; if (!b) return;
    s = clamp(s, 0, b.L.spreads - 1); if (s === b.spread) return;
    var d = s > b.spread ? 1 : -1, n = 0;
    while (b.spread !== s) { var j = d > 0 ? b.spread : b.spread - 1; b.spread += d; animLeaf(b, j, d, n * 110, 820); n++; }
    markFaces(b); paintTurn();
  }
  function turn(d) {
    if (cur < 0 || (mode !== 'open' && mode !== 'still')) return;
    var b = BOOKS[cur], ns = b.spread + d;
    if (ns < 0 || ns > b.L.spreads - 1) { if (mode === 'open') closeBook(d); return; }
    goSpread(ns);
  }
  function showStatic(k) {
    staticK = k; cur = k; mode = 'still';
    BOOKS.forEach(function (b, i) { b.spread = 0; b.el.classList.toggle('reading', i === k); setBook(b, 6, i === k ? -180 : 0, true); markFaces(b); });
    fitPages(BOOKS[k]);
    paintRead(false); paintTurn(); kick();
  }
  function applyStill() {
    var s = still();
    track.classList.toggle('jr-still', s);
    if (s) { if (mode !== 'still') { if (mode !== 'walk') lock(false); stage.classList.remove('reading'); showStatic(cur >= 0 ? cur : staticK); } }
    else if (mode === 'still') {
      mode = 'walk'; cur = -1; o = 0; oDir = 0;
      BOOKS.forEach(function (b) { b.spread = 0; b.el.classList.remove('reading'); b.el.style.visibility = ''; setBook(b, T0, 0, true); markFaces(b); });
      paintTurn();
    }
    kick();
  }

  /* ───────── the readout, rail, turn bar ───────── */
  function readHtml(k) {
    var b = BOOKS[k], n = b.items.length, extra;
    if (b.key === 'archive') { var r = b.items.filter(function (p) { return read(p.id); }).length; extra = '<span><b>' + r + '</b> read</span>'; }
    else extra = '<span><b>' + b.pages.length + '</b> pages</span>';
    return '<div class="jr-num" aria-hidden="true"><b>' + b.num + '</b><span>/' + ROMAN[NB - 1] + '</span></div>' +
      '<div class="jr-txt"><p class="jr-kick">journal ' + (k + 1) + ' of ' + NB + ' · ' + esc(b.kick) + '</p><h3 class="jr-name">' + esc(b.title) + '</h3><p class="jr-desc">' + esc(b.desc) + '</p>' +
      '<p class="jr-stats"><span><b>' + n + '</b> project' + (n === 1 ? '' : 's') + '</span>' + extra + '</p>' +
      '<button type="button" class="jr-go" data-k="' + k + '"><span>Open the journal</span><i aria-hidden="true">→</i></button></div>';
  }
  var swapT = 0;
  function paintRead(animate) {
    var k = mode === 'still' ? staticK : focusK;
    $$('button', railEl).forEach(function (b, i) { b.setAttribute('aria-current', i === k ? 'true' : 'false'); });
    clearTimeout(swapT);
    if (!animate || still()) { readEl.innerHTML = readHtml(k); return; }
    readEl.classList.add('out');
    swapT = setTimeout(function () {
      readEl.innerHTML = readHtml(k); readEl.classList.remove('out'); readEl.classList.add('in');
      if (SG && SG.decode) SG.decode($('.jr-name', readEl), { per: [12, 26], label: false });
      setTimeout(function () { readEl.classList.remove('in'); }, 700);
    }, 220);
  }
  function paintTurn() {
    var b = cur >= 0 ? BOOKS[cur] : null;
    turnEl.hidden = !b || (mode !== 'open' && mode !== 'opening' && mode !== 'still');
    if (!b) return;
    var s = b.spread, L = b.L, label;
    if (single) label = 'page ' + (s + 1) + ' of ' + L.spreads;
    else label = 'pages ' + (s * 2 + 1) + '–' + (s * 2 + 2) + ' of ' + L.spreads * 2;
    $('.jr-pno', turnEl).textContent = b.title + ' · ' + label;
    var prev = $('.jr-prev', turnEl), next = $('.jr-next', turnEl);
    prev.disabled = mode === 'still' && s === 0; next.disabled = mode === 'still' && s >= L.spreads - 1;
    prev.setAttribute('aria-label', s === 0 && mode !== 'still' ? 'Close the journal and go back' : 'Previous page');
    next.setAttribute('aria-label', s >= L.spreads - 1 && mode !== 'still' ? 'Close the journal and move on' : 'Next page');
    turnEl.style.setProperty('--turn', (L.spreads > 1 ? s / (L.spreads - 1) : 1).toFixed(3));
  }
  function buildUi() {
    railEl.innerHTML = '<span class="jr-rail-track" aria-hidden="true"><i></i></span>' + BOOKS.map(function (b, k) {
      return '<button type="button" data-k="' + k + '" aria-label="' + esc(b.title) + ' journal"><span>' + esc(b.title) + '</span><i aria-hidden="true">' + b.num + '</i></button>';
    }).join('');
    var total = PROJECTS.length;
    if (outroEl) outroEl.innerHTML = '<span class="jr-o-k">the desk</span><span class="jr-o-n"><b>' + total + '</b> projects · <b>' + NB + '</b> journals</span>';
    turnEl.innerHTML = '<button type="button" class="jr-prev"><i aria-hidden="true">‹</i></button><span class="jr-pno"></span><button type="button" class="jr-next"><i aria-hidden="true">›</i></button>' +
      '<span class="jr-bar" aria-hidden="true"><i></i></span><button type="button" class="jr-close"><span>Close</span><i aria-hidden="true">×</i></button><p class="jr-tip" aria-hidden="true">scroll or swipe to turn · past the last page to move on</p><p class="jr-edge-tip" aria-live="polite"></p>';
    if (srEl) srEl.innerHTML = BOOKS.map(function (b) {
      return '<li>' + esc(b.title) + ': ' + b.items.map(function (p) { return '<button type="button" data-sr="' + esc(p.id) + '">Open the case file: ' + esc(p.title) + '</button>'; }).join(' ') + '</li>';
    }).join('');
  }
  function paintArchive() {
    var b = BOOKS.filter(function (x) { return x.key === 'archive'; })[0]; if (!b || !b.el) return;
    var n = 0;
    $$('.jr-entry', b.el).forEach(function (e) { var ok = read(e.dataset.id); e.classList.toggle('wet', !ok); });
    $$('.jr-toc button', b.el).forEach(function (t) { var ok = read(t.dataset.id); t.classList.toggle('read', ok); });
    b.items.forEach(function (p) { if (read(p.id)) n++; });
    $$('.jr-mn', b.el).forEach(function (m) { m.textContent = n; });
    $$('.jr-meter > i > i', b.el).forEach(function (m) { m.style.width = (n / b.items.length * 100).toFixed(1) + '%'; });
  }

  /* ───────── tear out → unfold → the case file; fold → stitch back ───────── */
  var torn = null, busy = false, busyT = 0, SLOW = 1;   // SLOW: a debug knob, to watch the paper move
  function sheetRect() {
    var w = window.innerWidth, h = window.innerHeight;
    if (w <= 760) return { x: 0, y: 0, w: w, h: h };
    var sw = Math.min(1240, w - 48); return { x: (w - sw) / 2, y: 24, w: sw, h: h - 48 };
  }
  function jag(left) {
    var pts = [], n = 30;
    for (var i = 0; i <= n; i++) { var x = (i % 2 ? 1.7 : 0.3) + Math.random() * 1.3; pts.push((left ? x : 100 - x).toFixed(2) + '% ' + (i / n * 100).toFixed(2) + '%'); }
    return 'polygon(' + pts.concat(left ? ['100% 100%', '100% 0%'] : ['0% 100%', '0% 0%']).join(',') + ')';
  }
  function makeSheet(fc, id, g, vert, gutterLeft) {
    var p = byId[id], el = document.createElement('div');
    el.className = 'jr-sheet ' + (vert ? 'v' : 'h'); el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'left:' + g.x + 'px;top:' + g.y + 'px;width:' + g.w + 'px;height:' + g.h + 'px';
    var pw = vert ? g.w / 2 : g.w, ph = vert ? g.h : g.h / 2, fw = fc.offsetWidth || W, fh = fc.offsetHeight || H, sc = Math.min(pw / fw, ph / fh);
    var head = '<div class="jr-sh-head"><span class="jr-sh-gl">' + esc(p.glyph) + '</span><span><small>Projects › ' + esc(CAT[p.category] || '') + '</small><b>' + esc(p.title) + '</b></span></div><span class="jr-sh-lines"></span>';
    el.innerHTML = '<div class="jr-pa"><div class="jr-pin">' + head + '</div></div>' +
      '<div class="jr-pb"><div class="jr-pin"><span class="jr-sh-lines"></span></div><div class="jr-pout" style="clip-path:' + jag(gutterLeft) + '">' +
      '<div class="jr-pclone" style="--u:' + (W / 100).toFixed(3) + 'px;width:' + fw + 'px;height:' + fh + 'px;transform:translate(' + f2((pw - fw * sc) / 2) + 'px,' + f2((ph - fh * sc) / 2) + 'px) scale(' + sc.toFixed(4) + ')">' +
      '<div class="jr-face jr-paper ' + (gutterLeft ? 'r' : 'l') + '">' + fc.innerHTML.replace(/<i class="jr-stitch"[^>]*><\/i>/, '') + '</div></div></div></div>';
    return { el: el, pa: $('.jr-pa', el), pb: $('.jr-pb', el), pw: pw, ph: ph };
  }
  function atPage(r, g, pw, ph, extra) {
    return 'translate(' + f2(r.left - g.x) + 'px,' + f2(r.top - g.y) + 'px) scale(' + (r.width / pw).toFixed(4) + ',' + (r.height / ph).toFixed(4) + ')' + (extra || '');
  }
  function openCase(id, from, quiet) {
    var Pf = window.Portfolio; if (!Pf) return false;
    return Pf.openModal(id, null, from, quiet ? { quiet: true } : null);
  }
  function tearOut(src) {
    var fc = src.closest('.jr-face'), id = src.dataset.id || (fc && fc.dataset.id);
    if (!id || busy || modalOpen()) return;
    if (still() || !fc || !document.body.animate || mode !== 'open') { openCase(id, src); return; }
    busy = true; clearTimeout(busyT); busyT = setTimeout(function () { busy = false; }, 1500 * SLOW + 300 * SLOW + 1600);
    var r = fc.getBoundingClientRect(), g = sheetRect(), vert = g.w / g.h >= 0.9, gutterLeft = fc.classList.contains('r');
    var sh = makeSheet(fc, id, g, vert, gutterLeft);
    fc.classList.add('ripping');
    var D = 1500 * SLOW;
    setTimeout(function () {
      fc.classList.remove('ripping'); fc.classList.add('torn');
      document.body.appendChild(sh.el);
      var m0 = atPage(r, g, sh.pw, sh.ph), cx = (g.w - sh.pw) / 2, cy = (g.h - sh.ph) / 2;
      var lift = 'translate(' + f2(mix(r.left - g.x, cx, 0.3)) + 'px,' + f2(mix(r.top - g.y, cy, 0.3) - 34) + 'px) scale(' + (mix(r.width / sh.pw, 1, 0.3) * 1.05).toFixed(4) + ',' + (mix(r.height / sh.ph, 1, 0.3) * 1.05).toFixed(4) + ') rotate(' + (gutterLeft ? 4 : -4) + 'deg)';
      var mid = 'translate(' + f2(cx) + 'px,' + f2(cy) + 'px) scale(1,1) rotate(-1deg)';
      var fold = vert ? 'rotateY(-180deg)' : 'rotateX(180deg)', over = vert ? 'rotateY(10deg)' : 'rotateX(-10deg)';
      sh.el.animate([
        { transform: m0, offset: 0 }, { transform: lift, offset: 0.2 }, { transform: mid, offset: 0.44 }, { transform: 'translate(0px,0px) scale(1,1) rotate(0deg)', offset: 1 }
      ], { duration: D, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'both' });
      sh.pb.animate([
        { transform: fold, offset: 0 }, { transform: fold, offset: 0.44 }, { transform: over, offset: 0.86 }, { transform: 'none', offset: 1 }
      ], { duration: D, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'both' });
      setTimeout(function () {
        torn = { face: fc, id: id, vert: vert, gutterLeft: gutterLeft, book: cur };
        if (!openCase(id, null, true)) { torn = null; fc.classList.remove('torn'); }
        var fade = sh.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, delay: 140, fill: 'forwards' });
        fade.onfinish = function () { sh.el.remove(); busy = false; };
      }, D);
    }, 300 * SLOW);
  }
  function stitch(fc) {
    if (!$('.jr-stitch', fc)) fc.insertAdjacentHTML('beforeend', '<i class="jr-stitch" aria-hidden="true"></i>');
    fc.classList.remove('stitched'); void fc.offsetWidth; fc.classList.add('stitched', 'mended');
  }
  function fold() {
    if (!torn) return false;
    var t = torn; torn = null;
    var fc = t.face;
    if (!fc.isConnected || still() || !document.body.animate || mode !== 'open') { fc.classList.remove('torn'); stitch(fc); return false; }
    var g = sheetRect(), sh = makeSheet(fc, t.id, g, t.vert, t.gutterLeft), r = fc.getBoundingClientRect();
    document.body.appendChild(sh.el);
    var cx = (g.w - sh.pw) / 2, cy = (g.h - sh.ph) / 2, foldT = t.vert ? 'rotateY(-180deg)' : 'rotateX(180deg)', D = 1200 * SLOW;
    sh.el.animate([
      { transform: 'translate(0px,0px) scale(1,1) rotate(0deg)', offset: 0 }, { transform: 'translate(' + f2(cx) + 'px,' + f2(cy) + 'px) scale(1,1) rotate(1deg)', offset: 0.46 },
      { transform: atPage(r, g, sh.pw, sh.ph, ' rotate(0deg)'), offset: 1 }
    ], { duration: D, easing: 'cubic-bezier(.5,0,.25,1)', fill: 'both' });
    sh.pb.animate([{ transform: 'none', offset: 0 }, { transform: foldT, offset: 0.44 }, { transform: foldT, offset: 1 }], { duration: D, easing: 'cubic-bezier(.55,0,.35,1)', fill: 'both' });
    setTimeout(function () { sh.el.remove(); fc.classList.remove('torn'); stitch(fc); paintArchive(); }, D);
    return true;
  }

  /* ───────── input ───────── */
  stage.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    var tear = t.closest('.jr-tear'); if (tear) { e.preventDefault(); tearOut(tear); return; }
    var toc = t.closest('.jr-toc button'); if (toc && cur >= 0) { goSpread(BOOKS[cur].L.spreadOf(+toc.dataset.pg)); return; }
    var pr = t.closest('.jr-print, .jr-prints'); if (pr && cur >= 0 && (mode === 'open' || mode === 'still')) { var f = pr.closest('.jr-face'); if (f && f.dataset.id) { tearOut(f); return; } }
    var go = t.closest('.jr-go'); if (go) { openBook(+go.dataset.k); return; }
    var rl = t.closest('.jr-rail button'); if (rl) { var rk = +rl.dataset.k; if (mode === 'still') showStatic(rk); else if (mode === 'walk') scrollToP(CENT[rk], true); return; }
    if (t.closest('.jr-prev')) { turn(-1); return; }
    if (t.closest('.jr-next')) { turn(1); return; }
    if (t.closest('.jr-close')) { closeBook(0); return; }
    var sr = t.closest('[data-sr]'); if (sr) { openCase(sr.dataset.sr, sr); return; }
    var book = t.closest('.jr-book');
    if (book && mode === 'walk') { var k = +book.dataset.k; if (k === nearK) openBook(k); else scrollToP(CENT[k], true); return; }
    if (mode === 'open' && !book && !t.closest('.jr-turn')) closeBook(0);
  });
  stage.addEventListener('keydown', function (e) {
    var cv = e.target.closest && e.target.closest('.jr-cv');
    if (cv && (e.key === 'Enter' || e.key === ' ') && mode === 'walk') { e.preventDefault(); openBook(+cv.closest('.jr-book').dataset.k); }
  });
  stage.addEventListener('pointerover', function (e) { var b = e.target.closest && e.target.closest('.jr-book'); hoverK = b ? +b.dataset.k : -1; });
  stage.addEventListener('pointerleave', function () { hoverK = -1; });
  var acc = 0, accT = 0, turnLock = 0;
  var modalT = 0;
  window.addEventListener('wheel', function (e) {
    var now = performance.now();
    if (modalOpen()) { modalT = now; return; }
    if (mode === 'walk' || mode === 'still') return;
    e.preventDefault();
    if (mode !== 'open' || now - modalT < 900) return;   // the scroll that folded the case file away doesn't turn pages
    if (now - accT > 260) acc = 0;
    accT = now;
    if (now < turnLock) return;
    var unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1;
    acc += (e.deltaY + e.deltaX * 0.6) * unit;
    var b = BOOKS[cur], atEnd = (acc > 0 && b.spread >= b.L.spreads - 1) || (acc < 0 && b.spread === 0);
    if (Math.abs(acc) <= 70) return;
    var d = acc > 0 ? 1 : -1; acc = 0;
    if (atEnd) {   // past the last page (or before the first): the first push asks, the second one goes
      if (edgeD === d && now - edgeT > 280 && now - edgeT < 2200) { edgeD = 0; nudge(0); turn(d); }
      else if (edgeD !== d || now - edgeT >= 2200) { edgeD = d; edgeT = now; nudge(d); }
      turnLock = now + 260;
      return;
    }
    edgeD = 0; nudge(0); turn(d);
    var b2 = BOOKS[cur], nowEnd = b2 && (b2.spread === 0 || b2.spread >= b2.L.spreads - 1);
    turnLock = now + (nowEnd ? 650 : 420);
  }, { passive: false });
  var edgeD = 0, edgeT = 0, nudgeT = 0;
  function nudge(d) {
    clearTimeout(nudgeT);
    turnEl.classList.toggle('edge-next', d > 0); turnEl.classList.toggle('edge-prev', d < 0);
    var tip = $('.jr-edge-tip', turnEl);
    if (tip) tip.textContent = d > 0 ? (cur + 1 < NB ? 'scroll again for the next journal' : 'scroll again to move on') : d < 0 ? 'scroll again to close it' : '';
    if (d) nudgeT = setTimeout(function () { edgeD = 0; nudge(0); }, 2200);
  }
  document.addEventListener('keydown', function (e) {
    if ((mode !== 'open') || modalOpen() || (e.target.closest && e.target.closest('input, textarea'))) return;
    var k = e.key;
    if (k === 'Escape') { e.preventDefault(); closeBook(0); }
    else if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !(e.target.closest && e.target.closest('button')))) { e.preventDefault(); turn(1); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp') { e.preventDefault(); turn(-1); }
  });
  var tx0 = 0, ty0 = 0, tOn = false;
  stage.addEventListener('touchstart', function (e) { if (mode !== 'open' || e.touches.length !== 1) return; tOn = true; tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener('touchmove', function (e) { if (mode === 'open' || mode === 'opening' || mode === 'closing') e.preventDefault(); }, { passive: false });
  stage.addEventListener('touchend', function (e) {
    if (!tOn) return; tOn = false;
    var t = e.changedTouches[0], dx = t.clientX - tx0, dy = t.clientY - ty0;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 44) return;
    turn(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : -1) : (dy < 0 ? 1 : -1));
  });

  /* ───────── wiring ───────── */
  function rebuild() {
    measure(); buildKeys();
    BOOKS.forEach(function (b) { b.el = null; });
    buildWorld(); paintArchive(); paintTurn();
  }
  var resizeT = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resizeT);
    resizeT = setTimeout(function () {
      var oldW = W, changed = measure();
      if (changed || Math.abs(oldW - W) > 2) {
        var keep = cur, m = mode;
        if (m === 'open' || m === 'opening' || m === 'closing') { mode = 'walk'; cur = -1; o = 0; oDir = 0; lock(false); stage.classList.remove('reading'); }
        buildKeys(); BOOKS.forEach(function (b) { b.el = null; }); buildWorld(); paintArchive();
        if (m === 'still') showStatic(keep >= 0 ? keep : staticK);
        paintTurn();
      } else buildKeys();
      kick();
    }, 140);
  });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (en) { inView = en.isIntersecting; if (inView) kick(); }); }, { rootMargin: '120px 0px' }).observe(stage);
  else inView = true;
  document.addEventListener('visibilitychange', kick);
  var wasStill = still();
  new MutationObserver(function () { if (still() !== wasStill) { wasStill = still(); window.dispatchEvent(new Event('resize')); } applyStill(); }).observe(root, { attributes: true, attributeFilter: ['class'] });
  if (MEM && MEM.on) MEM.on(function () { paintArchive(); if (focusK === NB - 1) paintRead(false); });

  buildUi(); rebuild(); paintRead(false);
  if (still()) applyStill();
  kick();

  window.Journals = {
    openBook: function (k) {
      if (typeof k === 'string') k = BOOKS.map(function (b) { return b.key; }).indexOf(k);
      if (still()) { showStatic(k); stage.scrollIntoView({ behavior: 'instant', block: 'start' }); return; }
      openBook(k);
    },
    close: function () { closeBook(0); },
    go: function (k) { if (mode === 'walk') scrollToP(CENT[k], true); },
    fold: fold,
    reading: function () { return mode === 'open' || mode === 'opening' || mode === 'closing'; },
    _slow: function (f) { SLOW = f || 1; },
    _state: function () { return { mode: mode, cur: cur, o: o, pS: pS, focus: focusK, near: nearK, W: W, H: H, single: single }; }
  };
})();
