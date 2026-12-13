// Assignment 5, Q4: lead-lag compensator by root locus. G = K / (s (s+a) (s+b)), unity feedback; Kv and the dominant
// closed-loop poles are both specified. Prof. Schwartz's lead-lag route (notes p.77-79): the lead by the bisector method
// (notes p.59-61) places the poles, Kc from the magnitude condition, beta from Kv, and a lag zero far to the right with
// a small angle at s1. The key is the owner's own solution (A5 Q4, handwritten), every number re-derived here.
import {
  F, Pt, Dir, Sketch, GRAPH, W, n, nt, dg, pick, pmul, padd, pscale, roots, sim, memo, rad, cabs,
  locusBranches, frame, line, text, note, mark, zetaRay, wnCircle, css, timePlot, drawBranches,
} from '../../../playground/kit.js';
import { angTex, distTex, bisector, distTo, ray, bisectorLines, polesText } from '../lead_common.js';

const r = String.raw;
const plantDen = p => pmul([1, 0], pmul([1, p.a], [1, p.b]));          // s (s+a) (s+b)
const near0 = (x, y) => Math.abs(x - y) < 1e-6;

function solve(p) {
  const sig = p.zeta * p.wn, wd = p.wn * Math.sqrt(1 - p.zeta * p.zeta), s1 = [-sig, wd];
  const KvOld = p.K / (p.a * p.b);
  const ang0 = 180 - Math.atan2(wd, sig) * 180 / Math.PI;
  const anga = Math.atan2(wd, p.a - sig) * 180 / Math.PI, angb = Math.atan2(wd, p.b - sig) * 180 / Math.PI;
  const angG = -(ang0 + anga + angb), phi = ang0 + anga + angb - 180;
  const B = bisector(s1, phi);
  const z = B.z, pp = B.pp, T1 = 1 / z, gam = pp / z;
  const m0 = cabs(s1), ma = distTo(p.a, s1), mb = distTo(p.b, s1), mp = distTo(pp, s1), mz = distTo(z, s1);
  const Kc = m0 * ma * mb * mp / (p.K * mz);
  const cancelA = near0(z, p.a), cancelB = near0(z, p.b);
  // Lead only: with the zero on a plant pole the loop is third order; the sum rule gives the third pole.
  const other = cancelA ? p.b : p.a;
  const third = -other - pp + 2 * sig;
  const KvLead = Kc * KvOld / gam, beta = p.Kv / KvLead;
  const zl = sig / p.div, T2 = 1 / zl, pl = zl / beta;
  const thzl = 180 - Math.atan2(wd, sig - zl) * 180 / Math.PI, thpl = 180 - Math.atan2(wd, sig - pl) * 180 / Math.PI;
  const lagAng = thzl - thpl;
  const num = pscale(pmul([1, z], [1, zl]), Kc * p.K), den = pmul(plantDen(p), pmul([1, pp], [1, pl]));
  const cl = roots(padd(den, num)).filter(q => !(Math.abs(q[1]) < 1e-6 && (cancelA || cancelB) && Math.abs(q[0] + z) < 1e-4));
  return {
    sig, wd, s1re: -sig, s1im: wd, wn: p.wn, zeta: p.zeta, KvOld, ang0, anga, angb, angG, phi,
    toOrigin: B.toOrigin, bis: B.bis, z, pp, thz: B.thz, thp: B.thp, T1, gam,
    m0, ma, mb, mp, mz, Kc, cancelA, cancelB, third, KvLead, beta, zl, T2, pl, thzl, thpl, lagAng, cl,
    Kv: Kc * (beta / gam) * KvOld,
  };
}
const cancels = p => { const A = solve(p); return A.cancelA || A.cancelB; };

// The s-plane window, shared by the plot and the sketch grader.
const VIEW = (p, A) => {
  const L = Math.max(1.15 * (Math.max(p.a, p.b) + A.pp - 2 * A.sig), 1.3 * A.pp, 1.3 * p.b, 1.8 * p.wn);
  return { x: [-L, Math.max(1.5, 0.35 * p.wn)], y: [-Math.max(1.5 * A.wd, 0.33 * L), Math.max(1.5 * A.wd, 0.33 * L)] };
};
// The compensated loop with the cancelled pole-zero pair removed (a coincident pair confuses the branch tracker).
function compLoop(p, A) {
  let num = pmul([1, A.z], [1, A.zl]), den = pmul([1, 0], pmul([1, A.pp], [1, A.pl]));
  if (A.cancelA) { num = [1, A.zl]; den = pmul(den, [1, p.b]); }
  else if (A.cancelB) { num = [1, A.zl]; den = pmul(den, [1, p.a]); }
  else den = pmul(den, pmul([1, p.a], [1, p.b]));
  return { num: pscale(num, p.K), den };
}
const compBranches = (p, A) => memo(`a5q4c${p.K},${p.a},${p.b},${p.zeta},${p.wn},${p.Kv},${p.div}`, () => { const L = compLoop(p, A); return locusBranches(L.num, L.den, 1e-4, 1e4, 700); });
const s1Of = A => [A.s1re, A.s1im];
const ptTol = p => ({ r: Math.max(0.1, 0.04 * p.wn) });
const s1Tex = (p, A) => (p.zeta === 0.5 && p.wn === 4 ? r`-2\pm j2\sqrt{3}` : r`${n(A.s1re)}\pm j${n(A.s1im)}`);
const GcTex = A => r`G_c(s)=${n(A.Kc)}\,\dfrac{(s+${n(A.z)})(s+${n(A.zl)})}{(s+${n(A.pp)})(s+${n(A.pl)})}`;
const plantTex = p => r`\dfrac{${p.K}}{s(s+${p.a})(s+${p.b})}`;

export default {
  id: 'a5q4',
  title: 'Lead-lag compensator (root locus)',
  source: 'Assignment 5, Q4 · lead-lag by root locus: notes p.77-79; bisector: notes p.59-61',
  tagline: 'Two specs, two jobs: the lead bends the locus through the target poles, the lag raises Kv without moving them.',
  params: {
    pdf: { K: 10, a: 2, b: 8, zeta: 0.5, wn: 4, Kv: 80, div: 20 },
    remix: rng => {
      let p;
      if (rng() < 0.5) {                                   // the assignment's family: the lead zero lands on a plant pole
        const wn = pick(rng, [2, 3, 4, 5, 6]);
        p = { K: pick(rng, [5, 10, 20, 40]), a: wn / 2, b: 2 * wn, zeta: 0.5, wn, Kv: pick(rng, [20, 40, 50, 80, 100]), div: 20 };
      } else {
        p = { K: pick(rng, [5, 10, 20, 40]), a: pick(rng, [1, 2, 3]), b: pick(rng, [5, 6, 8, 10]), zeta: pick(rng, [0.5, 0.6]), wn: pick(rng, [2, 3, 4, 5, 6]), Kv: pick(rng, [20, 40, 50, 80, 100]), div: 20 };
      }
      const A = solve(p);
      const ok = A.phi > 15 && A.phi < 75 && A.z > 0.2 && A.pp > A.z + 0.4 && A.pp < 40 && A.Kc > 0 && A.beta > 3 && A.beta < 400 && A.lagAng > -5 && !(A.cancelB && !A.cancelA);
      return ok ? p : null;
    },
  },
  // The owner's solution (A5 Q4): wn 4, zeta 0.5; angle of G -240, deficiency 60; bisector zero -2, pole -8; T1 1/2,
  // gamma 4; Kc 19.2; Kv(lead) 3 = 3 beta / beta, beta 26.7; T2 10, lag pole 0.00375; lag angle -1.2 (here -1.21).
  key: { wn: 4, zeta: 0.5, KvOld: 0.625, angG: -240, phi: 60, z: 2, pp: 8, T1: 0.5, gam: 4, Kc: 19.2, third: -12, KvLead: 3, beta: 26.67, T2: 10, pl: 0.00375, lagAng: -1.209 },
  solve,

  problem: (p, A) => dg.loop({ blocks: ['Gc(s)', { n: `${p.K}`, d: `s(s+${p.a})(s+${p.b})` }] }) + r`<p>Unity feedback, \(G(s)=${plantTex(p)}\). Design a compensator so that \(K_v=${p.Kv}\ \text{s}^{-1}\) and the dominant closed-loop poles are at \(s=${s1Tex(p, A)}\).</p>
    <p>Use Prof. Schwartz's lead-lag form \(G_c(s)=K_c\Big(\dfrac{s+\frac1{T_1}}{s+\frac{\gamma}{T_1}}\Big)\Big(\dfrac{s+\frac1{T_2}}{s+\frac1{\beta T_2}}\Big)\), \(\beta,\gamma>1\).
    Place the lead by the <b>bisector method</b>, and put the lag zero twenty times closer to the origin than the dominant poles: \(\frac1{T_2}=\frac{|\text{Re}\,s_1|}{${p.div}}\).</p>
    <p>Find <b>(a)</b> \(\omega_n\), \(\zeta\) and the plant's \(K_v\); <b>(b)</b> the angle deficiency; <b>(c)</b> the lead zero and pole, \(T_1\), \(\gamma\);
    <b>(d)</b> \(K_c\)${cancels(p) ? ' and the third closed-loop pole with the lead alone' : ''}; <b>(e)</b> \(\beta\) for the \(K_v\) spec; <b>(f)</b> \(T_2\), the lag pole and the lag's angle at \(s_1\). Then sketch the compensated root locus.</p>`,

  intro: (p, A) => r`The plant \(${plantTex(p)}\) misses both specs. Its \(K_v\) is only \(${n(A.KvOld)}\ \text{s}^{-1}\) against the \(${p.Kv}\) required,
    and its root locus does not pass through \(${s1Tex(p, A)}\): the angles there add to \(${n(A.angG)}^\circ\), not \(-180^\circ\), so no gain can put the poles there.
    One compensator cannot do both jobs cheaply, so the course splits them (notes p.77): a <b>lead</b> adds the missing angle and makes the poles land on the target,
    then a <b>lag</b>, a pole-zero pair huddled near the origin, multiplies the low-frequency gain by \(\beta\) to meet \(K_v\) while adding almost no angle at \(s_1\).`,
  insights: {
    spec: (p, A) => r`The target is \(\omega_n=${n(A.wn)}\) rad/s, \(\zeta=${n(A.zeta)}\): about ${nt(100 * Math.exp(-Math.PI * p.zeta / Math.sqrt(1 - p.zeta ** 2)), 3)}% overshoot and a 2% settling time near \(4/\sigma=${n(4 / A.sig)}\) s, if the poles really land there.`,
    KvOld: (p, A) => r`\(K_v=${n(A.KvOld)}\): a ramp would be followed with a lag of \(1/K_v=${n(1 / A.KvOld)}\) per unit slope. The spec wants \(${n(1 / p.Kv)}\), a factor of ${n(p.Kv / A.KvOld, 3)} better. That is the lag's job, later.`,
    plantAngle: (p, A) => r`\(\angle G(s_1)=${n(A.angG)}^\circ\), not \(-180^\circ\): \(s_1\) is not on the gain-alone locus, so no \(K\) can meet the transient spec. The plant is short by \(${n(A.phi)}^\circ\).`,
    phi: (p, A) => r`The compensator must add \(+${n(A.phi)}^\circ\) at \(s_1\). Only a lead (zero nearer the origin than its pole) adds positive angle; a lag would make it worse.`,
    bisect: r`The bisector is the axis the lead zero and pole are placed symmetrically about. It keeps them as close together as the geometry allows, which keeps the gain the lead needs (and so the noise it lets through) small.`,
    bzp: (p, A) => (A.cancelA || A.cancelB
      ? r`The zero lands exactly on the plant pole at \(-${n(A.z)}\) and cancels it: the slow plant pole is replaced by the lead pole at \(-${n(A.pp)}\), ${n(A.pp / A.z, 3)} times further out. The loop now behaves like \(\dfrac{K}{s(s+${n(A.cancelA ? p.b : p.a)})(s+${n(A.pp)})}\).`
      : r`Zero at \(-${n(A.z)}\), pole at \(-${n(A.pp)}\): between them they add exactly \(${n(A.phi)}^\circ\) at \(s_1\), so the compensated locus bends through the target.`),
    lead: (p, A) => r`\(T_1=${n(A.T1)}\), \(\gamma=${n(A.gam)}\): the lead's pole is \(\gamma\) times further from the origin than its zero. At \(s=0\) the lead part is \(1/\gamma=${n(1 / A.gam)}\): it <i>costs</i> low-frequency gain, which the lag must pay back.`,
    Kc: (p, A) => r`\(K_c=${n(A.Kc)}\) puts the closed-loop pair exactly on \(${s1Tex(p, A)}\). The transient spec is met; only \(K_v\) is left.`,
    third: (p, A) => r`The third pole at \(${n(A.third)}\) is ${n(A.third / A.s1re, 2)} times further left than the dominant pair: its transient dies out ${n(A.third / A.s1re, 2)} times faster, so the pair really dominates.`,
    beta: (p, A) => r`With the lead alone \(K_v=${n(A.KvLead)}\), still far below ${p.Kv}. The lag must multiply the low-frequency gain by \(\beta=${n(A.beta)}\): its pole sits \(\beta\) times closer to the origin than its zero.`,
    lag: (p, A) => r`Lag zero at \(-${n(A.zl)}\), lag pole at \(-${n(A.pl)}\): both tiny next to \(|s_1|=${n(A.m0)}\). Seen from \(s_1\) they are almost the same point, so they barely change the angle or the magnitude there; at \(s=0\) they multiply the gain by \(\beta=${n(A.beta)}\).`,
    lagAngle: (p, A) => r`\(${n(A.lagAng)}^\circ\) is well inside the \(5^\circ\) budget: the dominant poles move only slightly, to \(${polesText(A.cl.filter(q => q[1] > 1e-6))}\) (from \(${n(A.s1re)}+j${n(A.s1im)}\)). The price is a slow closed-loop pole near the lag zero, a long, small tail in the response.`,
    sketch: r`The locus still passes (very nearly) through \(s_1\), and near the origin the lag adds a tiny loop that ends on its zero. One picture shows both jobs: the lead's bend and the lag's harmless dipole.`,
  },

  steps: [
    {
      id: 'spec', title: '(a) ωn and ζ of the desired poles',
      do: p => r`The spec gives the poles as a point. What natural frequency and damping ratio do they have?`,
      formula: { name: 'ωn and ζ from a pole', tex: r`\omega_n=\sqrt{[[\sigma^2+\omega_d^2]]},\qquad\zeta=\dfrac{[[\sigma]]}{\omega_n}`, wrong: [r`\sigma+\omega_d`, r`\omega_d`, r`\sigma^2-\omega_d^2`] },
      fields: [F('wn', r`\(\omega_n\)`, (p, A) => A.wn, { unit: 'rad/s' }), F('zeta', r`\(\zeta\)`, (p, A) => A.zeta)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.zeta - A.wd / A.wn) < 0.01, say: r`That is \(\omega_d/\omega_n=\sin\) of the angle from the real axis. \(\zeta\) uses the real part: \(\zeta=\sigma/\omega_n\).` }],
      hints: [(p, A) => r`\(\omega_n\) is the distance from the origin to \(s_1\) (Pythagoras on \(${n(A.sig)}\) and \(${n(A.wd)}\)). The hover readout shows \(|s|\) and \(\zeta\).`],
      working: (p, A) => W({
        given: r`\(s_1=${s1Tex(p, A)}\), so \(\sigma=${n(A.sig)}\), \(\omega_d=${n(A.wd)}\)`,
        need: r`\(\omega_n\) and \(\zeta\) of the desired poles`,
        formulas: [r`Pythagoras: \(\omega_n=|s_1|=\sqrt{\sigma^2+\omega_d^2}\)`, r`\(\zeta=\dfrac{|\text{Re}\,s_1|}{\omega_n}\) (from \(s_1=-\zeta\omega_n\pm j\omega_n\sqrt{1-\zeta^2}\))`],
        work: [
          r`\(\omega_n=\sqrt{${n(A.sig)}^2+${n(A.wd)}^2}=\sqrt{${n(A.sig ** 2)}+${n(A.wd ** 2)}}\)`,
          r`\(\phantom{\omega_n}=\sqrt{${n(A.wn ** 2)}}=${n(A.wn)}\) rad/s`,
          r`\(\zeta=\dfrac{${n(A.sig)}}{${n(A.wn)}}=${n(A.zeta)}\)`,
        ],
        therefore: r`The desired poles have \(\omega_n=${n(A.wn)}\) rad/s and \(\zeta=${n(A.zeta)}\).`,
      }),
      draws: 'The target poles, the ζ line and the ωn circle are on the s-plane.', pulse: ['sp'],
    },
    {
      id: 'KvOld', title: '(a) Kv of the plant',
      do: p => r`What velocity constant does the plant have on its own? Compare it with the ${p.Kv} required.`,
      formula: { name: 'Velocity error constant', tex: r`K_v=\lim_{s\to0}[[s]]\,G(s)`, wrong: ['s^2', '1', r`\tfrac1s`] },
      fields: [F('KvOld', r`\(K_v\) (plant)`, (p, A) => A.KvOld, { unit: 's⁻¹' })],
      hints: [p => r`Cancel the \(s\), then put \(s=0\) in \(\dfrac{${p.K}}{(s+${p.a})(s+${p.b})}\).`],
      working: (p, A) => W({
        given: r`\(G(s)=${plantTex(p)}\), unity feedback`,
        need: r`the plant's velocity constant \(K_v\)`,
        formulas: r`\(K_v=\lim_{s\to0}sG(s)\)`,
        work: [
          r`\(K_v=\lim_{s\to0}s\cdot\dfrac{${p.K}}{s(s+${p.a})(s+${p.b})}=\dfrac{${p.K}}{${p.a}\times${p.b}}\)`,
          r`\(\phantom{K_v}=\dfrac{${p.K}}{${p.a * p.b}}=${n(A.KvOld)}\ \text{s}^{-1}\)`,
        ],
        therefore: r`\(K_v=${n(A.KvOld)}\ \text{s}^{-1}\ll${p.Kv}\): the steady-state spec fails too.`,
      }),
    },
    {
      id: 'plantAngle', title: '(b) Angle of the plant at s₁',
      do: r`Measure the angle of the vector from each plant pole to \(s_1\) with the protractor. What is \(\angle G(s_1)\)?`,
      formula: { name: 'Angle of G at a point', tex: r`\begin{gathered}\angle G(s_1)=\sum\angle(\text{from }[[\text{zeros}]])\\-\sum\angle(\text{from }[[\text{poles}]])\end{gathered}`, wrong: [r`\text{gains}`, r`\text{asymptotes}`] },
      fields: [
        F('ang0', 'from the pole at 0', (p, A) => A.ang0, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('anga', p => `from the pole at −${p.a}`, (p, A) => A.anga, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('angb', p => `from the pole at −${p.b}`, (p, A) => A.angb, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('angG', r`\(\angle G(s_1)\)`, (p, A) => A.angG, { unit: '°', tol: { abs: 0.8 }, graph: { abs: 3 }, mod: 360 }),
      ],
      hints: [(p, A) => r`From 0 the vector is \((${n(A.s1re)},\ ${n(A.s1im)})\): second quadrant, so \(180^\circ-\tan^{-1}(${n(A.s1im)}/${n(A.sig)})\).`, 'No zeros: the angle of G is minus the sum of the three pole angles.'],
      working: (p, A) => W({
        given: r`\(s_1=${n(A.s1re)}+j${n(A.s1im)}\); plant poles \(0,\ -${p.a},\ -${p.b}\), no zeros`,
        need: r`the angle from each plant pole to \(s_1\), and \(\angle G(s_1)\)`,
        formulas: [r`angle of a vector \((\Delta x,\Delta y)\): \(\tan^{-1}\dfrac{\Delta y}{\Delta x}\) (add \(180^\circ\) in the 2nd quadrant)`, r`\(\angle G(s_1)=-(\theta_0+\theta_a+\theta_b)\) (no zeros)`],
        work: [
          r`\(\theta_0\): vector \((${n(A.s1re)},\ ${n(A.wd)})\), \(\theta_0=${angTex(A.s1re, A.wd)}=${n(A.ang0)}^\circ\)`,
          r`\(\theta_a\): vector \((${n(p.a - A.sig)},\ ${n(A.wd)})\), \(\theta_a=${angTex(p.a - A.sig, A.wd)}=${n(A.anga)}^\circ\)`,
          r`\(\theta_b\): vector \((${n(p.b - A.sig)},\ ${n(A.wd)})\), \(\theta_b=${angTex(p.b - A.sig, A.wd)}=${n(A.angb)}^\circ\)`,
          r`\(\angle G(s_1)=-(${n(A.ang0)}^\circ+${n(A.anga)}^\circ+${n(A.angb)}^\circ)=${n(A.angG)}^\circ\)`,
        ],
        therefore: r`\(\angle G(s_1)=${n(A.angG)}^\circ\), not \(-180^\circ\): \(s_1\) is not on the gain-alone locus.`,
      }),
      draws: 'The vectors from the plant poles are drawn with their angles.', pulse: ['sp'],
    },
    {
      id: 'phi', title: '(b) Angle deficiency',
      do: r`The angle condition needs \(-180^\circ\) at \(s_1\). How many degrees must the lead add?`,
      formula: { name: 'Angle deficiency', tex: r`\phi_{def}=-180^\circ-[[\angle G(s_1)]]`, wrong: [r`\angle G(0)`, r`180^\circ`, r`\phi_m`] },
      derivation: r`Angle condition: on the locus, \(\angle G_c(s_1)G(s_1)=-180^\circ\). With \(\angle G_c=\phi_{def}\): \(\phi_{def}+\angle G(s_1)=-180^\circ\), so \(\phi_{def}=-180^\circ-\angle G(s_1)\) (notes p.59, the owner's "lead angle").`,
      fields: [F('phi', r`\(\phi_{def}\)`, (p, A) => A.phi, { unit: '°', tol: { abs: 0.8 }, graph: { abs: 3 } })],
      hints: [(p, A) => r`\(-180^\circ-(${n(A.angG)}^\circ)\)`],
      working: (p, A) => W({
        given: r`\(\angle G(s_1)=${n(A.angG)}^\circ\)`,
        need: r`the angle deficiency \(\phi_{def}\) (the lead angle)`,
        formulas: [r`angle condition: \(\angle G_c(s_1)+\angle G(s_1)=-180^\circ\)`, r`\(\phi_{def}=-180^\circ-\angle G(s_1)\)`],
        work: r`\(\phi_{def}=-180^\circ-(${n(A.angG)}^\circ)=${n(A.phi)}^\circ\)`,
        therefore: r`The lead must add \(\phi_{def}=+${n(A.phi)}^\circ\) at \(s_1\).`,
      }),
    },
    {
      id: 'bisect', title: '(c) Bisect the angle at s₁',
      do: r`Prof. Schwartz's construction: from \(s_1\), the horizontal to the left and the line to the origin are drawn. Drag the arrow from \(s_1\) along the bisector of the angle between them.`,
      formula: { name: 'Bisector method', tex: r`\begin{gathered}\text{bisect the angle between the }[[\text{horizontal}]]\text{ through }s_1\\\text{and the line from }s_1\text{ to the }[[\text{origin}]]\end{gathered}`, wrong: [r`\text{vertical}`, r`\text{zero}`, r`\text{centroid}`] },
      derivation: r`The zero and the pole go \(\phi_{def}/2\) either side of this bisector (notes p.59). Of all the pairs that add \(\phi_{def}\), it keeps them as close together as the geometry allows.`,
      fields: [Dir('bis', 'Bisector', 'sp', (p, A) => s1Of(A), (p, A) => A.bis, { tol: { abs: 3 } })],
      hints: [r`The two lines meet at \(s_1\); the bisector halves the angle between them and points down to the real axis.`, (p, A) => r`Line to the origin: \(-\tan^{-1}(${n(A.wd)}/${n(A.sig)})\). Horizontal: \(-180^\circ\). Halfway between.`],
      working: (p, A) => W({
        given: r`\(s_1=${n(A.s1re)}+j${n(A.s1im)}\)`,
        need: r`the direction of the bisector from \(s_1\)`,
        formulas: [r`line \(s_1\to0\): \(-\tan^{-1}\dfrac{\omega_d}{\sigma}\)`, r`horizontal to the left: \(-180^\circ\)`, r`bisector: half the sum of the two directions`],
        work: [
          r`\(s_1\to0\): \(-\tan^{-1}\dfrac{${n(A.wd)}}{${n(A.sig)}}=${n(A.toOrigin)}^\circ\)`,
          r`angle between them: \(180^\circ-${n(-A.toOrigin)}^\circ=${n(180 + A.toOrigin)}^\circ\)`,
          r`bisector \(=\tfrac12\big((${n(A.toOrigin)}^\circ)+(-180^\circ)\big)=${n(A.bis)}^\circ\)`,
        ],
        therefore: r`The bisector leaves \(s_1\) at \(${n(A.bis)}^\circ\), splitting the \(${n(180 + A.toOrigin)}^\circ\) angle into two of \(${n((180 + A.toOrigin) / 2)}^\circ\).`,
      }),
      draws: 'The bisector is drawn.', pulse: ['sp'],
    },
    {
      id: 'bzp', title: '(c) Lead zero and pole at ±φdef/2',
      do: r`Where do the lead zero and the lead pole go on the real axis? Click both (choose which one with its button); the protractor at \(s_1\) measures from the bisector.`,
      formula: { name: 'Bisector method: the split', tex: r`\text{zero and pole at }\pm[[\tfrac{\phi_{def}}{2}]]\text{ from the bisector}`, wrong: [r`\phi_{def}`, r`2\phi_{def}`, r`90^\circ`] },
      fields: [
        Pt('bz', 'Lead zero', 'sp', (p, A) => [-A.z, 0], { tol: ptTol, compare: 'x', constrain: () => ({ y: 0 }), protractor: (p, A) => ({ at: s1Of(A), ref: [A.s1re + Math.cos(rad(A.bis)), A.s1im + Math.sin(rad(A.bis))] }) }),
        Pt('bp', 'Lead pole', 'sp', (p, A) => [-A.pp, 0], { tol: ptTol, compare: 'x', constrain: () => ({ y: 0 }), protractor: (p, A) => ({ at: s1Of(A), ref: [A.s1re + Math.cos(rad(A.bis)), A.s1im + Math.sin(rad(A.bis))] }) }),
      ],
      mistakes: [{ when: (v, p, A) => v.bz[0] < v.bp[0], say: 'Zero and pole are swapped: in a lead the zero is the one nearer the origin.' }],
      hints: [(p, A) => r`Turn \(\phi_{def}/2=${n(A.phi / 2)}^\circ\) from the bisector toward the origin for the zero, and the same away from it for the pole.`, r`Where a line from \(s_1\) at angle \(\theta\) (measured from the real axis) lands: \(\sigma+\dfrac{\omega_d}{\tan\theta}\) to the left of 0.`],
      working: (p, A) => W({
        given: r`\(s_1=${n(A.s1re)}+j${n(A.s1im)}\), bisector at \(${n(A.bis)}^\circ\), \(\phi_{def}=${n(A.phi)}^\circ\)`,
        need: r`the lead zero \(-z_1\) and pole \(-p_1\)`,
        formulas: [r`zero line: bisector \(+\tfrac{\phi_{def}}{2}\); pole line: bisector \(-\tfrac{\phi_{def}}{2}\)`, r`a line at \(\theta\) from the axis lands at \(-\Big(\sigma+\dfrac{\omega_d}{\tan\theta}\Big)\)`],
        work: [
          r`zero line: \(${n(A.bis)}^\circ+${n(A.phi / 2)}^\circ=${n(A.bis + A.phi / 2)}^\circ\), so \(\theta_{z1}=${n(A.thz)}^\circ\)`,
          Math.abs(A.thz - 90) < 1e-6 ? r`\(\theta_{z1}=90^\circ\): straight down, \(z_1=\sigma=${n(A.z)}\)`
            : r`\(z_1=${n(A.sig)}+\dfrac{${n(A.wd)}}{\tan ${n(A.thz)}^\circ}=${n(A.sig)}+(${n(A.z - A.sig)})=${n(A.z)}\)`,
          r`pole line: \(${n(A.bis)}^\circ-${n(A.phi / 2)}^\circ=${n(A.bis - A.phi / 2)}^\circ\), so \(\theta_{p1}=${n(A.thp)}^\circ\)`,
          r`\(p_1=${n(A.sig)}+\dfrac{${n(A.wd)}}{\tan ${n(A.thp)}^\circ}=${n(A.sig)}+${n(A.pp - A.sig)}=${n(A.pp)}\)`,
          r`check: \(\theta_{z1}-\theta_{p1}=${n(A.thz)}^\circ-${n(A.thp)}^\circ=${n(A.thz - A.thp)}^\circ=\phi_{def}\)`,
        ],
        therefore: r`Lead zero at \(-${n(A.z)}\), lead pole at \(-${n(A.pp)}\)${A.cancelA || A.cancelB ? r` (the zero cancels the plant pole at \(-${n(A.z)}\))` : ''}.`,
      }),
      draws: 'The lead zero and pole are placed: the angles at s₁ now add to −180°.', pulse: ['sp'],
    },
    {
      id: 'lead', title: '(c) T₁ and γ',
      do: r`Write the lead in Prof. Schwartz's form. What are \(T_1\) and \(\gamma\)?`,
      formula: { name: 'Lead part of a lead-lag', tex: r`\dfrac{s+z_1}{s+p_1}=\dfrac{s+[[\tfrac1{T_1}]]}{s+[[\tfrac{\gamma}{T_1}]]}`, wrong: [r`T_1`, r`\gamma T_1`, r`\tfrac1{\beta T_2}`] },
      fields: [F('T1', r`\(T_1\)`, (p, A) => A.T1, { unit: 's' }), F('gam', r`\(\gamma\)`, (p, A) => A.gam)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.T1 - A.z) < 0.01 * A.z && Math.abs(A.z - 1) > 0.05, say: r`The zero sits at \(1/T_1\), so \(T_1\) is its reciprocal.` }],
      hints: [r`Match the zero: \(1/T_1=z_1\). Match the pole: \(\gamma/T_1=p_1\).`],
      working: (p, A) => W({
        given: r`lead zero \(-${n(A.z)}\), lead pole \(-${n(A.pp)}\)`,
        need: r`\(T_1\) and \(\gamma\)`,
        formulas: [r`zero: \(\tfrac1{T_1}=z_1\)`, r`pole: \(\tfrac{\gamma}{T_1}=p_1\Rightarrow\gamma=p_1T_1\)`],
        work: [
          r`\(\tfrac1{T_1}=${n(A.z)}\Rightarrow T_1=\dfrac1{${n(A.z)}}=${n(A.T1)}\) s`,
          r`\(\gamma=p_1T_1=${n(A.pp)}\times${n(A.T1)}=${n(A.gam)}\)`,
        ],
        therefore: r`\(T_1=${n(A.T1)}\) s and \(\gamma=${n(A.gam)}\): the lead is \(\dfrac{s+${n(A.z)}}{s+${n(A.pp)}}\).`,
      }),
    },
    {
      id: 'Kc', title: '(d) Kc from the magnitude condition',
      do: p => r`Measure the distances from the poles and the zero to \(s_1\) with the ruler. What \(K_c\) makes \(|G_c(s_1)G(s_1)|=1\)? (The plant already has a gain of ${p.K}.)`,
      formula: { name: 'Magnitude condition', tex: r`K_c=\dfrac{|s_1|\,|s_1+a|\,|s_1+b|\,|s_1+p_1|}{[[K]]\,[[|s_1+z_1|]]}`, wrong: ['1', '|s_1-z_1|', r`\phi_{def}`] },
      derivation: r`Magnitude condition: on the locus \(|G_c(s_1)G(s_1)|=1\). The lag is left out here: seen from \(s_1\) its zero and pole are almost the same distance away, so its magnitude is about 1 (notes p.77, step 3).`,
      fields: [
        F('m0', r`\(|s_1|\)`, (p, A) => A.m0, { tol: { rel: 0.01 }, graph: GRAPH.length }),
        F('ma', p => r`\(|s_1+${p.a}|\)`, (p, A) => A.ma, { tol: { rel: 0.01 }, graph: GRAPH.length }),
        F('mb', p => r`\(|s_1+${p.b}|\)`, (p, A) => A.mb, { tol: { rel: 0.01 }, graph: GRAPH.length }),
        F('mp', r`\(|s_1+p_1|\)`, (p, A) => A.mp, { tol: { rel: 0.015 }, graph: GRAPH.length }),
        F('mz', r`\(|s_1+z_1|\)`, (p, A) => A.mz, { tol: { rel: 0.015 }, graph: GRAPH.length }),
        F('Kc', r`\(K_c\)`, (p, A) => A.Kc, { tol: { rel: 0.025 }, graph: GRAPH.gain }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Kc - A.Kc * p.K) < 0.06 * A.Kc * p.K, say: p => r`Divide by the plant gain ${p.K} too: it is already in the loop.` }],
      hints: [(p, A) => r`\(|s_1|=\omega_n\). The others are \(\sqrt{(\text{horizontal})^2+${n(A.wd)}^2}\), or read them with the ruler.`, 'Pole distances on top; the zero distance and the plant gain underneath.'],
      working: (p, A) => W({
        given: r`\(s_1=${n(A.s1re)}+j${n(A.s1im)}\), \(K=${p.K}\); poles \(0,\ -${p.a},\ -${p.b},\ -${n(A.pp)}\); zero \(-${n(A.z)}\)`,
        need: r`\(K_c\)`,
        formulas: [r`magnitude condition: \(K_c\,\Big|\dfrac{s_1+z_1}{s_1+p_1}\Big|\,\Big|${plantTex(p)}\Big|_{s_1}=1\)`, r`Pythagoras: \(|s_1+c|=\sqrt{(c-\sigma)^2+\omega_d^2}\)`],
        work: [
          r`\(|s_1|=${distTex(A.sig, A.wd, A.m0)}\)`,
          r`\(|s_1+${p.a}|=${distTex(p.a - A.sig, A.wd, A.ma)}\)`,
          r`\(|s_1+${p.b}|=${distTex(p.b - A.sig, A.wd, A.mb)}\)`,
          r`\(|s_1+${n(A.pp)}|=${distTex(A.pp - A.sig, A.wd, A.mp)}\)`,
          r`\(|s_1+${n(A.z)}|=${distTex(A.z - A.sig, A.wd, A.mz)}\)`,
          r`\(K_c=\dfrac{${n(A.m0)}\times${n(A.ma)}\times${n(A.mb)}\times${n(A.mp)}}{${p.K}\times${n(A.mz)}}\)`,
          r`\(\phantom{K_c}=\dfrac{${n(A.m0 * A.ma * A.mb * A.mp)}}{${n(p.K * A.mz)}}=${n(A.Kc)}\)`,
        ],
        therefore: r`\(K_c=${n(A.Kc)}\)${A.cancelA || A.cancelB ? r` (the equal distances \(|s_1+${n(A.z)}|\) cancel, leaving \(K_c=\dfrac{${n(A.m0)}\times${n(A.cancelA ? A.mb : A.ma)}\times${n(A.mp)}}{${p.K}}\))` : ''}.`,
      }),
      draws: 'The loop is closed with the lead: the poles land on the target.', pulse: ['sp', 'ramp'],
    },
    {
      id: 'third', title: '(d) Third closed-loop pole (lead alone)', when: cancels,
      do: r`With the lead in place the loop is third order once the cancelled pair is removed. Where is the third closed-loop pole?`,
      formula: { name: 'Sum of the closed-loop poles', tex: r`\begin{gathered}\sum\text{closed-loop poles}=\sum[[\text{open-loop poles}]]\\\text{when }n-m\ge[[2]]\end{gathered}`, wrong: [r`\text{zeros}`, '1', '0'] },
      fields: [F('third', 'third pole at s =', (p, A) => A.third, { tol: { abs: 0.1 } })],
      hints: [(p, A) => r`After the cancellation the open-loop poles are \(0,\ -${n(A.cancelA ? p.b : p.a)},\ -${n(A.pp)}\) and there are no zeros: \(n-m=3\).`],
      working: (p, A) => {
        const o = A.cancelA ? p.b : p.a;
        return W({
          given: r`open-loop poles \(0,\ -${n(o)},\ -${n(A.pp)}\) (the \(-${n(A.z)}\) pair cancelled); closed-loop pair \(${n(A.s1re)}\pm j${n(A.s1im)}\)`,
          need: r`the third closed-loop pole \(s_3\)`,
          formulas: r`\(\sum\text{closed-loop poles}=\sum\text{open-loop poles}\) when \(n-m\ge2\)`,
          work: [
            r`\(n-m=3-0=3\ge2\), so the rule applies`,
            r`\(0+(-${n(o)})+(-${n(A.pp)})=2(${n(A.s1re)})+s_3\)`,
            r`\(s_3=${n(-o - A.pp)}+${n(2 * A.sig)}=${n(A.third)}\)`,
          ],
          therefore: r`The third closed-loop pole is at \(s=${n(A.third)}\), far left of the dominant pair.`,
        });
      },
      draws: 'The third pole is marked.', pulse: ['sp'],
    },
    {
      id: 'beta', title: '(e) β for the Kv spec',
      do: p => r`What \(K_v\) does the lead alone give? What \(\beta\) must the lag supply for \(K_v=${p.Kv}\)?`,
      formula: { name: 'Kv of a lead-lag', tex: r`K_v=\lim_{s\to0}sG_c(s)G(s)=K_c\dfrac{[[\beta]]}{[[\gamma]]}\lim_{s\to0}sG(s)`, wrong: [r`T_1`, r`T_2`, '1'] },
      derivation: r`At \(s=0\): the lead part is \(\dfrac{1/T_1}{\gamma/T_1}=\dfrac1\gamma\), the lag part \(\dfrac{1/T_2}{1/(\beta T_2)}=\beta\). So \(K_v=K_c\dfrac{\beta}{\gamma}\lim sG\) (notes p.77, step 4). With the lead alone, \(\beta=1\).`,
      fields: [F('KvLead', r`\(K_v\) with the lead alone`, (p, A) => A.KvLead, { unit: 's⁻¹', tol: { rel: 0.02 } }), F('beta', r`\(\beta\)`, (p, A) => A.beta, { tol: { rel: 0.02 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.KvLead - A.Kc * A.KvOld) < 0.03 * A.Kc * A.KvOld, say: r`The lead part is \(1/\gamma\) at \(s=0\): divide by \(\gamma\).` }],
      hints: [(p, A) => r`Lead alone: \(K_c\cdot\dfrac1\gamma\cdot\lim sG\), with \(\lim sG=${n(A.KvOld)}\) from (a).`, r`Then \(\beta=K_v^{\,spec}/K_v^{\,lead}\).`],
      working: (p, A) => W({
        given: r`\(K_c=${n(A.Kc)}\), \(\gamma=${n(A.gam)}\), \(\lim sG=${n(A.KvOld)}\), \(K_v^{\,spec}=${p.Kv}\)`,
        need: r`\(K_v\) with the lead alone, and \(\beta\)`,
        formulas: r`\(K_v=K_c\dfrac{\beta}{\gamma}\lim_{s\to0}sG(s)\)`,
        work: [
          r`lead alone (\(\beta=1\)): \(K_v=${n(A.Kc)}\times\dfrac1{${n(A.gam)}}\times${n(A.KvOld)}=${n(A.KvLead)}\)`,
          r`with the lag: \(K_v=${n(A.KvLead)}\,\beta=${p.Kv}\)`,
          r`\(\beta=\dfrac{${p.Kv}}{${n(A.KvLead)}}=${n(A.beta)}\)`,
        ],
        therefore: r`The lead alone gives \(K_v=${n(A.KvLead)}\); the lag needs \(\beta=${n(A.beta)}\).`,
      }),
    },
    {
      id: 'lag', title: '(f) Lag zero and pole',
      do: p => r`With the lag zero at \(\frac1{T_2}=\frac{|\text{Re}\,s_1|}{${p.div}}\), what are \(T_2\) and the lag pole?`,
      formula: { name: 'Lag part of a lead-lag', tex: r`\dfrac{s+[[\tfrac1{T_2}]]}{s+[[\tfrac1{\beta T_2}]]}`, wrong: [r`\tfrac{\beta}{T_2}`, r`\tfrac{\gamma}{T_1}`, r`T_2`] },
      fields: [F('T2', r`\(T_2\)`, (p, A) => A.T2, { unit: 's' }), F('pl', r`lag pole \(\frac1{\beta T_2}\)`, (p, A) => A.pl, { tol: { rel: 0.02 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.pl - A.zl * A.beta) < 0.03 * A.zl * A.beta, say: r`The lag pole is \(\beta\) times <i>closer</i> to the origin than its zero: divide by \(\beta\).` }],
      hints: [p => r`\(\frac1{T_2}=\frac{|\text{Re}\,s_1|}{${p.div}}\); the pole is at \(\frac1{\beta T_2}\).`],
      working: (p, A) => W({
        given: r`\(|\text{Re}\,s_1|=${n(A.sig)}\), \(\beta=${n(A.beta)}\)`,
        need: r`\(T_2\) and the lag pole \(\frac1{\beta T_2}\)`,
        formulas: [r`\(\frac1{T_2}=\frac{|\text{Re}\,s_1|}{${p.div}}\) (zero well to the right of \(s_1\))`, r`lag pole \(=\frac1{\beta T_2}\)`],
        work: [
          r`\(\frac1{T_2}=\dfrac{${n(A.sig)}}{${p.div}}=${n(A.zl)}\Rightarrow T_2=${n(A.T2)}\) s`,
          r`\(\dfrac1{\beta T_2}=\dfrac1{${n(A.beta)}\times${n(A.T2)}}=${n(A.pl)}\)`,
        ],
        therefore: r`\(T_2=${n(A.T2)}\) s: the lag is \(\dfrac{s+${n(A.zl)}}{s+${n(A.pl)}}\).`,
      }),
      draws: 'The lag zero and pole sit next to the origin.', pulse: ['sp', 'ramp'],
    },
    {
      id: 'lagAngle', title: '(f) Lag angle at s₁',
      do: r`Does the lag leave the dominant poles where the lead put them? Find the angle of its zero and of its pole at \(s_1\), and the angle the lag adds.`,
      formula: { name: 'Lag angle budget', tex: r`\begin{gathered}\angle G_{lag}(s_1)=\theta_{z2}-[[\theta_{p2}]]\\\big|\angle G_{lag}(s_1)\big|\lt[[5^\circ]]\end{gathered}`, wrong: [r`45^\circ`, r`90^\circ`, r`\theta_{z1}`] },
      derivation: r`Notes p.77, step 4: choose \(T_2\) large so the lag's angle at the desired poles is under about \(5^\circ\). Then the angle condition still (very nearly) holds at \(s_1\), and the poles barely move.`,
      fields: [
        F('thzl', r`\(\theta_{z2}\) (lag zero)`, (p, A) => A.thzl, { unit: '°', tol: { abs: 0.05 } }),
        F('thpl', r`\(\theta_{p2}\) (lag pole)`, (p, A) => A.thpl, { unit: '°', tol: { abs: 0.05 } }),
        F('lagAng', r`\(\angle G_{lag}(s_1)\)`, (p, A) => A.lagAng, { unit: '°', tol: { abs: 0.08 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.lagAng + A.lagAng) < 0.1, say: 'A lag subtracts angle: the pole is to the left of the zero, so its angle is bigger. The answer is negative.' }],
      hints: [(p, A) => r`Both vectors point up and to the left, from a point just left of 0 to \(s_1\). Use \(180^\circ-\tan^{-1}\dfrac{${n(A.wd)}}{\text{horizontal}}\).`, 'The two angles differ by about a degree: keep three decimals.'],
      working: (p, A) => W({
        given: r`\(s_1=${n(A.s1re)}+j${n(A.s1im)}\); lag zero \(-${n(A.zl)}\), lag pole \(-${n(A.pl)}\)`,
        need: r`the lag's angle at \(s_1\)`,
        formulas: [r`\(\angle(s_1+c)=180^\circ-\tan^{-1}\dfrac{\omega_d}{\sigma-c}\) (2nd quadrant)`, r`\(\angle G_{lag}(s_1)=\theta_{z2}-\theta_{p2}\), want \(|\cdot|\lt5^\circ\)`],
        work: [
          r`\(s_1+${n(A.zl)}=${n(A.s1re + A.zl)}+j${n(A.wd)}\)`,
          r`\(\theta_{z2}=180^\circ-\tan^{-1}\dfrac{${n(A.wd)}}{${n(A.sig - A.zl)}}=${n(A.thzl, 5)}^\circ\)`,
          r`\(s_1+${n(A.pl)}=${n(A.s1re + A.pl)}+j${n(A.wd)}\)`,
          r`\(\theta_{p2}=180^\circ-\tan^{-1}\dfrac{${n(A.wd)}}{${n(A.sig - A.pl)}}=${n(A.thpl, 5)}^\circ\)`,
          r`\(\angle G_{lag}(s_1)=${n(A.thzl, 5)}^\circ-${n(A.thpl, 5)}^\circ=${n(A.lagAng, 3)}^\circ\)`,
        ],
        therefore: r`\(|${n(A.lagAng, 3)}^\circ|\lt5^\circ\): the lag is acceptable. \(${GcTex(A)}\).`,
      }),
      draws: 'The closed-loop poles of the full lead-lag design are marked: the pair barely moved.', pulse: ['sp', 'ramp'],
    },
    {
      id: 'sketch', title: 'Sketch the compensated root locus',
      do: (p, A) => r`Sketch the root locus of \(G_c(s)G(s)\) as \(K_c\) varies. Does it pass through \(s_1\)? Hold the mouse button down and trace every branch.`,
      formula: { name: 'Asymptotes', tex: r`\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{[[n-m]]},\qquad\theta_k=\dfrac{(2k+1)\,180^\circ}{[[n-m]]}`, wrong: ['n+m', 'n', 'm'] },
      fields: [Sketch('locus', 'Draw the compensated locus', 'sp', (p, A) => compBranches(p, A), VIEW)],
      hints: [
        (p, A) => r`Five poles, two zeros: \(n-m=3\), so three asymptotes at \(\pm60^\circ\) and \(180^\circ\).`,
        r`Count real poles and zeros to the right of each stretch of the real axis: odd means on the locus. The lag pair near the origin only makes a tiny loop.`,
        'In Learn mode the hover readout shows ∠G and K under the cursor while you sketch.',
      ],
      working: (p, A) => {
        const c = A.cancelA || A.cancelB, o = A.cancelA ? p.b : p.a;
        const poles = c ? [0, A.pl, o, A.pp] : [0, A.pl, p.a, p.b, A.pp], zeros = c ? [A.zl] : [A.zl, A.z];
        const sa = (-poles.reduce((s, x) => s + x, 0) + zeros.reduce((s, x) => s + x, 0)) / (poles.length - zeros.length);
        const nm = poles.length - zeros.length;
        return W({
          given: [r`\(${GcTex(A)}\)`, r`\(G(s)=${plantTex(p)}\)`],
          need: r`the compensated root locus as \(K_c\) varies`,
          formulas: [
            r`\(\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{n-m}\), \(\theta_k=\dfrac{(2k+1)180^\circ}{n-m}\)`,
            r`real axis: on the locus where the count to the right is odd`,
          ],
          work: [
            c ? r`\((s+${n(A.z)})\) cancels: poles \(${poles.map(x => (x ? `-${n(x)}` : '0')).join(',\\ ')}\); zero \(-${n(A.zl)}\)` : r`poles \(${poles.map(x => (x ? `-${n(x)}` : '0')).join(',\\ ')}\); zeros \(${zeros.map(x => `-${n(x)}`).join(',\\ ')}\)`,
            r`\(n-m=${poles.length}-${zeros.length}=${nm}\): \(\theta=\pm60^\circ,\ 180^\circ\)`,
            r`\(\sigma_a=\dfrac{${n(-poles.reduce((s, x) => s + x, 0), 7)}+${n(zeros.reduce((s, x) => s + x, 0), 6)}}{${nm}}=${n(sa)}\)`,
            r`closed-loop poles at \(K_c=${n(A.Kc)}\): \(${polesText(A.cl).replace(/−/g, '-')}\)`,
          ],
          therefore: r`The complex branches leave the real axis, pass close by \(s_1\) and follow the \(\pm60^\circ\) asymptotes from \(\sigma_a=${n(sa)}\); the lag pair adds a tiny loop near the origin that ends on the lag zero.`,
        });
      },
      draws: 'The compensated locus is laid over your sketch.', pulse: ['sp'],
    },
  ],

  plots: [
    {
      id: 'sp', title: 's-plane: angles to the desired pole', h: 400, measure: true, hover: 's',
      snaps: ({ A, done }) => (done('spec') ? [s1Of(A)] : []),
      loop: ({ p, A }) => { const L = compLoop(p, A); return { poles: roots(L.den), zeros: roots(L.num), k: p.K }; },
      gauges: { after: 'lagAngle' },
      legend: [['--b', 'plant poles'], ['--c', 'lead zero'], ['--warn', 'lead pole'], ['--locus', 'locus, gain alone'], ['--a', 'compensated locus'], ['--d', 'closed-loop poles']],
      draw(cv, { p, A, done, current, answer }) {
        const s1 = s1Of(A), vw = VIEW(p, A);
        const f = frame(cv, vw.x, vw.y, { xl: 'σ', equal: true });
        if (current !== 'sketch') drawBranches(f, memo(`a5q4p${p.a},${p.b}`, () => locusBranches([1], plantDen(p), 1e-2, 1e4, 400)), css('--locus'), 2, 1.5);
        if (done('sketch')) {
          const mine = answer('locus');
          (Array.isArray(mine) ? mine : []).forEach(s => line(f, s.map(q => q[0]), s.map(q => q[1]), css('--a'), 2));
          drawBranches(f, compBranches(p, A), css('--a'), 1.6, 1.5);
        }
        if (done('spec')) { zetaRay(f, p.zeta, css('--axis')); wnCircle(f, p.wn, css('--axis')); }
        if (done('plantAngle')) [0, -p.a, -p.b].forEach(x => ray(f, x, s1, css('--b')));
        if (current === 'bisect' || done('bisect')) bisectorLines(f, s1, A.bis, vw.x[0], css('--d'), done('bisect'));
        if (done('bzp')) {
          if (!A.cancelA && !A.cancelB) ray(f, -A.z, s1, css('--c'));
          ray(f, -A.pp, s1, css('--warn')); mark(f, -A.z, 0, 'o', css('--c'), 8); mark(f, -A.pp, 0, 'x', css('--warn'), 8); }
        if (done('lag')) { mark(f, -A.zl, 0, 'o', css('--c'), 4); mark(f, -A.pl, 0, 'x', css('--warn'), 4); }
        mark(f, 0, 0, 'x', css('--b')); mark(f, -p.a, 0, 'x', css('--b')); mark(f, -p.b, 0, 'x', css('--b'));
        if (done('spec')) [1, -1].forEach(sg => mark(f, s1[0], sg * s1[1], 'target', css('--target')));
        if (done('lagAngle')) A.cl.forEach(q => mark(f, q[0], q[1], 'dot', css('--d'), 6));
        else if (done('Kc')) {
          [1, -1].forEach(sg => mark(f, s1[0], sg * s1[1], 'dot', css('--d'), 6));
          if (done('third')) { mark(f, A.third, 0, 'dot', css('--d'), 6); text(f, A.third, 0, nt(A.third, 3), css('--d'), -10, -10); }
        }
        if (!done('spec')) note(f, 'Find ωn and ζ of the target first.');
        return f;
      },
    },
    {
      id: 'ramp', title: 'Ramp error e(t) = t − c(t): lead alone and lead-lag', h: 220, hover: 'time',
      legend: [['--locus', 'lead alone'], ['--a', 'lead-lag'], ['--muted', 'spec 1/Kv']],
      draw(cv, { p, A, done }) {
        const slow = Math.min(...A.cl.map(q => Math.abs(q[0])).filter(x => x > 1e-6));
        const T = Math.min(150, Math.max(10, 5 / slow));
        const ser = [{ y: [0, 0], x: [0, T], col: css('--axis'), w: 1 }];
        let base = null;
        if (done('Kc')) {
          const s = sim(pscale([1, A.z], A.Kc * p.K), padd(pmul(plantDen(p), [1, A.pp]), pscale([1, A.z], A.Kc * p.K)), t => t, T, 2400);
          base = s.T; ser.push({ y: s.Y.map((y, i) => s.T[i] - y), x: s.T, col: css('--locus'), w: 2.2 });
        }
        if (done('lag')) {
          const num = pscale(pmul([1, A.z], [1, A.zl]), A.Kc * p.K), den = padd(pmul(plantDen(p), pmul([1, A.pp], [1, A.pl])), num);
          const s = sim(num, den, t => t, T, 2400); ser.push({ y: s.Y.map((y, i) => s.T[i] - y), x: s.T, col: css('--a') });
          ser.push({ y: [1 / p.Kv, 1 / p.Kv], x: [0, T], col: css('--muted'), w: 1, dash: [2, 3] });
        }
        const f = timePlot(cv, base || [0, T], ser, { lo: 0, hi: 0.2, clamp: [-0.2, 2] });
        if (!done('Kc')) note(f, 'The ramp error appears once the lead is designed.');
        return f;
      },
    },
  ],

  remember: [
    r`Lead-lag (notes p.77): \(G_c=K_c\Big(\dfrac{s+\frac1{T_1}}{s+\frac{\gamma}{T_1}}\Big)\Big(\dfrac{s+\frac1{T_2}}{s+\frac1{\beta T_2}}\Big)\): the lead fixes the poles, the lag fixes \(K_v\).`,
    r`\(\phi_{def}=-180^\circ-\angle G(s_1)\); bisector between the leftward horizontal and the line to the origin; zero and pole at \(\pm\phi_{def}/2\).`,
    r`\(K_c\) from \(|G_cG|=1\) at \(s_1\) with the lead only: pole distances over (plant gain times zero distance).`,
    r`\(K_v=K_c\dfrac{\beta}{\gamma}\lim sG\) gives \(\beta\).`,
    r`Lag zero far right of \(s_1\) (here \(|\text{Re}\,s_1|/20\)), pole at \(\frac1{\beta T_2}\); check its angle at \(s_1\) is under \(5^\circ\).`,
  ],
};

