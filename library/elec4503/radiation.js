// Shared by the ELEC 4503 radiation levels (chapter 4): the formulas that are NOT on the midterm sheet, and two plots.
// Each formula is a function so every step gets its own object (the library annotates formula objects in place).
import { frame, line, text, note, css, nt } from '../../playground/kit.js';

const r = String.raw;

export const FU = () => ({ name: 'Radiation intensity from the far field', tex: r`U(\theta,\phi)=\frac{r^2|E|^2}{2[[\eta]]}`, wrong: [r`\mu_0`, r`\varepsilon_0`, '377^2'] });
export const FPAVE = () => ({ name: 'Power density and intensity', tex: r`\mathcal{P}_{\text{ave}}=\frac{|E|^2}{2\eta},\qquad U=[[r^2]]\,\mathcal{P}_{\text{ave}}`, wrong: ['r', r`4\pi r^2`, r`1/r^2`] });
export const FPRAD = () => ({ name: 'Radiated power', tex: r`P_{\text{rad}}=\int_0^{2\pi}\!\!\int_0^{\pi}U\,[[\sin\theta]]\,d\theta\,d\phi`, wrong: [r`\cos\theta`, r`\sin^2\theta`, 'r^2'] });
export const FUAVE = () => ({ name: 'Average intensity', tex: r`U_{\text{ave}}=\frac{P_{\text{rad}}}{[[4\pi]]}`, wrong: [r`2\pi`, r`\pi`, r`4\pi r^2`] });
export const FD = () => ({ name: 'Directivity', tex: r`D=\frac{4\pi\,[[U_{\max}]]}{P_{\text{rad}}}=\frac{U_{\max}}{U_{\text{ave}}}`, wrong: [r`U_{\text{ave}}`, r`P_{\text{rad}}`, r`U_{\min}`] });
export const FDTH = () => ({ name: 'Directive gain', tex: r`D(\theta,\phi)=\frac{4\pi\,[[U(\theta,\phi)]]}{P_{\text{rad}}}`, wrong: [r`U_{\max}`, r`P_{\text{rad}}`, r`\mathcal{P}_{\text{ave}}`] });
export const FRRAD = () => ({ name: 'Radiation resistance', tex: r`R_{\text{rad}}=\frac{2\,[[P_{\text{rad}}]]}{|I_0|^2}`, wrong: [r`U_{\max}`, r`P_{\text{in}}`, r`D`] });
export const FEFF = () => ({ name: 'Radiation efficiency', tex: r`e_{cd}=\frac{R_{\text{rad}}}{R_{\text{rad}}+[[R_{\text{ohm}}]]}`, wrong: [r`R_{\text{in}}`, 'Z_0', r`X_{\text{in}}`] });
export const FRHERTZ = () => ({ name: 'Hertzian dipole: radiation resistance', tex: r`R_{\text{rad}}=80\pi^2\left(\frac{dl}{\lambda}\right)^{[[2]]}`, wrong: ['1', '3', '1/2'] });
export const FH = () => ({ name: 'Far-field H from E', tex: r`\mathbf{H}=\frac{\hat{\mathbf{a}}_r\times\mathbf{E}}{[[\eta]]},\qquad E_\theta\ \to\ H_\phi=\frac{E_\theta}{\eta}`, wrong: [r`\mu_0`, 'r', r`\eta^2`] });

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
