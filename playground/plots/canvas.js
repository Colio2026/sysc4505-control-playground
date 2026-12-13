// Canvas plotting helpers (ported from the A4 playground): a framed plot with axes, lines, markers and labels.
export const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

export function prep(cv, hWanted) {
  const dpr = window.devicePixelRatio || 1;
  if (!cv.dataset.h) cv.dataset.h = cv.getAttribute('height');
  const w = cv.clientWidth || 600, h = Math.round(hWanted || +cv.dataset.h);
  cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

export function nice(r) {
  const raw = (r[1] - r[0]) / 6, p = Math.pow(10, Math.floor(Math.log10(raw)));
  const s = [1, 2, 2.5, 5, 10].map(m => m * p).find(m => m >= raw), out = [];
  for (let v = Math.ceil(r[0] / s - 1e-9) * s; v <= r[1] + 1e-9; v += s) out.push(+v.toFixed(10));
  return out;
}

// Draw axes and grid. Returns the frame: X/Y map data to pixels, invX/invY map back.
// o: {logx, xticks, yticks, xfmt, xl, yl, equal}. equal: same scale on both axes (for the s-plane).
export function frame(cv, xr, yr, o = {}) {
  let L = 46, R = 12;
  const Tp = 10, B = 28;
  let hWanted = null;
  if (o.equal) {
    // Height that shows exactly this range at equal scale, between the canvas's own height and maxH.
    if (!cv.dataset.h) cv.dataset.h = cv.getAttribute('height');
    const pw0 = (cv.clientWidth || 600) - L - R, fit = pw0 * (yr[1] - yr[0]) / (xr[1] - xr[0]) + Tp + B;
    hWanted = Math.max(+cv.dataset.h, Math.min(o.maxH || 540, fit));
  }
  const { ctx, w, h } = prep(cv, hWanted);
  if (o.equal) {
    const pw = w - L - R, ph = h - Tp - B, ux = (xr[1] - xr[0]) / pw, uy = (yr[1] - yr[0]) / ph;
    if (ux > uy) { const m = (yr[0] + yr[1]) / 2, half = ux * ph / 2; yr = [m - half, m + half]; }
    else { const extra = pw - ph * (xr[1] - xr[0]) / (yr[1] - yr[0]); L += extra / 2; R += extra / 2; }   // narrower plot, centred
  }
  const logx = !!o.logx, fx = v => (logx ? Math.log10(v) : v);
  const X = v => L + (fx(v) - fx(xr[0])) / (fx(xr[1]) - fx(xr[0])) * (w - L - R);
  const Y = v => Tp + (yr[1] - v) / (yr[1] - yr[0]) * (h - Tp - B);
  const invX = px => { const t = (px - L) / (w - L - R) * (fx(xr[1]) - fx(xr[0])) + fx(xr[0]); return logx ? Math.pow(10, t) : t; };
  const invY = py => yr[1] - (py - Tp) / (h - Tp - B) * (yr[1] - yr[0]);
  ctx.font = '11px "JetBrains Mono", Consolas, monospace';
  const xt = o.bare ? [] : o.xticks || nice(xr), yt = o.bare ? [] : o.yticks || nice(yr);
  // Graph paper: faint minor lines between the labelled ones, so values can be read off as on paper.
  // On by default for the s-plane (equal) and for log axes (Bode); 2 to 9 in every decade on a log axis.
  if (!o.bare && (o.paper ?? (o.equal || logx))) {
    ctx.save(); ctx.strokeStyle = css('--grid'); ctx.globalAlpha = 1; ctx.lineWidth = 1;
    const vline = x => { ctx.beginPath(); ctx.moveTo(X(x), Tp); ctx.lineTo(X(x), h - B); ctx.stroke(); };
    const hline = y => { ctx.beginPath(); ctx.moveTo(L, Y(y)); ctx.lineTo(w - R, Y(y)); ctx.stroke(); };
    if (logx) {
      for (let dec = Math.floor(Math.log10(xr[0])); dec < Math.ceil(Math.log10(xr[1])); dec++) {
        for (let k = 2; k <= 9; k++) { const x = k * Math.pow(10, dec); if (x > xr[0] && x < xr[1]) vline(x); }
      }
    } else if (xt.length > 1) {
      const s = (xt[1] - xt[0]) / 5;
      for (let x = Math.ceil(xr[0] / s) * s; x < xr[1]; x += s) vline(x);
    }
    if (yt.length > 1) {
      const s = (yt[1] - yt[0]) / (o.logx ? 2 : 5);
      for (let y = Math.ceil(yr[0] / s) * s; y < yr[1]; y += s) hline(y);
    }
    ctx.restore();
  }
  // Labelled lines a step darker than the minor ones, as on printed graph paper.
  ctx.fillStyle = css('--muted'); ctx.strokeStyle = css('--line'); ctx.lineWidth = 1;
  xt.forEach(v => {
    ctx.beginPath(); ctx.moveTo(X(v), Tp); ctx.lineTo(X(v), h - B); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillText(o.xfmt ? o.xfmt(v) : +v.toFixed(3), X(v), h - B + 15);
  });
  yt.forEach(v => {
    ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(w - R, Y(v)); ctx.stroke();
    ctx.textAlign = 'right'; ctx.fillText(+v.toFixed(3), L - 5, Y(v) + 4);
  });
  ctx.strokeStyle = css('--axis'); ctx.lineWidth = 1.2;
  if (!o.bare && !logx && xr[0] < 0 && xr[1] > 0) { ctx.beginPath(); ctx.moveTo(X(0), Tp); ctx.lineTo(X(0), h - B); ctx.stroke(); }
  if (!o.bare && yr[0] < 0 && yr[1] > 0) { ctx.beginPath(); ctx.moveTo(L, Y(0)); ctx.lineTo(w - R, Y(0)); ctx.stroke(); }
  if (o.xl) { ctx.textAlign = 'right'; ctx.fillText(o.xl, w - R - 2, h - B - 5); }
  if (o.yl) { ctx.textAlign = 'left'; ctx.fillText(o.yl, L + 5, Tp + 11); }
  return { ctx, X, Y, invX, invY, w, h, L, R, Tp, B, xr, yr, logx, equal: !!o.equal, snaps: [] };
}

function clip(f) {
  f.ctx.save(); f.ctx.beginPath(); f.ctx.rect(f.L, f.Tp, f.w - f.L - f.R, f.h - f.Tp - f.B); f.ctx.clip();
}

export function line(f, xs, ys, col, wd = 2, dash = []) {
  const { ctx, X, Y } = f;
  clip(f);
  ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.setLineDash(dash); ctx.lineJoin = 'round'; ctx.beginPath();
  let st = false;
  xs.forEach((x, i) => {
    const y = ys[i];
    if (!isFinite(y) || !isFinite(x)) { st = false; return; }
    const px = X(x), py = Math.max(-1e4, Math.min(1e4, Y(y)));
    if (!st) { ctx.moveTo(px, py); st = true; } else ctx.lineTo(px, py);
  });
  ctx.stroke(); ctx.restore();
}

// Filled horizontal band between y0 and y1 (or vertical between x0 and x1 with o.vertical).
export function band(f, a, b, col, o = {}) {
  const { ctx, X, Y } = f;
  clip(f);
  ctx.globalAlpha = o.alpha ?? 0.14; ctx.fillStyle = col;
  if (o.vertical) ctx.fillRect(X(a), f.Tp, X(b) - X(a), f.h - f.Tp - f.B);
  else ctx.fillRect(f.L, Y(b), f.w - f.L - f.R, Y(a) - Y(b));
  ctx.restore();
}

// type: 'x' pole, 'o' zero, 'dot', 'target', 'sq'. Registered as a snap point for the measuring tool.
export function mark(f, re, im, type, col, size = 6) {
  const { ctx, X, Y } = f, x = X(re), y = Y(im);
  if (x < f.L - 8 || x > f.w - f.R + 8 || y < f.Tp - 8 || y > f.h - f.B + 8) return;
  f.snaps.push([re, im]);
  ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2;
  if (type === 'x') { ctx.beginPath(); ctx.moveTo(x - size, y - size); ctx.lineTo(x + size, y + size); ctx.moveTo(x + size, y - size); ctx.lineTo(x - size, y + size); ctx.stroke(); }
  else if (type === 'o') { ctx.beginPath(); ctx.arc(x, y, size, 0, 7); ctx.stroke(); }
  else if (type === 'dot') { ctx.beginPath(); ctx.arc(x, y, size - 1, 0, 7); ctx.fill(); }
  else if (type === 'sq') { ctx.fillRect(x - size + 1, y - size + 1, 2 * size - 2, 2 * size - 2); }
  else if (type === 'target') { ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(x, y, size + 5, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill(); }
  ctx.restore();
}

export function text(f, re, im, s, col, dx = 6, dy = -8, al = 'left') {
  const { ctx, X, Y } = f;
  ctx.save(); ctx.fillStyle = col; ctx.font = '11px "JetBrains Mono", Consolas, monospace'; ctx.textAlign = al;
  ctx.fillText(s, X(re) + dx, Y(im) + dy); ctx.restore();
}

// A centred note inside the plot, for "nothing to draw yet".
export function note(f, s) {
  const { ctx } = f;
  ctx.save(); ctx.fillStyle = css('--muted'); ctx.font = '13px Inter, "Segoe UI", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(s, (f.L + f.w - f.R) / 2, (f.Tp + f.h - f.B) / 2); ctx.restore();
}

// Arrow from (x0, y0) to (x1, y1) in data units.
export function arrow(f, x0, y0, x1, y1, col, wd = 2) {
  const { ctx, X, Y } = f, ax = X(x0), ay = Y(y0), bx = X(x1), by = Y(y1), th = Math.atan2(by - ay, bx - ax);
  ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = wd;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - 9 * Math.cos(th - 0.4), by - 9 * Math.sin(th - 0.4));
  ctx.lineTo(bx - 9 * Math.cos(th + 0.4), by - 9 * Math.sin(th + 0.4)); ctx.closePath(); ctx.fill(); ctx.restore();
}

// Arc showing an angle at (re, im) from a0 to a1 degrees (measured counter-clockwise from the +real axis).
export function angleArc(f, re, im, a0, a1, col, r = 18) {
  const { ctx, X, Y } = f;
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath();
  ctx.arc(X(re), Y(im), r, -a0 * Math.PI / 180, -a1 * Math.PI / 180, a1 > a0);
  ctx.stroke(); ctx.restore();
}

// The two rays of constant damping ratio, drawn out to the left edge.
export function zetaRay(f, zeta, col) {
  const th = Math.acos(zeta), Lr = Math.max(Math.abs(f.xr[0]), Math.abs(f.yr[1])) * 2;
  line(f, [0, -Lr * Math.cos(th)], [0, Lr * Math.sin(th)], col, 1, [4, 4]);
  line(f, [0, -Lr * Math.cos(th)], [0, -Lr * Math.sin(th)], col, 1, [4, 4]);
}

// Circle of radius r about the origin (constant natural frequency).
export function wnCircle(f, r, col) {
  const xs = [], ys = [];
  for (let i = 0; i <= 120; i++) { xs.push(r * Math.cos(i * Math.PI / 60)); ys.push(r * Math.sin(i * Math.PI / 60)); }
  line(f, xs, ys, col, 1, [2, 4]);
}

// Locus branches (lists of [re, im]) as lines, broken where a branch jumps.
export function drawBranches(f, branches, col, wd = 2.5, jump = 0.6) {
  branches.forEach(b => {
    let seg = [b[0]];
    const flush = () => { line(f, seg.map(p => p[0]), seg.map(p => p[1]), col, wd); };
    for (let i = 1; i < b.length; i++) {
      if (Math.hypot(b[i][0] - b[i - 1][0], b[i][1] - b[i - 1][1]) > jump) { flush(); seg = []; }
      seg.push(b[i]);
    }
    flush();
  });
}

// Time plot: series = [{y, col, w, dash}] on a shared time axis. Auto y-range, clamped to o.clamp = [lo, hi].
export function timePlot(cv, T, series, o = {}) {
  let lo = o.lo ?? 0, hi = o.hi ?? 1.2;
  const [cl, ch] = o.clamp || [-5, 8];
  series.forEach(s => s.y.forEach(v => { if (isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }));
  hi = Math.min(hi + 0.08 * (hi - lo), ch); lo = Math.max(lo < 0 ? lo - 0.08 * (hi - lo) : lo, cl);
  const f = frame(cv, [T[0], T[T.length - 1]], [lo, hi], { xl: o.xl || 't (s)', yl: o.yl });
  series.forEach(s => line(f, s.x || T, s.y, s.col, s.w || 2, s.dash || []));
  return f;
}

// ---------------- polar patterns (ELEC 4503) ----------------
// A radiation pattern in a plane containing the z axis, drawn the way the course sketches it: +z up, theta measured
// from +z, the right half is phi = 0 and the left half its mirror. Radius 1 = the pattern's maximum.
export function polarFrame(cv, o = {}) {
  const f = frame(cv, [-1.18, 1.18], [-1.18, 1.18], { equal: true, bare: true, maxH: o.maxH || 420 });
  const { ctx, X, Y } = f;
  ctx.save();
  ctx.strokeStyle = css('--grid'); ctx.lineWidth = 1;
  for (const r of [0.25, 0.5, 0.75, 1]) { ctx.beginPath(); ctx.arc(X(0), Y(0), X(r) - X(0), 0, 7); ctx.stroke(); }
  ctx.fillStyle = css('--muted'); ctx.font = '11px "JetBrains Mono", Consolas, monospace'; ctx.textAlign = 'center';
  for (let d = 0; d < 360; d += 30) {
    const t = d * Math.PI / 180, sx = Math.sin(t), cy = Math.cos(t);
    ctx.strokeStyle = d % 90 ? css('--grid') : css('--line');
    ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(sx), Y(cy)); ctx.stroke();
    const lab = d <= 180 ? d : 360 - d;
    ctx.fillText(`${lab}°`, X(1.1 * sx), Y(1.1 * cy) + 4);
  }
  // The radial scale: rings at 0.5 and 1 of the maximum, labelled just below the right-hand horizontal spoke.
  ctx.font = '10px "JetBrains Mono", Consolas, monospace';
  for (const r of [0.5, 1]) ctx.fillText(String(r), X(r) - 9, Y(0) + 12);
  ctx.textAlign = 'left';
  (o.rLabel || ['radius =', 'value ÷ max']).forEach((s, i) => ctx.fillText(s, X(-1.17), Y(1.17) + 10 + 12 * i));
  ctx.font = '11px "JetBrains Mono", Consolas, monospace';
  ctx.fillStyle = css('--axis');
  ctx.fillText(o.axisLabel || 'z', X(0) + 5, Y(1.16) + 4);
  ctx.restore();
  f.polar = true;
  return f;
}

// Draw r(theta) (theta in radians from +z, 0..pi) on a polar frame, both halves. r is clipped to [0, 1].
export function polarCurve(f, r, col, wd = 2.2, dash = []) {
  const xs = [], ys = [];
  for (let i = 0; i <= 720; i++) {
    const t = (2 * Math.PI * i) / 720, tt = t <= Math.PI ? t : 2 * Math.PI - t;
    const v = Math.max(0, Math.min(1, r(tt)));
    xs.push(v * Math.sin(t)); ys.push(v * Math.cos(t));
  }
  line(f, xs, ys, col, wd, dash);
}

// ---------------- Smith chart (ELEC 4503) ----------------
const SMITH_R = [0.2, 0.4, 0.6, 0.8, 1, 1.5, 2, 3, 5];
const SMITH_X = [0.2, 0.4, 0.6, 0.8, 1, 1.5, 2, 3, 5];
// The Gamma-plane with the constant-r circles and constant-x arcs. Points are plotted in Gamma coordinates.
export function smithFrame(cv, o = {}) {
  const f = frame(cv, [-1.12, 1.12], [-1.12, 1.12], { equal: true, bare: true, maxH: o.maxH || 420 });
  const { ctx, X, Y } = f, R = X(1) - X(0);
  ctx.save();
  const circle = (cx, cy, rad, col, w = 1) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(X(cx), Y(cy), rad * R, 0, 7); ctx.stroke(); };
  // Clip to the unit circle for the grid.
  ctx.beginPath(); ctx.arc(X(0), Y(0), R, 0, 7); ctx.clip();
  // A paper-like grid: every value the practice problems need is printed (0.4 was missing before).
  for (const r of SMITH_R) circle(r / (1 + r), 0, 1 / (1 + r), r === 1 ? css('--line') : css('--grid'), r === 1 ? 1.4 : 1);
  for (const x of SMITH_X) for (const sg of [1, -1]) circle(1, sg / x, 1 / x, x === 1 ? css('--line') : css('--grid'), x === 1 ? 1.4 : 1);
  ctx.strokeStyle = css('--line'); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(X(-1), Y(0)); ctx.lineTo(X(1), Y(0)); ctx.stroke();
  ctx.restore();
  circle(0, 0, 1, css('--axis'), 1.6);
  ctx.save();
  ctx.fillStyle = css('--muted'); ctx.font = '9px "JetBrains Mono", Consolas, monospace'; ctx.textAlign = 'center';
  for (const r of [0, ...SMITH_R]) ctx.fillText(String(r), X((r - 1) / (r + 1)) + (r === 0 ? 7 : 0), Y(0) - 3);
  for (const x of SMITH_X) for (const sg of [1, -1]) {
    const g = [(x * x - 1) / (x * x + 1), (sg * 2 * x) / (x * x + 1)];   // where the x arc meets the rim
    ctx.fillText(`${sg > 0 ? '+' : '−'}j${x}`, X(1.07 * g[0]), Y(1.07 * g[1]) + 4);
  }
  ctx.textAlign = 'left'; ctx.fillStyle = css('--axis');
  ctx.fillText('← toward generator (clockwise)', X(-1.1), Y(-1.08));
  ctx.restore();
  f.smith = true;
  return f;
}

// A circle of constant |Gamma| (constant VSWR) on a Smith frame.
export function gammaCircle(f, rad, col, wd = 1.4, dash = [5, 4]) {
  const xs = [], ys = [];
  for (let i = 0; i <= 240; i++) { const t = (2 * Math.PI * i) / 240; xs.push(rad * Math.cos(t)); ys.push(rad * Math.sin(t)); }
  line(f, xs, ys, col, wd, dash);
}
