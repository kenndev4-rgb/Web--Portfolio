/* ════════════════════════════════════════════════════════════════════
   scenes-light.js: the Columbina (light theme) scenes
   · seraph()     six-winged seraph of light around a halo and crescent
                   (three.js). Same API as Scenes3D.hero.
   · doves()      a small flock of white doves drifting over the page
                   (2D canvas). Same API as Scenes3D.bloom.
   · hymnStaff()  projects as notes on a five-line staff that waves in 3D
                   (2D canvas). Same API as Scenes3D.constellation.
   All drawings are original: halo, feathers, doves, moons, moonflowers.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function webglOK() { try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } }
  function chime(i, g) { if (window.Theme && Theme.sound) Theme.sound.chime(i, g); }

  /* ═══════════════════════ SERAPH: SIX WINGS OF LIGHT ═══════════════════════ */
  function seraph(canvas, memories, tipEl, onOpen, opts) {
    opts = opts || {};
    if (!window.THREE || !webglOK()) return null;
    var T = window.THREE, renderer;
    try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
    catch (e) { return null; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0xffffff, 0);
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 7);
    var rnd = mulberry(7041);
    var root = new T.Group(), lean = new T.Group(); root.add(lean); scene.add(root);

    /* ── painted textures ── */
    function canvasTex(w, h, paint) { var c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
    function paintFeather(kind) {   // kind: 0 plain, 1 inner (pink tip), 2 memory (glowing rachis)
      return canvasTex(128, 512, function (g, W, H) {
        var cx = W / 2, r = mulberry(11 + kind);
        g.beginPath(); g.moveTo(cx, H - 4);
        g.bezierCurveTo(cx + 12, H - 130, cx + 60, H - 270, cx + 47, H - 385);
        g.bezierCurveTo(cx + 39, H - 452, cx + 14, H - 500, cx, H - 508);
        g.bezierCurveTo(cx - 16, H - 498, cx - 45, H - 444, cx - 52, H - 362);
        g.bezierCurveTo(cx - 60, H - 252, cx - 16, H - 126, cx, H - 4);
        g.closePath();
        var gr = g.createLinearGradient(0, H, 0, 0);
        gr.addColorStop(0, 'rgba(198,209,226,.96)'); gr.addColorStop(0.3, 'rgba(235,239,245,.98)');
        gr.addColorStop(0.72, '#FFFFFF'); gr.addColorStop(1, kind ? '#EBEFF5' : '#EBEFF5');
        g.fillStyle = gr; g.fill();
        g.save(); g.clip();
        g.lineWidth = 1.3;
        for (var y = H - 50; y > 16; y -= 6.5) {
          g.strokeStyle = 'rgba(138,151,177,' + (0.12 + r() * 0.12) + ')';
          g.beginPath(); g.moveTo(cx, y); g.quadraticCurveTo(cx + 28, y - 16, cx + 66, y - 46); g.stroke();
          g.beginPath(); g.moveTo(cx, y); g.quadraticCurveTo(cx - 28, y - 16, cx - 66, y - 46); g.stroke();
        }
        g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3;     // a few natural splits in the vane
        for (var k = 0; k < 4; k++) { var sy = 120 + r() * 300, sd = r() < 0.5 ? 1 : -1; g.beginPath(); g.moveTo(cx + sd * 4, sy); g.quadraticCurveTo(cx + sd * 30, sy - 18, cx + sd * 70, sy - 52); g.stroke(); }
        var down = g.createLinearGradient(0, H, 0, H - 110);         // downy base
        down.addColorStop(0, 'rgba(255,255,255,.9)'); down.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = down; g.fillRect(0, H - 110, W, 110);
        g.restore();
        g.strokeStyle = kind === 3 ? 'rgba(79,110,166,.32)' : 'rgba(31,33,50,.55)'; g.lineWidth = kind === 3 ? 3 : 2.4;     // outline: white feathers stay legible on a pale sky (storm feathers: softer)
        g.stroke();
        if (kind === 2) { g.shadowColor = 'rgba(124,156,208,.8)'; g.shadowBlur = 8; }
        g.strokeStyle = kind === 2 ? '#7C9CD0' : kind === 3 ? 'rgba(79,110,166,.4)' : 'rgba(31,33,50,.75)'; g.lineWidth = kind === 2 ? 3.6 : 3;
        g.beginPath(); g.moveTo(cx, H - 2); g.quadraticCurveTo(cx + 4, H / 2, cx, 12); g.stroke();
        g.shadowBlur = 0;
      });
    }
    var featherTex = [paintFeather(0), paintFeather(1), paintFeather(2), paintFeather(3)];
    var glowTex = canvasTex(256, 256, function (g) {
      var gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(246,248,251,.75)'); gr.addColorStop(0.7, 'rgba(235,239,245,.25)'); gr.addColorStop(1, 'rgba(235,239,245,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    });
    var sparkTex = canvasTex(64, 64, function (g) {
      var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(235,239,245,.9)'); gr.addColorStop(1, 'rgba(235,239,245,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 4); g.lineTo(32, 60); g.moveTo(4, 32); g.lineTo(60, 32); g.stroke();
    });
    var dotTex = canvasTex(32, 32, function (g) { g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 13, 0, 6.283); g.fill(); });
    var raysTex = canvasTex(512, 512, function (g) {
      g.translate(256, 256);
      for (var i = 0; i < 18; i++) {
        g.rotate(Math.PI * 2 / 18 + (i % 3) * 0.05);
        var gr = g.createLinearGradient(0, 0, 0, -256); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(198,209,226,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(-10 - (i % 2) * 14, -256); g.lineTo(10 + (i % 2) * 14, -256); g.closePath(); g.fill();
      }
    });
    /* the trilune: a full moon inside the halo, the waxing and waning moons beside it */
    var moonTex = canvasTex(256, 256, function (g) {
      var gr = g.createRadialGradient(100, 96, 10, 128, 128, 100);
      gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.7, '#EBEFF5'); gr.addColorStop(1, '#C6D1E2');
      g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 96, 0, 6.283); g.fill();
      g.fillStyle = 'rgba(138,151,177,.28)';   // soft maria
      [[96, 104, 26], [150, 140, 20], [128, 176, 14], [162, 92, 11], [86, 150, 9]].forEach(function (c) { g.beginPath(); g.arc(c[0], c[1], c[2], 0, 6.283); g.fill(); });
      g.strokeStyle = '#1F2132'; g.lineWidth = 4; g.beginPath(); g.arc(128, 128, 96, 0, 6.283); g.stroke();
    });
    function crescentTex(waxing) {   // waxing: lit on the right, horns to the left
      return canvasTex(256, 256, function (g) {
        var c2 = document.createElement('canvas'); c2.width = c2.height = 256; var g2 = c2.getContext('2d');
        var gr = g2.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, '#33364F'); gr.addColorStop(1, '#1F2132');
        g2.fillStyle = gr; g2.beginPath(); g2.arc(128, 128, 100, 0, 6.283); g2.fill();
        g2.globalCompositeOperation = 'destination-out'; g2.beginPath(); g2.arc(waxing ? 84 : 172, 128, 92, 0, 6.283); g2.fill();
        g.drawImage(c2, 0, 0);
      });
    }

    /* ── behind: soft light, slow rays ── */
    var glow = new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false }));
    glow.scale.set(6.4, 6.4, 1); glow.position.z = -0.6; glow.renderOrder = -5; lean.add(glow);
    var rays = new T.Mesh(new T.PlaneGeometry(7.5, 7.5), new T.MeshBasicMaterial({ map: raysTex, transparent: true, opacity: 0, depthWrite: false }));
    rays.position.z = -0.7; rays.renderOrder = -6; lean.add(rays);

    /* ── halo: a ring of light that draws itself, a dotted rosary, the crescent ── */
    var circ = []; for (var ci = 0; ci < 64; ci++) { var ca = ci / 64 * Math.PI * 2 + Math.PI / 2; circ.push(new T.Vector3(Math.cos(ca) * 0.95, Math.sin(ca) * 0.95, 0)); }
    var haloGeo = new T.TubeGeometry(new T.CatmullRomCurve3(circ, true), 200, 0.036, 8, true);
    var haloFull = haloGeo.index.count;
    var halo = new T.Mesh(haloGeo, new T.MeshBasicMaterial({ color: 0x7C9CD0, transparent: true, depthWrite: false }));
    halo.renderOrder = 2; lean.add(halo);
    var haloCore = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(circ, true), 200, 0.012, 6, true), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
    haloCore.position.z = 0.03; haloCore.renderOrder = 3; lean.add(haloCore);
    var rosPos = []; for (var ri = 0; ri < 48; ri++) { var ra = ri / 48 * Math.PI * 2; rosPos.push(Math.cos(ra) * 1.2, Math.sin(ra) * 1.2, 0); }
    var rosGeo = new T.BufferGeometry(); rosGeo.setAttribute('position', new T.Float32BufferAttribute(rosPos, 3));
    var rosary = new T.Points(rosGeo, new T.PointsMaterial({ map: dotTex, color: 0x1F2132, size: 0.05, transparent: true, opacity: 0, depthWrite: false, alphaTest: 0.1 }));
    lean.add(rosary);
    var moon = new T.Mesh(new T.PlaneGeometry(1.3, 1.3), new T.MeshBasicMaterial({ map: moonTex, transparent: true, opacity: 0, depthWrite: false }));
    moon.position.z = -0.05; moon.renderOrder = 1; lean.add(moon);
    var crescents = [crescentTex(true), crescentTex(false)].map(function (tex, i) {
      var m = new T.Mesh(new T.PlaneGeometry(0.78, 0.78), new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false }));
      m.renderOrder = 46; m.userData.side = i ? 1 : -1; lean.add(m); return m;
    });

    /* ════ EMPYREAN: the space the seraph lives in ════ */
    // a rose window of light behind everything: rings, 24 lancet petals, spokes, rondels and ticks.
    // It traces itself outward during the intro and brightens with every wingbeat.
    var roseG = new T.Group(); roseG.position.z = -1.4; root.add(roseG);
    var rose = [], roseC = [];
    function rseg(ax, ay, bx, by, c) { rose.push(ax, ay, 0, bx, by, 0); roseC.push(c[0], c[1], c[2], c[0], c[1], c[2]); }
    var MIST = [0.54, 0.59, 0.69], SOFT = [0.49, 0.61, 0.82], INK = [0.27, 0.29, 0.38];
    function ring(r, n, c, dash) { for (var i = 0; i < n; i++) { if (dash && i % 2) continue; var a = i / n * 6.283, b = (i + 1) / n * 6.283; rseg(Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r, Math.sin(b) * r, c); } }
    [[1.38, SOFT], [1.5, MIST], [2.24, MIST], [2.36, SOFT], [3.12, MIST], [3.24, MIST], [4.3, SOFT]].forEach(function (rc) { ring(rc[0], 160, rc[1]); });
    ring(4.55, 220, MIST, true);
    for (var pk = 0; pk < 24; pk++) {   // lancet petals between the inner rings
      var pa = pk / 24 * 6.283, pw = 6.283 / 24 * 0.46, prev = null;
      for (var u = 0; u <= 1.0001; u += 0.1) {
        var side = u < 0.5 ? -1 : 1, q = u < 0.5 ? u * 2 : (1 - u) * 2;   // up one side, down the other
        var rr = 1.5 + 0.74 * Math.sin(q * Math.PI / 2), aa = pa + side * pw * (1 - q * q);
        var pt = [Math.cos(aa) * rr, Math.sin(aa) * rr];
        if (prev) rseg(prev[0], prev[1], pt[0], pt[1], pk % 2 ? MIST : SOFT); prev = pt;
      }
    }
    for (var sk = 0; sk < 24; sk++) { var sa = sk / 24 * 6.283; rseg(Math.cos(sa) * 2.36, Math.sin(sa) * 2.36, Math.cos(sa) * 3.12, Math.sin(sa) * 3.12, sk % 2 ? MIST : INK); }
    for (var rk = 0; rk < 12; rk++) {   // rondels in the outer band, each with a tiny cross of light
      var ra2 = (rk + 0.5) / 12 * 6.283, rcx = Math.cos(ra2) * 3.77, rcy = Math.sin(ra2) * 3.77;
      for (var j2 = 0; j2 < 28; j2++) { var a1 = j2 / 28 * 6.283, a2 = (j2 + 1) / 28 * 6.283; rseg(rcx + Math.cos(a1) * 0.36, rcy + Math.sin(a1) * 0.36, rcx + Math.cos(a2) * 0.36, rcy + Math.sin(a2) * 0.36, SOFT); }
      rseg(rcx - 0.16, rcy, rcx + 0.16, rcy, MIST); rseg(rcx, rcy - 0.16, rcx, rcy + 0.16, MIST);
    }
    for (var tk = 0; tk < 96; tk++) { var ta = tk / 96 * 6.283, tl = tk % 4 ? 0.07 : 0.16; rseg(Math.cos(ta) * 4.3, Math.sin(ta) * 4.3, Math.cos(ta) * (4.3 + tl), Math.sin(ta) * (4.3 + tl), MIST); }
    // reveal order: inner first, so the window traces itself outward
    var rIdx = []; for (var ri2 = 0; ri2 < rose.length / 6; ri2++) rIdx.push(ri2);
    rIdx.sort(function (a, b) { return Math.hypot(rose[a * 6], rose[a * 6 + 1]) - Math.hypot(rose[b * 6], rose[b * 6 + 1]); });
    var roseP = [], roseCol = []; rIdx.forEach(function (i) { for (var k = 0; k < 6; k++) { roseP.push(rose[i * 6 + k]); roseCol.push(roseC[i * 6 + k]); } });
    var roseGeo = new T.BufferGeometry(); roseGeo.setAttribute('position', new T.Float32BufferAttribute(roseP, 3)); roseGeo.setAttribute('color', new T.Float32BufferAttribute(roseCol, 3));
    var roseMat = new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false });
    var roseLines = new T.LineSegments(roseGeo, roseMat); roseLines.renderOrder = -8; roseG.add(roseLines);
    var roseN = roseP.length / 3, roseBoost = 0;

    // pillars of light descending through the scene
    var pillarTex = canvasTex(64, 512, function (g, W, H) {
      var gx = g.createLinearGradient(0, 0, W, 0); gx.addColorStop(0, 'rgba(255,255,255,0)'); gx.addColorStop(0.5, 'rgba(255,255,255,1)'); gx.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gx; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'destination-in';
      var gy = g.createLinearGradient(0, 0, 0, H); gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(0.25, 'rgba(0,0,0,1)'); gy.addColorStop(0.8, 'rgba(0,0,0,.6)'); gy.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gy; g.fillRect(0, 0, W, H);
    });
    var pillars = [[-0.15, 1.6, 0.95], [1.2, 0.9, 0.55], [-1.45, 0.75, 0.45], [2.4, 0.6, 0.35]].map(function (pp, i) {
      var m = new T.Mesh(new T.PlaneGeometry(pp[1], 10), new T.MeshBasicMaterial({ map: pillarTex, transparent: true, opacity: 0, depthWrite: false }));
      m.position.set(pp[0], 0, -1.2 - i * 0.1); m.rotation.z = 0.12 - i * 0.05; m.renderOrder = -7; m.userData = { x: pp[0], a: pp[2], ph: i * 1.7 };
      root.add(m); return m;
    });

    // a crown above the halo: a counter-rotating ring set with six tiny stars
    var crownPts = []; for (var cr2 = 0; cr2 <= 128; cr2++) { var ca2 = cr2 / 128 * 6.283; crownPts.push(new T.Vector3(Math.cos(ca2) * 1.08, Math.sin(ca2) * 1.08, 0.02)); }
    var crownG = new T.Group(); lean.add(crownG);
    var crownRing = new T.Line(new T.BufferGeometry().setFromPoints(crownPts), new T.LineBasicMaterial({ color: 0x4F6EA6, transparent: true, opacity: 0, depthWrite: false }));
    crownG.add(crownRing);
    var crownStars = []; for (var cs = 0; cs < 6; cs++) {
      var st = new T.Sprite(new T.SpriteMaterial({ map: sparkTex, transparent: true, opacity: 0, depthWrite: false, color: 0xC6D1E2 }));
      var csa = cs / 6 * 6.283; st.position.set(Math.cos(csa) * 1.08, Math.sin(csa) * 1.08, 0.04); st.scale.setScalar(0.16); crownG.add(st); crownStars.push(st);
    }
    // a shockwave of soft blue light, sent out by each wingbeat
    var shock = new T.Mesh(new T.RingGeometry(0.96, 1, 128), new T.MeshBasicMaterial({ color: 0x7C9CD0, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }));
    shock.renderOrder = 4; lean.add(shock);
    var shockT = 9;

    /* ── wings: three pairs, three tiers of feathers each ── */
    function featherGeo(w, L) {
      var g = new T.PlaneGeometry(w, L, 1, 8); g.translate(0, L / 2, 0);
      var p = g.attributes.position;
      for (var i = 0; i < p.count; i++) { var y = p.getY(i) / L; p.setZ(i, -y * y * L * 0.22); p.setX(i, p.getX(i) + y * y * w * 0.25); }
      g.computeBoundingSphere(); return g;
    }
    // ang: open elevation of each pair. Folded (hold), the seraph's old pose:
    // "with two he covered his face, with two he covered his feet, and with two he flew"
    // wrap: folded angle · wy, wz: where the wing root moves · ws: how far the feather fan closes
    var PAIRS = [{ ang: 0.66, wrap: 3.28, wy: 0.4, wz: 0.65, ws: 0.5, y: 0.22, ph: 0 },
                 { ang: 0.04, wrap: 0.3, wy: 0, wz: 0, ws: 0.05, y: 0.0, ph: 1.1 },
                 { ang: -0.6, wrap: -1.5, wy: -0.15, wz: 0.3, ws: 0.6, y: -0.2, ph: 2.2 }];
    var TIERS = [{ n: 9, arm: 1.0, len: 1.6, w: 0.36, z: 0.0, tex: 0 }, { n: 8, arm: 0.84, len: 1.02, w: 0.32, z: 0.05, tex: 0 }, { n: 7, arm: 0.64, len: 0.56, w: 0.28, z: 0.1, tex: 1 }];
    var geoms = TIERS.map(function (tr) { return featherGeo(tr.w, 1); });
    var wings = [], feathers = [], memList = [];
    PAIRS.forEach(function (pr, pi) {
      [1, -1].forEach(function (side) {
        var wg = new T.Group(); wg.position.set(side * 0.62, pr.y, 0.02 * pi); wg.scale.x = side; lean.add(wg);
        var wing = { g: wg, side: side, pair: pr, pi: pi };
        wings.push(wing);
        TIERS.forEach(function (tr, ti) {
          for (var i = 0; i < tr.n; i++) {
            var t = i / (tr.n - 1);
            var L = tr.len * (ti === 0 ? 0.62 + 0.48 * t : ti === 1 ? 0.8 + 0.25 * t : 0.9 + 0.12 * t) * (pi === 1 ? 1.08 : pi === 2 ? 0.86 : 1);
            var mat = new T.MeshBasicMaterial({ map: featherTex[tr.tex], transparent: true, depthWrite: false, side: T.DoubleSide, opacity: 0 });
            var m = new T.Mesh(geoms[ti], mat);
            m.scale.set(1, L, 1); m.renderOrder = 10 + ti * 4 + (pi === 1 ? 2 : 0);
            var f = { m: m, wing: wing, ti: ti, t: t, L: L, i: i, open: lerp(-1.4, 0.28, t) + (ti ? -0.12 * ti : 0), root: { x: 0.12 + t * tr.arm * 1.22, y: -0.02 * ti, z: tr.z + t * 0.02 },
              mem: null, glow: 0, glowT: 0, gone: false, regrowAt: 0, grow: 1, jit: rnd() * 6.28 };
            m.position.set(f.root.x, f.root.y, f.root.z);
            m.userData.f = f;
            wg.add(m); feathers.push(f);
          }
        });
      });
    });
    // memory feathers: two per wing (a long primary and a secondary), up to the number of memories
    var slots = [];
    wings.forEach(function (w) {
      [[0, 0.75], [1, 0.38]].forEach(function (st) {
        var best = null, bd = 9;
        feathers.forEach(function (f) { if (f.wing === w && f.ti === st[0] && !f.mem) { var d = Math.abs(f.t - st[1]); if (d < bd) { bd = d; best = f; } } });
        if (best) slots.push(best);
      });
    });
    (memories || []).slice(0, slots.length).forEach(function (mem, k) {
      var f = slots[k]; f.mem = mem; f.m.material.map = featherTex[2];
      var sp = new T.Sprite(new T.SpriteMaterial({ map: sparkTex, transparent: true, depthWrite: false, opacity: 0, color: 0xffffff }));
      sp.scale.set(0.24, 0.24 / f.L, 1); sp.position.set(0, 0.96, 0.02); sp.renderOrder = 40; f.m.add(sp); f.spark = sp;
      memList.push(f);
    });
    var memMeshes = memList.map(function (f) { return f.m; });

    /* ── the storm: hundreds of small feathers spiralling slowly around the seraph (one draw call) ── */
    var STORM = 170, storm = [], stormGeo = featherGeo(0.13, 1);
    var stormMat = new T.MeshBasicMaterial({ map: featherTex[3], transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide });
    var stormMesh = new T.InstancedMesh(stormGeo, stormMat, STORM); stormMesh.renderOrder = 30; stormMesh.frustumCulled = false; root.add(stormMesh);
    for (var si = 0; si < STORM; si++) {
      storm.push({ a: rnd() * 6.283, r: 1.45 + Math.pow(rnd(), 0.8) * 3.1, y: (rnd() - 0.5) * 5.2, z: (rnd() - 0.5) * 2.4, w: (0.05 + rnd() * 0.08) * (rnd() < 0.85 ? 1 : -1),
        len: 0.18 + rnd() * 0.3, rx: rnd() * 6, ry: rnd() * 6, rz: rnd() * 6, sp: 0.4 + rnd() * 1.2, vx: 0, vy: 0, ox: 0, oy: 0, ph: rnd() * 6.28 });
    }
    var sM = new T.Matrix4(), sQ = new T.Quaternion(), sE = new T.Euler(), sP = new T.Vector3(), sS = new T.Vector3(), windP = new T.Vector3(), windOn = false;

    /* ── motes rising through the light ── */
    var MOTES = 90, mPos = new Float32Array(MOTES * 3), mCol = new Float32Array(MOTES * 3), motes = [];
    var MCOL = [[0.27, 0.41, 0.72], [0.49, 0.61, 0.82], [0.54, 0.59, 0.69]];
    for (var mi = 0; mi < MOTES; mi++) {
      var c3 = MCOL[mi % 3]; mCol.set(c3, mi * 3);
      motes.push({ x: (rnd() - 0.5) * 6, y: (rnd() - 0.5) * 5, z: (rnd() - 0.5) * 1.5, v: 0.003 + rnd() * 0.006, ph: rnd() * 6.28 });
    }
    var moteGeo = new T.BufferGeometry(); moteGeo.setAttribute('position', new T.BufferAttribute(mPos, 3)); moteGeo.setAttribute('color', new T.BufferAttribute(mCol, 3));
    var moteMat = new T.PointsMaterial({ map: dotTex, size: 0.045, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, alphaTest: 0.1 });
    var moteMesh = new T.Points(moteGeo, moteMat); moteMesh.renderOrder = 50; lean.add(moteMesh);

    /* ── loose feathers (plucked, burst, drifting) ── */
    var looseGeo = featherGeo(0.3, 1), loose = [];
    for (var li = 0; li < 46; li++) {
      var lm = new T.Mesh(looseGeo, new T.MeshBasicMaterial({ map: featherTex[li % 5 === 0 ? 1 : 0], transparent: true, depthWrite: false, side: T.DoubleSide, opacity: 0 }));
      lm.visible = false; lm.renderOrder = 60; scene.add(lm);
      loose.push({ m: lm, life: 0, max: 1, v: new T.Vector3(), spin: new T.Vector3(), ph: rnd() * 6.28, mem: false });
    }
    function spawnLoose(pos, vel, len, tex, quat, life) {
      var L = null; for (var i = 0; i < loose.length; i++) if (loose[i].life <= 0) { L = loose[i]; break; }
      if (!L) return null;
      L.m.position.copy(pos); L.m.scale.set(1, len, 1);
      if (quat) L.m.quaternion.copy(quat); else L.m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
      L.v.copy(vel); L.spin.set((rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.08);
      L.m.material.map = featherTex[tex]; L.m.material.needsUpdate = true;
      L.life = L.max = life || 3.2; L.m.visible = true;
      return L;
    }

    /* ── state ── */
    var running = false, raf = 0, last = 0, tAcc = 0, scrollP = 0;
    var layout = { x: 2, y: 0, s: 0.5 };
    var intro = reduceMotion ? null : { t0: (opts.introDelay || 0) + 0.2 };
    var fold = 0, foldT = 0, holdUntil = 0, holding = false, spreadKick = 0;
    var ray = new T.Raycaster(), ndc = new T.Vector2(-9, -9), pointer = { x: 0, y: 0, in: false }, hovered = null, pinned = null, pinUntil = 0, ptrType = 'mouse';
    var tilt = { x: 0, y: 0 }, tmpV = new T.Vector3(), tmpQ = new T.Quaternion(), tmpS = new T.Vector3();

    function screenOfLocal(obj, x, y, z) {
      tmpV.set(x, y, z); obj.localToWorld(tmpV); tmpV.project(camera);
      return { x: (tmpV.x + 1) / 2 * canvas.clientWidth, y: (1 - tmpV.y) / 2 * canvas.clientHeight };
    }
    function featherScreen(f) { return screenOfLocal(f.m, 0, 0.6, 0); }
    function centreScreen() { return screenOfLocal(lean, 0, 0, 0); }
    function haloRadiusPx() { var c = centreScreen(), e = screenOfLocal(lean, 0.95, 0, 0); return Math.hypot(e.x - c.x, e.y - c.y); }

    function showTip(f) {
      if (!tipEl) return;
      if (!f || !f.mem) { tipEl.classList.remove('show'); return; }
      tipEl.innerHTML = '<small>Feather · ' + esc(f.mem.date) + '</small><b>' + esc(f.mem.project) + '</b><span>' + esc(f.mem.label) + '</span><em>' + (pinned === f ? 'Tap again to pluck it and open the case file →' : 'Click to pluck this memory →') + '</em>';
      tipEl.classList.add('show');
    }
    function placeTip() {
      var f = pinned || hovered; if (!tipEl || !f || !f.mem) return;
      var p = featherScreen(f), w = canvas.clientWidth;
      var x = clamp(p.x + 26, 8, w - 268), y = clamp(p.y - 30, 80, canvas.clientHeight - 140);
      if (p.x + 294 > w) x = clamp(p.x - 286, 8, w - 268);
      tipEl.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    }
    function pick(e) {
      var r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      var live = memMeshes.filter(function (m) { return !m.userData.f.gone && m.visible; });
      var hits = ray.intersectObjects(live, false);
      if (hits.length) return hits[0].object.userData.f;
      // the wings keep breathing under a still cursor: a near miss still counts
      var best = null, bd = 34, px = e.clientX - r.left, py = e.clientY - r.top;
      memList.forEach(function (f) { if (f.gone) return; var s = featherScreen(f), d = Math.hypot(s.x - px, s.y - py); if (d < bd) { bd = d; best = f; } });
      return best;
    }
    function setHover(f) {
      if (f === hovered) return;
      hovered = f;
      if (f) chime(memList.indexOf(f), 0.7);
      if (!pinned || Date.now() > pinUntil) { pinned = null; showTip(f); }
      canvas.style.cursor = f ? 'pointer' : '';
    }

    function pluck(f) {
      if (!f || f.gone) return;
      f.m.updateMatrixWorld(true);
      f.m.matrixWorld.decompose(tmpV, tmpQ, tmpS);
      var pos = tmpV.clone(), q = tmpQ.clone(), len = tmpS.y;
      var L = spawnLoose(pos, new T.Vector3((rnd() - 0.5) * 0.01, 0.012, 0.02), len, 2, q, 2.6);
      if (L) L.mem = true;
      f.gone = true; f.m.visible = false; f.regrowAt = tAcc + 5.5; f.grow = 0;
      pinned = null; hovered = null; showTip(null);
      chime(memList.indexOf(f) + 2, 1);
      var s = featherScreen(f), cr = canvas.getBoundingClientRect();
      if (opts.onRelease) opts.onRelease(cr.left + s.x, cr.top + s.y);
      for (var k = 0; k < 8; k++) emitMote(pos);
      if (onOpen) setTimeout(function () { onOpen(f.mem.id); }, 650);
    }
    function emitMote(at) {
      var m = motes[(Math.random() * MOTES) | 0];
      var local = lean.worldToLocal(at.clone());
      m.x = local.x + (rnd() - 0.5) * 0.3; m.y = local.y + (rnd() - 0.5) * 0.3; m.z = local.z; m.v = 0.01 + rnd() * 0.01;
    }
    /* wings fold shut around the halo, then open in a flurry */
    function closeWings(ms) { if (reduceMotion) return; foldT = 1; holdUntil = performance.now() + (ms || 1400); pinned = null; hovered = null; showTip(null); }
    function openWings(withBurst) {
      foldT = 0; holdUntil = 0; holding = false;
      if (withBurst) burst();
    }
    /* a single great wingbeat: all six wings sweep down and back, a ring of light goes out,
       the storm gusts outward and the rose window flares */
    var beatAt = -9, nextIdleBeat = 9;
    function wingbeat(k) {
      if (reduceMotion || fold > 0.3) return;
      beatAt = tAcc; shockT = 0; roseBoost = Math.max(roseBoost, k);
      storm.forEach(function (f) { var d = Math.hypot(f.r, f.y) || 1; f.vx += 0.035 * k * (1.6 + rnd()); f.vy += (f.y / d) * 0.02 * k; });
      if (k >= 1) { burst(); chime(1, 0.7); setTimeout(function () { chime(3, 0.55); }, 110); }
    }
    function burst() {
      spreadKick = 1;
      var c = new T.Vector3(); lean.getWorldPosition(c);
      var s = lean.getWorldScale(new T.Vector3()).x;
      for (var k = 0; k < 26; k++) {
        var a = k / 26 * Math.PI * 2 + rnd() * 0.2, sp = 0.035 + rnd() * 0.03;
        spawnLoose(c.clone().add(new T.Vector3(Math.cos(a) * 1.1 * s, Math.sin(a) * 1.1 * s, 0.2)), new T.Vector3(Math.cos(a) * sp, Math.sin(a) * sp + 0.01, 0.02 + rnd() * 0.03), (0.35 + rnd() * 0.4) * s, rnd() < 0.2 ? 1 : 0, null, 2.4 + rnd() * 1.4);
      }
      chime(0, 0.8); setTimeout(function () { chime(2, 0.6); }, 90); setTimeout(function () { chime(4, 0.5); }, 180);
    }

    /* ── input ── */
    window.addEventListener('pointermove', function (e) {
      if (!running) return;
      ptrType = e.pointerType || 'mouse';
      var r = canvas.getBoundingClientRect();
      pointer.in = e.clientY >= r.top && e.clientY <= r.bottom;
      pointer.x = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1); pointer.y = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      if (pressAt && Math.hypot(e.clientX - pressAt.x, e.clientY - pressAt.y) > 10) { clearTimeout(pressTimer); pressAt = null; }
      if (pointer.in) {   // where the pointer is in the formation's plane: the storm parts around it
        var rr0 = canvas.getBoundingClientRect();
        ndc.set(((e.clientX - rr0.left) / rr0.width) * 2 - 1, -((e.clientY - rr0.top) / rr0.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        if (ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 0, 1), 0), windP)) { root.worldToLocal(windP); windOn = true; }
      } else windOn = false;
      if (!pointer.in || fold > 0.3) { setHover(null); return; }
      setHover(pick(e));
    }, { passive: true });
    var pressAt = null, pressTimer = 0, suppressClick = false;
    canvas.addEventListener('pointerdown', function (e) {
      ptrType = e.pointerType || 'mouse';
      pressAt = { x: e.clientX, y: e.clientY }; clearTimeout(pressTimer);
      var c = centreScreen(), r = canvas.getBoundingClientRect();
      var inHalo = Math.hypot(e.clientX - r.left - c.x, e.clientY - r.top - c.y) < haloRadiusPx() * 1.25;
      pressTimer = setTimeout(function () {
        pressAt = null; suppressClick = true; holding = true; closeWings(2400);
      }, inHalo ? 260 : 650);
    });
    function endPress() {
      clearTimeout(pressTimer); pressAt = null;
      if (holding) { holding = false; openWings(true); }
    }
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { canvas.addEventListener(ev, endPress); });
    canvas.addEventListener('click', function (e) {
      if (suppressClick) { suppressClick = false; return; }
      if (fold > 0.3) return;
      var f = pick(e) || hovered;   // the wings keep breathing: the feather you are reading still counts
      if (f) {
        if (ptrType === 'mouse' || pinned === f) pluck(f);
        else { pinned = f; pinUntil = Date.now() + 4000; showTip(f); f.glowT = 1; chime(memList.indexOf(f), 0.8); }
      } else wingbeat(1);
    });
    canvas.addEventListener('dblclick', function (e) { e.preventDefault(); closeWings(1200); });
    canvas.addEventListener('contextmenu', function (e) { if (fold > 0.2) e.preventDefault(); });

    function resize() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      var halfW = Math.tan(camera.fov * Math.PI / 360) * camera.position.z * camera.aspect;
      layout = w >= 960 ? { x: Math.min(halfW * 0.4, 2.3), y: 0.02, s: Math.min(0.8, halfW * 0.98 / 3.4) } : { x: 0, y: 0.95, s: Math.min(0.6, halfW / 2.9) };
    }
    window.addEventListener('resize', resize);

    /* ── frame ── */
    function frame(now) {
      if (running) raf = requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      if (!reduceMotion) tAcc += dt;
      var t = tAcc;
      if (holdUntil && !holding && now > holdUntil) openWings(true);
      if (holding && holdUntil && now > holdUntil) { holding = false; openWings(true); }
      fold += (foldT - fold) * (foldT > fold ? 0.09 : 0.07);
      spreadKick *= 0.94;

      // intro: halo draws, then pairs unfurl from the top
      var it = intro ? t - intro.t0 : 99;
      var haloP = reduceMotion ? 1 : ease(it / 0.9);
      haloGeo.setDrawRange(0, Math.floor(haloFull * haloP / 6) * 6);
      var vis = 1 - scrollP * 0.85;
      halo.material.opacity = vis; haloCore.material.opacity = vis * 0.9;
      var bright = clamp(it / 1.2, 0, 1);
      glow.material.opacity = 0.95 * bright * vis; rays.material.opacity = 0.32 * bright * vis * (1 - fold * 0.5);
      rosary.material.opacity = 0.7 * bright * vis; moon.material.opacity = bright * vis;
      // the trilune in orbit: the waxing and waning moons circle the halo on a tilted ellipse;
      // holding the halo draws them into the full moon, so the three are briefly one
      crescents.forEach(function (c, i) {
        var rise = reduceMotion ? 1 : ease((it - 1.3) / 1.3), sd = c.userData.side;
        var th = (reduceMotion ? 0 : t * 0.22) + (sd > 0 ? 0 : Math.PI), orR = (1.78 - 0.25 * Math.sin(t * 0.3)) * (1 - fold * 0.92) * rise;
        c.position.set(Math.cos(th) * orR, Math.sin(th) * orR * 0.34 + (1 - rise) * -1.2, 0.3 + Math.sin(th) * 0.45);
        c.rotation.z = Math.sin(t * 0.5 + i) * 0.06;
        var sc0 = 1 - fold * 0.35 + Math.sin(th) * 0.12; c.scale.set(sc0, sc0, 1);
        c.material.opacity = rise * vis;
      });
      // pillars of light descend first, then breathe; the wings opening makes them brighter
      var pillarIn = reduceMotion ? 1 : ease(it / 0.9);
      pillars.forEach(function (p, i) {
        var d = p.userData; p.position.x = d.x + Math.sin(t * 0.18 + d.ph) * 0.18; p.position.y = (1 - pillarIn) * 7;
        p.rotation.z = 0.12 - i * 0.05 + Math.sin(t * 0.13 + d.ph) * 0.04;
        p.material.opacity = d.a * pillarIn * vis * (0.55 + 0.25 * Math.sin(t * 0.5 + d.ph) + 0.3 * (1 - fold) + roseBoost * 0.3);
      });
      // the rose window traces itself outward, turns slowly, and flares with each wingbeat
      roseBoost *= 0.96;
      var roseIn = reduceMotion ? 1 : ease((it - 0.45) / 1.8);
      roseGeo.setDrawRange(0, Math.floor(roseN * roseIn / 2) * 2);
      roseG.rotation.z = reduceMotion ? 0 : t * 0.012; roseG.rotation.x = tilt.x * 0.3; roseG.rotation.y = tilt.y * 0.3;
      roseMat.opacity = vis * (0.42 + roseBoost * 0.45 + fold * 0.2) * (1 - scrollP * 0.6);
      // crown and shockwave
      crownG.rotation.z = reduceMotion ? 0 : -t * 0.09;
      crownRing.material.opacity = 0.5 * bright * vis;
      crownStars.forEach(function (st, i) { st.material.opacity = bright * vis * (0.5 + 0.5 * Math.sin(t * 2.2 + i)); });
      shockT += dt;
      var sp0 = clamp(shockT / 1.4, 0, 1); shock.scale.setScalar(0.9 + sp0 * 5.5); shock.material.opacity = (1 - sp0) * 0.55 * vis;
      // idle: now and then the seraph beats its wings on its own
      if (!reduceMotion && it > 3 && t > nextIdleBeat && fold < 0.1 && !holding) { wingbeat(0.6); nextIdleBeat = t + 8 + Math.random() * 4; }
      // the storm
      var stormIn = reduceMotion ? 1 : ease((it - 1.6) / 1.6);
      stormMat.opacity = 0.85 * stormIn * vis;
      storm.forEach(function (f, k) {
        if (!reduceMotion) {
          f.a += f.w * dt * (1 + roseBoost * 1.5); f.r += f.vx; f.y += f.vy + scrollP * 0.012;
          f.vx *= 0.95; f.vy *= 0.95; f.r += (f.home || (f.home = f.r) ? (f.home - f.r) * 0.004 : 0);
          if (f.y > 3) f.y = -3; if (f.y < -3) f.y = 3;
          f.rx += 0.008 * f.sp; f.ry += 0.011 * f.sp;
        }
        var px = Math.cos(f.a) * f.r, pz = f.z + Math.sin(f.a) * 0.9, py = f.y + Math.sin(t * 0.6 + f.ph) * 0.08;
        if (windOn && !reduceMotion) {   // the pointer parts the storm like a breath
          var dx = px - windP.x, dy = py - windP.y, dd = Math.hypot(dx, dy);
          if (dd < 1.1 && dd > 0.001) { var push = (1.1 - dd) * 0.05; f.ox += dx / dd * push; f.oy += dy / dd * push; }
        }
        f.ox *= 0.94; f.oy *= 0.94;
        sP.set(px + f.ox, py + f.oy, pz);
        sE.set(f.rx, f.ry, f.rz + f.a); sQ.setFromEuler(sE);
        var grow = stormIn; sS.set(grow, f.len * grow, grow);
        sM.compose(sP, sQ, sS); stormMesh.setMatrixAt(k, sM);
      });
      stormMesh.instanceMatrix.needsUpdate = true;
      rays.rotation.z = t * 0.03; rosary.rotation.z = -t * 0.05;
      halo.rotation.z = Math.sin(t * 0.4) * 0.05;

      root.position.set(layout.x, layout.y + scrollP * 1.4, 0);
      root.scale.setScalar(layout.s * (1 + scrollP * 0.15));
      var tx = pointer.in ? pointer.x * 0.28 : Math.sin(t * 0.2) * 0.08, ty = pointer.in ? pointer.y * 0.18 : 0;
      tilt.x += (ty - tilt.x) * 0.05; tilt.y += (tx - tilt.y) * 0.05;
      lean.rotation.set(tilt.x, tilt.y, 0);
      lean.position.y = Math.sin(t * 0.7) * 0.06;

      wings.forEach(function (w) {
        var pi = w.pi, open = reduceMotion ? 1 : ease((it - 0.55 - pi * 0.22) / 1.1);
        var breath = Math.sin(t * 0.9 + w.pair.ph);
        var P = w.pair, flyBeat = pi === 1 ? Math.sin(t * 3.2) * 0.12 * fold : 0;   // the flying pair keeps beating
        var bp = (t - beatAt) / 0.95, beat = bp > 0 && bp < 1 ? Math.sin(bp * Math.PI) * (bp < 0.45 ? 1 : 0.7) : 0;
        var arm = P.ang * (1 - fold) + P.wrap * fold + breath * 0.045 * (1 - fold) + flyBeat + (1 - open) * -0.9 - beat * 0.42 * (1 - fold);
        w.g.position.set(w.side * (0.62 - 0.12 * fold), P.y + P.wy * fold, 0.02 * pi + P.wz * fold);
        w.g.rotation.set(0, -w.side * fold * 0.18, w.side * arm);   // mirrored wings turn the mirrored way
        w.g.scale.set(w.side * (0.35 + 0.65 * open), 0.35 + 0.65 * open, 1);
        w.spread = clamp(open * (0.94 + 0.06 * breath) * (1 - fold * P.ws) + spreadKick * 0.12 + beat * 0.12, 0, 1.15);
        w.open = open;
      });
      feathers.forEach(function (f) {
        var w = f.wing, mid = -0.6;
        var a = mid + (f.open - mid) * w.spread + Math.sin(t * 1.7 + f.jit) * 0.025 * w.open;
        if (f.gone && t > f.regrowAt) { f.gone = false; f.m.visible = true; f.grow = 0; }
        if (!f.gone && f.grow < 1) f.grow = Math.min(1, f.grow + dt * 1.2);
        f.glow += (((hovered === f || pinned === f) ? 1 : 0) - f.glow) * 0.15;
        f.m.rotation.set(f.glow * 0.25, 0, a - Math.PI / 2);
        var sc = ease(f.grow) * (1 + f.glow * 0.12);
        f.m.scale.set(sc * (1 + f.glow * 0.2), f.L * sc, sc);
        f.m.position.z = f.root.z + f.glow * 0.25;
        f.m.material.opacity = vis * clamp(w.open * 1.4, 0, 1);
        if (f.spark) f.spark.material.opacity = vis * w.open * (0.45 + 0.35 * Math.sin(t * 2.4 + f.jit) + f.glow * 0.6) * (1 - fold);
      });

      // motes
      for (var i = 0; i < MOTES; i++) {
        var m = motes[i];
        if (!reduceMotion) { m.y += m.v; m.x += Math.sin(t * 0.8 + m.ph) * 0.002; }
        if (m.y > 2.8) { m.y = -2.6; m.x = (rnd() - 0.5) * 6; m.v = 0.003 + rnd() * 0.006; }
        mPos[i * 3] = m.x; mPos[i * 3 + 1] = m.y; mPos[i * 3 + 2] = m.z;
      }
      moteGeo.attributes.position.needsUpdate = true;
      moteMat.opacity = 0.75 * bright * vis;

      // loose feathers: drift down, sway, spin, fade
      loose.forEach(function (L) {
        if (L.life <= 0) return;
        L.life -= dt;
        L.v.y -= 0.0006; L.v.multiplyScalar(0.985);
        L.m.position.add(L.v); L.m.position.x += Math.sin(t * 2.2 + L.ph) * 0.004;
        L.m.rotation.x += L.spin.x; L.m.rotation.y += L.spin.y; L.m.rotation.z += L.spin.z + Math.sin(t * 2 + L.ph) * 0.01;
        L.m.material.opacity = clamp(L.life / L.max * 2, 0, 1) * (L.mem ? 1 : 0.9);
        if (L.life <= 0) L.m.visible = false;
      });
      // scrolling away: feathers peel off upward
      if (scrollP > 0.15 && !reduceMotion && Math.random() < scrollP * 0.25) {
        var c = new T.Vector3(); lean.getWorldPosition(c);
        spawnLoose(c.add(new T.Vector3((rnd() - 0.5) * 3 * layout.s, (rnd() - 0.5) * 2 * layout.s, 0.3)), new T.Vector3((rnd() - 0.5) * 0.01, 0.02 + rnd() * 0.02, 0.02), 0.3 * layout.s + rnd() * 0.15, 0, null, 2);
      }
      placeTip();
      renderer.render(scene, camera);
    }
    function start() { if (running) return; resize(); running = true; last = 0; raf = requestAnimationFrame(frame); }
    function stop() { running = false; cancelAnimationFrame(raf); setHover(null); if (tipEl) tipEl.classList.remove('show'); }

    resize();
    if (reduceMotion) { running = true; frame(performance.now()); running = false; cancelAnimationFrame(raf); }

    return {
      start: function () { if (reduceMotion) { resize(); frame(performance.now()); return; } start(); },
      stop: stop,
      resize: resize,
      setScroll: function (p) { scrollP = clamp(p, 0, 1); },
      burst: burst,
      remember: function () { closeWings(1400); },
      count: function () { return memList.length; },
      state: function () { return { fold: +fold.toFixed(3), foldTarget: foldT, plucked: memList.filter(function (f) { return f.gone; }).length, running: running }; },
      wingbeat: function () { wingbeat(1); },
      memoryPoints: function () { var cr = canvas.getBoundingClientRect(); return memList.map(function (f) { var s = featherScreen(f); return { x: cr.left + s.x, y: cr.top + s.y, id: f.mem.id }; }); },
      centre: function () { var cr = canvas.getBoundingClientRect(), c = centreScreen(); return { x: cr.left + c.x, y: cr.top + c.y }; }
    };
  }

  /* ═══════════════════════ DOVES: A SMALL WHITE FLOCK ═══════════════════════ */
  function doves(canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext('2d'); if (!ctx) return null;
    var W = 0, H = 0, dpr = 1, running = false, raf = 0, last = 0, t = 0;
    var WING = new Path2D('M0 0 C 2 -10, -1 -20, -9 -31 C -11 -28, -13 -27, -16 -27 C -15 -24, -17 -22, -20 -22 C -18 -18, -20 -16, -23 -15 C -19 -11, -15 -6, -11 0 Z');
    var FEATHER = new Path2D('M0 10 C 1 6, 3 1, 2.4 -4 C 2 -8, .6 -10, 0 -11 C -.6 -10, -2.2 -7, -2.6 -3 C -3 1, -1 6, 0 10 Z');
    var flock = [], drops = [], mouse = { x: -999, y: -999 };
    function rect() { return { w: innerWidth, h: innerHeight }; }
    function randTarget() {
      var r = rect(), avoid = opts.avoid ? opts.avoid() : [], p;
      for (var k = 0; k < 12; k++) {
        p = { x: 40 + Math.random() * (r.w - 80), y: 90 + Math.random() * (r.h - 180) };
        if (!avoid.some(function (a) { return p.x > a.left - 30 && p.x < a.right + 30 && p.y > a.top - 30 && p.y < a.bottom + 30; })) break;
      }
      return p;
    }
    function make(i) {
      var r = rect();
      return { x: Math.random() * r.w, y: 80 + Math.random() * (r.h - 160), vx: (Math.random() < 0.5 ? -1 : 1) * 60, vy: 0, k: 0.75 + Math.random() * 0.45, ph: Math.random() * 6.28, rate: 7 + Math.random() * 3,
        target: randTarget(), tUntil: 0, mode: 'fly', perch: null, perchUntil: 0, glide: 0, attractUntil: 0, orbit: Math.random() * 6.28, i: i, nextPerch: 8 + Math.random() * 20 };
    }
    for (var i = 0; i < 7; i++) flock.push(make(i));

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    }
    function step(d, dt) {
      if (d.mode === 'perch') {
        var r = d.perch && d.perch.el.getBoundingClientRect();
        if (!r || r.bottom < 60 || r.top > H - 20 || t > d.perchUntil) { d.mode = 'fly'; d.perch = null; d.vy = -90; d.vx = (Math.random() < 0.5 ? -1 : 1) * 70; d.target = randTarget(); d.nextPerch = t + 14 + Math.random() * 20; return; }
        d.x = r.left + d.perch.fx * r.width; d.y = r.top - 6 * d.k; d.ph += dt * 0.5; return;
      }
      var tgt = d.target;
      if (t < d.attractUntil) { d.orbit += dt * 1.6; tgt = { x: d.attract.x + Math.cos(d.orbit) * 46, y: d.attract.y + Math.sin(d.orbit) * 22 - 20 }; }
      else if (d.mode === 'land') tgt = { x: d.perch.el.getBoundingClientRect().left + d.perch.fx * d.perch.el.getBoundingClientRect().width, y: d.perch.el.getBoundingClientRect().top - 6 * d.k };
      var dx = tgt.x - d.x, dy = tgt.y - d.y, dist = Math.hypot(dx, dy) || 1;
      var sp = (d.mode === 'land' ? Math.min(110, 30 + dist * 1.2) : 95) * (0.85 + d.k * 0.2);
      var ax = dx / dist * sp - d.vx, ay = dy / dist * sp - d.vy;
      flock.forEach(function (o) { if (o === d || o.mode === 'perch') return; var ex = d.x - o.x, ey = d.y - o.y, e2 = ex * ex + ey * ey; if (e2 < 3600 && e2 > 1) { ax += ex / Math.sqrt(e2) * 40; ay += ey / Math.sqrt(e2) * 40; } });
      var mx = d.x - mouse.x, my = d.y - mouse.y, m2 = mx * mx + my * my;   // shy of the cursor
      if (m2 < 9000) { ax += mx / Math.sqrt(m2 + 1) * 160; ay += my / Math.sqrt(m2 + 1) * 160; }
      d.vx += ax * dt * 1.4; d.vy += ay * dt * 1.4;
      var v = Math.hypot(d.vx, d.vy), vmax = 150; if (v > vmax) { d.vx *= vmax / v; d.vy *= vmax / v; }
      d.x += d.vx * dt; d.y += d.vy * dt;
      d.glide = clamp(d.glide + ((d.vy > 15 || (Math.sin(t * 0.3 + d.i) > 0.55)) ? dt : -dt) * 2, 0, 1);
      d.ph += dt * d.rate * (1 - d.glide * 0.85);
      if (d.mode === 'land' && dist < 8) { d.mode = 'perch'; d.perchUntil = t + 3 + Math.random() * 3; d.vx = d.vx >= 0 ? 1 : -1; d.vy = 0; return; }
      if (d.mode === 'fly' && (dist < 50 || t > d.tUntil)) { d.target = randTarget(); d.tUntil = t + 6 + Math.random() * 6; }
      if (d.mode === 'fly' && t > d.nextPerch && opts.perches) {
        var ps = opts.perches().filter(function (r) { return r.rect.top > 90 && r.rect.top < H - 60 && r.rect.width > 60; });
        var taken = flock.some(function (o) { return o.mode !== 'fly' && o !== d; });
        if (ps.length && !taken) { var p = ps[(Math.random() * ps.length) | 0]; d.perch = { el: p.el, fx: 0.15 + Math.random() * 0.7 }; d.mode = 'land'; }
        else d.nextPerch = t + 10;
      }
      // a dove that wandered off-screen comes back in
      if (d.x < -80) d.x = W + 60; if (d.x > W + 80) d.x = -60; if (d.y < -60) d.vy += 40; if (d.y > H + 60) d.vy -= 40;
      if (!reduceMotion && d.glide < 0.3 && Math.random() < dt * 0.05 && drops.length < 14) drops.push({ x: d.x, y: d.y + 4, vx: d.vx * 0.1, vy: 12, r: Math.random() * 6, vr: (Math.random() - 0.5) * 2, life: 6, k: 0.8 + Math.random() * 0.5, ph: Math.random() * 6 });
    }
    function drawDove(d) {
      var dir = d.vx >= 0 ? 1 : -1, k = d.k;
      ctx.save(); ctx.translate(d.x, d.y); ctx.scale(dir * k, k);
      if (d.mode !== 'perch') ctx.rotate(clamp(d.vy / 260, -0.45, 0.45));
      ctx.lineJoin = 'round'; ctx.lineWidth = 1.1 / k;
      ctx.shadowColor = 'rgba(31,33,50,.22)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
      var f = d.mode === 'perch' ? 0 : Math.sin(d.ph) * (1 - d.glide) + d.glide * 0.55;
      function wing(dx, fill, alpha) {
        if (d.mode === 'perch') return;
        ctx.save(); ctx.translate(dx, -2); ctx.rotate(-0.3);
        var sy = f >= 0 ? Math.max(0.12, f) : Math.min(-0.12, f);
        ctx.scale(1, sy); ctx.globalAlpha = alpha;
        ctx.fillStyle = fill; ctx.strokeStyle = '#8A97B1'; ctx.fill(WING); ctx.stroke(WING);
        ctx.restore(); ctx.globalAlpha = 1;
      }
      wing(5, '#EBEFF5', 0.95);                                       // far wing
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#8A97B1';
      ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-25, -4); ctx.lineTo(-27, 1); ctx.lineTo(-25, 5); ctx.closePath(); ctx.fill(); ctx.stroke();   // tail
      ctx.beginPath(); ctx.ellipse(0, 0, 13, 6.5, -0.08, 0, 6.283); ctx.fill(); ctx.stroke();                     // body
      ctx.beginPath(); ctx.arc(12, -4.5, 5, 0, 6.283); ctx.fill(); ctx.stroke();                                    // head
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.fillStyle = '#7C9CD0'; ctx.beginPath(); ctx.moveTo(16.4, -5.4); ctx.lineTo(20.5, -4); ctx.lineTo(16.4, -2.8); ctx.closePath(); ctx.fill();   // beak
      ctx.fillStyle = '#1F2132'; ctx.beginPath(); ctx.arc(13.6, -5.4, 0.95, 0, 6.283); ctx.fill();               // eye
      if (d.mode === 'perch') {
        ctx.fillStyle = '#EBEFF5'; ctx.strokeStyle = '#8A97B1';
        ctx.beginPath(); ctx.ellipse(-3, -1, 10, 4.2, 0.12, 0, 6.283); ctx.fill(); ctx.stroke();                // folded wing
        ctx.strokeStyle = '#7C9CD0'; ctx.beginPath(); ctx.moveTo(1, 6); ctx.lineTo(1, 9.5); ctx.moveTo(4, 6); ctx.lineTo(4.5, 9.5); ctx.stroke();
      } else wing(1, '#FFFFFF', 1);                                    // near wing
      ctx.restore();
    }
    function draw(dt) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      for (var j = drops.length - 1; j >= 0; j--) {
        var p = drops[j]; p.life -= dt;
        if (p.life <= 0) { drops.splice(j, 1); continue; }
        p.vx *= 0.98; p.x += (p.vx + Math.sin(t * 1.8 + p.ph) * 14) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r + Math.sin(t * 1.8 + p.ph) * 0.5); ctx.scale(p.k * Math.cos(t * 2 + p.ph), p.k);
        ctx.globalAlpha = Math.min(1, p.life / 2) * 0.85;
        ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#8A97B1'; ctx.lineWidth = 0.8; ctx.fill(FEATHER); ctx.stroke(FEATHER);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      flock.forEach(drawDove);
    }
    function frame(now) {
      if (running) raf = requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      if (!reduceMotion) { t += dt; flock.forEach(function (d) { step(d, dt); }); }
      draw(dt);
    }
    window.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    window.addEventListener('resize', function () { if (running) resize(); });
    resize();
    return {
      start: function () { if (running) return; resize(); running = true; last = 0; if (reduceMotion) { running = false; draw(0); return; } raf = requestAnimationFrame(frame); },
      stop: function () { running = false; cancelAnimationFrame(raf); },
      attract: function (x, y) {   // the two nearest doves come to see the released memory
        flock.filter(function (d) { return d.mode !== 'perch'; }).sort(function (a, b) { return Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y); }).slice(0, 2)
          .forEach(function (d) { d.attract = { x: x, y: y }; d.attractUntil = t + 4.5; d.mode = 'fly'; d.perch = null; });
      },
      positions: function () { return flock.map(function (d) { return { x: Math.round(d.x), y: Math.round(d.y), mode: d.mode }; }); },
      running: function () { return running; }
    };
  }

  /* ═══════════════════════ HYMN STAFF: PROJECTS AS NOTES ═══════════════════════
     A five-line staff drawn as a ribbon that waves and twists in 3D. Every
     project is a note; the three categories are the hymn's three movements:
       I   Long-Term  · whole notes (round, like full moons)
       II  Academic   · half notes
       III Casual     · quarter and eighth notes
     The staff opens with the trilune in place of a clef. In focus mode a
     soft playhead sings through the hymn (chimes only if sound is on). */
  function hymnStaff(canvas, tip, projects, onPick, getCenter) {
    var ctx = canvas.getContext('2d');
    var MOVE = [['longterm', 'I', 'Long-Term', 'Whole note'], ['academic', 'II', 'Academic', 'Half note'], ['casual', 'III', 'Casual', 'Quarter note']];
    var LABEL = { longterm: 'Long-Term', academic: 'Academic', casual: 'Casual' };
    var G = 0.27, SP = 1.6, notes = [], byId = {}, bars = [], titles = [], u = 1.5;
    bars.push({ u: 0.15, kind: 'start' });
    MOVE.forEach(function (mv, mi) {
      var list = projects.filter(function (p) { return p.category === mv[0]; });
      titles.push({ u: u - 0.35, text: mv[1] + '  ·  ' + mv[2], cat: mv[0] });
      list.forEach(function (p, i) {
        var k = notes.length;
        var pitch = Math.max(-5, Math.min(5, Math.round(Math.sin(k * 0.92) * 3 + Math.sin(k * 0.37 + 1) * 2)));   // a gentle melody
        var kind = mv[0] === 'longterm' ? 'whole' : mv[0] === 'academic' ? 'half' : (i % 2 ? 'eighth' : 'quarter');
        var n = { p: p, cat: mv[0], kind: kind, name: mv[3], u: u, pitch: pitch, idx: k, sx: -999, sy: -999, sr: 0, z: 9, flash: 0, sung: -1 };
        notes.push(n); byId[p.id] = n; u += SP;
      });
      bars.push({ u: u - SP * 0.45, kind: mi === MOVE.length - 1 ? 'end' : 'double' });
      u += 0.5;
    });
    var U_END = u;
    var motes = []; for (var m = 0; m < 46; m++) motes.push({ x: Math.random(), y: Math.random(), a: Math.random() * 6.28, r: 0.6 + Math.random() * 1.4, v: 0.002 + Math.random() * 0.006, mag: Math.random() < 0.2 });

    var W = 0, H = 0, dpr = 1, running = false, raf = 0, t = 0, last = 0, zoom = 1, filter = 'all', hover = null, hl = null, hlEl = null;
    var mode = 'ambient', modeT = 0, cx = 0, cy = 0, centered = false, scroll = 5, scrollV = 0, dragging = false, play = 0, loop = 0;

    /* the ribbon: centre line, twist, and the five lines */
    function frameAt(uu) {
      var x = (uu - scroll) * 1.0;
      var y = Math.sin(uu * 0.3 + t * 0.35) * 0.26;
      var z = Math.sin(uu * 0.2 - t * 0.22) * 0.9;
      var th = 0.12 + Math.sin(uu * 0.17 + t * 0.2) * 0.28;
      return { x: x, y: y, z: z, ny: Math.cos(th), nz: Math.sin(th) };
    }
    function at(uu, o) { var f = frameAt(uu); return project(f.x, f.y + f.ny * o, f.z + f.nz * o); }
    function project(x, y, z) {
      var zc = 6 - z; if (zc < 1) return null;
      var f = Math.min(W * 0.5, H * 0.95) * zoom * (0.82 + 0.18 * modeT);
      return { x: cx + x * f / zc, y: cy - y * f / zc, s: f / zc, z: zc };
    }
    function alphaFor(cat) { return filter === 'all' || filter === cat ? 1 : 0.13; }
    function edgeFade(px) { var d = Math.abs(px - cx) / (W * 0.5); return clamp((1.08 - d) / 0.3, 0, 1); }

    function drawTrilune(x, y, s, A) {
      ctx.save(); ctx.translate(x, y); ctx.globalAlpha = A;
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 2.4); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, s * 2.4, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#7C9CD0'; ctx.lineWidth = Math.max(1, s * 0.09); ctx.beginPath(); ctx.arc(0, 0, s * 0.95, 0, 6.283); ctx.stroke();
      var mg = ctx.createRadialGradient(-s * 0.2, -s * 0.2, 0, 0, 0, s * 0.62); mg.addColorStop(0, '#FFFFFF'); mg.addColorStop(1, '#C6D1E2');
      ctx.fillStyle = mg; ctx.strokeStyle = '#1F2132'; ctx.lineWidth = Math.max(0.8, s * 0.05);
      ctx.beginPath(); ctx.arc(0, 0, s * 0.62, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1F2132';
      [-1, 1].forEach(function (d) {   // waxing on the left, waning on the right
        var c = d * s * 1.55, R = s * 0.55;
        ctx.beginPath(); ctx.moveTo(c, -R);
        ctx.arc(c, 0, R, -Math.PI / 2, Math.PI / 2, d > 0);
        ctx.ellipse(c, 0, R * 0.42, R, 0, Math.PI / 2, -Math.PI / 2, d < 0);
        ctx.fill();
      });
      ctx.restore(); ctx.globalAlpha = 1;
    }
    function draw() {
      if (!W || !H) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var amb = 0.55 + 0.45 * modeT;
      // a soft band of light behind the hymn
      var band = ctx.createLinearGradient(0, cy - H * 0.32, 0, cy + H * 0.32);
      band.addColorStop(0, 'rgba(255,255,255,0)'); band.addColorStop(0.5, 'rgba(255,255,255,' + 0.7 * amb + ')'); band.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = band; ctx.fillRect(0, cy - H * 0.32, W, H * 0.64);
      motes.forEach(function (o) {
        if (!reduceMotion) { o.y -= o.v * 0.016; if (o.y < 0) o.y += 1; }
        var a = amb * (0.15 + 0.5 * Math.abs(Math.sin(t * 0.8 + o.a)));
        ctx.fillStyle = o.mag ? 'rgba(124,156,208,' + a * 0.8 + ')' : 'rgba(138,151,177,' + a + ')';
        ctx.beginPath(); ctx.arc(o.x * W, o.y * H, o.r, 0, 6.283); ctx.fill();
      });
      var u0 = Math.max(0.15, scroll - 9), u1 = Math.min(U_END - 0.2, scroll + 9), uu, k;
      // staff: five lines along the ribbon
      for (k = -2; k <= 2; k++) {
        var prev = null;
        for (uu = u0; uu <= u1 + 0.001; uu += 0.1) {
          var p = at(uu, k * G);
          if (p && prev) {
            var a = 0.62 * amb * edgeFade(p.x) * clamp(4.5 / p.z, 0.55, 1.2);
            if (a > 0.01) { ctx.strokeStyle = 'rgba(31,33,50,' + a + ')'; ctx.lineWidth = Math.max(0.9, p.s * 0.008); ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(p.x, p.y); ctx.stroke(); }
          }
          prev = p;
        }
      }
      // barlines
      bars.forEach(function (b) {
        var top = at(b.u, 2 * G), bot = at(b.u, -2 * G); if (!top || !bot) return;
        var a = amb * edgeFade(top.x); if (a < 0.02) return;
        ctx.strokeStyle = 'rgba(31,33,50,' + 0.75 * a + ')';
        var lines = b.kind === 'start' ? [[0, 1.2]] : b.kind === 'double' ? [[-0.05, 1], [0.05, 1]] : [[-0.07, 1], [0.03, 3.5]];
        lines.forEach(function (l) {
          var t2 = at(b.u + l[0], 2 * G), b2 = at(b.u + l[0], -2 * G); if (!t2 || !b2) return;
          ctx.lineWidth = Math.max(1, t2.s * 0.006 * l[1]); ctx.beginPath(); ctx.moveTo(t2.x, t2.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
        });
      });
      // the trilune in place of a clef
      var clef = at(0.75, 0);
      if (clef) drawTrilune(clef.x, clef.y, clef.s * 0.24, amb * edgeFade(clef.x));
      // movement titles
      titles.forEach(function (ti) {
        var p = at(ti.u, 2 * G + 0.5); if (!p) return;
        var a = amb * edgeFade(p.x) * alphaFor(ti.cat); if (a < 0.03) return;
        ctx.font = 'italic 600 ' + Math.round(clamp(p.s * 0.17, 15, 26)) + 'px "Cormorant Garamond", Georgia, serif';
        ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(79,110,166,' + a + ')'; ctx.fillText(ti.text, p.x, p.y);
      });
      // playhead (focus mode)
      if (modeT > 0.05 && !reduceMotion) {
        var ph = at(play, 0), pt = at(play, 2 * G + 0.35), pb = at(play, -2 * G - 0.35);
        if (ph && pt && pb) {
          var pa = modeT * edgeFade(ph.x);
          // a feathered beam of light, fading at both ends
          var len = Math.hypot(pb.x - pt.x, pb.y - pt.y) || 1;
          ctx.save(); ctx.translate((pt.x + pb.x) / 2, (pt.y + pb.y) / 2); ctx.rotate(Math.atan2(pb.x - pt.x, pt.y - pb.y)); ctx.scale(1, len / 60);
          var gl = ctx.createRadialGradient(0, 0, 0, 0, 0, 30);
          gl.addColorStop(0, 'rgba(255,255,255,' + 0.9 * pa + ')'); gl.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = gl; ctx.beginPath(); ctx.ellipse(0, 0, 26 * 60 / len, 30, 0, 0, 6.283); ctx.fill();
          ctx.restore();
          var ln = ctx.createLinearGradient(pt.x, pt.y, pb.x, pb.y);
          ln.addColorStop(0, 'rgba(124,156,208,0)'); ln.addColorStop(0.5, 'rgba(124,156,208,' + 0.6 * pa + ')'); ln.addColorStop(1, 'rgba(124,156,208,0)');
          ctx.strokeStyle = ln; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
        }
      }
      // notes
      notes.forEach(function (n) {
        var c = at(n.u, n.pitch * G / 2);
        if (n.flash > 0) n.flash = Math.max(0, n.flash - 0.018);
        if (!c) { n.sx = n.sy = -999; n.sr = 0; return; }
        var fade = edgeFade(c.x);
        var on = hover === n || hl === n, A = (on ? 1 : alphaFor(n.cat) * amb) * fade;
        var ry = c.s * G * 0.5 * (n.kind === 'whole' ? 1.08 : 0.95) * (on ? 1.3 : 1) * (1 + n.flash * 0.35), rx = ry * (n.kind === 'whole' ? 1.3 : 1.38);
        n.sx = c.x; n.sy = c.y; n.sr = fade > 0.3 ? rx : 0; n.z = c.z;
        if (A < 0.02) return;
        if (on || n.flash > 0) {
          var hg = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, rx * 4);
          hg.addColorStop(0, 'rgba(124,156,208,' + 0.35 * Math.max(on ? 1 : 0, n.flash) + ')'); hg.addColorStop(1, 'rgba(124,156,208,0)');
          ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(c.x, c.y, rx * 4, 0, 6.283); ctx.fill();
        }
        // stem (half, quarter, eighth): up when the note sits low, down when high
        if (n.kind !== 'whole') {
          var up = n.pitch < 0, sxo = up ? rx * 0.92 : -rx * 0.92;
          var tipP = at(n.u, n.pitch * G / 2 + (up ? 1 : -1) * G * 3.3);
          if (tipP) {
            ctx.strokeStyle = 'rgba(31,33,50,' + A + ')'; ctx.lineWidth = Math.max(1.2, c.s * 0.011);
            ctx.beginPath(); ctx.moveTo(c.x + sxo, c.y); ctx.lineTo(tipP.x + sxo, tipP.y); ctx.stroke();
            if (n.kind === 'eighth') {   // a flag, curling like a feather
              ctx.beginPath(); ctx.moveTo(tipP.x + sxo, tipP.y);
              var dir = up ? 1 : -1;
              ctx.bezierCurveTo(tipP.x + sxo + rx * 1.4, tipP.y + dir * rx * 1.2, tipP.x + sxo + rx * 1.6, tipP.y + dir * rx * 2.6, tipP.x + sxo + rx * 0.6, tipP.y + dir * rx * 3.4);
              ctx.stroke();
            }
          }
        }
        // head
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(-0.35);
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 6.283);
        if (n.kind === 'whole') {   // a whole note: a small full moon
          var mg = ctx.createRadialGradient(-rx * 0.3, -ry * 0.3, 0, 0, 0, rx); mg.addColorStop(0, 'rgba(255,255,255,' + A + ')'); mg.addColorStop(1, 'rgba(198,209,226,' + A + ')');
          ctx.fillStyle = mg; ctx.fill(); ctx.lineWidth = Math.max(1.4, rx * 0.22); ctx.strokeStyle = on ? 'rgba(124,156,208,' + A + ')' : 'rgba(31,33,50,' + A + ')'; ctx.stroke();
        } else if (n.kind === 'half') {
          ctx.fillStyle = 'rgba(255,255,255,' + A + ')'; ctx.fill(); ctx.lineWidth = Math.max(1.2, rx * 0.2); ctx.strokeStyle = on ? 'rgba(124,156,208,' + A + ')' : 'rgba(31,33,50,' + A + ')'; ctx.stroke();
        } else { ctx.fillStyle = on ? 'rgba(124,156,208,' + A + ')' : 'rgba(31,33,50,' + A + ')'; ctx.fill(); }
        ctx.restore();
        // lyric: the project's name sung under the staff
        var ly = at(n.u, -2 * G - 0.36 - (n.idx % 2) * 0.2);
        if (ly) {
          var la = (on ? 1 : alphaFor(n.cat) * (0.45 + 0.55 * modeT)) * fade;
          if (la > 0.03) {
            ctx.font = (on ? 'italic 700 ' : 'italic 500 ') + Math.round(clamp(ly.s * 0.13, 13, 20)) + 'px "Cormorant Garamond", Georgia, serif';
            ctx.textAlign = 'center'; ctx.fillStyle = on ? 'rgba(124,156,208,' + la + ')' : 'rgba(31,33,50,' + la * 0.85 + ')';
            ctx.fillText(n.p.short, ly.x, ly.y);
          }
        }
      });
      // tether: a thread from a hovered card to its note
      if (hl && hlEl && hl.sr > 0) {
        var cr = canvas.getBoundingClientRect(), er = hlEl.getBoundingClientRect();
        var ex = clamp(hl.sx + cr.left, er.left, er.right) - cr.left, ey = clamp(hl.sy + cr.top, er.top, er.bottom) - cr.top;
        var tg = ctx.createLinearGradient(ex, ey, hl.sx, hl.sy);
        tg.addColorStop(0, 'rgba(124,156,208,.85)'); tg.addColorStop(1, 'rgba(31,33,50,.35)');
        ctx.strokeStyle = tg; ctx.lineWidth = 1.3; ctx.setLineDash([3, 6]); ctx.lineDashOffset = -t * 30;
        ctx.beginPath(); ctx.moveTo(ex, ey); ctx.quadraticCurveTo((ex + hl.sx) / 2, Math.min(ey, hl.sy) - 40, hl.sx, hl.sy); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#7C9CD0'; ctx.beginPath(); ctx.arc(ex, ey, 3, 0, 6.283); ctx.fill();
      }
    }
    function updateCenter(snap) {
      var c = getCenter ? getCenter() : { x: W / 2, y: H / 2 };
      if (snap || !centered) { cx = c.x; cy = c.y; centered = true; } else { cx += (c.x - cx) * 0.08; cy += (c.y - cy) * 0.08; }
    }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      if (!reduceMotion) t += dt;
      modeT += ((mode === 'focus' ? 1 : 0) - modeT) * 0.06;
      if (!dragging) {
        if (mode === 'ambient' && !reduceMotion) { var aim = 4 + (Math.sin(t * 0.05 - 1.57) * 0.5 + 0.5) * (U_END - 8); scrollV += (aim - scroll) * 0.0006; }
        scroll += scrollV; scrollV *= 0.92;
      }
      scroll = clamp(scroll, 1.5, U_END - 1.5);
      if (mode === 'focus' && !reduceMotion) {
        play += dt * 0.9; if (play > U_END) { play = 0.2; loop++; }
        notes.forEach(function (n) {   // each note sings once per pass of the playhead
          if (n.sung !== loop && play >= n.u) { n.sung = loop; n.flash = 1; if (alphaFor(n.cat) === 1 && Math.abs(n.sx - cx) < W * 0.5) chime(n.pitch + 4, 0.45); }
        });
      }
      updateCenter(false);
      draw();
    }
    function resize() {
      var r = canvas.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr;
      updateCenter(true); if (!running) draw();
    }
    function pick(x, y) {
      var best = null, bd = 1e9;
      notes.forEach(function (n) { if (alphaFor(n.cat) < 1 || n.sr <= 0) return; var d = Math.hypot(n.sx - x, n.sy - y); if (d < Math.max(n.sr * 1.8, 16) && d < bd) { bd = d; best = n; } });
      return best;
    }
    function showTip(n) {
      if (!n) { tip.classList.remove('show'); canvas.style.cursor = ''; return; }
      var cr = canvas.getBoundingClientRect();
      tip.innerHTML = '<small>' + n.name + ' · ' + LABEL[n.cat] + ' · ' + esc(n.p.status) + (n.p.next ? ' · ' + esc(n.p.next.label) : '') + '</small><b>' + esc(n.p.title) + '</b><span>' + esc(n.p.pitch) + '</span><em>Click to open the case file →</em>';
      var x = clamp(cr.left + n.sx + 18, 8, innerWidth - 296), y = clamp(cr.top + n.sy - 20, 70, innerHeight - 170);
      tip.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      tip.classList.add('show'); canvas.style.cursor = 'pointer';
    }
    function unitsPerPx() { return 6 / (Math.min(W * 0.5, H * 0.95) * zoom); }
    var lx = 0, ly = 0, dist = 0;
    canvas.addEventListener('pointerdown', function (e) { dragging = true; lx = e.clientX; ly = e.clientY; dist = 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', function (e) {
      var r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (dragging) {
        var dx = e.clientX - lx, dy = e.clientY - ly; dist += Math.abs(dx) + Math.abs(dy);
        scrollV = -dx * unitsPerPx(); scroll = clamp(scroll + scrollV, 1.5, U_END - 1.5); lx = e.clientX; ly = e.clientY;
        if (!running) draw();
      }
      var n = pick(x, y); if (n !== hover) { hover = n; showTip(n); if (n) chime(n.pitch + 4, 0.7); if (!running) draw(); }
    });
    canvas.addEventListener('pointerup', function (e) {
      dragging = false;
      if (dist < 6) { var r = canvas.getBoundingClientRect(), n = pick(e.clientX - r.left, e.clientY - r.top) || hover; if (n) { chime(n.pitch + 6, 1); onPick(n.p.id); } }
    });
    canvas.addEventListener('pointerleave', function () { if (!dragging) { hover = null; showTip(null); } });
    // a plain wheel always scrolls the page; only Ctrl/⌘ + wheel (or a trackpad pinch) zooms
    canvas.addEventListener('wheel', function (e) {
      if (mode !== 'focus' || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault(); zoomBy(e.deltaY > 0 ? 0.92 : 1.08);
    }, { passive: false });
    function zoomBy(f) { zoom = clamp(zoom * f, 0.6, 1.9); if (!running) draw(); }
    window.addEventListener('resize', function () { if (running) resize(); });
    window.addEventListener('scroll', function () { if (hover) { hover = null; showTip(null); } }, { passive: true });

    return {
      start: function () { resize(); if (!running) { running = true; last = 0; raf = requestAnimationFrame(frame); } },
      stop: function () { running = false; cancelAnimationFrame(raf); },
      setFilter: function (f) { filter = f; hover = null; showTip(null); if (!running) draw(); },
      setMode: function (m) {
        mode = m; if (m !== 'focus') { zoom = 1; return; }
        play = Math.max(0.2, scroll - 4); loop++;
        notes.forEach(function (n) { if (n.u < play) n.sung = loop; });   // start singing from the visible part
      },
      highlight: function (id, el) {
        hl = id ? byId[id] : null; hlEl = id ? el : null;
        if (hl && mode === 'ambient') scrollV += (hl.u - scroll) * 0.03;   // the staff glides toward the card's note
      },
      pulse: function (id) { if (byId[id]) byId[id].flash = 1; },
      starPos: function (id) { var n = byId[id], cr = canvas.getBoundingClientRect(); return n && n.sr > 0 ? { x: cr.left + n.sx, y: cr.top + n.sy } : { x: cr.left + W / 2, y: cr.top + H / 2 }; },
      isHighlighted: function (id) { return !!hl && hl.p.id === id; },
      zoomBy: zoomBy, zoomReset: function () { zoom = 1; if (!running) draw(); },
      resize: resize,
      count: function () { return notes.length; },
      notes: function () { var cr = canvas.getBoundingClientRect(); return notes.map(function (n) { return { id: n.p.id, cat: n.cat, kind: n.kind, pitch: n.pitch, x: cr.left + n.sx, y: cr.top + n.sy, r: n.sr, a: alphaFor(n.cat) }; }); },
      scrollTo: function (to) { scroll = clamp(to, 1.5, U_END - 1.5); scrollV = 0; }
    };
  }

  window.ScenesLight = { seraph: seraph, doves: doves, hymnStaff: hymnStaff, reduceMotion: reduceMotion };
})();
