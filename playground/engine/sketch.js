// Grading a freehand root-locus sketch against the true locus. Pure functions, no DOM.
//
// strokes:  what the player drew, [[ [re, im], ... ], ...]
// branches: the true locus, as locusBranches() returns it (one list of points per branch)
// view:     the visible window {x: [lo, hi], y: [lo, hi]}; only what is on screen is graded
//
// A sketch passes when most of what was drawn lies on the locus (near) and every visible branch is mostly drawn (cover).

const NEAR_MIN = 0.75, COVER_MIN = 0.6;

// Points spaced about `step` apart along a polyline. Gaps longer than `jump` split it (a branch jumping across the plot).
function resample(line, step, jump = Infinity) {
  const out = [];
  for (let i = 0; i < line.length; i++) {
    const p = line[i];
    if (!p || !isFinite(p[0]) || !isFinite(p[1])) continue;
    if (!out.length || i === 0) { out.push([p[0], p[1]]); continue; }
    const q = line[i - 1];
    const L = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (L > jump) { out.push(null, [p[0], p[1]]); continue; }      // null marks a break
    const n = Math.max(1, Math.ceil(L / step));
    for (let k = 1; k <= n; k++) out.push([q[0] + (p[0] - q[0]) * k / n, q[1] + (p[1] - q[1]) * k / n]);
  }
  return out;
}

// A uniform grid of buckets, so "is anything within d of this point" costs a few lookups instead of a full scan.
function index(points, d) {
  const cells = new Map(), key = (i, j) => `${i},${j}`;
  for (const p of points) {
    const k = key(Math.floor(p[0] / d), Math.floor(p[1] / d));
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(p);
  }
  return p => {
    const i = Math.floor(p[0] / d), j = Math.floor(p[1] / d);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      for (const q of cells.get(key(a, b)) || []) if (Math.hypot(p[0] - q[0], p[1] - q[1]) <= d) return true;
    }
    return false;
  };
}

const fmt = x => { const v = Math.abs(x) < 0.005 ? 0 : x; return (v < 0 ? '−' : '') + Math.abs(v).toFixed(Math.abs(v) >= 10 ? 0 : 1); };
const fmtPt = p => (Math.abs(p[1]) < 0.05 ? fmt(p[0]) : `${fmt(p[0])} ${p[1] < 0 ? '−' : '+'} j${fmt(Math.abs(p[1])).replace('−', '')}`);

// "the branch from −2 + j2 heading off at about −135°" / "... running along the real axis toward −∞".
function describe(branch) {
  const a = branch[0], b = branch[branch.length - 1], c = branch[Math.max(0, Math.floor(branch.length * 0.85))];
  const ang = Math.atan2(b[1] - c[1], b[0] - c[0]) * 180 / Math.PI;
  const onAxis = Math.abs(b[1]) < 0.05 && Math.abs(c[1]) < 0.05;
  const where = onAxis ? `along the real axis toward ${b[0] < a[0] ? '−∞' : '+∞'}` : `heading off at about ${Math.round(ang / 5) * 5}°`;
  return `the branch from ${fmtPt(a)} ${where}`;
}

export function scoreSketch(strokes, branches, view, opts = {}) {
  const span = Math.max(view.x[1] - view.x[0], view.y[1] - view.y[0]);
  const d = opts.d ?? 0.04 * span, step = span / 300;
  const inView = p => p && p[0] >= view.x[0] && p[0] <= view.x[1] && p[1] >= view.y[0] && p[1] <= view.y[1];
  const drawn = (strokes || []).flatMap(s => resample(s, step)).filter(inView);
  if (drawn.length < 15) return { ok: false, incomplete: true, near: 0, cover: [], missing: [], message: 'Draw the locus on the plot first.' };

  // The true locus, split where a branch jumps, clipped to the window; very short visible pieces are not graded.
  const pieces = [];
  for (const br of branches) {
    let cur = [];
    for (const p of resample(br, step, 0.15 * span)) {
      if (inView(p)) cur.push(p);
      else { if (cur.length) pieces.push(cur); cur = []; }
    }
    if (cur.length) pieces.push(cur);
  }
  const graded = pieces.filter(pc => pc.length * step >= 0.06 * span);
  const nearLocus = index(pieces.flat(), d), nearSketch = index(drawn, d);

  const hits = drawn.map(nearLocus), near = hits.filter(Boolean).length / drawn.length;
  const cover = graded.map(pc => pc.filter(nearSketch).length / pc.length);
  const missing = graded.filter((_, i) => cover[i] < COVER_MIN).map(describe);
  const ok = near >= NEAR_MIN && missing.length === 0;

  let message = '';
  if (!ok) {
    const parts = [];
    if (near < NEAR_MIN) {
      const off = drawn.filter((_, i) => !hits[i]);
      const cx = off.reduce((s, p) => s + p[0], 0) / off.length, cy = off.reduce((s, p) => s + p[1], 0) / off.length;
      parts.push(`${Math.round(100 * (1 - near))}% of what you drew is off the locus, mostly around ${fmtPt([cx, cy])}.`);
    }
    if (missing.length) parts.push(`Not drawn yet: ${missing.slice(0, 3).join('; ')}.`);
    message = parts.join(' ');
  }
  return { ok, incomplete: false, near, cover, missing, message };
}
