/* ════════════════════════════════════════════════════════════════════
   SIGNAL: the page's glitch language.
   One signal level, u = 0…5, says how well this page is holding together.
   Text can arrive wrong and correct itself, stutter, come in with letters
   missing that land late, slur, shiver, cast red/cyan ghosts, be cleared by a
   select-all, by a held backspace that fights back, or by its letters coming
   apart. Pictures can show one wrong frame and snap back clean, slip, tear into
   bands, black out, steady themselves in six rough corrections, derez.
   Gentle mode (reduced motion, Read plainly, or "Reduce flashing") keeps the
   slow, readable effects and drops everything that flashes or jumps.
   window.Signal = { u, set, line, decode, wrong, slip, tear, chroma, blackout,
                     stabilize, derez, buffer, hiccups, flick, scribble, choke, gentle, on, every }
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // glitched letters are mostly Unicode Block Elements, mixed with a few other marks
  var BLOCKS = '▀▁▂▃▄▅▆▇█▉▊▋▌▍▎▏▐░▒▓▔▕▖▗▘▙▚▛▜▝▞▟', OTHER = '¦∷≡⌁∴#%/\\', JUNK = BLOCKS + OTHER, SCRIB = "~/\\-_^`'·";
  function junk() { return Math.random() < 0.75 ? BLOCKS.charAt(Math.floor(Math.random() * BLOCKS.length)) : OTHER.charAt(Math.floor(Math.random() * OTHER.length)); }
  var STATIC = '<span class="sg-static" aria-hidden="true"></span>';
  var GHOST_A = [0, 0.08, 0.16, 0.26, 0.30, 0.34], GHOST_S = [0, 0.8, 1.6, 3, 5, 8];
  var SHIVER = [0, 0, 0, 0.9, 1.4, 2.0];
  var S = { u: 0, listeners: [], frames: [], lines: [] };

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(s) { return s.charAt(Math.floor(Math.random() * s.length)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function sleep(s) { return new Promise(function (r) { setTimeout(r, Math.max(0, s * 1000)); }); }
  function frames(n) { return new Promise(function (r) { (function f(k) { if (k <= 0) return r(); requestAnimationFrame(function () { f(k - 1); }); })(n); }); }
  function isLetter(c) { return /[A-Za-z0-9À-ɏ]/.test(c); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function gentle() {
    if (reduce || root.classList.contains('calm')) return true;
    try { return localStorage.getItem('lt-gentle') === '1'; } catch (e) { return false; }
  }
  function emit(type, a) { S.listeners.forEach(function (fn) { try { fn(type, a); } catch (e) {} }); }
  function setU(n) {
    n = clamp(Math.round(n), 0, 5);
    if (n === S.u) return;
    S.u = n; root.style.setProperty('--signal', n); root.dataset.signal = n; emit('u', n);
  }

  /* ───────── one frame loop for everything ───────── */
  var last = performance.now();
  function loop(now) {
    var dt = Math.min(0.1, (now - last) / 1000); last = now;
    S.frames = S.frames.filter(function (fn) { try { return fn(dt, now) !== false; } catch (e) { return false; } });
    S.lines.forEach(function (L) { if (L.live) L.frame(dt, now); });
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  function every(fn) { S.frames.push(fn); }

  /* ═════════ LINES: text that types, glitches and clears ═════════ */
  function Line(el, opt) {
    opt = opt || {};
    this.el = el; this.opt = opt; this.chars = []; this.caret = false; this.kick = 0; this.dissolve = -1; this.shift = 0;
    this.uFixed = opt.u == null ? null : opt.u; this.live = true;
    el.classList.add('sg');
    el.innerHTML = '<span class="sg-sr"></span><span class="sg-gr" aria-hidden="true"></span><span class="sg-gc" aria-hidden="true"></span><span class="sg-t" aria-hidden="true"></span>';
    this.sr = el.children[0]; this.gr = el.children[1]; this.gc = el.children[2]; this.t = el.children[3];
    this.spans = [];
    S.lines.push(this);
    var self = this;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { self.live = e.isIntersecting; }); }).observe(el);
  }
  Line.prototype.u = function () { return this.uFixed == null ? S.u : this.uFixed; };
  Line.prototype.text = function () { return this.chars.map(function (c) { return c.hole ? ' ' : c.show; }).join(''); };
  Line.prototype.render = function () {
    // letters are grouped into words that never break inside, so a long line wraps like text
    var html = '', i, open = false;
    for (i = 0; i < this.chars.length; i++) {
      var c = this.chars[i], cls = 'sg-c' + (c.k === 1 ? ' sl' : '') + (c.hole ? ' hole' : '') + (c.junk ? ' jk' : '') + (c.mark ? ' mk' : '');
      if (c.c === ' ' && !c.hole) {
        if (open) { html += '</span>'; open = false; }
        html += '<span class="' + cls + ' sp"> </span>';
        continue;
      }
      if (!open) { html += '<span class="sg-w">'; open = true; }
      html += c.junk && !c.hole && c.c !== c.show
        ? '<span class="' + cls + ' gx" data-g="' + esc(c.show) + '">' + esc(c.c) + '</span>'   // the real letter holds the space; the junk is drawn over it
        : '<span class="' + cls + '">' + (c.hole ? '&nbsp;' : esc(c.show)) + '</span>';
    }
    if (this.caret) html += (open ? '' : '<span class="sg-w">') + '<span class="sg-caret">_</span></span>';
    else if (open) html += '</span>';
    var anyJunk = false; for (i = 0; i < this.chars.length; i++) if (this.chars[i].junk) { anyJunk = true; break; }
    this.t.innerHTML = html + (anyJunk && !gentle() ? STATIC : '');
    this.spans = Array.prototype.slice.call(this.t.querySelectorAll('.sg-c'));
    // the ghosts carry exactly the same markup (without the caret), so they sit on the same baseline
    var ghost = html.replace(/<span class="sg-caret">_<\/span>/, '');
    this.gr.innerHTML = ghost; this.gc.innerHTML = ghost;
  };
  Line.prototype.setCaret = function (on) { this.caret = !!on; this.render(); };
  Line.prototype.set = function (text, k) {   // instant, no typing
    this.chars = String(text).split('').map(function (c) { return { c: c, show: c, k: k || 0 }; });
    this.sr.textContent = text; this.render(); return this;
  };
  function parse(text, u, slurWords) {
    var out = [], kind = 0;
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (ch === '~') { kind = kind === 1 ? 0 : 1; continue; }
      if (ch === '^') { kind = kind === 2 ? 0 : 2; continue; }
      out.push({ c: ch, show: ch, k: kind });
    }
    if (slurWords && u >= 4) {   // at u4 and up, whole words begin to slur on their own
      var p = u >= 5 ? 0.45 : 0.22, start = -1;
      for (i = 0; i <= out.length; i++) {
        var lt = i < out.length && out[i].c !== ' ';
        if (lt && start < 0) start = i;
        if (!lt && start >= 0) { var plain = true, any = false; for (var j = start; j < i; j++) { if (out[j].k) plain = false; if (isLetter(out[j].c)) any = true; } if (plain && any && Math.random() < p) for (j = start; j < i; j++) out[j].k = 1; start = -1; }
      }
    }
    return out;
  }
  /* compose: a caret alone, blinking, before anything is said */
  Line.prototype.compose = function (secs) {
    this.chars = []; this.setCaret(true);
    return sleep(secs == null ? rnd(0.5, 0.95) : secs);
  };
  Line.prototype.type = function (text, o) {
    o = o || {};
    var self = this, u = o.u != null ? o.u : this.u(), g = gentle(), base = o.speed || 1 / 19;
    var src = parse(text, u, o.slur !== false), holes = [], noise = [];
    this.sr.textContent = src.map(function (c) { return c.c; }).join('');
    var pre = o.compose === false ? Promise.resolve() : this.compose(o.composeSecs);
    return pre.then(function () {
      self.chars = []; self.caret = true;
      var i = 0;
      return new Promise(function (done) {
        function next() {
          if (i >= src.length) return done();
          var c = src[i], wordStart = isLetter(c.c) && (i === 0 || !/[A-Za-z']/.test(src[i - 1].c));
          var steps = [];
          // stutter: the first letter of a word shows, vanishes, comes back
          var stP = u >= 5 ? 0.22 : u >= 4 ? 0.12 : u >= 3 ? 0.06 : 0;
          if (wordStart && u >= 3 && (Math.random() < stP || (u >= 5 && i < 3))) {
            var reps = u >= 5 ? 2 : 1;
            for (var r = 0; r < reps; r++) { steps.push(['add', c.c, 0.08]); steps.push(['pop', 0, rnd(0.11, 0.2)]); }
          }
          var entry = { c: c.c, show: c.c, k: c.k };
          var holeP = u >= 5 ? 0.10 : u >= 4 ? 0.05 : 0;
          if (u >= 4 && isLetter(c.c) && c.k !== 2 && Math.random() < holeP) { entry.hole = true; holes.push(entry); }
          else if (c.k === 2) { entry.show = junk(); entry.junk = true; noise.push(entry); }
          else if (!g && c.c !== ' ' && !c.k && Math.random() < 0.035 * u) {   // the wrong letter first, then the right one
            entry.show = junk(); entry.junk = true;
            steps.push(['push', entry, 0.07]); steps.push(['fix', entry, 0]);
          }
          if (!steps.length || steps[steps.length - 1][0] !== 'fix') steps.push(['push', entry, 0]);
          var d = base * (c.k === 1 ? 4.2 : 1) * (Math.random() < 0.15 ? rnd(1.6, 3.2) : 1) + (/[,.?!—]/.test(c.c) ? 0.18 : 0);
          if (o.jitter && Math.random() < 0.18) d *= rnd(0.4, 2.2);
          (function run(k) {
            if (k >= steps.length) { i++; setTimeout(next, d * 1000); return; }
            var s = steps[k];
            if (s[0] === 'add') self.chars.push({ c: s[1], show: s[1], k: 0 });
            else if (s[0] === 'pop') self.chars.pop();
            else if (s[0] === 'push') self.chars.push(s[1]);
            else if (s[0] === 'fix') { s[1].show = s[1].c; s[1].junk = false; }
            self.render();
            setTimeout(function () { run(k + 1); }, s[2] * 1000);
          })(0);
        }
        next();
      });
    }).then(function () {
      // the missing letters land late; the noise resolves in order
      var waits = holes.map(function (h) { return sleep(rnd(0.45, 1.4)).then(function () { h.hole = false; self.render(); }); });
      return Promise.all(waits);
    }).then(function () {
      return noise.reduce(function (p, n) { return p.then(function () { return sleep(g ? 0.03 : rnd(0.04, 0.1)).then(function () { n.show = n.c; n.junk = false; self.render(); }); }); }, Promise.resolve());
    }).then(function () { if (o.caret === false) self.setCaret(false); return self; });
  };
  /* clear: select-all then delete; a held backspace (that fights back at u4+); or the letters coming apart */
  Line.prototype.clear = function (mode) {
    var self = this, u = this.u(), g = gentle();
    mode = mode || (u >= 5 ? 'dissolve' : u >= 3 ? 'backspace' : 'select');
    if (!this.chars.length) return Promise.resolve();
    if (mode === 'select') {
      var n = this.chars.length, per = clamp(0.32 / n, 0.006, 0.03), i = n - 1;
      return new Promise(function (done) {
        (function step() {
          if (i < 0) return done();
          self.chars[i].mark = true; i--; self.render(); setTimeout(step, per * 1000);
        })();
      }).then(function () { return sleep(0.45); }).then(function () { self.chars = []; self.render(); return sleep(rnd(0.3, 0.5)); });
    }
    if (mode === 'backspace') {
      var d = 0.11, fights = 0, gone = [];
      return new Promise(function (done) {
        (function step() {
          if (!self.chars.length) return done();
          if (u >= 4 && fights < 2 && self.chars.length > 3 && Math.random() < 0.06) {   // it fights back
            fights++;
            return setTimeout(function () { if (gone.length) self.chars.push(gone.pop()); self.render(); d = 0.09; setTimeout(step, 220); }, 140);
          }
          gone.push(self.chars.pop()); self.render();
          d = Math.max(0.018, d * 0.84); setTimeout(step, d * 1000);
        })();
      }).then(function () { return sleep(0.35); });
    }
    // dissolve: each letter lets go on its own schedule and falls away
    var rs = this.chars.map(function () { return Math.random(); });
    this.dissolve = 0; this.rs = rs;
    return new Promise(function (done) {
      every(function (dt) {
        self.dissolve += dt / 1.8;
        if (self.dissolve >= 1.15) { self.dissolve = -1; self.chars = []; self.render(); done(); return false; }
      });
    });
  };
  /* morph: the part that changes glitches from what was said into what is meant */
  Line.prototype.morph = function (A, B, o) {
    o = o || {};
    var self = this, g = gentle();
    return this.type(A, { u: o.u, speed: 1 / 17, compose: o.compose }).then(function () {
      if (o.interrupt) self.setCaret(false);
      return sleep(o.interrupt ? 0.12 : (o.read || 1.3));
    }).then(function () {
      var cur = self.text(), pre = 0, suf = 0;
      while (pre < cur.length && pre < B.length && cur[pre] === B[pre]) pre++;
      while (suf < cur.length - pre && suf < B.length - pre && cur[cur.length - 1 - suf] === B[B.length - 1 - suf]) suf++;
      var chain = Promise.resolve();
      if (o.interrupt) {
        var keep = cur.slice(0, pre);
        for (var r = 0; r < 3; r++) chain = chain.then(function () { self.set(keep); return sleep(rnd(0.05, 0.08)); }).then(function () { self.set(cur); return sleep(rnd(0.06, 0.11)); });
      }
      return chain.then(function () {
        self.kick = 1;
        if (!g) { tear(self.el, 0.3, 160); slip(self.el); }
        var oldMid = cur.length - pre - suf, newMid = B.length - pre - suf, t0 = performance.now();
        return new Promise(function (done) {
          (function step() {
            var k = Math.min(1, (performance.now() - t0) / 800), len = Math.round(oldMid + (newMid - oldMid) * k), mid = '';
            for (var q = 0; q < len; q++) mid += g && q % 3 ? '·' : junk();
            self.set(cur.slice(0, pre) + mid + B.slice(B.length - suf));
            self.el.style.translate = g ? '' : (rnd(-7, 7)).toFixed(1) + 'px 0';
            if (k < 1) setTimeout(step, 45); else { self.el.style.translate = ''; done(); }
          })();
        });
      }).then(function () {
        // settle: the real letters land one at a time
        self.set(B); var idx = [];
        for (var q = pre; q < B.length - suf; q++) { self.chars[q].show = junk(); self.chars[q].junk = true; idx.push(q); }
        self.render();
        return idx.reduce(function (p, q) { return p.then(function () { return sleep(g ? 0.06 : rnd(0.05, 0.11)).then(function () { self.chars[q].show = self.chars[q].c; self.chars[q].junk = false; self.render(); }); }); }, Promise.resolve());
      }).then(function () { self.sr.textContent = B; self.setCaret(o.caret !== false); return self; });
    });
  };
  /* per frame: ghosts, shiver, slur waver, block jitter, the odd letter, letters coming apart */
  Line.prototype.frame = function (dt, now) {
    var u = this.u(), g = gentle(), t = now / 1000, el = this.el;
    this.kick = Math.max(0, this.kick - dt * 1.4);
    var a = GHOST_A[u] * (g ? 0.6 : 1), sp = GHOST_S[u] * (g ? 0.5 : 1) + 14 * this.kick * (g ? 0.3 : 1);
    a = Math.max(a, 0.4 * this.kick);
    if (this.dissolve >= 0) a *= Math.max(0, 1 - 2.5 * this.dissolve);
    var jx = 0, jy = 0;
    if (u >= 3 && !g && Math.random() < 0.3) { jx = rnd(-sp, sp); jy = rnd(-0.35, 0.35) * sp; }
    el.style.setProperty('--ga', a.toFixed(3));
    el.style.setProperty('--grx', (-sp - jx).toFixed(2) + 'px'); el.style.setProperty('--gcx', (sp + jx).toFixed(2) + 'px');
    el.style.setProperty('--gry', jy.toFixed(2) + 'px'); el.style.setProperty('--gcy', (-jy).toFixed(2) + 'px');
    var sh = g ? 0 : SHIVER[u], waver = 1 + 0.15 * u, spans = this.spans, n = this.chars.length;
    var jitStart = -1, jitEnd = -1, jitX = 0, odd = -1;
    if (!g && u >= 3 && n > 4 && Math.random() < 0.012 * (u - 2)) { jitStart = Math.floor(Math.random() * n); jitEnd = jitStart + 3 + Math.floor(Math.random() * 9); jitX = rnd(6, 18) * (Math.random() < 0.5 ? -1 : 1); }
    if (!g && u >= 3 && Math.random() < 0.01 * (u - 2)) odd = Math.floor(Math.random() * n);
    for (var i = 0; i < n && i < spans.length; i++) {
      var c = this.chars[i], x = 0, y = 0, tr = '', op = '';
      if (sh) { x += rnd(-sh, sh); y += rnd(-sh, sh); }
      if (c.k === 1) { x += Math.sin(t * 1.3 + i) * 1.3 * waver; y += Math.sin(t * 2.6 + i * 0.7) * 5.5 * waver * 0.5; }
      if (i >= jitStart && i < jitEnd) x += jitX;
      if (this.dissolve >= 0) { var k = clamp((this.dissolve - this.rs[i] * 0.5) / 0.6, 0, 1); x += Math.sin(i * 12.9) * 14 * k; y += 50 * k * k; op = (1 - k).toFixed(3); }
      if (x || y) tr = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      if (i === odd) tr += Math.random() < 0.5 ? ' scaleY(.25)' : ' scaleX(-1)';
      spans[i].style.transform = tr; spans[i].style.opacity = op;
    }
  };
  function line(el, opt) { return el._sg || (el._sg = new Line(el, opt)); }

  /* ═════════ DECODE: the real text surfaces through the noise, left to right ═════════
     Each letter is wrapped once and keeps its own glyph (made transparent while unresolved), so the
     text never reflows: the block glyphs are drawn over it in ::after, clipped to the letter's box.
     A cursor block leads the resolve front; behind it the blocks thin out (█ ▓ ▒ ░) before the
     letter itself drops a fraction of an em into place. */
  var RAMP = ['░', '▒', '▓', '█'];
  function decode(el, o) {
    o = o || {};
    var text = el.dataset.sgText || el.textContent;
    el.dataset.sgText = text;
    if (!el.getAttribute('aria-label') && o.label !== false) el.setAttribute('aria-label', text);
    if (el._decT) clearTimeout(el._decT);
    var chars = text.split(''), n = chars.length, g = gentle();
    var locked = chars.map(function (c) { return /\s/.test(c); });
    var per = (o.per || [40, 100]).slice(), i = 0, regress = 0;
    // long text locks faster: the whole thing never takes much more than ~1.6 s
    var est = n * (per[0] + per[1]) / 2;
    if (est > 1600) { var kk = 1600 / est; per = [per[0] * kk, per[1] * kk]; }
    el.classList.add('sg-decoding');
    el.classList.toggle('gd-soft', g);
    var html = '', k;
    for (k = 0; k < n; k++) html += locked[k] ? esc(chars[k]) : '<span class="gd u" aria-hidden="true">' + esc(chars[k]) + '</span>';
    el.innerHTML = html;
    var spans = el.querySelectorAll('.gd'), cells = [], si = 0;
    for (k = 0; k < n; k++) cells.push(locked[k] ? null : spans[si++]);
    function paint() {
      var front = i; while (front < n && locked[front]) front++;
      for (var q = 0; q < n; q++) {
        var c = cells[q]; if (!c) continue;
        if (locked[q]) { if (!c._s) { c._s = 1; c.className = 'gd s'; } continue; }
        c._s = 0;
        var d = q - front, glyph = g ? '·' : d === 0 ? '▌' : (d > 0 && d <= 4) ? RAMP[d - 1] : junk();
        var cls = 'gd u' + (d === 0 && !g ? ' f' : '');
        if (c.className !== cls) c.className = cls;
        c.setAttribute('data-g', glyph);
        if (!g) c.style.setProperty('--j', d > 0 && Math.random() < 0.3 ? rnd(-2, 2).toFixed(1) + 'px' : '0px');
      }
    }
    return new Promise(function (done) {
      var lastLock = performance.now(), wait = rnd(per[0], per[1]);
      (function tick() {
        var now = performance.now(), guard = 0;
        while (now - lastLock >= wait && guard++ < 400) {
          while (i < n && locked[i]) i++;
          if (i >= n) break;
          locked[i] = true; lastLock += wait; wait = rnd(per[0], per[1]);
          if (!g && regress < 1 && i > 2 && Math.random() < 0.05 && cells[i - 1]) { locked[i - 1] = false; regress++; i--; }
        }
        if (now - lastLock > 400) lastLock = now;
        paint();
        if (locked.every(Boolean)) {
          // let the last letters finish settling, then hand back plain text
          el._decT = setTimeout(function () { el.textContent = text; el.classList.remove('sg-decoding', 'gd-soft'); el._decT = 0; done(); }, g ? 280 : 460);
          return;
        }
        el._decT = setTimeout(tick, 45);
      })();
    });
  }

  /* ═════════ PICTURES ═════════ */
  var black = null, dim = null;
  function overlay(cls) { var d = document.createElement('div'); d.className = cls; d.setAttribute('aria-hidden', 'true'); document.body.appendChild(d); return d; }
  /* one wrong frame (~45 ms), then everything snaps back exactly */
  function wrong(target, kind) {
    target = target || document.body; kind = kind || 'negative';
    if (gentle()) {
      dim = dim || overlay('sg-dim');
      dim.style.transition = 'opacity .08s'; dim.style.opacity = '.6';
      setTimeout(function () { dim.style.transition = 'opacity .12s'; dim.style.opacity = '0'; }, 90);
      return sleep(0.2);
    }
    var cls = 'sg-wrong-' + kind;
    target.classList.add(cls);
    emit('wrong', kind);
    return sleep(0.045).then(function () { return frames(1); }).then(function () { target.classList.remove(cls); });
  }
  function slip(el, px) {
    if (gentle() || !el) return Promise.resolve();
    el.style.translate = (rnd(14, px || 34) * (Math.random() < 0.5 ? -1 : 1)).toFixed(0) + 'px 0';
    return frames(2).then(function () { el.style.translate = ''; });
  }
  function blackout(s) {
    if (gentle()) return sleep(s || 0.1);
    black = black || overlay('sg-black');
    black.style.opacity = '1';
    return sleep(s || 0.1).then(function () { black.style.opacity = '0'; });
  }
  /* tear: the element splits into horizontal bands that shift, via an SVG displacement filter */
  var defs = null, tearN = 0;
  function svgDefs() {
    if (defs) return defs;
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.setAttribute('aria-hidden', 'true'); s.style.position = 'absolute';
    s.innerHTML = '<defs></defs>'; document.body.appendChild(s); defs = s.firstChild; return defs;
  }
  /* a tear filter: stepped horizontal bands (discrete noise → x displacement) plus a red/blue split */
  function tearFilter(seed) {
    var id = 'sg-tf-' + (++tearN), f = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
    f.setAttribute('id', id); f.setAttribute('x', '-10%'); f.setAttribute('y', '-5%'); f.setAttribute('width', '120%'); f.setAttribute('height', '110%');
    f.setAttribute('color-interpolation-filters', 'sRGB');
    var steps = []; for (var i = 0; i < 9; i++) steps.push((Math.random() * 0.9 + 0.05).toFixed(2));
    f.innerHTML =
      '<feTurbulence type="fractalNoise" baseFrequency="0 0.035" numOctaves="1" seed="' + (seed || tearN * 13) + '" result="n"/>' +
      '<feComponentTransfer in="n" result="b"><feFuncR type="discrete" tableValues="' + steps.join(' ') + '"/><feFuncG type="linear" slope="0" intercept=".5"/></feComponentTransfer>' +
      '<feDisplacementMap in="SourceGraphic" in2="b" scale="0" xChannelSelector="R" yChannelSelector="G" result="d"/>' +
      '<feColorMatrix in="d" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>' +
      '<feOffset in="r" dx="0" result="ro"/>' +
      '<feColorMatrix in="d" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>' +
      '<feColorMatrix in="d" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="bl"/>' +
      '<feOffset in="bl" dx="0" result="bo"/>' +
      '<feBlend in="ro" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="bo" mode="screen"/>';
    svgDefs().appendChild(f);
    var map = f.querySelector('feDisplacementMap'), offs = f.querySelectorAll('feOffset'), turb = f.querySelector('feTurbulence');
    return {
      id: id, url: 'url(#' + id + ')',
      set: function (amount, split) { map.setAttribute('scale', (amount || 0).toFixed(1)); offs[0].setAttribute('dx', (split || 0).toFixed(1)); offs[1].setAttribute('dx', (-(split || 0)).toFixed(1)); },
      reseed: function () { turb.setAttribute('seed', String(Math.floor(Math.random() * 999))); },
      remove: function () { f.remove(); }
    };
  }
  var burstF = null;
  function tear(el, a, ms) {
    if (gentle() || !el) return Promise.resolve();
    burstF = burstF || tearFilter(7);
    var prev = el.style.filter, t0 = performance.now(), dur = ms || 120;
    el.style.filter = burstF.url;
    return new Promise(function (done) {
      var lastStep = 0;
      every(function (dt, now) {
        if (now - lastStep > 50) { lastStep = now; burstF.reseed(); burstF.set(75 * Math.max(a || 0.5, 0.45) * (Math.random() < 0.55 ? 1 : 0.3), 3 + 6 * (a || 0.5)); }
        if (now - t0 > dur) { el.style.filter = prev; burstF.set(0, 0); done(); return false; }
      });
    });
  }
  /* chroma: a red/blue split that pulses (pingpong at 8 Hz) for ~0.45 s */
  function chroma(el, n) {
    if (gentle() || !el) return Promise.resolve();
    var f = tearFilter(3), t0 = performance.now(), prev = el.style.filter;
    el.style.filter = f.url;
    return new Promise(function (done) {
      every(function (dt, now) {
        var t = (now - t0) / 1000, pp = 1 - Math.abs(((t * 8) % 2) - 1);
        f.set(0, pp * (n || 1) * 8);
        if (t > 0.45) { el.style.filter = prev; f.remove(); done(); return false; }
      });
    });
  }
  /* the six rough corrections: the page steadies itself, each step smaller and further apart */
  var steadying = false;
  function stabilize(targets) {
    if (steadying) return Promise.resolve();
    steadying = true; emit('stabilize-start');
    var slips = [34, 26, 18, 11, 6, 2], levels = [4, 3, 3, 2, 1, 0], gap = 0.6, chain = Promise.resolve();
    slips.forEach(function (px, k) {
      chain = chain.then(function () {
        setU(Math.min(S.u, levels[k]));
        emit('stabilize', k);
        (targets || []).forEach(function (el) { if (el && !gentle()) { el.style.translate = (px * (k % 2 ? 1 : -1)) + 'px 0'; frames(2).then(function () { el.style.translate = ''; }); } });
        var w = gap + rnd(-0.1, 0.25); gap = Math.min(1.6, gap * 1.22);
        return sleep(k === slips.length - 1 ? 0 : w * 0.55);
      });
    });
    return chain.then(function () { setU(0); steadying = false; emit('stabilize-end'); });
  }
  /* derez: alpha ramps, but a few frames in the middle drop to nothing */
  function derez(el, out, secs) {
    secs = secs || 0.5;
    if (gentle()) { el.style.opacity = out ? '0' : '1'; return sleep(0.05); }
    var t0 = performance.now();
    return new Promise(function (done) {
      every(function (dt, now) {
        var k = Math.min(1, (now - t0) / (secs * 1000)), a = out ? 1 - k : k;
        if ((k > 0.3 && k < 0.34) || (k > 0.62 && k < 0.68)) a = Math.random() < 0.6 ? 0 : a;
        el.style.opacity = a.toFixed(3);
        if (k >= 1) { el.style.opacity = out ? '0' : ''; done(); return false; }
      });
    });
  }
  /* buffer: a readout that stalls and jumps; click to skip; never longer than ~0.9 s */
  function buffer(el, o) {
    o = o || {};
    var ms = clamp(o.ms || rnd(400, 900), 150, 900), labels = o.labels || ['buffering', 'recovering'], spin = '▖▘▝▗', t0 = performance.now(), skip = false;
    var box = document.createElement('div'); box.className = 'sg-buffer'; box.setAttribute('role', 'status');
    box.innerHTML = '<span class="sb-spin" aria-hidden="true"></span><span class="sb-label"></span><span class="sb-pct"></span><span class="sb-bar" aria-hidden="true"><i></i></span>';
    el.appendChild(box);
    var sp = box.children[0], lb = box.children[1], pc = box.children[2], bar = box.children[3].firstChild;
    var stalls = [rnd(0.2, 0.45), rnd(0.55, 0.85)], p = 0;
    box.addEventListener('click', function () { skip = true; });
    return new Promise(function (done) {
      every(function (dt, now) {
        var t = (now - t0) / ms, f = Math.floor(now / 90);
        sp.textContent = spin.charAt(f % 4);
        var target = t;
        stalls.forEach(function (s) { if (t > s && t < s + 0.18) target = Math.min(target, s); });   // it stalls
        p = Math.max(p, Math.min(1, target));
        lb.textContent = (t > 0.5 && labels[1] ? labels[1] : labels[0]) + '…';
        pc.textContent = Math.round(p * 100) + '%';
        bar.style.transform = 'scaleX(' + p.toFixed(3) + ')';
        if (t >= 1 || skip) { box.remove(); done(); return false; }
      });
    });
  }
  /* irregular, non-patterned bursts: a gap of 4–14 s (× scale), and follow-ups now and then */
  function hiccups(fn, scale) {
    scale = scale || 1; var stopped = false, tm = null;
    function plan(d) { tm = setTimeout(fire, d * 1000); }
    function fire() {
      if (stopped) return;
      if (!document.hidden) fn(0);
      var n = 0;
      (function follow() {
        if (stopped || Math.random() >= 0.3 / scale || n > 3) return plan(rnd(4, 14) * scale);
        n++; tm = setTimeout(function () { if (!document.hidden) fn(n); follow(); }, rnd(0.35, 1.2) * 1000);
      })();
    }
    plan(rnd(4, 14) * scale);
    return { stop: function () { stopped = true; clearTimeout(tm); } };
  }
  /* flick: a letter or two becomes a lookalike for a moment, then the word is itself again */
  var LOOK = { A: '4@^', L: '|1£', E: '3£', T: '7+', H: '#', I: '1|!', O: '0Ø', S: '5$', N: 'И', K: 'Ҝ', C: '(', U: 'Ʉ' };
  function flick(el, o) {
    o = o || {};
    var base = el.textContent, timer = null, stopped = false;
    function swap(n) {
      var arr = base.split(''), idx = [];
      for (var k = 0; k < arr.length; k++) if (LOOK[arr[k].toUpperCase()]) idx.push(k);
      for (var q = 0; q < n && idx.length; q++) { var j = idx.splice(Math.floor(Math.random() * idx.length), 1)[0], set = LOOK[arr[j].toUpperCase()]; arr[j] = Math.random() < 0.8 ? pick(set) : pick(SCRIB); }
      el.textContent = arr.join('');
      if (el._sg) el._sg.kick = 0.6;
    }
    function burst() {
      if (stopped) return;
      if (!gentle() && !document.hidden && el.offsetParent) {
        var hits = 1 + (Math.random() < 0.5 ? 1 : 0), chain = Promise.resolve();
        for (var h = 0; h < hits; h++) chain = chain.then(function () { swap(1 + (Math.random() < 0.3 ? 1 : 0)); return sleep(rnd(0.05, 0.1)); }).then(function () { el.textContent = base; return sleep(rnd(0.06, 0.18)); });
      }
      timer = setTimeout(burst, rnd(o.min || 9, o.max || 22) * 1000);
    }
    timer = setTimeout(burst, rnd(2, 6) * 1000);
    return { stop: function () { stopped = true; clearTimeout(timer); el.textContent = base; }, set: function (t) { base = t; el.textContent = t; } };
  }
  /* text modes from the dialogue box */
  function scribble(str, chance) {
    chance = chance == null ? 0.55 : chance;
    return str.split('').map(function (c) { return c !== ' ' && Math.random() < chance ? pick(SCRIB) : c; }).join('');
  }
  function choke(str) {
    var words = str.split(/\s+/), keep = Math.max(1, Math.ceil(words.length * 0.6));
    return words.slice(0, keep).map(function (w) {
      var r = Math.random();
      if (r < 0.3 && w.length > 3) return w.slice(0, Math.ceil(w.length / 2)) + '—';
      if (r < 0.5 && /^[A-Za-z]/.test(w)) return w[0] + '-' + w;
      return w;
    }).join(' ') + '—';
  }

  window.Signal = {
    get u() { return S.u; }, set: setU, gentle: gentle, on: function (fn) { S.listeners.push(fn); }, every: every,
    line: line, decode: decode, wrong: wrong, slip: slip, tear: tear, tearFilter: tearFilter, chroma: chroma, blackout: blackout,
    stabilize: stabilize, derez: derez, buffer: buffer, hiccups: hiccups, flick: flick, scribble: scribble, choke: choke,
    sleep: sleep, frames: frames, rnd: rnd, JUNK: JUNK, junk: junk
  };
})();
