/* THE DRAWINGS OF THIS DECK, one function per idea. How to find and write them: reference/scenes.md of the skill. See them in scenes.html.
   'starter' is only a skeleton (cause, question, effect): rename it, throw its square away, draw what this subject does. */
scene('starter', {
  size: [1920, 900], idle: false,
  words: { a: 'what they know', b: 'what they did not expect' },
  time: { in: [0, 0, .4, 'enter'], cause: [1, 0, 1.4, 'move'], effect: [2, 0, .5, 'pop'] },
  draw(S, K) {
    K.rect(S.mix('cause', 300, 900), 330, 240, 240, 0, K.C.accent, { line: 0 });
    if (S.p('in') > 0) K.write(S.w.a, 960, 760, { size: 48, align: 'center' });
    if (S.p('effect') > 0) K.disc(1400, 450, 120 * S.p('effect'), K.C.hi, { line: 0 });
    if (S.p('effect') >= 1) K.write(S.w.b, 960, 230, { size: 48, bold: 1, align: 'center', color: K.C.hi });
  } });
