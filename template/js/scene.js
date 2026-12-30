/* SCENES: small drawn animations that follow the presenter. Load scene-kit.js, scene.js, scenes.js, then call Scenes.start() BEFORE flides().init().

     scene('interview', {
       size: [1920, 1080],                            // drawing units; the canvas on the slide keeps this ratio
       words: { ask: 'Une question ?' },              // every text of the scene, in one place (translated, traced, checked)
       time: {                                        // every movement: [beat, start, duration, curve], in seconds
         enter: [0, 0.2, 1.4, 'move'],                // beat 0 plays when the slide arrives
         ask:   [1, 0.0, 0.35, 'enter'] },            // beat 1 waits for the first key press, and so on
       draw(S, K) { ... S.p('enter') ... S.mix('enter', -5, -1) ... S.w.ask ... }
     });

     On the slide:   <canvas class="scene" data-scene="interview"></canvas>
     The presenter leads: a beat starts on a key press, plays its exact timeline, then holds with only small idle life.
     A reveal can carry a beat:   <p class="slide_step" data-beat="1">…</p>   the text and the movement start together.
     Beats that no reveal carries get an invisible one, so the arrows, the notes and the PDF see the same number of steps.
     The picture is a pure function of (time in each beat, idle clock): going back, the PDF and the checks are exact. */
(function () {
  'use strict';
  const DEF = {}, LIVE = [], lost = [];
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]view=next\b/.test(location.search);
  function bezier(x1, y1, x2, y2) { const f = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3; return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; f(x1, x2, m) < x ? lo = m : hi = m; } return f(y1, y2, (lo + hi) / 2); }; }
  // enter and exit: Material Design 3 emphasized curves; pop goes slightly past and comes back; move eases both ends
  const CURVE = { enter: bezier(.05, .7, .1, 1), exit: bezier(.3, 0, .8, .15), move: bezier(.65, 0, .35, 1), pop: bezier(.2, .9, .3, 1.3),
    walk: x => { const r = .14, v = 1 / (1 - r); x = Math.min(1, Math.max(0, x)); return x < r ? v * x * x / (2 * r) : x > 1 - r ? 1 - v * (1 - x) ** 2 / (2 * r) : v * (x - r / 2); },      // starts, keeps a constant pace, stops
    linear: x => Math.min(1, Math.max(0, x)) };
  window.scene = (name, def) => {
    for (const [n, q] of Object.entries(def.time || {})) if (!Array.isArray(q) || q.length < 3 || !(q[2] > 0) || (q[3] && !CURVE[q[3]])) throw Error(`scene "${name}", time.${n}: write [beat, start, duration, curve], curve = ${Object.keys(CURVE).join(' | ')}`);
    def.beats = 1 + Math.max(0, ...Object.values(def.time || {}).map(q => q[0])); def.size = def.size || [1920, 1080]; DEF[name] = def;
  };
  const beatEnd = (def, b) => Math.max(0, ...Object.values(def.time || {}).filter(q => q[0] === b).map(q => q[1] + q[2]));

  /* one picture. ages[b] = seconds since beat b started: -1 not started, Infinity finished */
  function paint(cv, def, ages, clock, record, scale) {
    const [w, h] = def.size; scale = scale || cv.width / w; const used = new Set();
    K._begin(cv.getContext('2d'), w, h, scale, quiet ? 0 : clock, record);
    const p = n => { const q = def.time[n]; if (!q) throw Error(`time.${n} is not declared`); used.add(n); const a = ages[q[0]] ?? -1; return a < 0 ? 0 : a === Infinity ? 1 : CURVE[q[3] || 'move'](Math.min(1, Math.max(0, (a - q[1]) / q[2]))); };
    const S = { p, mix: (n, a, b) => a + (b - a) * p(n), going: n => { const q = def.time[n], a = ages[q[0]] ?? -1; used.add(n); return a === Infinity || a < q[1] || a > q[1] + q[2] ? 0 : Math.min(1, (a - q[1]) / .18, (q[1] + q[2] - a) / .18); },   // 1 while a movement runs, with short ramps: the gait of a walk
      since: b => ages[b] ?? -1, on: b => (ages[b] ?? -1) >= 0, w: def.words || {}, t: clock, W: w, H: h };
    const g = cv.getContext('2d'); g.clearRect(0, 0, w, h); g.save(); def.draw(S, K); g.restore(); return used;
  }

  /* ---------- on the slides ---------- */
  /* data-words='{"ask":"…"}' on a canvas replaces some of the scene's words on that slide: this is what js/edit.js writes */
  const worded = (cv, def) => cv.dataset.words ? Object.assign({}, def, { words: Object.assign({}, def.words, JSON.parse(cv.dataset.words)) }) : def;
  const bind = () => document.querySelectorAll('canvas.scene').forEach(cv => {
    const def = DEF[cv.dataset.scene] && worded(cv, DEF[cv.dataset.scene]); if (!def) { console.error(`no scene "${cv.dataset.scene}": write it in js/scenes.js`); lost.push(cv); return; }
    const slide = cv.closest('.step'), carried = [...slide.querySelectorAll('.slide_step[data-beat]')]; let last = cv;
    for (let b = 1; b < def.beats; b++) { const own = carried.find(e => +e.dataset.beat === b); if (own) { last = own; continue; } const i = document.createElement('i'); i.className = 'slide_step beat'; i.dataset.beat = b; last.after(i); last = i; }
    cv.style.aspectRatio = def.size.join(' / ');
    LIVE.push({ cv, def, slide, start: Array(def.beats).fill(null), arrived: 0, on: false, raf: 0 });
  });
  const reached = L => Math.max(0, ...[...L.slide.querySelectorAll('.slide_step_visible[data-beat]')].map(e => +e.dataset.beat));
  function fit(L) { const k = Math.min(2, Math.max(1, (L.cv.getBoundingClientRect().width / (L.cv.offsetWidth || 1)) * (window.devicePixelRatio || 1))), w = Math.round(Math.min(1920, (L.cv.offsetWidth || 804) * k)), h = Math.round(w * L.def.size[1] / L.def.size[0]); if (L.cv.width !== w || L.cv.height !== h) { L.cv.width = w; L.cv.height = h; } }
  const finals = def => Array(def.beats).fill(Infinity);
  function poster(L) { L.dirty = false; L.cv.width = Math.min(1920, (L.cv.offsetWidth || 804) * 1.5); L.cv.height = Math.round(L.cv.width * L.def.size[1] / L.def.size[0]); guard(L, finals(L.def), 0); }
  function guard(L, ages, clock) { try { paint(L.cv, L.def, ages, clock); } catch (e) { console.error(`scene "${L.cv.dataset.scene}":`, e.message); L.on = false; } }
  function frame(L, t) {
    if (!L.on) return; const n = reached(L); let busy = false;
    for (let b = 0; b < L.def.beats; b++) { if (b <= n && L.start[b] === null) L.start[b] = t; if (b > n) L.start[b] = null; if (b < n && L.start[b] !== -Infinity && L.start[b + 1] !== null && t - L.start[b] > beatEnd(L.def, b)) L.start[b] = -Infinity; if (L.start[b] !== null && L.start[b] !== -Infinity && t - L.start[b] < beatEnd(L.def, b) + .1) busy = true; }
    const ages = L.start.map(s => s === null ? -1 : quiet || s === -Infinity ? Infinity : t - s);
    if (busy || (L.def.idle === false ? L.shown !== n : t - (L.drawn || 0) > (L.def.live ? 0 : .055))) { L.drawn = t; L.shown = busy ? -1 : n; guard(L, ages, quiet ? 0 : t - L.arrived); }          // full speed during a movement, 18 images a second for the idle life (live: true in the scene keeps full speed)
    L.raf = requestAnimationFrame(q => frame(L, q / 1000));
  }
  function enter(slide) { LIVE.filter(L => L.slide === slide && !L.on).forEach(L => { fit(L); L.start.fill(null); L.on = L.dirty = true; L.arrived = performance.now() / 1000; frame(L, L.arrived); }); }
  function prepare(slide) { LIVE.filter(L => L.slide === slide && !L.on).forEach(L => { fit(L); L.dirty = true; guard(L, Array(L.def.beats).fill(-1), 0); }); }     // the empty stage, while the camera flies in
  function leave(slide) { LIVE.filter(L => L.slide === slide).forEach(L => { L.on = false; cancelAnimationFrame(L.raf); }); }
  document.addEventListener('deck:leave', e => leave(e.target)); document.addEventListener('deck:fly', e => prepare(e.target)); document.addEventListener('deck:arrive', e => { enter(e.target); LIVE.filter(L => L.slide !== e.target && !L.on && L.dirty).forEach(poster); });
  function ready() { K._palette(document.documentElement); const f = [K.FONT.text, K.FONT.title].flatMap(n => ['500 40px ' + n, '600 40px ' + n]); return Promise.all(f.map(q => document.fonts.load(q).catch(() => 0))).then(() => LIVE.forEach(L => { if (!L.on) poster(L); })); }
  let loaded = null; const start = () => loaded || (bind(), loaded = ready());

  /* ---------- the check: every scene, every beat, at its middle and at its end ---------- */
  function check() {
    const bad = lost.map(cv => ({ slide: cv.closest('.step').id, element: 'scene ' + cv.dataset.scene, problem: 'no scene of that name in js/scenes.js', text: '' })), info = [];
    LIVE.forEach(L => {
      const { def, cv } = L, name = cv.dataset.scene, say = m => bad.push({ slide: L.slide.id, element: 'scene ' + name, problem: m, text: '' }), px = (cv.offsetWidth || 804) / def.size[0], c = document.createElement('canvas'); c.width = 960; c.height = Math.round(960 * def.size[1] / def.size[0]);
      const g = c.getContext('2d', { willReadFrequently: true }), used = new Set(); let ms = 0, n = 0; const seen = new Set();
      const shot = (ages, clock) => { const rec = [], t0 = performance.now(); paint(c, def, ages, clock, rec).forEach(q => used.add(q)); const d = g.getImageData(0, 0, c.width, c.height).data; ms += performance.now() - t0; n++; let sum = 0, h = 0; for (let i = 0; i < d.length; i += 404) { h = (h * 31 + d[i] + d[i + 1] * 3) >>> 0; sum += d[i] !== d[0] || d[i + 1] !== d[1]; } return { rec, hash: h, busy: sum }; };
      try {
        for (let b = 0; b < def.beats; b++) {
          const end = beatEnd(def, b), ages = x => Array.from({ length: def.beats }, (_, i) => i < b ? Infinity : i === b ? x : -1);
          shot(ages(end / 2), 1.3); const r = shot(ages(Infinity), 0), r2 = shot(ages(Infinity), 0), before = b ? shot(Array.from({ length: def.beats }, (_, i) => i < b ? Infinity : -1), 0) : null;
          if (r.hash !== r2.hash) say(`beat ${b}: two drawings of the same moment differ (Math.random or a clock is used in draw)`);
          if (!r.busy) say(`beat ${b}: the picture is empty`); if (before && before.hash === r.hash) say(`beat ${b}: a key press changes nothing`);
          if (b && !end) say(`beat ${b}: no movement is declared for it`); if (end > 4) say(`beat ${b} lasts ${end.toFixed(1)} s: the presenter waits; cut it in two (4 s at most)`);
          r.rec.forEach((a, i) => { const k = a.s.slice(0, 40); const once = (key, m) => { if (!seen.has(key)) { seen.add(key); say(m); } };
            if (a.size * px < (cv.offsetWidth > 1200 ? 21.9 : 15.9)) once('s' + k, `beat ${b}: "${k}" is ${(a.size * px).toFixed(1)} px on the slide: too small`);
            if (a.x0 < 0 || a.y0 < 0 || a.x1 > def.size[0] || a.y1 > def.size[1]) once('o' + k, `beat ${b}: "${k}" leaves the picture`);
            r.rec.slice(i + 1).forEach(z => { if (a.x0 + 4 < z.x1 && z.x0 + 4 < a.x1 && a.y0 + 4 < z.y1 && z.y0 + 4 < a.y1) once('v' + k + z.s, `beat ${b}: "${k}" and "${z.s.slice(0, 40)}" overlap`); }); });
        }
        for (const [k, q] of Object.entries(def.time || {})) { if (!used.has(k)) say(`time.${k} is declared and never used`); const cv_ = q[3] || 'move', max = /move|linear|walk/.test(cv_) ? 3 : .6; if (q[2] > max) say(`time.${k} lasts ${q[2]} s: ${max} s at most for "${cv_}"`); if (q[2] < .15) say(`time.${k} lasts ${q[2]} s: too short to be seen`); }
        for (const [k, v] of Object.entries(def.words || {})) if (/—/.test(v)) say(`words.${k} contains a long dash`);
      } catch (e) { say(e.message); }
      if (ms / n > 40) say(`${(ms / n).toFixed(0)} ms per image: too slow for a projector laptop`); info.push({ scene: name, beats: def.beats, ms: +(ms / n).toFixed(1) });
    });
    return { problems: bad, info };
  }
  function repaint() { K._palette(document.documentElement); LIVE.forEach(L => { L.shown = -1; L.drawn = 0; if (!L.on) poster(L); }); }
  window.Scenes = { check, repaint, words(cv) { const L = LIVE.find(q => q.cv === cv); if (L) { L.def = worded(cv, DEF[cv.dataset.scene]); repaint(); } }, wordsOf: cv => (LIVE.find(q => q.cv === cv) || { def: {} }).def.words || {}, start, get ready() { return start(); }, list: LIVE, all: DEF, finish() { return start().then(() => LIVE.forEach(L => { L.on = false; poster(L); })); },
    still(name, ages, clock = 0, w = 1280) { const d = DEF[name], c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * d.size[1] / d.size[0]); paint(c, d, ages || finals(d), clock); return c; }, beatEnd: (n, b) => beatEnd(DEF[n], b), beats: n => DEF[n].beats };
})();
