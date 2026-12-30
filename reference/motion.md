# Clips, live figures, libraries, camera

A movement must show something a still picture cannot. If it cannot be said in one sentence what the audience should notice, cut it.

## 1. Manim, for maths

Curves, geometry, distributions, derivations, algorithms on data. Anything else is a drawn scene (`scenes.md`).

1. `python -c "import manim"`, on each Python of the machine. Absent: propose `pip install manim`.
2. **Write the beats first**, one line each: what moves, what is noticed, what is said. Four to ten seconds in all, ending on a picture that reads alone.
3. One file per clip in `art/` (pattern: `examples/explain/art/seuil.py`): `from house import *` gives the deck's colours and fonts, canvas coordinates (`at(x, y)`, 1920 wide, y downwards) and `DeckClip`, whose `self.stop()` waits for the presenter's next press.
4. **What moves is what happens.** An algorithm is run inside the scene (refit at each frame in an `always_redraw`), not imitated.
5. One movement at a time, 1 to 2 s, `rate_func=smooth`, a short `self.wait(0.4)` between two. Morph (`Transform`, `ReplacementTransform`) rather than fade; `ValueTracker` for what varies continuously; `LaggedStart(…, lag_ratio=0.1)` for a group.
6. No text already written on the slide.
7. `python art/<name>.py draft`, look at the picture at each stop, then `python art/<name>.py` in the background (60 images a second, a few minutes).
8. Paste the line it prints (`<video class="led" …>`): `js/clips.js` plays from stop to stop and goes back cleanly. A clip that plays once on arrival: `<video class="anim" data-src="…" preload="none">`.

## 2. A figure the audience can move

Worth it when there is a parameter to vary or a shape to turn. Two worked examples in `examples/explain/js/figures/`: a 3D point cloud on a plain canvas, and a model refitted live.

- **Say what the thing is before it moves:** what is shown, what is measured, the assumption that drives it, a legend for every mark.
- **It computes the real method** at every change.
- **One idea, one comparison, one sentence of verdict.** Presets that show where it fails and where it works; sliders on a log scale for scale parameters; drag, add, remove directly.
- **Chance must not contradict the point.** With 60 people a share moves by about 6 points: show the draw, and as a mark the average over a few hundred. Seed the generator; write "illustrative simulation" beside invented rates. Data built to a stated proportion must have exactly that proportion.
- Move from one state to the next in about 500 ms, by elapsed time and not by counting frames.
- **Never freeze the page:** heavy work a little per frame, no frame above about 100 ms.
- **Pointer position** through `canvas.getBoundingClientRect()`, never `offsetX`: the slide is scaled. Test a click on a known point.
- Keys typed in a control belong to the control; give the focus back afterwards.
- Expose `window.__figure` for the tests; run every mode and read its numbers.

## 3. A library, when plain canvas is not enough

| Need | Library | Licence |
|---|---|---|
| 3D to turn, more than about 5,000 points | three.js | MIT |
| a quick generative sketch | p5.js, instance mode only | LGPL 2.1 |
| axes, scales, animated data | d3 | ISC |

- One exact version, copied into `js/`: never a CDN, the room's network fails. Say it before downloading.
- Alive only on its slide: start on `flides:stepenter`, stop on `flides:stepleave`.
- three.js: one renderer per figure, created once; `setPixelRatio(Math.min(devicePixelRatio, 2))`; the deck's colours, background `--bg`.
- No default look of the library.

## 4. The camera and the keys (`js/nav.js`)

With `data-motion="cut"`, nothing flies: one slide replaces the next in one frame. Without it, the camera follows the zoom-and-pan path of van Wijk and Nuij (2003), the one behind `d3.interpolateZoom`: near slides glide in about 0.7 s, far ones rise to show the whole talk and come down in about 2.5 s.

- At rest only the current slide is visible. Clips load on arrival and pause on leaving.
- A click moves on, the left quarter goes back; A annexes and back, O the canvas to explore, S the presenter window, E the editor, F full screen.
- `window.__deckStep(1)` / `(-1)` does what an arrow does, for tests. About 60 quick moves back and forth must leave no error, no clip playing, a stable memory.
- The labels follow `<html lang>`.
- **Tried and dropped, do not bring back:** fades on text, exit-move-enter in sequence, a stop on the map between sections, morphing titles, blurs, rotations for their own sake. All felt slow or cheap.
- After any 3D placement (`data-z`, `data-rotate-*`), check that no slide hides another on the way.
