# Defending a project or a thesis: slides that hold under questions

For a thesis, a PFE, an internship, a research project, a technical review. The audience knows the subject, has often read the report, and is there to test it. A pitch asks for a decision (`persuasion.md`); a defense asks for trust in a piece of work.

**The rule behind all the others: say yourself what could prove you wrong, then show why it does not.** A jury that finds the weakness first doubts everything else. A jury that hears it from you moves on to the work.

**The field comes first.** A jury in law, history, medicine, design or physics does not expect the same path. Use the table below as a list of needs, follow the customs of the discipline and the school's instructions, and leave out what does not apply (`data-without`).

**The method never shows.** No author of advice, no technique is named on a slide or in the notes. Only the scholars the work itself relies on are cited, in the annexes.

## 1. The brief: seven lines, before any slide

In `facts/argument.md`, from the report and the presenter, never from imagination:

1. **The question**, in words anyone would understand, and who cares about the answer.
2. **What was missing** before this work, in one sentence. Not a list of authors.
3. **What is new here:** the approach, the data, the case, the result. One is enough.
4. **The one idea** to remember if everything else is forgotten.
5. **The other explanation** a tough reader would give for the same results, and what rules it out.
6. **What the work cannot say.**
7. **The contributions**, three at most, each beginning with a verb of action: measured, built, showed, compared.

## 2. The first five minutes

Within five minutes the room must know two things: a question somebody cares about, with something new in the way of approaching it; and that something was really done. So:

- slide 1, the title; slide 2, the question or the fact that raises it; then what was missing; then **"here is what I did", with one result, already**;
- the plan comes after that, if at all. An outline shown first says nothing to people who do not know the question yet;
- thanks and the list of partners go at the start or in the notes, never at the end.

`check.html` measures it from the notes (section 6).

## 3. The path

| Job (`data-job`) | What the slide must achieve | Good visual |
|---|---|---|
| `question` | the room wants the answer | one real case, one place, one contradiction in the data |
| `gap` | the work has its place: what was known, what was not | what exists on one side, the empty spot in the middle |
| `done` | the work exists: what was done, one result | the field, the sample, the prototype, the key number |
| `idea` | the central idea, understood without its name | the drawing that behaves like it (section 4) |
| `how` | each choice of method, with the risk it answers | the chain, the simulation, a derivation in steps |
| `result` | one finding, its size, its uncertainty | one graph with everything on it, the cases that do not fit included |
| `doubt` | another cause was possible; here is the test that separates them | the two predictions, then the data |
| `limit` | what cannot be concluded | the border drawn on the same figure as the result |
| `contribution` | what remains when the talk is over | the last slide: two or three short lines |

**The number of slides follows the degree.** About one a minute: 10 to 15 for a PFE of 15 minutes, 35 to 45 for a doctorate, whose jury expects literature, method, results by chapter, discussion. A short doctorate deck looks like missing work.

**The last slide is the contributions.** It stays on screen during the questions, sometimes for twenty minutes: let it work. No "thank you", no "questions?", no "conclusion": a conclusion says what is true, a contribution says what the presenter did.

**Situate, then stop.** A slide of references is read by nobody. Name a precursor at the moment their result is used, fairly: "their work establishes this; I extend it to that case". Know all the others, and keep them in the annexes.

## 4. Making it understood

- **The name test.** Explain the concept on the slide and in the notes without its technical word. If it cannot be done, only the word has been learnt, and the jury will find out. The word comes right after, exactly.
- **The example before the general case, and if time is short, the example instead of it.** One concrete case followed from the first slide to the last (one family, one valley, one machine, one line of data) carries a method better than its diagram.
- **A small experiment in front of them**, when the subject allows one. The strongest proof is the one that happens in the room: a simple act, a prediction, a result nobody can argue with. On a slide: a live figure or a drawn scene. State the prediction, wait, let it run on the real rule or the real data. One per defense at most. In a subject without experiments, its place is taken by the document itself: the sentence, the archive, the interview, read closely.
- **The near miss.** To show what matters, put side by side the case that works and the one that almost works. One difference between them, the one that counts.
- **One idea that sticks out.** Too many good ideas and nobody knows what the work is about. Give the central one a drawing, a short phrase, and keep both the same all along.
- **The question that waits.** After a real question, leave up to seven seconds. Mark it in the notes: `(attendre)`. Neither obvious nor impossible.
- **No bullet points revealed one by one.** A step appears because something happens in the reasoning, not to keep the room from reading ahead.

## 5. Honest, and seen to be honest

- **Every main result gets its doubt.** Which other cause would give the same picture? What was done to exclude it? If nothing was done, it is a limit, and it is said.
- **Show what does not fit:** the exceptions, the missing answers, the attempt that failed. On the same graph, not in an annex.
- **It must explain something it was not built from.** A model that fits the data that inspired it proves little. Show the other thing it gets right, or say that this check remains to be done.
- **The size of the effect and its uncertainty, in words.** "Three points more, give or take two", not "significant".
- **No excuses.** Never "I did not have time". Say what is known, what is not, and what would settle it.
- **A graph holds the whole case:** cause on one axis, effect on the other, all the observations, the units. If the reader must combine three slides to see the link, the link is not shown.

## 6. Check and rehearse

`<div id="flides" data-goal="defend">`, `data-job` on each main slide (table above; `title` and `other` also exist), and `data-yes` for what the jury accepts after it. `check.html` then reports: the question and what was done after more than five minutes of speech, no gap, no doubt, no limit, a last slide that is not the contributions, a title that is only a label. It prints the reasoning in order.

- **The questions, before the jury asks them.** Write the twelve hardest: four on the method, three on the literature, three on the results, two on "so what?". The presenter prepares the answers apart, never in the deck. In the deck: an annex when a figure is needed (a full table, a graph, an extract, under a neutral title, with no question and no written answer), and in `.ask` only page numbers and figures.
- **Only what is in the report.** The jury judges the text it has read: a computation added for the slides opens a question on work it never saw. Put it in the report or leave it out.
- **What a jury expects to recognise:** the hypotheses under their own numbers (H1, H2…), the name and scale of every measure, the authors on the literature slides, the contributions named theoretical, methodological, practical; each choice of method justified against the nearest alternative.
- **Rehearse in front of someone who does not know the work.** Those who know it hear things that are not on the slides, the supervisor first of all.
- **The bridge for any question:** repeat it in one's own words, answer, then show the slide. "I do not know; this is how I would find out" is a good answer, once.

## 7. The manner

- **Slides, not the report.** The jury has read it or can: show the path, the choices and the results, not its chapters.
- **The presenter was there; the report is a summary.** For each step of the method, ask what it was really for. When the presenter's reason and the report's differ, follow the presenter and tell them where the report says otherwise.
- **Only what the presenter can say and defend.** No question numbers, codes or details they would not remember under questions. Acronyms spelled out at first use; every technical word defined on its slide.
- **One diagram, one point.** Only the boxes its point needs. Several reasons: several small cards, one concrete sentence each.
- **Words before symbols** for a general jury; notation only where it is expected.
- **For an internship**, when the school gives no plan: the host and the mission (one slide), what was observed and why, the method with the risk each choice answers, what can and cannot be concluded, what was learnt, the contributions. Thanks are said.
- **Plain look:** white, near-black text, one quiet colour, no dark slide, no effect. A photo or a quotation stays still.


## 8. Where this comes from, and how sure it is

For the maintainers only. Read December 2026; nothing here goes on a slide.

- **Feynman**, *Cargo Cult Science* (Caltech, 1974), read in full text: report everything that might make the experiment invalid, the other causes and how they were eliminated; a theory must make something else come out right beyond what suggested it; publish both kinds of result. *What Is Science?* (1966), read: rephrase without the new word, or only a definition was learnt. The O-ring in ice water during the Challenger inquiry (1986), from secondary accounts.
- **Patrick Winston**, *How to Speak* (MIT, 2018), transcript read: a vision and something done, within five minutes; contributions on the last slide; partners at the start; oral exams failed mostly for not situating the work and not practising; practise with people who do not know it; the idea that sticks out; near miss; seven seconds. The five minutes come from a conversation with two colleagues about faculty hiring, not from a study, and not about a thesis.
- **Simon Peyton Jones**, *How to give a great research talk*, slides read: one key idea; examples are the main weapon; when short of time omit the general case, not the example; no outline first; no related-work slide but know it and praise it; technical detail in backups. Written for conference talks: a doctoral jury does expect the literature, hence the `gap` slides.
- **Tufte** on Challenger: cause and effect must be seen on one display. The engineers concerned dispute his account of their charts (Robison, Boisjoly, Hoeker and Young, 2002). The rule is kept, the story is not told.
- **Amount of text, pictures, what juries judge**: the studies are in `content.md`, section 6.

Apart from the studies listed in `content.md`, this is the advice of people who were very good at it, not measurement. When the institution or the supervisor asks for something else (a plan slide, a thank-you slide), they are right.
