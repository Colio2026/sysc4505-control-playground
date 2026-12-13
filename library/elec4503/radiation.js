// Shared by the ELEC 4503 radiation levels (chapter 4): their sheet lines, the sheet quotes and integrals their
// workings repeat, and two plots. Every formula a chapter-4 step uses is a line of the final's sheet (owner, 2026-12-12).
// Each formula is a function so every step gets its own object (the library annotates formula objects in place).
import { frame, line, text, note, css, nt } from '../../playground/kit.js';

const r = String.raw;

export const FU = () => ({ sheet: 'rad.u', near: ['rad.pave', 'rad.dmax', 'rad.prad'] });
export const FPAVE = () => ({ sheet: 'rad.pave', near: ['rad.h', 'rad.u', 'tl.power'] });
export const FPRAD = () => ({ sheet: 'rad.prad', near: ['rad.u', 'rad.rrad', 'c.domega'] });
export const FD = () => ({ sheet: 'rad.dmax', near: ['rad.u', 'rad.eff', 'rad.prad'] });
export const FUMAX = () => ({ sheet: 'rad.dmax', near: ['rad.eff', 'rad.prad', 'rad.rrad'] });
export const FDTH = () => ({ sheet: 'rad.u', near: ['rad.dmax', 'rad.eff', 'rad.pave'] });
export const FRRAD = () => ({ sheet: 'rad.rrad', near: ['rad.prad', 'tl.power', 'rad.dmax'] });
export const FEFF = () => ({ sheet: 'rad.eff', near: ['rad.dmax', 'rad.far', 'tl.loss'] });
export const FH = () => ({ sheet: 'rad.h', near: ['rad.pave', 'rad.u', 'c.eta'] });
export const FTRIG = () => ({ sheet: 'c.trig', near: ['c.domega', 'int.sin2cos', 'int.onecos'] });
export const FBETA = () => ({ sheet: 'c.lambda', near: ['c.consts', 'c.eta', 'wg.vel'] });
export const FDB = () => ({ sheet: 'c.db', near: ['c.dbm', 'c.s11', 'friis.lfs'] });

// The sheet lines as the workings quote them ("Formulas used").
export const Q = {
  pave: r`\(\mathcal{P}_{\text{ave}}=\dfrac{|E_s|^2}{2\eta}\) (sheet §4)`,
  u: r`\(U=r^2\mathcal{P}_{\text{ave}}\) (sheet §4)`,
  d: r`\(D(\theta,\phi)=\dfrac{4\pi U}{P_{\text{rad}}}\) (sheet §4)`,
  prad: r`\(P_{\text{rad}}=\displaystyle\int_0^{2\pi}\!\!\int_0^{\pi}\mathcal{P}_{\text{ave}}\,r^2\sin\theta\,d\theta\,d\phi\) (sheet §4)`,
  rrad: r`\(P_{\text{rad}}=\tfrac12I_0^2R_{\text{rad}}\) so \(R_{\text{rad}}=2P_{\text{rad}}/I_0^2\) (sheet §4)`,
  dmax: r`\(D_{\max}=\dfrac{4\pi U_{\max}}{P_{\text{rad}}}\) (sheet §4)`,
  eff: r`efficiency \(\eta_r=P_{\text{rad}}/P_{\text{in}}\) (sheet §4)`,
  h: r`\(\mathbf{H}_s=\hat{\mathbf{a}}_r\times\mathbf{E}_s/\eta\) (so \(E_\theta=\eta H_\phi\)) (sheet §4)`,
  trig: r`\(\cos A\cos B=\tfrac12[\cos(A-B)+\cos(A+B)]\) (sheet §1)`,
  beta: r`\(\beta=2\pi/\lambda\) (sheet §1)`,
  db: r`\(G_{\text{dB}}=10\log_{10}G\) (sheet §1)`,
};

// Work lines for the theta integral of sin^3 (u = cos theta), from the integrand to 4/3.
// Each identity, substitution and antiderivative is named on its own line before the line that uses it (owner, 2026-12-12).
export const PYTH = r`identity \(\sin^2\theta+\cos^2\theta=1\ \Rightarrow\ \sin^2\theta=1-\cos^2\theta\)`;
export const USUB = r`substitute \(u=\cos\theta\): \(du=-\sin\theta\,d\theta\); \(\theta=0\to u=1\), \(\theta=\pi\to u=-1\)`;
export const POWER = r`antiderivative (power rule): \(\displaystyle\int u^k\,du=\dfrac{u^{k+1}}{k+1}\)`;
export const sin3Work = () => [
  PYTH,
  r`\(\sin^3\theta=\sin^2\theta\,\sin\theta=(1-\cos^2\theta)\sin\theta\)`,
  USUB,
  r`\(\displaystyle\int_0^{\pi}\sin^3\theta\,d\theta=\int_{1}^{-1}(1-u^2)(-du)=\int_{-1}^{1}(1-u^2)\,du\)`,
  POWER,
  r`\(\displaystyle\int_{-1}^{1}(1-u^2)\,du=\left[u-\dfrac{u^3}{3}\right]_{-1}^{1}\)`,
  r`\(=\left(1-\dfrac13\right)-\left(-1+\dfrac13\right)=\dfrac23+\dfrac23=\dfrac43\)`,
];

// Work lines for the integral of sin^2 x over [0, pi], with sin^2 from the sheet's identity; x is TeX (\theta or \phi).
export const sin2Work = x => [
  r`sheet identity with \(A=B=${x}\): \(\cos^2${x}=\tfrac12[\cos0+\cos2${x}]=\tfrac12(1+\cos2${x})\)`,
  r`identity \(\sin^2${x}+\cos^2${x}=1\ \Rightarrow\ \sin^2${x}=1-\cos^2${x}\)`,
  r`\(\sin^2${x}=1-\tfrac12(1+\cos2${x})=\tfrac12(1-\cos2${x})\)`,
  r`\(\displaystyle\int_0^{\pi}\sin^2${x}\,d${x}=\int_0^{\pi}\dfrac{1-\cos2${x}}{2}\,d${x}\)`,
  r`antiderivative: \(\displaystyle\int\cos2${x}\,d${x}=\dfrac{\sin2${x}}{2}\)`,
  r`\(\displaystyle\int_0^{\pi}\dfrac{1-\cos2${x}}{2}\,d${x}=\left[\dfrac{${x}}{2}-\dfrac{\sin2${x}}{4}\right]_0^{\pi}\)`,
  r`\(=\left(\dfrac{\pi}{2}-\dfrac{\sin2\pi}{4}\right)-(0-0)=\dfrac{\pi}{2}\)`,
];

// Integrals that come up again and again (the player may type the fraction).
export const SIN_POW = { 1: 2, 2: Math.PI / 2, 3: 4 / 3, 4: (3 * Math.PI) / 8, 5: 16 / 15 };     // integral of sin^n over [0, pi]

// The integrand of P_rad against theta (or phi), with the area under it shaded: the radiated power is that area
// times the other integral. g(deg) -> value; o: {x: [lo, hi] deg, shade: [a, b] deg, xl, yl, note, label}.
export function areaPlot(cv, g, o = {}) {
  const [lo, hi] = o.x || [0, 180], xs = Array.from({ length: 361 }, (_, i) => lo + ((hi - lo) * i) / 360), ys = xs.map(g);
  const top = Math.max(1e-12, ...ys) * 1.2;
  const f = frame(cv, [lo, hi], [0, top], { xl: o.xl || 'θ (degrees)', yl: o.yl || '' });
  if (o.note) { note(f, o.note); return f; }
  const [a, b] = o.shade || [lo, hi], { ctx, X, Y } = f;
  ctx.save(); ctx.fillStyle = css('--c'); ctx.globalAlpha = 0.22; ctx.beginPath(); ctx.moveTo(X(a), Y(0));
  xs.forEach((x, i) => { if (x >= a && x <= b) ctx.lineTo(X(x), Y(ys[i])); });
  ctx.lineTo(X(b), Y(0)); ctx.closePath(); ctx.fill(); ctx.restore();
  line(f, xs, ys, css('--a'), 2.4);
  if (o.label) text(f, (a + b) / 2, top * 0.9, o.label, css('--c'), 0, 0, 'center');
  return f;
}

// A pattern in the x-y plane (theta = 90 deg) against phi: 0 deg along +x (right), 90 deg along +y (up).
// rho(phi rad) in [0, 1]; o: {note, mark: [deg]}.
export function azimuthPlot(cv, rho, o = {}) {
  const f = frame(cv, [-1.18, 1.18], [-1.18, 1.18], { equal: true, bare: true, maxH: o.maxH || 360 });
  const { ctx, X, Y } = f;
  ctx.save(); ctx.strokeStyle = css('--grid'); ctx.lineWidth = 1;
  for (const rr of [0.25, 0.5, 0.75, 1]) { ctx.beginPath(); ctx.arc(X(0), Y(0), X(rr) - X(0), 0, 7); ctx.stroke(); }
  ctx.fillStyle = css('--muted'); ctx.font = '11px "JetBrains Mono", Consolas, monospace'; ctx.textAlign = 'center';
  for (let d = 0; d < 360; d += 30) {
    const t = (d * Math.PI) / 180;
    ctx.strokeStyle = d % 90 ? css('--grid') : css('--line');
    ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(Math.cos(t)), Y(Math.sin(t))); ctx.stroke();
    ctx.fillText(`${d}°`, X(1.1 * Math.cos(t)), Y(1.1 * Math.sin(t)) + 4);
  }
  ctx.fillStyle = css('--axis'); ctx.textAlign = 'left';
  ctx.fillText('x', X(1.13), Y(0) - 6); ctx.fillText('y', X(0) + 5, Y(1.15));
  ctx.restore();
  if (o.note) { note(f, o.note); return f; }
  const xs = [], ys = [];
  for (let i = 0; i <= 720; i++) { const t = (2 * Math.PI * i) / 720, v = Math.max(0, Math.min(1, rho(t))); xs.push(v * Math.cos(t)); ys.push(v * Math.sin(t)); }
  line(f, xs, ys, css('--a'), 2.4);
  for (const d of o.mark || []) { const t = (d * Math.PI) / 180; line(f, [0, Math.cos(t)], [0, Math.sin(t)], css('--c'), 1.3, [4, 3]); text(f, Math.cos(t), Math.sin(t), `${nt(d, 3)}°`, css('--c'), 4, -4); }
  return f;
}
