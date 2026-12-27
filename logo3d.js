/*! logo3d_sockel.js – Fundament-Zeichen: Messing-Stufen auf grünem Marmor-Podest (Variante 2 "Sockel").
   Ersatz für logo3d.js, gleiche Schnittstelle: <div data-logo3d aria-hidden="true"> mit Fallback-SVG darin.
   Reines WebGL, keine Abhängigkeiten, kein CDN, kein Tracking. Fehler bleiben intern, das SVG bleibt dann stehen. */
(function () {
  'use strict';

  var SPIN = 0.16;                       // rad/s, ca. 39 s je Umdrehung
  var PITCH = 0.30, YAW0 = 0.5, DIST = 55, DPR_MAX = 2;
  var BRASS = [0.706, 0.569, 0.310];     // #B4914F
  var GREEN = [0.06, 0.27, 0.18];        // grüner Marmor

  /* ---------- Geometrie (Vertex: pos3 nrm3 farbe3 metall1) ---------- */
  var cur = { c: BRASS, m: 1 };
  function E(out, p, n, k) { var f = k == null ? 1 : k; out.push(p[0], p[1], p[2], n[0], n[1], n[2], cur.c[0] * f, cur.c[1] * f, cur.c[2] * f, cur.m); }
  function nrm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

  function chamferBox(out, cx, cy, cz, hx, hy, hz, b) {
    var h = [hx, hy, hz], c = [cx, cy, cz], S = [-1, 1], a, i, j, k, s, t, u;
    function push(p, n) { E(out, [c[0] + p[0], c[1] + p[1], c[2] + p[2]], n); }
    function quad(p0, p1, p2, p3, n) { push(p0, n); push(p1, n); push(p2, n); push(p0, n); push(p2, n); push(p3, n); }
    for (a = 0; a < 6; a++) {
      var ax = a >> 1, sg = (a & 1) ? 1 : -1, u1 = (ax + 1) % 3, u2 = (ax + 2) % 3, n = [0, 0, 0]; n[ax] = sg;
      var P = function (su, sv) { var p = [0, 0, 0]; p[ax] = sg * h[ax]; p[u1] = su * (h[u1] - b); p[u2] = sv * (h[u2] - b); return p; };
      quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), n);
    }
    for (a = 0; a < 3; a++) {
      var A = a, B = (a + 1) % 3, C = (a + 2) % 3;
      for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) {
        s = S[i]; t = S[j];
        var n2 = [0, 0, 0]; n2[A] = s; n2[B] = t; n2 = nrm(n2);
        var mk = function (al, onA) { var p = [0, 0, 0]; p[C] = al * (h[C] - b);
          if (onA) { p[A] = s * h[A]; p[B] = t * (h[B] - b); } else { p[A] = s * (h[A] - b); p[B] = t * h[B]; } return p; };
        quad(mk(-1, true), mk(1, true), mk(1, false), mk(-1, false), n2);
      }
    }
    for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) for (k = 0; k < 2; k++) {
      s = S[i]; t = S[j]; u = S[k];
      var nn = nrm([s, t, u]);
      push([s * h[0], t * (h[1] - b), u * (h[2] - b)], nn);
      push([s * (h[0] - b), t * h[1], u * (h[2] - b)], nn);
      push([s * (h[0] - b), t * (h[1] - b), u * h[2]], nn);
    }
  }

  // Drehkörper um die y-Achse; prof = [[r, y, {col, m}], ...] von unten-Mitte nach außen, oben, zur Mitte.
  function lathe(out, prof, segs) {
    for (var i = 0; i < prof.length - 1; i++) {
      var p0 = prof[i], p1 = prof[i + 1], o = p1[2] || {};
      cur.c = o.col || BRASS; cur.m = o.m == null ? 1 : o.m;
      var dr = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dr, dy), nr = dy / L, ny = -dr / L;
      for (var j = 0; j < segs; j++) {
        var th = [j / segs * 6.2831853, (j + 1) / segs * 6.2831853], q = [], vs = [[0, 0], [1, 0], [1, 1], [0, 1]], idx = [0, 1, 2, 0, 2, 3], v, x;
        for (v = 0; v < 4; v++) {
          var pr = vs[v][0] ? p1 : p0, t = th[vs[v][1]], c = Math.cos(t), s = Math.sin(t);
          q.push([[pr[0] * c, pr[1], pr[0] * s], [nr * c, ny, nr * s]]);
        }
        for (x = 0; x < 6; x++) E(out, q[idx[x]][0], q[idx[x]][1]);
      }
    }
  }

  function buildSockel() {
    var v = [], i, G = { col: GREEN, m: 0.45 }, B = { col: BRASS, m: 1 }, hw = [9, 6, 3];
    lathe(v, [[0, -5.6, G], [12.4, -5.6, G], [12.4, -5.0, B], [12.0, -4.7, B], [11.2, -4.4, G], [0, -4.4, G]], 160);
    for (i = 0; i < v.length; i += 10) v[i + 1] -= 0.2;
    cur.c = BRASS; cur.m = 1;
    for (i = 0; i < 3; i++) chamferBox(v, 0, (i - 1) * 2.75 + 0.2, 0, hw[i], 1.0, hw[i] * 0.8, 0.34);
    var mn = 1e9, mx = -1e9;                          // vertikal zentrieren
    for (i = 1; i < v.length; i += 10) { if (v[i] < mn) mn = v[i]; if (v[i] > mx) mx = v[i]; }
    var dy = -(mn + mx) / 2;
    for (i = 1; i < v.length; i += 10) v[i] += dy;
    return v;
  }

  /* ---------- Shader: mattes Messing (breite, schwache Lichter) und Marmor ---------- */
  var VS = 'attribute vec3 p;attribute vec3 n;attribute vec3 c;attribute float mt;uniform mat4 m;uniform mat4 vp;' +
    'varying vec3 wn;varying vec3 wp;varying vec3 vc;varying float vm;' +
    'void main(){vec4 w=m*vec4(p,1.);wp=w.xyz;wn=mat3(m)*n;vc=c;vm=mt;gl_Position=vp*w;}';
  var FS = 'precision mediump float;varying vec3 wn;varying vec3 wp;varying vec3 vc;varying float vm;uniform vec3 eye;' +
    'vec3 env(vec3 r){' +
    ' float h=r.y*.5+.5;' +
    ' vec3 c=mix(vec3(.05,.07,.055),vec3(.58,.51,.38),smoothstep(.2,1.,h));' +
    ' c+=vec3(1.,.95,.86)*pow(max(dot(r,normalize(vec3(-.55,.75,.55))),0.),4.)*.38;' +
    ' c+=vec3(.75,.88,.82)*pow(max(dot(r,normalize(vec3(.95,.15,-.35))),0.),4.)*.22;' +
    ' c+=vec3(.5,.45,.35)*exp(-pow((r.y+.08)*3.,2.))*.2;' +
    ' return c;}' +
    'void main(){' +
    ' vec3 N=normalize(wn);vec3 V=normalize(eye-wp);' +
    ' if(dot(N,V)<0.)N=-N;' +
    ' vec3 R=reflect(-V,N);' +
    ' vec3 L1=normalize(vec3(-.5,.8,.6));vec3 L2=normalize(vec3(.8,.2,.3));' +
    ' vec3 e=env(R);' +
    ' vec3 metal=vc*e*1.5+vc*(.08+.2*max(dot(N,L1),0.));' +
    ' metal*=.84+.3*smoothstep(-16.,16.,wp.x*.6-wp.z*.4+wp.y*.5);' +
    ' vec3 stone=vc*(.34+.6*max(dot(N,L1),0.)+.2*max(dot(N,L2),0.))+e*.05;' +
    ' vec3 c=mix(stone,metal,vm);' +
    ' c=c/(1.+c*.3);' +
    ' gl_FragColor=vec4(pow(c,vec3(.9)),1.);}';

  function perspective(fov, asp, nr, fr) {
    var f = 1 / Math.tan(fov / 2), q = 1 / (nr - fr);
    return [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (fr + nr) * q, -1, 0, 0, 2 * fr * nr * q, 0];
  }
  function mul(a, b) {
    var o = new Array(16), r, c, k;
    for (c = 0; c < 4; c++) for (r = 0; r < 4; r++) { o[c * 4 + r] = 0; for (k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; }
    return o;
  }
  function rotY(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
  function rotX(a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
  function trans(z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, z, 1]; }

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

    var mesh = new Float32Array(buildSockel()), count = mesh.length / 10;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
    [['p', 3, 0], ['n', 3, 12], ['c', 3, 24], ['mt', 1, 36]].forEach(function (a) {
      var l = gl.getAttribLocation(prog, a[0]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, a[1], gl.FLOAT, false, 40, a[2]);
    });
    var uM = gl.getUniformLocation(prog, 'm'), uVP = gl.getUniformLocation(prog, 'vp'), uE = gl.getUniformLocation(prog, 'eye');
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);

    var w = 0, h = 0, proj = perspective(0.5, 1, 10, 150);
    var mx = 0, my = 0, sx = 0, sy = 0, running = false, raf = 0, last = 0, t = 0, ready = false;

    function size() {
      var r = el.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, DPR_MAX);
      var nw = Math.max(1, Math.round(r.width * d)), nh = Math.max(1, Math.round(r.height * d));
      if (nw !== w || nh !== h) { w = cv.width = nw; h = cv.height = nh; gl.viewport(0, 0, w, h); proj = perspective(0.5, w / h, 10, 150); }
    }
    function draw() {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var yaw = YAW0 + (reduce ? 0 : t * SPIN) + sx * 0.3;
      gl.uniformMatrix4fv(uM, false, mul(rotX(PITCH + sy * 0.08), rotY(yaw)));
      gl.uniformMatrix4fv(uVP, false, mul(proj, trans(-DIST)));
      gl.uniform3f(uE, 0, 0, DIST);
      gl.drawArrays(gl.TRIANGLES, 0, count);
      if (!ready) { ready = true; el.classList.add('is-ready'); }
    }
    function frame(now) {
      if (!running) return;
      var dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now; t += dt;
      sx += (mx - sx) * Math.min(1, dt * 3); sy += (my - sy) * Math.min(1, dt * 3);
      draw(); raf = requestAnimationFrame(frame);
    }
    function play() { if (running || reduce) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
    function pause() { running = false; cancelAnimationFrame(raf); }

    el.appendChild(cv); size(); draw();
    if (window.ResizeObserver) new ResizeObserver(function () { size(); draw(); }).observe(el);
    else window.addEventListener('resize', function () { size(); draw(); });
    if (reduce) return;

    var visible = true;
    function sync() { (visible && !document.hidden) ? play() : pause(); }
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; sync(); }, { threshold: 0 }).observe(el);
    document.addEventListener('visibilitychange', sync);
    if (!coarse) window.addEventListener('pointermove', function (e) {
      mx = (e.clientX / window.innerWidth - 0.5) * 2; my = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); pause(); el.classList.remove('is-ready'); }, false);
    sync();
  }

  function init() {
    var els = document.querySelectorAll('[data-logo3d]');
    for (var i = 0; i < els.length; i++) (function (el) { try { start(el); } catch (e) { /* SVG-Fallback bleibt */ } })(els[i]);
  }
  function later() { if (window.requestIdleCallback) requestIdleCallback(init, { timeout: 1500 }); else setTimeout(init, 200); }
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
})();
