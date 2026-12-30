# flides-manim

**A Claude skill that makes slides for the talk you actually have to give, and lets you change them yourself afterwards.**

Decks are plain HTML folders that open offline in a browser: one idea and one visual per slide, drawings made for the subject, [Manim](https://www.manim.community/) clips for the maths, notes for the presenter. Made for pitches, defenses (internship, PFE, thesis), lectures and research talks.

![Four slides from the two example decks](docs/slides.png)

## Install

It is a skill for [Claude Code](https://claude.com/claude-code). Clone it into your skills folder.

macOS, Linux:

```bash
git clone https://github.com/Thedarkiin/flides-manim.git ~/.claude/skills/flides-deck
```

Windows (PowerShell):

```powershell
git clone https://github.com/Thedarkiin/flides-manim.git "$HOME\.claude\skills\flides-deck"
```

You need Python 3. The rest is optional: `pip install manim` for maths clips, `fonttools` to add missing French accents to a font, `pypdf` to trace numbers back to a PDF, `pillow` for generated artwork. Creating a deck needs internet once, to fetch the Flides engine.

To update: `git -C ~/.claude/skills/flides-deck pull`.

## Your first deck

Ask Claude, with your material at hand:

> Make me the slides for my internship defense from `report.pdf`. 15 minutes, the jury has read the report.

Say who is in the room, how long you have, and what they should think at the end. You get a folder; open `index.html`.

To look at finished work first, from the skill folder:

```bash
python tools/new_deck.py "$HOME/my-example" --example pitch
```

## Change it yourself

Press **E** in the deck, or the *Edit* button that appears when the mouse moves. No prompt, no code.

![The editor: slides on the left, the slide in the middle, fonts and colours on the right](docs/editor.png)

| To… | Do |
|---|---|
| change a text | click it, click again, type |
| move, resize | drag it (it snaps to the centre and to its neighbours); pull the blue handles |
| **use your own font** | **+ Font**, or drop the file on the page (`.ttf`, `.otf`, `.woff`, `.woff2`) |
| add a picture | **+ Picture**, drop it, or paste it with Ctrl+V |
| reorder, copy, delete, add slides | in the strip on the left |
| change the colours of the whole deck | *Style*: each colour shows its contrast with the background |
| write what you will say | *Notes* |
| undo, duplicate, save | Ctrl+Z, Ctrl+D, Ctrl+S |

**About fonts.** You see the font on your own title before using it, then apply it to the titles, to the text, or to one element. Choose several files of a family at once to get its real bold and italic. The font is stored in the deck, so it looks the same on every computer. The editor lists the letters of your text that the font does not have. Check that its licence allows you to share it.

**About saving.** In Chrome and Edge, Ctrl+S writes the file itself; the first time, choose the deck's own `index.html`. Other browsers download a copy to put in its place. The bar at the top says whether everything is in the file. Nothing is sent anywhere.

**What it does not change:** the drawings themselves (their words, yes), the clips, and the order of the key presses. Ask Claude for those.

## Present

| Key | |
|---|---|
| → or click | next step; ← or a click on the left goes back |
| S | presenter window: this slide, the next one, your notes, the time |
| A | annexes, and back |
| O | all the slides on one map |
| F | full screen |
| E | edit |

Add to the address: `?short` for the short version, `?print` to print or save as PDF.

To send a deck as one file, still editable:

```bash
python tools/onefile.py my-deck my-deck.html
```

## What makes the slides good

- **Drawn for the case.** What the subject is made of decides the main visual: data gets its graph, a place its map, a mechanism a drawing that works. A new deck starts empty.
- **Few words.** About twenty a slide, the rest in the notes. [`reference/content.md`](reference/content.md) says which studies this rests on, and what they do not prove.
- **An argument, not a list.** One method for a room that must decide ([persuasion](reference/persuasion.md)), one for a jury that must judge a work ([defense](reference/defense.md)), one for a course ([lecture](reference/lecture.md)).
- **Nothing invented.** `tools/trace.py` looks for the source of every number shown.
- **Checked.** `check.html` opens the deck at four screen sizes and reports text that is too small, overflows or overlaps, missing letters, crowded slides, and holes in the argument.

These are aids to judgement, not a guarantee: look at every slide before showing it.

## What is in this repository

| Path | |
|---|---|
| `SKILL.md` | what Claude follows to build, check and hand over a deck |
| `reference/` | the details, read when needed: argument, content, layout, drawings, clips and live figures, the Flides format |
| `template/` | copied into every new deck: styles, navigation, editor, presenter window, checks |
| `examples/` | two finished decks, to see how things are built |
| `tools/` | the commands below |

| Command | |
|---|---|
| `new_deck.py <folder>` | creates a deck (`--look kraft` for the other look, `--example pitch` or `explain`) |
| `palette.py <main> <highlight>` | the colours of a deck from two hues, contrasts checked |
| `spiral.py 1 5 3 b2` | places the slides on the map |
| `trace.py <deck>` | finds where each number comes from |
| `onefile.py <deck> <file.html>` | packs a deck into one file |
| `update_deck.py <deck>` | gives an older deck the current editor and fixes, and keeps the old files |
| `fix_accents.py <in.ttf> <out.ttf>` | builds missing French accents from the font's own marks |

## Credits and licences

- [Flides](https://github.com/nathanael-fijalkow/Flides), by Nathanaël Fijalkow: the presentation engine (MIT, after impress.js by Bartek Szopka). It is fetched when a deck is created, at the exact version this skill is tested with, and now lives in [flides_engine](https://github.com/nathanael-fijalkow/flides_engine).
- [KraftDeck](https://github.com/adam04-D/kraftdeck), by adam04-D (MIT, text in [`template/css/LICENSE-KraftDeck.txt`](template/css/LICENSE-KraftDeck.txt)): the *kraft* look, and the ideas of the short version, the notes, the PDF and the trace of numbers.
- [MathJax](https://www.mathjax.org/) (Apache 2.0), fetched with Flides.
- Fonts, all under the SIL Open Font License 1.1, texts in `template/css/fonts/`: Anton (Vernon Adams), Inter (Rasmus Andersson), League Gothic (The League of Moveable Type), Lato (Łukasz Dziedzic), Covered By Your Grace (Kimberly Geswein).
