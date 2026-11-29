# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A level-based study game for SYSC 4505 (Automatic Control Systems I). The final exam is closed book with no formula sheet, so each level makes the student do the math: one instruction at a time, a typed answer, and each correct answer draws its piece of a plot. One level per problem of the owner's problem set (`Finals_Daily_Problems.pdf`, Days 1 to 10 so far). A second problem set is planned; see `docs/AUTHORING.md` and `TODO.md`.

## GitHub permission

The owner said on 2026-11-26: "I give you permission to manage this GitHub repo and this one only unless explicitly stated otherwise."

- **In scope:** `Colio2026/sysc4505-control-playground` (the `origin` remote of this folder). Committing, pushing, branches, pull requests, issues and repository settings here do not need a fresh go-ahead each time.
- **Out of scope:** every other repository and anything else on the account (including the Capstone repo). Ask first.
- **Keep it private.** The levels are derived from course assignments, and the course outline forbids posting course material on a web site. Do not change the visibility, add collaborators or publish it (Pages, releases) without asking.
- The course PDFs are git-ignored for the same reason. `tools/run_checks.py` fails if one stops being ignored. Never force-add them.

## Commands

```
run.bat                              # play: starts the server, opens http://localhost:4505
python main.py --no-browser          # server only (also --port N, --verbose)

./pipeline.ps1                       # all checks (hygiene, syntax, 28 tests incl. headless Edge), ~15 s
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

- `core/` is math with no DOM (polynomials and roots, RK4 simulation, Routh, error constants, root-locus rules, Bode and margins).
- `engine/` is one play of a level, also with no DOM: `run.js` holds the state machine (answer checking with tolerances, unordered boxes, angle answers modulo 360, mistake detectors, hints, reveal, stars, slider unlocking), `formula.js` the `[[blank]]` formula templates, `parse.js` the typed-answer parser, `progress.js` localStorage.
- `ui/` renders: `level.js` is the level screen and only calls engine functions; `plotinput.js` is everything the pointer does on a canvas plot (hover readout, ruler, placing points, aiming arrows, toggling stretches, sketching, Learn gauges), drawn on a transparent overlay so the plot itself is not redrawn on every move; `builder.js` is the tile widget shared by Exam-mode formulas, tile answers and Drill; `pages.js` is the map, deck, drill and settings.

`engine/` must stay DOM-free because `tests/browser/selftest.js` imports it directly and plays every level through it. Put game rules in `engine/run.js`, never in `ui/level.js`.

**Plots are built by progress.** Each plot's `draw(cv, ctx)` receives `done(stepId)`, `fin` and slider values `v`, and draws only what completed steps have earned. `plots/canvas.js` `frame()` returns the mapping used by the ruler/protractor overlay; `mark()` registers snap points. Equal-scale s-planes grow taller, then narrower and centred, rather than padding the range.

**Modes.** Learn shows formulas and later step titles. Exam hides both: each step's formulas must be rebuilt from tiles (`pendingFormula`) before its boxes unlock, and stars are only awarded there. On plots, Exam gives paper tools only (coordinates, ruler, protractor); Learn adds ∠G/K gauges (`gaugesOpen`) and test-point rays.

**Graphical first** (owner's decision, 2026-11-29). The exam is ruler, protractor and calculator, and the notes work graphically (p.42 test point and protractor, p.59 bisector, p.56 Bode paper). Root-locus and Bode steps are answered on the plot (`Pt`, `Dir`, `Segs`, `Sketch` in `kit.js`; checked in `engine/run.js` `judge`, sketches graded by `engine/sketch.js`), and numbers read off a plot take a `graph` tolerance tier (`GRAPH` in `kit.js`). Hints lead with the construction; algebra is the check. A new root-locus level should end with a freehand sketch.

**Every answer teaches design** (owner's request, 2026-11-29). Each level has an `intro` ("Why this problem": the system, what goes wrong, which tool fixes it) and an `insights` entry for every step ("What this means for the design", using the play's numbers). The self-test enforces both.

## How answers are verified

Three independent sources must agree, and the tests enforce each pair:

1. the PDF answer key, typed into `tests/fixtures/*_answer_key.json` and into each level's `key` (a test fails if the two copies differ);
2. the app's `solve()` on the PDF numbers (checked in the browser self-test);
3. `tests/reference.py`, a numpy/sympy recomputation that deliberately takes a different route (numerical root finding instead of Routh, a simulated step response instead of the overshoot formula, a dense frequency sweep for margins).

`tests/browser/index.html` (engine self-test: schema, key, 200 remixes per level, full plays in both modes, every plot at every stage) and `tests/browser/ui.html` (the real app in an iframe, driven by typing and clicking, plus a check that no formula is wider than a step card) run in headless Edge; `tests/conftest.py` reads their JSON result out of the dumped DOM.

When adding a level: add its key to a fixture, add a function to `REFERENCE` in `tests/reference.py`, and run the pipeline.

## Things that have gone wrong before

- **Backslashes through the Bash tool.** On this machine the Bash tool collapses `\\` to `\` even inside a quoted heredoc. Level files are full of TeX and the UI has regexes. Edit such files with the Edit or Write tools, not with Python-in-a-heredoc. One bad regex in `ui/level.js` stopped the whole app from parsing; `index.html` now shows an error instead of sitting on "Loading…", and the UI test catches it, so run the pipeline after touching `playground/ui/`.
- **Leaking answers.** A slider, a `readout` line or a plot must never show a number the player has not found yet. Unlock sliders with `after: '<stepId>'` and guard readout lines with `done(...)` or `fin`.
- **Long formulas.** Anything wider than about 385 px overflows the step card and hides blanks in Exam mode. Break it with `\begin{gathered} ... \\ ... \end{gathered}`; the UI test measures every formula.
- **Interchangeable blanks.** Formula checking is per blank, so `[[a]]+[[b]]` would mark a swapped answer wrong. Merge into one blank or blank only one. A distractor may not equal a blank.
- **`localhost` on Windows from Python.** `urllib` tries IPv6 first and stalls two seconds per request against the IPv4-only server. Tests use `127.0.0.1`.

## Conventions

- Match Prof. Schwartz's course notes (`coursenotesforvideo.pdf`, local only): his Routh layout with `a_0 s^n`, his error-constant table, his numbered root-locus and frequency-design steps. Where the notes and the problem set differ (5% and 2% settling time), ask for the problem set's version and add a `mistakes` entry for the other.
- The exam allows ruler, protractor and a non-programmable calculator. Graphical steps take measuring tolerances (`tol: { abs: 1 }` for angles, `rel: 0.025` for lengths) and angle boxes use `mod: 360`.
- One step is one action, titled with the problem's part letter. Hints give the set-up, never the number.
- Level `id`s are used in URLs and saved progress: do not rename one that has been played.
- `SYSC 4505 A4 Control Playground (1).html` is the original single-file prototype, kept as a style reference. The helpers in `core/` and `plots/` were ported from it; it is not part of the app.
