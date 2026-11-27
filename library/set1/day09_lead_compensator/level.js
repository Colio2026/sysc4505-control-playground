// Day 9: lead compensator by root locus. Plant Kg / (s (s+a)), zero given, find the pole and gain for a desired pole pair.
import {
  F, n, nt, dg, pick, C, pmul, padd, pscale, roots, sim, memo, deg, rad, cabs, csub, wrap180,
  angleFrom, angleSum, gainAt, locusBranches,
  frame, line, text, note, mark, zetaRay, wnCircle, css, timePlot, drawBranches,
} from '../../../playground/kit.js';

const r = String.raw;
const plantDen = p => [1, p.a, 0];
const olDen = (p, pp) => pmul(plantDen(p), [1, pp]);                 // s (s+a) (s+p)
const clDen = (p, z, pp, Kc) => padd(olDen(p, pp), pscale([1, z], Kc * p.Kg));
const pol = rs => rs.map(q => (Math.abs(q[1]) < 1e-9 ? nt(q[0], 3) : `${nt(q[0], 3)}${q[1] < 0 ? '−' : '+'}j${nt(Math.abs(q[1]), 3)}`)).join(',  ');

function solve(p) {
  const sig = p.zeta * p.wn, wd = p.wn * Math.sqrt(1 - p.zeta * p.zeta), s1 = [-sig, wd];
  const ang0 = angleFrom(C(0), s1), anga = angleFrom(C(-p.a), s1), phi = ang0 + anga - 180;
  const thz = angleFrom(C(-p.z), s1), thp = thz - phi, pp = sig + wd / Math.tan(rad(thp));
  const m0 = cabs(s1), ma = cabs(csub(s1, C(-p.a))), mp = cabs(csub(s1, C(-pp))), mz = cabs(csub(s1, C(-p.z)));
  const Kc = m0 * ma * mp / (p.Kg * mz);
  return {
    sig, wd, s1re: -sig, s1im: wd, ang0, anga, angG: -(ang0 + anga), phi, thz, thp, pp, m0, ma, mp, mz, Kc,
    third: -p.a - pp + 2 * sig, KvOld: p.Kg / p.a, KvNew: Kc * p.z * p.Kg / (pp * p.a),
    Kplain: Math.pow(p.a / (2 * p.zeta), 2) / p.Kg,   // gain alone that gives the same zeta
  };
}

export default {
  id: 'day09',
  title: 'Lead compensator (root locus)',
  source: 'Assignment 4, Q3',
  tagline: 'Gain alone cannot put the poles where you want them: the angles are short of 180°. A lead zero and pole make up exactly the missing angle.',
  params: {
    pdf: { Kg: 4, a: 2, zeta: 0.5, wn: 4, z: 3 },
    remix: rng => {
      const p = { Kg: pick(rng, [1, 2, 4, 5, 10]), a: pick(rng, [1, 2, 3, 4]), zeta: pick(rng, [0.5, 0.6, 0.707]), wn: pick(rng, [3, 4, 5, 6]) };
      p.z = Math.round(2 * p.zeta * p.wn) / 2 + pick(rng, [0.5, 1, 1.5]);
      const A = solve(p);
      return A.phi > 8 && A.phi < 65 && A.thp > 12 && A.thp < 80 && A.pp < Math.max(2.6 * p.z, 1.8 * p.wn) - 0.5 && A.pp > p.z + 0.3 ? p : null;
    },
  },
  key: { s1re: -2, s1im: 3.464, phi: 30, pp: 5.6, Kc: 4.8, third: -3.6, KvNew: 5.14, KvOld: 2 },
  solve,

  problem: p => dg.loop({ blocks: [{ n: 'Kc (s + z)', d: 's + p' }, { n: `${p.Kg}`, d: `s(s+${p.a})` }] })
    + r`<p>Design the lead compensator \(G_c(s)=K_c\dfrac{s+z}{s+p}\) so the dominant closed-loop poles have \(\zeta=${p.zeta}\) and \(\omega_n=${p.wn}\) rad/s.
      Place the zero at \(s=-${p.z}\). Find <b>(a)</b> the desired poles, <b>(b)</b> the angle deficiency, <b>(c)</b> \(p\), <b>(d)</b> \(K_c\) from the magnitude condition,
      <b>(e)</b> the third closed-loop pole, <b>(f)</b> the new \(K_v\) and the old \(K_v\).</p>`,

  steps: [
    {
      id: 'desired', title: '(a) Desired closed-loop poles',
      do: p => r`Turn the spec \(\zeta=${p.zeta},\ \omega_n=${p.wn}\) into a point \(s_1\) on the \(s\)-plane.`,
      formula: { name: 'Poles from ζ and ωn', tex: r`s_1=-[[\zeta\omega_n]]\pm j\,\omega_n\sqrt{[[1-\zeta^2]]}`, wrong: [r`\omega_n`, r`1+\zeta^2`, r`2\zeta`] },
      fields: [F('s1re', 'Re', (p, A) => A.s1re), F('s1im', 'Im', (p, A) => A.s1im)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.s1re - A.sig) < 0.02, say: 'Left half plane: the real part is negative.' }],
      hints: [p => r`Real part \(-${p.zeta}\cdot${p.wn}\). Imaginary part \(${p.wn}\sqrt{1-${p.zeta}^2}\).`],
      working: (p, A) => r`\[s_1=-${p.zeta}\cdot${p.wn}\pm j${p.wn}\sqrt{1-${p.zeta}^2}=${n(A.s1re)}\pm j${n(A.s1im)}\]`,
      draws: 'The target poles are on the s-plane. The grey locus (gain alone) does not pass through them.', pulse: ['sp', 'step'],
    },
    {
      id: 'plantAngle', title: '(b) Angle of the plant at s₁',
      do: p => r`Find the angle of the vector from each plant pole to \(s_1\) (calculate, or use the ruler on the plot). Then the angle of \(G(s_1)\).`,
      formula: { name: 'Angle of G at a point', tex: r`\begin{gathered}\angle G(s_1)=\sum\angle(\text{from }[[\text{zeros}]])\\-\sum\angle(\text{from }[[\text{poles}]])\end{gathered}`, wrong: [r`\text{gains}`, r`\text{asymptotes}`] },
      fields: [
        F('ang0', 'from the pole at 0', (p, A) => A.ang0, { unit: '°', tol: { abs: 1 }, mod: 360 }),
        F('anga', p => `from the pole at −${p.a}`, (p, A) => A.anga, { unit: '°', tol: { abs: 1 }, mod: 360 }),
        F('angG', r`\(\angle G(s_1)\)`, (p, A) => A.angG, { unit: '°', tol: { abs: 1.2 }, mod: 360 }),
      ],
      hints: [(p, A) => r`From 0 the vector is \((${n(A.s1re)},\ ${n(A.s1im)})\): second quadrant, so \(180^\circ-\tan^{-1}(${n(A.s1im)}/${n(A.sig)})\).`, 'The plant has no zeros, so the angle of G is minus the sum of the two pole angles.'],
      working: (p, A) => r`\[\angle G(s_1)=-(${n(A.ang0)}^\circ+${n(A.anga)}^\circ)=${n(A.angG)}^\circ\]`,
      draws: 'The vectors from the plant poles are drawn with their angles.', pulse: ['sp'],
    },
    {
      id: 'phi', title: '(b) Angle deficiency',
      do: r`The angle condition needs \(-180^\circ\). How many degrees must the compensator add?`,
      formula: { name: 'Angle deficiency', tex: r`\phi_{def}=\big|\angle G(s_1)\big|-[[180^\circ]]`, wrong: [r`90^\circ`, r`360^\circ`, r`0^\circ`] },
      derivation: r`With gain alone the angle at \(s_1\) is fixed by the plant, and it is not \(-180^\circ\), so no value of \(K\) can put a pole there. A lead compensator has its zero closer to the origin than its pole, so at \(s_1\) the zero's angle is bigger than the pole's: it contributes a net <i>positive</i> angle. Choose it to equal the shortfall.`,
      fields: [F('phi', r`\(\phi_{def}\)`, (p, A) => A.phi, { unit: '°', tol: { abs: 1 } })],
      hints: [(p, A) => r`\(${n(-A.angG)}^\circ-180^\circ\)`],
      working: (p, A) => r`\[\phi_{def}=${n(-A.angG)}^\circ-180^\circ=${n(A.phi)}^\circ\] The lead must add \(+${n(A.phi)}^\circ\) at \(s_1\).`,
    },
    {
      id: 'zeroAngle', title: '(c) Angles of the lead zero and pole',
      do: p => r`The zero is given at \(s=-${p.z}\). Find its angle to \(s_1\), then the angle the pole must have.`,
      formula: { name: 'Lead angle', tex: r`\theta_z-[[\theta_p]]=[[\phi_{def}]]`, wrong: [r`180^\circ`, r`\theta_z`, r`\zeta`] },
      fields: [F('thz', r`\(\theta_z\)`, (p, A) => A.thz, { unit: '°', tol: { abs: 1 } }), F('thp', r`\(\theta_p\)`, (p, A) => A.thp, { unit: '°', tol: { abs: 1.2 } })],
      hints: [(p, A) => r`From the zero the vector is \((${n(p.z - A.sig)},\ ${n(A.s1im)})\).`, r`\(\theta_p=\theta_z-\phi_{def}\)`],
      working: (p, A) => r`\[\theta_z=\tan^{-1}\frac{${n(A.s1im)}}{${n(p.z - A.sig)}}=${n(A.thz)}^\circ,\qquad\theta_p=${n(A.thz)}^\circ-${n(A.phi)}^\circ=${n(A.thp)}^\circ\]`,
      draws: 'The zero\'s vector and angle are drawn.', pulse: ['sp'],
    },
    {
      id: 'pole', title: '(c) Place the lead pole',
      do: r`Find the point on the real axis that sees \(s_1\) at the angle \(\theta_p\). Write \(s_1=-\sigma+j\omega_d\).`,
      formula: { name: 'Pole from its angle', tex: r`p=\sigma+\dfrac{[[\omega_d]]}{\tan[[\theta_p]]}`, wrong: [r`\sigma`, r`\theta_z`, r`\omega_n`] },
      derivation: r`Draw the right triangle under \(s_1\): height \(\omega_d\), base from \(-p\) to \(-\sigma\). Then \(\tan\theta_p=\dfrac{\omega_d}{p-\sigma}\). On paper: rule a line down from \(s_1\) at \(\theta_p\) and read where it hits the axis.`,
      fields: [F('pp', r`\(p\)`, (p, A) => A.pp, { tol: { rel: 0.03 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.pp + A.pp) < 0.03 * A.pp, say: r`The pole sits at \(s=-p\). The box wants \(p\) itself, a positive number.` }],
      hints: [(p, A) => r`\(p=${n(A.sig)}+\dfrac{${n(A.wd)}}{\tan ${n(A.thp)}^\circ}\)`],
      working: (p, A) => r`\[p=${n(A.sig)}+\frac{${n(A.wd)}}{\tan${n(A.thp)}^\circ}=${n(A.pp)}\qquad\Rightarrow\qquad G_c(s)=K_c\,\frac{s+${p.z}}{s+${n(A.pp)}}\]`,
      draws: 'The lead pole is placed. The angles at s₁ now add to −180°.', pulse: ['sp'],
    },
    {
      id: 'Kc', title: '(d) Kc from the magnitude condition',
      do: p => r`Measure or calculate the four distances to \(s_1\), then solve \(|G_c(s_1)G(s_1)|=1\) for \(K_c\). Remember the plant already has a gain of ${p.Kg}.`,
      formula: { name: 'Magnitude condition with a compensator', tex: r`K_c=\dfrac{|s_1|\,|s_1+a|\,|s_1+p|}{[[K_g]]\,[[|s_1+z|]]}`, wrong: ['1', '|s_1-z|', r`\phi_{def}`] },
      fields: [
        F('m0', r`\(|s_1|\)`, (p, A) => A.m0, { tol: { rel: 0.025 } }), F('ma', p => r`\(|s_1+${p.a}|\)`, (p, A) => A.ma, { tol: { rel: 0.025 } }),
        F('mp', r`\(|s_1+p|\)`, (p, A) => A.mp, { tol: { rel: 0.03 } }), F('mz', p => r`\(|s_1+${p.z}|\)`, (p, A) => A.mz, { tol: { rel: 0.025 } }),
        F('Kc', r`\(K_c\)`, (p, A) => A.Kc, { tol: { rel: 0.04 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Kc - A.Kc * p.Kg) < 0.04 * A.Kc * p.Kg && p.Kg !== 1, say: (v, p) => r`Divide by the plant gain ${p.Kg} too: it is already part of the loop.` }],
      hints: [(p, A) => r`\(|s_1|=\omega_n=${p.wn}\). The others are \(\sqrt{(\text{horizontal})^2+${n(A.wd)}^2}\).`, 'Pole distances on top, the zero distance and the plant gain on the bottom.'],
      working: (p, A) => r`\[K_c=\frac{${n(A.m0)}\times${n(A.ma)}\times${n(A.mp)}}{${p.Kg}\times${n(A.mz)}}=${n(A.Kc)}\]`,
      draws: 'The loop is closed with your compensator: the poles land on the target.', pulse: ['sp', 'step'],
    },
    {
      id: 'third', title: '(e) Third closed-loop pole',
      do: 'The compensator added a pole, so the closed loop is third order. Find the third pole.',
      formula: { name: 'Sum of the closed-loop poles', tex: r`\begin{gathered}\sum\text{closed-loop poles}=\sum[[\text{open-loop poles}]]\\\text{when }n-m\ge[[2]]\end{gathered}`, wrong: [r`\text{zeros}`, '1', '0'] },
      fields: [F('third', 'third pole at s =', (p, A) => A.third, { tol: { abs: 0.1 } })],
      hints: [(p, A) => r`Open-loop poles: \(0,\ -${p.a},\ -${n(A.pp)}\). Three poles, one zero: \(n-m=2\), so the rule applies.`],
      working: (p, A) => r`\[0-${p.a}-${n(A.pp)}=2(${n(A.s1re)})+s_3\ \Rightarrow\ s_3=${n(A.third)}\]
        It sits close to the zero at \(-${p.z}\), which largely cancels its effect, but not fully: expect a little more overshoot than a pure \(\zeta=${p.zeta}\) pair.`,
      draws: 'The third pole is labelled.', pulse: ['sp'],
    },
    {
      id: 'Kv', title: '(f) Velocity constant, before and after',
      do: r`Find \(K_v\) for the plant alone (unity gain) and with the compensator in place.`,
      formula: { name: 'Kv with a lead compensator', tex: r`K_v=\lim_{s\to0}[[s]]\,G_c(s)\,G(s)=\dfrac{K_c\,[[z]]\,K_g}{[[p]]\,a}`, wrong: ['s^2', '1', r`\omega_n`] },
      fields: [F('KvOld', r`old \(K_v\)`, (p, A) => A.KvOld, { unit: 's⁻¹' }), F('KvNew', r`new \(K_v\)`, (p, A) => A.KvNew, { unit: 's⁻¹', tol: { rel: 0.03 } })],
      hints: [p => r`Old: \(\lim s\cdot\dfrac{${p.Kg}}{s(s+${p.a})}\).`, r`New: put \(s=0\) in \(G_c\) as well: it contributes \(K_c\,z/p\).`],
      working: (p, A) => r`\[K_v^{old}=\frac{${p.Kg}}{${p.a}}=${n(A.KvOld)},\qquad K_v^{new}=\frac{${n(A.Kc)}\cdot${p.z}\cdot${p.Kg}}{${n(A.pp)}\cdot${p.a}}=${n(A.KvNew)}\ \text{s}^{-1}\]
        Faster poles <i>and</i> a smaller ramp error than before.`,
    },
  ],

  plots: [
    {
      id: 'sp', title: 's-plane: angles to the desired pole', h: 400, measure: true,
      legend: [['--b', 'plant poles'], ['--c', 'lead zero'], ['--warn', 'lead pole'], ['--locus', 'locus, gain alone'], ['--a', 'locus with lead'], ['--d', 'closed-loop poles']],
      draw(cv, { p, A, v, done, fin }) {
        const z = fin ? v.z : p.z, pp = fin ? v.pp : A.pp, s1 = [A.s1re, A.s1im];
        let xmin = -Math.max(2.6 * p.z, 1.8 * p.wn);
        const f = frame(cv, [xmin, 1.8], [-p.wn * 1.25, p.wn * 1.25], { xl: 'σ', equal: true });
        drawBranches(f, memo(`d9p${p.a}`, () => locusBranches([1], plantDen(p), 1e-2, 1e3, 300)), css('--locus'), 3);
        if (done('Kc')) drawBranches(f, memo(`d9c${p.a},${z},${pp}`, () => locusBranches([1, z], olDen(p, pp), 1e-2, 1e4, 500)), css('--a'), 1.6, 1.5);
        if (done('desired')) { zetaRay(f, p.zeta, css('--axis')); wnCircle(f, p.wn, css('--axis')); }
        const ray = (x, col, lab) => { line(f, [x, s1[0]], [0, s1[1]], col, 1.2, [5, 3]); text(f, x, 0, lab, col, 4, 16); };
        if (done('plantAngle')) { ray(0, css('--b'), `${nt(A.ang0, 3)}°`); ray(-p.a, css('--b'), `${nt(A.anga, 3)}°`); }
        if (done('zeroAngle')) ray(-z, css('--c'), `${nt(angleFrom(C(-z), s1), 3)}°`);
        if (done('pole')) ray(-pp, css('--warn'), `${nt(angleFrom(C(-pp), s1), 3)}°`);
        mark(f, 0, 0, 'x', css('--b')); mark(f, -p.a, 0, 'x', css('--b')); mark(f, -z, 0, 'o', css('--c'));
        if (done('pole')) mark(f, -pp, 0, 'x', css('--warn'));
        if (done('desired')) [1, -1].forEach(sg => mark(f, s1[0], sg * s1[1], 'target', css('--target')));
        if (done('Kc')) {
          const Kc = gainAt([C(0), C(-p.a), C(-pp)], [C(-z)], s1, p.Kg);
          roots(clDen(p, z, pp, Kc)).forEach(q => { if (done('third') || Math.abs(q[1]) > 1e-6) mark(f, q[0], q[1], 'dot', css('--d'), 6); });
        }
        return f;
      },
    },
    {
      id: 'step', title: 'Step response: gain alone at the same ζ, and with the lead', h: 220,
      legend: [['--locus', 'gain alone (same ζ)'], ['--a', 'with the lead compensator']],
      draw(cv, { p, A, v, done, fin }) {
        const T = Math.max(9 / A.sig, 5 / (p.a / 2)), z = fin ? v.z : p.z, pp = fin ? v.pp : A.pp;
        const s0 = sim([p.Kg * A.Kplain], padd(plantDen(p), [p.Kg * A.Kplain]), () => 1, T, 1500), ser = [{ y: s0.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }];
        if (done('desired')) ser.push({ y: s0.Y, col: css('--locus'), w: 2.5 });
        let os = null;
        if (done('Kc')) {
          const Kc = gainAt([C(0), C(-p.a), C(-pp)], [C(-z)], [A.s1re, A.s1im], p.Kg);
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
    { id: 'z', label: 'lead zero at s = −z', min: 0.2, max: (p, A) => +(A.pp + 4).toFixed(1), step: 0.01, init: p => p.z },
    { id: 'pp', label: 'lead pole at s = −p', min: 0.5, max: (p, A) => +(2.2 * A.pp).toFixed(1), step: 0.01, init: (p, A) => A.pp },
  ],
  readout: ({ p, A, v }) => {
    const s1 = [A.s1re, A.s1im], poles = [C(0), C(-p.a), C(-v.pp)], zeros = [C(-v.z)];
    const err = wrap180(angleSum(poles, zeros, s1) + 180), Kc = gainAt(poles, zeros, s1, p.Kg);
    return `lead adds ${(angleFrom(zeros[0], s1) - angleFrom(poles[2], s1)).toFixed(1)}°  (need ${nt(A.phi, 3)}°)   angle error ${err.toFixed(1)}° ${Math.abs(err) < 0.6 ? '<span class="ok">on the locus</span>' : '<span class="bad">s₁ is off the locus</span>'}\nKc from |GcG| = 1: ${nt(Kc)}   Kv = ${nt(Kc * v.z * p.Kg / (v.pp * p.a))}\npoles: ${pol(roots(clDen(p, v.z, v.pp, Kc)))}`;
  },
  controlsNote: 'Many zero/pole pairs give the same lead angle. Move the zero, then move the pole until the angle error is zero again: the poles return to the target, but Kv and the third pole change. That freedom is why the question fixes the zero for you.',

  remember: [
    r`Spec to point: \(s_1=-\zeta\omega_n\pm j\omega_n\sqrt{1-\zeta^2}\).`,
    r`Angle deficiency: \(\phi_{def}=|\angle G(s_1)|-180^\circ\). Gain alone can never fix an angle.`,
    r`Lead: zero angle minus pole angle \(=\phi_{def}\). Zero nearer the origin than the pole.`,
    r`Then the magnitude condition gives \(K_c\): pole distances over (zero distances times the plant gain).`,
    r`Check \(K_v=\lim sG_cG\) at the end. A lead usually raises it a little.`,
  ],
};
