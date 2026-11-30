# Finals Playground: SYSC 4505 and ELEC 4503

A level-based study game for two courses. It gives one instruction at a time, you do the math on paper and type the value (or answer on the plot), and each correct value draws its piece of the plot. Stars are earned in Exam mode.

- **SYSC 4505** (Automatic Control Systems I): ten levels, one per SYSC 4505 problem of `Finals_Daily_Problems.pdf` (Days 1 to 10). The final is closed book with no formula sheet, so Exam mode makes you rebuild every formula from memory.
- **ELEC 4503** (RF Lines and Antennas): 23 levels, one per problem of the practice set, in four chapters (waveguides, transmission lines, arrays, radiation). A formula sheet is allowed, so the sheet is built in, and Exam mode makes you pick the right line of it instead. Ten levels also have the numbers of the matching ELEC 4503 daily problem (Days 1 to 10).

## Play

Double-click **`run.bat`** (or run `python main.py`). It starts a small server on this machine and opens `http://localhost:4505`. Leave the window open while you play. Needs Python 3.11 or newer and nothing else; it works offline.

- **Levels** unlock in order. To jump ahead: Settings → Unlock all levels.
- **Learn mode** shows each formula and where it comes from. **Exam mode** hides them: you rebuild each formula from tiles before the answer boxes unlock, and the titles of later steps are hidden so you have to recall the procedure too.
- **Graphical, like the exam.** Root-locus and Bode steps are answered on the plot: place a point, aim an arrow, toggle real-axis stretches, sketch the locus freehand. Every plot has a hover readout (s, |s|, angle and ζ; or ω and dB), graph paper, and a ruler/protractor. Readings inside graph-paper precision are accepted. Learn mode adds live ∠G and K under the cursor once you have learned them; Exam mode gives paper tools only.
- **PDF numbers / New numbers**: each level opens with the PDF's numbers so you can check your paper work. New numbers re-rolls the same problem type as often as you like. ELEC levels that match a daily problem also have **Daily numbers**.
- **Formula sheet** (ELEC 4503): a button on every level opens the course sheet beside the steps. In Learn mode the lines the current step needs are highlighted; in Exam mode you pick the right line from three or four look-alikes before the boxes unlock. Formulas that are not on the sheet (radiated power, directivity...) are marked "not on your sheet" and are rebuilt from tiles.
- **Stuck**: wrong answers get a specific message where one is known (sign, radians, the 5% rule instead of 2%...). Hints are free. *Show me* fills the step and its working but caps the level at 1 star.
- **Sliders** under the plots unlock as you solve the steps that explain them.
- **Formula deck** collects every formula you have met. **Drill** makes you rebuild them, weakest first.

More in [docs/TUTORIAL.md](docs/TUTORIAL.md).

## The ten levels

| Day | Level | What your answers draw |
|---|---|---|
| 1 | Block diagram reduction | The diagram collapses loop by loop; poles and step response appear |
| 2 | Simulation diagram → state model → H(s) | y(t) built one partial-fraction term at a time |
| 3 | Second-order response, sinusoidal steady state | You click the poles where the ζ line meets the ωn circle; Mp, tp, ts and the envelope on the step response; the output sine over the input |
| 4 | DC motor with a gear train | Equations assembled from tiles; then the motor spins up, and speed against gear ratio |
| 5 | Steady-state error | The error for step, ramp and parabola; a feedforward gain that removes the ramp error |
| 6 | Routh stability | Poles sweeping with K and crossing the jω axis at your ω |
| 7 | Root locus sketch | You toggle the real-axis stretches, click the breakaway, aim the departure arrow, then sketch the whole locus freehand; the true locus is laid over your sketch |
| 8 | Root locus gain for a given ζ | You sketch the locus, slide a test point along the ζ line until the angles add to 180° (notes p.42), and read K off the ruler |
| 9 | Lead compensator (root locus) | Angle deficiency, the lead pole placed with a protractor at s₁ (or zero and pole by Prof.'s bisector method), then a sketch of the compensated locus through the target |
| 10 | Bode margins and lag compensator | Your straight-line Bode plot, then ωgc, the phase at ωgc, ωpc, the GM and the lag's β read off semilog paper |

## The ELEC 4503 levels

| Chapter | Levels | What your answers draw |
|---|---|---|
| 1 · Waveguides | 1.2 modes, 1.1 design, 1.3 parameters, 1.4 attenuator, 1.5 dielectric-filled | The mode chart, the single-mode band, the dispersion curve with vp and vg, the decaying field in a cut-off section |
| 2 · Transmission lines | 2.1 Γ and VSWR, 2.2 resistive loads, 2.3 standing waves, 2.4 antenna impedance, 2.5 rotation, 2.6 slotted waveguide | Loads on a Smith chart (hover reads Γ, z, Z, VSWR; points slide on their VSWR circle), rotations toward the generator, the standing wave with its extremes |
| 3 · Antenna arrays | 3.1 two-element AF, 3.2 group patterns, 3.3 uniform array, 3.4 binomial array | The polar pattern with nulls and beams, and \|AF\| against ψ with the visible window shaded |
| 4 · Radiation | 4.1, 4.7, 4.6, 4.2, 4.8, 4.5, 4.4, 4.3 | The pattern, and the integrand U sin θ whose shaded area is the radiated power |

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
  elec4503/sheet.js      the ELEC 4503 formula sheet, line by line (steps point at its ids)
  elec4503/common.js     ELEC plots: mode chart, Smith chart, standing wave, polar pattern, |AF| against ψ
  elec4503/radiation.js  the radiation formulas that are not on the sheet, and the area and azimuth plots
playground/            the web app (plain JavaScript modules, no build step)
  core/                  math, no DOM: complex, poly (roots), sim, control (Routh, error constants, residues),
                         rootlocus, freq (Bode, margins), rf (waveguides, lines, arrays, sphere integrals)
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

1. **The PDF's answer key**, typed into `tests/fixtures/set1_answer_key.json` and `elec4503_answer_key.json` (and into each level's `key` and `keys`; a test fails if the copies differ).
2. **The app**, computing each answer from the PDF's numbers.
3. **An independent recomputation** in `tests/reference.py` and `tests/reference_elec.py` with numpy and sympy, deliberately by a different route (root finding instead of Routh, a simulated step response instead of the overshoot formula, a dense frequency sweep for the margins; for ELEC, cutoffs found where β vanishes, lines solved in their cos/sin form and swept, array factors summed term by term, radiation integrals done exactly by sympy).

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
