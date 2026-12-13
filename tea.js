/* ════════════════════════════════════════════════════════════════════
   TEA: the About section is a cup of tea, poured on the night shift,
   floating in the dark. Reading the leaves is reading a person.
   Scroll and the tea swirls, the level drops, and the loose leaves spin,
   slow, and settle on the bottom of the cup into a sign; the steam carries
   one line of the reading and frays it as you read. At the end the cup
   tips toward you with all five signs on its floor, and the steam
   becomes the "right now" card. Everything is drawn here: no images.
   window.Tea = { go, stop, p }
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var TH = window.Theme, SG = window.Signal, MEM = window.Memory, Viz = window.Viz;
  var track = document.getElementById('teaTrack');
  if (!track || !Viz) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var stage = $('.te-sticky', track), canvas = $('.te-canvas', track), readEl = $('.te-read', track), railEl = $('.te-rail', track), hintEl = $('.te-hint', track);
  var root = document.documentElement, esc = Viz.esc;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function still() { return reduce || root.classList.contains('calm'); }
  function gentle() { return SG && SG.gentle ? SG.gentle() : false; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function smoother(t) { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function wrapA(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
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
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ───────── the readings ───────── */
  var READS = [
    { sign: 'cap', name: 'a cap', title: 'The maker', steam: 'nearly finished, still learning',
      text: 'I\'m a software developer finishing my Bachelor\'s in Industrial Technology, major in Computer Technology.', fact: ['Degree', 'BIT, Computer Technology (graduating)'] },
    { sign: 'layers', name: 'layers', title: 'End to end', steam: 'from the database to your phone',
      text: 'I build complete products end to end: the API, the database, the interface and the app on your phone. AI and automation are part of how I build, wherever they genuinely save time or make a product smarter.', fact: ['Focus', 'Software Development · Applied AI · Automation'] },
    { sign: 'lock', name: 'a lock', title: 'Private by default', steam: 'it keeps what you give it',
      text: 'I lean toward software that respects the people using it: private by default, dependable when the connection isn\'t, and built to keep working long after launch.' },
    { sign: 'gear', name: 'a gear', title: 'Systems that run themselves', steam: 'it works while you sleep',
      text: 'I enjoy turning repetitive work into systems that run on their own: assistants built into apps, background jobs that process data, monitoring that explains what went wrong, and tooling that checks my work before it ships.' },
    { sign: 'key', name: 'a key', title: 'Open to work', steam: 'ready for the first shift',
      text: 'Graduating soon and looking for a first role where I can build, learn and ship with a good team.', fact: ['Open to', 'Junior / entry-level roles'] }
  ];
  var N = READS.length;
  var ROMAN = ['I', 'II', 'III', 'IV', 'V'];
  var GLYPH = {   // the same signs the leaves make, as ink strokes
    cap: '<path d="M4 19 L24 10 L44 19 L24 28 Z"/><path d="M13 23 V32 C13 37 35 37 35 32 V23"/><path d="M40 21 V32"/><circle cx="40" cy="35" r="2.2"/>',
    layers: '<path d="M6 15 L24 7 L42 15 L24 23 Z"/><path d="M6 24 L24 32 L42 24"/><path d="M6 33 L24 41 L42 33"/>',
    lock: '<path d="M15 22 V16 A9 9 0 0 1 33 16 V22"/><rect x="10" y="22" width="28" height="20" rx="2"/><path d="M24 29 V35"/>',
    gear: '<circle cx="24" cy="24" r="11"/><circle cx="24" cy="24" r="4"/><path d="M24 5 V11 M24 37 V43 M5 24 H11 M37 24 H43 M10.6 10.6 L14.8 14.8 M33.2 33.2 L37.4 37.4 M10.6 37.4 L14.8 33.2 M33.2 14.8 L37.4 10.6"/>',
    key: '<circle cx="14" cy="24" r="8"/><path d="M22 24 H44 M36 24 V31 M42 24 V29"/>'
  };
  function glyph(k, cls) { return '<svg class="' + (cls || 'te-glyph') + '" viewBox="0 0 48 48" aria-hidden="true">' + GLYPH[READS[k].sign] + '</svg>'; }
  var LEAD = [
    'A software developer, finishing a Bachelor\'s in Industrial Technology.',
    'I build complete products, end to end.',
    'Software that respects the people using it.',
    'I turn repetitive work into systems that run on their own.',
    'Graduating soon, and looking for a first role to build, learn and ship with a good team.'
  ];
  function detail(k) {
    var i = 0; function n() { return ' style="--i:' + (i++) + '"'; }
    if (k === 0) return '<div class="te-plate"' + n() + '><span class="te-pk">Bachelor of Industrial Technology</span><b>major in Computer Technology</b><span class="te-chip on">graduating</span></div>';
    if (k === 1) return '<div class="te-stack">' + ['App on your phone', 'Interface', 'API', 'Database'].map(function (t, j) { return '<span class="te-layer"' + n() + '><i>' + (4 - j) + '</i>' + esc(t) + '</span>'; }).join('') +
      '<span class="te-brace"' + n() + '>AI &amp; automation, wherever they genuinely save time</span></div>';
    if (k === 2) {
      var Q = [['Private by default', '<path d="M12 5 L20 8 V13 C20 17 16 20 12 21 C8 20 4 17 4 13 V8 Z"/>'], ['Dependable when the connection isn\'t', '<path d="M3 9 C8 4 16 4 21 9"/><path d="M6 12.5 C9.5 9.5 14.5 9.5 18 12.5"/><circle cx="12" cy="17" r="1.6"/><path d="M4 4 L20 20"/>'], ['Built to keep working long after launch', '<circle cx="12" cy="12" r="8"/><path d="M12 7 V12 L15.5 14"/>']];
      return '<ul class="te-list">' + Q.map(function (q) { return '<li' + n() + '><svg viewBox="0 0 24 24" aria-hidden="true">' + q[1] + '</svg>' + esc(q[0]) + '</li>'; }).join('') + '</ul>';
    }
    if (k === 3) return '<ol class="te-chain">' + ['Assistants built into apps', 'Background jobs that process data', 'Monitoring that explains what went wrong', 'Tooling that checks my work before it ships'].map(function (t) { return '<li' + n() + '>' + esc(t) + '</li>'; }).join('') + '</ol>';
    return '<div class="te-open"><p' + n() + '><span class="te-chip on">Junior</span><span class="te-chip on">Entry-level</span></p><p' + n() + '><span class="te-chip">Software Development</span><span class="te-chip">Applied AI</span><span class="te-chip">Automation</span></p>' +
      '<p class="te-acts"' + n() + '><a class="te-btn" href="#contact">Write to me <i aria-hidden="true">→</i></a><a class="te-ghost" href="#projects">See my projects</a></p></div>';
  }

  /* ───────── WebGL ───────── */
  var gl = null;
  try { gl = canvas.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: false }) || canvas.getContext('experimental-webgl'); } catch (e) { gl = null; }
  if (!gl) { track.classList.add('te-nogl'); return; }
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function program(vs, fs, names) {
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}; names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
    return { p: p, u: u };
  }

  /* the cup: a wide teacup, so you can see to the bottom from many angles */
  var CUP = [[0.0, 0.0], [0.23, 0.0], [0.255, 0.012], [0.25, 0.042], [0.3, 0.062], [0.42, 0.12], [0.55, 0.235], [0.64, 0.37], [0.7, 0.49], [0.726, 0.565], [0.722, 0.583],
    [0.703, 0.578], [0.678, 0.5], [0.622, 0.38], [0.522, 0.24], [0.4, 0.132], [0.335, 0.09], [0.2, 0.074], [0.0, 0.072]];
  var RIM_I = 10, FLOOR_Y = 0.072, INNER = CUP.slice(11);
  var SAUCER = [[0.0, -0.045], [0.4, -0.045], [0.45, -0.03], [0.8, 0.0], [0.97, 0.038], [1.0, 0.054], [0.986, 0.066], [0.95, 0.057], [0.75, 0.022], [0.34, 0.002], [0.0, 0.002]];
  function rIn(y) {   // the cup's inner radius at height y
    for (var i = 0; i < INNER.length - 1; i++) {
      var a = INNER[i], b = INNER[i + 1];
      if (y <= a[1] && y >= b[1]) return mix(b[0], a[0], (y - b[1]) / Math.max(1e-5, a[1] - b[1]));
    }
    return y > INNER[0][1] ? INNER[0][0] : 0.2;
  }
  var H_FULL = 0.47, H_LOW = 0.1, SIGN_R = 0.5;
  function yAt(r) {   // the height of the inside of the bowl at radius r
    for (var i = INNER.length - 1; i > 0; i--) {
      var a = INNER[i], b = INNER[i - 1];
      if (r >= a[0] && r <= b[0]) return mix(a[1], b[1], (r - a[0]) / Math.max(1e-5, b[0] - a[0]));
    }
    return r < INNER[INNER.length - 1][0] ? FLOOR_Y : INNER[0][1];
  }

  var NOISE = [
    'float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }',
    'float fbm(vec2 p){ return vn(p) * 0.55 + vn(p * 2.1 + 3.7) * 0.3 + vn(p * 4.3 + 9.1) * 0.15; }'].join('\n');

  /* porcelain: the cup and the saucer */
  var CVS = [
    'attribute vec3 aP; attribute vec3 aN; attribute float aK;',
    'uniform mat4 uVP; uniform mat4 uM; uniform mat3 uR;',
    'varying vec3 vW; varying vec3 vN; varying vec3 vL; varying float vK;',
    'void main(){ vec4 w = uM * vec4(aP, 1.0); vW = w.xyz; vL = aP; vN = uR * aN; vK = aK; gl_Position = uVP * w; }'].join('\n');
  var CFS = ['precision highp float;', NOISE,
    'varying vec3 vW; varying vec3 vN; varying vec3 vL; varying float vK;',
    'uniform vec3 uEye; uniform vec3 uLamp; uniform vec3 uLc; uniform vec3 uAmb; uniform vec3 uFill;',
    'void main(){',
    '  vec3 N = normalize(vN), V = normalize(uEye - vW), L = normalize(uLamp - vW);',
    '  if (dot(N, V) < 0.0) N = -N;',
    '  vec3 base = vec3(0.93, 0.915, 0.885); float gilt = 0.0; float ao = 1.0; float r = length(vL.xz);',
    '  if (vK < 0.5) {',   // the outside: a gilt rim, one brush stroke round its belly
    '    gilt = smoothstep(0.553, 0.558, vL.y);',
    '    float a = atan(vL.x, vL.z), band = 0.3 + 0.045 * sin(a * 1.3 + 0.6) + 0.012 * sin(a * 7.0);',
    '    float span = smoothstep(-1.15, -0.85, a) * smoothstep(1.9, 1.45, a);',
    '    float w = 0.026 * span * (0.55 + 0.45 * sin((a + 1.1) / 3.0 * 3.14159));',
    '    float ink = smoothstep(w, w * 0.55, abs(vL.y - band)) * (0.75 + 0.25 * vn(vec2(a * 18.0, vL.y * 60.0)));',
    '    base = mix(base, vec3(0.15, 0.19, 0.31), ink);',
    '    ao = mix(0.55, 1.0, smoothstep(0.0, 0.16, vL.y));',
    '  } else if (vK < 1.5) {',   // the inside: deeper is darker
    '    gilt = smoothstep(0.567, 0.572, vL.y);',
    '    ao = mix(0.62, 1.0, smoothstep(0.07, 0.5, vL.y));',
    '  } else {',   // the saucer: a gilt edge, and the cup's shadow round its well
    '    gilt = smoothstep(0.935, 0.945, r);',
    '    ao = mix(0.6, 1.0, smoothstep(0.24, 0.5, r));',
    '  }',
    '  vec3 gold = vec3(0.82, 0.6, 0.27);',
    '  float dif = (dot(N, L) + 0.35) / 1.35; dif = max(dif, 0.0);',
    '  float spec = pow(max(dot(reflect(-L, N), V), 0.0), mix(40.0, 70.0, gilt)) * mix(0.45, 1.2, gilt);',
    '  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);',
    '  float back = max(dot(N, normalize(vec3(0.9, 0.4, -0.8))), 0.0);',
    '  vec3 alb = mix(base, gold * 0.7, gilt);',
    '  vec3 col = alb * ao * (uAmb * 1.25 + uLc * dif * 1.05 + uFill * back * 0.35) + uLc * spec * mix(vec3(1.0), gold, gilt) + uAmb * fres * 0.55;',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'].join('\n');

  /* tea: a disc at the fill line, its depth tinting it, swirling */
  var TVS = [
    'attribute vec2 aC; uniform mat4 uVP; uniform mat4 uM; uniform float uR; uniform float uH; varying vec2 vC; varying vec3 vW;',
    'void main(){ vC = aC; vec4 w = uM * vec4(aC.x * uR, uH, aC.y * uR, 1.0); vW = w.xyz; gl_Position = uVP * w; }'].join('\n');
  var TFS = ['precision highp float;', NOISE,
    'varying vec2 vC; varying vec3 vW;',
    'uniform vec3 uEye; uniform vec3 uLamp; uniform vec3 uLc; uniform vec3 uAmb; uniform vec3 uTea; uniform float uDepth; uniform float uSwirl; uniform float uTime; uniform vec3 uUp; uniform vec3 uStir;',
    'void main(){',
    '  float r = length(vC), a = atan(vC.y, vC.x);',
    '  float sw = sin((a * 3.0 + r * 9.0 - uTime * (0.6 + uSwirl * 4.0)) ) * 0.5 + 0.5;',
    '  float st = uStir.z * exp(-dot(vC - uStir.xy, vC - uStir.xy) * 12.0) * sin(length(vC - uStir.xy) * 40.0 - uTime * 14.0);',
    '  vec3 N = normalize(uUp + vec3(cos(a), 0.0, sin(a)) * (sw - 0.5) * 0.05 * uSwirl + vec3(st * 0.08, 0.0, st * 0.08));',
    '  vec3 V = normalize(uEye - vW), L = normalize(uLamp - vW);',
    '  float depth = uDepth * (1.0 - r * r * 0.55);',
    '  float a2 = clamp(0.18 + depth * 2.6, 0.18, 0.93);',
    '  vec3 col = mix(uTea * 1.5, uTea * 0.45, smoothstep(0.0, 0.35, depth));',
    '  col *= (uAmb * 1.4 + uLc * 0.85);',
    '  col += uTea * 0.25 * sw * uSwirl;',
    '  float spec = pow(max(dot(reflect(-L, N), V), 0.0), 120.0) * 1.6;',
    '  float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);',
    '  float men = smoothstep(0.9, 0.995, r) * 0.35;',   // the meniscus catching light at the wall
    '  col += uLc * (spec + men * 0.6) + uAmb * fres * 0.6;',
    '  gl_FragColor = vec4(col * a2 + uLc * spec * (1.0 - a2), a2);',
    '}'].join('\n');

  /* the leaves, built on the CPU each frame; the pour; the steam; the line in the steam; the dark */
  var LVS = [
    'attribute vec3 aP; attribute float aS; uniform mat4 uVP; uniform mat4 uM; varying float vS; varying vec3 vW;',
    'void main(){ vS = aS; vec4 w = uM * vec4(aP, 1.0); vW = w.xyz; gl_Position = uVP * w; }'].join('\n');
  var LFS = [
    'precision mediump float; varying float vS; varying vec3 vW; uniform vec3 uLc; uniform vec3 uAmb; uniform vec3 uTint;',
    'void main(){ vec3 c = mix(vec3(0.07, 0.055, 0.03), vec3(0.2, 0.17, 0.09), vS) * (uAmb * 1.6 + uLc * 0.7); gl_FragColor = vec4(c * uTint, 1.0); }'].join('\n');
  var BVS = [
    'attribute vec2 aC; uniform mat4 uVP; uniform vec3 uO; uniform vec3 uCR; uniform vec3 uCU; uniform vec2 uSz; varying vec2 vC;',
    'void main(){ vC = aC; gl_Position = uVP * vec4(uO + uCR * aC.x * uSz.x + uCU * aC.y * uSz.y, 1.0); }'].join('\n');
  var SFS = ['precision highp float;', NOISE,
    'varying vec2 vC; uniform float uTime; uniform float uK; uniform float uSeed; uniform vec3 uLc; uniform float uDay;',
    'void main(){',
    '  float y = vC.y * 0.5 + 0.5;',
    '  float wv = sin(y * 5.0 - uTime * 0.9 + uSeed) * 0.22 * y;',
    '  float x = vC.x + wv;',
    '  float n = fbm(vec2(x * 2.2 + uSeed, y * 3.0 - uTime * 0.45));',
    '  float body = exp(-x * x * mix(14.0, 3.5, y)) * smoothstep(0.0, 0.18, y) * (1.0 - smoothstep(0.55, 1.0, y));',
    '  float a = body * smoothstep(0.35, 0.8, n) * uK;',
    '  if (uDay < 0.5) gl_FragColor = vec4(mix(vec3(0.9), uLc, 0.35) * a * 0.55, 1.0);',
    '  else gl_FragColor = vec4(vec3(1.0 - a * 0.12), 1.0);',
    '}'].join('\n');
  var XFS = ['precision highp float;', NOISE,
    'varying vec2 vC; uniform sampler2D uTx; uniform float uTime; uniform float uForm; uniform float uFray; uniform vec3 uLc; uniform float uDay;',
    'void main(){',
    '  vec2 uv = vC * 0.5 + 0.5;',
    '  float n = fbm(vec2(uv.x * 6.0, uv.y * 3.0 - uTime * 0.35));',
    '  float lift = uFray * (0.25 + uv.x * 0.15);',
    '  vec2 q = uv + vec2((n - 0.5) * 0.04 * (0.4 + uFray * 3.0), (n - 0.5) * 0.25 * uFray - lift);',
    '  float t = texture2D(uTx, q).r;',
    '  float form = smoothstep(n - 0.25, n + 0.05, uForm * 1.3 - 0.15) * (1.0 - smoothstep(n - 0.2, n + 0.2, uFray * 1.25 - 0.1));',
    '  float a = t * form;',
    '  if (uDay < 0.5) gl_FragColor = vec4(mix(vec3(1.0), uLc, 0.3) * a * 0.9, 1.0);',
    '  else gl_FragColor = vec4(vec3(1.0 - a * 0.55), 1.0);',
    '}'].join('\n');
  var PFS = ['precision highp float;', NOISE,
    'varying vec2 vC; uniform float uTime; uniform vec3 uTea; uniform vec3 uLc; uniform float uK;',
    'void main(){',
    '  float y = vC.y * 0.5 + 0.5, w = 1.0 - smoothstep(0.55, 1.0, abs(vC.x + sin(y * 9.0 + uTime * 6.0) * 0.08));',
    '  float n = vn(vec2(vC.x * 3.0, y * 22.0 + uTime * 14.0));',
    '  float a = w * (0.55 + 0.45 * n) * uK;',
    '  vec3 c = uTea * (0.8 + 0.6 * n) * (0.4 + uLc * 0.9) + uLc * pow(n, 6.0) * 0.6;',
    '  gl_FragColor = vec4(c * a, a);',
    '}'].join('\n');
  var GVS = 'attribute vec2 aC; varying vec2 vC; void main(){ vC = aC; gl_Position = vec4(aC, 0.999, 1.0); }';
  var GFS = ['precision highp float;', NOISE,
    'varying vec2 vC; uniform vec3 uBg; uniform vec3 uFogC; uniform float uTime; uniform vec2 uCup; uniform vec3 uLc; uniform float uDay; uniform float uAsp;',
    'void main(){',
    '  vec2 p = vC * vec2(uAsp, 1.0);',
    '  float f = fbm(p * 1.2 + vec2(uTime * 0.02, uTime * 0.008)) * 0.6 + fbm(p * 2.8 - vec2(uTime * 0.03, 0.0)) * 0.4;',
    '  float r = length((vC - uCup) * vec2(uAsp, 1.0));',
    '  vec3 c = mix(uBg, uFogC, f * (0.5 + 0.5 * (1.0 - smoothstep(0.0, 1.6, length(p)))));',
    '  c += uLc * exp(-r * r * 2.2) * (0.07 + 0.04 * f) * (1.0 - uDay * 0.7);',
    '  gl_FragColor = vec4(c, 1.0);',
    '}'].join('\n');

  var C, T, Lf, St, Tx, Po, Bg;
  try {
    C = program(CVS, CFS, ['uVP', 'uM', 'uR', 'uEye', 'uLamp', 'uLc', 'uAmb', 'uFill']);
    T = program(TVS, TFS, ['uVP', 'uM', 'uR', 'uH', 'uEye', 'uLamp', 'uLc', 'uAmb', 'uTea', 'uDepth', 'uSwirl', 'uTime', 'uUp', 'uStir']);
    Lf = program(LVS, LFS, ['uVP', 'uM', 'uLc', 'uAmb', 'uTint']);
    St = program(BVS, SFS, ['uVP', 'uO', 'uCR', 'uCU', 'uSz', 'uTime', 'uK', 'uSeed', 'uLc', 'uDay']);
    Tx = program(BVS, XFS, ['uVP', 'uO', 'uCR', 'uCU', 'uSz', 'uTx', 'uTime', 'uForm', 'uFray', 'uLc', 'uDay']);
    Po = program(BVS, PFS, ['uVP', 'uO', 'uCR', 'uCU', 'uSz', 'uTime', 'uTea', 'uLc', 'uK']);
    Bg = program(GVS, GFS, ['uBg', 'uFogC', 'uTime', 'uCup', 'uLc', 'uDay', 'uAsp']);
  } catch (err) { if (window.console) console.warn('tea shader', err); track.classList.add('te-nogl'); return; }

  /* ───────── geometry ───────── */
  function lathe(prof, segs, kindAt, sharp) {
    var out = [], sn = [], pn = [], i;
    for (i = 0; i < prof.length - 1; i++) { var dr0 = prof[i + 1][0] - prof[i][0], dy0 = prof[i + 1][1] - prof[i][1], l0 = Math.hypot(dr0, dy0) || 1; sn.push([dy0 / l0, -dr0 / l0]); }
    for (i = 0; i < prof.length; i++) {   // a normal per profile point, averaged with its neighbours unless it's a sharp edge
      var A = sn[Math.max(0, i - 1)], B = sn[Math.min(sn.length - 1, i)];
      if (sharp && sharp.indexOf(i) >= 0) { pn.push(null); continue; }
      var x = A[0] + B[0], y = A[1] + B[1], l = Math.hypot(x, y) || 1; pn.push([x / l, y / l]);
    }
    for (i = 0; i < prof.length - 1; i++) {
      var a = prof[i], b = prof[i + 1], k = kindAt(i), na = pn[i] || sn[i], nb = pn[i + 1] || sn[i];
      for (var s = 0; s < segs; s++) {
        var t0 = s / segs * Math.PI * 2, t1 = (s + 1) / segs * Math.PI * 2;
        var P = function (p, t) { return [p[0] * Math.sin(t), p[1], p[0] * Math.cos(t)]; };
        var Nn = function (n, t) { return [n[0] * Math.sin(t), n[1], n[0] * Math.cos(t)]; };
        var v = [[P(a, t0), Nn(na, t0)], [P(b, t0), Nn(nb, t0)], [P(b, t1), Nn(nb, t1)], [P(a, t0), Nn(na, t0)], [P(b, t1), Nn(nb, t1)], [P(a, t1), Nn(na, t1)]];
        v.forEach(function (q) { out.push(q[0][0], q[0][1], q[0][2], q[1][0], q[1][1], q[1][2], k); });
      }
    }
    return out;
  }
  // smooth the cup's normals by averaging neighbouring profile segments
  function smoothProf(prof) { var o = []; for (var i = 0; i < prof.length; i++) o.push(prof[i]); return o; }
  var cupV = lathe(smoothProf(CUP), 72, function (i) { return i < RIM_I + 1 ? 0 : 1; }, [1, 2, 3, 9, 10, 11, 12]);
  // the handle: a bent tube on the side
  (function handle() {
    var R = 0.15, r = 0.032, cx = 0.74, cy = 0.33, segA = 18, segB = 10;
    for (var i = 0; i < segA; i++) {
      var a0 = -1.25 + i / segA * 2.5, a1 = -1.25 + (i + 1) / segA * 2.5;
      for (var j = 0; j < segB; j++) {
        var b0 = j / segB * Math.PI * 2, b1 = (j + 1) / segB * Math.PI * 2;
        var P = function (a, b) {
          var c = [cx + Math.cos(a) * R * 0.85, cy + Math.sin(a) * R * 1.15, 0], n = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)];
          return [[c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r * 0.8], n];
        };
        var q = [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b0), P(a1, b1), P(a0, b1)];
        q.forEach(function (v) { cupV.push(v[0][0], v[0][1], v[0][2], v[1][0], v[1][1], v[1][2], 0); });
      }
    }
  })();
  var saucerV = lathe(SAUCER, 72, function () { return 2; }, [1, 2, 5, 6]);
  var cbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cupV), gl.STATIC_DRAW);
  var sbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(saucerV), gl.STATIC_DRAW);
  var cupN = cupV.length / 7, saucerN = saucerV.length / 7;
  var disc = []; for (var q = 0; q < 64; q++) { var t0 = q / 64 * Math.PI * 2, t1 = (q + 1) / 64 * Math.PI * 2; disc.push(0, 0, Math.cos(t0), Math.sin(t0), Math.cos(t1), Math.sin(t1)); }
  var dbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, dbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(disc), gl.STATIC_DRAW);
  var qbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);

  /* ───────── the signs: drawn on a canvas, sampled into points for the leaves ───────── */
  var NL = 860, rnd = rng(23);
  function signPoints(kind, count, seed) {
    var S = 140, c = document.createElement('canvas'); c.width = c.height = S;
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); x.strokeStyle = x.fillStyle = '#000'; x.lineWidth = 9; x.lineCap = 'round'; x.lineJoin = 'round';
    x.translate(S / 2, S / 2);
    // bold, filled silhouettes with clear gaps: leaves can only draw so much detail
    function poly(pts) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (var q = 1; q < pts.length; q++) x.lineTo(pts[q][0], pts[q][1]); x.closePath(); x.fill(); }
    if (kind === 'cap') {
      poly([[-58, -10], [0, -38], [58, -10], [0, 18]]);
      poly([[-30, 12], [30, 12], [30, 34], [0, 46], [-30, 34]]);
      x.lineWidth = 8; x.beginPath(); x.moveTo(46, -6); x.lineTo(48, 30); x.stroke(); x.beginPath(); x.arc(48, 38, 8, 0, 7); x.fill();
    } else if (kind === 'layers') {
      poly([[-56, -26], [0, -50], [56, -26], [0, -2]]);
      poly([[-56, -2], [-40, -9], [0, 8], [40, -9], [56, -2], [0, 22]]);
      poly([[-56, 22], [-40, 15], [0, 32], [40, 15], [56, 22], [0, 46]]);
    } else if (kind === 'lock') {
      x.lineWidth = 13; x.beginPath(); x.arc(0, -12, 24, Math.PI, 0); x.lineTo(24, 6); x.moveTo(-24, 6); x.lineTo(-24, -12); x.stroke();
      x.fillRect(-42, 2, 84, 52); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 22, 8, 0, 7); x.fill(); x.fillRect(-4, 24, 8, 16);
    } else if (kind === 'gear') {
      x.beginPath(); x.arc(0, 0, 38, 0, 7); x.fill();
      for (var i = 0; i < 8; i++) { x.save(); x.rotate(i / 8 * Math.PI * 2); x.fillRect(-10, -58, 20, 24); x.restore(); }
      x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 15, 0, 7); x.fill();
    } else {
      x.lineWidth = 13; x.beginPath(); x.arc(-30, 0, 20, 0, 7); x.stroke();
      x.fillRect(-12, -7, 70, 14); x.fillRect(32, 0, 12, 22); x.fillRect(50, 0, 10, 16);
    }
    var d = x.getImageData(0, 0, S, S).data, pts = [];
    for (var yy = 0; yy < S; yy += 2) for (var xx = 0; xx < S; xx += 2) if (d[(yy * S + xx) * 4] < 100) pts.push([(xx - S / 2) / (S / 2), (yy - S / 2) / (S / 2)]);
    var r = rng(seed), out = [];
    for (var k = 0; k < count; k++) { var p = pts[Math.floor(r() * pts.length)] || [0, 0]; out.push([p[0] + (r() - 0.5) * 0.03, p[1] + (r() - 0.5) * 0.03]); }
    out.canvas = c;
    return out;
  }
  var USE = 620;   // leaves that make the sign; the rest cling round the wall
  var SIGNS = READS.map(function (rd, i) { return signPoints(rd.sign, USE, 40 + i); });
  var RING = (function () {   // all five, small, round the floor: the summary
    var out = [], per = Math.floor(USE / N);
    READS.forEach(function (rd, i) {
      var a = i / N * Math.PI * 2 - Math.PI / 2, cx = Math.cos(a) * 0.55, cy = Math.sin(a) * 0.55;
      signPoints(rd.sign, per, 90 + i).forEach(function (p) { out.push([cx + p[0] * 0.36, cy + p[1] * 0.36]); });
    });
    while (out.length < USE) out.push([(rnd() - 0.5) * 0.2, (rnd() - 0.5) * 0.2]);
    return out;
  })();
  var leaves = [];
  for (var li = 0; li < NL; li++) {
    leaves.push({ r: Math.sqrt(rnd()) * 0.55, a: rnd() * Math.PI * 2, susp: rnd(), sz: 0.011 + rnd() * 0.011, rot: rnd() * Math.PI * 2, sh: rnd(), del: rnd(), res: rnd() * Math.PI * 2, x: 0, z: 0, y: FLOOR_Y });
  }
  var leafData = new Float32Array(NL * 6 * 4), lbuf = gl.createBuffer();

  /* the tea stain: the sign, soft, darkening the floor under the leaves */
  function stainCanvas(src) {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128);
    if (src.length) { x.filter = 'blur(3px)'; src.forEach(function (it) { x.drawImage(it[0], it[1], it[2], it[3], it[3]); }); }
    return c;
  }
  var STAINS = SIGNS.map(function (sg) { return stainCanvas([[sg.canvas, 0, 0, 128]]); });
  var RING_STAIN = stainCanvas(READS.map(function (rd, i) {
    var a = i / N * Math.PI * 2 - Math.PI / 2, sz = 128 * 0.36;
    return [SIGNS[i].canvas, 64 + Math.cos(a) * 0.55 * 64 - sz / 2, 64 + Math.sin(a) * 0.55 * 64 - sz / 2, sz];
  }));
  var stTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, stTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  function setStain(c) { gl.bindTexture(gl.TEXTURE_2D, stTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); }
  setStain(STAINS[0]);
  var stainV = [], GN = 28, GE = 0.6;   // a grid laid on the bowl
  for (var gi = 0; gi < GN; gi++) for (var gj = 0; gj < GN; gj++) {
    var cell = [[gi, gj], [gi + 1, gj], [gi + 1, gj + 1], [gi, gj], [gi + 1, gj + 1], [gi, gj + 1]];
    cell.forEach(function (q) { var x = (q[0] / GN * 2 - 1) * GE, z = (q[1] / GN * 2 - 1) * GE, r = Math.min(Math.hypot(x, z), 0.66); stainV.push(x, yAt(r) + 0.0025, z); });
  }
  var stbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, stbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(stainV), gl.STATIC_DRAW);
  var stN = stainV.length / 3;
  var ZVS = 'attribute vec3 aP; uniform mat4 uVP; uniform mat4 uM; varying vec2 vXZ; void main(){ vXZ = aP.xz; gl_Position = uVP * uM * vec4(aP, 1.0); }';
  var ZFS = ['precision mediump float; varying vec2 vXZ; uniform sampler2D uTx; uniform vec2 uSR; uniform vec2 uSU; uniform float uK; uniform float uSign;',
    'void main(){ vec2 c = vec2(dot(vXZ, uSR), -dot(vXZ, uSU)) / uSign; vec2 uv = c * 0.5 + 0.5;',
    '  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;',
    '  float a = (1.0 - texture2D(uTx, uv).r) * uK; gl_FragColor = vec4(vec3(0.16, 0.08, 0.03) * a, a); }'].join('\n');
  var Z;
  try { Z = program(ZVS, ZFS, ['uVP', 'uM', 'uTx', 'uSR', 'uSU', 'uK', 'uSign']); } catch (err) { Z = null; }

  /* ───────── the steam line ───────── */
  var txTex = gl.createTexture(), txCanvas = document.createElement('canvas'); txCanvas.width = 1024; txCanvas.height = 128;
  gl.bindTexture(gl.TEXTURE_2D, txTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  function writeLine(s) {
    var x = txCanvas.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 128);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 500 66px "Cormorant Garamond", Georgia, serif';
    x.fillText(s, 512, 66);
    gl.bindTexture(gl.TEXTURE_2D, txTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, txCanvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }

  /* ───────── the hour ───────── */
  var PAL = {
    night: { lc: '#FFC98A', amb: [0.07, 0.075, 0.1], fill: [0.25, 0.33, 0.5], tea: [0.5, 0.24, 0.07], fog: [0.08, 0.08, 0.11], day: 0 },
    dusk: { lc: '#FFA772', amb: [0.16, 0.11, 0.17], fill: [0.45, 0.3, 0.55], tea: [0.52, 0.22, 0.08], fog: [0.17, 0.11, 0.17], day: 0 },
    day: { lc: '#FFF6EA', amb: [0.42, 0.45, 0.48], fill: [0.6, 0.7, 0.8], tea: [0.55, 0.3, 0.1], fog: [0.82, 0.85, 0.86], day: 1 }
  };
  function palOf(h) { var p = PAL[h] || PAL.night; return { lc: hex(p.lc), amb: p.amb.slice(), fill: p.fill.slice(), tea: p.tea.slice(), fog: p.fog.slice(), day: p.day }; }
  var hour = TH && TH.get ? TH.get() : 'night', goal = palOf(hour), col = palOf(hour), bg = [0.04, 0.06, 0.1];
  function readBg() { var v = getComputedStyle(root).getPropertyValue('--bg-rgb').split(',').map(function (x) { return parseFloat(x) / 255; }); if (v.length === 3 && !isNaN(v[0])) bg = v; }

  /* ───────── the walk ───────── */
  var W = 1, Hh = 1, dpr = 1, portrait = false;
  function resize() {
    var r = stage.getBoundingClientRect();
    dpr = Math.min(1.5, window.devicePixelRatio || 1); W = Math.max(1, r.width); Hh = Math.max(1, r.height); portrait = W / Hh < 0.9;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(Hh * dpr); gl.viewport(0, 0, canvas.width, canvas.height); readBg();
  }
  var P0 = 0.13, P1 = 0.84, SEG = (P1 - P0) / N, HOLD = SEG * 0.22;
  function centre(k) { return P0 + SEG * (k + 0.5); }
  // each reading from its own angle: three-quarter by the handle, straight down, low over the rim, close and tilted, high and wide
  var SHOTS = [
    { yaw: 0.75, pitch: 1.0, dm: 1.0, fov: 0.6, roll: 0.05 },
    { yaw: 0.0, pitch: 1.47, dm: 1.0, fov: 0.6, roll: 0.28 },
    { yaw: -1.05, pitch: 0.93, dm: 0.95, fov: 0.58, roll: -0.05 },
    { yaw: 2.25, pitch: 1.16, dm: 0.82, fov: 0.56, roll: 0.14 },
    { yaw: -2.45, pitch: 1.27, dm: 1.08, fov: 0.6, roll: -0.22 }
  ];
  function tn(f) { return Math.tan(f / 2); }
  function fitD(fov, frac) { var asp = W / Hh, s = 1.75; return portrait ? Math.max(s / (0.92 * 2 * tn(fov) * asp), s / (0.48 * 2 * tn(fov))) : Math.max(s / (frac * 2 * tn(fov) * asp), s / (0.72 * 2 * tn(fov))); }
  function stopCam(k) {
    var s = SHOTS[k];
    return { t: [0, 0.12, 0], yaw: s.yaw, pitch: portrait ? Math.max(1.05, s.pitch) : s.pitch, d: fitD(s.fov, 0.5) * s.dm, fov: s.fov, roll: s.roll, sx: portrait ? 0 : -0.16, sy: portrait ? -0.2 : 0 };
  }
  function keys() {
    var s0 = stopCam(0);
    var K = [
      { p: 0, c: { t: [0, 0.32, 0], yaw: 1.05, pitch: 0.06, d: fitD(0.6, 0.42) * 1.15, fov: 0.6, roll: 0.03, sx: portrait ? 0 : -0.1, sy: portrait ? -0.12 : 0 } },
      { p: 0.07, c: { t: [0, 0.25, 0], yaw: 0.95, pitch: 0.42, d: s0.d * 1.08, fov: 0.6, roll: 0.03, sx: s0.sx, sy: s0.sy } }
    ];
    for (var k = 0; k < N; k++) { var s = stopCam(k); K.push({ p: centre(k) - HOLD, c: s }); K.push({ p: centre(k) + HOLD, c: s }); }
    var out = { t: [0, 0.3, 0], yaw: -2.0, pitch: 0.38, d: fitD(0.6, 0.42) * 1.15, fov: 0.6, roll: 0, sx: portrait ? 0 : -0.2, sy: portrait ? -0.24 : -0.02 };
    K.push({ p: 0.92, c: out }); K.push({ p: 1, c: { t: out.t, yaw: -1.85, pitch: 0.34, d: out.d * 1.04, fov: 0.6, roll: 0, sx: out.sx, sy: out.sy } });
    return K;
  }
  function interp(a, b, t, arc) {
    var c = { t: mix3(a.t, b.t, t), yaw: a.yaw + wrapA(b.yaw - a.yaw) * t, pitch: mix(a.pitch, b.pitch, t), d: mix(a.d, b.d, t), fov: mix(a.fov, b.fov, t), roll: mix(a.roll, b.roll, t), sx: mix(a.sx, b.sx, t), sy: mix(a.sy, b.sy, t) };
    if (arc) { var s = Math.sin(Math.PI * t); c.d *= 1 + 0.25 * s; c.pitch = mix(c.pitch, 0.7, 0.25 * s); }
    return c;
  }
  var KEYS = [], active = 0, readA = 0, outA = 0, headA = 1, railP = 0, staticK = 0, holdA = 0, pour = 0, level = FLOOR_Y, tip = 0, cupYaw = 0;
  function plan(p) {
    if (still()) { active = staticK; readA = 1; outA = 0; headA = 0; holdA = 1; pour = 0; level = H_LOW; tip = 0; railP = (staticK + 0.5) / N; cupYaw = 0; return stopCam(staticK); }
    var i = 0; while (i < KEYS.length - 2 && p >= KEYS[i + 1].p) i++;
    var a = KEYS[i], b = KEYS[i + 1], t = smoother((p - a.p) / Math.max(1e-4, b.p - a.p));
    var c = a.c === b.c ? a.c : interp(a.c, b.c, t, i > 0 && i < KEYS.length - 2);
    var best = 0, bd = 9; for (var k = 0; k < N; k++) { var dd = Math.abs(p - centre(k)); if (dd < bd) { bd = dd; best = k; } }
    active = best;
    holdA = clamp(1 - (bd - HOLD) / (SEG * 0.26), 0, 1) * smooth((p - 0.11) / 0.03) * (1 - smooth((p - 0.86) / 0.03));
    readA = holdA;
    outA = smooth((p - 0.885) / 0.035); headA = Math.max(1 - smooth((p - 0.05) / 0.05), 0);
    railP = clamp((p - P0) / (P1 - P0), 0, 1);
    pour = smooth((p - 0.015) / 0.025) * (1 - smooth((p - 0.085) / 0.02));
    var fill = smooth((p - 0.02) / 0.075);
    level = mix(FLOOR_Y, mix(H_FULL, H_LOW, holdA), fill);
    tip = smooth((p - 0.875) / 0.06);
    if (tip > 0) level = mix(level, FLOOR_Y + 0.004, smooth((p - 0.86) / 0.03));
    cupYaw = p * 2.4;   // the cup turns on its saucer as you go
    return c;
  }
  function span() { return Math.max(1, track.offsetHeight - window.innerHeight); }
  function progress() { var r = track.getBoundingClientRect(); return clamp(-r.top / span(), 0, 1); }
  function scrollToStop(k) {
    k = clamp(k, 0, N - 1);
    if (still()) { staticK = k; paintRead(k, false); kick(); return; }
    var top = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.round(top + centre(k) * span()), behavior: 'smooth' });
  }

  /* ───────── state ───────── */
  var camR = [1, 0, 0], camU = [0, 0, -1];
  var raf = 0, last = 0, time = 0, inView = false, pS = -1, settle = 0, swirl = 1, stir = 0, stirPt = [0, 0], jump = 0, glitch = 0, lastActive = -1, lineT = 0, lineFor = -1, signFor = -1, VP = null, eye = [0, 1, 3], dragYaw = 0, dragging = false, lastDrag = 0, cupM = null;
  var targets = SIGNS[0];
  function bump(g) { if (gentle() || still()) return; glitch = Math.max(glitch, g); }
  function rotY(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }
  function rotAxis(ax, a) { var c = Math.cos(a), s = Math.sin(a), t = 1 - c, x = ax[0], y = ax[1], z = ax[2]; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; }
  function m3(a, b) { var o = []; for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) o.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]); return o; }
  function m4(R, t) { return [R[0], R[3], R[6], 0, R[1], R[4], R[7], 0, R[2], R[5], R[8], 0, t[0], t[1], t[2], 1]; }
  function nm(R) { return [R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]]; }

  /* the leaves: orbiting while the tea swirls, gliding into the sign as it stills */
  var sR = [1, 0], sU = [0, -1];   // the camera's right and up, laid onto the cup's floor
  function signFrame() {
    var c = cupYaw + dragYaw, cc = Math.cos(c), ss = Math.sin(c);
    function toLocal(v) { var x = v[0], z = v[2], l = Math.hypot(x, z) || 1; x /= l; z /= l; return [x * cc - z * ss, x * ss + z * cc]; }
    var r = toLocal(camR), u = toLocal(camU);
    if (Math.hypot(camU[0], camU[2]) < 0.05) u = [-r[1], r[0]];
    sR[0] += (r[0] - sR[0]) * 0.2; sR[1] += (r[1] - sR[1]) * 0.2; sU[0] += (u[0] - sU[0]) * 0.2; sU[1] += (u[1] - sU[1]) * 0.2;
  }
  function stepLeaves(dt, lvl) {
    signFrame();
    var o = 0, wallR = rIn(Math.max(FLOOR_Y + 0.01, lvl)) - 0.05, gx = glitch;
    for (var i = 0; i < NL; i++) {
      var L = leaves[i];
      var w = (0.4 + 1.6 * (1 - L.r / 0.6)) * (0.35 + swirl * 2.2 + stir * 3.0);
      L.a += w * dt;
      var y = FLOOR_Y + 0.003 + (lvl - FLOOR_Y - 0.01) * L.susp * (1 - settle) * 0.85;
      var rr = Math.min(L.r, rIn(y) - 0.04);
      var ox = Math.sin(L.a) * rr, oz = Math.cos(L.a) * rr;
      var tx, tz;
      if (i < USE) { var tp = targets[i]; tx = (tp[0] * sR[0] - tp[1] * sU[0]) * SIGN_R; tz = (tp[0] * sR[1] - tp[1] * sU[1]) * SIGN_R; }   // laid out so it reads upright from where you're looking
      else { var ra = L.res + L.a * 0.01, rw = 0.5 + 0.14 * L.del; tx = Math.sin(ra) * rw; tz = Math.cos(ra) * rw; }   // the rest cling higher up the wall
      var si = smooth((settle - L.del * 0.35) / 0.65);
      var px = mix(ox, tx, si), pz = mix(oz, tz, si), py = mix(y, yAt(Math.hypot(tx, tz)) + 0.004, si);
      if (jump > 0) py += jump * (0.04 + 0.08 * L.sh) * Math.abs(Math.sin(L.del * 9 + time * 3));
      if (gx > 0.02) px += (Math.sin(Math.floor(pz * 40) * 12.9898) * 0.5) * 0.03 * gx;
      var ang = si > 0.5 ? L.rot : L.a + Math.PI / 2, ca = Math.cos(ang), sa = Math.sin(ang), lx = L.sz, lz = L.sz * 0.42;
      var c = [[-lx, -lz], [lx, -lz], [lx, lz], [-lx, -lz], [lx, lz], [-lx, lz]];
      for (var k = 0; k < 6; k++) {
        var qx = c[k][0] * ca - c[k][1] * sa, qz = c[k][0] * sa + c[k][1] * ca;
        leafData[o++] = px + qx; leafData[o++] = py + (k === 2 || k === 4 ? 0.002 : 0); leafData[o++] = pz + qz; leafData[o++] = L.sh;
      }
      L.x = px; L.z = pz; L.y = py;
    }
  }

  /* ───────── draw ───────── */
  function attrs(pr, list, stride) {
    var off = 0;
    list.forEach(function (a) { var l = gl.getAttribLocation(pr.p, a[0]); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, a[1], gl.FLOAT, false, stride * 4, off * 4); } off += a[1]; });
    return function () { list.forEach(function (a) { var l = gl.getAttribLocation(pr.p, a[0]); if (l >= 0) gl.disableVertexAttribArray(l); }); };
  }
  function projectWith(M, p) { var x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return [x / w, y / w, w]; }
  function project(p) { if (!VP) return [0, 0, -1]; var q = projectWith(VP, p); return [(q[0] * 0.5 + 0.5) * W, (1 - (q[1] * 0.5 + 0.5)) * Hh, q[2]]; }
  function render(c, bright, lineForm, lineFray) {
    var asp = W / Hh, br = still() ? 0 : 1, day = col.day;
    var yw = c.yaw + Math.sin(time * 0.17) * 0.02 * br, pt = c.pitch + Math.sin(time * 0.23) * 0.01 * br;
    eye = add(c.t, mul([Math.sin(yw) * Math.cos(pt), Math.sin(pt), Math.cos(yw) * Math.cos(pt)], c.d));
    var f = norm(sub(c.t, eye)), rg = norm(cross(f, Math.abs(f[1]) > 0.995 ? [0, 0, -1] : [0, 1, 0])), u0 = cross(rg, f), up = add(mul(u0, Math.cos(c.roll)), mul(rg, Math.sin(c.roll)));
    var P = perspective(c.fov, asp, 0.05, 50); P[8] = c.sx; P[9] = c.sy;
    VP = mmul(P, lookAt(eye, c.t, up));
    camR = mul(rg, Math.cos(c.roll)).map(function (v, i) { return v - u0[i] * Math.sin(c.roll); }); camU = up;
    // the cup: turning on its saucer, lifting and tipping toward you at the end
    var toCam = norm([eye[0], 0, eye[2]]), tipAx = norm(cross([0, 1, 0], toCam));
    var R = m3(rotAxis(tipAx, tip * 0.75), rotY(cupYaw + dragYaw));
    var bob = Math.sin(time * 0.7) * 0.012 * br;
    cupM = m4(R, [toCam[0] * tip * 0.15, tip * 0.42 + bob, toCam[2] * tip * 0.15]);
    var sauM = m4([1, 0, 0, 0, 1, 0, 0, 0, 1], [0, bob * 0.6, 0]);
    var lamp = [-1.8, 2.6, 1.5];
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    var cp = projectWith(VP, [0, 0.3, 0]);
    gl.useProgram(Bg.p); gl.bindBuffer(gl.ARRAY_BUFFER, qbuf);
    var o0 = attrs(Bg, [['aC', 2]], 2);
    gl.uniform3fv(Bg.u.uBg, bg); gl.uniform3fv(Bg.u.uFogC, mix3(bg, col.fog, 0.6)); gl.uniform1f(Bg.u.uTime, time); gl.uniform2f(Bg.u.uCup, cp[0], cp[1]); gl.uniform3fv(Bg.u.uLc, col.lc); gl.uniform1f(Bg.u.uDay, day); gl.uniform1f(Bg.u.uAsp, asp);
    gl.drawArrays(gl.TRIANGLES, 0, 6); o0();
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    // porcelain
    gl.useProgram(C.p);
    gl.uniformMatrix4fv(C.u.uVP, false, new Float32Array(VP)); gl.uniform3fv(C.u.uEye, eye); gl.uniform3fv(C.u.uLamp, lamp); gl.uniform3fv(C.u.uLc, mul(col.lc, 0.95)); gl.uniform3fv(C.u.uAmb, col.amb); gl.uniform3fv(C.u.uFill, col.fill);
    gl.bindBuffer(gl.ARRAY_BUFFER, sbuf); var o1 = attrs(C, [['aP', 3], ['aN', 3], ['aK', 1]], 7);
    gl.uniformMatrix4fv(C.u.uM, false, new Float32Array(sauM)); gl.uniformMatrix3fv(C.u.uR, false, new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]));
    gl.drawArrays(gl.TRIANGLES, 0, saucerN); o1();
    gl.bindBuffer(gl.ARRAY_BUFFER, cbuf); var o2 = attrs(C, [['aP', 3], ['aN', 3], ['aK', 1]], 7);
    gl.uniformMatrix4fv(C.u.uM, false, new Float32Array(cupM)); gl.uniformMatrix3fv(C.u.uR, false, new Float32Array(nm(R)));
    gl.drawArrays(gl.TRIANGLES, 0, cupN); o2();
    // the stain, then the leaves
    if (Z && settle > 0.02) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.useProgram(Z.p); gl.bindBuffer(gl.ARRAY_BUFFER, stbuf);
      var oz = attrs(Z, [['aP', 3]], 3);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, stTex); gl.uniform1i(Z.u.uTx, 0);
      gl.uniformMatrix4fv(Z.u.uVP, false, new Float32Array(VP)); gl.uniformMatrix4fv(Z.u.uM, false, new Float32Array(cupM));
      var sn2 = Math.hypot(sR[0], sR[1]) || 1, un2 = Math.hypot(sU[0], sU[1]) || 1;
      gl.uniform2f(Z.u.uSR, sR[0] / sn2, sR[1] / sn2); gl.uniform2f(Z.u.uSU, sU[0] / un2, sU[1] / un2); gl.uniform1f(Z.u.uSign, SIGN_R);
      gl.uniform1f(Z.u.uK, smooth((settle - 0.35) / 0.65) * (col.day > 0.5 ? 0.38 : 0.5));
      gl.drawArrays(gl.TRIANGLES, 0, stN); oz();
      gl.disable(gl.BLEND); gl.depthMask(true);
    }
    gl.useProgram(Lf.p); gl.bindBuffer(gl.ARRAY_BUFFER, lbuf); gl.bufferData(gl.ARRAY_BUFFER, leafData, gl.DYNAMIC_DRAW);
    var o3 = attrs(Lf, [['aP', 3], ['aS', 1]], 4);
    gl.uniformMatrix4fv(Lf.u.uVP, false, new Float32Array(VP)); gl.uniformMatrix4fv(Lf.u.uM, false, new Float32Array(cupM)); gl.uniform3fv(Lf.u.uLc, col.lc); gl.uniform3fv(Lf.u.uAmb, col.amb);
    gl.uniform3fv(Lf.u.uTint, [1, 1, 1]);
    gl.drawArrays(gl.TRIANGLES, 0, NL * 6);
    if (glitch > 0.05) {   // a glitch: the leaves split for a moment
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
      var gm = cupM.slice(); gm[12] += 0.012 * glitch; gl.uniformMatrix4fv(Lf.u.uM, false, new Float32Array(gm)); gl.uniform3fv(Lf.u.uTint, [2.2 * glitch, 0, 0]); gl.drawArrays(gl.TRIANGLES, 0, NL * 6);
      gm[12] -= 0.024 * glitch; gl.uniformMatrix4fv(Lf.u.uM, false, new Float32Array(gm)); gl.uniform3fv(Lf.u.uTint, [0, 0.8 * glitch, 2.2 * glitch]); gl.drawArrays(gl.TRIANGLES, 0, NL * 6);
      gl.disable(gl.BLEND); gl.depthMask(true);
    }
    o3();
    // the tea
    if (level > FLOOR_Y + 0.006) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.useProgram(T.p); gl.bindBuffer(gl.ARRAY_BUFFER, dbuf);
      var o4 = attrs(T, [['aC', 2]], 2);
      gl.uniformMatrix4fv(T.u.uVP, false, new Float32Array(VP)); gl.uniformMatrix4fv(T.u.uM, false, new Float32Array(cupM));
      gl.uniform1f(T.u.uR, rIn(level) - 0.004); gl.uniform1f(T.u.uH, level); gl.uniform3fv(T.u.uEye, eye); gl.uniform3fv(T.u.uLamp, lamp); gl.uniform3fv(T.u.uLc, col.lc); gl.uniform3fv(T.u.uAmb, col.amb);
      gl.uniform3fv(T.u.uTea, col.tea); gl.uniform1f(T.u.uDepth, level - FLOOR_Y); gl.uniform1f(T.u.uSwirl, Math.min(1.5, swirl + stir)); gl.uniform1f(T.u.uTime, time);
      gl.uniform3fv(T.u.uUp, [R[1], R[4], R[7]]); gl.uniform3f(T.u.uStir, stirPt[0], stirPt[1], stir);
      gl.drawArrays(gl.TRIANGLES, 0, 64 * 3); o4();
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    // light things: steam, the line in it, the pour
    gl.enable(gl.BLEND); gl.depthMask(false);
    if (day > 0.5) gl.blendFunc(gl.DST_COLOR, gl.ZERO); else gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindBuffer(gl.ARRAY_BUFFER, qbuf);
    var steamK = (0.55 + 0.45 * (1 - holdA * 0.4)) * smooth((level - FLOOR_Y) / 0.08 + (tip > 0.5 ? 1 : 0)) * (still() ? 0.6 : 1);
    gl.useProgram(St.p); var o5 = attrs(St, [['aC', 2]], 2);
    gl.uniformMatrix4fv(St.u.uVP, false, new Float32Array(VP)); gl.uniform3fv(St.u.uCR, rg); gl.uniform3fv(St.u.uCU, [0, 1, 0]); gl.uniform1f(St.u.uTime, time); gl.uniform3fv(St.u.uLc, col.lc); gl.uniform1f(St.u.uDay, day);
    for (var s = 0; s < 3; s++) {
      gl.uniform3fv(St.u.uO, [Math.sin(s * 2.1) * 0.12, 1.25 + s * 0.12, Math.cos(s * 2.1) * 0.12]); gl.uniform2f(St.u.uSz, 0.55 + s * 0.12, 0.85 + s * 0.1);
      gl.uniform1f(St.u.uSeed, s * 3.7); gl.uniform1f(St.u.uK, steamK * (1 - s * 0.2)); gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    o5();
    if (lineForm > 0.01) {
      gl.useProgram(Tx.p); var o6 = attrs(Tx, [['aC', 2]], 2);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, txTex); gl.uniform1i(Tx.u.uTx, 0);
      gl.uniformMatrix4fv(Tx.u.uVP, false, new Float32Array(VP)); gl.uniform3fv(Tx.u.uCR, camR); gl.uniform3fv(Tx.u.uCU, camU);
      // just above the cup on screen, wherever the camera is
      var lk = 0.25, base = [0, 0.62, 0];
      for (var tk = 0.25; tk <= 0.95; tk += 0.1) { var pq = projectWith(VP, add(base, mul(camU, tk))); if ((1 - (pq[1] * 0.5 + 0.5)) * Hh > Hh * 0.17) lk = tk; else break; }
      var lp = add(add(base, mul(camU, lk)), [0, lineFray * 0.3, 0]);
      gl.uniform3fv(Tx.u.uO, lp); gl.uniform2f(Tx.u.uSz, 0.95, 0.12); gl.uniform1f(Tx.u.uTime, time); gl.uniform1f(Tx.u.uForm, lineForm); gl.uniform1f(Tx.u.uFray, lineFray); gl.uniform3fv(Tx.u.uLc, col.lc); gl.uniform1f(Tx.u.uDay, day);
      gl.drawArrays(gl.TRIANGLES, 0, 6); o6();
    }
    if (pour > 0.01) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(Po.p); var o7 = attrs(Po, [['aC', 2]], 2);
      gl.uniformMatrix4fv(Po.u.uVP, false, new Float32Array(VP)); gl.uniform3fv(Po.u.uCR, rg); gl.uniform3fv(Po.u.uCU, [0, 1, 0]);
      gl.uniform3fv(Po.u.uO, [-0.12, level + 1.6, 0.05]); gl.uniform2f(Po.u.uSz, 0.022, 1.6); gl.uniform1f(Po.u.uTime, time); gl.uniform3fv(Po.u.uTea, col.tea); gl.uniform3fv(Po.u.uLc, col.lc); gl.uniform1f(Po.u.uK, pour);
      gl.drawArrays(gl.TRIANGLES, 0, 6); o7();
    }
    gl.disable(gl.BLEND); gl.depthMask(true);
  }

  /* ───────── the frame loop ───────── */
  function frame(now) {
    raf = 0;
    if (!inView || document.hidden) return;
    var dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;   // up to 0.1 s a step, so slow devices still settle in time
    var calm = still();
    if (!calm) time += dt;
    var kc = calm ? 1 : 1 - Math.exp(-dt * 2.5);
    ['lc', 'amb', 'fill', 'tea', 'fog'].forEach(function (k) { for (var j = 0; j < 3; j++) col[k][j] += (goal[k][j] - col[k][j]) * kc; });
    col.day = goal.day;
    var pT = progress();
    if (pS < 0 || calm) pS = pT; else pS += (pT - pS) * (1 - Math.exp(-dt * 5));
    var c = plan(pS);
    // which sign the leaves are making: the current reading, or all five at the end
    var want = outA > 0.3 || tip > 0.3 ? 'ring' : active;
    if (want !== signFor) { signFor = want; targets = want === 'ring' ? RING : SIGNS[want]; setStain(want === 'ring' ? RING_STAIN : STAINS[want]); }
    // the tea stills at a reading, the leaves settle; stirring loosens them
    stir *= Math.exp(-dt * 1.6); if (stir < 0.002) stir = 0;
    jump *= Math.exp(-dt * 3); if (jump < 0.005) jump = 0;
    var settleGoal = calm ? 1 : clamp(Math.max(holdA, tip) * (1 - stir * 1.4), 0, 1);
    var was = settle;
    settle += (settleGoal - settle) * (calm ? 1 : 1 - Math.exp(-dt * (settleGoal > settle ? 1.25 : 3.2)));
    if (was < 0.9 && settle >= 0.9 && !calm) bump(0.8);   // the sign snaps into place
    swirl += ((1 - settle) * 1.0 - swirl) * (1 - Math.exp(-dt * 2));
    glitch *= Math.exp(-dt * 6); if (glitch < 0.003) glitch = 0;
    stepLeaves(calm ? 0 : dt, level);
    // the line in the steam forms, holds, and frays
    if (active !== lineFor && holdA > 0.6) { lineFor = active; lineT = 0; writeLine(READS[active].steam); }
    if (holdA > 0.6) lineT += dt; else lineT = Math.max(0, lineT) + dt * 3;
    var lineForm = calm ? (lineFor >= 0 ? 1 : 0) : smooth(lineT / 1.6) * (holdA > 0.2 || lineT > 0 ? 1 : 0);
    var lineFray = calm ? 0 : smooth((lineT - 5.5) / 3.5) + (holdA < 0.6 ? smooth((0.6 - holdA) / 0.4) : 0);
    if (holdA < 0.05 && lineFray > 0.98) lineForm = 0;
    if (active !== lastActive) { paintRead(active, lastActive >= 0); lastActive = active; }
    if (holdA > 0.7 || calm) markSeen(active);
    stage.style.setProperty('--read', readA.toFixed(3));
    stage.style.setProperty('--outro', outA.toFixed(3));
    stage.style.setProperty('--head', headA.toFixed(3));
    stage.style.setProperty('--rail', railP.toFixed(4));
    stage.classList.toggle('read-on', readA > 0.5); stage.classList.toggle('outro-on', outA > 0.5);
    if (hintEl && pS > 0.14) hintEl.classList.add('gone');
    render(c, 1, lineForm, clamp(lineFray, 0, 1));
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && inView) { last = 0; raf = requestAnimationFrame(frame); } }

  /* ───────── the readout, rail ───────── */
  function two(n) { return ('0' + n).slice(-2); }
  function readHtml(k) {
    var r = READS[k];
    return '<div class="te-card">' +
      '<div class="te-top">' + glyph(k) + '<div class="te-ttl"><p class="te-kick">reading ' + ROMAN[k] + ' of ' + ROMAN[N - 1] + ' · the leaves show ' + esc(r.name) + '</p><h3 class="te-name">' + esc(r.title) + '</h3></div></div>' +
      '<p class="te-interp">\u201C' + esc(r.steam) + '\u201D</p>' +
      '<p class="te-lead">' + esc(LEAD[k]) + '</p>' +
      '<div class="te-detail">' + detail(k) + '</div>' +
      '</div>';
  }
  var swapT = 0;
  var seen = {};
  function paintRead(k, animate) {
    $$('button', railEl).forEach(function (b, i) { b.setAttribute('aria-current', i === k ? 'true' : 'false'); });
    clearTimeout(swapT);
    if (!animate || still()) { readEl.innerHTML = readHtml(k); return; }
    readEl.classList.add('out');
    swapT = setTimeout(function () {
      readEl.innerHTML = readHtml(k); readEl.classList.remove('out'); readEl.classList.add('in');
      var nm2 = $('.te-name', readEl); if (nm2 && SG && SG.decode) SG.decode(nm2, { per: [12, 26], label: false });
      setTimeout(function () { readEl.classList.remove('in'); }, 1400);
    }, 220);
  }
  function buildUi() {
    // the rail: the five signs, faint until their reading has been read
    railEl.innerHTML = '<span class="te-rail-track" aria-hidden="true"><i></i></span>' + READS.map(function (r, k) {
      return '<button type="button" data-k="' + k + '" aria-label="Reading ' + ROMAN[k] + ': ' + esc(r.title) + '"><span>' + esc(r.title) + '</span><i aria-hidden="true">' + glyph(k, 'te-rg') + '</i></button>';
    }).join('');
    // the outro: the whole reading in one line, the five signs inked in a row
    var out = $('.te-outro', track), k0 = out && $('.te-o-k', out);
    if (k0 && !$('.te-sum', out)) k0.insertAdjacentHTML('afterend', '<div class="te-sum"><p class="te-sum-g">' + READS.map(function (r, k) { return glyph(k, 'te-sg'); }).join('') + '</p>' +
      '<p class="te-sum-t">A maker who builds end to end, privately, with systems that run themselves, and who is open to work.</p></div>');
  }
  function markSeen(k) { if (seen[k]) return; seen[k] = 1; var b = railEl.querySelectorAll('button')[k]; if (b) b.classList.add('seen'); }

  /* ───────── pointer: stir, drag, tap ───────── */
  function local(e) { var r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function overCup(x, y) { var c = project([0, 0.3, 0]), e = project([0.75, 0.3, 0]), f = project([0, 0.3, 0.75]); var rr = Math.max(Math.hypot(e[0] - c[0], e[1] - c[1]), Math.hypot(f[0] - c[0], f[1] - c[1])) * 1.05; return c[2] > 0 && Math.hypot(x - c[0], y - c[1]) < rr; }
  var lastP = null, down = null;
  stage.addEventListener('pointermove', function (e) {
    var p = local(e), oc = overCup(p[0], p[1]);
    stage.classList.toggle('over-cup', oc);
    if (lastP && oc && !still() && !dragging) {   // stirring: the faster you move, the more it swirls
      var v = Math.hypot(p[0] - lastP[0], p[1] - lastP[1]);
      stir = clamp(stir + v * 0.0035, 0, 1);
      var c = project([0, 0.3, 0]); stirPt = [clamp((p[0] - c[0]) / 160, -1, 1), clamp((p[1] - c[1]) / 160, -1, 1)];
      kick();
    }
    lastP = p;
    if (down && e.pointerType !== 'touch') {
      var dx = e.clientX - down.x;
      if (Math.abs(dx) > 6) { dragging = true; stage.classList.add('dragging'); }
      if (dragging) { dragYaw = down.yaw + dx * 0.008; lastDrag = performance.now(); }
    }
  });
  stage.addEventListener('pointerleave', function () { lastP = null; stage.classList.remove('over-cup'); });
  stage.addEventListener('pointerdown', function (e) { if (e.button !== 0 || e.target.closest('a, button')) return; down = { x: e.clientX, yaw: dragYaw }; });
  window.addEventListener('pointerup', function (e) {
    if (!down) return;
    var was = dragging; down = null; dragging = false; stage.classList.remove('dragging'); lastDrag = performance.now();
    if (was || !e.target.closest || !stage.contains(e.target) || e.target.closest('a, button')) return;
    var p = local(e);
    if (overCup(p[0], p[1]) && !still()) { jump = 1; stir = Math.max(stir, 0.5); bump(0.7); kick(); }   // tap the cup: the leaves jump
  });
  stage.addEventListener('click', function (e) { var r = e.target.closest && e.target.closest('.te-rail button'); if (r) scrollToStop(+r.dataset.k); });
  document.addEventListener('keydown', function (e) {
    if (e.target.closest && e.target.closest('input, textarea, [role=tablist]')) return;
    if (document.body.style.overflow === 'hidden' || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    var r = stage.getBoundingClientRect(); if (r.top > 40 || r.bottom < window.innerHeight - 40 || !inView) return;
    e.preventDefault(); scrollToStop(active + (e.key === 'ArrowRight' ? 1 : -1));
  });
  setInterval(function () { if (!dragging && dragYaw && performance.now() - lastDrag > 900) dragYaw *= 0.9; if (Math.abs(dragYaw) < 0.002) dragYaw = 0; }, 50);

  /* ───────── wiring ───────── */
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (en) { inView = en.isIntersecting; if (inView) { resize(); kick(); } }); }, { rootMargin: '80px 0px' }).observe(stage);
  else inView = true;
  document.addEventListener('visibilitychange', kick);
  window.addEventListener('resize', function () { resize(); KEYS = keys(); kick(); });
  function applyStill() { track.classList.toggle('te-still', still()); }
  new MutationObserver(function () { applyStill(); kick(); }).observe(root, { attributes: true, attributeFilter: ['class'] });
  if (TH && TH.on) TH.on(function (h) { if (h === hour) return; hour = h; goal = palOf(h); setTimeout(readBg, 60); kick(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (lineFor >= 0) writeLine(READS[lineFor].steam); });

  buildUi(); applyStill(); resize(); KEYS = keys(); paintRead(0, false); lastActive = 0; writeLine(READS[0].steam);
  kick();
  window.Tea = { go: scrollToStop, stop: function () { return active; }, p: function () { return pS; }, _s: function () { return { settle: settle, swirl: swirl, level: level, hold: holdA }; } };
})();
