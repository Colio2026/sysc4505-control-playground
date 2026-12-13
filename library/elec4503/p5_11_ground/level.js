// ELEC 4503 practice 5.11: two-ray propagation over flat ground (Γ = −1), the lowest receiver height that maximizes the signal.
import { F, Pt, W, n, nt, pick, frame, line, text, note, mark, css } from '../../../playground/kit.js';
import { C } from '../links.js';

const r = String.raw;
const near = (x, y) => Number.isFinite(x) && Math.abs(x - y) < 0.02 * Math.abs(y);

function solve(p) {
  const lam = C / p.f, dpm = (2 * p.h1) / p.d, delta = lam / 2, h2 = (lam * p.d) / (4 * p.h1);
  return { lam, k: (2 * Math.PI) / lam, dpm, delta, h2, hmax: Math.ceil(3.2 * h2) };
}
// Received voltage relative to the direct ray alone, Γ = −1.
const volt = (p, A, h) => Math.abs(2 * Math.sin((2 * Math.PI * p.h1 * h) / (A.lam * p.d)));

// Side view of the link: Tx at x = 0, Rx at x = d, heights exaggerated. o: { h1, h2, d, known (label h2 with its value), rays }.
function sideView(cv, o) {
  const H = Math.max(o.h1, o.h2) * 1.5;
  const f = frame(cv, [-0.08 * o.d, 1.08 * o.d], [-H, H], { xticks: [], yticks: [], xl: `d = ${nt(o.d / 1000, 3)} km (heights exaggerated)` });
  const { ctx, X, Y } = f;
  ctx.save(); ctx.strokeStyle = css('--axis'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X(f.xr[0]), Y(0)); ctx.lineTo(X(f.xr[1]), Y(0)); ctx.stroke(); ctx.restore();
  text(f, o.d * 0.85, 0, 'flat ground, Γ = −1', css('--muted'), 0, 16, 'center');
  const tower = (x, h, lbl, al) => { line(f, [x, x], [0, h], css('--muted'), 2); mark(f, x, h, 'dot', css('--a'), 5); text(f, x, h, lbl, css('--axis'), al === 'right' ? -6 : 6, -8, al); };
  tower(0, o.h1, `Tx  h1 = ${nt(o.h1, 3)} m`, 'left');
  tower(o.d, o.h2, o.known ? `Rx  h2 = ${nt(o.h2, 3)} m` : 'Rx  h2 = ?', 'right');
  if (o.rays) {
    const xg = (o.d * o.h1) / (o.h1 + o.h2);
    line(f, [0, o.d], [o.h1, o.h2], css('--a'), 1.6); text(f, o.d * 0.5, (o.h1 + o.h2) / 2, 'R1 direct', css('--a'), 0, -8, 'center');
    line(f, [0, xg, o.d], [o.h1, 0, o.h2], css('--b'), 1.6, [5, 3]); text(f, xg, 0, 'R2 reflected', css('--b'), 0, 16, 'center');
    line(f, [0, xg], [-o.h1, 0], css('--muted'), 1, [2, 3]);
    mark(f, 0, -o.h1, 'o', css('--muted'), 4); text(f, 0, -o.h1, 'image at −h1', css('--muted'), 10, 14);
  }
  return f;
}

export default {
  id: 'p5_11',
  title: 'Effect of ground reflection',
  source: 'Practice §5 Prob 11',
  tagline: 'Over flat ground the receiver hears the transmitter twice; the height decides whether the two copies add or cancel.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { f: 1800e6, h1: 8.33, d: 1e3 },
    remix: rng => {
      const p = { f: pick(rng, [900e6, 1800e6, 2400e6]), h1: pick(rng, [5, 8.33, 10, 12.5, 15, 20, 25]), d: pick(rng, [0.5, 1, 2]) * 1e3 };
      const h2 = solve(p).h2;
      return h2 >= 1.5 && h2 <= 30 ? p : null;
    },
  },
  key: { h2: 5 },
  solve,

  problem: p => r`<p>A cellular telephone transmit antenna operating at ${nt(p.f / 1e6, 4)} MHz is located at a height \(h_1=${n(p.h1)}\) m above flat ground,
    whose reflection coefficient may be approximated as \(\Gamma=-1\). If the distance to the receiver is \(d=${nt(p.d / 1000, 3)}\) km,
    find the smallest receiver antenna height \(h_2\) that maximizes the received signal voltage.
    (For \(d\gg h_1,h_2\), the ground-reflected path is longer than the direct path by \(\Delta\approx2h_1h_2/d\).)</p>`,

  intro: r`Over flat ground a receiver gets two copies of the signal: the direct ray, and one reflected off the ground, which seems to come from an image antenna at \(-h_1\).
    At grazing incidence the ground reflects with \(\Gamma\approx-1\), so the reflected copy arrives flipped: if the two paths were equal, the copies would cancel.
    What saves the link is the small extra length of the reflected path. Its phase \(\beta\Delta\) depends on the antenna heights, so the received voltage rises and falls as the
    receiver antenna is raised: at the wrong height a cell phone mast's signal is nearly gone, at the right one it is double the direct ray.`,
  insights: {
    lam: (p, A) => r`\(\lambda=${n(A.lam)}\) m. The path difference only matters in units of \(\lambda\), so at ${nt(p.f / 1e6, 4)} MHz a few centimetres of extra path move the phase a lot.`,
    delta: (p, A) => r`\(\Delta/h_2=${n(A.dpm)}\): each metre of receiver height lengthens the reflected path by only ${nt(A.dpm * 100, 3)} cm, because the rays are nearly parallel over ${nt(p.d / 1000, 3)} km.
      The farther the receiver, the higher it must be for the same \(\Delta\).`,
    cond: (p, A) => r`\(\Delta=\lambda/2=${n(A.delta)}\) m. As \(h_2\to0\), \(\Delta\to0\) and the flipped reflection cancels the direct ray: an antenna close to the ground hears almost nothing at grazing incidence.`,
    h2: (p, A) => r`\(h_2=${n(A.h2)}\) m: the two rays add to twice the direct-ray voltage (6 dB over free space in power). At \(2h_2=${n(2 * A.h2)}\) m, \(\Delta=\lambda\) and the signal is a null,
      so height is a design parameter: the next maximum is at \(3h_2=${n(3 * A.h2)}\) m. Real ground is neither flat nor exactly \(\Gamma=-1\), so the nulls are shallower in practice.`,
  },

  steps: [
    {
      id: 'lam', title: 'Wavelength',
      do: r`Find the wavelength.`,
      formula: { sheet: 'c.lambda', near: ['c.eta', 'c.db', 'friis.pr'] },
      fields: [F('lam', r`\(\lambda\)`, (p, A) => A.lam, { unit: 'm' })],
      hints: [p => r`\(\lambda=v/f\), and in free space \(v=c=3\times10^8\) m/s; \(f=${nt(p.f / 1e6, 4)}\times10^6\) Hz.`],
      working: (p, A) => W({
        given: r`\(f=${nt(p.f / 1e6, 4)}\) MHz, free space`,
        need: r`\(\lambda\)`,
        formulas: [r`\(\lambda=v/f\ \ (\text{free space: }v=c)\) (sheet §1)`, r`\(c=3\times10^{8}\) m/s (sheet §1)`],
        work: [r`free space, so \(v=c=3\times10^8\) m/s`, r`\(\lambda=\dfrac{c}{f}=\dfrac{3\times10^8}{${nt(p.f / 1e6, 4)}\times10^6}=${n(A.lam)}\) m`],
        therefore: r`\(\lambda=${n(A.lam)}\) m.`,
      }),
    },
    {
      id: 'delta', title: 'Path difference',
      do: r`How much longer is the ground-reflected path than the direct one, per metre of receiver height? Find \(\Delta/h_2\) (with \(d\gg h_1,h_2\)).`,
      formula: { sheet: 'tl.vz', near: ['tl.vmax', 'tl.dmax', 'c.trig'] },
      fields: [F('dpm', r`\(\Delta/h_2\)`, (p, A) => A.dpm, { unit: 'm/m' })],
      mistakes: [
        { when: (v, p) => near(v.dpm, p.h1 / p.d), say: r`Missing a factor of 2: \((h_2+h_1)^2-(h_2-h_1)^2=4h_1h_2\), and the square root halves it to \(2h_1h_2/d\).` },
        { when: (v, p) => near(v.dpm, (4 * p.h1) / p.d), say: r`The expansion \(\sqrt{d^2+x^2}\approx d+x^2/2d\) halves the \(4h_1h_2\): \(\Delta\approx2h_1h_2/d\).` },
      ],
      hints: [r`The received field is a wave plus its reflection, like the voltage on a line; the reflection's extra path is the \(\Delta\) given in the problem. Divide it by \(h_2\).`],
      working: (p, A) => W({
        given: r`\(h_1=${n(p.h1)}\) m, \(d=${n(p.d)}\) m; \(\Delta\approx2h_1h_2/d\) (problem)`,
        need: r`\(\Delta/h_2\)`,
        formulas: [r`\(V(z)\propto1+\Gamma_Le^{-j2\beta z}\) (sheet §3): a wave plus its reflection, delayed by the extra path \(2z\)`,
          r`\(\Delta\approx\dfrac{2h_1h_2}{d}\) (given in the problem)`],
        work: [r`over the ground the reflected ray plays the second term, with its extra path \(\Delta\) in place of \(2z\): \(E\propto1+\Gamma e^{-j\beta\Delta}\)`,
          r`where \(\Delta\) comes from: the reflected ray seems to come from an image antenna at \(-h_1\)`,
          r`Pythagoras: \(\text{hypotenuse}^2=\text{leg}_1^2+\text{leg}_2^2\)`,
          r`horizontal leg \(d\), vertical legs \(h_2-h_1\) and \(h_2+h_1\): \(R_1=\sqrt{d^2+(h_2-h_1)^2}\), \(\ R_2=\sqrt{d^2+(h_2+h_1)^2}\)`,
          r`approximation for \(x\ll d\): \(\sqrt{d^2+x^2}\approx d+\dfrac{x^2}{2d}\)`,
          r`identity: \((a+b)^2-(a-b)^2=4ab\)`,
          r`\(\Delta=R_2-R_1\approx\dfrac{(h_2+h_1)^2-(h_2-h_1)^2}{2d}\)`,
          r`\(\qquad=\dfrac{4h_1h_2}{2d}=\dfrac{2h_1h_2}{d}\)`,
          r`divide by \(h_2\): \(\dfrac{\Delta}{h_2}=\dfrac{2h_1}{d}=\dfrac{2(${n(p.h1)})}{${n(p.d)}}=${n(A.dpm)}\)`],
        therefore: r`\(\Delta\approx${n(A.dpm)}\,h_2\).`,
      }),
      draws: 'Both rays are drawn; the reflected one seems to come from the image antenna.', pulse: ['side'],
    },
    {
      id: 'cond', title: 'Condition for a maximum',
      do: r`With \(\Gamma=-1\), what path difference \(\Delta\) gives the first maximum of the received voltage?`,
      formula: [{ sheet: 'c.trig', near: ['c.domega', 'arr.uniform', 'tl.vz'] }, { sheet: 'c.lambda', near: ['c.eta', 'wg.vel', 'c.consts'] }],
      fields: [F('delta', r`\(\Delta\)`, (p, A) => A.delta, { unit: 'm' })],
      mistakes: [
        { when: (v, p, A) => near(v.delta, A.lam), say: r`With \(\Gamma=-1\) the reflection already flips the phase by \(\pi\): \(\Delta=\lambda\) puts the two rays in opposition (a null). Half as much path is needed.` },
        { when: (v, p, A) => near(v.delta, A.lam / 4), say: r`At \(\Delta=\lambda/4\), \(|1-e^{-j\pi/2}|=\sqrt2\): not the maximum yet. The sum is largest when \(e^{-j\beta\Delta}=-1\).` },
      ],
      hints: [r`Write the sum \(1+\Gamma e^{-j\beta\Delta}\) with \(\Gamma=-1=e^{j\pi}\) as \(1+e^{jx}\), use the sheet's identity for \(1+e^{jx}\), and find the smallest \(\beta\Delta\) that makes the magnitude largest; \(\beta=2\pi/\lambda\).`],
      working: (p, A) => W({
        given: r`\(\Gamma=-1\), \(\lambda=${n(A.lam)}\) m; \(E\propto1+\Gamma e^{-j\beta\Delta}\) (step before)`,
        need: r`the smallest \(\Delta\) for a maximum`,
        formulas: [r`\(1+e^{jx}=2e^{jx/2}\cos(x/2)\) (sheet §1)`, r`\(\beta=\omega/v=2\pi/\lambda\) (sheet §1)`],
        work: [r`\(\Gamma=-1=e^{j\pi}\), so \(E\propto1+e^{j\pi}e^{-j\beta\Delta}=1+e^{j(\pi-\beta\Delta)}\)`,
          r`identity (sheet): \(1+e^{jx}=2e^{jx/2}\cos(x/2)\)`,
          r`with \(x=\pi-\beta\Delta\): \(E\propto2e^{j(\pi-\beta\Delta)/2}\cos\!\left(\dfrac{\pi}{2}-\dfrac{\beta\Delta}{2}\right)\)`,
          r`rule: \(|e^{j\theta}|=1\) for real \(\theta\)`,
          r`so \(|E|\propto2\left|\cos\!\left(\dfrac{\pi}{2}-\dfrac{\beta\Delta}{2}\right)\right|\)`,
          r`identity: \(\cos(\pi/2-y)=\sin y\)`,
          r`so \(|E|\propto2\left|\sin\dfrac{\beta\Delta}{2}\right|\)`,
          r`largest (2, twice the direct ray) when \(|\sin(\beta\Delta/2)|=1\); the smallest such angle is \(\dfrac{\beta\Delta}{2}=\dfrac{\pi}{2}\), so \(\beta\Delta=\pi\)`,
          r`\(\beta=\dfrac{2\pi}{\lambda}\): \(\dfrac{2\pi}{\lambda}\Delta=\pi\ \Rightarrow\ \Delta=\dfrac{\lambda}{2}\)`,
          r`\(\Delta=\dfrac{${n(A.lam)}}{2}=${n(A.delta)}\) m`],
        therefore: r`the first maximum needs \(\Delta=\lambda/2=${n(A.delta)}\) m.`,
      }),
      draws: 'The received voltage against the receiver height is drawn.', pulse: ['volt'],
    },
    {
      id: 'h2', title: 'Smallest receiver height',
      do: r`Find the smallest receiver height \(h_2\) that maximizes the received voltage.`,
      formula: { sheet: 'c.trig', near: ['c.domega', 'arr.uniform', 'tl.vz'] },
      fields: [
        Pt('pk', 'first maximum', 'volt', (p, A) => [A.h2, 2], { compare: 'x', tol: (p, A) => ({ r: 0.05 * A.h2 }) }),
        F('h2', r`\(h_2\)`, (p, A) => A.h2, { unit: 'm' }),
      ],
      mistakes: [
        { when: (v, p, A) => Array.isArray(v.pk) && Math.abs(v.pk[0] - 3 * A.h2) < 0.3 * A.h2, say: 'That is the second maximum. The question asks for the smallest height.' },
        { when: (v, p, A) => Array.isArray(v.pk) && Math.abs(v.pk[0] - 2 * A.h2) < 0.3 * A.h2, say: 'That is a null: the two rays cancel there. Look for the top of the curve.' },
        { when: (v, p, A) => near(v.h2, 2 * A.h2), say: r`That height gives \(\Delta=\lambda\): a null with \(\Gamma=-1\). Use \(\Delta=\lambda/2\).` },
        { when: (v, p, A) => near(v.h2, A.h2 / 2), say: r`That height gives \(\Delta=\lambda/4\). Use \(\Delta=\lambda/2\).` },
      ],
      hints: [r`On the plot: the first peak of the curve. By calculation: set \(\Delta=2h_1h_2/d\) equal to the \(\Delta\) of the last step and solve for \(h_2\).`],
      working: (p, A) => W({
        given: r`\(\Delta\approx${n(A.dpm)}\,h_2\), \(\Delta=${n(A.delta)}\) m for the first maximum (\(\lambda=${n(A.lam)}\) m, \(h_1=${n(p.h1)}\) m, \(d=${n(p.d)}\) m)`,
        need: r`the smallest \(h_2\)`,
        formulas: [r`\(1+e^{jx}=2e^{jx/2}\cos(x/2)\) (sheet §1), which gave \(|E|\propto2|\sin(\beta\Delta/2)|\) (step before)`,
          r`\(\beta=2\pi/\lambda\) (sheet §1)`, r`\(\Delta\approx\dfrac{2h_1h_2}{d}\) (given in the problem)`],
        work: [r`\(\dfrac{\beta\Delta}{2}=\dfrac12\cdot\dfrac{2\pi}{\lambda}\cdot\dfrac{2h_1h_2}{d}=\dfrac{2\pi h_1h_2}{\lambda d}\)`,
          r`so \(|E|\propto2\left|\sin\dfrac{2\pi h_1h_2}{\lambda d}\right|\): the curve on the plot`,
          r`on the plot: its first peak is at \(h_2\approx${n(A.h2, 2)}\) m`,
          r`first peak: \(\dfrac{2\pi h_1h_2}{\lambda d}=\dfrac{\pi}{2}\) (the same as \(\Delta=\lambda/2\))`,
          r`multiply both sides by \(\dfrac{\lambda d}{2\pi h_1}\): \(h_2=\dfrac{\lambda d}{4h_1}\)`,
          r`\(h_2=\dfrac{(${n(A.lam)})(${n(p.d)})}{4(${n(p.h1)})}=\dfrac{${n(A.lam * p.d)}}{${n(4 * p.h1)}}=${n(A.h2)}\) m`],
        therefore: r`the lowest receiver height for a maximum is \(h_2=${n(A.h2)}\) m.`,
      }),
      draws: 'The receiver is drawn at its height, and the first maximum is marked.', pulse: ['side', 'volt'],
    },
  ],

  plots: [
    {
      id: 'side', title: 'Side view: the direct and the ground-reflected ray', h: 260,
      legend: [['--a', 'direct ray'], ['--b', 'reflected ray']],
      draw(cv, { p, A, v, done, fin }) {
        const known = done('h2');
        return sideView(cv, { h1: p.h1, h2: fin ? v.h2 : known ? A.h2 : 0.7 * p.h1, d: p.d, known, rays: done('delta') });
      },
    },
    {
      id: 'volt', title: 'Received voltage against receiver height (relative to the direct ray alone)', h: 280, hover: 'xy', measure: true,
      legend: [['--a', '|E| / |E direct|'], ['--muted', 'direct ray alone']],
      draw(cv, { p, A, v, done, fin }) {
        const f = frame(cv, [0, A.hmax], [0, 2.3], { xl: 'receiver height h2 (m)', yl: 'relative |E|' });
        if (!done('cond')) { note(f, 'Find the condition for a maximum to draw the curve.'); return f; }
        const xs = Array.from({ length: 401 }, (_, i) => (A.hmax * i) / 400);
        line(f, [0, A.hmax], [1, 1], css('--muted'), 1.2, [5, 4]);
        text(f, A.hmax, 1, 'direct ray alone', css('--muted'), -6, -6, 'right');
        line(f, xs, xs.map(h => volt(p, A, h)), css('--a'), 2.2);
        if (done('h2')) { mark(f, A.h2, 2, 'dot', css('--c'), 5); text(f, A.h2, 2, `h2 = ${nt(A.h2, 4)} m`, css('--c'), 8, -4); }
        if (fin) { const y = volt(p, A, v.h2); mark(f, v.h2, y, 'o', css('--d'), 6); }
        return f;
      },
    },
  ],

  controls: [{ id: 'h2', label: 'receiver height h2 (m)', min: 0.5, max: (p, A) => A.hmax, step: 0.1, init: (p, A) => A.h2 }],
  readout: ({ p, A, v, fin }) => {
    if (!fin) return 'The slider unlocks at the end.';
    const d = A.dpm * v.h2;
    return `h2 = ${nt(v.h2, 3)} m   Δ = ${nt(d, 3)} m = ${nt(d / A.lam, 3)} λ   |E| = ${nt(volt(p, A, v.h2), 3)} × direct ray`;
  },
  controlsNote: 'Slide the receiver up: maxima at Δ = λ/2, 3λ/2, …, nulls at Δ = 0, λ, 2λ, …',

  remember: [
    r`Two rays over flat ground: the reflected one comes from the image at \(-h_1\); \(\Delta\approx2h_1h_2/d\) for \(d\gg h\).`,
    r`With \(\Gamma=-1\): \(1+e^{jx}=2e^{jx/2}\cos(x/2)\) gives \(|E|\propto|2\sin(\beta h_1h_2/d)|\). Maxima at \(\Delta=\lambda/2,\,3\lambda/2,\dots\); nulls at \(\Delta=0,\,\lambda,\dots\)`,
    r`First maximum: \(h_2=\lambda d/(4h_1)\).`,
  ],
};
