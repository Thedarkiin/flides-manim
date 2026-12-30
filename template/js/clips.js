/* MANIM CLIPS LED BY THE PRESENTER (the manim-slides way, inside the deck): the clip stops where the talk stops.
     <video class="led" data-src="media/name.mp4" data-beat="0" data-stops="2.65,3.65,5.25" muted playsinline preload="auto"></video>
   data-beat   the key press that starts it (0 = when the slide arrives); beats are counted with those of the drawn scene of the same slide
   data-stops  seconds where it waits for the next press; after the last one it plays to its end. art/house.py prints this line.
   Laid exactly over a drawn scene (.scene and .led have the same frame), a clip whose first image is the scene's last picture takes
   over without a visible cut: the drawing gives the intuition, Manim goes on with the exact thing. Going back shows the end of the
   earlier step, or the drawing again. Load after scene.js; Clips.start() after Scenes.start(), before flides().init(). */
(function () {
  'use strict';
  const LIVE = [];
  function start() {
    document.querySelectorAll('#flides video.led').forEach(v => {
      const slide = v.closest('.step'), first = +(v.dataset.beat || 0), stops = (v.dataset.stops || '').split(',').filter(Boolean).map(Number); v.muted = true; v.loop = false; v.removeAttribute('controls');
      let last = v; for (let i = 0; i <= stops.length; i++) { const b = first + i; if (b < 1) continue; const own = slide.querySelector(`.slide_step[data-beat="${b}"]`); if (own) { last = own; continue; } const e = document.createElement('i'); e.className = 'slide_step beat'; e.dataset.beat = b; if (last === v) { const before = [...slide.querySelectorAll('.slide_step[data-beat]')].filter(q => +q.dataset.beat < b).pop(); if (before) last = before; } last.after(e); last = e; }
      LIVE.push({ v, slide, first, stops, seg: null, on: false });
    });
    if (window.Deck && Deck.PRINT) return;
    LIVE.forEach(L => { L.v.style.opacity = 0; if (L.first === 0) L.v.style.opacity = 1; new MutationObserver(() => L.on && step(L)).observe(L.slide, { subtree: true, attributes: true, attributeFilter: ['class'] }); });
    document.addEventListener('deck:arrive', e => LIVE.forEach(L => { if (L.slide === e.target) { load(L); L.on = true; L.seg = null; step(L); } }));
    document.addEventListener('deck:fly', e => LIVE.forEach(L => {
      if (L.slide === e.target) { load(L); L.v.pause(); if (L.v.readyState) L.v.currentTime = 0; L.v.style.opacity = L.first ? 0 : 1; }
      else if (e.target.id === 'overview') { load(L); L.on = false; const end = () => { L.v.style.opacity = 1; L.v.currentTime = Math.max(0, L.v.duration - .05); }; L.v.readyState ? end() : L.v.addEventListener('loadedmetadata', end, { once: true }); }      // the map shows the last picture
    }));
    document.addEventListener('deck:leave', e => LIVE.forEach(L => { if (L.slide === e.target) { L.on = false; L.v.pause(); } }));
  }
  const load = L => { if (!L.v.getAttribute('src') && L.v.dataset.src) L.v.src = L.v.dataset.src; };
  const reached = L => Math.max(0, ...[...L.slide.querySelectorAll('.slide_step_visible[data-beat]')].map(e => +e.dataset.beat));
  function step(L) {
    const n = reached(L) - L.first, was = L.seg; if (n === was) return; L.seg = n; const v = L.v, from = n > 0 ? L.stops[n - 1] : 0, to = L.stops[n] ?? Infinity;
    if (n < 0) { v.pause(); v.style.opacity = 0; return; }
    const forward = was === null || n > was, go = () => { if (L.seg !== n) return; v.style.opacity = 1; if (!forward) { v.pause(); return; } v.play().catch(() => 0); watch(); };
    const watch = () => { if (L.seg !== n || !L.on) return; if (v.currentTime >= to - .012) { v.pause(); v.currentTime = to; return; } v.requestVideoFrameCallback ? v.requestVideoFrameCallback(watch) : requestAnimationFrame(watch); if (v.ended) return; };
    const target = forward ? from : Math.min(to, (v.duration || 1e4) - .03);
    if (Math.abs(v.currentTime - target) < .02 && v.readyState >= 2) go(); else { v.addEventListener('seeked', go, { once: true }); if (v.readyState >= 1) v.currentTime = target; else v.addEventListener('loadedmetadata', () => { v.currentTime = target; if (target === 0) go(); }, { once: true }); }
  }
  /* the check: stops in order and inside the clip; the first image against the last picture of the drawing it takes over */
  async function check() {
    const bad = []; for (const L of LIVE) {
      const say = m => bad.push({ slide: L.slide.id, element: 'clip', problem: m, text: L.v.dataset.src }), v = document.createElement('video'); v.muted = true; v.preload = 'auto';
      const ok = await new Promise(r => { const t = setTimeout(() => r(false), 6000); v.onloadeddata = () => { clearTimeout(t); r(true); }; v.onerror = () => { clearTimeout(t); r(false); }; v.src = L.v.dataset.src; });
      if (!ok) { say('clip missing or unreadable'); continue; }
      if (L.stops.some((s, i) => !(s > (L.stops[i - 1] || 0)) || s >= v.duration)) say('data-stops must increase and stay under ' + v.duration.toFixed(2) + ' s');
      const S = window.Scenes && Scenes.list.find(q => q.slide === L.slide); if (!S || !L.first) continue;
      if (S.def.beats !== L.first) { say('the drawing has ' + S.def.beats + ' beats (0 to ' + (S.def.beats - 1) + '): the clip must start at beat ' + S.def.beats); continue; }
      try {
        const w = 384, h = Math.round(w * S.def.size[1] / S.def.size[0]), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
        g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(); g.fillRect(0, 0, w, h); g.drawImage(Scenes.still(S.cv.dataset.scene, null, 0, w * 2), 0, 0, w, h); const a = g.getImageData(0, 0, w, h).data; g.drawImage(v, 0, 0, w, h); const b = g.getImageData(0, 0, w, h).data;
        let off = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 90) off++; const pc = off / (w * h) * 100; L.cut = +pc.toFixed(2);
        if (pc > 2) say('visible cut: ' + pc.toFixed(1) + '% of the picture differs between the drawing and the first image of the clip (2% at most)');
      } catch (e) { L.cut = null; }                                 // opened as a file: the browser does not let the pixels be read; look at it
    } return bad;
  }
  window.Clips = { start, check, list: LIVE };
})();
