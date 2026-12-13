/* ════════════════════════════════════════════════════════════════════
   LILY: the Skills section is one spider lily, in WebGL, by hand.
   Six florets, one per stack. Every long stamen is a skill (the longer,
   the more I ship with it; a fuller anther, the more projects use it).
   The tepals are narrow ribbons that recurve and curl, with ruffled edges.
   It blooms as you scroll into it; then each scroll step turns the flower
   and leans in on the next stack, and at the end it pulls back to show
   the whole thing. White by day, golden at dusk, red at night.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var R = window.Rooms, TH = window.Theme, SG = window.Signal, MEM = window.Memory, Viz = window.Viz;
  var track = document.getElementById('lilyTrack');
  if (!track || !R || !R.fields || !R.fields.length) return;
  var stage = track.querySelector('.ly-sticky'), canvas = track.querySelector('.ly-canvas'), labelsEl = track.querySelector('.ly-labels');
  var readEl = track.querySelector('.ly-read'), railEl = track.querySelector('.ly-rail'), hintEl = track.querySelector('.ly-hint'), popEl = track.querySelector('.ly-pop');
  var root = document.documentElement, esc = Viz.esc;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function still() { return reduce || root.classList.contains('calm'); }
  function gentle() { return SG && SG.gentle ? SG.gentle() : false; }
  var FIELDS = R.fields, SKILLS = R.skills, N = FIELDS.length;

  /* ───────── vectors and matrices ───────── */
  var UP = [0, 1, 0];
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function mad(o, a, s) { return [o[0] + a[0] * s, o[1] + a[1] * s, o[2] + a[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function len(a) { return Math.hypot(a[0], a[1], a[2]); }
  function norm(a) { var l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function lerp3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function wrapA(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function perspective(fy, asp, n, f) { var t = 1 / Math.tan(fy / 2), nf = 1 / (n - f); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]; }
  function lookAt(e, c, u) {
    var z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
  }
  function mmul(a, b) { var o = new Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ───────── the flower's anatomy ───────── */
  var rand = rng(11);
  var ELEV = [0.1, 0.24, 0.02, 0.18, 0.3, 0.06];
  var florets = FIELDS.map(function (f, k) {
    var th = k / N * Math.PI * 2 + 0.18, el = ELEV[k % ELEV.length];
    var mine = SKILLS.filter(function (s) { return s.field === f; });
    var pro = mine.filter(function (s) { return s.tier === 'pro'; }), fam = mine.filter(function (s) { return s.tier === 'fam'; });
    // longest stamens in the middle of the fan
    var ordered = [], left = true;
    pro.concat(fam).forEach(function (s) { if (left) ordered.unshift(s); else ordered.push(s); left = !left; });
    var M = ordered.length;
    var stamens = ordered.map(function (s, m) {
      var x = M > 1 ? m / (M - 1) - 0.5 : 0;
      return { s: s, ang: x * 1.5, dip: (m % 2 ? 0.07 : -0.05) + (rand() - 0.5) * 0.06, arc: 1.0 + rand() * 0.28, len: s.tier === 'pro' ? 2.3 + rand() * 0.12 : 1.85 + rand() * 0.15, rad: s.tier === 'pro' ? 0.0095 : 0.0072, an: 0.75 + 0.6 * Math.min(1, s.used.length / 10), ph: rand() * 6.28 };
    });
    var tepals = []; for (var j = 0; j < 6; j++) tepals.push({ psi: j * Math.PI / 3 + 0.3 + (rand() - 0.5) * 0.25, len: 1.08 + rand() * 0.16, curl: 3.0 + rand() * 0.7, ph: rand() * 6.28, tw: (rand() - 0.5) * 0.6 });
    return { f: f, k: k, th: th, dir: [Math.cos(el) * Math.cos(th), Math.sin(el), Math.cos(el) * Math.sin(th)], delay: k * 0.045, stamens: stamens, tepals: tepals, style: { ang: 0.05, dip: 0.1, arc: 0.9, len: 2.6, rad: 0.0065, an: 0.6, ph: rand() * 6.28 } };
  });
  var SEG_T = 24, ACR = 7, SEG_S = 28;

  function frameOf(F, b) {
    var e = smooth((b - F.delay) / (1 - 0.25));
    var bud = norm(add(mul(UP, 2.4), mul(F.dir, 0.55)));
    var a = norm(lerp3(bud, F.dir, e));
    var u = norm(sub(UP, mul(a, dot(a, UP)))), w = cross(a, u);
    return { a: a, u: u, w: w, B: mul(a, 0.1 + 0.26 * e), e: e };
  }
  function stamenPts(Fr, st, out) {
    var e = smooth((Fr.e - 0.18) / 0.82), L = 0.22 + (st.len - 0.22) * e;
    var d0 = norm(add(add(Fr.a, mul(Fr.w, Math.sin(st.ang) * 0.8 * e)), mul(Fr.u, st.dip * e - 0.12 * e)));
    var up = norm(sub(UP, mul(d0, dot(d0, UP)))), p = mad(Fr.B, Fr.a, 0.03), ds = L / SEG_S;
    out.length = 0;
    for (var i = 0; i <= SEG_S; i++) {
      out.push(p);
      var t = (i + 0.5) / SEG_S, g = (-0.1 + st.arc * Math.pow(t, 1.75)) * e;
      p = mad(p, add(mul(d0, Math.cos(g)), mul(up, Math.sin(g))), ds);
    }
    return out;
  }

  /* ───────── building the mesh (positions change only while it blooms) ───────── */
  var FL = 13, data = null, arr = [], first = true, o = 0, idx = [], vcount = 0;
  function pv(p, n, kind, ac, t, fl, flex, ph, id) {
    if (first) { arr.push(p[0], p[1], p[2], n[0], n[1], n[2], kind, ac, t, fl, flex, ph, id); vcount++; }
    else { data[o++] = p[0]; data[o++] = p[1]; data[o++] = p[2]; data[o++] = n[0]; data[o++] = n[1]; data[o++] = n[2]; data[o++] = kind; data[o++] = ac; data[o++] = t; data[o++] = fl; data[o++] = flex; data[o++] = ph; data[o++] = id; }
  }
  function grid(rows, cols, P, info) {
    var base = first ? vcount : 0, r, c;
    for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
      var a = P[Math.min(rows - 1, r + 1)][c], b = P[Math.max(0, r - 1)][c], d = P[r][Math.min(cols - 1, c + 1)], e = P[r][Math.max(0, c - 1)];
      var n = norm(cross(sub(a, b), sub(d, e)));
      var I = info(r, c); pv(P[r][c], n, I[0], I[1], I[2], I[3], I[4], I[5], I[6]);
    }
    if (first) for (r = 0; r < rows - 1; r++) for (c = 0; c < cols - 1; c++) { var q = base + r * cols + c; idx.push(q, q + cols, q + 1, q + 1, q + cols, q + cols + 1); }
  }
  function tube(pts, radius, kind, fl, ph, id, taper, sides) {
    var SIDES = sides || 5, base = first ? vcount : 0, nseg = pts.length, prevN = null;
    for (var i = 0; i < nseg; i++) {
      var T = norm(sub(pts[Math.min(nseg - 1, i + 1)], pts[Math.max(0, i - 1)]));
      var Nn = prevN ? norm(sub(prevN, mul(T, dot(prevN, T)))) : norm(cross(T, Math.abs(T[1]) < 0.9 ? UP : [1, 0, 0]));
      prevN = Nn; var Bn = cross(T, Nn), t = i / (nseg - 1), rr = radius * (1 - taper * t);
      for (var s = 0; s < SIDES; s++) {
        var an = s / SIDES * Math.PI * 2, dir = add(mul(Nn, Math.cos(an)), mul(Bn, Math.sin(an)));
        pv(mad(pts[i], dir, rr), dir, kind, 0, t, fl, kind === 3 ? 0 : t, ph, id);
      }
    }
    if (first) for (var i2 = 0; i2 < nseg - 1; i2++) for (var s2 = 0; s2 < SIDES; s2++) {
      var a0 = base + i2 * SIDES + s2, a1 = base + i2 * SIDES + (s2 + 1) % SIDES;
      idx.push(a0, a0 + SIDES, a1, a1, a0 + SIDES, a1 + SIDES);
    }
  }
  function blob(c, X, Y, Z, rx, ry, rz, kind, fl, ph, id) {
    var base = first ? vcount : 0, SL = 8, ST = 6;
    for (var i = 0; i <= ST; i++) {
      var v = i / ST * Math.PI, sv = Math.sin(v), cv = Math.cos(v);
      for (var j = 0; j < SL; j++) {
        var u = j / SL * Math.PI * 2, lx = Math.cos(u) * sv, ly = cv, lz = Math.sin(u) * sv;
        var p = add(add(add(c, mul(X, lx * rx)), mul(Y, ly * ry)), mul(Z, lz * rz));
        var n = norm(add(add(mul(X, lx / rx), mul(Y, ly / ry)), mul(Z, lz / rz)));
        pv(p, n, kind, 0, 1, fl, 1, ph, id);
      }
    }
    if (first) for (var i2 = 0; i2 < ST; i2++) for (var j2 = 0; j2 < SL; j2++) {
      var a0 = base + i2 * SL + j2, a1 = base + i2 * SL + (j2 + 1) % SL;
      idx.push(a0, a0 + SL, a1, a1, a0 + SL, a1 + SL);
    }
  }
  var tmpPts = [];
  function build(b) {
    o = 0;
    // the stem: thick, leafless, running out of the frame
    var stem = []; for (var i = 0; i <= 10; i++) { var t = i / 10; stem.push([0.06 * t * t, -t * 7.5, 0.03 * t]); }
    tube(stem, 0.048, 3, -1, 0, -1, -0.3, 10);
    florets.forEach(function (F) {
      var Fr = frameOf(F, b); F.fr = Fr;
      // pedicel and ovary
      tube([[0, -0.02, 0], mul(Fr.B, 0.5), Fr.B], 0.017, 3, F.k, 0, -1, 0.2, 6);
      blob(Fr.B, Fr.a, Fr.u, Fr.w, 0.06, 0.032, 0.032, 3, F.k, 0, -1);
      // tepals: narrow ribbons that recurve and curl, edges ruffled
      F.tepals.forEach(function (tp) {
        var e = smooth(Fr.e / 0.9), L = tp.len * (0.5 + 0.5 * e);
        var spine = [], tans = [], p = mad(Fr.B, Fr.a, 0.02), r;
        for (var i2 = 0; i2 <= SEG_T; i2++) {
          var t2 = i2 / SEG_T, ps = tp.psi + tp.tw * t2 * e;
          r = add(mul(Fr.u, Math.cos(ps)), mul(Fr.w, Math.sin(ps)));
          var th = mix(0.24 - 0.5 * t2, 0.3 + 0.95 * t2 + tp.curl * t2 * t2 * t2, e);
          var dir = add(mul(Fr.a, Math.cos(th)), mul(r, Math.sin(th)));
          spine.push(p); tans.push(dir);
          p = mad(p, dir, L / SEG_T);
        }
        var P = [];
        for (var r2 = 0; r2 <= SEG_T; r2++) {
          var t3 = r2 / SEG_T, ps2 = tp.psi + tp.tw * t3 * e;
          var tau = add(mul(Fr.u, -Math.sin(ps2)), mul(Fr.w, Math.cos(ps2)));
          var nrm = norm(cross(tans[r2], tau));
          var hw = 0.062 * Math.pow(Math.sin(Math.PI * Math.min(0.999, Math.pow(t3, 0.8) * 0.98 + 0.02)), 0.8) * (1 - 0.32 * t3) * (0.92 + 0.08 * e);
          var row = [];
          for (var c = 0; c < ACR; c++) {
            var ac = c / (ACR - 1) * 2 - 1;
            var ruff = e * (0.024 * Math.sin(t3 * Math.PI * 2 * 6.5 + tp.ph) + 0.011 * Math.sin(t3 * Math.PI * 2 * 12 + tp.ph * 2 + ac)) * ac * ac * (0.35 + 0.65 * t3);
            var cup = -0.012 * (1 - ac * ac) * e;
            row.push(mad(mad(spine[r2], tau, hw * ac), nrm, ruff + cup));
          }
          P.push(row);
        }
        grid(SEG_T + 1, ACR, P, function (rr, cc) { return [0, cc / (ACR - 1) * 2 - 1, rr / SEG_T, F.k, 0.18 * rr / SEG_T, tp.ph, -1]; });
      });
      // stamens: one per skill, an anther set crosswise at the tip
      F.stamens.forEach(function (st) {
        var pts = stamenPts(Fr, st, tmpPts).slice();
        tube(pts, st.rad, 1, F.k, st.ph, st.s.i, 0.35);
        var tip = pts[pts.length - 1], T = norm(sub(tip, pts[pts.length - 2])), side = norm(cross(T, UP)), nn = cross(side, T), k = st.an * smooth((Fr.e - 0.35) / 0.65);
        blob(tip, side, T, nn, 0.05 * k + 0.004, 0.014 * k + 0.003, 0.019 * k + 0.003, 2, F.k, st.ph, st.s.i);
        st.tip = tip;
      });
      // the style: the longest, with a small pale stigma; it carries the stack's name
      var spts = stamenPts(Fr, F.style, tmpPts).slice();
      tube(spts, F.style.rad, 4, F.k, F.style.ph, -1, 0.2);
      var stip = spts[spts.length - 1];
      blob(stip, [1, 0, 0], [0, 1, 0], [0, 0, 1], 0.014, 0.014, 0.014, 4, F.k, F.style.ph, -1);
      F.styleTip = stip;
      // where the camera leans in for this stack
      var cen = [0, 0, 0]; F.stamens.forEach(function (st) { cen = add(cen, st.tip); });
      cen = mul(cen, 1 / Math.max(1, F.stamens.length));
      F.focus = lerp3(Fr.B, cen, 0.55);
    });
    if (first) { data = new Float32Array(arr); arr = null; first = false; }
  }

  /* ───────── WebGL ───────── */
  var gl = null;
  try { gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }) || canvas.getContext('experimental-webgl'); } catch (e) { gl = null; }
  if (!gl) { track.classList.add('ly-nogl'); fallback(); return; }
  var VS = [
    'attribute vec3 aPos; attribute vec3 aNrm; attribute vec4 aInfo; attribute vec3 aSway;',
    'uniform mat4 uVP; uniform float uTime; uniform float uSway;',
    'varying vec3 vN; varying vec3 vW; varying vec4 vInfo; varying float vId;',
    'void main(){',
    '  vec3 p = aPos; float fl = aSway.x * aSway.x * uSway;',
    '  p += vec3(sin(uTime*1.1+aSway.y), 0.55*sin(uTime*0.83+aSway.y*1.7), cos(uTime*0.93+aSway.y*1.3)) * 0.03 * fl;',
    '  vN = aNrm; vW = p; vInfo = aInfo; vId = aSway.z;',
    '  gl_Position = uVP * vec4(p, 1.0);',
    '}'].join('\n');
  var FS = [
    'precision mediump float;',
    'uniform vec3 uEye; uniform vec3 uPB; uniform vec3 uPT; uniform vec3 uPP; uniform vec3 uSt; uniform vec3 uAn; uniform vec3 uGr;',
    'uniform float uActive; uniform float uFocus; uniform float uHot; uniform float uTrans; uniform float uDay; uniform vec3 uBg; uniform vec2 uFog;',
    'varying vec3 vN; varying vec3 vW; varying vec4 vInfo; varying float vId;',
    'void main(){',
    '  vec3 N = normalize(vN); vec3 V = normalize(uEye - vW);',
    '  if (dot(N, V) < 0.0) N = -N;',
    '  float kind = vInfo.x, ac = abs(vInfo.y), t = vInfo.z;',
    '  vec3 base; float wrapK = 0.3; float tr = 0.0; float spK = 0.12;',
    '  if (kind < 0.5) {',
    '    base = mix(uPB, uPT, pow(t, 0.5));',
    '    base = mix(base, uPP, smoothstep(0.45, 1.0, ac) * 0.55 * smoothstep(0.08, 0.45, t));',
    '    base *= 0.88 + 0.12 * ac; wrapK = 0.6; tr = uTrans; spK = 0.1;',
    '  } else if (kind < 1.5) { base = uSt * (0.78 + 0.22 * t); wrapK = 0.45; tr = uTrans * 0.5; }',
    '  else if (kind < 2.5) { base = uAn; spK = 0.3; }',
    '  else if (kind < 3.5) { base = uGr; spK = 0.25; wrapK = 0.2; }',
    '  else { base = mix(uSt, uPP, 0.35); wrapK = 0.45; }',
    '  vec3 L1 = normalize(vec3(-0.55, 0.8, 0.5)); vec3 L2 = normalize(vec3(0.75, 0.15, -0.6));',
    '  float d1 = max(0.0, (dot(N, L1) + wrapK) / (1.0 + wrapK)); float d2 = max(0.0, dot(N, L2));',
    '  float back = pow(max(0.0, dot(V, -L1)), 2.0) * 0.45 + max(0.0, -dot(N, L1)) * 0.55;',
    '  float sp = pow(max(0.0, dot(N, normalize(L1 + V))), 30.0);',
    '  vec3 col = base * (0.3 + 0.82 * d1 * vec3(1.0, 0.97, 0.93) + 0.28 * d2 * vec3(0.82, 0.9, 1.0)) + base * tr * back + vec3(sp * spK);',
    '  if (vInfo.w > -0.5 && abs(vInfo.w - uActive) > 0.5) { float l = dot(col, vec3(0.3, 0.59, 0.11)); col = mix(col, vec3(l), 0.22 * uFocus) * (1.0 - 0.26 * uFocus * (1.0 - 0.7 * uDay)); }',
    '  if (vId > -0.5 && abs(vId - uHot) < 0.5) col = mix(col, vec3(1.0, 0.98, 0.9), 0.4);',
    '  col = mix(col, uBg, smoothstep(uFog.x, uFog.y, distance(uEye, vW)) * 0.62);',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'].join('\n');
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  var prog = gl.createProgram();
  try { gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); } catch (err) { if (window.console) console.warn('lily shader', err); track.classList.add('ly-nogl'); fallback(); return; }
  gl.useProgram(prog);
  var U = {}; ['uVP', 'uTime', 'uSway', 'uEye', 'uPB', 'uPT', 'uPP', 'uSt', 'uAn', 'uGr', 'uActive', 'uFocus', 'uHot', 'uTrans', 'uDay', 'uBg', 'uFog'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
  var A = { aPos: [3, 0], aNrm: [3, 3], aInfo: [4, 6], aSway: [3, 10] };
  build(1); // fixes the topology
  var vbo = gl.createBuffer(), ibo = gl.createBuffer(), nIdx = idx.length;
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  Object.keys(A).forEach(function (n) { var l = gl.getAttribLocation(prog, n); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, A[n][0], gl.FLOAT, false, FL * 4, A[n][1] * 4); });
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0);
  var builtB = 1;

  /* ───────── colours of the hour ───────── */
  var PAL = {
    night: { pb: '#7E0C22', pt: '#E2384C', pp: '#F6A5AE', st: '#D9344B', an: '#4B2A1D', gr: '#56602E', tr: 0.6 },
    dusk:  { pb: '#B9561A', pt: '#F7B640', pp: '#FDE3A0', st: '#EFAA3C', an: '#8A3812', gr: '#5D632F', tr: 0.55 },
    day:   { pb: '#E6D6D1', pt: '#FFFFFF', pp: '#FFFFFF', st: '#F7F2EC', an: '#C99A3E', gr: '#6E7D3A', tr: 0.3 }
  };
  function palOf(h) { var p = PAL[h] || PAL.night; return { pb: hex(p.pb), pt: hex(p.pt), pp: hex(p.pp), st: hex(p.st), an: hex(p.an), gr: hex(p.gr), tr: p.tr, day: h === 'day' ? 1 : 0 }; }
  var hour = TH ? TH.get() : 'night', col = palOf(hour), goal = palOf(hour);

  /* ───────── pollen in the air: depth you can feel when the camera moves ───────── */
  var PVS = [
    'attribute vec3 aP; attribute float aS;',
    'uniform mat4 uVP; uniform float uTime; uniform float uPx;',
    'varying float vA;',
    'void main(){',
    '  float f = fract(uTime * 0.012 * (0.6 + aS) + aS * 7.0);',
    '  vec3 p = aP + vec3(sin(uTime * 0.31 + aP.y * 2.0) * 0.18, f * 4.2 - 2.1, cos(uTime * 0.27 + aP.x) * 0.18);',
    '  gl_Position = uVP * vec4(p, 1.0);',
    '  gl_PointSize = clamp(uPx * (0.45 + aS) / gl_Position.w, 1.0, 26.0);',
    '  vA = sin(f * 3.14159) * (0.25 + 0.75 * aS);',
    '}'].join('\n');
  var PFS = [
    'precision mediump float;',
    'uniform vec3 uC; uniform float uAlpha; varying float vA;',
    'void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, r) * vA * uAlpha; gl_FragColor = vec4(uC * a, a); }'].join('\n');
  var pprog = gl.createProgram(), PU = {}, pbo = gl.createBuffer(), NP = 110, pl = {};
  try { gl.attachShader(pprog, sh(gl.VERTEX_SHADER, PVS)); gl.attachShader(pprog, sh(gl.FRAGMENT_SHADER, PFS)); gl.linkProgram(pprog); } catch (err) { pprog = null; }
  if (pprog) {
    ['uVP', 'uTime', 'uPx', 'uC', 'uAlpha'].forEach(function (n) { PU[n] = gl.getUniformLocation(pprog, n); });
    pl.aP = gl.getAttribLocation(pprog, 'aP'); pl.aS = gl.getAttribLocation(pprog, 'aS');
    var pd = new Float32Array(NP * 4), pr = rng(5);
    for (var q = 0; q < NP; q++) { pd[q * 4] = (pr() - 0.5) * 9; pd[q * 4 + 1] = (pr() - 0.3) * 2.6; pd[q * 4 + 2] = (pr() - 0.5) * 9; pd[q * 4 + 3] = pr(); }
    gl.bindBuffer(gl.ARRAY_BUFFER, pbo); gl.bufferData(gl.ARRAY_BUFFER, pd, gl.STATIC_DRAW);
  }

  /* ───────── the camera: a shot for every stack ───────── */
  var W = 1, H = 1, dpr = 1;
  // each stack gets its own angle: low and looking up, high and looking in, the tips coming at you...
  var SHOTS = [
    { yo: 0.55, pitch: -0.1, dm: 1.0, fov: 0.56, roll: 0.025 },
    { yo: 0.95, pitch: 0.52, dm: 0.92, fov: 0.52, roll: -0.035 },
    { yo: 0.22, pitch: -0.3, dm: 0.9, fov: 0.6, roll: 0.05 },
    { yo: 1.2, pitch: 0.2, dm: 0.84, fov: 0.48, roll: -0.025 },
    { yo: 0.7, pitch: 0.8, dm: 1.0, fov: 0.54, roll: 0 },
    { yo: 0.45, pitch: 0.05, dm: 1.04, fov: 0.56, roll: -0.03 }
  ];
  var portrait = false, yawOff = 0, pitchOff = 0, dragging = false, lastTouch = 0, VP = null, eye = [0, 0, 8], camNow = null;
  function tn(f) { return Math.tan(f / 2); }
  function overviewD(f) { var asp = W / H; return Math.max(3.5 / (tn(f) * asp), 2.15 / tn(f)); }
  function fitD(f) { var asp = W / H; return portrait ? 1.5 / (tn(f) * Math.max(0.45, asp)) : 4.7 / (2 * tn(f) * Math.min(asp, 2.4)); }
  function stopFor(k) {
    var F = florets[k], S = SHOTS[k % SHOTS.length], c = F.focus || [0, 0.5, 0];
    if (portrait) return { t: add(c, [0, 0.12, 0]), yaw: S.yo - F.th + 0.3, pitch: clamp(S.pitch, -0.15, 0.5), d: fitD(0.56) * S.dm, fov: 0.56, roll: S.roll * 0.6, sx: 0.05 };
    return { t: c, yaw: S.yo - F.th, pitch: S.pitch, d: fitD(S.fov) * S.dm, fov: S.fov, roll: S.roll, sx: 0.06 };
  }
  function introShots() {
    var s0 = stopFor(0);
    return {
      bud: { t: [0, 0.3, 0], yaw: s0.yaw + 1.9, pitch: -0.08, d: overviewD(0.5) * 0.36, fov: 0.5, roll: 0.03, sx: 0 },
      hero: { t: [0.15, 0.62, 0], yaw: s0.yaw + 0.95, pitch: 0.3, d: overviewD(0.56) * 0.98, fov: 0.56, roll: 0, sx: portrait ? 0 : 0.08 },
      fin: { t: [0.15, 0.6, 0], yaw: stopFor(N - 1).yaw - 0.95, pitch: 0.26, d: overviewD(0.56), fov: 0.56, roll: 0, sx: portrait ? 0 : 0.1 }
    };
  }
  function resize() {
    var r = stage.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1); W = Math.max(1, r.width); H = Math.max(1, r.height);
    portrait = W / H < 1;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    labelEls.concat(styleEls).forEach(function (el) { el._w = 0; });
    readBg(); dirty = true;
  }
  var bg = [0.07, 0.05, 0.09];
  function readBg() { var v = getComputedStyle(root).getPropertyValue('--bg-rgb').split(',').map(function (x) { return parseFloat(x) / 255; }); if (v.length === 3 && !isNaN(v[0])) bg = v; }

  /* ───────── the walk: keyframes along the section's scroll ───────── */
  var P0 = 0.17, P1 = 0.85, SEG = (P1 - P0) / N, HOLD = SEG * 0.2;
  function centre(k) { return P0 + SEG * (k + 0.5); }
  function keys() {
    var I = introShots(), K = [{ p: 0, c: I.bud }, { p: 0.105, c: I.hero }];
    for (var k = 0; k < N; k++) { var s = stopFor(k); K.push({ p: centre(k) - HOLD, c: s, k: k }); K.push({ p: centre(k) + HOLD, c: s, k: k }); }
    K.push({ p: 0.915, c: I.fin }); K.push({ p: 1, c: I.fin });
    return K;
  }
  function smoother(t) { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }
  function interp(a, b, t, arc) {
    var c = { t: lerp3(a.t, b.t, t), yaw: a.yaw + wrapA(b.yaw - a.yaw) * t, pitch: mix(a.pitch, b.pitch, t), d: mix(a.d, b.d, t), fov: mix(a.fov, b.fov, t), roll: mix(a.roll, b.roll, t), sx: mix(a.sx, b.sx, t) };
    if (arc) { var s = Math.sin(Math.PI * t); c.d *= 1 + 0.32 * s; c.pitch += 0.16 * s; }   // swing out and over on the way between blooms
    return c;
  }
  var bloom = 1, active = 0, labelA = 0, readA = 0, outA = 0, railP = 0, visited = {}, lastActive = -1, staticK = 0;
  function plan(p) {
    if (still()) { bloom = 1; active = staticK; labelA = 1; readA = 1; outA = 0; railP = (staticK + 0.5) / N; return stopFor(staticK); }
    bloom = smooth(p / 0.1);
    var K = keys(), i = 0;
    while (i < K.length - 2 && p >= K[i + 1].p) i++;
    var a = K[i], b = K[i + 1], t = smoother((p - a.p) / Math.max(1e-4, b.p - a.p));
    var cam = a.c === b.c ? a.c : interp(a.c, b.c, t, i > 0);
    // which stack, and how fully its labels are shown
    var best = 0, bd = 9; for (var k = 0; k < N; k++) { var dd = Math.abs(p - centre(k)); if (dd < bd) { bd = dd; best = k; } }
    active = best;
    labelA = clamp(1 - (bd - HOLD) / (SEG * 0.28), 0, 1);
    readA = smooth((p - 0.12) / 0.05) * (1 - smooth((p - 0.86) / 0.04));
    outA = smooth((p - 0.89) / 0.03);
    railP = clamp((p - P0) / (P1 - P0), 0, 1);
    return cam;
  }
  function scrollToStack(k) {
    if (still()) { staticK = k; dirty = true; kick(); return; }
    var span = track.offsetHeight - window.innerHeight, top = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + centre(k) * span, behavior: 'smooth' });
  }
  function progress() {
    var r = track.getBoundingClientRect(), span = Math.max(1, track.offsetHeight - window.innerHeight);
    return clamp(-r.top / span, 0, 1);
  }

  /* ───────── labels, leader lines, readout, rail ───────── */
  var labelEls = [], styleEls = [], lineEls = [], linesEl = track.querySelector('.ly-lines'), outroEl = track.querySelector('.ly-outro'), SVGNS = 'http://www.w3.org/2000/svg';
  function buildUi() {
    var html = '';
    florets.forEach(function (F) {
      html += '<span class="ly-f" data-k="' + F.k + '">' + esc(F.f.short) + '</span>';
      F.stamens.forEach(function (st) { html += '<button type="button" tabindex="-1" class="ly-l ' + st.s.tier + '" data-k="' + F.k + '" data-i="' + st.s.i + '"><b>' + esc(st.s.name) + '</b><i>' + st.s.used.length + '</i></button>'; });
    });
    labelsEl.innerHTML = html;
    labelEls = Array.prototype.slice.call(labelsEl.querySelectorAll('.ly-l'));
    styleEls = Array.prototype.slice.call(labelsEl.querySelectorAll('.ly-f'));
    if (linesEl) { linesEl.innerHTML = ''; labelEls.forEach(function (el) { var l = document.createElementNS(SVGNS, 'line'); linesEl.appendChild(l); el._line = l; if (el.classList.contains('pro')) l.setAttribute('class', 'pro'); }); }
    railEl.innerHTML = '<span class="ly-rail-track" aria-hidden="true"><i></i></span>' + florets.map(function (F) { return '<button type="button" data-k="' + F.k + '" aria-label="' + esc(F.f.cat) + '"><span>' + esc(F.f.short) + '</span><i aria-hidden="true"></i></button>'; }).join('');
    var total = SKILLS.length;
    if (outroEl) outroEl.innerHTML = '<span class="ly-o-k">the whole flower</span><span class="ly-o-n"><b>' + total + '</b> tools · <b>' + N + '</b> stacks · one lily</span>';
    var sr = track.querySelector('.ly-sr');
    if (sr) sr.innerHTML = florets.map(function (F) { return '<li><b>' + esc(F.f.cat) + ':</b> proficient in ' + F.stamens.filter(function (x) { return x.s.tier === 'pro'; }).map(function (x) { return esc(x.s.name); }).join(', ') + '; familiar with ' + F.stamens.filter(function (x) { return x.s.tier === 'fam'; }).map(function (x) { return esc(x.s.name); }).join(', ') + '.</li>'; }).join('');
  }
  var swapT = 0;
  function readHtml(k) {
    var F = florets[k], f = F.f, pro = 0, fam = 0, used = {};
    F.stamens.forEach(function (st) { if (st.s.tier === 'pro') pro++; else fam++; st.s.used.forEach(function (p) { used[p.id] = 1; }); });
    return '<div class="ly-num" aria-hidden="true"><b>' + String(k + 1).padStart(2, '0') + '</b><span>/' + String(N).padStart(2, '0') + '</span></div>' +
      '<div class="ly-txt"><p class="ly-kick">stack ' + String(k + 1).padStart(2, '0') + ' of ' + String(N).padStart(2, '0') + '</p><h3 class="ly-name">' + esc(f.cat) + '</h3><p class="ly-desc">' + esc(f.desc) + '</p>' +
      '<p class="ly-stats"><span><b>' + pro + '</b> I ship with</span><span><b>' + fam + '</b> sharpening</span><span><b>' + Object.keys(used).length + '</b> projects</span></p></div>';
  }
  function paintRead(k, animate) {
    Array.prototype.forEach.call(railEl.querySelectorAll('button'), function (b, i) { b.setAttribute('aria-current', i === k ? 'true' : 'false'); });
    clearTimeout(swapT);
    if (!animate || still()) { readEl.innerHTML = readHtml(k); return; }
    readEl.classList.add('out');
    swapT = setTimeout(function () {
      readEl.innerHTML = readHtml(k); readEl.classList.remove('out'); readEl.classList.add('in');
      SG.decode(readEl.querySelector('.ly-name'), { per: [12, 26], label: false });
      setTimeout(function () { readEl.classList.remove('in'); }, 700);
    }, 220);
  }
  function project(p) {
    var x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
    return [(x / w * 0.5 + 0.5) * W, (1 - (y / w * 0.5 + 0.5)) * H, w];
  }
  function glide(el, x, y, k, snap) {
    if (snap || el._x == null) { el._x = x; el._y = y; } else { el._x += (x - el._x) * k; el._y += (y - el._y) * k; }
    el.style.transform = 'translate3d(' + el._x.toFixed(1) + 'px,' + el._y.toFixed(1) + 'px,0)';
  }
  function placeLabels(dt) {
    var F = florets[active], items = [], k = 1 - Math.exp(-dt * 14);
    // stack names ride the styles; in the overview all six show
    styleEls.forEach(function (el, i) {
      var G = florets[i], sp = project(G.styleTip), a = clamp((1 - readA) * bloom * 1.25 - 0.25, 0, 1) * (sp[2] > 0 ? 1 : 0);
      if (!el._w) { el._w = el.offsetWidth; el._h = el.offsetHeight; }
      if (i === active && labelA > 0.02) { items.push({ el: el, field: true, x: sp[0], y: sp[1], w: el._w, h: el._h }); el.style.opacity = Math.max(a, labelA).toFixed(3); el.classList.add('on'); return; }
      el.classList.remove('on');
      var was = +el.style.opacity || 0;
      el.style.opacity = a.toFixed(3);
      glide(el, clamp(sp[0] - el._w / 2, 4, W - el._w - 4), clamp(sp[1] - el._h * 1.6, 4, H - el._h - 4), k, was < 0.02);
    });
    var base = project(F.fr.B), sum = 0;
    F.stamens.forEach(function (st) { sum += project(st.tip)[0] - base[0]; });
    var right = sum >= 0;
    labelEls.forEach(function (el) {
      var kk = +el.dataset.k;
      if (kk !== active || labelA <= 0.02) { if (el.style.opacity !== '0') { el.style.opacity = '0'; el.classList.remove('live'); if (el._line) el._line.style.opacity = '0'; el._x = null; } return; }
      var st = null; for (var m = 0; m < F.stamens.length; m++) if (F.stamens[m].s.i === +el.dataset.i) { st = F.stamens[m]; break; }
      var sp = project(st.tip);
      if (!el._w) { el._w = el.offsetWidth; el._h = el.offsetHeight; }
      items.push({ el: el, st: st, x: sp[0], y: sp[1], ax: sp[0], ay: sp[1], w: el._w, h: el._h });
    });
    items.sort(function (a, b) { return a.y - b.y; });
    for (var q = 1; q < items.length; q++) { var gap = (items[q - 1].h + items[q].h) / 2 + (portrait ? 2 : 5); if (items[q].y - items[q - 1].y < gap) items[q].y = items[q - 1].y + gap; }
    var floor = portrait ? H - Math.min(185, H * 0.3) : H - 12, ceil = portrait ? 200 : 8;
    if (items.length && items[0].y - items[0].h / 2 < ceil) { var dn = ceil - (items[0].y - items[0].h / 2); items.forEach(function (it) { it.y += dn; }); }
    var over = items.length ? items[items.length - 1].y + items[items.length - 1].h / 2 - floor : 0;
    if (over > 0) { items.forEach(function (it) { it.y -= over; }); for (var q2 = items.length - 2; q2 >= 0; q2--) { var g2 = (items[q2 + 1].h + items[q2].h) / 2 + (portrait ? 2 : 5); if (items[q2 + 1].y - items[q2].y < g2) items[q2].y = items[q2 + 1].y - g2; } }
    var n = 0;
    items.forEach(function (it) {
      var maxX = W - it.w - (portrait ? 10 : 120), x = right ? it.x + 26 : it.x - 26 - it.w;
      if (right && x > maxX) x = it.x - 26 - it.w;
      if (!right && x < 10) x = it.x + 26;
      x = clamp(x, 10, maxX);
      var y = clamp(it.y - it.h / 2, ceil, Math.max(ceil, floor - it.h / 2));
      var hidden = (+it.el.style.opacity || 0) < 0.02;
      glide(it.el, x, y, k, hidden);
      if (it.field) return;
      // they arrive one after another
      var a = clamp(labelA * 1.7 - (n++) * 0.08, 0, 1);
      it.el.style.opacity = a.toFixed(3);
      it.el.classList.toggle('live', a > 0.6);
      it.el.classList.toggle('hot', hot === it.st.s.i || !!(pop && pop.i === it.st.s.i));
      var l = it.el._line;
      if (l) {
        var lx = it.el._x + it.w / 2 > it.ax ? it.el._x - 2 : it.el._x + it.w + 2, ly = it.el._y + it.h / 2;
        l.setAttribute('x1', it.ax.toFixed(1)); l.setAttribute('y1', it.ay.toFixed(1)); l.setAttribute('x2', lx.toFixed(1)); l.setAttribute('y2', ly.toFixed(1));
        l.style.opacity = (a * 0.9).toFixed(3);
        l.classList.toggle('hot', it.el.classList.contains('hot'));
      }
    });
  }

  /* ───────── the popover: where a skill is used ───────── */
  var pop = null;
  function openPop(el) {
    var s = SKILLS[+el.dataset.i]; if (!s) return;
    pop = { i: s.i };
    popEl.innerHTML = '<button type="button" class="ly-px" aria-label="Close">&times;</button><p class="ly-pk"><span class="tag ' + s.tier + '">' + (s.tier === 'pro' ? 'ship with it' : 'sharpening') + '</span>' + esc(s.field.short) + '</p><h4>' + esc(s.name) + '</h4>' +
      '<p class="ly-pu">' + (s.used.length ? 'in <b>' + s.used.length + '</b> of my projects' : 'not in a listed project yet') + '</p>' + (s.used.length ? '<span class="rg-pj">' + R.glyphs(s.used, 10) + '</span>' : '');
    popEl.hidden = false;
    var r = el.getBoundingClientRect(), sr = stage.getBoundingClientRect(), pw = popEl.offsetWidth, ph = popEl.offsetHeight;
    var x = r.right - sr.left + 12; if (x + pw > W - 8) x = r.left - sr.left - pw - 12;
    popEl.style.left = clamp(x, 8, W - pw - 8) + 'px'; popEl.style.top = clamp(r.top - sr.top - ph / 2 + r.height / 2, 8, H - ph - 8) + 'px';
    popEl.classList.remove('in'); void popEl.offsetWidth; popEl.classList.add('in');
    dirty = true;
  }
  function closePop() { if (!pop) return; pop = null; popEl.hidden = true; dirty = true; }
  popEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pid]'); if (b) { if (window.Portfolio) window.Portfolio.openModal(b.dataset.pid, null, b); return; }
    if (e.target.closest('.ly-px')) closePop();
  });
  labelsEl.addEventListener('click', function (e) { var el = e.target.closest('.ly-l.live'); if (el) { if (pop && pop.i === +el.dataset.i) closePop(); else openPop(el); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop) closePop(); });
  railEl.addEventListener('click', function (e) { var b = e.target.closest('button[data-k]'); if (b) scrollToStack(+b.dataset.k); });

  /* ───────── touching it: drag to turn it, hover an anther ───────── */
  var hot = -1, down = null;
  stage.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || e.target.closest('.ly-l, .ly-pop, .ly-rail, a, button')) return;
    down = { x: e.clientX, y: e.clientY, yaw: yawOff, pitch: pitchOff, moved: false };
  });
  window.addEventListener('pointermove', function (e) {
    if (down) {
      var dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.moved && Math.hypot(dx, dy) > 5) { down.moved = true; dragging = true; stage.classList.add('dragging'); }
      if (down.moved) { yawOff = down.yaw - dx * 0.007; pitchOff = clamp(down.pitch + dy * 0.004, -0.35, 0.6); lastTouch = performance.now(); dirty = true; }
      return;
    }
    if (!inView || !VP || labelA < 0.6) { if (hot !== -1) { hot = -1; dirty = true; } return; }
    var r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = -1, bd = 18;
    if (x < 0 || y < 0 || x > W || y > H) { if (hot !== -1) { hot = -1; dirty = true; } return; }
    var lab = e.target.closest && e.target.closest('.ly-l.live');
    if (lab) best = +lab.dataset.i;
    else florets[active].stamens.forEach(function (st) { var p = project(st.tip), d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = st.s.i; } });
    if (best !== hot) { hot = best; dirty = true; stage.style.cursor = best >= 0 ? 'pointer' : ''; }
  });
  window.addEventListener('pointerup', function () {
    if (!down) return;
    var moved = down.moved; down = null; dragging = false; stage.classList.remove('dragging');
    if (!moved && hot >= 0) { var el = labelsEl.querySelector('.ly-l[data-i="' + hot + '"]'); if (el) openPop(el); }
  });
  stage.addEventListener('pointercancel', function () { down = null; dragging = false; stage.classList.remove('dragging'); });

  /* ───────── the loop: only while Skills is on screen ───────── */
  var inView = false, raf = 0, last = 0, time = 0, dirty = true, glitchT = 0, pS = -1;
  function render(c) {
    var asp = W / H, py = c.pitch + pitchOff, yw = c.yaw + yawOff + (still() ? 0 : Math.sin(time * 0.21) * 0.025), cp = Math.cos(py);
    eye = add(c.t, mul([Math.sin(yw) * cp, Math.sin(py), Math.cos(yw) * cp], c.d));
    var f = norm(sub(c.t, eye)), rgt = norm(cross(f, UP)), u0 = cross(rgt, f), up = add(mul(u0, Math.cos(c.roll)), mul(rgt, Math.sin(c.roll)));
    var P = perspective(c.fov, asp, 0.05, 80); P[8] = -c.sx;
    VP = mmul(P, lookAt(eye, c.t, up));
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    Object.keys(A).forEach(function (n) { var l = gl.getAttribLocation(prog, n); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, A[n][0], gl.FLOAT, false, FL * 4, A[n][1] * 4); });
    gl.uniformMatrix4fv(U.uVP, false, new Float32Array(VP));
    gl.uniform1f(U.uTime, time); gl.uniform1f(U.uSway, still() ? 0 : 1);
    gl.uniform3fv(U.uEye, eye);
    gl.uniform3fv(U.uPB, col.pb); gl.uniform3fv(U.uPT, col.pt); gl.uniform3fv(U.uPP, col.pp); gl.uniform3fv(U.uSt, col.st); gl.uniform3fv(U.uAn, col.an); gl.uniform3fv(U.uGr, col.gr);
    gl.uniform1f(U.uActive, active); gl.uniform1f(U.uFocus, labelA); gl.uniform1f(U.uHot, pop ? pop.i : hot); gl.uniform1f(U.uTrans, col.tr); gl.uniform1f(U.uDay, col.day);
    gl.uniform3fv(U.uBg, bg); gl.uniform2f(U.uFog, c.d + 0.5, c.d + 5.5);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
    if (pprog && bloom > 0.05) {
      Object.keys(A).forEach(function (n) { var l = gl.getAttribLocation(prog, n); if (l >= 0) gl.disableVertexAttribArray(l); });
      gl.useProgram(pprog);
      gl.bindBuffer(gl.ARRAY_BUFFER, pbo);
      gl.enableVertexAttribArray(pl.aP); gl.vertexAttribPointer(pl.aP, 3, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(pl.aS); gl.vertexAttribPointer(pl.aS, 1, gl.FLOAT, false, 16, 12);
      gl.uniformMatrix4fv(PU.uVP, false, new Float32Array(VP)); gl.uniform1f(PU.uTime, time);
      gl.uniform1f(PU.uPx, 0.05 * H * dpr / (2 * tn(c.fov)));
      gl.uniform3fv(PU.uC, mix3(col.pp, col.an, 0.35)); gl.uniform1f(PU.uAlpha, 0.55 * smooth((bloom - 0.3) / 0.7) * (col.day > 0.5 ? 0.7 : 1));
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.drawArrays(gl.POINTS, 0, NP);
      gl.depthMask(true); gl.disable(gl.BLEND);
      gl.disableVertexAttribArray(pl.aP); gl.disableVertexAttribArray(pl.aS);
    }
  }
  function mix3(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
  function frame(now) {
    raf = 0;
    if (!inView || document.hidden) return;
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    var calmNow = still();
    if (!calmNow) time += dt;
    // colours drift toward the hour
    var kc = calmNow ? 1 : 1 - Math.exp(-dt * 3);
    ['pb', 'pt', 'pp', 'st', 'an', 'gr'].forEach(function (key) { for (var c = 0; c < 3; c++) col[key][c] += (goal[key][c] - col[key][c]) * kc; });
    col.tr += (goal.tr - col.tr) * kc; col.day += (goal.day - col.day) * kc;
    // the scroll position, eased, so wheel steps glide instead of jump
    var pT = progress();
    if (pS < 0 || calmNow) pS = pT; else pS += (pT - pS) * (1 - Math.exp(-dt * 5));
    if (Math.abs(pT - pS) > 0.00005) dirty = true;
    var c = plan(pS);
    if (Math.abs(bloom - builtB) > 0.0015) { build(bloom); builtB = bloom; gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); dirty = true; }
    // a drag eases back once you let go
    if (!dragging && (yawOff || pitchOff) && now - lastTouch > 1200) { var kd = Math.exp(-dt * 3); yawOff *= kd; pitchOff *= kd; if (Math.abs(yawOff) < 0.001) yawOff = 0; if (Math.abs(pitchOff) < 0.001) pitchOff = 0; dirty = true; }
    if (active !== lastActive) { paintRead(active, lastActive >= 0); lastActive = active; closePop(); }
    if (labelA > 0.9 && !visited[active]) { visited[active] = 1; if (Object.keys(visited).length >= 3 && MEM) MEM.note('open', 'register'); }
    stage.style.setProperty('--read', readA.toFixed(3));
    stage.style.setProperty('--outro', outA.toFixed(3));
    stage.style.setProperty('--rail', railP.toFixed(4));
    if (hintEl && pS > 0.16) hintEl.classList.add('gone');
    if (dirty || !calmNow || glitchT > now) { render(c); placeLabels(dt); dirty = false; }
    stage.classList.toggle('glitching', glitchT > now);
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && inView) { last = 0; raf = requestAnimationFrame(frame); } }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (en) { inView = en.isIntersecting; if (inView) { resize(); kick(); } }); }, { rootMargin: '80px 0px' }).observe(stage);
  else inView = true;
  document.addEventListener('visibilitychange', kick);
  window.addEventListener('resize', function () { resize(); kick(); });
  function applyStill() { track.classList.toggle('ly-still', still()); }
  new MutationObserver(function () { applyStill(); dirty = true; kick(); }).observe(root, { attributes: true, attributeFilter: ['class'] });
  if (TH) TH.on(function (h) {
    if (h === hour) return; hour = h; goal = palOf(h); setTimeout(readBg, 50); dirty = true; kick();
    if (still() || gentle()) return;
    [0, 280 + Math.random() * 200, 640 + Math.random() * 300].forEach(function (d) { setTimeout(function () { glitchT = performance.now() + 110 + Math.random() * 100; kick(); }, d); });
  });

  function fallback() {
    var html = R.fields.map(function (f) { return '<li><b>' + esc(f.cat) + '</b>: ' + f.pro.map(esc).join(', ') + ' · <span>' + f.fam.map(esc).join(', ') + '</span></li>'; }).join('');
    var r = track.querySelector('.ly-read'); if (r) r.innerHTML = '<ul class="ly-plain">' + html + '</ul>';
  }

  applyStill(); buildUi(); build(still() ? 1 : 0); builtB = still() ? 1 : 0;
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
  resize(); paintRead(0, false); lastActive = 0;
  kick();
  window.Lily = { go: scrollToStack, bloom: function () { return bloom; }, active: function () { return active; }, p: function () { return pS; } };
})();
