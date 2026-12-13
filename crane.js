/* ════════════════════════════════════════════════════════════════════
   CRANE: the Contact section is a paper crane, floating in the dark.
   Scroll and five small cranes peel away from it, each carrying one way to
   reach me. Scroll on and the crane unfolds, facet by facet, into a square
   of paper with its creases still showing: the note it was hiding. That
   sheet is the form. Send, and your words are inked onto the paper, it
   folds itself back into a crane and flies off into the dark; a fresh one
   drifts in to wait. The form is still script.js's; this moves the paper.
   window.Crane = { p, send }
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var TH = window.Theme, SG = window.Signal, Viz = window.Viz;
  var track = document.getElementById('craneTrack');
  if (!track) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var stage = $('.cr-sticky', track), canvas = $('.cr-canvas', track), sheetEl = $('.cr-sheet', track), linesEl = $('.cr-lines', track), hintEl = $('.cr-hint', track);
  var tagEls = $$('.cr-tag', track);
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function still() { return reduce || root.classList.contains('calm'); }
  function gentle() { return SG && SG.gentle ? SG.gentle() : false; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function smoother(t) { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function mix3(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
  function perspective(fy, asp, n, f) { var t = 1 / Math.tan(fy / 2), nf = 1 / (n - f); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]; }
  function lookAt(e, c, u) {
    var z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
  }
  function mmul(a, b) { var o = new Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
  function rotYX(y, x) { var cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x); return [cy, sy * sx, sy * cx, 0, cx, -sx, -sy, cy * sx, cy * cx]; }   // row-major Ry·Rx
  function apply3(R, v) { return [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]]; }

  /* ───────── WebGL ───────── */
  var gl = null;
  try { gl = canvas.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: false }) || canvas.getContext('experimental-webgl'); } catch (e) { gl = null; }
  if (!gl) { track.classList.add('cr-nogl'); return; }
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function program(vs, fs, names) {
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}; names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
    return { p: p, u: u };
  }
  var NOISE = [
    'float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }',
    'float fbm(vec2 p){ return vn(p) * 0.55 + vn(p * 2.1 + 3.7) * 0.3 + vn(p * 4.3 + 9.1) * 0.15; }'].join('\n');
  var PVS = [
    'attribute vec3 aP; attribute vec3 aN; attribute vec2 aT; attribute float aF;',
    'uniform mat4 uVP; uniform mat4 uM; uniform mat3 uR;',
    'varying vec3 vW; varying vec3 vN; varying vec2 vT; varying float vF;',
    'void main(){ vec4 w = uM * vec4(aP, 1.0); vW = w.xyz; vN = uR * aN; vT = aT; vF = aF; gl_Position = uVP * w; }'].join('\n');
  var PFS = ['precision highp float;',
    'varying vec3 vW; varying vec3 vN; varying vec2 vT; varying float vF;',
    'uniform float uFlat; uniform sampler2D uTx; uniform vec3 uEye; uniform vec3 uLamp; uniform vec3 uLc; uniform vec3 uAmb; uniform vec3 uTint; uniform float uAlpha; uniform float uGl; uniform vec3 uBg; uniform float uFog;',
    'void main(){',
    '  vec3 N = normalize(vN), V = normalize(uEye - vW), L = normalize(uLamp - vW);',
    '  bool front = gl_FrontFacing; if (!front) N = -N;',
    '  vec3 paper = front ? texture2D(uTx, vT).rgb : vec3(0.93, 0.89, 0.82) * (0.94 + 0.06 * fract(sin(dot(vT, vec2(91.3, 37.7))) * 4375.85));',
    '  paper *= uTint;',
    '  if (uGl > 0.01) paper.r = texture2D(uTx, vT + vec2(0.012 * uGl, 0.0)).r * uTint.r;',
    '  float nl = dot(N, L), dif = max((nl + 0.25) / 1.25, 0.0);',
    '  float thru = max(-nl, 0.0) * 0.55;',   // light through the paper when it's lit from behind
    '  float spec = pow(max(dot(reflect(-L, N), V), 0.0), 18.0) * 0.12;',
    '  float facet = mix(0.94 + 0.06 * vF, 0.99, uFlat);',
    '  vec3 col = paper * facet * (uAmb * 1.35 + uLc * dif * 1.05) + paper * uLc * thru * vec3(1.0, 0.86, 0.68) + uLc * spec;',
    '  col = mix(col, 1.0 - 0.2 * exp(-(col - 0.8) / 0.2), step(0.8, col));',   // roll highlights off softly so the fibres survive
    '  col = mix(col, uBg, uFog);',
    '  gl_FragColor = vec4(col * uAlpha, uAlpha);',
    '}'].join('\n');
  var GVS = 'attribute vec2 aC; varying vec2 vC; void main(){ vC = aC; gl_Position = vec4(aC, 0.999, 1.0); }';
  var GFS = ['precision highp float;', NOISE,
    'varying vec2 vC; uniform vec3 uBg; uniform vec3 uFogC; uniform float uTime; uniform vec2 uC; uniform vec3 uLc; uniform float uDay; uniform float uAsp;',
    'void main(){',
    '  vec2 p = vC * vec2(uAsp, 1.0);',
    '  float f = fbm(p * 1.2 + vec2(uTime * 0.02, uTime * 0.008)) * 0.6 + fbm(p * 2.8 - vec2(uTime * 0.03, 0.0)) * 0.4;',
    '  float r = length((vC - uC) * vec2(uAsp, 1.0));',
    '  vec3 c = mix(uBg, uFogC, f * (0.5 + 0.5 * (1.0 - smoothstep(0.0, 1.6, length(p)))));',
    '  c += uLc * exp(-r * r * 2.0) * (0.06 + 0.04 * f) * (1.0 - uDay * 0.7);',
    '  float sp = step(0.9965, h2(floor(vC * vec2(uAsp, 1.0) * 160.0 + floor(uTime * 0.3)))) * 0.35 * (1.0 - uDay);',   // a few specks in the dark
    '  gl_FragColor = vec4(c + sp * uLc * 0.4, 1.0);',
    '}'].join('\n');
  var DVS = 'attribute vec4 aP; uniform mat4 uVP; uniform float uPx; varying float vA; void main(){ gl_Position = uVP * vec4(aP.xyz, 1.0); vA = aP.w; gl_PointSize = clamp(uPx / gl_Position.w, 1.0, 10.0); }';
  var DFS = 'precision mediump float; varying float vA; uniform vec3 uLc; void main(){ float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)) * vA; gl_FragColor = vec4(uLc * a, 1.0); }';
  var Pp, Bg, Dp;
  try {
    Pp = program(PVS, PFS, ['uFlat', 'uVP', 'uM', 'uR', 'uTx', 'uEye', 'uLamp', 'uLc', 'uAmb', 'uTint', 'uAlpha', 'uGl', 'uBg', 'uFog']);
    Bg = program(GVS, GFS, ['uBg', 'uFogC', 'uTime', 'uC', 'uLc', 'uDay', 'uAsp']);
    Dp = program(DVS, DFS, ['uVP', 'uPx', 'uLc']);
  } catch (err) { if (window.console) console.warn('crane shader', err); track.classList.add('cr-nogl'); return; }

  /* ───────── the paper: one sheet, two poses ───────── */
  // the crane, folded: body, neck and head, tail, two wings (facing +x, wings along z)
  var V = {
    C: [0, 0.13, 0], F: [0.3, 0.02, 0], R: [-0.3, 0.02, 0], K: [0, -0.33, 0], SL: [0, -0.07, 0.1], SR: [0, -0.07, -0.1],
    NB: [0.16, 0.1, 0], NL: [0.2, 0.06, 0.018], NR: [0.2, 0.06, -0.018], H0: [0.6, 0.6, 0], H1: [0.73, 0.5, 0], HB: [0.58, 0.54, 0],
    TB: [-0.16, 0.1, 0], TL: [-0.2, 0.06, 0.018], TR: [-0.2, 0.06, -0.018], TT: [-0.68, 0.48, 0],
    WFL: [0.16, 0.14, 0.05], WBL: [-0.16, 0.14, 0.05], WL: [-0.04, 0.6, 0.8], WML: [0.08, 0.38, 0.42],
    WFR: [0.16, 0.14, -0.05], WBR: [-0.16, 0.14, -0.05], WR: [-0.04, 0.6, -0.8], WMR: [0.08, 0.38, -0.42]
  };
  var TRI = [   // [a, b, c, group]: 0 body, 1 neck/head, 2 tail, 3 left wing, 4 right wing
    ['F', 'K', 'SL', 0], ['K', 'R', 'SL', 0], ['C', 'F', 'SL', 0], ['C', 'SL', 'R', 0],
    ['K', 'F', 'SR', 0], ['R', 'K', 'SR', 0], ['F', 'C', 'SR', 0], ['SR', 'C', 'R', 0],
    ['NB', 'NL', 'H0', 1], ['NR', 'NB', 'H0', 1], ['H0', 'H1', 'HB', 1], ['F', 'NL', 'NB', 1],
    ['TL', 'TB', 'TT', 2], ['TB', 'TR', 'TT', 2], ['R', 'TB', 'TL', 2],
    ['C', 'WFL', 'WML', 3], ['C', 'WML', 'WBL', 3], ['WML', 'WFL', 'WL', 3], ['WBL', 'WML', 'WL', 3],
    ['C', 'WMR', 'WFR', 4], ['C', 'WBR', 'WMR', 4], ['WFR', 'WMR', 'WR', 4], ['WMR', 'WBR', 'WR', 4]
  ];
  var NT = TRI.length;
  // the sheet, flat: a fan of creases from the centre, laid out so each part of the bird keeps a side of the paper
  var SHEET = 1.1;
  ANG_ = (function () {
    var corners = [-Math.PI * 0.75, -Math.PI * 0.25, Math.PI * 0.25, Math.PI * 0.75], per = [6, 6, 6, 5], out = [];
    for (var k = 0; k < 4; k++) { var a0 = corners[k], a1 = k < 3 ? corners[k + 1] : corners[0] + Math.PI * 2; for (var j = 0; j < per[k]; j++) out.push(a0 + (a1 - a0) * j / per[k]); }
    return out.map(function (a) { return Math.atan2(Math.sin(a), Math.cos(a)); }).sort(function (x, y) { return x - y; });
  })();
  var order = [];
  function SA(s) { return ANG_[((s % NT) + NT) % NT]; }
  var ANG_;   // the fan of creases: sector edges, corners included. Each triangle takes a sector: wings left and right, neck up-right, tail up-left, body below
  (function () {
    var sectors = []; for (var i = 0; i < NT; i++) sectors.push(i);
    var want = TRI.map(function (t, i) {
      var g = t[3], ang = { 0: -Math.PI / 2, 1: Math.PI * 0.2, 2: Math.PI * 0.8, 3: Math.PI, 4: 0 }[g];
      return { i: i, a: ang + (i % 4) * 0.12 };
    });
    var secAng = sectors.map(function (s) { var a0 = SA(s), a1 = SA(s + 1); if (a1 < a0) a1 += Math.PI * 2; return (a0 + a1) / 2; });
    var used = {};
    want.forEach(function (w) {
      var best = -1, bd = 9;
      secAng.forEach(function (a, s) { if (used[s]) return; var d = Math.abs(Math.atan2(Math.sin(a - w.a), Math.cos(a - w.a))); if (d < bd) { bd = d; best = s; } });
      used[best] = 1; order[w.i] = best;
    });
  })();
  function perim(a) {   // where an angle from the centre meets the square's edge
    var c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(s));
    return [c * k * SHEET, s * k * SHEET];
  }
  var FLAT = TRI.map(function (t, i) {
    var s = order[i], p0 = perim(SA(s)), p1 = perim(SA(s + 1));
    return [[0, 0, 0], [p0[0], p0[1], 0], [p1[0], p1[1], 0]];
  });
  // the triangle vertex nearest the bird's middle goes to the sheet's centre
  var FOLD = TRI.map(function (t) {
    var v = [V[t[0]], V[t[1]], V[t[2]]], ci = 0, cd = 9;
    v.forEach(function (p, k) { var d = Math.hypot(p[0], p[1] - 0.1, p[2]); if (d < cd) { cd = d; ci = k; } });
    return [v[ci], v[(ci + 1) % 3], v[(ci + 2) % 3]];
  });
  var DELAY = TRI.map(function (t, i) { return { 0: 0, 1: 0.18, 2: 0.18, 3: 0.32, 4: 0.32 }[t[3]] + (i % 3) * 0.03; });
  var data = new Float32Array(NT * 3 * 9), pbuf = gl.createBuffer();
  var FLAP = { WL: 1, WR: 1, WML: 0.5, WMR: 0.5 };
  function flapOf(name, flap) { return FLAP[name] ? flap * FLAP[name] : 0; }
  function build(f, flap) {   // f: 0 folded, 1 flat
    var o = 0;
    for (var i = 0; i < NT; i++) {
      var t = TRI[i], u = smoother((f - DELAY[i]) / (1 - 0.38)), lift = Math.sin(Math.PI * u) * 0.22 * (0.6 + 0.4 * (t[3] > 2 ? 1 : 0));
      var names = [t[0], t[1], t[2]], fv = FOLD[i], fl = FLAT[i], P = [];
      // keep FOLD's vertex order in step with the names for flapping
      for (var k = 0; k < 3; k++) {
        var a = fv[k].slice(), nm = null;
        for (var q = 0; q < 3; q++) if (V[names[q]] === fv[k]) nm = names[q];
        if (nm) { var fp = flapOf(nm, flap); a[1] += fp * 0.35; a[2] *= 1 - Math.abs(fp) * 0.25; }
        var b = fl[k], p = [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u) + lift];
        P.push(p);
      }
      var n = norm(cross(sub(P[1], P[0]), sub(P[2], P[0])));
      for (k = 0; k < 3; k++) {
        data[o++] = P[k][0]; data[o++] = P[k][1]; data[o++] = P[k][2];
        data[o++] = n[0]; data[o++] = n[1]; data[o++] = n[2];
        data[o++] = fl[k][0] / (2 * SHEET) + 0.5; data[o++] = 1 - (fl[k][1] / (2 * SHEET) + 0.5); data[o++] = (i * 37 % 11) / 10;
      }
    }
  }
  var qbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
  var trail = new Float32Array(60 * 4), tbuf = gl.createBuffer(), trailN = 0;

  /* ───────── the paper's face: fibres, creases, and whatever you wrote ───────── */
  var pc = document.createElement('canvas'); pc.width = pc.height = 1024;
  var tx = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tx);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  var fibres = (function () {   // drawn once: the paper itself
    var c = document.createElement('canvas'); c.width = c.height = 1024; var x = c.getContext('2d');
    var g = x.createRadialGradient(512, 460, 80, 512, 512, 760); g.addColorStop(0, '#F6EFE2'); g.addColorStop(1, '#E6DAC5'); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
    var r = 7; function rnd() { r = (r * 16807) % 2147483647; return r / 2147483647; }
    x.globalAlpha = 0.07; x.strokeStyle = '#7A6448'; x.lineWidth = 1;
    for (var i = 0; i < 900; i++) { var px = rnd() * 1024, py = rnd() * 1024, a = rnd() * 6.28, l = 6 + rnd() * 22; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 0.6) * l * 0.5, py + Math.sin(a + 0.6) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    x.globalAlpha = 0.09; x.strokeStyle = '#8C7556'; x.lineWidth = 1.4;   // the creases
    for (var s = 0; s < NT; s++) { var p = perim(SA(s)); x.beginPath(); x.moveTo(512, 512); x.lineTo(512 + p[0] / SHEET * 512, 512 - p[1] / SHEET * 512); x.stroke(); }
    x.globalAlpha = 0.1; x.beginPath(); x.moveTo(0, 0); x.lineTo(1024, 1024); x.moveTo(1024, 0); x.lineTo(0, 1024); x.stroke();
    x.globalAlpha = 1;
    return c;
  })();
  function paintSheet(name, note) {
    var x = pc.getContext('2d'); x.drawImage(fibres, 0, 0);
    x.fillStyle = '#7A3B1E'; x.font = 'italic 600 46px "Cormorant Garamond", Georgia, serif'; x.textBaseline = 'alphabetic';
    x.fillText('To Kenneth Cueto ·', 92, 128);
    x.strokeStyle = 'rgba(122,59,30,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(92, 150); x.lineTo(420, 150); x.stroke();
    if (note) {   // your words, inked in before it folds
      x.fillStyle = '#2B231A'; x.font = 'italic 500 38px "Cormorant Garamond", Georgia, serif';
      var words = note.split(/\s+/), line = '', y = 250, lines = 0;
      for (var i = 0; i < words.length && lines < 13; i++) {
        var test = line ? line + ' ' + words[i] : words[i];
        if (x.measureText(test).width > 820) { x.fillText(line, 100, y); y += 52; lines++; line = words[i]; } else line = test;
      }
      if (line && lines < 13) x.fillText(line, 100, y);
      if (name) { x.font = 'italic 600 40px "Cormorant Garamond", Georgia, serif'; x.fillText('— ' + name, 520, 900); }
    }
    // a small seal in the corner
    x.strokeStyle = 'rgba(122,59,30,.45)'; x.lineWidth = 3; x.beginPath(); x.arc(72, 966, 30, 0, 7); x.stroke();
    x.fillStyle = 'rgba(122,59,30,.5)'; x.font = '600 24px "Cormorant Garamond", Georgia, serif'; x.textAlign = 'center'; x.fillText('KC', 72, 974); x.textAlign = 'left';
    gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pc);
  }

  /* ───────── the hour ───────── */
  var PAL = {
    night: { lc: '#FFD3A0', amb: [0.09, 0.09, 0.12], fog: [0.08, 0.08, 0.11], tint: [1, 0.97, 0.92], day: 0 },
    dusk: { lc: '#FFB487', amb: [0.17, 0.12, 0.18], fog: [0.17, 0.11, 0.17], tint: [1, 0.94, 0.88], day: 0 },
    day: { lc: '#E9E2D6', amb: [0.27, 0.28, 0.3], fog: [0.82, 0.85, 0.86], tint: [0.98, 0.96, 0.92], day: 1 }
  };
  function palOf(h) { var p = PAL[h] || PAL.night; return { lc: hex(p.lc), amb: p.amb.slice(), fog: p.fog.slice(), tint: p.tint.slice(), day: p.day }; }
  var hour = TH && TH.get ? TH.get() : 'night', goal = palOf(hour), col = palOf(hour), bg = [0.04, 0.06, 0.1];
  function readBg() { var v = getComputedStyle(root).getPropertyValue('--bg-rgb').split(',').map(function (x) { return parseFloat(x) / 255; }); if (v.length === 3 && !isNaN(v[0])) bg = v; }

  /* ───────── the walk ───────── */
  var W = 1, Hh = 1, dpr = 1, portrait = false;
  function resize() {
    var r = stage.getBoundingClientRect();
    dpr = Math.min(1.5, window.devicePixelRatio || 1); W = Math.max(1, r.width); Hh = Math.max(1, r.height); portrait = W / Hh < 0.9;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(Hh * dpr); gl.viewport(0, 0, canvas.width, canvas.height); readBg();
  }
  function tn(f) { return Math.tan(f / 2); }
  var FOV = 0.6;
  function sheetD() { var asp = W / Hh, h = SHEET * 2; return portrait ? Math.max(h / (0.94 * 2 * tn(FOV) * asp), h / (0.66 * 2 * tn(FOV))) : h / (0.78 * 2 * tn(FOV)); }
  function cams() {
    var d = sheetD(), lx = portrait ? 0 : -0.16;
    return {
      intro: { yaw: 0.55, pitch: 0.18, d: d * 1.6, sx: portrait ? 0 : -0.08, sy: portrait ? -0.06 : 0 },
      ways: { yaw: 0.3, pitch: 0.1, d: d * 1.35, sx: lx * 0.8, sy: portrait ? 0.05 : 0 },
      write: { yaw: 0, pitch: 0, d: d, sx: lx, sy: portrait ? -0.1 : 0 },
      out: { yaw: -0.18, pitch: 0.08, d: d * 1.18, sx: lx, sy: portrait ? -0.06 : 0 }
    };
  }
  var KEYS = [];
  function keys() {
    var c = cams();
    KEYS = [{ p: 0, c: c.intro }, { p: 0.12, c: c.intro }, { p: 0.22, c: c.ways }, { p: 0.42, c: c.ways }, { p: 0.6, c: c.write }, { p: 0.88, c: c.write }, { p: 1, c: c.out }];
  }
  function lc(a, b, t) { var o = {}; for (var k in a) o[k] = mix(a[k], b[k], t); return o; }
  function camAt(p) {
    var i = 0; while (i < KEYS.length - 2 && p >= KEYS[i + 1].p) i++;
    var a = KEYS[i], b = KEYS[i + 1], t = smoother((p - a.p) / Math.max(1e-4, b.p - a.p)), c = lc(a.c, b.c, t);
    if (a.c !== b.c) { var s = Math.sin(Math.PI * t); c.d *= 1 + 0.18 * s; c.pitch += 0.12 * s; c.yaw += 0.35 * s; }
    return c;
  }
  function span() { return Math.max(1, track.offsetHeight - window.innerHeight); }
  function progress() { var r = track.getBoundingClientRect(); return clamp(-r.top / span(), 0, 1); }

  /* ───────── sending: ink, fold, fly, and a new one drifts in ───────── */
  var fresh = true, sendT = -1, sendStart = 0, sendName = '', sendNote = '';
  function onSend(e) {
    var d = (e && e.detail) || {};
    sendName = d.name || ''; sendNote = d.msg || '';
    if (still()) return;
    paintSheet(sendName, sendNote);
    sendT = 0; sendStart = performance.now(); fresh = false; kick();
  }
  document.addEventListener('portfolio:send', onSend);

  /* ───────── state ───────── */
  var raf = 0, last = 0, time = 0, inView = false, pS = -1, VP = null, eye = [0, 0, 4], typing = false, glitch = 0;
  var small = [0, 1, 2, 3, 4].map(function (i) { return { ph: i * 1.3 }; });
  function render(c, fold, flap, M, R, alpha, smallPos, smallA) {
    var asp = W / Hh;
    eye = [Math.sin(c.yaw) * Math.cos(c.pitch) * c.d, Math.sin(c.pitch) * c.d, Math.cos(c.yaw) * Math.cos(c.pitch) * c.d];
    var target = [0, 0, 0];
    var P = perspective(FOV, asp, 0.05, 60); P[8] = c.sx; P[9] = c.sy;
    VP = mmul(P, lookAt(eye, target, [0, 1, 0]));
    var lamp = [-2.2, 2.4, 3.2], day = col.day;
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(Bg.p); gl.bindBuffer(gl.ARRAY_BUFFER, qbuf);
    var l0 = gl.getAttribLocation(Bg.p, 'aC'); gl.enableVertexAttribArray(l0); gl.vertexAttribPointer(l0, 2, gl.FLOAT, false, 8, 0);
    var cp = projN([M[12], M[13], M[14]]);
    gl.uniform3fv(Bg.u.uBg, bg); gl.uniform3fv(Bg.u.uFogC, mix3(bg, col.fog, 0.6)); gl.uniform1f(Bg.u.uTime, time); gl.uniform2f(Bg.u.uC, cp[0], cp[1]); gl.uniform3fv(Bg.u.uLc, col.lc); gl.uniform1f(Bg.u.uDay, day); gl.uniform1f(Bg.u.uAsp, asp);
    gl.drawArrays(gl.TRIANGLES, 0, 6); gl.disableVertexAttribArray(l0);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    gl.useProgram(Pp.p);
    gl.uniformMatrix4fv(Pp.u.uVP, false, new Float32Array(VP)); gl.uniform3fv(Pp.u.uEye, eye); gl.uniform3fv(Pp.u.uLamp, lamp); gl.uniform3fv(Pp.u.uLc, col.lc); gl.uniform3fv(Pp.u.uAmb, col.amb); gl.uniform3fv(Pp.u.uBg, bg);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(Pp.u.uTx, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, pbuf);
    var A = [['aP', 3, 0], ['aN', 3, 3], ['aT', 2, 6], ['aF', 1, 8]].map(function (a) { var l = gl.getAttribLocation(Pp.p, a[0]); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, a[1], gl.FLOAT, false, 36, a[2] * 4); } return l; });
    if (alpha < 0.999) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    // the five small cranes: folded, each its own tint
    build(0, Math.sin(time * 5.0) * 0.35);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    var TINTS = [[1, 0.92, 0.84], [0.92, 0.96, 1], [0.9, 0.94, 1.02], [0.96, 0.96, 0.96], [0.94, 0.93, 1.02]];
    for (var i = 0; i < 5; i++) {
      if (smallA <= 0.01) break;
      var sp = smallPos[i], sR = rotYX(0.6 + Math.sin(time * 0.6 + i) * 0.4, 0.05), s = 0.24;
      var sM = [sR[0] * s, sR[3] * s, sR[6] * s, 0, sR[1] * s, sR[4] * s, sR[7] * s, 0, sR[2] * s, sR[5] * s, sR[8] * s, 0, sp[0], sp[1], sp[2], 1];
      gl.uniformMatrix4fv(Pp.u.uM, false, new Float32Array(sM)); gl.uniformMatrix3fv(Pp.u.uR, false, new Float32Array([sR[0], sR[3], sR[6], sR[1], sR[4], sR[7], sR[2], sR[5], sR[8]]));
      gl.uniform3fv(Pp.u.uTint, TINTS[i]); gl.uniform1f(Pp.u.uAlpha, smallA); gl.uniform1f(Pp.u.uGl, 0); gl.uniform1f(Pp.u.uFog, 0); gl.uniform1f(Pp.u.uFlat, 0);
      if (smallA < 0.999) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
      gl.drawArrays(gl.TRIANGLES, 0, NT * 3);
    }
    // the crane, or the sheet
    build(fold, flap);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.uniformMatrix4fv(Pp.u.uM, false, new Float32Array(M)); gl.uniformMatrix3fv(Pp.u.uR, false, new Float32Array([R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]]));
    gl.uniform3fv(Pp.u.uTint, col.tint); gl.uniform1f(Pp.u.uAlpha, alpha); gl.uniform1f(Pp.u.uGl, glitch); gl.uniform1f(Pp.u.uFog, 0); gl.uniform1f(Pp.u.uFlat, smooth((fold - 0.8) / 0.2));
    if (alpha < 0.999) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES, 0, NT * 3);
    A.forEach(function (l) { if (l >= 0) gl.disableVertexAttribArray(l); });
    // the trail behind a crane in flight
    if (trailN > 0 && day < 0.5) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
      gl.useProgram(Dp.p); gl.bindBuffer(gl.ARRAY_BUFFER, tbuf); gl.bufferData(gl.ARRAY_BUFFER, trail, gl.DYNAMIC_DRAW);
      var ld = gl.getAttribLocation(Dp.p, 'aP'); gl.enableVertexAttribArray(ld); gl.vertexAttribPointer(ld, 4, gl.FLOAT, false, 16, 0);
      gl.uniformMatrix4fv(Dp.u.uVP, false, new Float32Array(VP)); gl.uniform1f(Dp.u.uPx, 0.03 * Hh * dpr / (2 * tn(FOV))); gl.uniform3fv(Dp.u.uLc, col.lc);
      gl.drawArrays(gl.POINTS, 0, trailN); gl.disableVertexAttribArray(ld); gl.depthMask(true);
    }
    gl.disable(gl.BLEND);
  }
  function projN(p) { if (!VP) return [0, 0, 1]; var M = VP, x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return [x / w, y / w, w]; }
  function project(p) { var q = projN(p); return [(q[0] * 0.5 + 0.5) * W, (1 - (q[1] * 0.5 + 0.5)) * Hh, q[2]]; }

  /* the channel tags, tied to their cranes by a thread */
  var SVGNS = 'http://www.w3.org/2000/svg', lineEls = tagEls.map(function () { var l = document.createElementNS(SVGNS, 'line'); linesEl.appendChild(l); return l; });
  function placeTags(smallPos, a) {
    tagEls.forEach(function (el, i) {
      var p = project(smallPos[i]), w = el.offsetWidth || 160, h = el.offsetHeight || 40;
      var left = p[0] < W * 0.62, x = left ? p[0] - w - 26 : p[0] + 26, y = p[1] - h / 2;
      x = clamp(x, 10, W - w - 10); y = clamp(y, 80, Hh - h - 10);
      el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      el.style.opacity = a.toFixed(3);
      el.classList.toggle('live', a > 0.5);
      var ln = lineEls[i]; ln.setAttribute('x1', p[0].toFixed(1)); ln.setAttribute('y1', p[1].toFixed(1)); ln.setAttribute('x2', (left ? x + w : x).toFixed(1)); ln.setAttribute('y2', (y + h / 2).toFixed(1)); ln.style.opacity = (a * 0.7).toFixed(3);
    });
  }

  /* ───────── the frame loop ───────── */
  function frame(now) {
    raf = 0;
    if (!inView || document.hidden) return;
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    var calm = still();
    if (!calm) time += dt;
    var kc = calm ? 1 : 1 - Math.exp(-dt * 2.5);
    ['lc', 'amb', 'fog', 'tint'].forEach(function (k) { for (var j = 0; j < 3; j++) col[k][j] += (goal[k][j] - col[k][j]) * kc; });
    col.day = goal.day;
    var pT = progress();
    if (pS < 0 || calm || typing) pS = typing ? pS : pT; else pS += (pT - pS) * (1 - Math.exp(-dt * 5));
    var p = calm ? 0.74 : pS;
    var c = camAt(p);
    var fold = calm ? 1 : smooth((p - 0.43) / 0.17);
    var hold = calm || typing ? 0 : 1 - fold;   // the crane breathes until it's paper
    // the crane turns while folded, and turns square to you as it opens
    var spin = (1 - fold) * (0.9 + Math.sin(time * 0.35) * 0.5 + p * 2.2);
    var R = rotYX(spin + Math.sin(time * 0.4) * 0.12 * hold, (1 - fold) * (0.18 + Math.sin(time * 0.5) * 0.05));
    var pos = [0, Math.sin(time * 0.8) * 0.06 * hold, 0], scale = mix(1.35, 1, fold), alpha = 1, flap = Math.sin(time * 1.6) * 0.18 * (1 - fold);
    // sending: ink → fold → fly → a new one drifts in → it opens again
    var sending = sendT >= 0;
    if (sending) {
      sendT = (now - sendStart) / 1000;   // by the clock, so slow devices see the same flight
      var t = sendT;
      if (t < 0.5) { /* the ink settles */ }
      else if (t < 1.6) { var u = smoother((t - 0.5) / 1.1); fold *= 1 - u; scale = mix(1, 1.35, u); spin = u * 1.2; R = rotYX(spin, u * 0.2); if (u > 0.95 && glitch < 0.01 && !gentle()) glitch = 1; }
      else if (t < 3.8) {
        var v = (t - 1.6) / 2.2, e = v * v;
        fold = 0; scale = 1.35 * (1 - 0.65 * v); spin = 1.2 - v * 0.5; R = rotYX(spin, 0.2 - v * 0.3);
        pos = [e * 3.4 + Math.sin(v * 3) * 0.3, v * 1.6 + e * 1.8, -e * 6]; flap = Math.sin(time * 14) * 0.9; alpha = 1 - smooth((v - 0.7) / 0.3);
        for (var q = trail.length / 4 - 1; q > 0; q--) { trail[q * 4] = trail[(q - 1) * 4]; trail[q * 4 + 1] = trail[(q - 1) * 4 + 1]; trail[q * 4 + 2] = trail[(q - 1) * 4 + 2]; trail[q * 4 + 3] = trail[(q - 1) * 4 + 3] * 0.94; }
        trail[0] = pos[0]; trail[1] = pos[1]; trail[2] = pos[2]; trail[3] = 0.6 * alpha; trailN = trail.length / 4;
      }
      else if (t < 5.0) { var w2 = smoother((t - 3.8) / 1.2); if (!fresh) { fresh = true; paintSheet('', ''); } fold = 0; scale = 1.35; pos = [0, -2.4 * (1 - w2), 0]; alpha = w2; flap = Math.sin(time * 3) * 0.3; spin = 0.9; R = rotYX(spin, 0.18); trailN = Math.max(0, trailN - 2); }
      else if (t < 6.6) { var w3 = smoother((t - 5.0) / 1.6); fold = fold * w3; scale = mix(1.35, 1, w3); spin = 0.9 * (1 - w3); R = rotYX(spin, 0.18 * (1 - w3)); trailN = 0; }
      else { sendT = -1; trailN = 0; }
    }
    glitch *= Math.exp(-dt * 7); if (glitch < 0.01) glitch = 0;
    var M = [R[0] * scale, R[3] * scale, R[6] * scale, 0, R[1] * scale, R[4] * scale, R[7] * scale, 0, R[2] * scale, R[5] * scale, R[8] * scale, 0, pos[0], pos[1], pos[2], 1];
    // the small cranes: out in an arc, then perched along the top of the sheet
    var out = smooth((p - 0.12) / 0.1), perch = smooth((p - 0.45) / 0.15);
    var smallPos = small.map(function (s, i) {
      var a = Math.PI * (0.92 - i * 0.21), ARC = [[-2.15, 0.05], [-1.55, 0.95], [0.05, 1.3], [1.6, 0.92], [2.2, 0.02]], arc = [ARC[i][0], ARC[i][1], -0.25 + Math.sin(i * 1.7) * 0.2];
      var top = [SHEET + 0.32 + (i % 2) * 0.1, 0.78 - i * 0.39, 0.05], home = [Math.cos(a) * 0.2, 0.2, 0];
      var q = mix3(mix3(home, arc, out), top, perch);
      q[1] += Math.sin(time * 1.1 + s.ph) * 0.05 * (1 - perch * 0.6);
      return q;
    });
    var smallA = calm ? 1 : out * (sending ? 0.4 : 1);
    render(c, fold, flap, M, R, alpha, smallPos, smallA);
    // the tags and the form follow the paper
    var tagA = calm ? 0 : smooth((p - 0.17) / 0.05) * (1 - smooth((p - 0.42) / 0.05)) * (portrait ? 0 : 1);
    placeTags(smallPos, tagA);
    var sheetA = calm ? 1 : (sending ? 0 : smooth((fold - 0.94) / 0.06));
    var tl = project([-SHEET, SHEET, 0]), br = project([SHEET, -SHEET, 0]);
    if (sheetA > 0.001) {
      sheetEl.style.left = tl[0].toFixed(1) + 'px'; sheetEl.style.top = tl[1].toFixed(1) + 'px';
      sheetEl.style.width = (br[0] - tl[0]).toFixed(1) + 'px'; sheetEl.style.height = (br[1] - tl[1]).toFixed(1) + 'px';
      sheetEl.style.setProperty('--sw', (br[0] - tl[0]).toFixed(1) + 'px');
    }
    sheetEl.style.opacity = sheetA.toFixed(3); sheetEl.classList.toggle('live', sheetA > 0.6);
    var waysA = calm ? 1 : smooth((p - 0.16) / 0.05) * (1 - smooth((p - 0.9) / 0.05));
    stage.style.setProperty('--head', (calm ? 1 : 1 - smooth((p - 0.1) / 0.06)).toFixed(3));
    stage.style.setProperty('--read', waysA.toFixed(3));
    stage.classList.toggle('cr-write', calm || p > 0.5);
    if (hintEl && p > 0.08) hintEl.classList.add('gone');
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && inView) { last = 0; raf = requestAnimationFrame(frame); } }

  /* ───────── wiring ───────── */
  sheetEl.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches('input, textarea')) { typing = true; stage.classList.add('cr-typing'); } });
  sheetEl.addEventListener('focusout', function () { setTimeout(function () { if (!sheetEl.contains(document.activeElement)) { typing = false; stage.classList.remove('cr-typing'); kick(); } }, 120); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (en) { inView = en.isIntersecting; if (inView) { resize(); kick(); } }); }, { rootMargin: '80px 0px' }).observe(stage);
  else inView = true;
  document.addEventListener('visibilitychange', kick);
  window.addEventListener('resize', function () { resize(); keys(); kick(); });
  function applyStill() { track.classList.toggle('cr-still', still()); kick(); }
  new MutationObserver(applyStill).observe(root, { attributes: true, attributeFilter: ['class'] });
  if (TH && TH.on) TH.on(function (h) { if (h === hour) return; hour = h; goal = palOf(h); setTimeout(readBg, 60); kick(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (sendT < 0) paintSheet('', ''); });

  paintSheet('', ''); resize(); keys(); applyStill(); kick();
  window.Crane = { p: function () { return pS; }, send: function (name, msg) { onSend({ detail: { name: name, msg: msg } }); } };
})();
