/* ════════════════════════════════════════════════════════════════════
   shadows.js: the page's shadows, the gunfire, and the power to stop time

   window.Shadows = { fire, cast, pausePage, burst, effectState, every, shadowHands,
                      stopTime, stopFor, setSpeed, echo, age, isStopped, timeScale, onTime, hold, setDim }
   · Time powers: cast(name, ms) runs one page-wide power at a time (stop, echo,
     age, slow, fast); pausePage(on) is the Skills crown, which holds the whole
     page until it is pressed again; burst(dir) is Dalet / Aleph's short rewind
     or fast-forward. Only the Skills clock overrides a running power.
   · Ambient (#shadowLayer, behind everything): shadow masses drift at the
     edges of the screen, embers rise through the dark (Midnight) or dust
     through the light (Daybreak), and a pool of shadow follows the cursor.
     When you hover a button, card or clock part, tendrils of shadow reach
     out from the pool toward it.
   · Gunfire (#fireLayer, above everything): fire(x0, y0, x1, y1) draws a
     muzzle flash, a tracer, and an impact: a clock ring with twelve ticks
     and a few brass sparks. Used only where it means something.
   · Stop time: hold Space (a short tap still scrolls the page, as usual),
     press and hold the hero's "stop time" control, or long-press the hero
     clock. Animations pause, colours drain to monochrome except red, and
     every scene reads Shadows.timeScale() (0 while stopped).
   · prefers-reduced-motion: no drifting shadows or tendrils, gunfire is a
     single flash, and time-stop is off.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function light() { return root.getAttribute('data-theme') === 'light'; }
  function snd() { return window.Theme && Theme.sound; }

  /* ═════════ Time: one controller, in layers ═════════
     hold (Space / long-press, while held) > Zayin (the Skills crown: the whole page waits until it is
     pressed again) > one hero power (VII–XI, with an end time) > normal. Only the Skills clock overrides
     a hero power: Zayin pauses everything, Dalet and Aleph play a short burst. Every scene reads
     timeScale(); CSS animations follow through playbackRate (re-applied while time is bent, so new ones
     follow too); anything inside .time-exempt is left alone. */
  var listeners = [], holding = false, paused = false, heldAt = null, eff = null, burstK = 0, burstUntil = 0;
  var stopped = false, speed = 1, cssRate = 1, rateLoop = null, effTimer = null, burstTimer = null, sig = '', echoUntil = 0;
  var POW = { stop: ['VII', 'Stop'], echo: ['VIII', 'Echo'], age: ['IX', 'Age'], slow: ['X', 'Slow'], fast: ['XI', 'Accelerate'] };
  window.__timeScale = 1;
  function timeScale() { return stopped ? 0 : speed; }
  function onTime(fn) { listeners.push(fn); }
  function exempt(a) { var t = a.effect && a.effect.target; return !!(t && t.closest && t.closest('.time-exempt')); }
  function applyRates(k) {
    if (!document.getAnimations) return;
    document.getAnimations().forEach(function (a) {
      if (exempt(a)) return;
      var tr = typeof CSSTransition !== 'undefined' && a instanceof CSSTransition;
      try { a.playbackRate = tr && k <= 0 ? 1 : k; } catch (e) { /* finished */ }
    });
  }
  function fmt(ms) { var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); return m + ':' + ('0' + (s % 60)).slice(-2); }
  function status() {
    var el = document.getElementById('timeStatus'); if (!el) return;
    var now = performance.now();
    if (paused) {
      el.hidden = false; el.className = 'time-status time-exempt held';
      el.querySelector('.ts-num').textContent = 'ז'; el.querySelector('.ts-name').textContent = 'Time held';
      el.querySelector('.ts-left').textContent = 'press the crown to resume';
      el.querySelector('.ts-fill').style.strokeDashoffset = '0';
    } else if (eff) {
      el.hidden = false; el.className = 'time-status time-exempt ' + eff.name;
      el.querySelector('.ts-num').textContent = eff.num; el.querySelector('.ts-name').textContent = eff.label;
      el.querySelector('.ts-left').textContent = fmt(eff.until - now);
      el.querySelector('.ts-fill').style.strokeDashoffset = (100 * (1 - (eff.until - now) / eff.ms)).toFixed(1);
    } else el.hidden = true;
  }
  function recompute() {
    var now = performance.now();
    if (eff && now >= eff.until) eff = null;
    if (burstUntil && now >= burstUntil) { burstUntil = 0; burstK = 0; }
    var name = eff ? eff.name : null, was = stopped;
    stopped = holding || paused || name === 'stop';
    speed = reduce ? 1 : burstUntil ? (burstK > 0 ? 3 : 1) : name === 'slow' ? 0.3 : name === 'fast' ? 2.5 : 1;
    cssRate = stopped ? 0 : reduce ? 1 : burstUntil ? burstK : speed;
    window.__timeScale = timeScale();
    if (stopped && !was) {
      var veil = document.getElementById('timeVeil');
      var c = paused && heldAt ? heldAt : eff && eff.x != null ? eff : { x: innerWidth / 2, y: innerHeight / 2 };
      if (veil) { veil.style.setProperty('--tx', c.x + 'px'); veil.style.setProperty('--ty', c.y + 'px'); }
      if (snd()) snd().tick(1.2);
    }
    root.classList.toggle('time-stop', stopped);
    root.classList.toggle('time-slow', !stopped && speed < 1);
    root.classList.toggle('time-fast', !stopped && speed > 1);
    root.classList.toggle('aged', name === 'age');
    root.classList.toggle('time-held', paused);
    var wasEcho = echoUntil > now;
    echoUntil = name === 'echo' && !reduce ? eff.until : 0;
    if (echoUntil && !wasEcho) { trail = []; if (fx && !fraf) { flast = 0; fraf = requestAnimationFrame(fdraw); } }
    applyRates(cssRate);
    var busy = paused || !!eff || cssRate !== 1;
    if (busy && !rateLoop) rateLoop = setInterval(function () { if (eff && performance.now() >= eff.until) recompute(); else { applyRates(cssRate); status(); } }, 250);
    else if (!busy && rateLoop) { clearInterval(rateLoop); rateLoop = null; }
    status();
    var s = [stopped, speed, name, paused, burstK].join('|');
    if (s !== sig) { sig = s; listeners.forEach(function (fn) { try { fn(stopped); } catch (e) { console.error(e); } }); }
  }
  /* a hero power (VII–XI): replaces the one before it; ignored while Zayin holds the page */
  function cast(name, ms, at) {
    clearTimeout(effTimer);
    if (!name) { eff = null; recompute(); return true; }
    if (paused) return false;
    var p = POW[name] || [name, name];
    eff = { name: name, ms: ms, until: performance.now() + ms, num: p[0], label: p[1], x: at && at.x, y: at && at.y };
    effTimer = setTimeout(recompute, ms + 30);
    recompute(); return true;
  }
  /* Zayin: the whole page waits until the crown is pressed again (it ends any hero power) */
  function pausePage(on, at) { paused = !!on; if (paused) { eff = null; clearTimeout(effTimer); burstUntil = 0; burstK = 0; heldAt = at || null; } recompute(); }
  /* Dalet (-1) and Aleph (+1): end any hero power; a short page-wide rewind or fast-forward */
  function burst(dir) {
    if (paused) return;
    eff = null; clearTimeout(effTimer); clearTimeout(burstTimer);
    if (!reduce) { burstK = dir < 0 ? -1.5 : 3; burstUntil = performance.now() + 1400; burstTimer = setTimeout(recompute, 1430); }
    var sw = document.getElementById('timeSweep');
    if (sw && !reduce) { sw.classList.remove('back', 'ahead'); void sw.offsetWidth; sw.classList.add(dir < 0 ? 'back' : 'ahead'); }
    recompute();
  }
  function effectState() { return { name: eff ? eff.name : null, left: eff ? Math.round(eff.until - performance.now()) : 0, paused: paused, burst: burstUntil > performance.now() ? burstK : 0, scale: timeScale(), css: cssRate }; }
  /* an interval that keeps page time: paused while stopped, slower or faster with Slow / Accelerate */
  function every(ms, fn) {
    var acc = 0, last = performance.now();
    var id = setInterval(function () { var n = performance.now(), d = n - last; last = n; if (document.hidden) return; acc += d * timeScale(); if (acc >= ms) { acc = 0; fn(); } }, 100);
    return { stop: function () { clearInterval(id); }, reset: function () { acc = 0; } };
  }
  // the older calls, kept so every caller still works
  function stopTime(on) { if (reduce && on) return; holding = !!on; recompute(); }
  function stopFor(ms, x, y) { cast('stop', ms || 3000, { x: x, y: y }); }
  function setSpeed(k, ms) { if (k === 1) { if (eff && (eff.name === 'slow' || eff.name === 'fast')) cast(null); return; } cast(k < 1 ? 'slow' : 'fast', ms || 5000); }
  function age(ms) { cast('age', ms || 5000); }
  function echo(ms) { cast('echo', ms || 6000); }
  /* press-and-hold on an element (mouse, touch, pen; Enter/Space when focused) */
  function hold(el, opts) {
    opts = opts || {}; var timer = null, active = false, delay = opts.delay == null ? 0 : opts.delay;
    function start(e) {
      if (reduce) return;
      var x = e.clientX, y = e.clientY;
      if (x == null) { var r = el.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
      timer = setTimeout(function () { timer = null; active = true; stopTime(true, x, y); if (opts.onStart) opts.onStart(); }, delay);
    }
    function end() { if (timer) { clearTimeout(timer); timer = null; } if (active) { active = false; stopTime(false); if (opts.onEnd) opts.onEnd(); } }
    el.addEventListener('pointerdown', function (e) { if (e.button !== 0) return; start(e); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { el.addEventListener(ev, end); });
    if (opts.moveCancels) el.addEventListener('pointermove', function (e) { if (timer && (Math.abs(e.movementX) + Math.abs(e.movementY) > 3)) { clearTimeout(timer); timer = null; } });
    if (opts.keys !== false) {
      el.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); e.stopPropagation(); start({}); } });
      el.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); end(); } });
    }
    return { active: function () { return active; } };
  }
  // Space: hold to stop time; a quick tap scrolls the page as Space always does
  (function spaceKey() {
    var t = null, holding = false, upward = false;
    function inField(el) { return el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A|SUMMARY|VIDEO)$/.test(el.tagName) || el.getAttribute('role') === 'slider' || el.getAttribute('role') === 'button' || el.getAttribute('role') === 'tab'); }
    function modalOpen() { return !!document.querySelector('.modal-overlay.open, .ld-lightbox, .mobile-nav.open'); }
    window.addEventListener('keydown', function (e) {
      if (e.code !== 'Space' && e.key !== ' ') return;
      if (reduce || inField(document.activeElement) || modalOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (e.repeat || t || holding) return;
      upward = e.shiftKey;
      t = setTimeout(function () { t = null; holding = true; stopTime(true); }, 260);
    });
    window.addEventListener('keyup', function (e) {
      if (e.code !== 'Space' && e.key !== ' ') return;
      if (t) { clearTimeout(t); t = null; window.scrollBy({ top: (upward ? -1 : 1) * innerHeight * 0.85, behavior: 'smooth' }); }
      else if (holding) { holding = false; stopTime(false); }
    });
    window.addEventListener('blur', function () { if (holding) { holding = false; stopTime(false); } });
  })();

  /* ═════════ Ambient shadows ═════════ */
  var cv = document.getElementById('shadowLayer'), ctx = cv && cv.getContext('2d');
  var W = 0, H = 0, S = 0.6, masses = [], motes = [], raf = 0, T = 0, last = 0;
  var mx = -999, my = -999, px = -999, py = -999, target = null, reach = 0, tendrils = [];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function resize() {
    if (!cv) return;
    W = Math.ceil(innerWidth * S); H = Math.ceil(innerHeight * S);
    cv.width = W; cv.height = H; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
    masses = [];
    var anchors = [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 1.05], [-0.05, 0.5], [1.05, 0.45]];
    anchors.forEach(function (a) { masses.push({ ax: a[0], ay: a[1], r: rnd(0.32, 0.52), ph: rnd(0, 6.28), sp: rnd(0.04, 0.09), wob: rnd(0.04, 0.09) }); });
    motes = [];
    for (var i = 0, n = Math.round(innerWidth * innerHeight / 42000); i < n; i++) motes.push({ x: Math.random() * W, y: Math.random() * H, v: rnd(0.08, 0.3), r: rnd(0.6, 1.6), ph: rnd(0, 6.28), gold: Math.random() < 0.07, glyph: Math.random() < 0.09 ? ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][Math.random() * 12 | 0] : null });
    tendrils = [];
    for (var k = 0; k < 4; k++) tendrils.push({ off: rnd(-0.5, 0.5), wob: rnd(0, 6.28), w: rnd(5, 9) });
  }
  function glint(c, x, y, r, rot) {   // a four-point star of light
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.beginPath();
    for (var k = 0; k < 8; k++) { var rr = k % 2 ? r * 0.24 : r, a = k / 8 * 6.283; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    c.closePath(); c.fill(); c.restore();
  }
  function nearestEdge(rect, x, y) {
    var cx = Math.max(rect.left, Math.min(x, rect.right)), cy = Math.max(rect.top, Math.min(y, rect.bottom));
    if (cx === x && cy === y) {   // inside: aim at the closest edge
      var dl = x - rect.left, dr = rect.right - x, dt = y - rect.top, db = rect.bottom - y, m = Math.min(dl, dr, dt, db);
      if (m === dl) cx = rect.left; else if (m === dr) cx = rect.right; else if (m === dt) cy = rect.top; else cy = rect.bottom;
    }
    return { x: cx, y: cy };
  }
  function draw(now) {
    raf = 0;
    if (!ctx || document.hidden) return;
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    var ts = timeScale() * (document.documentElement.classList.contains('calm') ? 0.15 : 1); T += dt * ts;   // quick read: barely drifting
    var L = light();
    ctx.clearRect(0, 0, W, H);
    // shadow masses at the edges
    masses.forEach(function (m) {
      var x = (m.ax + Math.sin(T * m.sp + m.ph) * m.wob) * W, y = (m.ay + Math.cos(T * m.sp * 1.3 + m.ph) * m.wob) * H, r = m.r * Math.max(W, H) * (1 + 0.06 * Math.sin(T * 0.3 + m.ph));
      var g = ctx.createRadialGradient(x, y, 0, x, y, r);
      if (L) { g.addColorStop(0, 'rgba(126,196,224,.17)'); g.addColorStop(0.6, 'rgba(91,143,224,.05)'); g.addColorStop(1, 'rgba(126,196,224,0)'); }
      else { g.addColorStop(0, 'rgba(0,0,0,.72)'); g.addColorStop(0.55, 'rgba(0,0,0,.32)'); g.addColorStop(1, 'rgba(0,0,0,0)'); }
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    });
    // embers (Midnight) or dust (Daybreak)
    motes.forEach(function (p) {
      if (L) { p.y += p.v * ts * 0.45; if (p.y > H + 4) { p.y = -4; p.x = Math.random() * W; } }   // Inverse: sparkles drift down
      else { p.y -= p.v * ts; if (p.y < -4) { p.y = H + 4; p.x = Math.random() * W; } }            // Midnight: embers rise
      p.x += Math.sin(T * 0.6 + p.ph) * 0.12 * ts;
      var a = (0.35 + 0.35 * Math.sin(T * 2 + p.ph));
      ctx.fillStyle = L ? (p.gold ? 'rgba(108,196,238,' + a * 0.85 + ')' : 'rgba(47,99,200,' + a * 0.55 + ')') : p.gold ? 'rgba(242,201,76,' + a + ')' : 'rgba(215,38,61,' + a * 0.8 + ')';
      if (L && p.glyph) { glint(ctx, p.x, p.y, (2.4 + p.r * 2.2) * (0.7 + 0.3 * Math.sin(T * 3 + p.ph)), T * 0.4 + p.ph); }
      else if (p.glyph) { ctx.globalAlpha = 0.5; ctx.font = '700 ' + (7 + p.r * 4) * S + 'px Cinzel, serif'; ctx.fillText(p.glyph, p.x, p.y); ctx.globalAlpha = 1; }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
    });
    // the cursor's shadow pool, and tendrils reaching for what you hover
    if (fine && mx > -900) {
      var k = ts ? 0.12 : 0;
      if (px < -900) { px = mx; py = my; }
      px += (mx - px) * k; py += (my - py) * k;
      var cx = px * S, cy = py * S, R = 150 * S;
      var pg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      if (L) { pg.addColorStop(0, 'rgba(126,196,224,.24)'); pg.addColorStop(0.55, 'rgba(126,196,224,.1)'); pg.addColorStop(0.85, 'rgba(108,196,238,.05)'); pg.addColorStop(1, 'rgba(126,196,224,0)'); }
      else { pg.addColorStop(0, 'rgba(0,0,0,.55)'); pg.addColorStop(0.62, 'rgba(0,0,0,.28)'); pg.addColorStop(0.82, 'rgba(163,16,31,.12)'); pg.addColorStop(1, 'rgba(163,16,31,0)'); }
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.fill();
      reach += ((target ? 1 : 0) - reach) * (ts ? 0.1 : 0);
      if (reach > 0.02 && target) {
        var rect = target.getBoundingClientRect(), e = nearestEdge(rect, px, py), ex = e.x * S, ey = e.y * S;
        var dx = ex - cx, dy = ey - cy, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
        ctx.lineCap = 'round';
        tendrils.forEach(function (td, i) {
          var f = reach * (0.75 + 0.25 * Math.sin(T * 3 + td.wob)), tx = cx + dx * f + nx * td.off * 30 * S, ty = cy + dy * f + ny * td.off * 30 * S;
          var bx = cx + dx * 0.5 * f + nx * Math.sin(T * 2.2 + td.wob) * 34 * S, by = cy + dy * 0.5 * f + ny * Math.sin(T * 2.2 + td.wob) * 34 * S;
          ctx.strokeStyle = L ? 'rgba(126,196,224,.3)' : 'rgba(163,16,31,.28)'; ctx.lineWidth = td.w * S * (L ? 0.9 : 1) + 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(bx, by, tx, ty); ctx.stroke();
          ctx.strokeStyle = L ? 'rgba(47,99,200,.4)' : 'rgba(0,0,0,.8)'; ctx.lineWidth = td.w * S * (L ? 0.3 : 1);   // Inverse: rays of light
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(bx, by, tx, ty); ctx.stroke();
        });
      }
    }
    if (!reduce) raf = requestAnimationFrame(draw);
  }
  function kick() { if (!raf && ctx && !document.hidden) raf = requestAnimationFrame(draw); }
  if (cv) {
    resize(); kick();
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { resize(); kick(); }, 150); });
    document.addEventListener('visibilitychange', kick);
    if (window.Theme) Theme.on(kick);
    if (fine && !reduce) {
      var REACH = 'a, button, .p-card, .skill-reader, .lg-cell, [role="slider"], .ck-numg, .dl-num, .sc-num, .cert-slide, .contact-method';
      document.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
      document.addEventListener('mouseover', function (e) { target = e.target.closest ? e.target.closest(REACH) : null; });
      document.addEventListener('mouseleave', function () { mx = my = -999; px = py = -999; target = null; });
    }
  }
  function setDim(on) { if (cv) cv.classList.toggle('dim', !!on); }

  /* ═════════ Gunfire ═════════ */
  var fc = document.getElementById('fireLayer'), fx = fc && fc.getContext('2d'), fdpr = 1, effects = [], fraf = 0, flast = 0;
  function fresize() { if (!fc) return; fdpr = Math.min(window.devicePixelRatio || 1, 2); fc.width = innerWidth * fdpr; fc.height = innerHeight * fdpr; }
  if (fc) { fresize(); window.addEventListener('resize', fresize); }
  function fire(x0, y0, x1, y1, opts) {
    opts = opts || {};
    if (!fx) { if (opts.onImpact) opts.onImpact(); return; }
    if (!opts.quiet && snd()) snd().shot();
    var dist = Math.hypot(x1 - x0, y1 - y0), travel = reduce ? 0 : Math.min(0.16, 0.05 + dist / 5200);
    var e = { x0: x0, y0: y0, x1: x1, y1: y1, a: Math.atan2(y1 - y0, x1 - x0), t: 0, travel: travel, hit: false, onImpact: opts.onImpact, sparks: [], smoke: [] };
    if (!reduce) {
      for (var i = 0; i < 12; i++) { var sa = Math.random() * 6.283, sv = 80 + Math.random() * 220; e.sparks.push({ x: x1, y: y1, vx: Math.cos(sa) * sv, vy: Math.sin(sa) * sv - 60, life: 0.35 + Math.random() * 0.4 }); }
      for (var j = 0; j < 5; j++) e.smoke.push({ x: x0, y: y0, vx: Math.cos(e.a) * (20 + Math.random() * 40) + (Math.random() - 0.5) * 30, vy: Math.sin(e.a) * (20 + Math.random() * 40) - 10 - Math.random() * 20, r: 6 + Math.random() * 8 });
    }
    effects.push(e);
    if (!fraf) { flast = 0; fraf = requestAnimationFrame(fdraw); }
    return e;
  }
  var trail = [];
  /* the sword's cut (Inverse): a crescent of light across the target, a pink inner edge, star shards */
  function slash(x, y, ang, opts) {
    opts = opts || {};
    if (!fx || reduce) { if (opts.onImpact) setTimeout(opts.onImpact, 0); return null; }
    if (snd()) snd().tick(1.1);
    var e = { kind: 'slash', x: x, y: y, a: ang, t: 0, hit: false, onImpact: opts.onImpact, shards: [] };
    for (var i = 0; i < 16; i++) { var sa = ang - 1.5708 + (Math.random() - 0.5) * 2.4, sv = 70 + Math.random() * 220; e.shards.push({ x: x, y: y, vx: Math.cos(sa) * sv, vy: Math.sin(sa) * sv, r: 2.2 + Math.random() * 3.8, life: 0.45 + Math.random() * 0.5, pink: Math.random() < 0.22, rot: Math.random() * 6 }); }
    effects.push(e);
    if (!fraf) { flast = 0; fraf = requestAnimationFrame(fdraw); }
    return e;
  }
  function drawSlash(e, dt) {
    var t = e.t;
    if (t >= 0.1 && !e.hit) { e.hit = true; if (e.onImpact) setTimeout(e.onImpact, 0); }
    var grow = Math.min(1, t / 0.16), fade = t < 0.22 ? 1 : Math.max(0, 1 - (t - 0.22) / 0.4), R = 70;
    fx.save(); fx.translate(e.x, e.y); fx.rotate(e.a); fx.lineCap = 'round';
    var a0 = -1.5708 - 1.25, a1 = a0 + 2.5 * grow;
    [[18, 'rgba(126,196,224,' + 0.4 * fade + ')', R], [6, 'rgba(255,255,255,' + fade + ')', R], [2.2, 'rgba(47,99,200,' + 0.9 * fade + ')', R + 3], [1.6, 'rgba(108,196,238,' + 0.9 * fade + ')', R - 5]].forEach(function (s) {
      fx.strokeStyle = s[1]; fx.lineWidth = s[0]; fx.beginPath(); fx.arc(0, R * 0.92, s[2], a0, a1); fx.stroke();
    });
    fx.restore();
    e.shards.forEach(function (s) {
      if (t > s.life) return; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.94; s.vy *= 0.94; s.rot += dt * 6;
      fx.fillStyle = s.pink ? 'rgba(108,196,238,' + (1 - t / s.life) + ')' : 'rgba(47,99,200,' + (1 - t / s.life) + ')';
      glint(fx, s.x, s.y, s.r, s.rot);
    });
    return t < 1;
  }
  document.addEventListener('mousemove', function (e) { if (echoUntil > performance.now()) { trail.push({ x: e.clientX, y: e.clientY }); if (trail.length > 64) trail.shift(); } }, { passive: true });
  function drawEcho(L) {
    var left = echoUntil - performance.now(); if (left <= 0) { trail = []; return false; }
    var fade = Math.min(1, left / 800);
    for (var i = trail.length - 1, n = 0; i >= 0 && n < 7; i -= 8, n++) {
      var p = trail[i], a = (1 - n / 7) * 0.55 * fade, r = 14 + n * 2.5;
      fx.fillStyle = L ? 'rgba(126,196,224,' + a * 0.4 + ')' : 'rgba(0,0,0,' + a + ')';
      fx.beginPath(); fx.arc(p.x, p.y, r, 0, 6.283); fx.fill();
      fx.strokeStyle = L ? 'rgba(47,99,200,' + a + ')' : 'rgba(215,38,61,' + a + ')'; fx.lineWidth = 1.2; fx.beginPath(); fx.arc(p.x, p.y, r + 3, 0, 6.283); fx.stroke();
      fx.strokeStyle = L ? 'rgba(108,196,238,' + a * 0.8 + ')' : 'rgba(217,165,32,' + a * 0.7 + ')'; fx.beginPath(); fx.moveTo(p.x, p.y - r * 0.7); fx.lineTo(p.x, p.y); fx.lineTo(p.x + r * 0.45, p.y + r * 0.25); fx.stroke();
    }
    return true;
  }
  function fdraw(now) {
    fraf = 0;
    var dt = Math.min(0.05, (now - (flast || now)) / 1000); flast = now;
    var L = light(), ts = 1;   // shots fly in real time whatever the page is doing, so a tapped power always lands
    var C = L ? { f0: '255,255,255', f1: '126,196,224', f2: '47,99,200', t0: '47,99,200', t1: '47,99,200', head: '#FFFFFF', ring: '47,99,200', tick: '108,196,238', hole: '126,196,224', spark: '108,196,238', n: 24 }
              : { f0: '255,250,230', f1: '242,201,76', f2: '215,38,61', t0: '215,38,61', t1: '242,201,76', head: '#FFF4D6', ring: '217,165,32', tick: '215,38,61', hole: '255,120,60', spark: '242,201,76', n: 12 };
    fx.setTransform(fdpr, 0, 0, fdpr, 0, 0); fx.clearRect(0, 0, innerWidth, innerHeight);
    effects = effects.filter(function (e) {
      e.t += dt * ts;
      if (e.kind === 'slash') return drawSlash(e, dt);
      var t = e.t, head = e.travel ? Math.min(1, t / e.travel) : 1;
      if (head >= 1 && !e.hit) { e.hit = true; e.hitT = t; if (e.onImpact) setTimeout(e.onImpact, 0); }
      // muzzle flash: a gold-white star along the barrel
      if (t < 0.12 && !reduce) {
        var f = 1 - t / 0.12; fx.save(); fx.translate(e.x0, e.y0); fx.rotate(e.a);
        var mg = fx.createRadialGradient(0, 0, 0, 0, 0, 30 * f + 8);
        mg.addColorStop(0, 'rgba(' + C.f0 + ',' + f + ')'); mg.addColorStop(0.4, 'rgba(' + C.f1 + ',' + 0.9 * f + ')'); mg.addColorStop(1, 'rgba(' + C.f2 + ',0)');
        fx.fillStyle = mg; fx.beginPath(); fx.moveTo(0, -9 * f); fx.lineTo(46 * f + 10, 0); fx.lineTo(0, 9 * f); fx.lineTo(-8, 0); fx.closePath(); fx.fill();
        fx.beginPath(); fx.arc(0, 0, 16 * f + 4, 0, 6.283); fx.fill(); fx.restore();
      }
      // smoke at the muzzle
      e.smoke.forEach(function (s) { s.x += s.vx * dt * ts; s.y += s.vy * dt * ts; s.r += 18 * dt * ts; s.vx *= 0.96; s.vy *= 0.96;
        var a = Math.max(0, 0.32 - t * 0.35); fx.fillStyle = L ? 'rgba(170,200,230,' + a + ')' : 'rgba(30,22,22,' + a * 1.6 + ')'; fx.beginPath(); fx.arc(s.x, s.y, s.r, 0, 6.283); fx.fill(); });
      // tracer
      if (e.travel && t < e.travel + 0.28) {
        var tail = Math.max(0, (t - e.travel * 0.4) / e.travel), hx = e.x0 + (e.x1 - e.x0) * head, hy = e.y0 + (e.y1 - e.y0) * head;
        var tx = e.x0 + (e.x1 - e.x0) * Math.min(head, tail), ty = e.y0 + (e.y1 - e.y0) * Math.min(head, tail);
        var fade = t > e.travel ? 1 - (t - e.travel) / 0.28 : 1;
        var tg = fx.createLinearGradient(tx, ty, hx, hy); tg.addColorStop(0, 'rgba(' + C.t0 + ',0)'); tg.addColorStop(1, 'rgba(' + C.t1 + ',' + fade + ')');
        fx.strokeStyle = tg; fx.lineWidth = 2.4; fx.lineCap = 'round'; fx.beginPath(); fx.moveTo(tx, ty); fx.lineTo(hx, hy); fx.stroke();
        if (head < 1) { fx.fillStyle = C.head; fx.beginPath(); fx.arc(hx, hy, 2.6, 0, 6.283); fx.fill(); }
      }
      // impact: a clock ring with twelve ticks, sparks, an ember
      if (e.hit) {
        var it = t - e.hitT, p = Math.min(1, it / 0.55), r = 8 + 46 * (1 - Math.pow(1 - p, 3)), al = 1 - p;
        if (reduce) { fx.fillStyle = 'rgba(' + C.spark + ',' + al + ')'; fx.beginPath(); fx.arc(e.x1, e.y1, 14, 0, 6.283); fx.fill(); }
        else {
          fx.strokeStyle = 'rgba(' + C.ring + ',' + al + ')'; fx.lineWidth = 1.6; fx.beginPath(); fx.arc(e.x1, e.y1, r, 0, 6.283); fx.stroke();
          fx.strokeStyle = 'rgba(' + C.tick + ',' + al + ')'; fx.lineWidth = 1;
          for (var k = 0; k < C.n; k++) { var ka = k / C.n * 6.283 - 1.5708 + p * 0.5, kk = k % 3 ? 0.86 : 0.76;
            fx.beginPath(); fx.moveTo(e.x1 + Math.cos(ka) * r * kk, e.y1 + Math.sin(ka) * r * kk); fx.lineTo(e.x1 + Math.cos(ka) * r, e.y1 + Math.sin(ka) * r); fx.stroke(); }
          var hole = Math.max(0, 1 - it / 1.1); fx.fillStyle = 'rgba(' + C.hole + ',' + hole * 0.9 + ')'; fx.beginPath(); fx.arc(e.x1, e.y1, 3.2, 0, 6.283); fx.fill();
          e.sparks.forEach(function (s) { if (it > s.life) return; s.x += s.vx * dt * ts; s.y += s.vy * dt * ts; s.vy += 520 * dt * ts; s.vx *= 0.97;
            fx.fillStyle = 'rgba(' + C.spark + ',' + (1 - it / s.life) + ')'; fx.fillRect(s.x - 1, s.y - 1, 2.2, 2.2); });
        }
        return it < 1.2;
      }
      return true;
    });
    var echoing = drawEcho(L);
    if (effects.length || echoing) fraf = requestAnimationFrame(fdraw);
    else fx.clearRect(0, 0, innerWidth, innerHeight);
  }
  // keep the frozen bullet drawn while time is stopped; resume on release
  onTime(function () { if (effects.length && !fraf) { flast = 0; fraf = requestAnimationFrame(fdraw); } });

  /* ═════════ Shadow hands: long arms of shadow climb up out of the dark and claw at the dial's rim ═════════
     Six arms rise from below the screen. Each hand grips the rim on the lower-left or lower-right
     arc, its fingers hooked over the beaded case (never past radius 500, so the numerals stay clear).
     Now and then one lets go, reaches along the rim with its claws open and grabs again. The nearest
     free hand reaches for the cursor; a click or a shot makes them all clench and slip, then climb back.
     Silhouettes go to an offscreen canvas, then: a cast shadow on the dial, a crimson rim light
     (Midnight) and the body. Units are dial units (the dial is 1200 wide). */
  function shadowHands(canvas, stage) {
    var c = canvas.getContext('2d'), off = document.createElement('canvas'), oc = off.getContext('2d');
    var W = 0, H = 0, dpr = 1, raf = 0, running = false, last = 0, T = 0, px = -999, py = -999, recoilT = 0, recoil = 0, minTip = 999;
    var G = { cx: 0, cy: 0, k: 1 };
    var HOMES = [108, 128, 148, 212, 232, 252], RIM = 566, LU = 330, LF = 300, HAND_R = RIM + 70;
    var FL = [70, 80, 72, 56], FS = [0.45, 0.31, 0.24], FW = [11, 9, 7.2];
    var hands = HOMES.map(function (a, i) {
      return { home: a, gA: a, from: a, to: a, phase: 'grip', t: 0, curl: 1, lift: 0, hook: 0, next: 1.2 + i * 0.8 + Math.random() * 2.5, m: a < 180 ? 1 : -1, seed: Math.random() * 6.28, pull: 0, shake: 0 };
    });
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function ease(t) { t = Math.max(0, Math.min(1, t)); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function dirOf(a) { var t = a * Math.PI / 180; return { x: Math.sin(t), y: -Math.cos(t) }; }
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.25); W = canvas.clientWidth; H = canvas.clientHeight;
      [canvas, off].forEach(function (cv) { cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr)); });
    }
    function geom() {
      if (!stage) { G.cx = W / 2; G.cy = H / 2; G.k = Math.min(W, H) / 1200; return; }
      var sr = stage.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
      G.cx = sr.left + sr.width / 2 - cr.left; G.cy = sr.top + sr.height / 2 - cr.top; G.k = sr.width / 1200;
    }
    function pt(a, r) { var d = dirOf(a); return { x: G.cx + d.x * r * G.k, y: G.cy + d.y * r * G.k }; }
    // a tapered limb segment with round ends
    function limb(x0, y0, x1, y1, w0, w1) {
      var a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a);
      oc.beginPath();
      oc.moveTo(x0 + nx * w0 / 2, y0 + ny * w0 / 2); oc.lineTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2);
      oc.arc(x1, y1, w1 / 2, a + Math.PI / 2, a - Math.PI / 2, true);
      oc.lineTo(x0 - nx * w0 / 2, y0 - ny * w0 / 2);
      oc.arc(x0, y0, w0 / 2, a - Math.PI / 2, a + Math.PI / 2, true);
      oc.fill();
    }
    function blob(x, y, r) { oc.beginPath(); oc.arc(x, y, r, 0, 6.283); oc.fill(); }
    function claw(x, y, a, len, w) {
      var nx = -Math.sin(a), ny = Math.cos(a);
      oc.beginPath(); oc.moveTo(x + nx * w / 2, y + ny * w / 2);
      oc.quadraticCurveTo(x + Math.cos(a) * len * 0.6 + nx * w * 0.35, y + Math.sin(a) * len * 0.6 + ny * w * 0.35, x + Math.cos(a) * len, y + Math.sin(a) * len);
      oc.lineTo(x - nx * w / 2, y - ny * w / 2); oc.fill();
    }
    function finger(x, y, a, L, wk, curl, hook, m) {
      for (var j = 0; j < 3; j++) {
        var fs = 1 - curl * [0.15, 0.6, 0.74][j], len = L * FS[j] * fs * G.k, w = FW[j] * wk * G.k;
        a += m * (curl * [0.04, 0.16, 0.2][j] + hook * [0.05, 0.42, 0.55][j]);
        var x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len;
        limb(x, y, x1, y1, w * 1.05, w * 0.9);
        blob(x, y, w * 0.6);
        x = x1; y = y1;
      }
      var cl = (16 - curl * 12) * G.k;
      claw(x, y, a + m * hook * 0.35, cl, FW[2] * wk * 0.9 * G.k);
      var tip = { x: x + Math.cos(a) * cl, y: y + Math.sin(a) * cl };
      var r = Math.hypot(tip.x - G.cx, tip.y - G.cy) / G.k; if (r < minTip) minTip = r;
    }
    function arm(hd) {
      var k = G.k, d = dirOf(hd.gA), home = dirOf(hd.home);
      // the shoulder: below and outward of the home grip, about 0.82 of the arm's length away
      var hw = pt(hd.home, HAND_R), bx = home.x * 0.3, by = home.y * 0.3 + 1, bl = Math.hypot(bx, by);
      var B = { x: hw.x + bx / bl * 0.93 * (LU + LF) * k, y: hw.y + by / bl * 0.93 * (LU + LF) * k };
      var heave = Math.sin(T * 1.6 + hd.seed) * 7 * k * (hd.phase === 'grip' ? 1 : 0.3);   // hauling up
      B.x += home.x * heave; B.y += home.y * heave;
      var r = HAND_R + hd.lift * 64 + recoil * 70, Wr = pt(hd.gA, r);
      Wr.y += recoil * 70 * k;
      var tr = hd.phase === 'grip' ? 1.3 : 0.4;   // a tremble while it holds on
      Wr.x += Math.sin(T * 23 + hd.seed) * tr * k + hd.shake * Math.sin(T * 60) * 4 * k; Wr.y += Math.cos(T * 19 + hd.seed) * tr * k;
      var ha = Math.atan2(-d.y, -d.x) + hd.m * 0.14;   // the hand points in over the rim
      if (hd.pull > 0.01) {   // reach for the cursor
        Wr.x += (px - Wr.x) * 0.3 * hd.pull; Wr.y += (py - Wr.y) * 0.3 * hd.pull;
        var ca = Math.atan2(py - Wr.y, px - Wr.x), dd = ((ca - ha + Math.PI * 3) % (Math.PI * 2)) - Math.PI; ha += dd * hd.pull;
      }
      // two-bone IK: elbow bends away from the dial
      var Lu = LU * k, Lf = LF * k, dx = Wr.x - B.x, dy = Wr.y - B.y, dist = Math.min(Math.hypot(dx, dy), Lu + Lf - 1);
      var base = Math.atan2(dy, dx), a = Math.acos(Math.max(-1, Math.min(1, (Lu * Lu + dist * dist - Lf * Lf) / (2 * Lu * dist))));
      var e1 = { x: B.x + Math.cos(base + a) * Lu, y: B.y + Math.sin(base + a) * Lu }, e2 = { x: B.x + Math.cos(base - a) * Lu, y: B.y + Math.sin(base - a) * Lu };
      var E = Math.hypot(e1.x - G.cx, e1.y - G.cy) > Math.hypot(e2.x - G.cx, e2.y - G.cy) ? e1 : e2;
      var fa = Math.atan2(Wr.y - E.y, Wr.x - E.x); Wr = { x: E.x + Math.cos(fa) * Lf, y: E.y + Math.sin(fa) * Lf };
      // arm: upper arm with a lean bulge, bony elbow, a forearm that thins to the wrist
      limb(B.x, B.y, E.x, E.y, 50 * k, 32 * k);
      var mx = B.x + (E.x - B.x) * 0.42, my = B.y + (E.y - B.y) * 0.42; oc.beginPath(); oc.ellipse(mx, my, 0.3 * Lu, 28 * k, Math.atan2(E.y - B.y, E.x - B.x), 0, 6.283); oc.fill();
      blob(E.x, E.y, 17 * k);
      limb(E.x, E.y, Wr.x, Wr.y, 32 * k, 15 * k);
      var fx = E.x + (Wr.x - E.x) * 0.3, fy = E.y + (Wr.y - E.y) * 0.3; oc.beginPath(); oc.ellipse(fx, fy, 0.26 * Lf, 19 * k, fa, 0, 6.283); oc.fill();
      blob(Wr.x, Wr.y, 9.5 * k);
      // palm: narrow at the wrist, wide at the knuckles
      var hx = Math.cos(ha), hy = Math.sin(ha), nx = -hy, ny = hx, PL = 60 * k, K = { x: Wr.x + hx * PL, y: Wr.y + hy * PL };
      oc.beginPath();
      oc.moveTo(Wr.x + nx * 11 * k, Wr.y + ny * 11 * k); oc.quadraticCurveTo(Wr.x + hx * PL * 0.5 + nx * 22 * k, Wr.y + hy * PL * 0.5 + ny * 22 * k, K.x + nx * 20 * k, K.y + ny * 20 * k);
      oc.lineTo(K.x - nx * 20 * k, K.y - ny * 20 * k);
      oc.quadraticCurveTo(Wr.x + hx * PL * 0.5 - nx * 20 * k, Wr.y + hy * PL * 0.5 - ny * 20 * k, Wr.x - nx * 11 * k, Wr.y - ny * 11 * k);
      oc.closePath(); oc.fill();
      var open = 1 - hd.curl, m = hd.m;
      [-15, -5, 5, 15].forEach(function (o, f) {
        var bxk = K.x + nx * o * m * k - hx * (f === 0 || f === 3 ? 4 : 0) * k, byk = K.y + ny * o * m * k - hy * (f === 0 || f === 3 ? 4 : 0) * k;
        blob(bxk, byk, 6.4 * k);
        var spread = [-0.17, -0.05, 0.07, 0.2][f] * m * (0.5 + 1.7 * open);
        finger(bxk, byk, ha + spread, FL[f], f === 3 ? 0.86 : 1, hd.curl, hd.hook, -m);
      });
      // thumb: two segments, angled off the side of the palm
      var tx = Wr.x + hx * 20 * k - nx * 14 * m * k, ty = Wr.y + hy * 20 * k - ny * 14 * m * k, ta = ha - m * (0.55 + 0.5 * open);
      var t1 = { x: tx + Math.cos(ta) * 30 * k, y: ty + Math.sin(ta) * 30 * k };
      limb(tx, ty, t1.x, t1.y, 13 * k, 10 * k); blob(t1.x, t1.y, 6 * k);
      var ta2 = ta + m * (0.25 + hd.curl * 0.5), t2l = (24 - hd.curl * 10) * k, t2 = { x: t1.x + Math.cos(ta2) * t2l, y: t1.y + Math.sin(ta2) * t2l };
      limb(t1.x, t1.y, t2.x, t2.y, 9.5 * k, 7.5 * k);
      claw(t2.x, t2.y, ta2, (12 - hd.curl * 8) * k, 6.5 * k);
    }
    function step(hd, dt) {
      hd.t += dt;
      var busy = hands.filter(function (h) { return h.phase !== 'grip'; }).length;
      if (hd.phase === 'grip') {
        hd.curl += (1 - hd.curl) * Math.min(1, dt * 10); hd.lift += (0 - hd.lift) * Math.min(1, dt * 8); hd.hook += (0 - hd.hook) * Math.min(1, dt * 6);
        hd.shake = Math.max(0, hd.shake - dt * 3);
        if (hd.t > hd.next && busy < 2 && hd.pull < 0.2 && !recoil) {
          hd.phase = 'release'; hd.t = 0; hd.from = hd.gA;
          var to; do { to = hd.home + rnd(-11, 11); } while (Math.abs(to - hd.gA) < 5); hd.to = to;
        }
      } else if (hd.phase === 'release') {
        var p = Math.min(1, hd.t / 0.32); hd.curl = 1 - 0.85 * ease(p); hd.lift = 0.6 * ease(p); hd.hook = 0.4 * p;
        if (p >= 1) { hd.phase = 'reach'; hd.t = 0; }
      } else if (hd.phase === 'reach') {
        var q = Math.min(1, hd.t / 0.9); hd.gA = hd.from + (hd.to - hd.from) * ease(q); hd.lift = 0.6 + 0.4 * Math.sin(q * Math.PI) - 0.25 * q; hd.curl = 0.28; hd.hook = 0.4 + 0.6 * Math.sin(q * Math.PI);
        if (q >= 1) { hd.phase = 'clench'; hd.t = 0; }
      } else if (hd.phase === 'clench') {
        var r = Math.min(1, hd.t / 0.22), e = 1 - Math.pow(1 - r, 3); hd.curl = 0.15 + 0.85 * e; hd.lift = 0.35 * (1 - e); hd.hook = 0.6 * (1 - e);
        if (r >= 1) { hd.phase = 'grip'; hd.t = 0; hd.next = rnd(3, 7); hd.shake = 1; }
      }
    }
    function draw(t) {
      raf = 0;
      var dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
      var k = timeScale(); T += dt * k;
      var L = light();
      if (L) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); if (running && !reduce) raf = requestAnimationFrame(draw); return; }
      geom();
      // recoil: everyone clenches and slips, then climbs back
      var want = recoilT > performance.now() ? 1 : 0; recoil += (want - recoil) * Math.min(1, dt * (want ? 9 : 2.2)) * (k ? 1 : 0);
      // the free hand nearest the cursor reaches for it
      var near = null, nd = 1e9;
      if (px > -900) hands.forEach(function (hd) { var w = pt(hd.gA, HAND_R), d = Math.hypot(px - w.x, py - w.y); if (d < nd) { nd = d; near = hd; } });
      hands.forEach(function (hd) {
        var pw = hd === near && nd < 320 * Math.max(0.6, G.k) && !recoil ? 1 - nd / (320 * Math.max(0.6, G.k)) * 0.5 : 0;
        hd.pull += (pw - hd.pull) * Math.min(1, dt * 5) * (k ? 1 : 0);
        if (hd.pull > 0.05) { hd.curl += (0.2 - hd.curl) * hd.pull * Math.min(1, dt * 6); hd.hook += (1 - hd.hook) * hd.pull * Math.min(1, dt * 6); }
        if (recoil > 0.05) hd.curl += (1 - hd.curl) * recoil;
        step(hd, dt * k);
      });
      minTip = 999;
      oc.setTransform(dpr, 0, 0, dpr, 0, 0); oc.clearRect(0, 0, W, H);
      oc.fillStyle = L ? '#FCFEFF' : '#040203';
      hands.forEach(arm);
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
      // the pool of shadow along the bottom
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      var pool = c.createLinearGradient(0, H, 0, H * 0.86);
      pool.addColorStop(0, L ? 'rgba(126,196,224,.3)' : 'rgba(0,0,0,.8)'); pool.addColorStop(1, L ? 'rgba(126,196,224,0)' : 'rgba(0,0,0,0)');
      c.fillStyle = pool; c.fillRect(0, H * 0.86, W, H * 0.14);
      [0, W].forEach(function (x) {   // deeper pools in the corners, where the arms come from
        var g = c.createRadialGradient(x, H, 0, x, H, H * 0.42);
        g.addColorStop(0, L ? 'rgba(126,196,224,.26)' : 'rgba(0,0,0,.75)'); g.addColorStop(1, L ? 'rgba(126,196,224,0)' : 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(x ? W - H * 0.42 : 0, H * 0.58, H * 0.42, H * 0.42);
      });
      c.setTransform(1, 0, 0, 1, 0, 0);
      // cast shadow onto the dial (draw the image far away so only its shadow lands here)
      var BIG = canvas.width + 200;
      c.save(); c.shadowColor = L ? 'rgba(30,63,148,.24)' : 'rgba(0,0,0,.55)'; c.shadowBlur = 16 * dpr; c.shadowOffsetX = BIG + 16 * dpr; c.shadowOffsetY = 22 * dpr;
      c.drawImage(off, -BIG, 0); c.restore();
      // the body, with a thin crimson rim light on its upper edges (a hard offset shadow, Midnight only)
      c.save();
      if (L) { c.shadowColor = 'rgba(80,170,220,.9)'; c.shadowBlur = 3 * dpr; c.shadowOffsetX = -1.2 * dpr; c.shadowOffsetY = -1.6 * dpr; }   // Inverse: an ice-blue rim of light
      else { c.shadowColor = 'rgba(196,26,48,.6)'; c.shadowBlur = 0; c.shadowOffsetX = -1.4 * dpr; c.shadowOffsetY = -1.8 * dpr; }
      c.globalAlpha = 0.97; c.drawImage(off, 0, 0); c.restore();
      if (running && !reduce) raf = requestAnimationFrame(draw);
    }
    function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(draw); } }
    resize(); window.addEventListener('resize', function () { resize(); kick(); });
    if (window.Theme) Theme.on(kick);
    var host = canvas.parentElement;
    host.addEventListener('pointermove', function (e) { var r = canvas.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; });
    host.addEventListener('pointerleave', function () { px = py = -999; });
    host.addEventListener('pointerdown', function () { recoilT = performance.now() + 900; });
    return {
      start: function () { running = true; kick(); }, stop: function () { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
      recoil: function () { recoilT = performance.now() + 900; },
      state: function () { return { running: running, hidden: light(), rise: 1, grips: hands.filter(function (h) { return h.phase === 'grip'; }).length, phases: hands.map(function (h) { return h.phase; }).join(','), minTip: Math.round(minTip) }; }
    };
  }

  /* ═════════ Wings (Inverse): two wings of light sweep out from behind the clock ═════════
     drawWing paints one wing: primaries (long blade feathers), secondaries, coverts; side = 1 right,
     -1 left; u = px per unit (the dial is 1200 units wide); spread ≈ 1 open; t drives the flutter.
     Shared with theme.js for the switch into Inverse. */
  function feather(c, L, w, bend, pinkTip, a, round) {
    // a blade feather along +x (round = a covert with a soft rounded tip), curving a little toward the tip
    var g = c.createLinearGradient(0, 0, L, 0);
    g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(0.55, 'rgba(244,250,254,' + 0.98 * a + ')');
    g.addColorStop(1, pinkTip ? 'rgba(226,244,253,' + 0.97 * a + ')' : 'rgba(206,231,248,' + 0.96 * a + ')');
    c.beginPath(); c.moveTo(0, -w * 0.32);
    if (round) { c.bezierCurveTo(L * 0.4, -w * 0.95, L * 1.02, -w * 0.75, L, 0); c.bezierCurveTo(L * 1.02, w * 0.7, L * 0.4, w * 0.85, 0, w * 0.32); }
    else { c.bezierCurveTo(L * 0.35, -w * 1.02, L * 0.78, -w * 0.8 - bend, L, -bend * 1.3); c.bezierCurveTo(L * 0.8, w * 0.4 - bend * 0.5, L * 0.38, w * 0.8, 0, w * 0.32); }
    c.closePath(); c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(105,175,222,' + 0.9 * a + ')'; c.lineWidth = 1.15; c.stroke();
    if (round) return;
    c.strokeStyle = 'rgba(47,99,200,' + 0.3 * a + ')'; c.lineWidth = 0.9;   // the shaft
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.55, -w * 0.16 - bend * 0.3, L * 0.95, -bend * 1.2); c.stroke();
    c.strokeStyle = 'rgba(126,196,224,' + 0.28 * a + ')'; c.lineWidth = 0.7;   // barbs
    for (var k = 1; k <= 5; k++) { var x = L * (0.14 + k * 0.13); c.beginPath(); c.moveTo(x, -w * 0.1 - bend * k * 0.05); c.lineTo(x + L * 0.06, -w * 0.62); c.stroke(); }
  }
  /* one wing (right side; mirrored for the left), in dial units: an arm rises from behind the clock
     to a wrist; primaries fan up from the wrist, secondaries hang outward along the arm, two rows of
     rounded coverts dress the arm */
  var ARM = { cx: 40, cy: -300, wx: 250, wy: -330 };
  function armAt(s) { var m = 1 - s; return { x: 2 * m * s * ARM.cx + s * s * ARM.wx, y: 2 * m * s * ARM.cy + s * s * ARM.wy, a: Math.atan2(2 * m * (ARM.cy) + 2 * s * (ARM.wy - ARM.cy), 2 * m * (ARM.cx) + 2 * s * (ARM.wx - ARM.cx)) * 180 / Math.PI }; }
  var WING = (function () {
    var f = [], i;
    for (i = 0; i < 10; i++) f.push({ tier: 1, s: 1 - i * 0.012, ang: -64 + i * 7.2, len: 470 - Math.abs(i - 2.5) * 22, w: 46, pink: i >= 8, spreadK: 1 });            // primaries
    for (i = 0; i < 11; i++) f.push({ tier: 0, s: 0.93 - i * 0.075, ang: 8 + i * 5.4, len: 360 - i * 14, w: 42, spreadK: 0.55 });                                   // secondaries
    for (i = 0; i < 13; i++) f.push({ tier: 2, s: 0.08 + i * 0.072, rel: 74, len: 150 - Math.abs(i - 8) * 4, w: 34, round: true, spreadK: 0.25 });                    // greater coverts
    for (i = 0; i < 14; i++) f.push({ tier: 3, s: 0.04 + i * 0.07, rel: 58, len: 82, w: 26, round: true, spreadK: 0.15 });                                            // lesser coverts
    return f;
  })();
  function drawWing(c, rx, ry, side, u, spread, t, alpha, lean) {
    c.save(); c.translate(rx, ry); c.scale(side, 1); c.rotate((lean || 0) * Math.PI / 180);
    var a = alpha == null ? 1 : alpha;
    var hz = c.createRadialGradient(ARM.wx * 0.4 * u, ARM.wy * 0.5 * u, 0, ARM.wx * 0.4 * u, ARM.wy * 0.5 * u, 320 * u);   // a haze of light behind the wing
    hz.addColorStop(0, 'rgba(255,255,255,' + 0.7 * a + ')'); hz.addColorStop(1, 'rgba(214,236,250,0)');
    c.fillStyle = hz; c.beginPath(); c.arc(ARM.wx * 0.4 * u, ARM.wy * 0.5 * u, 320 * u, 0, 6.283); c.fill();
    for (var tier = 0; tier < 4; tier++) WING.forEach(function (f, i) {
      if (f.tier !== tier) return;
      var p = armAt(f.s), flut = Math.sin(t * 2.4 + i * 1.7) * 1.3 + Math.sin(t * 3.9 + i) * 0.5;
      var base = f.rel != null ? p.a + f.rel : f.ang, ang = (base + (spread - 1) * 38 * f.spreadK * (f.tier === 1 ? -1 : 1) + flut) * Math.PI / 180;
      c.save(); c.translate(p.x * u, p.y * u); c.rotate(ang);
      feather(c, f.len * u * (0.94 + 0.06 * spread), f.w * u, f.len * u * 0.05, f.pink, a, f.round);
      c.restore();
    });
    c.restore();
  }
  function wings(canvas, stage) {
    var c = canvas.getContext('2d'), off = document.createElement('canvas'), oc = off.getContext('2d');
    var W = 0, H = 0, dpr = 1, raf = 0, running = false, last = 0, T = 0, px = -999, py = -999, beatT = -9, flare = [0, 0], motes = [], spread = 1;
    function resize() { dpr = Math.min(window.devicePixelRatio || 1, 1.25); W = canvas.clientWidth; H = canvas.clientHeight; [canvas, off].forEach(function (cv) { cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr)); }); }
    function geom() { var sr = stage.getBoundingClientRect(), cr = canvas.getBoundingClientRect(); return { cx: sr.left + sr.width / 2 - cr.left, cy: sr.top + sr.height / 2 - cr.top, u: sr.width / 1200 }; }
    function draw(tm) {
      raf = 0;
      var dt = Math.min(0.05, (tm - (last || tm)) / 1000); last = tm;
      if (!light()) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); return; }
      var k = timeScale(); T += dt * k;
      var gm = geom(), u = gm.u, now = performance.now();
      // breathing, a beat on clicks and strikes, and the wing nearer the cursor flaring open
      var b = (now - beatT) / 1000, beat = b < 0 ? 0 : b < 0.18 ? -0.16 * (b / 0.18) : b < 0.7 ? -0.16 + 0.3 * Math.sin((b - 0.18) / 0.52 * Math.PI / 2) * (1 - (b - 0.18) / 0.52 * 0.5) : 0;
      [-1, 1].forEach(function (sd, j) {
        var want = 0; if (px > -900) { var rx = gm.cx + sd * 680 * u, d = Math.hypot(px - rx, py - (gm.cy - 200 * u)); if ((px - gm.cx) * sd > 0) want = Math.max(0, 1 - d / (520 * u)); }
        flare[j] += (want - flare[j]) * Math.min(1, dt * 4) * (k ? 1 : 0);
      });
      oc.setTransform(dpr, 0, 0, dpr, 0, 0); oc.clearRect(0, 0, W, H);
      [-1, 1].forEach(function (sd, j) {
        var sp = 1 + 0.06 * Math.sin(T * 1.25 + j) + 0.12 * flare[j] + beat;
        drawWing(oc, gm.cx + sd * 450 * u, gm.cy + 40 * u, sd, u * 0.82, sp, T + j * 3, 1, Math.sin(T * 1.25 + j) * 3 - flare[j] * 5);
        if (j === 1) spread = sp;
      });
      // sparkles shed from the feather tips
      if (k && Math.random() < dt * 5 && !reduce) {
        var sd2 = Math.random() < 0.5 ? -1 : 1, f = WING[(Math.random() * 10) | 0], ang = f.ang * Math.PI / 180, ap = armAt(f.s);
        motes.push({ x: gm.cx + sd2 * (450 + (ap.x + Math.cos(ang) * f.len) * 0.82) * u, y: gm.cy + (40 + (ap.y + Math.sin(ang) * f.len) * 0.82) * u, vx: sd2 * (6 + Math.random() * 14), vy: 10 + Math.random() * 24, r: 2 + Math.random() * 3, life: 2.4 + Math.random() * 2, t: 0, pink: Math.random() < 0.14 });
      }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
      c.save(); c.shadowColor = 'rgba(126,196,224,.9)'; c.shadowBlur = 30 * dpr; c.drawImage(off, 0, 0); c.restore();
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      motes = motes.filter(function (m) {
        m.t += dt * k; m.x += m.vx * dt * k; m.y += m.vy * dt * k;
        var al = Math.max(0, 1 - m.t / m.life) * (0.6 + 0.4 * Math.sin(m.t * 6));
        c.fillStyle = m.pink ? 'rgba(108,196,238,' + al + ')' : 'rgba(47,99,200,' + al * 0.85 + ')';
        glint(c, m.x, m.y, m.r, m.t);
        return m.t < m.life;
      });
      if (running && !reduce) raf = requestAnimationFrame(draw);
    }
    function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(draw); } }
    resize(); window.addEventListener('resize', function () { resize(); kick(); });
    if (window.Theme) Theme.on(function () { setTimeout(kick, 60); });
    var host = canvas.parentElement;
    host.addEventListener('pointermove', function (e) { var r = canvas.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; });
    host.addEventListener('pointerleave', function () { px = py = -999; });
    host.addEventListener('pointerdown', function () { beatT = performance.now(); });
    return {
      start: function () { running = true; kick(); }, stop: function () { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
      beat: function () { beatT = performance.now(); },
      state: function () { return { running: running, feathers: WING.length * 2, spread: +spread.toFixed(3), beating: performance.now() - beatT < 700, motes: motes.length }; }
    };
  }

  window.Shadows = { fire: fire, stopTime: stopTime, stopFor: stopFor, setSpeed: setSpeed, echo: echo, age: age, shadowHands: shadowHands,
    cast: cast, pausePage: pausePage, burst: burst, effectState: effectState, every: every, slash: slash, wings: wings, drawWing: drawWing, speed: function () { return speed; }, echoing: function () { return echoUntil > performance.now(); }, isStopped: function () { return stopped; }, timeScale: timeScale, onTime: onTime, hold: hold, setDim: setDim, effects: function () { return effects.length; } };
})();
