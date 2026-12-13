/* ════════════════════════════════════════════════════════════════════
   ROOMS: the places you open.
   · The skills data: read from the hidden ledger, with the projects that use each one
     (the spider lily in lily.js draws it).
   · The Archive: the third journal now (journals.js); this keeps the old handle working.
   · Under the surface: the page shows how it was made, for anyone who looked at everything.
   window.Rooms = { recovered, surface, seenIn, glyphs, skills, fields }
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var PROJECTS = window.PROJECTS || [], Viz = window.Viz, SG = window.Signal, MEM = window.Memory;
  var esc = Viz.esc, root = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function open(id, tab, from) { if (window.Portfolio) window.Portfolio.openModal(id, tab, from); }

  /* ───────── the skills, read from the hidden ledger in the HTML ───────── */
  var ledger = $('#skillLedger');
  var FIELDS = !ledger ? [] : $$('.lg-row', ledger).map(function (row, i) {
    return {
      i: i, key: row.dataset.cat, cat: $('h3', row).textContent, short: row.dataset.short, desc: $('.lg-cat p', row).textContent, icon: $('.sk-icon', row).innerHTML,
      pro: $$('.lg-cell.pro .chip', row).map(function (c) { return c.textContent; }),
      fam: $$('.lg-cell.fam .chip', row).map(function (c) { return c.textContent; })
    };
  });
  var SKILLS = [];
  FIELDS.forEach(function (f) {
    f.pro.forEach(function (n) { SKILLS.push({ name: n, field: f, tier: 'pro' }); });
    f.fam.forEach(function (n) { SKILLS.push({ name: n, field: f, tier: 'fam' }); });
  });

  /* "Used in": projects whose stack or languages mention a skill (first word, whole word) */
  var SC = window.SHOWCASE || {}, rank = {};
  (SC.flagship || []).forEach(function (id, i) { rank[id] = i; }); (SC.supporting || []).forEach(function (id, i) { if (rank[id] == null) rank[id] = 10 + i; });
  var ALIAS = { 'gemini api': 'gemini', 'rest apis': 'rest', 'html & css': 'html', 'celery pipelines': 'celery', 'unity & c#': 'unity', 'arduino c++': 'arduino', 'celery & redis': 'celery', 'tailwind css': 'tailwind', 'cloudflare tunnel': 'cloudflare' };
  var bag = PROJECTS.map(function (p) {
    var words = [];
    Object.keys(p.stack || {}).forEach(function (k) { (p.stack[k] || []).forEach(function (t) { words.push(String(t).toLowerCase()); }); });
    (p.langs || []).forEach(function (l) { words.push(String(l[0]).toLowerCase()); });
    return { p: p, text: ' ' + words.join(' | ').replace(/[^a-z0-9#+.]+/g, ' ') + ' ' };
  });
  function seenIn(skills, max) {
    var hit = {};
    (Array.isArray(skills) ? skills : [skills]).forEach(function (sk) {
      var key = ALIAS[sk.toLowerCase()] || sk.toLowerCase().split(/[\s&/]+/)[0].replace(/[^a-z0-9#+.]/g, '');
      if (!key) return;
      bag.forEach(function (b) { if (b.text.indexOf(' ' + key + ' ') >= 0) hit[b.p.id] = b.p; });
    });
    var list = Object.keys(hit).map(function (id) { return hit[id]; })
      .sort(function (a, b) { return (rank[a.id] != null ? rank[a.id] : 99) - (rank[b.id] != null ? rank[b.id] : 99); });
    return max ? list.slice(0, max) : list;
  }
  SKILLS.forEach(function (s, i) { s.i = i; s.used = seenIn(s.name); });
  var byName = {}; SKILLS.forEach(function (s) { byName[s.name] = s; });

  function glyphs(list, max) {
    return list.slice(0, max).map(function (p) { return '<button type="button" data-pid="' + esc(p.id) + '" title="' + esc(p.title) + '">' + esc(p.glyph) + '</button>'; }).join('') + (list.length > max ? '<i>+' + (list.length - max) + '</i>' : '');
  }

  /* ═════════ THE ARCHIVE: now the third journal (journals.js) ═════════ */
  var spot = {}; (SC.flagship || []).concat(SC.supporting || []).forEach(function (id) { spot[id] = 1; });
  var recovered = {
    count: PROJECTS.filter(function (p) { return !spot[p.id]; }).length,
    open: function () { if (window.Journals) window.Journals.openBook('archive'); },
    close: function () { if (window.Journals) window.Journals.close(); },
    isOpen: function () { return !!(window.Journals && window.Journals.reading()); }
  };

  /* ═════════ UNDER THE SURFACE ═════════ */
  var surface = (function () {
    var btn = $('#surfaceBtn'); if (!btn) return null;
    var on = false, note = null;
    function paint() { btn.hidden = !MEM.earned(); }
    function tags(show) {
      $$('[data-tech]').forEach(function (el) {
        var t = $('.tech-tag', el);
        if (show && !t) { t = document.createElement('span'); t.className = 'tech-tag'; t.setAttribute('aria-hidden', 'true'); t.textContent = el.dataset.tech; el.appendChild(t); }
        if (!show && t) t.remove();
      });
    }
    function set(v) {
      on = v; root.classList.toggle('surface', v); btn.setAttribute('aria-pressed', v ? 'true' : 'false');
      $('span', btn).textContent = v ? 'Back to the surface' : 'Look under the surface';
      tags(v);
      if (window.__scenes && window.__scenes.lake) window.__scenes.lake.setGrid(v);
      note = note || $('#surfaceNote');
      if (v) {
        note.hidden = false;
        SG.line($('.sn-text', note), { u: 0 }).type('This page was built by hand: no frameworks, no templates. Every effect you saw is a few lines of JavaScript, and each one is labelled here. Thank you for looking this closely. — Kenneth', { speed: 1 / 70, slur: false });
      } else if (note) note.hidden = true;
    }
    btn.addEventListener('click', function () { set(!on); });
    var x = $('#surfaceNote .fw-x'); if (x) x.addEventListener('click', function () { set(false); });
    MEM.on(function () { paint(); });
    paint();
    return { set: set, paint: paint };
  })();

  window.Rooms = { recovered: recovered, surface: surface, seenIn: seenIn, glyphs: glyphs, skills: SKILLS, fields: FIELDS };
})();
