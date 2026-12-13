/* ════════════════════════════════════════════════════════════════════
   AMBIENCE: the air over the water.
   Two banks of mist drifting opposite ways (kept clear of the words), slow
   shafts of light that breathe, petals or motes on three depths that lean
   with the mouse, a faint trail of light behind the cursor, a gust when the
   mouse moves fast, and a scatter where you click.
   By day pale petals settle; at dusk warm motes rise; at night faint lights drift.
   window.Ambience.init(host, canvas) → { start, stop, scatter }
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LOOK = {
    day:   { mist: [255, 255, 255], mistA: 0.42, shaft: [255, 252, 240], shaftA: 0.10, mote: [250, 244, 246], moteA: 0.85, kind: 'petal', trail: [255, 255, 255] },
    dusk:  { mist: [236, 190, 200], mistA: 0.24, shaft: [255, 196, 140], shaftA: 0.09, mote: [255, 196, 140], moteA: 0.9, kind: 'mote', trail: [255, 214, 170] },
    night: { mist: [150, 176, 204], mistA: 0.16, shaft: [196, 214, 236], shaftA: 0.05, mote: [200, 226, 236], moteA: 0.75, kind: 'light', trail: [170, 214, 220] }
  };

  function makeMist(seed) {   // a strip of soft cloud, drawn once and tiled
    var c = document.createElement('canvas'); c.width = 1024; c.height = 220;
    var x = c.getContext('2d'), r = seed;
    function rnd() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
    for (var i = 0; i < 46; i++) {
      var cx = rnd() * 1024, cy = 70 + rnd() * 90, rx = 80 + rnd() * 170, ry = 18 + rnd() * 34;
      for (var k = -1; k <= 1; k++) {   // wrap so the strip tiles without a seam
        var g = x.createRadialGradient(cx + k * 1024, cy, 0, cx + k * 1024, cy, rx);
        g.addColorStop(0, 'rgba(255,255,255,' + (0.16 + rnd() * 0.12).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.save(); x.translate(cx + k * 1024, cy); x.scale(1, ry / rx); x.translate(-(cx + k * 1024), -cy);
        x.fillStyle = g; x.beginPath(); x.arc(cx + k * 1024, cy, rx, 0, Math.PI * 2); x.fill(); x.restore();
      }
    }
    return c;
  }
  function tint(src, rgb) {
    var c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    var x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in';
    x.fillStyle = 'rgb(' + rgb.join(',') + ')'; x.fillRect(0, 0, c.width, c.height); return c;
  }

  function init(host, canvas) {
    var ctx = canvas.getContext('2d');
    var mobile = window.matchMedia('(max-width: 760px)').matches, fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var W = 0, H = 0, dpr = 1, raf = 0, running = false, t0 = performance.now(), last = 0;
    var hour = (window.Theme && Theme.get()) || 'night', look = LOOK[hour];
    var mistA = makeMist(17), mistB = makeMist(83), mistTA = null, mistTB = null;
    var motes = [], trail = [], mx = -999, my = -999, pmx = 0, pmy = 0, par = { x: 0, y: 0, tx: 0, ty: 0 }, speed = 0, rings = [];

    function retint() { mistTA = tint(mistA, look.mist); mistTB = tint(mistB, look.mist); }
    function seed() {
      motes = [];
      var layers = mobile ? [[0.35, 14]] : [[0.25, 15], [0.6, 9], [1, 5]];
      layers.forEach(function (L) { for (var i = 0; i < L[1]; i++) motes.push(spawn(L[0], true)); });
    }
    function spawn(depth, anywhere) {
      var m = { d: depth, x: Math.random() * W, y: anywhere ? Math.random() * H : 0, vx: 0, vy: 0, r: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.02, ph: Math.random() * 6.28, s: (0.6 + Math.random() * 0.6) * (0.55 + depth * 0.9) };
      if (!anywhere) {
        if (look.kind === 'petal') { m.y = -20; m.x = Math.random() * W * 1.2 - W * 0.1; }
        else if (look.kind === 'mote') { m.y = H + 20; }
        else { m.x = Math.random() < 0.5 ? -20 : W + 20; m.y = Math.random() * H; }
      }
      return m;
    }
    function size() {
      var r = host.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = r.width; H = r.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!motes.length) seed();
    }

    function drawMist(t) {
      var bandY = H * 0.50, bh = Math.max(140, H * 0.30);
      [[mistTA, 14, 1], [mistTB, -9, 0.75]].forEach(function (m, i) {
        if (!m[0]) return;
        var w = Math.max(W, 1024) * 1.4, off = ((t * m[1]) % w + w) % w, px = par.x * (8 + i * 10);
        ctx.globalAlpha = look.mistA * m[2];
        for (var k = -1; k <= 1; k++) ctx.drawImage(m[0], off + k * w - w * 0.2 + px, bandY + i * bh * 0.25 - bh * 0.35 + par.y * 6, w, bh);
      });
      ctx.globalAlpha = 1;
      // keep the words clear: no haze behind the text column
      ctx.globalCompositeOperation = 'destination-out';
      var g = ctx.createLinearGradient(0, 0, W * (mobile ? 1 : 0.55), 0);
      g.addColorStop(0, 'rgba(0,0,0,' + (mobile ? 0.6 : 0.92) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
    }
    function drawShafts(t) {
      ctx.globalCompositeOperation = 'lighter';
      var ox = W * 0.92, oy = -H * 0.08, breathe = 0.65 + 0.35 * Math.sin(t * 0.35);
      for (var i = 0; i < 4; i++) {
        var ang = 2.05 + i * 0.13 + Math.sin(t * 0.07 + i) * 0.035, len = H * (1.3 + i * 0.1), wid = 40 + i * 26;
        var ex = ox + Math.cos(ang) * len, ey = oy + Math.sin(ang) * len, nx = -Math.sin(ang) * wid, ny = Math.cos(ang) * wid;
        var g = ctx.createLinearGradient(ox, oy, ex, ey), a = look.shaftA * breathe * (1 - i * 0.18);
        g.addColorStop(0, 'rgba(' + look.shaft.join(',') + ',' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + look.shaft.join(',') + ',0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ex + nx, ey + ny); ctx.lineTo(ex - nx, ey - ny); ctx.closePath(); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    function drawMotes(t, dt) {
      var col = look.mote;
      motes.forEach(function (m, i) {
        // drift by kind
        if (look.kind === 'petal') { m.vy += (0.18 * m.d + 0.05 - m.vy) * 0.02; m.vx += (Math.sin(t * 0.6 + m.ph) * 0.35 * m.d - m.vx) * 0.02; }
        else if (look.kind === 'mote') { m.vy += (-0.16 * m.d - 0.04 - m.vy) * 0.02; m.vx += (Math.sin(t * 0.5 + m.ph) * 0.22 - m.vx) * 0.02; }
        else { m.vy += (Math.sin(t * 0.3 + m.ph) * 0.08 - m.vy) * 0.02; m.vx += (Math.cos(t * 0.21 + m.ph) * 0.14 * m.d - m.vx) * 0.02; }
        // gust: a fast mouse pushes what it passes
        var gx = m.x + par.x * 30 * m.d, gy = m.y + par.y * 20 * m.d, dx = gx - mx, dy = gy - my, d2 = dx * dx + dy * dy;
        if (speed > 14 && d2 < 140 * 140) { var f = (1 - Math.sqrt(d2) / 140) * Math.min(speed, 60) * 0.012; m.vx += (dx / (Math.sqrt(d2) + 1)) * f; m.vy += (dy / (Math.sqrt(d2) + 1)) * f; m.vr += (Math.random() - 0.5) * 0.04; }
        m.x += m.vx * dt * 60; m.y += m.vy * dt * 60; m.r += m.vr;
        if (m.y > H + 30 || m.y < -40 || m.x < -60 || m.x > W + 60) motes[i] = spawn(m.d, false);
        var px = m.x + par.x * 30 * m.d, py = m.y + par.y * 20 * m.d, a = look.moteA * (0.35 + m.d * 0.65);
        if (look.kind === 'petal') {
          ctx.save(); ctx.translate(px, py); ctx.rotate(m.r); ctx.scale(1, 0.45 + 0.4 * Math.abs(Math.sin(t * 1.3 + m.ph)));
          ctx.fillStyle = 'rgba(' + col.join(',') + ',' + (a * 0.8).toFixed(3) + ')';
          ctx.beginPath(); ctx.ellipse(0, 0, 4.2 * m.s, 2.4 * m.s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        } else {
          var tw = 0.55 + 0.45 * Math.sin(t * (look.kind === 'light' ? 1.1 : 2) + m.ph), rr = (look.kind === 'light' ? 1.3 : 1.7) * m.s;
          var g = ctx.createRadialGradient(px, py, 0, px, py, rr * 5);
          g.addColorStop(0, 'rgba(' + col.join(',') + ',' + (a * tw).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + col.join(',') + ',0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, rr * 5, 0, Math.PI * 2); ctx.fill();
        }
      });
    }
    function drawTrail() {
      if (!fine || trail.length < 2) return;
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (var i = 1; i < trail.length; i++) {
        var a = trail[i], b = trail[i - 1], k = i / trail.length;
        ctx.strokeStyle = 'rgba(' + look.trail.join(',') + ',' + (k * 0.22 * a.life).toFixed(3) + ')'; ctx.lineWidth = 0.6 + k * 2.2;
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(a.x, a.y); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    function drawRings(t) {
      rings = rings.filter(function (r) { return t - r.t < 1.6; });
      rings.forEach(function (r) {
        var age = t - r.t, rad = 6 + age * 120;
        ctx.strokeStyle = 'rgba(' + look.trail.join(',') + ',' + (0.4 * (1 - age / 1.6)).toFixed(3) + ')'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(r.x, r.y, rad, rad * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
      });
    }

    function frame(now) {
      raf = 0; if (!running) return;
      var t = (now - t0) / 1000, dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
      par.x += (par.tx - par.x) * 0.05; par.y += (par.ty - par.y) * 0.05;
      speed *= 0.9;
      trail.forEach(function (p) { p.life *= 0.92; }); trail = trail.filter(function (p) { return p.life > 0.05; });
      ctx.clearRect(0, 0, W, H);
      drawMist(t); drawShafts(t); drawMotes(t, dt); drawTrail(); drawRings(t);
      raf = requestAnimationFrame(frame);
    }

    host.addEventListener('pointermove', function (e) {
      var r = host.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (mx > -900) speed = Math.max(speed, Math.hypot(x - pmx, y - pmy));
      pmx = x; pmy = y; mx = x; my = y;
      par.tx = (x / W - 0.5) * 2; par.ty = (y / H - 0.5) * 2;
      if (e.pointerType === 'mouse') { trail.push({ x: x, y: y, life: 1 }); if (trail.length > 26) trail.shift(); }
    }, { passive: true });
    host.addEventListener('pointerleave', function () { mx = my = -999; par.tx = par.ty = 0; });

    function scatter(cx, cy, ring) {
      var r = host.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
      motes.forEach(function (m) {
        var dx = m.x - x, dy = m.y - y, d = Math.hypot(dx, dy);
        if (d < 180) { var f = (1 - d / 180) * 3.2; m.vx += dx / (d + 1) * f; m.vy += dy / (d + 1) * f; m.vr += (Math.random() - 0.5) * 0.1; }
      });
      if (ring) rings.push({ x: x, y: y, t: (performance.now() - t0) / 1000 });
    }

    size(); retint();
    window.addEventListener('resize', function () { mobile = window.matchMedia('(max-width: 760px)').matches; size(); });
    if (window.Theme) Theme.on(function (h) { hour = h; look = LOOK[h] || LOOK.night; retint(); motes.forEach(function (m) { m.vx *= 0.3; m.vy *= 0.3; }); });

    return {
      start: function () { if (reduce || running) return; running = true; last = 0; if (!raf) raf = requestAnimationFrame(frame); },
      stop: function () { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
      scatter: scatter
    };
  }

  window.Ambience = { init: init };
})();
