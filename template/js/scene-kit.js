/* SCENE KIT: clean drawn scenes on a canvas, for ideas that are situations and not formulas.
   One world, one scale, one light, one line:
     - everything is drawn in CENTIMETRES at its real size (a door is 210, an adult 170, a car 420 long);
     - put(x, z, fn) places it in metres, x to the right and z away from the viewer, in true perspective:
       the same person is smaller further away, and people of the same height keep their eyes on the horizon;
     - light comes from the top left: every object has one lit tone and one shaded tone of the same colour;
     - the outline has one weight on screen, thinner with distance, never scaled by accident.
   People use the body-segment proportions of Drillis and Contini (fractions of height), joints solved by
   two-bone inverse kinematics, and a walk whose feet stay fixed on the ground.
   Colours come from the deck's variables (--text --accent --hi --alt --card --bg); materials are in K.C.
   Used by scene.js. Guide and catalogue: reference/scenes.md of the skill. */
(function () {
  'use strict';
  let tone = 1, g = null, W = 1920, H = 1080, now = 0, base = 1, depth = 1, rec = null;
  const TAU = Math.PI * 2, LINE = 4;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };   // fixed "random": the same every time

  /* ---------- colours ---------- */
  const C = { skin: ['#F3CDB0', '#E2AC84', '#C68A5E', '#9A6440', '#6B432C'], hair: ['#2B211E', '#5A3A28', '#8C5A34', '#C79A5B', '#A9A39D'],
    white: '#FFFDF8', paper: '#FBF6EC', wood: '#C08F5F', wood2: '#8E6240', metal: '#A7AFB3', dark: '#3A3A42', glass: '#C4DDE2', leaf: '#7FA66D', leaf2: '#5D8A5B',
    sky: '#D5E7E9', sky2: '#F7EBD8', sand: '#EBD3A7', sea: '#7FB4BC', grass: '#B9CB97', road: '#8C8886', pave: '#DDD3C4', wall: '#EFE3D0', brick: '#CF9474', roof: '#B5654A', sun: '#F4C873',
    denim: '#4E6480', night: '#262238', blue: '#5B86A8', yellow: '#E3B24F', rose: '#DFA2A0', grey: '#BDB6AD' };
  function palette(el) {
    const s = getComputedStyle(el), v = (n, d) => { const x = s.getPropertyValue(n).trim(); return /^#[0-9a-f]{6}$/i.test(x) ? x : d; };
    C.ink = v('--text', '#201B1B'); C.bg = v('--bg', '#F0E6D4'); C.card = v('--card', '#F6F0E6'); C.muted = v('--muted', '#58514D'); C.line = v('--line', '#D8CEBF');
    C.accent = v('--accent', '#6E1E2B'); C.hi = v('--hi', '#C83E46'); C.alt = v('--alt', '#1C5E40');
    if (s.getPropertyValue('--scene-tone').trim() === 'sober' && tone === 1) { tone = .8; for (const k of ['wood', 'wood2', 'leaf', 'leaf2', 'sky', 'sky2', 'sand', 'sea', 'grass', 'brick', 'roof', 'sun', 'blue', 'yellow', 'rose', 'denim']) C[k] = blend(blend(C[k], C.grey, .3), C.bg, .12); }      // professional register: calmer materials, finer line
    FONT.text = s.getPropertyValue('--sans').trim() || 'sans-serif'; FONT.title = s.getPropertyValue('--hand').trim() || FONT.text; FONT.arabic = s.getPropertyValue('--arabic').trim() || FONT.text;
  }
  const FONT = {};
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const blend = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(mix(v, q[i], k)).toString(16).padStart(2, '0')).join(''); };
  const shade = (c, k = .2) => blend(c, blend(C.accent, C.ink, .55), k);     // shadows are coloured, never grey
  const tint = (c, k = .3) => blend(c, '#FFFDF8', k);
  const lum = c => { const f = rgb(c).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const readableOn = c => { const l = lum(c), a = (l + .05) / (lum(C.ink) + .05), b = (lum(C.white) + .05) / (l + .05); return a >= b ? C.ink : C.white; };

  /* ---------- lines and shapes. Units are those of the current frame: cm inside put(), canvas units outside ---------- */
  const scaleNow = () => { const m = g.getTransform(); return Math.hypot(m.a, m.b) / base; };
  const pen = (k = 1) => LINE * tone * k * Math.pow(depth, .55) * clamp(Math.sqrt(9 / V.width * W / 1920), .55, 1.35) / scaleNow();   // a wide shot gets a finer line, a close shot a stronger one
  function at(x, y, s, fn, o = {}) { const a = o.a ?? 1; if (a <= .003 || s === 0) return; g.save(); g.globalAlpha *= a; g.translate(x, y); if (o.rot) g.rotate(o.rot); Array.isArray(s) ? g.scale(s[0], s[1]) : g.scale(s, s); fn(); g.restore(); }
  function ink(p, k = 1, c) { g.strokeStyle = c || C.ink; g.lineWidth = pen(k); g.lineJoin = g.lineCap = 'round'; g.stroke(p); }
  // o.shade: path of the shaded side (clipped to the shape); o.lit: path of a highlight; o.line: 0 for no outline
  function shape(d, fill, o = {}) {
    const p = d instanceof Path2D ? d : new Path2D(d);
    if (fill) { g.fillStyle = fill; g.fill(p); }
    if (o.shade || o.lit) { g.save(); g.clip(p); if (o.shade) { g.fillStyle = shade(fill, o.dark ?? .2); g.fill(new Path2D(o.shade)); } if (o.lit) { g.fillStyle = tint(fill, .35); g.fill(new Path2D(o.lit)); } g.restore(); }
    if (o.line !== 0) ink(p, o.line || 1, o.stroke);
  }
  function rect(x, y, w, h, r, fill, o = {}) { const p = new Path2D(); p.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); if (o.side) o = Object.assign({ shade: `M${x + w * (1 - o.side)} ${y} h${w} v${h} h${-w} Z` }, o); shape(p, fill, o); }
  function disc(x, y, r, fill, o = {}) { const p = new Path2D(); p.ellipse(x, y, r, o.ry || r, 0, 0, TAU); shape(p, fill, o); }
  function line(pts, w, c, o = {}) { g.save(); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.lineWidth = w || pen(); g.strokeStyle = c || C.ink; g.lineCap = o.cap || 'round'; g.lineJoin = 'round'; if (o.dash) { g.setLineDash(o.dash); g.lineDashOffset = o.off || 0; } g.stroke(); g.restore(); }
  function limb(pts, w, c) { line(pts, w + 2 * pen(), C.ink); line(pts, w, c); }                       // a rounded tube with the same outline as everything else
  // a tapered limb: one width per joint, one outline around the whole, no seam at the joints
  function tube(pts, w, c) {
    const p = new Path2D(); pts.forEach((a, i) => { p.moveTo(a[0] + w[i] / 2, a[1]); p.arc(a[0], a[1], w[i] / 2, 0, TAU); const b = pts[i + 1]; if (!b) return; const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, u = w[i] / 2, v = w[i + 1] / 2;
      p.moveTo(a[0] + nx * u, a[1] + ny * u); p.lineTo(a[0] - nx * u, a[1] - ny * u); p.lineTo(b[0] - nx * v, b[1] - ny * v); p.lineTo(b[0] + nx * v, b[1] + ny * v); p.closePath(); });
    ink(p, 2); g.fillStyle = c; g.fill(p);
  }
  function shadow(rx, x = 0, k = 1) { g.save(); g.globalAlpha *= .2 * k; g.fillStyle = blend(C.accent, C.ink, .5); g.beginPath(); g.ellipse(x + rx * .08, 0, rx, Math.max(3, rx * .085), 0, 0, TAU); g.fill(); g.restore(); }

  const sheets = [];
  function faded(a, fn) {
    const m = g.getTransform(), main = g, c = sheets.pop() || document.createElement('canvas'); c.width = main.canvas.width; c.height = main.canvas.height; const r0 = rec; rec = null;
    g = c.getContext('2d'); g.setTransform(m); g.lineJoin = g.lineCap = 'round'; try { fn(); } finally { g = main; rec = r0; }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha *= a; g.drawImage(c, 0, 0); g.restore(); sheets.push(c);
  }

  /* ---------- the camera ----------
     width: metres visible at z = 0; eye: height of the eye (m); dist: distance of the viewer (m), small = strong perspective;
     ground: where the floor at z = 0 falls in the picture (0 top, 1 bottom); x: what the camera looks at. */
  const V = { x: 0, width: 9, eye: 1.45, dist: 9, ground: .86 };
  const view = o => Object.assign(V, o);
  const ppm = z => W / V.width * V.dist / Math.max(.5, V.dist + z);
  const horizon = () => V.ground * H - V.eye * W / V.width;
  const project = (x, z = 0, cm = 0) => { const k = ppm(z); return [W / 2 + (x - V.x) * k, horizon() + (V.eye - cm / 100) * k, k / 100]; };
  function put(x, z, fn, o = {}) { const [X, Y, k] = project(x, z, o.up || 0), d0 = depth; depth = V.dist / Math.max(.5, V.dist + z); at(X, Y, k * (o.s || 1), fn, o); depth = d0; }

  /* ---------- people ---------- */
  // fractions of height: hip .530, knee .285, ankle .039, shoulder .818, chin .870; upper arm .186, forearm .146, hand .108
  const BODY = { hip: .53, ankle: .039, shoulder: .818, upper: .186, fore: .19, thigh: .245, shank: .246 };
  function reach(ax, ay, bx, by, l1, l2, pick) {              // two-bone inverse kinematics: where the elbow or the knee is
    let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-6; const far = (l1 + l2) * .999;
    if (d > far) { bx = ax + dx / d * far; by = ay + dy / d * far; dx = bx - ax; dy = by - ay; d = far; }
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), mx = ax + dx / d * a, my = ay + dy / d * a;
    const p = [mx - dy / d * h, my + dx / d * h], q = [mx + dy / d * h, my - dx / d * h];
    return [pick(p, q) ? p : q, [bx, by]];
  }
  // hands, from their own shoulder, in fractions of height: [near x, near y, far x, far y]
  const POSE = { rest: [.012, .372, .045, .37], talk: [.2, .13, .17, .2], point: [.35, -.03, .045, .37], offer: [.3, .1, .26, .11], think: [.135, -.035, .15, .17], hips: [.035, .235, .045, .37],
    raise: [.09, -.35, .045, .37], hold: [.2, .14, .15, .15], phone: [.15, .0, .045, .37], write: [.29, .2, .24, .2], cheer: [.1, -.33, .15, -.31], open: [-.2, .22, .26, .2] };
  const MOOD = { calm: [0, 0], smile: [0, 1], happy: [-3, 2], worried: [7, -1], surprised: [-9, 3], angry: [-7, -2] };
  const HAIR = {
    short: [null, 'M-47 4 C-60 -42 -34 -74 6 -72 C44 -72 58 -44 48 -18 C34 -32 14 -36 -4 -34 C-16 -28 -20 -14 -23 0 C-27 9 -43 14 -47 4 Z'],
    side: [null, 'M-47 4 C-58 -42 -36 -72 4 -74 C40 -76 62 -48 50 -14 C44 -30 30 -44 10 -46 C2 -34 -14 -28 -20 -22 C-22 -10 -22 -4 -25 2 C-29 9 -43 14 -47 4 Z'],
    long: ['M-20 -66 C-62 -58 -66 0 -60 44 C-58 74 -46 92 -26 92 C-4 92 2 70 -4 44 L-4 -40 Z', 'M-47 10 C-60 -42 -34 -74 6 -73 C44 -72 58 -42 48 -14 C38 -30 18 -40 2 -44 C-4 -28 -16 -16 -22 -2 C-26 12 -42 22 -47 10 Z'],
    bun: ['M-58 -52 a21 21 0 1 0 42 0 a21 21 0 1 0 -42 0 Z', 'M-47 4 C-60 -42 -34 -74 6 -72 C44 -72 58 -44 48 -18 C34 -34 14 -40 -2 -40 C-12 -28 -18 -14 -23 0 C-27 9 -43 14 -47 4 Z'],
    curly: [null, 'M-44 14 C-60 14 -66 -8 -54 -18 C-66 -34 -52 -54 -38 -52 C-36 -72 -10 -82 2 -70 C18 -84 44 -72 44 -54 C60 -50 62 -28 50 -18 C40 -30 30 -28 24 -34 C12 -26 4 -34 -6 -28 C-8 -16 -18 -14 -20 -2 C-22 10 -34 18 -44 14 Z'],
    bald: [null, 'M-46 8 C-52 -6 -48 -22 -42 -28 C-34 -22 -26 -12 -24 0 C-26 10 -42 16 -46 8 Z'] };
  function head(o, r) {                                          // drawn on a head 116 units tall that looks to the right
    const skin = C.skin[o.skin ?? 1], hc = o.hairColor || C.hair[o.hairTone ?? 0], hr = HAIR[o.hair || 'short'], scarf = o.scarf, [brow, lip] = MOOD[o.mood || 'smile'], blink = !o.still && (now * .31 + rnd(o.seed || 1) * 5) % 1.3 < .035;
    if (scarf) shape('M6 -74 C-44 -76 -64 -36 -60 12 C-58 56 -50 84 -20 96 C10 104 40 92 44 66 L40 -40 Z', scarf, { shade: 'M-64 -40 C-50 20 -40 70 0 110 L-80 110 Z' });
    else if (hr[0]) shape(hr[0], hc, { shade: 'M-70 0 h50 v110 h-50 Z' });
    shape('M-43 -8 C-43 -44 -22 -60 4 -60 C34 -60 48 -36 47 -8 C47 4 49 14 46 28 C41 48 22 59 6 57 C-20 54 -40 36 -43 -8 Z', skin, { shade: 'M-60 -10 C-20 -6 -30 40 14 70 L-60 70 Z', dark: .13 });
    if (!scarf) shape('M-24 -4 C-36 -10 -40 10 -30 16 C-24 20 -20 14 -20 8', skin);
    g.fillStyle = C.ink; for (const x of [15, 37]) { g.beginPath(); g.ellipse(x, -1, o.mood === 'surprised' ? 5.4 : 4.4, blink ? .8 : o.mood === 'surprised' ? 6.6 : 5.6, 0, 0, TAU); g.fill(); }
    const w = pen(1.1), by = -17 + (brow < 0 ? brow * .6 : -1), tl = brow > 0 ? -brow * .8 : o.mood === 'angry' ? 6 : 0;    // worried: inner ends up; angry: inner ends down
    line([[8, by - tl * .2 + (tl < 0 ? 3 : -2)], [20, by + (tl ? tl * .6 : -1)]], w, scarf ? C.hair[0] : o.hair === 'bald' ? C.ink : shade(hc, .3)); line([[32, by + (tl ? tl * .6 : -1)], [43, by - tl * .2 + (tl < 0 ? 3 : -1)]], w, scarf ? C.hair[0] : o.hair === 'bald' ? C.ink : shade(hc, .3));
    ink(new Path2D('M29 3 C33 9 34 13 28 14'), .75, shade(skin, .5));
    if (o.beard) shape('M-22 14 C-16 26 -4 24 8 24 C20 18 36 18 46 22 C46 48 24 64 6 62 C-14 60 -24 36 -22 14 Z', hc, { line: .7 });
    const talk = o.talk ? Math.abs(Math.sin(now * 9) * Math.sin(now * 5.3 + 1)) * o.talk : 0, my = 33;
    if (talk > .08 || lip === 3) { const q = new Path2D(); q.ellipse(25, my + 1, lip === 3 ? 5 : 8, lip === 3 ? 7 : 1.5 + talk * 7, 0, 0, TAU); g.fillStyle = shade('#8E2F35', .2); g.fill(q); ink(q, .7); }
    else ink(new Path2D(`M${15 - (lip === 2 ? 2 : 0)} ${my - lip * 1.4} Q25 ${my + lip * 4.5} ${36 + (lip === 2 ? 2 : 0)} ${my - lip * 1.8}`), 1.1, o.beard ? C.paper : null);
    if (scarf) { const p = new Path2D('M6 -74 C46 -76 62 -40 56 0 C56 40 48 76 14 84 C-22 86 -50 50 -50 4 C-52 -44 -28 -73 6 -74 Z M2 -44 C-20 -38 -24 -8 -20 14 C-16 42 4 58 18 56 C36 54 46 34 46 8 C48 -22 34 -50 2 -44 Z'); g.fillStyle = scarf; g.fill(p, 'evenodd'); ink(p); }
    else shape(hr[1], hc, { shade: 'M-70 -30 C-30 -40 -30 0 -20 30 L-80 30 Z' });
    if (o.cap) { shape('M-48 -18 C-52 -62 -22 -80 6 -79 C38 -78 52 -52 49 -24 C20 -34 -16 -32 -48 -18 Z', o.cap, { shade: 'M-60 -90 h34 v90 h-34 Z' }); shape('M20 -34 C46 -36 72 -28 80 -18 C64 -16 46 -20 28 -24 Z', o.cap); }
    if (o.glasses) for (const x of [14, 38]) { const q = new Path2D(); q.ellipse(x, 0, 10.5, 10, 0, 0, TAU); g.fillStyle = 'rgba(255,255,255,.25)'; g.fill(q); ink(q, .8); }
    if (o.glasses) line([[3, -1], [-22, -4]], pen(.8));
  }
  const STRIDE = .7;                                              // one full cycle, in body heights
  function step(f) {                                              // the foot during the cycle: on the ground 55% of the time, exactly as fast as the body goes forward
    f -= Math.floor(f); if (f < .55) return { x: (.275 - f) * STRIDE, y: f > .4 ? (f - .4) * .22 : 0, tip: f < .08 ? -.3 * (1 - f / .08) : f > .4 ? (f - .4) * 3.2 : 0, down: true };
    const s = (f - .55) / .45, e = s * s * (3 - 2 * s); return { x: mix(-.275, .275, e) * STRIDE, y: .033 * (1 - s) + Math.sin(Math.PI * s) * .05, tip: mix(.48, -.3, e), down: false };
  }
  /* person({ x, z, h: 170, dir: 1 or -1, pose, to, k, walk, gait, sit, lean, mood, talk, skin 0-4, hair, hairTone 0-4, scarf, beard, glasses, cap,
              top, legs, shoes, wear: 'shirt' | 'jacket' | 'dress' | 'robe', bag, near: [x, y] cm, far: [x, y] cm, hold: fn, seed })
     pose -> to, by k (0 to 1). walk = metres walked so far: pass the x position itself and the feet never slide. near / far: a hand on an exact point, in cm from the feet. */
  function person(o) {
    put(o.x || 0, o.z || 0, () => {
      const h = o.h || 170, u = h, t = o.still ? 0 : now, sd = o.seed || 1, breath = Math.sin(t * 1.7 + sd * 2) * .0022 * u, gait = o.walk == null ? 0 : (o.gait ?? 1);
      const top = o.top || C.accent, legs = o.legs || C.denim, shoes = o.shoes || C.dark, skin = C.skin[o.skin ?? 1], wear = o.wear || 'shirt', child = h < 140;
      shadow(u * (o.sit ? .24 : .17), o.sit ? u * .08 : 0);
      /* legs: each foot, then the highest hip both supporting legs can reach */
      const ph = gait ? Math.abs(o.walk) * 100 / (STRIDE * u) : 0, feet = [step(ph), step(ph + .5)].map((f, i) => ({ x: f.x * gait + (i ? .034 : -.03) * (1 - gait) + (i ? .012 : -.012), y: f.y * gait, tip: f.tip * gait, down: f.down }));
      let hip = BODY.hip - .0008; const len = (BODY.thigh + BODY.shank) * .998;
      if (gait) feet.forEach(f => { if (f.down) hip = Math.min(hip, BODY.ankle + f.y + Math.sqrt(len * len - f.x * f.x)); });
      if (o.sit) { hip = o.sit / u + .02; feet[0].x = .235; feet[1].x = .285; }
      const HX = [-.026 * u, .03 * u], HY = -hip * u;
      const drawLeg = i => { const f = feet[i], ax = f.x * u, ay = -(BODY.ankle + f.y) * u, [kn, an] = reach(HX[i], HY, ax, ay, BODY.thigh * u, BODY.shank * u, (p, q) => p[0] > q[0]), c = i ? shade(legs, .2) : legs;
        const bare = wear === 'dress', cu = [mix(kn[0], an[0], .9), mix(kn[1], an[1], .9)];
        if (bare) tube([[HX[i], HY], kn, an], [.082 * u, .056 * u, .036 * u], i ? shade(skin, .14) : skin);
        else tube([cu, an], [.034 * u, .034 * u], shade(skin, .1));
        at(an[0], an[1], u, () => shape('M-.03 -.016 C-.038 .012 -.036 .03 -.031 .038 L.094 .038 C.104 .038 .104 .022 .09 .014 C.07 .004 .048 0 .034 -.018 Z', i ? shade(shoes, .15) : shoes, { lit: 'M-.05 .029 h.2 v.02 h-.2 Z' }), { rot: f.tip });
        if (!bare) tube([[HX[i], HY], kn, cu], [.09 * u, .068 * u, .054 * u], c); };
      const bend = (o.lean || 0) + (gait ? .03 * gait : 0);
      const upper = fn => { g.save(); g.translate(0, HY); g.rotate(bend); g.translate(0, -HY); fn(); g.restore(); };
      const sy = HY - (BODY.shoulder - BODY.hip) * u + breath, SX = [-.052 * u, .05 * u];
      const A = POSE[o.pose || 'rest'], B = POSE[o.to || o.pose || 'rest'], k = o.k ?? 0, hand = A.map((v, i) => mix(v, B[i], k));
      if (gait) { const amt = (A === POSE.rest ? 1 - k : 0) * gait; hand[0] = mix(hand[0], feet[1].x * .72, amt); hand[2] = mix(hand[2], feet[0].x * .72 + .02, amt); hand[1] = mix(hand[1], .345 - Math.max(0, feet[1].x) * .22, amt); hand[3] = mix(hand[3], .345 - Math.max(0, feet[0].x) * .22, amt); }
      if (!gait && !o.near) { hand[1] += Math.sin(t * 1.7 + sd) * .003; if (o.talk && (B === POSE.talk || B === POSE.open || B === POSE.offer)) { hand[0] += Math.sin(t * 3.1 + sd) * .012 * o.talk; hand[1] += Math.sin(t * 4.3 + sd) * .018 * o.talk; } }
      const drawArm = i => { const own = i ? o.far : o.near, tx = own ? own[0] : SX[i] + hand[i * 2] * u, ty = own ? own[1] : sy + hand[i * 2 + 1] * u, c = i ? shade(top, .2) : top;
        const [el, ha] = reach(SX[i], sy + .012 * u, tx, ty, BODY.upper * u, BODY.fore * u, (p, q) => p[1] - p[0] * .8 > q[1] - q[0] * .8), w = .054 * u;
        const cuff = [mix(el[0], ha[0], .8), mix(el[1], ha[1], .8)], sk = i ? shade(skin, .12) : skin; if (i === 0 && o.hold) at(ha[0], ha[1], 1, o.hold);
        at(ha[0], ha[1], u, () => shape('M-.034 -.015 C-.014 -.023 .002 -.024 .012 -.021 C.012 -.034 .026 -.04 .031 -.031 C.034 -.024 .032 -.018 .034 -.012 C.044 -.004 .044 .015 .032 .021 C.012 .027 -.014 .021 -.034 .016 Z', sk), { rot: Math.atan2(ha[1] - el[1], ha[0] - el[0]) }); tube([[SX[i], sy + .012 * u], el, cuff], [.066 * u, .054 * u, .046 * u], c);
        if (!i) { g.fillStyle = c; g.beginPath(); g.arc(SX[0] + .012 * u, sy + .012 * u, .034 * u, 0, TAU); g.fill(); }                          // no seam between the sleeve and the shoulder
        if (i === 1 && o.holdFar) at(ha[0], ha[1], 1, o.holdFar); };
      upper(() => drawArm(1)); if (wear !== 'robe') { drawLeg(1); drawLeg(0); } else { for (const i of [1, 0]) at(feet[i].x * u, -(BODY.ankle + feet[i].y) * u, u, () => shape('M-.03 -.012 L-.03 .038 L.098 .038 C.106 .02 .086 .004 .056 -.002 L.03 -.02 Z', shoes), { rot: feet[i].tip }); }
      const X = v => v * u, sp = Math.max(...feet.map(f => f.x)), sm = Math.min(...feet.map(f => f.x));
      if ((wear === 'dress' || wear === 'robe') && !o.sit) { const L = wear === 'robe' ? .06 : .3, a = Math.min(-.1, sm - .045), b = Math.max(.105, sp + .06);
        shape(`M${X(-.078)} ${HY - X(.1)} C${X(-.1)} ${HY} ${X(a)} ${-X(L + .1)} ${X(a)} ${-X(L)} Q${X((a + b) / 2)} ${-X(L - .018)} ${X(b)} ${-X(L)} C${X(b)} ${-X(L + .1)} ${X(.1)} ${HY} ${X(.08)} ${HY - X(.1)} Z`, top, { shade: `M${X(-.3)} ${HY - X(.2)} L${X(-.03)} ${HY - X(.1)} L${X(a + .07)} 0 L${X(-.4)} 0 Z` }); }
      if (o.sit && (wear === 'dress' || wear === 'robe')) limb([[X(0), HY - X(.01)], [X(.235), HY - X(.0)]], X(.1), top);
      upper(() => {
        const hipL = HY + X(.03);
        tube([[X(.006), sy - X(.075)], [X(.002), sy]], [X(.05), X(.056)], shade(skin, .12));
        shape(`M${X(-.03)} ${sy - X(.034)} C${X(-.075)} ${sy - X(.026)} ${X(-.092)} ${sy} ${X(-.09)} ${sy + X(.05)} C${X(-.084)} ${sy + X(.13)} ${X(-.074)} ${sy + X(.17)} ${X(-.078)} ${hipL} Q0 ${hipL + X(.02)} ${X(.082)} ${hipL} C${X(.08)} ${sy + X(.17)} ${X(.1)} ${sy + X(.13)} ${X(.1)} ${sy + X(.05)} C${X(.1)} ${sy} ${X(.08)} ${sy - X(.026)} ${X(.04)} ${sy - X(.034)} Q0 ${sy - X(.015)} ${X(-.03)} ${sy - X(.034)} Z`,
          top, { shade: `M${X(-.2)} ${sy - X(.1)} L${X(-.05)} ${sy - X(.05)} C${X(-.03)} ${sy + X(.1)} ${X(-.045)} ${sy + X(.2)} ${X(-.03)} ${hipL + X(.05)} L${X(-.2)} ${hipL + X(.05)} Z` });
        if (wear === 'jacket') { shape(`M${X(.012)} ${sy - X(.03)} L${X(.05)} ${sy - X(.03)} L${X(.05)} ${sy + X(.1)} Z`, C.white, { line: .7 }); line([[X(.05), sy + X(.1)], [X(.045), hipL]], pen(.8)); }
        if (o.bag) { line([[X(-.05), sy - X(.02)], [X(.07), sy + X(.24)]], X(.016), shade(o.bag, .3)); rect(X(.02), sy + X(.22), X(.13), X(.1), X(.018), o.bag, { side: .3 }); }
        const hr = X(child ? .098 : .086) / 58; at(X(.006), sy - X(child ? .142 : .132), hr, () => head(o, hr), { rot: (o.nod || 0) + (o.talk && !o.still ? Math.sin(t * 2.6 + sd) * .025 * o.talk : 0) });
        drawArm(0);
      });
    }, { s: 1, a: o.a });
  }
  // facing left is the same drawing mirrored around the feet
  const personM = o => { if (o.dir !== -1) return person(o); const [X] = project(o.x || 0, o.z || 0); g.save(); g.translate(2 * X, 0); g.scale(-1, 1); person(Object.assign({}, o, { dir: 1 })); g.restore(); };
  const headOf = (o, up = 12) => project((o.x || 0) + (o.dir === -1 ? -1 : 1) * .02, o.z || 0, (o.sit ? o.sit + (o.h || 170) * .5 : (o.h || 170) * 1.02) + up);   // where a bubble points

  /* ---------- objects, at real size in cm, standing on y = 0 ---------- */
  const THING = {
    table: ({ w = 140, h = 74, c = C.wood } = {}) => { shadow(w * .52); for (const x of [-w / 2 + 10, w / 2 - 15]) rect(x, -h + 4, 6, h - 4, 1, shade(c, .18)); rect(-w / 2, -h, w, 6, 2, c); },
    chair: ({ c = C.wood, dir = 1 } = {}) => at(0, 0, [dir, 1], () => { shadow(26); rect(-22, -90, 5, 88, 2, c); rect(-22, -88, 6, 36, 3, c); for (const x of [-21, 16]) rect(x, -44, 5, 44, 1, shade(c, .18)); rect(-24, -48, 48, 6, 3, c); }),
    door: ({ c = C.wood, open = 0 } = {}) => { rect(-52, -216, 104, 216, 2, shade(C.wall, .15)); rect(-45, -210, 90, 210, 1, shade(C.ink, .1)); at(-45, 0, [mix(1, .22, open), 1], () => { rect(0, -210, 90, 210, 1, c, { side: .12 }); rect(14, -192, 62, 78, 2, tint(c, .12), { line: .7 }); rect(14, -96, 62, 78, 2, tint(c, .12), { line: .7 }); disc(80, -102, 3.5, C.yellow, { line: .8 }); }); },
    window: ({ w = 130, h = 130, sky = C.sky } = {}) => { rect(-w / 2 - 6, -h - 6, w + 12, h + 12, 2, C.white); rect(-w / 2, -h, w, h, 1, sky, { line: .8, lit: `M${-w / 2 + 14} ${-h} h${w * .25} l${-w * .4} ${h} h${-w * .25} Z` }); line([[0, -h], [0, 0]], 5, C.white); line([[-w / 2, -h / 2], [w / 2, -h / 2]], 5, C.white); rect(-w / 2 - 12, 4, w + 24, 7, 2, C.white); },
    shelf: ({ w = 120, h = 190, c = C.wood, rows = 4, seed = 3 } = {}) => { shadow(w * .5); rect(-w / 2, -h, w, h, 2, c); const q = (h - 10) / rows, B = [C.accent, C.blue, C.alt, C.yellow, C.rose, C.paper]; for (let r = 0; r < rows; r++) { const y = -h + 6 + r * q; rect(-w / 2 + 6, y, w - 12, q - 6, 1, shade(c, .4), { line: .7 }); let x = -w / 2 + 9, i = 0; while (x < w / 2 - 22) { const bw = 4 + rnd(seed + r * 9 + i) * 5, bh = (q - 12) * (.62 + rnd(seed + r * 5 + i * 3) * .34); if (rnd(seed * 3 + r * 7 + i) > .14) rect(x, y + q - 6 - bh, bw, bh, .6, B[Math.floor(rnd(seed + r + i * 2) * 6)], { line: .55 }); x += bw + .6; i++; } } },
    plant: ({ h = 95 } = {}) => { shadow(20); for (let i = 0; i < 7; i++) at(0, -30, 1, () => shape('M0 0 C-12 -20 -10 -46 0 -62 C10 -46 12 -20 0 0 Z', i % 2 ? C.leaf : C.leaf2, { shade: 'M0 0 L0 -70 L-20 -70 L-20 0 Z' }), { rot: (i - 3) * .32, }); shape('M-17 -32 L17 -32 L12 0 L-12 0 Z', C.brick, { shade: 'M-20 -34 h14 v36 h-14 Z' }); },
    laptop: ({ screen = C.glass, dir = 1 } = {}) => at(0, 0, [dir, 1], () => { shape('M-17 0 L17 0 L15 -2.4 L-15 -2.4 Z', C.metal); at(13, -2, 1, () => { rect(-2, -23, 4, 23, 1, C.dark); }, { rot: .24 }); }),
    monitor: ({ w = 56, h = 34, draw } = {}) => { rect(-4, -14, 8, 13, 1, C.metal); rect(-13, -3, 26, 3, 1, C.metal); rect(-w / 2, -h - 12, w, h, 2, C.dark); rect(-w / 2 + 2, -h - 10, w - 4, h - 4, 1, C.white, { line: 0 }); if (draw) { g.save(); g.beginPath(); g.rect(-w / 2 + 2, -h - 10, w - 4, h - 4); g.clip(); at(-w / 2 + 2, -h - 10, 1, () => draw(w - 4, h - 4)); g.restore(); } },
    sheet: ({ lines = 6, c = C.white, tick = 0 } = {}) => { rect(-10.5, -29.7, 21, 29.7, .8, c); for (let i = 0; i < lines; i++) line([[-7, -25 + i * 3.6], [i % 3 === 2 ? 2 : 7, -25 + i * 3.6]], 1.1, C.grey); if (tick) line([[-5, -7], [-2, -4], [6, -11]], 2, C.alt); },
    clipboard: ({ k = 1 } = {}) => { rect(-12, -32, 24, 32, 2, C.wood2); rect(-10, -29, 20, 27, .8, C.white, { line: .7 }); rect(-5, -34, 10, 4, 1, C.metal, { line: .8 }); for (let i = 0; i < 5; i++) { line([[-4, -24 + i * 4.6], [7, -24 + i * 4.6]], 1, C.grey); if (i < k * 5) line([[-8.4, -24 + i * 4.6], [-7.3, -23 + i * 4.6], [-5.8, -25.4 + i * 4.6]], .9, C.alt); } },
    phone: ({ c = C.dark } = {}) => { rect(-3.6, -13, 7.2, 15, 1.2, c); rect(-2.9, -12, 5.8, 12.6, .6, C.glass, { line: 0 }); },
    box: ({ w = 44, h = 34, c = '#CFA574' } = {}) => { shadow(w * .55); rect(-w / 2, -h, w, h, 1, c, { side: .28 }); rect(-5, -h, 10, h, 0, tint(c, .35), { line: .5 }); },
    bench: ({ w = 160, c = C.wood } = {}) => { shadow(w * .5); for (const x of [-w / 2 + 14, w / 2 - 20]) rect(x, -44, 6, 44, 1, C.dark); rect(-w / 2, -84, w, 11, 3, c); rect(-w / 2, -66, w, 11, 3, c); rect(-w / 2, -48, w, 8, 3, c); },
    lamp: ({ h = 460, on = 0 } = {}) => { shadow(18); if (on) { const q = g.createLinearGradient(0, -h, 0, 0); q.addColorStop(0, 'rgba(255,226,150,.55)'); q.addColorStop(1, 'rgba(255,226,150,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(42, -h + 10); g.lineTo(-90, 0); g.lineTo(210, 0); g.lineTo(74, -h + 10); g.fill(); } line([[0, 0], [0, -h + 30], [8, -h + 6], [44, -h]], 7 + 2 * pen(), C.ink); line([[0, 0], [0, -h + 30], [8, -h + 6], [44, -h]], 7, C.dark); rect(-8, -26, 16, 26, 2, C.dark); shape(`M38 ${-h - 6} h42 l6 14 h-54 Z`, on ? C.sun : C.dark); },
    sign: ({ h = 230, text = '', c = C.blue } = {}) => { shadow(14); rect(-3, -h, 6, h, 1, C.metal); const w = Math.max(60, text.length * 17 + 26); rect(-w / 2, -h - 8, w, 44, 5, c); write(text, 0, -h + 24, { size: 28, align: 'center', color: C.white, bold: 1 }); },
    tree: ({ h = 520, kind = 'round', seed = 1 } = {}) => { const s = h / 520, sw = Math.sin(now * .7 + seed) * .012; shadow(h * .24); at(0, 0, s, () => {
      if (kind === 'palm') { shape('M-15 0 C-8 -140 -10 -250 12 -372 L32 -372 C14 -250 18 -140 17 0 Z', C.wood, { shade: 'M-20 0 C-10 -140 -14 -250 12 -380 L18 -380 C2 -250 4 -140 0 0 Z' }); at(22, -374, 1, () => { for (const a of [-2.95, -2.45, -.7, -.2, -2.0, -1.15, -1.57]) at(0, 0, 1, () => shape('M0 -7 C50 -44 128 -34 172 26 C122 2 58 0 0 12 Z', a < -1.6 ? C.leaf2 : C.leaf, { shade: 'M0 4 C60 -14 120 -6 172 26 L160 40 L0 24 Z' }), { rot: a + .25 + sw * 2 }); }); return; }
      if (kind === 'cypress') { rect(-10, -60, 20, 60, 2, C.wood2); at(0, -40, 1, () => shape('M0 -480 C46 -340 66 -160 52 -30 C40 6 -40 6 -52 -30 C-66 -160 -46 -340 0 -480 Z', C.leaf2, { shade: 'M0 -480 L-90 -480 L-90 20 L-6 20 C-30 -160 -20 -340 0 -480 Z' }), { rot: sw }); return; }
      shape('M-17 0 C-10 -80 -12 -130 -20 -190 L-54 -250 L-38 -258 L-4 -210 L30 -262 L46 -252 L18 -186 C10 -130 12 -80 19 0 Z', C.wood2, { shade: 'M-20 0 C-12 -80 -14 -130 -22 -200 L-4 -200 C2 -130 -2 -80 0 0 Z' });
      at(0, -230, 1, () => shape('M-150 -40 C-190 -110 -140 -178 -82 -176 C-66 -262 44 -286 84 -216 C150 -226 192 -150 156 -96 C186 -34 128 22 74 2 C36 36 -28 34 -58 4 C-104 24 -150 0 -150 -40 Z', C.leaf, { shade: 'M-220 -120 C-120 -90 -110 -30 20 -26 C80 -22 130 -40 190 -70 L190 60 L-220 60 Z', lit: 'M-128 -96 C-134 -132 -104 -158 -74 -154 C-52 -152 -56 -138 -72 -138 C-96 -138 -112 -122 -114 -96 C-116 -84 -126 -84 -128 -96 Z' }), { rot: sw }); }); },
    car: ({ c = C.hi, spin = 0, dir = 1, flat = 0 } = {}) => at(0, 0, [dir, 1], () => { shadow(212); const b = 'M-208 -44 C-210 -68 -204 -84 -190 -88 L-160 -95 C-142 -122 -118 -142 -84 -146 C-40 -150 8 -149 40 -142 C70 -134 92 -114 112 -97 C152 -93 186 -87 200 -73 C210 -62 210 -48 208 -38 C207 -29 200 -26 192 -26 L-196 -26 C-206 -26 -208 -34 -208 -44 Z';
      shape(b, c, { shade: 'M-230 -58 C-100 -50 100 -50 230 -56 L230 0 L-230 0 Z', lit: 'M-200 -86 C-80 -92 60 -92 200 -78 L200 -72 C60 -84 -80 -84 -200 -78 Z' }); shape('M-142 -97 C-128 -119 -112 -134 -84 -137 L-30 -139 L-30 -97 Z', C.glass, { lit: 'M-110 -97 l26 -44 h22 l-26 44 Z' }); shape('M-19 -97 L-19 -139 C10 -139 28 -137 42 -131 C62 -122 78 -110 92 -97 Z', C.glass, { lit: 'M4 -97 l24 -44 h16 l-24 44 Z' });
      line([[-25, -92], [-25, -34]], pen(.7), shade(c, .5)); line([[84, -92], [76, -50], [82, -34]], pen(.7), shade(c, .5)); rect(-52, -84, 17, 4, 2, shade(c, .5), { line: 0 }); rect(52, -84, 17, 4, 2, shade(c, .5), { line: 0 }); shape('M176 -82 C190 -80 202 -72 206 -62 L184 -64 Z', C.paper, { line: .8 }); shape('M-206 -78 L-190 -80 L-190 -60 L-209 -58 Z', shade(C.hi, .1), { line: .8 });
      for (const x of [-128, 130]) { shape(`M${x - 41} -26 C${x - 41} -80 ${x + 41} -80 ${x + 41} -26 Z`, shade(C.ink, .2), { line: .8 }); disc(x, -31, 31, C.dark); disc(x, -31, 18, C.metal, { line: .8 }); at(x, -31, 1, () => { for (let i = 0; i < 5; i++) { const a = i * TAU / 5; line([[0, 0], [Math.cos(a) * 15, Math.sin(a) * 15]], 3.4, shade(C.metal, .4)); } }, { rot: spin }); } }),
    house: ({ w = 620, c = C.wall, roof = C.roof, seed = 1 } = {}) => { shadow(w * .52); rect(-w / 2, -290, w, 290, 1, c, { side: .16 }); shape(`M${-w / 2 - 34} -282 L${-w / 2 + 70} -430 L${w / 2 - 70} -430 L${w / 2 + 34} -282 Z`, roof, { shade: `M${w / 2 - 130} -440 h200 v170 h-160 Z` }); at(-w * .26, 0, 1, () => THING.door({ c: C.alt })); for (const x of [w * .06, w * .32]) at(x, -92, .92, () => THING.window({ w: 110, h: 110 })); },
    building: ({ floors = 4, cols = 4, c = C.brick, lit = 0, seed = 1, door = true } = {}) => { const w = cols * 210 + 60, h = floors * 300 + 40; shadow(w * .52); rect(-w / 2, -h, w, h, 1, c, { side: .14 }); rect(-w / 2 - 10, -h - 16, w + 20, 26, 2, tint(c, .25)); for (let f = 0; f < floors; f++) for (let i = 0; i < cols; i++) { if (door && f === 0 && i === Math.floor(cols / 2)) { at(-w / 2 + 135 + i * 210, 0, 1.12, () => THING.door({ c: C.wood2 })); continue; } rect(-w / 2 + 80 + i * 210, -f * 300 - 235, 110, 140, 2, lit && rnd(seed + f * 7 + i) < lit ? C.sun : C.glass, { line: .8 }); rect(-w / 2 + 70 + i * 210, -f * 300 - 95, 130, 9, 1, tint(c, .4), { line: .7 }); } },
    flag: ({ h = 150, c = C.hi, text = '' } = {}) => { shadow(12); rect(-2.5, -h, 5, h, 1, C.metal); const v = Math.sin(now * 2.2) * 3; shape(`M2 ${-h + 3} C24 ${-h - 5 + v} 42 ${-h + 13 - v} 66 ${-h + 5} L66 ${-h + 47} C42 ${-h + 55 - v} 24 ${-h + 37 + v} 2 ${-h + 45} Z`, c); if (text) write(text, 34, -h + 38, { size: 30, align: 'center', color: readableOn(c), bold: 1 }); },
    machine: ({ c = C.blue, on = 0, spin = 0 } = {}) => { shadow(112); for (const x of [-88, 70]) rect(x, -16, 18, 16, 2, C.dark); rect(-104, -176, 208, 162, 10, c, { side: .16 }); rect(-86, -158, 118, 72, 6, C.dark); rect(-79, -151, 104, 58, 3, on ? tint(C.glass, .3) : shade(C.glass, .45), { line: .7 }); for (const [x, y, r, d, k] of [[-46, -46, 21, 1, 9], [-10, -46, 15, -1.4, 7]]) at(x, y, 1, () => { for (let i = 0; i < k; i++) at(0, 0, 1, () => rect(-3.6, -r - 5, 7.2, 9, 1, C.metal, { line: .8 }), { rot: i * TAU / k }); disc(0, 0, r, C.metal, { line: .8 }); disc(0, 0, r * .36, C.dark, { line: .8 }); }, { rot: spin * d }); for (let i = 0; i < 3; i++) disc(56, -146 + i * 23, 7, on && i === Math.floor(now * 3) % 3 ? C.sun : shade(c, .35), { line: .8 }); rect(-124, -128, 24, 44, 3, C.metal); rect(100, -78, 24, 44, 3, C.metal); },
    server: ({ c = C.dark, on = 1 } = {}) => { shadow(36); rect(-32, -190, 64, 190, 4, c, { side: .18 }); for (let i = 0; i < 7; i++) { rect(-26, -182 + i * 25, 52, 20, 2, tint(c, .16), { line: .6 }); disc(-18, -172 + i * 25, 2.6, on && rnd(i + Math.floor(now * 2)) > .35 ? C.leaf : C.metal, { line: 0 }); line([[-6, -172 + i * 25], [20, -172 + i * 25]], 2, shade(c, .3)); } },
    balance: ({ tilt = 0, left, right } = {}) => { shadow(26); rect(-22, -7, 44, 7, 2, C.wood2); rect(-3, -84, 6, 78, 1, C.yellow); const a = tilt * .3, x = Math.cos(a) * 52, y = Math.sin(a) * 52; line([[-x, -80 - y], [x, -80 + y]], 5 + 2 * pen(), C.ink); line([[-x, -80 - y], [x, -80 + y]], 5, C.yellow); disc(0, -80, 5, C.yellow); for (const [q, w, fn] of [[-x, -y, left], [x, y, right]]) at(q, -80 + w, 1, () => { line([[0, 0], [-18, 40]], pen(.7)); line([[0, 0], [18, 40]], pen(.7)); if (fn) at(0, 40, 1, fn); shape('M-22 40 L22 40 C18 52 -18 52 -22 40 Z', C.yellow); }); },
    bulb: ({ on = 1 } = {}) => { shape('M-3 -4 C-3 -7 -5.5 -8 -5.5 -12.5 A5.5 5.5 0 0 1 5.5 -12.5 C5.5 -8 3 -7 3 -4 Z', on ? C.sun : C.white, { lit: 'M-4 -13 a4 4 0 0 1 4 -4 l0 2 a2 2 0 0 0 -2 2 Z' }); rect(-2.8, -4, 5.6, 4, .8, C.metal); },
    coins: ({ n = 5 } = {}) => { shadow(3); for (let i = 0; i < n; i++) rect(-2.4 + (rnd(i) - .5) * .4, -.55 * (i + 1), 4.8, .55, .25, C.yellow, { line: .7 }); },
    flask: ({ c = C.hi, level = .5 } = {}) => { const p = new Path2D('M-3 -24 L-3 -15 L-10 -3 C-11 -1 -10 0 -8 0 L8 0 C10 0 11 -1 10 -3 L3 -15 L3 -24 Z'); g.fillStyle = 'rgba(255,253,248,.7)'; g.fill(p); g.save(); g.clip(p); g.fillStyle = c; g.fillRect(-12, -18 * level, 24, 20); g.restore(); ink(p); rect(-4, -25, 8, 2, .8, C.white, { line: .8 }); },
    umbrella: ({ c = C.hi, h = 215 } = {}) => { shadow(80); rect(-3, -h, 6, h, 1, C.white); const p = (a, b) => `M0 ${-h - 34} C${a * .7} ${-h - 30} ${a} ${-h} ${a} ${-h + 24} Q${(a + b) / 2} ${-h + 10} ${b} ${-h + 24} C${b} ${-h} ${b * .7} ${-h - 30} 0 ${-h - 34} Z`; [[-120, -72], [-72, -24], [-24, 24], [24, 72], [72, 120]].forEach(([a, b], i) => shape(p(a, b), i % 2 ? C.white : c)); },
  };
  const thing = (name, x, z = 0, o = {}) => { if (!THING[name]) throw Error(`no object "${name}": draw it with K.define("${name}", ({...}) => { ... }) in centimetres (reference/scenes.md)`); put(x, z, () => THING[name](o), o); };
  const define = (name, fn) => { THING[name] = fn; };

  /* ---------- settings: quiet, paler than the subject ---------- */
  const soft = (c, k = .45) => blend(c, C.bg, k);
  function sky(a, b) { const y = horizon(), q = g.createLinearGradient(0, 0, 0, Math.max(10, y)); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, W, H); }
  function floor(c, z = 60) { const y = project(0, z)[1], q = g.createLinearGradient(0, y, 0, H); q.addColorStop(0, shade(c, .1)); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, y, W, H - y); }
  function band(c, z0, z1) { const a = project(0, z0)[1], b = project(0, z1)[1]; g.fillStyle = c; g.fillRect(0, a, W, b - a); }                 // a strip of floor between two depths
  function cloud(x, y, s = 1) { at(x, y, s, () => shape('M-96 30 C-128 30 -128 -10 -94 -14 C-92 -54 -38 -68 -16 -40 C10 -76 72 -60 70 -20 C108 -24 116 30 80 30 Z', 'rgba(255,253,248,.85)', { line: 0 })); }
  function ridge(c, z, top, seed, n = 9) { const [, y] = project(0, z); g.fillStyle = c; g.beginPath(); g.moveTo(-20, y + 4); let px = -20, py = y - top * (.5 + .5 * rnd(seed)); g.lineTo(px, py); for (let i = 1; i <= n; i++) { const x = i * (W + 40) / n - 20, q = y - top * (.35 + .65 * rnd(seed + i * 1.7)); g.bezierCurveTo(px + (x - px) * .5, py, px + (x - px) * .5, q, x, q); px = x; py = q; } g.lineTo(W + 20, y + 4); g.fill(); }
  const PLACE = {
    room: ({ wall = soft(C.wall, .3), ground = soft(C.wood, .45), back = 2.6, things = true } = {}) => { g.fillStyle = wall; g.fillRect(0, 0, W, H); const y = project(0, back)[1], q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, 'rgba(255,253,248,.55)'); q.addColorStop(.7, 'rgba(255,253,248,0)'); g.fillStyle = q; g.fillRect(0, 0, W, y); const f = g.createLinearGradient(0, y, 0, H); f.addColorStop(0, shade(ground, .1)); f.addColorStop(1, ground); g.fillStyle = f; g.fillRect(0, y, W, H); const s = project(0, back)[2]; g.fillStyle = tint(wall, .5); g.fillRect(0, y - 11 * s, W, 11 * s); line([[0, y], [W, y]], LINE * .6, shade(wall, .45)); line([[0, y - 11 * s], [W, y - 11 * s]], LINE * .35, shade(wall, .3)); if (things) { put(V.x * .0 - V.width * .3, back, () => THING.window({ w: 150, h: 140 }), { up: 95 }); } },
    street: ({ back = 9, town = soft(C.brick, .55), seed = 2 } = {}) => { sky(soft(C.sky, .15), soft(C.sky2, .1)); cloud(W * .2 + (now * 3) % 80, H * .15, 1); cloud(W * .72 + (now * 2) % 80, H * .1, .75);
      for (let r = 0; r < 2; r++) { const z = back + 16 - r * 8; for (let i = -9; i < 10; i++) { const w = 7 + rnd(seed + i + r * 30) * 3, h = (5 + rnd(seed + i * 3 + r * 9) * 7) * 100, [X, Y, k] = project(i * 8.4, z); if (X < -900 || X > W + 900) continue; const c = blend(town, i % 2 ? C.wall : C.bg, .25 + r * .1 + rnd(i + r) * .25); g.fillStyle = blend(c, C.sky, r ? 0 : .35); g.fillRect(X, Y - h * k, w * 100 * k, h * k + 4); g.fillStyle = shade(c, r ? .16 : .06); for (let f = 0; f < h / 300 - .6; f++) for (let j = 0; j < w / 2.2 - 1; j++) g.fillRect(X + (70 + j * 210) * k, Y - (f * 300 + 230) * k, 95 * k, 130 * k); } }
      floor(soft(C.pave, .1), back); band(soft(C.road, .35), -1.0, -9); const e = project(0, -1.0); line([[0, e[1]], [W, e[1]]], LINE * 1.6, soft(C.white, .1)); },
    park: () => { sky(soft(C.sky, .1), soft(C.sky2, .1)); cloud(W * .24 + (now * 3) % 80, H * .14, 1.1); cloud(W * .7 + (now * 2) % 80, H * .2, .8); ridge(blend(C.leaf, C.sky, .6), 60, H * .16, 4); ridge(blend(C.leaf, C.sky2, .5), 40, H * .09, 11, 6); floor(soft(C.grass, .15), 40); faded(.6, () => { for (const [x, z, k] of [[4.2, 20, 'round'], [13, 19, 'cypress'], [-3.4, 18, 'cypress'], [-9, 14, 'round'], [8.5, 13, 'round']]) put(x, z, () => THING.tree({ kind: k, seed: x })); }); },
    beach: () => { sky(soft(C.sky, .05), soft(C.sky2, .05)); disc(W * .8, H * .2, 70, soft(C.sun, .1), { line: 0 }); cloud(W * .28 + (now * 3) % 80, H * .15, 1); const y = horizon(); g.fillStyle = soft(C.sea, .1); g.fillRect(0, y, W, H); for (let i = 0; i < 26; i++) { const z = 14 + rnd(i) * 40, [X, Y, k] = project(rnd(i + 40) * 60 - 30 + Math.sin(now * .5 + i) * .4, z); line([[X, Y], [X + 170 * k, Y]], LINE * .7, 'rgba(255,253,248,.6)'); } const s = project(0, 9)[1] + Math.sin(now * .8) * 3; g.fillStyle = 'rgba(255,253,248,.85)'; g.fillRect(0, s - 7, W, 10); g.fillStyle = soft(C.sand, .1); g.fillRect(0, s, W, H - s); },
    night: () => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, shade(C.night, .3)); q.addColorStop(1, blend(C.night, C.accent, .5)); g.fillStyle = q; g.fillRect(0, 0, W, H); for (let i = 0; i < 70; i++) { g.globalAlpha = .35 + .5 * Math.abs(Math.sin(now * .6 + i * 1.7)); disc(rnd(i) * W, rnd(i + 200) * horizon() * .9, 1.4 + rnd(i + 9) * 2, C.paper, { line: 0 }); } g.globalAlpha = 1; disc(W * .84, H * .17, 52, C.paper, { line: 0 }); ridge(blend(C.night, C.accent, .28), 40, H * .12, 5); floor(blend(blend(C.night, C.accent, .35), C.paper, .2), 40); },
    plain: ({ c = C.card } = {}) => { g.fillStyle = c; g.fillRect(0, 0, W, H); },
  };
  const place = (name, o) => { if (!PLACE[name]) throw Error(`no setting "${name}"`); g.save(); PLACE[name](o); g.restore(); };

  /* ---------- words and signs, in canvas units (1920 wide), in front of the scene ---------- */
  const fontOf = o => `${o.bold ? 600 : 500} ${o.size || 44}px ${FONT[o.font || 'text']}`;
  const measure = (s, o = {}) => { g.save(); g.font = fontOf(o); const w = g.measureText(s).width; g.restore(); return w; };
  function write(s, x, y, o = {}) {
    s = String(s); const z = o.size || 44; g.save(); g.font = fontOf(o); g.fillStyle = o.color || C.ink; g.textAlign = o.align || 'left'; if (o.font === 'arabic') g.direction = 'rtl'; g.fillText(s, x, y); const w = g.measureText(s).width;
    if (rec && g.globalAlpha > .25 && !o.decor) { const m = g.getTransform(), x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x, P = [[x0, y - z * .74], [x0 + w, y - z * .74], [x0, y + z * .2], [x0 + w, y + z * .2]].map(p => [(m.a * p[0] + m.c * p[1] + m.e) / base, (m.b * p[0] + m.d * p[1] + m.f) / base]); rec.push({ s, size: z * scaleNow(), x0: Math.min(...P.map(p => p[0])), x1: Math.max(...P.map(p => p[0])), y0: Math.min(...P.map(p => p[1])), y1: Math.max(...P.map(p => p[1])) }); }
    g.restore(); return w;
  }
  const popIn = (x, y, k, fn, rot = 0) => { if (k > 0) at(x, y, mix(.9, 1, k), fn, { a: clamp(k * 1.6), rot }); };       // the house entrance: 0.9 to 1, with a fade
  function panel(w, h, fill, o = {}) { g.save(); g.globalAlpha *= .16; g.fillStyle = blend(C.accent, C.ink, .5); g.beginPath(); g.roundRect(-w / 2 + 4, -h / 2 + 10, w, h, o.r ?? 26); g.fill(); g.restore(); rect(-w / 2, -h / 2, w, h, o.r ?? 26, fill); }
  // a speech bubble whose tail ends exactly on [tx, ty]; the text gives it its size and is kept inside the picture
  function bubble(s, [tx, ty], k = 1, o = {}) {
    if (k <= 0) return; const z = o.size || 48, L = String(s).split('\n'), w = Math.max(...L.map(q => measure(q, { size: z, bold: o.bold, font: o.font }))) + z * 1.5, h = L.length * z * 1.28 + z * .85, up = o.up ?? 46, side = o.side ?? 1, fill = o.fill || C.white, c = o.color || readableOn(fill);
    const cx = clamp(tx + side * w * .3, w / 2 + 30, W - w / 2 - 30), cy = Math.max(h / 2 + 26, ty - up - h / 2), bx = clamp(tx + side * 16, cx - w / 2 + 44, cx + w / 2 - 44), b = cy + h / 2;
    at(tx, ty, mix(.9, 1, k), () => { g.translate(-tx, -ty); const p = new Path2D(), r = Math.min(30, h / 2), l = cx - w / 2, R = cx + w / 2, t = cy - h / 2; p.moveTo(l + r, t); p.lineTo(R - r, t); p.quadraticCurveTo(R, t, R, t + r); p.lineTo(R, b - r); p.quadraticCurveTo(R, b, R - r, b); p.lineTo(bx + 20, b); p.lineTo(tx, ty); p.lineTo(bx - 16, b); p.lineTo(l + r, b); p.quadraticCurveTo(l, b, l, b - r); p.lineTo(l, t + r); p.quadraticCurveTo(l, t, l + r, t); p.closePath(); shape(p, fill); L.forEach((q, i) => write(q, cx, t + z * 1.42 + i * z * 1.28, { size: z, bold: o.bold, align: 'center', color: c, font: o.font })); }, { a: clamp(k * 1.6) });
  }
  function label(s, x, y, k = 1, o = {}) { const z = o.size || 42, w = measure(s, { size: z, bold: 1 }) + z * 1.5, f = o.fill || C.ink; popIn(clamp(x, w / 2 + 20, W - w / 2 - 20), y, k, () => { rect(-w / 2, -z * .86, w, z * 1.72, z * .86, f, { line: o.line ?? 0 }); write(s, 0, z * .35, { size: z, bold: 1, align: 'center', color: readableOn(f) }); }); }
  // a number and what it means
  function figure(v, s, x, y, k = 1, o = {}) { const z = o.size || 120, t = o.small || 42, L = String(s).split('\n'), w = o.w || Math.max(measure(v, { size: z, bold: 1 }), ...L.map(q => measure(q, { size: t }))) + 96, h = z * 1.05 + L.length * t * 1.25 + 62, f = o.fill || C.white, c = readableOn(f); popIn(x, y, k, () => { panel(w, h, f); write(v, 0, -h / 2 + z * .98, { size: z, bold: 1, align: 'center', color: o.color || (f === C.white ? C.hi : c) }); L.forEach((q, i) => write(q, 0, -h / 2 + z * 1.05 + 20 + (i + .82) * t * 1.25, { size: t, align: 'center', color: c })); }); }
  function arrow(x0, y0, x1, y1, k = 1, o = {}) { if (k <= 0) return; const b = o.bend ?? .18, cx = (x0 + x1) / 2 - (y1 - y0) * b, cy = (y0 + y1) / 2 + (x1 - x0) * b, q = u => [(1 - u) ** 2 * x0 + 2 * u * (1 - u) * cx + u * u * x1, (1 - u) ** 2 * y0 + 2 * u * (1 - u) * cy + u * u * y1], P = Array.from({ length: 25 }, (_, i) => q(i / 24 * k)), e = P[24], p = P[21], a = Math.atan2(e[1] - p[1], e[0] - p[0]), z = o.head || 24, c = o.color || C.ink, w = o.w || 7; line(P, w, c); line([[e[0] - Math.cos(a - .5) * z, e[1] - Math.sin(a - .5) * z], e, [e[0] - Math.cos(a + .5) * z, e[1] - Math.sin(a + .5) * z]], w, c); }
  const mark = (ok, x, y, r = 40, k = 1) => popIn(x, y, k, () => { disc(0, 0, r, ok ? C.alt : C.hi); ok ? line([[-r * .42, r * .04], [-r * .1, r * .36], [r * .44, -r * .32]], r * .2, C.white) : [[-1, 1], [1, 1]].forEach(([a, b]) => line([[-r * .34 * a, -r * .34 * b], [r * .34 * a, r * .34 * b]], r * .2, C.white)); });
  function clock(x, y, r, hours, k = 1) { popIn(x, y, k, () => { disc(0, 0, r, C.white); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; line([[Math.sin(a) * r * .82, -Math.cos(a) * r * .82], [Math.sin(a) * r * .9, -Math.cos(a) * r * .9]], r * .035); } const m = (hours % 1) * TAU, q = hours / 12 * TAU; line([[0, 0], [Math.sin(q) * r * .48, -Math.cos(q) * r * .48]], r * .085); line([[0, 0], [Math.sin(m) * r * .74, -Math.cos(m) * r * .74]], r * .055); disc(0, 0, r * .06, C.hi, { line: 0 }); }); }
  const IMG = {};                                                  // the user's own drawing, SVG or PNG, at its real height in cm
  function image(src, x, z, cm, o = {}) { const im = IMG[src] || (IMG[src] = Object.assign(new Image(), { src })); if (im.complete && im.naturalWidth) put(x, z, () => { const w = cm * im.naturalWidth / im.naturalHeight; if (o.shadow !== 0) shadow(w * .5); g.drawImage(im, -w / 2, -cm, w, cm); }, o); return im; }

  window.K = { C, FONT, V, view, project, ppm, put, at, person: personM, headOf, thing, things: THING, define, tube, faded, place, places: PLACE, image, images: IMG, shape, rect, disc, line, limb, shadow, sky, floor, band, ridge, cloud,
    write, measure, bubble, label, figure, arrow, mark, clock, panel, popIn, clamp, mix, rnd, blend, shade, tint, soft, readableOn, get g() { return g; }, get W() { return W; }, get H() { return H; }, get now() { return now; },
    _begin(ctx, w, h, scale, t, record) { g = ctx; W = w; H = h; base = scale; now = t; depth = 1; rec = record || null; Object.assign(V, { x: 0, width: 9 * w / 1920, eye: 1.45, dist: 9, ground: .86 }); g.setTransform(scale, 0, 0, scale, 0, 0); g.globalAlpha = 1; g.lineJoin = g.lineCap = 'round'; g.textBaseline = 'alphabetic'; }, _palette: palette };
})();
