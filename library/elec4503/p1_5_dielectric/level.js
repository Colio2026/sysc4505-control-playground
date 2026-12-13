// ELEC 4503 practice 1.5: a dielectric-filled waveguide (WR-90 filled with PTFE). Cutoffs drop by sqrt(er).
import { F, W, Choice, n, nt, pick, rf } from '../../../playground/kit.js';
import { modeChart } from '../common.js';

const r = String.raw, G = 1e9;
const mm = x => +(x * 1e3).toFixed(2);

function solve(p) {
  const t = rf.te10(p.f, p.a, p.er), fcE = rf.C0 / (2 * p.a);
  return {
    fc10: t.fc / G, fc20: (2 * t.fc) / G, beta: t.beta, vp: t.vp / 1e8, lg: t.lg * 100, Z: t.Z,
    fcEmpty: fcE / G, empty: p.f > fcE ? 0 : 1, eta: rf.ETA0 / Math.sqrt(p.er), k0: 2 * Math.PI * p.f / rf.C0,
  };
}

export default {
  id: 'p1_5',
  title: 'Dielectric-filled waveguide',
  source: 'Practice §1 Prob 5',
  tagline: 'Fill the guide with a dielectric and every cutoff drops by √εr: the same metal now carries lower frequencies.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { a: 22.86e-3, b: 10.16e-3, er: 2.1, f: 6e9, mat: 'PTFE' },
    remix: rng => {
      const a = pick(rng, [15.8, 19.05, 22.86, 28.5]) * 1e-3, er = pick(rng, [2.1, 2.25, 2.55, 4, 4.4]);
      const fcE = rf.C0 / (2 * a), fcD = fcE / Math.sqrt(er);
      const f = Math.round((fcD + (Math.min(fcE, 2 * fcD) - fcD) * pick(rng, [0.4, 0.5, 0.6, 0.7])) / 1e8) * 1e8;
      return f > 1.08 * fcD && f < 2 * fcD * 0.95 ? { a, b: a / 2.25, er, f, mat: `a dielectric with εr = ${er}` } : null;
    },
  },
  key: { fc10: 4.525, fc20: 9.050, beta: 119.7, vp: 3.150, lg: 5.251, Z: 395.9 },
  solve,

  problem: p => r`<p>A WR-90-type guide (\(a=${mm(p.a)}\) mm, \(b=${mm(p.b)}\) mm) is completely filled with ${p.mat} (\(\varepsilon_r=${p.er}\), \(\mu_r=1\)) and operates in TE\(_{10}\) at ${nt(p.f / G, 3)} GHz.
    Find: a) the TE\(_{10}\) and TE\(_{20}\) cutoffs, b) \(\beta\), c) the phase velocity, d) the guide wavelength, e) the wave impedance. Would ${nt(p.f / G, 3)} GHz propagate if the guide were empty?</p>`,

  intro: r`A dielectric slows the wave down by \(\sqrt{\varepsilon_r}\), so half a wavelength fits across the guide at a lower frequency: every cutoff drops by \(\sqrt{\varepsilon_r}\).
    That is how you make a guide smaller for a given band, or use an existing guide below its normal band, at the price of dielectric loss.`,
  insights: {
    fc: (p, A) => r`Filled, TE\(_{10}\) cuts off at ${nt(A.fc10, 4)} GHz instead of ${nt(A.fcEmpty, 4)} GHz (÷\(\sqrt{${p.er}}=${nt(Math.sqrt(p.er), 4)}\)). The whole mode chart slides down together.`,
    beta: (p, A) => r`\(\beta=${nt(A.beta, 4)}\) rad/m: the \(\varepsilon_r\) multiplies only the \((\omega/c)^2\) term, the cutoff term \((\pi/a)^2\) belongs to the metal and does not change.`,
    vel: (p, A) => r`\(v_p=${nt(A.vp, 4)}\times10^8\) m/s. In a filled guide compare it with \(c/\sqrt{\varepsilon_r}=${nt(3 / Math.sqrt(p.er), 4)}\times10^8\), not with \(c\): the guide is still dispersive, around the slower medium's speed.`,
    z: (p, A) => r`\(Z_{\text{TE}}=${nt(A.Z, 4)}\ \Omega\). Note the sheet's \(\eta_0\) forms assume air: with a dielectric start from \(Z=\omega\mu/\beta\) (or use \(\eta=\eta_0/\sqrt{\varepsilon_r}=${nt(A.eta, 4)}\ \Omega\)).`,
    empty: (p, A) => r`Empty, TE\(_{10}\) would cut off at ${nt(A.fcEmpty, 4)} GHz, ${A.empty ? 'above' : 'below'} ${nt(p.f / G, 3)} GHz: ${A.empty ? 'the wave would not propagate at all. The dielectric is what makes this guide work at this frequency.' : 'it would still propagate, just with different parameters.'}`,
  },

  steps: [
    {
      id: 'fc', title: '(a) Cutoffs with the dielectric',
      do: r`Find the TE\(_{10}\) and TE\(_{20}\) cutoffs of the filled guide.`,
      formula: { sheet: 'wg.fc', near: ['wg.beta', 'wg.lg', 'wg.band'] },
      fields: [F('fc10', r`\(f_{c,10}\)`, (p, A) => A.fc10, { unit: 'GHz' }), F('fc20', r`\(f_{c,20}\)`, (p, A) => A.fc20, { unit: 'GHz' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.fc10 - A.fcEmpty) < 0.02 * A.fcEmpty, say: r`That is the empty guide. Divide by \(\sqrt{\varepsilon_r}\).` },
        { when: (v, p, A) => Math.abs(v.fc10 - A.fcEmpty / p.er) < 0.02 * A.fcEmpty / p.er, say: r`Divide by \(\sqrt{\varepsilon_r}\), not by \(\varepsilon_r\).` }],
      hints: [p => r`The cutoff line with \(\mu_r=1\), \(\varepsilon_r=${p.er}\): \(m=1\), \(n=0\) for TE\(_{10}\), then \(m=2\), \(n=0\).`],
      working: (p, A) => W({
        given: r`\(a=${n(p.a)}\) m, filled with \(\varepsilon_r=${p.er}\), \(\mu_r=1\)`,
        need: r`\(f_{c,10}\) and \(f_{c,20}\) of the filled guide`,
        formulas: r`\(f_{c,mn}=\dfrac{c}{2\sqrt{\mu_r\varepsilon_r}}\sqrt{\left(\dfrac{m}{a}\right)^2+\left(\dfrac{n}{b}\right)^2}\) (sheet §2)`,
        work: [r`\(\sqrt{\mu_r\varepsilon_r}=\sqrt{${p.er}}=${n(Math.sqrt(p.er))}\)`,
          r`TE\(_{10}\): \(m=1\), \(n=0\): \(f_{c,10}=\dfrac{c}{2\sqrt{\varepsilon_r}}\cdot\dfrac{1}{a}=\dfrac{c}{2a\sqrt{\varepsilon_r}}\)`,
          r`\(f_{c,10}=\dfrac{3\times10^8}{2(${n(p.a)})(${n(Math.sqrt(p.er))})}=${n(A.fc10)}\times10^9\) Hz`,
          r`TE\(_{20}\): \(m=2\), \(n=0\): \(f_{c,20}=\dfrac{c}{2\sqrt{\varepsilon_r}}\cdot\dfrac{2}{a}=2f_{c,10}\)`,
          r`\(f_{c,20}=2(${n(A.fc10)})=${n(A.fc20)}\) GHz`],
        therefore: r`\(f_{c,10}=${n(A.fc10)}\) GHz and \(f_{c,20}=${n(A.fc20)}\) GHz.`,
      }),
      draws: 'The filled guide\'s modes are on the chart, over the empty guide\'s.', pulse: ['chart'],
    },
    {
      id: 'beta', title: '(b) Propagation constant',
      do: r`Find \(\beta\) in the filled guide.`,
      formula: [{ sheet: 'wg.beta', near: ['wg.fc', 'wg.vel', 'wg.zte'] }, { sheet: 'c.lambda', near: ['c.consts', 'wg.vel', 'c.eta'] }],
      fields: [F('beta', r`\(\beta\)`, (p, A) => A.beta, { unit: 'rad/m' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.beta - Math.sqrt(Math.max(0, (p.er * A.k0) ** 2 - (Math.PI / p.a) ** 2))) < 0.02 * v.beta, say: r`\(\varepsilon_r\) multiplies \(k_0^2\), not \(k_0\): use \(\varepsilon_rk_0^2\).` }],
      hints: [p => r`\(k_0=\omega/c\) (free space), \(k_c\) from the sheet with \(m=1\), \(n=0\); then \(\mu_r\varepsilon_r=${p.er}\) multiplies \(k_0^2\).`],
      working: (p, A) => W({
        given: r`\(f=${nt(p.f / G, 3)}\) GHz, \(a=${n(p.a)}\) m, \(\varepsilon_r=${p.er}\), \(\mu_r=1\), TE\(_{10}\) (\(m=1\), \(n=0\))`,
        need: r`\(\beta\)`,
        formulas: [r`\(k_c=\sqrt{(m\pi/a)^2+(n\pi/b)^2},\quad \beta=\sqrt{\mu_r\varepsilon_r k_0^2-k_c^2}\) (sheet §2)`, r`\(\omega=2\pi f,\quad k_0=\omega/c\) (sheet §1)`],
        work: [r`\(k_0=\dfrac{2\pi f}{c}=\dfrac{2\pi(${nt(p.f / G, 3)}\times10^9)}{3\times10^8}=${n(A.k0)}\) rad/m`,
          r`\(k_c=\dfrac{\pi}{a}=\dfrac{\pi}{${n(p.a)}}=${n(Math.PI / p.a)}\) rad/m`,
          r`\(\beta=\sqrt{${p.er}(${n(A.k0)})^2-${n(Math.PI / p.a)}^2}\)`,
          r`\(=\sqrt{${n(p.er * A.k0 ** 2)}-${n((Math.PI / p.a) ** 2)}}=${n(A.beta)}\) rad/m`],
        therefore: r`\(\beta=${n(A.beta)}\) rad/m.`,
      }),
    },
    {
      id: 'vel', title: '(c, d) Phase velocity and guide wavelength',
      do: r`Find \(v_p\) (in \(10^8\) m/s) and \(\lambda_g\) (in cm).`,
      formula: { sheet: 'wg.vel', near: ['c.lambda', 'wg.beta', 'wg.zte'] },
      fields: [F('vp', r`\(v_p\)`, (p, A) => A.vp, { unit: '× 10⁸ m/s' }), F('lg', r`\(\lambda_g\)`, (p, A) => A.lg, { unit: 'cm' })],
      hints: [r`Both are on one sheet line; use your \(\beta\) and \(\omega=2\pi f\).`],
      working: (p, A) => W({
        given: r`\(f=${nt(p.f / G, 3)}\) GHz, \(\beta=${n(A.beta)}\) rad/m`,
        need: r`\(v_p\) and \(\lambda_g\)`,
        formulas: r`\(\lambda_g=2\pi/\beta,\qquad v_p=\omega/\beta\) (sheet §2)`,
        work: [r`\(\omega=2\pi f=2\pi(${nt(p.f / G, 3)}\times10^9)=${n(2 * Math.PI * p.f / 1e9)}\times10^9\) rad/s`,
          r`\(v_p=\dfrac{${n(2 * Math.PI * p.f / 1e9)}\times10^9}{${n(A.beta)}}=${n(A.vp)}\times10^8\) m/s`,
          r`\(\lambda_g=\dfrac{2\pi}{${n(A.beta)}}=${n(A.lg / 100)}\) m \(=${n(A.lg)}\) cm`],
        therefore: r`\(v_p=${n(A.vp)}\times10^8\) m/s and \(\lambda_g=${n(A.lg)}\) cm.`,
      }),
    },
    {
      id: 'z', title: '(e) Wave impedance',
      do: r`Find \(Z_{\text{TE}}\). Careful: the guide is not air-filled.`,
      formula: [{ sheet: 'wg.zte', near: ['c.eta', 'tl.gamma', 'wg.iface'] }, { sheet: 'c.consts', near: ['c.eta', 'c.lambda', 'c.db'] }],
      fields: [F('Z', r`\(Z_{\text{TE}}\)`, (p, A) => A.Z, { unit: 'Ω' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Z - 377 / Math.sqrt(1 - (A.fc10 / (p.f / G)) ** 2)) < 0.02 * v.Z, say: r`That puts \(\eta_0=377\ \Omega\) into a dielectric. Use \(Z=\omega\mu_0/\beta\), or \(\eta=\eta_0/\sqrt{\varepsilon_r}\).` }],
      hints: [r`The \(\eta_0\) form of the TE impedance line is for air only. Use the first form, with \(\mu=\mu_r\mu_0\) from the constants and your \(\beta\).`],
      working: (p, A) => W({
        given: r`\(f=${nt(p.f / G, 3)}\) GHz, \(\beta=${n(A.beta)}\) rad/m, \(\mu_r=1\)`,
        need: r`\(Z_{\text{TE}}\) (not air-filled, so not the \(\eta_0\) form)`,
        formulas: [r`\(Z_{\text{TE}}=\omega\mu/\beta=\omega\mu_r\mu_0/\beta\) (sheet §2)`, r`\(\mu_0=4\pi\times10^{-7}\) H/m (sheet §1)`],
        work: [r`\(\omega\mu_r\mu_0=2\pi(${nt(p.f / G, 3)}\times10^9)(1)(4\pi\times10^{-7})=${n(2 * Math.PI * p.f * 4e-7 * Math.PI)}\)`,
          r`\(Z_{\text{TE}}=\dfrac{${n(2 * Math.PI * p.f * 4e-7 * Math.PI)}}{${n(A.beta)}}=${n(A.Z)}\ \Omega\)`],
        therefore: r`\(Z_{\text{TE}}=${n(A.Z)}\ \Omega\).`,
      }),
    },
    {
      id: 'empty', title: 'And if the guide were empty?',
      do: p => r`Would ${nt(p.f / G, 3)} GHz propagate in the same guide filled with air?`,
      formula: [{ sheet: 'wg.fc', near: ['wg.beta', 'wg.band', 'wg.lg'] }, { sheet: 'wg.band', near: ['wg.fc', 'wg.modes', 'wg.vel'] }],
      fields: [Choice('empty', 'empty guide', ['yes, it propagates', 'no, it is below cutoff'], (p, A) => A.empty)],
      hints: [r`The cutoff line again with \(\varepsilon_r=1\). The single-mode line says where TE\(_{10}\) starts to propagate.`],
      working: (p, A) => W({
        given: r`\(a=${n(p.a)}\) m, air (\(\mu_r=\varepsilon_r=1\)), \(f=${nt(p.f / G, 3)}\) GHz`,
        need: r`whether TE\(_{10}\) propagates in the empty guide`,
        formulas: [r`\(f_{c,mn}=\dfrac{c}{2\sqrt{\mu_r\varepsilon_r}}\sqrt{\left(\dfrac{m}{a}\right)^2+\left(\dfrac{n}{b}\right)^2}\) (sheet §2)`,
          r`single-mode (TE\(_{10}\) only): \(f_{c,10}\lt f\lt\min(f_{c,20},f_{c,01})\) (sheet §2)`],
        work: [r`air, \(m=1\), \(n=0\): \(f_{c,10}=\dfrac{c}{2a}\)`,
          r`\(f_{c,10}=\dfrac{3\times10^8}{2(${n(p.a)})}=${n(A.fcEmpty)}\) GHz`,
          r`TE\(_{10}\) propagates only above \(f_{c,10}\): \(${n(A.fcEmpty)}\ \text{GHz}${A.empty ? '>' : r`\lt`}${nt(p.f / G, 3)}\ \text{GHz}\)`],
        therefore: A.empty ? r`no: empty, ${nt(p.f / G, 3)} GHz is below cutoff and does not propagate.` : r`yes: empty, ${nt(p.f / G, 3)} GHz is still above cutoff and propagates.`,
      }),
      draws: 'The operating frequency is on the chart.', pulse: ['chart'],
    },
  ],

  plots: [
    {
      id: 'chart', title: 'Mode chart: filled (solid) and empty (dashed)', h: 230, hover: 'xy',
      draw(cv, { p, A, v, done, fin }) {
        const er = fin ? v.er : p.er, fmax = 2.6 * A.fcEmpty * G;
        const modes = [['TE10', 1, 0], ['TE20', 2, 0], ['TE01', 0, 1]].map(([name, m, k]) => ({ name, fc: rf.fcMN(m, k, p.a, p.b, er), show: done('fc') }));
        const empty = done('fc') ? [['TE10', 1, 0], ['TE20', 2, 0], ['TE01', 0, 1]].map(([name, m, k]) => ({ name, fc: rf.fcMN(m, k, p.a, p.b) })) : [];
        return modeChart(cv, modes, { fmax, empty, ops: done('empty') || fin ? [{ f: p.f }] : [] });
      },
    },
  ],

  controls: [{ id: 'er', label: 'εr', min: 1, max: 10, step: 0.05, init: p => p.er }],
  readout: ({ p, v }) => {
    const fc = rf.C0 / (2 * p.a * Math.sqrt(v.er));
    if (p.f <= fc) return `εr = ${nt(v.er, 3)}: TE10 cutoff ${nt(fc / G, 4)} GHz, ${nt(p.f / G, 3)} GHz is cut off`;
    const t = rf.te10(p.f, p.a, v.er);
    return `εr = ${nt(v.er, 3)}: TE10 cutoff ${nt(fc / G, 4)} GHz\nβ = ${nt(t.beta, 4)} rad/m   λg = ${nt(t.lg * 100, 4)} cm   Z = ${nt(t.Z, 4)} Ω`;
  },
  controlsNote: 'Raise εr and the whole chart slides down: the same guide passes lower frequencies, and more modes switch on at a given frequency.',

  remember: [
    r`Filled guide: every cutoff divides by \(\sqrt{\varepsilon_r}\).`,
    r`\(\beta=\sqrt{\varepsilon_r(\omega/c)^2-(\pi/a)^2}\): \(\varepsilon_r\) multiplies the frequency term only.`,
    r`\(Z_{\text{TE}}=\omega\mu_0/\beta\) works in any filling; the \(\eta_0\) forms on the sheet assume air.`,
  ],
};
