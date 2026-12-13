// Assignment 4, Q3: lead compensator for a space vehicle. Gc(s) G(s) forward, G = 1/s^2, sensor H = 1/(T s + 1) in the
// feedback path. The angle and magnitude conditions apply to the loop Gc G H, so the sensor pole counts.
// The lead is placed by Prof. Schwartz's bisector method (notes p.59-61); the other two closed-loop poles come from
// dividing the characteristic polynomial by the desired pair.
import {
  F, Pt, Dir, Sketch, GRAPH, W, n, nt, pick, pmul, padd, pscale, roots, sim, memo, rad, cabs,
  locusBranches, frame, line, text, note, mark, zetaRay, wnCircle, css, timePlot, drawBranches,
} from '../../../playground/kit.js';
import { angTex, distTex, bisector, distTo, ray, bisectorLines, loopH } from '../lead_common.js';

const r = String.raw;

function solve(p) {
  const c = 1 / p.T, sig = p.zeta * p.wn, wd = p.wn * Math.sqrt(1 - p.zeta * p.zeta), s1 = [-sig, wd];
  const ang0 = 180 - Math.atan2(wd, sig) * 180 / Math.PI, angc = Math.atan2(wd, c - sig) * 180 / Math.PI;
  const angGH = -(2 * ang0 + angc), phi = 2 * ang0 + angc - 180;
  const B = bisector(s1, phi), z = B.z, pp = B.pp;
  const m0 = cabs(s1), mc = distTo(c, s1), mp = distTo(pp, s1), mz = distTo(z, s1);
  const Kc = p.T * m0 * m0 * mc * mp / mz;
  // Characteristic polynomial s^2 (s+c)(s+p) + (Kc/T)(s+z), divided by s^2 + 2 sig s + wn^2.
  const k = Kc / p.T, d3 = c + pp, d2 = c * pp, d1 = k, d0 = k * z;
  const q1 = d3 - 2 * sig, q0 = d2 - 2 * sig * q1 - p.wn * p.wn;
  const rem1 = d1 - 2 * sig * q0 - p.wn * p.wn * q1, rem0 = d0 - p.wn * p.wn * q0;
  const disc = q1 * q1 - 4 * q0;
  const s3 = (-q1 + Math.sqrt(Math.max(disc, 0))) / 2, s4 = (-q1 - Math.sqrt(Math.max(disc, 0))) / 2;
  return {
    c, sig, wd, s1re: -sig, s1im: wd, ang0, angc, angGH, phi, toOrigin: B.toOrigin, bis: B.bis, z, pp, thz: B.thz, thp: B.thp,
    m0, mc, mp, mz, Kc, k, d3, d2, d1, d0, q1, q0, rem1, rem0, disc, s3, s4,
  };
}

const VIEW = (p, A) => {
  const L = Math.max(1.3 * A.c, 1.3 * A.pp, 2.2 * p.wn, 1.15 * Math.abs(A.s4));
  return { x: [-L, Math.max(0.25 * L, 0.6 * p.wn)], y: [-Math.max(1.7 * A.wd, 0.3 * L), Math.max(1.7 * A.wd, 0.3 * L)] };
};
const loopNum = (p, A) => pscale([1, A.z], 1 / p.T);
const loopDen = (p, A) => pmul([1, 0, 0], pmul([1, A.c], [1, A.pp]));
const compBranches = (p, A) => memo(`a4q3c${p.T},${p.zeta},${p.wn}`, () => locusBranches(loopNum(p, A), loopDen(p, A), 1e-5, 1e3, 600));
const s1Of = A => [A.s1re, A.s1im];
const ptTol = (p, A) => ({ r: Math.max(0.01, 0.04 * p.wn) });
const Htex = p => (p.T === 1 ? r`\dfrac{1}{s+1}` : r`\dfrac{1}{${p.T}s+1}`);
const GcTex = A => r`G_c(s)=${n(A.Kc)}\,\dfrac{s+${n(A.z)}}{s+${n(A.pp)}}`;
const cTex = p => (p.T === 1 ? '' : r` (\(H=\dfrac{${n(1 / p.T)}}{s+${n(1 / p.T)}}\))`);

export default {
  id: 'a4q3',
  title: 'Lead for a space vehicle (1/s², sensor lag)',
  source: 'Assignment 4, Q3 · bisector method: notes p.59-61',
  tagline: 'A double integrator with a lagging sensor is unstable for every gain. A lead adds the missing 70°, and the sensor pole must be counted.',
  params: {
    pdf: { T: 1, zeta: 0.5, wn: 0.2 },
    remix: rng => {
      const p = { T: pick(rng, [0.5, 1, 2]), zeta: pick(rng, [0.5, 0.6]), wn: pick(rng, [0.2, 0.3, 0.4, 0.5, 1]) };
      const A = solve(p);
      const ok = A.phi > 20 && A.phi < 85 && A.z > 0.02 * p.wn && A.pp > A.z * 1.5 && A.disc > 0.01 * A.q1 * A.q1 && A.Kc > 0;
      return ok ? p : null;
    },
  },
  // No published solution: computed. s1 -0.1 +- j0.1732; angle of GH -250.9, deficiency 70.9; bisector zero -0.0835,
  // pole -0.479; Kc 0.0878; other closed-loop poles -0.164 and -1.115.
  key: { s1re: -0.1, s1im: 0.1732, angGH: -250.89, phi: 70.89, z: 0.08348, pp: 0.4791, Kc: 0.08783, s3: -0.1644, s4: -1.1147 },
  solve,

  problem: p => loopH({ blocks: ['Gc(s)', { n: '1', d: 's²' }], H: { n: '1', d: p.T === 1 ? 's + 1' : `${p.T}s + 1` }, topLabels: ['Lead', 'Space vehicle'], hLabel: 'Sensor' })
    + r`<p>Design a lead compensator \(G_c(s)=K_c\dfrac{s+z}{s+p}\) so that the dominant closed-loop poles have \(\zeta=${p.zeta}\) and \(\omega_n=${p.wn}\) rad/s.
      The sensor \(H(s)=${Htex(p)}\) is in the feedback path${cTex(p)}: the root locus is that of \(G_c(s)G(s)H(s)\).
      Place the zero and the pole by the <b>bisector method</b>.</p>
      <p>Find <b>(a)</b> the desired poles; <b>(b)</b> \(\angle G(s_1)H(s_1)\) and the angle deficiency; <b>(c)</b> \(z\) and \(p\); <b>(d)</b> \(K_c\);
      <b>(e)</b> the other two closed-loop poles. Then sketch the compensated root locus.</p>`,

  intro: (p, A) => r`A spacecraft's attitude obeys \(\theta=\tau/(Js^2)\): a double integrator with no damping at all. With proportional control alone the two poles at the origin go straight up the \(j\omega\) axis (an undamped oscillation),
    and the sensor's lag \(${Htex(p)}\) pushes them into the right half plane: <b>unstable for every gain</b>.
    The spec (\(\zeta=${p.zeta}\), \(\omega_n=${p.wn}\) rad/s) needs \(+${n(A.phi)}^\circ\) at the target, and the sensor pole is part of the loop, so it is counted in both conditions. A lead supplies the angle.`,
  insights: {
    desired: (p, A) => r`The target is a slow, well-damped attitude response: \(\omega_n=${p.wn}\) rad/s, so the 2% settling time is about \(4/\sigma=${n(4 / A.sig)}\) s.`,
    plantAngle: (p, A) => r`\(\angle GH(s_1)=${n(A.angGH)}^\circ\). The double pole at the origin alone gives \(-${n(2 * A.ang0)}^\circ\), and the sensor takes another \(${n(A.angc)}^\circ\): forgetting \(H\) would under-design the lead by that much.`,
    phi: (p, A) => r`\(${n(A.phi)}^\circ\) is a lot for one lead (much beyond \(60^\circ\) is often split between two leads): the pole ends up ${n(A.pp / A.z, 2)} times further out than the zero, and the lead amplifies high-frequency noise by that much.`,
    bisect: r`The bisector is the axis the zero and the pole are placed symmetrically about; it keeps them as close together as the geometry allows.`,
    bzp: (p, A) => r`Zero at \(-${n(A.z)}\), pole at \(-${n(A.pp)}\). The zero sits right of \(s_1\) (it supplies \(${n(A.thz)}^\circ\), more than \(90^\circ\)); the pole takes back \(${n(A.thp)}^\circ\). Net \(${n(A.phi)}^\circ\).`,
    Kc: (p, A) => r`\(K_c=${n(A.Kc)}\) puts the closed-loop pair on the target. Small, because the target is slow: \(|s_1|^2=${n(A.m0 * A.m0)}\) on top is tiny.`,
    cl: (p, A) => r`The other poles are at \(${n(A.s3)}\) and \(${n(A.s4)}\). The one at \(${n(A.s3)}\) is close to the dominant pair's \(\sigma=${n(A.sig)}\) and only partly cancelled by the zero at \(-${n(A.z)}\): expect more overshoot than \(\zeta=${p.zeta}\) alone predicts (see the step response). The pole at \(${n(A.s4)}\) is fast and harmless.`,
    sketch: r`Without the lead the locus leaves the origin at \(\pm60^\circ\) into the right half plane; with it, the two branches from the origin swing left through \(s_1\) before following the asymptotes. That swing is the lead's whole contribution.`,
  },

  steps: [
    {
      id: 'desired', title: '(a) Desired closed-loop poles',
      do: p => r`Turn the spec \(\zeta=${p.zeta},\ \omega_n=${p.wn}\) into a point \(s_1\) on the \(s\)-plane.`,
      formula: { name: 'Poles from ζ and ωn', tex: r`s_1=-[[\zeta\omega_n]]\pm j\,\omega_n\sqrt{[[1-\zeta^2]]}`, wrong: [r`\omega_n`, r`1+\zeta^2`, r`2\zeta`] },
      fields: [F('s1re', 'Re', (p, A) => A.s1re), F('s1im', 'Im', (p, A) => A.s1im)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.s1re - A.sig) < 0.002, say: 'Left half plane: the real part is negative.' }],
      hints: [r`Graphically: where the \(\zeta\) line meets the circle of radius \(\omega_n\).`, p => r`Real part \(-${p.zeta}\cdot${p.wn}\); imaginary part \(${p.wn}\sqrt{1-${p.zeta}^2}\).`],
      working: (p, A) => W({
        given: r`\(\zeta=${p.zeta}\), \(\omega_n=${p.wn}\) rad/s`,
        need: r`the desired closed-loop poles \(s_1\)`,
        formulas: r`\(s_1=-\zeta\omega_n\pm j\,\omega_n\sqrt{1-\zeta^2}\)`,
        work: [
          r`\(\sigma=\zeta\omega_n=${p.zeta}\times${p.wn}=${n(A.sig)}\)`,
          r`\(\omega_d=${p.wn}\sqrt{1-${p.zeta}^2}=${p.wn}\times${n(Math.sqrt(1 - p.zeta * p.zeta))}=${n(A.wd)}\)`,
        ],
        therefore: r`The desired poles are \(s_1=${n(A.s1re)}\pm j${n(A.s1im)}\).`,
      }),
      draws: 'The target poles are on the s-plane. The grey locus (gain alone) runs into the right half plane.', pulse: ['sp'],
    },
    {
      id: 'plantAngle', title: '(b) Angle of G H at s₁',
      do: r`Measure the angle from the double pole at the origin and from the sensor pole to \(s_1\). What is \(\angle G(s_1)H(s_1)\)?`,
      formula: { name: 'Angle of the loop at a point', tex: r`\begin{gathered}\angle GH(s_1)=\sum\angle(\text{from }[[\text{zeros}]])\\-\sum\angle(\text{from }[[\text{poles}]])\end{gathered}`, wrong: [r`\text{gains}`, r`\text{asymptotes}`] },
      fields: [
        F('ang0', 'from each pole at 0', (p, A) => A.ang0, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('angc', (p, A) => `from the sensor pole at −${nt(A.c)}`, (p, A) => A.angc, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('angGH', r`\(\angle GH(s_1)\)`, (p, A) => A.angGH, { unit: '°', tol: { abs: 0.8 }, graph: { abs: 3 }, mod: 360 }),
      ],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.angGH + A.ang0 + A.angc) < 1, say: r`The pole at the origin is double: its angle counts twice.` },
        { when: (v, p, A) => Math.abs(v.angGH + 2 * A.ang0) < 1, say: r`The sensor pole is in the loop too: subtract its angle as well.` },
      ],
      hints: [(p, A) => r`From 0 the vector is \((${n(A.s1re)},\ ${n(A.s1im)})\): second quadrant. The double pole contributes that angle twice.`, (p, A) => r`From \(-${n(A.c)}\) the vector is \((${n(A.c - A.sig)},\ ${n(A.wd)})\): first quadrant.`],
      working: (p, A) => W({
        given: r`\(s_1=${n(A.s1re)}+j${n(A.s1im)}\); loop poles \(0,\ 0,\ -${n(A.c)}\), no zeros`,
        need: r`the angles to \(s_1\) and \(\angle G(s_1)H(s_1)\)`,
        formulas: [r`angle of a vector \((\Delta x,\Delta y)\): \(\tan^{-1}\dfrac{\Delta y}{\Delta x}\) (add \(180^\circ\) in the 2nd quadrant)`, r`\(\angle GH(s_1)=-(2\theta_0+\theta_c)\)`],
        work: [
          r`\(\theta_0\): vector \((${n(A.s1re)},\ ${n(A.wd)})\), \(\theta_0=${angTex(A.s1re, A.wd)}=${n(A.ang0)}^\circ\)`,
          r`\(\theta_c\): vector \((${n(A.c - A.sig)},\ ${n(A.wd)})\), \(\theta_c=${angTex(A.c - A.sig, A.wd)}=${n(A.angc)}^\circ\)`,
          r`\(\angle GH(s_1)=-(2\times${n(A.ang0)}^\circ+${n(A.angc)}^\circ)=${n(A.angGH)}^\circ\)`,
        ],
        therefore: r`\(\angle G(s_1)H(s_1)=${n(A.angGH)}^\circ\), not \(-180^\circ\).`,
      }),
      draws: 'The vectors from the loop poles are drawn with their angles.', pulse: ['sp'],
    },
    {
      id: 'phi', title: '(b) Angle deficiency',
      do: r`The angle condition needs \(-180^\circ\) at \(s_1\). How many degrees must the lead add?`,
      formula: { name: 'Angle deficiency', tex: r`\phi_{def}=-180^\circ-[[\angle GH(s_1)]]`, wrong: [r`\angle G(0)`, r`180^\circ`, r`\phi_m`] },
      fields: [F('phi', r`\(\phi_{def}\)`, (p, A) => A.phi, { unit: '°', tol: { abs: 0.8 }, graph: { abs: 3 } })],
      hints: [(p, A) => r`\(-180^\circ-(${n(A.angGH)}^\circ)\)`],
      working: (p, A) => W({
        given: r`\(\angle GH(s_1)=${n(A.angGH)}^\circ\)`,
        need: r`the angle deficiency \(\phi_{def}\)`,
        formulas: [r`angle condition: \(\angle G_c(s_1)+\angle GH(s_1)=-180^\circ\)`, r`\(\phi_{def}=-180^\circ-\angle GH(s_1)\)`],
        work: r`\(\phi_{def}=-180^\circ-(${n(A.angGH)}^\circ)=${n(A.phi)}^\circ\)`,
        therefore: r`The lead must add \(+${n(A.phi)}^\circ\) at \(s_1\).`,
      }),
    },
    {
      id: 'bisect', title: '(c) Bisect the angle at s₁',
      do: r`Prof. Schwartz's construction: from \(s_1\), the horizontal to the left and the line to the origin are drawn. Drag the arrow from \(s_1\) along the bisector of the angle between them.`,
      formula: { name: 'Bisector method', tex: r`\begin{gathered}\text{bisect the angle between the }[[\text{horizontal}]]\text{ through }s_1\\\text{and the line from }s_1\text{ to the }[[\text{origin}]]\end{gathered}`, wrong: [r`\text{vertical}`, r`\text{zero}`, r`\text{centroid}`] },
      fields: [Dir('bis', 'Bisector', 'sp', (p, A) => s1Of(A), (p, A) => A.bis, { tol: { abs: 3 } })],
      hints: [r`The bisector halves the angle between the two lines at \(s_1\) and points down to the real axis.`, (p, A) => r`Line to the origin: \(-\tan^{-1}(${n(A.wd)}/${n(A.sig)})\). Horizontal: \(-180^\circ\). Halfway between.`],
      working: (p, A) => W({
        given: r`\(s_1=${n(A.s1re)}+j${n(A.s1im)}\)`,
        need: r`the direction of the bisector from \(s_1\)`,
        formulas: [r`line \(s_1\to0\): \(-\tan^{-1}\dfrac{\omega_d}{\sigma}\)`, r`horizontal to the left: \(-180^\circ\)`, r`bisector: half the sum of the two directions`],
        work: [
          r`\(s_1\to0\): \(-\tan^{-1}\dfrac{${n(A.wd)}}{${n(A.sig)}}=${n(A.toOrigin)}^\circ\)`,
          r`bisector \(=\tfrac12\big((${n(A.toOrigin)}^\circ)+(-180^\circ)\big)=${n(A.bis)}^\circ\)`,
        ],
        therefore: r`The bisector leaves \(s_1\) at \(${n(A.bis)}^\circ\).`,
      }),
      draws: 'The bisector is drawn.', pulse: ['sp'],
    },
    {
      id: 'bzp', title: '(c) Zero and pole at ±φdef/2',
      do: r`Where do the lead zero and pole go on the real axis? Click both (choose which one with its button); the protractor at \(s_1\) measures from the bisector.`,
      formula: { name: 'Bisector method: the split', tex: r`\text{zero and pole at }\pm[[\tfrac{\phi_{def}}{2}]]\text{ from the bisector}`, wrong: [r`\phi_{def}`, r`2\phi_{def}`, r`90^\circ`] },
      fields: [
        Pt('bz', 'Lead zero', 'sp', (p, A) => [-A.z, 0], { tol: ptTol, compare: 'x', constrain: () => ({ y: 0 }), protractor: (p, A) => ({ at: s1Of(A), ref: [A.s1re + Math.cos(rad(A.bis)), A.s1im + Math.sin(rad(A.bis))] }) }),
        Pt('bp', 'Lead pole', 'sp', (p, A) => [-A.pp, 0], { tol: ptTol, compare: 'x', constrain: () => ({ y: 0 }), protractor: (p, A) => ({ at: s1Of(A), ref: [A.s1re + Math.cos(rad(A.bis)), A.s1im + Math.sin(rad(A.bis))] }) }),
      ],
      mistakes: [{ when: (v, p, A) => v.bz[0] < v.bp[0], say: 'Zero and pole are swapped: in a lead the zero is the one nearer the origin.' }],
      hints: [(p, A) => r`Turn \(\phi_{def}/2=${n(A.phi / 2)}^\circ\) from the bisector toward the origin for the zero, the same away from it for the pole.`, r`A line from \(s_1\) at \(\theta\) from the real axis lands \(\sigma+\dfrac{\omega_d}{\tan\theta}\) left of 0 (\(\tan\theta\lt0\) past \(90^\circ\)).`],
      working: (p, A) => W({
        given: r`\(s_1=${n(A.s1re)}+j${n(A.s1im)}\), bisector at \(${n(A.bis)}^\circ\), \(\phi_{def}=${n(A.phi)}^\circ\)`,
        need: r`the lead zero \(-z\) and pole \(-p\)`,
        formulas: [r`zero line: bisector \(+\tfrac{\phi_{def}}{2}\); pole line: bisector \(-\tfrac{\phi_{def}}{2}\)`, r`a line at \(\theta\) from the axis lands at \(-\Big(\sigma+\dfrac{\omega_d}{\tan\theta}\Big)\)`],
        work: [
          r`zero line: \(${n(A.bis)}^\circ+${n(A.phi / 2)}^\circ=${n(A.bis + A.phi / 2)}^\circ\), so \(\theta_z=${n(A.thz)}^\circ\)`,
          r`\(z=${n(A.sig)}+\dfrac{${n(A.wd)}}{\tan ${n(A.thz)}^\circ}=${n(A.sig)}+(${n(A.z - A.sig)})=${n(A.z)}\)`,
          r`pole line: \(${n(A.bis)}^\circ-${n(A.phi / 2)}^\circ=${n(A.bis - A.phi / 2)}^\circ\), so \(\theta_p=${n(A.thp)}^\circ\)`,
          r`\(p=${n(A.sig)}+\dfrac{${n(A.wd)}}{\tan ${n(A.thp)}^\circ}=${n(A.sig)}+${n(A.pp - A.sig)}=${n(A.pp)}\)`,
          r`check: \(\theta_z-\theta_p=${n(A.thz)}^\circ-${n(A.thp)}^\circ=${n(A.thz - A.thp)}^\circ=\phi_{def}\)`,
        ],
        therefore: r`Zero at \(-${n(A.z)}\), pole at \(-${n(A.pp)}\): \(G_c(s)=K_c\dfrac{s+${n(A.z)}}{s+${n(A.pp)}}\).`,
      }),
      draws: 'The lead zero and pole are placed: the angles at s₁ now add to −180°.', pulse: ['sp'],
    },
    {
      id: 'Kc', title: '(d) Kc from the magnitude condition',
      do: r`Measure the distances from the loop's poles and zero to \(s_1\) with the ruler. What \(K_c\) makes \(|G_c(s_1)G(s_1)H(s_1)|=1\)?`,
      formula: { name: 'Magnitude condition with H', tex: r`K_c=\dfrac{T\,|s_1|^2\,|s_1+p|\,[[|s_1+\tfrac1T|]]}{[[|s_1+z|]]}`, wrong: ['1', '|s_1-z|', r`|s_1|`] },
      derivation: p => r`\(H(s)=\dfrac{1}{Ts+1}=\dfrac{1/T}{s+1/T}\), so the loop gain carries a factor \(1/T\)${p.T === 1 ? r` (here \(T=1\))` : ''}. Magnitude condition: \(\dfrac{K_c\,|s_1+z|}{T\,|s_1|^2\,|s_1+p|\,|s_1+1/T|}=1\).`,
      fields: [
        F('m0', r`\(|s_1|\)`, (p, A) => A.m0, { tol: { rel: 0.01 }, graph: GRAPH.length }),
        F('mc', (p, A) => r`\(|s_1+${n(A.c)}|\)`, (p, A) => A.mc, { tol: { rel: 0.01 }, graph: GRAPH.length }),
        F('mp', r`\(|s_1+p|\)`, (p, A) => A.mp, { tol: { rel: 0.015 }, graph: GRAPH.length }),
        F('mz', r`\(|s_1+z|\)`, (p, A) => A.mz, { tol: { rel: 0.015 }, graph: GRAPH.length }),
        F('Kc', r`\(K_c\)`, (p, A) => A.Kc, { tol: { rel: 0.025 }, graph: GRAPH.gain }),
      ],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.Kc - A.Kc / A.m0) < 0.04 * A.Kc / A.m0, say: 'The pole at the origin is double: |s₁| appears squared.' },
        { when: (v, p, A) => Math.abs(v.Kc - A.Kc / (A.mc * p.T)) < 0.04 * A.Kc / (A.mc * p.T), say: 'The sensor pole is in the loop: its distance goes on top too.' },
      ],
      hints: [(p, A) => r`\(|s_1|=\omega_n\). The others are \(\sqrt{(\text{horizontal})^2+${n(A.wd)}^2}\), or read them with the ruler.`, 'Pole distances (the double one twice) on top, the zero distance underneath.'],
      working: (p, A) => W({
        given: r`\(s_1=${n(A.s1re)}+j${n(A.s1im)}\); loop poles \(0,\ 0,\ -${n(A.c)},\ -${n(A.pp)}\); zero \(-${n(A.z)}\); \(T=${p.T}\)`,
        need: r`\(K_c\)`,
        formulas: [r`magnitude condition: \(\dfrac{K_c\,|s_1+z|}{T\,|s_1|^2\,|s_1+p|\,|s_1+\frac1T|}=1\)`, r`Pythagoras: \(|s_1+c|=\sqrt{(c-\sigma)^2+\omega_d^2}\)`],
        work: [
          r`\(|s_1|=${distTex(A.sig, A.wd, A.m0)}\)`,
          r`\(|s_1+${n(A.c)}|=${distTex(A.c - A.sig, A.wd, A.mc)}\)`,
          r`\(|s_1+${n(A.pp)}|=${distTex(A.pp - A.sig, A.wd, A.mp)}\)`,
          r`\(|s_1+${n(A.z)}|=${distTex(A.z - A.sig, A.wd, A.mz)}\)`,
          r`\(K_c=\dfrac{${p.T}\times${n(A.m0)}^2\times${n(A.mp)}\times${n(A.mc)}}{${n(A.mz)}}\)`,
          r`\(\phantom{K_c}=\dfrac{${n(p.T * A.m0 * A.m0 * A.mp * A.mc)}}{${n(A.mz)}}=${n(A.Kc)}\)`,
        ],
        therefore: r`\(K_c=${n(A.Kc)}\): \(${GcTex(A)}\).`,
      }),
      draws: 'The loop is closed with your compensator: two poles land on the target.', pulse: ['sp', 'step'],
    },
    {
      id: 'cl', title: '(e) The other two closed-loop poles',
      do: r`The closed loop is fourth order. Where are the two closed-loop poles that are not \(s_1\) and its conjugate?`,
      formula: { name: 'Factor out the known pair', tex: r`\dfrac{\text{characteristic polynomial}}{s^2+[[2\zeta\omega_n]]\,s+[[\omega_n^2]]}=\text{a quadratic}`, wrong: [r`\zeta\omega_n`, r`\omega_n`, r`\omega_d^2`] },
      derivation: (p, A) => r`Characteristic equation of a loop with \(H\) in the feedback path: \(1+G_cGH=0\), here \(s^2(s+${n(A.c)})(s+${n(A.pp)})+${n(A.k)}(s+${n(A.z)})=0\).
        \(s_1\) and \(\bar s_1\) are roots (that is what \(K_c\) was chosen for), so \(s^2+2\zeta\omega_ns+\omega_n^2\) divides it exactly. Check: the sum of all four poles equals the sum of the open-loop poles, \(-${n(A.c + A.pp)}\), since \(n-m=3\ge2\).`,
      fields: [F('s3', 'pole', (p, A) => A.s3, { tol: { rel: 0.02 } }), F('s4', 'pole', (p, A) => A.s4, { tol: { rel: 0.02 } })],
      unordered: [['s3', 's4']],
      hints: [(p, A) => r`Expand: \(s^4+${n(A.d3)}s^3+${n(A.d2)}s^2+${n(A.d1)}s+${n(A.d0)}\). Divide by \(s^2+${n(2 * A.sig)}s+${n(p.wn * p.wn)}\).`, r`Then the quadratic formula on the quotient.`],
      working: (p, A) => W({
        given: r`\(${GcTex(A)}\), \(G=\dfrac1{s^2}\), \(H=${Htex(p)}\)`,
        need: r`the two closed-loop poles besides \(s_1,\bar s_1\)`,
        formulas: [r`\(1+G_cGH=0\): \(s^2(s+\tfrac1T)(s+p)+\tfrac{K_c}{T}(s+z)=0\)`, r`divide by \(s^2+2\zeta\omega_ns+\omega_n^2\); quadratic formula`],
        work: [
          r`\(s^4+${n(A.d3)}s^3+${n(A.d2)}s^2+${n(A.d1)}s+${n(A.d0)}=0\)`,
          r`\(\div\ (s^2+${n(2 * A.sig)}s+${n(p.wn * p.wn)})\) gives \(s^2+${n(A.q1)}s+${n(A.q0)}\)`,
          r`remainder \(${n(Math.abs(A.rem1) < 1e-9 ? 0 : A.rem1)}s+${n(Math.abs(A.rem0) < 1e-9 ? 0 : A.rem0)}\approx0\) ✓`,
          r`\(s=\dfrac{-${n(A.q1)}\pm\sqrt{${n(A.q1)}^2-4(${n(A.q0)})}}{2}=\dfrac{-${n(A.q1)}\pm${n(Math.sqrt(A.disc))}}{2}\)`,
          r`check: \(2(${n(A.s1re)})+(${n(A.s3)})+(${n(A.s4)})=${n(2 * A.s1re + A.s3 + A.s4)}=-${n(A.c + A.pp)}\) ✓`,
        ],
        therefore: r`The other closed-loop poles are at \(s=${n(A.s3)}\) and \(s=${n(A.s4)}\).`,
      }),
      draws: 'All four closed-loop poles are marked.', pulse: ['sp'],
    },
    {
      id: 'sketch', title: 'Sketch the compensated root locus',
      do: r`Sketch the root locus of \(G_c(s)G(s)H(s)\) as \(K_c\) varies. Does it pass through \(s_1\)? Hold the mouse button down and trace every branch.`,
      formula: { name: 'Asymptotes', tex: r`\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{[[n-m]]},\qquad\theta_k=\dfrac{(2k+1)\,180^\circ}{[[n-m]]}`, wrong: ['n+m', 'n', 'm'] },
      fields: [Sketch('locus', 'Draw the compensated locus', 'sp', compBranches, VIEW)],
      hints: [r`Four poles, one zero: three asymptotes at \(\pm60^\circ\) and \(180^\circ\).`, r`Real axis: count the poles and zeros to the right (the origin counts twice). The two branches from the origin swing left through \(s_1\).`, 'In Learn mode the hover readout shows ∠G and K under the cursor while you sketch.'],
      working: (p, A) => {
        const sa = (-A.c - A.pp + A.z) / 3;
        return W({
          given: r`loop poles \(0,\ 0,\ -${n(A.c)},\ -${n(A.pp)}\); zero \(-${n(A.z)}\)`,
          need: r`the compensated root locus as \(K_c\) varies`,
          formulas: [r`\(\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{n-m}\), \(\theta_k=\dfrac{(2k+1)180^\circ}{n-m}\)`, r`real axis: on the locus where the count to the right is odd`],
          work: [
            r`\(n-m=4-1=3\): \(\theta=\pm60^\circ,\ 180^\circ\)`,
            r`\(\sigma_a=\dfrac{0+0-${n(A.c)}-${n(A.pp)}+${n(A.z)}}{3}=${n(sa)}\)`,
            r`real axis: \(-${n(A.pp)}\) to \(-${n(A.z)}\), and left of \(-${n(A.c)}\)`,
            r`angle condition at \(s_1\): \(\theta_z-\theta_p-2\theta_0-\theta_c\)`,
            r`\(=${n(A.thz)}^\circ-${n(A.thp)}^\circ-${n(2 * A.ang0)}^\circ-${n(A.angc)}^\circ=-180^\circ\)`,
          ],
          therefore: r`The branches from the double pole swing left through \(s_1\) (at \(K_c=${n(A.Kc)}\)) and follow the \(\pm60^\circ\) asymptotes from \(\sigma_a=${n(sa)}\); one branch runs from \(-${n(A.pp)}\) to the zero, one from \(-${n(A.c)}\) to \(-\infty\).`,
        });
      },
      draws: 'The compensated locus is laid over your sketch.', pulse: ['sp'],
    },
  ],

  plots: [
    {
      id: 'sp', title: 's-plane: angles to the desired pole (loop Gc·G·H)', h: 400, measure: true, hover: 's',
      snaps: ({ A, done }) => (done('desired') ? [s1Of(A)] : []),
      loop: ({ p, A }) => ({ poles: roots(loopDen(p, A)), zeros: [[-A.z, 0]], k: 1 / p.T }), gauges: { after: 'cl' },
      legend: [['--b', 'vehicle and sensor poles'], ['--c', 'lead zero'], ['--warn', 'lead pole'], ['--locus', 'locus, gain alone'], ['--a', 'compensated locus'], ['--d', 'closed-loop poles']],
      draw(cv, { p, A, done, current, answer }) {
        const s1 = s1Of(A), vw = VIEW(p, A);
        const f = frame(cv, vw.x, vw.y, { xl: 'σ', equal: true });
        if (current !== 'sketch') drawBranches(f, memo(`a4q3p${p.T}`, () => locusBranches([1 / p.T], [1, A.c, 0, 0], 1e-5, 1e2, 400)), css('--locus'), 2, 0.5);
        if (done('sketch')) {
          const mine = answer('locus');
          (Array.isArray(mine) ? mine : []).forEach(s => line(f, s.map(q => q[0]), s.map(q => q[1]), css('--a'), 2));
          drawBranches(f, compBranches(p, A), css('--a'), 1.6, 0.5);
        }
        if (done('desired')) { zetaRay(f, p.zeta, css('--axis')); wnCircle(f, p.wn, css('--axis')); }
        if (done('plantAngle')) { ray(f, 0, s1, css('--b')); ray(f, -A.c, s1, css('--b')); }
        if (current === 'bisect' || done('bisect')) bisectorLines(f, s1, A.bis, vw.x[0], css('--d'), done('bisect'));
        if (done('bzp')) {
          line(f, [-A.z, s1[0]], [0, s1[1]], css('--c'), 1.2, [5, 3]); text(f, -A.z, 0, `${nt(A.thz, 3)}°`, css('--c'), -34, -8);
          ray(f, -A.pp, s1, css('--warn')); mark(f, -A.z, 0, 'o', css('--c')); mark(f, -A.pp, 0, 'x', css('--warn')); }
        mark(f, 0, 0, 'x', css('--b')); mark(f, 0, 0, 'x', css('--b'), 10); text(f, 0, 0, '×2', css('--b'), 6, -8);
        mark(f, -A.c, 0, 'x', css('--b'));
        if (done('desired')) [1, -1].forEach(sg => mark(f, s1[0], sg * s1[1], 'target', css('--target')));
        if (done('Kc')) [1, -1].forEach(sg => mark(f, s1[0], sg * s1[1], 'dot', css('--d'), 6));
        if (done('cl')) [A.s3, A.s4].forEach(x => mark(f, x, 0, 'dot', css('--d'), 6));
        return f;
      },
    },
    {
      id: 'step', title: 'Step response of the attitude with the lead', h: 220, hover: 'time',
      legend: [['--a', 'with the lead compensator'], ['--muted', 'ideal 2nd order, same ζ and ωn']],
      draw(cv, { p, A, done }) {
        const T = 12 / A.sig, ideal = sim([p.wn * p.wn], [1, 2 * A.sig, p.wn * p.wn], () => 1, T, 1500);
        const ser = [{ y: ideal.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }];
        if (done('desired')) ser.push({ y: ideal.Y, col: css('--muted'), w: 1.6, dash: [5, 3] });
        let os = null;
        if (done('Kc')) {
          const num = pscale(pmul([1, A.z], [1, A.c]), A.Kc), den = padd(loopDen(p, A), pscale([1, A.z], A.Kc / p.T));
          const s = sim(num, den, () => 1, T, 2400); ser.push({ y: s.Y, col: css('--a') }); os = (Math.max(...s.Y) - 1) * 100;
        }
        const f = timePlot(cv, ideal.T, ser, { hi: 1.5, clamp: [-1, 3] });
        if (!done('desired')) note(f, 'The response appears once the target is set.');
        if (os !== null) text(f, T, 1.5, `overshoot ${os.toFixed(1)} %`, css('--a'), -8, 14, 'right');
        return f;
      },
    },
  ],

  remember: [
    r`With \(H\) in the feedback path, the root locus (angle and magnitude conditions) is that of \(G_cGH\): the sensor pole counts.`,
    r`A double pole contributes its angle twice and its distance squared.`,
    r`\(\phi_{def}=-180^\circ-\angle GH(s_1)\); bisector between the leftward horizontal and the line \(s_1\to0\); zero and pole at \(\pm\phi_{def}/2\).`,
    r`Other closed-loop poles: divide the characteristic polynomial by \(s^2+2\zeta\omega_ns+\omega_n^2\); check with the sum of the poles.`,
  ],
};
