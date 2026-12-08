/* ════════════════════════════════════════════════════════════════════
   Kenneth Cueto · Portfolio (Clockwork)
   Intro · navbar & chapter dial · hero clock · pocket watch · skills clock ·
   projects (cards ⇄ clock dial) · case-file modal · coverflow · contact ·
   cursor & tilt. Shadows, gunfire and time-stop live in shadows.js; the
   clocks themselves in clockwork.js.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var PROJECTS = window.PROJECTS || [];
  var Viz = window.Viz, CW = window.Clockwork, SH = window.Shadows;
  var esc = Viz.esc;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SVGNS = 'http://www.w3.org/2000/svg';
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function store(get, k, v) { try { return get ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch (e) { return null; } }

  var counts = { all: PROJECTS.length };
  PROJECTS.forEach(function (p) { counts[p.category] = (counts[p.category] || 0) + 1; });

  /* ═════════ Intro: the hour strikes (first visit per session) ═════════ */
  var playIntro = !reduceMotion && !!CW && !store(true, 'kc-intro') && !store(true, 'ev-seen');
  var introDelay = playIntro ? 4.8 : 0.1;
  if (playIntro) { document.documentElement.classList.add('intro'); document.body.classList.add('intro-on'); }

  /* ═════════ Brass burst (shared): spent rounds tumble out ═════════ */
  function burst(x, y, n) {
    if (reduceMotion) return;
    for (var i = 0; i < (n || 14); i++) {
      var s = document.createElementNS(SVGNS, 'svg');
      s.setAttribute('viewBox', '-50 -50 100 100'); s.setAttribute('class', 'petal-burst');
      var u = document.createElementNS(SVGNS, 'use'); u.setAttribute('href', '#kc-bullet'); s.appendChild(u);
      s.style.left = (x - 8) + 'px'; s.style.top = (y - 8) + 'px';
      document.body.appendChild(s);
      var a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 120, r = (Math.random() - 0.5) * 720;
      var anim = s.animate([
        { transform: 'translate(0,0) rotate(0) scale(.4)', opacity: 1 },
        { transform: 'translate(' + Math.cos(a) * d + 'px,' + (Math.sin(a) * d + 40) + 'px) rotate(' + r + 'deg) scale(' + (0.9 + Math.random()) + ')', opacity: 0 }
      ], { duration: 900 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.3,1)' });
      anim.onfinish = (function (el) { return function () { el.remove(); }; })(s);
    }
  }

  /* ═════════ Navbar: quiet pill ⇄ awake bar, chapter rail, nebula ═════════ */
  var navbar = $('#navbar'), ringFill = $('#ringFill'), toTop = $('#backToTop'), logoMark = $('#logoMark'), logoHour = $('#logoHour'), logoMin = $('#logoMin');
  var sections = $$('main section[id]'), navLinks = $$('.nav-link'), indicator = $('#navIndicator');
  var heads = $$('.section-head'), heroEl = $('#hero'), heroScene = null, currentSection = '', lastY = window.scrollY;
  var burger = $('#hamburger'), mobileNav = $('#mobileNav'), modal = $('#projectModal');
  var navChapter = $('#navChapter'), rail = $('#chapterRail');
  var CHAP = { hero: ['I', 'Home'], about: ['II', 'About'], skills: ['III', 'Skills'], projects: ['IV', 'Projects'], achievements: ['V', 'Credentials'], contact: ['VI', 'Contact'] };
  var wakeReasons = {}, quietTimer = null, upAccum = 0, upTimer = null, railTimer = null, wasTop = true;
  window.__scrollVel = 0; // read by the night sky for parallax streaks

  /* ═════════ Theme ═════════ */
  var TH = window.Theme;
  function theme() { return TH ? TH.get() : 'dark'; }
  window.__scenes = {};   // handles for tests / console

  function moveIndicator() {
    var a = $('.nav-link.active');
    if (!a || !a.offsetWidth || navbar.classList.contains('quiet')) { indicator.style.opacity = 0; return; }
    indicator.style.left = a.offsetLeft + 'px'; indicator.style.width = a.offsetWidth + 'px'; indicator.style.opacity = 1;
  }
  function isAwake() { return Object.keys(wakeReasons).length > 0; }
  function updateNav() {
    var atTop = window.scrollY < 40;
    navbar.classList.toggle('at-top', atTop);
    if (atTop || isAwake()) {
      clearTimeout(quietTimer); quietTimer = null;
      if (navbar.classList.contains('quiet')) { navbar.classList.remove('quiet'); setTimeout(moveIndicator, reduceMotion ? 0 : 620); }
    } else if (!navbar.classList.contains('quiet') && !quietTimer) {
      quietTimer = setTimeout(function () {
        quietTimer = null;
        if (!isAwake() && window.scrollY >= 40) { navbar.classList.add('quiet'); moveIndicator(); }
      }, wasTop ? 250 : 1400);
    }
    wasTop = atTop;
  }
  function wake(reason, on) {
    if (on === !!wakeReasons[reason]) return;
    if (on) wakeReasons[reason] = 1; else delete wakeReasons[reason];
    updateNav();
  }
  function setChapter(id) {
    var c = CHAP[id] || CHAP.hero;
    navChapter.innerHTML = '<i>' + c[0] + '</i><span>' + c[1] + '</span>';
    if (!reduceMotion) { navChapter.classList.remove('turn'); void navChapter.offsetWidth; navChapter.classList.add('turn'); }
  }
  // chapter dial: the six chapters sit at I–VI; its hand points at the one you're in
  var railTicks = sections.map(function (s, i) {
    var c = CHAP[s.id] || ['', s.id], b = document.createElement('button'), a = (i + 1) * 30 * Math.PI / 180;
    b.className = 'rail-tick'; b.dataset.id = s.id; b.setAttribute('aria-label', 'Go to ' + c[1]);
    b.style.left = (59 + Math.sin(a) * 47).toFixed(1) + 'px'; b.style.top = (59 - Math.cos(a) * 47).toFixed(1) + 'px';
    b.innerHTML = '<i>' + c[0] + '</i><span>' + c[1] + '</span>';
    b.addEventListener('click', function () { s.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }); });
    rail.appendChild(b); return b;
  });

  function onScroll() {
    var y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight, pct = h > 0 ? y / h : 0, dy = y - lastY;
    ringFill.style.strokeDashoffset = (100 - pct * 100).toFixed(2);
    navbar.classList.toggle('scrolled', y > 30);
    window.__scrollVel = dy;
    // a deliberate scroll-up wakes the bar; scrolling down lets it rest
    if (dy < 0) { upAccum -= dy; if (upAccum > 120) { wake('scrollup', true); clearTimeout(upTimer); upTimer = setTimeout(function () { wake('scrollup', false); }, 1600); } }
    else if (dy > 0) { upAccum = 0; wake('scrollup', false); }
    lastY = y;
    updateNav();
    rail.classList.add('scrolling'); clearTimeout(railTimer); railTimer = setTimeout(function () { rail.classList.remove('scrolling'); }, 1100);
    toTop.classList.toggle('show', y > 600);
    logoMin.setAttribute('transform', 'rotate(' + (pct * 360).toFixed(1) + ')');
    var cur = 'hero';
    sections.forEach(function (s) { if (y >= s.offsetTop - 160) cur = s.id; });
    if (cur !== currentSection) {
      var first = !currentSection;
      currentSection = cur;
      navLinks.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + cur); });
      railTicks.forEach(function (t) { t.classList.toggle('active', t.dataset.id === cur); });
      document.body.dataset.chapter = cur;
      setChapter(cur);
      var ci = Math.max(0, sections.map(function (x) { return x.id; }).indexOf(cur));
      rail.style.setProperty('--ch', ((ci + 1) * 30 + 180) + 'deg');
      logoHour.setAttribute('transform', 'rotate(' + ((ci + 1) * 30) + ')');
      moveIndicator();
      var hd = $('.section-head', $('#' + cur));
      if (hd && !first && !reduceMotion) { hd.classList.remove('pulse'); void hd.offsetWidth; hd.classList.add('pulse'); setTimeout(function () { hd.classList.remove('pulse'); }, 1800); }
    }
    if (!reduceMotion) heads.forEach(function (hd) {
      var r = hd.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return;
      hd.style.setProperty('--par', ((r.top + r.height / 2 - innerHeight / 2) * 0.18).toFixed(1) + 'px');
    });
    if (heroScene) heroScene.setScroll(y / (heroEl.offsetHeight || 1));
    if (SH) SH.setDim(y > heroEl.offsetHeight * 0.55);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', moveIndicator);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveIndicator);
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); });
  $('.brand').addEventListener('click', function () { var r = logoMark.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 10); });

  // wake triggers: pointer near the top, hover, keyboard focus, tap on the quiet pill
  var nearTop = false;
  document.addEventListener('mousemove', function (e) { var n = e.clientY < 90; if (n !== nearTop) { nearTop = n; wake('pointer', n); } }, { passive: true });
  navbar.addEventListener('mouseenter', function () { wake('hover', true); });
  navbar.addEventListener('mouseleave', function () { wake('hover', false); });
  navbar.addEventListener('focusin', function () { wake('focus', true); });
  navbar.addEventListener('focusout', function () { setTimeout(function () { wake('focus', navbar.contains(document.activeElement)); }, 0); });
  navbar.addEventListener('click', function (e) {
    if (!navbar.classList.contains('quiet') || e.target.closest('.hamburger')) return;
    e.preventDefault(); e.stopPropagation();
    wake('tap', true); setTimeout(function () { wake('tap', false); }, 3200);
  }, true);
  navbar.addEventListener('transitionend', function (e) { if (e.target === navbar && e.propertyName === 'width') moveIndicator(); });

  function setMenu(open) {
    burger.classList.toggle('open', open); mobileNav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open); document.body.style.overflow = open ? 'hidden' : '';
    navbar.classList.toggle('menu-open', open);
    wake('menu', open);
  }
  burger.addEventListener('click', function () { setMenu(!mobileNav.classList.contains('open')); });
  $$('a', mobileNav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  /* ═════════ Landing: the dial is the screen. I–VI travel, VII–XII cast powers ═════════ */
  (function heroInit() {
    function spell(delay) {
      var ci = 0;
      $$('#heroTitle .w').forEach(function (w) {
        var txt = w.dataset.txt || w.textContent; w.dataset.txt = txt; w.textContent = '';
        txt.split('').forEach(function (c) {
          var sp = document.createElement('span'); sp.className = 'ch'; sp.textContent = c;
          sp.style.animationDelay = (delay + ci++ * 0.055) + 's';
          w.appendChild(sp);
        });
      });
      $('#heroTitle').style.setProperty('--fl', (delay + 0.9) + 's');
      var acc = $('#heroTitle .accent'); if (acc) { acc.style.animation = 'none'; void acc.offsetWidth; acc.style.animation = ''; }
    }
    spell(introDelay);
    $('#heroTitle').setAttribute('aria-label', 'Kenneth Cueto');

    // roles: they type themselves, or step with the clock hands; time powers change their pace
    var el = $('#typed'), roles = ['Software Developer', 'Applied AI Developer', 'AI Automation Builder', 'Local-first App Developer', 'Open to work'];
    var ri = 0, c = 0, del = false, timer = null;
    function pace(ms) { var k = SH ? SH.timeScale() : 1; return k ? ms / k : 200; }
    function typeStep() {
      timer = null;
      if (SH && SH.isStopped()) { timer = setTimeout(typeStep, 200); return; }
      var word = roles[ri]; el.textContent = word.slice(0, c);
      if (!del && c === word.length) { del = true; timer = setTimeout(typeStep, pace(2200)); return; }
      if (del && c === 0) { del = false; ri = (ri + 1) % roles.length; }
      c += del ? -1 : 1; timer = setTimeout(typeStep, pace(del ? 38 : 75));
    }
    function showRole(i) { clearTimeout(timer); ri = (i + roles.length) % roles.length; c = roles[ri].length; del = false; el.textContent = roles[ri]; timer = setTimeout(typeStep, 3200); }
    if (reduceMotion) el.textContent = roles[0];
    else setTimeout(typeStep, introDelay * 1000 + 700);

    // the cast banner: a big numeral and the power's name inside a ring
    var banner = $('#castBanner'), bTimer = null;
    function cast(k, name) {
      $('.cb-num', banner).textContent = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][k];
      $('.cb-name', banner).textContent = name;
      banner.classList.remove('show'); void banner.offsetWidth; banner.classList.add('show');
      clearTimeout(bTimer); bTimer = setTimeout(function () { banner.classList.remove('show'); }, 1500);
    }
    function travel(id) {
      if (id === 'hero') { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); return; }
      var t = $('#' + id); if (t) t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    }

    // Languages: Python, JavaScript, TypeScript, Dart, C++, C#, SQL
    var stats = [[counts.all, 'Projects'], [7, 'Languages'], [5, 'Certificates']];
    $('#heroStats').innerHTML = stats.map(function (s) { return '<li><b data-to="' + s[0] + '">' + (reduceMotion ? s[0] : 0) + '</b><span>' + s[1] + '</span></li>'; }).join('');
    if (!CW) return;
    var hands = SH && $('#shadowHands') ? SH.shadowHands($('#shadowHands'), $('#dialStage')) : null;
    var wingsFx = null;   // Inverse keeps no wings: the light plates orbiting the clock are its companion
    var dial = CW.heroDial($('#dialStage'), {
      tip: $('#memoryTip'), hero: heroEl, legend: stats,
      onStep: function () { showRole(ri + 1); },
      onRewind: function () { spell(0); showRole(0); },
      onNav: travel,
      onPower: function (k, name, at) {
        if (hands) hands.recoil();
        if (wingsFx) wingsFx.beat();
        // VII–XI bend time across the whole page, each for its own length; the latest one tapped wins.
        // Only the Skills clock can cut one short (and while its crown holds the page, these wait).
        var P = { 7: ['stop', 30000], 8: ['echo', 60000], 9: ['age', 45000], 10: ['slow', 45000], 11: ['fast', 30000] };
        if (P[k]) { var took = SH ? SH.cast(P[k][0], P[k][1], at) : true; cast(k, took ? name : 'Held by the crown'); return; }
        cast(k, name);
        if (!SH) return;
        if (k === 0) {   // Return: back to the beginning, and the hour strikes again
          window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
          setTimeout(function () { dial.intro(); spell(0.4); showRole(0); }, reduceMotion ? 0 : 650);
        }
      }
    });
    heroScene = dial; window.__scenes.hero = dial; window.__scenes.hands = hands; window.__scenes.wings = wingsFx;
    // the glass lens: explore the clock outside it and the glass clears; come back to the words and it firms up
    (function lens() {
      var stg = $('#dialStage'), plate = $('#dialPlate'), tapT = null;
      function setX(on) { heroEl.classList.toggle('exploring', !!on); }
      heroEl.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch' || innerWidth <= 760) return;
        var r = stg.getBoundingClientRect(), d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
        setX(e.clientY > 92 && d > r.width * 0.26 && d < r.width * 0.5 && !(e.target.closest && e.target.closest('.dial-plate a, .dial-plate .hero-role')));
      });
      heroEl.addEventListener('pointerleave', function () { setX(false); });
      stg.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') { setX(true); clearTimeout(tapT); tapT = setTimeout(function () { setX(false); }, 2500); } });
    })();
    function run(on) { if (on) { dial.start(); if (hands) hands.start(); if (wingsFx) wingsFx.start(); } else { dial.stop(); if (hands) hands.stop(); if (wingsFx) wingsFx.stop(); } }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { run(e.isIntersecting); }); }).observe(heroEl);
    else run(true);
    document.addEventListener('visibilitychange', function () { if (document.hidden) run(false); else if (window.scrollY < heroEl.offsetHeight) run(true); });

    if (playIntro) {
      dial.intro(function () { document.documentElement.classList.remove('intro'); document.body.classList.remove('intro-on'); store(false, 'kc-intro', '1'); });
      setTimeout(function () { document.documentElement.classList.remove('intro'); document.body.classList.remove('intro-on'); }, 9000);   // never strand the page
      // while the clock takes shape, warm the case files' first images in the background
      var warm = function () {
        (window.PROJECTS || []).forEach(function (p) {
          if (!p.media) return;
          var urls = [];
          if (p.media.video && p.media.video.poster) urls.push(p.media.video.poster);
          (p.media.shots || []).slice(0, 2).forEach(function (s) { urls.push(s.src); });
          urls.forEach(function (u) { var im = new Image(); im.decoding = 'async'; im.src = u; });
        });
      };
      if (window.requestIdleCallback) requestIdleCallback(warm, { timeout: 2500 }); else setTimeout(warm, 1200);
    }

    // count up: the ribbon on the dial and the list in the plate
    setTimeout(function () {
      $$('[data-to]', heroEl).forEach(function (b) {
        var to = +b.dataset.to, t0 = performance.now();
        if (reduceMotion) { b.textContent = to; return; }
        (function tick(now) { var p = clamp((now - t0) / 1200, 0, 1); b.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); })(t0);
      });
    }, introDelay * 1000 + 700);
  })();

  /* ═════════ Marquee: brass rounds between the words, speed follows your scroll ═════════ */
  (function marquee() {
    var words = ['Web & Mobile Apps', 'AI Automation', 'LLM Workflows', 'Flask APIs', 'React & TypeScript', 'Flutter Apps', 'Local LLMs', 'Computer Vision', 'Encrypted Sync', 'Three.js', 'IoT & ESP32', 'Game Systems', 'Data Analytics'];
    var round = '<svg viewBox="0 0 100 100"><use href="#kc-bullet"/></svg>';
    var html = words.map(function (w) { return '<span class="marquee-item">' + w + ' ' + round + '</span>'; }).join('');
    var track = $('#marqueeTrack'); track.innerHTML = html + html;
    if (reduceMotion || !track.getAnimations) return;
    var rate = 1;
    (function loop() {
      var a = track.getAnimations()[0];
      if (a) { var want = 1 + Math.min(4, Math.abs(window.__scrollVel || 0) * 0.08); rate += (want - rate) * 0.08; a.playbackRate = rate * (SH ? SH.timeScale() || 0.0001 : 1); }
      window.__scrollVel = (window.__scrollVel || 0) * 0.9;
      requestAnimationFrame(loop);
    })();
  })();

  /* ═════════ About: the pocket watch ═════════ */
  if (CW) window.__scenes.watch = CW.pocketWatch($('#pocketWatch'), $('#pwFace'), $('#pwLid'), $('#pwCaption'));

  /* ═════════ Floating windows (the ledger, the archive) ═════════ */
  function floatWin(ov, opener) {
    var box = $('.fw', ov), last = null;
    function isOpen() { return ov.classList.contains('open'); }
    function open(from) {
      var src = from || opener; last = src || document.activeElement;
      if (src) {   // the window grows out of the button that opened it
        var r = src.getBoundingClientRect(), b = box.getBoundingClientRect();
        box.style.setProperty('--ox', Math.round(r.left + r.width / 2 - b.left) + 'px'); box.style.setProperty('--oy', Math.round(r.top + r.height / 2 - b.top) + 'px');
      }
      ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false'); document.documentElement.classList.add('win-open');
      setTimeout(function () { var x = $('.fw-x', box); if (x) x.focus({ preventScroll: true }); }, 80);
    }
    function close() {
      if (!isOpen()) return;
      ov.classList.remove('open'); ov.setAttribute('aria-hidden', 'true');
      if (!$('.fw-overlay.open')) document.documentElement.classList.remove('win-open');
      if (last && last.focus) last.focus({ preventScroll: true });
    }
    $('.fw-x', box).addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.addEventListener('keydown', function (e) {
      if (!isOpen() || modal.classList.contains('open') || document.body.classList.contains('badges-open')) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') {
        var f = $$('button, [href], input, [tabindex]:not([tabindex="-1"])', box).filter(function (x) { return x.offsetParent !== null && !x.closest('[hidden]'); });
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    return { open: open, close: close, isOpen: isOpen, box: box };
  }

  /* ═════════ Skills: one clock keeps real time; each numeral holds a card ═════════
     The ledger in the HTML is the source: six rows, a Proficient and a Familiar cell each.
     Cell k (1–12) is numeral k. Zayin stops time, Dalet goes back a card, Aleph ahead. */
  (function skills() {
    var ledger = $('#skillLedger'); if (!ledger) return;
    var R = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    var TIER = { pro: ['Proficient', 'Tools I reach for first and ship with'], fam: ['Familiar', 'Used in real projects, still sharpening'] };
    var slots = {}, cells = $$('.lg-cell', ledger);
    $$('.lg-row', ledger).forEach(function (row) {
      var info = { cat: $('h3', row).textContent, short: row.dataset.short, desc: $('.lg-cat p', row).textContent, icon: $('.sk-icon', row).innerHTML };
      $$('.lg-cell', row).forEach(function (cell) {
        var k = +cell.dataset.slot, tier = cell.classList.contains('pro') ? 'pro' : 'fam';
        slots[k] = { k: k, cat: info.cat, short: info.short, desc: info.desc, icon: info.icon, tier: tier, skills: $$('.chip', cell).map(function (c) { return c.textContent; }) };
      });
    });

    // "Seen in": projects whose stack or languages mention a skill (first word, whole word)
    var SC = window.SHOWCASE || {}, rank = {};
    (SC.flagship || []).forEach(function (id, i) { rank[id] = i; }); (SC.supporting || []).forEach(function (id, i) { if (rank[id] == null) rank[id] = 10 + i; });
    var ALIAS = { 'gemini api': 'gemini', 'rest apis': 'rest', 'html & css': 'html', 'celery pipelines': 'celery', 'unity & c#': 'unity', 'arduino c++': 'arduino', 'celery & redis': 'celery', 'tailwind css': 'tailwind', 'cloudflare tunnel': 'cloudflare' };
    var bag = PROJECTS.map(function (p) {
      var words = [];
      Object.keys(p.stack || {}).forEach(function (k) { (p.stack[k] || []).forEach(function (t) { words.push(String(t).toLowerCase()); }); });
      (p.langs || []).forEach(function (l) { words.push(String(l[0]).toLowerCase()); });
      return { p: p, text: ' ' + words.join(' | ').replace(/[^a-z0-9#+.]+/g, ' ') + ' ' };
    });
    function seenIn(skills) {
      var hit = {};
      skills.forEach(function (sk) {
        var key = ALIAS[sk.toLowerCase()] || sk.toLowerCase().split(/[\s&/]+/)[0].replace(/[^a-z0-9#+.]/g, '');
        if (!key) return;
        bag.forEach(function (b) { if (b.text.indexOf(' ' + key + ' ') >= 0) hit[b.p.id] = b.p; });
      });
      return Object.keys(hit).map(function (id) { return hit[id]; })
        .sort(function (a, b) { return (rank[a.id] != null ? rank[a.id] : 99) - (rank[b.id] != null ? rank[b.id] : 99); }).slice(0, 4);
    }
    var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.4 5.4 5.9.5-4.5 3.9 1.4 5.8L12 16l-5.2 3.1 1.4-5.8L3.7 9.4l5.9-.5z"/></svg>';
    var RING = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><path d="M12 7.5V12l3 1.8"/></svg>';
    function cardHTML(s) {
      var t = TIER[s.tier], seen = seenIn(s.skills);
      return '<div class="sr-inner ' + s.tier + '">' +
        '<div class="sr-top"><span class="sr-num" aria-hidden="true">' + R[s.k % 12] + '</span>' +
        '<div class="sr-cat"><span class="sk-icon">' + s.icon + '</span><div><h3>' + esc(s.cat) + '</h3><p>' + esc(s.desc) + '</p></div></div></div>' +
        '<div class="sr-tier"><span class="sr-seal ' + s.tier + '">' + (s.tier === 'pro' ? STAR : RING) + '</span><div><b>' + t[0] + '</b><em>' + t[1] + '</em></div></div>' +
        '<div class="chips sr-chips">' + s.skills.map(function (x) { return '<span class="chip' + (s.tier === 'pro' ? ' strong' : '') + '">' + esc(x) + '</span>'; }).join('') + '</div>' +
        (seen.length ? '<p class="sr-seen"><span>Seen in</span>' + seen.map(function (p) { return '<button type="button" data-pid="' + esc(p.id) + '">' + esc(p.short || p.title) + '</button>'; }).join('') + '</p>' : '') +
        '<p class="sr-pos" aria-hidden="true">' + R[s.k % 12] + ' of XII</p>' +
        '</div>';
    }
    var reader = $('#skillReader'), fuse = $('#zkFuse'), userAct = false, cur = 0, clock = null;
    // the twelve numerals under the reader: odd = proficient, even = familiar
    var idxBox = $('#zkIndex');
    if (idxBox) idxBox.innerHTML = Object.keys(slots).map(Number).sort(function (a, b) { return a - b; }).map(function (k) {
      var sl = slots[k], t = TIER[sl.tier][0];
      return '<button type="button" class="zi ' + sl.tier + '" data-k="' + k + '" data-tip="' + R[k % 12] + ' · ' + esc(sl.short) + ' · ' + t + '" aria-label="' + R[k % 12] + ': ' + esc(sl.cat) + ', ' + t + '">' + R[k % 12] + '</button>';
    }).join('');
    function pick(k) { userAct = true; if (clock) clock.go(k); else show(k, 1); }
    $$('.zi', idxBox || document.createElement('div')).forEach(function (b) { b.addEventListener('click', function () { pick(+b.dataset.k); }); });
    var nSkills = 0; Object.keys(slots).forEach(function (k) { nSkills += slots[k].skills.length; });
    if ($('#ledgerCount')) $('#ledgerCount').textContent = $$('.lg-row', ledger).length + ' fields · ' + cells.length + ' sets · ' + nSkills + ' skills';
    // the ledger opens in its own window, like a watchmaker's cabinet
    var lwOv = $('#ledgerWin'), lw = lwOv ? floatWin(lwOv, $('#ledgerOpen')) : null;
    if (lw) {
      var sw = $$('.lw-switch [data-f]', lwOv), knob = $('.lw-knob', lwOv), find = $('#ledgerFind'), hits = $('#ledgerHits');
      var setF = function (f) {
        ledger.dataset.filter = f;
        sw.forEach(function (b) { b.setAttribute('aria-checked', b.dataset.f === f ? 'true' : 'false'); });
        var a = sw.filter(function (b) { return b.dataset.f === f; })[0];
        if (a && knob) { knob.style.width = a.offsetWidth + 'px'; knob.style.transform = 'translateX(' + a.offsetLeft + 'px)'; }
      };
      sw.forEach(function (b) { b.addEventListener('click', function () { setF(b.dataset.f); }); });
      find.addEventListener('input', function () {
        var q = find.value.trim().toLowerCase(), n = 0;
        $$('.chip', ledger).forEach(function (c) { var m = !!q && c.textContent.toLowerCase().indexOf(q) >= 0; c.classList.toggle('hit', m); if (m) n++; });
        cells.forEach(function (c) { c.classList.toggle('has-hit', !!$('.chip.hit', c)); });
        ledger.classList.toggle('searching', !!q);
        hits.textContent = q ? (n ? n + ' found' : 'none found') : '';
      });
      $('#ledgerOpen').addEventListener('click', function () { lw.open(); requestAnimationFrame(function () { setF(ledger.dataset.filter || 'all'); }); });
      // picking a tray closes the cabinet; the clock then turns to that numeral
      cells.forEach(function (c) { c.addEventListener('click', function () { lw.close(); if (!CW) show(+c.dataset.slot, 1); }); });
      window.__ledger = lw;
    }
    function show(k, dir) {
      var s = slots[k]; if (!s) return;
      cur = k;
      cells.forEach(function (c) { c.classList.toggle('on', +c.dataset.slot === k); });
      $$('.zi', idxBox || document.createElement('div')).forEach(function (b) { var on = +b.dataset.k === k; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'true' : 'false'); });
      reader.setAttribute('aria-live', userAct ? 'polite' : 'off'); userAct = false;
      reader.setAttribute('aria-label', R[k % 12] + ': ' + s.cat + ', ' + TIER[s.tier][0]);
      var old = $('.sr-inner:not(.leaving)', reader), tmp = document.createElement('div'); tmp.innerHTML = cardHTML(s);
      var nu = tmp.firstChild;
      if (old && !reduceMotion && dir) {
        old.classList.add('leaving', dir < 0 ? 'to-right' : 'to-left');
        nu.classList.add('entering', dir < 0 ? 'from-left' : 'from-right');
        reader.appendChild(nu);
        setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, 700);
        requestAnimationFrame(function () { requestAnimationFrame(function () { nu.classList.remove('entering'); }); });
      } else { reader.innerHTML = ''; reader.appendChild(nu); }
      reader.classList.toggle('pro', s.tier === 'pro'); reader.classList.toggle('fam', s.tier === 'fam');
    }
    reader.addEventListener('click', function (e) { var b = e.target.closest('[data-pid]'); if (b) openModal(b.dataset.pid, null, b); });
    if (!CW) { show(1, 0); return; }

    var drift = $('#zkDrift'), driftText = $('#zkDriftText'), lastDrift = '';
    function fmt(ms) { var s = Math.round(Math.abs(ms) / 1000), m = Math.floor(s / 60); return m + ':' + ('0' + (s % 60)).slice(-2); }
    function tick(p, frozen) {
      if (fuse) fuse.style.transform = 'scaleX(' + p.toFixed(3) + ')';
      var off = clock ? clock.offset() : 0, txt = !frozen && Math.abs(off) > 1500 ? 'Running ' + fmt(off) + (off < 0 ? ' behind' : ' ahead') : '';
      if (txt !== lastDrift) { lastDrift = txt; drift.hidden = !txt; driftText.textContent = txt; }
    }
    var stage = $('.zk-stage');
    function setFrozen(on) { stage.classList.toggle('frozen', !!on); }
    clock = CW.skillsClock($('#skillsClock'), slots, { onSlot: show, onTick: tick, onPick: function () { userAct = true; }, onFreeze: setFrozen });
    window.__scenes.skills = clock;
    $('#zkNow').addEventListener('click', function () { userAct = true; clock.toNow(); });
    cells.forEach(function (c) {
      c.addEventListener('click', function () {
        userAct = true; clock.go(+c.dataset.slot);
        var r = reader.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) reader.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      });
    });
    var sec = $('#skills');
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) clock.start(); else { clock.stop(); clock.reset(); } });
    }, { rootMargin: '80px 0px' }).observe(sec);
    else clock.start();
    document.addEventListener('visibilitychange', function () { if (document.hidden) clock.stop(); else { var r = sec.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) clock.start(); } });
  })();

  /* ═════════ Candlelight: the cursor is a candle, and titles and frames cast shadows away from it ═════════ */
  if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) (function () {
    var root = document.documentElement, tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    function loop() { raf = 0; x += (tx - x) * 0.12; y += (ty - y) * 0.12; root.style.setProperty('--lx', x.toFixed(3)); root.style.setProperty('--ly', y.toFixed(3)); if (Math.abs(tx - x) + Math.abs(ty - y) > 0.002) raf = requestAnimationFrame(loop); }
    document.addEventListener('mousemove', function (e) { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; if (!raf) raf = requestAnimationFrame(loop); }, { passive: true });
    root.classList.add('candle');
  })();

  /* ═════════ Project cards ═════════ */
  var ROMANS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
  /* Anchor rows: a gothic arch of real screenshots (or a title card), and the story beside it */
  /* The display case (vitrine) for an anchor project. The layout follows the media:
     desktop shots sit in a framed 16:9 window, phone shots in phone bezels (three at once, turning
     like a carousel), both together as a window with a phone in front; no media → the title card. */
  var CORNER = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M2 38V12Q2 2 12 2H38M8 38V15Q8 8 15 8H38"/><circle cx="12" cy="12" r="2.6"/></svg>';
  function vitrine(p) {
    var shots = p.media ? p.media.shots : [];
    var desk = shots.filter(function (s) { return s.frame === 'desktop'; }).slice(0, 5), phone = shots.filter(function (s) { return s.frame !== 'desktop'; }).slice(0, 6);
    var mode = !shots.length ? 'title' : desk.length && phone.length ? 'mixed' : desk.length ? 'desk' : 'phones', main = mode === 'phones' ? phone : desk;
    function img(s, k) { return '<img class="vt-shot' + (k ? '' : ' on') + '" src="' + esc(s.src) + '" alt="' + esc(p.short + ', ' + s.title) + '" loading="lazy" decoding="async">'; }
    function bar(t) { return '<span class="vt-bar" aria-hidden="true"><i></i><i></i><i></i><b>' + esc(t) + '</b></span>'; }
    var stage;
    if (mode === 'title') stage = '<div class="vt-window">' + bar(p.short) + '<div class="vt-screen titlecard" aria-hidden="true"><span class="tc-word" data-a="LETHE" data-b="ALETHEIA">LETHE</span><span class="tc-sub">a visual novel · seven endings</span></div></div>';
    else if (mode === 'phones') stage = '<div class="vt-carousel">' + phone.map(function (s, k) { return '<div class="vt-phone c" data-pos="' + (k === 0 ? 0 : k === 1 ? 1 : k === phone.length - 1 ? -1 : 2) + '"><span class="vt-notch" aria-hidden="true"></span><div class="vt-screen">' + img(s, 0) + '</div></div>'; }).join('') + '</div>';
    else stage = '<div class="vt-window">' + bar(p.short) + '<div class="vt-screen">' + desk.map(img).join('') + '</div></div>' +
      (mode === 'mixed' ? '<div class="vt-phone solo"><span class="vt-notch" aria-hidden="true"></span><div class="vt-screen">' + phone.map(img).join('') + '</div></div>' : '');
    var pager = main.length > 1 ? '<div class="vt-pager" role="group" aria-label="Screenshots">' + main.map(function (s, k) { return '<button type="button" class="vt-pg' + (k ? '' : ' on') + '" data-k="' + k + '" aria-label="Show ' + esc(s.title) + '">' + ROMANS[k] + '</button>'; }).join('') + '</div>' : '';
    return '<div class="vitrine" data-mode="' + mode + '">' +
      ['tl', 'tr', 'bl', 'br'].map(function (c) { return '<span class="vt-corner ' + c + '">' + CORNER + '</span>'; }).join('') +
      '<div class="vt-stage">' + (main.length ? '<img class="vt-ambient" src="' + esc(main[0].src) + '" alt="" aria-hidden="true">' : '') + stage + '<span class="vt-glare" aria-hidden="true"></span></div>' +
      '<div class="vt-foot"><span class="vt-cap">' + esc(main.length ? main[0].title : 'Title card') + '</span>' + pager + '</div></div>';
  }
  function anchorRow(p, i) {
    var feats = (p.features || []).slice(0, 3), chips = [];
    Object.keys(p.stack).forEach(function (k) { chips.push(p.stack[k][0]); });
    var media = vitrine(p);
    return '<article class="p-card feature anchor' + (i % 2 ? ' flip' : '') + '" data-id="' + p.id + '" data-cat="' + p.category + '" data-animate>' +
      '<span class="anchor-ribbon">Anchor · ' + ['I', 'II', 'III', 'IV'][i] + '</span>' +
      '<div class="anchor-media">' + media + '</div>' +
      '<div class="anchor-body">' +
        '<div class="p-card-top"><span class="p-emblem" aria-hidden="true"><svg viewBox="0 0 100 100"><use href="#kc-mark-line"/></svg><b>' + esc(p.glyph) + '</b></span><div class="p-head"><h4 class="p-title">' + esc(p.title) + '</h4>' +
        '<div class="p-meta"><span class="status-pill" data-s="' + p.status + '">' + p.status + '</span>' + (p.next ? '<span class="next-pill" title="' + esc(p.next.detail || '') + '">' + esc(p.next.label) + '</span>' : '') + '</div></div></div>' +
        '<p class="p-pitch">' + esc(p.pitch) + '</p>' +
        '<ul class="anchor-feats">' + feats.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' +
        '<div class="progress"><div class="progress-label"><span>Progress</span><b>' + p.progress + '%</b></div><div class="progress-track"><div class="progress-fill" data-w="' + p.progress + '"></div></div></div>' +
        '<div class="milestones">' + p.roadmap.map(function (r) { return '<span class="' + (r.done ? 'done' : '') + '" title="' + esc(r.label) + '">' + r.key + '</span>'; }).join('') + '</div>' +
        '<div class="p-chips">' + chips.slice(0, 5).map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join('') + '</div>' +
        '<div class="anchor-actions"><button type="button" class="btn btn-primary" data-open="overview" data-fire><span>Open case file</span></button>' +
        (p.media ? '<button type="button" class="btn btn-ghost" data-open="media"><span>Live demo</span></button>' : '') + '</div>' +
      '</div></article>';
  }
  function card(p, feature) {
    if (feature === undefined) feature = p.category === 'longterm';
    feature = feature && !!p.roadmap;
    var chips = [];
    Object.keys(p.stack).forEach(function (k) { chips.push(p.stack[k][0]); });
    chips = chips.slice(0, 3);
    var extra = '';
    if (feature) {
      extra = '<div class="progress"><div class="progress-label"><span>Progress</span><b>' + p.progress + '%</b></div><div class="progress-track"><div class="progress-fill" data-w="' + p.progress + '"></div></div></div>' +
        '<div class="milestones">' + p.roadmap.map(function (r) { return '<span class="' + (r.done ? 'done' : '') + '" title="' + esc(r.label) + '">' + r.key + '</span>'; }).join('') + '</div>';
    }
    var thumb = '';
    if (!feature && p.media && p.media.shots.length) {
      var s0 = p.media.shots[0], s1 = p.media.shots[1] || s0;
      thumb = s0.frame === 'desktop'
        ? '<span class="p-thumb desk" aria-hidden="true"><img src="' + esc(s0.src) + '" alt="" loading="lazy" decoding="async"></span>'
        : '<span class="p-thumb phones" aria-hidden="true"><img class="pt-amb" src="' + esc(s0.src) + '" alt="" loading="lazy" decoding="async">' +
          (function () {   // three whole phone screens, the first in front
            var ph = p.media.shots.filter(function (s) { return s.frame !== 'desktop'; }), q = [ph[1] || ph[0], ph[0], ph[2] || ph[1] || ph[0]];
            return q.map(function (s, k) { return '<span class="pt-phone ' + ['a', 'm', 'c'][k] + '"><img src="' + esc(s.src) + '" alt="" loading="lazy" decoding="async"></span>'; }).join('');
          })() + '</span>';
    }
    return '<button class="p-card tilt' + (feature ? ' feature' : '') + (thumb ? ' has-thumb' : '') + '" data-id="' + p.id + '" data-cat="' + p.category + '" data-animate aria-label="Open case file: ' + esc(p.title) + '">' + thumb +
      '<span class="p-hand" aria-hidden="true"></span><span class="p-clip" aria-hidden="true"><svg class="p-water" viewBox="0 0 100 100"><use href="#kc-gear-line"/></svg></span><span class="p-corners" aria-hidden="true"></span>' +
      (feature ? '<span class="feature-badge" aria-hidden="true"><svg viewBox="0 0 100 100"><use href="#kc-mark"/></svg></span>' : '<span class="p-bullet" aria-hidden="true">' + (ROMANS[PROJECTS.indexOf(p)] || '') + '<svg viewBox="0 0 100 100"><use href="#kc-bullet"/></svg></span>') +
      '<div class="p-card-top"><span class="p-emblem" aria-hidden="true"><svg viewBox="0 0 100 100"><use href="#kc-mark-line"/></svg><b>' + esc(p.glyph) + '</b></span><div class="p-head"><span class="p-title" style="display:block">' + esc(feature ? p.title : p.short) + '</span>' +
      '<div class="p-meta"><span class="status-pill" data-s="' + p.status + '">' + p.status + '</span>' + (p.next ? '<span class="next-pill" title="' + esc(p.next.detail || '') + '">' + esc(p.next.label) + '</span>' : '') + '</div></div></div>' +
      (p.source.updatePending ? '<span class="archived-tag">◈ Source archived · update pending</span>' : '') +
      '<p class="p-pitch">' + esc(p.pitch) + '</p>' + extra +
      '<div class="p-mini">' + Viz.miniDiagram(p) + '</div>' +
      '<div class="p-foot"><div class="p-chips">' + chips.map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join('') + '</div><span class="p-open">Open case file →</span></div>' +
      '</button>';
  }
  /* Showcase up front (SHOWCASE in projects.js); everything else goes to the archive */
  var SC = window.SHOWCASE || { flagship: [], supporting: [] }, byId = {}, spot = {};
  PROJECTS.forEach(function (p) { byId[p.id] = p; });
  function pick(ids) { return (ids || []).map(function (id) { spot[id] = 1; return byId[id]; }).filter(Boolean); }
  $('#grid-flagship').innerHTML = pick(SC.flagship).map(function (p, i) { return p.roadmap ? anchorRow(p, i) : card(p, true); }).join('');
  // anchor rows: their buttons open the case file (or its Live Demo); the display case turns through its screenshots
  $$('.anchor').forEach(function (row) {
    $$('[data-open]', row).forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); openModal(row.dataset.id, b.dataset.open, row); }); });
    wireVitrine(row, byId[row.dataset.id]);
    var word = $('.tc-word', row);   // the title card: LETHE remembers its name on hover
    if (word) {
      var a = word.dataset.a, b = word.dataset.b, t = null;
      function morph(to) { clearInterval(t); var cur = word.textContent; t = setInterval(function () {
        if (cur === to) return clearInterval(t);
        cur = cur.length < to.length ? to.slice(0, cur.length + 1) : cur.length > to.length ? cur.slice(0, -1) : to;
        word.textContent = cur.split('').map(function (ch, k) { return k < cur.length - 1 || cur === to ? ch : String.fromCharCode(65 + Math.random() * 26 | 0); }).join('');
      }, reduceMotion ? 0 : 70); }
      row.addEventListener('mouseenter', function () { morph(b); }); row.addEventListener('mouseleave', function () { morph(a); });
    }
  });
  function wireVitrine(row, p) {
    var v = $('.vitrine', row); if (!v || !p) return;
    var mode = v.dataset.mode, shots = p.media ? p.media.shots : [];
    var main = shots.filter(function (s) { return mode === 'phones' ? s.frame !== 'desktop' : s.frame === 'desktop'; }).slice(0, mode === 'phones' ? 6 : 5);
    var n = main.length, i = 0, j = 0, hover = false, cap = $('.vt-cap', v), amb = $('.vt-ambient', v), pgs = $$('.vt-pg', v);
    var deskImgs = $$('.vt-window .vt-shot', v), soloImgs = $$('.vt-phone.solo .vt-shot', v), cars = $$('.vt-carousel .vt-phone', v);
    function show(k) {
      if (!n) return;
      i = ((k % n) + n) % n;
      if (mode === 'phones') cars.forEach(function (c, q) { var d = ((q - i) % n + n) % n; if (d > n / 2) d -= n; c.dataset.pos = Math.abs(d) <= 1 ? d : (d < 0 ? -2 : 2); });
      else deskImgs.forEach(function (im, q) { im.classList.toggle('on', q === i); });
      pgs.forEach(function (b, q) { b.classList.toggle('on', q === i); b.setAttribute('aria-pressed', q === i); });
      if (cap) cap.textContent = main[i].title;
      if (amb) amb.src = main[i].src;
    }
    function showSolo(k) { if (!soloImgs.length) return; j = ((k % soloImgs.length) + soloImgs.length) % soloImgs.length; soloImgs.forEach(function (im, q) { im.classList.toggle('on', q === j); }); }
    v.addEventListener('mouseenter', function () { hover = true; }); v.addEventListener('mouseleave', function () { hover = false; v.style.setProperty('--px', 0); v.style.setProperty('--py', 0); });
    v.addEventListener('mousemove', function (e) { var r = v.getBoundingClientRect(); v.style.setProperty('--px', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3)); v.style.setProperty('--py', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3)); });
    var tA = null, tB = null;
    pgs.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); show(+b.dataset.k); if (tA) tA.reset(); }); });
    if (!reduceMotion && SH) {
      if (n > 1) tA = SH.every(4000, function () { if (!hover) show(i + 1); });
      if (soloImgs.length > 1) setTimeout(function () { tB = SH.every(4000, function () { if (!hover) showSolo(j + 1); }); }, 2000);
    }
    show(0);
    window.__vitrines = window.__vitrines || {}; window.__vitrines[p.id] = { mode: mode, index: function () { return i; }, show: show };
  }
  $('#grid-supporting').innerHTML = pick(SC.supporting).map(function (p) { return card(p, false); }).join('');
  var archived = PROJECTS.filter(function (p) { return !spot[p.id]; }), archCount = { all: archived.length };
  ['longterm', 'academic', 'casual'].forEach(function (cat) { archCount[cat] = archived.filter(function (p) { return p.category === cat; }).length; });
  var catNames = ['longterm', 'academic', 'casual'].filter(function (c) { return archCount[c]; }).map(function (c) { return Viz.CAT_LABEL[c].toLowerCase(); });
  $('#archiveSummary').textContent = archived.length + ' more project' + (archived.length === 1 ? '' : 's') + (catNames.length ? ' · ' + (catNames.length > 1 ? catNames.slice(0, -1).join(', ') + ' and ' + catNames[catNames.length - 1] : catNames[0]) : '');
  $('#archiveWrap').hidden = !archived.length;
  $('#archiveGlyphs').innerHTML = archived.slice(0, 7).map(function (p, i) { return '<b style="--i:' + i + '">' + esc(p.glyph) + '</b>'; }).join('') + (archived.length > 7 ? '<em>+' + (archived.length - 7) + '</em>' : '');

  /* Archive: a card catalogue in its own window, so the page stays short */
  (function catalogue() {
    var ov = $('#archiveWin'); if (!ov) return;
    var win = floatWin(ov, $('#archiveToggle')), list = $('#archiveList'), find = $('#archiveFind'), tabs = $$('#archiveTabs .archive-tab'), empty = $('#archiveEmpty'), cur = 'all';
    tabs.forEach(function (t) { $('.count', t).textContent = archCount[t.dataset.cat] || 0; t.hidden = !archCount[t.dataset.cat]; });   // an empty drawer is not offered
    list.innerHTML = archived.map(function (p, i) {
      var chips = []; Object.keys(p.stack).forEach(function (k) { if (chips.length < 3 && p.stack[k][0]) chips.push(p.stack[k][0]); });
      var pitch = p.pitch.replace(/^"[^"]*"\s*/, ''); pitch = pitch.length > 150 ? pitch.slice(0, 147).replace(/\s+\S*$/, '') + '…' : pitch;
      var hay = (p.title + ' ' + p.pitch + ' ' + Object.keys(p.stack).map(function (k) { return p.stack[k].join(' '); }).join(' ')).toLowerCase();
      return '<li class="aw-card" data-id="' + p.id + '" data-cat="' + p.category + '" data-hay="' + esc(hay) + '" style="--k:' + i + '">' +
        '<span class="aw-num" aria-hidden="true">' + ROMANS[i] + '</span>' +
        '<span class="p-emblem aw-emblem" aria-hidden="true"><svg viewBox="0 0 100 100"><use href="#kc-mark-line"/></svg><b>' + esc(p.glyph) + '</b></span>' +
        '<div class="aw-main"><h3>' + esc(p.title) + '</h3><div class="aw-meta"><span class="cat-tag">' + Viz.CAT_LABEL[p.category] + '</span><span class="status-pill" data-s="' + esc(p.status) + '">' + esc(p.status) + '</span>' +
        (p.next ? '<span class="next-pill">' + esc(p.next.label) + '</span>' : '') + '</div><p>' + esc(pitch) + '</p><div class="aw-chips">' + chips.map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join('') + '</div></div>' +
        '<button type="button" class="aw-open" data-pid="' + p.id + '">Open case file <i aria-hidden="true">→</i></button></li>';
    }).join('');
    function apply() {
      var q = find.value.trim().toLowerCase(), n = 0;
      $$('.aw-card', list).forEach(function (c) { var ok = (cur === 'all' || c.dataset.cat === cur) && (!q || c.dataset.hay.indexOf(q) >= 0); c.hidden = !ok; if (ok) n++; });
      empty.hidden = n > 0;
    }
    function select(cat, focus) {
      cur = cat;
      tabs.forEach(function (t) { var on = t.dataset.cat === cat; t.classList.toggle('active', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
      apply();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t.dataset.cat); });
      t.addEventListener('keydown', function (e) {
        var vis = tabs.filter(function (x) { return !x.hidden; }), at = vis.indexOf(t), k = e.key, n = vis.length;   // hidden (empty) drawers are skipped
        var j = k === 'ArrowRight' ? (at + 1) % n : k === 'ArrowLeft' ? (at - 1 + n) % n : k === 'Home' ? 0 : k === 'End' ? n - 1 : -1;
        if (j < 0) return; e.preventDefault(); select(vis[j].dataset.cat, true);
      });
    });
    find.addEventListener('input', apply);
    list.addEventListener('click', function (e) { var c = e.target.closest && e.target.closest('.aw-card'); if (c) openModal(c.dataset.id, null, c); });
    $('#archiveToggle').addEventListener('click', function () { win.open(); });
    select('all');
    window.__archive = { open: function () { win.open(); }, close: win.close, select: select, isOpen: win.isOpen };
  })();
  $$('.p-card').forEach(function (c) { c.addEventListener('click', function () { openModal(c.dataset.id, null, c); }); });

  /* ═════════ Project cards: a clock hand on the border follows the cursor; a ripple of time on click ═════════ */
  $$('.p-card:not(.anchor)').forEach(function (c) {
    if (!reduceMotion) c.addEventListener('mousemove', function (e) {
      var r = c.getBoundingClientRect();
      c.style.setProperty('--ang', (Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) * 180 / Math.PI).toFixed(1) + 'deg');
    });
    c.addEventListener('pointerdown', function (e) {
      if (reduceMotion || e.button !== 0) return;
      var r = c.getBoundingClientRect(), rp = document.createElement('span'); rp.className = 'p-ripple'; rp.setAttribute('aria-hidden', 'true');
      rp.style.left = (e.clientX - r.left) + 'px'; rp.style.top = (e.clientY - r.top) + 'px';
      c.appendChild(rp); setTimeout(function () { if (rp.parentNode) rp.parentNode.removeChild(rp); }, 800);
    });
  });

  /* ═════════ Reveal on scroll ═════════ */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      $$('.progress-fill[data-w]', e.target).forEach(function (f) { f.style.width = f.dataset.w + '%'; });
      io.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }) : null;
  $$('[data-animate]').forEach(function (el, i) {
    el.style.transitionDelay = (i % 3) * 90 + 'ms'; el.style.setProperty('--d', (i % 3) * 90 + 'ms');
    if (io) io.observe(el); else el.classList.add('in');
  });
  if (!io) $$('.progress-fill[data-w]').forEach(function (f) { f.style.width = f.dataset.w + '%'; });
  var footer = $('#footer');
  if (io) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) footer.classList.add('drawn'); }); }, { threshold: 0.3 }).observe(footer);
  else footer.classList.add('drawn');

  /* ═════════ Case-file modal: the viewing glass (a store page: live demo on top, details below) ═════════ */
  var modalBox = $('.modal', modal), body = $('#modalBody'), content = $('#vgContent'), bar = $('#vgBar'), barFill = $('#drFill'), lastFocus = null, current = null, spyLock = 0, glass = null;
  function placeTabIndicator() { /* no indicator: the section bar marks itself */ }
  var TABS = ['media', 'overview', 'architecture', 'stack', 'timeline'], NUMS = ['◆', 'I', 'II', 'III', 'IV'], curTab = 'media';
  var ind = $('#vgInd'), dialHand = $('#vgDialHand'), dialN = $('#vgDialN'), dialArc = $('#vgDialArc'), handTurn = 0;
  function placeInd() {   // the gliding hand under the active link
    var a = $('.mtab.active', bar); if (!a || !ind) return;
    ind.style.width = a.offsetWidth - 20 + 'px'; ind.style.transform = 'translateX(' + (a.offsetLeft + 10) + 'px)';
  }
  function markTab(tab) {
    $$('.mtab', modal).forEach(function (t) { var on = t.dataset.tab === tab; t.classList.toggle('active', on); t.setAttribute('aria-current', on ? 'true' : 'false'); });
    $$('.vg-dt', modal).forEach(function (t) { t.classList.toggle('on', t.dataset.tab === tab); });
    var a = $('.mtab.active', bar), links = $('.vg-bar-links', bar);
    if (a && links && links.scrollWidth > links.clientWidth) links.scrollTo({ left: a.offsetLeft - 20, behavior: 'auto' });
    placeInd();
    var k = TABS.indexOf(tab);
    if (k >= 0 && dialHand) {   // the dial's hand takes the shortest way round to the chapter
      var target = k * 72, d = ((target - handTurn) % 360 + 540) % 360 - 180; handTurn += d;
      dialHand.style.transform = 'rotate(' + handTurn + 'deg)'; dialN.textContent = NUMS[k];
    }
    curTab = tab;
  }
  function stepTab(d) { var k = TABS.indexOf(curTab) + d; if (k >= 0 && k < TABS.length) setTab(TABS[k]); }
  function secTop(sec) { var y = 0, el = sec; while (el && el !== body) { y += el.offsetTop; el = el.offsetParent; } return y; }   // layout position, immune to the opening transform
  function setTab(tab, instant) {
    var sec = $('#ds-' + tab, body); if (!sec) return;
    spyLock = performance.now() + (instant ? 120 : 900);
    var y = tab === 'media' ? 0 : secTop(sec) - bar.offsetHeight - 8;
    body.scrollTo({ top: Math.max(0, y), behavior: instant || reduceMotion ? 'auto' : 'smooth' });
    markTab(tab); reveal();
  }
  function reveal() {   // sections rise in; the timeline ring fills; the glance numbers count up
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
    if (dialArc) dialArc.style.strokeDashoffset = (100 - pct).toFixed(1);
    bar.classList.toggle('stuck', top > head.offsetHeight - 4);
    var stage = $('#ds-media', body); modalBox.classList.toggle('vg-deep', !!stage && top > secTop(stage) + stage.offsetHeight * 0.55);   // the chapter dial waits below the live demo
    reveal();
    if (performance.now() < spyLock) return;
    var secs = $$('[data-sec]', body), curSec = secs[0];
    secs.forEach(function (sec) { if (secTop(sec) - top <= hgt() * 0.34) curSec = sec; });
    if (max - top < 4) curSec = secs[secs.length - 1];
    if (curSec) markTab(curSec.dataset.sec);
  }
  function hgt() { return body.clientHeight; }
  var spyRaf = 0;
  body.addEventListener('scroll', function () { if (!spyRaf) spyRaf = requestAnimationFrame(function () { spyRaf = 0; spy(); }); }, { passive: true });
  content.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-go]'); if (b) setTab(b.dataset.go);
    var c = e.target.closest && e.target.closest('.vg-copy');
    if (c) {   // copy the source path
      var done = function () { c.classList.add('done'); c.firstChild.textContent = 'Copied'; setTimeout(function () { c.classList.remove('done'); c.firstChild.textContent = 'Copy path'; }, 1600); };
      var legacy = function () {   // older browsers or a blocked clipboard: copy through a hidden field
        var ta = document.createElement('textarea'); ta.value = c.dataset.copy; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (er) {} ta.remove(); done();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c.dataset.copy).then(done, legacy); else legacy();
    }
  });
  content.addEventListener('pointermove', function (e) {   // a spotlight follows the cursor inside tiles
    var t = e.target.closest && e.target.closest('.vg-spot'); if (!t) return;
    var r = t.getBoundingClientRect(); t.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px'); t.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
  });
  $$('.vg-dt', modal).forEach(function (t) { t.addEventListener('click', function () { setTab(t.dataset.tab); }); });
  function openModal(id, tab, originEl) {
    current = PROJECTS.filter(function (p) { return p.id === id; })[0];
    if (!current) return false;
    lastFocus = document.activeElement;
    if (glass) { glass.destroy(); glass = null; }
    $('#modalGlyph').textContent = current.glyph; $('#vgBarGlyph').textContent = current.glyph;
    $('#modalCategory').textContent = Viz.CAT_LABEL[current.category];
    var st = $('#modalStatus'); st.textContent = current.status; st.dataset.s = current.status;
    var nx = $('#modalNext'); nx.hidden = !current.next; nx.textContent = current.next ? current.next.label : ''; nx.title = current.next ? (current.next.detail || '') : '';
    $('#modalTitle').textContent = current.title; $('#vgBarTitle').textContent = current.short;
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    glass = Viz.viewingGlass(current, content); body.scrollTop = 0; bar.classList.remove('stuck'); markTab('media');
    setTimeout(placeInd, 80); setTimeout(placeInd, 700);
    requestAnimationFrame(function () { if (tab && tab !== 'media' && tab !== 'overview') setTab(tab, true); spy(); });
    if (!reduceMotion && modalBox.animate) {
      var from = 'translateY(40px) scale(.92) rotateX(16deg)';
      if (originEl) {
        var r = originEl.getBoundingClientRect(), m = modalBox.getBoundingClientRect();
        var dx = (r.left + r.width / 2) - (m.left + m.width / 2), dy = (r.top + r.height / 2) - (m.top + m.height / 2);
        from = 'translate(' + dx + 'px,' + dy + 'px) scale(' + clamp(r.width / m.width, 0.2, 0.9).toFixed(3) + ') rotateX(24deg)';
      }
      modalBox.animate([{ transform: from, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 650, easing: 'cubic-bezier(.22,.61,.36,1)' });
    }
    setTimeout(function () { $('#modalClose').focus(); }, 60);
    return true;
  }
  function closeModal() {
    if (!reduceMotion && modalBox.animate) modalBox.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(30px) scale(.95) rotateX(-10deg)', opacity: 0 }], { duration: 280, easing: 'ease-in' });
    modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true');
    if (glass) { glass.destroy(); glass = null; }
    $$('video', modal).forEach(function (v) { v.pause(); });
    document.body.style.overflow = '';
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
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  window.addEventListener('resize', function () { if (modal.classList.contains('open')) { placeTabIndicator(); placeInd(); } });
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

  /* ═════════ Certificates: 3D coverflow ═════════ */
  (function certs() {
    var slides = $$('.cert-slide'), dotsBox = $('#certDots'), idx = 0, lock = false;
    var RN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
    $('#certIndex').innerHTML = slides.map(function (s, k) { return '<li><button type="button" data-i="' + k + '"><i>' + RN[k] + '</i><span><b>' + esc(s.dataset.name) + '</b><small>' + esc(s.dataset.provider) + '</small></span></button></li>'; }).join('');
    $$('#certIndex button').forEach(function (b) { b.addEventListener('click', function () { go(+b.dataset.i); }); });
    var typeEl = $('#certType'), provEl = $('#certProvider'), nameEl = $('#certName'), linkEl = $('#certLink'), counter = $('#certCounter');
    var badge = $('#badgeImg'), fallback = $('#badgeFallback'), prev = $('#certPrev'), next = $('#certNext'), ribbon = $('#certRibbon'), seal = $('#certSeal');
    var plaques = $('#vaultPlaques');
    if (plaques) {   // the vault's ledger: certificates, verified badges, issuers
      var iss = slides.map(function (x) { return x.dataset.provider.replace(/^Coursera by /, ''); }).filter(function (v, k, a) { return a.indexOf(v) === k; });
      plaques.innerHTML = [[slides.length, 'Certificates'], [(window.BADGES || []).length, 'Verified badges'], [iss.length, 'Issuers']].map(function (q) {
        return '<div class="vp"><b>' + q[0] + '</b><span>' + q[1] + '</span></div>'; }).join('<i class="vp-sep" aria-hidden="true"></i>');
    }
    slides.forEach(function (s, i) {
      var d = document.createElement('button'); d.className = 'cert-dot'; d.setAttribute('aria-label', 'Certificate ' + (i + 1) + ': ' + s.dataset.name); d.innerHTML = '<span>' + RN[i] + '</span>';
      d.addEventListener('click', function () { go(i); }); dotsBox.appendChild(d);
      s.addEventListener('click', function () { if (i !== idx) go(i); });
    });
    var dots = $$('.cert-dot', dotsBox);
    function swap(el, txt) { el.style.opacity = 0; setTimeout(function () { el.textContent = txt; el.style.opacity = 1; }, 180); }
    function layout() {
      var narrow = innerWidth < 640;
      slides.forEach(function (s, i) {
        var d = i - idx, ad = Math.abs(d);
        s.style.transform = 'translateX(' + d * (narrow ? 34 : 46) + '%) translateZ(' + (-ad * 200) + 'px) rotateY(' + (d === 0 ? 0 : d > 0 ? -42 : 42) + 'deg) scale(' + (d === 0 ? 1 : 0.88) + ')';
        s.style.opacity = ad > 2 ? 0 : 1 - ad * 0.22;
        s.style.zIndex = 10 - ad;
        s.style.filter = d === 0 ? 'none' : 'brightness(.5) saturate(.7)';
        s.style.pointerEvents = ad > 2 ? 'none' : 'auto';
        s.classList.toggle('active', d === 0);
        s.setAttribute('aria-hidden', d !== 0);
      });
    }
    function go(i) {
      idx = clamp(i, 0, slides.length - 1);
      $$('#certIndex li').forEach(function (li, k) { li.classList.toggle('active', k === idx); li.firstChild && li.firstChild.setAttribute('aria-current', k === idx ? 'true' : 'false'); });
      var gear = $('#certGear'); if (gear) gear.style.setProperty('--cg', (idx * 30) + 'deg');
      var s = slides[idx];
      layout();
      dots.forEach(function (x, k) { x.classList.toggle('active', k === idx); x.classList.toggle('past', k < idx); });
      if (ribbon) { ribbon.textContent = s.dataset.type.replace(/ Certificate$/, ''); ribbon.dataset.t = ribbon.textContent.toLowerCase(); }
      if (seal && !reduceMotion) { seal.classList.remove('stamp'); void seal.offsetWidth; seal.classList.add('stamp'); }
      swap(typeEl, s.dataset.type); swap(provEl, s.dataset.provider); swap(nameEl, s.dataset.name);
      linkEl.href = s.dataset.link;
      counter.textContent = ('0' + (idx + 1)).slice(-2) + ' / ' + ('0' + slides.length).slice(-2);
      if (s.dataset.badgePng) {
        badge.hidden = false; fallback.style.display = 'none';
        badge.src = 'static/img/badge/' + s.dataset.badgePng; badge.alt = s.dataset.name + ' badge';
        badge.style.animation = 'none'; void badge.offsetWidth; badge.style.animation = '';
      } else { badge.hidden = true; badge.removeAttribute('src'); fallback.style.display = ''; }
      prev.disabled = idx === 0; next.disabled = idx === slides.length - 1;
    }
    prev.addEventListener('click', function () { go(idx - 1); });
    next.addEventListener('click', function () { go(idx + 1); });
    window.addEventListener('resize', layout);
    var flow = $('#certScroll');
    flow.addEventListener('wheel', function (e) {
      var delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, dir = delta > 0 ? 1 : -1;
      if ((dir > 0 && idx === slides.length - 1) || (dir < 0 && idx === 0)) return;
      e.preventDefault();
      if (lock) return; lock = true; setTimeout(function () { lock = false; }, 550);
      go(idx + dir);
    }, { passive: false });
    var sx = null;
    flow.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    flow.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1)); sx = null; });
    var section = $('#achievements');
    document.addEventListener('keydown', function (e) {
      if (modal.classList.contains('open') || document.body.classList.contains('badges-open') || document.documentElement.classList.contains('win-open') || /input|textarea/i.test(document.activeElement.tagName)) return;
      var r = section.getBoundingClientRect();
      if (r.top > innerHeight * 0.6 || r.bottom < innerHeight * 0.4) return;
      if ((e.key === 'ArrowRight' || e.key === 'ArrowDown') && idx < slides.length - 1) { e.preventDefault(); go(idx + 1); }
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowUp') && idx > 0) { e.preventDefault(); go(idx - 1); }
    });
    go(0);
  })();

  /* ═════════ My Badges: Credly badges served from this site (credly.js) ═════════ */
  (function badges() {
    var B = window.BADGES || [], opener = $('#badgesOpen');
    if (!opener) return;
    if (!B.length) { opener.parentNode.style.display = 'none'; return; }
    var ov = $('#badgeOverlay'), box = $('.badge-modal', ov), grid = $('#badgeGrid'), detail = $('#badgeDetail'), bodyEl = $('#badgeBody');
    var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var built = false, filter = 'all', cur = -1, lastFocus = null;
    function group(b) { return /IBM/.test(b.issuer) ? 'IBM' : /Google/.test(b.name) ? 'Google' : b.issuer; }
    function when(d) { var p = (d || '').split('-'); return p.length > 1 ? MON[+p[1] - 1] + ' ' + p[0] : d; }
    function shown() { return B.map(function (b, i) { return i; }).filter(function (i) { return filter === 'all' || group(B[i]) === filter; }); }

    $('#badgesCount').textContent = B.length;
    $('#badgeStack').innerHTML = B.slice(0, 6).map(function (b) { return '<img src="' + esc(b.img) + '" alt="" loading="lazy">'; }).join('');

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
      if (src && art.animate && !reduceMotion) {   // FLIP: the badge flies from its tile into place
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
      lastFocus = document.activeElement;
      ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false');
      document.body.classList.add('badges-open'); document.body.style.overflow = 'hidden';
      if (cur >= 0) showGrid();
      $('#badgeSub').textContent = B.length + ' badges earned · select one to see what it covers';
      setTimeout(function () { $('#badgeClose').focus({ preventScroll: true }); }, 60);
    }
    function close() {
      ov.classList.remove('open'); ov.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('badges-open'); document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    }
    opener.addEventListener('click', open);
    $('#badgeClose').addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.addEventListener('keydown', function (e) {
      if (!ov.classList.contains('open')) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (cur >= 0 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); return; }
      if (e.key === 'Tab') {   // keep focus inside the dialog
        var f = $$('button:not([disabled]), [href]', box).filter(function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  })();

  /* ═════════ Contact form (Web3Forms) ═════════ */
  (function form() {
    var f = $('#contactForm'), status = $('#formStatus');
    function set(msg, cls) { status.textContent = msg; status.className = 'form-status ' + (cls || ''); }
    // the letter folds into an envelope, the seal stamps it, and it flies off; a fresh sheet takes its place
    var letter = f.closest('.letter'), env = document.createElement('span'), flyT = [];
    env.className = 'letter-env'; env.setAttribute('aria-hidden', 'true'); env.innerHTML = '<i class="le-back"></i><i class="le-flap"></i><b class="le-seal">KC</b>';
    letter.appendChild(env);
    function fold() { flyT.forEach(clearTimeout); flyT = []; letter.classList.remove('away', 'fresh'); letter.classList.add('sealing'); }
    function unfold() { flyT.forEach(clearTimeout); flyT = []; letter.classList.remove('sealing', 'away'); }
    function send(after) {
      var quick = reduceMotion ? 1 : 0;
      flyT.push(setTimeout(function () {
        if (!quick) { var r = env.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 18); }
        letter.classList.add('away');
      }, quick ? 250 : 1500));
      flyT.push(setTimeout(function () {
        after(); letter.classList.remove('sealing', 'away'); letter.classList.add('fresh');
        flyT.push(setTimeout(function () { letter.classList.remove('fresh'); }, 800));
      }, quick ? 600 : 2500));
    }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = f.name.value.trim(), email = f.email.value.trim(), msg = f.message.value.trim();
      if (!name || !email || !msg) return set('Please fill in every field.', 'err');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return set('Please enter a valid email address.', 'err');
      var btn = $('button[type=submit]', f); btn.disabled = true;
      btn.classList.remove('stamped'); void btn.offsetWidth; btn.classList.add('stamped');
      fold();
      if (f.access_key.value === 'YOUR_WEB3FORMS_ACCESS_KEY') {   // no form service yet: seal it, then hand the letter to the visitor's mail app
        set('Sealing your letter…');
        var href = 'mailto:kenn.dev4@gmail.com?subject=' + encodeURIComponent('Portfolio message from ' + name) + '&body=' + encodeURIComponent(msg + '\n\n— ' + name + ' (' + email + ')');
        send(function () {
          var a = document.createElement('a'); a.href = href; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove();
          set('Your mail app is opening with the letter ready to send.', 'ok'); f.reset(); btn.disabled = false;
        });
        return;
      }
      set('Sending…');
      fetch('https://api.web3forms.com/submit', { method: 'POST', body: new FormData(f) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d.success) send(function () { set('Thank you! Your message has been sent.', 'ok'); f.reset(); });
          else { unfold(); set(d.message || 'Something went wrong. Please try again.', 'err'); }
        })
        .catch(function () { unfold(); set('Network error. Please try again or email me directly.', 'err'); })
        .then(function () { btn.disabled = false; });
    });
  })();


  /* ═════════ Contact: my local time (Manila), and when to expect a reply ═════════ */
  var localNow = null;
  (function localTime() {
    var box = $('#localTime'); if (!box) return;
    var fmt; try { fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }); } catch (e) { box.hidden = true; return; }
    var ticks = '';
    for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6, r1 = i % 3 ? 37 : 33; ticks += '<line x1="' + (Math.sin(a) * 41).toFixed(1) + '" y1="' + (-Math.cos(a) * 41).toFixed(1) + '" x2="' + (Math.sin(a) * r1).toFixed(1) + '" y2="' + (-Math.cos(a) * r1).toFixed(1) + '"' + (i % 3 ? '' : ' class="q"') + '/>'; }
    $('.lt-ticks', box).innerHTML = ticks;
    var H = $('#ltH'), M = $('#ltM'), S = $('#ltS'), timeEl = $('#ltTime'), stat = $('#ltStatus');
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function paint() {
      var o = {}; fmt.formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
      var h = +o.hour % 24, m = +o.minute, sec = +o.second, day = h >= 8 && h < 22;
      H.setAttribute('transform', 'rotate(' + ((h % 12) * 30 + m * 0.5) + ')'); M.setAttribute('transform', 'rotate(' + (m * 6 + sec * 0.1) + ')'); S.setAttribute('transform', 'rotate(' + sec * 6 + ')');
      timeEl.textContent = pad(h) + ':' + pad(m);
      stat.className = 'lt-status ' + (day ? 'day' : 'night');
      stat.textContent = day ? "I'm around, expect a reply today" : "It's night here, I'll reply in the morning";
      box.dataset.hour = h;
      localNow = { time: pad(h) + ':' + pad(m), day: day, text: stat.textContent };
      var q = $('#qrTime'); if (q) q.textContent = 'It is ' + localNow.time + ' in Manila · ' + localNow.text;
    }
    paint();
    if (SH && SH.every) SH.every(1000, paint); else setInterval(paint, 1000);   // time stops (VII, Zayin) freeze this clock too
  })();

  /* ═════════ Quick read: calm the effects and put the essentials on one card ═════════ */
  (function quickRead() {
    var btns = $$('.quick-toggle'); if (!btns.length) return;
    var card = null, tab = null;
    function txt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
    function build() {
      var role = txt($('.hero-eyebrow'));
      var avail = (txt($('.letter-head p')).split('. ')[0] || '').replace(/\.$/, '') + '.';
      var chips = []; $$('.lg-cell.pro .chip').forEach(function (c) { var t = txt(c); if (t && chips.indexOf(t) < 0) chips.push(t); });
      var stats = $$('#heroStats li').map(function (li) { var b = $('b', li); return '<span><b>' + esc(b ? (b.dataset.to || txt(b)) : '') + '</b> ' + esc(txt($('span', li))) + '</span>'; }).join('');
      var ids = $$('#grid-flagship .p-card').map(function (c) { return c.dataset.id; });
      var projects = ids.map(function (id) {
        var p = PROJECTS.filter(function (x) { return x.id === id; })[0]; if (!p) return '';
        var pitch = p.pitch.replace(/^"[^"]*"\s*/, ''); pitch = pitch.length > 120 ? pitch.slice(0, 117).replace(/\s+\S*$/, '') + '…' : pitch;
        return '<li><div><b>' + esc(p.title) + '</b><span>' + esc(pitch) + '</span></div><button type="button" class="qr-open" data-pid="' + esc(p.id) + '">Open case file →</button></li>';
      }).join('');
      var links = $$('.calling-cards .contact-method').filter(function (a) { return /^(Email|LinkedIn|GitHub)$/.test(txt($('.contact-label', a))); })
        .map(function (a) { return '<a href="' + esc(a.getAttribute('href')) + '"' + (a.target ? ' target="_blank" rel="noopener"' : '') + '>' + esc(txt($('.contact-label', a))) + '</a>'; }).join('');
      card = document.createElement('aside');
      card.className = 'qr-card time-exempt'; card.id = 'qrCard'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-labelledby', 'qrTitle');
      card.innerHTML = '<button type="button" class="qr-x" aria-label="Close quick read">&times;</button>' +
        '<p class="qr-eyebrow"><i aria-hidden="true"></i>Quick read · the essentials</p><h2 id="qrTitle">Kenneth Cueto</h2><p class="qr-role">' + esc(role) + '</p>' +
        '<p class="qr-avail">' + esc(avail) + '</p><div class="qr-stats">' + stats + '</div>' +
        '<h3>Proficient in</h3><div class="qr-chips">' + chips.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div>' +
        '<h3>Anchor projects</h3><ol class="qr-projects">' + projects + '</ol>' +
        '<h3>Reach me</h3><div class="qr-contact">' + links + '</div><p class="qr-time" id="qrTime">' + (localNow ? esc('It is ' + localNow.time + ' in Manila · ' + localNow.text) : '') + '</p>' +
        '<p class="qr-foot">The full page is still here: close this card to explore it, or turn quick read off to bring the effects back.</p>';
      document.body.appendChild(card);
      tab = document.createElement('button');   // a tab on the right edge brings the card back while quick read is on
      tab.type = 'button'; tab.className = 'qr-tab'; tab.innerHTML = '<span>Quick read</span>'; tab.setAttribute('aria-label', 'Show the quick read card');
      document.body.appendChild(tab);
      tab.addEventListener('click', function () { show(true); });
      $('.qr-x', card).addEventListener('click', function () { show(false); });
      card.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.qr-open'); if (b) { show(false); openModal(b.dataset.pid, null, b); } });
    }
    function show(on) {
      if (on && !card) build();
      if (!card) return;
      card.classList.toggle('open', on);
      tab.classList.toggle('on', !on && document.documentElement.classList.contains('calm'));
      if (on) setTimeout(function () { $('.qr-x', card).focus(); }, 60);
    }
    function set(on, openCard) {
      document.documentElement.classList.toggle('calm', on);
      btns.forEach(function (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      try { localStorage.setItem('kc-quick', on ? '1' : '0'); } catch (e) {}
      if (on && openCard === false) { if (!card) build(); show(false); } else show(on);
    }
    btns.forEach(function (b) { b.addEventListener('click', function () {
      set(!document.documentElement.classList.contains('calm'));   // the navbar button always switches quick read on or off
      var mn = $('#mobileNav'); if (mn && mn.classList.contains('open') && $('#hamburger')) $('#hamburger').click();
    }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && card && card.classList.contains('open') && !modal.classList.contains('open')) show(false); });
    var saved = null; try { saved = localStorage.getItem('kc-quick'); } catch (e) {}
    if (saved === '1') set(true, false);   // remembered: calm stays on, the card waits for a tap
  })();

  /* ═════════ Cursor, glow, tilt, magnetic ═════════ */
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine && !reduceMotion) {
    document.body.classList.add('has-cursor');
    var dot = $('#curDot'), ring = $('#curRing'), lastMx = 0, lastMy = 0, dir = 180;
    var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, gx = mx, gy = my;
    document.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; });
    document.addEventListener('mousedown', function () { ring.classList.add('press'); });
    document.addEventListener('mouseup', function () { ring.classList.remove('press'); });
    document.addEventListener('mouseover', function (e) {
      var t = e.target;
      ring.classList.toggle('view', !!t.closest('.p-card'));
      ring.classList.toggle('hover', !t.closest('.p-card') && !!t.closest('a, button, input[type=range], .arch-node, .gesture, .lg-cell, .sc-part, .sc-sec-hit, .sc-num, .dl-num, .vt-pg, .ck-hand, .ck-numg, .pw-lid, .cert-slide'));
    });
    (function loop() {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18; gx += (mx - gx) * 0.08; gy += (my - gy) * 0.08;
      var vx = mx - lastMx, vy = my - lastMy; lastMx = mx; lastMy = my;
      if (vx * vx + vy * vy > 4) { var want = Math.atan2(vx, -vy) * 180 / Math.PI + 180; dir += ((((want - dir) % 360) + 540) % 360 - 180) * 0.25; ring.style.setProperty('--dir', dir.toFixed(1) + 'deg'); }
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px) translate(-50%,-50%)';
      requestAnimationFrame(loop);
    })();

    $$('.tilt').forEach(function (el) {
      el.addEventListener('mouseenter', function () { el.classList.add('is-tilting'); el.style.transition = 'border-color .3s, box-shadow .4s, transform .15s ease-out'; });
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.transform = 'perspective(1000px) rotateX(' + ((0.5 - py) * 10) + 'deg) rotateY(' + ((px - 0.5) * 12) + 'deg) translateZ(10px)';
        el.style.setProperty('--mx', px * 100 + '%'); el.style.setProperty('--my', py * 100 + '%');
        el.style.setProperty('--sheen', (120 - px * 140) + '%');
      });
      el.addEventListener('mouseleave', function () { el.style.transition = ''; el.style.transform = ''; setTimeout(function () { if (!el.matches(':hover')) el.classList.remove('is-tilting'); }, 450); });
    });
    $$('.magnetic').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.2) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.3) + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* ═════════ Gunfire on the call-to-action buttons (contained: only where it means something) ═════════ */
  $$('[data-fire]').forEach(function (el) {
    el.addEventListener('click', function () {
      if (!SH) return;
      var r = el.getBoundingClientRect(), x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
      var tx = x0 + (x0 < innerWidth / 2 ? 1 : -1) * Math.min(220, innerWidth * 0.25), ty = y0 + (y0 < innerHeight * 0.6 ? 1 : -1) * 150;
      SH.fire(x0, y0, tx, ty);
    });
  });

  /* ═════════ Theme toggle: close the phone menu; re-measure the nav once the theme has changed ═════════ */
  if (TH) TH.on(function () { setTimeout(moveIndicator, 60); });
  $$('.theme-toggle').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = b.getBoundingClientRect();
      if (b.classList.contains('mn-theme')) setMenu(false);
      void r;   // the switch itself (theme.js) carries the shadow and the dawn
    });
  });

  onScroll();
  setTimeout(moveIndicator, 300);
})();
