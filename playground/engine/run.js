// A run is one play of one level: the numbers, which step you are on, tries, hints, reveals. No DOM here,
// so the browser self-test can play every level through exactly the code the screen uses.
import { parseValue } from './parse.js';
import { formulasOf, checkBuild, blanksOf } from './formula.js';
import { scoreSketch } from './sketch.js';

// Answer types placed on a plot instead of typed into a box.
export const GRAPHICAL = new Set(['point', 'dir', 'segments', 'sketch']);
const call = (x, run) => (typeof x === 'function' ? x(run.p, run.A) : x);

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
// variant: a second fixed number set (level.params.variants[variant].p), e.g. the daily problem of the same type.
export function startRun(level, { mode = 'learn', seed = null, variant = null, config = DEFAULTS } = {}) {
  let p = level.params.pdf;
  if (variant) {
    if (!level.params.variants?.[variant]) throw new Error(`${level.id}: no number set "${variant}"`);
    p = level.params.variants[variant].p;
    seed = null;
  } else if (seed !== null) {
    const rng = mulberry32(seed);
    p = null;
    for (let k = 0; k < 500 && !p; k++) p = level.params.remix(rng);
    if (!p) throw new Error(`${level.id}: remix found no valid numbers`);
  }
  const run = {
    level, mode, seed, variant, p, A: level.solve(p), config, i: 0, finished: false, stars: 0, v: {},
    // step.when(p) false: the step belongs to the other method (Day 9: zero given / bisector) and is skipped.
    steps: level.steps.map(s => ({ tries: 0, hints: 0, revealed: false, done: false, skipped: !!(s.when && !s.when(p)), fdone: [], values: {}, graph: {} })),
  };
  skipAhead(run);
  return run;
}

function skipAhead(run) {
  while (run.i < run.level.steps.length && run.steps[run.i].skipped) run.i++;
  if (run.i >= run.level.steps.length) { run.finished = true; run.stars = stars(run); }
}

export const answerOf = (run, field) => field.ans(run.p, run.A);
// A skipped step is never "done": plots must not draw what that method's steps would have found.
export const stepDone = (run, id) => { const k = run.level.steps.findIndex(s => s.id === id); return k >= 0 && run.steps[k].done && !run.steps[k].skipped; };
export const stepSkipped = (run, id) => { const k = run.level.steps.findIndex(s => s.id === id); return k >= 0 && run.steps[k].skipped; };

// Live ∠G and K under the cursor: Learn mode only. plot.gauges = {after, gainAfter}: the angle gauge opens after step
// `after` (from the start if absent), the gain gauge after `gainAfter` (default: same as after). K stays hidden until
// the player has found it themselves.
export function gaugesOpen(run, plot) {
  if (run.mode !== 'learn' || !plot.loop) return { angle: false, gain: false };
  const open = id => run.finished || !id || stepDone(run, id), g = plot.gauges || {};
  const angle = open(g.after);
  return { angle, gain: angle && open(g.gainAfter ?? g.after) };
}

// Index of the first formula the current step still needs built (Exam mode only), or -1.
// Exam mode asks the questions only: no formula has to be picked or rebuilt before the answer boxes open
// (owner, 2026-12-03). Kept as a function so the screen and the tests have one place to ask.
export function pendingFormula(run) {
  return -1;
}

function advance(run) {
  const st = run.steps[run.i];
  st.done = true;
  // A redo is free practice: put back the tries, hints and reveal the step had before, so stars do not change.
  if (run.redo && run.redo.k === run.i) { Object.assign(st, run.redo.saved); run.redo = null; }
  // Go to the first step not done yet (after a redo that is where the player was; otherwise simply the next one).
  const next = run.steps.findIndex(s => !s.done && !s.skipped);
  run.i = next < 0 ? run.steps.length : next;
  skipAhead(run);
}

// Practise one finished step again: its answer is cleared and it becomes the current step. When it is answered,
// the play returns to the first unfinished step (or the finish card). Returns false if step k cannot be redone.
export function redoStep(run, k) {
  const st = run.steps[k];
  if (!st || !st.done || st.skipped) return false;
  if (run.redo) { Object.assign(run.steps[run.redo.k], run.redo.saved, { done: true }); }   // abandon an earlier redo
  run.redo = { k, saved: { tries: st.tries, hints: st.hints, revealed: st.revealed } };
  Object.assign(st, { done: false, tries: 0, hints: 0, revealed: false, fdone: [], values: {}, graph: {} });
  run.i = k;
  run.finished = false;
  return true;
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

// What was entered, as the checker wants it; NaN when the box or plot answer is still empty.
function readValue(f, r) {
  switch (f.type) {
    case 'choice': return r === '' || r == null ? NaN : +r;
    case 'point': return Array.isArray(r) && r.length === 2 && r.every(Number.isFinite) ? r : NaN;
    case 'dir': return typeof r === 'number' && isFinite(r) ? r : NaN;
    case 'segments': return Array.isArray(r) ? r.map(Boolean) : NaN;
    case 'sketch': return Array.isArray(r) && r.some(s => Array.isArray(s) && s.length > 1) ? r : NaN;
    default: return parseValue(r);
  }
}
const isEmpty = v => typeof v === 'number' && Number.isNaN(v);
const wrapDeg = (x, m = 360) => ((x % m) + m * 1.5) % m - m / 2;

// Does one answer match? true (exact), 'graph' (within graph-paper precision only) or false. sketch also returns its grade.
function judge(run, f, val, ans) {
  const tol = call(f.tol, run) || {};               // a tolerance may scale with the problem: (p, A) => ({r: ...})
  switch (f.type) {
    case 'choice': return val === ans;
    case 'point': {
      if (f.compare === 'x' || f.compare === 'y') {
        const k = f.compare === 'x' ? 0 : 1;
        if (f.compare === 'x' && tol.xrel) return Math.abs(Math.log(val[0] / ans[0])) <= Math.log(1 + tol.xrel);
        return Math.abs(val[k] - ans[k]) <= (tol.r ?? 0.05);
      }
      return Math.hypot(val[0] - ans[0], val[1] - ans[1]) <= (tol.r ?? 0.05);
    }
    case 'dir': return Math.abs(wrapDeg(val - ans)) <= (tol.abs ?? 3);
    case 'segments': return val.length === ans.length && val.every((b, i) => b === !!ans[i]);
    case 'sketch': return scoreSketch(val, ans, call(f.view, run), { d: call(f.d, run) });
    default: {
      // f.mod: angles that are the same direction count as equal (225 deg and -135 deg).
      if (f.mod && isFinite(val)) val = ans + wrapDeg(val - ans, f.mod);
      if (close(val, ans, tol, run.config)) return true;
      return f.graph && close(val, ans, f.graph, run.config) ? 'graph' : false;
    }
  }
}

// raw: {fieldId: typed string, or the plot answer}. Returns {ok, incomplete, results: {id: true|'graph'|false}, message}.
export function submitStep(run, raw) {
  const step = run.level.steps[run.i], st = run.steps[run.i], fields = fieldsOf(step);
  const v = {}, a = {}, results = {}, grades = {};
  for (const f of fields) {
    v[f.id] = readValue(f, raw[f.id]);
    a[f.id] = answerOf(run, f);
  }
  const missing = fields.filter(f => isEmpty(v[f.id])).map(f => f.id);
  if (missing.length) {
    const onPlot = missing.some(id => GRAPHICAL.has(fields.find(f => f.id === id).type));
    return { ok: false, incomplete: true, missing, results, message: onPlot ? 'Answer on the plot first (the step says what to place or draw).' : 'Fill every box first (numbers like 0.833, 5/6, sqrt(15) or inf).' };
  }
  const isOk = (f, val, ans) => {
    const r = judge(run, f, val, ans);
    if (r && typeof r === 'object') { grades[f.id] = r; return r.ok; }
    return r;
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
    // Answers accepted at graph-paper precision: remember the exact value so the step card can show it.
    st.graph = Object.fromEntries(fields.filter(f => results[f.id] === 'graph').map(f => [f.id, a[f.id]]));
    advance(run);
    return { ok: true, results, graph: st.graph };
  }
  st.tries++;
  let message = null;
  for (const m of step.mistakes || []) {
    let hit = false;
    try { hit = m.when(v, run.p, run.A); } catch { hit = false; }
    if (hit) { message = typeof m.say === 'function' ? m.say(v, run.p, run.A) : m.say; break; }
  }
  const badSketch = bad.find(f => grades[f.id]);
  if (!message && badSketch) message = grades[badSketch.id].message;
  if (!message && bad.length === 1) {
    const f = bad[0];
    if (f.type === 'segments') {
      const n = a[f.id].filter((b, i) => !!b !== v[f.id][i]).length;
      message = `${n} stretch${n === 1 ? ' is' : 'es are'} wrong. Count the real poles and zeros to the right of each stretch.`;
    } else if (f.type === 'point') message = 'Not within graph-paper precision yet. Measure again.';
    else if (f.type === 'dir') message = 'That direction is off by more than a protractor reading. Measure again.';
    else if (f.type === 'number' || !f.type) message = genericMistake(v[f.id], a[f.id], f);
  }
  if (!message) message = `${fields.length - bad.length} of ${fields.length} right. Rework the red ${bad.length === 1 ? 'one' : 'ones'}.`;
  if (st.tries >= 2 && st.hints < (step.hints || []).length) message += ' A hint is free.';
  return { ok: false, results, message, grades };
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

// The right answer in the form the player would have entered it (the true locus stands in for a sketch).
export const rightRaw = (run, step) => Object.fromEntries(fieldsOf(step).map(f => [f.id, answerOf(run, f)]));

export function totals(run) {
  return run.steps.filter(s => !s.skipped).reduce((t, s) => ({ wrong: t.wrong + s.tries, hints: t.hints + s.hints, reveals: t.reveals + (s.revealed ? 1 : 0) }), { wrong: 0, hints: 0, reveals: 0 });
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
  const cur = run.finished ? null : run.level.steps[run.i];
  return {
    p: run.p, A: run.A, v, fin: run.finished, done: id => stepDone(run, id), skipped: id => stepSkipped(run, id),
    mode: run.mode, exam: run.mode === 'exam', current: cur ? cur.id : null,
    // What the player entered for a field in a finished step (to draw their sketch under the true locus, say).
    answer: fid => { for (const s of run.steps) if (s.done && s.values && fid in s.values) return s.values[fid]; return undefined; },
  };
}
