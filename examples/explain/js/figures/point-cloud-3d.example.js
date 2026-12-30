/* Kernel trick you can hold: a 3D point cloud on a canvas, no library.
   Drag to rotate. "Lift" raises each point to z = k (x^2 + y^2); "Plane" moves the separating plane z = c.
   Points on the wrong side of the plane get a coral ring (the single attention colour). The cut is
   drawn on the ground as a circle of radius sqrt(c / (k * lift)): the plane in 3D is the circle in 2D.
   Colours follow the identity: classes ocre (warm) and rose; structure in vert pale and sauge; coral
   only for what needs attention. */
(function () {
  var cv = document.getElementById('lift-canvas'); if (!cv) return;
  var ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
  var sLift = document.getElementById('lift-t'), sPlane = document.getElementById('lift-c'), outWrong = document.getElementById('lift-wrong');
  var COL = { pos: '#B49C5E', neg: '#E6A8AC', text: '#EEF6E9', sage: '#8FAA86', coral: '#D64850' };
  var K = 0.55;
  function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
  var r = rnd(21), P = [];
  for (var i = 0; i < 26; i++) { var a = r() * 6.283, d = Math.sqrt(r()) * 1.0; P.push({ x: d * Math.cos(a), y: d * Math.sin(a), c: -1 }); }
  for (i = 0; i < 40; i++) { a = r() * 6.283; d = 1.75 + r() * 0.6; P.push({ x: d * Math.cos(a), y: d * Math.sin(a), c: 1 }); }

  var view = { yaw: -0.6, pitch: 1.05 }, target = null;          // pitch 0 = top view, ~1.2 = side view
  function lift() { return +sLift.value; }
  function plane() { return +sPlane.value; }

  // rotate (yaw, then tilt), then drop the depth axis with a mild perspective
  function proj(x, y, z) {
    var cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
    var X = x * cy - y * sy, Y = x * sy + y * cy;
    var up = Y * cp + z * sp, depth = Y * sp - z * cp;
    var s = 150 * (8 / (8 + depth));
    return { sx: W / 2 + X * s, sy: H / 2 + 30 - up * s, depth: depth };
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    var t = lift(), c = plane(), wrong = 0;
    // ground grid
    ctx.strokeStyle = 'rgba(143,170,134,0.22)'; ctx.lineWidth = 1;
    for (var g = -3; g <= 3; g++) {
      var a1 = proj(g, -3, 0), a2 = proj(g, 3, 0), b1 = proj(-3, g, 0), b2 = proj(3, g, 0);
      ctx.beginPath(); ctx.moveTo(a1.sx, a1.sy); ctx.lineTo(a2.sx, a2.sy); ctx.moveTo(b1.sx, b1.sy); ctx.lineTo(b2.sx, b2.sy); ctx.stroke();
    }
    // the cut, on the ground
    if (t > 0.02) {
      var R = Math.sqrt(c / (K * t));
      if (R < 3.4) {
        ctx.strokeStyle = COL.text; ctx.lineWidth = 2.5; ctx.setLineDash([9, 7]); ctx.beginPath();
        for (var k = 0; k <= 64; k++) { var q = proj(R * Math.cos(k / 64 * 6.283), R * Math.sin(k / 64 * 6.283), 0); k ? ctx.lineTo(q.sx, q.sy) : ctx.moveTo(q.sx, q.sy); }
        ctx.stroke(); ctx.setLineDash([]);
      }
    }
    // points and the plane, painted back to front
    var items = P.map(function (p) { var z = t * K * (p.x * p.x + p.y * p.y), q = proj(p.x, p.y, z); return { p: p, z: z, q: q }; });
    var corners = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(function (v) { return proj(v[0], v[1], c); });
    var planeDepth = proj(0, 0, c).depth;
    items.sort(function (u, v) { return v.q.depth - u.q.depth; });
    var planeDrawn = t < 0.02;
    function drawPlane() {
      ctx.fillStyle = 'rgba(143,170,134,0.16)'; ctx.strokeStyle = 'rgba(143,170,134,0.75)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); corners.forEach(function (q, i2) { i2 ? ctx.lineTo(q.sx, q.sy) : ctx.moveTo(q.sx, q.sy); }); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    items.forEach(function (it) {
      if (!planeDrawn && it.q.depth < planeDepth) { drawPlane(); planeDrawn = true; }
      var above = it.z > c, isWrong = t > 0.02 && (above !== (it.p.c > 0));
      ctx.fillStyle = it.p.c > 0 ? COL.pos : COL.neg; ctx.strokeStyle = '#1F2620'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(it.q.sx, it.q.sy, 8, 0, 7); ctx.fill(); ctx.stroke();
      if (isWrong) { wrong++; ctx.strokeStyle = COL.coral; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(it.q.sx, it.q.sy, 14, 0, 7); ctx.stroke(); }
    });
    if (!planeDrawn) drawPlane();
    outWrong.textContent = t > 0.02 ? wrong : '–';
  }

  // camera: drag to rotate; the two buttons glide to a preset view
  var dragging = false, last = null, raf = 0;
  cv.addEventListener('pointerdown', function (e) { e.stopPropagation(); dragging = true; last = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); target = null; });
  cv.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var r2 = cv.getBoundingClientRect(), k = W / r2.width;
    view.yaw += (e.clientX - last[0]) * k * 0.008;
    view.pitch = Math.max(0, Math.min(1.45, view.pitch + (e.clientY - last[1]) * k * 0.006));
    last = [e.clientX, e.clientY]; draw();
  });
  cv.addEventListener('pointerup', function (e) { e.stopPropagation(); dragging = false; });
  cv.addEventListener('click', function (e) { e.stopPropagation(); });
  function glideTo(pitch) {
    var p0 = view.pitch, t0 = performance.now();
    cancelAnimationFrame(raf);
    (function step(now) { var u = Math.min(1, (now - t0) / 600), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      view.pitch = p0 + (pitch - p0) * e; draw(); if (u < 1) raf = requestAnimationFrame(step); })(t0);
  }
  document.getElementById('lift-top').addEventListener('click', function (e) { e.stopPropagation(); glideTo(0); this.blur(); });
  document.getElementById('lift-side').addEventListener('click', function (e) { e.stopPropagation(); glideTo(1.2); this.blur(); });
  [sLift, sPlane].forEach(function (s) { s.addEventListener('input', draw); s.addEventListener('change', function () { s.blur(); }); });
  draw();
})();
