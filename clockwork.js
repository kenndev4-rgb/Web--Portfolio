/* ════════════════════════════════════════════════════════════════════
   clockwork.js: the clocks (original artwork, built in SVG and Canvas)

   window.Clockwork = { heroDial, skillsClock, chains, pocketWatch }

   heroDial(stage, opts)    the landing IS the clock: a giant spiked dial with
                            gears behind gothic tracery and flintlock hands (a
                            musket for minutes, a pistol for hours) showing the
                            visitor's local time. Numerals I–VI travel to the
                            chapters; VII–XII are bullets that cast powers.
                            Drag a hand to turn time; long-press to stop it.
   skillsClock(box, ...)    the Skills clock keeps real time; while the second
                            hand rests on a numeral, that numeral's card shows.
                            zayin() stops time, dalet() goes back, aleph() ahead.
   chains(back, front, ...) iron chains revolving around a clock (two canvases:
                            the far side behind it, the near side in front).
   pocketWatch(...)         the About watch hangs on a chain: swing it, and
                            click the lid to find it keeping your time.

   Everything reads theme tokens (CSS classes in SVG, Theme.palette() in
   canvas) and Shadows.timeScale() (0 while time is stopped).
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  function ts() { return window.Shadows ? Shadows.timeScale() : 1; }
  function snd() { return window.Theme && Theme.sound; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function angDiff(a, b) { var d = ((b - a) % 360 + 540) % 360 - 180; return d; }   // shortest signed a→b, degrees
  function f2(n) { return +n.toFixed(2); }
  function svg(cls, inner) { return '<svg class="ck-layer ' + cls + '" viewBox="-300 -300 600 600" aria-hidden="true">' + inner + '</svg>'; }
  function now() { var d = new Date(); return { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds(), ms: d.getMilliseconds() }; }
  function liveAngles(t) {
    var tick = t.ms < 160 ? easeOut(t.ms / 160) - 1 : 0;   // the second hand steps, with a little settle
    return { s: (t.s + 1 + tick) * 6, m: (t.m + t.s / 60) * 6, h: ((t.h % 12) + t.m / 60) * 30 };
  }

  function isInv() { return document.documentElement.getAttribute('data-theme') === 'light'; }
  /* a four-point star (Inverse: the hands end in stars) */
  function starD(r) { var q = f2(r * 0.24); return 'M0 ' + f2(-r) + 'L' + q + ' ' + (-q) + 'L' + f2(r) + ' 0L' + q + ' ' + q + 'L0 ' + f2(r) + 'L' + (-q) + ' ' + q + 'L' + f2(-r) + ' 0L' + (-q) + ' ' + (-q) + 'Z'; }
  /* the sword (Inverse's minute hand): a long straight blade, cross guard, wrapped grip and pommel;
     same length and pivot as the musket, drawn pointing up */
  function sword() {
    var wrap = ''; for (var y = -26; y <= 0; y += 5) wrap += '<path class="sw-wrap" d="M-3.8 ' + y + 'L3.8 ' + (y - 3) + '"/>';
    return '<g class="inv-only sword"><path class="gun-hit" d="M0 40 L0 -214"/>' +
      '<path class="sw-blade" d="M-5 -34L-4 -192L0 -216L4 -192L5 -34Z"/><path class="sw-edge" d="M4 -192L0 -216L-4 -192"/><path class="sw-fuller" d="M0 -46L0 -182"/>' +
      '<path class="sw-guard" d="M-27 -29Q-14 -41 0 -36Q14 -41 27 -29Q15 -33 0 -30Q-15 -33 -27 -29Z"/>' +
      '<circle class="sw-gem" cx="-27" cy="-29" r="2.8"/><circle class="sw-gem" cx="27" cy="-29" r="2.8"/><circle class="sw-gem big" cy="-35" r="3.8"/>' +
      '<rect class="sw-grip" x="-3.8" y="-30" width="7.6" height="33" rx="2.6"/>' + wrap +
      '<circle class="sw-pommel" cy="8" r="6.4"/><path class="sw-star" transform="translate(0 8)" d="' + starD(4.4) + '"/>' +
      '<path class="sw-tipstar" transform="translate(0 -218)" d="' + starD(6.5) + '"/></g>';
  }
  var ZODIAC = [['\u2648', 'Aries', '21 Mar – 19 Apr', 3, 21], ['\u2649', 'Taurus', '20 Apr – 20 May', 4, 20], ['\u264A', 'Gemini', '21 May – 20 Jun', 5, 21], ['\u264B', 'Cancer', '21 Jun – 22 Jul', 6, 21],
    ['\u264C', 'Leo', '23 Jul – 22 Aug', 7, 23], ['\u264D', 'Virgo', '23 Aug – 22 Sep', 8, 23], ['\u264E', 'Libra', '23 Sep – 22 Oct', 9, 23], ['\u264F', 'Scorpio', '23 Oct – 21 Nov', 10, 23],
    ['\u2650', 'Sagittarius', '22 Nov – 21 Dec', 11, 22], ['\u2651', 'Capricorn', '22 Dec – 19 Jan', 12, 22], ['\u2652', 'Aquarius', '20 Jan – 18 Feb', 1, 20], ['\u2653', 'Pisces', '19 Feb – 20 Mar', 2, 19]];
  function signNow(d) {
    d = d || new Date(); var m = d.getMonth() + 1, day = d.getDate(), best = 9;   // Capricorn spans the new year
    ZODIAC.forEach(function (z, i) { if (m === z[3] && day >= z[4]) best = i; else if (m === (z[3] % 12) + 1 && day < ZODIAC[(i + 1) % 12][4]) best = i; });
    return best;
  }

  /* ── the guns: drawn pointing up (-y), pivot at the origin ── */
  function musket() {
    return '<path class="gun-hit" d="M0 40 L0 -210"/>' +
      '<path class="gun-wood" d="M-7 -128 L7 -128 L7 -26 L-7 -26 Z"/>' +
      '<path class="gun-steel" d="M-4.6 -26 L-3.4 -204 L3.4 -204 L4.6 -26 Z"/>' +
      '<rect class="gun-gold" x="-5.6" y="-210" width="11.2" height="7" rx="1.2"/>' +
      '<path class="gun-steel" d="M-1.6 -210 L0 -216 L1.6 -210 Z"/>' +
      '<rect class="gun-gold" x="-7.4" y="-156" width="14.8" height="4.4" rx="1"/>' +
      '<rect class="gun-gold" x="-7.4" y="-98" width="14.8" height="4.4" rx="1"/>' +
      '<path class="gun-body" d="M4 -36 L17 -32 L17 -12 L4 -8 Z"/>' +
      '<path class="gun-steel" d="M13 -30 C 23 -40, 27 -28, 20 -23 L 17 -26 C 21 -29, 19 -33, 14 -28 Z"/>' +
      '<path class="gun-wood" d="M-7 -26 L7 -26 L10 14 C 12 36, 6 54, -2 60 L -13 56 C -10 38, -9 16, -7 -26 Z"/>' +
      '<path d="M2 -4 C 13 -2, 13 12, 2 14" fill="none" class="gun-gold-stroke" style="stroke:var(--pink-400)" stroke-width="2"/>' +
      '<rect class="gun-gold" x="-14" y="54" width="12" height="5" rx="2" transform="rotate(-18 -8 56)"/>';
  }
  function pistol() {
    return '<path class="gun-hit" d="M0 34 L0 -136"/>' +
      '<path class="gun-steel" d="M-5.4 -20 L-4.4 -126 L4.4 -126 L5.4 -20 Z"/>' +
      '<rect class="gun-gold" x="-6.6" y="-133" width="13.2" height="8" rx="1.4"/>' +
      '<rect class="gun-gold" x="-7" y="-84" width="14" height="4" rx="1"/>' +
      '<path class="gun-body" d="M4 -30 L16 -26 L16 -8 L4 -4 Z"/>' +
      '<path class="gun-steel" d="M12 -24 C 22 -33, 26 -22, 19 -17 L 16 -20 C 20 -23, 18 -27, 13 -22 Z"/>' +
      '<path class="gun-wood" d="M-6.5 -22 L6.5 -22 L8 6 C 10 22, 2 38, -10 45 C -19 41, -15 27, -10 10 Z"/>' +
      '<circle class="gun-gold" cx="-12" cy="44" r="5"/>' +
      '<path d="M2 -2 C 12 0, 12 13, 2 15" fill="none" style="stroke:var(--pink-400)" stroke-width="2"/>';
  }

  /* ═════════════════════ HERO DIAL: the landing is the clock ═════════════════════
     viewBox -600 -600 1200 1200 (the stage is D × D, D = min(112svh, 112vw)).
     Numerals I–VI (right half) are chapters: hover swings the hour hand to it,
     click travels there. Numerals VII–XII (left half) are bullets: click fires the
     musket at the numeral and casts its power (opts.onPower). */
  var POWERS = { 7: ['Stop', 'freeze time for a moment'], 8: ['Echo', 'shadows of your cursor follow it'], 9: ['Age', 'the page grows old for a while'],
    10: ['Slow', 'everything moves at a third of its speed'], 11: ['Accelerate', 'everything races ahead'], 0: ['Return', 'back to the beginning; the hour strikes again'] };
  var CHAPTERS = { 1: ['Home', 'hero'], 2: ['About', 'about'], 3: ['Skills', 'skills'], 4: ['Projects', 'projects'], 5: ['Credentials', 'achievements'], 6: ['Contact', 'contact'] };
  /* the clock case: a dark aura, an iron case with a beaded edge, crimson enamel and a gold hairline
     (no spikes). R is the case radius; ids keeps gradient ids unique per clock. */
  function caseRing(R, ids, orn) {
    function P(a, r) { var t = a * Math.PI / 180; return { x: f2(Math.sin(t) * r), y: f2(-Math.cos(t) * r) }; }
    var k = R / 574, beads = '', n = Math.round(96 * Math.max(0.75, k)), br = 562 * k, ornA = orn ? [45, 135, 225, 315] : [];
    for (var i = 0; i < n; i++) {
      var a = i * 360 / n; if (ornA.some(function (o) { return Math.abs(angDiff(a, o)) < 7; })) continue;
      var q = P(a, br); beads += '<circle class="dl-bead" cx="' + q.x + '" cy="' + q.y + '" r="' + f2(4.4 * Math.max(0.6, k)) + '"/>';
    }
    var orns = ornA.map(function (a) {
      return '<g class="dl-case-orn" transform="rotate(' + a + ') translate(0 ' + f2(-br) + ')"><path d="M-17 0 L0 -9.5 L17 0 L0 9.5Z"/>' +
        '<circle cx="-5" cy="0" r="3.2"/><circle cx="5" cy="0" r="3.2"/><circle cx="0" cy="-5" r="3.2"/><circle cx="0" cy="5" r="3.2"/></g>';
    }).join('');
    return '<defs><radialGradient id="' + ids + 'Aura" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="scale(' + f2(R * 1.26) + ')">' +
      '<stop offset=".7" class="au-a"/><stop offset=".84" class="au-b"/><stop offset="1" class="au-c"/></radialGradient>' +
      '<linearGradient id="' + ids + 'Case" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="cs-a"/><stop offset=".5" class="cs-b"/><stop offset="1" class="cs-c"/></linearGradient></defs>' +
      '<circle class="dl-aura" r="' + f2(R * 1.26) + '" fill="url(#' + ids + 'Aura)"/>' +
      '<circle class="dl-case" r="' + R + '" fill="url(#' + ids + 'Case)"/>' + beads + orns +
      '<circle class="dl-enamel" r="' + f2(549 * k) + '" stroke-width="' + f2(12 * k) + '"/>' +
      '<circle class="ck-rim gold" r="' + f2(541 * k) + '" stroke-width="' + f2(Math.max(1.4, 2 * k)) + '" pathLength="1"/>';
  }
  /* the "at a glance" ribbon: a swallow-tailed band curving under the centre plate */
  function ribbon(items) {
    if (!items || !items.length) return '';
    function P(a, r) { var t = a * Math.PI / 180; return f2(Math.sin(t) * r) + ' ' + f2(-Math.cos(t) * r); }
    var a0 = 122, a1 = 238, ro = 398, ri = 362, rm = 380;
    var body = 'M' + P(a0 - 5, ro) + ' A' + ro + ' ' + ro + ' 0 0 1 ' + P(a1 + 5, ro) + ' L' + P(a1 + 1, rm) + ' L' + P(a1 + 5, ri) +
      ' A' + ri + ' ' + ri + ' 0 0 0 ' + P(a0 - 5, ri) + ' L' + P(a0 - 1, rm) + 'Z';
    var txt = items.map(function (it, i) {
      return (i ? '<tspan class="dl-stat-sep"> \u2726 </tspan>' : '') + '<tspan class="dl-stat-n" data-to="' + it[0] + '">' + (reduce ? it[0] : 0) + '</tspan><tspan class="dl-stat-l"> ' + esc(String(it[1]).toUpperCase()) + '</tspan>';
    }).join('');
    return '<g class="dl-ribbon"><defs><linearGradient id="dlRibbonG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="rb-a"/><stop offset="1" class="rb-b"/></linearGradient></defs>' +
      '<path class="rb-body" d="' + body + '"/><path class="rb-edge" d="M' + P(a0 - 3, ro - 4) + ' A' + (ro - 4) + ' ' + (ro - 4) + ' 0 0 1 ' + P(a1 + 3, ro - 4) + '"/>' +
      '<path class="rb-edge" d="M' + P(a0 - 3, ri + 4) + ' A' + (ri + 4) + ' ' + (ri + 4) + ' 0 0 1 ' + P(a1 + 3, ri + 4) + '"/>' +
      '<path id="dlRibbonPath" fill="none" d="M' + P(a1, rm) + ' A' + rm + ' ' + rm + ' 0 0 0 ' + P(a0, rm) + '"/>' +
      '<text class="rb-text" font-size="15" dominant-baseline="central"><textPath href="#dlRibbonPath" startOffset="50%" text-anchor="middle">' + txt + '</textPath></text></g>';
  }
  function heroDial(stage, opts) {
    opts = opts || {};
    var tipEl = opts.tip, hero = opts.hero || stage.parentElement;
    function lay(cls, inner) { return '<svg class="dl-layer ' + cls + '" viewBox="-600 -600 1200 1200" aria-hidden="true">' + inner + '</svg>'; }
    // back: two crowns of gothic spikes, finials, a heavy rim
    // back: a dark aura and the iron case (no spikes), then the plate and the heavy rim
    var h24 = '';   // Inverse: a ring of twenty-four Arabic numerals on the case
    for (var hh = 1; hh <= 24; hh++) { var ha = hh * 15 * Math.PI / 180; h24 += '<text x="' + f2(Math.sin(ha) * 561) + '" y="' + f2(-Math.cos(ha) * 561) + '" text-anchor="middle" dominant-baseline="central" font-size="15">' + hh + '</text>'; }
    var back = caseRing(574, 'dl', true) + '<g class="dl-h24 inv-only">' + h24 + '</g>' + '<circle class="ck-plate" r="536"/><circle class="ck-rim" r="536" stroke-width="10" pathLength="1"/>';
    // gears behind an openwork band of tracery
    var gears = '<circle class="ck-plate inner" r="430"/>' +
      '<g id="dlG1"><use href="#kcGearPath" class="ck-gear" transform="scale(5.4)"/></g>' +
      '<g id="dlG2"><use href="#kcGearPath" class="ck-gear g2" transform="scale(3.1)"/></g>' +
      '<g id="dlG3"><use href="#kcGearPath" class="ck-gear g3" transform="scale(1.9)"/></g>' +
      '<g id="dlG4"><use href="#kcGearPath" class="ck-gear g2" transform="scale(2.4)"/></g>';
    var ticks = '';
    for (var i = 0; i < 60; i++) {
      var big = i % 5 === 0, a = i * 6 * Math.PI / 180, r1 = 528, r2 = big ? 498 : 512;
      ticks += '<line class="ck-tick' + (big ? ' big' : '') + '" x1="' + f2(Math.sin(a) * r1) + '" y1="' + f2(-Math.cos(a) * r1) + '" x2="' + f2(Math.sin(a) * r2) + '" y2="' + f2(-Math.cos(a) * r2) + '" stroke-width="' + (big ? 6 : 2.4) + '"/>';
    }
    var tracery = '';
    for (var w = 0; w < 24; w++) {   // pointed gothic windows around the band
      var wa = w * 15;
      tracery += '<path class="dl-window" transform="rotate(' + wa + ')" d="M-14 -372 L-14 -402 Q-14 -420 0 -428 Q14 -420 14 -402 L14 -372 Z"/>';
    }
    var band = '<path class="ck-plate" fill-rule="evenodd" d="M0 -536A536 536 0 1 1 0 536A536 536 0 1 1 0 -536ZM0 -440A440 440 0 1 0 0 440A440 440 0 1 0 0 -440Z"/>' +
      '<circle class="ck-rim" r="530" stroke-width="5" pathLength="1"/><circle class="ck-rim thin" r="488" stroke-width="2" pathLength="1"/>' +
      '<circle class="ck-rim gold" r="446" stroke-width="2.4" pathLength="1"/><circle class="ck-rim" r="440" stroke-width="5" pathLength="1"/>' +
      '<circle class="ck-rim thin" r="366" stroke-width="2" pathLength="1"/>' + tracery + ticks + astral() + ribbon(opts.legend);
    // Inverse: an offset astral dial peeks out from behind the plate (upper left, where the power numerals carry no labels), its zodiac band blending ice → sky → azure
    function astral() {
      var glyphs = '', tk = '';
      ZODIAC.forEach(function (z, i) { var a = i * 30 * Math.PI / 180; glyphs += '<g class="as-sign" data-i="' + i + '"><circle class="as-hit" cx="' + f2(Math.sin(a) * 212) + '" cy="' + f2(-Math.cos(a) * 212) + '" r="17"/><text x="' + f2(Math.sin(a) * 212) + '" y="' + f2(-Math.cos(a) * 212) + '" text-anchor="middle" dominant-baseline="central" font-size="24">' + z[0] + '\uFE0E</text></g>'; });
      for (var q = 0; q < 72; q++) { var qa = q * 5 * Math.PI / 180, big = q % 6 === 0; tk += '<line x1="' + f2(Math.sin(qa) * 190) + '" y1="' + f2(-Math.cos(qa) * 190) + '" x2="' + f2(Math.sin(qa) * (big ? 172 : 182)) + '" y2="' + f2(-Math.cos(qa) * (big ? 172 : 182)) + '"/>'; }
      return '<g class="dl-astral inv-only" transform="translate(-172 -140)"><circle class="as-disc" r="236"/><g class="as-rot"><circle class="as-band" r="212" stroke-width="40"/>' +
        '<circle class="as-rim" r="234"/><circle class="as-rim" r="191"/><g class="as-ticks">' + tk + '</g>' + glyphs + '</g>' +
        '</g>';
    }
    // hands: the musket (minutes) and the pistol (hours), drawn at their small size and scaled up
    var hands = '<path class="dl-trail inv-only" d="M0 0"/>' +
      '<g class="ck-hand" id="dlHour" data-h="h" tabindex="0" role="slider" aria-label="Hour hand: drag or use the arrow keys to turn time" aria-valuemin="0" aria-valuemax="11">' + pistol() + '<path class="hand-star inv-only" transform="translate(0 -141)" d="' + starD(9) + '"/></g>' +
      '<g class="ck-hand" id="dlMin" data-h="m" tabindex="0" role="slider" aria-label="Minute hand: drag or use the arrow keys to turn time" aria-valuemin="0" aria-valuemax="59"><g class="mid-only">' + musket() + '</g>' + sword() + '</g>' +
      '<g id="dlSec"><line class="ck-second" x1="0" y1="70" x2="0" y2="-500" stroke-width="3.2"/><path class="ck-second-tip mid-only" d="M-7 -500 L0 -520 L7 -500 Z"/><circle class="ck-second-tip" cy="-455" r="9"/><circle class="ck-second-tip mid-only" cy="60" r="14"/>' +
      '<path class="hand-star inv-only" transform="translate(0 -506)" d="' + starD(15) + '"/><path class="hand-star inv-only" transform="translate(0 60)" d="' + starD(18) + '"/></g>';
    var nums = '';
    ROMAN.forEach(function (n, k) {
      var a = k * 30 * Math.PI / 180, x = f2(Math.sin(a) * 470), y = f2(-Math.cos(a) * 470), lx = x, ly = f2(-Math.cos(a) * 470 + (k <= 3 ? 46 : -46));
      var power = k === 0 || k >= 7, ch = CHAPTERS[k], pw = POWERS[k];
      var label = power ? n + ': ' + pw[0] + '. Casts a time power: ' + pw[1] + '.' : n + ': go to ' + ch[0] + '.';
      nums += '<g class="dl-num ' + (power ? 'is-power' : 'is-nav') + '" data-k="' + k + '" tabindex="0" role="button" aria-label="' + esc(label) + '">' +
        '<circle class="ck-numhit" cx="' + x + '" cy="' + y + '" r="46"/>' +
        '<text class="dl-numtext" x="' + x + '" y="' + y + '" text-anchor="middle" dominant-baseline="central" font-size="' + (n.length > 2 ? 44 : 52) + '">' + n + '</text>' +
        (power ? '<use href="#kc-bullet" class="dl-round" x="' + f2(Math.sin(a) * 416 - 13) + '" y="' + f2(-Math.cos(a) * 416 - 13) + '" width="26" height="26"/>'
               : '<text class="dl-label" x="' + lx + '" y="' + ly + '" text-anchor="middle" dominant-baseline="central" font-size="17">' + ch[0].toUpperCase() + '</text>') +
        '</g>';
    });
    var glass = '<defs><radialGradient id="dlGlare" cx="30%" cy="20%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".5" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle r="530" fill="url(#dlGlare)"/>';
    stage.innerHTML = '<div class="dl-tilt"><canvas class="dl-chains back" aria-hidden="true"></canvas>' + lay('dl-back', back) + lay('dl-gears', gears) + lay('dl-band', band) + '<div class="plate-glass" aria-hidden="true"><span class="plate-swirl inv-only"></span></div>' + lay('dl-hands', hands) + lay('dl-nums', nums) + lay('dl-glass', glass) + '<canvas class="dl-chains front" aria-hidden="true"></canvas></div>';
    // iron chains revolving around the clock: two pass behind its top and over the outer tick ring, one stays outside
    var chain = chains(stage.querySelector('.dl-chains.back'), stage.querySelector('.dl-chains.front'),
      [{ rx: 760, ry: 520, tilt: -18, speed: 1, dir: 1, link: 40, w: 8 }, { rx: 720, ry: 515, tilt: 28, speed: 0.85, dir: -1, link: 38, w: 7.5 },
       { rx: 860, ry: 610, tilt: 4, speed: 0.55, dir: 1, link: 30, w: 5 },
       { rx: 598, ry: 598, tilt: 0, speed: 0.5, dir: 1, link: 40, w: 4.2, invOnly: true, flat: true, plates: 16, varied: true },
       { rx: 628, ry: 626, tilt: 0, speed: 0.38, dir: -1, link: 40, w: 3.2, invOnly: true, flat: true, plates: 18, varied: true }],
      { span: 1680, speed: ts });

    var tilt = stage.querySelector('.dl-tilt'), hourG = stage.querySelector('#dlHour'), minG = stage.querySelector('#dlMin'), secG = stage.querySelector('#dlSec');
    var G = [stage.querySelector('#dlG1'), stage.querySelector('#dlG2'), stage.querySelector('#dlG3'), stage.querySelector('#dlG4')];
    var numGs = Array.prototype.slice.call(stage.querySelectorAll('.dl-num'));
    var trailEl = stage.querySelector('.dl-trail'), trailHist = [], swing = null;
    // the astral dial: rests with this month's sign at the top; hover a sign for its name; drag to spin it
    var asEl = stage.querySelector('.dl-astral'), asRot = asEl.querySelector('.as-rot'), asSigns = Array.prototype.slice.call(asEl.querySelectorAll('.as-sign'));
    var sign = signNow(), asRest = -sign * 30, asA = asRest, asV = 0, asDrag = null, asIdle = 0;
    asSigns[sign].classList.add('now');
    function asCentre() { var r = asEl.querySelector('.as-disc').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    function asAngle(e) { var c = asCentre(); return Math.atan2(e.clientX - c.x, -(e.clientY - c.y)) * 180 / Math.PI; }
    asEl.addEventListener('pointerdown', function (e) { if (e.button !== 0) return; e.stopPropagation(); asDrag = { a: asAngle(e) }; asV = 0; asEl.setPointerCapture(e.pointerId); asEl.classList.add('spinning'); });
    asEl.addEventListener('pointermove', function (e) { if (!asDrag) return; var a = asAngle(e), d = angDiff(asDrag.a, a); asDrag.a = a; asA += d; asV = d; });
    function asUp() { if (!asDrag) return; asDrag = null; asIdle = performance.now() + 2400; asEl.classList.remove('spinning'); }
    asEl.addEventListener('pointerup', asUp); asEl.addEventListener('pointercancel', asUp);
    asSigns.forEach(function (g) {
      g.addEventListener('mouseenter', function () {
        if (!tipEl || asDrag) return; var z = ZODIAC[+g.dataset.i], hr = hero.getBoundingClientRect(), r = g.getBoundingClientRect();
        tipEl.innerHTML = '<small>' + (+g.dataset.i === sign ? 'This month · ' : '') + 'Sign</small><b>' + z[1] + '</b><span>' + z[2] + '</span>';
        var w = tipEl.offsetWidth || 220, h = tipEl.offsetHeight || 80;
        tipEl.style.transform = 'translate(' + clamp(r.left - hr.left < hr.width / 2 ? r.right - hr.left + 18 : r.left - hr.left - w - 18, 8, hr.width - w - 8) + 'px,' + clamp(r.top - hr.top - h / 2, 70, hr.height - h - 10) + 'px)';
        tipEl.classList.add('show');
      });
      g.addEventListener('mouseleave', function () { if (tipEl) tipEl.classList.remove('show'); });
    });
    function stepAstral(dt, k, t) {
      if (!isInv()) return;
      if (!asDrag) {
        if (Math.abs(asV) > 0.02) { asA += asV; asV *= 0.95; }
        else if (t > asIdle) { var sway = Math.sin(t / 5200) * 7; asA += angDiff(asA, asRest + sway) * Math.min(1, dt * 1.5) * (k ? 1 : 0); }
      }
      asRot.setAttribute('transform', 'rotate(' + f2(asA) + ')');
    }
    var cur = { h: 0, m: 0, s: 0 }, mode = 'live', drag = null, spring = null, point = null, running = false, raf = 0, last = 0, gearA = 0, lastSecond = -1, lastHourChime = -1, introAnim = null;
    var offset = 0;   // seconds the clock runs ahead (Accelerate) or behind (Slow); it springs back afterwards
    function nowOff() { var d = new Date(Date.now() + offset * 1000); return { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds(), ms: d.getMilliseconds() }; }
    function setHands() {
      hourG.setAttribute('transform', 'rotate(' + f2(cur.h) + ') scale(2.6 2.9)');
      minG.setAttribute('transform', 'rotate(' + f2(cur.m) + ') scale(2.2 2.3)');
      if (trailEl) {   // Inverse: dragging the sword leaves a fading arc of light
        if ((drag === 'm' || swing) && isInv()) { trailHist.unshift(cur.m); if (trailHist.length > 14) trailHist.length = 14; } else if (trailHist.length) trailHist.length = Math.max(0, trailHist.length - 2);
        var tOn = trailHist.length > 2 && Math.abs(angDiff(trailHist[trailHist.length - 1], trailHist[0])) > 1.5;
        trailEl.classList.toggle('on', tOn);
        if (tOn) {
          var t0a = trailHist[trailHist.length - 1], t1a = trailHist[0], dd = angDiff(t0a, t1a), R0 = 440;
          var P0 = { x: Math.sin(t0a * Math.PI / 180) * R0, y: -Math.cos(t0a * Math.PI / 180) * R0 }, P1 = { x: Math.sin(t1a * Math.PI / 180) * R0, y: -Math.cos(t1a * Math.PI / 180) * R0 };
          trailEl.setAttribute('d', 'M' + f2(P0.x) + ' ' + f2(P0.y) + ' A' + R0 + ' ' + R0 + ' 0 0 ' + (dd > 0 ? 1 : 0) + ' ' + f2(P1.x) + ' ' + f2(P1.y));
        }
      }
      secG.setAttribute('transform', 'rotate(' + f2(cur.s) + ')');
      var mv = Math.round(((cur.m % 360) + 360) % 360 / 6) % 60, hv = Math.round(((cur.h % 360) + 360) % 360 / 30) % 12;
      minG.setAttribute('aria-valuenow', mv); hourG.setAttribute('aria-valuenow', hv);
      minG.setAttribute('aria-valuetext', mv + ' minutes'); hourG.setAttribute('aria-valuetext', (hv || 12) + " o'clock");
    }
    function setGears(a) {
      G[0].setAttribute('transform', 'translate(-150 90) rotate(' + f2(a) + ')');
      G[1].setAttribute('transform', 'translate(176 -140) rotate(' + f2(-a * 1.74 + 9) + ')');
      G[2].setAttribute('transform', 'translate(150 205) rotate(' + f2(a * 2.84) + ')');
      G[3].setAttribute('transform', 'translate(-120 -230) rotate(' + f2(-a * 2.25) + ')');
    }
    var glinted = -1;
    function frame(t) {
      raf = 0;
      var dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
      var k = ts();
      stepAstral(dt, k, t);
      if (snap) {   // the entrance: a hand snap, overshooting a little and clicking back
        var nq = clamp((performance.now() - snap.t0) / snap.dur, 0, 1), ne = easeOutBack(nq);
        cur.h = snap.from.h + (snap.to.h - snap.from.h) * ne; cur.m = snap.from.m + (snap.to.m - snap.from.m) * ne; cur.s = snap.from.s + (snap.to.s - snap.from.s) * ne; setHands();
        if (nq >= 1) snap = null;
      }
      if (swing) {   // Inverse: the sword swings to a numeral before it strikes (in real time, even while time is stopped)
        var sq = clamp((performance.now() - swing.t0) / swing.dur, 0, 1); cur.m = swing.m0 + swing.dm * easeInOut(sq); setHands();
        if (sq >= 1) { var done = swing.done; swing = null; done(); }
      }
      if (k !== 1 && k > 0) offset += dt * (k - 1);
      else if (k === 1 && offset !== 0 && mode === 'live') { offset -= offset * Math.min(1, dt * 3); if (Math.abs(offset) < 0.05) offset = 0; }
      if (k) {
        var n = nowOff(), L = liveAngles(n);
        gearA += dt * 7 * k;
        if (introAnim) {
          var p = (t - introAnim.t0) / introAnim.dur, e = easeInOut(p);
          cur.m = introAnim.m * e; cur.h = introAnim.h * e; cur.s = L.s * easeOut(p);
          if (p >= 1) { introAnim = null; mode = 'live'; }
        } else if (mode === 'live') { cur.h = L.h; cur.m = L.m; cur.s = L.s; }
        else if (mode === 'point' && point != null) { cur.h += angDiff(cur.h, point) * (reduce ? 1 : 0.16); cur.m = L.m; cur.s = L.s; }
        else if (mode === 'return') { var dh = angDiff(cur.h, L.h); cur.h += dh * 0.12; cur.m = L.m; cur.s = L.s; if (Math.abs(dh) < 0.3) mode = 'live'; }
        else if (mode === 'spring' && spring) {
          var q = clamp((t - spring.t0) / spring.dur, 0, 1), eq = easeInOut(q);
          cur.h = spring.h0 + spring.dh * eq; cur.m = spring.m0 + spring.dm * eq; cur.s = L.s;
          var tk = Math.floor(eq * spring.ticks); if (tk !== spring.lastTick) { spring.lastTick = tk; if (snd()) snd().tick(0.5); }
          if (q >= 1) { spring = null; mode = 'live'; }
        } else if (mode === 'drag' || mode === 'swing') cur.s = L.s;
        // the second hand makes each numeral glint as it passes
        var sAng = ((cur.s % 360) + 360) % 360, near = Math.round(sAng / 30) % 12;
        if (Math.abs(angDiff(sAng, near * 30)) < 2.5 && near !== glinted) { glinted = near; var g = numGs[near]; g.classList.remove('glint'); void g.getBBox(); g.classList.add('glint'); }
        if (n.s !== lastSecond) {
          lastSecond = n.s;
          if (n.m === 0 && n.s === 0 && lastHourChime !== n.h && mode === 'live' && !offset) { lastHourChime = n.h; ring(); }
        }
        setHands(); setGears(gearA);
      }
      if ((running && !reduce) || swing || snap || mode === 'intro') raf = requestAnimationFrame(frame);
    }
    function ring() { stage.classList.remove('ringing'); void stage.offsetWidth; stage.classList.add('ringing'); if (snd()) snd().bell(0); }
    function start() { running = true; chain.start(); if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
    function stop() { running = false; chain.stop(); if (raf) cancelAnimationFrame(raf); raf = 0; }
    function geom() { var r = stage.getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, k: r.width / 1200 }; }
    function angleAt(x, y) { var g = geom(); return Math.atan2(x - g.cx, -(y - g.cy)) * 180 / Math.PI; }
    function tipOf(a, r) { var g = geom(), rad = a * Math.PI / 180; return { x: g.cx + Math.sin(rad) * r * g.k, y: g.cy - Math.cos(rad) * r * g.k }; }
    function numCentre(k) { var r = numGs[k].querySelector('.ck-numhit').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }

    /* ── drag a hand ── */
    var accum = 0, stepped = 0, rewound = false, tickAcc = 0, kbTimer = null;
    function beginTurn() { if (mode !== 'drag') { mode = 'drag'; spring = null; introAnim = null; point = null; accum = 0; stepped = 0; rewound = false; tickAcc = 0; } }
    function turn(which, delta) {
      cur[which] += delta;
      if (which === 'm') cur.h += delta / 12; else cur.m += delta * 12;
      accum += which === 'm' ? delta : delta * 12;
      tickAcc += Math.abs(delta); if (tickAcc > 6) { tickAcc = 0; if (snd()) snd().tick(0.55); }
      var st = Math.floor(accum / 30);
      if (st > stepped) { stepped = st; if (opts.onStep) opts.onStep(1); }
      if (!rewound && accum < -60) { rewound = true; if (opts.onRewind) opts.onRewind(); }
      setHands();
    }
    function release() {
      var L = liveAngles(nowOff());
      spring = { t0: performance.now(), dur: reduce ? 1 : 700, h0: cur.h, m0: cur.m, dh: angDiff(cur.h, L.h), dm: angDiff(cur.m, L.m), ticks: Math.max(3, Math.round(Math.abs(angDiff(cur.m, L.m)) / 24)), lastTick: -1 };
      mode = 'spring'; start();
      if (reduce) { cur.h = L.h; cur.m = L.m; setHands(); mode = 'live'; }
    }
    [hourG, minG].forEach(function (g) {
      var which = g.dataset.h, lastA = 0;
      g.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        beginTurn(); drag = which; lastA = angleAt(e.clientX, e.clientY);
        g.classList.add('dragging'); g.setPointerCapture(e.pointerId); hideTip();
      });
      g.addEventListener('pointermove', function (e) { if (drag !== which) return; var a = angleAt(e.clientX, e.clientY), d = angDiff(lastA, a); lastA = a; turn(which, d); });
      function up() { if (drag !== which) return; drag = null; g.classList.remove('dragging'); release(); }
      g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
      g.addEventListener('keydown', function (e) {
        var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return;
        e.preventDefault(); beginTurn(); turn(which, d * (which === 'm' ? 6 : 30));
        clearTimeout(kbTimer); kbTimer = setTimeout(release, 1500);
      });
      g.addEventListener('blur', function () { if (mode === 'drag' && !drag) { clearTimeout(kbTimer); release(); } });
    });

    /* ── numerals: chapters and bullets ── */
    function showTip(k) {
      if (!tipEl) return;
      var power = k === 0 || k >= 7, n = ROMAN[k];
      tipEl.innerHTML = power ? '<small>' + n + (isInv() ? ' · Strike' : ' · Bullet') + '</small><b>' + POWERS[k][0] + '</b><span>' + cap(POWERS[k][1]) + '.</span><em>' + (isInv() ? 'Click to strike' : 'Click to fire') + '</em>'
                              : '<small>' + n + ' · Chapter</small><b>' + CHAPTERS[k][0] + '</b><em>Click to travel there</em>';
      var hr = hero.getBoundingClientRect(), c = numCentre(k), w = tipEl.offsetWidth || 230, h = tipEl.offsetHeight || 96;
      var x = c.x - hr.left, y = c.y - hr.top, left = x > hr.width / 2 ? x - w - 44 : x + 44, top = clamp(y - h / 2, 70, hr.height - h - 10);
      tipEl.style.transform = 'translate(' + clamp(left, 8, hr.width - w - 8) + 'px,' + top + 'px)';
      tipEl.classList.add('show');
      numGs.forEach(function (g, i) { g.classList.toggle('hl', i === k); });
    }
    function hideTip() { if (tipEl) tipEl.classList.remove('show'); numGs.forEach(function (g) { g.classList.remove('hl'); }); }
    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    function activate(k) {
      var power = k === 0 || k >= 7;
      if (power) {
        var muzzle = tipOf(cur.m, 495), c = numCentre(k);
        if (snd()) snd().tick(0.8);
        var go = function () { if (opts.onPower) opts.onPower(k, POWERS[k][0], c); };
        if (isInv() && window.Shadows && Shadows.slash && !reduce) {   // the sword swings to the numeral, then cuts
          mode = 'swing'; spring = null; point = null;
          swing = { t0: performance.now(), dur: 240, m0: cur.m, dm: angDiff(cur.m, k * 30), done: function () { Shadows.slash(c.x, c.y, (k * 30 + 90) * Math.PI / 180, { onImpact: go }); release(); } };
          if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
        } else if (window.Shadows) Shadows.fire(muzzle.x, muzzle.y, c.x, c.y, { onImpact: go }); else go();
      } else {
        point = k * 30; mode = 'point'; start();
        if (snd()) snd().tick(0.7);
        setTimeout(function () { if (opts.onNav) opts.onNav(CHAPTERS[k][1]); mode = 'return'; point = null; }, reduce ? 0 : 420);
      }
    }
    numGs.forEach(function (g) {
      var k = +g.dataset.k, power = k === 0 || k >= 7;
      g.addEventListener('mouseenter', function () { if (drag) return; showTip(k); if (!power && mode === 'live') { point = k * 30; mode = 'point'; start(); } if (snd()) snd().tick(0.35); });
      g.addEventListener('mouseleave', function () { hideTip(); if (mode === 'point') { mode = 'return'; point = null; } });
      g.addEventListener('focus', function () { showTip(k); });
      g.addEventListener('blur', hideTip);
      g.addEventListener('click', function (e) { e.stopPropagation(); activate(k); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); activate(k); } });
    });

    /* ── the face: click to fire, long-press to stop time ── */
    var down = null, held = false;
    if (window.Shadows) Shadows.hold(stage, { delay: 480, moveCancels: true, keys: false, onStart: function () { held = true; hideTip(); } });
    stage.addEventListener('pointerdown', function (e) { if (e.button !== 0) return; down = { x: e.clientX, y: e.clientY, t: performance.now() }; held = false; });
    stage.addEventListener('pointerup', function (e) {
      if (!down || drag) { down = null; return; }
      var moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), quick = performance.now() - down.t < 450; down = null;
      if (held || moved > 8 || !quick || (e.target.closest && e.target.closest('.dl-num, .dl-astral'))) return;
      var muzzle = tipOf(cur.m, 495);
      if (isInv() && window.Shadows && Shadows.slash) { var gg = geom(); Shadows.slash(e.clientX, e.clientY, Math.atan2(e.clientY - gg.cy, e.clientX - gg.cx) + 1.5708); }
      else if (window.Shadows) Shadows.fire(muzzle.x, muzzle.y, e.clientX, e.clientY);
    });
    if (!reduce && window.matchMedia('(hover: hover)').matches) {
      hero.addEventListener('pointermove', function (e) {
        if (drag) return;
        var r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        tilt.style.setProperty('--ry', f2(x * 7) + 'deg'); tilt.style.setProperty('--rx', f2(-y * 7) + 'deg');
      });
      hero.addEventListener('pointerleave', function () { tilt.style.setProperty('--ry', '0deg'); tilt.style.setProperty('--rx', '0deg'); });
    }

    /* ── the intro: rims draw, spikes rise, numerals light clockwise, hands spin to now ── */
    /* ── the entrance: the outlines draw themselves, the numerals light clockwise, the hands take
          shape at XII, then snap three times toward the real time, and the clock settles into the page ── */
    var snap = null;
    function easeOutBack(x) { var c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
    function intro(done) {
      function all(sel) { return Array.prototype.slice.call(stage.querySelectorAll(sel)); }
      var lines = all('.ck-rim, .dl-window, .dl-case'), ticks = all('.dl-band .ck-tick'), fills = all('.ck-plate, .dl-aura, .dl-bead, .dl-case-orn, .dl-ribbon, .dl-h24, .dl-astral'),
        late = all('.dl-chains, .plate-glass'), gearsL = stage.querySelector('.dl-gears'), handsL = stage.querySelector('.dl-hands'), T = [];
      function at(ms, fn) { T.push(setTimeout(fn, ms)); }
      lines.forEach(function (c) { if (!c.getAttribute('pathLength')) { c.setAttribute('pathLength', '1'); c.dataset.pl = '1'; } c.style.transition = 'none'; c.style.strokeDasharray = '1'; c.style.strokeDashoffset = '1'; if (c.classList.contains('dl-case')) c.style.fillOpacity = '0'; });
      ticks.concat(fills, late, numGs, [gearsL]).forEach(function (e) { e.style.transition = 'none'; e.style.opacity = '0'; });
      handsL.style.transition = 'none'; handsL.style.opacity = '0'; handsL.style.transform = 'translateZ(22px) scale(.3)';
      snap = null; introAnim = null; mode = 'intro'; cur.h = cur.m = cur.s = 0; setHands();
      stage.classList.add('introing'); start();
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        // 0.2–2.2 s: the case and rims trace themselves; the ticks sweep in clockwise
        lines.forEach(function (c, i) { c.style.transition = 'stroke-dashoffset 1.6s cubic-bezier(.45,.05,.25,1) ' + (0.2 + (i % 9) * 0.05) + 's'; c.style.strokeDashoffset = '0'; });
        ticks.forEach(function (tk, i) { tk.style.transition = 'opacity .25s ease ' + (0.4 + i * 0.026) + 's'; tk.style.opacity = ''; });
        // 1.7–2.5 s: the numerals light clockwise, one tick each
        numGs.forEach(function (g, i) { g.style.transition = 'opacity .32s ease ' + (1.7 + i * 0.07) + 's'; g.style.opacity = ''; if (!reduce) at(1700 + i * 70, function () { if (snd()) snd().tick(0.4); }); });
      }); });
      // 2.5 s: the hands take shape at XII; the face fills in beneath them
      at(2500, function () {
        handsL.style.transition = 'opacity .5s ease, transform .55s cubic-bezier(.34,1.56,.64,1)'; handsL.style.opacity = ''; handsL.style.transform = 'translateZ(22px) scale(1)';
        fills.forEach(function (e) { e.style.transition = 'opacity .8s ease'; e.style.opacity = ''; });
        lines.forEach(function (c) { if (c.classList.contains('dl-case')) { c.style.transition = 'stroke-dashoffset 0s, fill-opacity .8s ease'; c.style.fillOpacity = ''; } });
        gearsL.style.transition = 'opacity .9s ease'; gearsL.style.opacity = '';
      });
      // 3.05, 3.55, 4.05 s (each snap lasts 0.34 s): three snaps toward the real time (the minute hand takes a full turn on the way)
      [3050, 3550, 4050].forEach(function (ms, n) {
        at(ms, function () {
          var L = liveAngles(nowOff()), f = (n + 1) / 3;
          snap = { t0: performance.now(), dur: 340, from: { h: cur.h, m: cur.m, s: cur.s }, to: { h: L.h * f, m: (L.m + 360) * f, s: L.s * f } };
          stage.classList.remove('dl-snap'); void stage.offsetWidth; stage.classList.add('dl-snap');
          if (snd()) snd().tick(0.9 + n * 0.1);
          if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
        });
      });
      // 4.6 s: it settles; the bell, the chains (or arc plates), the glass and the page arrive
      at(4600, function () {
        mode = 'live'; snap = null; stage.classList.remove('introing', 'dl-snap');
        late.forEach(function (e) { e.style.transition = 'opacity .9s ease'; e.style.opacity = ''; });
        if (snd()) snd().bell(1, 0.7);
        if (done) done();
      });
      at(5600, function () {
        lines.forEach(function (c) { c.style.transition = ''; c.style.strokeDasharray = ''; c.style.strokeDashoffset = ''; c.style.fillOpacity = ''; if (c.dataset.pl) { c.removeAttribute('pathLength'); delete c.dataset.pl; } });
        ticks.concat(fills, late, numGs, [gearsL, handsL]).forEach(function (e) { e.style.transition = ''; });
        handsL.style.transform = '';
      });
    }

    var L0 = liveAngles(nowOff()); cur.h = L0.h; cur.m = L0.m; cur.s = L0.s; setHands(); setGears(0);
    if (reduce) setInterval(function () { if (mode === 'live') { var L = liveAngles(nowOff()); cur.h = L.h; cur.m = L.m; cur.s = L.s; setHands(); } }, 10000);
    if (window.Shadows) Shadows.onTime(function (stoppedNow) { if (!stoppedNow) last = 0; });
    return {
      start: start, stop: stop, intro: intro, ring: ring,
      setScroll: function (p) { stage.style.setProperty('--scroll', p); }, chains: chain,
      introStage: function () { return { mode: mode, snapping: !!snap }; },
      angles: function () { return { h: +(((cur.h % 360) + 360) % 360).toFixed(1), m: +(((cur.m % 360) + 360) % 360).toFixed(1), s: +(((cur.s % 360) + 360) % 360).toFixed(1), mode: mode, offset: +offset.toFixed(2) }; },
      tipOf: function (a, r) { return tipOf(a, r * 2.3); }, numCentre: numCentre, activate: activate, sign: function () { return { now: sign, angle: +asA.toFixed(1) }; },
      resize: function () {}
    };
  }

  /* ═════════════════════ CHAINS: iron chains revolving around a clock ═════════════════════
     Two canvases: the far side of each orbit is drawn on `back` (behind the clock, so the
     spikes hide it), the near side on `front`. Orbits are tilted ellipses in clock units;
     opts.span is how many units the canvas is wide. opts.speed() scales the motion
     (0 freezes it, negative runs it backwards). */
  function chains(back, front, orbits, opts) {
    opts = opts || {};
    var cb = back.getContext('2d'), cf = front.getContext('2d'), W = 0, H = 0, dpr = 1, raf = 0, running = false, last = 0, boostK = 1, boostUntil = 0;
    orbits.forEach(function (o) {
      var per = 2 * Math.PI * Math.sqrt((o.rx * o.rx + o.ry * o.ry) / 2);
      o.n = Math.round(per / o.link / 2) * 2; o.ph = Math.random() * 6.283; o.sw = Math.random() * 6.283;
    });
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.25); W = back.clientWidth; H = back.clientHeight;
      [back, front].forEach(function (c) { c.width = Math.max(1, W * dpr); c.height = Math.max(1, H * dpr); });
    }
    function light() { return document.documentElement.getAttribute('data-theme') === 'light'; }
    function link(c, x, y, ang, len, w, flat, s, near, glint, L) {
      c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s);
      c.lineCap = 'round';
      function shape(dy) { c.beginPath(); if (flat) c.ellipse(0, dy, len * 0.62, len * 0.3, 0, 0, 6.283); else { c.moveTo(-len * 0.6, dy); c.lineTo(len * 0.6, dy); } c.stroke(); }
      // outline, then the iron body, then (near side) a highlight along the upper edge
      c.strokeStyle = L ? (near ? '#21160F' : '#5B4A3E') : (near ? '#050304' : '#140C0E'); c.lineWidth = w; shape(0);
      c.strokeStyle = L ? (near ? '#5A4433' : '#7D6A5C') : (near ? '#3A2A2D' : '#22171A'); c.lineWidth = w * 0.55; shape(0);
      if (near) {
        c.strokeStyle = glint ? (L ? 'rgba(184,134,11,.9)' : 'rgba(242,201,76,.85)') : (L ? 'rgba(163,20,42,.6)' : 'rgba(215,38,61,.8)');
        c.lineWidth = w * 0.22;
        c.beginPath();
        if (flat) c.ellipse(0, -w * 0.12, len * 0.6, len * 0.28, 0, Math.PI * 1.1, Math.PI * 1.9); else { c.moveTo(-len * 0.5, -w * 0.25); c.lineTo(len * 0.5, -w * 0.25); }
        c.stroke();
      }
      c.restore();
    }
    function draw(dt) {
      var L = light(), u = W / (opts.span || 1200), cx = W / 2, cy = H / 2, k = (opts.speed ? opts.speed() : 1) * (document.documentElement.classList.contains('calm') ? 0.3 : 1);
      if (boostUntil && performance.now() > boostUntil) { boostUntil = 0; boostK = 1; }
      cb.setTransform(dpr, 0, 0, dpr, 0, 0); cf.setTransform(dpr, 0, 0, dpr, 0, 0);
      cb.clearRect(0, 0, W, H); cf.clearRect(0, 0, W, H);
      orbits.forEach(function (o) {
        o.ph += dt * o.speed * o.dir * k * boostK * 0.12; o.sw += dt * 0.25 * Math.abs(k);
        var tilt = (o.tilt + Math.sin(o.sw) * 2.2) * Math.PI / 180, ct = Math.cos(tilt), st = Math.sin(tilt);
        if (o.invOnly && !L) return;
        if (L) { plates(o, ct, st, u, cx, cy); return; }
        for (var i = 0; i < o.n; i++) {
          var th = i / o.n * 6.283 + o.ph, z = Math.sin(th);
          var ex = o.rx * Math.cos(th), ey = o.ry * z;
          var tx = -o.rx * Math.sin(th), ty = o.ry * Math.cos(th);
          var x = cx + (ex * ct - ey * st) * u, y = cy + (ex * st + ey * ct) * u;
          var ang = Math.atan2(tx * st + ty * ct, tx * ct - ty * st);
          var near = z >= 0, s = (1 + 0.12 * z) * u;
          var c = near ? cf : cb;
          c.globalAlpha = near ? 1 : (L ? 0.45 : 0.6);
          link(c, x, y, ang, o.link, o.w, i % 2 === 0, s, near, near && i % 11 === 3, L);
        }
      });
      cb.globalAlpha = cf.globalAlpha = 1;
    }
    // Inverse: orbiting arc plates (white, ice-glow, an azure inner line) with glints at their ends
    function plates(o, ct, st, u, cx, cy) {
      var P = o.plates || 9, steps = 8;
      for (var q = 0; q < P; q++) {
        var span = 6.283 / P * (o.varied ? 0.32 + 0.42 * (((q * 7) % 5) / 4) : 0.56);
        var th0 = q / P * 6.283 + o.ph * 0.4, z = o.flat ? 1 : Math.sin(th0 + span / 2), near = z >= 0, c = near ? cf : cb, s = (o.flat ? 1 : 1 + 0.1 * z) * u, pts = [];
        for (var i = 0; i <= steps; i++) { var th = th0 + span * i / steps, ex = o.rx * Math.cos(th), ey = o.ry * Math.sin(th); pts.push([cx + (ex * ct - ey * st) * u, cy + (ex * st + ey * ct) * u]); }
        c.globalAlpha = near ? 1 : 0.42; c.lineCap = 'round'; c.lineJoin = 'round';
        [[o.w * 2.8, 'rgba(126,196,224,.32)'], [o.w * 1.35, 'rgba(255,255,255,.96)'], [o.w * 0.34, 'rgba(47,99,200,.8)']].forEach(function (L2) {
          c.strokeStyle = L2[1]; c.lineWidth = L2[0] * s; c.beginPath(); pts.forEach(function (pt, j) { if (j) c.lineTo(pt[0], pt[1]); else c.moveTo(pt[0], pt[1]); }); c.stroke();
        });
        if (near && q % 3 === 0) {   // a glint at the leading end
          var e = pts[steps], r = o.w * 1.9 * s * (0.75 + 0.25 * Math.sin(o.sw * 6 + q));
          c.fillStyle = q % 6 === 0 ? 'rgba(108,196,238,.95)' : 'rgba(47,99,200,.95)'; c.beginPath();
          for (var m = 0; m < 8; m++) { var rr = m % 2 ? r * 0.25 : r, a = m / 8 * 6.283; c.lineTo(e[0] + Math.cos(a) * rr, e[1] + Math.sin(a) * rr); }
          c.closePath(); c.fill();
        }
      }
      c = null;
    }
    function frame(t) {
      raf = 0;
      if (last && t - last < 30) { if (running && !reduce) raf = requestAnimationFrame(frame); return; }   // about 30 fps is plenty for slow chains
      var dt = Math.min(0.08, (t - (last || t)) / 1000); last = t;
      draw(dt);
      if (running && !reduce) raf = requestAnimationFrame(frame);
    }
    size();
    window.addEventListener('resize', function () { size(); draw(0); });
    if (window.Theme && Theme.on) Theme.on(function () { draw(0); });
    return {
      start: function () { running = true; if (!raf) { last = 0; raf = requestAnimationFrame(frame); } },
      stop: function () { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
      boost: function (k, ms) { boostK = k; boostUntil = performance.now() + (ms || 700); },
      resize: function () { size(); draw(0); },
      drawn: function () { return W > 0; }
    };
  }

  /* ═════════════════════ SKILLS CLOCK: real time, twelve cards ═════════════════════
     The clock keeps the visitor's real time. While the second hand rests on numeral k
     (seconds 5k to 5k+5; XII is 0–4) card k is shown. slots[k] = { cat, short, tier }.
     zayin() stops time (toggle), dalet() goes back one card, aleph() jumps ahead one;
     go(k) sends the hands to numeral k. opts.onSlot(k, dir) fires on every change. */
  function skillsClock(box, slots, opts) {
    opts = opts || {};
    function P(a, r) { var t = a * Math.PI / 180; return f2(Math.sin(t) * r) + ' ' + f2(-Math.cos(t) * r); }
    function arc(a0, a1, r, sweep) { return 'M' + P(a0, r) + ' A' + r + ' ' + r + ' 0 0 ' + sweep + ' ' + P(a1, r); }
    function seg(a0, a1, r0, r1) { return 'M' + P(a0, r1) + ' A' + r1 + ' ' + r1 + ' 0 0 1 ' + P(a1, r1) + ' L' + P(a1, r0) + ' A' + r0 + ' ' + r0 + ' 0 0 0 ' + P(a0, r0) + 'Z'; }
    var defs = '<defs><pattern id="scHatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" class="sc-hatch-bg"/><line x1="0" y1="0" x2="0" y2="6" class="sc-hatch"/></pattern>' +
      '<radialGradient id="scCone" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="scale(236)"><stop offset=".2" class="sc-cone-a"/><stop offset="1" class="sc-cone-b"/></radialGradient></defs>';
    var back = caseRing(292, 'sc', false) + '<circle class="ck-plate" r="272"/><circle class="ck-rim" r="271" stroke-width="6"/>';
    // a stopwatch's crown (3 o'clock: Zayin, stop) and two pushers (2: Aleph, ahead; 4: Dalet, back)
    function part(b, ang, label, letter, crown) {
      var knurl = '';
      if (crown) for (var x = -18; x <= 18.1; x += 4.5) knurl += '<line class="sp-knurl" x1="' + f2(x) + '" y1="-336" x2="' + f2(x) + '" y2="-304"/>';
      var body = crown
        ? '<rect class="sp-stem" x="-9" y="-306" width="18" height="20"/><rect class="sp-cap" x="-22" y="-340" width="44" height="37" rx="6"/>' + knurl + '<rect class="sp-top" x="-22" y="-344" width="44" height="9" rx="4.5"/>'
        : '<rect class="sp-stem" x="-6.5" y="-302" width="13" height="16"/><rect class="sp-cap" x="-14" y="-326" width="28" height="26" rx="5"/><rect class="sp-top" x="-14" y="-330" width="28" height="8" rx="4"/>';
      var t = ang * Math.PI / 180, lr = crown ? 384 : 364, lx = f2(Math.sin(t) * lr), ly = f2(-Math.cos(t) * lr);
      return '<g class="sc-part' + (crown ? ' crown' : '') + '" data-b="' + b + '" role="button" tabindex="0"' + (crown ? ' aria-pressed="false"' : '') + ' aria-label="' + esc(label) + '">' +
        '<g transform="rotate(' + ang + ')"><path class="sp-hit" d="M-32 -284 L-32 -352 L32 -352 L32 -284Z"/><g class="sp-in">' + body + '</g></g>' +
        '<circle class="sp-plate" cx="' + lx + '" cy="' + ly + '" r="17"/>' +
        '<text class="sp-letter" lang="he" x="' + lx + '" y="' + ly + '" text-anchor="middle" dominant-baseline="central" font-size="30">' + letter + '</text></g>';
    }
    var chrono = '<g class="sc-chrono">' + part('aleph', 60, 'Aleph, the upper pusher: jump ahead to the next card', '\u05D0') +
      part('zayin', 90, 'Zayin, the crown: stop time to read the card', '\u05D6', true) +
      part('dalet', 120, 'Dalet, the lower pusher: go back to the previous card', '\u05D3') + '</g>';
    var gears = '<circle class="ck-plate inner" r="176"/><g id="scG1"><use href="#kcGearPath" class="ck-gear" transform="scale(2.3)"/></g><g id="scG2"><use href="#kcGearPath" class="ck-gear g2" transform="scale(1.35)"/></g><g id="scG3"><use href="#kcGearPath" class="ck-gear g3" transform="scale(.95)"/></g>';
    var band = '<path class="ck-plate" fill-rule="evenodd" d="M0 -272A272 272 0 1 1 0 272A272 272 0 1 1 0 -272ZM0 -176A176 176 0 1 0 0 176A176 176 0 1 0 0 -176Z"/>';
    var names = '', tiers = '', ticks = '', nums = '', windows = '';
    for (var c = 0; c < 6; c++) {
      var a0 = c * 60 + 15, mid = a0 + 30, a1 = a0 + 60, s = slots[c * 2 + 1] || {}, bottom = mid > 90 && mid < 270;
      names += '<path id="scName' + c + '" d="' + (bottom ? arc(a1 - 3, a0 + 3, 257, 0) : arc(a0 + 3, a1 - 3, 257, 1)) + '" fill="none"/>' +
        '<text class="sc-cat" data-c="' + c + '" font-size="12.5" dominant-baseline="central"><textPath href="#scName' + c + '" startOffset="50%" text-anchor="middle">' + esc((s.short || '').toUpperCase()) + '</textPath></text>' +
        '<path class="sc-sep" d="M' + P(a0, 246) + ' L' + P(a0, 268) + '"/>';
      tiers += '<path class="sc-tier pro" data-k="' + (c * 2 + 1) + '" d="' + seg(a0 + 0.8, mid - 0.4, 238, 246) + '"/>' +
        '<path class="sc-tier fam" data-k="' + (c * 2 + 2) + '" d="' + seg(mid + 0.4, a1 - 0.8, 238, 246) + '"/>';
    }
    for (var i = 0; i < 60; i++) {
      var big = i % 5 === 0, r2 = big ? 222 : 229;
      ticks += '<line class="ck-tick' + (big ? ' big' : '') + '" x1="' + P(i * 6, 235).replace(' ', '" y1="') + '" x2="' + P(i * 6, r2).replace(' ', '" y2="') + '" stroke-width="' + (big ? 3.4 : 1.4) + '"/>';
    }
    for (var w = 0; w < 12; w++) windows += '<path class="dl-window" transform="rotate(' + (w * 30 + 15) + ')" d="M-8 -150 L-8 -166 Q-8 -176 0 -181 Q8 -176 8 -166 L8 -150 Z"/>';
    ROMAN.forEach(function (n, j) {
      var k = j || 12, sl = slots[k] || {}, pro = sl.tier === 'pro';
      nums += '<g class="sc-num ' + (pro ? 'pro' : 'fam') + '" data-k="' + k + '" tabindex="-1" role="button" aria-label="' + esc(n + ': ' + (sl.cat || '') + ', ' + (pro ? 'Proficient' : 'Familiar') + '. Show this card.') + '">' +
        '<circle class="ck-numhit" cx="' + P(j * 30, 200).replace(' ', '" cy="') + '" r="24"/>' +
        '<text class="sc-numtext" x="' + P(j * 30, 200).replace(' ', '" y="') + '" text-anchor="middle" dominant-baseline="central" font-size="' + (n.length > 2 ? 22 : 26) + '">' + n + '</text>' +
        '<circle class="sc-pip" cx="' + P(j * 30, 170).replace(' ', '" cy="') + '" r="4.6"/></g>';
    });
    var hands = '<path class="sc-cone" d="M0 0 L' + P(-9, 236) + ' A236 236 0 0 1 ' + P(9, 236) + ' Z" fill="url(#scCone)" id="scCone"/>' +
      '<g id="scHour"><g transform="scale(.82)">' + pistol() + '<path class="hand-star inv-only" transform="translate(0 -141)" d="' + starD(8) + '"/></g></g><g id="scMin"><g transform="scale(.8)"><g class="mid-only">' + musket() + '</g>' + sword() + '</g></g>' +
      '<g class="sc-ghosts" aria-hidden="true"><line x1="0" y1="20" x2="0" y2="-214"/><line x1="0" y1="20" x2="0" y2="-214"/><line x1="0" y1="20" x2="0" y2="-214"/></g>' +
      '<g id="scSec"><line class="ck-second" x1="0" y1="30" x2="0" y2="-212" stroke-width="2"/><use href="#kc-bullet" x="-8" y="-228" width="16" height="16" class="sc-bullet mid-only"/><path class="hand-star inv-only" transform="translate(0 -220)" d="' + starD(9) + '"/><circle class="ck-second-tip" cy="24" r="7"/>' +
      '<line class="sc-sec-hit" x1="0" y1="10" x2="0" y2="-228" stroke-width="30"/></g>' +
      '<circle class="sc-hub" r="17"/><circle class="sc-hub-gem" r="6"/>';
    box.innerHTML = '<canvas class="dl-chains back" aria-hidden="true"></canvas>' +
      '<svg class="sc-svg" viewBox="-300 -300 600 600" aria-hidden="false" role="group" aria-label="Skills clock. It shows your real time; each numeral is a skill card.">' + defs +
      '<g class="sc-back" aria-hidden="true">' + back + '</g><g class="sc-gears" aria-hidden="true">' + gears + '</g><g class="sc-band" aria-hidden="true">' + band + windows + '<circle class="ck-rim thin" r="246" stroke-width="1.6"/><circle class="ck-rim gold" r="237" stroke-width="1.6"/><circle class="ck-rim" r="177" stroke-width="3"/>' + names + tiers + ticks + '</g>' +
      '<g class="sc-nums">' + nums + '</g><g class="sc-frost inv-only" aria-hidden="true"><circle r="271" fill="url(#kcFrost)" mask="url(#kcFrostMask)"/></g>' + chrono + '<g class="sc-hands" aria-hidden="true">' + hands + '</g></svg>' +
      '<canvas class="dl-chains front" aria-hidden="true"></canvas><span class="sc-ripple" aria-hidden="true"></span>';

    var svgEl = box.querySelector('.sc-svg'), hourG = box.querySelector('#scHour'), minG = box.querySelector('#scMin'), secG = box.querySelector('#scSec'), cone = box.querySelector('#scCone');
    var G = [box.querySelector('#scG1'), box.querySelector('#scG2'), box.querySelector('#scG3')];
    var numGs = {}; Array.prototype.forEach.call(box.querySelectorAll('.sc-num'), function (g) { numGs[g.dataset.k] = g; });
    var tierEls = {}; Array.prototype.forEach.call(box.querySelectorAll('.sc-tier'), function (p) { tierEls[p.dataset.k] = p; });
    var catEls = box.querySelectorAll('.sc-cat'), ghosts = box.querySelectorAll('.sc-ghosts line'), hist = [], scrub = null;
    var parts = {}; Array.prototype.forEach.call(box.querySelectorAll('.sc-part'), function (g) { parts[g.dataset.b] = g; });
    var offset = 0, effOff = 0, frozen = false, anim = null, running = false, raf = 0, last = 0, gearA = 0, cur = 0, boost = 1, boostUntil = 0, lastSec = -1;
    var ch = chains(box.querySelector('.dl-chains.back'), box.querySelector('.dl-chains.front'),
      [{ rx: 384, ry: 306, tilt: -16, speed: 1, dir: 1, link: 19, w: 3.8 }, { rx: 364, ry: 318, tilt: 24, speed: 0.8, dir: -1, link: 17, w: 3.2 }],
      { span: 900, speed: function () { return (frozen ? 0 : ts()) * (boostUntil > performance.now() ? boost : 1); } });

    function display() {
      if (anim) { var p = clamp((performance.now() - anim.t0) / anim.dur, 0, 1); return anim.from + (anim.to - anim.from) * easeInOut(p); }
      return Date.now() + offset + effOff;
    }
    function slotOf(ms) { var d = new Date(ms), s = d.getSeconds(); return Math.floor(s / 5) || 12; }
    function secFrac(ms) { var d = new Date(ms); return (d.getSeconds() + d.getMilliseconds() / 1000); }
    function setHands(ms) {
      var d = new Date(ms), t = { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds(), ms: d.getMilliseconds() };
      var A = anim || reduce ? { s: (t.s + t.ms / 1000) * 6, m: (t.m + t.s / 60) * 6, h: ((t.h % 12) + t.m / 60) * 30 } : liveAngles(t);
      if (!anim && !reduce) A.s -= 6;   // liveAngles leads by a second for the hero's tick; here the hand sits exactly on the second
      hourG.setAttribute('transform', 'rotate(' + f2(A.h) + ')'); minG.setAttribute('transform', 'rotate(' + f2(A.m) + ')');
      secG.setAttribute('transform', 'rotate(' + f2(A.s) + ')'); cone.setAttribute('transform', 'rotate(' + f2(A.s) + ')');
      hist.unshift(A.s); if (hist.length > 10) hist.length = 10;
      var trail = !!(anim || scrub) && !reduce;
      box.classList.toggle('trailing', trail);
      if (trail) Array.prototype.forEach.call(ghosts, function (g, i) { var a = hist[Math.min(hist.length - 1, (i + 1) * 3)]; g.setAttribute('transform', 'rotate(' + f2(a) + ')'); });
    }
    function setGears(a) {
      G[0].setAttribute('transform', 'translate(-62 38) rotate(' + f2(a) + ')');
      G[1].setAttribute('transform', 'translate(74 -60) rotate(' + f2(-a * 1.7 + 9) + ')');
      G[2].setAttribute('transform', 'translate(62 86) rotate(' + f2(a * 2.4) + ')');
    }
    function mark(k) {
      Object.keys(numGs).forEach(function (n) { numGs[n].classList.toggle('on', +n === k); });
      Object.keys(tierEls).forEach(function (n) { tierEls[n].classList.toggle('on', +n === k); });
      Array.prototype.forEach.call(catEls, function (t) { t.classList.toggle('on', +t.dataset.c === Math.ceil(k / 2) - 1); });
    }
    function check(dir) {
      var k = slotOf(display());
      if (k !== cur) { var prev = cur; cur = k; mark(k); if (scrub && snd()) snd().tick(0.6); if (opts.onSlot) opts.onSlot(k, dir != null ? dir : (prev ? 1 : 0)); }
    }
    function frame(t) {
      raf = 0;
      var dtr = Math.min(1, (t - (last || t)) / 1000), dt = Math.min(0.05, dtr); last = t;
      var k = frozen || scrub ? 0 : ts();
      if (!anim) {
        if (frozen || scrub) offset -= dtr * 1000;   // the crown (or your hand on the second hand) holds this clock
        else if (k !== 1) effOff += dtr * 1000 * (k - 1);   // a page-wide power bends it for a while…
        else if (effOff) { effOff -= effOff * Math.min(1, dtr * 2.5); if (Math.abs(effOff) < 60) effOff = 0; }   // …and it catches up afterwards
      }
      if (anim && performance.now() >= anim.t0 + anim.dur) { if (anim.zero) { offset = 0; effOff = 0; } else offset = anim.to - Date.now() - effOff; var dir = anim.dir; anim = null; box.classList.remove('rewinding', 'racing'); check(dir); }
      gearA += dt * 14 * k * (anim ? (anim.dir < 0 ? -6 : 6) : 1);
      var ms = display(); setHands(ms); setGears(gearA); check(anim ? anim.dir : null);
      if (opts.onTick) opts.onTick((secFrac(ms) % 5) / 5, frozen);
      var sec = new Date(ms).getSeconds(); if (sec !== lastSec && !anim && !scrub) { lastSec = sec; if (!frozen && ts() && sec % 5 === 0 && snd()) snd().tick(0.4); }
      if (running) raf = requestAnimationFrame(frame);
    }
    function sweep(to, dir, zero) {
      var from = display();
      anim = { from: from, to: to, t0: performance.now(), dur: reduce ? 1 : 620, dir: dir, zero: !!zero };
      box.classList.remove('rewinding', 'racing'); void box.offsetWidth; box.classList.add(dir < 0 ? 'rewinding' : 'racing');
      boost = dir < 0 ? -5 : 5; boostUntil = performance.now() + 700;
      if (snd()) snd().tick(0.7);
      if (!running) { if (zero) { offset = 0; effOff = 0; } else offset = to - Date.now() - effOff; anim = null; box.classList.remove('rewinding', 'racing'); check(dir); setHands(display()); }
    }
    function slotStart(ms) { var d = new Date(ms); return ms - ((d.getSeconds() % 5) * 1000 + d.getMilliseconds()); }
    // Dalet / Aleph: a card back or ahead; with time running they also rewind or fast-forward the whole page for a moment
    function dalet() { var D = display(); sweep(slotStart(D) - 5000 + 40, -1); if (!frozen && window.Shadows) Shadows.burst(-1); }
    function aleph() { var D = display(); sweep(slotStart(D) + 5000 + 40, 1); if (!frozen && window.Shadows) Shadows.burst(1); }
    function go(k) {
      var D = display(), d = new Date(D), M = D - (d.getSeconds() * 1000 + d.getMilliseconds()), idx = k % 12, best = null;
      [-60000, 0, 60000].forEach(function (o) { var c = M + o + idx * 5000 + 40; if (best == null || Math.abs(c - D) < Math.abs(best - D)) best = c; });
      if (slotOf(D) === (idx || 12)) return;
      sweep(best, best < D ? -1 : 1);
    }
    function zayin(on) {
      frozen = on == null ? !frozen : !!on;
      box.classList.toggle('frozen', frozen);
      if (parts.zayin) { parts.zayin.classList.toggle('latched', frozen); parts.zayin.setAttribute('aria-pressed', frozen ? 'true' : 'false'); }
      if (opts.onFreeze) opts.onFreeze(frozen);
      if (window.Shadows) { var cr = parts.zayin ? parts.zayin.getBoundingClientRect() : null; Shadows.pausePage(frozen, cr ? { x: cr.left + cr.width / 2, y: cr.top + cr.height / 2 } : null); }   // Zayin holds the whole page until the crown is pressed again
      var r = box.querySelector('.sc-ripple'); r.classList.remove('go'); void r.offsetWidth; r.classList.add('go');
      if (snd()) snd().tick(frozen ? 0.9 : 0.6);
      return frozen;
    }
    function unlatch() { if (parts.zayin) { parts.zayin.classList.remove('latched'); parts.zayin.setAttribute('aria-pressed', 'false'); } if (opts.onFreeze) opts.onFreeze(false); }
    function toNow() { frozen = false; box.classList.remove('frozen'); unlatch(); var D = display(), n = Date.now() + (reduce ? 0 : 620); sweep(n, n < D ? -1 : 1, true); }
    Object.keys(numGs).forEach(function (n) {
      var g = numGs[n];
      g.addEventListener('click', function () { go(+n); if (opts.onPick) opts.onPick(+n); });
    });
    function flash(g) { g.classList.remove('flash'); void g.getBBox(); g.classList.add('flash'); }
    function press(b) {
      if (opts.onPick) opts.onPick();
      if (snd()) snd().tick(0.85);
      if (b === 'zayin') zayin(); else if (b === 'dalet') dalet(); else aleph();
      if (parts[b]) flash(parts[b]);
    }
    Object.keys(parts).forEach(function (b) {
      var g = parts[b], first = null, rep = null;
      function end() { clearTimeout(first); clearInterval(rep); first = rep = null; g.classList.remove('pressed'); }
      g.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return; e.preventDefault(); e.stopPropagation();
        g.classList.add('pressed'); press(b);
        if (b !== 'zayin') first = setTimeout(function () { rep = setInterval(function () { press(b); }, 650); }, 520);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { g.addEventListener(ev, end); });
      g.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault(); e.stopPropagation(); g.classList.add('pressed'); press(b); setTimeout(function () { g.classList.remove('pressed'); }, 140);
      });
    });
    // drag the second hand to scrub through the cards
    var hit = box.querySelector('.sc-sec-hit');
    function angleAt(e) { var r = svgEl.getBoundingClientRect(); return (Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) * 180 / Math.PI + 360) % 360; }
    function scrubTo(a) {
      var D = display(), d = new Date(D), M = D - (d.getSeconds() * 1000 + d.getMilliseconds()), best = null;
      [-60000, 0, 60000].forEach(function (o) { var c = M + o + a / 6 * 1000; if (best == null || Math.abs(c - D) < Math.abs(best - D)) best = c; });
      var dir = best < D ? -1 : 1; anim = null; offset = best - Date.now() - effOff;
      setHands(display()); check(dir);
    }
    hit.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return; e.preventDefault(); e.stopPropagation();
      scrub = { id: e.pointerId }; box.classList.add('scrubbing'); hit.setPointerCapture(e.pointerId);
      if (opts.onPick) opts.onPick(); if (snd()) snd().tick(0.5);
    });
    hit.addEventListener('pointermove', function (e) { if (scrub) scrubTo(angleAt(e)); });
    function endScrub() { if (!scrub) return; scrub = null; box.classList.remove('scrubbing', 'trailing'); }
    hit.addEventListener('pointerup', endScrub); hit.addEventListener('pointercancel', endScrub);
    svgEl.setAttribute('tabindex', '0');
    svgEl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); dalet(); if (opts.onPick) opts.onPick(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); aleph(); if (opts.onPick) opts.onPick(); }
    });
    function start() { running = true; ch.start(); if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
    function stop() { running = false; ch.stop(); if (raf) cancelAnimationFrame(raf); raf = 0; }
    setHands(display()); setGears(0); check(0);
    return {
      start: start, stop: stop, dalet: dalet, aleph: aleph, go: go, zayin: zayin, toNow: toNow, press: press, scrub: scrubTo,
      reset: function () { if (frozen) return; anim = null; offset = 0; effOff = 0; scrub = null; box.classList.remove('frozen', 'rewinding', 'racing', 'scrubbing', 'trailing'); unlatch(); check(0); setHands(display()); },
      slot: function () { return cur; }, offset: function () { return Math.round(display() - Date.now() - effOff); }, frozen: function () { return frozen; },
      numCentre: function (k) { var r = numGs[k].querySelector('.ck-numhit').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; },
      running: function () { return running; }
    };
  }

  /* ═════════════════════ POCKET WATCH ═════════════════════ */
  function pocketWatch(watch, face, lid, caption) {
    var tickSvg = '', nums = '';
    for (var i = 0; i < 60; i++) { var a = i * 6 * Math.PI / 180, big = i % 5 === 0; tickSvg += '<line class="pwf-tick" x1="' + f2(Math.sin(a) * 46) + '" y1="' + f2(-Math.cos(a) * 46) + '" x2="' + f2(Math.sin(a) * (big ? 41 : 44)) + '" y2="' + f2(-Math.cos(a) * (big ? 41 : 44)) + '" stroke-width="' + (big ? 1.4 : .6) + '"/>'; }
    ROMAN.forEach(function (n, k) { var a = k * 30 * Math.PI / 180; nums += '<text class="pwf-num" x="' + f2(Math.sin(a) * 34) + '" y="' + f2(-Math.cos(a) * 34) + '" text-anchor="middle" dominant-baseline="central"' + (n.length > 2 ? ' font-size="7"' : '') + '>' + n + '</text>'; });
    face.innerHTML = '<svg viewBox="-50 -50 100 100"><use href="#kcGearPath" class="pwf-gear" transform="translate(-6 8) scale(.42)"/><use href="#kcGearPath" class="pwf-gear" id="pwGear" transform="translate(12 -10) scale(.26)"/>' + tickSvg + nums +
      '<line id="pwH" class="pwf-h" x1="0" y1="4" x2="0" y2="-20" stroke-width="2.6" stroke-linecap="round"/><line id="pwM" class="pwf-m" x1="0" y1="5" x2="0" y2="-31" stroke-width="1.6" stroke-linecap="round"/><line id="pwS" class="pwf-s" x1="0" y1="8" x2="0" y2="-36" stroke-width=".7"/><circle r="2.6" style="fill:var(--red-400)"/></svg>';
    var H = face.querySelector('#pwH'), M = face.querySelector('#pwM'), S = face.querySelector('#pwS'), G = face.querySelector('#pwGear'), open = false;
    function tickWatch() {
      if (!ts()) return;
      var L = liveAngles(now());
      H.setAttribute('transform', 'rotate(' + f2(L.h) + ')'); M.setAttribute('transform', 'rotate(' + f2(L.m) + ')'); S.setAttribute('transform', 'rotate(' + f2(Math.floor(L.s / 6) * 6) + ')');
      G.setAttribute('transform', 'translate(12 -10) rotate(' + f2(-L.s * 2) + ') scale(.26)');
    }
    tickWatch(); setInterval(tickWatch, 1000);
    function setOpen(v) {
      open = !!v; watch.classList.toggle('open', open); lid.style.transform = '';
      lid.setAttribute('aria-expanded', open); lid.setAttribute('aria-label', open ? 'Close the pocket watch' : 'Open the pocket watch');
      if (caption) caption.textContent = open ? 'Your local time · click the lid to close' : 'Swing it, or click the lid';
      if (snd()) { snd().tick(1); if (open) setTimeout(function () { snd().tick(0.6); }, 120); }
    }
    // the watch hangs on its chain: drag it to swing, it swings back and settles; click the lid to open
    var swing = watch.parentElement, th = 0, om = 0, grab = null, lastTh = 0, swRaf = 0, swLast = 0, T = 0;
    function pivot() { var r = swing.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top }; }
    function swLoop(t) {
      swRaf = 0;
      var dt = Math.min(0.033, (t - (swLast || t)) / 1000); swLast = t;
      var k = ts(); T += dt * k;
      if (!grab && k) {
        var alpha = -9.5 * Math.sin(th * Math.PI / 180) * 57.3 / 3.2 - 1.6 * om;   // a long pendulum, gently damped
        om += alpha * dt * k; th += om * dt * k;
        th += Math.sin(T * 1.3) * 0.02;   // breathing sway
      }
      swing.style.transform = 'rotate(' + f2(th) + 'deg)';
      if (!reduce) swRaf = requestAnimationFrame(swLoop);
    }
    swing.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      grab = { x: e.clientX, y: e.clientY, moved: 0, onLid: !!(e.target.closest && e.target.closest('.pw-lid')) };
      swing.setPointerCapture(e.pointerId);
    });
    swing.addEventListener('pointermove', function (e) {
      if (!grab) return;
      grab.moved = Math.max(grab.moved, Math.hypot(e.clientX - grab.x, e.clientY - grab.y));
      if (grab.moved > 6 && !reduce) {
        var p = pivot(), a = Math.atan2(e.clientX - p.x, e.clientY - p.y) * 180 / Math.PI;
        lastTh = th; th = clamp(a, -65, 65); om = (th - lastTh) * 30;
        swing.classList.add('swinging');
      }
    });
    function swUp() {
      if (!grab) return; var g = grab; grab = null; swing.classList.remove('swinging');
      if (g.moved <= 6 && g.onLid) setOpen(!open);
      else if (g.moved > 6 && snd()) snd().tick(0.6);
    }
    swing.addEventListener('pointerup', swUp); swing.addEventListener('pointercancel', swUp);
    lid.addEventListener('click', function (e) { if (e.detail === 0) setOpen(!open); });   // Enter / Space
    if (!reduce) swRaf = requestAnimationFrame(swLoop);
    return { open: function () { return open; }, setOpen: setOpen, angle: function () { return +th.toFixed(1); }, push: function (v) { om += v; } };
  }

  window.Clockwork = { heroDial: heroDial, skillsClock: skillsClock, chains: chains, pocketWatch: pocketWatch };
})();
