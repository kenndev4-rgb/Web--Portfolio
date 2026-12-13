/* ════════════════════════════════════════════════════════════════════
   Kenneth Cueto · Portfolio (Still Water · Signal)
   Opening · navbar & signal gauge · the lake (lake.js) and the air over it
   (ambience.js) · the far shore · projects and their torn screenshots ·
   case-file modal · coverflow · badges · the transmission · read plainly ·
   cursor · what the page does when you leave, idle or hurry (signal.js) ·
   the page's memory (memory.js). The rooms live in rooms.js.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var PROJECTS = window.PROJECTS || [];
  var Viz = window.Viz, TH = window.Theme, SG = window.Signal, MEM = window.Memory || { note: function () {}, rung: function () { return 0; }, earned: function () { return false; }, on: function () {}, once: function () { return false; }, forget: function () {}, state: function () { return {}; }, cases: function () { return 0; } };
  var esc = Viz.esc;
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SVGNS = 'http://www.w3.org/2000/svg';
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ses(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function calm() { return root.classList.contains('calm'); }
  function rooms() { return window.Rooms || {}; }

  var counts = { all: PROJECTS.length };
  PROJECTS.forEach(function (p) { counts[p.category] = (counts[p.category] || 0) + 1; });

  /* ═════════ The opening: the signal comes in ═════════
     A caret alone. The name types itself, a wrong letter or two correcting, the first word
     stuttering, red and blue ghosts behind it; three rough corrections steady it; one wrong
     frame, and the dark lets go of the lake. */
  var opening = $('#opening');
  var playOpening = !!opening && !reduceMotion && !calm() && !ses('lt-opening');
  var openDelay = playOpening ? 4.6 : 0.15;
  (function openingInit() {
    if (!opening) return;
    if (!playOpening) { opening.remove(); return; }
    ses('lt-opening', '1');
    root.classList.add('opening-on'); opening.classList.add('play');
    var done = false, name = $('#opName'), sub = $('.op-sub', opening);
    function lift() {
      if (done) return; done = true;
      SG.wrong(opening, 'negative').then(function () {
        opening.classList.add('lift'); root.classList.remove('opening-on');
        setTimeout(function () { opening.remove(); }, 1200);
      });
      window.removeEventListener('keydown', skipKey); opening.removeEventListener('click', lift);
    }
    function skipKey(e) { if (['Enter', ' ', 'Escape'].indexOf(e.key) >= 0) { e.preventDefault(); lift(); } }
    setTimeout(function () { opening.addEventListener('click', lift); window.addEventListener('keydown', skipKey); }, 400);
    var L = SG.line(name, { u: 3 });
    L.type('Kenneth Cueto', { composeSecs: 0.55, speed: 1 / 16 })
      .then(function () { if (done) return; sub.classList.add('on'); L.uFixed = 4; return SG.sleep(0.35); })
      .then(function () {
        if (done) return;
        var steps = [3, 2, 0], chain = Promise.resolve();
        steps.forEach(function (u, k) { chain = chain.then(function () { L.uFixed = u; L.kick = 1 - k * 0.35; SG.slip(name, 24 - k * 8); return SG.sleep(0.28 + k * 0.08); }); });
        return chain;
      })
      .then(function () { if (!done) { L.setCaret(false); return SG.sleep(0.35); } })
      .then(lift);
    setTimeout(lift, 6200);
    setTimeout(function () { if (opening.parentNode) opening.remove(); root.classList.remove('opening-on'); }, 9000);   // never strand the page
  })();

  /* ═════════ Navbar: glass on scroll, tucks away going down, returns going up ═════════ */
  var navbar = $('#navbar'), progress = $('#navProgress'), toTop = $('#backToTop'), gauge = $('#depthGauge');
  var sections = $$('main section[id]'), navLinks = $$('.nav-link');
  var heroEl = $('#hero'), burger = $('#hamburger'), mobileNav = $('#mobileNav'), modal = $('#projectModal');
  var NAMES = { hero: 'Home', about: 'About', skills: 'Skills', projects: 'Projects', achievements: 'Credentials', contact: 'Contact' };
  var currentSection = '', lastY = window.scrollY, upRun = 0;
  window.__scrollVel = 0;
  window.__scenes = {};

  // the gauge: where you are, and how well the signal is holding (five bars)
  var sigEl = document.createElement('span'); sigEl.className = 'dg-signal'; sigEl.setAttribute('aria-hidden', 'true');
  sigEl.innerHTML = '<i></i><i></i><i></i><i></i><i></i><b>signal</b>';
  gauge.appendChild(sigEl);
  var gaugeDots = sections.map(function (s) {
    var b = document.createElement('a'); b.href = '#' + s.id; b.className = 'dg-dot'; b.dataset.id = s.id;
    b.innerHTML = '<i aria-hidden="true"></i><span>' + NAMES[s.id] + '</span>';
    gauge.appendChild(b); return b;
  });
  // nav words decode when you reach for them
  navLinks.concat($$('.word-link > span, .p-open, .as-go')).forEach(function (a) {
    if (a.children.length) return;
    var t = a.textContent; a.dataset.sgText = t;
    var host = a.closest('a, button') || a;
    host.addEventListener('mouseenter', function () { if (!calm()) SG.decode(a, { per: [12, 30] }); });
  });

  function onScroll() {
    var y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight, pct = h > 0 ? y / h : 0, dy = y - lastY;
    progress.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
    navbar.classList.toggle('scrolled', y > 30);
    window.__scrollVel = dy;
    if (dy > 4 && y > innerHeight * 0.6 && !navbar.classList.contains('menu-open')) { navbar.classList.add('tucked'); upRun = 0; }
    else if (dy < 0) { upRun -= dy; if (upRun > 60 || y < 80) navbar.classList.remove('tucked'); }
    lastY = y;
    toTop.classList.toggle('show', y > 700);
    gauge.classList.toggle('show', y > innerHeight * 0.5);
    var cur = 'hero';
    sections.forEach(function (s) { if (y >= s.offsetTop - innerHeight * 0.4) cur = s.id; });
    if (cur !== currentSection) {
      currentSection = cur;
      navLinks.forEach(function (a) { var on = a.getAttribute('href') === '#' + cur; a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      gaugeDots.forEach(function (d) { d.classList.toggle('on', d.dataset.id === cur); });
      document.body.dataset.section = cur;
      MEM.note('section', cur);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); });
  navbar.addEventListener('focusin', function () { navbar.classList.remove('tucked'); });
  document.addEventListener('mousemove', function (e) { if (e.clientY < 70) navbar.classList.remove('tucked'); }, { passive: true });
  // how long you stay with About and Contact (only ever kept in your own browser)
  setInterval(function () { if (!document.hidden && (currentSection === 'about' || currentSection === 'contact')) MEM.note('dwell', currentSection); }, 1000);

  function setMenu(open) {
    burger.classList.toggle('open', open); mobileNav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open); document.body.style.overflow = open ? 'hidden' : '';
    navbar.classList.toggle('menu-open', open); navbar.classList.remove('tucked');
  }
  burger.addEventListener('click', function () { setMenu(!mobileNav.classList.contains('open')); });
  $$('a', mobileNav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  $$('.mn-hour, .mn-flash').forEach(function (b) { b.addEventListener('click', function () { setTimeout(function () { setMenu(false); }, 250); }); });

  /* ═════════ Reduce flashing ═════════ */
  function paintFlash() {
    var on = false; try { on = localStorage.getItem('lt-gentle') === '1'; } catch (e) {}
    $$('.flash-toggle').forEach(function (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    root.classList.toggle('gentle', on || reduceMotion);
  }
  $$('.flash-toggle').forEach(function (b) {
    b.addEventListener('click', function () {
      var on = false; try { on = localStorage.getItem('lt-gentle') === '1'; localStorage.setItem('lt-gentle', on ? '0' : '1'); } catch (e) {}
      paintFlash();
    });
  });
  paintFlash();

  /* ═════════ The hour ═════════ */
  if (TH) {
    MEM.note('hour', TH.get());
    TH.on(function (h) { MEM.note('hour', h); });
  }

  /* ═════════ Landing: the lake ═════════ */
  var lake = null, air = null;
  (function heroInit() {
    // the name comes in as junk that locks into place, word by word; touching it shakes it loose again
    var title = $('#heroTitle'), words = $$('.w', title);
    words.forEach(function (w) { w.dataset.sgText = w.textContent; w.style.visibility = 'hidden'; });
    setTimeout(function () {
      words.forEach(function (w, k) { setTimeout(function () { w.style.visibility = ''; SG.decode(w, { per: [45, 95], label: false }); }, k * 380); });
    }, openDelay * 1000 + 150);
    var titleT = 0;
    title.addEventListener('mouseenter', function () {
      if (calm() || performance.now() - titleT < 1500) return; titleT = performance.now();
      SG.tear(title, 0.35, 140);
      words.forEach(function (w, k) { setTimeout(function () { SG.decode(w, { per: [10, 26], label: false }); }, k * 120); });
    });

    // the roles: each one typed (at whatever signal the page has), held, then cleared the way the signal allows
    var el = $('#typed'), roles = ['Software Developer', 'Applied AI Developer', 'AI Automation Builder', 'Local-first App Developer', 'Open to work'], ri = 0;
    var RL = SG.line(el, { u: 0 });
    if (reduceMotion) RL.set(roles[0]);
    else setTimeout(function cycle() {
      RL.type(roles[ri], { speed: 1 / 22, composeSecs: 0.5, slur: false })
        .then(function () { return SG.sleep(2.4); })
        .then(function () { return RL.clear(ri % 2 ? 'backspace' : 'select'); })
        .then(function () { ri = (ri + 1) % roles.length; cycle(); });
    }, openDelay * 1000 + 1100);

    // Languages: Python, JavaScript, TypeScript, Dart, C++, C#, SQL
    var stats = [[counts.all, 'Projects'], [7, 'Languages'], [5, 'Certificates']];
    $('#heroStats').innerHTML = stats.map(function (s) { return '<li><b data-to="' + s[0] + '">' + (reduceMotion ? s[0] : 0) + '</b><span>' + s[1] + '</span></li>'; }).join('');
    setTimeout(function () {
      $$('[data-to]', heroEl).forEach(function (b) {
        var to = +b.dataset.to, t0 = performance.now();
        if (reduceMotion) { b.textContent = to; return; }
        (function tick(now) {   // the counter rolls through junk on its way up
          var p = clamp((now - t0) / 1200, 0, 1);
          b.textContent = p < 1 && Math.random() < 0.25 && !SG.gentle() ? SG.JUNK.charAt(Math.floor(Math.random() * SG.JUNK.length)) : Math.round(to * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(tick); else b.textContent = to;
        })(t0);
      });
    }, openDelay * 1000 + 900);

    // the status panel: Manila time, the hour here (click to change it), what I'm building now
    (function status() {
      var tEl = $('#hsTime'), note = $('#hsNote'), hourBtn = $('#hsHour'), hourText = $('#hsHourText'), build = $('#hsBuild'), fmt = null;
      try { fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }); } catch (e) {}
      function tick() {
        if (!fmt || !tEl) return;
        var o = {}; fmt.formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
        var h = +o.hour % 24;
        tEl.textContent = (h < 10 ? '0' : '') + h + ':' + o.minute + ':' + o.second;
        note.textContent = h >= 8 && h < 22 ? 'awake · replies today' : 'night · replies tomorrow';
      }
      tick(); setInterval(tick, 1000);
      function paintHour() { if (hourText && TH) hourText.textContent = TH.LABEL[TH.get()] + (TH.isManual() ? '' : ' · your clock'); }
      paintHour(); if (TH) TH.on(paintHour);
      if (hourBtn && TH) hourBtn.addEventListener('click', function () { TH.toggle(); });
      if (build) build.addEventListener('click', function () { openModal('aletheia', 'overview', build); });
    })();

    // the stone count, typed where the stone landed
    var tally = $('#lakeTally'), tallyT = null, total = 0;
    function count(n) {
      total++;
      var TL = SG.line(tally, { u: n >= 4 ? 0 : 2 });
      TL.uFixed = n >= 4 ? 0 : 2;
      tally.classList.add('on');
      TL.type('skips: ' + n + '   throws: ' + total, { compose: false, speed: 1 / 40, caret: false, slur: false });
      clearTimeout(tallyT); tallyT = setTimeout(function () { TL.clear('select').then(function () { tally.classList.remove('on'); }); }, 3200);
    }

    var lakeCanvas = $('#lake'), airCanvas = $('#air');
    if (window.Lake && lakeCanvas) {
      lake = window.Lake.init(lakeCanvas, { onSkip: function (n) { MEM.note('stone', n); count(n); } });
      window.__scenes.lake = lake;
    }
    if (window.Ambience && airCanvas) { air = window.Ambience.init(heroEl, airCanvas); window.__scenes.air = air; }

    function waterAt(e) {
      var r = lakeCanvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height };
    }
    function interactive(t) { return t.closest && t.closest('a, button, input, textarea, .hero-copy h1, .hero-copy p'); }
    var lastRip = 0, lastPt = null;
    heroEl.addEventListener('pointermove', function (e) {
      if (!lake || calm() || e.pointerType !== 'mouse') return;
      var now = performance.now(), w = waterAt(e);
      if (w.y > lake.horizon) return;
      if (now - lastRip < 140) return;
      if (lastPt && Math.hypot(e.clientX - lastPt[0], e.clientY - lastPt[1]) < 26) return;
      lastRip = now; lastPt = [e.clientX, e.clientY];
      lake.ripple(w.x, w.y, 0.32);
    }, { passive: true });
    heroEl.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || interactive(e.target)) return;
      var w = waterAt(e);
      if (lake && w.y < lake.horizon) { lake.skip(w.x, w.y); if (air) air.scatter(e.clientX, e.clientY, false); }
      else { if (air) air.scatter(e.clientX, e.clientY, true); if (lake) lake.burst(0.35, 90); }
    });

    // the tips line: how to touch this page, one line at a time, typed and cleared
    var tipsEl = $('#heroTipsText'), tips = ['Click the water to skip a stone', 'Touch the sky and it tears', 'The hour changes the light. Try it, up top', 'Every project opens into a case file', 'Stay still long enough and the signal slips', 'Scroll to surface'], ti = 0;
    if (MEM.rung() >= 1 && MEM.once('lt-cameback')) { tips = ['You came back.'].concat(tips); }
    var TT = SG.line(tipsEl, { u: 0 }); TT.set(tips[0]);
    if (!reduceMotion) setInterval(function () {
      if (document.hidden || window.scrollY > innerHeight) return;
      ti = (ti + 1) % tips.length; if (tips[ti] === 'You came back.') ti = (ti + 1) % tips.length;
      TT.clear('backspace').then(function () { return TT.type(tips[ti], { compose: false, speed: 1 / 34, caret: false, slur: false }); });
    }, 8000);

    // run only while the lake is on screen; count a long stay by the water
    var inView = true, idle = 0;
    function run(on) {
      inView = on;
      var go = on && !document.hidden && !calm();
      if (lake) { if (go) lake.start(); else { lake.stop(); lake.redraw(); } }
      if (air) { if (go) air.start(); else air.stop(); }
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { run(e.isIntersecting); }); }, { threshold: 0.05 }).observe(heroEl);
    else run(true);
    document.addEventListener('visibilitychange', function () { run(inView); });
    root.addEventListener('calmchange', function () { run(inView); });
    setInterval(function () { if (inView && !document.hidden) { idle++; if (idle % 5 === 0) MEM.note('idle', idle); } }, 1000);
    window.addEventListener('scroll', function () { if (window.scrollY > innerHeight * 0.5) idle = 0; }, { passive: true });
    // the lake's own hiccups: rare and small when the signal is good, closer and harder when it isn't
    SG.hiccups(function (n) {
      if (!lake || !inView || calm()) return;
      lake.burst(0.12 + SG.u * 0.12 + (n ? 0.1 : 0), 60 + SG.u * 20);
    }, 1.6);

    // while the name comes in, warm the case files' first images in the background
    var warm = function () {
      PROJECTS.forEach(function (p) {
        if (!p.media) return;
        var urls = [];
        if (p.media.video && p.media.video.poster) urls.push(p.media.video.poster);
        (p.media.shots || []).slice(0, 2).forEach(function (s) { urls.push(s.src); });
        urls.forEach(function (u) { var im = new Image(); im.decoding = 'async'; im.src = u; });
      });
    };
    if (window.requestIdleCallback) requestIdleCallback(warm, { timeout: 3000 }); else setTimeout(warm, 1500);
  })();

  /* ═════════ Marquee: small drops between the words; it drifts faster while you scroll ═════════ */
  (function marquee() {
    var words = ['Web & Mobile Apps', 'AI Automation', 'LLM Workflows', 'Flask APIs', 'React & TypeScript', 'Flutter Apps', 'Local LLMs', 'Computer Vision', 'Encrypted Sync', 'Three.js', 'IoT & ESP32', 'Game Systems', 'Data Analytics'];
    var drop = '<svg viewBox="0 0 64 64"><use href="#lt-drop"/></svg>';
    var html = words.map(function (w) { return '<span class="marquee-item">' + w + drop + '</span>'; }).join('');
    var track = $('#marqueeTrack'); track.innerHTML = html + html;
    if (reduceMotion || !track.getAnimations) return;
    var rate = 1;
    (function loop() {
      var a = track.getAnimations()[0];
      if (a) { var want = 1 + Math.min(3, Math.abs(window.__scrollVel || 0) * 0.06); rate += (want - rate) * 0.08; a.playbackRate = rate; }
      window.__scrollVel = (window.__scrollVel || 0) * 0.9;
      requestAnimationFrame(loop);
    })();
  })();

  /* ═════════ About: the far shore. Touch the water and it rings ═════════ */
  var shoreArt = $('#shoreArt');
  if (shoreArt) {
    var ripG = $('#shoreRipples');
    shoreArt.addEventListener('pointerdown', function (e) {
      var pt = shoreArt.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      var p = pt.matrixTransform(shoreArt.getScreenCTM().inverse());
      if (p.y < 168) { SG.tear(shoreArt, 0.3, 120); return; }   // the sky tears; the water rings
      if (reduceMotion) return;
      [0, 160, 320].forEach(function (d, k) {
        setTimeout(function () {
          var el = document.createElementNS(SVGNS, 'ellipse');
          el.setAttribute('cx', p.x); el.setAttribute('cy', p.y); el.setAttribute('rx', 2); el.setAttribute('ry', 0.7);
          ripG.appendChild(el);
          el.animate([{ rx: 2, ry: 0.7, opacity: 0.9 }, { rx: 70 - k * 14, ry: 16 - k * 3, opacity: 0 }], { duration: 1500, easing: 'cubic-bezier(.2,.6,.3,1)' }).onfinish = function () { el.remove(); };
        }, d);
      });
    });
  }

  /* ═════════ Projects: the three journals live in journals.js ═════════ */
  var byId = {};
  PROJECTS.forEach(function (p) { byId[p.id] = p; });

  /* ═════════ Scroll: things move with you, not once ═════════
     Every block rises into place in step with the scroll, each at its own rate; section titles
     slide in and unclip; and all of it runs backwards when you scroll back up. The positions are
     measured untransformed, so the motion never feeds back into itself. */
  var tracked = $$('[data-animate]'), spots = [], ticking = false;
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function measure() {
    tracked = $$('[data-animate]');
    tracked.forEach(function (el, i) { if (!el.style.getPropertyValue('--rate')) el.style.setProperty('--rate', [0.8, 1.05, 1.3][i % 3]); el.style.translate = 'none'; el.style.scale = 'none'; });
    var sy = window.scrollY;
    spots = tracked.map(function (el) { var r = el.getBoundingClientRect(); return { el: el, top: r.top + sy, h: r.height, p: -1, x: -1, filled: false }; });
    tracked.forEach(function (el) { el.style.translate = ''; el.style.scale = ''; });
    update();
  }
  function update() {
    ticking = false;
    if (reduceMotion) return;
    var vh = window.innerHeight, sy = window.scrollY;
    for (var i = 0; i < spots.length; i++) {
      var s = spots[i], top = s.top - sy, bottom = top + s.h;
      var p = clamp01((vh - top) / (vh * 0.6)), x = clamp01((vh * 0.2 - bottom) / (vh * 0.45));
      p = Math.round(p * 1000) / 1000; x = Math.round(x * 1000) / 1000;
      if (p !== s.p) { s.el.style.setProperty('--p', p); s.p = p; }
      if (x !== s.x) { s.el.style.setProperty('--x', x); s.x = x; }
      if (!s.filled && p > 0.5) { s.filled = true; $$('.progress-fill[data-w]', s.el).forEach(function (f) { f.style.width = f.dataset.w + '%'; }); }
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  var remeasureT = 0;
  function remeasure() { clearTimeout(remeasureT); remeasureT = setTimeout(measure, 120); }
  window.addEventListener('resize', remeasure);
  window.addEventListener('load', measure);
  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(document.body);
  measure();
  if (reduceMotion) $$('.progress-fill[data-w]').forEach(function (f) { f.style.width = f.dataset.w + '%'; });
  window.__scroll = { measure: measure };
  var footer = $('#footer');
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) footer.classList.add('drawn'); }); }, { threshold: 0.3 }).observe(footer);
  else footer.classList.add('drawn');

  /* ═════════ A jump: rings where you touched, while the page glides there ═════════ */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || reduceMotion || calm()) return;
    var id = a.getAttribute('href'); if (!id || id.length < 2) return;
    var t; try { t = document.querySelector(id); } catch (err) { return; } if (!t) return;
    var r = a.getBoundingClientRect(), x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
    var fx = document.createElement('div');
    fx.className = 'jump-fx ' + (t.getBoundingClientRect().top > 0 ? 'down' : 'up'); fx.setAttribute('aria-hidden', 'true');
    var pos = 'left:' + x + 'px;top:' + y + 'px';
    fx.innerHTML = '<i class="jr" style="' + pos + '"></i><i class="jr" style="' + pos + '"></i><i class="jr" style="' + pos + '"></i>';
    document.body.appendChild(fx);
    setTimeout(function () { fx.remove(); }, 1500);
  }, true);

  /* ═════════ Case-file modal (a store page: live demo on top, details below) ═════════ */
  var modalBox = $('.modal', modal), body = $('#modalBody'), content = $('#vgContent'), bar = $('#vgBar'), barFill = $('#drFill'), lastFocus = null, current = null, spyLock = 0, glass = null;
  var TABS = ['media', 'overview', 'architecture', 'stack', 'timeline'], curTab = 'media', ind = $('#vgInd');
  function placeInd() {   // a line of light under the active section
    var a = $('.mtab.active', bar); if (!a || !ind) return;
    ind.style.width = a.offsetWidth - 20 + 'px'; ind.style.transform = 'translateX(' + (a.offsetLeft + 10) + 'px)';
  }
  function markTab(tab) {
    $$('.mtab', modal).forEach(function (t) { var on = t.dataset.tab === tab; t.classList.toggle('active', on); t.setAttribute('aria-current', on ? 'true' : 'false'); });
    var a = $('.mtab.active', bar), links = $('.vg-bar-links', bar);
    if (a && links && links.scrollWidth > links.clientWidth) links.scrollTo({ left: a.offsetLeft - 20, behavior: 'auto' });
    placeInd();
    curTab = tab;
  }
  function stepTab(d) { var k = TABS.indexOf(curTab) + d; if (k >= 0 && k < TABS.length) setTab(TABS[k]); }
  function secTop(sec) { var y = 0, el = sec; while (el && el !== body) { y += el.offsetTop; el = el.offsetParent; } return y; }
  function setTab(tab, instant) {
    var sec = $('#ds-' + tab, body); if (!sec) return;
    spyLock = performance.now() + (instant ? 120 : 900);
    var y = tab === 'media' ? 0 : secTop(sec) - bar.offsetHeight - 8;
    body.scrollTo({ top: Math.max(0, y), behavior: instant || reduceMotion ? 'auto' : 'smooth' });
    markTab(tab); reveal();
  }
  function reveal() {
    var top = body.scrollTop, hgt = body.clientHeight;
    $$('.vg-sec, .vg-side', body).forEach(function (sec) {
      if (sec.classList.contains('seen') || secTop(sec) > top + hgt * 0.92) return;
      sec.classList.add('seen');
      var rf = $('.rf', sec); if (rf) setTimeout(function () { rf.style.strokeDashoffset = rf.dataset.off; }, 200);
      $$('[data-count]', sec).forEach(function (b, i) { setTimeout(function () { Viz.countUp(b); }, i * 90); });
    });
  }
  function spy() {
    var max = body.scrollHeight - body.clientHeight, top = body.scrollTop, head = $('.vg-head', body);
    var pct = max > 0 ? Math.min(100, top / max * 100) : 100;
    if (barFill) barFill.style.width = pct.toFixed(1) + '%';
    bar.classList.toggle('stuck', top > head.offsetHeight - 4);
    reveal();
    if (performance.now() < spyLock) return;
    var secs = $$('[data-sec]', body), curSec = secs[0];
    secs.forEach(function (sec) { if (secTop(sec) - top <= body.clientHeight * 0.34) curSec = sec; });
    if (max - top < 4) curSec = secs[secs.length - 1];
    if (curSec) markTab(curSec.dataset.sec);
  }
  var spyRaf = 0;
  body.addEventListener('scroll', function () { if (!spyRaf) spyRaf = requestAnimationFrame(function () { spyRaf = 0; spy(); }); }, { passive: true });
  content.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-go]'); if (b) setTab(b.dataset.go);
    var c = e.target.closest && e.target.closest('.vg-copy');
    if (c) {   // copy the source path
      var done = function () { c.classList.add('done'); c.firstChild.textContent = 'Copied'; setTimeout(function () { c.classList.remove('done'); c.firstChild.textContent = 'Copy path'; }, 1600); };
      var legacy = function () {
        var ta = document.createElement('textarea'); ta.value = c.dataset.copy; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (er) {} ta.remove(); done();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c.dataset.copy).then(done, legacy); else legacy();
    }
  });
  content.addEventListener('pointermove', function (e) {   // a soft light follows the cursor inside tiles
    var t = e.target.closest && e.target.closest('.vg-spot'); if (!t) return;
    var r = t.getBoundingClientRect(); t.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px'); t.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
  });
  function openModal(id, tab, originEl, opts) {
    current = PROJECTS.filter(function (p) { return p.id === id; })[0];
    if (!current) return false;
    MEM.note('case', id);
    lastFocus = document.activeElement;
    if (glass) { glass.destroy(); glass = null; }
    $('#modalGlyph').textContent = current.glyph; $('#vgBarGlyph').textContent = current.glyph;
    $('#modalCategory').textContent = Viz.CAT_LABEL[current.category];
    var st = $('#modalStatus'); st.textContent = current.status; st.dataset.s = current.status;
    var nx = $('#modalNext'); nx.hidden = !current.next; nx.textContent = current.next ? current.next.label : ''; nx.title = current.next ? (current.next.detail || '') : '';
    var mt = $('#modalTitle'); mt.dataset.sgText = current.title; mt.removeAttribute('aria-label'); mt.textContent = current.title; $('#vgBarTitle').textContent = current.short;
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    glass = Viz.viewingGlass(current, content); body.scrollTop = 0; bar.classList.remove('stuck'); markTab('media');
    setTimeout(placeInd, 80); setTimeout(placeInd, 700);
    requestAnimationFrame(function () { if (tab && tab !== 'media' && tab !== 'overview') setTab(tab, true); spy(); });
    topSince = performance.now(); upAcc = 0; modal.style.setProperty('--pull', 0);
    if (!reduceMotion && modalBox.animate && !(opts && opts.quiet)) {   // a sheet of paper, unfolding toward you
      var dy = 0;
      if (originEl && originEl.getBoundingClientRect) {
        var r = originEl.getBoundingClientRect(), m = modalBox.getBoundingClientRect();
        dy = clamp(((r.top + r.height / 2) - (m.top + m.height / 2)) * 0.15, -60, 60);
      }
      modalBox.animate([
        { transform: 'perspective(2200px) translateY(' + (dy - 40).toFixed(0) + 'px) rotateX(-80deg) scale(.88)', opacity: 0 },
        { transform: 'perspective(2200px) translateY(' + (dy * 0.3).toFixed(0) + 'px) rotateX(8deg) scale(.99)', opacity: 1, offset: 0.6 },
        { transform: 'none', opacity: 1 }
      ], { duration: 760, easing: 'cubic-bezier(.22,.61,.36,1)' });
    }
    setTimeout(function () { $('#modalClose').focus(); }, 60);
    return true;
  }
  function closeModal() {
    if (!modal.classList.contains('open')) return;
    var folded = !!(window.Journals && window.Journals.fold && window.Journals.fold());   // the sheet folds back into its journal
    if (!folded && !reduceMotion && modalBox.animate) modalBox.animate([{ transform: 'none', opacity: 1 }, { transform: 'perspective(2200px) translateY(-20px) rotateX(-60deg) scale(.94)', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.5,0,.75,0)' });
    modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true');
    if (glass) { glass.destroy(); glass = null; }
    $$('video', modal).forEach(function (v) { v.pause(); });
    document.body.style.overflow = (window.Journals && window.Journals.reading && window.Journals.reading()) ? 'hidden' : '';
    setTimeout(function () { if (!modal.classList.contains('open')) content.innerHTML = ''; }, 320);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  $$('.mtab', modal).forEach(function (t) { t.addEventListener('click', function () { setTab(t.dataset.tab); }); });
  bar.addEventListener('keydown', function (e) {
    var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    var tabs = $$('.mtab', modal), i = tabs.indexOf(document.activeElement); if (i < 0) return;
    e.preventDefault(); var n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); setTab(n.dataset.tab);
  });
  $('#modalClose').addEventListener('click', closeModal);
  /* scroll up past the top of the sheet and it folds itself away */
  var topSince = 0, upAcc = 0, upT = 0, ty0 = -1;
  function pull(v) { modal.style.setProperty('--pull', clamp(v, 0, 1).toFixed(3)); }
  body.addEventListener('scroll', function () { if (body.scrollTop <= 0) { if (!topSince) topSince = performance.now(); } else { topSince = 0; upAcc = 0; pull(0); } }, { passive: true });
  body.addEventListener('wheel', function (e) {
    if (!modal.classList.contains('open') || body.scrollTop > 0 || e.deltaY >= 0) { upAcc = 0; pull(0); return; }
    var now = performance.now(); if (!topSince) topSince = now;
    if (now - topSince < 450) return;
    upAcc += -e.deltaY * (e.deltaMode === 1 ? 32 : 1); pull(upAcc / 240);
    clearTimeout(upT); upT = setTimeout(function () { upAcc = 0; pull(0); }, 420);
    if (upAcc > 240) { upAcc = 0; pull(0); closeModal(); }
  }, { passive: true });
  body.addEventListener('touchstart', function (e) { ty0 = body.scrollTop <= 0 && e.touches.length === 1 ? e.touches[0].clientY : -1; }, { passive: true });
  body.addEventListener('touchmove', function (e) { if (ty0 < 0) return; var d = e.touches[0].clientY - ty0; pull(d / 130); }, { passive: true });
  body.addEventListener('touchend', function (e) { if (ty0 < 0) return; var d = e.changedTouches[0].clientY - ty0; ty0 = -1; pull(0); if (d > 130 && body.scrollTop <= 0) closeModal(); });
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  window.addEventListener('resize', function () { if (modal.classList.contains('open')) placeInd(); });
  document.addEventListener('keydown', function (e) {
    if (!modal.classList.contains('open')) return;
    if (e.key === 'Escape') { closeModal(); return; }
    if ((e.key === ']' || e.key === '[') && !(e.target.closest && e.target.closest('input, textarea'))) { e.preventDefault(); stepTab(e.key === ']' ? 1 : -1); return; }
    if (e.key === 'Tab') {
      var f = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ═════════ Certificates: the porch light in porch.js ═════════ */

  /* ═════════ My Badges: Credly badges served from this site (credly.js) ═════════ */
  (function badges() {
    var B = window.BADGES || [], opener = $('#badgesOpen');
    if (!opener) return;
    if (!B.length) { opener.hidden = true; return; }
    var ov = $('#badgeOverlay'), box = $('.badge-modal', ov), grid = $('#badgeGrid'), detail = $('#badgeDetail'), bodyEl = $('#badgeBody');
    var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var built = false, filter = 'all', cur = -1, lastF = null;
    function group(b) { return /IBM/.test(b.issuer) ? 'IBM' : /Google/.test(b.name) ? 'Google' : b.issuer; }
    function when(d) { var p = (d || '').split('-'); return p.length > 1 ? MON[+p[1] - 1] + ' ' + p[0] : d; }
    function shown() { return B.map(function (b, i) { return i; }).filter(function (i) { return filter === 'all' || group(B[i]) === filter; }); }
    var bc = $('#badgesCount'); if (bc) bc.textContent = B.length;
    var bs = $('#badgeStack'); if (bs) bs.innerHTML = B.slice(0, 6).map(function (b) { return '<img src="' + esc(b.img) + '" alt="" loading="lazy">'; }).join('');
    function build() {
      built = true;
      var groups = ['all'].concat(B.map(group).filter(function (g, i, a) { return a.indexOf(g) === i; }));
      $('#badgeFilters').innerHTML = groups.map(function (g) {
        var n = g === 'all' ? B.length : B.filter(function (b) { return group(b) === g; }).length;
        return '<button role="tab" data-g="' + esc(g) + '" aria-selected="' + (g === 'all') + '" class="' + (g === 'all' ? 'on' : '') + '">' + (g === 'all' ? 'All' : esc(g)) + ' <small>' + n + '</small></button>';
      }).join('');
      grid.innerHTML = B.map(function (b, i) {
        return '<button class="bm-tile" data-i="' + i + '" style="--d:' + (i * 0.035).toFixed(3) + 's">' +
          '<span class="bm-img"><img src="' + esc(b.img) + '" alt="" loading="lazy"></span>' +
          '<b>' + esc(b.name) + '</b><small>' + esc(group(b)) + ' · ' + when(b.date) + '</small></button>';
      }).join('');
      $$('#badgeFilters button').forEach(function (btn) {
        btn.addEventListener('click', function () {
          filter = btn.dataset.g;
          $$('#badgeFilters button').forEach(function (x) { var on = x === btn; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
          $$('.bm-tile', grid).forEach(function (t) { t.hidden = !(filter === 'all' || group(B[+t.dataset.i]) === filter); });
          if (cur >= 0) showGrid();
        });
      });
      grid.addEventListener('click', function (e) { var t = e.target.closest('.bm-tile'); if (t) showDetail(+t.dataset.i, t); });
    }
    function showDetail(i, fromTile) {
      var b = B[i], list = shown(), pos = list.indexOf(i);
      cur = i;
      detail.innerHTML =
        '<div class="bm-art"><img src="' + esc(b.img) + '" alt="' + esc(b.name) + ' badge"></div>' +
        '<div class="bm-info">' +
          '<button class="bm-back" data-act="back">← All badges</button>' +
          '<h3>' + esc(b.name) + '</h3>' +
          '<div class="bm-meta"><span>Issued by <b>' + esc(b.issuer) + '</b></span><span>Earned <b>' + when(b.date) + '</b></span></div>' +
          (b.description ? '<p>' + esc(b.description) + '</p>' : '') +
          (b.skills.length ? '<h4 class="ov-h">Skills</h4><div class="chips">' + b.skills.map(function (s) { return '<span class="chip">' + esc(s) + '</span>'; }).join('') + '</div>' : '') +
          '<div class="bm-nav"><button class="btn btn-ghost btn-small" data-act="prev"' + (pos <= 0 ? ' disabled' : '') + '>← Previous</button>' +
          '<span class="bm-pos">' + (pos + 1) + ' / ' + list.length + '</span>' +
          '<button class="btn btn-ghost btn-small" data-act="next"' + (pos >= list.length - 1 ? ' disabled' : '') + '>Next →</button></div>' +
        '</div>';
      grid.hidden = true; detail.hidden = false; bodyEl.scrollTop = 0;
      var art = $('.bm-art img', detail), src = fromTile && $('img', fromTile);
      if (src && art.animate && !reduceMotion) {
        var a = src.getBoundingClientRect(), z = art.getBoundingClientRect();
        if (z.width) art.animate([{ transform: 'translate(' + (a.left - z.left) + 'px,' + (a.top - z.top) + 'px) scale(' + (a.width / z.width) + ')', transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
      $('[data-act="back"]', detail).focus({ preventScroll: true });
    }
    function showGrid() {
      var was = cur; cur = -1; detail.hidden = true; grid.hidden = false;
      var t = $('.bm-tile[data-i="' + was + '"]', grid); if (t && !t.hidden) t.focus({ preventScroll: true });
    }
    function step(d) { if (cur < 0) return; var list = shown(), p = list.indexOf(cur) + d; if (p >= 0 && p < list.length) showDetail(list[p]); }
    detail.addEventListener('click', function (e) {
      var a = e.target.closest('[data-act]'); if (!a) return;
      if (a.dataset.act === 'back') showGrid(); else step(a.dataset.act === 'next' ? 1 : -1);
    });
    function open() {
      if (!built) build();
      MEM.note('open', 'badges');
      lastF = document.activeElement;
      ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false');
      document.body.classList.add('badges-open'); document.body.style.overflow = 'hidden';
      if (cur >= 0) showGrid();
      $('#badgeSub').textContent = B.length + ' badges earned · select one to see what it covers';
      setTimeout(function () { $('#badgeClose').focus({ preventScroll: true }); }, 60);
    }
    function close() {
      ov.classList.remove('open'); ov.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('badges-open'); document.body.style.overflow = '';
      if (lastF) lastF.focus({ preventScroll: true });
    }
    opener.addEventListener('click', open);
    $('#badgeClose').addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.addEventListener('keydown', function (e) {
      if (!ov.classList.contains('open')) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (cur >= 0 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); return; }
      if (e.key === 'Tab') {
        var f = $$('button:not([disabled]), [href]', box).filter(function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  })();

  /* ═════════ Contact form (Web3Forms). On send, the message comes apart as it is carried away ═════════ */
  (function form() {
    var f = $('#contactForm'), status = $('#formStatus'), lane = $('#txLane'), ta = $('#f-msg'), busy = false;
    function set(msg, cls) { status.textContent = msg; status.className = 'form-status ' + (cls || ''); if (msg && !calm()) SG.decode(status, { per: [10, 24] }); }
    function transmit(msg, labels) {
      // the words of the letter, laid over the textarea, let go one by one
      var ghost = document.createElement('div'); ghost.className = 'tx-ghost'; ghost.setAttribute('aria-hidden', 'true');
      var r = ta.getBoundingClientRect(), lr = f.getBoundingClientRect();
      ghost.style.left = (r.left - lr.left) + 'px'; ghost.style.top = (r.top - lr.top) + 'px'; ghost.style.width = r.width + 'px';
      f.appendChild(ghost); f.classList.add('sending');
      var L = SG.line(ghost, { u: 3 }); L.set(msg.length > 260 ? msg.slice(0, 257) + '…' : msg);
      SG.tear(ghost, 0.5, 160);
      return Promise.all([
        SG.sleep(0.25).then(function () { return L.clear('dissolve'); }),
        SG.buffer(lane, { labels: labels, ms: 900 })
      ]).then(function () { ghost.remove(); f.classList.remove('sending'); });
    }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      var name = f.name.value.trim(), email = f.email.value.trim(), msg = f.message.value.trim();
      if (!name || !email || !msg) return set('Please fill in every field.', 'err');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return set('Please enter a valid email address.', 'err');
      var btn = $('button[type=submit]', f); btn.disabled = true; busy = true;
      try { document.dispatchEvent(new CustomEvent('portfolio:send', { detail: { name: name, msg: msg } })); } catch (er) {}   // the crane folds the note and carries it off
      if (f.access_key.value === 'YOUR_WEB3FORMS_ACCESS_KEY') {   // no form service yet: hand the letter to the visitor's mail app
        set('Transmitting…');
        var href = 'mailto:kenn.dev4@gmail.com?subject=' + encodeURIComponent('Portfolio message from ' + name) + '&body=' + encodeURIComponent(msg + '\n\n— ' + name + ' (' + email + ')');
        transmit(msg, ['transmitting', 'handing it to your mail app']).then(function () {
          var a = document.createElement('a'); a.href = href; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove();
          set('Your mail app is opening with the letter ready to send.', 'ok'); f.reset(); btn.disabled = false; busy = false;
        });
        return;
      }
      set('Transmitting…');
      var sent = fetch('https://api.web3forms.com/submit', { method: 'POST', body: new FormData(f) }).then(function (r) { return r.json(); });
      transmit(msg, ['transmitting', 'signal weak… retrying']).then(function () { return sent; })
        .then(function (d) {
          if (d.success) { set('Received. Thank you, I\'ll write back soon.', 'ok'); f.reset(); }
          else set(d.message || 'Something went wrong. Please try again.', 'err');
        })
        .catch(function () { set('Signal lost. Please try again, or email me directly.', 'err'); })
        .then(function () { btn.disabled = false; busy = false; });
    });
  })();

  /* ═════════ Contact: my local time (Manila), the sun or moon over the water there ═════════ */
  var localNow = null;
  (function localTime() {
    var box = $('#localTime'); if (!box) return;
    var fmt; try { fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } catch (e) { box.hidden = true; return; }
    var orb = $('#ltOrb'), timeEl = $('#ltTime'), stat = $('#ltStatus');
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function paint() {
      var o = {}; fmt.formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
      var h = +o.hour % 24, m = +o.minute, day = h >= 8 && h < 22, sunUp = h >= 6 && h < 18;
      var t = sunUp ? ((h - 6) * 60 + m) / 720 : (((h + 6) % 24) * 60 + m) / 720;   // 0 → 1 across the sky
      orb.setAttribute('cx', (14 + t * 92).toFixed(1)); orb.setAttribute('cy', (42 - Math.sin(t * Math.PI) * 30).toFixed(1));
      box.dataset.sky = sunUp ? 'sun' : 'moon';
      timeEl.textContent = pad(h) + ':' + pad(m);
      stat.className = 'lt-status ' + (day ? 'day' : 'night');
      stat.textContent = day ? "I'm around, expect a reply today" : "It's night here, I'll reply in the morning";
      localNow = { time: pad(h) + ':' + pad(m), day: day, text: stat.textContent };
      var q = $('#qrTime'); if (q) q.textContent = 'It is ' + localNow.time + ' in Manila · ' + localNow.text;
    }
    paint(); setInterval(paint, 15000);
  })();

  /* ═════════ Read plainly: calm the effects and put the essentials on one card ═════════ */
  (function quickRead() {
    var btns = $$('.quick-toggle'); if (!btns.length) return;
    var qcard = null, tab = null;
    function txt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
    function build() {
      var role = txt($('.hero-eyebrow'));
      var avail = (txt($('.cr-avail') || $('.ph-avail') || $('.letter-head p')).split('. ')[0] || '').replace(/\.$/, '') + '.';
      var chips = []; $$('.lg-cell.pro .chip').forEach(function (c) { var t = txt(c); if (t && chips.indexOf(t) < 0) chips.push(t); });
      var stats = $$('#heroStats li').map(function (li) { var b = $('b', li); return '<span><b>' + esc(b ? (b.dataset.to || txt(b)) : '') + '</b> ' + esc(txt($('span', li))) + '</span>'; }).join('');
      var ids = (window.SHOWCASE && window.SHOWCASE.flagship) || [];
      var projects = ids.map(function (id) {
        var p = byId[id]; if (!p) return '';
        var pitch = p.pitch.replace(/^"[^"]*"\s*/, ''); pitch = pitch.length > 120 ? pitch.slice(0, 117).replace(/\s+\S*$/, '') + '…' : pitch;
        return '<li><div><b>' + esc(p.title) + '</b><span>' + esc(pitch) + '</span></div><button type="button" class="qr-open" data-pid="' + esc(p.id) + '">Open case file →</button></li>';
      }).join('');
      var links = $$('.cr-links .contact-method, .ph-contacts-list .contact-method, .calling-cards .contact-method').filter(function (a) { return /^(Email|LinkedIn|GitHub)$/.test(txt($('.contact-label', a))); })
        .map(function (a) { return '<a href="' + esc(a.getAttribute('href')) + '"' + (a.target ? ' target="_blank" rel="noopener"' : '') + '>' + esc(txt($('.contact-label', a))) + '</a>'; }).join('');
      qcard = document.createElement('aside');
      qcard.className = 'qr-card glass'; qcard.id = 'qrCard'; qcard.setAttribute('role', 'dialog'); qcard.setAttribute('aria-labelledby', 'qrTitle');
      qcard.innerHTML = '<button type="button" class="qr-x" aria-label="Close the summary">&times;</button>' +
        '<p class="qr-eyebrow">Read plainly · the essentials</p><h2 id="qrTitle">Kenneth Cueto</h2><p class="qr-role">' + esc(role) + '</p>' +
        '<p class="qr-avail">' + esc(avail) + '</p><div class="qr-stats">' + stats + '</div>' +
        '<h3>Proficient in</h3><div class="qr-chips">' + chips.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div>' +
        '<h3>Anchor projects</h3><ol class="qr-projects">' + projects + '</ol>' +
        '<h3>Reach me</h3><div class="qr-contact">' + links + '</div><p class="qr-time" id="qrTime">' + (localNow ? esc('It is ' + localNow.time + ' in Manila · ' + localNow.text) : '') + '</p>' +
        '<p class="qr-foot">The full page is still here: close this card to explore it, or turn Read plainly off to bring the water back.</p>';
      document.body.appendChild(qcard);
      tab = document.createElement('button');
      tab.type = 'button'; tab.className = 'qr-tab'; tab.innerHTML = '<span>Summary</span>'; tab.setAttribute('aria-label', 'Show the summary card');
      document.body.appendChild(tab);
      tab.addEventListener('click', function () { show(true); });
      $('.qr-x', qcard).addEventListener('click', function () { show(false); });
      qcard.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.qr-open'); if (b) { show(false); openModal(b.dataset.pid, null, b); } });
    }
    function show(on) {
      if (on && !qcard) build();
      if (!qcard) return;
      qcard.classList.toggle('open', on);
      tab.classList.toggle('on', !on && calm());
      if (on) setTimeout(function () { $('.qr-x', qcard).focus(); }, 60);
    }
    function set(on, openCard) {
      root.classList.toggle('calm', on);
      btns.forEach(function (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      try { localStorage.setItem('kc-quick', on ? '1' : '0'); } catch (e) {}
      root.dispatchEvent(new CustomEvent('calmchange'));
      if (on && openCard === false) { if (!qcard) build(); show(false); } else show(on);
    }
    btns.forEach(function (b) { b.addEventListener('click', function () {
      set(!calm());
      if (mobileNav.classList.contains('open')) setMenu(false);
    }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && qcard && qcard.classList.contains('open') && !modal.classList.contains('open')) show(false); });
    var saved = null; try { saved = localStorage.getItem('kc-quick'); } catch (e) {}
    if (saved === '1') set(true, false);
  })();

  /* ═════════ Cursor: a small ring of light that follows, and quiet tilt on cards ═════════ */
  if (fine && !reduceMotion) {
    document.body.classList.add('has-cursor');
    var ring = $('#curRing'), mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, seen = false;
    document.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; if (!seen) { seen = true; rx = mx; ry = my; ring.classList.add('on'); } });
    document.addEventListener('mouseleave', function () { ring.classList.remove('on'); seen = false; });
    document.addEventListener('mousedown', function () { ring.classList.add('press'); });
    document.addEventListener('mouseup', function () { ring.classList.remove('press'); });
    document.addEventListener('mouseover', function (e) {
      var t = e.target;
      var v = !!t.closest('.jr-book:not(.reading), .jr-tear, .jr-print, .pl-sticky.over-lamp, .pl-sticky.over-light');
      ring.classList.toggle('view', v);
      ring.classList.toggle('hover', !v && !!t.closest('a, button, input, textarea, .arch-node, .lg-cell, .vt-pg, .shore-art, .jr-cv'));
    });
    (function loop() {
      rx += (mx - rx) * 0.2; ry += (my - ry) * 0.2;
      ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)';
      requestAnimationFrame(loop);
    })();
    $$('.tilt').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        if (calm()) return;
        var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.transform = 'perspective(1100px) rotateX(' + ((0.5 - py) * 4).toFixed(2) + 'deg) rotateY(' + ((px - 0.5) * 5).toFixed(2) + 'deg) translateY(-3px)';
        el.style.setProperty('--mx', (px * 100).toFixed(1) + '%'); el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* ═════════ The page's memory ═════════ */
  MEM.on(function () { if (rooms().surface) rooms().surface.paint(); });

  /* forgetting: everything you can see comes apart, then is typed back as if for the first time */
  var forgetBtn = $('#forgetMe');
  if (forgetBtn) forgetBtn.addEventListener('click', function () {
    MEM.forget();
    if (rooms().surface) rooms().surface.set(false);
    var els = $$('main *, .footer *').filter(function (el) {
      if (el.children.length || el.closest('svg, canvas, .sg, script, style') || /^(INPUT|TEXTAREA|SELECT|OPTION)$/.test(el.tagName)) return false;
      var t = el.textContent; if (!t.trim() || t.length > 900) return false;
      var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0;
    }).slice(0, 120);
    els.forEach(function (el) {
      var text = el.textContent; el.dataset.sgText = text;
      el.innerHTML = text.split('').map(function (c, i) {
        var k = Math.random();
        return '<span class="fg-c" style="--fx:' + (Math.sin(i * 12.9) * 14).toFixed(1) + 'px;--fd:' + (k * 0.6).toFixed(2) + 's" aria-hidden="true">' + (c === ' ' ? '&nbsp;' : esc(c)) + '</span>';
      }).join('');
      el.setAttribute('aria-label', text);
    });
    root.classList.add('forgetting');
    setTimeout(function () {
      root.classList.remove('forgetting');
      els.forEach(function (el, k) { el.textContent = ''; setTimeout(function () { SG.decode(el, { per: [10, 30] }).then(function () { el.removeAttribute('aria-label'); }); }, k * 25); });
    }, SG.gentle() ? 300 : 1300);
    forgetBtn.textContent = 'Forgotten.'; forgetBtn.disabled = true;
    setTimeout(function () { forgetBtn.textContent = 'Forget me'; forgetBtn.disabled = false; }, 4000);
  });

  /* section titles arrive as junk that locks into place the first time you reach them, a caret after them for a moment */
  if ('IntersectionObserver' in window) {
    var hio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        hio.unobserve(e.target);
        var h = e.target;
        if (calm()) return;
        SG.decode(h, { per: [35, 80] }).then(function () { h.classList.add('caret-on'); setTimeout(function () { h.classList.remove('caret-on'); }, 3200); });
      });
    }, { threshold: 0.6 });
    $$('.section-title').forEach(function (h) { h.dataset.sgText = h.textContent; hio.observe(h); });
  }

  /* ═════════ What drives the signal ═════════
     Stay still and it slips, a level at a time. Move and it steadies itself in six rough
     corrections. Leave the tab and the title forgets itself; come back and it reconnects.
     Scroll hard and whatever you pass tears. */
  function glitchTargets() {
    return [heroEl.querySelector('.hero-copy')].concat($$('.section-head').filter(function (h) { var r = h.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }));
  }
  (function drivers() {
    var idle = 0, lastAct = performance.now(), speaker = null, speaking = false;
    var LINES = ['Still reading? Take your time.', 'Everything here was built by hand.', 'The lake is one shader. The glitches are a few lines of JavaScript.', 'You can scroll. I\'ll keep the signal steady.', 'Nothing here is waiting for you to leave.'];
    function act() {
      lastAct = performance.now();
      if (SG.u >= 2 && !speaking) {
        if (speaker && speaker._sg) speaker._sg.clear('backspace').then(function () { speaker.classList.remove('on'); });
        SG.stabilize(glitchTargets());
      }
    }
    ['mousemove', 'keydown', 'scroll', 'touchstart', 'wheel'].forEach(function (ev) { window.addEventListener(ev, act, { passive: true }); });
    setInterval(function () {
      if (document.hidden || calm() || root.classList.contains('opening-on')) return;
      idle = (performance.now() - lastAct) / 1000;
      if (idle > 45) {
        var want = Math.min(4, 1 + Math.floor((idle - 45) / 20));
        if (want > SG.u) {
          SG.set(want);
          if (lake) lake.burst(0.25 + want * 0.1, 140);
          if (want >= 3) glitchTargets().forEach(function (el) { SG.chroma(el, 0.4); });
          if (want >= 3 && !speaking) speak();
        }
      }
    }, 1000);
    function speak() {
      speaking = true;
      if (!speaker) { speaker = document.createElement('p'); speaker.className = 'sg-idle'; speaker.setAttribute('aria-live', 'polite'); document.body.appendChild(speaker); }
      speaker.style.left = (8 + Math.random() * 40) + 'vw'; speaker.style.top = (30 + Math.random() * 45) + 'vh';
      speaker.classList.add('on');
      var L = SG.line(speaker, {}); L.uFixed = null;
      L.type(LINES[Math.floor(Math.random() * LINES.length)], { speed: 1 / 19 }).then(function () { speaking = false; });
    }
    // leaving the tab: the title forgets itself; coming back, the page reconnects
    var title = document.title, tT = null, VARIANTS = ['Kenneth Cueto', 'K̶enneth Cueto', 'Ken_eth C eto', 'K·nn·th Cu·t·', 'signal lost', '…', 'still here?'];
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        var k = 0; clearInterval(tT);
        tT = setInterval(function () { document.title = VARIANTS[Math.min(VARIANTS.length - 1, k++)]; if (k > VARIANTS.length + 2) k = 1; }, 1400);
      } else {
        clearInterval(tT); document.title = title;
        if (calm()) return;
        var toast = $('#sgReconnect');
        if (!toast) { toast = document.createElement('div'); toast.id = 'sgReconnect'; toast.className = 'sg-reconnect'; document.body.appendChild(toast); }
        toast.classList.add('on');
        SG.set(5);
        if (lake) lake.burst(0.9, 200);
        SG.wrong(navbar, 'negative'); glitchTargets().forEach(function (el) { SG.wrong(el, 'negative'); });
        SG.buffer(toast, { labels: ['reconnecting', 'signal found'], ms: 800 }).then(function () {
          toast.classList.remove('on');
          SG.stabilize(glitchTargets());
        });
      }
    });
    // hurry, and whatever you pass tears
    var lastTear = 0;
    window.addEventListener('scroll', function () {
      var v = Math.abs(window.__scrollVel || 0), now = performance.now();
      if (v > 140 && now - lastTear > 1400 && !calm()) {
        lastTear = now;
        var h = $$('.section-head').filter(function (x) { var r = x.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; })[0];
        if (h) { SG.tear(h, 0.6, 160); SG.slip(h); }
      }
    }, { passive: true });
  })();

  window.Portfolio = { openModal: openModal, closeModal: closeModal };
  onScroll();
})();
