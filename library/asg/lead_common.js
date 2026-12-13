// Shared by the lead / lead-lag levels of the assignments set (a4q2, a4q3, a5q4): the hand-working snippets of the
// angle and magnitude conditions, the bisector geometry (Prof. Schwartz, notes p.59-61) and a loop with a feedback block.
import { n, nt, dg, rad, deg, C, angleFrom, cabs, csub, line, text } from '../../playground/kit.js';

const r = String.raw;

// A square with a negative number in brackets.
export const sq = x => (x < 0 ? `(${n(x)})^2` : `${n(x)}^2`);
// The protractor angle of the vector (dx, dy), dy > 0, written as the tan^-1 the hand working uses.
export const angTex = (dx, dy) => (Math.abs(dx) < 1e-9 ? r`\text{straight up}`
  : dx > 0 ? r`\tan^{-1}\dfrac{${n(dy)}}{${n(dx)}}` : r`180^\circ-\tan^{-1}\dfrac{${n(dy)}}{${n(-dx)}}`);
// Pythagoras for the distance from a real point to s1: horizontal dx, vertical dy.
export const distTex = (dx, dy, d) => (Math.abs(dx) < 1e-9 ? r`${n(dy)}` : r`\sqrt{${sq(dx)}+${sq(dy)}}=${n(d)}`);
// The horizontal and vertical legs from the real point -c to s1 = -sig + j wd.
export const legs = (c, sig, wd) => [c - sig, wd];

// Where a ray from s1 at angle g (degrees, pointing below the axis) meets the real axis: the distance left of 0.
export const hitAxis = (s1, g) => { const t = s1[1] / -Math.sin(rad(g)); return -(s1[0] + t * Math.cos(rad(g))); };

// Prof. Schwartz's bisector construction for a lead that adds phi at s1: the bisector of the angle between the
// leftward horizontal through s1 and the line s1 -> 0; zero and pole phi/2 either side of it.
export function bisector(s1, phi) {
  const toOrigin = deg(Math.atan2(-s1[1], -s1[0])), bis = (toOrigin - 180) / 2;
  const z = hitAxis(s1, bis + phi / 2), pp = hitAxis(s1, bis - phi / 2);
  return { toOrigin, bis, z, pp, thz: angleFrom(C(-z), s1), thp: angleFrom(C(-pp), s1) };
}

// Distance from the real point -c to s1.
export const distTo = (c, s1) => cabs(csub(s1, C(-c)));

// A dashed ray from the real point x to s1 with its angle printed at the foot.
export function ray(f, x, s1, col, digits = 3) {
  line(f, [x, s1[0]], [0, s1[1]], col, 1.2, [5, 3]);
  text(f, x, 0, `${nt(angleFrom(C(x), s1), digits)}°`, col, 4, 16);
}

// The bisector construction lines on the s-plane (shown while the bisector is being found and after).
export function bisectorLines(f, s1, bis, vwLeft, col, done) {
  line(f, [s1[0], vwLeft], [s1[1], s1[1]], col, 1.2, [6, 4]);
  line(f, [s1[0], 0], [s1[1], 0], col, 1.2, [6, 4]);
  if (done) { const g = rad(bis), L = s1[1] / -Math.sin(g); line(f, [s1[0], s1[0] + L * Math.cos(g)], [s1[1], 0], col, 1.6); }
}

// Closed-loop poles as plain text.
export const polesText = rs => rs.map(q => (Math.abs(q[1]) < 1e-7 ? nt(q[0], 3) : `${nt(q[0], 3)}${q[1] < 0 ? '−' : '+'}j${nt(Math.abs(q[1]), 3)}`)).join(',  ');

// A negative-feedback loop with a block in the feedback path: R -> (+/-) -> blocks... -> C, H back from the output.
export function loopH({ blocks, H, input = 'R(s)', output = 'C(s)', topLabels = [], hLabel = '' }) {
  const y = 50, gap = 34, CW = 7.6;
  let x = 14, s = '';
  s += dg.txt(x, y + 5, input, { anchor: 'start' });
  x += input.length * CW + 6;
  const sx = x + gap + 11;
  s += dg.wire([[x, y], [sx - 11, y]]) + dg.sumj(sx, y, { l: '+', b: '−' });
  let from = sx + 11; x = from;
  blocks.forEach((lab, k) => {
    const w = dg.blockW(lab), b = dg.block(x + gap + w / 2, y, lab);
    s += dg.wire([[from, y], [b.l, y]]) + b.svg;
    if (topLabels[k]) s += dg.txt((b.l + b.r) / 2, b.t - 8, topLabels[k], { size: 12 });
    from = b.r; x = b.r;
  });
  const tap = x + 30, end = tap + 44, fy = y + 78;
  s += dg.wire([[from, y], [end, y]]) + dg.dot(tap, y) + dg.txt(end + 6, y + 5, output, { anchor: 'start' });
  const hb = dg.block((sx + tap) / 2, fy, H);
  s += dg.wire([[tap, y], [tap, fy], [hb.r, fy]]) + hb.svg + dg.wire([[hb.l, fy], [sx, fy], [sx, y + 11]]);
  if (hLabel) s += dg.txt((hb.l + hb.r) / 2, hb.b + 16, hLabel, { size: 12 });
  const W = end + output.length * CW + 16;
  return dg.svgOpen(W, fy + 40) + s + dg.svgClose;
}
