/* ════════════════════════════════════════════════════════════════════
   theme.js: Midnight (dark) ⇄ Inverse (light)

   window.Theme = { get, set, toggle, on, palette, sound, swapSymbols }
   · The choice is remembered per visitor (localStorage). First visit is
     Midnight; a tiny inline script in <head> applies a saved Inverse
     choice before first paint.
   · Switching plays in stages from the toggle. Into Midnight: shadow
     pours out of the toggle in branching tendrils, pools, floods the page,
     and thin red cracks of light close over it. Into Inverse: a white star
     breaks open at the toggle, a ring of twenty-four numerals and a pink →
     violet → blue astral band sweep a turn, and snow-white light follows.
     One canvas overlay draws it; the theme swaps underneath at full cover.
   · Clock sounds (tick, bell, shot) for both modes: off by default, and
     no AudioContext exists until the visitor turns sound on.
   · Every ornament uses theme tokens, so no symbols need swapping;
     swapSymbols stays as a harmless no-op for older callers.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var root = document.documentElement, KEY = 'kc-theme', SKEY = 'kc-sound', subs = [];
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var META = { dark: '#070507', light: '#F2F7FB' };

  function save(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function get() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  function swapSymbols() { /* ornaments follow tokens now */ }

  function apply(t) {
    root.setAttribute('data-theme', t);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', META[t]);
    Array.prototype.forEach.call(document.querySelectorAll('[data-dark][data-light]'), function (el) { el.textContent = el.getAttribute('data-' + t); });
    Array.prototype.forEach.call(document.querySelectorAll('.theme-toggle'), function (b) {
      b.setAttribute('aria-pressed', t === 'light');
      b.setAttribute('aria-label', t === 'light' ? 'Switch to Midnight, the dark mode' : 'Switch to Inverse, the light mode');
      b.title = t === 'light' ? 'Midnight (dark)' : 'Inverse (light)';
    });
  }
  function notify(t) { subs.forEach(function (fn) { try { fn(t); } catch (e) { console.error(e); } }); }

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
        if (draw.reveal) {   // the cover opens in its own way instead of a plain fade
          var r0 = performance.now();
          (function rv(n2) {
            var q = Math.min(1, (n2 - r0) / (draw.revealMs || 780));
            g.setTransform(dpr, 0, 0, dpr, 0, 0); draw.reveal(g, q, W, H);
            if (q < 1) requestAnimationFrame(rv); else { cv.remove(); busy = false; }
          })(r0);
          return;
        }
        requestAnimationFrame(function () { requestAnimationFrame(function () {
          cv.classList.add('out');
          setTimeout(function () { cv.remove(); busy = false; }, 650);
        }); });
      }
    })(t0);
  }

  /* ── into Midnight: shadow pours, pools, floods; red cracks close it ── */
  function shadowFx(x, y, R) {
    var INK = '#070507', tendrils = [], pools = [], cracks = [], embers = [], ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (var e = 0; e < 46; e++) embers.push({ x: Math.random() * innerWidth, y: innerHeight * (0.55 + Math.random() * 0.5), v: 40 + Math.random() * 90, r: 0.8 + Math.random() * 1.8, ph: Math.random() * 6, gold: Math.random() < 0.15 });
    function grow(x0, y0, a, len, w, depth, t0) {
      var pts = [{ x: x0, y: y0 }], seg = 14, cx = x0, cy = y0, aa = a;
      for (var i = 1; i <= seg; i++) {
        aa += (Math.random() - 0.5) * 0.5; var step = len / seg;
        cx += Math.cos(aa) * step; cy += Math.sin(aa) * step; pts.push({ x: cx, y: cy });
      }
      tendrils.push({ pts: pts, w: w, t0: t0, dur: 0.55 + Math.random() * 0.25 });
      pools.push({ x: cx, y: cy, r: w * (3 + Math.random() * 3), t0: t0 + 0.45 });
      if (depth > 0) for (var b = 0; b < 2; b++) {
        var k = 5 + (Math.random() * 7 | 0);
        grow(pts[k].x, pts[k].y, aa + (b ? 1 : -1) * (0.5 + Math.random() * 0.6), len * 0.55, w * 0.55, depth - 1, t0 + k / seg * 0.5);
      }
    }
    for (var i = 0; i < 12; i++) grow(x, y, i / 12 * 6.283 + Math.random() * 0.4, R * (0.38 + Math.random() * 0.3), 9 + Math.random() * 6, 2, Math.random() * 0.12);
    for (var c = 0; c < 9; c++) {   // thin red cracks that open in the dark at the end
      var a = Math.random() * 6.283, d = R * (0.25 + Math.random() * 0.6), pts = [{ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d }];
      for (var s = 0; s < 6; s++) { a += (Math.random() - 0.5) * 1.2; var p = pts[pts.length - 1]; pts.push({ x: p.x + Math.cos(a) * 34, y: p.y + Math.sin(a) * 34 }); }
      cracks.push(pts);
    }
    function stroke(g, pts, f, w, col) {
      var n = Math.max(1, Math.floor((pts.length - 1) * f));
      for (var i = 0; i < n; i++) {
        var k = i / (pts.length - 1);
        g.beginPath(); g.moveTo(pts[i].x, pts[i].y); g.lineTo(pts[i + 1].x, pts[i + 1].y);
        g.lineWidth = Math.max(0.6, w * (1 - k * 0.85)); g.strokeStyle = col; g.stroke();
      }
    }
    var draw = function (g, t, W, H) {
      g.clearRect(0, 0, W, H);
      // the page dims as the shadow arrives
      g.fillStyle = 'rgba(23,17,15,' + 0.18 * easeOut(t / 0.8) + ')'; g.fillRect(0, 0, W, H);
      g.lineCap = 'round'; g.lineJoin = 'round';
      // a giant faint clock face inks itself in around the toggle
      var fc = easeOut((t - 0.08) / 0.7), FR = Math.min(Math.max(W, H) * 0.34, 420);
      if (fc > 0) {
        g.save(); g.translate(x, y);
        g.strokeStyle = 'rgba(110,14,30,' + 0.55 * fc + ')'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, FR, -1.5708, -1.5708 + fc * 6.283); g.stroke();
        g.strokeStyle = 'rgba(215,38,61,' + 0.28 * fc + ')'; g.lineWidth = 0.8; g.beginPath(); g.arc(0, 0, FR * 0.93, -1.5708, -1.5708 + fc * 6.283); g.stroke();
        for (var fk = 0; fk < 60; fk++) {
          var fa = fk / 60 * 6.283 - 1.5708, lit2 = clamp01(fc * 60 - fk); if (lit2 <= 0) break;
          var r1 = fk % 5 ? FR * 0.955 : FR * 0.9;
          g.strokeStyle = fk % 5 ? 'rgba(163,20,42,' + 0.35 * lit2 + ')' : 'rgba(215,38,61,' + 0.7 * lit2 + ')'; g.lineWidth = fk % 5 ? 1 : 2.4;
          g.beginPath(); g.moveTo(Math.cos(fa) * r1, Math.sin(fa) * r1); g.lineTo(Math.cos(fa) * FR * 0.99, Math.sin(fa) * FR * 0.99); g.stroke();
        }
        g.restore();
      }
      // tendrils: a crimson halo, then ink
      tendrils.forEach(function (td) {
        var f = easeOut((t - td.t0) / td.dur); if (f <= 0) return;
        stroke(g, td.pts, f, td.w + 6, 'rgba(163,20,42,.22)');
        stroke(g, td.pts, f, td.w, INK);
      });
      // pools swell where the tendrils end
      pools.forEach(function (p) {   // feathered pools of shadow with a faint crimson rim
        var f = easeOut((t - p.t0) / 0.6); if (f <= 0) return;
        var pr = p.r * f * (1 + 2.5 * easeIn((t - 1.1) / 0.8)) * 1.25, pg = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, pr);
        pg.addColorStop(0, INK); pg.addColorStop(0.62, 'rgba(7,5,7,.94)'); pg.addColorStop(0.86, 'rgba(61,6,16,.5)'); pg.addColorStop(1, 'rgba(107,10,24,0)');
        g.fillStyle = pg; g.beginPath(); g.arc(p.x, p.y, pr, 0, 6.283); g.fill();
      });
      // a single crimson hand sweeps once around the face as the shadow rises
      var hs = easeInOut((t - 0.3) / 1.35), hf = 1 - easeIn((t - 1.6) / 0.35);
      if (hs > 0 && hf > 0) {
        var ha = -1.5708 + hs * 6.283, HL = Math.min(Math.max(W, H) * 0.34, 420) * 0.9;
        g.save(); g.translate(x, y); g.rotate(ha);
        g.shadowColor = 'rgba(215,38,61,.9)'; g.shadowBlur = 16;
        g.fillStyle = 'rgba(215,38,61,' + 0.9 * hf + ')';
        g.beginPath(); g.moveTo(-HL * 0.16, -3); g.lineTo(HL * 0.86, -1.6); g.lineTo(HL, 0); g.lineTo(HL * 0.86, 1.6); g.lineTo(-HL * 0.16, 3); g.closePath(); g.fill();
        g.beginPath(); g.arc(HL * 0.78, 0, 5, 0, 6.283); g.fill();
        g.fillStyle = 'rgba(255,190,200,' + 0.8 * hf + ')'; g.beginPath(); g.arc(0, 0, 4, 0, 6.283); g.fill();
        g.restore();
      }
      // the core at the toggle, then the flood
      var core = 26 + 30 * easeOut(t / 0.5), flood = easeIn((t - 1.2) / 0.85);
      var rg = g.createRadialGradient(x, y, 0, x, y, core * 2.4);
      rg.addColorStop(0, INK); rg.addColorStop(0.55, 'rgba(7,5,7,.9)'); rg.addColorStop(1, 'rgba(7,5,7,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, core * 2.4, 0, 6.283); g.fill();
      if (flood > 0) {
        var r = flood * (R + 160), edge = Math.min(140, r * 0.4), fl = g.createRadialGradient(x, y, Math.max(0, r - edge), x, y, r);
        fl.addColorStop(0, INK); fl.addColorStop(1, 'rgba(7,5,7,0)');
        g.fillStyle = INK; g.beginPath(); g.arc(x, y, Math.max(0, r - edge), 0, 6.283); g.fill();
        g.fillStyle = fl; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
      }
      // a ring of crimson numerals ignites around the toggle, then the flood swallows it
      var nr = easeOut((t - 0.15) / 0.7), nf = 1 - easeIn((t - 1.0) / 0.5);
      if (nr > 0 && nf > 0) {
        var rr = 70 + 150 * nr;
        g.save(); g.translate(x, y); g.rotate(-0.3 + nr * 0.3);
        g.strokeStyle = 'rgba(215,38,61,' + 0.7 * nf + ')'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, rr, 0, 6.283); g.stroke();
        g.strokeStyle = 'rgba(217,165,32,' + 0.5 * nf + ')'; g.lineWidth = 0.8; g.beginPath(); g.arc(0, 0, rr * 0.86, 0, 6.283); g.stroke();
        g.font = '700 ' + Math.max(10, rr * 0.11) + 'px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.shadowColor = 'rgba(215,38,61,.9)'; g.shadowBlur = 12;
        ROMAN.forEach(function (n, k) {
          var a2 = k / 12 * 6.283 - 1.5708, lit = clamp01((nr * 12 - k) / 1.5);
          g.fillStyle = 'rgba(255,' + (90 + 60 * lit | 0) + ',100,' + lit * nf + ')';
          g.fillText(n, Math.cos(a2) * rr * 0.93, Math.sin(a2) * rr * 0.93);
        });
        g.restore();
      }
      // chain links whip along the edge of the flood
      if (flood > 0.05 && flood < 0.98) {
        var fr = flood * (R + 160);
        g.save(); g.lineWidth = 3.5;
        for (var q = 0; q < 26; q++) {
          var la = q / 26 * 6.283 + t * 1.6, lx = x + Math.cos(la) * fr, ly = y + Math.sin(la) * fr;
          g.save(); g.translate(lx, ly); g.rotate(la + 1.5708);
          g.strokeStyle = 'rgba(40,24,28,.95)'; g.beginPath(); if (q % 2) g.ellipse(0, 0, 11, 5, 0, 0, 6.283); else { g.moveTo(-11, 0); g.lineTo(11, 0); } g.stroke();
          g.strokeStyle = 'rgba(215,38,61,.7)'; g.lineWidth = 1; g.beginPath(); if (q % 2) g.ellipse(0, -1.2, 11, 5, 0, Math.PI * 1.1, Math.PI * 1.9); else { g.moveTo(-9, -1.6); g.lineTo(9, -1.6); } g.stroke();
          g.restore(); g.lineWidth = 3.5;
        }
        g.restore();
      }
      // red cracks of light close over the dark
      var ck = easeOut((t - 1.55) / 0.45);
      if (ck > 0) cracks.forEach(function (pts) {
        stroke(g, pts, ck, 5, 'rgba(215,38,61,' + 0.25 * (1 - ck * 0.5) + ')');
        stroke(g, pts, ck, 1.4, 'rgba(255,90,100,' + 0.85 * (1 - ck * 0.6) + ')');
      });
      if (t >= 2.05) { g.fillStyle = INK; g.fillRect(0, 0, W, H); var v = g.createRadialGradient(W * 0.85, 0, 0, W * 0.85, 0, R); v.addColorStop(0, 'rgba(107,10,24,.35)'); v.addColorStop(1, 'rgba(107,10,24,0)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
      // a crimson vignette breathes in, and embers rise through the dark
      var vg = easeOut((t - 1.4) / 0.6);
      if (vg > 0) { var vv = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75); vv.addColorStop(0, 'rgba(61,6,16,0)'); vv.addColorStop(1, 'rgba(107,10,24,' + 0.35 * vg + ')'); g.fillStyle = vv; g.fillRect(0, 0, W, H); }
      var em = easeOut((t - 1.3) / 0.4);
      if (em > 0) embers.forEach(function (p) {
        var yy = p.y - (t - 1.3) * p.v * 1.6, a = em * (0.5 + 0.5 * Math.sin(t * 8 + p.ph));
        g.fillStyle = p.gold ? 'rgba(242,201,76,' + a + ')' : 'rgba(215,38,61,' + a + ')';
        g.beginPath(); g.arc(p.x + Math.sin(t * 2 + p.ph) * 8, yy, p.r, 0, 6.283); g.fill();
      });
    };
    // the reveal: the dark recedes behind a clockwise hand-wipe with a crimson edge, and a shockwave rings out
    var wipeSparks = [];
    for (var ws = 0; ws < 22; ws++) wipeSparks.push({ d: 0.12 + Math.random() * 0.85, lag: 0.03 + Math.random() * 0.16, r: 1 + Math.random() * 2, gold: Math.random() < 0.2 });
    draw.reveal = function (g, q, W, H) {
      g.clearRect(0, 0, W, H);
      var e = easeInOut(q), a0 = -1.5708, a = a0 + e * 6.283, RR = R + 120;
      if (e < 1) {
        g.fillStyle = INK; g.beginPath(); g.moveTo(x, y); g.arc(x, y, RR, a, a0 + 6.283); g.closePath(); g.fill();
        var tint = g.createRadialGradient(W * 0.85, 0, 0, W * 0.85, 0, R); tint.addColorStop(0, 'rgba(107,10,24,.3)'); tint.addColorStop(1, 'rgba(107,10,24,0)');
        g.save(); g.beginPath(); g.moveTo(x, y); g.arc(x, y, RR, a, a0 + 6.283); g.closePath(); g.clip(); g.fillStyle = tint; g.fillRect(0, 0, W, H); g.restore();
        g.save(); g.lineCap = 'round'; g.shadowColor = 'rgba(215,38,61,.95)'; g.shadowBlur = 20;
        g.strokeStyle = 'rgba(215,38,61,' + (0.95 - 0.4 * e) + ')'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * RR, y + Math.sin(a) * RR); g.stroke();
        g.shadowBlur = 0; g.strokeStyle = 'rgba(255,190,200,.85)'; g.lineWidth = 1; g.stroke();
        wipeSparks.forEach(function (sp) {
          var sa = a - sp.lag, d = sp.d * Math.min(RR, Math.max(W, H)), al = (1 - e) * (0.4 + 0.6 * Math.pow(Math.sin(q * 20 + sp.d * 9), 2));
          g.fillStyle = sp.gold ? 'rgba(242,201,76,' + al + ')' : 'rgba(255,90,100,' + al + ')';
          g.beginPath(); g.arc(x + Math.cos(sa) * d, y + Math.sin(sa) * d, sp.r, 0, 6.283); g.fill();
        });
        g.restore();
      }
      var sw = easeOut(q / 0.55);
      if (sw < 1) {
        g.strokeStyle = 'rgba(215,38,61,' + 0.75 * (1 - sw) + ')'; g.lineWidth = 1 + 7 * (1 - sw);
        g.beginPath(); g.arc(x, y, 30 + sw * R * 0.85, 0, 6.283); g.stroke();
        g.strokeStyle = 'rgba(242,201,76,' + 0.35 * (1 - sw) + ')'; g.lineWidth = 1;
        g.beginPath(); g.arc(x, y, 18 + sw * R * 0.7, 0, 6.283); g.stroke();
      }
    };
    return draw;
  }

  /* ── into Inverse, in layered stages: a sword's crescent cuts across the toggle, a streak of light,
        frost grows out in crystal branches, a white star, light plates spinning out, a broken ring of light plates with
        the twenty-four numerals and the ice → sky → azure band, then feathers drift as snow-white light floods
        in; the white then shatters like a pane of glass to reveal the page ── */
  function inverseFx(x, y, R) {
    var SNOW = '#F2F7FB', sparks = [], plumes = [], GLYPH = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
    for (var i = 0; i < 80; i++) sparks.push({ a: Math.random() * 6.283, d: 0.2 + Math.random() * 0.9, s: 1.5 + Math.random() * 3.8, ph: Math.random() * 6, pink: Math.random() < 0.12, v: 0.6 + Math.random() * 0.8 });
    var shards = [], SHC = ['rgba(108,196,238,A)', 'rgba(91,143,224,A)', 'rgba(91,143,224,A)', 'rgba(126,196,224,A)', 'rgba(126,196,224,A)', 'rgba(190,226,248,A)', 'rgba(255,255,255,A)'];
    for (var sd2 = 0; sd2 < 38; sd2++) shards.push({ x: Math.random() * innerWidth, vx: (Math.random() - 0.5) * 60, vy: (Math.random() < 0.5 ? -1 : 1) * (60 + Math.random() * 220), rot: Math.random() * 6.283, spin: (Math.random() - 0.5) * 6, len: 5 + Math.random() * 11, col: SHC[(Math.random() * SHC.length) | 0] });
    for (var j = 0; j < 26; j++) plumes.push({ x: Math.random() * innerWidth, y: -40 - Math.random() * innerHeight * 0.6, r: 10 + Math.random() * 16, rot: Math.random() * 6.283, v: 50 + Math.random() * 70, sw: Math.random() * 6, pink: Math.random() < 0.15 });
    function star(g, cx, cy, r, rot) {
      g.save(); g.translate(cx, cy); g.rotate(rot || 0); g.beginPath();
      for (var k = 0; k < 8; k++) { var rr = k % 2 ? r * 0.2 : r, a = k / 8 * 6.283; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      g.closePath(); g.fill(); g.restore();
    }
    function flake(g, cx, cy, r, rot, col, lw) {   // a six-point ice crystal
      g.save(); g.translate(cx, cy); g.rotate(rot || 0); g.strokeStyle = col; g.lineWidth = lw || 1; g.lineCap = 'round'; g.beginPath();
      for (var k = 0; k < 6; k++) {
        var a = k * 1.0472, bx = Math.cos(a) * r * 0.55, by = Math.sin(a) * r * 0.55;
        g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        g.moveTo(bx, by); g.lineTo(bx + Math.cos(a + 0.62) * r * 0.32, by + Math.sin(a + 0.62) * r * 0.32);
        g.moveTo(bx, by); g.lineTo(bx + Math.cos(a - 0.62) * r * 0.32, by + Math.sin(a - 0.62) * r * 0.32);
      }
      g.stroke(); g.restore();
    }
    var spin = [];   // the plates that burst out (Inverse has no wings: its companion is the ring of plates)
    for (var sp2 = 0; sp2 < 12; sp2++) spin.push({ a: sp2 / 12 * 6.283 + Math.random() * 0.3, dir: sp2 % 2 ? 1 : -1, reach: 0.35 + Math.random() * 0.55, len: 0.16 + Math.random() * 0.18, delay: Math.random() * 0.18 });
    var frost = [];
    function fgrow(x0, y0, a, len, w, depth, t0) {
      var pts = [{ x: x0, y: y0 }], cx = x0, cy = y0, aa = a, seg = 6;
      for (var i = 1; i <= seg; i++) {
        if (Math.random() < 0.35) aa += (Math.random() < 0.5 ? -1 : 1) * 0.33;
        cx += Math.cos(aa) * len / seg; cy += Math.sin(aa) * len / seg; pts.push({ x: cx, y: cy });
      }
      frost.push({ pts: pts, w: w, t0: t0, dur: 0.42 + Math.random() * 0.2, fr: 4 + Math.random() * 6, rot: Math.random() });
      if (depth > 0) for (var b = 0; b < 2; b++) { var k = 2 + (Math.random() * 3 | 0); fgrow(pts[k].x, pts[k].y, aa + (b ? 1.047 : -1.047), len * 0.5, w * 0.6, depth - 1, t0 + k / seg * 0.36); }
    }
    for (var fi = 0; fi < 10; fi++) fgrow(x, y, fi / 10 * 6.283 + Math.random() * 0.3, R * (0.28 + Math.random() * 0.24), 3.2, 2, 0.1 + Math.random() * 0.12);
    function fstroke(g, pts, f, w, col) {
      var n = Math.max(1, Math.floor((pts.length - 1) * f));
      for (var i = 0; i < n; i++) { var k = i / (pts.length - 1); g.beginPath(); g.moveTo(pts[i].x, pts[i].y); g.lineTo(pts[i + 1].x, pts[i + 1].y); g.lineWidth = Math.max(0.5, w * (1 - k * 0.8)); g.strokeStyle = col; g.stroke(); }
    }
    function plume(g, p, a) {   // a small drifting feather
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
      var gr = g.createLinearGradient(-p.r, 0, p.r, 0); gr.addColorStop(0, 'rgba(255,255,255,' + a + ')'); gr.addColorStop(1, p.pink ? 'rgba(205,235,250,' + a + ')' : 'rgba(190,222,246,' + a + ')');
      g.fillStyle = gr; g.beginPath(); g.moveTo(-p.r, 0); g.bezierCurveTo(-p.r * 0.3, -p.r * 0.42, p.r * 0.5, -p.r * 0.32, p.r, 0); g.bezierCurveTo(p.r * 0.5, p.r * 0.22, -p.r * 0.3, p.r * 0.3, -p.r, 0); g.fill();
      g.strokeStyle = 'rgba(47,99,200,' + 0.45 * a + ')'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-p.r * 1.1, 0); g.lineTo(p.r * 0.85, -p.r * 0.04); g.stroke();
      g.restore();
    }
    function band(g, r, w, sweep, alpha) {
      if (sweep <= 0) return;
      var a0 = -1.5708, a1 = a0 + sweep * 6.283, grad;
      if (g.createConicGradient) { grad = g.createConicGradient(a0, x, y); grad.addColorStop(0, 'rgba(108,196,238,' + alpha + ')'); grad.addColorStop(0.33, 'rgba(91,143,224,' + alpha + ')'); grad.addColorStop(0.66, 'rgba(47,99,200,' + alpha + ')'); grad.addColorStop(1, 'rgba(126,196,224,' + alpha + ')'); }
      else grad = 'rgba(91,143,224,' + alpha + ')';
      g.strokeStyle = grad; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke();
      if (w > 10 && r > 90) {   // the zodiac glyphs ride on the band
        g.fillStyle = 'rgba(255,255,255,' + alpha + ')'; g.font = Math.min(22, w * 0.8) + 'px "Segoe UI Symbol","Noto Sans Symbols 2",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (var k = 0; k < 12; k++) { var ga = a0 + (k + 0.5) / 12 * 6.283; if (ga <= a1) g.fillText(GLYPH[k] + '︎', x + Math.cos(ga) * r, y + Math.sin(ga) * r); }
      }
    }
    var draw = function (g, t, W, H) {
      g.clearRect(0, 0, W, H);
      var open = easeOut(t / 0.35), sweep = easeInOut((t - 0.3) / 1.0), engulf = easeIn((t - 1.3) / 0.9), fade = 1 - engulf;
      var r = 34 + 46 * open + (0.34 * R - 80) * sweep * 0.9 + (R + 220 - 0.34 * R) * engulf;
      // the dark lifts toward an icy glow
      var amb = g.createRadialGradient(x, y, 0, x, y, r * 2.3 + 160);
      amb.addColorStop(0, 'rgba(214,236,250,' + (0.2 + 0.32 * sweep) + ')'); amb.addColorStop(1, 'rgba(214,236,250,0)');
      g.fillStyle = amb; g.fillRect(0, 0, W, H);
      // 0. the sword's crescent: one bright curved cut through the toggle, down and across the page
      var cs = easeOut(t / 0.26), cf = 1 - easeIn((t - 0.22) / 0.4);
      if (cs > 0 && cf > 0) {
        var Rc = Math.max(W, H) * 0.95, ccx = x - Rc * 0.707, ccy = y - Rc * 0.707, a0c = 0.785 - 0.12, a1c = a0c + (0.95 + 0.12) * cs;
        g.save(); g.shadowColor = 'rgba(126,196,224,.95)'; g.shadowBlur = 26;
        g.fillStyle = 'rgba(255,255,255,' + 0.95 * cf + ')';
        g.beginPath(); g.arc(ccx, ccy, Rc, a0c, a1c); g.arc(ccx + 16, ccy - 16, Rc, a1c, a0c, true); g.closePath(); g.fill();
        g.shadowBlur = 0; g.strokeStyle = 'rgba(108,196,238,' + 0.9 * cf + ')'; g.lineWidth = 1.2;
        g.beginPath(); g.arc(ccx, ccy, Rc + 3, a0c, a1c); g.stroke();
        g.restore();
      }
      // 1. a streak of light flashes across the screen
      var st = t < 0.12 ? easeOut(t / 0.12) : Math.max(0, 1 - easeIn((t - 0.12) / 0.8));
      if (st > 0) {
        var hh = 70 * st + 10, halo = g.createLinearGradient(0, y - hh, 0, y + hh);
        halo.addColorStop(0, 'rgba(126,196,224,0)'); halo.addColorStop(0.5, 'rgba(190,226,248,' + 0.55 * st + ')'); halo.addColorStop(1, 'rgba(126,196,224,0)');
        g.fillStyle = halo; g.fillRect(0, y - hh, W, hh * 2);
        var core = g.createLinearGradient(0, 0, W, 0), cxr = x / W;
        core.addColorStop(0, 'rgba(255,255,255,0)'); core.addColorStop(Math.max(0, cxr - 0.35), 'rgba(255,255,255,' + 0.5 * st + ')'); core.addColorStop(cxr, 'rgba(255,255,255,' + st + ')'); core.addColorStop(Math.min(1, cxr + 0.35), 'rgba(255,255,255,' + 0.5 * st + ')'); core.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = core; g.fillRect(0, y - 2.5 * st - 0.5, W, 5 * st + 1);
        g.fillStyle = 'rgba(108,196,238,' + 0.6 * st + ')'; g.fillRect(0, y + 5 * st + 2, W, 1);
        var vs = g.createLinearGradient(0, y - H * 0.3, 0, y + H * 0.3); vs.addColorStop(0, 'rgba(255,255,255,0)'); vs.addColorStop(0.5, 'rgba(255,255,255,' + 0.7 * st + ')'); vs.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = vs; g.fillRect(x - 1.5, y - H * 0.3, 3, H * 0.6);
      }
      // prismatic shards fall through the streak, and a soft flare chain runs from the toggle
      var sh = easeOut(t / 0.12) * (1 - clamp01((t - 0.2) / 1.2));
      if (sh > 0) {
        shards.forEach(function (d) {
          var sx2 = d.x + d.vx * t, sy2 = y + d.vy * t + 30 * t * t * Math.sign(d.vy), rot = d.rot + t * d.spin;
          flake(g, sx2, sy2, d.len, rot, d.col.replace('A', (0.9 * sh).toFixed(3)), 1.1);
        });
        [[0.35, 20, '126,196,224'], [0.68, 9, '108,196,238'], [1.05, 30, '91,143,224'], [1.45, 13, '126,196,224']].forEach(function (f) {
          var fx = x + (W / 2 - x) * f[0], fy = y + (H / 2 - y) * f[0], fg = g.createRadialGradient(fx, fy, 0, fx, fy, f[1]);
          fg.addColorStop(0, 'rgba(' + f[2] + ',' + 0.4 * sh + ')'); fg.addColorStop(0.7, 'rgba(' + f[2] + ',' + 0.12 * sh + ')'); fg.addColorStop(1, 'rgba(' + f[2] + ',0)');
          g.fillStyle = fg; g.beginPath(); g.arc(fx, fy, f[1], 0, 6.283); g.fill();
        });
      }
      // 2. snow-white light inside the ring
      var inner = r * 0.84, edge = Math.min(110, inner * 0.5);
      if (inner > 4) {
        var lg = g.createRadialGradient(x, y, Math.max(0, inner - edge), x, y, inner);
        lg.addColorStop(0, SNOW); lg.addColorStop(1, 'rgba(242,247,251,0)');
        g.fillStyle = SNOW; g.beginPath(); g.arc(x, y, Math.max(0, inner - edge), 0, 6.283); g.fill();
        g.fillStyle = lg; g.beginPath(); g.arc(x, y, inner, 0, 6.283); g.fill();
      }
      // frost grows out from the toggle in crystal branches, and a crystal blooms at every tip
      g.lineCap = 'round'; g.lineJoin = 'round';
      frost.forEach(function (fb) {
        var f = easeOut((t - fb.t0) / fb.dur); if (f <= 0) return;
        var fa2 = 1 - easeIn((t - 1.45) / 0.5); if (fa2 <= 0) return;
        fstroke(g, fb.pts, f, fb.w + 5, 'rgba(126,196,224,' + 0.3 * fa2 + ')');
        fstroke(g, fb.pts, f, fb.w, 'rgba(255,255,255,' + 0.95 * fa2 + ')');
        fstroke(g, fb.pts, f, 0.7, 'rgba(47,99,200,' + 0.55 * fa2 + ')');
        var bl = easeOut((t - fb.t0 - fb.dur) / 0.3);
        if (bl > 0) { var tip = fb.pts[fb.pts.length - 1]; flake(g, tip.x, tip.y, fb.fr * bl, fb.rot + t * 0.6, 'rgba(255,255,255,' + 0.95 * fa2 + ')', 1.4); flake(g, tip.x, tip.y, fb.fr * bl, fb.rot + t * 0.6, 'rgba(108,196,238,' + 0.7 * fa2 + ')', 0.6); }
      });
      // 3. the light plates that orbit the clock spin out from the toggle on spiral paths
      g.lineCap = 'round';
      spin.forEach(function (pl) {
        var k = easeOut((t - 0.25 - pl.delay) / 1.15); if (k <= 0) return;
        var al = Math.min(1, k * 2.2) * (1 - easeIn((t - 1.25) / 0.45)); if (al <= 0.02) return;
        var d = 30 + k * R * pl.reach, ang = pl.a + k * 1.7 * pl.dir, ps = pl.len * (0.4 + 0.6 * k);
        g.strokeStyle = 'rgba(126,196,224,' + 0.4 * al + ')'; g.lineWidth = 10; g.beginPath(); g.arc(x, y, d, ang - ps / 2, ang + ps / 2); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,' + 0.95 * al + ')'; g.lineWidth = 4.5; g.beginPath(); g.arc(x, y, d, ang - ps / 2, ang + ps / 2); g.stroke();
        g.strokeStyle = 'rgba(47,99,200,' + 0.8 * al + ')'; g.lineWidth = 1.1; g.beginPath(); g.arc(x, y, d, ang - ps / 2, ang + ps / 2); g.stroke();
      });
      // 4. the broken ring of plates, the twenty-four numerals, the astral band
      g.lineCap = 'round';
      if (fade > 0.03) {
        for (var q = 0; q < 22; q++) {
          var pa = q / 22 * 6.283 + sweep * 1.4 + (q % 2 ? 0.1 : 0), ps = 0.12 + 0.12 * ((q * 7) % 5) / 4, pr = r * (1.13 + (q % 3) * 0.035);
          g.strokeStyle = 'rgba(126,196,224,' + 0.35 * fade + ')'; g.lineWidth = 9; g.beginPath(); g.arc(x, y, pr, pa, pa + ps); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,' + 0.95 * fade + ')'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, pr, pa, pa + ps); g.stroke();
          g.strokeStyle = 'rgba(47,99,200,' + 0.7 * fade + ')'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, pr, pa, pa + ps); g.stroke();
        }
      }
      band(g, r * 0.93, 8 + 14 * engulf + 12 * sweep, sweep, 0.88 * fade + 0.05);
      if (fade > 0.03) {
        g.save(); g.translate(x, y);
        g.strokeStyle = 'rgba(47,99,200,' + 0.8 * fade + ')'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, r, 0, 6.283); g.stroke();
        g.fillStyle = 'rgba(15,33,66,' + 0.85 * fade + ')';
        g.font = '700 ' + Math.max(9, Math.min(16, r * 0.05)) + 'px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (var k = 1; k <= 24; k++) {
          var ang = -1.5708 + k / 24 * 6.283 + sweep * 0.6;
          if (r > 70) g.fillText(String(k), Math.cos(ang) * r * 1.06, Math.sin(ang) * r * 1.06);
          g.beginPath(); g.moveTo(Math.cos(ang) * r * 0.97, Math.sin(ang) * r * 0.97); g.lineTo(Math.cos(ang) * r, Math.sin(ang) * r); g.stroke();
        }
        var minA = -1.5708 + sweep * 6.283, hrA = -1.5708 + 0.9 + sweep * 0.524;
        g.strokeStyle = 'rgba(15,33,66,' + 0.85 * fade + ')'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(minA) * r * 0.8, Math.sin(minA) * r * 0.8); g.stroke();
        g.strokeStyle = 'rgba(47,99,200,' + 0.9 * fade + ')'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(hrA) * r * 0.5, Math.sin(hrA) * r * 0.5); g.stroke();
        g.fillStyle = 'rgba(108,196,238,' + fade + ')'; star(g, Math.cos(minA) * r * 0.8, Math.sin(minA) * r * 0.8, 9, minA);
        g.restore();
      }
      // the white star at the toggle, with fine rays
      var sb = easeOut(t / 0.4) * (1 - easeIn((t - 0.6) / 0.6));
      if (sb > 0) {
        var glow = g.createRadialGradient(x, y, 0, x, y, 130 * sb + 20);
        glow.addColorStop(0, 'rgba(255,255,255,' + sb + ')'); glow.addColorStop(0.4, 'rgba(126,196,224,' + 0.5 * sb + ')'); glow.addColorStop(1, 'rgba(126,196,224,0)');
        g.fillStyle = glow; g.beginPath(); g.arc(x, y, 130 * sb + 20, 0, 6.283); g.fill();
        g.strokeStyle = 'rgba(255,255,255,' + 0.7 * sb + ')'; g.lineWidth = 1;
        for (var ry = 0; ry < 16; ry++) { var ra = ry / 16 * 6.283 + t; g.beginPath(); g.moveTo(x + Math.cos(ra) * 20, y + Math.sin(ra) * 20); g.lineTo(x + Math.cos(ra) * (60 + 140 * sb), y + Math.sin(ra) * (60 + 140 * sb)); g.stroke(); }
        g.fillStyle = 'rgba(255,255,255,' + sb + ')'; star(g, x, y, 44 + 64 * sb, t * 1.2);
      }
      // sparkles rush outward
      sparks.forEach(function (s) {
        var d = r * (0.6 + s.d * 0.9) + t * 90 * s.v, sx = x + Math.cos(s.a + t * 0.3) * d, sy = y + Math.sin(s.a + t * 0.3) * d;
        var a = (0.5 + 0.5 * Math.sin(t * 7 + s.ph)) * 0.9 * fade;
        g.fillStyle = s.pink ? 'rgba(108,196,238,' + a + ')' : 'rgba(47,99,200,' + a + ')';
        star(g, sx, sy, s.s, s.ph);
      });
      if (t >= 2.2) { g.fillStyle = SNOW; g.fillRect(0, 0, W, H); }
      // 5. feathers drift down through the light (over the final white too)
      var pf = easeOut((t - 1.1) / 0.5);
      if (pf > 0) plumes.forEach(function (p) {
        var tt = t - 1.1; p.y0 = p.y0 == null ? p.y : p.y0;
        var py = p.y0 + tt * p.v * 2.2, px = p.x + Math.sin(tt * 1.6 + p.sw) * 30;
        plume(g, { x: px, y: py, r: p.r, rot: p.rot + Math.sin(tt * 2 + p.sw) * 0.5, pink: p.pink }, 0.9 * pf);
      });
    };
    // the reveal: the snow-white pane cracks from the toggle and shatters; the pieces tilt, spin and fall away,
    // each with a crystal edge that glints; a halo rings out and feathers puff from the toggle
    var puff = [], tris = null;
    for (var pu = 0; pu < 16; pu++) puff.push({ a: pu / 16 * 6.283 + Math.random() * 0.3, v: 0.25 + Math.random() * 0.35, r: 9 + Math.random() * 12, rot: Math.random() * 6.283, pink: Math.random() < 0.15 });
    function shatter(W, H) {
      var C = 10, Rw = 7, P = [], out = [], maxD = 0;
      for (var gy = 0; gy <= Rw; gy++) { P.push([]); for (var gx = 0; gx <= C; gx++) {
        var jx = gx > 0 && gx < C ? (Math.random() - 0.5) * 0.7 : 0, jy = gy > 0 && gy < Rw ? (Math.random() - 0.5) * 0.7 : 0;
        P[gy].push({ x: (gx + jx) / C * W, y: (gy + jy) / Rw * H });
      } }
      for (var ry = 0; ry < Rw; ry++) for (var rx = 0; rx < C; rx++) {
        var p00 = P[ry][rx], p10 = P[ry][rx + 1], p01 = P[ry + 1][rx], p11 = P[ry + 1][rx + 1], flip = Math.random() < 0.5;
        (flip ? [[p00, p10, p11], [p00, p11, p01]] : [[p00, p10, p01], [p10, p11, p01]]).forEach(function (tr) {
          var cx = (tr[0].x + tr[1].x + tr[2].x) / 3, cy = (tr[0].y + tr[1].y + tr[2].y) / 3, d = Math.hypot(cx - x, cy - y);
          maxD = Math.max(maxD, d);
          out.push({ v: tr, cx: cx, cy: cy, d: d, spin: (Math.random() - 0.5) * 3, drift: (Math.random() - 0.5) * 60 });
        });
      }
      out.forEach(function (t2) { t2.delay = t2.d / maxD * 0.42; t2.dx = (t2.cx - x) / maxD; });
      return out;
    }
    function triPath(g, v, ox, oy) { g.beginPath(); g.moveTo(v[0].x - ox, v[0].y - oy); g.lineTo(v[1].x - ox, v[1].y - oy); g.lineTo(v[2].x - ox, v[2].y - oy); g.closePath(); }
    draw.revealMs = 950;
    draw.reveal = function (g, q, W, H) {
      if (!tris) tris = shatter(W, H);
      g.clearRect(0, 0, W, H);
      g.fillStyle = SNOW; g.fillRect(0, 0, W, H);
      // where a piece has left, the page shows through
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
      tris.forEach(function (t2) { if (q > t2.delay) { triPath(g, t2.v, 0, 0); g.fill(); } });
      g.restore();
      // cracks run ahead of the break
      g.lineWidth = 1;
      tris.forEach(function (t2) {
        var lead = t2.delay - q;
        if (lead > 0 && lead < 0.12) { g.strokeStyle = 'rgba(108,196,238,' + (1 - lead / 0.12) * 0.8 + ')'; triPath(g, t2.v, 0, 0); g.stroke(); }
      });
      // the falling pieces
      tris.forEach(function (t2) {
        var k = clamp01((q - t2.delay) / 0.56); if (k <= 0 || k >= 1) return;
        var al = 1 - easeIn(k);
        g.save();
        g.translate(t2.cx + t2.dx * 120 * k + t2.drift * k, t2.cy + k * k * H * 0.55); g.rotate(t2.spin * k); g.scale(1 - 0.25 * k, 1 - 0.25 * k);
        var sg = g.createLinearGradient(-60, -60, 60, 60); sg.addColorStop(0, 'rgba(255,255,255,' + al + ')'); sg.addColorStop(0.5, 'rgba(242,247,251,' + al + ')'); sg.addColorStop(1, 'rgba(214,236,250,' + al + ')');
        g.fillStyle = sg; triPath(g, t2.v, t2.cx, t2.cy); g.fill();
        g.strokeStyle = 'rgba(108,196,238,' + 0.85 * al + ')'; g.lineWidth = 1.2; g.stroke();
        if (k < 0.35) { g.strokeStyle = 'rgba(255,255,255,' + (1 - k / 0.35) + ')'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(t2.v[0].x - t2.cx, t2.v[0].y - t2.cy); g.lineTo(t2.v[1].x - t2.cx, t2.v[1].y - t2.cy); g.stroke(); }
        g.restore();
      });
      var hr = easeOut(q / 0.6);
      if (hr < 1) {
        g.strokeStyle = 'rgba(126,196,224,' + 0.8 * (1 - hr) + ')'; g.lineWidth = 1 + 4 * (1 - hr); g.beginPath(); g.arc(x, y, 36 + hr * R * 0.75, 0, 6.283); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,' + 0.9 * (1 - hr) + ')'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 30 + hr * R * 0.6, 0, 6.283); g.stroke();
        g.fillStyle = 'rgba(255,255,255,' + (1 - hr) + ')'; star(g, x, y, 30 * (1 - hr) + 6, q * 3);
        flake(g, x, y, 40 + 60 * hr, q * 2, 'rgba(108,196,238,' + 0.9 * (1 - hr) + ')', 1.4);
      }
      var tt = 2.25 - 1.1 + q * 0.95, fa = 0.9 * (1 - easeIn(q));
      plumes.forEach(function (p) {
        var py = p.y0 + tt * p.v * 2.2, px = p.x + Math.sin(tt * 1.6 + p.sw) * 30;
        plume(g, { x: px, y: py, r: p.r, rot: p.rot + Math.sin(tt * 2 + p.sw) * 0.5, pink: p.pink }, fa);
      });
      var po = easeOut(q);
      puff.forEach(function (p) {
        var d = 20 + po * p.v * R; plume(g, { x: x + Math.cos(p.a) * d, y: y + Math.sin(p.a) * d + po * 40, r: p.r, rot: p.rot + po * 2, pink: p.pink }, 0.9 * (1 - po));
      });
    };
    return draw;
  }

  /* origin: {x, y} in viewport px, where the new mode breaks through */
  function set(t, origin) {
    if (t !== 'light' && t !== 'dark') return;
    if (t === get() || busy) return;
    save(KEY, t);
    var x = origin ? origin.x : innerWidth / 2, y = origin ? origin.y : 40;
    var R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    function swap() { apply(t); notify(t); }
    if (reduce) { swap(); return; }
    busy = true;
    sound.bell(t === 'light' ? 1 : 0);
    if (t === 'light') stage(inverseFx(x, y, R), 2.25, swap);
    else stage(shadowFx(x, y, R), 2.05, swap);
  }
  function toggle(origin) { set(get() === 'light' ? 'dark' : 'light', origin); }
  function on(fn) { subs.push(fn); }

  /* read the active palette from CSS (canvas code uses this) */
  function palette() {
    var cs = getComputedStyle(root), v = function (n) { return cs.getPropertyValue(n).trim(); };
    return { bg: v('--ink-900'), bg2: v('--ink-800'), card: v('--ink-700'), line: v('--ink-500'), text: v('--text'), muted: v('--muted'), heading: v('--heading'),
      accent: v('--red-400'), accent2: v('--red-500'), deep: v('--red-700'), ink: v('--red-800'), gold: v('--pink-400'), goldSoft: v('--pink-300'),
      pink: v('--pink-400'), pinkSoft: v('--pink-300'), light: get() === 'light' };
  }

  /* ── clock sounds: tick, bell, shot (both modes, opt-in) ── */
  var actx = null, soundOn = load(SKEY) === '1', lastTick = 0, noiseBuf = null;
  function ctx() {
    if (!actx) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; actx = new A(); }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function noise(c) {
    if (noiseBuf) return noiseBuf;
    noiseBuf = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }
  var sound = {
    enabled: function () { return soundOn; },
    set: function (v) {
      soundOn = !!v; save(SKEY, soundOn ? '1' : '0');
      Array.prototype.forEach.call(document.querySelectorAll('.sound-toggle'), function (b) {
        b.setAttribute('aria-pressed', soundOn); b.setAttribute('aria-label', soundOn ? 'Turn clock sounds off' : 'Turn clock sounds on');
      });
      if (soundOn) { ctx(); sound.bell(1, 0.6); }
    },
    /* an escapement tick: a filtered click */
    tick: function (gain) {
      if (!soundOn) return;
      var now = performance.now(); if (now - lastTick < 45) return; lastTick = now;
      var c = ctx(); if (!c) return;
      var t = c.currentTime, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = noise(c); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 6;
      g.gain.setValueAtTime(0.22 * (gain || 1), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
      src.connect(f); f.connect(g); g.connect(c.destination); src.start(t, Math.random() * 0.4, 0.05);
    },
    /* a tower bell: low inharmonic partials, long decay */
    bell: function (variant, gain) {
      if (!soundOn) return;
      var c = ctx(); if (!c) return;
      var base = variant ? 392 : 261.6, t = c.currentTime, g = c.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12 * (gain || 1), t + 0.01); g.gain.exponentialRampToValueAtTime(0.0006, t + 2.6);
      g.connect(c.destination);
      [[1, 1], [2.0, 0.5], [2.4, 0.32], [3.0, 0.2], [4.2, 0.12], [5.4, 0.06]].forEach(function (p) {
        var o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.value = base * p[0]; og.gain.value = p[1];
        o.connect(og); og.connect(g); o.start(t); o.stop(t + 2.7);
      });
    },
    /* a flintlock shot: a crack of noise over a low thump */
    shot: function () {
      if (!soundOn) return;
      var c = ctx(); if (!c) return;
      var t = c.currentTime, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = noise(c); f.type = 'lowpass'; f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.25);
      g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      src.connect(f); f.connect(g); g.connect(c.destination); src.start(t, 0, 0.32);
      var o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.22);
      og.gain.setValueAtTime(0.35, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.25); o.connect(og); og.connect(c.destination); o.start(t); o.stop(t + 0.26);
    },
    chime: function (i, gain) { sound.tick(gain); }   // older callers
  };

  window.Theme = { get: get, set: set, toggle: toggle, on: on, palette: palette, sound: sound, swapSymbols: swapSymbols };

  function init() {
    apply(get());
    Array.prototype.forEach.call(document.querySelectorAll('.theme-toggle'), function (b) {
      b.addEventListener('click', function () {
        var r = b.getBoundingClientRect(), o = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        if (window.Shadows && !reduce && !busy) Shadows.fire(o.x, o.y, o.x + 1, o.y + 60, { quiet: true });
        toggle(o);
      });
      b.addEventListener('mouseenter', function () { sound.tick(0.6); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.sound-toggle'), function (b) {
      b.setAttribute('aria-pressed', soundOn);
      b.setAttribute('aria-label', soundOn ? 'Turn clock sounds off' : 'Turn clock sounds on');
      b.addEventListener('click', function () { sound.set(!soundOn); });
    });
  }
  // loaded at the end of <body>: the markup is already parsed, so apply now (before first paint)
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
