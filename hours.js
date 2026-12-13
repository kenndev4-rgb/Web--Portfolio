/* ════════════════════════════════════════════════════════════════════
   HOURS: the light over the lake. Day, dusk or night.
   It follows the visitor's own clock until they pick an hour by hand;
   a hand-picked hour holds for twelve hours, then the clock takes over again.
   window.Theme = { get, set, toggle, on, palette }  (the old API, kept for viz.js and script.js)
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var root = document.documentElement;
  var ORDER = ['day', 'dusk', 'night'];
  var LABEL = { day: 'Day', dusk: 'Dusk', night: 'Night' };
  var THEME_COLOR = { day: '#E6ECEC', dusk: '#1A1220', night: '#0A1019' };
  var listeners = [];
  var HOLD = 12 * 3600 * 1000;

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }

  function byClock(d) {
    d = d || new Date();
    var m = d.getHours() * 60 + d.getMinutes();
    if (m >= 360 && m < 1020) return 'day';      // 6:00 to 17:00
    if (m >= 1020 && m < 1170) return 'dusk';    // 17:00 to 19:30
    return 'night';
  }
  function chosen() {
    var raw = store('lt-hour'); if (!raw) return null;
    var p = raw.split('|'); if (ORDER.indexOf(p[0]) < 0) return null;
    if (+p[1] && Date.now() - +p[1] > HOLD) { store('lt-hour', null); return null; }
    return p[0];
  }
  function get() { return root.getAttribute('data-hour') || byClock(); }
  function isManual() { return !!chosen(); }

  function apply(h, quiet) {
    var was = root.getAttribute('data-hour');
    root.setAttribute('data-hour', h);
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', THEME_COLOR[h]);
    paintButtons();
    if (was !== h && !quiet) {
      root.classList.add('hour-shift'); clearTimeout(apply.t);
      apply.t = setTimeout(function () { root.classList.remove('hour-shift'); }, 1400);
      listeners.forEach(function (fn) { try { fn(h, was); } catch (e) {} });
    }
  }
  function set(h, manual) {
    if (ORDER.indexOf(h) < 0) return;
    if (manual) store('lt-hour', h + '|' + Date.now());
    apply(h);
  }
  function toggle() {
    var next = ORDER[(ORDER.indexOf(get()) + 1) % ORDER.length];
    set(next, true);
    return next;
  }
  function on(fn) { listeners.push(fn); }

  /* the hour buttons: an icon for each hour, and a label saying what a press does */
  function paintButtons() {
    var h = get(), next = ORDER[(ORDER.indexOf(h) + 1) % ORDER.length];
    Array.prototype.forEach.call(document.querySelectorAll('.hour-toggle'), function (b) {
      b.dataset.hour = h;
      b.setAttribute('aria-label', 'The hour is ' + LABEL[h].toLowerCase() + (isManual() ? '' : ', following your clock') + '. Switch to ' + LABEL[next].toLowerCase());
      b.title = LABEL[h] + (isManual() ? '' : ' (your clock)');
      var t = b.querySelector('.ht-label'); if (t) t.textContent = LABEL[h];
    });
  }

  /* read the active palette from CSS (canvas and WebGL code use this) */
  function palette() {
    var cs = getComputedStyle(root);
    function v(n) { return cs.getPropertyValue(n).trim(); }
    return { hour: get(), bg: v('--bg'), bg2: v('--bg-2'), ink: v('--ink'), soft: v('--ink-soft'), accent: v('--accent'), deep: v('--accent-deep'), lilac: v('--lilac'), ember: v('--ember'), lily: v('--lily'), petal: v('--petal'), line: v('--line') };
  }

  // first paint: the head script already set data-hour; settle it here
  apply(chosen() || byClock(), true);
  // follow the clock while nothing was hand-picked
  setInterval(function () { if (!chosen()) { var h = byClock(); if (h !== get()) apply(h); } }, 60000);

  document.addEventListener('DOMContentLoaded', function () {
    paintButtons();
    Array.prototype.forEach.call(document.querySelectorAll('.hour-toggle'), function (b) { b.addEventListener('click', toggle); });
  });

  window.Theme = { get: get, set: set, toggle: toggle, on: on, palette: palette, isManual: isManual, byClock: byClock, ORDER: ORDER, LABEL: LABEL };
})();
