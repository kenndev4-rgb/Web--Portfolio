/* ════════════════════════════════════════════════════════════════════
   VIZ: renderers for the project case-file modal and card mini-maps.
   Pure vanilla JS + inline SVG, driven entirely by window.PROJECTS.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PALETTE = ['#C8203F', '#FF8FB8', '#6E0B1E', '#FFC1D6', '#A3142F', '#5A4A52'];
  var PALETTE_INV = ['#2F63C8', '#6CC4EE', '#1E3F94', '#CDEBFA', '#5B8FE0', '#5B6B82'];
  function pal() { return document.documentElement.getAttribute('data-theme') === 'light' ? PALETTE_INV : PALETTE; }
  var CAT_LABEL = { academic: 'Academic', casual: 'Casual', longterm: 'Long-Term' };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function $(root, sel) { return root.querySelector(sel); }
  function $$(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }

  /* ─────────────── layout of a flow graph into columns ─────────────── */
  function layout(flow, opt) {
    opt = opt || {};
    var colW = opt.colW || 180, rowH = opt.rowH || 72, nodeW = opt.nodeW || 140, nodeH = opt.nodeH || 40, padX = opt.padX || 20, padY = opt.padY || 34;
    var cols = {};
    flow.nodes.forEach(function (n) { (cols[n.col] = cols[n.col] || []).push(n); });
    var colKeys = Object.keys(cols).map(Number).sort(function (a, b) { return a - b; });
    var maxRows = Math.max.apply(null, colKeys.map(function (k) { return cols[k].length; }));
    var H = padY * 2 + maxRows * rowH - (rowH - nodeH);
    var W = padX * 2 + (colKeys.length - 1) * colW + nodeW;
    var pos = {};
    colKeys.forEach(function (k, ci) {
      var list = cols[k];
      var total = list.length * rowH - (rowH - nodeH);
      var y0 = (H - total) / 2;
      list.forEach(function (n, i) {
        pos[n.id] = { x: padX + ci * colW, y: y0 + i * rowH, w: nodeW, h: nodeH, n: n };
      });
    });
    return { W: W, H: H, pos: pos, cols: colKeys.length };
  }

  function edgePath(a, b) {
    var x1 = a.x + a.w, y1 = a.y + a.h / 2, x2 = b.x, y2 = b.y + b.h / 2;
    if (b.x <= a.x) { // backward / same column → loop underneath
      x1 = a.x + a.w / 2; y1 = a.y + a.h; x2 = b.x + b.w / 2; y2 = b.y + b.h;
      var dy = Math.max(y1, y2) + 34;
      return 'M' + x1 + ' ' + y1 + ' C ' + x1 + ' ' + dy + ', ' + x2 + ' ' + dy + ', ' + x2 + ' ' + y2;
    }
    var mx = (x1 + x2) / 2;
    return 'M' + x1 + ' ' + y1 + ' C ' + mx + ' ' + y1 + ', ' + mx + ' ' + y2 + ', ' + x2 + ' ' + y2;
  }

  /* ─────────────── card mini constellation ─────────────── */
  function miniDiagram(p, big) {
    var L = layout(p.flow, { colW: 60, rowH: 26, nodeW: 8, nodeH: 8, padX: 14, padY: 12 });
    var s = '<svg viewBox="0 0 ' + L.W + ' ' + L.H + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true">';
    p.flow.edges.forEach(function (e) {
      var a = L.pos[e[0]], b = L.pos[e[1]];
      if (!a || !b) return;
      s += '<line x1="' + (a.x + 4) + '" y1="' + (a.y + 4) + '" x2="' + (b.x + 4) + '" y2="' + (b.y + 4) + '" stroke="#6E0B1E" stroke-width="1"/>';
    });
    Object.keys(L.pos).forEach(function (id, i) {
      var q = L.pos[id];
      var pink = i === 0 || i === Object.keys(L.pos).length - 1;
      s += '<circle cx="' + (q.x + 4) + '" cy="' + (q.y + 4) + '" r="' + (pink ? 3.2 : 2.4) + '" fill="' + (pink ? '#FF8FB8' : '#C8203F') + '"' + (pink ? ' style="filter:drop-shadow(0 0 3px #FF8FB8)"' : '') + '/>';
    });
    return s + '</svg>';
  }

  /* ─────────────── OVERVIEW ─────────────── */
  function renderOverview(p, el) {
    var note = '';
    if (p.status === 'In Design') note = '<p class="ov-note">This project is in the design phase. The overview describes the planned system.</p>';
    if (p.source && p.source.updatePending) note += '<p class="ov-note">Source is archived as a .zip and maintained in another directory. This case file will be updated with the latest version.</p>';
    el.innerHTML =
      '<div class="ov-grid tab-panel">' +
        '<div class="ov-text">' + (p.next ? '<p class="ov-next"><b><i aria-hidden="true"></i>' + esc(p.next.label) + '</b><span>' + esc(p.next.detail || '') + '</span></p>' : '') + '<p>' + esc(p.overview) + '</p>' +
          '<h4 class="ov-h">Key features</h4><ul class="feat-list">' + p.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul></div>' +
        '<div><h4 class="ov-h">At a glance</h4><div class="metric-grid">' +
          p.metrics.map(function (m) { return '<div class="metric"><b>' + esc(m.value) + '</b><span>' + esc(m.label) + '</span></div>'; }).join('') +
        '</div>' + note + '</div>' +
      '</div>';
  }

  /* ─────────────── ARCHITECTURE ─────────────── */
  function renderArchitecture(p, el) {
    var L = layout(p.flow);
    var svg = '<svg class="arch-svg" viewBox="0 0 ' + L.W + ' ' + (L.H + 30) + '" role="img" aria-label="Architecture diagram of ' + esc(p.title) + '">';
    svg += '<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" fill="#A3142F"/></marker></defs>';
    p.flow.edges.forEach(function (e, i) {
      var a = L.pos[e[0]], b = L.pos[e[1]];
      if (!a || !b) return;
      var d = edgePath(a, b);
      svg += '<path id="ae-' + i + '" class="arch-edge" data-from="' + e[0] + '" data-to="' + e[1] + '" d="' + d + '" marker-end="url(#arrow)"/>';
      if (!reduceMotion) {
        svg += '<circle class="arch-packet" r="3"><animateMotion dur="' + (2.4 + (i % 3) * 0.6) + 's" begin="' + (i * 0.35) + 's" repeatCount="indefinite"><mpath href="#ae-' + i + '"/></animateMotion></circle>';
      }
    });
    Object.keys(L.pos).forEach(function (id) {
      var q = L.pos[id];
      var label = q.n.label.length > 19 ? q.n.label.slice(0, 18) + '…' : q.n.label;
      svg += '<g class="arch-node" tabindex="0" role="button" data-id="' + id + '" aria-label="' + esc(q.n.label) + '">' +
        '<rect x="' + q.x + '" y="' + q.y + '" width="' + q.w + '" height="' + q.h + '" rx="10"/>' +
        '<text x="' + (q.x + q.w / 2) + '" y="' + (q.y + q.h / 2 + 4) + '" text-anchor="middle">' + esc(label) + '</text></g>';
    });
    svg += '</svg>';

    el.innerHTML = '<div class="tab-panel"><p class="hint">Hover or tap a component to trace its connections. Glowing dots show data flowing through the system.</p>' +
      '<div class="arch-wrap"><div class="arch-svg-box">' + svg + '</div>' +
      '<aside class="arch-detail" id="archDetail" aria-live="polite"><h4>' + esc(p.short) + '</h4><p>Select a component to see what it does and how it connects.</p>' +
      '<p class="io"><b>' + p.flow.nodes.length + '</b> components · <b>' + p.flow.edges.length + '</b> connections</p></aside></div></div>';

    var detail = $(el, '#archDetail');
    var nodes = $$(el, '.arch-node'), edges = $$(el, '.arch-edge');
    var byId = {}; p.flow.nodes.forEach(function (n) { byId[n.id] = n; });

    function focusNode(id, sticky) {
      var linked = {}; linked[id] = true;
      edges.forEach(function (e) {
        var on = e.dataset.from === id || e.dataset.to === id;
        e.classList.toggle('hl', on); e.classList.toggle('dim', !on);
        if (on) { linked[e.dataset.from] = true; linked[e.dataset.to] = true; }
      });
      nodes.forEach(function (n) {
        n.classList.toggle('dim', !linked[n.dataset.id]);
        if (sticky) n.classList.toggle('sel', n.dataset.id === id);
      });
      var n = byId[id];
      var ins = p.flow.edges.filter(function (e) { return e[1] === id; }).map(function (e) { return byId[e[0]].label; });
      var outs = p.flow.edges.filter(function (e) { return e[0] === id; }).map(function (e) { return byId[e[1]].label; });
      detail.innerHTML = '<h4>' + esc(n.label) + '</h4><p>' + esc(n.detail) + '</p>' +
        (ins.length ? '<p class="io"><b>From:</b> ' + ins.map(esc).join(', ') + '</p>' : '') +
        (outs.length ? '<p class="io"><b>To:</b> ' + outs.map(esc).join(', ') + '</p>' : '');
    }
    var sticky = null;
    function clear() {
      if (sticky) { focusNode(sticky, true); return; }
      edges.forEach(function (e) { e.classList.remove('hl', 'dim'); });
      nodes.forEach(function (n) { n.classList.remove('dim'); });
    }
    nodes.forEach(function (n) {
      n.addEventListener('mouseenter', function () { focusNode(n.dataset.id, false); });
      n.addEventListener('mouseleave', clear);
      n.addEventListener('focus', function () { focusNode(n.dataset.id, false); });
      n.addEventListener('click', function () { sticky = n.dataset.id; focusNode(sticky, true); });
      n.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sticky = n.dataset.id; focusNode(sticky, true); } });
    });
  }

  /* ─────────────── STACK ─────────────── */
  function renderStack(p, el) {
    var total = p.langs.reduce(function (s, l) { return s + l[1]; }, 0);
    var bar = p.langs.map(function (l, i) { return '<span style="flex-grow:' + l[1] + ';background:' + pal()[i % PALETTE.length] + '" title="' + esc(l[0]) + ' ' + Math.round(l[1] / total * 100) + '%"></span>'; }).join('');
    var legend = p.langs.map(function (l, i) { return '<span><i style="background:' + pal()[i % PALETTE.length] + '"></i>' + esc(l[0]) + ' · ' + Math.round(l[1] / total * 100) + '%</span>'; }).join('');
    var layers = Object.keys(p.stack).map(function (k) {
      return '<div class="stack-layer"><h4>' + esc(k) + '<small>' + p.stack[k].length + '</small></h4><div class="chips">' +
        p.stack[k].map(function (t, i) { return '<span class="chip' + (i < 2 ? ' strong' : '') + '">' + esc(t) + '</span>'; }).join('') + '</div></div>';
    }).join('');
    var count = Object.keys(p.stack).reduce(function (s, k) { return s + p.stack[k].length; }, 0);
    el.innerHTML = '<div class="tab-panel"><h4 class="ov-h">Approximate language mix</h4><div class="lang-bar">' + bar + '</div><div class="lang-legend">' + legend + '</div>' +
      '<p class="hint" style="margin-top:18px">' + count + ' technologies across ' + Object.keys(p.stack).length + ' layers. Highlighted chips are the core of each layer.</p>' +
      '<div class="stack-grid">' + layers + '</div></div>';
  }

  /* ─────────────── TIMELINE ─────────────── */
  function renderTimeline(p, el) {
    var tl = '<ol class="tl">' + p.timeline.map(function (t) { return '<li><time>' + esc(t.date) + '</time><p>' + esc(t.label) + '</p></li>'; }).join('') + '</ol>';
    var right = '';
    if (p.roadmap) {
      var C = 2 * Math.PI * 40, prog = p.progress || 0;
      right = '<div><div class="ring-wrap"><svg viewBox="0 0 100 100" aria-label="' + prog + '% complete"><defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C8203F"/><stop offset="1" stop-color="#FF8FB8"/></linearGradient></defs>' +
        '<circle class="rt" cx="50" cy="50" r="40"/><circle class="rf" cx="50" cy="50" r="40" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '" data-off="' + (C * (1 - prog / 100)) + '"/>' +
        '<text x="50" y="58" text-anchor="middle">' + prog + '%</text></svg><div><h4 class="ov-h" style="margin:0">Estimated progress</h4><p class="hint" style="margin:0">Remaining milestones on the roadmap</p></div></div>' +
        '<ul class="roadmap">' + p.roadmap.map(function (r) { return '<li class="' + (r.done ? 'done' : '') + '"><b>' + esc(r.key) + '</b>' + esc(r.label) + '<span class="tick">' + (r.done ? '✓ done' : 'open') + '</span></li>'; }).join('') + '</ul></div>';
    } else {
      right = '<div><h4 class="ov-h">Project source</h4><div class="kv"><div><small>Category</small><b>' + CAT_LABEL[p.category] + '</b></div><div><small>Status</small><b>' + esc(p.status) + '</b></div>' + (p.next ? '<div class="kv-next"><small>Next</small><b>' + esc(p.next.label) + '</b></div>' : '') + '<div><small>Stored as</small><b>' + (p.source.type === 'zip' ? 'Archive' : 'Folder') + '</b></div></div></div>';
    }
    el.innerHTML = '<div class="tl-grid tab-panel"><div><h4 class="ov-h">Milestones</h4>' + tl + '</div>' + right + '</div>';
    var rf = $(el, '.rf');
    if (rf && !(el.closest && el.closest('.vg-sec'))) requestAnimationFrame(function () { requestAnimationFrame(function () { rf.style.strokeDashoffset = rf.dataset.off; }); });
  }

  /* ─────────────── LIVE DEMO: real recordings (p.media) ───────────────
     A phone-frame video player (nothing downloads until play), a rail of
     screenshots in phone frames, and a lightbox (Esc / ← → / click). */
  function renderMedia(p, el) {
    var m = p.media; if (!m) return renderOverview(p, el);
    var shots = m.shots || [];
    function frame(s) {   // phone (default) or a desktop browser window
      var img = '<img src="' + esc(s.src) + '" alt="' + esc(p.short + ', ' + s.title) + '" loading="lazy" decoding="async">';
      return s.frame === 'desktop' ? '<span class="ld-desk"><i aria-hidden="true"></i>' + img + '</span>' : '<span class="ld-phone">' + img + '</span>';
    }
    el.innerHTML = '<div class="tab-panel live-demo">' +
      '<p class="hint">' + esc(m.intro || ('Real recordings of ' + p.short + ', captured on a phone. Play the walkthrough, or open any screen to see it full size.')) + '</p>' +
      '<div class="ld-grid' + (m.video ? '' : ' no-video') + '">' +
        (m.video ? '<figure class="ld-video"><div class="ld-phone ld-phone-lg"><video controls playsinline preload="none" poster="' + esc(m.video.poster || '') + '" aria-label="Screen recording of ' + esc(p.short) + '"><source src="' + esc(m.video.src) + '" type="video/mp4"></video></div>' +
          '<figcaption>' + esc(m.video.caption || '') + '</figcaption></figure>' : '') +
        '<div class="ld-shots">' +
          '<div class="ld-rail" role="list">' + shots.map(function (s, i) {
            return '<button class="ld-shot' + (s.frame === 'desktop' ? ' desk' : '') + '" role="listitem" data-i="' + i + '" aria-label="Open screenshot: ' + esc(s.title) + '">' + frame(s) + '<b>' + esc(s.title) + '</b><small>' + esc(s.caption) + '</small></button>';
          }).join('') + '</div>' +
          '<div class="ld-nav"><button class="demo-btn" data-d="-1" aria-label="Previous screenshots">←</button><span>' + shots.length + ' screens · swipe or use the arrows</span><button class="demo-btn" data-d="1" aria-label="Next screenshots">→</button></div>' +
        '</div>' +
      '</div></div>';
    var rail = $(el, '.ld-rail');
    $$(el, '.ld-nav button').forEach(function (b) { b.addEventListener('click', function () { rail.scrollBy({ left: +b.dataset.d * rail.clientWidth * 0.8, behavior: reduceMotion ? 'auto' : 'smooth' }); }); });
    $$(el, '.ld-shot').forEach(function (b) { b.addEventListener('click', function () { lightbox(shots, +b.dataset.i, b); }); });
  }
  function lightbox(shots, i, from) {
    var lb = document.createElement('div');
    lb.className = 'ld-lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Screenshot viewer');
    lb.innerHTML = '<button class="ld-x" aria-label="Close screenshot">&times;</button><button class="ld-prev" aria-label="Previous screenshot">‹</button>' +
      '<figure><span class="ld-phone ld-phone-xl"><i aria-hidden="true"></i><img alt=""></span><figcaption><b></b><span></span><small></small></figcaption></figure>' +
      '<button class="ld-next" aria-label="Next screenshot">›</button>';
    document.body.appendChild(lb);
    var img = lb.querySelector('img'), fr = lb.querySelector('figure > span');
    function show(k) {
      i = (k + shots.length) % shots.length; var s = shots[i], desk = s.frame === 'desktop';
      fr.className = desk ? 'ld-desk ld-desk-xl' : 'ld-phone ld-phone-xl';
      lb.classList.toggle('desk', desk);
      img.src = s.src; img.alt = s.title;
      lb.querySelector('figcaption b').textContent = s.title;
      lb.querySelector('figcaption span').textContent = s.caption;
      lb.querySelector('figcaption small').textContent = (i + 1) + ' / ' + shots.length;
    }
    function close() { window.removeEventListener('keydown', key, true); lb.classList.remove('on'); setTimeout(function () { lb.remove(); }, 250); if (from) from.focus(); }
    function key(e) {   // capture phase: the case-file modal must not see these keys while the viewer is open
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); show(i + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); show(i - 1); }
      else if (e.key === 'Tab') { e.preventDefault(); var f = $$(lb, 'button'), at = f.indexOf(document.activeElement); f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
    }
    window.addEventListener('keydown', key, true);
    lb.querySelector('.ld-x').addEventListener('click', close);
    lb.querySelector('.ld-prev').addEventListener('click', function () { show(i - 1); });
    lb.querySelector('.ld-next').addEventListener('click', function () { show(i + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    show(i);
    requestAnimationFrame(function () { lb.classList.add('on'); lb.querySelector('.ld-x').focus(); });
  }

  function renderEmptyDemo(p, el) {   // no recording yet: a stopped clock and what comes next
    var ticks = '';
    for (var i = 0; i < 12; i++) { var a = i * 30 * Math.PI / 180; ticks += '<line x1="' + (Math.sin(a) * 38).toFixed(1) + '" y1="' + (-Math.cos(a) * 38).toFixed(1) + '" x2="' + (Math.sin(a) * (i % 3 ? 34 : 31)).toFixed(1) + '" y2="' + (-Math.cos(a) * (i % 3 ? 34 : 31)).toFixed(1) + '"/>'; }
    el.innerHTML = '<div class="ld-empty"><svg class="ld-empty-clock" viewBox="-50 -50 100 100" aria-hidden="true"><circle class="o" r="45"/><circle class="i" r="41"/>' + ticks +
      '<line class="m" x1="0" y1="4" x2="0" y2="-28"/><line class="h" x1="0" y1="0" x2="17" y2="7"/><circle class="hub" r="3.6"/></svg>' +
      '<div><h5>Live demo not yet available</h5><p>' + (p.next ? 'Next step: <b>' + esc(p.next.label) + '</b>' + (p.next.detail ? ' · ' + esc(p.next.detail) : '') + '. ' : '') +
      'A real recording will appear here once it is ready. Until then, the architecture and timeline above and below tell the story.</p></div></div>';
  }
  /* ═══════════════ THE VIEWING GLASS: the case file as a store page ═══════════════
     Top: the theatre (the live demo, video first, then every screen) with its reel, and the capsule
     (art, pitch, ledger, tags). Below: About, Architecture, Tech Stack and Timeline, with a sidebar. */
  var RN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
  function rn(i) { return RN[i] || String(i + 1); }
  function sound() { return window.Theme && Theme.sound; }
  function clockSvg(cls) {   // a stopped clock: rim, ticks, hands; its second hand only twitches
    var t = '';
    for (var i = 0; i < 60; i++) {
      var a = i * 6 * Math.PI / 180, r1 = i % 5 ? 41 : 37;
      t += '<line class="' + (i % 5 ? 'tk' : 'tk5') + '" x1="' + (Math.sin(a) * 44).toFixed(2) + '" y1="' + (-Math.cos(a) * 44).toFixed(2) + '" x2="' + (Math.sin(a) * r1).toFixed(2) + '" y2="' + (-Math.cos(a) * r1).toFixed(2) + '"/>';
    }
    var nums = '';
    for (var k = 0; k < 12; k++) { var b = k * 30 * Math.PI / 180; nums += '<text x="' + (Math.sin(b) * 30).toFixed(2) + '" y="' + (-Math.cos(b) * 30 + 2.6).toFixed(2) + '">' + RN[(k + 11) % 12] + '</text>'; }
    return '<svg class="' + cls + '" viewBox="-50 -50 100 100" aria-hidden="true"><circle class="o" r="48"/><circle class="i" r="45.5"/>' + t + nums +
      '<line class="h" x1="0" y1="2" x2="13" y2="-9"/><line class="m" x1="0" y1="3" x2="-5" y2="-33"/><g class="s"><line x1="0" y1="7" x2="0" y2="-38"/></g><circle class="hub" r="2.4"/></svg>';
  }
  function slideList(p) {
    var m = p.media, out = [];
    if (!m) return out;
    if (m.video) out.push({ video: true, desk: m.video.frame === 'desktop', src: m.video.src, poster: m.video.poster || '', title: 'Walkthrough', caption: m.video.caption || '' });
    (m.shots || []).forEach(function (s, k) { out.push({ shot: k, src: s.src, desk: s.frame === 'desktop', title: s.title, caption: s.caption }); });
    return out;
  }
  function theatreHTML(p, slides) {
    var live = slides.length > 0;
    var inner;
    if (!live) {
      inner = '<div class="vg-slide vg-dormant on"><div class="vg-dormant-map">' + miniDiagram(p, true) + '</div>' + clockSvg('vg-dclock') +
        '<div class="vg-dtext"><small>Live demo</small><h5>Not yet available</h5><p>' +
        (p.next ? 'Next step: <b>' + esc(p.next.label) + '</b>' + (p.next.detail ? '. ' + esc(p.next.detail) : '') : 'A real recording will appear here once it is ready.') + '</p></div></div>';
    } else {
      inner = slides.map(function (s, i) {
        var bg = s.video ? s.poster : s.src, body;
        if (s.video && s.desk) body = '<div class="vg-frame ld-desk vg-vdesk"><i aria-hidden="true"></i><video muted playsinline controls preload="none" poster="' + esc(s.poster) + '" aria-label="Screen recording of ' + esc(p.short) + '"><source src="' + esc(s.src) + '" type="video/mp4"></video></div>';
        else if (s.video) body = '<div class="vg-frame vg-phone ld-phone"><video muted playsinline controls preload="none" poster="' + esc(s.poster) + '" aria-label="Screen recording of ' + esc(p.short) + '"><source src="' + esc(s.src) + '" type="video/mp4"></video></div>';
        else body = '<button type="button" class="vg-open" data-shot="' + s.shot + '" aria-label="Open full size: ' + esc(s.title) + '">' +
          (s.desk ? '<span class="vg-frame ld-desk"><i aria-hidden="true"></i><img data-src="' + esc(s.src) + '" alt="' + esc(p.short + ', ' + s.title) + '" decoding="async"></span>'
                  : '<span class="vg-frame vg-phone ld-phone"><img data-src="' + esc(s.src) + '" alt="' + esc(p.short + ', ' + s.title) + '" decoding="async"></span>') + '</button>';
        return '<div class="vg-slide' + (s.video ? ' is-video' : '') + (s.desk ? ' is-desk' : '') + '" data-i="' + i + '" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' of ' + slides.length + ': ' + esc(s.title) + '">' +
          '<span class="vg-backdrop" data-bg="' + esc(bg) + '" aria-hidden="true"></span>' + body + '</div>';
      }).join('');
    }
    var corners = '<i class="vg-c tl"></i><i class="vg-c tr"></i><i class="vg-c bl"></i><i class="vg-c br"></i>';
    var reel = live ? slides.map(function (s, i) {
      return '<button type="button" class="vg-thumb' + (s.video ? ' is-video' : '') + (s.desk ? ' is-desk' : ' is-phone') + '" role="tab" aria-selected="false" data-i="' + i + '" aria-label="' + esc(s.title) + '" style="--k:' + i + '">' +
        (s.desk ? '<img src="' + esc(s.video ? s.poster : s.src) + '" alt="" loading="lazy" decoding="async">'
                : '<span class="vg-tb-bg" style="background-image:url(&quot;' + esc(s.video ? s.poster : s.src) + '&quot;)" aria-hidden="true"></span><span class="vg-tb-ph"><img src="' + esc(s.video ? s.poster : s.src) + '" alt="" loading="lazy" decoding="async"></span>') +
        (s.video ? '<span class="vg-play" aria-hidden="true"></span>' : '') +
        '<em>' + rn(i) + '</em><svg class="vg-ring" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8"/></svg></button>';
    }).join('') : '<span class="vg-thumb empty" style="--k:0"><em>—</em><small>Awaiting recording</small></span>';
    return '<div class="vg-theatre-col"><div class="vg-theatre' + (live ? '' : ' dormant') + '" tabindex="0" role="region" aria-roledescription="carousel" aria-label="Live demo of ' + esc(p.short) + '">' +
      '<div class="vg-slides">' + inner + '</div><span class="vg-glint" aria-hidden="true"></span>' + corners +
      (live ? '<span class="vg-prog" aria-hidden="true"><i></i></span>' : '') + '<span class="vg-tag' + (live ? ' live' : '') + '"><i aria-hidden="true"></i>' + (live ? 'Live demo' : 'Awaiting recording') + '</span>' +
      (live ? '<span class="vg-count" aria-live="polite"></span><p class="vg-cap"></p>' : '') + '</div>' +
      '<div class="vg-reel-wrap">' + (live && slides.length > 1 ? '<button type="button" class="vg-arrow" data-d="-1" aria-label="Previous slide">‹</button>' : '') +
      '<div class="vg-reel" role="tablist" aria-label="Slides">' + reel + '</div>' +
      (live && slides.length > 1 ? '<button type="button" class="vg-arrow" data-d="1" aria-label="Next slide">›</button>' : '') + '</div></div>';
  }
  function capsuleHTML(p, slides) {
    var art;
    var desk = slides.filter(function (s) { return s.desk && !s.video; })[0], phones = slides.filter(function (s) { return !s.desk; }).map(function (s) { return s.video ? s.poster : s.src; }).filter(Boolean);
    var trio = false;
    if (desk) art = '<img src="' + esc(desk.src) + '" alt="" decoding="async">';
    else if (phones.length) {   // phone screens stay whole: three phones, the centre one in front, over a blur of the first
      trio = true;
      var sh = phones.filter(function (u, i) { return phones.indexOf(u) === i; }), q = [sh[1] || sh[0], sh[0], sh[2] || sh[1] || sh[0]];
      art = '<span class="vg-trio"><span class="vg-trio-bg" style="background-image:url(&quot;' + esc(sh[0]) + '&quot;)"></span>' +
        q.map(function (u, k) { return '<span class="vg-trio-ph ld-phone p' + k + '"><img src="' + esc(u) + '" alt="" decoding="async"></span>'; }).join('') + '</span>';
    }
    else art = '<span class="vg-plate">' + clockSvg('vg-pclock') + '<b>' + esc(p.glyph) + '</b></span>';
    var tl = p.timeline || [], built = tl.length ? esc(tl[0].date) + (tl.length > 1 ? ' → ' + esc(tl[tl.length - 1].date) : '') : '—';
    var layers = Object.keys(p.stack), techs = layers.reduce(function (n, k) { return n + p.stack[k].length; }, 0);
    var prog = p.progress != null ? p.progress : (p.status === 'Completed' ? 100 : null);
    var rows = [
      ['Status', '<span class="status-pill" data-s="' + esc(p.status) + '">' + esc(p.status) + '</span>' + (prog != null ? '<span class="vg-gauge" title="' + prog + '%"><i style="--w:' + prog + '%"></i></span>' : '')],
      ['Category', esc(CAT_LABEL[p.category])],
      ['Built', built],
      ['Next step', p.next ? esc(p.next.label) : 'None, the project is done'],
      ['Footprint', techs + ' technologies · ' + layers.length + ' layers']
    ];
    var tags = [];
    layers.forEach(function (k) { p.stack[k].slice(0, 2).forEach(function (t) { if (tags.length < 9) tags.push(t); }); });
    return '<aside class="vg-capsule"><div class="vg-art' + (trio ? ' trio' : '') + '">' + art + '<span class="vg-art-sheen" aria-hidden="true"></span></div>' +
      '<p class="vg-pitch">' + esc(p.pitch) + '</p>' +
      '<dl class="vg-ledger">' + rows.map(function (r, i) { return '<div style="--k:' + i + '"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>' +
      '<div class="vg-tags"><small>Core stack</small>' + tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="vg-acts"><button type="button" class="vg-act" data-go="architecture"><span>Trace the architecture</span><i aria-hidden="true">↓</i></button>' +
      '<button type="button" class="vg-act ghost" data-go="overview"><span>Read about it</span><i aria-hidden="true">↓</i></button></div></aside>';
  }
  function secHead(n, title, sub) {   // a numeral in a turning gear medallion, the title, a short line under it, and a rule that draws itself
    return '<header class="vg-sh"><span class="vg-medal" aria-hidden="true"><svg viewBox="0 0 100 100"><use href="#kc-mark-line"/></svg><em>' + n + '</em></span>' +
      '<span class="vg-sh-t"><h4>' + title + '</h4><small>' + sub + '</small></span><span class="vg-rule" aria-hidden="true"></span></header>';
  }
  function sideHTML(p) {
    var note = '';
    if (p.status === 'In Design') note += '<p class="ov-note">This project is in the design phase. The case file describes the planned system.</p>';
    if (p.source && p.source.updatePending) note += '<p class="ov-note">Source is archived as a .zip and maintained in another directory. This case file will be updated with the latest version.</p>';
    return '<aside class="vg-side"><h5 class="vg-side-h">At a glance</h5><div class="vg-tiles">' +
      (p.metrics || []).map(function (m, i) { return '<div class="vg-tile vg-spot" style="--k:' + i + '"><b data-count="' + esc(m.value) + '">' + esc(m.value) + '</b><small>' + esc(m.label) + '</small></div>'; }).join('') + '</div>' +
      '<div class="vg-side-arch"><span>' + miniDiagram(p, true) + '</span><p><b>' + p.flow.nodes.length + '</b> components<br><b>' + p.flow.edges.length + '</b> connections</p></div>' + note +
      '<div class="vg-source"><small>Source</small><code>' + esc(p.source.path) + '</code><button type="button" class="vg-copy" data-copy="' + esc(p.source.path) + '"><span>Copy path</span></button>' + (p.source.updatePending ? '<span class="archived-tag">◈ Archived .zip · update pending</span>' : '') + '</div></aside>';
  }
  function theatre(p, root, slides) {
    var th = $(root, '.vg-theatre'), els = $$(root, '.vg-slide'), thumbs = $$(root, '.vg-thumb[data-i]'), reel = $(root, '.vg-reel');
    var progEl = $(root, '.vg-prog i'), cap = $(root, '.vg-cap'), count = $(root, '.vg-count'), idx = -1, prog = 0, hover = false, alive = true, raf = 0, last = 0, HOLD = 5000;
    if (!slides.length) return { destroy: function () {}, play: function () {} };
    function hydrate(k) {
      var el = els[k]; if (!el) return;
      $$(el, 'img[data-src]').forEach(function (im) { im.src = im.dataset.src; im.removeAttribute('data-src'); });
      var bd = $(el, '.vg-backdrop[data-bg]'); if (bd) { bd.style.backgroundImage = 'url("' + bd.dataset.bg + '")'; bd.removeAttribute('data-bg'); }
    }
    function video() { var el = els[idx]; return el ? $(el, 'video') : null; }
    function go(k, user) {
      k = (k + slides.length) % slides.length; if (k === idx) return;
      var pv = video(); if (pv) pv.pause();
      if (idx >= 0) { els[idx].classList.remove('on'); els[idx].classList.add('off'); var o = els[idx]; setTimeout(function () { o.classList.remove('off'); }, 800); }
      idx = k; prog = 0; if (progEl) progEl.style.transform = 'scaleX(0)'; hydrate(k); hydrate((k + 1) % slides.length);
      els[k].classList.add('on');
      thumbs.forEach(function (t, i) { var on = i === k; t.classList.toggle('on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); t.style.setProperty('--p', 0); });
      var t = thumbs[k]; if (t && reel) { var l = t.offsetLeft - (reel.clientWidth - t.offsetWidth) / 2; reel.scrollTo({ left: Math.max(0, l), behavior: reduceMotion ? 'auto' : 'smooth' }); }
      var s = slides[k];
      th.classList.toggle('on-video', !!s.video);
      th.classList.toggle('on-phone', !s.desk);
      if (count)count.textContent = rn(k) + ' / ' + rn(slides.length - 1);
      if (cap) cap.innerHTML = '<b>' + esc(s.title) + '</b>' + (s.caption ? '<span>' + esc(s.caption) + '</span>' : '');
      if (!reduceMotion) { th.classList.remove('sweep'); void th.offsetWidth; th.classList.add('sweep'); }
      if (user && sound()) sound().tick(0.5);
      if (s.video && !reduceMotion) { var v = video(); if (v) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } }
    }
    function loop(now) {
      if (!alive) return;
      var dt = last ? Math.min(400, now - last) : 0; last = now;
      var s = slides[idx], v = video();
      var paused = hover || reduceMotion || document.hidden || slides.length < 2 || (s && s.video) || document.documentElement.classList.contains('calm');
      if (!paused) {
        prog += dt / HOLD;
        if (thumbs[idx]) thumbs[idx].style.setProperty('--p', Math.min(1, prog).toFixed(3));
        if (progEl) progEl.style.transform = 'scaleX(' + Math.min(1, prog).toFixed(3) + ')';
        if (prog >= 1) go(idx + 1);
      } else if (s && s.video && v && v.duration) {
        if (thumbs[idx]) thumbs[idx].style.setProperty('--p', (v.currentTime / v.duration).toFixed(3));
        if (progEl) progEl.style.transform = 'scaleX(' + (v.currentTime / v.duration).toFixed(3) + ')';
      }
      raf = requestAnimationFrame(loop);
    }
    th.addEventListener('pointerenter', function () { hover = true; });
    th.addEventListener('pointerleave', function () { hover = false; });
    th.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1, true); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1, true); }
    });
    thumbs.forEach(function (t) { t.addEventListener('click', function () { go(+t.dataset.i, true); }); });
    $$(root, '.vg-arrow').forEach(function (b) { b.addEventListener('click', function () { go(idx + +b.dataset.d, true); }); });
    $$(root, '.vg-open').forEach(function (b) { b.addEventListener('click', function () { lightbox(p.media.shots, +b.dataset.shot, b); }); });
    $$(root, 'video').forEach(function (v) { v.addEventListener('ended', function () { if (slides.length > 1) go(idx + 1); }); });
    var sx = null;   // swipe on touch
    th.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    th.addEventListener('touchend', function (e) { if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1), true); });
    go(0); raf = requestAnimationFrame(loop);
    return {
      destroy: function () { alive = false; cancelAnimationFrame(raf); $$(root, 'video').forEach(function (v) { v.pause(); }); },
      play: function () { if (slides[0] && slides[0].video) { go(0); var v = video(); if (v) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } } },
      go: go, index: function () { return idx; }
    };
  }
  function viewingGlass(p, root) {
    var slides = slideList(p);
    root.innerHTML = '<div class="vg-layout"><div class="vg-left"><section class="vg-stage" id="ds-media" data-sec="media">' + theatreHTML(p, slides) + '</section>' +
      '<div class="vg-main">' +
        '<section class="vg-sec" id="ds-overview" data-sec="overview">' + secHead('I', 'About this project', 'What it is, and why') + '<div class="vg-about"><div class="vg-note"><span class="vg-note-tag">Case note</span><p class="vg-lede">' + esc(p.overview) + '</p></div>' +
          '<h5 class="vg-sub">Key features</h5><ol class="vg-feats">' + p.features.map(function (f, i) { return '<li class="vg-spot" style="--k:' + i + '"><em aria-hidden="true">' + rn(i) + '</em><span>' + esc(f) + '</span></li>'; }).join('') + '</ol></div></section>' +
        '<section class="vg-sec" id="ds-architecture" data-sec="architecture">' + secHead('II', 'Architecture', 'How the parts talk') + '<div class="vg-body"></div></section>' +
        '<section class="vg-sec" id="ds-stack" data-sec="stack">' + secHead('III', 'Tech Stack', 'What it is built with') + '<div class="vg-body"></div></section>' +
        '<section class="vg-sec" id="ds-timeline" data-sec="timeline">' + secHead('IV', 'Timeline', 'How it came together') + '<div class="vg-body"></div></section>' +
      '</div></div><div class="vg-right">' + capsuleHTML(p, slides) + sideHTML(p) + '</div></div>';   // left: demo then the story; right: capsule then the sidebar
    renderArchitecture(p, $(root, '#ds-architecture .vg-body'));
    renderStack(p, $(root, '#ds-stack .vg-body'));
    renderTimeline(p, $(root, '#ds-timeline .vg-body'));
    // the capsule art leans toward the pointer
    var art = $(root, '.vg-art');
    if (art && !reduceMotion) {
      art.addEventListener('pointermove', function (e) { var r = art.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; art.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg'); art.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg'); art.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(1) + '%'); });
      art.addEventListener('pointerleave', function () { art.style.setProperty('--rx', '0deg'); art.style.setProperty('--ry', '0deg'); });
    }
    return theatre(p, root, slides);
  }
  function countUp(el) {   // "~110k" → counts the number, keeps the prefix and suffix
    var raw = el.dataset.count, m = /^([^\d]*)([\d.,]+)(.*)$/.exec(raw || '');
    if (!m || reduceMotion) return;
    var n = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length, t0 = performance.now(), D = 900;
    (function step(now) {
      var k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3), v = (n * e).toFixed(dec);
      if (m[2].indexOf(',') >= 0) v = Number(v).toLocaleString('en-US');
      el.textContent = m[1] + v + m[3];
      if (k < 1) requestAnimationFrame(step); else el.textContent = raw;
    })(t0);
  }

  window.Viz = {
    esc: esc,
    CAT_LABEL: CAT_LABEL,
    miniDiagram: miniDiagram,
    viewingGlass: viewingGlass, countUp: countUp,
    render: function (p, tab, el) {
      ({ overview: renderOverview, architecture: renderArchitecture, stack: renderStack, media: p.media ? renderMedia : renderEmptyDemo, timeline: renderTimeline }[tab] || renderOverview)(p, el);
    }
  };
})();
