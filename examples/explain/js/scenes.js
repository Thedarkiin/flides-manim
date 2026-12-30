/* THE DRAWINGS OF THIS DECK: the thing itself, seen working. No scenery, few words. Look at every beat in scenes.html.
   The formulas and curves are not here: Manim clip (art/seuil.py) and live figure (js/figures.js). */

/* A ball bearing. The balls turn at the real cage speed (0.373 of the shaft for these diameters); the outer ring is fixed, so a flaw in it is hit
   once per ball: every shock of the trace on the right is one ball passing on the flaw, at that very moment. */
scene('bearing', {
  size: [1920, 900], live: true,
  words: { flaw: 'un défaut naît', trace: 'vibration', limit: 'à partir d’où s’arrêter ?' },
  time: { flaw: [1, 0, .5, 'enter'], tag: [1, .35, .35, 'enter'], grow: [2, 0, 1.6, 'move'], limit: [2, 1.2, .6, 'enter'] },
  draw(S, K) {
    const C = K.C, g = K.g, TAU = Math.PI * 2, X = 470, Y = 450, R = 210, r = 54, N = 8, cage = .62, th = -.62, spin = a => a * cage;
    const steel = K.blend(C.metal, C.card, .55), size = t => { const a = S.since(1), b = S.since(2), back = S.t - t; const u = x => x < 0 ? 0 : x === Infinity ? 1 : K.clamp((x - back) / .5); return .5 * u(a) + .5 * (b === Infinity ? 1 : b < 0 ? 0 : K.clamp((b - back) / 1.6)); };
    /* rings, balls, shaft */
    K.disc(X, Y, 352, steel); K.disc(X, Y, R + r, C.card);
    const rf = R + r, f = S.p('flaw') * .5 + S.p('grow') * .5;
    if (f > 0) { const w = .05 + .1 * f, d = 14 + 40 * f, P = (a, q) => `${X + Math.cos(a) * q} ${Y + Math.sin(a) * q}`; K.shape(`M${P(th - w, rf - 2)} L${P(th - w * .55, rf + d * .7)} L${P(th - w * .1, rf + d * .5)} L${P(th + w * .4, rf + d)} L${P(th + w, rf - 2)} Z`, C.hi); }
    for (let i = 0; i < N; i++) { const a = spin(S.t) + i * TAU / N; const x = X + Math.cos(a) * R, y = Y + Math.sin(a) * R; K.disc(x, y, r, C.accent, { lit: `M${x - r} ${y - r} h${r * .9} C${x - r * .5} ${y - r * .5} ${x - r * .6} ${y} ${x - r * .7} ${y + r * .4} h${-r} Z` }); }
    K.disc(X, Y, R - r, steel); K.disc(X, Y, 92, C.card);
    K.at(X, Y, 1, () => K.rect(-20, -112, 40, 34, 4, C.card), { rot: spin(S.t) / .373 });
    /* the trace: what a sensor on the ring feels */
    const x0 = 1010, x1 = 1840, y = 470, speed = 210, per = TAU / N / cage, first = ((th % TAU) + TAU) % TAU / cage;
    const sig = t => { const u = (((t - first) % per) + per) % per; return (K.rnd(Math.floor(t * 60)) - .5) * 16 + size(t) * 250 * Math.exp(-u * 7) * Math.sin(u * 62); };
    g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, 900); g.clip(); const pts = []; for (let x = x0; x <= x1; x += 3) pts.push([x, y - sig(S.t - (x1 - x) / speed)]); K.line(pts, 6, C.accent); g.restore();
    K.write(S.w.trace, x1, 780, { size: 48, align: 'right', color: C.muted });
    const k = S.p('limit'); if (k > 0) { K.line([[x0, 268], [x0 + (x1 - x0) * k, 268]], 5, C.hi, { dash: [22, 16] }); if (k > .5) K.write(S.w.limit, x0, 226, { size: 56, bold: 1, color: C.hi }); }
    const q = S.p('tag') * (1 - S.p('grow')); if (q > 0) K.at(0, 0, 1, () => { K.write(S.w.flaw, 1010, 226, { size: 56, bold: 1, color: C.hi }); K.line([[990, 208], [784, 262]], 5, C.hi); }, { a: q });
  }
});

/* The same two smokes under the same detector, set three ways. One knob, and both mistakes come from it. */
scene('detector', {
  size: [1920, 960], live: true,
  words: { wrong: 'il sonne pour rien', missed: 'il ne dit rien', good: 'il sonne', quiet: 'il se tait', high: 'trop sensible', low: 'pas assez', right: 'bien réglé' },
  time: { a: [0, .5, .35, 'enter'], turn1: [1, 0, .8, 'move'], b: [1, .8, .35, 'enter'], turn2: [2, 0, .8, 'move'], c: [2, .8, .35, 'enter'] },
  draw(S, K) {
    const C = K.C, g = K.g, t1 = S.p('turn1'), t2 = S.p('turn2'), sens = 1 - t1 + .5 * t2, ka = S.p('a') * (t1 > 0 ? 0 : 1), kb = S.p('b') * (t2 > 0 ? 0 : 1), kc = S.p('c');
    K.line([[60, 84], [1860, 84]], 6, C.ink);
    const L = 470, R = 1450, smoke = (x, n, w, col, top) => { for (let i = 0; i < n; i++) { const u = (S.t * .16 + i / n) % 1, y = K.mix(600, top, u), q = K.rnd(i + 3) - .5; g.save(); g.globalAlpha = Math.min(1, u * 6) * (1 - u) * .62; g.fillStyle = col; g.beginPath(); g.arc(x + q * w * (.4 + u) + Math.sin(S.t * .9 + i) * 14, y, (.35 + u * .75) * w, 0, 7); g.fill(); g.restore(); } };
    g.save(); g.beginPath(); g.rect(0, 87, 1920, 900); g.clip(); smoke(L, 9, 46, '#A9ADB0', 210); smoke(R, 26, 118, '#5E666E', 130); g.restore();
    /* a toaster */
    K.rect(L - 62, 622, 124, 90, 26, '#D9A768', { side: .2 }); K.rect(L - 150, 660, 300, 170, 34, K.blend(C.metal, C.card, .5), { side: .18 }); K.rect(L - 118, 830, 34, 14, 4, C.dark); K.rect(L + 84, 830, 34, 14, 4, C.dark); K.rect(L + 150, 700, 26, 46, 8, C.dark);
    /* a pan on fire */
    const fl = (x, h, w, c, s) => { const k = 1 + .09 * Math.sin(S.t * 7 + s), q = 10 * Math.sin(S.t * 5 + s * 2); K.shape(`M${x - w} 762 C${x - w * 1.25} ${762 - h * .42 * k} ${x - w * .2 + q} ${762 - h * .55 * k} ${x + q} ${762 - h * k} C${x + w * .5} ${762 - h * .6 * k} ${x + w * 1.25} ${762 - h * .4 * k} ${x + w} 762 Z`, c); };
    fl(R - 70, 150, 52, C.hi, 1); fl(R + 76, 170, 54, C.hi, 2); fl(R, 250, 78, C.hi, 3); fl(R, 130, 40, '#F0A53A', 4);
    K.rect(R + 150, 764, 230, 24, 12, C.dark); K.shape(`M${R - 180} 750 H${R + 180} L${R + 150} 830 Q${R + 146} 842 ${R + 130} 842 H${R - 130} Q${R - 146} 842 ${R - 150} 830 Z`, C.dark);
    /* the two detectors, and their sound */
    const bell = (x, on, col) => { K.rect(x - 106, 84, 212, 48, 14, C.card); K.rect(x - 74, 132, 148, 26, 12, C.card); K.disc(x, 108, 10, on > .5 ? col : C.line); if (on > 0) for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const q = .35 + .65 * Math.max(0, Math.sin(S.t * 6 - i * .9)); g.save(); g.globalAlpha = on * q; g.strokeStyle = col; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.arc(x + d * 96, 118, 40 + i * 34, d > 0 ? -.55 : Math.PI - .55, d > 0 ? .55 : Math.PI + .55); g.stroke(); g.restore(); } };
    bell(L, ka, C.hi); bell(R, Math.max(ka, kc), C.alt);
    /* the knob: sensitivity */
    const X = 960, Y = 470, A = u => -Math.PI * .5 + (u - .5) * 3.8; g.lineCap = 'round'; for (let i = 0; i <= 10; i++) { const a = A(i / 10), on = i / 10 <= sens + .01; K.line([[X + Math.cos(a) * 128, Y + Math.sin(a) * 128], [X + Math.cos(a) * 152, Y + Math.sin(a) * 152]], 10, on ? C.accent : C.line); }
    K.disc(X, Y, 100, C.card); const a = A(sens); K.line([[X + Math.cos(a) * 30, Y + Math.sin(a) * 30], [X + Math.cos(a) * 76, Y + Math.sin(a) * 76]], 14, C.accent);
    const say = (s, x, y, k, c) => { if (k > 0) K.at(0, 0, 1, () => K.write(s, x, y, { size: 60, bold: 1, align: 'center', color: c }), { a: k }); };
    say(S.w.high, X, 700, ka, C.ink); say(S.w.low, X, 700, kb, C.ink); say(S.w.right, X, 700, kc, C.ink);
    say(S.w.wrong, L, 930, ka, C.hi); say(S.w.missed, R, 930, kb, C.hi); say(S.w.quiet, L, 930, kc, C.alt); say(S.w.good, R, 930, kc, C.alt);
  }
});
