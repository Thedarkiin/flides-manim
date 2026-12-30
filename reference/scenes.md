# Drawn scenes: the idea itself, seen working

For anything that is **not mathematical** and that a photo, a real graph or a demo does not show better (SKILL.md, section 1): a mechanism, an object, a situation. Formulas, curves and geometry go to Manim; a parameter the audience should move goes to a live figure (`motion.md`).

## Find the drawing

1. **Write the idea in one plain sentence**, without the technical word. "One setting decides between two mistakes."
2. **Look for something that already behaves like that**: the real object first, an everyday one if the real one is invisible or abstract. The audience must know how it behaves without being told.
3. **Check the correspondence.** Write down what each moving thing stands for. If one part has no counterpart, remove it or change the image.
4. **Say where the image stops being true**, in the notes. That is the expert's first question.
5. **Then give the exact term**, on the next slide, on the exact thing.

The drawing must *do* something: press a key, and the cause produces its effect. If a still picture says as much, use the still picture.

**Original, not generic.** No stock scenery, no characters in suits, no icons. People only when a person is the subject. Never reuse a drawing from `examples/` or from another deck: if it fits two subjects, it explains neither.

**Quality**
- Compute the movement from what causes it: speeds, sizes and rates come from the real ones, or from a stated scale.
- One subject filling the picture, two or three colours, `K.C.hi` (the highlight colour) only for the thing to look at.
- At most a handful of words, under the object they describe, 48 units or more (20 px on the slide).
- Two or three beats. A beat lasts 0.3 to 2 s, 4 s at the very most.

## The one that carries the talk

A deck that must convince often has one image people will describe to someone who was not there. How to find it from what the room fails to see, and its five tests, are in `persuasion.md`, section 5; for a defense, the small experiment and the near miss, `defense.md`, section 4. To draw it when it holds a surprise:

| Beat | On screen | Motion |
|---|---|---|
| 0 | the world as they know it, nothing wrong | still, or barely alive |
| 1 | the change starts, then stops on the question | one slow movement, 2 to 3 s; the presenter waits |
| 2 | the break: what they did not expect | one quick movement, under 1 s, in `--hi`, everything else still |
| next slide | the exact version | same colour, same place for the same thing |

- **The highlight colour appears for the first time at the break**, and afterwards means only that.
- **True scale, true speed.** A volume beside a person, two bars side by side: compute the sizes, do not arrange them.
- **The title does not give the answer** before the break: it asks, and the next title answers.
- Keep the drawing's words outside the parts that move: a lid, a curve or a crowd passes over them.

`examples/pitch/js/scenes.js` shows the technique on one subject.

## Write it (`js/scenes.js`)

```js
scene('detector', {
  size: [1920, 900],                       // drawing units; 804 px wide on the slide
  live: true,                              // full speed between key presses (default: 18 images a second); idle: false = still
  words: { wrong: 'il sonne pour rien' },  // every text of the scene
  time: {                                  // every movement: [beat, start, duration, curve]
    a:    [0, .5, .35, 'enter'],           // beat 0 plays when the slide arrives
    turn: [1, 0, .8, 'move'] },            // beat 1 waits for the first key press
  draw(S, K) {
    const k = S.p('turn');                 // 0 to 1, already eased
    K.disc(960, 450, K.mix(80, 120, k), K.C.accent);
    K.write(S.w.wrong, 960, 800, { size: 60, bold: 1, align: 'center' });
  } });
```

On the slide: `<canvas class="scene" data-scene="detector"></canvas>`. To make a text of the slide appear with a beat: `<p class="slide_step" data-beat="1">`.

- **Curves:** `enter`, `exit`, `pop` (0.6 s at most), `move`, `walk`, `linear` (3 s at most).
- **`S`:** `S.p(name)`; `S.mix(name, a, b)`; `S.since(beat)` seconds since a beat began (−1 before, Infinity when over); `S.going(name)` 1 while it runs; `S.t` the clock, for what never stops (rotation, smoke); `S.w` the words.
- **The picture depends only on these.** Never `Math.random` or `Date`: `K.rnd(i)` gives fixed "random" numbers. Going back, printing and checking rely on it.

## The kit (`K`)

- **Colours:** `K.C.ink, bg, card, line, muted, accent, hi, alt` come from the deck's CSS. Materials: `metal, wood, dark, glass, white, paper, leaf…`. `K.blend(a, b, k)`, `K.shade`, `K.tint`, `K.soft`.
- **Shapes** (one line weight everywhere): `disc(x, y, r, fill, o)`, `rect(x, y, w, h, radius, fill, o)`, `shape(svgPath, fill, o)`, `line([[x, y], …], width, colour, { dash })`, `limb`, `tube`. Options: `side: .2` shaded side, `shade` / `lit` paths, `line: 0` no outline.
- **Place and fade:** `K.at(x, y, scale, fn, { a: opacity, rot })`, `K.popIn(x, y, k, fn)`, `K.faded(opacity, fn)` for a whole group. `K.g` is the canvas context.
- **Words and signs:** `write`, `label` (a pill), `figure` (a number and its meaning), `arrow(x0, y0, x1, y1, k, { bend, color })`, `bubble`, `mark(ok, x, y)`, `clock`, `panel`.
- **A situation in true perspective**, in metres and centimetres: `K.view({ width, ground })`, `K.place('room' | 'street' | 'park' | 'beach' | 'night' | 'plain')`, `K.thing(name, x, z, o)`, `K.person({ x, z, h, pose, walk, … })`. Objects: table, chair, door, window, shelf, plant, laptop, monitor, sheet, clipboard, phone, box, bench, lamp, sign, tree, car, house, building, flag, machine, server, balance, bulb, coins, flask, umbrella. A new one: `K.define(name, fn)`, drawn in centimetres.

## Look at it

`scenes.html` shows every beat at its start, middle and end; `?s=name` shows one. Read each picture: is the subject clear in three seconds, does anything touch, does the order make sense? More drawings to read for technique: create the `explain` example, then `scenes.html?ideas` and `scenes.html?people`.

`check.html` then tests every beat: words under 16 px, overlapping or leaving the picture, an empty picture, a key press that changes nothing, a drawing that is not reproducible, a drawing too slow.
