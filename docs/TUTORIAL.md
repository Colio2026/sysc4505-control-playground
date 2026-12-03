# How to play

Start the app with `run.bat`. Keep paper, a calculator, a ruler and a protractor next to you: the exam allows nothing else, so practise that way.

## A level, start to finish

1. **Read the problem** in the top card. It is the same problem as the matching day in `Finals_Daily_Problems.pdf` (SYSC 4505) or the matching problem of the ELEC 4503 practice set.
2. **Do the current step.** One card is open at a time. It says what to do, shows the formula (Learn mode) and has answer boxes.
3. **Answer it and press Check** (or Enter in a box). Boxes accept `0.833`, `-1.5`, `5/6`, `sqrt(15)`, `2*pi`, `1e-3` and `inf`. Three significant figures is enough. Steps marked ✎ are answered on the plot instead (see below).
4. **Watch the plot.** A correct answer draws something: the asymptotes, the ±2% band, the phase margin. The green line under the finished step says what was drawn.
5. **Repeat** until the level is cleared. The finish card lists what to remember and unlocks the remaining sliders.

Finished steps keep their question and your answer. Click one to reopen its formula, derivation and full working. **↺ Redo this step** clears just that step so you can answer it again; when you do, the level carries on from where you were, and your stars do not change.

## When an answer is wrong

- The wrong boxes turn red; the right ones turn green and keep their value.
- If the mistake is a known one, the message names it: wrong sign, reciprocal, radians instead of degrees, the order instead of the type, the 5% settling rule where 2% was asked, the straight-line crossover instead of the true one.
- **Hint** is free in Learn mode and costs a star in Exam mode. Hints go from a nudge to the set-up of the calculation, never the number.
- **Show me** (click twice) fills the step and opens its working. The level then caps at 1 star until you replay it clean.

## Learn mode and Exam mode

| | Learn | Exam |
|---|---|---|
| Formula | shown, with "Where this comes from" | hidden: rebuild it from tiles first |
| Later steps | titles visible | hidden: you must know what comes next |
| Plot help | ∠G and K under the cursor once you have learned them; rays and angles at a test point | coordinates, ruler and protractor only, as on the exam |
| Stars | none (the level is marked cleared) | 3 clean, 2 with hints or more than three wrong tries, 1 if anything was shown |

**Rebuilding a formula:** click tiles to fill the blanks from left to right. When the last blank is filled it is checked; wrong tiles go back to the bank. Undo removes the last tile.

A good routine for each day: do the problem on paper from the PDF, play the level in Learn mode to check every step, then press *Now in Exam mode*, then *New numbers* once or twice.

## The plots

The exam is graphical (ruler and protractor), so the plots are where most of the root-locus and Bode work happens.

- **Hover readout.** Move the mouse over any plot. On the s-plane it reads s = σ + jω, the distance |s| from the origin (ωn), and the angle θ from the negative real axis with its ζ = cos θ (and β = 90° − θ from the jω axis, the way Prof. Schwartz draws it). On a Bode plot it reads ω and dB or degrees. The faint lines are graph paper: 2, 3, ..., 9 in every decade on a log axis.
- **Answering on the plot.** A step marked ✎ waits for the plot. The toolbar above the plot switches to the answer tool:
  - *Place*: click a point; drag it, or nudge it with the arrow keys. Many points slide along a line (the real axis, the ζ line, the 0 dB line), so only the position along it matters.
  - *Aim*: drag an arrow (an angle of departure, the bisector).
  - *Toggle*: click stretches of the real axis on or off.
  - *Draw*: sketch the locus freehand, holding the button down; *Undo stroke* and *Clear* fix mistakes. The grade tells you what is off the locus and which branch is missing, then the true locus is laid over your sketch.
- **Graph-paper precision.** A value read off a plot does not have to be exact. Inside graph-paper precision it is accepted and the step card shows the exact value beside yours.
- **Ruler and protractor.** Pick *📏 Ruler* in the toolbar and drag from one point to another. It snaps to marked poles, zeros and targets, and to the point you have just placed, and shows the length and the angle from the +real direction. Use it as on the exam: angle condition, angle of departure, magnitude condition.
- **Sliders** ("Play with it") appear under the plots when the step that explains them is done. Drag K through the Routh limit, slide the lead zero and re-balance the pole, give the lag too little attenuation. Nothing there is graded.
- The readout under the sliders gives the live numbers.

## ELEC 4503: the formula sheet

ELEC 4503 allows a formula sheet, so its levels train you to use one.

- **📄 Formula sheet** (top right of every ELEC level) opens the course sheet beside the steps, section by section, as on the exam. In Learn mode the lines the current step needs are highlighted.
- In **Exam mode** a step's formula is not shown: you are asked which line of the sheet you need and pick it from three or four look-alikes. A wrong pick counts as a wrong try. Formulas that are not on the sheet (radiated power, directivity, radiation resistance) are marked *not on your sheet* and are rebuilt from tiles, as in SYSC 4505.
- **Practice numbers / Daily numbers / New numbers.** Levels open with the practice set's numbers. Ten of them also have the numbers of the matching ELEC 4503 daily problem, with extra steps where the daily problem asks for more (mismatch loss, pattern multiplication, a Friis link).
- **Smith chart.** Hover reads Γ (magnitude and angle), the normalized impedance z = r + jx, the impedance in ohms and the VSWR. When a step asks for a point on the chart, it slides round its constant-VSWR circle, so only the angle matters. Toward the generator is clockwise; a full turn is half a wavelength.
- **Polar patterns.** Hover reads θ from the +z axis (the array or dipole axis) and the level relative to the maximum. The |AF| against ψ plot shades the part of the curve that is visible for 0° ≤ θ ≤ 180°.
- **Radiation integrals** are drawn as an area: the shaded area under U sin θ (or under the φ factor) is the integral the step asks for.

## Formula deck and Drill

- **Formula deck** lists every formula from the levels you have cleared, with how many times you have rebuilt each from memory. Three or more is marked solid.
- **Drill** serves one formula at a time to rebuild. The ones you have rebuilt least come up most. Five minutes of Drill a day is the cheapest way to replace the formula sheet you will not have in SYSC 4505. For ELEC 4503 formulas on the sheet, Drill shows a step's question and asks which line of the sheet you need.

## Settings

- **Unlock all levels** if you want to jump to today's problem.
- **Export / Import progress** saves or restores your stars and formula counts as a file. Progress lives in this browser for `http://localhost:4505`; a different browser or port starts empty.
