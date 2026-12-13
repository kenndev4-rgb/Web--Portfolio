/* ════════════════════════════════════════════════════════════════════
   PORCH: the Achievements section is one porch light, floating in the dark.
   An iron lantern hangs in nothing. Five of its panes are smoked glass; the
   sixth is a clear lens with a slide carousel behind it. Around it, in a ring,
   hang six veils of mist you can barely see: one for each credential. The
   lens throws a beam through the haze, and where it lands, the certificate
   gathers out of the dust and floats there, made of light, its ink a shadow.
   Scrolling turns the lantern from veil to veil while the camera circles it,
   and drives the bulb: it sputters on, burns full on every certificate,
   stutters on the sweep, lights the whole ring at the end, then dims.
   By day the light can't win against the sun, so the certificates hang in the
   pale air as shadows instead.
   window.Porch = { go, stop, p }
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var TH = window.Theme, SG = window.Signal, MEM = window.Memory, Viz = window.Viz;
  var track = document.getElementById('porchTrack');
  if (!track || !Viz) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var stage = $('.pl-sticky', track), canvas = $('.pl-canvas', track), readEl = $('.pl-read', track), railEl = $('.pl-rail', track);
  var hintEl = $('.pl-hint', track), outroEl = $('.pl-outro', track), subEl = $('.pl-sub', track), srEl = $('.pl-sr', track);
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

  /* ───────── the credentials (read from the list in the HTML) ───────── */
  var CERTS = $$('li[data-img]', srEl).map(function (li) {
    var a = $('a', li);
    return { name: a.textContent.trim(), link: a.getAttribute('href'), type: li.dataset.type, provider: li.dataset.provider, img: li.dataset.img, badge: li.dataset.badge || '' };
  }).slice(0, 5);
  var BADGES = window.BADGES || [];
  var STOPS = CERTS.slice();
  if (BADGES.length) STOPS.push({ badges: true, name: BADGES.length + ' verified badges', type: 'Credly', provider: 'Verified on Credly' });
  var N = STOPS.length;
  if (!N) return;
  var issuers = CERTS.map(function (c) { return c.provider.replace(/^Coursera by /, ''); }).filter(function (v, k, a) { return a.indexOf(v) === k; });

  /* ───────── WebGL ───────── */
  var gl = null;
  try { gl = canvas.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: false }) || canvas.getContext('experimental-webgl'); } catch (e) { gl = null; }
  if (!gl) { track.classList.add('pl-nogl'); return; }
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function program(vs, fs, names) {
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}; names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
    return { p: p, u: u };
  }

  /* the lantern: six panes on an apothem, each 2·HW wide and 2·HH tall, scaled by LS.
     The beam's size depends only on the distance it travels, never on the lantern's size. */
  var R_AP = 0.32, HW = R_AP * Math.tan(Math.PI / 6), HH = 0.145, R_C = R_AP / Math.cos(Math.PI / 6), LS = 0.62;
  var RING = 2.75;                                         // how far the veils hang from the lantern
  var IMG_HW = Math.tan(Math.PI / 6) * RING, IMG_HH = HH / R_AP * RING;   // the image's half size on a veil
  var VEIL_HW = IMG_HW * 1.16, VEIL_HH = IMG_HH * 1.2;
  function veilAng(k) { return k * Math.PI / 3; }
  function veilPos(k) { var a = veilAng(k); return [RING * Math.sin(a), 0, RING * Math.cos(a)]; }

  /* shared GLSL: noise, the lens geometry, sampling a slide */
  var NOISE = [
    'float hsh(float n){ return fract(sin(n) * 43758.5453); }',
    'float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }',
    'float fbm(vec2 p){ return vn(p) * 0.55 + vn(p * 2.1 + 3.7) * 0.3 + vn(p * 4.3 + 9.1) * 0.15; }'].join('\n');
  var GEO = [
    'uniform vec3 uB; uniform mat3 uLR; uniform float uGl; uniform float uTime;',
    'const float RAP = ' + (R_AP * LS).toFixed(5) + '; const float HW = ' + (HW * LS).toFixed(5) + '; const float HH = ' + (HH * LS).toFixed(5) + ';',
    'vec4 paneOf(vec3 P){',   // which pane the ray from P to the bulb crosses: (pane, u, v, how open the frame is there)
    '  vec3 d = uLR * (P - uB);',
    '  float k = floor(atan(d.x, d.z) / 1.0471976 + 0.5); float pk = k * 1.0471976;',
    '  vec3 n = vec3(sin(pk), 0.0, cos(pk)); float s = dot(d, n);',
    '  if (s <= 0.0) return vec4(0.0);',
    '  vec3 I = d * (RAP / s); float u = dot(I, vec3(-n.z, 0.0, n.x)) / HW; float v = I.y / HH;',
    '  if (abs(v) > 1.0 || abs(u) > 1.0) return vec4(0.0);',
    '  return vec4(mod(k + 6.0, 6.0), u, v, smoothstep(0.97, 0.9, abs(u)) * smoothstep(0.98, 0.92, abs(v)));',
    '}'].join('\n');
  var SLIDE = [
    'uniform sampler2D uSlide; uniform vec2 uSF;',
    'float hsh1(float n){ return fract(sin(n) * 43758.5453); }',
    'float inSlide(float u, float v){ vec2 uv = vec2(u * 0.5 * uSF.x + 0.5, v * 0.5 * uSF.y + 0.5); return step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0); }',
    'vec3 slide(float u, float v, float margin){',   // what the lens lets through at (u, v); ink stops the light
    '  vec2 uv = vec2(u * 0.5 * uSF.x + 0.5, v * 0.5 * uSF.y + 0.5);',
    '  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec3(margin);',
    '  vec3 c;',
    '  if (uGl > 0.002) {',
    '    float band = floor(v * 9.0 + floor(uTime * 24.0)); float off = (hsh1(band) - 0.5) * 0.1 * uGl * step(0.5, hsh1(band + 7.0));',
    '    vec2 q = uv + vec2(off, 0.0); float ch = 0.014 * uGl;',
    '    c = vec3(texture2D(uSlide, q + vec2(ch, 0.0)).r, texture2D(uSlide, q).g, texture2D(uSlide, q - vec2(ch, 0.0)).b);',
    '  } else c = texture2D(uSlide, uv).rgb;',
    '  return c;',
    '}'].join('\n');

  /* 1. the dark, with slow fog in it */
  var BVS = 'attribute vec2 aC; varying vec2 vC; void main(){ vC = aC; gl_Position = vec4(aC, 0.999, 1.0); }';
  var BFS = ['precision highp float;', NOISE,
    'varying vec2 vC; uniform vec3 uBg; uniform vec3 uFogC; uniform float uTime; uniform vec2 uLamp; uniform float uBright; uniform vec3 uLc; uniform float uDay; uniform float uAsp;',
    'void main(){',
    '  vec2 p = vC * vec2(uAsp, 1.0);',
    '  float f = fbm(p * 1.3 + vec2(uTime * 0.025, uTime * 0.01)) * 0.6 + fbm(p * 3.1 - vec2(uTime * 0.04, 0.0)) * 0.4;',
    '  float r = length((vC - uLamp) * vec2(uAsp, 1.0));',
    '  vec3 c = mix(uBg, uFogC, f * (0.55 + 0.45 * (1.0 - smoothstep(0.0, 1.6, length(p)))));',
    '  c += uLc * uBright * exp(-r * r * 3.2) * (0.06 + 0.05 * f) * (1.0 - uDay * 0.75);',   // a little light spills into the haze round the bulb
    '  gl_FragColor = vec4(c, 1.0);',
    '}'].join('\n');

  /* 2. the veils: concealed until the beam reaches them */
  var VVS = [
    'attribute vec2 aC; uniform mat4 uVP; uniform vec3 uO; uniform vec3 uRt; uniform vec3 uUp; uniform vec2 uHalf;',
    'varying vec3 vW; varying vec2 vQ;',
    'void main(){ vQ = aC; vW = uO + uRt * aC.x * uHalf.x + uUp * aC.y * uHalf.y; gl_Position = uVP * vec4(vW, 1.0); }'].join('\n');
  var VFS = ['precision highp float;', NOISE, GEO, SLIDE,
    'varying vec3 vW; varying vec2 vQ;',
    'uniform sampler2D uOwn; uniform vec2 uOF; uniform vec2 uImg;',
    'uniform vec3 uLc; uniform vec3 uEye; uniform float uBright; uniform float uDev; uniform float uAll; uniform float uDay; uniform float uSeed; uniform float uFace;',
    'uniform vec3 uMo[5];',
    'void main(){',
    '  float edge = smoothstep(1.0, 0.78, abs(vQ.x) + (vn(vQ * 3.0 + uSeed) - 0.5) * 0.18) * smoothstep(1.0, 0.76, abs(vQ.y) + (vn(vQ * 3.0 - uSeed) - 0.5) * 0.18);',
    '  float near = smoothstep(0.9, 2.2, distance(uEye, vW));',
    '  if (edge <= 0.0) discard;',
    '  float mist = 0.72 + 0.28 * vn(vQ * 2.6 + vec2(uTime * 0.05, uSeed));',
    '  float grain = h2(floor((vQ + 1.0) * vec2(260.0, 200.0)) + floor(uTime * 9.0));',
    // the beam: only light through the lens counts; its pattern is the slide
    '  vec4 q = paneOf(vW); float lens = (q.w > 0.0 && q.x < 0.5) ? q.w : 0.0;',
    '  vec3 lit = vec3(0.0); float ink = 0.0;',
    '  if (lens > 0.0) {',
    '    vec3 s = slide(q.y, q.z, 0.0); float lum = dot(s, vec3(0.3, 0.55, 0.15));',
    '    float n = vn(vQ * vec2(34.0, 26.0) + uSeed) * 0.75 + grain * 0.25;',   // it gathers out of the dust
    '    float dev = smoothstep(n - 0.1, n + 0.1, uDev * 1.2 - 0.1);',
    '    float shade = 1.0;',
    '    for (int i = 0; i < 5; i++) { vec3 m = uMo[i] - uB, pb = vW - uB; float t = clamp(dot(m, pb) / dot(pb, pb), 0.0, 1.0); shade *= mix(0.2, 1.0, smoothstep(0.01, 0.024, length(pb * t - m))); }',
    '    float vig = smoothstep(1.04, 0.8, abs(q.y)) * smoothstep(1.04, 0.78, abs(q.z));',   // the light fades out at its edges: no hard box in the dark
    '    float a = lens * dev * mist * shade * uBright * vig;',
    '    lit = mix(vec3(0.015), vec3(1.0), pow(s, vec3(1.2))) * a;',
    '    ink = (1.0 - smoothstep(0.25, 0.85, lum)) * a * inSlide(q.y, q.z);',
    '  }',
    // the veil's own certificate: a ghost in the dark, or fully lit for the ring at the end
    '  vec2 ouv = vec2(vQ.x * (1.0 / uImg.x) * 0.5 * uOF.x + 0.5, vQ.y * (1.0 / uImg.y) * 0.5 * uOF.y + 0.5);',
    '  vec3 own = vec3(0.0); float oink = 0.0;',
    '  if (ouv.x > 0.0 && ouv.x < 1.0 && ouv.y > 0.0 && ouv.y < 1.0) { own = texture2D(uOwn, ouv).rgb; oink = 1.0 - smoothstep(0.25, 0.85, dot(own, vec3(0.3, 0.55, 0.15))); }',
    '  float ghost = (0.022 + 0.02 * grain) * (1.0 - uAll);',
    '  float all = uAll * (0.55 + 0.45 * uFace);',
    '  if (uDay < 0.5) {',
    '    vec3 c = (lit * 0.82 + own * (ghost + all * 0.7)) * edge * near * uLc;',
    '    c = c / (1.0 + c * 0.45);',
    '    gl_FragColor = vec4(c, 1.0);',
    '  } else {',   // by day: a shadow printed into the bright air
    '    float d = (ink * 0.85 + oink * (ghost * 1.6 + all * 0.75)) * edge * near;',
    '    gl_FragColor = vec4(vec3(1.0 - d), 1.0);',
    '  }',
    '}'].join('\n');

  /* 3. the beam: slices through the haze, each striped with the slide */
  var SVS = [
    'attribute vec2 aC; uniform mat4 uVP; uniform vec3 uB; uniform vec3 uDir; uniform vec3 uRt; uniform vec3 uUp; uniform float uT; uniform vec2 uK;',
    'varying vec3 vW; varying vec2 vQ;',
    'void main(){ vQ = aC; vW = uB + uDir * uT + (uRt * aC.x * uK.x + uUp * aC.y * uK.y) * uT * 1.08; gl_Position = uVP * vec4(vW, 1.0); }'].join('\n');
  var SFS = ['precision highp float;', NOISE, GEO, SLIDE,
    'varying vec3 vW; varying vec2 vQ;',
    'uniform vec3 uLc; uniform float uBright; uniform float uT; uniform float uLen; uniform float uDay;',
    'void main(){',
    '  vec4 q = paneOf(vW); if (q.w <= 0.0 || q.x > 0.5) discard;',
    '  vec3 s = slide(q.y, q.z, 0.0); float lum = dot(s, vec3(0.3, 0.55, 0.15));',
    '  float haze = 0.45 + 0.55 * vn(vW.xz * 1.7 + vW.y * 0.8 + vec2(uTime * 0.07, -uTime * 0.04));',
    '  float along = (1.0 - smoothstep(uLen * 0.55, uLen, uT)) * smoothstep(0.1, 0.45, uT);',
    '  float soft = smoothstep(1.0, 0.55, abs(vQ.x)) * smoothstep(1.0, 0.5, abs(vQ.y));',   // no slice may show an edge
    '  float a = q.w * haze * along * soft * uBright * 0.1 / (0.6 + uT * 0.35);',
    '  if (uDay < 0.5) gl_FragColor = vec4(uLc * mix(0.06, 1.0, lum) * a, 1.0);',
    '  else gl_FragColor = vec4(vec3(1.0 - (1.0 - lum) * a * 0.9 * inSlide(q.y, q.z) - a * 0.12), 1.0);',
    '}'].join('\n');

  /* 4. the lantern: iron, brass, the bulb, smoked glass and the lens */
  var LVS = [
    'attribute vec3 aP; attribute vec3 aN; attribute float aK; attribute vec3 aU;',
    'uniform mat4 uVP; uniform mat4 uM; uniform mat3 uR;',
    'varying vec3 vW; varying vec3 vN; varying float vK; varying vec3 vU;',
    'void main(){ vec4 w = uM * vec4(aP, 1.0); vW = w.xyz; vN = uR * aN; vK = aK; vU = aU; gl_Position = uVP * w; }'].join('\n');
  var LFS = ['precision highp float;', GEO, SLIDE,
    'varying vec3 vW; varying vec3 vN; varying float vK; varying vec3 vU;',
    'uniform vec3 uEye; uniform vec3 uLc; uniform vec3 uAmb; uniform float uBright; uniform float uAll;',
    'void main(){',
    '  vec3 N = normalize(vN), V = normalize(uEye - vW), Lb = normalize(uB - vW);',
    '  vec3 K = normalize(vec3(-0.4, 0.85, 0.5)); float fres = pow(1.0 - max(0.0, dot(N, V)), 3.0);',
    '  vec3 col; float a = 1.0;',
    '  if (vK < 1.5) {',   // iron (0) or brass (1)
    '    vec3 base = vK < 0.5 ? vec3(0.055, 0.05, 0.048) : vec3(0.32, 0.22, 0.1);',
    '    float inner = max(0.0, dot(N, Lb)) / (1.0 + 120.0 * dot(uB - vW, uB - vW));',
    '    float spec = pow(max(0.0, dot(reflect(-K, N), V)), vK < 0.5 ? 18.0 : 40.0) * (vK < 0.5 ? 0.25 : 0.6);',
    '    float bspec = pow(max(0.0, dot(reflect(-Lb, N), V)), 30.0) * uBright * 0.5;',
    '    col = base * (uAmb * 2.0 + 0.16) + uLc * (inner * uBright * 14.0 * base) + (uAmb + 0.07) * spec + uLc * bspec * base * 4.0 + (uAmb + 0.05) * fres * 0.6;',
    '  } else if (vK < 2.5) {',   // the bulb, burning
    '    float core = pow(max(0.0, dot(N, V)), 2.5);',
    '    col = uLc * (0.12 + uBright * (1.1 + 2.4 * core)) + vec3(0.04);',
    '  } else if (vU.z < 0.5) {',   // the lens: glowing with the slide, read backwards from outside
    '    vec3 t = slide(-vU.x, vU.y, 0.4);',
    '    col = uLc * uBright * (0.3 + 0.75 * t) + vec3(0.9) * fres * 0.18;',
    '    a = clamp(0.3 + uBright * 0.6 + fres * 0.3, 0.0, 0.95);',
    '  } else {',   // smoked glass: a warm smoulder, clear at the end
    '    float smoke = mix(0.1, 0.75, uAll);',
    '    col = uLc * uBright * smoke * vec3(1.0, 0.82, 0.62) + uAmb * 0.2 + vec3(0.8) * fres * 0.12;',
    '    a = clamp(0.55 + fres * 0.3, 0.0, 0.95);',
    '  }',
    '  gl_FragColor = vec4(col * a, a);',
    '}'].join('\n');

  /* 5. the halo and the streak; 6. dust lit only in the beam, far specks, moths */
  var HVS = [
    'attribute vec2 aC; uniform mat4 uVP; uniform vec3 uB; uniform vec3 uCR; uniform vec3 uCU; uniform vec2 uSz; varying vec2 vC;',
    'void main(){ vC = aC; gl_Position = uVP * vec4(uB + uCR * aC.x * uSz.x + uCU * aC.y * uSz.y, 1.0); }'].join('\n');
  var HFS = [
    'precision mediump float; varying vec2 vC; uniform vec3 uLc; uniform float uBright; uniform float uK;',
    'void main(){ float r2 = dot(vC, vC); float a = (exp(-r2 * 9.0) * 0.9 + exp(-r2 * 2.6) * 0.25) * uBright * uK; gl_FragColor = vec4(uLc * a, 1.0); }'].join('\n');
  var DVS = ['precision highp float;', GEO,
    'attribute vec4 aP; uniform mat4 uVP; uniform float uPx; uniform float uMode; uniform float uBright; varying float vA;',
    'void main(){',
    '  vec3 p = aP.xyz;',
    '  if (uMode < 1.5) p += vec3(sin(uTime * 0.21 + aP.w * 30.0) * 0.14, sin(uTime * 0.13 + aP.w * 17.0) * 0.12, cos(uTime * 0.17 + aP.w * 11.0) * 0.14);',
    '  gl_Position = uVP * vec4(p, 1.0);',
    '  if (uMode < 0.5) {',   // dust: it only shows inside the beam
    '    vec4 q = paneOf(p); float lit = (q.x < 0.5) ? q.w : 0.0;',
    '    vA = lit * uBright * (0.3 + 0.7 * aP.w) / (0.4 + length(p - uB) * 0.25);',
    '    gl_PointSize = clamp(uPx * (0.5 + aP.w) / gl_Position.w, 1.0, 9.0);',
    '  } else if (uMode < 1.5) {',   // far specks, drifting in the dark
    '    vA = 0.18 + 0.2 * sin(uTime * 0.6 + aP.w * 40.0);',
    '    gl_PointSize = clamp(uPx * 0.7 / gl_Position.w, 1.0, 3.0);',
    '  } else { vA = 1.0; gl_PointSize = clamp(uPx * (2.6 + 1.6 * abs(sin(uTime * 34.0 + aP.w * 9.0))) / gl_Position.w, 2.0, 22.0); }',
    '}'].join('\n');
  var DFS = [
    'precision highp float; varying float vA; uniform vec3 uLc; uniform float uMode; uniform float uDay;',
    'void main(){ vec2 q = gl_PointCoord - 0.5;',
    '  if (uMode < 1.5) { float a = smoothstep(0.5, 0.05, length(q)) * vA; gl_FragColor = uDay < 0.5 ? vec4(uLc * a, 1.0) : vec4(vec3(1.0 - a * 0.5), 1.0); }',
    '  else { float w = smoothstep(0.5, 0.2, length(q * vec2(1.0, 2.2))); gl_FragColor = vec4(vec3(0.025, 0.02, 0.02) * w, w * 0.92); } }'].join('\n');

  var Bg, V, Sl, L, H, D;
  var GEOU = ['uB', 'uLR', 'uGl', 'uTime'], SLU = ['uSlide', 'uSF'];
  try {
    Bg = program(BVS, BFS, ['uBg', 'uFogC', 'uTime', 'uLamp', 'uBright', 'uLc', 'uDay', 'uAsp']);
    V = program(VVS, VFS, GEOU.concat(SLU, ['uVP', 'uO', 'uRt', 'uUp', 'uHalf', 'uOwn', 'uOF', 'uImg', 'uLc', 'uEye', 'uBright', 'uDev', 'uAll', 'uDay', 'uSeed', 'uFace', 'uMo']));
    Sl = program(SVS, SFS, GEOU.concat(SLU, ['uVP', 'uDir', 'uRt', 'uUp', 'uT', 'uK', 'uLc', 'uBright', 'uLen', 'uDay']));
    L = program(LVS, LFS, GEOU.concat(SLU, ['uVP', 'uM', 'uR', 'uEye', 'uLc', 'uAmb', 'uBright', 'uAll']));
    H = program(HVS, HFS, ['uVP', 'uB', 'uCR', 'uCU', 'uSz', 'uLc', 'uBright', 'uK']);
    D = program(DVS, DFS, GEOU.concat(['uVP', 'uPx', 'uMode', 'uBright', 'uLc', 'uDay']));
  } catch (err) { if (window.console) console.warn('porch shader', err); track.classList.add('pl-nogl'); return; }

  /* ───────── geometry: the lantern (in its own frame, bulb at the origin) ───────── */
  var lo = [], lg = [];
  function tri(arr, a, b, c, k, uv) {
    var n = norm(cross(sub(b, a), sub(c, a)));
    [a, b, c].forEach(function (p, i) { arr.push(p[0], p[1], p[2], n[0], n[1], n[2], k, uv ? uv[i][0] : 0, uv ? uv[i][1] : 0, uv ? uv[i][2] : 0); });
  }
  function box(cx, cy, cz, sx, sy, sz, yaw, k) {
    var c = Math.cos(yaw), s = Math.sin(yaw);
    function P(x, y, z) { return [cx + x * c + z * s, cy + y, cz - x * s + z * c]; }
    var v = [P(-sx, -sy, -sz), P(sx, -sy, -sz), P(sx, sy, -sz), P(-sx, sy, -sz), P(-sx, -sy, sz), P(sx, -sy, sz), P(sx, sy, sz), P(-sx, sy, sz)];
    [[4, 5, 6, 7], [1, 0, 3, 2], [5, 1, 2, 6], [0, 4, 7, 3], [7, 6, 2, 3], [0, 1, 5, 4]].forEach(function (f) { tri(lo, v[f[0]], v[f[1]], v[f[2]], k); tri(lo, v[f[0]], v[f[2]], v[f[3]], k); });
  }
  function hexAt(r, y, rot) { var p = []; for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3 + rot; p.push([r * Math.sin(a), y, r * Math.cos(a)]); } return p; }
  function sphere(c, r, sy, k) {
    var R = 10, C = 14;
    for (var q = 0; q < R; q++) for (var w = 0; w < C; w++) {
      var t0 = q / R * Math.PI, t1 = (q + 1) / R * Math.PI, p0 = w / C * Math.PI * 2, p1 = (w + 1) / C * Math.PI * 2;
      var S = function (t, p) { return [c[0] + r * Math.sin(t) * Math.cos(p), c[1] + r * sy * Math.cos(t), c[2] + r * Math.sin(t) * Math.sin(p)]; };
      var A = S(t0, p0), B = S(t1, p0), Cc = S(t1, p1), Dd = S(t0, p1);
      [[A, B, Cc], [A, Cc, Dd]].forEach(function (t) { t.forEach(function (p) { var n = norm([p[0] - c[0], (p[1] - c[1]) / sy, p[2] - c[2]]); lo.push(p[0], p[1], p[2], n[0], n[1], n[2], k, 0, 0, 0); }); });
    }
  }
  (function lantern() {
    var i, a, yT = HH + 0.012, yB = -HH - 0.012;
    for (i = 0; i < 6; i++) {
      a = Math.PI / 6 + i * Math.PI / 3;
      box(R_C * Math.sin(a), 0, R_C * Math.cos(a), 0.016, HH + 0.03, 0.016, a, 0);
      a = i * Math.PI / 3;
      box(R_AP * Math.sin(a), yT, R_AP * Math.cos(a), HW + 0.01, 0.014, 0.013, a, 0);
      box(R_AP * Math.sin(a), yB, R_AP * Math.cos(a), HW + 0.01, 0.014, 0.013, a, 0);
    }
    var e0 = hexAt(R_C * 1.22, yT + 0.02, Math.PI / 6), e1 = hexAt(R_C * 1.22, yT + 0.05, Math.PI / 6), apex = [0, yT + 0.26, 0];
    for (i = 0; i < 6; i++) { var j = (i + 1) % 6; tri(lo, e0[i], e0[j], e1[j], 0); tri(lo, e0[i], e1[j], e1[i], 0); tri(lo, e1[i], e1[j], apex, 0); tri(lo, e0[j], e0[i], [0, yT + 0.02, 0], 0); }
    sphere([0, yT + 0.29, 0], 0.035, 1, 0);
    for (i = 0; i < 16; i++) { var a0 = i / 16 * Math.PI * 2, a1 = (i + 1) / 16 * Math.PI * 2; box(0.055 * Math.cos((a0 + a1) / 2), yT + 0.38 + 0.055 * Math.sin((a0 + a1) / 2), 0, 0.012, 0.012, 0.01, 0, 0); }
    var b0 = hexAt(R_C * 1.08, yB - 0.01, Math.PI / 6), b1 = hexAt(R_C * 1.08, yB - 0.04, Math.PI / 6), tip = [0, yB - 0.16, 0];
    for (i = 0; i < 6; i++) { var m = (i + 1) % 6; tri(lo, b1[i], b1[m], b0[m], 0); tri(lo, b1[i], b0[m], b0[i], 0); tri(lo, b0[m], b0[i], [0, yB - 0.01, 0], 0); tri(lo, b1[m], b1[i], tip, 0); }
    sphere([0, yB - 0.17, 0], 0.022, 1, 0);
    for (i = 0; i < 8; i++) { a = i / 8 * Math.PI * 2; box(0.028 * Math.sin(a), 0.09, 0.028 * Math.cos(a), 0.012, 0.055, 0.004, a, 1); }
    sphere([0, -0.005, 0], 0.062, 1.22, 2);
    for (i = 0; i < 6; i++) {
      a = i * Math.PI / 3;
      var n = [Math.sin(a), 0, Math.cos(a)], t = [-n[2], 0, n[0]], c = mul(n, R_AP - 0.004);
      var p00 = add(add(c, mul(t, -HW)), [0, -HH, 0]), p10 = add(add(c, mul(t, HW)), [0, -HH, 0]), p11 = add(add(c, mul(t, HW)), [0, HH, 0]), p01 = add(add(c, mul(t, -HW)), [0, HH, 0]);
      tri(lg, p00, p10, p11, 3, [[-1, -1, i], [1, -1, i], [1, 1, i]]); tri(lg, p00, p11, p01, 3, [[-1, -1, i], [1, 1, i], [-1, 1, i]]);
    }
  })();
  var loCount = lo.length / 10, lgCount = lg.length / 10;
  var lbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, lbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lo.concat(lg)), gl.STATIC_DRAW);
  var qbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
  var ND = 520, NF = 160, dr = rng(9), dust = new Float32Array((ND + NF) * 4);
  for (var q = 0; q < ND; q++) { var da = dr() * Math.PI * 2, rr = Math.sqrt(dr()) * (RING + 0.6); dust[q * 4] = Math.sin(da) * rr; dust[q * 4 + 1] = (dr() - 0.5) * 2.8; dust[q * 4 + 2] = Math.cos(da) * rr; dust[q * 4 + 3] = dr(); }
  for (q = ND; q < ND + NF; q++) { var fa = dr() * Math.PI * 2, fr = 6 + dr() * 7; dust[q * 4] = Math.sin(fa) * fr; dust[q * 4 + 1] = (dr() - 0.5) * 9; dust[q * 4 + 2] = Math.cos(fa) * fr; dust[q * 4 + 3] = dr(); }
  var dbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, dbuf); gl.bufferData(gl.ARRAY_BUFFER, dust, gl.STATIC_DRAW);
  var NM = 5, moth = new Float32Array(NM * 4), mbuf = gl.createBuffer();
  for (q = 0; q < NM; q++) moth[q * 4 + 3] = q / NM;

  /* ───────── textures: the certificates, and a honeycomb of badges ───────── */
  var tex = [], fits = [], lensAsp = HW / HH;
  function blankTex() {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function setFit(i, w, h) { var a = w / h; fits[i] = a > lensAsp ? [1, a / lensAsp] : [lensAsp / a, 1]; }
  function upload(i, src) {
    gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); }
    catch (err) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); useEmbed(); return; }   // the browser wouldn't hand this image to WebGL
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); dirty = true; kick();
  }
  /* Opened straight from disk (file://), browsers refuse to give images to WebGL, and every
     certificate would come out black. porch-embed.js carries small data: copies, which they accept. */
  var embedState = 0;   // 0 not needed yet, 1 loading, 2 ready, 3 failed
  function src(path) { return (embedState === 2 && window.PORCH_EMBED && window.PORCH_EMBED[path]) || path; }
  function useEmbed() {
    if (embedState) return;
    embedState = 1;
    var sc = document.createElement('script'); sc.src = 'porch-embed.js';
    sc.onload = function () { embedState = window.PORCH_EMBED ? 2 : 3; loaded = false; loadTextures(); };
    sc.onerror = function () { embedState = 3; };
    document.head.appendChild(sc);
  }
  for (q = 0; q < N; q++) { tex.push(blankTex()); fits.push([1, 1]); }
  var loaded = false;
  function loadTextures() {
    if (loaded || embedState === 1) return;
    if (!embedState && (location.protocol === 'file:' || /[?&]porchembed=1/.test(location.search))) { useEmbed(); return; }
    loaded = true;
    STOPS.forEach(function (s, i) {
      if (s.badges) { badgeSheet(function (c) { setFit(i, c.width, c.height); upload(i, c); }); return; }
      var im = new Image(); im.decoding = 'async';
      im.onload = function () { setFit(i, im.naturalWidth, im.naturalHeight); upload(i, im); };
      im.src = src(s.img);
    });
  }
  function badgeSheet(done) {
    var c = document.createElement('canvas'); c.width = 1200; c.height = 900;
    var x = c.getContext('2d'); x.fillStyle = '#F4F1EA'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#2B2620'; x.textAlign = 'center';
    x.font = '600 58px "Cormorant Garamond", Georgia, serif'; x.fillText(BADGES.length + ' verified badges', 600, 96);
    x.font = '24px "Cascadia Code", Consolas, monospace'; x.fillText('C R E D L Y', 600, 138);
    var rows = [], per = [5, 4, 5], k = 0;
    per.forEach(function (n) { rows.push(BADGES.slice(k, k + n)); k += n; });
    if (BADGES.length > k) rows.push(BADGES.slice(k));
    var size = 170, gapY = 186, y0 = 280, pend = 0, drawn = [];
    rows.forEach(function (row, r) {
      row.forEach(function (b, j) {
        var cx = 600 + (j - (row.length - 1) / 2) * 200, cy = y0 + r * gapY;
        pend++; var im = new Image();
        im.onload = im.onerror = function () { if (im.naturalWidth) drawn.push([im, cx, cy]); if (--pend === 0) finish(); };
        im.src = src(b.img);
      });
    });
    function finish() { drawn.forEach(function (d) { x.drawImage(d[0], d[1] - size / 2, d[2] - size / 2, size, size); }); done(c); }
    if (!pend) done(c);
  }

  /* ───────── the hour ───────── */
  var PAL = {
    night: { lc: '#FFC27A', amb: [0.05, 0.06, 0.1], fog: [0.07, 0.085, 0.13], day: 0 },
    dusk: { lc: '#FFA066', amb: [0.14, 0.1, 0.18], fog: [0.16, 0.1, 0.17], day: 0 },
    day: { lc: '#FFF4E2', amb: [0.42, 0.45, 0.48], fog: [0.8, 0.84, 0.86], day: 1 }
  };
  function palOf(h) { var p = PAL[h] || PAL.night; return { lc: hex(p.lc), amb: p.amb.slice(), fog: p.fog.slice(), day: p.day }; }
  var hour = TH && TH.get ? TH.get() : 'night', goal = palOf(hour), col = palOf(hour);
  var bg = [0.04, 0.06, 0.1];
  function readBg() { var v = getComputedStyle(root).getPropertyValue('--bg-rgb').split(',').map(function (x) { return parseFloat(x) / 255; }); if (v.length === 3 && !isNaN(v[0])) bg = v; dirty = true; }

  /* ───────── the walk: round the ring ───────── */
  var W = 1, Hh = 1, dpr = 1, portrait = false;
  function resize() {
    var r = stage.getBoundingClientRect();
    dpr = Math.min(1.25, window.devicePixelRatio || 1); W = Math.max(1, r.width); Hh = Math.max(1, r.height); portrait = W / Hh < 0.9;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(Hh * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    readBg(); dirty = true;
  }
  var P0 = 0.12, P1 = 0.86, SEG = (P1 - P0) / N, HOLD = SEG * 0.22;
  function centre(k) { return P0 + SEG * (k + 0.5); }
  // each stop gets its own angle round the veil: low right, high left over the cap, close right, low left looking up, level right, wide above
  var SHOTS = [
    { off: 0.36, pitch: -0.1, fov: 0.58, dm: 1.0, roll: 0.012 },
    { off: -0.4, pitch: 0.34, fov: 0.56, dm: 1.0, roll: -0.018 },
    { off: 0.5, pitch: -0.14, fov: 0.54, dm: 0.94, roll: 0.015 },
    { off: -0.44, pitch: -0.2, fov: 0.58, dm: 1.0, roll: -0.02 },
    { off: 0.42, pitch: -0.1, fov: 0.56, dm: 1.0, roll: 0.012 },
    { off: 0.05, pitch: 0.28, fov: 0.6, dm: 1.04, roll: 0 }
  ];
  function tn(f) { return Math.tan(f / 2); }
  function fitD(fov) {
    var asp = W / Hh, w = IMG_HW * 2 * 1.04, h = IMG_HH * 2 * 1.04;
    if (portrait) return Math.max(w / (0.94 * 2 * tn(fov) * asp), h / (0.5 * 2 * tn(fov)));
    return Math.max(w / (0.62 * 2 * tn(fov) * asp), h / (0.82 * 2 * tn(fov)));
  }
  function stopCam(k) {
    var s = SHOTS[k % SHOTS.length], off = portrait ? s.off * 0.4 : s.off, pitch = portrait ? 0.5 + s.pitch * 0.25 : s.pitch;
    return { a: veilAng(k), r: RING, ty: 0, yaw: veilAng(k) + Math.PI + off, pitch: pitch, d: fitD(s.fov) * s.dm, fov: s.fov, roll: s.roll, sx: portrait ? 0 : -0.15, sy: portrait ? -0.16 : 0 };
  }
  function keys() {
    var s0 = stopCam(0);
    var K = [
      { p: 0, c: { a: 0, r: 0, ty: 0.05, yaw: Math.PI + 1.05, pitch: -0.28, d: 1.25, fov: 0.8, roll: 0.04, sx: 0, sy: 0 } },
      { p: 0.06, c: { a: 0, r: RING * 0.35, ty: 0.02, yaw: Math.PI + 0.8, pitch: -0.16, d: s0.d * 0.7, fov: 0.82, roll: 0.02, sx: 0, sy: 0 } }
    ];
    for (var k = 0; k < N; k++) { var s = stopCam(k); K.push({ p: centre(k) - HOLD, c: s }); K.push({ p: centre(k) + HOLD, c: s }); }
    var asp = W / Hh, ringW = RING * 2 + IMG_HW * 2, dOut = ringW / ((portrait ? 0.95 : 0.62) * 2 * tn(0.86) * asp) * 1.25;
    var last = veilAng(N - 1) + Math.PI;
    var out = { a: 0, r: 0, ty: -0.2, yaw: last + 0.5, pitch: 0.62, d: dOut, fov: 0.86, roll: 0, sx: portrait ? 0 : -0.1, sy: portrait ? -0.12 : 0 };
    K.push({ p: 0.93, c: out }); K.push({ p: 1, c: { a: 0, r: 0, ty: -0.2, yaw: last + 0.9, pitch: 0.7, d: dOut * 1.06, fov: 0.86, roll: 0, sx: out.sx, sy: out.sy } });
    return K;
  }
  function interp(a, b, t, arc) {
    var c = { a: a.a + wrapA(b.a - a.a) * t, r: mix(a.r, b.r, t), ty: mix(a.ty, b.ty, t), yaw: a.yaw + wrapA(b.yaw - a.yaw) * t, pitch: mix(a.pitch, b.pitch, t), d: mix(a.d, b.d, t), fov: mix(a.fov, b.fov, t), roll: mix(a.roll, b.roll, t), sx: mix(a.sx, b.sx, t), sy: mix(a.sy, b.sy, t) };
    if (arc) { var s = Math.sin(Math.PI * t); c.d *= 1 + 0.28 * s; c.pitch += 0.14 * s; c.r *= 1 - 0.25 * s; }
    return c;
  }
  var KEYS = [], active = 0, readA = 0, outA = 0, railP = 0, headA = 1, staticK = 0, bScroll = 0, allA = 0, trans = 0;
  function plan(p) {
    if (still()) { active = staticK; readA = 1; outA = 0; headA = 0; allA = 0; trans = 0; railP = (staticK + 0.5) / N; bScroll = 1; return { c: stopCam(staticK), th: veilAng(staticK) }; }
    var i = 0; while (i < KEYS.length - 2 && p >= KEYS[i + 1].p) i++;
    var a = KEYS[i], b = KEYS[i + 1], t = smoother((p - a.p) / Math.max(1e-4, b.p - a.p));
    var c = a.c === b.c ? a.c : interp(a.c, b.c, t, i > 0 && i < KEYS.length - 2);
    var best = 0, bd = 9; for (var k = 0; k < N; k++) { var dd = Math.abs(p - centre(k)); if (dd < bd) { bd = dd; best = k; } }
    active = best;
    readA = clamp(1 - (bd - HOLD) / (SEG * 0.25), 0, 1) * smooth((p - 0.1) / 0.03) * (1 - smooth((p - 0.87) / 0.03));
    outA = smooth((p - 0.895) / 0.03); headA = Math.max(1 - smooth((p - 0.05) / 0.05), outA);
    railP = clamp((p - P0) / (P1 - P0), 0, 1);
    allA = smooth((p - 0.885) / 0.045);
    // the lens turns from veil to veil; it swings in from the side as the bulb lights
    var th;
    if (p <= centre(0) - HOLD) th = veilAng(0) - 1.5 * (1 - smoother((p - 0.04) / (centre(0) - HOLD - 0.04)));
    else if (p >= centre(N - 1) + HOLD) th = veilAng(N - 1) + 0.9 * smooth((p - centre(N - 1) - HOLD) / 0.12);
    else {
      var kk = clamp(Math.floor((p - P0) / SEG - 0.5), 0, N - 2), e0 = centre(kk) + HOLD, e1 = centre(kk + 1) - HOLD;
      th = mix(veilAng(kk), veilAng(kk + 1), smoother((p - e0) / (e1 - e0)));
    }
    var on = smooth((p - 0.025) / 0.07), dip = 0;
    if (p > centre(0) + HOLD && p < centre(N - 1) - HOLD) { var k2 = clamp(Math.floor((p - P0) / SEG - 0.5), 0, N - 2), f0 = centre(k2) + HOLD, f1 = centre(k2 + 1) - HOLD; dip = Math.sin(Math.PI * clamp((p - f0) / (f1 - f0), 0, 1)); }
    bScroll = on * (1 - 0.45 * dip) * (1 - 0.82 * smooth((p - 0.95) / 0.05));
    trans = dip;
    return { c: c, th: th };
  }
  function span() { return Math.max(1, track.offsetHeight - window.innerHeight); }
  function progress() { var r = track.getBoundingClientRect(); return clamp(-r.top / span(), 0, 1); }
  function scrollToStop(k) {
    k = clamp(k, 0, N - 1);
    if (still()) { staticK = k; dirty = true; paintRead(k, false); kick(); return; }
    var top = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.round(top + centre(k) * span()), behavior: 'smooth' });
  }

  /* ───────── state, flicker, moths, pointer ───────── */
  var raf = 0, last = 0, time = 0, inView = false, dirty = true, pS = -1, glitch = 0, flick = 0, nextIdle = performance.now() + 9000, tapT = -9, lastActive = -1, lastSlide = -1;
  var lean = [0, 0], leanT = [0, 0], dragging = false, dragYaw = 0, lastDrag = 0, VP = null, eye = [0, 0, 5], lampB = [0, 0, 0], lensDir = [0, 0, 1];
  var dev = []; for (q = 0; q < N; q++) dev.push(0);
  function bump(g) { if (gentle() || still()) return; glitch = Math.max(glitch, g); }
  function flickerAt(t, amt) {
    if (gentle() || still() || amt <= 0) return 1;
    var a = Math.sin(t * 61.3) * Math.sin(t * 13.7 + 1.3), b = Math.sin(t * 97.1 + Math.sin(t * 7.0));
    return 1 - amt * ((a > 0.55 ? 0.55 : 0) + (b > 0.82 ? 0.35 : 0));
  }
  function moths(t, scatter, B) {
    for (var i = 0; i < NM; i++) {
      var ph = i * 1.7, r = 0.36 + 0.14 * Math.sin(t * 0.9 + ph) + scatter * 0.9, sp = 1.4 + i * 0.23;
      var a = t * sp + ph + Math.sin(t * 3.1 + ph) * 0.6;
      moth[i * 4] = B[0] + Math.cos(a) * r;
      moth[i * 4 + 1] = B[1] + 0.04 + Math.sin(t * 1.7 + ph * 2.0) * 0.18 + scatter * 0.4 * Math.sin(ph);
      moth[i * 4 + 2] = B[2] + Math.sin(a) * r;
    }
  }
  function rotYXZ(y, x, z) {
    var cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x), cz = Math.cos(z), sz = Math.sin(z);
    var Ry = [cy, 0, sy, 0, 1, 0, -sy, 0, cy], Rx = [1, 0, 0, 0, cx, -sx, 0, sx, cx], Rz = [cz, -sz, 0, sz, cz, 0, 0, 0, 1];
    function m(a, b) { var o = []; for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) o.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]); return o; }
    return m(m(Ry, Rx), Rz);
  }

  /* ───────── draw ───────── */
  function attrs(pr, list, stride) {
    var off = 0;
    list.forEach(function (a) { var l = gl.getAttribLocation(pr.p, a[0]); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, a[1], gl.FLOAT, false, stride * 4, off * 4); } off += a[1]; });
    return function () { list.forEach(function (a) { var l = gl.getAttribLocation(pr.p, a[0]); if (l >= 0) gl.disableVertexAttribArray(l); }); };
  }
  function geo(pr, R, B, slideI) {
    gl.uniformMatrix3fv(pr.u.uLR, false, new Float32Array(R));   // R row-major read column-major = R transposed = the inverse rotation
    gl.uniform3fv(pr.u.uB, B); gl.uniform1f(pr.u.uGl, glitch); gl.uniform1f(pr.u.uTime, time);
    if (pr.u.uSlide) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[slideI]); gl.uniform1i(pr.u.uSlide, 0); gl.uniform2fv(pr.u.uSF, fits[slideI]); }
  }
  function render(c, th, bright, slideI) {
    var asp = W / Hh, br = still() ? 0 : 1, day = col.day;
    var target = [Math.sin(c.a) * c.r, c.ty, Math.cos(c.a) * c.r];
    var yw = c.yaw + Math.sin(time * 0.19) * 0.02 * br, pt = c.pitch + Math.sin(time * 0.27) * 0.012 * br;
    eye = add(target, mul([Math.sin(yw) * Math.cos(pt), Math.sin(pt), Math.cos(yw) * Math.cos(pt)], c.d));
    var f = norm(sub(target, eye)), rg = norm(cross(f, [0, 1, 0])), u0 = cross(rg, f), up = add(mul(u0, Math.cos(c.roll)), mul(rg, Math.sin(c.roll)));
    var P = perspective(c.fov, asp, 0.05, 60); P[8] = c.sx; P[9] = c.sy;
    VP = mmul(P, lookAt(eye, target, up));
    // the lantern floats: a slow bob and sway, leaning toward the pointer
    var bob = Math.sin(time * 0.8) * 0.035 * br, tx = Math.sin(time * 0.53) * 0.016 * br + lean[1] * 0.04, tz = Math.sin(time * 0.71) * 0.012 * br;
    var R = rotYXZ(th + dragYaw + lean[0] * 0.07 + Math.sin(time * 0.37) * 0.008 * br, tx, tz), B = [0, bob, 0];
    lampB = B; lensDir = [R[2], R[5], R[8]];
    var lampM = [R[0] * LS, R[3] * LS, R[6] * LS, 0, R[1] * LS, R[4] * LS, R[7] * LS, 0, R[2] * LS, R[5] * LS, R[8] * LS, 0, B[0], B[1], B[2], 1];
    var lRt = [-R[8], 0, R[2]], lRtN = norm([-lensDir[2], 0, lensDir[0]]), lUp = norm(cross(lRtN, lensDir));
    gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // 1. the dark
    var lp = projectWith(VP, B);
    gl.useProgram(Bg.p); gl.bindBuffer(gl.ARRAY_BUFFER, qbuf);
    var o1 = attrs(Bg, [['aC', 2]], 2);
    gl.uniform3fv(Bg.u.uBg, bg); gl.uniform3fv(Bg.u.uFogC, mix3(bg, col.fog, 0.6)); gl.uniform1f(Bg.u.uTime, time); gl.uniform2f(Bg.u.uLamp, lp[0], lp[1]);
    gl.uniform1f(Bg.u.uBright, bright); gl.uniform3fv(Bg.u.uLc, col.lc); gl.uniform1f(Bg.u.uDay, day); gl.uniform1f(Bg.u.uAsp, asp);
    gl.drawArrays(gl.TRIANGLES, 0, 6); o1();
    // 2. the lantern (it writes depth, so the veils and the beam fall behind it)
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(L.p); gl.bindBuffer(gl.ARRAY_BUFFER, lbuf);
    var o2 = attrs(L, [['aP', 3], ['aN', 3], ['aK', 1], ['aU', 3]], 10);
    geo(L, R, B, slideI);
    gl.uniformMatrix4fv(L.u.uVP, false, new Float32Array(VP)); gl.uniformMatrix4fv(L.u.uM, false, new Float32Array(lampM));
    gl.uniformMatrix3fv(L.u.uR, false, new Float32Array([R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]]));
    gl.uniform3fv(L.u.uEye, eye); gl.uniform3fv(L.u.uLc, col.lc); gl.uniform3fv(L.u.uAmb, col.amb); gl.uniform1f(L.u.uBright, bright); gl.uniform1f(L.u.uAll, allA);
    gl.drawArrays(gl.TRIANGLES, 0, loCount);
    // light and mist add up at night; by day the shadows multiply into the pale air
    gl.enable(gl.BLEND); gl.depthMask(false);
    if (day > 0.5) gl.blendFunc(gl.DST_COLOR, gl.ZERO); else gl.blendFunc(gl.ONE, gl.ONE);
    // 3. the veils
    gl.useProgram(V.p); gl.bindBuffer(gl.ARRAY_BUFFER, qbuf);
    var o3 = attrs(V, [['aC', 2]], 2);
    geo(V, R, B, slideI);
    gl.uniformMatrix4fv(V.u.uVP, false, new Float32Array(VP)); gl.uniform3fv(V.u.uEye, eye); gl.uniform3fv(V.u.uLc, mul(col.lc, 1.05));
    gl.uniform1f(V.u.uBright, bright); gl.uniform1f(V.u.uAll, allA); gl.uniform1f(V.u.uDay, day); gl.uniform2f(V.u.uHalf, VEIL_HW, VEIL_HH); gl.uniform2f(V.u.uImg, IMG_HW / VEIL_HW, IMG_HH / VEIL_HH);
    var mo = []; for (var i = 0; i < NM; i++) mo.push(moth[i * 4], moth[i * 4 + 1], moth[i * 4 + 2]);
    gl.uniform3fv(V.u.uMo, new Float32Array(mo));
    gl.activeTexture(gl.TEXTURE1); gl.uniform1i(V.u.uOwn, 1);
    for (var k = 0; k < N; k++) {
      var a = veilAng(k), fl = Math.sin(time * 0.4 + k * 1.3) * 0.05 * br;
      var O = [RING * Math.sin(a), Math.sin(time * 0.5 + k * 2.1) * 0.06 * br, RING * Math.cos(a)];
      var nrm = [-Math.sin(a + fl), 0, -Math.cos(a + fl)], vRt = norm([-nrm[2], 0, nrm[0]]);
      vRt = mul(vRt, -1);   // read from the lantern's side, the way the light lays it down
      gl.bindTexture(gl.TEXTURE_2D, tex[k]);
      gl.uniform3fv(V.u.uO, O); gl.uniform3fv(V.u.uRt, vRt); gl.uniform3fv(V.u.uUp, [0, 1, 0]); gl.uniform2fv(V.u.uOF, fits[k]);
      gl.uniform1f(V.u.uDev, dev[k]); gl.uniform1f(V.u.uSeed, k * 3.7 + 1.1);
      gl.uniform1f(V.u.uFace, Math.max(0, dot(nrm, norm(sub(eye, O)))));
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    o3();
    // 4. the beam, far slices first
    if (bright > 0.02) {
      gl.useProgram(Sl.p); gl.bindBuffer(gl.ARRAY_BUFFER, qbuf);
      var o4 = attrs(Sl, [['aC', 2]], 2);
      geo(Sl, R, B, slideI);
      gl.uniformMatrix4fv(Sl.u.uVP, false, new Float32Array(VP)); gl.uniform3fv(Sl.u.uDir, lensDir); gl.uniform3fv(Sl.u.uRt, lRtN); gl.uniform3fv(Sl.u.uUp, lUp);
      gl.uniform2f(Sl.u.uK, Math.tan(Math.PI / 6), HH / R_AP); gl.uniform3fv(Sl.u.uLc, col.lc); gl.uniform1f(Sl.u.uBright, bright); gl.uniform1f(Sl.u.uDay, day);
      var aim = 1 - smooth(Math.abs(wrapA(th + dragYaw - veilAng(Math.round(wrapA(th + dragYaw) / (Math.PI / 3) + 6) % 6))) / 0.4), len = mix(RING * 1.9, RING * 1.04, aim);
      gl.uniform1f(Sl.u.uLen, len);
      var NS = 26, jit = (time * 7.3) % 1;
      for (var s = NS; s >= 1; s--) { gl.uniform1f(Sl.u.uT, (s - jit * 0.5) / NS * len); gl.drawArrays(gl.TRIANGLES, 0, 6); }
      o4();
    }
    // 5. the glass of the lantern, then light: the halo and a streak, surging as the lens swings past you
    gl.depthMask(false);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(L.p); gl.bindBuffer(gl.ARRAY_BUFFER, lbuf);
    var o5 = attrs(L, [['aP', 3], ['aN', 3], ['aK', 1], ['aU', 3]], 10);
    geo(L, R, B, slideI);
    gl.drawArrays(gl.TRIANGLES, loCount, lgCount); o5();
    gl.blendFunc(gl.ONE, gl.ONE);
    var toEye = norm(sub(eye, B)), surge = 1 + 2.6 * Math.pow(Math.max(0, dot(lensDir, toEye)), 6);
    gl.useProgram(H.p); gl.bindBuffer(gl.ARRAY_BUFFER, qbuf);
    var o6 = attrs(H, [['aC', 2]], 2);
    gl.uniformMatrix4fv(H.u.uVP, false, new Float32Array(VP)); gl.uniform3fv(H.u.uB, B); gl.uniform3fv(H.u.uCR, rg); gl.uniform3fv(H.u.uCU, u0); gl.uniform3fv(H.u.uLc, col.lc); gl.uniform1f(H.u.uBright, bright);
    gl.uniform2f(H.u.uSz, 0.55, 0.55); gl.uniform1f(H.u.uK, (day > 0.5 ? 0.4 : 0.8) * surge); gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.uniform2f(H.u.uSz, 1.9 * Math.min(1.6, surge), 0.035); gl.uniform1f(H.u.uK, (day > 0.5 ? 0.15 : 0.32) * surge); gl.drawArrays(gl.TRIANGLES, 0, 6);
    o6();
    // 6. dust in the beam, far specks, moths
    gl.useProgram(D.p);
    geo(D, R, B, slideI);
    gl.uniformMatrix4fv(D.u.uVP, false, new Float32Array(VP)); gl.uniform1f(D.u.uPx, 0.012 * Hh * dpr / (2 * tn(c.fov))); gl.uniform1f(D.u.uBright, bright); gl.uniform3fv(D.u.uLc, col.lc); gl.uniform1f(D.u.uDay, day);
    if (day > 0.5) gl.blendFunc(gl.DST_COLOR, gl.ZERO); else gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindBuffer(gl.ARRAY_BUFFER, dbuf);
    var o7 = attrs(D, [['aP', 4]], 4);
    gl.uniform1f(D.u.uMode, 0); gl.drawArrays(gl.POINTS, 0, ND);
    gl.uniform1f(D.u.uMode, 1); gl.drawArrays(gl.POINTS, ND, NF);
    o7();
    if (bright > 0.05) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(true);
      gl.uniform1f(D.u.uMode, 2); gl.bindBuffer(gl.ARRAY_BUFFER, mbuf); gl.bufferData(gl.ARRAY_BUFFER, moth, gl.DYNAMIC_DRAW);
      var o8 = attrs(D, [['aP', 4]], 4); gl.drawArrays(gl.POINTS, 0, NM); o8();
    }
    gl.disable(gl.BLEND); gl.depthMask(true);
  }
  function projectWith(M, p) {
    var x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15];
    return [x / w, y / w, w];
  }
  function project(p) { if (!VP) return [0, 0, -1]; var q = projectWith(VP, p); return [(q[0] * 0.5 + 0.5) * W, (1 - (q[1] * 0.5 + 0.5)) * Hh, q[2]]; }

  /* ───────── the frame loop ───────── */
  function frame(now) {
    raf = 0;
    if (!inView || document.hidden) return;
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    var calm = still();
    if (!calm) time += dt;
    var kc = calm ? 1 : 1 - Math.exp(-dt * 2.5);
    for (var c3 = 0; c3 < 3; c3++) { col.lc[c3] += (goal.lc[c3] - col.lc[c3]) * kc; col.amb[c3] += (goal.amb[c3] - col.amb[c3]) * kc; col.fog[c3] += (goal.fog[c3] - col.fog[c3]) * kc; }
    col.day = goal.day;
    var pT = progress();
    if (pS < 0 || calm) pS = pT; else pS += (pT - pS) * (1 - Math.exp(-dt * 5));
    var pl = plan(pS), thE = pl.th + dragYaw;
    // the slide behind the lens is the one for the veil it faces; it changes while the beam is between veils
    var slideI = ((Math.round(thE / (Math.PI / 3)) % N) + N) % N;
    if (slideI !== lastSlide) { if (lastSlide >= 0) { bump(0.95); flick = Math.max(flick, 0.6); } lastSlide = slideI; }
    if (!calm && !gentle() && now > nextIdle) { nextIdle = now + 10000 + Math.random() * 8000; if (pS > 0.1 && pS < 0.88) { flick = 1; bump(0.35); } }
    glitch *= Math.exp(-dt * 5.5); if (glitch < 0.003) glitch = 0;
    flick *= Math.exp(-dt * 3.2); if (flick < 0.01) flick = 0;
    var scatter = Math.max(0, 1 - (now - tapT) / 1400);
    moths(time, scatter * scatter, lampB);
    lean[0] += (leanT[0] - lean[0]) * (1 - Math.exp(-dt * 3)); lean[1] += (leanT[1] - lean[1]) * (1 - Math.exp(-dt * 3));
    if (!dragging && dragYaw && now - lastDrag > 900) { dragYaw *= Math.exp(-dt * 3); if (Math.abs(dragYaw) < 0.001) dragYaw = 0; }
    var fl = flickerAt(time, Math.max(flick, trans * 0.7, scatter * 0.8, (pS > 0.02 && pS < 0.1) ? 1 - smooth((pS - 0.025) / 0.07) * 0.6 : 0));
    var bright = clamp(bScroll * fl + (pS > 0.97 ? 0.06 : 0), 0, 1.2);
    // each veil develops while the lens holds on it, and dissolves when it leaves
    for (var k = 0; k < N; k++) {
      var aimK = 1 - smooth(Math.abs(wrapA(thE - veilAng(k))) / 0.35), goalK = calm ? (k === staticK ? 1 : 0) : aimK * (bScroll > 0.3 ? 1 : bScroll / 0.3);
      dev[k] += (goalK - dev[k]) * (calm ? 1 : 1 - Math.exp(-dt * (goalK > dev[k] ? 1.6 : 3.5)));
    }
    if (active !== lastActive) { paintRead(active, lastActive >= 0); lastActive = active; }
    stage.style.setProperty('--read', readA.toFixed(3));
    stage.style.setProperty('--outro', outA.toFixed(3));
    stage.style.setProperty('--head', headA.toFixed(3));
    stage.style.setProperty('--rail', railP.toFixed(4));
    stage.classList.toggle('read-on', readA > 0.5); stage.classList.toggle('outro-on', outA > 0.5);
    if (hintEl && pS > 0.14) hintEl.classList.add('gone');
    render(pl.c, pl.th, bright, slideI); dirty = false;
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && inView) { last = 0; raf = requestAnimationFrame(frame); } }

  /* ───────── the readout, rail, outro ───────── */
  function two(n) { return ('0' + n).slice(-2); }
  function readHtml(k) {
    var s = STOPS[k], kind = s.badges ? 'credly' : s.type.replace(/ Certificate$/, '').toLowerCase();
    var head = '<div class="pl-num" aria-hidden="true"><b>' + two(k + 1) + '</b><span>/' + two(N) + '</span></div>';
    if (s.badges) {
      var iss = BADGES.map(function (b) { return /IBM/.test(b.issuer) ? 'IBM' : /Google/.test(b.name) ? 'Google' : b.issuer; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      return head + '<div class="pl-txt"><p class="pl-kick">verified · Credly</p><h3 class="pl-name">' + esc(s.name) + '</h3><p class="pl-prov">from ' + esc(iss.join(', ')) + '</p>' +
        '<p class="pl-acts"><button type="button" class="pl-btn" data-badges-open><span>Open the badge case</span><i aria-hidden="true">→</i></button></p></div>';
    }
    return head + '<div class="pl-txt"><p class="pl-kick">' + esc(kind) + (s.badge ? ' · <img class="pl-bdg" src="static/img/badge/' + esc(s.badge) + '" alt="" loading="lazy">' : '') + '</p>' +
      '<h3 class="pl-name">' + esc(s.name) + '</h3><p class="pl-prov">Issued by ' + esc(s.provider) + '</p>' +
      '<p class="pl-acts"><a class="pl-btn" href="' + esc(s.link) + '" target="_blank" rel="noopener noreferrer"><span>Verify credential</span><i aria-hidden="true">↗</i></a>' +
      '<button type="button" class="pl-ghost" data-full="' + k + '">View full size</button></p></div>';
  }
  var swapT = 0;
  function paintRead(k, animate) {
    $$('button', railEl).forEach(function (b, i) { b.setAttribute('aria-current', i === k ? 'true' : 'false'); });
    clearTimeout(swapT);
    if (!animate || still()) { readEl.innerHTML = readHtml(k); return; }
    readEl.classList.add('out');
    swapT = setTimeout(function () {
      readEl.innerHTML = readHtml(k); readEl.classList.remove('out'); readEl.classList.add('in');
      var nm = $('.pl-name', readEl); if (nm && SG && SG.decode) SG.decode(nm, { per: [12, 26], label: false });
      setTimeout(function () { readEl.classList.remove('in'); }, 700);
    }, 220);
  }
  function buildUi() {
    railEl.innerHTML = '<span class="pl-rail-track" aria-hidden="true"><i></i></span>' + STOPS.map(function (s, k) {
      return '<button type="button" data-k="' + k + '" aria-label="' + esc(s.name) + '"><span>' + esc(s.badges ? 'Badges' : s.name) + '</span><i aria-hidden="true">' + two(k + 1) + '</i></button>';
    }).join('');
    if (subEl) subEl.textContent = CERTS.length + ' certificates · ' + BADGES.length + ' verified badges · ' + issuers.length + ' issuers';
    if (outroEl) outroEl.innerHTML = '<span class="pl-o-k">the porch light stays on</span><span class="pl-o-n"><b>' + CERTS.length + '</b> certificates · <b>' + BADGES.length + '</b> badges</span>' +
      (BADGES.length ? '<button type="button" class="pl-btn" data-badges-open><span>Open the badge case</span><i aria-hidden="true">→</i></button>' : '');
  }

  /* ───────── a clean look at the certificate ───────── */
  var box = null;
  function openFull(k, from) {
    var s = STOPS[k]; if (!s || s.badges) return;
    if (!box) {
      box = document.createElement('div'); box.className = 'pl-box'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'plBoxName'); box.hidden = true;
      box.innerHTML = '<button type="button" class="pl-box-x" aria-label="Close the certificate">&times;</button><figure><img alt=""><figcaption><span class="pl-kick"></span><b id="plBoxName"></b><small></small><a class="pl-btn" target="_blank" rel="noopener noreferrer"><span>Verify credential</span><i aria-hidden="true">↗</i></a></figcaption></figure>';
      document.body.appendChild(box);
      box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('.pl-box-x')) closeFull(); });
    }
    $('img', box).src = s.img; $('img', box).alt = s.name + ' certificate';
    $('.pl-kick', box).textContent = s.type; $('b', box).textContent = s.name; $('small', box).textContent = 'Issued by ' + s.provider; $('a', box).href = s.link;
    box.hidden = false; box._from = from || document.activeElement; document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () { box.classList.add('open'); });
    setTimeout(function () { $('.pl-box-x', box).focus({ preventScroll: true }); }, 60);
    if (MEM) MEM.note('open', 'cert:' + k);
  }
  function closeFull() {
    if (!box || box.hidden) return;
    box.classList.remove('open'); document.body.style.overflow = '';
    setTimeout(function () { if (!box.classList.contains('open')) box.hidden = true; }, 320);
    if (box._from && box._from.focus) box._from.focus({ preventScroll: true });
  }
  document.addEventListener('keydown', function (e) {
    if (box && !box.hidden && e.key === 'Escape') { e.preventDefault(); closeFull(); return; }
    if (e.target.closest && e.target.closest('input, textarea, [role=tablist]')) return;
    if (document.body.style.overflow === 'hidden') return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var r = stage.getBoundingClientRect(); if (r.top > 40 || r.bottom < window.innerHeight - 40 || !inView) return;
    e.preventDefault(); scrollToStop(active + (e.key === 'ArrowRight' ? 1 : -1));
  });

  /* ───────── pointer: lean, drag, tap the glass, click the light ───────── */
  function local(e) { var r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function overLamp(x, y) { var c = project(lampB), e = project(add(lampB, [0, R_C * LS * 1.3, 0])); var rr = Math.max(26, Math.abs(c[1] - e[1]) * 1.25); return c[2] > 0 && Math.hypot(x - c[0], y - c[1]) < rr; }
  function overLight(x, y) {
    var O = veilPos(active), a = veilAng(active), rt = [Math.cos(a), 0, -Math.sin(a)];
    var pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (s) { return project(add(add(O, mul(rt, s[0] * IMG_HW)), [0, s[1] * IMG_HH, 0])); });
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    return x > Math.min.apply(0, xs) && x < Math.max.apply(0, xs) && y > Math.min.apply(0, ys) && y < Math.max.apply(0, ys);
  }
  var down = null;
  stage.addEventListener('pointermove', function (e) {
    var p = local(e);
    leanT[0] = (p[0] / W - 0.5) * 2; leanT[1] = (p[1] / Hh - 0.5) * 2;
    if (down && e.pointerType !== 'touch') {
      var dx = e.clientX - down.x;
      if (Math.abs(dx) > 6) { dragging = true; stage.classList.add('dragging'); }
      if (dragging) { dragYaw = clamp(down.yaw + dx * 0.006, -1.2, 1.2); lastDrag = performance.now(); }
    }
    var ol = overLamp(p[0], p[1]);
    stage.classList.toggle('over-lamp', ol); stage.classList.toggle('over-light', !ol && overLight(p[0], p[1]) && readA > 0.5 && !STOPS[active].badges);
  });
  stage.addEventListener('pointerleave', function () { leanT = [0, 0]; stage.classList.remove('over-lamp', 'over-light'); });
  stage.addEventListener('pointerdown', function (e) { if (e.button !== 0 || e.target.closest('a, button')) return; down = { x: e.clientX, yaw: dragYaw }; });
  window.addEventListener('pointerup', function (e) {
    if (!down) return;
    var was = dragging; down = null; dragging = false; stage.classList.remove('dragging'); lastDrag = performance.now();
    if (was || !e.target.closest || !stage.contains(e.target) || e.target.closest('a, button')) return;
    var p = local(e);
    if (overLamp(p[0], p[1])) { tapT = performance.now(); flick = 1; bump(1); kick(); return; }   // tap the glass: the bulb stutters, the moths scatter
    if (overLight(p[0], p[1]) && readA > 0.5) { if (STOPS[active].badges) openBadges(); else openFull(active); }
  });
  stage.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    var r = t.closest('.pl-rail button'); if (r) { scrollToStop(+r.dataset.k); return; }
    var f = t.closest('[data-full]'); if (f) { openFull(+f.dataset.full, f); return; }
    if (t.closest('[data-badges-open]')) { openBadges(); return; }
  });
  function openBadges() { var b = document.getElementById('badgesOpen'); if (b) b.click(); }

  /* ───────── wiring ───────── */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { es.forEach(function (en) { inView = en.isIntersecting; if (inView) { loadTextures(); resize(); kick(); } }); }, { rootMargin: '80px 0px' }).observe(stage);
    new IntersectionObserver(function (es) { if (es[0].isIntersecting) loadTextures(); }, { rootMargin: '900px 0px' }).observe(track);
  } else { inView = true; loadTextures(); }
  document.addEventListener('visibilitychange', kick);
  window.addEventListener('resize', function () { resize(); KEYS = keys(); kick(); });
  function applyStill() { track.classList.toggle('pl-still', still()); dirty = true; }
  new MutationObserver(function () { applyStill(); kick(); }).observe(root, { attributes: true, attributeFilter: ['class'] });
  if (TH && TH.on) TH.on(function (h) {
    if (h === hour) return; hour = h; goal = palOf(h); setTimeout(readBg, 60); dirty = true;
    if (!still() && !gentle()) { flick = 1; bump(0.7); }
    kick();
  });

  buildUi(); applyStill(); resize(); KEYS = keys(); paintRead(0, false); lastActive = 0;
  kick();
  window.Porch = { go: scrollToStop, stop: function () { return active; }, p: function () { return pS; }, _glitch: function () { flick = 1; bump(1); } };
})();
