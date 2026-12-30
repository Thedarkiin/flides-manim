/* THE DRAWINGS OF THIS PITCH. One analogy only, and it is the subject itself: a building that sleeps. Look at every beat in scenes.html.
   nuit: expectation (the lights go out, the lid of the meter stays closed), question, break (the lid opens: it still turns).
   choix: the last slide goes back to the first image, and the room picks its building.
   cube: the same leak at three sizes, beside a person, everything at its real scale. courbe: the exact version, litres per hour over a day. */
const LEAK = 25;                                          // litres per hour, facts/sources.txt
const NIGHT = { sky0: '#2C4869', sky1: '#C68A66', dark0: '#0A1422', dark1: '#1A2E47', wall0: '#B9A48C', wall1: '#1E2F45', lit: '#FFD98A', off: '#0C1726', ground0: '#4F4A45', ground1: '#0D1826', brass: '#B98B4A', hot: '#FF9552' };

scene('nuit', {
  size: [1920, 1080], live: true,
  words: { meter: "le compteur d'eau", still: 'il tourne encore' },
  time: { night: [1, 0, 3, 'move'], lid: [2, 0, .8, 'move'], still: [2, .9, .3, 'enter'] },
  draw(S, K) {
    const g = K.g, C = NIGHT, n = S.p('night'), o = S.p('lid'), m = (a, b) => K.blend(a, b, n), floor = 900, TAU = Math.PI * 2;
    const sky = g.createLinearGradient(0, 0, 0, floor); sky.addColorStop(0, m(C.sky0, C.dark0)); sky.addColorStop(1, m(C.sky1, C.dark1)); g.fillStyle = sky; g.fillRect(0, 0, 1920, floor);
    for (let i = 0; i < 46; i++) { const a = K.clamp((n - .55 - K.rnd(i) * .3) / .15), x = K.rnd(i + 9) * 1920, y = K.rnd(i + 31) * 520; if (a > 0 && y > 20 && !(y < 230 && x < 1500) && !(x > 670 && x < 1180 && y > 340)) K.disc(x, y, 1.6 + K.rnd(i + 5) * 1.6, K.blend(C.dark0, '#DCE6F2', a), { line: 0 }); }
    g.fillStyle = m(C.ground0, C.ground1); g.fillRect(0, floor, 1920, 180);
    /* the building: twenty-four windows, each goes out at its own time */
    const bx = 1190, bw = 650, by = 250, cols = 6, rows = 4; K.rect(bx, by, bw, floor - by, 0, m(C.wall0, C.wall1), { line: 0 }); K.rect(bx - 16, by - 22, bw + 32, 26, 0, m('#9C8770', '#16253A'), { line: 0 });
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c, x = bx + 38 + c * 100, y = by + 48 + r * 146, off = .12 + .8 * K.rnd(i * 3 + 2), lit = n < off;
      K.rect(x, y, 74, 98, 0, lit ? C.lit : C.off, { line: 0 }); if (lit && i % 5 === 1) { K.disc(x + 40, y + 50, 13, '#8A5A33', { line: 0 }); K.rect(x + 18, y + 64, 44, 34, 12, '#8A5A33', { line: 0 }); } K.rect(x + 35, y, 4, 98, 0, m(C.wall0, C.wall1), { line: 0 }); }
    /* the pipe, from the meter to the building */
    K.line([[470, 980], [1340, 980], [1340, floor]], 34, m('#5C6B78', '#31465C'), { cap: 'butt' });
    /* the hour */
    const h = 22 + 5 * n, hh = Math.floor(h) % 24, mm = Math.floor(h % 1 * 60 / 5 + 1e-6) * 5; K.write(`${hh} h ${String(mm).padStart(2, '0')}`, 700, 470, { size: 116, bold: 1, color: '#F6F1E7' });
    /* the meter, its brass body and its hinged lid */
    const X = 370, Y = 790, R = 172; K.rect(X - R - 90, Y + 130, 2 * R + 180, 140, 16, C.brass, { line: 0 }); K.disc(X, Y, R + 24, C.brass, { line: 0 }); K.disc(X, Y, R, '#F6F1E7', { line: 0 });
    for (let i = 0; i < 5; i++) { K.rect(X - 110 + i * 45, Y - 104, 40, 58, 4, '#14202E', { line: 0 }); K.write(String([0, 4, 2, 7, 1][i]), X - 90 + i * 45, Y - 60, { size: 42, bold: 1, align: 'center', color: '#F6F1E7' }); }
    const a = S.t * 1.9, hot = C.hot; K.disc(X, Y + 56, 82, '#E3DCCD', { line: 0 });
    const star = new Path2D(); for (let i = 0; i < 16; i++) { const q = a + i * TAU / 16, r = i % 2 ? 38 : 73, x = X + Math.cos(q) * r, y = Y + 56 + Math.sin(q) * r; i ? star.lineTo(x, y) : star.moveTo(x, y); } star.closePath(); K.shape(star, hot, { line: 0 }); K.disc(X, Y + 56, 15, '#14202E', { line: 0 }); K.disc(X + Math.cos(a) * 58, Y + 56 + Math.sin(a) * 58, 9, '#14202E', { line: 0 });
    const s = Math.cos(o * Math.PI * .86), top = Y - R - 12; K.at(X, top, [1, s], () => { K.disc(0, R + 12, R + 14, o < .58 ? '#A67A3C' : '#8C6530', { line: 0 }); if (o < .58) { K.disc(0, R + 12, R - 22, '#B98B4A', { line: 0 }); } }); K.rect(X - 46, top - 16, 92, 30, 6, '#7D5A2B', { line: 0 });
    K.write(S.w.meter, X, 1043, { size: 40, bold: 1, align: 'center', color: '#14202E' });
    if (S.p('still') > 0) K.write(S.w.still, 690, 800, { size: 62, bold: 1, color: hot, align: 'left' });
  } });

/* The same leak, three sizes. One litre is a cube of 10 cm: V litres make a cube of side 10 * V^(1/3) cm. The person measures 170 cm. */
const DAYS = [1 / 24, 1, 60];
scene('cube', {
  size: [1920, 900], idle: false,
  words: { a: 'en une heure', b: 'en un jour', c: 'en deux mois' },
  time: { hour: [0, .2, .8, 'move'], day: [1, 0, 1, 'move'], months: [2, 0, 2.2, 'move'], wa: [0, .8, .3, 'enter'], wb: [1, .8, .3, 'enter'], wc: [2, 1.9, .3, 'enter'] },
  draw(S, K) {
    const cm = 1.72, floor = 780, g = K.g, side = d => 10 * Math.cbrt(LEAK * 24 * d) * cm, C = K.C;
    K.line([[0, floor], [1920, floor]], 5, C.ink, { cap: 'butt' });
    /* the person: a plain silhouette at 170 cm */
    const px = 210, H = 170 * cm; K.disc(px, floor - H * .925, H * .072, C.ink, { line: 0 }); K.rect(px - H * .115, floor - H * .835, H * .23, H * .37, H * .07, C.ink, { line: 0 }); K.rect(px - H * .1, floor - H * .52, H * .088, H * .52, 6, C.ink, { line: 0 }); K.rect(px + H * .012, floor - H * .52, H * .088, H * .52, 6, C.ink, { line: 0 });
    K.write('1,70 m', px, floor + 66, { size: 40, align: 'center' });
    const cube = (x, d, k, fill, txt, w) => { if (k <= 0) return; const s = side(d), q = s * .26, h = s * k;                       // the water rises in a cube of glass
      K.shape(`M${x} ${floor} V${floor - h} L${x + q} ${floor - h - q} H${x + s + q} V${floor - q} L${x + s} ${floor} Z`, K.shade(fill, .28), { line: 0 }); K.rect(x, floor - h, s, h, 0, fill, { line: 0 }); K.shape(`M${x} ${floor - h} L${x + q} ${floor - h - q} H${x + s + q} L${x + s} ${floor - h} Z`, K.tint(fill, .4), { line: 0 }); };
    cube(480, DAYS[0], S.p('hour'), C.accent); cube(760, DAYS[1], S.p('day'), C.accent); cube(1180, DAYS[2], S.p('months'), C.hi);
    const say = (v, w, x, k, c) => { if (k > 0) { K.write(v, x, floor + 66, { size: 56, bold: 1, color: c }); K.write(w, x, floor + 112, { size: 38 }); } };
    say('25 L', S.w.a, 440, S.p('wa'), C.accent); say('600 L', S.w.b, 760, S.p('wb'), C.accent); say('36 000 L', S.w.c, 1180, S.p('wc'), C.hi);
  } });

/* Litres per hour over one day. The use is a typical shape, invented and said so on the slide; the leak is a constant 25 L/h under it. */
const USE = h => { const b = (c, w, a) => a * Math.exp(-(((h - c + 36) % 24 - 12) ** 2) / (2 * w * w)); return b(7.5, 1.15, 330) + b(12.8, 1.3, 170) + b(20, 1.7, 290) + (h > 6 && h < 23.5 ? 40 * Math.min(1, h - 6, 23.5 - h) : 0); };
scene('courbe', {
  size: [1920, 900], idle: false,
  words: { leak: 'la fuite :', rate: '25 litres par heure' },
  time: { day: [0, .2, 2, 'linear'], leak: [1, 0, 1.2, 'move'], tag: [1, 1.1, .3, 'enter'] },
  draw(S, K) {
    const C = K.C, x = h => 120 + h / 24 * 1720, y = v => 760 - v * 1.45, k = S.p('day') * 24, L = LEAK * S.p('leak'), P = [], N = 240;
    for (let i = 0; i <= N; i++) { const h = i / N * 24; if (h <= k) P.push([x(h), y(USE(h) + L)]); }
    if (P.length > 1) { K.shape(`M${P[0][0]} 760 L${P.map(p => p.join(' ')).join(' L')} L${P[P.length - 1][0]} 760 Z`, K.blend(C.accent, C.bg, .55), { line: 0 }); K.line(P, 9, C.accent); }
    if (L > 0) K.rect(x(0), y(L), x(24) - x(0), 760 - y(L), 0, C.hi, { line: 0 });
    K.line([[120, 760], [1840, 760]], 5, C.ink, { cap: 'butt' }); for (const h of [0, 6, 12, 18, 24]) K.write(h + ' h', x(h), 830, { size: 40, align: 'center' });
    if (S.p('tag') > 0) { K.write(S.w.leak, x(.2), 470, { size: 42, bold: 1, color: C.hi }); K.write(S.w.rate, x(.2), 526, { size: 42, bold: 1, color: C.hi }); K.line([[x(3), 552], [x(3), y(L) - 12]], 6, C.hi); }
  } });

/* Two traces, drawn at the same speed: somebody gets up, or a leak. */
scene('traces', {
  size: [1920, 900], idle: false,
  words: { up: "quelqu'un se lève", leak: 'une fuite', back: 'retour à zéro', never: 'jamais zéro' },
  time: { up: [0, .2, 2, 'linear'], back: [0, 2.2, .3, 'enter'], leak: [1, 0, 2, 'linear'], never: [1, 2, .3, 'enter'] },
  draw(S, K) {
    const C = K.C, X0 = 560, X1 = 1500, row = (y, k, f, c, name, end, e) => {
      K.write(name, 0, y - 70, { size: 52, bold: 1 }); K.line([[X0, y], [X1, y]], 4, C.ink, { cap: 'butt' }); const P = []; for (let i = 0; i <= 300 * k; i++) { const u = i / 300; P.push([X0 + u * (X1 - X0), y - f(u)]); }
      if (P.length > 1) { K.shape(`M${X0} ${y} L${P.map(p => p.join(' ')).join(' L')} L${P[P.length - 1][0]} ${y} Z`, K.blend(c, C.bg, .6), { line: 0 }); K.line(P, 9, c); } if (e > 0) K.write(end, X1 + 40, y - (f(1) > 5 ? 36 : 14), { size: 48, bold: 1, color: c }); };
    row(330, S.p('up'), u => u > .4 && u < .47 ? 210 * Math.min(1, (u - .4) / .006, (.47 - u) / .006) : 0, C.accent, S.w.up, S.w.back, S.p('back'));
    row(740, S.p('leak'), () => 88, C.hi, S.w.leak, S.w.never, S.p('never'));
    for (const [h, u] of [['0 h', 0], ['3 h', .5], ['6 h', 1]]) K.write(h, X0 + u * (X1 - X0), 820, { size: 40, align: 'center' });
  } });

/* The request: the same night, several buildings. One is picked, its meter is read. */
scene('choix', {
  size: [1920, 1080], live: true,
  words: {},
  time: { pick: [1, 0, 1.4, 'move'], dial: [1, 1, .4, 'pop'] },
  draw(S, K) {
    const C = NIGHT, g = K.g, floor = 760, TAU = Math.PI * 2, sky = g.createLinearGradient(0, 0, 0, floor); sky.addColorStop(0, C.dark0); sky.addColorStop(1, C.dark1); g.fillStyle = sky; g.fillRect(0, 0, 1920, floor); g.fillStyle = C.ground1; g.fillRect(0, floor, 1920, 320);
    for (let i = 0; i < 40; i++) { const x = K.rnd(i + 9) * 1920, y = K.rnd(i + 31) * 420; if (y > 20 && !(y < 230 && x < 1100)) K.disc(x, y, 1.6 + K.rnd(i + 5) * 1.6, '#DCE6F2', { line: 0 }); }
    [[115, 3, 3], [455, 2, 4], [720, 4, 4], [1170, 3, 2], [1500, 3, 4]].forEach(([x, cols, rows], n) => {
      const w = cols * 76 + 40, h = rows * 98 + 36, y = floor - h, on = n === 2 ? S.p('pick') : 0;
      K.rect(x, y, w, h, 0, K.blend(C.wall1, '#35506F', on), { line: 0 }); K.rect(x - 10, y - 16, w + 20, 18, 0, K.blend('#16253A', '#2A4260', on), { line: 0 });
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) K.rect(x + 32 + c * 76, y + 32 + r * 98, 50, 66, 0, C.off, { line: 0 });
      if (on > 0) {                                                       // one line goes round it, from the ground and back
        const P = [[x - 26, floor], [x - 26, y - 34], [x + w + 26, y - 34], [x + w + 26, floor]], L = [h + 34, w + 52, h + 34], T = L[0] + L[1] + L[2]; let left = on * T; const Q = [P[0]];
        for (let i = 0; i < 3 && left > 0; i++) { const k = Math.min(1, left / L[i]); Q.push([K.mix(P[i][0], P[i + 1][0], k), K.mix(P[i][1], P[i + 1][1], k)]); left -= L[i]; } K.line(Q, 10, C.hot);
        const d = S.p('dial'); if (d > 0) K.at(x + w + 26, floor - 4, d, () => { K.disc(0, 0, 50, C.brass, { line: 0 }); K.disc(0, 0, 40, '#F6F1E7', { line: 0 }); const s = new Path2D(); for (let i = 0; i < 16; i++) { const q = S.t * 1.9 + i * TAU / 16, r = i % 2 ? 16 : 31; i ? s.lineTo(Math.cos(q) * r, Math.sin(q) * r) : s.moveTo(Math.cos(q) * r, Math.sin(q) * r); } s.closePath(); K.shape(s, C.hot, { line: 0 }); K.disc(0, 0, 6, '#14202E', { line: 0 }); });
      } });
  } });
