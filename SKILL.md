---
name: flides-deck
description: Build clear, professional slide decks as Flides presentations (HTML, offline, editable in the page without code) for a pitch, a defense (PFE, thesis, internship), a lecture or a talk in front of managers, engineers, experts or a jury. One idea and one visual per slide; visuals, colours, length and structure derived from the case at hand; original animated drawings, Manim clips and live figures for maths; a method to convince and another to defend a work under questions; speaker notes, presenter window, short version, PDF, and checks of the layout and of the argument. Use when the user asks to make slides, a hackathon or sales pitch, a talk, a lecture, a defense or a presentation with Flides, or HTML slides; and to change, restyle or check an existing Flides deck.
---

# Building a Flides deck

A deck is a folder that opens offline: `index.html` (the slides and what is said on each), `css/deck.css` (its own colours and rules), `js/scenes.js` (its drawings), `img/`, `media/`, `facts/` (where everything comes from). The rest is machinery, never edited in a deck: the engine (`js/flides.js`, `css/style.css`, `js/mathjax/`) and this skill's layer (the other `css/` and `js/` files).

## 0. Six rules

1. **One idea, one visual, almost no text.** A title that is a short sentence (9 words, 12 at most), one visual, one or two short lines at most: about 20 words a slide on average. What is said goes in the notes, what may be asked for goes in an annex. In doubt, take something out.
2. **Clear in three seconds, from the back of the room.** Large type, much empty space, the highlight colour only on the thing to look at.
3. **What this room does not know is shown before it is named.** What it already knows is stated exactly, at once.
4. **The visual comes from the subject.** Photo, graph, map, extract, demo or drawing: whatever shows this subject best (section 1).
5. **Nothing invented.** Every number has a source; an example is called an example.
6. **The recipe never shows.** On the slides and in the notes: no label for the occasion ("pitch", "soutenance"), no name of a technique, no author of advice, no sentence about the deck itself.

**Order of authority:** the user's instructions, then the institution's template and the customs of the field, then this skill.

## Which file to read, and when

| Before… | Read |
|---|---|
| the outline, when the room must **decide** (hackathon, manager, client, sales) | `reference/persuasion.md` |
| the outline, when it must **judge a work** (project, PFE, thesis, internship) | `reference/defense.md` |
| the outline of a **course** | `reference/lecture.md` |
| writing the slides: how much, what, which picture | `reference/content.md` |
| placing things: frames, sizes, components, title slide, fonts, the canvas | `reference/layout.md` |
| drawing something that is not maths | `reference/scenes.md` |
| a Manim clip, a live figure, a library, the camera | `reference/motion.md` |
| touching the engine's attributes | `reference/flides-format.md` |

Read what the case needs, not everything.

## 1. Start from the case

**This skill is a way of deciding, never a deck to fill in.** Fill `facts/case.md` from what the user gave, with a stated assumption for the rest: who is in the room and what they already know, the occasion, the time allowed, what must have changed in their minds at the end, the material available, the language. Read all of that material first: the report, the data, earlier slides.

**What the subject is made of decides the main visual:**

| The subject is mostly… | What carries the talk | An analogy? |
|---|---|---|
| data, results, a budget | the real graph, true scale, one thing highlighted | rarely |
| a mechanism, a process | the mechanism itself, drawn and working | only if the real thing cannot be seen |
| an abstract idea, for people who do not know it | something familiar that behaves the same way, then the exact thing | yes |
| people, a social or cultural subject | a photo, a face, an exact quotation, a place | no, it sounds glib |
| a place, a history | a map, a dated line, documents of the time | no |
| a product, a prototype | the live demo, or its recording | no: show the thing |
| a text, a law, a work of art | the extract itself, the words concerned lit up | no |
| mathematics | a derivation in steps, a clip | for the intuition only |

**Length:** about one slide a minute, fewer when slides have many reveals.

**Before delivering, four questions:**
- Could this deck serve another subject by swapping the words? Then it was not drawn for this one.
- Does anything come from `examples/` or from an earlier deck (an image, an order of slides, a sentence, a pair of colours)? Replace it.
- Is a step here only because the method mentions it? Remove it.
- Would the tone fit if the people concerned were in the room? A sober, painful or official subject gets no surprise effect and no wit.

**Missing material.** Never invent it, and never leave a "to be completed" on a slide: do without, or leave the slide out, and tell the user at the end what would improve the deck.

## 2. What the room does not know

For each concept the talk rests on **and this audience does not know**, write before drawing:
1. the idea in one plain sentence, without the technical word;
2. a real thing that behaves exactly like it, that this audience has seen;
3. what each part of that thing stands for (a part without a counterpart: wrong image);
4. the exact term, only then;
5. where the image stops being true.

Two slides: the image that works (1 to 3), then the exact thing under its real name (4). The limit (5) is said in the notes.

**A mixed audience:** the slides carry what all of them need, the notes what each one will ask, in `<span class="ask">`.

| Who | Wants to know | Where it goes |
|---|---|---|
| CEO, client | what it changes, what it costs, what you ask | a big number; one request with a duration and a criterion to stop |
| Manager | what is decided, by whom, what can go wrong | the two ways to be wrong; the chain with the decision highlighted |
| Engineer | how it works, on what data | the mechanism, the chain |
| Expert | the assumptions, the exact statement, the limits | the exact slide; annexes with the assumptions and the formula |

**Professional is precision, restraint and original drawings.** Not characters in suits, stock icons or decoration.

## 3. Carry the argument

Good slides that lead nowhere are the most common failure. Before any slide, write `facts/argument.md`: the brief of the file for this occasion, then the ladder, one sentence per slide saying what the room accepts once it is over, each following from the ones before.

| Occasion | `data-goal` | Opens on | Ends on, and stays there |
|---|---|---|---|
| the room decides | `persuade` | something they believed that is not so | one small request |
| the room judges a work | `defend` | a question they want answered | the contributions |
| a course | none | the data and the question | the exercise |

- `data-goal` on `#flides`; on each main slide `data-job` (its role) and `data-yes` (what is accepted after it). Never shown. `check.html` reports what the argument lacks and prints the ladder: read it aloud.
- The jobs are needs, not a list of slides: two can share a slide, one can take three, one can be absent on purpose (`data-without="gap, objection"`).
- **One central image carries the talk**, early, then its exact version. If it is an analogy: `data-analogy` on its canvas, one per deck.
- **Let them conclude:** show the cause, ask, and let the next press give the answer.
- **Say the hardest objection yourself, and answer it.** Naming it without an answer is worse than silence.

## 4. Create the deck

1. `python tools/new_deck.py <target>` from the skill folder (`--look kraft` for the other look; offline, `--engine <existing-deck>`). It fetches the Flides engine and copies `template/`. The deck starts **empty**. To see finished work, create one elsewhere with `--example pitch` or `explain`: look at how it is built, take nothing it says or shows.
2. In `index.html`: `<html lang>`, `<title>`, `description`, `author`; then the slides of the ladder, each with a unique, meaningful `id`. Remove every `data-starter`.
3. **The look follows the case.** The user's identity first (colours, fonts, template). Otherwise two hues taken from the subject: `python tools/palette.py <main> <highlight>` (`--white` for plain paper) prints every role with its contrast, to paste in `css/deck.css`. For a jury: white, near-black text, one quiet colour, no dark slide.
4. Delete what the deck does not use (`art/`, `js/clips.js`, the MathJax lines).

## 5. Write the slides

- **The title states the finding**, never the topic ("Méthodologie") and never a hollow count ("Two difficulties").
- **Words arrive in one frame.** No fade, no slide-in, no blur on text, and nothing moves when the next line appears. What moves is the drawing, the curve, the bar.
- **Between slides, a clean cut** (`data-motion="cut"`). Fades look slow and cheap. The camera (attribute absent, or `?camera` to compare) is for a talk where the map of ideas matters.
- **Reveal in the order of the voice:** `<div class="slide_step">`, one per key press, because something happens in the reasoning, not to hide a list.
- **It must fit.** Too much for the frame: take words out or split. Never shrink.
- **Notes on every slide**, written as one speaks, never the slide's own sentences: `<aside class="notes">What I say. [clic] After the first press. <span class="ask">…</span></aside>`, one `[clic]` per press.
- **Sources go in one annex** (`.srcs`, key A), not in small print on every slide; only the word "example" stays beside an invented number.
- **Annexes** (`data-fixed="1"`) are documents that serve a discussion: full tables, method, map, extract, under neutral titles. Never expected questions, never written answers.
- **A short version:** `class="step core"` on the slides that must survive (`?short`). **PDF:** `?print`, so every drawing and clip must end on a picture that reads alone.
- **It must not read as machine-written.** No "as we will see", no labels such as "The idea:", no slogans, no triplets for rhythm, no em dash. When the user's report already says it well, use their sentence.
- **Every text stays text**, and every word of a drawing goes in its `words`: that is what lets the user change it alone (section 9).

Sizes, frames and ready components (cards, bars, chains, tables, derivations): `reference/layout.md`. Use them before writing CSS.

## 6. Make the visual

| The figure… | Use |
|---|---|
| is a real place, person, object | a photo, true and credited |
| shows data | the graph, drawn to scale, labelled on the curve |
| shows a mechanism or a situation, not maths | a drawn scene (`js/scenes.js`) led by the key presses |
| tells a mathematical story (derivation, geometry, an algorithm) | a Manim clip that stops with the presenter |
| is a system, a chain | `.flow`, or an inline SVG, each box in its own reveal |
| compares a few sizes | `.bars` |
| has a parameter the audience should move | a live canvas figure computing the real thing |
| must be turned in 3D by the audience | three.js, vendored |

- **A still picture if it says as much.** Movement only when the subject moves or is built.
- **Never the same trick on every slide.** Two or three strong moments are enough.
- **What moves is true:** speeds, sizes and results are computed, not arranged. The numbers on the slide and in the figure agree exactly.
- **Real things keep their real colours**, logos included. The palette is for structure and for the thing to look at.
- **The user's assets first:** ask where they are unless given, never stretch, crop or recolour one without saying so. Reference images show a direction; they are not material.
- **Downloading** a photo or a font: say the file, the source, the licence and the size, and ask first; write the credit in an annex and in `img/CREDITS.txt`.

## 7. Colour and type

- **Roles, not hues:** `--bg` (about 60%), `--card`, `--line`, `--text`, `--muted`, `--accent` (structure, 30%), `--hi` (the one thing to look at, 10%), `--alt` (a second category). One hue on the background, the titles, the boxes and the drawings at once, and nothing stands out any more.
- **Contrast is computed:** 4.5:1 for text, 3:1 for large titles and graphics, the ratio written beside each colour.
- **Two fonts at most**, one for titles, one for the rest; maths in LaTeX, never imitated in Unicode. They must draw every letter of the deck's language: the check reports missing ones, `tools/fix_accents.py` builds the French ones from the font itself.
- **Unsure about a font?** Show the user their own title in each candidate, or let them try in the page: E, then « + Police » (section 9).
- **Nothing small, nothing pale.** 16 px in a 900 px frame, 22 px in a 1600 px one, at the very least.

## 8. Check, then look

1. Serve the folder (`python -m http.server -d <deck>`) and open **`check.html`**: four screen sizes and the short version; overflow, overlaps, small text, missing letters, crowded slides, titles, notes read aloud, missing or online files, the argument, scenes and clips. `window.__check.ok` must be `true`.
2. **Trace the numbers:** `facts/sources.txt`, `facts/computed.csv`, `facts/never.txt`, then `python tools/trace.py <deck>`; read `facts/traced.csv` once, a number found by chance also passes. Recompute the numbers of a live figure another way.
3. **Look at every slide** at 1280 × 720, before and after each press. The check cannot judge balance, taste, or a photo that says nothing.
4. **Walk through it** with `__deckStep(1)` and back: no console error, no text that shifts, clips that play on arrival and stop on leaving, no frame above about 100 ms.
5. After editing a script or a style, reload it past the cache (`fetch(url, {cache: 'reload'})`), or the test runs the old code. When a screenshot disagrees with the page, believe the page.

## 9. Hand over: the deck can be changed without you

The user must never need a prompt to change a word. Say it when delivering: **press E, or the « Modifier » button** (visible while the mouse moves).
- **Slides on the left:** click, drag to reorder, copy, delete, add. **The slide in the middle:** a click selects, a second click types, drag moves (it snaps to the centre and to its neighbours), the handles resize. **On the right:** the chosen element, the style of the whole deck, the notes.
- **Fonts:** « + Police » takes one or several files (.ttf, .otf, .woff, .woff2), or one can be dropped on the page or taken from the computer. It is shown on the user's own title, applied to the titles, the text or one element, and kept inside the deck. Missing letters are listed.
- **Pictures:** dropped on the page, pasted, or « + Image ».
- **Ctrl+S writes the file itself** in Chrome and Edge, which ask once which file: the deck's own `index.html`. Elsewhere it downloads a copy to put in its place. The top bar says whether everything is in the file; the browser keeps a draft otherwise.
- What it does not change: the drawing itself, a clip, the order of the key presses.

Give also: the path, the keys (click or arrows; A annexes; S presenter window; O overview; F full screen), and what is missing. To send it: `python tools/onefile.py <deck> <file.html>`, one file, still editable.

## 10. Revise

- **Read the deck's files again first:** the user may have changed them. Never put back an earlier version of a slide. Fonts and colours chosen in the page are in `<style id="deck-edit-look">` and win over `css/deck.css`.
- Keep the ids and the places on the canvas. Change what was asked; when a remark reveals a general fault ("too full", "too much green"), look for it on every slide.
- An older deck without the editor: `python tools/update_deck.py <deck>`.
