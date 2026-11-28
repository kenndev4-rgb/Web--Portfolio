/* ════════════════════════════════════════════════════════════════════
   theme.js: Evernight (dark) ⇄ Columbina (light)

   window.Theme = { get, set, toggle, on, palette, sound }
   · The choice is remembered per visitor (localStorage). First visit is
     always Evernight; a tiny inline script in <head> applies a saved
     light choice before first paint.
   · Switching plays in stages from the toggle: light breaks through and
     spreads (into Columbina), or darkness cracks the page and consumes it
     (into Evernight). One canvas overlay draws it; no browser API needed.
   · Shared <use> symbols are swapped (flower ⇄ sigil, petal ⇄ feather),
     so every ornament on the page changes with the theme.
   · Soft chimes for the light theme: off by default, and no AudioContext
     exists until the visitor turns sound on.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var root = document.documentElement, KEY = 'kc-theme', SKEY = 'kc-sound', subs = [];
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SWAP = { '#ev-flower': '#co-sigil', '#ev-flower-line': '#co-sigil-line', '#evPetal': '#co-feather' };
  var BACK = {}; Object.keys(SWAP).forEach(function (k) { BACK[SWAP[k]] = k; });
  var META = { dark: '#07050A', light: '#EBEFF5' };

  function save(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function get() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }

  function swapSymbols(t, scope) {
    var map = t === 'light' ? SWAP : BACK;
    Array.prototype.forEach.call((scope || document).querySelectorAll('use'), function (u) {
      var h = u.getAttribute('href'); if (map[h]) u.setAttribute('href', map[h]);
    });
  }
  function apply(t) {
    root.setAttribute('data-theme', t);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', META[t]);
    swapSymbols(t);
    Array.prototype.forEach.call(document.querySelectorAll('[data-dark][data-light]'), function (el) { el.textContent = el.getAttribute('data-' + t); });
    Array.prototype.forEach.call(document.querySelectorAll('.theme-toggle'), function (b) {
      b.setAttribute('aria-pressed', t === 'light');
      b.setAttribute('aria-label', t === 'light' ? 'Switch to Evernight dark theme' : 'Switch to Columbina light theme');
      b.title = t === 'light' ? 'Evernight (dark)' : 'Columbina (light)';
    });
  }
  function notify(t) { subs.forEach(function (fn) { try { fn(t); } catch (e) { console.error(e); } }); }

  /* ════════════════ The switch, in stages ════════════════
     One full-screen canvas draws the whole change above the page. When the
     new theme's colour covers everything, the theme is swapped underneath
     and the canvas fades away, revealing the real page.

     Into Columbina: light breaks through at the toggle (a flare and thin
     rays), holds for a breath, spreads slowly, then engulfs the night.
     Into Evernight: the light page cracks from the toggle in a sideways web,
     the cracks widen and glow crimson, the shattered cells fall into night
     one by one, then the dark consumes the rest. */
  var FEATHER = new Path2D('M0 26 C 2 16, 8 4, 7 -9 C 6 -19, 2 -26, 0 -30 C -2 -26, -7 -18, -8 -8 C -9 5, -3 17, 0 26 Z');
  var busy = false;
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function easeOut(p) { p = clamp01(p); return 1 - Math.pow(1 - p, 3); }
  function easeIn(p) { p = clamp01(p); return p * p * p; }
  function easeInOut(p) { p = clamp01(p); return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }

  function stage(draw, coverAt, swap) {
    var cv = document.createElement('canvas'), dpr = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
    cv.className = 'theme-fx'; cv.width = W * dpr; cv.height = H * dpr;
    document.body.appendChild(cv);
    var g = cv.getContext('2d'), t0 = performance.now(), swapped = false;
    (function frame(now) {
      var t = (now - t0) / 1000;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(g, Math.min(t, coverAt), W, H);
      if (t < coverAt) { requestAnimationFrame(frame); return; }
      if (!swapped) {
        swapped = true; swap();
        // let the new page settle for a frame, then lift the veil
        requestAnimationFrame(function () { requestAnimationFrame(function () {
          cv.classList.add('out');
          setTimeout(function () { cv.remove(); busy = false; }, 650);
        }); });
      }
    })(t0);
  }

  /* ── into the light ── */
  function lightFx(x, y, R) {
    var rays = [], feathers = [], n = 13;
    for (var i = 0; i < n; i++) rays.push({ a: i / n * 6.283 + (Math.random() - 0.5) * 0.35, L: 70 + Math.random() * 200, w: 1.2 + Math.random() * 2.6, ph: Math.random() * 6, mag: i % 5 === 0 });
    var R0 = 0.26 * R;
    return function (g, t, W, H) {
      g.clearRect(0, 0, W, H);
      var core = t < 0.35 ? easeOut(t / 0.35) * 28 : 28 + Math.sin((t - 0.35) * 11) * 2.2;
      var spread = easeInOut((t - 0.7) / 1.0), engulf = easeIn((t - 1.7) / 0.55);
      var r = t < 0.7 ? 0 : R0 * spread + (R + 120 - R0) * engulf;
      // the night around the breach dims a little, then brightens as the light arrives
      var amb = g.createRadialGradient(x, y, 0, x, y, 180 + r * 1.4 + core * 4);
      amb.addColorStop(0, 'rgba(255,255,255,' + (0.35 + 0.3 * spread) + ')'); amb.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = amb; g.fillRect(0, 0, W, H);
      // the light itself: pearl, with a soft feathered edge
      if (r > 0) {
        var edge = Math.min(110, r * 0.6), lg = g.createRadialGradient(x, y, Math.max(0, r - edge), x, y, r);
        lg.addColorStop(0, '#EBEFF5'); lg.addColorStop(0.6, 'rgba(235,239,245,.85)'); lg.addColorStop(1, 'rgba(235,239,245,0)');
        g.fillStyle = '#EBEFF5'; g.beginPath(); g.arc(x, y, Math.max(0, r - edge), 0, 6.283); g.fill();
        g.fillStyle = lg; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
        var wl = g.createRadialGradient(x, y, 0, x, y, Math.max(1, r * 0.8));
        wl.addColorStop(0, 'rgba(255,255,255,1)'); wl.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = wl; g.beginPath(); g.arc(x, y, r * 0.8, 0, 6.283); g.fill();
        if (engulf > 0) {   // the bright front as it sweeps the page
          g.lineWidth = 14; g.strokeStyle = 'rgba(255,255,255,' + 0.7 * (1 - engulf) + ')'; g.beginPath(); g.arc(x, y, r - edge * 0.55, 0, 6.283); g.stroke();
          g.lineWidth = 1.5; g.strokeStyle = 'rgba(124,156,208,' + 0.45 * (1 - engulf) + ')'; g.beginPath(); g.arc(x, y, r - edge * 0.4, 0, 6.283); g.stroke();
        }
      }
      // rays: they shoot out, hold, then lengthen and sweep slowly
      var shoot = easeOut(t / 0.35), fadeR = 1 - engulf;
      rays.forEach(function (ry) {
        var L = ry.L * shoot * (1 + 0.07 * Math.sin(t * 9 + ry.ph)) * (1 + 2.2 * spread) + r * 0.5, a = ry.a + 0.18 * spread;
        var ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L, nx = -Math.sin(a) * ry.w, ny = Math.cos(a) * ry.w;
        var rg = g.createLinearGradient(x, y, ex, ey);
        rg.addColorStop(0, 'rgba(255,255,255,' + 0.95 * fadeR + ')'); rg.addColorStop(1, ry.mag ? 'rgba(124,156,208,0)' : 'rgba(255,255,255,0)');
        if (ry.mag) rg.addColorStop(0.5, 'rgba(214,226,246,' + 0.6 * fadeR + ')');
        g.fillStyle = rg; g.beginPath(); g.moveTo(x + nx, y + ny); g.lineTo(ex, ey); g.lineTo(x - nx, y - ny); g.closePath(); g.fill();
      });
      // the breach: a hot white core
      var cg = g.createRadialGradient(x, y, 0, x, y, core * 2.6);
      cg.addColorStop(0, 'rgba(255,255,255,1)'); cg.addColorStop(0.35, 'rgba(255,255,255,.9)'); cg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = cg; g.beginPath(); g.arc(x, y, core * 2.6, 0, 6.283); g.fill();
      // feathers loosed by the light
      if (t > 0.3 && t < 1.9 && feathers.length < 26 && Math.random() < 0.35) {
        var fa = Math.random() * 6.283;
        feathers.push({ x: x, y: y, vx: Math.cos(fa) * (1.2 + Math.random() * 2.4), vy: Math.sin(fa) * (1.2 + Math.random() * 2.4), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.1, k: 0.35 + Math.random() * 0.4 });
      }
      feathers.forEach(function (f) {
        f.x += f.vx; f.y += f.vy; f.vx *= 0.985; f.vy = f.vy * 0.985 - 0.01; f.rot += f.vr;
        g.save(); g.translate(f.x, f.y); g.rotate(f.rot); g.scale(f.k * Math.cos(f.rot * 2), f.k);
        g.fillStyle = '#FFFFFF'; g.strokeStyle = 'rgba(31,33,50,.5)'; g.lineWidth = 1.5; g.fill(FEATHER); g.stroke(FEATHER); g.restore();
      });
      if (t >= 2.25) { g.fillStyle = '#EBEFF5'; g.fillRect(0, 0, W, H); var fin = g.createRadialGradient(x, y, 0, x, y, R); fin.addColorStop(0, '#FFFFFF'); fin.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = fin; g.fillRect(0, 0, W, H); }
    };
  }

  /* ── into the dark ── */
  function darkFx(x, y, R) {
    // a web of fractures: main cracks biased sideways, linked ring by ring
    var K = 11, rings = [], angles = [], P = [], cells = [], branches = [];
    for (var r = 24; r < R * 1.25; r *= 1.5) rings.push(r);
    var J = rings.length;
    for (var k = 0; k < K; k++) { var a = (k + Math.random() * 0.5) / K * 6.283; angles.push(a - 0.32 * Math.sin(2 * a)); }   // crowd toward left and right
    angles.sort(function (p, q) { return p - q; });
    angles.forEach(function (a, k) {
      P.push(rings.map(function (rr, j) { var aa = a + (Math.random() - 0.5) * 0.22 * (j ? 1 : 0.3), d = rr * (0.85 + Math.random() * 0.3); return { x: x + Math.cos(aa) * d, y: y + Math.sin(aa) * d, r: rr }; }));
    });
    for (k = 0; k < K; k++) for (var j = 0; j < J - 1; j++) {
      var k2 = (k + 1) % K;
      cells.push({ pts: [P[k][j], P[k2][j], P[k2][j + 1], P[k][j + 1]], at: 0.8 + j * 0.1 + Math.random() * 0.14, link: Math.random() < 0.78 });
      if (Math.random() < 0.3) {   // a splinter off the main crack
        var p0 = P[k][j + 1], ba = Math.atan2(p0.y - y, p0.x - x) + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.4), bl = rings[j + 1] * (0.25 + Math.random() * 0.3);
        branches.push({ a: p0, b: { x: p0.x + Math.cos(ba) * bl, y: p0.y + Math.sin(ba) * bl }, r: rings[j + 1] });
      }
    }
    var stars = []; for (var s = 0; s < 120; s++) stars.push([Math.random(), Math.random(), Math.random()]);
    var night = null;
    function nightFill(g) {
      if (!night) { night = g.createRadialGradient(x, y, 0, x, y, R); night.addColorStop(0, '#3a0714'); night.addColorStop(0.3, '#16060d'); night.addColorStop(1, '#07050A'); }
      return night;
    }
    function crackLine(g, a, b, front, w, glow) {
      // a segment revealed up to the crack front (radius from the origin)
      var ra = Math.hypot(a.x - x, a.y - y), rb = Math.hypot(b.x - x, b.y - y);
      if (front <= ra) return;
      var f = clamp01((front - ra) / Math.max(1, rb - ra)), ex = a.x + (b.x - a.x) * f, ey = a.y + (b.y - a.y) * f;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(ex, ey);
      g.strokeStyle = 'rgba(200,32,63,' + 0.28 * glow + ')'; g.lineWidth = w * 3.2 + 2; g.stroke();
      g.strokeStyle = 'rgba(255,90,130,' + 0.5 * glow + ')'; g.lineWidth = w * 1.6 + 0.6; g.stroke();
      g.strokeStyle = '#07050A'; g.lineWidth = w; g.stroke();
    }
    return function (g, t, W, H) {
      g.clearRect(0, 0, W, H);
      var front = R * 1.25 * easeOut(t / 0.75), widen = easeOut((t - 0.75) / 0.5), glow = 0.6 + 0.4 * widen;
      // the light page dims as the night presses through
      g.fillStyle = 'rgba(7,5,10,' + 0.08 * easeOut(t / 0.75) + ')'; g.fillRect(0, 0, W, H);
      // cells falling into night (nearest first)
      g.fillStyle = nightFill(g);
      cells.forEach(function (c) {
        var p = clamp01((t - c.at) / 0.14); if (p <= 0) return;
        g.globalAlpha = p; g.beginPath(); g.moveTo(c.pts[0].x, c.pts[0].y); for (var i = 1; i < 4; i++) g.lineTo(c.pts[i].x, c.pts[i].y); g.closePath(); g.fill();
      });
      g.globalAlpha = 1;
      // a final wash closes the gaps
      var wash = easeIn((t - 1.55) / 0.55);
      if (wash > 0) { g.fillStyle = nightFill(g); g.beginPath(); g.arc(x, y, wash * R * 1.1, 0, 6.283); g.fill(); }
      // the cracks: main lines, the web between them, splinters
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (var k = 0; k < K; k++) for (var j = 0; j < J - 1; j++) {
        var w = 1.3 + widen * 11 * Math.pow(1 - j / J, 2);
        crackLine(g, P[k][j], P[k][j + 1], front, w, glow);
      }
      cells.forEach(function (c) { if (c.link) crackLine(g, c.pts[3], c.pts[2], front * 0.86 - 30, 1 + widen * 3, glow * 0.8); });
      branches.forEach(function (b) { crackLine(g, b.a, b.b, front * 0.92, 0.9 + widen * 2, glow * 0.7); });
      // the breach glows crimson at the toggle
      var bg = g.createRadialGradient(x, y, 0, x, y, 40 + widen * 90);
      bg.addColorStop(0, 'rgba(255,143,184,' + 0.55 * glow + ')'); bg.addColorStop(0.4, 'rgba(200,32,63,' + 0.35 * glow + ')'); bg.addColorStop(1, 'rgba(200,32,63,0)');
      g.fillStyle = bg; g.beginPath(); g.arc(x, y, 40 + widen * 90, 0, 6.283); g.fill();
      if (t >= 2.1) {
        g.fillStyle = nightFill(g); g.fillRect(0, 0, W, H);
        stars.forEach(function (st) { g.fillStyle = 'rgba(233,221,226,' + (0.25 + st[2] * 0.6) + ')'; g.fillRect(st[0] * W, st[1] * H, 1.3, 1.3); });
      }
    };
  }

  /* origin: {x, y} in viewport px, where the new theme breaks through */
  function set(t, origin) {
    if (t !== 'light' && t !== 'dark') return;
    if (t === get() || busy) return;
    save(KEY, t);
    var x = origin ? origin.x : innerWidth / 2, y = origin ? origin.y : 40;
    var R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    function swap() { apply(t); notify(t); }
    if (reduce) { swap(); return; }
    busy = true;
    if (t === 'light') stage(lightFx(x, y, R), 2.25, swap);
    else stage(darkFx(x, y, R), 2.1, swap);
  }
  function toggle(origin) { set(get() === 'light' ? 'dark' : 'light', origin); }
  function on(fn) { subs.push(fn); }

  /* read the active palette from CSS (canvas code uses this) */
  function palette() {
    var cs = getComputedStyle(root), v = function (n) { return cs.getPropertyValue(n).trim(); };
    return { bg: v('--ink-900'), text: v('--text'), muted: v('--muted'), heading: v('--heading'), accent: v('--red-400'), accent2: v('--red-500'), deep: v('--red-700'), pink: v('--pink-400'), pinkSoft: v('--pink-300') };
  }

  /* ── chimes (light theme only) ── */
  var actx = null, soundOn = load(SKEY) === '1', lastChime = 0;
  var SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];   // C major pentatonic, two octaves
  function ctx() {
    if (!actx) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; actx = new A(); }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  var sound = {
    enabled: function () { return soundOn; },
    set: function (v) {
      soundOn = !!v; save(SKEY, soundOn ? '1' : '0');
      Array.prototype.forEach.call(document.querySelectorAll('.sound-toggle'), function (b) {
        b.setAttribute('aria-pressed', soundOn); b.setAttribute('aria-label', soundOn ? 'Turn chimes off' : 'Turn chimes on');
      });
      if (soundOn) { ctx(); sound.chime(4, 0.6); }
    },
    /* a small bell: sine + soft overtone, quick attack, long decay */
    chime: function (i, gain) {
      if (!soundOn || get() !== 'light') return;
      var now = performance.now(); if (now - lastChime < 70) return; lastChime = now;
      var c = ctx(); if (!c) return;
      var f = SCALE[((i | 0) % SCALE.length + SCALE.length) % SCALE.length], t = c.currentTime, g = c.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11 * (gain || 1), t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + 1.6);
      g.connect(c.destination);
      [[f, 1], [f * 2.76, 0.18], [f * 5.4, 0.05]].forEach(function (p) {
        var o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.value = p[0]; og.gain.value = p[1];
        o.connect(og); og.connect(g); o.start(t); o.stop(t + 1.7);
      });
    }
  };

  window.Theme = { get: get, set: set, toggle: toggle, on: on, palette: palette, sound: sound, swapSymbols: swapSymbols };

  function init() {
    apply(get());
    // ornaments added later (cards, modals, bursts) follow the theme too
    if ('MutationObserver' in window) new MutationObserver(function (list) {
      if (get() !== 'light') return;
      list.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) { if (n.tagName === 'use') swapSymbols('light', n.parentNode); else if (n.querySelector('use')) swapSymbols('light', n); } }); });
    }).observe(document.body, { childList: true, subtree: true });
    Array.prototype.forEach.call(document.querySelectorAll('.theme-toggle'), function (b) {
      b.addEventListener('click', function () { var r = b.getBoundingClientRect(); toggle({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); });
      b.addEventListener('mouseenter', function () { sound.chime(get() === 'light' ? 5 : 0, 0.5); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.sound-toggle'), function (b) {
      b.setAttribute('aria-pressed', soundOn);
      b.setAttribute('aria-label', soundOn ? 'Turn chimes off' : 'Turn chimes on');
      b.addEventListener('click', function () { sound.set(!soundOn); });
    });
  }
  // loaded at the end of <body>: the markup is already parsed, so apply now (before first paint)
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
