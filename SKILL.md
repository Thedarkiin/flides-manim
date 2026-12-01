---
name: flides-deck
description: Build expert slide decks as Flides presentations (HTML slides on a zoomable canvas, impress.js-based) with a smooth camera, step-by-step reveals, Manim clips, live interactive figures, MathJax maths, strict margins and layout checks at real screen sizes. Use when the user asks to make slides, a talk, a lecture, a defense (PFE, thesis, internship) or a presentation with Flides, or HTML slides with zoom/canvas navigation.
---

# Building a Flides deck

A Flides deck is a self-contained static folder: `index.html` (the slides), the Flides engine (`js/flides.js`, `css/style.css`, `css/fonts.css`, `js/mathjax/`), this skill's house layer (`css/house.css`, `css/motion.css`, `css/components.css`, `js/nav.js`, `js/check-layout.js`), the deck's own `css/deck.css`, and `img/`. Read `reference/flides-format.md` before the first layout decision: it is the precise spec for attributes, geometry, reveals and overviews.

The skill's own tools live in `tools/` and run from the skill folder: `new_deck.py` (create a deck), `spiral.py` (lay out the canvas), `fix_accents.py` (complete a display font's French accents).

## 1. Agree the talk before writing

Settle what changes the deck; state an assumption for the rest.
- **Title, audience, length.** Plan roughly one slide per minute; fewer if slides use many reveals.
- **The sections and the one message of each.**
- **The material available:** text, figures, data, equations. Never invent results, numbers or references; if a slide needs content the user has not given, leave a visible `TODO` on it and list it at the end.
- **Language** of the slides.

## 2. Scaffold

1. Create the deck with `python tools/new_deck.py <target>` from the skill folder, the target named like `YYYY-MM-DD-Short-Name/` (or what the user asks). It fetches the Flides engine from its official starter kit (that repository states no licence, so the skill does not redistribute it) and copies `template/` on top. Never edit `js/flides.js` or `js/mathjax/`.
2. In `index.html`: set `<html lang>` (it sets the language of the bar's labels), `<title>`, the `description` and `author` meta tags, and replace the example slides. The starter already shows the house pieces: title layout, section slides, numbered reveals, a chain built box by box, take-aways, a backup slide, the overview last.
3. Put the deck's identity in a new `css/deck.css`, loaded last: fonts, the colour variables, per-slide positions. Leave `house.css`, `motion.css` and `components.css` as shipped, so fixes to the skill can be copied in later.
4. Put figures in `img/` and deck scripts (figures, simulations) in `js/`.

## 3. Lay out the canvas

The canvas is the talk's map; plan it before writing slides.
- **One section = one `.part`.** Give the parts `data-x="0" data-y="0"` and every slide absolute coordinates, so a layout script owns the geometry.
- **Lay the slides on a compact spiral, not in rows.** Rows (right, right, right, then down) read as a mechanical order; on a spiral every move turns a little. Run `python tools/spiral.py 1 5 3 3 5 3` (from the skill folder) (slides per section, the title counted as a section of 1; about 40 s). It searches an Archimedean spiral, r = r0 + bθ, for the most compact layout with no overlapping frames, puts each section-name slide (`data-scale="1.5"`) just above its section's first slide, and prints the `overview` position and scale. Paste its numbers; do not hand-edit them.
- **The overview must stay readable.** A golden (logarithmic) spiral was tried and rejected: it grows so fast that 25 slides needed an overview scale of 18.5 and the slides were too small to read. Aim for an overview scale of about 10 or less for 20–25 slides; beyond that, split the deck or add partial overviews per section.
- **Zoom moments** (use sparingly, where they mean something): a small slide (e.g. `data-scale="0.1"`) placed *inside* a figure of a larger slide, so the camera dives into the detail.
- **`overview_intermediate`** between sections: an empty, large-scale, `unclickable` slide that shows only what has been seen so far. The template styles only that id. For partial overviews between several sections, give each one its own id (for example `overview_int2`) and copy the two `.flides-on-overview_intermediate` rules in `style.css` for it.
- **`overview`** last: an empty slide at the position and scale `tools/spiral.py` prints. The bar's Overview button (or O) flies there and makes it explorable (section 4c).
- **Backup slides** (`data-fixed="1"`) for reserve material, linked from `#backup-links` (themed in `motion.css`, shown on the overview). `tools/spiral.py … b3` places three of them in a row below the overview's frame, so they never peek into it.
- Every slide has a unique, meaningful `id` (it appears in the address `#/id`).

## 3b. The house layout (how clean decks are built)

The template loads `css/house.css`, `css/motion.css` and `css/components.css` after `style.css`. Its system is what keeps content off the edges, so follow it, not free-flowing HTML.

- **Every slide is a fixed 900 × 620 frame inside a safe area.** The root has `data-width="1540" data-height="1240"`: the frame takes at most 88% of the window's width and 75% of its height, so it never touches the screen's edges and the bar fits in the bottom margin. Never raise the frame to fill the screen: at 96% the slide's border met the window's edge and the bar covered the last lines.
- **Nothing is free-flowing.** Text sits in positioned blocks of fixed width:
  - `.txt` is the text column (default left 56, top 48, width 360; set them per slide in `style.css`);
  - `.cap` is a caption beside or under the artwork;
  - `.note` is a framed box, with padding on every side;
  - `.punch` is one closing line at the bottom.

  Keep a 40–56 px margin from every frame edge.
- **Hierarchy on every content slide:**
  - `.kicker` (section number + name, small caps);
  - `h2` in the handwritten display font, with one `<em>` accent word;
  - 1–3 short paragraphs in `.small`;
  - optional `.cite` lines for references.

  Use `h1` only on the title slide.
- **One visual per slide**, the thing the slide is about: a diagram built step by step (SVG or `.flow`), an interactive canvas, a Manim clip, or a full-frame artwork (`<img class="art">`, placed first, with the text where the artwork leaves room). A slide of bullets alone is unfinished.
- **Fill boxes, don't cram them.** A `.note` holds at most about 3 lines at 18 px. If it needs more, it becomes two notes or two reveals. Content must keep clear of the border on every side; the padding already gives it room.
- **Reveals are opacity only**: a 300 ms fade, nothing moves. Any `translateY` on `.slide_step` makes the text visibly jump on every arrow press. No blur, no drawing-in, no slide-in. Inside one reveal, items with `style="--i:0"`, `"--i:1"`, … fade in one after another.
- **Section slides:** a fixed slide (`class="step section unclickable" data-fixed="1"`) with `.sec-num` and `.sec-name`, placed well above each part by `tools/spiral.py`, dimmed like any neighbour. A section title drawn at half opacity just above a slide shows as cut-off text at the top of the screen.
- **Palette, by role, in `deck.css`:** `--bg` (60%), `--card`, `--line` (decoration), `--text`, `--muted`, `--accent` (structure and numerals, 30%), `--hi` (the 10% highlight: the title's accent word, the bar), `--alt` (the second hue: a second category, or the one complementary colour kept for "look here" or "what goes wrong"). The names are roles, not hues: on a green deck `--hi` can be ochre. Write each colour's contrast ratio next to it. Artworks must fade to exactly `--bg`.

## 3c. The user's assets

Ask where the user's assets are (photos, logos, figures, screenshots, data plots), unless they were given. Then:
- copy the ones used into `img/`;
- check each one's size and aspect;
- place each one in the frame with an explicit width;
- never stretch or crop an asset without saying so.

**A real photo beats a drawing on a title slide** when the subject is a real place. Search a free-licence source (Wikimedia Commons: filter on the place name), show the user thumbnails, and ask before downloading, giving the file, the author, the licence and the size. Download a reduced copy (about 1600 px wide), crop it to the frame, and put the credit the licence requires on the slide (`.tiny`, under the picture) and in `img/CREDITS.txt`. Prefer a photo whose colours sit with the palette; a grey, dull photo is worse than a clean drawing.

When an asset's background differs from `--bg`, either frame it as a picture (thin border, small radius) or ask whether its background may be removed. Never paste a white-backed image directly onto a dark slide.

**Inspiration is not material.** Images the user shows as references set a direction: a style, a texture, a mood. Do not paste them into the deck unless the user says they are assets to use. Make original work in that spirit: generated art from `art/engine.py` (two-tone dither, ASCII, tint), public-domain sources, Manim, or live canvas.

## 3d. Identity, type and writing

- **A design identity first.** If the user has an identity folder (fonts, palette tokens, ornaments, a guide), read its guide and use only its fonts, colours and ornaments, for example custom bullets from its ornament SVGs used as a CSS `mask` so they take the accent colour. Respect its rules on motion and contrast.
- **Two fonts, at most.** One display font for titles and one text font for everything else, labels and numbers included. Check it in the browser: the computed `font-family` values, ignoring MathJax's own, must have two members. **Maths is the one exception: always LaTeX via MathJax**, never Unicode imitations (ᵢ, ‖w‖, Σ in the text font look amateur).
- **Match the font to the occasion.** A hand-written display font suits a course or a personal talk; for a defense or any professional deck, offer a serif or a sober display face, and prefer the one already used in the written report (the jury then sees one identity on paper and on screen). Show the user their real title set in each candidate side by side, with the accent coverage of each, and let them choose.
- **Changing the display font changes every line length.** A wider face wraps titles onto two lines and pushes them into the blocks below. Rerun the layout check after any font change and resize `h2` for the new face; never assume the old sizes still fit.
- **The display font must draw every letter of the deck's language.** Hand-written fonts often stop at é: à è ê ç ô œ then fall back to another font, a silent third font in the middle of a title. The layout check reports each missing glyph. Fix it with `python tools/fix_accents.py css/fonts/display.ttf css/fonts/display-fr.ttf`, which builds the missing French letters from the font's own letters and accent marks; look at the result on a slide, and say that the font was modified (check its licence). Also look at capitals: some hand fonts draw a capital as a small letter (`CAP` came out `CAp`), so keep acronyms in the text font.
- **No small text and no grey text.** Everything the audience reads is at least 16 px in the frame (17-18 px for sentences) and in `--text` or `--accent`; `--muted` is a dark secondary colour, never a light grey. Small grey lines look like footnotes nobody can read from the back of the room.
- **Let the user see fonts on their own slides.** List candidates in `window.FONT_TRIAL` and load `js/fonttrial.js`; `index.html?fonts` then cycles them with F. A list of names means nothing to someone who does not know the faces.
- **Contrast is computed, not judged.** For every text colour on its background, compute the WCAG ratio: at least 4.5:1 for body text, 3:1 for large titles and graphics. Write the ratios as comments next to the variables.
- **No em dashes.** Use a colon, a comma, or a new sentence. Search the final text for "—" before delivering.
- **Real content.** A deck is an argument, not a list. Each slide states one claim in its title and supports it. Research the topic in primary sources (course notes, papers, official documentation), check every formula and every number against them, and invent nothing. A claim you could not check stays off the slide or carries a visible TODO.

## 3e. The title slide

It is the first impression; fill the screen with intent, not decoration.
- The institution's logo (the user's asset) top-left, about 74 px wide.
- Two columns with at least 32 px between them. On the left: the `h1` (about 78 px), one lead sentence and, at the bottom, the author and context. On the right: a figure in a card (`--card`, 1 px `--line` border, radius 18) that shows the subject itself: a real photo of the place, a real result drawn as SVG, or a clean drawing.
- No fades, gradient lines, glows or decorative rules: they looked cheap. Run the layout check on it like every slide.

## 3f. Learning slides: depth before polish

A course deck is judged on whether a student can rebuild the reasoning from it.
- **Setup first.** Open with the data, the notation and the question, in symbols, before any method.
- **Prerequisites before their use.** Never use a tool before a slide introduces it: a definition before the theorem that needs it, the simple case before its generalisation.
- **Derivations as numbered steps** (`.deriv` in `css/components.css`): one equation per reveal, each with a sentence saying why the step holds.
- **Cases as a table** (`.cases`): the case, then what it means.
- **A worked example** with real numbers for each central idea, and an interactive figure where a parameter matters.
- **A practice slide**: what to scale, what to tune, costs with their orders of magnitude, from the library's documentation.
- **Every formula and number sourced** from primary material (lecture notes, the library docs) and cited on the slide in `.cite`.

## 3g. Defense decks (PFE, internship, thesis): slides, not the report

A defense is judged in 10 to 20 minutes by a jury that has read the report. The deck shows the reasoning; it does not reprint the report.
- **Read the whole report first** (and any earlier slides), and take every fact and number from it. Anything added for illustration (an example wording, a simulation's rates) says so on the slide in `.tiny`.
- **The presenter was there; the report is a summary.** For each method step, ask what it was really for before building its slide (the report said questions were harmonised so regions could be compared; the presenter's point was that some questions are delicate and must be asked respectfully). When the two differ, follow the presenter and say where the report says otherwise.
- **Only what the presenter can say and defend.** No question numbers, codes or side details he would not remember under questions; no undefined acronym (spell it out at first use); every technical word the slide relies on is defined on that slide, briefly and a little formally where it helps (`\(p = P(\text{ramasse})\)`, "biais : écart qui reste en moyenne"). Keep accented words out of `\text{}` in MathJax: they render badly.
- **Short, and not crowded: the presenter talks, the slide supports.** About 10 main slides for 10 to 15 minutes; everything else becomes a backup. A few lines per slide.
- **Arc:** title, the host and the mission (one slide, with a visual such as an org chart that lights up the service), the object (what was studied and why), the method (one slide per rule, each with the risk it answers), what can and cannot be concluded, the take-aways, perspectives (for the host, the school, oneself), thanks.
- **One diagram, one point.** A diagram carries only the boxes its point needs (the "association is not a cause" diagram failed because it kept the whole model in the middle). Several reasons become several small cards, each with a two-box mini diagram and one concrete sentence.
- **One simulation, one idea, one number.** The first version compared two traits, a single draw and an average over 300 draws, and nobody could say what the percentages meant. Keep one comparison (for example the share of young people on the beach and among those interviewed), a sentence that states the verdict, and a sample large enough that chance cannot flip it (150 of 600: the error is about 3 points against an effect of 25). Ideas that need more go to the speaker, not to the figure.
- **Define the idea before the figure shows it.** A sampling figure first says what a sample is and why it must resemble the population; the reason behind each rule sits in its button ("il va vers ceux qui semblent disponibles", "chacun a la même chance") and in the verdict sentence.
- **Numbers on the slide and in the figure must agree exactly.** Build the simulated population with the stated proportion (240 young out of 600 is 40 %), never draw it at random: "40 %" announced and "38 %" shown destroys trust in the whole figure.
- **A figure looks like its subject.** A beach is blue sea and golden sand, even if the deck's palette is green; the categories get two clearly different colours on that background.
- **Words before symbols for a general jury.** "Quelle part des estivants ramasse ses déchets ?" beats a formula like P(ramasse); use notation only when the audience expects it.
- **Animations run by elapsed time, not by frame count,** so they last the same on a slow projector laptop.
- **Explain a simulation before running it:** what the population is, what is measured, the assumption that drives the result (labelled invented), a legend for every mark, and what to look at. Run it live only after saying all that.
- **Dynamic, not decorated:** every section has one thing that moves with meaning: a chain built box by box, a diagram whose traps appear one press at a time, and at least one interactive figure where the jury sees the central mechanism happen (for a survey: draw a sample three ways and watch the bias appear).
- **Backups for the jury's questions:** constraints and solutions, key figures, an extract of the questionnaire or the data. Place them with `spiral.py … bN` and link them from `#backup-links`.
- **Titles state the claim** ("L'enquêteur ne choisit pas qui il interroge"), never the topic ("Méthodologie").
- **It must not read as machine-written.** Juries notice at once. No sentence about the deck itself ("voir la diapositive suivante", "comme nous allons le voir"); no labels like "But :", "L'idée :", "À retenir :"; no slogans or rhetorical triplets; no scripted lines for the presenter ("Je suis prêt à répondre à vos questions"). Where the report already says it, use the author's own sentence.

## 4. Write the slides

- **One idea per slide**, an `h2` title that states it, then the support. Use `h3`/`h4` below it.
- **It must fit.** The slide box is 900 px wide (≈820 px of text). Design for a 1280×720 projector, which shows about 850×500 slide pixels at the default zoom: about 6 short lines, or one figure plus 2 lines. Measure the slide heights in the browser rather than guessing.
- Sizes in `house.css`: `h1` 78 px (title slide only), `h2` 52 px, body 20 px, `.small` 17 px. When a slide does not fit, split it into reveals or into two slides. Never shrink text the audience must read below `.small`; `.tiny` (14 px) is only for sources and gesture hints.
- **Reveal, don't dump.** Wrap successive points in `<div class="slide_step">` (Right reveals the next, Enter reveals all).
- **Build diagrams** with inline `<svg>` and `<g class="token">` groups, revealed one per Space press. Each press shows **only** the current token: for a cumulative build-up, make every frame redraw everything shown so far. CSS classes do not style SVG content reused through `<use>`, so set colours as attributes there. For a smooth build-up, prefer a Manim clip (section 4b).
- **Maths:** LaTeX with `\( … \)` inline (never `$`, which collides with prices and code) and `\[ … \]` displayed. Configure MathJax before loading the vendored file, at the end of `index.html`:
  `<script>MathJax = { tex: { inlineMath: [['\\(', '\\)']] }, svg: { fontCache: 'global' } };</script><script id="MathJax-script" src="js/mathjax/tex-svg.js"></script>`.
  Use `^\top` for transposes, `\lVert w \rVert`, `\tfrac`, `\sum_i`. In HTML, write `<` as `&lt;`. After converting, search the page text outside `\( \)` for leftover Unicode maths (ᵢ ‖ Σ ≥ ²): there must be none.
- **Figures:** size per slide in `css/style.css` (`#slide_id img { width: 45%; }`) or with a `width` attribute. Prefer SVG.
- **Reuse the components** before adding CSS (`css/components.css`): `.deriv` (numbered steps, one per reveal), `.flow` (a chain of boxes with arrows, each box in its own reveal), `.k3` (three columns), `.cases` (case, then meaning), `.habit` (numbered take-aways), and from `house.css` `.txt`, `.note`, `.figcard`, `.punch`, `.cite`.
- **SVG styling trap:** a CSS rule beats an SVG presentation attribute. `fill="none"` on a highlight rectangle loses to `.box { fill: … }` and the rectangle paints over the text it was meant to frame. Put such overrides in CSS (`.box.here { fill: none }`).
- Text is the speaker's support, not the script: short phrases, real numbers, no paragraphs.

## 4b. Motion and visuals (where the deck earns its "wow")

Every motion must carry meaning: zoom into a detail, flip to a new section, build up an argument. Use a few strong moves, not an effect on every slide.

**Own palette per deck.** Do not keep the template's look by default. Choose 2–3 colours and a background for the talk, and set them once as the variables in `css/deck.css`. Reuse the same hex values in the Manim scenes and the artworks, so videos and slides match and fade into the same background.

**3D camera moves (native in Flides), used sparingly.** Slides live in 3D (`data-z`, `data-rotate-*`, `data-scale`). Section changes are already handled by the smooth camera of `js/nav.js` (section 4c), so keep 3D for moves that mean something:
- a **dive**: a detail slide placed inside a figure, at a smaller `data-scale`, so the camera plunges into it;
- a **sequence of stages**: slides stepping in `data-rotate-z`.

After any 3D placement, check in the browser that no slide hides another along the camera path.

**Manim animations (mathematical visuals of video quality).**
1. Find a Python that has Manim: `python -c "import manim"` (try each interpreter on the machine, Anaconda included). If none has it, propose `pip install manim` rather than drawing by hand.
2. Write the scenes in `art/scenes.py` inside the deck. Set `config.background_color` to exactly `--bg`. Do not rely on transparent renders: the alpha channel was lost in the webm encode in practice, so the clip came out on black. Use the deck's palette. Register the deck's fonts so the text in the clips is the deck's own and not a silent fallback: `manimpango.register_font(path)` for each font file in `css/fonts/`. Use `ThreeDScene` for 3D, with `move_camera` and `begin_ambient_camera_rotation`.
3. **Make the motion true.** When a scene shows an algorithm, compute it in the scene: refit the model at every frame inside an `always_redraw`, for example with scikit-learn. What moves on screen is then what the method actually does.
4. **No duplicated text.** Text already written on the slide does not also go inside the clip. In-video labels collide with the drawing and add a third font.
5. Render a quick pass first: `-ql`, about a minute per scene. Then extract a middle frame and the last frame of each clip with PyAV, composite them on `--bg`, and look at them. Check the scale (are the points large enough?), the edges, overlaps and the background. Only then render the final version: `--format webm -r 1600,900 --frame_rate 30`. A `ThreeDScene` with many `Dot3D` renders slowly; plain `Dot` objects in the 3D scene are far faster.
6. Copy the `.webm` from `media/videos/...` into `img/` and embed it in a `.clip` box: `<div class="clip"><video class="anim" src="img/Scene.webm" muted playsinline preload="auto"></video></div>`. Give `.clip` a radial CSS `mask` so the clip melts into the page even if its colours drift. `js/nav.js` plays each clip once its slide has arrived, and pauses it when the slide is left.
7. Keep each clip short (4–10 s), ending on a clean final frame that stays readable.
8. **Smooth, not busy.** One motion at a time, each a beat of 1 to 2 s (`run_time`), with `rate_func=smooth` (ease in and out) and a short `self.wait(0.4)` between beats so the eye lands. Morph shapes into each other (`Transform`, `ReplacementTransform`) rather than fading one out and another in; drive continuous changes with a `ValueTracker` and `always_redraw`; stagger a group with `LaggedStart(..., lag_ratio=0.1)` instead of moving it all at once; move the frame with `MovingCameraScene` (`self.camera.frame.animate`) rather than shrinking objects. Render at `--frame_rate 60` when the clip carries continuous motion: 30 fps shows steps on a projector.
9. **Plan the clip as beats before coding:** one line per beat (what appears, what moves, what the audience should notice), matched to what the speaker says. A beat with nothing to notice is cut.

**Interactive 3D (only if the audience must rotate it).** Prefer a Manim `ThreeDScene` video. If live rotation is really needed, download three.js once into `js/` (never load it from a CDN at talk time), render into a `<canvas>` inside the slide, and start it on `flides:stepenter`.

## 4c. Navigation and motion (`js/nav.js` + `css/motion.css`, already in the template)

The audience must always know where they are and where they are going, and must never see two effects at once.
- **The camera follows the smooth zoom-and-pan path of van Wijk & Nuij (2003), the algorithm behind `d3.interpolateZoom`.** It is implemented in `js/nav.js`, which drives the camera itself instead of using Flides' move. Flides zooms, then pans, in two phases, and that looked jerky. With this path:
  - a near slide is an almost flat pan of about 0.7 s;
  - a far one, such as a new section, rises to show the bigger picture and comes down on the target in one continuous motion, over about 2.5 s;
  - while the camera is high, the other slides fade in (via `--dim`), so the audience sees the whole talk, then dim again.

  To verify a move, log the root scale every 100 ms: it must trace a single smooth dip and return, with no plateau.
- **At rest, only the current slide is visible.** Neighbours have opacity 0 and appear only while the camera flies (`--dim`), so nothing half-visible ever sits at the screen's edge.
- Reveals are a plain 300 ms opacity fade; text never moves.
- **What was tried and rejected, so do not reintroduce it:**
  - sequential exit, move and enter;
  - a pull-back to a map between sections (5 s, then 3.5 s);
  - multi-step timers;
  - morphing titles, scrambled letters, blurs.

  All of them felt slow or unnatural, and the multi-step backward path froze the presenter's machine. Simple and short wins.
- **The bar** (built by `nav.js`, styled in `motion.css`):
  - symmetric: same inset left and right, sections spread with `space-between`, the Overview button last;
  - each section shows its numeral (`.sec-num`); its name appears only for the current one, and for all of them on screens wider than 1500 px;
  - synced: the fill and the current section update when a flight **starts**, and the fill's transition lasts exactly the flight's duration, so bar and camera arrive together;
  - clicking a section flies to its first slide.
- **The explorable overview.** The Overview button or O flies to `#overview`, then the audience drives: drag to pan, wheel to zoom around the cursor, click a slide to fly to it, Escape or O to fly back where they were. All slides and reveals show at full opacity there.
- **Page numbers:** the bar shows "4 / 10" (main slides only), so the audience and the jury always know where they are.
- **Hook for testing.** `window.__deckStep(1)` / `(-1)` runs exactly what an arrow key does: the next reveal if one is left, otherwise the flight to the next slide.
- **Labels in the deck's language.** The bar's overview button reads `<html lang>` (`Vue d'ensemble` in French); set `data-overview-label` on `#flides` for another wording.
- **On the overview every slide is drawn as a card**, so the map shows distinct tiles even when their text is too small to read.
- **Numbers (1, 2, 3, figures, step labels)** use the text font with lining tabular figures, `font-variant-numeric: lining-nums tabular-nums`, set in a solid accent circle. Never set numbers in the handwritten display font: its digits are hard to read.
- **Lighter colours for visibility.** On a dark background, use the palette colours lightened with about 25% warm white. That keeps the hue family and lifts contrast; check each one at 4.5:1 for text and 3:1 for graphics.
- **Videos load on arrival.** Write `<video class="anim" data-src="…" preload="none">`. `nav.js` sets the source when the slide is reached, plays it, and pauses it when the slide is left, so at most one clip decodes at a time.
- **Keys typed in a control (a slider) belong to the control.** Controls give the focus back after use.
- **Colour roles follow colour theory**, from the user's identity guide when there is one. 60% background, 30% structure (boundary, axes, gutters in the text and secondary colours), 10% accent. Categories get the warm accent and a clearly distinct second hue. Exactly one complementary colour is reserved for the thing to look at (the exceptional points, what goes wrong), and it appears nowhere else.

## 4d. Interactive figures (let the audience play)

When an idea has parameters or a shape to look at from several sides, a live figure beats a video: the speaker, or the audience, moves it by hand. Prefer these to Manim for anything the audience should explore, and keep Manim for a few narrated moments. Two worked examples ship in `template/js/figures/`:
- **`point-cloud-3d.example.js`**: a 3D scatter on a plain canvas, with no library. Drag to rotate, sliders for the parameters, buttons that glide to preset views, depth-sorted points with a plane, and a counter of points on the wrong side.
- **`model-playground.example.js`**: a 2D model playground (here a classifier refitted live) with data presets, sliders, a dithered decision field morphing between solutions, and drag/add/remove points.
- Build it as a `<canvas>` inside the slide, computing the real method in JavaScript on every change, so what moves is what the method does.
- Offer presets that show where each choice fails and where it works, sliders on a log scale for scale parameters, and direct manipulation: drag a point, click to add one, double-click to remove one.
- **Morph between states.** When a parameter changes, interpolate the computed field from the old solution to the new one over about 500 ms (ease-in-out) rather than jumping. The figure visibly flows to its new shape.
- **Mouse coordinates.** The canvas sits inside a zoomed and translated slide. Convert pointer positions through `canvas.getBoundingClientRect()` (screen to canvas pixels), never through `offsetX`.
- Draw in the deck palette and style, for example the regions as an ordered dither. Keep a one-line hint under the figure listing the gestures.
- **Simulations must not contradict their message by chance.** A single random draw is noisy: with 60 respondents a share moves by about 6 points, so one run can show the opposite of the point being made. Show the draw and, as a tick, the average over a few hundred draws; colour by the average (the method's bias), not by the single draw. Seed the random generator so the talk is reproducible, and label invented rates "simulation illustrative".
- **Never freeze the page.** Heavy work (hundreds of draws) runs a few iterations per animation frame, not in the click handler. Avoid copying arrays inside inner loops. Measure: the click must return at once and no frame should exceed about 100 ms.


## 4e. Choosing the tool for a moving figure

Pick by what the audience must do with the figure, not by habit.

| The figure… | Use | Why |
|---|---|---|
| tells a fixed story the speaker narrates (a derivation, a geometric construction, an algorithm step by step) | **Manim** clip | frame-perfect motion, typeset maths, plays the same every time |
| lets the audience change a parameter or drag points in 2D (a few thousand marks or fewer) | **plain `<canvas>`** | no dependency, full control, nothing to load |
| is a quick 2D sketch or generative drawing that would take long to write by hand (particles, flows, noise, physics toys) | **p5.js** | its drawing and math helpers save time |
| is truly 3D and must be rotated or explored (surfaces, meshes, more than about 5,000 points) | **three.js** | GPU rendering, cameras, orbit controls |
| is a data chart with axes, scales and animated updates | **d3** (scales, axes, transitions) or plain SVG | correct axes and ticks for free |

Rules for any library in a deck:
- **Vendor it, pinned.** Download one exact version into `js/` (never a CDN at talk time: the room's network fails). Licences allow it: p5.js LGPL-2.1, three.js MIT, d3 ISC.
- **One figure per slide, alive only while its slide is.** Start it on `flides:stepenter`, stop it on `flides:stepleave`: p5 `loop()` / `noLoop()`, three.js render on demand (or `renderer.setAnimationLoop(null)` on leave). A deck that animates every hidden figure at once stutters on a laptop.
- **p5.js in instance mode only** (`new p5(sketch, container)`): global mode takes over `setup`, `draw` and `mouseX` for the whole page and collides with the deck's scripts. Use `pixelDensity(2)` for a sharp canvas.
- **three.js: create the renderer once and dispose it if the slide is removed.** Browsers allow only about 16 WebGL contexts per page; one renderer per figure, never one per arrival. Cap the pixel ratio (`renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`), use flat colours from the deck palette (`MeshBasicMaterial`, or a single soft light), and set the background to `--bg` or transparent.
- **Pointer coordinates inside a zoomed slide.** The slide sits in a CSS-scaled 3D transform, so a library's own mouse position can be off by the zoom factor. Always derive pointer positions from `canvas.getBoundingClientRect()` (screen to canvas pixels), for p5 (`mouseX`), three.js raycasting (normalised device coordinates) and plain canvas alike, and test a click on a known point.
- **Keep the deck's look.** Same palette variables, the text font for any label, no default library styling (p5's grey background, three.js's black clear colour).
- **Measure.** Frame times stay under about 16 ms while the figure runs, and the deck's navigation stays smooth around it.

## 5. Verify before handing over

1. Serve the folder with any static server (for example `python -m http.server -d <deck>`) and open it in the browser preview. A `file://` page cannot be inspected. If the environment needs a server entry in a configuration file, adding it is fine; remove it afterwards.
2. Visit every slide by address (`index.html#/slide-id`): check that nothing overflows the box at 1280×720, that reveals and token animations run in order, that maths renders, that images load, that each Manim video plays when its slide or reveal appears, and that the console shows no error.
3. Check the two overviews frame the canvas and that no two slides overlap.
4. **Check at the real screen sizes, not one.** The deck must pass at the presenter's laptop, at 1280×720 (most projectors), at 1920×1080 and at 1024×768. Resize the preview to each size and rerun the check below; a deck that passes at one size proves nothing about the others.
5. **Run the layout check.** Open `index.html?check#/title`. It reveals every step, then outlines in red anything that leaves the 900 × 620 frame, any box whose content overflows it, any text closer than 8 px to the border of a `.note`, positioned blocks that overlap each other (mark a block meant to sit on another with `data-overlap-ok`), every character the font cannot draw, and text whose lines stick out of their own box. It then flies to every slide and checks the frame against the screen: a margin from the window's edges, clear of the bar, and no other slide visible (`window.__screen`). Both `window.__layout.ok` and `window.__screen.ok` must be `true`. It prints a table to the console, and `window.__layout.ok` must be `true`. Fix and rerun until it is. A deck is not delivered with a single red outline.
6. Take a screenshot of each slide at 1280×720 and look at it. The check cannot judge balance, contrast over the artwork, or whether a reveal arrives in a sensible order.
7. **The browser caches scripts and styles.** Changing the page address does not reload `nav.js` or a stylesheet you just edited. After editing one, fetch it with `fetch(url, {cache: 'reload'})` and reload the page, or the test runs the old code.
8. **Long tests run in the background.** A tool call that waits more than about 40 s times out, and a hidden preview pane slows animation frames. Start a walk-through as an async function that writes its results into `window.__something`, then read them in a later call.
9. **Screenshots can lie.** The preview pane sometimes returns a stale image (old slide, missing figure). When a screenshot disagrees with the DOM, take a `zoom` capture of the region or check the element in JavaScript before concluding anything.
10. **Stress-test the navigation.** Run about 60 rapid moves through the Flides API: forwards, backwards and back-and-forth (`flides().next_slide()`, `prev_slide()`, a few hundred ms apart). Then check that there is no console error, the deck ends where expected, no video is left playing, and the memory is stable. Separately, check that a normal arrival loads and plays the slide's clip and that leaving pauses it. Simulated key presses in the preview may not reach the page, so drive `__deckStep` or the API directly.
11. Check fonts and punctuation in the browser: two computed `font-family` values besides MathJax, no Unicode maths outside `\( \)`, and no "—" in the page text.
12. Walk the whole deck with `__deckStep(1)` and check that no text moves between presses: a paragraph's `getBoundingClientRect().top` must be the same before and after.
13. **Interactive figures:** run each one in every mode and read its numbers (expose a small `window.__figure` hook for this). Check that a single run cannot contradict the slide's message (section 4d), and measure frame times while it runs: no frame above about 100 ms.
14. Report: the deck's path, how to open it (open `index.html` or serve the folder), the keys (Right/Left: reveals and slides; Enter: all reveals; Space: animation frame; O or the bar's button: explorable overview, Escape to come back; Backspace: start), and the list of `TODO`s left for the user.

## 6. Iterating

For slide-by-slide feedback after the first version, suggest the `flides-review` skill (it ships in the Flides repository, `.claude/skills/flides-review`). Otherwise, apply edits directly, keeping each slide's id and the canvas layout stable.
