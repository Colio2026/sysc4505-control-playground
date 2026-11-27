// A run is one play of one level: the numbers, which step you are on, tries, hints, reveals. No DOM here,
// so the browser self-test can play every level through exactly the code the screen uses.
import { parseValue } from './parse.js';
import { formulasOf, checkBuild, blanksOf } from './formula.js';

export const DEFAULTS = { tol: { rel: 0.015, abs: 0.0005, absZero: 0.005 }, stars: { maxWrongFor3: 3 } };

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Helpers for remix generators.
export const pick = (rng, xs) => xs[Math.floor(rng() * xs.length)];

// Every answer box of a step, with groups flattened.
export const fieldsOf = step => (step.fields || []).flatMap(f => (f.group ? f.fields : [f])).filter(f => f.given == null);

export function close(v, a, tol = {}, cfg = DEFAULTS) {
  if (typeof v !== 'number' || Number.isNaN(v)) return false;
  if (!isFinite(a)) return v === a;
  const abs = tol.abs ?? (a === 0 ? cfg.tol.absZero : cfg.tol.abs);
  return Math.abs(v - a) <= Math.max(abs, (tol.rel ?? cfg.tol.rel) * Math.abs(a));
}

// seed null = the PDF's numbers; a number = a remix. Remix generators may return null to ask for another draw.
export function startRun(level, { mode = 'learn', seed = null, config = DEFAULTS } = {}) {
  let p = level.params.pdf;
  if (seed !== null) {
    const rng = mulberry32(seed);
    p = null;
    for (let k = 0; k < 500 && !p; k++) p = level.params.remix(rng);
    if (!p) throw new Error(`${level.id}: remix found no valid numbers`);
  }
  const run = {
    level, mode, seed, p, A: level.solve(p), config, i: 0, finished: false, stars: 0, v: {},
    steps: level.steps.map(() => ({ tries: 0, hints: 0, revealed: false, done: false, fdone: [], values: {} })),
  };
  return run;
}

export const answerOf = (run, field) => field.ans(run.p, run.A);
export const stepDone = (run, id) => { const k = run.level.steps.findIndex(s => s.id === id); return k >= 0 && run.steps[k].done; };

// Index of the first formula the current step still needs built (Exam mode only), or -1.
export function pendingFormula(run) {
  if (run.finished || run.mode !== 'exam') return -1;
  const fs = formulasOf(run.level.steps[run.i]), st = run.steps[run.i];
  return fs.findIndex((_, k) => !st.fdone[k]);
}

function advance(run) {
  run.steps[run.i].done = true;
  run.i++;
  if (run.i >= run.level.steps.length) {
    run.finished = true;
    run.stars = stars(run);
  }
}

export function submitFormula(run, k, chosen) {
  const f = formulasOf(run.level.steps[run.i])[k], st = run.steps[run.i];
  const res = checkBuild(f, chosen);
  if (res.ok) st.fdone[k] = true; else st.tries++;
  return res;
}

// A step whose answer is itself built from tiles (step.build).
export function submitBuild(run, chosen) {
  const step = run.level.steps[run.i], st = run.steps[run.i];
  const res = checkBuild(step.build, chosen);
  if (res.ok) { st.values = { build: chosen.slice() }; advance(run); } else st.tries++;
  return res;
}

function genericMistake(v, a, field) {
  if (!isFinite(a) || a === 0 || !isFinite(v)) return null;
  const u = typeof field.unit === 'string' ? field.unit : '';
  if (close(-v, a, field.tol)) return 'Right size, wrong sign.';
  if (close(1 / v, a, field.tol)) return 'You have the reciprocal: flip it.';
  if (u.includes('°') && close(v * 180 / Math.PI, a, field.tol)) return 'That is in radians. This box wants degrees.';
  if (u.includes('rad') && close(v * Math.PI / 180, a, field.tol)) return 'That is in degrees. This box wants radians.';
  if (u.includes('%') && close(v * 100, a, field.tol)) return 'Give it as a percent (multiply by 100).';
  if (u.includes('dB') && close(20 * Math.log10(Math.abs(v)), a, field.tol)) return 'That is the plain ratio. Convert it to dB: 20 log10(·).';
  return null;
}

// raw: {fieldId: typed string}. Returns {ok, incomplete, results: {id: bool}, message}.
export function submitStep(run, raw) {
  const step = run.level.steps[run.i], st = run.steps[run.i], fields = fieldsOf(step);
  const v = {}, a = {}, results = {};
  for (const f of fields) {
    v[f.id] = f.type === 'choice' ? (raw[f.id] === '' || raw[f.id] == null ? NaN : +raw[f.id]) : parseValue(raw[f.id]);
    a[f.id] = answerOf(run, f);
  }
  const missing = fields.filter(f => Number.isNaN(v[f.id])).map(f => f.id);
  if (missing.length) return { ok: false, incomplete: true, missing, results, message: 'Fill every box first (numbers like 0.833, 5/6, sqrt(15) or inf).' };
  const isOk = (f, val, ans) => {
    if (f.type === 'choice') return val === ans;
    // f.mod: angles that are the same direction count as equal (225 deg and -135 deg).
    if (f.mod && isFinite(val)) val = ans + ((val - ans) % f.mod + f.mod * 1.5) % f.mod - f.mod / 2;
    return close(val, ans, f.tol, run.config);
  };
  fields.forEach(f => { results[f.id] = isOk(f, v[f.id], a[f.id]); });
  // Boxes that may be answered in any order.
  for (const grp of step.unordered || []) {
    const fs = grp.map(id => fields.find(f => f.id === id)), used = fs.map(() => false);
    const got = fs.map(f => {
      const j = fs.findIndex((g, k) => !used[k] && isOk(g, v[f.id], a[g.id]));
      if (j >= 0) used[j] = true;
      return j >= 0;
    });
    fs.forEach((f, k) => { results[f.id] = got[k]; });
  }
  const bad = fields.filter(f => !results[f.id]);
  if (!bad.length) {
    st.values = v;
    advance(run);
    return { ok: true, results };
  }
  st.tries++;
  let message = null;
  for (const m of step.mistakes || []) {
    let hit = false;
    try { hit = m.when(v, run.p, run.A); } catch { hit = false; }
    if (hit) { message = typeof m.say === 'function' ? m.say(v, run.p, run.A) : m.say; break; }
  }
  if (!message && bad.length === 1) message = genericMistake(v[bad[0].id], a[bad[0].id], bad[0]);
  if (!message) message = `${fields.length - bad.length} of ${fields.length} right. Rework the red ${bad.length === 1 ? 'box' : 'boxes'}.`;
  if (st.tries >= 2 && st.hints < (step.hints || []).length) message += ' A hint is free.';
  return { ok: false, results, message };
}

export function takeHint(run) {
  const step = run.level.steps[run.i], st = run.steps[run.i];
  if (st.hints < (step.hints || []).length) st.hints++;
  return (step.hints || []).slice(0, st.hints);
}

// Fill the current step with its answers. Costs stars.
export function reveal(run) {
  const step = run.level.steps[run.i], st = run.steps[run.i];
  st.revealed = true;
  if (step.build) st.values = { build: blanksOf(step.build.tex) };
  else { st.values = {}; fieldsOf(step).forEach(f => { st.values[f.id] = answerOf(run, f); }); }
  advance(run);
}

export function totals(run) {
  return run.steps.reduce((t, s) => ({ wrong: t.wrong + s.tries, hints: t.hints + s.hints, reveals: t.reveals + (s.revealed ? 1 : 0) }), { wrong: 0, hints: 0, reveals: 0 });
}

// Stars only count in Exam mode: 3 clean, 2 if hints or many wrong tries, 1 if anything was revealed.
export function stars(run) {
  if (run.mode !== 'exam') return 0;
  const t = totals(run);
  if (t.reveals > 0) return 1;
  if (t.hints > 0 || t.wrong > run.config.stars.maxWrongFor3) return 2;
  return 3;
}

// Sliders: a control unlocks after its step (c.after), or when the level is finished.
const num = (run, x) => (typeof x === 'function' ? x(run.p, run.A) : x);
// min, max, step and init of a slider may depend on the numbers: (p, A) => value.
export const controlRange = (run, c) => ({ min: num(run, c.min), max: num(run, c.max), step: num(run, c.step) });
export const controlOpen = (run, c) => (c.after ? stepDone(run, c.after) : run.finished);
export function controlValue(run, c) {
  if (controlOpen(run, c) && run.v[c.id] != null) return run.v[c.id];
  return num(run, c.init);
}

// What a level's draw functions see.
export function drawContext(run) {
  const v = {};
  (run.level.controls || []).forEach(c => { v[c.id] = controlValue(run, c); });
  return { p: run.p, A: run.A, v, fin: run.finished, done: id => stepDone(run, id), mode: run.mode };
}
