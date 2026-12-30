/* SCENES WITH PEOPLE, for a story, a use case, a population. Not loaded by the deck: copy the one you need into js/scenes.js.
   A pitch or a defense usually needs the drawing of the idea itself instead (js/scenes.js). See them: scenes.html?people. */

/* 1. DIALOGUE: a question, a hesitation, an answer. For a problem, a decision, two points of view. */
scene('dialogue', {
  size: [1920, 980],
  words: { ask: 'La question que tout\nle monde se pose ?', answer: 'La réponse,\nen une phrase.' },
  time: { walkIn: [0, .2, 1.6, 'walk'], ask: [1, .15, .35, 'enter'], hand: [1, 0, .5, 'move'], doubt: [2, 0, .5, 'move'], decide: [3, 0, .5, 'move'], answer: [3, .35, .35, 'enter'] },
  draw(S, K) {
    K.view({ width: 6.2, ground: .9 }); K.place('room');
    K.thing('shelf', 2.75, 2.4); K.thing('plant', -3.2, 2.2);
    const x = S.mix('walkIn', -3.9, -1.2), lost = S.p('doubt') * (1 - S.p('decide'));
    const A = { x, walk: x, gait: S.going('walkIn'), pose: 'rest', to: 'talk', k: S.p('hand'), talk: S.on(1) && !S.on(2) ? 1 : 0, wear: 'jacket', hair: 'side', seed: 1 };
    const B = { x: 1.2, dir: -1, h: 164, pose: S.on(3) ? 'think' : 'rest', to: S.on(3) ? 'open' : 'think', k: S.on(3) ? S.p('decide') : S.p('doubt'), mood: lost > .5 ? 'worried' : S.on(3) ? 'happy' : 'calm', talk: S.on(3) ? 1 : 0, wear: 'dress', hair: 'long', hairTone: 1, top: K.C.alt, seed: 2 };
    K.person(A); K.person(B);
    K.bubble(S.w.ask, K.headOf(A), S.p('ask'), { side: -1 });
    K.bubble(S.w.answer, K.headOf(B), S.p('answer'), { side: 1, fill: K.C.accent });
  } });

/* 2. JOURNEY: someone walks from one milestone to the next, the camera follows. For a method, a plan, a history. */
scene('journey', {
  size: [1920, 980],
  words: { stops: ['Observer', 'Mesurer', 'Décider'] },
  time: { go1: [0, .3, 1.9, 'walk'], in1: [0, 2.0, .35, 'enter'], go2: [1, 0, 2.2, 'walk'], in2: [1, 2.0, .35, 'enter'], go3: [2, 0, 2.2, 'walk'], in3: [2, 2.0, .35, 'enter'] },
  draw(S, K) {
    const gap = 3.1, x = -2.4 + 2.4 * S.p('go1') + gap * (S.p('go2') + S.p('go3'));
    K.view({ width: 7.4, ground: .87, x: x * .8 }); K.place('park');
    S.w.stops.forEach((s, i) => {
      const k = S.p('in' + (i + 1)), X = .75 + i * gap, [px, py] = K.project(X, .8, 150);
      K.thing('flag', X, .8, { text: String(i + 1), c: K.blend(K.C.grey, K.C.accent, k) });
      K.label(s, px + 60, py - 62, k, { size: 48 });
    });
    const gait = Math.max(S.going('go1'), S.going('go2'), S.going('go3'));
    K.person({ x, walk: x, gait, mood: S.p('in3') > .5 ? 'happy' : 'smile', pose: 'rest', to: 'cheer', k: S.p('in3'), hair: 'curly', skin: 3, top: K.C.yellow, bag: K.C.accent, seed: 5 });
  } });

/* 3. POPULATION: a proportion you can count. For a statistic, a sample, a risk. */
scene('population', {
  size: [1920, 980], idle: false,                  // nothing moves between the beats: no redraw, the laptop rests
  words: { count: '3 sur 10', meaning: 'sont concernées : 12 personnes sur 40' },
  time: { rise: [0, .1, 1.2, 'move'], pick: [1, 0, .9, 'move'], figure: [2, 0, .35, 'enter'] },
  draw(S, K) {
    const n = 40, chosen = 12, cols = 10, order = Array.from({ length: n }, (_, i) => i).sort((a, b) => K.rnd(a + 3) - K.rnd(b + 3)), rank = order.reduce((r, i, q) => (r[i] = q, r), []);
    K.view({ width: 12.6, eye: 17, dist: 60, ground: .95 }); K.place('plain');        // a long lens from high up: everybody the same size, nobody hidden
    for (let i = n - 1; i >= 0; i--) {
      const row = Math.floor(i / cols), col = i % cols, k = K.clamp(S.p('rise') * 2.2 - K.rnd(i) * 1.2), on = rank[i] < chosen ? K.clamp(S.p('pick') * 2 - rank[i] / chosen) : 0, wait = S.p('pick') * (1 - on);
      const seed = i + 1, hair = ['short', 'long', 'bun', 'curly', 'side', 'bald'][Math.floor(K.rnd(seed * 2) * 6)], pale = c => K.blend(c, K.C.card, .62 * wait);
      K.person({ x: (col - 4.5) * 1.12 + (row % 2 ? .28 : -.28), z: row * 2.9, h: 156 + K.rnd(seed) * 26, a: k, dir: K.rnd(seed * 5) > .5 ? 1 : -1, mood: 'calm', seed, still: true, hair, beard: hair === 'bald', hairTone: Math.floor(K.rnd(seed * 3) * 5), skin: Math.floor(K.rnd(seed * 7) * 5),
        top: K.blend(pale(K.C.grey), K.C.hi, on), legs: pale(K.C.denim), wear: hair === 'long' || hair === 'bun' ? 'dress' : 'shirt' });
    }
    K.figure(S.w.count, S.w.meaning, 960, 168, S.p('figure'), { size: 130, small: 46 });
  } });

/* 4. PROCESS: something enters, is transformed, comes out. For a cause and its effect, a model, a treatment, a law. */
scene('process', {
  size: [1920, 980],
  words: { input: 'Ce qui entre', rule: 'Ce qui transforme', output: 'Ce qui sort' },
  time: { input: [0, .2, .35, 'enter'], give: [1, 0, .9, 'move'], rule: [1, .7, .35, 'enter'], work: [1, .9, 2.0, 'move'], leave: [2, 0, .9, 'move'], output: [2, .7, .35, 'enter'] },
  draw(S, K) {
    K.view({ width: 7.6, ground: .86 }); K.place('room', { things: false });
    const item = (x, up, done) => K.put(x, 0, () => { K.things.box({ w: 40, h: 30, c: done ? K.C.leaf : undefined }); if (done) K.line([[-8, -15], [-2, -9], [9, -22]], 4, K.C.white); }, { up });
    const g = S.p('give'), l = S.p('leave');
    if (g < 1) item(K.mix(-1.78, -1.02, g), K.mix(86, 92, g));
    K.thing('machine', 0, 0, { on: S.p('give') > .9, spin: S.p('work') * 9 });
    if (l > 0) item(K.mix(1.0, 1.73, l), K.mix(40, 86, l), true);
    K.person({ x: -2.35, pose: 'offer', to: 'rest', k: K.clamp(g * 1.5 - .5), hair: 'bun', wear: 'jacket', top: K.C.denim, legs: K.C.dark, seed: 7 });
    K.person({ x: 2.3, dir: -1, h: 176, pose: 'rest', to: 'offer', k: l, mood: l > .9 ? 'happy' : 'calm', hair: 'short', skin: 2, top: K.C.hi, seed: 8 });
    K.label(S.w.input, K.project(-2.3)[0], 130, S.p('input')); K.label(S.w.rule, K.project(0)[0], 130, S.p('rule'), { fill: K.C.accent }); K.label(S.w.output, K.project(2.3)[0], 130, S.p('output'));
    K.arrow(588, 130, 680, 130, S.p('rule'), { bend: 0 }); K.arrow(1240, 130, 1348, 130, S.p('output'), { bend: 0 });
  } });

/* 5. BEFORE / AFTER: the same place, the same frame, one cause. For the effect of a choice. */
scene('change', {
  size: [1920, 980],
  words: { before: 'Avant', after: 'Après' },
  time: { before: [0, .2, .35, 'enter'], wipe: [1, 0, 1.1, 'move'], after: [1, .9, .35, 'enter'] },
  draw(S, K) {
    const room = tidy => {
      K.view({ width: 6.4, ground: .88 }); K.place('room', tidy ? {} : { wall: K.blend(K.C.wall, K.C.night, .28), ground: K.blend(K.C.wood2, K.C.bg, .2) });
      K.thing('shelf', 2.35, 2.3, tidy ? {} : { seed: 8, rows: 4 }); if (tidy) K.thing('plant', -3.35, 2.1);
      K.person({ x: -.95, z: .1, sit: 46, pose: tidy ? 'write' : 'think', mood: tidy ? 'happy' : 'worried', hair: 'long', hairTone: 2, skin: 0, top: K.C.alt, seed: 4 });
      K.thing('chair', -1.0, 0); K.thing('table', .3, -.15, { w: 200 }); K.thing('monitor', .5, -.1, { up: 74, draw: (w, h) => { for (let i = 0; i < 5; i++) K.rect(6 + i * 9, h - 5 - (tidy ? 5 + i * 4 : 6 + K.rnd(i) * 9), 6, 40, 0, tidy ? K.C.alt : K.C.hi, { line: 0 }); } });
      if (tidy) K.put(1.05, -.1, () => { for (let i = 0; i < 4; i++) K.rect(-14, -4 - i * 4, 28, 4, .5, i % 2 ? K.C.white : K.C.paper, { line: .7 }); }, { up: 74 }); else for (let i = 0; i < 9; i++) K.put(-.2 + i * .03 + (i > 4 ? 1.1 : 0), -.1, () => K.at(0, -(i % 5) * 4, 1, () => K.rect(-14, -4, 28, 4, .5, i % 2 ? K.C.white : K.C.paper, { line: .7 }), { rot: (K.rnd(i) - .5) * .16 }), { up: 74 });
      if (!tidy) for (let i = 0; i < 4; i++) K.put(-1.9 + i * 1.15, -.7, () => K.at(0, -5, 1, () => K.shape('M-8 2 L-6 -7 L1 -9 L8 -5 L7 4 L-1 6 Z M-6 -7 L0 -2 L7 4 M0 -2 L1 -9', K.C.white, { line: .7 }), { rot: i }));
    };
    const x = S.p('wipe') * S.W, g = K.g; room(false); K.label(S.w.before, 210, 110, S.p('before') * (1 - K.clamp(S.p('wipe') * 6)));
    if (x > 0) { g.save(); g.beginPath(); g.rect(0, 0, x, S.H); g.clip(); room(true); g.restore(); if (x < S.W) K.rect(x - 5, -10, 10, S.H + 20, 0, K.C.white, { line: 0 }); }
    K.label(S.w.after, 210, 110, S.p('after'), { fill: K.C.alt });
  } });

/* 6. CONCEPT: one everyday picture that carries one exact idea, next to its four rungs (SKILL.md, section 2). Here: the sample.
   The beats are the rungs of the slide (data-beat): text and drawing move on the same key press.
   K.define adds an object of one's own, drawn in centimetres, standing on y = 0. */
const cooker = ({ mixed = 1, bits = 26 }) => {
  K.shadow(24); K.rect(-24, -26, 48, 26, 5, K.C.metal, { side: .22 }); K.rect(-30, -22, 7, 4, 2, K.C.dark); K.rect(23, -22, 7, 4, 2, K.C.dark);
  K.disc(0, -26, 24, K.C.sun, { ry: 6 });
  for (let i = 0; i < bits; i++) { const a = K.rnd(i) * Math.PI * 2, r = Math.sqrt(K.rnd(i + 50)), x = Math.cos(a) * r * 20, far = i % 3 === 0; K.disc(far ? K.mix(-Math.abs(x) * .7 - 6, x, mixed) : K.mix(Math.abs(x) * .8 - 1, x, mixed), -26 + Math.sin(a) * r * 4.4, 1.7, far ? K.C.hi : K.C.leaf2, { ry: 1.1, line: .4 }); }
};
scene('concept', {
  size: [1920, 2000],
  words: { few: 'une cuillère', all: 'toute la marmite' },
  time: { taste: [1, 0, .8, 'move'], few: [2, 0, .35, 'enter'], all: [2, .4, .35, 'enter'], nod: [3, 0, .5, 'move'], split: [4, 0, 1.2, 'move'] },
  draw(S, K) {
    K.define('cooker', cooker); K.view({ width: 2.3, eye: 1.45, ground: .97, dist: 7 }); K.place('room', { things: false });
    const t = S.p('taste'), bad = S.p('split'), hand = [K.mix(50, 17, t), K.mix(-112, -139, t) - Math.sin(t * Math.PI) * 14];
    K.person({ x: -.52, near: hand, pose: 'rest', wear: 'shirt', hair: 'bun', hairTone: 1, top: K.C.accent, seed: 9, mood: bad > .5 ? 'worried' : S.p('nod') > .5 ? 'happy' : 'smile',
      holdFar: null, hold: () => { K.line([[-1, 1], [K.mix(17, 9, t), K.mix(13, -4, t)]], 1.6, K.C.wood2); K.disc(K.mix(18, 9, t), K.mix(14, -5, t), 3.6, K.C.metal, { ry: 2.2 }); K.disc(K.mix(18, 9, t), K.mix(13.4, -5.6, t), 1.5, K.C.hi, { ry: 1, line: .4 }); } });
    K.thing('table', .3, -.25, { w: 130, h: 80 }); K.thing('cooker', .38, -.3, { up: 80, mixed: 1 - bad });
    const [px, py] = K.project(.38, -.3, 80);
    K.label(S.w.few, 1390, 420, S.p('few'), { size: 92, fill: K.C.accent }); K.label(S.w.all, px, py + 190, S.p('all'), { size: 92 });
  } });
