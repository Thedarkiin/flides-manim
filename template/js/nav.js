/* Navigation for Flides with a smooth camera.

   Every move follows the optimal zoom-and-pan path of van Wijk & Nuij (2003), the algorithm behind
   d3.interpolateZoom: a short move is an almost flat pan; a long one (a new section) rises to show the
   bigger picture, then descends on the target, in one continuous motion. Its duration grows with the
   length of the path, so far jumps are slower and calmer, near ones quick.
   While the camera is high, the other slides fade in (the whole talk is visible), then dim again.
   - The bar at the bottom shows sections and progress; click a section to fly there.
   - Videos (video.anim, data-src) load and play once their slide is reached; they pause when left.
   - Input is ignored during a flight, so presses can never pile up.                                    */
(function () {
  var api = flides();
  var root = document.getElementById('flides'), canvas = root.firstElementChild;
  var steps = [].slice.call(document.querySelectorAll('#flides .step'));
  var flowSteps = steps.filter(function (s) { return s.getAttribute('data-fixed') !== '1' && s.id !== 'overview'; });
  var parts = [].slice.call(document.querySelectorAll('#flides .part'));
  var RHO = 1.42, MIN_MS = 650, MAX_MS = 2600, MS_PER_S = 950;
  var flying = false;
  function active() { return document.querySelector('#flides .step.active'); }
  function sectionOf(s) { var p = s.closest('.part'); return p ? parts.indexOf(p) : -1; }

  /* ---------- reading and writing the camera Flides uses ---------- */
  function readCam() {
    var m = /scale\(([-\d.e]+)\)/.exec(root.style.transform || ''), t = /translate3d\(([-\d.e]+)px,\s*([-\d.e]+)px,\s*([-\d.e]+)px\)/.exec(canvas.style.transform || '');
    return { s: m ? +m[1] : 1, x: t ? -t[1] : 0, y: t ? -t[2] : 0, z: t ? -t[3] : 0, rot: (canvas.style.transform || '').split('translate3d')[0] };
  }
  function writeCam(c) {
    root.style.transitionDuration = '0ms'; canvas.style.transitionDuration = '0ms';
    root.style.transitionDelay = '0ms'; canvas.style.transitionDelay = '0ms';
    root.style.transform = 'perspective(' + (1000 / c.s) + 'px) scale(' + c.s + ')';
    canvas.style.transform = c.rot + 'translate3d(' + (-c.x) + 'px, ' + (-c.y) + 'px, ' + (-c.z) + 'px)';
  }

  /* ---------- van Wijk & Nuij smooth zoom ---------- */
  function path(a, b) {                      // a, b: {x, y, w} with w = visible width in canvas units
    var dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, d1 = Math.sqrt(d2), r2 = RHO * RHO, r4 = r2 * r2;
    if (d1 < 1e-6) {                         // pure zoom
      var S0 = Math.log(b.w / a.w) / RHO;
      return { S: Math.abs(S0), at: function (s) { return { x: a.x, y: a.y, w: a.w * Math.exp(RHO * s * (S0 < 0 ? -1 : 1)) }; } };
    }
    var b0 = (b.w * b.w - a.w * a.w + r4 * d2) / (2 * a.w * r2 * d1), b1 = (b.w * b.w - a.w * a.w - r4 * d2) / (2 * b.w * r2 * d1);
    var R0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), R1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1), S = (R1 - R0) / RHO;
    return { S: S, at: function (s) {
      var c = Math.cosh(R0), u = a.w / (r2 * d1) * (c * Math.tanh(RHO * s + R0) - Math.sinh(R0));
      return { x: a.x + u * dx, y: a.y + u * dy, w: a.w * c / Math.cosh(RHO * s + R0) };
    } };
  }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function fly(target) {
    if (flying || !target) return;
    var from = active(); if (from === target) return;
    flying = true;
    from && from.querySelectorAll('video.anim').forEach(function (v) { v.pause(); });
    var c0 = readCam();
    api.goto(target, 0);                     // let Flides compute the target view and switch the active slide...
    var c1 = readCam();
    writeCam(c0);                            // ...then put the camera back before anything is painted
    var W = innerWidth, a = { x: c0.x, y: c0.y, w: W / c0.s }, b = { x: c1.x, y: c1.y, w: W / c1.s };
    var P = path(a, b), dur = Math.max(MIN_MS, Math.min(MAX_MS, Math.abs(P.S) * MS_PER_S)), t0 = performance.now();
    var wmin = Math.min(a.w, b.w);
    updateBar(target, dur);
    (function frame(now) {
      var t = Math.min(1, (now - t0) / dur), q = P.at(ease(t) * P.S);
      writeCam({ s: W / q.w, x: q.x, y: q.y, z: c0.z + (c1.z - c0.z) * ease(t), rot: c1.rot });
      var height = q.w / wmin;               // 1 on a slide, larger when the camera is up
      document.body.style.setProperty('--dim', (0.14 + 0.5 * Math.min(1, Math.max(0, (height - 1) / 1.6))).toFixed(3));
      if (t < 1) return requestAnimationFrame(frame);
      writeCam(c1); document.body.style.removeProperty('--dim');
      flying = false; arrive(target);
    })(t0);
  }

  /* ---------- arriving ---------- */
  function arrive(s) {
    s.querySelectorAll('video.anim').forEach(function (v) {
      if (!v.getAttribute('src') && v.dataset.src) v.src = v.dataset.src;
      try { v.currentTime = 0; } catch (e) {}
      v.play().catch(function () {});
    });
  }
  steps.forEach(function (s) {               // moves Flides makes on its own (address, overview key)
    s.addEventListener('flides:stepenter', function () { if (!flying) { updateBar(s); arrive(s); } });
    s.addEventListener('flides:stepleave', function () { s.querySelectorAll('video.anim').forEach(function (v) { v.pause(); }); });
  });

  /* ---------- keys ---------- */
  var FWD = [34, 39, 40], BACK = [33, 37, 38];
  function revealsLeft(dir) {
    var c = active(); if (!c) return false;
    return dir > 0 ? !!c.querySelector('.slide_step.slide_step_hidden') : !!c.querySelector('.slide_step.slide_step_visible');
  }
  function neighbour(dir) { var i = flowSteps.indexOf(active()) + dir; return flowSteps[i] || null; }
  window.__deckStep = function (dir) {                                    // test hook: exactly what an arrow key does
    if (flying) return;
    if (revealsLeft(dir)) { dir > 0 ? api.next_slide() : api.prev_slide(); }  // a reveal (Flides uncovers or hides one)
    else fly(neighbour(dir));                                                 // or a flight to the next slide
  };
  ['keydown', 'keyup'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.stopImmediatePropagation(); return; }
      if (flying) { e.stopImmediatePropagation(); return; }
      var dir = FWD.indexOf(e.keyCode) >= 0 ? 1 : BACK.indexOf(e.keyCode) >= 0 ? -1 : 0;
      if (!dir || revealsLeft(dir)) return;    // reveals stay with Flides
      e.stopImmediatePropagation();
      if (ev === 'keyup') fly(neighbour(dir));
    }, true);
  });

  /* ---------- the bar ---------- */
  var bar = document.createElement('nav'); bar.id = 'deck-bar';
  bar.innerHTML = '<div class="bar-track"><div class="bar-fill"></div></div><div class="bar-secs"></div>';
  document.body.appendChild(bar);
  var pg = document.createElement('span'); pg.className = 'pg';          // page number: "4 / 10" (main slides only)
  bar.querySelector('.bar-secs').appendChild(pg);
  parts.forEach(function (p, k) {
    var b = document.createElement('button');
    var num = (p.querySelector('.sec-num') || {}).textContent || String(k + 1);
    b.innerHTML = '<span class="n">' + num + '</span><span class="t">' + ((p.querySelector('.sec-name') || {}).textContent || '') + '</span>';
    b.addEventListener('click', function (e) {
      e.stopPropagation(); b.blur();
      fly(flowSteps.filter(function (s) { return sectionOf(s) === k; })[0]);
    });
    bar.querySelector('.bar-secs').appendChild(b);
  });
  function updateBar(s, dur) {
    var i = flowSteps.indexOf(s); if (i < 0) return;
    var fill = bar.querySelector('.bar-fill');
    fill.style.transitionDuration = (dur || 600) + 'ms';
    fill.style.transform = 'scaleX(' + ((i + 1) / flowSteps.length) + ')';
    pg.textContent = (i + 1) + ' / ' + flowSteps.length;
    [].forEach.call(bar.querySelectorAll('button'), function (b, k) { b.classList.toggle('on', k === sectionOf(s)); });
  }
  /* ---------- the overview you can explore ----------
     The "Overview" button (or O) flies to the whole canvas. Then: drag to pan, wheel to zoom around the
     cursor, click a slide to fly to it, Escape (or O again) to go back where you were.                 */
  var ov = document.getElementById('overview'), back = null;
  var ovBtn = document.createElement('button'); ovBtn.className = 'ov';
  ovBtn.textContent = root.getAttribute('data-overview-label') ||                  // the deck's language, not English by default
    ({ fr: 'Vue d’ensemble', es: 'Vista general', de: 'Überblick' })[(document.documentElement.lang || 'en').slice(0, 2)] || 'Overview';
  bar.querySelector('.bar-secs').appendChild(ovBtn);
  function explore(on) {
    if (on && !document.body.classList.contains('exploring') && !flying) {
      back = active(); fly(ov);
      var wait = setInterval(function () { if (!flying) { clearInterval(wait); document.body.classList.add('exploring'); ovBtn.classList.add('on'); } }, 50);
    } else if (!on && document.body.classList.contains('exploring')) {
      document.body.classList.remove('exploring'); ovBtn.classList.remove('on'); fly(back || flowSteps[0]);
    }
  }
  ovBtn.addEventListener('click', function (e) { e.stopPropagation(); ovBtn.blur(); explore(!document.body.classList.contains('exploring')); });
  document.addEventListener('keyup', function (e) {
    if (e.key === 'o' || e.key === 'O') explore(!document.body.classList.contains('exploring'));
    if (e.key === 'Escape') explore(false);
  });
  window.addEventListener('wheel', function (e) {
    if (!document.body.classList.contains('exploring')) return;
    e.preventDefault();
    var c = readCam(), k = Math.exp(-e.deltaY * 0.0015), s2 = Math.max(0.02, Math.min(2, c.s * k));
    var mx = e.clientX - innerWidth / 2, my = e.clientY - innerHeight / 2;     // the point under the cursor stays put
    c.x += mx / c.s - mx / s2; c.y += my / c.s - my / s2; c.s = s2; writeCam(c);
  }, { passive: false });
  var drag = null, moved = 0;
  document.addEventListener('pointerdown', function (e) {
    if (!document.body.classList.contains('exploring') || e.target.closest('#deck-bar')) return;
    drag = { x: e.clientX, y: e.clientY, c: readCam() }; moved = 0;
  });
  document.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
    var c = Object.assign({}, drag.c); c.x -= dx / c.s; c.y -= dy / c.s; writeCam(c);
  });
  document.addEventListener('pointerup', function (e) {
    if (!drag) return; var wasClick = moved < 5; drag = null;
    if (!wasClick) return;
    var st = e.target.closest && e.target.closest('#flides .step');
    if (st && st !== ov && st.getAttribute('data-fixed') !== '1') {
      document.body.classList.remove('exploring'); ovBtn.classList.remove('on'); fly(st);
    }
  }, true);

  var a0 = active(); if (a0) updateBar(a0);
})();
