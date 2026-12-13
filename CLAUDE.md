# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A level-based study game for two courses, in one app. Each level makes the student do the math: one instruction at a time, a typed answer (or an answer on the plot), and each correct answer draws its piece of a plot.

- **SYSC 4505** (Automatic Control Systems I), `library/set1/`: one level per SYSC problem of `Finals_Daily_Problems.pdf` (Days 1 to 10). Closed book, no formula sheet: Exam mode rebuilds formulas from tiles. A second problem set is planned; see `TODO.md`.
- **SYSC 4505 assignments**, `library/asg/`: one level per question of Assignments 1 to 5 (the assignment PDFs stay outside the repo, on the owner's machine), with the assignments' own numbers; 19 levels, the four topics the professor named for the final first (lead-lag, PID, block-diagram reduction). The owner's own A5 Q3 and Q4 solutions are the model for the workings (Given / Need / Formulas / Work / Therefore, hand tables, the construction on the plot, every rule named) and their keys; the professor's solutions were not available (2026-12-12), so the other keys are hand-worked and checked by `tests/reference_asg_*.py`.
- **ELEC 4503** (RF Lines and Antennas), `library/elec4503/`: one level per problem of `PRACTICE_PROBLEMS_ELEC_4503_FALL_20263.pdf` (34, in five chapters; chapters 1 to 4 are the same as the earlier `…20262.pdf`, chapter 5 is Friis, radar and ground reflection, with its plots and not-on-sheet formulas in `links.js`), ten of them with a second number set from the ELEC column of the daily problems. A formula sheet is allowed (the final's: `ELEC4503_Final_Fall2026_Cover_and_Formula_Sheet.pdf`, page 2, transcribed in `library/elec4503/sheet.js`; it replaced the midterm sheet on 2026-12-12 and now covers radiation, Friis, radar and FMCW), so the rule there is **pick, don't recall**: Exam mode asks which sheet line a step needs; formulas not on the sheet are tile rebuilds labelled "not on your sheet" (owner's decision, 2026-11-29). The radiation and link helpers in `radiation.js` and `links.js` return sheet references where the sheet has the line.

## GitHub permission

The owner said on 2026-11-26: "I give you permission to manage this GitHub repo and this one only unless explicitly stated otherwise."

- **In scope:** `Colio2026/sysc4505-control-playground` (the `origin` remote of this folder). **But ask before every commit and push** (owner, 2026-12-03: "stop just pushing without consent"): make the change, run the checks, then ask.
- **Out of scope:** every other repository and anything else on the account (including the Capstone repo). Ask first.
- **Keep it private.** The levels are derived from course assignments, and the course outline forbids posting course material on a web site. Do not change the visibility, add collaborators or publish it (Pages, releases) without asking.
- The course PDFs are git-ignored for the same reason. `tools/run_checks.py` fails if one stops being ignored. Never force-add them.

## Commands

```
run.bat                              # play: starts the server, opens http://localhost:4505
python main.py --no-browser          # server only (also --port N, --verbose)

./pipeline.ps1                       # all checks (hygiene, syntax, 63 tests incl. headless Edge), about a minute
./pipeline.ps1 -Fast                 # skip the browser tests, ~4 s
python tools/run_checks.py [--fast]  # the same, without PowerShell

python -m pytest tests/test_answer_key.py -q                      # one file
python -m pytest "tests/test_answer_key.py::test_reference_matches_the_pdf_answer_key[set1/day07]" -q   # one test
python -m pytest tests -m "not browser" -q                        # everything except headless Edge

python tools/selftest.py --answers   # engine self-test of every level; prints the computed answers
python tools/headless.py shot "http://localhost:4505/playground/#/level/set1/day07?auto=all" out.png --size 1400x1500
```

There is no build step, no linter and no Node on this machine. The app is plain ES modules served by Python's standard library; the only way to run JavaScript from the command line is headless Edge through `tools/headless.py`. Screenshots need a server already running on 4505. `?auto=all` (or `auto=3`, plus `&mode=exam`) plays steps with the right answers so a level can be seen finished.

## Architecture

**The server** (`app.py`, `main.py`) is deliberately tiny: it serves only `playground/`, `library/`, `config/` and `tests/`, forces `text/javascript` for `.js` (Windows may map it to `text/plain`, which breaks ES modules), and sends `no-store` so edits show on reload. Port 4505 is fixed because saved progress lives in `localStorage` per origin.

**A level is one module**: `library/<set>/<dir>/level.js`, found through `library/index.json` → `<set>/set.json`. It imports everything from `playground/kit.js` and exports a declarative object: `params` (`pdf` numbers and a `remix(rng)` generator), `solve(p)` (every answer, computed), `key` (the PDF's final answers), `problem`, `steps`, `plots`, `controls`, `remember`. Nothing in a level is a stored answer; fields point at `solve`'s result through `ans: (p, A) => ...`. The field-by-field reference is `docs/AUTHORING.md`.

**Three layers under `playground/`, with a hard rule between them:**

- `core/` is math with no DOM (polynomials and roots, RK4 simulation, Routh, error constants, root-locus rules, Bode and margins; `rf.js` for ELEC: waveguide modes, lines and Γ, standing waves, array factors and `extremaOf`, sphere integrals).
- `engine/` is one play of a level, also with no DOM: `run.js` holds the state machine (answer checking with tolerances, unordered boxes, angle answers modulo 360, mistake detectors, hints, reveal, stars, slider unlocking), `formula.js` the `[[blank]]` formula templates, `parse.js` the typed-answer parser, `progress.js` localStorage.
- `ui/` renders: `level.js` is the level screen and only calls engine functions; `plotinput.js` is everything the pointer does on a canvas plot (hover readout, ruler, placing points, aiming arrows, toggling stretches, sketching, Learn gauges), drawn on a transparent overlay so the plot itself is not redrawn on every move; `builder.js` is the tile widget shared by Exam-mode formulas, tile answers and Drill; `pages.js` is the map, deck, drill and settings.

`engine/` must stay DOM-free because `tests/browser/selftest.js` imports it directly and plays every level through it. Put game rules in `engine/run.js`, never in `ui/level.js`.

**Plots are built by progress.** Each plot's `draw(cv, ctx)` receives `done(stepId)`, `fin` and slider values `v`, and draws only what completed steps have earned. `plots/canvas.js` `frame()` returns the mapping used by the ruler/protractor overlay; `mark()` registers snap points. Equal-scale s-planes grow taller, then narrower and centred, rather than padding the range.

**Second course, sheet-backed formulas.** `engine/library.js` loads a set's `sheet` module (`library/elec4503/sheet.js`) and fills every `formula: { sheet: 'tl.gamma', near: [...] }` from it; `ui/sheetpick.js` is the Exam-mode picker and the sheet panel. Sets may have `course`, `blurb`, `chapters` and per-level `label` ("Problem 2.3" instead of "Day N"). A level may have extra number sets, `params.variants` with `keys` (the "Daily numbers" button). ELEC plots live in `library/elec4503/common.js` and `radiation.js`.

**Modes.** Learn shows formulas, hints, Show me and derivations. Exam is the same level with all of that removed (`pendingFormula` always returns -1: no formula gate), and stars are only awarded there. On plots, Exam gives paper tools only (coordinates, ruler, protractor); Learn adds ∠G/K gauges (`gaugesOpen`) and test-point rays.

**Graphical first** (owner's decision, 2026-11-29). The exam is ruler, protractor and calculator, and the notes work graphically (p.42 test point and protractor, p.59 bisector, p.56 Bode paper). Root-locus and Bode steps are answered on the plot (`Pt`, `Dir`, `Segs`, `Sketch` in `kit.js`; checked in `engine/run.js` `judge`, sketches graded by `engine/sketch.js`), and numbers read off a plot take a `graph` tolerance tier (`GRAPH` in `kit.js`). Hints lead with the construction; algebra is the check. A new root-locus level should end with a freehand sketch.

**Every answer teaches design** (owner's request, 2026-11-29). Each level has an `intro` ("Why this problem": the system, what goes wrong, which tool fixes it) and an `insights` entry for every step ("What this means for the design", using the play's numbers). The self-test enforces both.

## How answers are verified

Three independent sources must agree, and the tests enforce each pair:

1. the PDF answer key, typed into `tests/fixtures/*_answer_key.json` and into each level's `key` (a test fails if the two copies differ);
2. the app's `solve()` on the PDF numbers (checked in the browser self-test);
3. `tests/reference.py` (and `tests/reference_elec.py`, merged into its `REFERENCE`), a numpy/sympy recomputation that deliberately takes a different route (numerical root finding instead of Routh, a simulated step response instead of the overshoot formula, a dense frequency sweep for margins; for ELEC, cutoffs where β vanishes, lines solved in cos/sin form and swept, array factors summed term by term, sphere integrals done exactly by sympy). Extra number sets are keyed as `<set>/<level>@daily`.

`tests/browser/index.html` (engine self-test: schema, key, 200 remixes per level, full plays in both modes, every plot at every stage) and `tests/browser/ui.html` (the real app in an iframe, driven by typing and clicking, plus a check that no formula is wider than a step card) run in headless Edge; `tests/conftest.py` reads their JSON result out of the dumped DOM.

When adding a level: add its key to a fixture, add a function to `REFERENCE` in `tests/reference.py` (ELEC: `tests/reference_elec.py`), and run the pipeline.

## Things that have gone wrong before

- **Backslashes through the Bash tool.** On this machine the Bash tool collapses `\\` to `\` even inside a quoted heredoc. Level files are full of TeX and the UI has regexes. Edit such files with the Edit or Write tools, not with Python-in-a-heredoc. One bad regex in `ui/level.js` stopped the whole app from parsing; `index.html` now shows an error instead of sitting on "Loading…", and the UI test catches it, so run the pipeline after touching `playground/ui/`.
- **Leaking answers.** A slider, a `readout` line or a plot must never show a number the player has not found yet. Unlock sliders with `after: '<stepId>'` and guard readout lines with `done(...)` or `fin`.
- **Long formulas.** Anything wider than about 385 px overflows the step card and hides blanks in Exam mode. Break it with `\begin{gathered} ... \\ ... \end{gathered}`; the UI test measures every formula.
- **Interchangeable blanks.** Formula checking is per blank, so `[[a]]+[[b]]` would mark a swapped answer wrong. Merge into one blank or blank only one. A distractor may not equal a blank.
- **A bare `<` in TeX.** `v_g<c` inside HTML opens a tag and swallows the rest of the text (this broke a SYSC working too). Write `\lt`; the self-test fails a `<` followed by a letter. Likewise `\pi` in a non-raw template string renders as "pi": TeX goes in ``r`...` `` strings.
- **Graph tiers on computed answers.** A 2° `graph` tier on an angle whose answer is 0 accepts the self-test's wrong answer (1). Only values read off a plot get `graph`.
- **`localhost` on Windows from Python.** `urllib` tries IPv6 first and stalls two seconds per request against the IPv4-only server. Tests use `127.0.0.1`.

## Conventions

- ELEC 4503: the sheet's constants, c = 3e8 and η₀ = 120π (the practice set's printed answers used c = 2.998e8, under 0.2% away). If the sheet changes, change `sheet.js` (levels refer to line ids), and turn any tile formula that the new sheet prints into a sheet reference.
- Match Prof. Schwartz's course notes (`coursenotesforvideo.pdf`, local only): his Routh layout with `a_0 s^n`, his error-constant table, his numbered root-locus and frequency-design steps. Where the notes and the problem set differ (5% and 2% settling time), ask for the problem set's version and add a `mistakes` entry for the other.
- The exam allows ruler, protractor and a non-programmable calculator. Graphical steps take measuring tolerances (`tol: { abs: 1 }` for angles, `rel: 0.025` for lengths) and angle boxes use `mod: 360`.
- One step is one action, titled with the problem's part letter. Hints give the set-up, never the number.
- **A step's `do` text is the question, not the solution** (owner, 2026-12-03). The player does the work: never put the method, the computed numbers, or "click here" instructions in it. Help lives in Learn mode's formula card, hints and "Where this comes from"; the theory in `insights`. A rewrite of every `do` into recipes ("like a monkey") was rejected and reverted. Short mechanical explanations are for chat answers, not for steps.
- **Every `working` is `W({ given, need, formulas, work, therefore })`** from `kit.js` (owner, 2026-12-05): Given, Need, Formulas used, Work with every value substituted and the intermediate numbers shown, and a Therefore sentence that answers the step's question. `?open=all` opens every finished step for screenshots.
- **Exam mode is the same level with no help**: same titles and questions, no formulas, no Hint, no Show me, no derivation, no chart key, no gauges.
- Level `id`s are used in URLs and saved progress: do not rename one that has been played.
- `SYSC 4505 A4 Control Playground (1).html` is the original single-file prototype, kept as a style reference. The helpers in `core/` and `plots/` were ported from it; it is not part of the app.
