# flides-manim: a Claude skill for expert slide decks

A [Claude Code](https://claude.com/claude-code) skill that builds presentations as **Flides** decks: HTML slides on a zoomable canvas, with a smooth camera, step-by-step reveals, **Manim** clips, live interactive figures, LaTeX maths, and strict margins checked at real screen sizes. Made for lectures, defenses (PFE, thesis, internship) and research talks.

## Install

```bash
git clone https://github.com/Thedarkiin/flides-manim.git ~/.claude/skills/flides-deck
```

On Windows (PowerShell): `git clone https://github.com/Thedarkiin/flides-manim.git $HOME\.claude\skills\flides-deck`

Then ask Claude for a deck: *"make me Flides slides for my thesis defense from rapport.pdf"*.

Requirements: Python 3 with `fonttools` and `Pillow` (`pip install fonttools pillow`); Manim is optional (`pip install manim`) for video clips. Creating a deck needs internet once, to fetch the Flides engine.

## What it gives

- **Natural motion.** One continuous zoom-and-pan between slides (van Wijk & Nuij's smooth path, the one behind `d3.interpolateZoom`): near slides glide, far ones rise to show the whole talk and come down. Reveals fade in place; text never jumps.
- **Borders respected.** Every slide is a fixed frame inside a safe area: it never touches the screen's edges or runs under the progress bar. A layout check (`index.html?check`) flags anything outside its frame or box, overlapping blocks, text sticking out of its box, missing glyphs, and then flies to every slide to test the frame against the real window. Run it at 1280×720, 1920×1080 and your laptop's size.
- **Manim done smoothly.** Beats of 1-2 s with ease-in-out, morphs instead of fades, 60 fps for continuous motion, clips that melt into the page and play when their slide arrives.
- **Live figures.** Canvas figures the audience can play with (a 3D point cloud, a model playground), computing the real method, with seeded and honest simulations; a guide on when to use Manim, plain canvas, p5.js, three.js or d3, and how to keep them smooth inside a zooming deck.
- **A layout on a spiral** (`tools/spiral.py`) instead of mechanical rows, an explorable overview (O), a progress bar with page numbers, backups for questions.
- **Writing rules** that keep slides short, defined and defendable, and not machine-sounding.

## Layout of this repository

| Path | What it is |
|---|---|
| `SKILL.md` | The skill: what Claude follows to build and verify a deck |
| `reference/flides-format.md` | The Flides format: attributes, geometry, reveals, overviews |
| `template/` | The house layer copied into every deck (styles, camera and bar, checks, font trial, starter slides, example figures) |
| `tools/new_deck.py` | Creates a deck: fetches the Flides engine, then copies `template/` |
| `tools/spiral.py` | Places the slides on a compact spiral and prints the overview |
| `tools/fix_accents.py` | Adds missing French accents to a display font from its own glyphs |

## Fonts

The default title font is **Covered By Your Grace** (Kimberly Geswein) and the text font is **Inter**, both under the SIL Open Font License (texts in `template/css/fonts/`). To use your own hand-written font, put it in the deck's `css/fonts/`, point `--hand` at it in `css/deck.css`, and run `python tools/fix_accents.py` if it lacks French accents (check that its licence allows modification).

## Credits

- [Flides](https://github.com/nathanael-fijalkow/Flides) by Nathanaël Fijalkow, the presentation engine (fetched at deck creation, not redistributed here).
- [MathJax](https://www.mathjax.org/) (Apache 2.0), fetched with the Flides starter kit.
- Fonts: Covered By Your Grace and Inter, SIL OFL 1.1.
