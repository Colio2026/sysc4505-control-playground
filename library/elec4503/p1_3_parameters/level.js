// ELEC 4503 practice 1.3: TE10 propagation parameters (beta, guide wavelength, phase and group velocity, wave impedance).
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 3 (WR-62 at 15 GHz, with its cutoffs and band).
import { F, W, n, nt, pick, rf, frame, line, text, mark, css, note } from '../../../playground/kit.js';

const r = String.raw, G = 1e9;
const mm = x => +(x * 1e3).toFixed(2);
// The sheet lines as printed, for the workings.
const FC = r`\(f_{c,mn}=\dfrac{c}{2\sqrt{\mu_r\varepsilon_r}}\sqrt{\left(\dfrac{m}{a}\right)^2+\left(\dfrac{n}{b}\right)^2}\) (sheet §2)`;
const BETA = r`\(k_c=\sqrt{(m\pi/a)^2+(n\pi/b)^2},\quad \beta=\sqrt{\mu_r\varepsilon_r k_0^2-k_c^2}\) (sheet §2)`;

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
      formula: { sheet: 'wg.fc', near: ['wg.band', 'wg.beta', 'c.lambda'] },
      fields: [F('fc10', r`\(f_{c,10}\)`, (p, A) => A.fc10, { unit: 'GHz' })],
      hints: [p => r`Put \(m=1\), \(n=0\) and air into the cutoff line, with \(a=${mm(p.a)}\) mm in metres.`],
      working: (p, A) => W({
        given: r`air-filled (\(\mu_r=\varepsilon_r=1\)), \(a=${mm(p.a)}\) mm \(=${n(p.a)}\) m`,
        need: r`\(f_{c,10}\)`,
        formulas: FC,
        work: [r`TE\(_{10}\): \(m=1\), \(n=0\), \(\sqrt{\mu_r\varepsilon_r}=1\)`,
          r`\(f_{c,10}=\dfrac{c}{2}\sqrt{\left(\dfrac{1}{a}\right)^2+0}=\dfrac{c}{2a}\)`,
          r`\(f_{c,10}=\dfrac{3\times10^8}{2(${n(p.a)})}=${n(A.fc10)}\times10^9\) Hz`],
        therefore: r`\(f_{c,10}=${n(A.fc10)}\) GHz; \(f=${nt(p.f / G, 3)}\) GHz is above it, so TE\(_{10}\) travels.`,
      }),
      draws: 'The dispersion curve is drawn.', pulse: ['disp'],
    },
    {
      id: 'band', title: 'TE20, TE01 and the single-mode band', when: p => !!p.band,
      do: r`Find the TE\(_{20}\) and TE\(_{01}\) cutoffs, and the top of the single-mode band.`,
      formula: [{ sheet: 'wg.fc', near: ['wg.beta', 'wg.modes', 'c.lambda'] }, { sheet: 'wg.band', near: ['wg.fc', 'wg.vel', 'wg.modes'] }],
      fields: [F('fc20', r`\(f_{c,20}\)`, (p, A) => A.fc20, { unit: 'GHz' }), F('fc01', r`\(f_{c,01}\)`, (p, A) => A.fc01, { unit: 'GHz' }), F('bandHi', 'band ends at', (p, A) => A.bandHi, { unit: 'GHz' })],
      hints: [r`Cutoff line with \(m=2\), \(n=0\), then with \(m=0\), \(n=1\). The single-mode line says where the band ends.`],
      working: (p, A) => W({
        given: r`air, \(a=${n(p.a)}\) m, \(b=${n(p.b)}\) m, \(f_{c,10}=${n(A.fc10)}\) GHz`,
        need: r`\(f_{c,20}\), \(f_{c,01}\) and the top of the single-mode band`,
        formulas: [FC, r`single-mode (TE\(_{10}\) only): \(f_{c,10}\lt f\lt\min(f_{c,20},f_{c,01})\) (sheet §2)`],
        work: [r`TE\(_{20}\): \(m=2\), \(n=0\): \(f_{c,20}=\dfrac{c}{2}\cdot\dfrac{2}{a}=\dfrac{c}{a}\)`,
          r`\(f_{c,20}=\dfrac{3\times10^8}{${n(p.a)}}=${n(A.fc20)}\times10^9\) Hz`,
          r`TE\(_{01}\): \(m=0\), \(n=1\): \(f_{c,01}=\dfrac{c}{2}\cdot\dfrac{1}{b}=\dfrac{c}{2b}\)`,
          r`\(f_{c,01}=\dfrac{3\times10^8}{2(${n(p.b)})}=${n(A.fc01)}\times10^9\) Hz`,
          r`top of the band: \(\min(${n(A.fc20)},\ ${n(A.fc01)})=${n(A.bandHi)}\) GHz`],
        therefore: r`\(f_{c,20}=${n(A.fc20)}\) GHz, \(f_{c,01}=${n(A.fc01)}\) GHz; single-mode from \(${n(A.fc10)}\) to \(${n(A.bandHi)}\) GHz.`,
      }),
    },
    {
      id: 'beta', title: 'Propagation constant',
      do: r`Find \(\beta\) for TE\(_{10}\) (\(n=1\)).`,
      formula: [{ sheet: 'wg.beta', near: ['wg.fc', 'wg.vel', 'wg.zte'] }, { sheet: 'c.lambda', near: ['c.consts', 'wg.vel', 'c.eta'] }],
      fields: [F('beta', r`\(\beta\)`, (p, A) => A.beta, { unit: 'rad/m' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.beta - A.k) < 0.02 * A.k, say: r`That is the free-space \(k_0=\omega/c\). In the guide subtract \(k_c^2\) under the square root.` }],
      hints: [r`\(k_0=\omega/c\) with \(\omega=2\pi f\); \(k_c\) from the sheet with \(m=1\), \(n=0\); air means \(\mu_r\varepsilon_r=1\).`],
      working: (p, A) => W({
        given: r`\(f=${nt(p.f / G, 3)}\) GHz, \(a=${n(p.a)}\) m, air (\(\mu_r\varepsilon_r=1\)), TE\(_{10}\) (\(m=1\), \(n=0\))`,
        need: r`\(\beta\)`,
        formulas: [BETA, r`\(\omega=2\pi f,\quad k_0=\omega/c\) (sheet §1)`],
        work: [r`\(k_0=\dfrac{2\pi f}{c}=\dfrac{2\pi(${nt(p.f / G, 3)}\times10^9)}{3\times10^8}=${n(A.k)}\) rad/m`,
          r`\(k_c=\sqrt{(\pi/a)^2+0}=\dfrac{\pi}{a}=\dfrac{\pi}{${n(p.a)}}=${n(Math.PI / p.a)}\) rad/m`,
          r`\(\beta=\sqrt{k_0^2-k_c^2}=\sqrt{${n(A.k)}^2-${n(Math.PI / p.a)}^2}\)`,
          r`\(=\sqrt{${n(A.k ** 2)}-${n((Math.PI / p.a) ** 2)}}=${n(A.beta)}\) rad/m`],
        therefore: r`\(\beta=${n(A.beta)}\) rad/m.`,
      }),
      draws: 'The operating point is on the dispersion curve.', pulse: ['disp'],
    },
    {
      id: 'lg', title: 'Guide wavelength',
      do: r`Find \(\lambda_g\) in cm.`,
      formula: { sheet: 'wg.vel', near: ['c.lambda', 'wg.zte', 'wg.beta'] },
      fields: [F('lg', r`\(\lambda_g\)`, (p, A) => A.lg, { unit: 'cm' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.lg - A.lam) < 0.02 * A.lam, say: r`That is the free-space \(\lambda=c/f\). The guide wavelength is \(2\pi/\beta\), longer.` }],
      hints: [r`The guide-wavelength line with your \(\beta\); the answer comes out in metres.`],
      working: (p, A) => W({
        given: r`\(\beta=${n(A.beta)}\) rad/m`,
        need: r`\(\lambda_g\) in cm`,
        formulas: r`\(\lambda_g=2\pi/\beta,\qquad v_p=\omega/\beta\) (sheet §2)`,
        work: [r`\(\lambda_g=\dfrac{2\pi}{${n(A.beta)}}=${n(A.lg / 100)}\) m`, r`\(=${n(A.lg / 100)}\times100\) cm \(=${n(A.lg)}\) cm`,
          r`compare free space: \(\lambda=c/f=${n(A.lam)}\) cm`],
        therefore: r`\(\lambda_g=${n(A.lg)}\) cm, longer than \(\lambda\).`,
      }),
      draws: 'The wave in the guide is drawn against a free-space wave.', pulse: ['wave'],
    },
    {
      id: 'vel', title: 'Phase and group velocity',
      do: r`Find \(v_p\) and \(v_g\), in units of \(10^8\) m/s.`,
      formula: [{ sheet: 'wg.vel', near: ['c.lambda', 'wg.beta', 'wg.lg'] }, { sheet: 'wg.beta', near: ['wg.fc', 'wg.vel', 'wg.zte'] }],
      fields: [F('vp', r`\(v_p\)`, (p, A) => A.vp, { unit: '× 10⁸ m/s' }), F('vg', r`\(v_g\)`, (p, A) => A.vg, { unit: '× 10⁸ m/s' })],
      mistakes: [{ when: v => v.vp > 1e5 || v.vg > 1e5, say: r`Give them in units of \(10^8\) m/s: type 3.97, not 3.97e8.` }],
      hints: [r`\(v_p\) is on the velocity line. The group velocity is \(d\omega/d\beta\): square the \(\beta\) line (air, \(k_0=\omega/c\)) and differentiate it.`],
      working: (p, A) => W({
        given: r`\(f=${nt(p.f / G, 3)}\) GHz, \(\beta=${n(A.beta)}\) rad/m, air`,
        need: r`\(v_p\) and \(v_g\) (in \(10^8\) m/s)`,
        formulas: [r`\(\lambda_g=2\pi/\beta,\qquad v_p=\omega/\beta\) (sheet §2)`, BETA],
        work: [r`\(v_p=\dfrac{\omega}{\beta}=\dfrac{2\pi(${nt(p.f / G, 3)}\times10^9)}{${n(A.beta)}}=${n(A.vp)}\times10^8\) m/s`,
          r`group velocity: \(v_g=\dfrac{d\omega}{d\beta}\) (the speed of the energy)`,
          r`air, \(k_0=\omega/c\): \(\ \beta^2=\dfrac{\omega^2}{c^2}-k_c^2\)`,
          r`rule \(d(x^2)=2x\,dx\) (\(k_c\) is a constant)`,
          r`differentiate: \(2\beta\,d\beta=\dfrac{2\omega}{c^2}\,d\omega\)`,
          r`\(\Rightarrow\ \dfrac{d\omega}{d\beta}=\dfrac{c^2\beta}{\omega}=\dfrac{c^2}{\omega/\beta}=\dfrac{c^2}{v_p}\)`,
          r`\(v_g=\dfrac{(3\times10^8)^2}{${n(A.vp)}\times10^8}=${n(A.vg)}\times10^8\) m/s`],
        therefore: r`\(v_p=${n(A.vp)}\times10^8\) m/s and \(v_g=${n(A.vg)}\times10^8\) m/s.`,
      }),
      draws: 'vp and vg are drawn as slopes on the dispersion curve.', pulse: ['disp'],
    },
    {
      id: 'z', title: 'Wave impedance',
      do: r`Find \(Z_{\text{TE}}\) for TE\(_{10}\).`,
      formula: { sheet: 'wg.zte', near: ['c.eta', 'tl.gamma', 'wg.iface'] },
      fields: [F('Z', r`\(Z_{\text{TE}}\)`, (p, A) => A.Z, { unit: 'Ω' })],
      mistakes: [{ when: v => Math.abs(v.Z - 377) < 2, say: r`377 Ω is free space. In the guide divide by \(\sqrt{1-(f_c/f)^2}\).` }],
      hints: [r`The guide is air-filled: use the air form of the TE impedance line with your \(f_c\) and \(f\).`],
      working: (p, A) => W({
        given: r`\(f_{c,10}=${n(A.fc10)}\) GHz, \(f=${nt(p.f / G, 3)}\) GHz, air: \(\eta_0=120\pi=377\ \Omega\)`,
        need: r`\(Z_{\text{TE}}\)`,
        formulas: r`in air, \(Z_{\text{TE}}=\eta_0\lambda_g/\lambda_0=\dfrac{\eta_0}{\sqrt{1-(f_c/f)^2}}\) (sheet §2)`,
        work: [r`\(\dfrac{f_c}{f}=\dfrac{${n(A.fc10)}}{${nt(p.f / G, 3)}}=${n(A.fc10 / (p.f / G))}\)`,
          r`\(1-\left(\dfrac{f_c}{f}\right)^2=1-${n((A.fc10 / (p.f / G)) ** 2)}=${n(1 - (A.fc10 / (p.f / G)) ** 2)}\), \(\ \sqrt{\ }=${n(Math.sqrt(1 - (A.fc10 / (p.f / G)) ** 2))}\)`,
          r`\(Z_{\text{TE}}=\dfrac{377}{${n(Math.sqrt(1 - (A.fc10 / (p.f / G)) ** 2))}}=${n(A.Z)}\ \Omega\)`],
        therefore: r`\(Z_{\text{TE}}=${n(A.Z)}\ \Omega\).`,
      }),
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
