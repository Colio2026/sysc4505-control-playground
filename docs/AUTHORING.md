# Adding a level or a problem set

A level is one JavaScript module. The engine, the screens, the formula deck and the tests find it through two small JSON files. No build step: save, reload the browser.

## 1. Add a problem set

1. Create `library/set2/`.
2. Add `"set2"` to `library/index.json`: `{ "sets": ["set1", "set2"] }`.
3. Write `library/set2/set.json`:

```json
{
  "id": "set2",
  "title": "Problem set 2: Days 11 to 20",
  "levels": [
    { "id": "day11", "dir": "day11_lead_bode", "day": 11, "title": "Lead compensator (Bode)", "builds": "Day 10 (margins)" }
  ]
}
```

`id` is used in URLs and saved progress, so never rename one after you have played it. `dir` is the folder holding `level.js`. Levels unlock in the order listed.

## 2. Write the level

`library/set2/day11_lead_bode/level.js` exports one object. Start by copying the level closest to yours:

| For a problem about | Copy |
|---|---|
| limits, error constants, final value | `set1/day05_steady_state_error` |
| Routh, stability ranges, a K slider on the s-plane | `set1/day06_routh` |
| sketching on the s-plane, the ruler | `set1/day07_root_locus_sketch`, `day08_root_locus_gain` |
| compensator design by root locus | `set1/day09_lead_compensator` |
| Bode plots, margins | `set1/day10_bode_lag` |
| symbolic answers built from tiles | `set1/day04_dc_motor` |
| matrices, partial fractions | `set1/day02_state_model` |
| block diagrams that change as you go | `set1/day01_block_diagram` |
| sheet-backed formulas, a mode chart, a second number set | `elec4503/p1_2_modes` |
| a Smith chart with points on a VSWR circle, a standing wave | `elec4503/p2_3_standing`, `p2_5_rotation` |
| a polar pattern, nulls and maxima, steps that depend on the numbers | `elec4503/p3_1_two_element` |
| integrals over the sphere, formulas that are not on the sheet | `elec4503/p4_7_power`, `p4_8_intensity` |

The shape:

```js
import { F, Grid, Choice, n, nt, dg, pick, frame, line, text, note, mark, css, timePlot /* ... */ } from '../../../playground/kit.js';
const r = String.raw;                       // write TeX with single backslashes: r`\dfrac{a}{b}`

function solve(p) {                         // EVERY answer, computed from the numbers p
  return { Kv: p.K / p.a };
}

export default {
  id: 'day11',                              // must equal the id in set.json
  title: 'Lead compensator (Bode)',
  source: 'Assignment 5, Q4',
  tagline: 'One sentence on the idea of the level.',
  params: {
    pdf: { K: 8, a: 4 },                    // the numbers in the PDF
    remix: rng => {                         // new numbers; return null to ask for another draw
      const p = { K: pick(rng, [4, 8, 12]), a: pick(rng, [2, 4]) };
      return solve(p).Kv > 1 ? p : null;
    },
  },
  key: { Kv: 2 },                           // the PDF's final answers, by the same names solve() uses
  solve,
  problem: (p, A) => dg.loop({ blocks: [{ n: `${p.K}`, d: `s(s+${p.a})` }] }) + r`<p>Find \(K_v\).</p>`,
  steps: [ /* see below */ ],
  plots: [ /* see below */ ],
  controls: [ /* optional sliders */ ],
  readout: ctx => 'text under the sliders',  // optional
  controlsNote: 'What to try with the sliders.',
  remember: [r`One line per thing worth memorising, TeX allowed: \(K_v=\lim sG\).`],
  intro: r`Why this problem exists: what the system is, what goes wrong with it, and which method fixes it.`,
  insights: { Kv: (p, A) => r`What the answer means for the design, with the player's numbers: \(K_v=${n(A.Kv)}\) sets the ramp lag.` },
};
```

`p` is the numbers of this play (PDF or remix). `A` is `solve(p)`. Almost every text field can be a string or a function `(p, A) => string`. Text is HTML; inline TeX goes in `\( \)`, display TeX in `\[ \]`.

### Why this problem, and what each answer means

Every level has an `intro` (shown at the top of the problem card as "Why this problem") and an `insights` map with one entry per step id
(shown under the finished step as "What this means for the design"). The self-test fails a level that is missing either.

- The intro says what the system is, what goes wrong with it (too slow, inaccurate, unstable, off the spec), and which tool fixes it and why that tool.
- An insight turns the number just found into a design fact, with this play's numbers: not "Kp = ∞" but "the step error is zero: position commands are tracked perfectly";
  not "PM = 22.5°" but "far too little: expect heavy overshoot". Say what it costs or what comes next when that is the point.
- Be exact. An insight that sounds right but is not (type 1 does not mean unstable) is worse than none.

### Steps

One step is one action. Split each part of the problem into steps small enough that a wrong answer points at one mistake.

```js
{
  id: 'Kv',                                  // unique in the level; plots and sliders refer to it
  title: '(a) Velocity constant',            // keep the PDF's part letters
  do: r`Multiply \(G(s)\) by \(s\), then let \(s\to0\).`,          // one imperative instruction
  formula: { name: 'Velocity error constant', tex: r`K_v=\lim_{s\to0}[[s]]\,G(s)`, wrong: ['s^2', '1'] },
  derivation: r`<p class="lbl">ramp into the final value theorem</p>\[e_{ss}=\dots\]`,   // "Where this comes from"
  fields: [F('Kv', r`\(K_v\)`, (p, A) => A.Kv, { unit: 's⁻¹' })],
  mistakes: [{ when: (v, p, A) => Math.abs(v.Kv - p.K) < 1e-6, say: 'Put s = 0 into every remaining factor.' }],
  hints: ['A nudge.', p => r`The set-up: \(K_v=${p.K}/${p.a}\).`],  // never the final number
  working: (p, A) => r`\[K_v=\frac{${p.K}}{${p.a}}=${n(A.Kv)}\]`,
  draws: 'The output now follows the ramp.',  // shown when the step completes
  pulse: ['ramp'],                            // which plot cards flash (default: all)
}
```

**Formulas.** Mark each blank with `[[...]]`; `wrong` lists distractor tiles. In Learn mode the formula is shown whole; in Exam mode it must be rebuilt before the answer boxes unlock. `formula` may be an array. Rules the self-test enforces: at least one blank, a `name`, at least one distractor, and no distractor equal to a blank. Avoid two blanks that could be swapped and still be right (`[[a]]+[[b]]`): the check is per blank, so merge them into one blank or blank only one.

**Answer boxes.**

- `F(id, label, ans, opts)`: a number. `opts`: `unit` (a unit containing `°`, `rad`, `%` or `dB` also turns on the matching wrong-unit message), `tol: { rel, abs }` (default 1.5% relative; give `abs` for angles and measured values), `graph: { rel | abs }` (a wider graph-paper tolerance: inside it the answer is accepted and the exact value shown; use the kit's `GRAPH.angle`, `GRAPH.length`, `GRAPH.gain`, `GRAPH.dB` for anything read with a ruler or protractor), `mod: 360` (angles that point the same way count as equal), `short` (label for the one-line summary).
- `Grid(label, cols, cells, opts)`: a row or matrix of boxes. Cells are `F(...)` or `{ given: 'K' }` for a fixed entry. `opts`: `heads` (column headers), `rows` (row labels), `matrix: true` (brackets).
- `Choice(id, label, options, ans)`: a drop-down; `ans` returns the index. Option text is plain (no TeX).
- `unordered: [['p1', 'p2']]` on the step lets those boxes be answered in either order.
- `build: { tex, wrong }` instead of `fields`: the answer itself is assembled from tiles (for symbolic answers). Same `[[...]]` syntax.

**Answers on a plot.** The exam is graphical, so prefer these wherever the course would draw or measure. Each names the canvas plot it is given on (`plot`); the plot shows a toolbar with the answer tool and the ruler.

- `Pt(id, label, plot, ans, opts)`: a point clicked on the plot; `ans` returns `[re, im]` (or `[ω, dB]` on a Bode plot). `opts`:
  - `tol: { r }` in data units, or `{ xrel }` on a log axis; may be a function `(p, A) => ({ r })` to scale with the problem.
  - `compare: 'x' | 'y'`: only that coordinate counts (a frequency read off an axis, a value read off a curve).
  - `constrain: (p, A) => ({ y }) | ({ x }) | ({ line: [[re, im], deg] }) | ({ circle: [[re, im], radius] })`: the click slides along a line: the real axis (`{ y: 0 }`), the 0 dB or −180° line, the vertical at a known ω, the ζ line (`{ line: [[0, 0], 180 - θ] }`), or round a circle (a constant-VSWR circle on the Smith chart: `{ circle: [[0, 0], A.g] }`).
  - `protractor: (p, A) => ({ at, ref })`: draws the angle at `at` between the line to `ref` and the line to the cursor (Day 9: the lead pole from s₁, measured from the line to the zero).
  - `rays: (p, A) => [[re, im], ...]`: Learn mode only, draws the ray and angle from each pole to the point, with their sum (Day 8). Exam mode leaves this to the player's protractor.
- `Dir(id, label, plot, anchor, ans, opts)`: an arrow dragged from `anchor(p, A)`; `ans` in degrees from the +real direction; `tol: { abs }` (default 3°). Departure angles, the bisector.
- `Segs(id, label, plot, cuts, ans)`: real-axis stretches clicked on or off; `cuts(p, A)` are the real poles and zeros in order, `ans(p, A)` one boolean per stretch from −∞ to +∞.
- `Sketch(id, label, plot, ans, view)`: a freehand drawing; `ans(p, A)` returns the true locus (`locusBranches`), `view(p, A)` the window `{ x: [lo, hi], y: [lo, hi] }`, which must be the window the plot draws. `engine/sketch.js` passes it when 75% of what was drawn is near the locus and every visible branch is 60% covered, and otherwise names what is missing. Draw the player's sketch under the true locus at the end with `answer('fieldId')` (Day 7).

**Wrong answers.** `mistakes` is checked in order; the first `when(v, p, A)` that returns true gives its `say` (string or `(v, p, A) => string`). `v` holds the entered values by field id (a point is `[re, im]`). After that the engine tries its own detectors on a single wrong box: sign, reciprocal, degrees/radians, percent, dB, and a sketch's own grade. Write a `mistakes` entry for every error you have actually made on that step; for a point, saying which way to move it is the most useful (Day 8).

**Two methods in one level.** A step with `when: p => ...` only appears when it returns true for this play's numbers; `remix` can then alternate methods (Day 9: `method: 'given' | 'bisector'`). Plots get `skipped(id)` and should not draw the other method's construction.

**Worked examples.** `examples: [{ params, expect, source }]` on the level are checked against `solve` by the self-test: put a worked example from the notes there (Day 9, notes p.60-61).

### Plots

Plots start nearly empty and are built by completed steps.

```js
plots: [{
  id: 'sp', title: 's-plane', h: 380,
  measure: true,                              // adds the ruler/protractor overlay
  legend: [['--a', 'closed-loop poles'], ['--b', 'open-loop poles']],
  draw(cv, { p, A, v, done, fin }) {
    const f = frame(cv, [-8, 2], [-5, 5], { xl: 'σ', equal: true });   // equal: same scale on both axes
    if (!done('poles')) { note(f, 'Find the poles to start.'); return f; }
    mark(f, 0, 0, 'x', css('--b'));           // marks are also snap points for the ruler
    if (done('centroid')) mark(f, A.sigma, 0, 'sq', css('--a'));
    return f;                                 // return the frame so the ruler can map pixels to data
  },
}]
```

`done(id)` says whether a step is complete, `fin` whether the whole level is, `current` is the id of the step being answered, `exam` is true in Exam mode, `answer(fieldId)` returns what the player entered in a finished step, and `v` holds the slider values. A plot with `svg: ctx => string` instead of `draw` shows SVG (see `diagram()` in Day 1) or, with `tex: true`, HTML with TeX (Day 4's model panel).

More plot options:

- `hover: 's' | 'bode-mag' | 'bode-ph' | 'time' | 'gamma' | 'polar' | 'xy'`: what the hover readout under the plot shows (s, |s|, θ and ζ on the s-plane; ω and dB or degrees on a Bode plot; Γ, z = r + jx, Z and VSWR on a Smith chart, with `z0: ctx => ohms` on the plot to show Z; θ from +z and the relative level on a polar pattern). Every canvas plot has a crosshair.
- `loop: ctx => ({ poles, zeros, k })` with `gauges: { after, gainAfter }`: Learn mode adds ∠G and K under the cursor. The angle gauge opens after step `after` (from the start if absent), the gain gauge after `gainAfter`. Keep K closed until the player has found it. Exam mode never shows gauges.
- `snaps: ctx => [[re, im], ...]`: extra points the ruler snaps to (Day 9 snaps to s₁).
- `frame(..., { paper: true })` draws a graph-paper minor grid. It is on by default for `equal` (s-plane) and `logx` (Bode) frames.

Helpers, all from `kit.js`:

- plotting: `frame`, `line`, `mark` (`'x'`, `'o'`, `'dot'`, `'sq'`, `'target'`), `text`, `note`, `band`, `arrow`, `zetaRay`, `wnCircle`, `drawBranches`, `timePlot`
- diagrams: `dg.loop({ pre, blocks, err })` for a unity-feedback loop; `dg.block`, `dg.sumj`, `dg.wire`, `dg.txt` for anything else
- math: `roots`, `pmul`, `padd`, `pderiv`, `polyval`, `sim`, `evalTf`, `errorConstants`, `routh`, `residues`, `secondOrder`, `centroid`, `breakPoints`, `departureAngle`, `angleFrom`, `angleSum`, `gainAt`, `pointOnZetaLine`, `jwCrossing`, `locusBranches`, `freqModel`, `bodeAt`, `margins`, `asympMag`
- text: `n(x)` number for TeX, `nt(x)` number for plain text, `polyTex([1, 3, 12])`
- `memo(key, fn)` to compute a root locus once per set of numbers

Colours are CSS variables that work in light and dark: `--a` blue, `--b` orange, `--c` green, `--d` purple, `--axis`, `--locus`, `--muted`, `--target`, `--warn`, `--bad`.

### Sliders

```js
controls: [
  { id: 'K', label: 'K', min: 0, max: (p, A) => 2 * A.Kmax, step: 0.5, init: (p, A) => A.Kmax / 4, after: 'Kmax' },
],
```

A slider with `after` unlocks when that step is done; without it, when the level is finished. Before it unlocks, plots see its `init` value in `v`.

**Do not leak answers.** A slider, a `readout` line or a plot must not show a number the player has not found yet. Unlock a slider only after the step whose answer it would reveal, and guard readout lines with `done(...)` or `fin` (see Day 6 and Day 8).

## 3. Match the course

- Read the matching pages of `coursenotesforvideo.pdf` first and use Prof. Schwartz's notation and step order (his Routh layout with `a_0 s^n`, his error-constant table, his numbered root-locus and frequency-design steps, θ measured so that sin θ = ζ from the jω axis).
- The exam is ruler, protractor and calculator, and the notes work graphically (p.42: test point, protractor, ruler; p.59: bisector; p.56: reading Bode paper). Lead with the graphical route: answers on the plot, numbers read with the ruler accepted at `GRAPH` precision, hints that describe the construction before the algebra. Keep the algebra as the check, in the derivation or the second hint.
- If the notes and the PDF use different conventions (2% and 5% settling time), ask for the PDF's, say so in the derivation, and add a `mistakes` entry for the other one.

## 4. Test it

1. Type the PDF's final answers into the level's `key` **and** into a fixture `tests/fixtures/set2_answer_key.json`, in the same shape as `set1_answer_key.json`. Every `*_answer_key.json` in that folder is picked up; a test fails if a level's `key` and its fixture differ, or if a level has no fixture.
2. Add a function for the level to `tests/reference.py` (and to its `REFERENCE` table) that recomputes those answers with numpy or sympy **by a different route** than the level's `solve` (find roots numerically instead of using a formula, simulate instead of using a closed form).
3. Run:

```
python tools/selftest.py --answers     # engine self-test: schema, key, 200 remixes, full plays, every plot
./pipeline.ps1                         # everything
```

The self-test fails a level that is missing a hint, a working, a formula name or distractors, whose remix produces a non-number, whose text contains `undefined` or `NaN`, or whose plots throw at any stage. Then play it once by hand in Learn and in Exam mode; a level can pass every check and still read badly.

For screenshots of a finished level without playing it: `http://localhost:4505/playground/#/level/set2/day11?auto=all` (add `&mode=exam`, or `auto=3` for the first three steps, or `&variant=daily` for a second number set).

## 5. A course with a formula sheet (ELEC 4503)

When the exam allows a formula sheet, the skill to train is choosing the right line, not recalling it. `library/elec4503/` is the worked example.

**The set.** `set.json` gains:

```json
{
  "id": "elec4503", "course": "ELEC 4503", "title": "RF Lines and Antennas: practice problems",
  "blurb": "One line under the course heading on the map.",
  "sheet": "sheet.js",
  "chapters": [{ "title": "1 · Waveguides", "levels": ["p1_2", "p1_1"] }],
  "levels": [{ "id": "p1_2", "dir": "p1_2_modes", "label": "1.2", "title": "Modes in an X-band waveguide" }]
}
```

`label` replaces "Day N" on the map and in the level header ("Problem 1.2"). `chapters` puts sub-headings on the map; the unlock order is still the order of `levels`.

**The sheet.** `sheet.js` exports `{ title, sections: [{ title, lines: [{ id, name, tex }] }] }`, transcribed line by line from the real sheet. Levels only refer to line ids, so if the final's sheet differs, only this file changes. Wrap any line wider than a step card in `\begin{gathered} ... \\ ... \end{gathered}`.

**Sheet-backed formulas.** In a step, `formula: { sheet: 'tl.gamma', near: ['tl.gammad', 'tl.vswr', 'tl.zd'] }`. The library fills in its TeX, name and section from the sheet (and throws on an unknown id). Learn mode shows the line with its section and highlights it in the sheet panel; Exam mode shows the line among the `near` look-alikes (three is right) and unlocks the boxes when the right one is picked. A formula that is not on the sheet is written the usual way, with `[[blanks]]`, and is labelled "not on your sheet: know this one" automatically. Put such formulas in a shared module when several levels use them (`radiation.js`), as functions that return a fresh object each time.

**A second number set.** `params.variants: { daily: { label: 'Daily numbers', p: {...} } }` adds a header button; `keys: { daily: {...} }` is its answer key (the fixture holds it as `elec4503/<id>@daily`, and `REFERENCE` needs a function for it too). Parts that only one number set has are steps with `when: p => ...`. The self-test skips texts and insights of skipped steps.

**Steps whose fields depend on the numbers.** Field lists are fixed, and field ids must be unique across the whole level. When one number set has three nulls and another two, write two steps (`nulls`, `nulls3`) with `when: p => solve(p).nulls.length === 3`, and keep `remix` to cases whose counts match one of them (3.1, 3.2).

**Angles that are computed are not graph readings.** Give `graph:` tolerances only to values read off a plot. The self-test's wrong answer for a box whose answer is 0 is 1, which a 2° graph tier would accept.

**ELEC helpers.** `library/elec4503/common.js`: `modeChart`, `zWave`, `smithPlot(cv, { points, circles, arcs })` (arcs sweep clockwise for positive `sweep`, toward the generator), `swPlot(cv, Gamma, { V0, lam, unit: 'cm' | 'mm' | 'λ', marks, note, caption })`, `patternPlot(cv, curves, { rays, axisLabel })`, `psiPlot(cv, fn, [lo, hi])`. `radiation.js`: `areaPlot` (the integrand with the area shaded) and `azimuthPlot` (a pattern against φ). From `kit.js`: `rf` (waveguide cutoffs, `te10`, Γ, VSWR, `zIn`, `extremes`, `zFromSdmin`, `standingWave`, `afMag`, `extremaOf` for nulls and maxima on 0 to 180°, `sphereIntegral`), `polarFrame`, `polarCurve`, `smithFrame`, `gammaCircle`.

**Constants.** The sheet's c = 3 × 10⁸ m/s and η₀ = 120π. The practice set's printed answers used c = 2.998 × 10⁸; the difference is under 0.2%, inside the key tolerance.

**TeX inside HTML.** A `<` followed by a letter (`v_g<c`) opens an HTML tag and swallows the rest of the text. Write `\lt` (and `\gt`); the self-test fails any text with a bare `<` before a letter. A `\pi` in an ordinary (not `r`) template string loses its backslash and renders "0.5pi": use ``r`...` `` for anything with TeX.
