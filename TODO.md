# TODO

Open items and the decisions already made, newest first.

## Open

- **Problem set 2.** To be generated after set 1 is played through. Add it as `library/set2/` (see `docs/AUTHORING.md`). Topics of the course not yet covered by a level: PID tuning by coefficient matching, lead by pole cancellation, lead in the frequency domain (these three exist only in the old single-file playground), Nyquist plots, the Nichols chart, lead-lag design, state-space beyond Day 2.
- **Play-test wording.** Every level passes the automated checks and its finished screen was inspected in a screenshot, but no level has been played start to finish by a person yet. First real play of each: note any step whose instruction is unclear or whose hint gives too much or too little, and fix the level file.
- **Remix difficulty.** Remixes draw from short lists of "nice" numbers. If a level starts to feel memorised, widen its lists in `params.remix`.
- **Touch screens.** The ruler uses pointer events and should work with a pen or finger, but it has only been tested with synthetic mouse-style events.
- **Formula blanks that could be swapped.** The check is per blank. Formulas were written to avoid interchangeable blanks; if one slips through, merge the two blanks.
- **Other browsers.** Tested in Edge (Chromium). Firefox on Windows may be slow to connect to `localhost` because the server listens on IPv4 only; `http://127.0.0.1:4505` avoids that but keeps separate saved progress.

## Decisions

- **One level per day of the problem set.** The four Assignment 4 tabs of the old playground are a reference for style and mechanics, not content.
- **PDF numbers first, then remix.** Answers are always computed (`solve`), never stored.
- **Learn then Exam.** Stars only in Exam mode. Hints cost one star, a reveal caps the level at one.
- **No build step, no installs.** Plain JavaScript modules served by Python's standard library, MathJax vendored. Node is not on the study machine.
- **Port 4505, fixed.** Browser storage is per origin; a fixed port keeps saved progress.
- **Levels locked in order by default**, with an Unlock all switch in Settings.
- **Course PDFs are git-ignored.** The course outline forbids redistributing them.
- **Day 4's numeric step is an app addition.** The PDF's Day 4 answers are symbolic; the numbers exist so the model can be simulated.
- **Day 10 asks for the true gain crossover**, as the PDF's key does, and treats the straight-line crossing as a named near-miss.
