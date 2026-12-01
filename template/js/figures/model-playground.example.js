/* SVM playground: change the data, the kernel, C or gamma, and watch the decision MORPH to the new
   solution. Everything is computed live: SMO (Platt's sequential minimal optimisation) fits the SVM,
   the decision function f is evaluated on a grid, the two class regions are drawn as an ordered dither
   in the deck palette, and f = 0 (boundary) and f = +-1 (gutters) are traced with marching squares.
   Mouse: drag a point; click empty space to add a gold point, Shift+click for pink; double-click removes. */
(function () {
  var cv = document.getElementById('svm-canvas'); if (!cv) return;
  var ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
  var $ = function (id) { return document.getElementById(id); };
  var sC = $('svm-c'), sG = $('svm-g'), outC = $('svm-c-val'), outG = $('svm-g-val'), outSV = $('svm-sv'), gRow = $('svm-g-row');
  var COL = { pos: [180, 156, 94], neg: [230, 168, 172], text: '#EEF6E9', sage: '#8FAA86', coral: '#D64850' };   // coral: the one attention colour
  var S = 100, CELL = 8;                                   // px per data unit; grid cell in canvas px
  var GW = Math.ceil(W / CELL) + 1, GH = Math.ceil(H / CELL) + 1;
  var BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
               3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  function toPx(p) { return [W / 2 + p[0] * S, H / 2 - p[1] * S]; }
  function toData(x, y) { return [(x - W / 2) / S, (H / 2 - y) / S]; }

  /* ---------- data presets (deterministic) ---------- */
  function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
  var PRESETS = {
    clusters: function () { var r = rnd(7), P = [], L = [];
      for (var i = 0; i < 9; i++) { P.push([2.3 + (r() - .5) * 2, 1.4 + (r() - .5) * 2]); L.push(1); P.push([-2.3 + (r() - .5) * 2, -1.4 + (r() - .5) * 2]); L.push(-1); }
      return [P, L]; },
    ring: function () { var r = rnd(11), P = [], L = [];
      for (var i = 0; i < 12; i++) { var a = r() * 6.283, d = r() * 1.1; P.push([d * Math.cos(a), d * Math.sin(a)]); L.push(-1); }
      for (i = 0; i < 18; i++) { a = r() * 6.283; d = 2.2 + r() * 1.0; P.push([d * Math.cos(a), d * Math.sin(a)]); L.push(1); }
      return [P, L]; },
    xor: function () { var r = rnd(5), P = [], L = [];
      [[2, 2, 1], [-2, -2, 1], [2, -2, -1], [-2, 2, -1]].forEach(function (c) {
        for (var i = 0; i < 6; i++) { P.push([c[0] + (r() - .5) * 2.2, c[1] + (r() - .5) * 2.2]); L.push(c[2]); } });
      return [P, L]; }
  };
  var data = PRESETS.clusters(), pts = data[0], lab = data[1];
  var kernel = 'linear';
  function C() { return Math.pow(10, +sC.value); }
  function G() { return Math.pow(10, +sG.value); }
  function K(p, q) {
    if (kernel === 'linear') return p[0] * q[0] + p[1] * q[1];
    var dx = p[0] - q[0], dy = p[1] - q[1]; return Math.exp(-G() * (dx * dx + dy * dy));
  }

  /* ---------- SMO ---------- */
  function smo(X, y, Cv) {
    var n = X.length, a = new Array(n).fill(0), b = 0, tol = 1e-3, passes = 0, it = 0;
    var Km = X.map(function (p) { return X.map(function (q) { return K(p, q); }); });
    var seed = rnd(3);
    function f(i) { var s = b; for (var k = 0; k < n; k++) if (a[k]) s += a[k] * y[k] * Km[k][i]; return s; }
    while (passes < 10 && it < 3000) {
      var changed = 0; it++;
      for (var i = 0; i < n; i++) {
        var Ei = f(i) - y[i];
        if ((y[i] * Ei < -tol && a[i] < Cv) || (y[i] * Ei > tol && a[i] > 0)) {
          var j = (i + 1 + Math.floor(seed() * (n - 1))) % n, Ej = f(j) - y[j], ai = a[i], aj = a[j], L, Hh;
          if (y[i] !== y[j]) { L = Math.max(0, aj - ai); Hh = Math.min(Cv, Cv + aj - ai); }
          else { L = Math.max(0, ai + aj - Cv); Hh = Math.min(Cv, ai + aj); }
          if (L === Hh) continue;
          var eta = 2 * Km[i][j] - Km[i][i] - Km[j][j]; if (eta >= 0) continue;
          a[j] = Math.min(Hh, Math.max(L, aj - y[j] * (Ei - Ej) / eta));
          if (Math.abs(a[j] - aj) < 1e-6) continue;
          a[i] = ai + y[i] * y[j] * (aj - a[j]);
          var b1 = b - Ei - y[i] * (a[i] - ai) * Km[i][i] - y[j] * (a[j] - aj) * Km[i][j];
          var b2 = b - Ej - y[i] * (a[i] - ai) * Km[i][j] - y[j] * (a[j] - aj) * Km[j][j];
          b = (a[i] > 0 && a[i] < Cv) ? b1 : (a[j] > 0 && a[j] < Cv) ? b2 : (b1 + b2) / 2;
          changed++;
        }
      }
      passes = changed ? 0 : passes + 1;
    }
    return { a: a, b: b };
  }
  function field(m) {                                   // f on the grid
    var F = new Float32Array(GW * GH), sv = [];
    for (var k = 0; k < pts.length; k++) if (m.a[k] > 1e-7) sv.push(k);
    for (var gy = 0; gy < GH; gy++) for (var gx = 0; gx < GW; gx++) {
      var p = toData(gx * CELL, gy * CELL), s = m.b;
      for (var t = 0; t < sv.length; t++) { var k2 = sv[t]; s += m.a[k2] * lab[k2] * K(pts[k2], p); }
      F[gy * GW + gx] = s;
    }
    return F;
  }

  /* ---------- morph between solutions ---------- */
  var Fcur = null, Ffrom = null, Fto = null, t0 = 0, MORPH = 520, model = null, raf = 0;
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function refit(instant) {
    var ok = lab.indexOf(1) >= 0 && lab.indexOf(-1) >= 0 && pts.length >= 2;
    model = ok ? smo(pts, lab, C()) : null;
    var Fn = model ? field(model) : new Float32Array(GW * GH);
    if (!Fcur || instant) { Fcur = Fn; draw(); return; }
    Ffrom = Fcur.slice(); Fto = Fn; t0 = performance.now();
    cancelAnimationFrame(raf);
    (function step(now) {
      var u = Math.min(1, (now - t0) / MORPH), e = ease(u);
      for (var i = 0; i < Fto.length; i++) Fcur[i] = Ffrom[i] + (Fto[i] - Ffrom[i]) * e;
      draw(); if (u < 1) raf = requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- drawing ---------- */
  function contour(F, level, style) {                  // marching squares, linear interpolation
    ctx.beginPath();
    for (var gy = 0; gy < GH - 1; gy++) for (var gx = 0; gx < GW - 1; gx++) {
      var a = F[gy * GW + gx] - level, b = F[gy * GW + gx + 1] - level, c = F[(gy + 1) * GW + gx + 1] - level, d = F[(gy + 1) * GW + gx] - level;
      var x = gx * CELL, y = gy * CELL, P = [];
      if ((a > 0) !== (b > 0)) P.push([x + CELL * a / (a - b), y]);
      if ((b > 0) !== (c > 0)) P.push([x + CELL, y + CELL * b / (b - c)]);
      if ((c > 0) !== (d > 0)) P.push([x + CELL * d / (d - c), y + CELL]);
      if ((d > 0) !== (a > 0)) P.push([x, y + CELL * a / (a - d)]);
      if (P.length >= 2) { ctx.moveTo(P[0][0], P[0][1]); ctx.lineTo(P[1][0], P[1][1]); }
      if (P.length === 4) { ctx.moveTo(P[2][0], P[2][1]); ctx.lineTo(P[3][0], P[3][1]); }
    }
    ctx.setLineDash(style.dash || []); ctx.lineWidth = style.w; ctx.strokeStyle = style.c; ctx.stroke(); ctx.setLineDash([]);
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (Fcur && model) {
      var img = ctx.createImageData(W, H), D = img.data, DOT = 4;   // dither: one dot = 4x4 px
      for (var y = 0; y < H; y += DOT) for (var x = 0; x < W; x += DOT) {
        var fx = x / CELL, fy = y / CELL, ix = Math.min(GW - 2, fx | 0), iy = Math.min(GH - 2, fy | 0), u = fx - ix, v = fy - iy;
        var f = (Fcur[iy * GW + ix] * (1 - u) + Fcur[iy * GW + ix + 1] * u) * (1 - v) + (Fcur[(iy + 1) * GW + ix] * (1 - u) + Fcur[(iy + 1) * GW + ix + 1] * u) * v;
        var level = 0.03 + 0.42 * Math.exp(-Math.abs(f) * 1.2);       // denser near the boundary, quiet far away
        var th = BAYER[((y / DOT) % 8) * 8 + ((x / DOT) % 8)] / 64;
        if (level <= th) continue;
        var c = f >= 0 ? COL.pos : COL.neg;
        for (var yy = 0; yy < DOT - 1; yy++) for (var xx = 0; xx < DOT - 1; xx++) {
          var o = ((y + yy) * W + (x + xx)) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 110;
        }
      }
      ctx.putImageData(img, 0, 0);
      contour(Fcur, 1, { w: 2.5, c: COL.sage, dash: [10, 9] });
      contour(Fcur, -1, { w: 2.5, c: COL.sage, dash: [10, 9] });
      contour(Fcur, 0, { w: 4, c: COL.text });
    }
    var nsv = 0;
    pts.forEach(function (p, i) {
      var q = toPx(p);
      if (model && model.a[i] > 1e-6) { nsv++; ctx.strokeStyle = COL.coral; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q[0], q[1], 18, 0, 7); ctx.stroke(); }
      var c = lab[i] > 0 ? COL.pos : COL.neg;
      ctx.fillStyle = 'rgb(' + c + ')'; ctx.strokeStyle = '#1F2620'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(q[0], q[1], 10, 0, 7); ctx.fill(); ctx.stroke();
    });
    outC.textContent = fmt(C()); outG.textContent = fmt(G()); outSV.textContent = nsv;
  }
  function fmt(v) { return v >= 100 ? Math.round(v) : v >= 1 ? v.toFixed(1) : v.toFixed(2); }

  /* ---------- controls ---------- */
  function choose(group, val) { [].forEach.call(document.querySelectorAll('[data-' + group + ']'), function (b) { b.classList.toggle('on', b.dataset[group] === val); }); }
  [].forEach.call(document.querySelectorAll('[data-data]'), function (b) {
    b.addEventListener('click', function (e) { e.stopPropagation(); var d = PRESETS[b.dataset.data](); pts = d[0]; lab = d[1]; choose('data', b.dataset.data); refit(); b.blur(); });
  });
  [].forEach.call(document.querySelectorAll('[data-kernel]'), function (b) {
    b.addEventListener('click', function (e) { e.stopPropagation(); kernel = b.dataset.kernel; choose('kernel', kernel);
      gRow.classList.toggle('off', kernel !== 'rbf'); refit(); b.blur(); });
  });
  [sC, sG].forEach(function (s) { s.addEventListener('input', function () { refit(); }); s.addEventListener('change', function () { s.blur(); }); });

  /* ---------- mouse (the canvas sits in a zoomed slide: map screen -> canvas px through its box) ---------- */
  function at(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; }
  function hit(px) { for (var i = pts.length - 1; i >= 0; i--) { var q = toPx(pts[i]); if (Math.hypot(q[0] - px[0], q[1] - px[1]) < 20) return i; } return -1; }
  var drag = -1, moved = false, lastFit = 0;
  cv.addEventListener('pointerdown', function (e) { e.stopPropagation(); drag = hit(at(e)); moved = false; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', function (e) {
    var px = at(e); cv.style.cursor = drag >= 0 ? 'grabbing' : hit(px) >= 0 ? 'grab' : 'crosshair';
    if (drag < 0) return; moved = true; pts[drag] = toData(px[0], px[1]);
    var now = performance.now(); if (now - lastFit > 40) { lastFit = now; refit(true); }   // live while dragging
  });
  cv.addEventListener('pointerup', function (e) {
    e.stopPropagation(); var px = at(e);
    if (drag < 0 && !moved) { pts.push(toData(px[0], px[1])); lab.push(e.shiftKey ? -1 : 1); refit(); }
    else if (drag >= 0) refit(true);
    drag = -1;
  });
  cv.addEventListener('dblclick', function (e) { e.stopPropagation(); var i = hit(at(e)); if (i >= 0) { pts.splice(i, 1); lab.splice(i, 1); refit(); } });
  cv.addEventListener('click', function (e) { e.stopPropagation(); });
  refit(true);
})();
