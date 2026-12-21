/*! logo3d.js – Fundament-Logo (3 gestapelte Balken) als Messing-Metall in 3D.
   Reines WebGL, keine Abhängigkeiten, kein CDN, kein Tracking. Wirft nie Fehler nach außen:
   ohne WebGL bleibt das statische SVG-Logo im Container stehen. */
(function () {
  'use strict';

  var BRASS = [0.706, 0.569, 0.310];            // #B4914F
  var SPIN = 0.30;                               // rad/s Eigenrotation (~21 s je Umdrehung)
  var PITCH = 0.36;                              // feste Neigung von oben (rad)
  var DPR_MAX = 2;

  /* ---------- Geometrie: 3 abgeschrägte Quader (Maße wie im Logo 6/12/18 x 3, Abstand 2) ---------- */
  function chamferBox(out, cx, cy, cz, hx, hy, hz, b) {
    var h = [hx, hy, hz], c = [cx, cy, cz];
    function push(p, n) { out.push(c[0] + p[0], c[1] + p[1], c[2] + p[2], n[0], n[1], n[2]); }
    function nrm(v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
    function quad(p0, p1, p2, p3, n) { push(p0, n); push(p1, n); push(p2, n); push(p0, n); push(p2, n); push(p3, n); }
    var S = [-1, 1], a, i, j, k, s, t, u;
    // 6 Flächen
    for (a = 0; a < 6; a++) {
      var ax = a >> 1, sg = (a & 1) ? 1 : -1, u1 = (ax + 1) % 3, u2 = (ax + 2) % 3, n = [0, 0, 0]; n[ax] = sg;
      var P = function (su, sv) { var p = [0, 0, 0]; p[ax] = sg * h[ax]; p[u1] = su * (h[u1] - b); p[u2] = sv * (h[u2] - b); return p; };
      quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), n);
    }
    // 12 Kanten
    for (a = 0; a < 3; a++) {
      var A = a, B = (a + 1) % 3, C = (a + 2) % 3;
      for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) {
        s = S[i]; t = S[j];
        var n2 = [0, 0, 0]; n2[A] = s; n2[B] = t; n2 = nrm(n2);
        var mk = function (along, onA) { var p = [0, 0, 0]; p[C] = along * (h[C] - b);
          if (onA) { p[A] = s * h[A]; p[B] = t * (h[B] - b); } else { p[A] = s * (h[A] - b); p[B] = t * h[B]; } return p; };
        quad(mk(-1, true), mk(1, true), mk(1, false), mk(-1, false), n2);
      }
    }
    // 8 Ecken
    for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) for (k = 0; k < 2; k++) {
      s = S[i]; t = S[j]; u = S[k];
      var nn = nrm([s, t, u]);
      push([s * h[0], t * (h[1] - b), u * (h[2] - b)], nn);
      push([s * (h[0] - b), t * h[1], u * (h[2] - b)], nn);
      push([s * (h[0] - b), t * (h[1] - b), u * h[2]], nn);
    }
  }

  function buildMesh() {
    var v = [], bars = [[3, 0], [6, 1], [9, 2]];        // Halbbreite, Zeile (oben = 0)
    for (var i = 0; i < 3; i++) {
      var hw = bars[i][0], y = (1 - bars[i][1]) * 5;     // Mittelpunkte y = +5, 0, -5 (Balken 3, Lücke 2)
      chamferBox(v, 0, y, 0, hw, 1.5, hw * 0.72, 0.62);
    }
    return new Float32Array(v);
  }

  /* ---------- Shader: Messing mit Studio-Umgebung, ohne Texturen ---------- */
  var VS = 'attribute vec3 p;attribute vec3 n;uniform mat4 m;uniform mat4 vp;varying vec3 wn;varying vec3 wp;' +
    'void main(){vec4 w=m*vec4(p,1.);wp=w.xyz;wn=mat3(m)*n;gl_Position=vp*w;}';
  var FS = 'precision mediump float;varying vec3 wn;varying vec3 wp;uniform vec3 eye;uniform vec3 base;' +
    'vec3 env(vec3 r){' +
    ' float h=r.y*.5+.5;' +
    ' vec3 c=mix(vec3(.04,.06,.045),vec3(.62,.54,.40),smoothstep(.25,1.,h));' +
    ' c+=vec3(1.,.96,.88)*pow(max(dot(r,normalize(vec3(-.55,.75,.55))),0.),14.)*1.7;' +
    ' c+=vec3(.75,.9,.85)*pow(max(dot(r,normalize(vec3(.95,.15,-.35))),0.),9.)*.8;' +
    ' c+=vec3(1.,.9,.7)*pow(max(dot(r,normalize(vec3(.1,.35,.95))),0.),40.)*.9;' +
    ' c+=vec3(.5,.45,.35)*exp(-pow((r.y+.08)*5.,2.))*.35;' +
    ' c+=vec3(.9,.8,.6)*pow(max(dot(r,vec3(0.,-1.,0.)),0.),3.)*.12;' +
    ' return c;}' +
    'void main(){' +
    ' vec3 N=normalize(wn);vec3 V=normalize(eye-wp);' +
    ' if(dot(N,V)<0.)N=-N;' +
    ' vec3 R=reflect(-V,N);' +
    ' float f=pow(1.-max(dot(N,V),0.),4.);' +
    ' vec3 c=base*env(R)*1.55+vec3(1.,.93,.78)*env(R)*f*.35+base*(.05+.22*max(dot(N,normalize(vec3(-.4,.7,.6))),0.));' +
    ' c*=.78+.4*smoothstep(-16.,16.,wp.x*.6-wp.z*.4+wp.y*.5);' +
    ' c=c/(1.+c*.22);' +
    ' gl_FragColor=vec4(pow(c,vec3(.9)),1.);}';

  /* ---------- kleine Matrixfunktionen (spaltenweise) ---------- */
  function perspective(fov, asp, nr, fr) {
    var f = 1 / Math.tan(fov / 2), q = 1 / (nr - fr);
    return [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (fr + nr) * q, -1, 0, 0, 2 * fr * nr * q, 0];
  }
  function mul(a, b) {
    var o = new Array(16), r, c, k;
    for (c = 0; c < 4; c++) for (r = 0; r < 4; r++) {
      o[c * 4 + r] = 0;
      for (k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    }
    return o;
  }
  function rotY(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
  function rotX(a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
  function trans(z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, z, 1]; }

  /* ---------- Instanz ---------- */
  function start(el) {
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    var cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    var gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }) ||
             cv.getContext('experimental-webgl');
    if (!gl) return;

    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader');
      return s;
    }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
    gl.useProgram(prog);

    var mesh = buildMesh(), count = mesh.length / 6;
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
    var aP = gl.getAttribLocation(prog, 'p'), aN = gl.getAttribLocation(prog, 'n');
    gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(aN); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 24, 12);
    var uM = gl.getUniformLocation(prog, 'm'), uVP = gl.getUniformLocation(prog, 'vp'),
        uE = gl.getUniformLocation(prog, 'eye'), uB = gl.getUniformLocation(prog, 'base');
    gl.uniform3fv(uB, BRASS);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);

    var DIST = 46, w = 0, h = 0;
    var proj = perspective(0.5, 1, 10, 150);
    var yaw0 = 0.55, mx = 0, my = 0, sx = 0, sy = 0;
    var running = false, raf = 0, last = 0, t = 0, ready = false;

    function size() {
      var r = el.getBoundingClientRect();
      var d = Math.min(window.devicePixelRatio || 1, DPR_MAX);
      var nw = Math.max(1, Math.round(r.width * d)), nh = Math.max(1, Math.round(r.height * d));
      if (nw !== w || nh !== h) { w = cv.width = nw; h = cv.height = nh; gl.viewport(0, 0, w, h); proj = perspective(0.5, w / h, 10, 150); }
    }

    function draw() {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var yaw = yaw0 + (reduce ? 0 : t * SPIN) + sx * 0.5;
      var pitch = PITCH + sy * 0.18;
      var model = mul(rotX(pitch), rotY(yaw));
      var view = trans(-DIST);
      gl.uniformMatrix4fv(uM, false, model);
      gl.uniformMatrix4fv(uVP, false, mul(proj, view));
      gl.uniform3f(uE, 0, 0, DIST);                       // Kamera sitzt auf +z (Welt = Modell nach Rotation)
      gl.drawArrays(gl.TRIANGLES, 0, count);
      if (!ready) { ready = true; el.classList.add('is-ready'); }
    }

    function frame(now) {
      if (!running) return;
      var dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now; t += dt;
      sx += (mx - sx) * Math.min(1, dt * 3); sy += (my - sy) * Math.min(1, dt * 3);
      draw();
      raf = requestAnimationFrame(frame);
    }
    function play() { if (running || reduce) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
    function pause() { running = false; cancelAnimationFrame(raf); }

    el.appendChild(cv);
    size();
    draw();                                               // erstes Bild (auch bei reduzierter Bewegung)

    if (window.ResizeObserver) new ResizeObserver(function () { size(); draw(); }).observe(el);
    else window.addEventListener('resize', function () { size(); draw(); });

    if (reduce) return;                                   // statisch

    var visible = true;
    function sync() { (visible && !document.hidden) ? play() : pause(); }
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; sync(); }, { threshold: 0 }).observe(el);
    }
    document.addEventListener('visibilitychange', sync);

    if (!coarse) {                                        // Maus: nur auf Geräten mit Zeiger, sanft
      window.addEventListener('pointermove', function (e) {
        mx = (e.clientX / window.innerWidth - 0.5) * 2;
        my = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); pause(); el.classList.remove('is-ready'); }, false);
    sync();
  }

  function init() {
    var els = document.querySelectorAll('[data-logo3d]');
    for (var i = 0; i < els.length; i++) {
      (function (el) { try { start(el); } catch (e) { /* Fallback-SVG bleibt */ } })(els[i]);
    }
  }

  // Erst nach dem Laden und im Leerlauf starten, damit der erste Render nicht gebremst wird.
  function later() {
    if (window.requestIdleCallback) requestIdleCallback(init, { timeout: 1500 });
    else setTimeout(init, 200);
  }
  if (document.readyState === 'complete') later();
  else window.addEventListener('load', later);
})();
