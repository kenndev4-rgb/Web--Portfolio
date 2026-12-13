/* ════════════════════════════════════════════════════════════════════
   MEMORY: the page remembers you.
   Everything lives in this browser's localStorage under "lt-memory".
   Nothing is sent anywhere, and "Forget me" in the footer wipes it.

   The ladder (rare, earned, deniable):
     0  first visit: nothing at all
     1  you came back
     2  you looked closely (several case files opened, or a long stay by the water)
     3  you saw all of it: the surface lifts, and you can look under it
   window.Memory = { note, rung, earned, on, forget, state, mood }
   Debug: ?memory=reset  ·  __memory.rung(n) forces a rung for this tab
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var KEY = 'lt-memory', SECTIONS = ['hero', 'about', 'skills', 'projects', 'achievements', 'contact'];
  var listeners = [], forced = null;
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } }
  function blank() { return { v: 2, visits: 0, first: Date.now(), seen: {}, cases: {}, opened: {}, stones: 0, fourSkips: 0, hours: {}, idle: 0, dwell: { about: 0, contact: 0 }, earnedAt: 0 }; }
  var S = load(); if (!S || S.v !== 2) S = blank();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  try {
    if (/[?&]memory=reset\b/.test(location.search)) { localStorage.removeItem(KEY); S = blank(); }
    var f = sessionStorage.getItem('lt-memory-force'); if (f !== null) forced = +f;
  } catch (e) {}

  // a visit counts once per browser session
  try { if (!sessionStorage.getItem('lt-visit')) { sessionStorage.setItem('lt-visit', '1'); S.visits++; save(); } } catch (e) { S.visits = Math.max(1, S.visits); }

  function caseCount() { return Object.keys(S.cases).length; }
  function allSeen() { return SECTIONS.every(function (k) { return S.seen[k]; }); }
  function earnedNow() {
    return allSeen() && !!S.opened.register && !!S.opened.archive && caseCount() >= 3;
  }
  function rung() {
    if (forced !== null && !isNaN(forced)) return forced;
    if (S.earnedAt) return 3;
    if (caseCount() >= 3 || S.idle >= 90) return 2;
    if (S.visits >= 2) return 1;
    return 0;
  }
  function emit(what) { listeners.forEach(function (fn) { try { fn(what, rung()); } catch (e) {} }); }

  /* the meter-mood: which way the visitor leans, as a faint tint on the glass (rung 2 and up) */
  function mood() {
    var near = (S.dwell.about + S.dwell.contact) / 60;                 // reading about me, writing to me
    var deep = caseCount() + (S.opened.archive ? 2 : 0) + (S.opened.logbook ? 1 : 0);   // digging
    var again = 0; Object.keys(S.cases).forEach(function (k) { again += Math.max(0, S.cases[k] - 2); });   // reopening the same doors
    var best = Math.max(near, deep, again);
    if (best <= 0) return null;
    if (best === near && near > deep && near > again) return 'near';
    if (best === deep && deep > near && deep > again) return 'deep';
    if (best === again && again > near && again > deep) return 'again';
    return null;
  }
  var MOOD_RGB = { near: '214,168,150', deep: '126,160,170', again: '168,136,176' };
  function paintMood() {
    var r = document.documentElement, m = rung() >= 2 ? mood() : null;
    if (m) { r.style.setProperty('--mood-rgb', MOOD_RGB[m]); r.style.setProperty('--mood-a', '.07'); r.dataset.mood = m; }
    else { r.style.removeProperty('--mood-rgb'); r.style.setProperty('--mood-a', '0'); delete r.dataset.mood; }
  }

  function note(what, data) {
    var before = rung();
    if (what === 'section') S.seen[data] = 1;
    else if (what === 'case') S.cases[data] = (S.cases[data] || 0) + 1;
    else if (what === 'open') S.opened[data] = 1;
    else if (what === 'stone') { S.stones++; if (data >= 4) S.fourSkips++; }
    else if (what === 'hour') S.hours[data] = 1;
    else if (what === 'idle') S.idle = Math.max(S.idle, data);
    else if (what === 'dwell') S.dwell[data] = (S.dwell[data] || 0) + 1;
    if (!S.earnedAt && earnedNow()) { S.earnedAt = Date.now(); save(); emit('earned'); }
    save();
    if (rung() !== before) emit('rung');
    if (what !== 'dwell' || S.dwell[data] % 15 === 0) paintMood();
  }

  function forget() {
    try { localStorage.removeItem(KEY); sessionStorage.removeItem('lt-memory-force'); sessionStorage.removeItem('lt-cameback'); } catch (e) {}
    S = blank(); S.visits = 1; forced = null; save();
    paintMood(); emit('forgot');
  }

  window.Memory = {
    note: note, rung: rung, on: function (fn) { listeners.push(fn); }, forget: forget, mood: mood,
    earned: function () { return rung() >= 3; },
    state: function () { return JSON.parse(JSON.stringify(S)); },
    cases: caseCount,
    recovered: function (id) { return !!S.cases[id]; },
    repaired: function (id) { return !!S.cases[id] || !!S.opened['file:' + id]; },
    once: function (k) { try { if (sessionStorage.getItem(k)) return false; sessionStorage.setItem(k, '1'); return true; } catch (e) { return false; } }
  };
  window.__memory = {
    rung: function (n) { forced = n == null ? null : +n; try { if (forced === null) sessionStorage.removeItem('lt-memory-force'); else sessionStorage.setItem('lt-memory-force', String(forced)); } catch (e) {} paintMood(); emit('rung'); return rung(); },
    state: window.Memory.state, forget: forget
  };

  paintMood();
  // for whoever opens the console: a line from the town, nothing more
  try { console.log('%cSmall town, one store.', 'font-family:Georgia,serif;font-style:italic;font-size:13px;color:#7FB7BB'); } catch (e) {}
})();
