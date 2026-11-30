// ELEC 4503 practice 1.3: TE10 propagation parameters (beta, guide wavelength, phase and group velocity, wave impedance).
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 3 (WR-62 at 15 GHz, with its cutoffs and band).
import { F, n, nt, pick, rf, frame, line, text, mark, css, note } from '../../../playground/kit.js';

const r = String.raw, G = 1e9;
const mm = x => +(x * 1e3).toFixed(2);

function solve(p) {
  const t = rf.te10(p.f, p.a), fc20 = rf.fcMN(2, 0, p.a, p.b), fc01 = rf.fcMN(0, 1, p.a, p.b);
  return {
    fc10: t.fc / G, fc20: fc20 / G, fc01: fc01 / G, bandHi: Math.min(fc20, fc01) / G,
    beta: t.beta, lg: t.lg * 100, vp: t.vp / 1e8, vg: t.vg / 1e8, Z: t.Z, lam: t.lambda * 100, k: t.k,
  };
}

export default {
  id: 'p1_3',
  title: 'Waveguide parameters',
  source: 'Practice §1 Prob 3 · daily numbers: Day 3',
  tagline: 'Inside a guide the wave zig-zags off the walls: it repeats over a longer distance than in free space, its pattern outruns light, and its energy travels slower.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { a: 22.86e-3, b: 10.16e-3, f: 10e9, name: 'WR-90' },
    variants: { daily: { label: 'Daily numbers', p: { a: 15.80e-3, b: 7.90e-3, f: 15e9, name: 'WR-62', band: true } } },
    remix: rng => {
      const a = pick(rng, [15.8, 19.05, 22.86, 28.5, 34.85]) * 1e-3, b = a / 2;
      const fc = rf.C0 / (2 * a), f = Math.round(fc * pick(rng, [1.25, 1.4, 1.5, 1.6, 1.75]) / 1e8) * 1e8;
      return { a, b, f, name: 'the guide', band: rng() < 0.5 };
    },
  },
  key: { beta: 158.2, lg: 3.971, vp: 3.971, vg: 2.264, Z: 499.0 },
  keys: { daily: { fc10: 9.494, fc20: 18.99, fc01: 18.99, beta: 243.2, lg: 2.583, vp: 3.875, vg: 2.323, Z: 486.9 } },
  solve,

  problem: p => r`<p>An air-filled ${p.name} waveguide (\(a=${mm(p.a)}\) mm, \(b=${mm(p.b)}\) mm) carries a TE\(_{10}\) wave at ${nt(p.f / G, 3)} GHz.
    ${p.band ? r`Find the TE\(_{10}\), TE\(_{20}\) and TE\(_{01}\) cutoffs and the single-mode band, then ` : 'Determine '}
    the propagation constant \(\beta\), the guide wavelength \(\lambda_g\), the phase and group velocities, and the wave impedance \(Z_{\text{TE}}\).</p>`,

  intro: r`The TE\(_{10}\) mode is a plane wave bouncing between the side walls at an angle. Along the guide that makes it look stretched:
    the pattern repeats over \(\lambda_g\), longer than \(\lambda\); the pattern moves faster than light (\(v_p>c\)) while the energy moves slower (\(v_g\lt c\)),
    with \(v_pv_g=c^2\). All of it follows from one number, \(\beta\), and the closer you are to cutoff the stronger every effect gets.`,
  insights: {
    fc: (p, A) => r`Cutoff at ${nt(A.fc10, 4)} GHz: the operating frequency is ${nt(p.f / G / A.fc10, 3)}× above it, comfortably in the propagating region.`,
    band: (p, A) => r`Single-mode from ${nt(A.fc10, 4)} to ${nt(A.bandHi, 4)} GHz; ${nt(p.f / G, 3)} GHz is inside it, so only TE\(_{10}\) travels and every number below describes that one mode.`,
    beta: (p, A) => r`\(\beta=${nt(A.beta, 4)}\) rad/m, less than the free-space \(k=${nt(A.k, 4)}\) rad/m: part of the wave's phase is spent bouncing across the guide instead of moving along it.`,
    lg: (p, A) => r`\(\lambda_g=${nt(A.lg, 4)}\) cm against \(\lambda=${nt(A.lam, 4)}\) cm in free space. A slotted line (Prob. 2.6) measures \(\lambda_g\), not \(\lambda\): nulls are \(\lambda_g/2\) apart.`,
    vel: (p, A) => r`\(v_p=${nt(A.vp, 4)}\times10^8\) is faster than light, \(v_g=${nt(A.vg, 4)}\times10^8\) slower: no information outruns \(c\), only the pattern does. Their product is \(c^2\).`,
    z: (p, A) => r`\(Z_{\text{TE}}=${nt(A.Z, 4)}\ \Omega\), higher than \(\eta_0=377\ \Omega\) and rising toward infinity at cutoff. It is the "\(Z_0\)" of the guide: a load is matched to it, not to 377 Ω (Prob. 2.6).`,
  },

  steps: [
    {
      id: 'fc', title: 'TE10 cutoff',
      do: r`Find the TE\(_{10}\) cutoff first: every parameter depends on how far above it you are.`,
      formula: { sheet: 'wg.cutoffs', near: ['wg.fc', 'wg.band', 'wg.diel'] },
      fields: [F('fc10', r`\(f_{c,10}\)`, (p, A) => A.fc10, { unit: 'GHz' })],
      hints: [p => r`\(f_{c1}=c/(2a)\) with \(a=${mm(p.a)}\) mm.`],
      working: (p, A) => r`\[f_{c,10}=\frac{3\times10^8}{2(${n(p.a)})}=${n(A.fc10)}\ \text{GHz}\]`,
      draws: 'The dispersion curve is drawn.', pulse: ['disp'],
    },
    {
      id: 'band', title: 'TE20, TE01 and the single-mode band', when: p => !!p.band,
      do: r`Find the TE\(_{20}\) and TE\(_{01}\) cutoffs, and the top of the single-mode band.`,
      formula: { sheet: 'wg.band', near: ['wg.cutoffs', 'wg.fc', 'wg.vel'] },
      fields: [F('fc20', r`\(f_{c,20}\)`, (p, A) => A.fc20, { unit: 'GHz' }), F('fc01', r`\(f_{c,01}\)`, (p, A) => A.fc01, { unit: 'GHz' }), F('bandHi', 'band ends at', (p, A) => A.bandHi, { unit: 'GHz' })],
      hints: [r`\(f_{c,20}=c/a\), \(f_{c,01}=c/(2b)\). The band ends at whichever comes first.`],
      working: (p, A) => r`\(f_{c,20}=${n(A.fc20)}\) GHz, \(f_{c,01}=${n(A.fc01)}\) GHz: single-mode from ${n(A.fc10)} to ${n(A.bandHi)} GHz.`,
    },
    {
      id: 'beta', title: 'Propagation constant',
      do: r`Find \(\beta\) for TE\(_{10}\) (\(n=1\)).`,
      formula: { sheet: 'wg.beta', near: ['wg.alpha', 'wg.diel', 'c.eta'] },
      fields: [F('beta', r`\(\beta\)`, (p, A) => A.beta, { unit: 'rad/m' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.beta - A.k) < 0.02 * A.k, say: r`That is the free-space \(k=\omega/c\). In the guide subtract the cutoff term \((\pi/a)^2\) under the square root.` }],
      hints: [(p, A) => r`\(\omega/c=${n(A.k)}\) rad/m, \(\pi/a=${n(Math.PI / p.a)}\) rad/m.`],
      working: (p, A) => r`\[\beta=\sqrt{${n(A.k)}^2-${n(Math.PI / p.a)}^2}=${n(A.beta)}\ \text{rad/m}\]`,
      draws: 'The operating point is on the dispersion curve.', pulse: ['disp'],
    },
    {
      id: 'lg', title: 'Guide wavelength',
      do: r`Find \(\lambda_g\) in cm.`,
      formula: { sheet: 'wg.vel', near: ['c.lambda', 'wg.zte', 'wg.beta'] },
      fields: [F('lg', r`\(\lambda_g\)`, (p, A) => A.lg, { unit: 'cm' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.lg - A.lam) < 0.02 * A.lam, say: r`That is the free-space \(\lambda=c/f\). The guide wavelength is \(2\pi/\beta\), longer.` }],
      hints: [(p, A) => r`\(\lambda_g=2\pi/${n(A.beta)}\) m.`],
      working: (p, A) => r`\[\lambda_g=\frac{2\pi}{${n(A.beta)}}=${n(A.lg)}\ \text{cm}\quad(\lambda=${n(A.lam)}\ \text{cm})\]`,
      draws: 'The wave in the guide is drawn against a free-space wave.', pulse: ['wave'],
    },
    {
      id: 'vel', title: 'Phase and group velocity',
      do: r`Find \(v_p\) and \(v_g\), in units of \(10^8\) m/s.`,
      formula: { sheet: 'wg.vel', near: ['c.lambda', 'wg.beta', 'c.eta'] },
      fields: [F('vp', r`\(v_p\)`, (p, A) => A.vp, { unit: '× 10⁸ m/s' }), F('vg', r`\(v_g\)`, (p, A) => A.vg, { unit: '× 10⁸ m/s' })],
      mistakes: [{ when: v => v.vp > 1e5 || v.vg > 1e5, say: r`Give them in units of \(10^8\) m/s: type 3.97, not 3.97e8.` }],
      hints: [(p, A) => r`\(v_p=\omega/\beta\), then \(v_g=c^2/v_p\).`],
      working: (p, A) => r`\[v_p=\frac{\omega}{\beta}=\frac{2\pi(${nt(p.f / G, 3)}\times10^9)}{${n(A.beta)}}=${n(A.vp)}\times10^8,\qquad v_g=\frac{c^2}{v_p}=${n(A.vg)}\times10^8\ \text{m/s}\]`,
      draws: 'vp and vg are drawn as slopes on the dispersion curve.', pulse: ['disp'],
    },
    {
      id: 'z', title: 'Wave impedance',
      do: r`Find \(Z_{\text{TE}}\) for TE\(_{10}\).`,
      formula: { sheet: 'wg.zte', near: ['wg.zdef', 'c.eta', 'tl.gamma'] },
      fields: [F('Z', r`\(Z_{\text{TE}}\)`, (p, A) => A.Z, { unit: 'Ω' })],
      mistakes: [{ when: v => Math.abs(v.Z - 377) < 2, say: r`377 Ω is free space. In the guide divide by \(\sqrt{1-(f_c/f)^2}\).` }],
      hints: [(p, A) => r`\(Z=\eta_0/\sqrt{1-(f_c/f)^2}\) with \(f_c/f=${n(A.fc10 / (p.f / G))}\).`],
      working: (p, A) => r`\[Z_{\text{TE}}=\frac{377}{\sqrt{1-(${n(A.fc10)}/${nt(p.f / G, 3)})^2}}=${n(A.Z)}\ \Omega\]`,
    },
  ],

  plots: [
    {
      id: 'disp', title: 'Dispersion: frequency against β', h: 280, hover: 'xy',
      legend: [['--a', 'TE10'], ['--axis', 'light line f = cβ/2π'], ['--b', 'vp (to the origin)'], ['--c', 'vg (tangent)']],
      draw(cv, { p, A, v, done, fin }) {
        const fGHz = fin ? v.f : p.f / G, kc = Math.PI / p.a, bmax = 2 * Math.PI * 2.2 * A.fc10 * G / rf.C0;
        const f = frame(cv, [0, bmax], [0, 2.4 * A.fc10], { xl: 'β (rad/m)', yl: 'f (GHz)' });
        if (!done('fc')) { note(f, 'Find the cutoff to draw the curve.'); return f; }
        const bs = Array.from({ length: 201 }, (_, i) => (bmax * i) / 200);
        line(f, bs, bs.map(b => (rf.C0 * b) / (2 * Math.PI) / G), css('--axis'), 1.5, [5, 4]);
        line(f, bs, bs.map(b => (rf.C0 * Math.hypot(b, kc)) / (2 * Math.PI) / G), css('--a'), 2.5);
        line(f, [0, bmax], [A.fc10, A.fc10], css('--muted'), 1, [2, 4]);
        text(f, 0, A.fc10, `fc = ${nt(A.fc10, 4)} GHz`, css('--muted'), 6, -6);
        if (done('beta')) {
          const be = Math.sqrt((2 * Math.PI * fGHz * G / rf.C0) ** 2 - kc * kc);
          if (isFinite(be)) {
            mark(f, be, fGHz, 'dot', css('--b'), 6);
            text(f, be, fGHz, `β = ${nt(be, 4)}`, css('--b'), 8, 14);
            if (done('vel')) {
              line(f, [0, be * 1.6], [0, fGHz * 1.6], css('--b'), 1.4);                        // vp = omega / beta
              const sl = (rf.C0 * be) / Math.hypot(be, kc) / (2 * Math.PI) / G;                 // d f / d beta = vg / 2 pi
              line(f, [be - 0.6 * be, be + 0.6 * be], [fGHz - 0.6 * be * sl, fGHz + 0.6 * be * sl], css('--c'), 1.6);
            }
          } else note(f, 'Below cutoff: no real β.');
        }
        return f;
      },
    },
    {
      id: 'wave', title: 'Along the guide: λg against λ', h: 190, hover: 'xy',
      legend: [['--a', 'in the guide (λg)'], ['--locus', 'in free space (λ)']],
      draw(cv, { p, A, v, done, fin }) {
        const fGHz = fin ? v.f : p.f / G, k = 2 * Math.PI * fGHz * G / rf.C0, be = Math.sqrt(k * k - (Math.PI / p.a) ** 2);
        const zmax = 2.2 * A.lg, f = frame(cv, [0, zmax], [-1.3, 1.3], { xl: 'z (cm)', yticks: [-1, 0, 1] });
        if (!done('lg')) { note(f, 'Find λg to draw the wave.'); return f; }
        const zs = Array.from({ length: 501 }, (_, i) => (zmax * i) / 500);
        line(f, zs, zs.map(z => Math.cos((k * z) / 100)), css('--locus'), 2);
        if (isFinite(be)) {
          line(f, zs, zs.map(z => Math.cos((be * z) / 100)), css('--a'), 2.5);
          const lg = (2 * Math.PI / be) * 100;
          line(f, [0, lg], [1.15, 1.15], css('--a'), 2); text(f, lg / 2, 1.15, `λg = ${nt(lg, 4)} cm`, css('--a'), 0, -6, 'center');
        }
        return f;
      },
    },
  ],

  controls: [{ id: 'f', label: 'frequency (GHz)', min: p => +(1.01 * rf.C0 / (2 * p.a) / G).toFixed(2), max: p => +(2.2 * rf.C0 / (2 * p.a) / G).toFixed(1), step: 0.01, init: p => p.f / G }],
  readout: ({ p, v }) => {
    const t = rf.te10(v.f * G, p.a);
    return `f = ${nt(v.f, 4)} GHz (${nt(v.f * G / t.fc, 3)}× cutoff)\nβ = ${nt(t.beta, 4)} rad/m   λg = ${nt(t.lg * 100, 4)} cm\nvp = ${nt(t.vp / 1e8, 4)}e8   vg = ${nt(t.vg / 1e8, 4)}e8 m/s   Z = ${nt(t.Z, 4)} Ω`;
  },
  controlsNote: 'Slide toward the cutoff: β falls to zero, λg and vp shoot up, vg drops to zero and Z goes to infinity. Far above cutoff everything approaches free space.',

  remember: [
    r`\(\beta=\sqrt{(\omega/c)^2-(\pi/a)^2}\); \(\lambda_g=2\pi/\beta>\lambda\).`,
    r`\(v_p=\omega/\beta>c\), \(v_g=c^2/v_p\lt c\), and \(v_pv_g=c^2\).`,
    r`\(Z_{\text{TE}}=\eta_0/\sqrt{1-(f_c/f)^2}>377\ \Omega\): the guide's characteristic impedance for matching.`,
  ],
};
