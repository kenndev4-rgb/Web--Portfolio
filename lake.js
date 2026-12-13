/* ════════════════════════════════════════════════════════════════════
   LAKE: the landing is a sheet of still water.
   A WebGL fragment shader paints the sky for the hour, the far hills, the point
   with its old house, and the lake
   reflecting all of it, with one line of sun or moonlight across the water.
   Touch the water and it ripples; click it and you throw a stone (sometimes it skips four times).
   When the signal slips, the whole picture tears into 26 bands and splits red from blue
   (the band math of the game's figure-glitch shader), then snaps back clean.
   Falls back to Canvas 2D without WebGL; a single still frame under reduced motion.
   window.Lake.init(canvas, { onSkip }) → { start, stop, ripple, skip, burst, setGrid, redraw }
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HORIZON = 0.40;   // the waterline, as a fraction of the height from the bottom
  var NRIP = 12;

  function hex(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255]; }
  /* one set of light per hour: sky top / middle / horizon, deep water, near land, far hills,
     the sun or moon (colour, position, size, how much of a disc), stars, haze, glint */
  var HOURS = {
    day:   { top: '#8DB4C2', mid: '#BDD5DB', hor: '#E8EEEA', deep: '#7596A0', hill: '#5C7479', far: '#A6BCC0', light: '#FFF4DC', lx: 0.72, ly: 0.84, size: 0.13, disc: 0.0, stars: 0, haze: 0.55, glint: 0.5 },
    dusk:  { top: '#1E1834', mid: '#5B3A5E', hor: '#E8A06E', deep: '#1E1424', hill: '#140C18', far: '#4A2E48', light: '#FFC890', lx: 0.71, ly: 0.43, size: 0.16, disc: 0.85, stars: 0.18, haze: 0.8, glint: 1.0 },
    night: { top: '#03070F', mid: '#0B1526', hor: '#1B2C42', deep: '#050A13', hill: '#020408', far: '#0F1B2A', light: '#E6EEF4', lx: 0.73, ly: 0.80, size: 0.05, disc: 1.0, stars: 1.0, haze: 0.35, glint: 0.85 }
  };
  function target(h) {
    var c = HOURS[h] || HOURS.night;
    return { top: hex(c.top), mid: hex(c.mid), hor: hex(c.hor), deep: hex(c.deep), hill: hex(c.hill), far: hex(c.far), light: hex(c.light), num: [c.lx, c.ly, c.size, c.disc, c.stars, c.haze, c.glint] };
  }
  function lerpSet(cur, to, k) {
    var done = true;
    ['top', 'mid', 'hor', 'deep', 'hill', 'far', 'light', 'num'].forEach(function (key) {
      for (var i = 0; i < to[key].length; i++) { var d = to[key][i] - cur[key][i]; if (Math.abs(d) > 0.002) done = false; cur[key][i] += d * k; }
    });
    return done;
  }
  function clone(s) { return JSON.parse(JSON.stringify(s)); }

  var VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FRAG = [
    'precision highp float;',
    'uniform vec2 R;uniform float T,H,G,Sd,Grid;',
    'uniform vec3 cTop,cMid,cHor,cDeep,cHill,cFar,cLight;',
    'uniform float N[7];',   // lx, ly, size, disc, stars, haze, glint
    'uniform vec4 Rip[' + NRIP + '];',
    'float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5453);}',
    'float h1(float n){return fract(sin(n)*43758.5453);}',
    'float hash2(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}',
    'float A;',
    'float far(float x){return H+.05+.016*sin(x*1.9+.7)+.009*sin(x*4.3+2.1)+.006*noise(vec2(x*9.,1.));}',
    'float kk(float x){return smoothstep(A*.60,A*.82,x);}',
    'float hx(){return A*.775;}',
    'float land(float x){float k=kk(x);if(k<.001)return -1.;float clr=smoothstep(.012,.045,abs(x-hx()));float tr=.024*k*pow(noise(vec2(x*30.,3.)),1.3)*clr;return H+.05*k*k+tr;}',
    'float lshore(float x){float k=1.-smoothstep(A*.04,A*.30,x);if(k<.001)return -1.;return H+.026*k+.024*k*pow(noise(vec2(x*26.,7.)),1.4);}',
    'vec3 scene(vec2 q,float refl){',
    '  float t=clamp((q.y-H)/(1.-H),0.,1.);',
    '  vec3 col=mix(cHor,cMid,smoothstep(0.,.32,t));col=mix(col,cTop,smoothstep(.28,1.,t));',
    '  vec2 lp=vec2(N[0]*A,N[1]);float d=length(q-lp);',
    '  col+=cLight*(exp(-d*d/(N[2]*N[2]))*.55+exp(-d*3.5)*.18*N[5]);',
    '  col=mix(col,cLight,N[3]*smoothstep(N[2]*.42,N[2]*.36,d));',
    '  if(N[4]>0.){vec2 sg=q*90.;vec2 g=floor(sg);float h=hash2(g);if(h>.93){vec2 o=vec2(hash2(g+3.1),hash2(g+7.7))*.7+.15;float sd=length(fract(sg)-o);float sz=.05+.08*hash2(g+1.3);float s=smoothstep(sz,0.,sd)*(.55+.45*sin(T*1.3+h*90.))*N[4]*smoothstep(H+.06,H+.4,q.y)*(1.-refl*.6);col+=vec3(s);}}',
    '  if(q.y<far(q.x))col=mix(cFar,cHor,.25*N[5]);',
    '  float l=land(q.x);if(q.y<l)col=cHill;',
    '  float l2=lshore(q.x);if(q.y<l2)col=mix(cHill,cFar,.25);',
    '  float h0=hx(),hb=H+.05*kk(h0)*kk(h0);float dx=abs(q.x-h0);',
    '  if(dx<.017&&q.y>hb-.002&&q.y<hb+.021)col=cHill*.72;',
    '  if(q.y>=hb+.021&&q.y<hb+.021+.017*(1.-dx/.022)&&dx<.022)col=cHill*.72;',
    '  return col;}',
    'vec3 render(vec2 uv){',
    '  vec2 q=vec2(uv.x*A,uv.y);vec3 col;',
    '  if(uv.y>=H){col=scene(q,0.);col=mix(col,cHor,.32*N[5]*exp(-(uv.y-H)*26.));}',
    '  else{',
    '    float dep=(H-uv.y)/H;float ps=1./(.035+(H-uv.y));',
    '    float wx=noise(vec2(q.x*3.,(H-uv.y)*ps*.55-T*.22))-.5;',
    '    float wy=noise(vec2(q.x*5.+7.,(H-uv.y)*ps*.85+T*.16))-.5;',
    '    float amp=.003+dep*.012;float rip=0.;vec2 rn=vec2(0.);',
    '    for(int i=0;i<' + NRIP + ';i++){vec4 r=Rip[i];if(r.w<=0.)continue;float age=T-r.z;if(age<0.||age>4.5)continue;',
    '      vec2 d=q-vec2(r.x*A,r.y);d.y*=2.2+(H-r.y)*6.;float dist=length(d);float fr=age*.15;',
    '      float ring=sin((dist-fr)*95.)*exp(-abs(dist-fr)*26.)*exp(-age*.85)*r.w*smoothstep(0.,.015,dist);',
    '      rip+=ring;rn+=(d/(dist+1e-4))*ring;}',
    '    float ry=H+(H-uv.y)*.92+wy*amp*5.+rn.y*.012;float rx=q.x+wx*amp*4.+rn.x*.012;',
    '    col=scene(vec2(rx,min(ry,.999)),1.);',
    '    col=mix(col,cDeep,.22+dep*.58);',
    '    col=mix(col,cHor*.92,.22*N[5]*exp(-(H-uv.y)*30.));',
    '    float lx=N[0]*A;float cw=.018+dep*.13;',
    '    float sv=(q.x+wx*.06-lx)/cw;float streak=exp(-sv*sv);',
    '    float sp=smoothstep(.55,.96,noise(vec2(q.x*38.,(H-uv.y)*ps*2.2-T*1.1)));',
    '    col+=cLight*streak*sp*N[6]*(1.-dep*.55);',
    '    col+=cLight*rip*.05;',
    '    col+=cLight*.07*exp(-abs(uv.y-H)*500.);',
    '  }',
    '  return col;}',
    'void main(){',
    '  A=R.x/R.y;vec2 uv=gl_FragCoord.xy/R;vec2 u0=uv;',
    // the tear: 26 bands, each pushed sideways; some pushed a lot (FigureGlitch band math)
    '  if(G>.001){float band=floor(uv.y*26.);float off=(h1(band+Sd)-.5)*G*.16;',
    '    if(h1(band*1.7+floor(Sd*5.))<G*.35)off+=(h1(band+Sd*3.)-.5)*G*.40;',
    '    uv.x+=off;uv.y+=(h1(band*2.3+Sd)-.5)*G*.02;}',
    '  vec3 col=render(uv);',
    '  if(G>.04){float sp=G*.02;col.r=render(uv+vec2(sp,0.)).r;col.b=render(uv-vec2(sp,0.)).b;}',
    '  if(Grid>0.){float b=fract(u0.y*26.);col=mix(col,vec3(.5,.85,.9),Grid*.35*(1.-smoothstep(0.,.03,min(b,1.-b))));}',
    '  vec2 v=u0-.5;col*=1.-.28*dot(v,v)*1.6;',
    '  gl_FragColor=vec4(col,1.);}'
  ].join('\n');

  function init(canvas, opts) {
    opts = opts || {};
    var gl = null;
    try { gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false }) || canvas.getContext('experimental-webgl'); } catch (e) { gl = null; }
    var hour = (window.Theme && Theme.get()) || 'night';
    var cur = clone(target(hour)), goal = target(hour);
    var glitch = 0, glitchTo = 0, seed = 0, grid = 0, gridTo = 0, rips = [], t0 = performance.now(), raf = 0, running = false, W = 0, Hh = 0, dirty = true;
    var mobile = window.matchMedia('(max-width: 760px)').matches;

    function now() { return (performance.now() - t0) / 1000; }
    function size() {
      var r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 1.5) * (mobile ? 0.7 : 1);
      var px = r.width * r.height * dpr * dpr; if (px > 2.6e6) dpr *= Math.sqrt(2.6e6 / px);
      W = Math.max(2, Math.round(r.width * dpr)); Hh = Math.max(2, Math.round(r.height * dpr));
      if (canvas.width !== W || canvas.height !== Hh) { canvas.width = W; canvas.height = Hh; }
      dirty = true;
    }

    /* ───── WebGL path ───── */
    var prog, U = {};
    function compile(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; }
    if (gl) {
      var vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, FRAG);
      if (vs && fs) {
        prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); prog = null; }
      }
      if (prog) {
        gl.useProgram(prog);
        var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
        var loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        ['R', 'T', 'H', 'G', 'Sd', 'Grid', 'cTop', 'cMid', 'cHor', 'cDeep', 'cHill', 'cFar', 'cLight', 'N', 'Rip'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
      } else gl = null;
    }
    var ctx2d = gl ? null : canvas.getContext('2d');

    function drawGL(t) {
      gl.viewport(0, 0, W, Hh);
      gl.uniform2f(U.R, W, Hh); gl.uniform1f(U.T, t); gl.uniform1f(U.H, HORIZON); gl.uniform1f(U.G, glitch); gl.uniform1f(U.Sd, seed); gl.uniform1f(U.Grid, grid);
      gl.uniform3fv(U.cTop, cur.top); gl.uniform3fv(U.cMid, cur.mid); gl.uniform3fv(U.cHor, cur.hor); gl.uniform3fv(U.cDeep, cur.deep);
      gl.uniform3fv(U.cHill, cur.hill); gl.uniform3fv(U.cFar, cur.far); gl.uniform3fv(U.cLight, cur.light);
      gl.uniform1fv(U.N, cur.num);
      var arr = new Float32Array(NRIP * 4);
      rips.forEach(function (r, i) { if (i < NRIP) { arr[i * 4] = r.x; arr[i * 4 + 1] = r.y; arr[i * 4 + 2] = r.t; arr[i * 4 + 3] = r.a; } });
      gl.uniform4fv(U.Rip, arr);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    function rgb(c, k) { k = k == null ? 1 : k; return 'rgb(' + Math.round(Math.min(1, c[0] * k) * 255) + ',' + Math.round(Math.min(1, c[1] * k) * 255) + ',' + Math.round(Math.min(1, c[2] * k) * 255) + ')'; }
    function draw2d(t) {
      var c = ctx2d, w = W, h = Hh, hy = h * (1 - HORIZON);
      var g = c.createLinearGradient(0, 0, 0, hy); g.addColorStop(0, rgb(cur.top)); g.addColorStop(0.6, rgb(cur.mid)); g.addColorStop(1, rgb(cur.hor));
      c.fillStyle = g; c.fillRect(0, 0, w, hy);
      var lx = cur.num[0] * w, ly = h * (1 - cur.num[1]);
      var rg = c.createRadialGradient(lx, ly, 0, lx, ly, h * cur.num[2] * 2.2); rg.addColorStop(0, rgb(cur.light)); rg.addColorStop(1, 'rgba(255,255,255,0)');
      c.globalAlpha = 0.5; c.fillStyle = rg; c.fillRect(0, 0, w, hy); c.globalAlpha = 1;
      c.fillStyle = rgb(cur.far); c.beginPath(); c.moveTo(0, hy);
      for (var x = 0; x <= w; x += 8) c.lineTo(x, hy - h * (0.05 + 0.016 * Math.sin(x / h * 1.9 + 0.7)));
      c.lineTo(w, hy); c.fill();
      c.fillStyle = rgb(cur.hill); c.beginPath(); c.moveTo(w * 0.6, hy);
      for (x = w * 0.6; x <= w; x += 6) { var k = Math.min(1, Math.max(0, (x - w * 0.6) / (w * 0.22))); c.lineTo(x, hy - h * 0.05 * k * k); }
      c.lineTo(w, hy); c.fill();
      var wg = c.createLinearGradient(0, hy, 0, h); wg.addColorStop(0, rgb(cur.hor, 0.85)); wg.addColorStop(1, rgb(cur.deep)); c.fillStyle = wg; c.fillRect(0, hy, w, h - hy);
      c.globalAlpha = 0.35 * cur.num[6]; c.fillStyle = rgb(cur.light);
      for (var y = hy + 2; y < h; y += 5) { var ww = (8 + (y - hy) * 0.35) * (0.6 + 0.4 * Math.sin(y * 0.7 + t * 2)); c.fillRect(lx - ww / 2, y, ww, 1.4); }
      c.globalAlpha = 1;
      if (glitch > 0.05) {   // the tear, without WebGL: shift horizontal slices of the frame
        for (var b = 0; b < 26; b++) if (Math.random() < glitch * 0.5) { var sy = Math.floor(b * h / 26), sh = Math.ceil(h / 26); c.drawImage(canvas, 0, sy, w, sh, (Math.random() - 0.5) * glitch * w * 0.16, sy, w, sh); }
      }
      rips.forEach(function (r) {
        var age = t - r.t; if (age < 0 || age > 4) return;
        c.strokeStyle = 'rgba(255,255,255,' + (0.35 * r.a * Math.exp(-age)).toFixed(3) + ')'; c.lineWidth = 1.2;
        c.beginPath(); c.ellipse(r.x * w, h * (1 - r.y), age * h * 0.15 + 2, (age * h * 0.15 + 2) / 3, 0, 0, Math.PI * 2); c.stroke();
      });
    }

    function frame() {
      raf = 0;
      var t = now();
      var settling = !lerpSet(cur, goal, 0.03);
      if (glitchTo > glitch) glitch = glitchTo; else glitch += (glitchTo - glitch) * 0.25;
      if (glitch < 0.002) glitch = 0;
      if (glitch > 0) { seed = Math.random() * 100; settling = true; }   // the seed churns every frame while it tears
      if (Math.abs(gridTo - grid) > 0.01) { grid += (gridTo - grid) * 0.12; settling = true; } else grid = gridTo;
      rips = rips.filter(function (r) { return t - r.t < 4.5; });
      if (gl) drawGL(t); else draw2d(t);
      dirty = false;
      if (running && !reduce) raf = requestAnimationFrame(frame);
      else if (settling || rips.length) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    function ripple(x, y, a, delay) {   // x, y as fractions of the canvas, y measured from the bottom
      if (y > HORIZON - 0.005) return false;
      rips.push({ x: x, y: y, t: now() + (delay || 0), a: a == null ? 1 : a });
      if (rips.length > NRIP) rips.splice(0, rips.length - NRIP);
      kick(); return true;
    }
    /* a stone, thrown from the shore under you toward the point you clicked */
    function skip(x, y) {
      if (y > HORIZON - 0.01) return 0;
      var good = Math.random() < 0.55, n = good ? 4 : 1;
      var dx = (x - 0.5) * 0.35, step = 0.075;
      for (var i = 0; i < n; i++) {
        var yy = y + i * step * (1 - i * 0.18), xx = x + dx * i * 0.18;
        if (yy > HORIZON - 0.012) { n = i; break; }
        ripple(xx, yy, good ? 1 - i * 0.18 : 1.25, i * 0.32);
      }
      if (opts.onSkip) opts.onSkip(n, good);
      return n;
    }

    size();
    window.addEventListener('resize', function () { mobile = window.matchMedia('(max-width: 760px)').matches; size(); kick(); });
    /* a burst: tear hard, then let go (amount 0–1, held for ms) */
    function burst(a, ms) {
      if (reduce || (window.Signal && Signal.gentle())) return;
      glitchTo = Math.max(glitchTo, a == null ? 0.6 : a); kick();
      clearTimeout(burst.t); burst.t = setTimeout(function () { glitchTo = 0; kick(); }, ms || 120);
    }
    // changing the hour: the light eases from one hour to the next, and catches on a few torn frames on the way
    if (window.Theme) Theme.on(function (h) {
      goal = target(h); kick();
      if (reduce || (window.Signal && Signal.gentle())) return;
      var n = 2 + Math.floor(Math.random() * 3);
      for (var i = 0; i < n; i++) setTimeout(function () { burst(0.18 + Math.random() * 0.27, 70 + Math.random() * 70); }, 150 + Math.random() * 2300);
    });

    return {
      start: function () { running = true; kick(); },
      stop: function () { running = false; },
      ripple: ripple, skip: skip, horizon: HORIZON, webgl: !!gl,
      burst: burst,
      setGrid: function (v) { gridTo = v ? 1 : 0; kick(); },
      redraw: kick
    };
  }

  window.Lake = { init: init, HORIZON: HORIZON };
})();
