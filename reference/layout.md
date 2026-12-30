# Placing things: frames, components, title slide, fonts, canvas

## 1. The two looks

| | `css/bold.css` (default) | `css/kraft.css` (`--look kraft`) |
|---|---|---|
| Frame | 1600 × 900, the whole 16:9 screen | 900 × 620 inside a 1400 × 1120 safe area |
| Titles | Anton, thick capitals | League Gothic capitals over a short rule in `--hi` |
| Text | Inter | Lato |
| Ground | light or dark slides (`data-tone="dark"`) | warm paper, white cards |
| Smallest text | 22 px | 16 px |
| On screen | nothing but the slide | a thin progress line, the page number, the part's name with one dot per slide |

Both replace Flides' own stylesheet for sizes; the frame, the sizes per role and the components are listed at the top of each file. Neither line: the hand-written look of `house.css`, for a personal course only. Order of the stylesheets: `style, house, motion, components, scene, bold or kraft, deck`.

If the user has an identity, override the variables in `css/deck.css` (`--bg --card --line --text --muted --accent --hi --alt`, `--hand` for titles, `--sans` for text), with each contrast ratio in a comment. Artworks must fade to exactly `--bg`.

## 2. Inside a frame

- **Nothing is free-flowing.** Text sits in positioned blocks of fixed width: `.txt` (the column; `.txt.wide` for a title across the slide), `.cap` (beside or under the picture), `.note` (a framed box, three lines at most), `.punch` (one closing line). Per-slide positions in `css/deck.css`.
- Margins of 40 to 56 px in the small frame, 80 to 96 px in the large one. Spacing in multiples of 8.
- **A content slide:** `h2`, one visual under it, one line (`.line`) if needed. `h1` on the title slide only. No small label above a title.
- **Asymmetric balance:** one heavy element, light ones facing it, a lot of empty space.
- A slide of bullets alone is unfinished; two visuals are two slides.
- A full-frame picture is `<img class="art">`, first in the slide, with the text where the picture leaves room.
- Never raise the small frame to fill the screen: its content then meets the window's edge.

## 3. Components, before any new CSS

| Class | For |
|---|---|
| `.flow` | a chain of boxes with arrows, each in its own reveal |
| `.cards` (`.hot` on one) | two or three things side by side, one to look at |
| `.bars` | sizes compared; `--v` = value in % of the largest |
| `.versus` (bold) | two lengths at true scale |
| `.numbers`, `.numbers.large` | two or three numbers, each with three or four words |
| `.asks` (bold) | the request in three numbers |
| `.deriv` | a derivation in numbered steps, each with its reason |
| `.cases` | a case, then what it means |
| `.k3` | three columns |
| `.habit` | numbered take-aways |
| `.srcs` | the sources, in an annex |
| `.plain` | a full table, in an annex |

**Traps**
- A CSS rule beats an SVG attribute: `fill="none"` on a highlight rectangle loses to `.box { fill: … }` and hides the text it frames. Put the override in CSS.
- CSS classes do not style SVG content reused through `<use>`: set colours as attributes there.
- `<g class="token">` groups (Space) show **only** the current one: for a drawing that builds up, each group redraws everything so far, or use a scene.
- Maths: `\( … \)` in a line, `\[ … \]` displayed, never `$`; `^\top`, `\lVert w \rVert`; `<` is `&lt;` in HTML; no accented words inside `\text{}`. Search the page for leftover Unicode maths (ᵢ ‖ Σ ≥ ²).
- A block meant to sit on another: `data-overlap-ok`, or the check reports it.

## 4. The title slide

The first impression: intent, not decoration.
- **`.cover`**, centred: the context (`.kicker`), the `h1` as a question or a claim, the name (`.by`), then `.numbers`: three numbers the talk will explain. For a formal defense, the institution's logo, the supervisors, the jury and the date take their place.
- **Two columns** when the subject deserves a picture: the `h1` on the left, on the right a real photo or a real result. A real photo beats a drawing when the subject is a real place; a grey, dull photo is worse than a clean drawing.
- No glow, gradient line or decorative rule.

## 5. Pictures

- Copy what is used into `img/`, check its size, give each an explicit width. A photo about 1600 px wide is enough.
- When the ground of a picture differs from `--bg`, frame it as a picture (thin border) or ask whether its background may be removed. Never a white-backed image straight on a dark slide.
- Free photos: Wikimedia Commons, filtered on the exact place or object. Show thumbnails, ask, then write author, licence and link in the annex.

## 6. Fonts

- The font of the identity or of the written report comes first. Otherwise the look's own.
- **Changing the title font changes every line length.** Rerun the check, then resize `h2` for the new face.
- **Hand-made fonts often stop at é.** The missing à è ê ç ô œ would silently come from a third font. `python tools/fix_accents.py css/fonts/x.ttf css/fonts/x-fr.ttf` builds them from the font's own marks, if its licence allows modification: look at the result, and say that the font was modified.
- Numbers: lining, tabular figures of the text font (`font-variant-numeric: lining-nums tabular-nums`), never in a hand-written face.
- To compare candidates on the real slides: `window.FONT_TRIAL` with `js/fonttrial.js`, then `index.html?fonts` and F; or let the user load one in the page (E).

## 7. The canvas

Slides also have a place on a large canvas, shown by O, even when the transitions are clean cuts: give every slide its coordinates.
- **One section = one `.part`** at `data-x="0" data-y="0"`, slides in absolute coordinates.
- **A compact spiral, not rows:** `python tools/spiral.py 1 5 3 3 b2` (slides per section, the title as a section of 1, `b2` = two annexes) prints every position and the overview. Paste its numbers. For 20 to 25 slides the overview's scale stays under about 10; beyond, split or add partial overviews.
- **`overview`** is the last slide, empty, at the place and scale printed. `overview_intermediate` shows only what has been seen; a second one needs its own id and a copy of the two rules in `style.css`.
- **Section names** (optional): `class="step section unclickable" data-fixed="1"` with `.sec-num` and `.sec-name`.
- **A dive:** a detail slide with a small `data-scale` placed inside a figure of a larger one. With the camera only, and where it means something.
