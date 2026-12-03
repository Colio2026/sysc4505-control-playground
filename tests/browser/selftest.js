// Runs in the browser (headless Edge under pytest, or open /tests/browser/ yourself).
// Every level is checked through the same engine the game uses.
import { loadLibrary } from '/playground/engine/library.js';
import {
  startRun, submitStep, submitFormula, submitBuild, reveal, fieldsOf, answerOf, pendingFormula, drawContext, controlRange, DEFAULTS,
  GRAPHICAL, rightRaw, redoStep,
} from '/playground/engine/run.js';
import { formulasOf, blanksOf, fullTex, rightBuild, wrongBuild } from '/playground/engine/formula.js';
import { parseValue } from '/playground/engine/parse.js';
import { scoreSketch } from '/playground/engine/sketch.js';

const fails = [], answers = {}, keys = {}, examples = {}, counts = { levels: 0, steps: 0, formulas: 0, remixes: 0, draws: 0 };
const fail = (where, msg) => fails.push(`${where}: ${msg}`);
const call = (v, run) => (typeof v === 'function' ? v(run.p, run.A) : v);
// The PDF key is rounded to 3 or 4 figures.
const near = (a, b) => (!isFinite(b) ? a === b : Math.abs(a - b) <= Math.max(5e-4, 0.006 * Math.abs(b)));

function sameAsKey(got, want) {
  if (Array.isArray(want)) return Array.isArray(got) && got.length === want.length && want.every((w, i) => sameAsKey(got[i], w));
  return typeof got === 'number' && near(got, want);
}

function checkSchema(level, where) {
  for (const k of ['id', 'title', 'params', 'key', 'solve', 'problem', 'steps', 'plots', 'remember']) if (level[k] == null) fail(where, `missing ${k}`);
  if (!level.params?.pdf || typeof level.params?.remix !== 'function') fail(where, 'params needs pdf and remix');
  const stepIds = new Set(), fieldIds = new Set();
  (level.steps || []).forEach((s, i) => {
    const w = `${where} step ${i + 1} (${s.id})`;
    if (!s.id || stepIds.has(s.id)) fail(w, 'step id missing or repeated');
    stepIds.add(s.id);
    for (const k of ['title', 'do', 'working']) if (!s[k]) fail(w, `missing ${k}`);
    if (!(s.hints || []).length) fail(w, 'needs at least one hint');
    if (!s.build && !fieldsOf(s).length) fail(w, 'needs answer boxes (fields) or a tile answer (build)');
    if (!s.noFormula && !formulasOf(s).length && !s.build) fail(w, 'needs a formula (or noFormula: true)');
    for (const f of [...formulasOf(s), ...(s.build ? [s.build] : [])]) {
      counts.formulas++;
      if (f.sheet) {                                     // a line of the course's formula sheet (resolved by the library)
        if (!f.tex || !level.sheetIndex?.[f.sheet]) fail(w, `sheet line "${f.sheet}" is not on the sheet`);
        continue;
      }
      if (!blanksOf(f.tex).length) fail(w, `formula has no [[blank]]: ${f.tex}`);
      if (s.build !== f && !f.name) fail(w, 'formula needs a name');
      const bl = new Set(blanksOf(f.tex));
      for (const x of f.wrong || []) if (bl.has(x)) fail(w, `distractor "${x}" is also a right answer`);
      if (!(f.wrong || []).length) fail(w, 'formula needs distractors (wrong)');
    }
    for (const f of fieldsOf(s)) {
      if (!f.id || fieldIds.has(f.id)) fail(w, `field id missing or repeated: ${f.id}`);
      fieldIds.add(f.id);
      if (typeof f.ans !== 'function') fail(w, `field ${f.id} has no ans()`);
      if (GRAPHICAL.has(f.type)) {
        const pl = (level.plots || []).find(p => p.id === f.plot);
        if (!pl || pl.svg) fail(w, `plot answer ${f.id} names no canvas plot (plot: ${f.plot})`);
        if (f.type === 'point' && typeof f.tol !== 'function' && f.tol?.r == null && f.tol?.xrel == null) fail(w, `point ${f.id} needs tol.r (or tol.xrel on a log axis)`);
        if (f.type === 'dir' && typeof f.anchor !== 'function') fail(w, `dir ${f.id} needs anchor()`);
        if (f.type === 'segments' && typeof f.cuts !== 'function') fail(w, `segments ${f.id} needs cuts()`);
        if (f.type === 'sketch' && typeof f.view !== 'function') fail(w, `sketch ${f.id} needs view()`);
      }
    }
    for (const grp of s.unordered || []) for (const id of grp) if (!fieldsOf(s).some(f => f.id === id)) fail(w, `unordered names unknown field ${id}`);
  });
  for (const c of level.controls || []) if (c.after && !stepIds.has(c.after)) fail(where, `control ${c.id} waits for unknown step ${c.after}`);
  // Every level says why it exists, and every step says what its answer means for the design.
  if (!level.intro) fail(where, 'missing intro ("Why this problem")');
  for (const id of stepIds) if (!level.insights?.[id]) fail(where, `step ${id} has no insight ("What this means for the design")`);
  for (const id of Object.keys(level.insights || {})) if (!stepIds.has(id)) fail(where, `insight for unknown step ${id}`);
  for (const pl of level.plots || []) if (!pl.id || !pl.title || !(pl.draw || pl.svg)) fail(where, `plot ${pl.id} needs id, title and draw or svg`);
}

// A "<" followed by a letter starts an HTML tag, so in TeX ("v_g<c") it swallows the rest of the text (write \lt).
// A "<" before a digit or a space ("K<26") is plain text to the browser and is fine.
const STRAY_LT = /<(?!\/?(?:b|i|p|em|strong|span|br|div|sub|sup|ul|ol|li|a|table|tr|td|th|h\d|svg|g|path|line|text|rect|circle|polyline|defs|marker|tspan)\b)[a-zA-Z]/;
const strayAt = t => t.slice(Math.max(0, t.search(STRAY_LT) - 30), t.search(STRAY_LT) + 20);

function checkTexts(level, run, where) {
  const s = level.problem(run.p, run.A);
  if (typeof s !== 'string' || !s) fail(where, 'problem() gave nothing');
  // An insight is only shown once its step is done, so the steps this number set skips (step.when) are not checked.
  const skipped = new Set(level.steps.filter(st => st.when && !st.when(run.p)).map(st => st.id));
  const insights = Object.entries(level.insights || {}).filter(([id]) => !skipped.has(id));
  for (const [k, t] of [['intro', call(level.intro, run)], ...insights.map(([id, v]) => [`insight ${id}`, call(v, run)])]) {
    if (typeof t !== 'string' || !t || /undefined|NaN|Infinity/.test(t)) fail(where, `${k} text is broken: ${String(t).slice(0, 90)}`);
    else if (STRAY_LT.test(t)) fail(where, `${k} has a bare "<" (use \\lt in TeX): ${strayAt(t)}`);
  }
  level.steps.forEach((st, i) => {
    if (st.when && !st.when(run.p)) return;            // the other method's step
    for (const k of ['title', 'do', 'working', 'derivation', 'draws']) {
      const t = call(st[k], run);
      if (st[k] && (typeof t !== 'string' || /undefined|NaN|\?\?/.test(t))) fail(`${where} step ${i + 1}`, `${k} text is broken: ${String(t).slice(0, 90)}`);
      else if (st[k] && STRAY_LT.test(t)) fail(`${where} step ${i + 1}`, `${k} has a bare "<" (use \\lt in TeX): ${strayAt(t)}`);
    }
    (st.hints || []).forEach(h => { const t = call(h, run); if (typeof t !== 'string' || /undefined|NaN/.test(t)) fail(`${where} step ${i + 1}`, 'hint text is broken'); });
    for (const f of fieldsOf(st)) {
      const a = answerOf(run, f);
      const w = `${where} step ${i + 1}`;
      if (f.type === 'choice') { if (!(Number.isInteger(a) && a >= 0 && a < call(f.options, run).length)) fail(w, `choice ${f.id} answer out of range`); }
      else if (f.type === 'point') { if (!(Array.isArray(a) && a.length === 2 && a.every(Number.isFinite))) fail(w, `point ${f.id} answer is not [re, im]`); }
      else if (f.type === 'segments') {
        const n = call(f.cuts, run).length + 1;
        if (!(Array.isArray(a) && a.length === n && a.some(Boolean))) fail(w, `segments ${f.id} answer needs ${n} booleans, at least one on`);
      } else if (f.type === 'sketch') {
        const view = call(f.view, run);
        if (!(Array.isArray(a) && a.length && view && view.x[0] < view.x[1] && view.y[0] < view.y[1])) fail(w, `sketch ${f.id} needs branches and a view`);
      } else if (typeof a !== 'number' || Number.isNaN(a)) fail(w, `field ${f.id} answer is not a number`);
    }
  });
}

const rightAnswers = rightRaw;
// The first answer of the step, wrong by much more than any tolerance (graph-paper ones included).
function wrongAnswers(run, step) {
  const r = rightAnswers(run, step), f = fieldsOf(step)[0], a = r[f.id];
  if (f.type === 'choice') r[f.id] = (a + 1) % call(f.options, run).length;
  else if (f.type === 'point') {
    const tol = typeof f.tol === 'function' ? f.tol(run.p, run.A) : f.tol || {}, d = 10 * (tol.r ?? 0.05) + 1;
    r[f.id] = f.compare === 'x' && tol.xrel ? [a[0] * 3, a[1]] : [a[0] + d, a[1] + d];
  } else if (f.type === 'dir') r[f.id] = a + 90;
  else if (f.type === 'segments') r[f.id] = a.map((b, i) => (i === a.findIndex(Boolean) ? !b : !!b));
  else if (f.type === 'sketch') {
    const v = call(f.view, run), dx = 0.4 * (v.x[1] - v.x[0]);
    r[f.id] = a.map(b => b.map(([x, y]) => [x + dx, y + dx]));
  } else r[f.id] = isFinite(a) ? a + Math.max(1, Math.abs(a)) : 12345;
  return r;
}

// The sketch grader on its own: the true locus passes, a missing branch fails and is named, a scribble fails.
function checkSketchGrader() {
  const view = { x: [-6, 2], y: [-4, 4] };
  const line = (a, b, n = 60) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
  const branches = [line([0, 0], [-1, 0]).concat(line([-1, 0], [-1, 5]).slice(1)), line([-2, 0], [-1, 0]).concat(line([-1, 0], [-1, -5]).slice(1)), line([-4, 0], [-8, 0])];
  const good = scoreSketch(branches, branches, view);
  if (!good.ok) fail('sketch grader', `the true locus failed: ${good.message}`);
  const part = scoreSketch(branches.slice(0, 2), branches, view);
  if (part.ok || !/Not drawn yet/.test(part.message) || !/−4/.test(part.message)) fail('sketch grader', `a missing branch was not named: ${part.message}`);
  const wobble = scoreSketch(branches.map(b => b.map(([x, y]) => [x + 0.12, y - 0.1])), branches, view);
  if (!wobble.ok) fail('sketch grader', `a slightly shaky but correct sketch failed: ${wobble.message}`);
  const scribble = scoreSketch([line([-5, 3], [1, -3]), line([-5, -3], [1, 3])], branches, view);
  if (scribble.ok) fail('sketch grader', 'a scribble passed');
  if (!scoreSketch([], branches, view).incomplete) fail('sketch grader', 'an empty sketch was not "incomplete"');
}

// Worked examples from the course notes, checked against the level's own solve().
function checkExamples(level, where) {
  for (const ex of level.examples || []) {
    const A = level.solve(ex.params);
    examples[`${where} ${ex.source}`] = Object.fromEntries(Object.keys(ex.expect).map(k => [k, A[k]]));
    for (const [k, want] of Object.entries(ex.expect)) {
      const got = A[k], tol = Math.max(0.02, 0.02 * Math.abs(want));
      if (!(typeof got === 'number' && Math.abs(got - want) <= tol)) fail(where, `example (${ex.source}) ${k}: computed ${got}, the notes say ${want}`);
    }
  }
}

// Play a level. style: 'clean' (right first time), 'fumble' (one wrong try per step first), 'reveal' (Show me on step 1).
function play(level, mode, style, seed, where, variant = null) {
  const run = startRun(level, { mode, seed, variant, config: DEFAULTS });
  let guard = 0;
  while (!run.finished && guard++ < 500) {
    const step = level.steps[run.i], at = run.i;
    if (style === 'reveal' && !run.steps.some(s => s.revealed)) { reveal(run); continue; }
    if (mode === 'exam') {
      formulasOf(step).forEach((f, j) => {
        if (pendingFormula(run) !== j) fail(where, `step ${at + 1}: formula ${j} should be pending`);
        if (style === 'fumble' && j === 0 && (f.sheet || f.wrong?.length)) {
          if (submitFormula(run, j, wrongBuild(f)).ok) fail(where, `step ${at + 1}: a wrong formula was accepted`);
        }
        if (!submitFormula(run, j, rightBuild(f)).ok) fail(where, `step ${at + 1}: the right formula was refused`);
      });
      if (pendingFormula(run) !== -1) fail(where, `step ${at + 1}: formulas still pending`);
    }
    if (step.build) {
      if (style === 'fumble') {
        const bad = blanksOf(step.build.tex); bad[0] = step.build.wrong[0];
        if (submitBuild(run, bad).ok || run.i !== at) fail(where, `step ${at + 1}: a wrong tile answer advanced`);
      }
      if (!submitBuild(run, blanksOf(step.build.tex)).ok) fail(where, `step ${at + 1}: the right tile answer was refused`);
    } else {
      if (style === 'fumble') {
        const res = submitStep(run, wrongAnswers(run, step));
        if (res.ok || run.i !== at) fail(where, `step ${at + 1}: a wrong answer advanced`);
        if (!res.message) fail(where, `step ${at + 1}: a wrong answer got no feedback`);
        const blank = submitStep(run, {});
        if (!blank.incomplete || run.i !== at) fail(where, `step ${at + 1}: empty boxes were not caught`);
      }
      const res = submitStep(run, rightAnswers(run, step));
      if (!res.ok) fail(where, `step ${at + 1} (${step.id}): the right answer was refused ${JSON.stringify(res.results)}`);
    }
    if (run.i === at) { fail(where, `step ${at + 1}: stuck`); break; }
  }
  if (!run.finished) fail(where, 'did not finish');
  return run;
}

function drawAll(level, run, cv, where) {
  const ctx = drawContext(run);
  for (const pl of level.plots) {
    try {
      if (pl.svg) { const s = pl.svg(ctx); if (typeof s !== 'string' || !s || (!pl.tex && !s.includes('<svg'))) fail(where, `plot ${pl.id}: svg() gave nothing to show`); }
      else { cv.setAttribute('height', pl.h || 240); delete cv.dataset.h; pl.draw(cv, ctx); }
      counts.draws++;
    } catch (e) { fail(where, `plot ${pl.id} threw: ${e.message}`); }
  }
  if (level.readout) { try { level.readout(ctx); } catch (e) { fail(where, `readout threw: ${e.message}`); } }
}

async function main() {
  const lib = await loadLibrary(), cv = document.getElementById('cv');
  // The answer parser first.
  const P = [['0.833', 0.833], ['5/6', 5 / 6], ['-1.5', -1.5], ['sqrt(15)', Math.sqrt(15)], ['inf', Infinity], ['−2', -2], ['2*pi', 2 * Math.PI], ['1e-3', 0.001], ['2^3', 8], ['22.5°', 22.5], ['', NaN], ['abc', NaN], ['1/', NaN]];
  for (const [s, want] of P) { const got = parseValue(s); if (!(Number.isNaN(want) ? Number.isNaN(got) : Math.abs(got - want) < 1e-12 || got === want)) fail('parser', `"${s}" gave ${got}`); }
  checkSketchGrader();

  for (const set of lib.sets) {
    for (const entry of set.levels) {
      const where = `${set.id}/${entry.id}`;
      let level;
      try { level = await lib.level(set.id, entry.id); } catch (e) { fail(where, `could not load: ${e.message}`); continue; }
      counts.levels++; counts.steps += level.steps.length;
      if (level.id !== entry.id) fail(where, `level.id is ${level.id}`);
      checkSchema(level, where);
      checkExamples(level, where);
      try {
        // 1. the PDF numbers against the PDF answer key
        const A = level.solve(level.params.pdf);
        answers[where] = {};
        keys[where] = level.key;
        for (const [k, want] of Object.entries(level.key)) {
          answers[where][k] = A[k];
          if (!sameAsKey(A[k], want)) fail(where, `key ${k}: computed ${JSON.stringify(A[k])}, the PDF says ${JSON.stringify(want)}`);
        }
        // 1b. every other fixed number set (e.g. the daily problem of the same type) against its own key
        for (const [v, spec] of Object.entries(level.params.variants || {})) {
          const wv = `${where}@${v}`, Av = level.solve(spec.p), kv = (level.keys || {})[v];
          if (!kv) { fail(wv, 'number set has no key (level.keys)'); continue; }
          answers[wv] = {}; keys[wv] = kv;
          for (const [k, want] of Object.entries(kv)) {
            answers[wv][k] = Av[k];
            if (!sameAsKey(Av[k], want)) fail(wv, `key ${k}: computed ${JSON.stringify(Av[k])}, the key says ${JSON.stringify(want)}`);
          }
          const vr = startRun(level, { mode: 'learn', variant: v });
          checkTexts(level, vr, wv);
          drawAll(level, vr, cv, `${wv} draw@start`);
          play(level, 'learn', 'clean', null, `${wv} learn`, v);
          if (play(level, 'exam', 'clean', null, `${wv} exam`, v).stars !== 3) fail(wv, 'a clean exam run must give 3 stars');
        }
        // 2. full plays, with the plots drawn at the start, after every step, and at the end
        const base = startRun(level, { mode: 'learn', seed: null });
        checkTexts(level, base, where);
        drawAll(level, base, cv, `${where} draw@start`);
        while (!base.finished) {
          const step = level.steps[base.i];
          if (step.build) submitBuild(base, blanksOf(step.build.tex)); else submitStep(base, rightAnswers(base, step));
          drawAll(level, base, cv, `${where} draw@${base.i}`);
        }
        for (const c of level.controls || []) for (const val of [controlRange(base, c).min, controlRange(base, c).max]) { base.v[c.id] = val; drawAll(level, base, cv, `${where} draw ${c.id}=${val}`); }
        if (play(level, 'learn', 'clean', null, `${where} learn`).stars !== 0) fail(where, 'learn mode must not give stars');
        if (play(level, 'exam', 'clean', null, `${where} exam`).stars !== 3) fail(where, 'a clean exam run must give 3 stars');
        const fum = play(level, 'exam', 'fumble', null, `${where} fumble`);
        if (fum.stars !== (level.steps.length > DEFAULTS.stars.maxWrongFor3 ? 2 : 3) && fum.stars !== 2) fail(where, `fumbled exam run gave ${fum.stars} stars`);
        if (play(level, 'exam', 'reveal', null, `${where} reveal`).stars !== 1) fail(where, 'a reveal must cap the level at 1 star');
        // redo: reopen a finished step of the fumbled run, get it wrong once, then right: back at the finish, same stars
        {
          const before = fum.stars, k0 = fum.steps.findIndex(x => x.done && !x.skipped);
          if (!redoStep(fum, k0) || fum.finished || fum.i !== k0) fail(where, 'redo did not reopen the step');
          else {
            const st = level.steps[fum.i];
            formulasOf(st).forEach((f, j) => submitFormula(fum, j, rightBuild(f)));
            if (!st.build && submitStep(fum, wrongAnswers(fum, st)).ok) fail(where, 'redo: a wrong answer advanced');
            if (st.build) submitBuild(fum, blanksOf(st.build.tex)); else submitStep(fum, rightAnswers(fum, st));
            if (!fum.finished || fum.stars !== before) fail(where, `redo: finished ${fum.finished}, stars ${fum.stars} (were ${before})`);
          }
        }
        // 3. remixes: well-posed, every text renders, every plot draws
        for (let seed = 1; seed <= 200; seed++) {
          const w = `${where} remix ${seed}`, before = fails.length;
          const run = play(level, seed % 2 ? 'exam' : 'learn', 'clean', seed, w);
          checkTexts(level, run, w);
          if (seed <= 12) drawAll(level, run, cv, w);
          counts.remixes++;
          if (fails.length > before + 4) break;
        }
      } catch (e) { fail(where, `threw: ${e.stack || e}`); }
    }
  }
  return { ok: fails.length === 0, counts, failures: fails.slice(0, 80), answers, keys, examples };
}

const safe = (k, v) => (typeof v === 'number' && !isFinite(v) ? (Number.isNaN(v) ? 'nan' : v > 0 ? 'inf' : '-inf') : v);
main().catch(e => ({ ok: false, counts, failures: [`self-test crashed: ${e.stack || e}`], answers })).then(res => {
  document.getElementById('result').textContent = JSON.stringify(res, safe, 1);
  document.title = res.ok ? 'PASS' : 'FAIL';
});
