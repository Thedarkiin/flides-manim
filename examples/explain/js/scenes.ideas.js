/* MORE DRAWINGS OF AN IDEA, as examples. Not loaded by the deck: copy the one you need into js/scenes.js, then change it.
   bottleneck: a flow limited by its narrowest part; sieve: one size decides for all; count: a proportion as things one can count.
   See them: scenes.html?ideas. Method: reference/scenes.md. */

/* 1. BOTTLENECK: a flow limited by its narrowest part. Widening anything else changes nothing.
   The balls obey one law, conservation: the same number per second crosses every section, so where there is room for three
   side by side they go three times slower. The queue, the neck and the doubled output all follow from it. */
scene('bottleneck', {
  size: [1920, 980],
  words: { wrong: "Agrandir l'entrée : la file grossit, la sortie ne change pas", right: 'Agrandir le goulot : la sortie double', out: 'sortie' },
  time: { entry: [1, 0, .9, 'move'], wrong: [1, .7, .35, 'enter'], neck: [2, 0, .9, 'move'], right: [2, .7, .35, 'enter'] },
  draw(S, K) {
    const a = S.p('entry'), b = S.p('neck'), since = S.since(2), gap = 92, r = 30, y0 = 560, xs = 820, xe = 1160, rate = 1.6;
    const lanes = [3 + a, 1 + b, 1 + b], half = [lanes[0] * 40 + 8, lanes[1] * 40 + 8];
    const passed = rate * S.t + (since > 0 && since < 1e6 ? rate * Math.max(0, since - .45) : 0);       // how many have left the neck: twice as fast once it is wide
    const wall = s => `M-40 ${y0 + s * half[0]} H${xs - 90} C${xs - 20} ${y0 + s * half[0]} ${xs - 40} ${y0 + s * half[1]} ${xs + 30} ${y0 + s * half[1]} H1960`;
    K.shape(`${wall(-1)} V${y0 + half[1]} H${xs + 30} C${xs - 40} ${y0 + half[1]} ${xs - 20} ${y0 + half[0]} ${xs - 90} ${y0 + half[0]} H-40 Z`, K.C.card, { line: 0 });
    const neckLen = (xe - xs) / (gap / lanes[1]), X = u => u > 0 ? xe + u * gap / lanes[2] : u > -neckLen ? xe + u * gap / lanes[1] : xs + (u + neckLen) * gap / lanes[0];
    const spread = (i, n) => { const q = Math.floor(n + 1e-6), f = n - q, m = (i, k) => (((i % k) + k) % k - (k - 1) / 2) * 80; return K.mix(m(i, q), m(i, q + 1), f); };
    for (let i = Math.floor(passed) - 44; i < passed + 24; i++) {
      const x = X(passed - i); if (x < -60 || x > 1980) continue;
      const k = K.clamp((x - (xs - 100)) / 130), y = y0 + K.mix(spread(i, lanes[0]), spread(i, lanes[1]), k * k * (3 - 2 * k));
      K.disc(x, y, r, x > xe ? K.C.alt : K.C.accent, { shade: `M${x - 40} ${y + 6} Q${x} ${y + 26} ${x + 40} ${y - 6} V${y + 40} H${x - 40} Z` });
    }
    for (const s of [-1, 1]) K.shape(wall(s), null, { line: 2 });
    if (a > 0 && a < 1 || b > 0 && b < 1) for (const s of [-1, 1]) { const x = b > 0 ? 990 : 380, h = b > 0 ? half[1] : half[0]; K.arrow(x, y0 + s * (h + 20), x, y0 + s * (h + 90), 1, { bend: 0, color: K.C.hi }); }
    K.write(S.w.out, 1840, y0 - half[1] - 34, { size: 46, align: 'right', color: K.C.alt, bold: 1 });
    const swap = K.clamp(S.p('neck') * 4);
    K.at(0, 0, 1, () => K.write(S.w.wrong, 40, 150, { size: 54, bold: 1 }), { a: S.p('wrong') * (1 - swap) });
    K.at(0, 0, 1, () => K.write(S.w.right, 40, 150, { size: 54, bold: 1, color: K.C.alt }), { a: S.p('right') });
  } });

/* 2. SIEVE: a rule that sorts at one stroke, and what choosing its size costs. */
const GRAINS = Array.from({ length: 26 }, (_, i) => { const big = i % 13 > 7; return { r: big ? 66 + K.rnd(i + 5) * 22 : 32 + K.rnd(i + 5) * 22, i }; });
scene('sieve', {
  size: [1920, 2000], idle: false,
  words: { mesh: 'la maille', term: 'le seuil' },
  time: { pour: [1, 0, 2.2, 'linear'], mesh: [2, 0, .35, 'enter'], term: [3, 0, .35, 'enter'], widen: [4, 0, .7, 'move'], slip: [4, .5, 1.1, 'linear'] },
  draw(S, K) {
    const top = 860, floor = 1840, L = 200, R = 1720, w = S.p('widen'), open = K.mix(118, 162, w), t = S.p('pour'), slip = S.p('slip');
    const small = GRAINS.filter(q => q.r < 58), large = GRAINS.filter(q => q.r >= 58), late = large.filter(q => q.r * 2 < 152).slice(0, 3);
    const pack = (list, y, dir) => { let x = L + 90, line = 0, h = 0; return new Map(list.map(q => { if (x + q.r * 2 > R - 60) { x = L + 120; line += h * .92; h = 0; } const p = [x + q.r, y - line - q.r]; x += q.r * 2 + 6; h = Math.max(h, q.r * 2); return [q.i, p]; })); };
    const up = pack(large, top - 12), down = pack(small.concat(late), floor - 14);
    // the tray
    K.shape(`M${L - 40} ${floor - 260} L${L} ${floor} H${R} L${R + 40} ${floor - 260}`, null, { line: 3 });
    const grain = (q, x, y) => K.disc(x, y, q.r, q.r < 58 ? K.C.alt : K.C.accent, { line: 2.2, shade: `M${x - 99} ${y + q.r * .2} Q${x} ${y + q.r * .9} ${x + 99} ${y - q.r * .2} V${y + 99} H${x - 99} Z` });
    GRAINS.forEach(q => {
      const start = K.rnd(q.i * 3 + 1) * .5, k = K.clamp((t - start) / .5), pile = [K.mix(L + 260, R - 260, K.rnd(q.i + 70)), 470 - K.rnd(q.i + 90) * 330], pass = q.r < 58;
      const mid = up.get(q.i) || [down.get(q.i)[0], top], end = pass ? down.get(q.i) : mid;
      const k1 = K.clamp(k / (pass ? .5 : 1)), k2 = pass ? K.clamp((k - .5) / .5) : 0;
      let x = K.mix(pile[0], mid[0], k1), y = K.mix(pile[1], pass ? top - 40 : mid[1], k1 * k1); if (k2 > 0) { x = mid[0]; y = K.mix(top - 40, end[1], (k2 + k2 * k2) / 2); }
      if (late.includes(q) && slip > 0) { const e = down.get(q.i), s = K.clamp(slip * 1.3 - late.indexOf(q) * .15); x = K.mix(mid[0], e[0], K.clamp(s * 3)); y = K.mix(mid[1], e[1], s * s); }
      grain(q, x, y);
    });
    // the mesh, in front of what falls through it
    for (let x = L + 40; x <= R - 40; x += open) K.line([[x, top - 8], [x, top + 30]], 16, K.C.ink);
    K.rect(L - 60, top - 90, 60, 150, 10, K.C.metal, { line: 2.5 }); K.rect(R, top - 90, 60, 150, 10, K.C.metal, { line: 2.5 }); K.line([[L, top + 14], [R, top + 14]], 9, K.C.ink);
    const x0 = L + 40 + open * 2, lab = (s, k) => K.label(s, 960, top + 230, k, { size: 96, fill: K.C.hi });
    if (S.p('mesh') > 0) { const c = K.C.hi, y = top + 74; K.line([[x0, y], [x0 + open * S.p('mesh'), y]], 12, c); K.line([[x0, y - 22], [x0, y + 22]], 12, c); K.line([[x0 + open, y - 22], [x0 + open, y + 22]], 12, c); }
    lab(S.w.mesh, S.p('mesh') * (1 - S.p('term') > .5 ? 1 : 0)); lab(S.w.term, S.p('term') > .5 ? 1 : 0);
  } });

/* 3. COUNT: a proportion shown as things one can count, never as a bare percentage. */
scene('count', {
  size: [1920, 980], idle: false,
  words: { value: '92 sur 100', meaning: 'livrées à temps' },
  time: { stack: [0, .1, 1.3, 'move'], mark: [1, 0, 1.2, 'move'], value: [1, 1.0, .35, 'enter'] },
  draw(S, K) {
    const cols = 20, n = 100, good = 92, z = 66, s = S.p('stack'), m = S.p('mark') * 1.15;
    for (let i = 0; i < n; i++) {
      const c = i % cols, r = Math.floor(i / cols), k = K.clamp(s * 2 - i / n), x = 160 + c * 80 + z / 2, y = 900 - r * 80 - z / 2 - (1 - k) * 60, late = i >= good, on = K.clamp((m - i / n) * 8), wood = K.C.wood;
      K.at(x, y, 1, () => { K.rect(-z / 2, -z / 2, z, z, 4, K.blend(wood, late ? K.C.hi : K.C.alt, on), { side: .2 }); if (on > .5) late ? (K.line([[-13, -13], [9, 13]], 7, K.C.white), K.line([[9, -13], [-13, 13]], 7, K.C.white)) : K.line([[-16, 1], [-6, 12], [12, -11]], 7, K.C.white); }, { a: k });
    }
    K.at(0, 0, 1, () => { K.write(S.w.value, 160, 260, { size: 170, bold: 1, color: K.C.alt }); K.write(S.w.meaning, 170, 350, { size: 60 }); }, { a: S.p('value') });
  } });
