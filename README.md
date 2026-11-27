# SYSC 4505 Control Playground

A level-based study game for SYSC 4505 (Automatic Control Systems I). The final is closed book with no formula sheet, so the app makes you do the work: it gives one instruction at a time, you do the math on paper and type the value, and each correct value draws its piece of the plot (the root locus, the Bode plot, the step response). Stars are earned in Exam mode, where the formulas are hidden and you rebuild them from memory.

Problem set 1 is in: ten levels, one per SYSC 4505 problem of `Finals_Daily_Problems.pdf` (Days 1 to 10).

## Play

Double-click **`run.bat`** (or run `python main.py`). It starts a small server on this machine and opens `http://localhost:4505`. Leave the window open while you play. Needs Python 3.11 or newer and nothing else; it works offline.

- **Levels** unlock in order. To jump ahead: Settings → Unlock all levels.
- **Learn mode** shows each formula and where it comes from. **Exam mode** hides them: you rebuild each formula from tiles before the answer boxes unlock, and the titles of later steps are hidden so you have to recall the procedure too.
- **PDF numbers / New numbers**: each level opens with the PDF's numbers so you can check your paper work. New numbers re-rolls the same problem type as often as you like.
- **Stuck**: wrong answers get a specific message where one is known (sign, radians, the 5% rule instead of 2%...). Hints are free. *Show me* fills the step and its working but caps the level at 1 star.
- **Sliders** under the plots unlock as you solve the steps that explain them.
- **Formula deck** collects every formula you have met. **Drill** makes you rebuild them, weakest first.

More in [docs/TUTORIAL.md](docs/TUTORIAL.md).

## The ten levels

| Day | Level | What your answers draw |
|---|---|---|
| 1 | Block diagram reduction | The diagram collapses loop by loop; poles and step response appear |
| 2 | Simulation diagram → state model → H(s) | y(t) built one partial-fraction term at a time |
| 3 | Second-order response, sinusoidal steady state | Mp, tp, ts and the envelope on the step response; the output sine over the input |
| 4 | DC motor with a gear train | Equations assembled from tiles; then the motor spins up, and speed against gear ratio |
| 5 | Steady-state error | The error for step, ramp and parabola; a feedforward gain that removes the ramp error |
| 6 | Routh stability | Poles sweeping with K and crossing the jω axis at your ω |
| 7 | Root locus sketch | Real-axis segment, asymptotes, breakaway, departure arrows, jω crossing; then the true locus over your sketch |
| 8 | Root locus gain for a given ζ | A test point on the ζ line with live angles; K from ruler distances |
| 9 | Lead compensator (root locus) | Angle deficiency, the lead pole, the compensated locus through the target |
| 10 | Bode margins and lag compensator | Your straight-line Bode plot, the margins, the lag's effect on both plots |

## Directory layout

```
main.py, app.py        entry point (arguments) and the local server; opens the browser
run.bat                double-click to play
setup.ps1              one-time developer setup (.venv with the test tools); not needed to play
pipeline.ps1           local checks: step 0 = tools/run_checks.py
config/default.json    port, answer tolerances, star rules
library/               THE LEVELS: one folder per problem set, one folder per level
  index.json             the list of sets
  set1/set.json          level order, titles, "Builds on"
  set1/day05_.../level.js  one level = one module (numbers, steps, formulas, hints, plots)
playground/            the web app (plain JavaScript modules, no build step)
  core/                  math, no DOM: complex, poly (roots), sim, control (Routh, error constants, residues),
                         rootlocus, freq (Bode, margins)
  engine/                a run of a level: answer checking, hints, reveal, stars, formula blanks, progress, library
  ui/                    level map, level screen, formula builder, deck, drill, settings
  plots/                 canvas plots (with the ruler/protractor overlay) and SVG block diagrams
  kit.js                 the one import a level file needs
  vendor/                MathJax
tests/                 pytest, plus the two browser test pages (tests/browser/)
tools/                 run_checks.py, selftest.py, headless.py (drives Edge headless)
docs/                  TUTORIAL.md (how to play), AUTHORING.md (how to add a level or a problem set)
```

The course PDFs and the original single-file playground stay in this folder but are not part of the app. The PDFs are git-ignored: course material may not be redistributed.

## How the answers are trusted

Nothing in a level is a hard-coded answer: every value comes from `solve(p)` in the level file, which uses `playground/core`. Three things must agree before the checks pass:

1. **The PDF's answer key**, typed into `tests/fixtures/set1_answer_key.json` (and into each level's `key`; a test fails if the two copies differ).
2. **The app**, computing each answer from the PDF's numbers.
3. **An independent recomputation** in `tests/reference.py` with numpy and sympy, deliberately by a different route (root finding instead of Routh, a simulated step response instead of the overshoot formula, a dense frequency sweep for the margins).

On top of that, in headless Edge:

- every level is played through the real engine in Learn and Exam mode (a wrong answer must not advance, a clean Exam run gives 3 stars, a reveal caps it at 1);
- 200 remixes per level must be well-posed, with every text and plot rendering;
- the real app is driven by typing and clicking: Check, Enter, hints, Show me, formula tiles, sliders, the ruler, saved progress.

```
./pipeline.ps1          # everything, about a minute
./pipeline.ps1 -Fast    # skip the browser tests (a few seconds)
python tools/selftest.py --answers   # just the engine self-test, with the computed answers
```

## Adding problem set 2

Drop a folder into `library/`, list it in `library/index.json`, and write one `level.js` per problem. The engine, screens, deck and tests pick it up. The full guide, with an annotated level, is [docs/AUTHORING.md](docs/AUTHORING.md).
