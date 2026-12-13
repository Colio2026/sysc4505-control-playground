// Day 9: lead compensator by root locus. Plant Kg / (s (s+a)); find Gc = Kc (s+z)/(s+p) for a desired pole pair.
// Two methods: the zero is given (the problem set), or both are placed by Prof. Schwartz's bisector construction (notes p.59-61).
import {
  F, Pt, Dir, Sketch, GRAPH, W, n, nt, dg, pick, C, pmul, padd, pscale, roots, sim, memo, deg, rad, cabs, csub, wrap180,
  angleFrom, angleSum, gainAt, locusBranches,
  frame, line, text, note, mark, zetaRay, wnCircle, css, timePlot, drawBranches,
} from '../../../playground/kit.js';

const r = String.raw;
const plantDen = p => [1, p.a, 0];
const olDen = (p, pp) => pmul(plantDen(p), [1, pp]);                 // s (s+a) (s+p)
const clDen = (p, z, pp, Kc) => padd(olDen(p, pp), pscale([1, z], Kc * p.Kg));
const pol = rs => rs.map(q => (Math.abs(q[1]) < 1e-9 ? nt(q[0], 3) : `${nt(q[0], 3)}${q[1] < 0 ? '−' : '+'}j${nt(Math.abs(q[1]), 3)}`)).join(',  ');
const given = p => p.method !== 'bisector';
const bisector = p => p.method === 'bisector';
// Workings: a square with negatives in brackets; the protractor angle of a vector (dx, dy), dy > 0; a distance to s1.
const sq = x => (x < 0 ? `(${n(x)})^2` : `${n(x)}^2`);
const angTex = (dx, dy) => (Math.abs(dx) < 1e-9 ? r`90^\circ` : dx > 0 ? r`\tan^{-1}\dfrac{${n(dy)}}{${n(dx)}}` : r`180^\circ-\tan^{-1}\dfrac{${n(dy)}}{${n(-dx)}}`);
const distTex = (dx, dy, d) => r`\sqrt{${sq(dx)}+${sq(dy)}}=${n(d)}`;
const s1Tex = A => r`s_1=${n(A.s1re)}+j${n(A.s1im)}`;

// Where a ray from s1 at angle g (degrees, pointing below the axis) meets the real axis: returns the distance to the left of 0.
const hitAxis = (s1, g) => { const t = s1[1] / -Math.sin(rad(g)); return -(s1[0] + t * Math.cos(rad(g))); };

function solve(p) {
  const sig = p.zeta * p.wn, wd = p.wn * Math.sqrt(1 - p.zeta * p.zeta), s1 = [-sig, wd];
  const ang0 = angleFrom(C(0), s1), anga = angleFrom(C(-p.a), s1), phi = ang0 + anga - 180;
  // Bisector construction: the horizontal from s1 (pointing left, 180°) and the line s1 -> origin, bisected; zero and pole at ±phi/2.
  const toOrigin = deg(Math.atan2(-wd, sig)), bis = (toOrigin - 180) / 2;
  let z, pp, thz, thp;
  if (bisector(p)) {
    z = hitAxis(s1, bis + phi / 2); pp = hitAxis(s1, bis - phi / 2);
    thz = angleFrom(C(-z), s1); thp = angleFrom(C(-pp), s1);
  } else {
    z = p.z; thz = angleFrom(C(-z), s1); thp = thz - phi; pp = sig + wd / Math.tan(rad(thp));
  }
  const m0 = cabs(s1), ma = cabs(csub(s1, C(-p.a))), mp = cabs(csub(s1, C(-pp))), mz = cabs(csub(s1, C(-z)));
  const Kc = m0 * ma * mp / (p.Kg * mz);
  return {
    sig, wd, s1re: -sig, s1im: wd, ang0, anga, angG: -(ang0 + anga), phi, toOrigin, bis, z, thz, thp, pp, m0, ma, mp, mz, Kc,
    third: -p.a - pp + 2 * sig, KvOld: p.Kg / p.a, KvNew: Kc * z * p.Kg / (pp * p.a),
    Kplain: Math.pow(p.a / (2 * p.zeta), 2) / p.Kg,   // gain alone that gives the same zeta
  };
}

// The s-plane window, shared by the plot and the sketch grader.
const VIEW = (p, A) => ({ x: [-Math.max(2.6 * A.z, 1.8 * p.wn, A.pp + 1), 1.8], y: [-p.wn * 1.25, p.wn * 1.25] });
const compBranches = (p, z, pp) => memo(`d9c${p.a},${p.Kg},${z},${pp}`, () => locusBranches([1, z], olDen(p, pp), 1e-2, 1e4, 500));
const s1Of = A => [A.s1re, A.s1im];
const ptTol = p => ({ r: Math.max(0.1, 0.04 * p.wn) });

export default {
  id: 'day09',
  title: 'Lead compensator (root locus)',
  source: 'Assignment 4, Q3 · bisector method: notes p.59-61',
  tagline: 'Gain alone cannot put the poles where you want them: the angles are short of 180°. A lead zero and pole make up exactly the missing angle, and you place them with a protractor.',
  params: {
    pdf: { Kg: 4, a: 2, zeta: 0.5, wn: 4, z: 3, method: 'given' },
    remix: rng => {
      const p = { Kg: pick(rng, [1, 2, 4, 5, 10]), a: pick(rng, [1, 2, 3, 4]), zeta: pick(rng, [0.5, 0.6, 0.707]), wn: pick(rng, [3, 4, 5, 6]), method: pick(rng, ['given', 'bisector']) };
      p.z = Math.round(2 * p.zeta * p.wn) / 2 + pick(rng, [0.5, 1, 1.5]);
      const A = solve(p);
      const ok = A.phi > 8 && A.phi < 65 && A.z > 0.3 && A.pp > A.z + 0.3 && A.thp > 12 && A.thp < 80 && A.Kc > 0;
      return ok ? p : null;
    },
  },
  key: { s1re: -2, s1im: 3.464, phi: 30, pp: 5.6, Kc: 4.8, third: -3.6, KvNew: 5.14, KvOld: 2 },
  // Prof. Schwartz's worked example of the bisector method (same plant and spec): zero −2.9, pole −5.5, K = 4.7.
  examples: [{ params: { Kg: 4, a: 2, zeta: 0.5, wn: 4, method: 'bisector' }, expect: { z: 2.9, pp: 5.5, Kc: 4.7 }, source: 'notes p.60-61' }],
  solve,

  problem: p => dg.loop({ blocks: [{ n: 'Kc (s + z)', d: 's + p' }, { n: `${p.Kg}`, d: `s(s+${p.a})` }] })
    + r`<p>Design the lead compensator \(G_c(s)=K_c\dfrac{s+z}{s+p}\) so the dominant closed-loop poles have \(\zeta=${p.zeta}\) and \(\omega_n=${p.wn}\) rad/s.
      ${given(p) ? r`Place the zero at \(s=-${p.z}\).` : r`Place the zero and the pole by the <b>bisector method</b> (Prof. Schwartz, notes p.59-61).`}
      Find <b>(a)</b> the desired poles, <b>(b)</b> the angle deficiency, <b>(c)</b> ${given(p) ? r`\(p\)` : r`\(z\) and \(p\)`}, <b>(d)</b> \(K_c\) from the magnitude condition,
      <b>(e)</b> the third closed-loop pole, <b>(f)</b> the new \(K_v\) and the old \(K_v\). Then sketch the compensated root locus.</p>`,

  intro: (p, A) => r`With gain alone, the complex closed-loop poles of \(\dfrac{${p.Kg}}{s(s+${p.a})}\) are stuck on the vertical line \(\sigma=-${n(p.a / 2)}\): you can choose \(\zeta\) or \(\omega_n\), never both.
    The spec (\(\zeta=${p.zeta},\ \omega_n=${p.wn}\)) asks for poles at \(${n(A.s1re)}\pm j${n(A.s1im)}\), which is off that line. <b>No gain can put them there.</b>
    A lead compensator adds the missing angle so the root locus bends through the target.`,
  insights: {
    desired: (p, A) => r`This is the target. The gain-alone locus passes at \(\sigma=-${n(p.a / 2)}\), not through \(\sigma=${n(A.s1re)}\): the plant alone cannot meet the spec.`,
    plantAngle: (p, A) => r`\(\angle G(s_1)=${n(A.angG)}^\circ\), not \(-180^\circ\): the angle condition fails. That is the precise meaning of "no gain can put a pole here".`,
    phi: (p, A) => r`The compensator must add \(+${n(A.phi)}^\circ\) at \(s_1\). A zero closer to the origin than its pole adds positive angle: that is why it is called a <i>lead</i>.`,
    zeroAngle: (p, A) => r`The zero contributes \(+${n(A.thz)}^\circ\); the pole may take back only \(${n(A.thp)}^\circ\), so the net is the \(+${n(A.phi)}^\circ\) you need.`,
    pole: (p, A) => r`With the pole at \(-${n(A.pp)}\) the angles at \(s_1\) add to \(-180^\circ\): <b>the compensated locus now passes through the target.</b>`,
    bisect: r`The bisector is the axis the zero and pole are placed symmetrically about. It keeps them as close together as the geometry allows, which keeps the extra gain the compensator needs small.`,
    bzp: (p, A) => r`Zero at \(-${n(A.z)}\), pole at \(-${n(A.pp)}\): between them they add exactly \(${n(A.phi)}^\circ\) at \(s_1\), so the locus bends through the target.`,
    Kc: (p, A) => r`\(K_c=${n(A.Kc)}\) puts the closed-loop pair exactly at the spec, \(\zeta=${p.zeta}\) and \(\omega_n=${p.wn}\). The step response shows it: the same damping as before, much faster.`,
    third: (p, A) => r`The third pole at \(${n(A.third)}\) sits near the zero at \(-${n(A.z)}\), so their effects nearly cancel: the response stays close to second order, with a little extra overshoot.`,
    Kv: (p, A) => r`\(K_v\) went from ${n(A.KvOld)} to ${n(A.KvNew)}: the lead made the loop faster <i>and</i> cut the ramp error by ${n(A.KvNew / A.KvOld, 2)}×. If \(K_v\) were still too small, a lag would be added on top (lead-lag).`,
    sketch: r`The compensated locus passes through \(s_1\): the design is proven on the same picture the exam asks you to draw.`,
  },

  steps: [
    {
      id: 'desired', title: '(a) Desired closed-loop poles',
      do: p => r`Turn the spec \(\zeta=${p.zeta},\ \omega_n=${p.wn}\) into a point \(s_1\) on the \(s\)-plane. (Graphically: it is where the \(\zeta\) line meets the circle of radius \(\omega_n\).)`,
      formula: { name: 'Poles from ζ and ωn', tex: r`s_1=-[[\zeta\omega_n]]\pm j\,\omega_n\sqrt{[[1-\zeta^2]]}`, wrong: [r`\omega_n`, r`1+\zeta^2`, r`2\zeta`] },
      fields: [F('s1re', 'Re', (p, A) => A.s1re), F('s1im', 'Im', (p, A) => A.s1im)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.s1re - A.sig) < 0.02, say: 'Left half plane: the real part is negative.' }],
      hints: [p => r`Real part \(-${p.zeta}\cdot${p.wn}\). Imaginary part \(${p.wn}\sqrt{1-${p.zeta}^2}\).`],
      working: (p, A) => W({
        given: r`\(\zeta=${p.zeta}\), \(\omega_n=${p.wn}\) rad/s`,
        need: r`the desired closed-loop poles \(s_1\)`,
        formulas: r`\(s_1=-\zeta\omega_n\pm j\,\omega_n\sqrt{1-\zeta^2}\)`,
        work: [
          r`\(\sigma=\zeta\omega_n=${p.zeta}\times${p.wn}=${n(A.sig)}\)`,
          r`\(\omega_d=${p.wn}\sqrt{1-${p.zeta}^2}=${p.wn}\sqrt{${n(1 - p.zeta * p.zeta)}}\)`,
          r`\(\phantom{\omega_d}=${p.wn}\times${n(Math.sqrt(1 - p.zeta * p.zeta))}=${n(A.wd)}\)`,
        ],
        therefore: r`The desired poles are \(s_1=${n(A.s1re)}\pm j${n(A.s1im)}\).`,
      }),
      draws: 'The target poles are on the s-plane. The grey locus (gain alone) does not pass through them.', pulse: ['sp', 'step'],
    },
    {
      id: 'plantAngle', title: '(b) Angle of the plant at s₁',
      do: p => r`Measure the angle of the vector from each plant pole to \(s_1\) with the protractor (the ruler on the plot reads it; it snaps to \(s_1\)). Then the angle of \(G(s_1)\).`,
      formula: { name: 'Angle of G at a point', tex: r`\begin{gathered}\angle G(s_1)=\sum\angle(\text{from }[[\text{zeros}]])\\-\sum\angle(\text{from }[[\text{poles}]])\end{gathered}`, wrong: [r`\text{gains}`, r`\text{asymptotes}`] },
      fields: [
        F('ang0', 'from the pole at 0', (p, A) => A.ang0, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('anga', p => `from the pole at −${p.a}`, (p, A) => A.anga, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('angG', r`\(\angle G(s_1)\)`, (p, A) => A.angG, { unit: '°', tol: { abs: 0.8 }, graph: { abs: 3 }, mod: 360 }),
      ],
      hints: [(p, A) => r`From 0 the vector is \((${n(A.s1re)},\ ${n(A.s1im)})\): second quadrant, so \(180^\circ-\tan^{-1}(${n(A.s1im)}/${n(A.sig)})\).`, 'The plant has no zeros, so the angle of G is minus the sum of the two pole angles.'],
      working: (p, A) => W({
        given: r`\(${s1Tex(A)}\); plant poles at \(0\) and \(-${p.a}\), no zeros`,
        need: r`the angle from each plant pole to \(s_1\), and \(\angle G(s_1)\)`,
        formulas: r`\(\angle G(s_1)=-(\theta_0+\theta_a)\) (no zeros)`,
        work: [
          r`\(\theta_0=${angTex(A.s1re, A.wd)}=${n(A.ang0)}^\circ\)`,
          r`\(\theta_a=${angTex(p.a - A.sig, A.wd)}=${n(A.anga)}^\circ\)`,
          r`\(\angle G(s_1)=-(${n(A.ang0)}^\circ+${n(A.anga)}^\circ)=${n(A.angG)}^\circ\)`,
        ],
        therefore: r`\(\theta_0=${n(A.ang0)}^\circ\), \(\theta_a=${n(A.anga)}^\circ\), so \(\angle G(s_1)=${n(A.angG)}^\circ\), not \(-180^\circ\): \(s_1\) is not on the gain-alone locus.`,
      }),
      draws: 'The vectors from the plant poles are drawn with their angles.', pulse: ['sp'],
    },
    {
      id: 'phi', title: '(b) Angle deficiency',
      do: r`The angle condition needs \(-180^\circ\). How many degrees must the compensator add?`,
      formula: { name: 'Angle deficiency', tex: r`\phi_{def}=\big|\angle G(s_1)\big|-[[180^\circ]]`, wrong: [r`90^\circ`, r`360^\circ`, r`0^\circ`] },
      derivation: r`With gain alone the angle at \(s_1\) is fixed by the plant, and it is not \(-180^\circ\), so no value of \(K\) can put a pole there. A lead compensator has its zero closer to the origin than its pole, so at \(s_1\) the zero's angle is bigger than the pole's: it contributes a net <i>positive</i> angle. Choose it to equal the shortfall.
        <p>On the plot: the angle at \(s_1\) between the line to the lead zero and the line to the lead pole <i>is</i> the lead angle. That is what you set with the protractor in the next step.</p>`,
      fields: [F('phi', r`\(\phi_{def}\)`, (p, A) => A.phi, { unit: '°', tol: { abs: 0.8 }, graph: { abs: 3 } })],
      hints: [(p, A) => r`\(${n(-A.angG)}^\circ-180^\circ\)`],
      working: (p, A) => W({
        given: r`\(\angle G(s_1)=${n(A.angG)}^\circ\); the angle condition needs \(-180^\circ\)`,
        need: r`the angle deficiency \(\phi_{def}\)`,
        formulas: r`\(\phi_{def}=\big|\angle G(s_1)\big|-180^\circ\)`,
        work: r`\(\phi_{def}=${n(-A.angG)}^\circ-180^\circ=${n(A.phi)}^\circ\)`,
        therefore: r`The compensator must add \(+${n(A.phi)}^\circ\) at \(s_1\).`,
      }),
    },

    // ---- zero given (the problem set) ----
    {
      id: 'zeroAngle', title: '(c) Angles of the lead zero and pole', when: given,
      do: p => r`The zero is given at \(s=-${p.z}\). Measure its angle to \(s_1\), then work out the angle the pole must have.`,
      formula: { name: 'Lead angle', tex: r`\theta_z-[[\theta_p]]=[[\phi_{def}]]`, wrong: [r`180^\circ`, r`\theta_z`, r`\zeta`] },
      fields: [
        F('thz', r`\(\theta_z\)`, (p, A) => A.thz, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle }),
        F('thp', r`\(\theta_p\)`, (p, A) => A.thp, { unit: '°', tol: { abs: 0.8 }, graph: { abs: 3 } }),
      ],
      hints: [(p, A) => r`From the zero the vector is \((${n(p.z - A.sig)},\ ${n(A.s1im)})\).`, r`\(\theta_p=\theta_z-\phi_{def}\)`],
      working: (p, A) => W({
        given: r`\(${s1Tex(A)}\), zero at \(-${p.z}\), \(\phi_{def}=${n(A.phi)}^\circ\)`,
        need: r`the zero's angle \(\theta_z\) and the pole's angle \(\theta_p\)`,
        formulas: [r`\(\theta_z=\tan^{-1}\dfrac{\omega_d}{z-\sigma}\)`, r`\(\theta_z-\theta_p=\phi_{def}\)`],
        work: [
          r`\(z-\sigma=${p.z}-${n(A.sig)}=${n(p.z - A.sig)}\)`,
          r`\(\theta_z=${angTex(p.z - A.sig, A.wd)}=${n(A.thz)}^\circ\)`,
          r`\(\theta_p=${n(A.thz)}^\circ-${n(A.phi)}^\circ=${n(A.thp)}^\circ\)`,
        ],
        therefore: r`\(\theta_z=${n(A.thz)}^\circ\), and the pole must have \(\theta_p=${n(A.thp)}^\circ\).`,
      }),
      draws: 'The zero\'s vector and angle are drawn.', pulse: ['sp'],
    },
    {
      id: 'pole', title: '(c) Place the lead pole', when: given,
      do: r`On paper: from \(s_1\), rotate the line to the zero by \(\phi_{def}\) (away from the origin) and rule it down to the real axis. The pole is where it lands.
        <b>Click the pole on the real axis</b>: the protractor at \(s_1\) shows the angle between your line and the line to the zero. Then type \(p\).`,
      formula: { name: 'Pole from its angle', tex: r`p=\sigma+\dfrac{[[\omega_d]]}{\tan[[\theta_p]]}`, wrong: [r`\sigma`, r`\theta_z`, r`\omega_n`] },
      derivation: r`The angle at \(s_1\) between the lines to the zero and to the pole is \(\theta_z-\theta_p=\phi_{def}\). So the construction is just: line to the zero, turn by \(\phi_{def}\), extend to the axis.
        <p class="lbl">the same thing by trigonometry</p>Right triangle under \(s_1\): height \(\omega_d\), base from \(-p\) to \(-\sigma\), so \(\tan\theta_p=\dfrac{\omega_d}{p-\sigma}\).`,
      fields: [Pt('pole', 'Lead pole', 'sp', (p, A) => [-A.pp, 0], {
        tol: ptTol, compare: 'x', constrain: () => ({ y: 0 }),
        protractor: (p, A) => ({ at: s1Of(A), ref: [-A.z, 0] }),
      })],
      mistakes: [{ when: (v, p, A) => v.pole[0] > -A.z, say: 'A lead pole sits further from the origin than its zero (left of it).' }],
      hints: [(p, A) => r`The protractor should read \(${n(A.phi)}^\circ\) when you are on the pole.`, (p, A) => r`By trigonometry: \(p=${n(A.sig)}+\dfrac{${n(A.wd)}}{\tan ${n(A.thp)}^\circ}\).`],
      working: (p, A) => W({
        given: r`\(\sigma=${n(A.sig)}\), \(\omega_d=${n(A.wd)}\), \(\theta_z=${n(A.thz)}^\circ\), \(\theta_p=${n(A.thp)}^\circ\), zero at \(-${n(A.z)}\)`,
        need: r`the lead pole \(p\)`,
        formulas: r`\(p=\sigma+\dfrac{\omega_d}{\tan\theta_p}\) (line to the zero turned by \(\phi_{def}\))`,
        work: [
          r`\(p=${n(A.sig)}+\dfrac{${n(A.wd)}}{\tan ${n(A.thp)}^\circ}\)`,
          r`\(\phantom{p}=${n(A.sig)}+\dfrac{${n(A.wd)}}{${n(Math.tan(rad(A.thp)))}}=${n(A.sig)}+${n(A.pp - A.sig)}=${n(A.pp)}\)`,
          r`check: \(\theta_z-\theta_p=${n(A.thz)}^\circ-${n(A.thp)}^\circ=${n(A.phi)}^\circ=\phi_{def}\)`,
        ],
        therefore: r`The lead pole is at \(s=-${n(A.pp)}\): \(G_c(s)=K_c\dfrac{s+${n(A.z)}}{s+${n(A.pp)}}\).`,
      }),
      draws: 'The lead pole is placed. The angles at s₁ now add to −180°.', pulse: ['sp'],
    },

    // ---- bisector method (notes p.59-61) ----
    {
      id: 'bisect', title: '(c) Bisect the angle at s₁', when: bisector,
      do: r`Prof. Schwartz's construction: from \(s_1\) draw a horizontal line to the left and the line to the origin (both are on the plot).
        <b>Drag the arrow from \(s_1\) along the bisector</b> of the angle between them.`,
      formula: { name: 'Bisector method', tex: r`\begin{gathered}\text{bisect the angle between the }[[\text{horizontal}]]\text{ through }s_1\\\text{and the line from }s_1\text{ to the }[[\text{origin}]]\end{gathered}`, wrong: [r`\text{vertical}`, r`\text{zero}`, r`\text{centroid}`] },
      derivation: r`The bisector is the line around which the zero and the pole are placed symmetrically, \(\phi_{def}/2\) either side. Of all the zero/pole pairs that add \(\phi_{def}\), this one keeps the pole and zero as close together as the geometry allows, which keeps the extra gain small (notes p.59).`,
      fields: [Dir('bis', 'Bisector', 'sp', (p, A) => s1Of(A), (p, A) => A.bis, { tol: { abs: 3 } })],
      hints: [(p, A) => r`The line to the origin points at \(${n(A.toOrigin)}^\circ\), the horizontal at \(180^\circ\) (same as \(-180^\circ\)). The bisector is halfway between them, below the axis.`],
      working: (p, A) => W({
        given: r`\(${s1Tex(A)}\), so \(\sigma=${n(A.sig)}\), \(\omega_d=${n(A.wd)}\)`,
        need: r`the direction of the bisector from \(s_1\)`,
        formulas: [r`line \(s_1\to0\): \(-\tan^{-1}\dfrac{\omega_d}{\sigma}\)`, r`horizontal to the left: \(-180^\circ\)`, r`bisector \(=\tfrac12(\text{sum of the two})\)`],
        work: [
          r`\(s_1\to0\): \(-\tan^{-1}\dfrac{${n(A.wd)}}{${n(A.sig)}}=${n(A.toOrigin)}^\circ\)`,
          r`bisector \(=\tfrac12\big((${n(A.toOrigin)}^\circ)+(-180^\circ)\big)=${n(A.bis)}^\circ\)`,
        ],
        therefore: r`The bisector leaves \(s_1\) at \(${n(A.bis)}^\circ\), \(${n(A.bis + 180)}^\circ\) below the leftward horizontal.`,
      }),
      draws: 'The bisector is drawn.', pulse: ['sp'],
    },
    {
      id: 'bzp', title: '(c) Zero and pole at ±φdef/2', when: bisector,
      do: (p, A) => r`Rotate \(\phi_{def}/2=${n(A.phi / 2)}^\circ\) either side of the bisector and extend both lines to the real axis.
        The line toward the origin gives the <b>zero</b>, the other the <b>pole</b>. Click both on the real axis (choose which one you are placing with its button); the protractor measures from the bisector.`,
      formula: { name: 'Bisector method: the split', tex: r`\text{zero and pole at }\pm[[\tfrac{\phi_{def}}{2}]]\text{ from the bisector}`, wrong: [r`\phi_{def}`, r`2\phi_{def}`, r`90^\circ`] },
      fields: [
        Pt('bz', 'Lead zero', 'sp', (p, A) => [-A.z, 0], { tol: ptTol, compare: 'x', constrain: () => ({ y: 0 }), protractor: (p, A) => ({ at: s1Of(A), ref: [A.s1re + Math.cos(rad(A.bis)), A.s1im + Math.sin(rad(A.bis))] }) }),
        Pt('bp', 'Lead pole', 'sp', (p, A) => [-A.pp, 0], { tol: ptTol, compare: 'x', constrain: () => ({ y: 0 }), protractor: (p, A) => ({ at: s1Of(A), ref: [A.s1re + Math.cos(rad(A.bis)), A.s1im + Math.sin(rad(A.bis))] }) }),
      ],
      mistakes: [{ when: (v, p, A) => v.bz[0] < v.bp[0], say: 'Zero and pole are swapped: in a lead compensator the zero is the one nearer the origin.' }],
      hints: [(p, A) => r`The protractor should read \(${n(A.phi / 2)}^\circ\) for each.`, (p, A) => r`The zero line points at \(${n(A.bis + A.phi / 2)}^\circ\), the pole line at \(${n(A.bis - A.phi / 2)}^\circ\).`],
      working: (p, A) => {
        const zl = A.bis + A.phi / 2, pl = A.bis - A.phi / 2;
        const ex = p.Kg === 4 && p.a === 2 && p.zeta === 0.5 && p.wn === 4;
        return W({
          given: r`\(${s1Tex(A)}\), bisector at \(${n(A.bis)}^\circ\), \(\phi_{def}=${n(A.phi)}^\circ\)`,
          need: r`the lead zero \(z\) and pole \(p\) on the real axis`,
          formulas: [
            r`zero line: bisector \(+\tfrac{\phi_{def}}{2}\)`,
            r`pole line: bisector \(-\tfrac{\phi_{def}}{2}\)`,
            r`a line at angle \(g\) from \(s_1\) meets the axis at`,
            r`\(-\Big(\sigma+\dfrac{\omega_d}{\tan\theta}\Big)\), with \(\theta=180^\circ+g\)`,
          ],
          work: [
            r`zero line: \(${n(A.bis)}^\circ+${n(A.phi / 2)}^\circ=${n(zl)}^\circ\), so \(\theta_z=${n(A.thz)}^\circ\)`,
            r`\(z=${n(A.sig)}+\dfrac{${n(A.wd)}}{\tan ${n(A.thz)}^\circ}=${n(A.sig)}+${n(A.z - A.sig)}=${n(A.z)}\)`,
            r`pole line: \(${n(A.bis)}^\circ-${n(A.phi / 2)}^\circ=${n(pl)}^\circ\), so \(\theta_p=${n(A.thp)}^\circ\)`,
            r`\(p=${n(A.sig)}+\dfrac{${n(A.wd)}}{\tan ${n(A.thp)}^\circ}=${n(A.sig)}+${n(A.pp - A.sig)}=${n(A.pp)}\)`,
          ],
          therefore: r`Zero at \(-${n(A.z)}\), pole at \(-${n(A.pp)}\): \(G_c(s)=K_c\dfrac{s+${n(A.z)}}{s+${n(A.pp)}}\).`
            + (ex ? r` (Prof. Schwartz's example, the same numbers: zero \(-2.9\), pole \(-5.5\).)` : ''),
        });
      },
      draws: 'The lead zero and pole are placed. The angles at s₁ now add to −180°.', pulse: ['sp'],
    },

    // ---- both methods ----
    {
      id: 'Kc', title: '(d) Kc from the magnitude condition',
      do: p => r`Measure the four distances to \(s_1\) with the ruler, then solve \(|G_c(s_1)G(s_1)|=1\) for \(K_c\). Remember the plant already has a gain of ${p.Kg}.`,
      formula: { name: 'Magnitude condition with a compensator', tex: r`K_c=\dfrac{|s_1|\,|s_1+a|\,|s_1+p|}{[[K_g]]\,[[|s_1+z|]]}`, wrong: ['1', '|s_1-z|', r`\phi_{def}`] },
      fields: [
        F('m0', r`\(|s_1|\)`, (p, A) => A.m0, { tol: { rel: 0.01 }, graph: GRAPH.length }), F('ma', p => r`\(|s_1+${p.a}|\)`, (p, A) => A.ma, { tol: { rel: 0.01 }, graph: GRAPH.length }),
        F('mp', r`\(|s_1+p|\)`, (p, A) => A.mp, { tol: { rel: 0.015 }, graph: GRAPH.length }), F('mz', r`\(|s_1+z|\)`, (p, A) => A.mz, { tol: { rel: 0.015 }, graph: GRAPH.length }),
        F('Kc', r`\(K_c\)`, (p, A) => A.Kc, { tol: { rel: 0.025 }, graph: GRAPH.gain }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Kc - A.Kc * p.Kg) < 0.06 * A.Kc * p.Kg && p.Kg !== 1, say: (v, p) => r`Divide by the plant gain ${p.Kg} too: it is already part of the loop.` }],
      hints: [(p, A) => r`\(|s_1|=\omega_n=${p.wn}\). The others are \(\sqrt{(\text{horizontal})^2+${n(A.wd)}^2}\), or read them with the ruler.`, 'Pole distances on top, the zero distance and the plant gain on the bottom.'],
      working: (p, A) => W({
        given: r`\(${s1Tex(A)}\), \(K_g=${p.Kg}\); poles \(0,\ -${p.a},\ -${n(A.pp)}\); zero \(-${n(A.z)}\)`,
        need: r`\(K_c\) from the magnitude condition`,
        formulas: [r`\(K_c=\dfrac{|s_1|\,|s_1+a|\,|s_1+p|}{K_g\,|s_1+z|}\)`, r`\(|s_1+c|=\sqrt{(c-\sigma)^2+\omega_d^2}\)`],
        work: [
          r`\(|s_1|=${distTex(A.sig, A.wd, A.m0)}\)`,
          r`\(|s_1+${p.a}|=${distTex(p.a - A.sig, A.wd, A.ma)}\)`,
          r`\(|s_1+${n(A.pp)}|=${distTex(A.pp - A.sig, A.wd, A.mp)}\)`,
          r`\(|s_1+${n(A.z)}|=${distTex(A.z - A.sig, A.wd, A.mz)}\)`,
          r`\(K_c=\dfrac{${n(A.m0)}\times${n(A.ma)}\times${n(A.mp)}}{${p.Kg}\times${n(A.mz)}}\)`,
          r`\(\phantom{K_c}=\dfrac{${n(A.m0 * A.ma * A.mp)}}{${n(p.Kg * A.mz)}}=${n(A.Kc)}\)`,
        ],
        therefore: r`\(K_c=${n(A.Kc)}\) puts the closed-loop poles at \(s_1=${n(A.s1re)}\pm j${n(A.s1im)}\).`,
      }),
      draws: 'The loop is closed with your compensator: the poles land on the target.', pulse: ['sp', 'step'],
    },
    {
      id: 'third', title: '(e) Third closed-loop pole',
      do: 'The compensator added a pole, so the closed loop is third order. Find the third pole.',
      formula: { name: 'Sum of the closed-loop poles', tex: r`\begin{gathered}\sum\text{closed-loop poles}=\sum[[\text{open-loop poles}]]\\\text{when }n-m\ge[[2]]\end{gathered}`, wrong: [r`\text{zeros}`, '1', '0'] },
      fields: [F('third', 'third pole at s =', (p, A) => A.third, { tol: { abs: 0.1 } })],
      hints: [(p, A) => r`Open-loop poles: \(0,\ -${p.a},\ -${n(A.pp)}\). Three poles, one zero: \(n-m=2\), so the rule applies.`],
      working: (p, A) => W({
        given: r`open-loop poles \(0,\ -${p.a},\ -${n(A.pp)}\); zero \(-${n(A.z)}\); closed-loop pair \(${n(A.s1re)}\pm j${n(A.s1im)}\)`,
        need: r`the third closed-loop pole \(s_3\)`,
        formulas: r`\(\sum\text{closed-loop poles}=\sum\text{open-loop poles}\) when \(n-m\ge2\)`,
        work: [
          r`\(n-m=3-1=2\), so the rule applies`,
          r`\(0+(-${p.a})+(-${n(A.pp)})=2(${n(A.s1re)})+s_3\)`,
          r`\(${n(-p.a - A.pp)}=${n(2 * A.s1re)}+s_3\)`,
          r`\(s_3=${n(-p.a - A.pp)}+${n(2 * A.sig)}=${n(A.third)}\)`,
        ],
        therefore: r`The third closed-loop pole is at \(s=${n(A.third)}\), near the zero at \(-${n(A.z)}\), which largely (not fully) cancels it: expect a little more overshoot than a pure \(\zeta=${p.zeta}\) pair.`,
      }),
      draws: 'The third pole is labelled.', pulse: ['sp'],
    },
    {
      id: 'Kv', title: '(f) Velocity constant, before and after',
      do: r`Find \(K_v\) for the plant alone (unity gain) and with the compensator in place.`,
      formula: { name: 'Kv with a lead compensator', tex: r`K_v=\lim_{s\to0}[[s]]\,G_c(s)\,G(s)=\dfrac{K_c\,[[z]]\,K_g}{[[p]]\,a}`, wrong: ['s^2', '1', r`\omega_n`] },
      fields: [F('KvOld', r`old \(K_v\)`, (p, A) => A.KvOld, { unit: 's⁻¹' }), F('KvNew', r`new \(K_v\)`, (p, A) => A.KvNew, { unit: 's⁻¹', tol: { rel: 0.03 }, graph: GRAPH.gain })],
      hints: [p => r`Old: \(\lim s\cdot\dfrac{${p.Kg}}{s(s+${p.a})}\).`, r`New: put \(s=0\) in \(G_c\) as well: it contributes \(K_c\,z/p\).`],
      working: (p, A) => W({
        given: r`\(K_g=${p.Kg}\), \(a=${p.a}\), \(K_c=${n(A.Kc)}\), \(z=${n(A.z)}\), \(p=${n(A.pp)}\)`,
        need: r`\(K_v\) of the plant alone and with the compensator`,
        formulas: [r`\(K_v=\lim_{s\to0}s\,G_c(s)\,G(s)\)`, r`old: \(\dfrac{K_g}{a}\); new: \(\dfrac{K_c\,z\,K_g}{p\,a}\)`],
        work: [
          r`\(K_v^{old}=\dfrac{${p.Kg}}{${p.a}}=${n(A.KvOld)}\)`,
          r`\(K_v^{new}=\dfrac{${n(A.Kc)}\times${n(A.z)}\times${p.Kg}}{${n(A.pp)}\times${p.a}}\)`,
          r`\(\phantom{K_v^{new}}=\dfrac{${n(A.Kc * A.z * p.Kg)}}{${n(A.pp * p.a)}}=${n(A.KvNew)}\)`,
        ],
        therefore: r`\(K_v\) goes from ${n(A.KvOld)} to ${n(A.KvNew)} s\(^{-1}\): faster poles <i>and</i> a smaller ramp error.`,
      }),
    },
    {
      id: 'sketch', title: 'Sketch the compensated root locus',
      do: (p, A) => r`Show that the design works: sketch the root locus of \(K_c\dfrac{s+${n(A.z)}}{s+${n(A.pp)}}\cdot\dfrac{${p.Kg}}{s(s+${p.a})}\) as \(K_c\) varies. It must pass through \(s_1\).
        Hold the mouse button down and trace every branch.`,
      formula: { name: 'Asymptotes', tex: r`\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{[[n-m]]},\qquad\theta_k=\dfrac{(2k+1)\,180^\circ}{[[n-m]]}`, wrong: ['n+m', 'n', 'm'] },
      derivation: (p, A) => r`Three poles \((0,\ -${p.a},\ -${n(A.pp)})\) and one zero \((-${n(A.z)})\): two asymptotes at \(\pm90^\circ\) from \(\sigma_a=\dfrac{0-${p.a}-${n(A.pp)}+${n(A.z)}}{2}=${n((-p.a - A.pp + A.z) / 2)}\).
        Real axis on the locus where the count of real poles and zeros to the right is odd.`,
      fields: [Sketch('locus', 'Draw the compensated locus', 'sp', (p, A) => compBranches(p, A.z, A.pp), VIEW)],
      hints: [
        (p, A) => r`Two asymptotes, both vertical (\(\pm90^\circ\)), from \(\sigma_a=${n((-p.a - A.pp + A.z) / 2)}\). The branches from \(0\) and \(-${p.a}\) meet, break away and go up and down through \(s_1\) toward them.`,
        (p, A) => r`The third branch runs along the real axis from the lead pole \(-${n(A.pp)}\) to the lead zero \(-${n(A.z)}\).`,
        'In Learn mode the hover readout shows ∠G and K under the cursor while you sketch.',
      ],
      working: (p, A) => {
        const sa = (-p.a - A.pp + A.z) / 2;
        const x = [0, -p.a, -A.pp, -A.z].sort((u, w) => w - u), seg = (u, w) => r`\(${n(u)}\) to \(${n(w)}\)`;
        return W({
          given: r`poles \(0,\ -${p.a},\ -${n(A.pp)}\); zero \(-${n(A.z)}\); \(${s1Tex(A)}\), \(K_c=${n(A.Kc)}\)`,
          need: r`the compensated root locus as \(K_c\) varies`,
          formulas: [
            r`\(\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{n-m}\)`,
            r`\(\theta_k=\dfrac{(2k+1)180^\circ}{n-m}\)`,
            r`real axis: on the locus where the count to the right is odd`,
          ],
          work: [
            r`\(n-m=3-1=2\): \(\theta=\dfrac{180^\circ}{2}=\pm90^\circ\)`,
            r`\(\sigma_a=\dfrac{0-${p.a}-${n(A.pp)}+${n(A.z)}}{2}=${n(sa)}\)`,
            r`real axis: ${seg(x[0], x[1])} and ${seg(x[2], x[3])}`,
            r`at \(s_1\): \(\theta_z-\theta_p-\theta_0-\theta_a\)`,
            r`\(=${n(A.thz)}^\circ-${n(A.thp)}^\circ-${n(A.ang0)}^\circ-${n(A.anga)}^\circ=-180^\circ\)`,
          ],
          therefore: r`The locus runs on the real axis from ${seg(x[0], x[1])} and from ${seg(x[2], x[3])}, and its complex pair passes through \(s_1=${n(A.s1re)}\pm j${n(A.s1im)}\) (at \(K_c=${n(A.Kc)}\)) toward the vertical asymptotes at \(\sigma_a=${n(sa)}\).`,
        });
      },
      draws: 'The compensated locus is laid over your sketch: it passes through s₁.', pulse: ['sp'],
    },
  ],

  plots: [
    {
      id: 'sp', title: 's-plane: angles to the desired pole', h: 400, measure: true, hover: 's',
      snaps: ({ A, done }) => (done('desired') ? [s1Of(A)] : []),
      // Learn mode, while sketching: ∠G and K of the compensated loop under the cursor.
      loop: ({ p, A }) => ({ poles: [C(0), C(-p.a), C(-A.pp)], zeros: [C(-A.z)], k: p.Kg }), gauges: { after: 'Kv' },
      legend: [['--b', 'plant poles'], ['--c', 'lead zero'], ['--warn', 'lead pole'], ['--locus', 'locus, gain alone'], ['--a', 'compensated locus'], ['--d', 'closed-loop poles']],
      draw(cv, { p, A, v, done, fin, current, answer }) {
        const z = fin ? v.z : A.z, pp = fin ? v.pp : A.pp, s1 = s1Of(A), vw = VIEW(p, A);
        const f = frame(cv, vw.x, vw.y, { xl: 'σ', equal: true });
        const placed = done('pole') || done('bzp');
        if (current !== 'sketch') drawBranches(f, memo(`d9p${p.a}`, () => locusBranches([1], plantDen(p), 1e-2, 1e3, 300)), css('--locus'), 2, 1.5);
        if (done('sketch')) {
          const mine = answer('locus');
          (Array.isArray(mine) ? mine : []).forEach(s => line(f, s.map(q => q[0]), s.map(q => q[1]), css('--a'), 2));
          drawBranches(f, compBranches(p, z, pp), css('--a'), 1.6, 1.5);
        }
        if (done('desired')) { zetaRay(f, p.zeta, css('--axis')); wnCircle(f, p.wn, css('--axis')); }
        const ray = (x, col, lab) => { line(f, [x, s1[0]], [0, s1[1]], col, 1.2, [5, 3]); text(f, x, 0, lab, col, 4, 16); };
        if (done('plantAngle')) { ray(0, css('--b'), `${nt(A.ang0, 3)}°`); ray(-p.a, css('--b'), `${nt(A.anga, 3)}°`); }
        // Bisector construction lines.
        if (bisector(p) && (current === 'bisect' || done('bisect'))) {
          line(f, [s1[0], vw.x[0]], [s1[1], s1[1]], css('--d'), 1.2, [6, 4]);
          line(f, [s1[0], 0], [s1[1], 0], css('--d'), 1.2, [6, 4]);
          if (done('bisect')) { const g = rad(A.bis), L = s1[1] / -Math.sin(g); line(f, [s1[0], s1[0] + L * Math.cos(g)], [s1[1], 0], css('--d'), 1.6); }
        }
        if (given(p) || placed) {
          if (done('zeroAngle') || placed) ray(-z, css('--c'), `${nt(angleFrom(C(-z), s1), 3)}°`);
          mark(f, -z, 0, 'o', css('--c'));
        }
        if (placed) { ray(-pp, css('--warn'), `${nt(angleFrom(C(-pp), s1), 3)}°`); mark(f, -pp, 0, 'x', css('--warn')); }
        mark(f, 0, 0, 'x', css('--b')); mark(f, -p.a, 0, 'x', css('--b'));
        if (done('desired')) [1, -1].forEach(sg => mark(f, s1[0], sg * s1[1], 'target', css('--target')));
        if (done('Kc')) {
          const Kc = gainAt([C(0), C(-p.a), C(-pp)], [C(-z)], s1, p.Kg);
          roots(clDen(p, z, pp, Kc)).forEach(q => { if (done('third') || Math.abs(q[1]) > 1e-6) mark(f, q[0], q[1], 'dot', css('--d'), 6); });
        }
        return f;
      },
    },
    {
      id: 'step', title: 'Step response: gain alone at the same ζ, and with the lead', h: 220, hover: 'time',
      legend: [['--locus', 'gain alone (same ζ)'], ['--a', 'with the lead compensator']],
      draw(cv, { p, A, v, done, fin }) {
        const T = Math.max(9 / A.sig, 5 / (p.a / 2)), z = fin ? v.z : A.z, pp = fin ? v.pp : A.pp;
        const s0 = sim([p.Kg * A.Kplain], padd(plantDen(p), [p.Kg * A.Kplain]), () => 1, T, 1500), ser = [{ y: s0.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }];
        if (done('desired')) ser.push({ y: s0.Y, col: css('--locus'), w: 2.5 });
        let os = null;
        if (done('Kc')) {
          const Kc = gainAt([C(0), C(-p.a), C(-pp)], [C(-z)], s1Of(A), p.Kg);
          const s1 = sim(pscale([1, z], Kc * p.Kg), clDen(p, z, pp, Kc), () => 1, T, 1500);
          ser.push({ y: s1.Y, col: css('--a') }); os = (Math.max(...s1.Y) - 1) * 100;
        }
        const f = timePlot(cv, s0.T, ser, { hi: 1.5, clamp: [-1.5, 3.5] });
        if (!done('desired')) note(f, 'The comparison starts once the target is set.');
        if (os !== null) text(f, T, 1.5, `overshoot ${os.toFixed(1)} %`, css('--a'), -8, 14, 'right');
        return f;
      },
    },
  ],

  controls: [
    { id: 'z', label: 'lead zero at s = −z', min: 0.2, max: (p, A) => +(A.pp + 4).toFixed(1), step: 0.01, init: (p, A) => A.z },
    { id: 'pp', label: 'lead pole at s = −p', min: 0.5, max: (p, A) => +(2.2 * A.pp).toFixed(1), step: 0.01, init: (p, A) => A.pp },
  ],
  readout: ({ p, A, v }) => {
    const s1 = s1Of(A), poles = [C(0), C(-p.a), C(-v.pp)], zeros = [C(-v.z)];
    const err = wrap180(angleSum(poles, zeros, s1) + 180), Kc = gainAt(poles, zeros, s1, p.Kg);
    return `lead adds ${(angleFrom(zeros[0], s1) - angleFrom(poles[2], s1)).toFixed(1)}°  (need ${nt(A.phi, 3)}°)   angle error ${err.toFixed(1)}° ${Math.abs(err) < 0.6 ? '<span class="ok">on the locus</span>' : '<span class="bad">s₁ is off the locus</span>'}\nKc from |GcG| = 1: ${nt(Kc)}   Kv = ${nt(Kc * v.z * p.Kg / (v.pp * p.a))}\npoles: ${pol(roots(clDen(p, v.z, v.pp, Kc)))}`;
  },
  controlsNote: 'Many zero/pole pairs give the same lead angle. Move the zero, then move the pole until the angle error is zero again: the poles return to the target, but Kv and the third pole change. The problem set fixes the zero; the bisector method picks the pair for you.',

  remember: [
    r`Spec to point: \(s_1=-\zeta\omega_n\pm j\omega_n\sqrt{1-\zeta^2}\), where the \(\zeta\) line meets the \(\omega_n\) circle.`,
    r`Angle deficiency: \(\phi_{def}=|\angle G(s_1)|-180^\circ\). Gain alone can never fix an angle.`,
    r`Lead: the angle at \(s_1\) between the lines to the zero and to the pole is \(\phi_{def}\). Zero nearer the origin than the pole.`,
    r`Zero given: line to the zero, turn by \(\phi_{def}\), extend to the axis: that is the pole.`,
    r`Bisector method: bisect the angle between the horizontal through \(s_1\) and the line \(s_1\to0\); zero and pole at \(\pm\phi_{def}/2\) from the bisector.`,
    r`Then the magnitude condition gives \(K_c\): pole distances over (zero distances times the plant gain). Check \(K_v=\lim sG_cG\).`,
  ],
};
