// ELEC 4503 practice 1.4: waveguide attenuator. A narrowed section is below cutoff; the wave decays through it.
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 4.
import { F, W, Choice, n, nt, pick, rf, frame, line, text, band, css, note } from '../../../playground/kit.js';
import { zWave } from '../common.js';

const r = String.raw, G = 1e9, cm = x => +(x * 100).toFixed(3);

function solve(p) {
  const fcW = rf.C0 / (2 * p.a), fcN = rf.C0 / (2 * p.an), alpha = rf.alphaBelow(p.f, p.an);
  const dBcm = (alpha * rf.NP_DB) / 100, len = (p.att / (rf.NP_DB * alpha)) * 100;
  return { fcW: fcW / G, fcN: fcN / G, wideProp: p.f > fcW ? 0 : 1, narrowCut: p.f < fcN ? 0 : 1, alpha, dBcm, len, k: 2 * Math.PI * p.f / rf.C0, kc: Math.PI / p.an };
}

export default {
  id: 'p1_4',
  title: 'Waveguide attenuator',
  source: 'Practice §1 Prob 4 · daily numbers: Day 4',
  tagline: 'Below cutoff a mode does not travel, it decays. A short narrow section therefore makes a precise attenuator, with no resistive material at all.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { a: 2.286e-2, an: 1.143e-2, f: 10e9, att: 80 },
    variants: { daily: { label: 'Daily numbers', p: { a: 2.0e-2, an: 1.0e-2, f: 12e9, att: 60 } } },
    remix: rng => {
      const a = pick(rng, [1.6, 1.9, 2.0, 2.286, 2.5, 3.0]) * 1e-2, an = a * pick(rng, [0.4, 0.5, 0.6]);
      const fcW = rf.C0 / (2 * a), fcN = rf.C0 / (2 * an);
      const f = Math.round((fcW + (fcN - fcW) * pick(rng, [0.3, 0.4, 0.5, 0.6])) / 1e8) * 1e8;
      return f > 1.1 * fcW && f < 0.92 * fcN ? { a, an, f, att: pick(rng, [40, 50, 60, 80, 100]) } : null;
    },
  },
  key: { alpha: 177.8, dBcm: 15.45, len: 5.18 },
  keys: { daily: { fcW: 7.5, fcN: 15, alpha: 188.5, dBcm: 16.37, len: 3.665 } },
  solve,

  problem: p => r`<p>An attenuator is made from a section of waveguide operating below cutoff: an air-filled guide of width \(a=${cm(p.a)}\) cm carries ${nt(p.f / G, 3)} GHz,
    and a section of length \(\ell\) narrows to ${cm(p.an)} cm. Ignore reflections at the steps.</p>
    <p>Show that ${nt(p.f / G, 3)} GHz propagates in the wide guide but is cut off in the narrow section; find the attenuation constant of the narrow section (Np/m and dB/cm);
    find \(\ell\) for ${p.att} dB of attenuation.</p>`,

  intro: r`Above cutoff, \(\beta\) is real and the wave travels. Below cutoff the same square root turns imaginary: \(\beta\to-j\alpha\), and the field just decays as \(e^{-\alpha z}\), with no ripple and no power carried.
    That makes a near-perfect attenuator: the decay rate depends only on the section's width and the frequency, so its length sets the attenuation exactly.`,
  insights: {
    cut: (p, A) => r`The wide guide cuts off at ${nt(A.fcW, 4)} GHz (so ${nt(p.f / G, 3)} GHz travels), the narrow one at ${nt(A.fcN, 4)} GHz (so it does not). Halving the width doubles the cutoff.`,
    alpha: (p, A) => r`\(\alpha=${nt(A.alpha, 4)}\) Np/m: the field falls by \(e\) every ${nt(100 / A.alpha, 3)} cm. The further below cutoff, the faster the decay; right at cutoff \(\alpha\to0\).`,
    db: (p, A) => r`${nt(A.dBcm, 4)} dB per cm. That is enormous next to a real (lossy) guide's fraction of a dB per metre: evanescent decay is not loss, the power is reflected, not burned.`,
    len: (p, A) => r`\(\ell=${nt(A.len, 4)}\) cm gives exactly ${p.att} dB. A sliding piston of this kind is a laboratory standard: the attenuation is linear in length, in dB.`,
  },

  steps: [
    {
      id: 'cut', title: 'Propagates in one, cut off in the other',
      do: r`Find the TE\(_{10}\) cutoff of the wide guide and of the narrow section, and say what happens to the wave in each.`,
      formula: [{ sheet: 'wg.fc', near: ['wg.beta', 'wg.band', 'c.lambda'] }, { sheet: 'wg.beta', near: ['wg.fc', 'wg.vel', 'wg.band'] }],
      fields: [
        F('fcW', 'wide guide', (p, A) => A.fcW, { unit: 'GHz' }), F('fcN', 'narrow section', (p, A) => A.fcN, { unit: 'GHz' }),
        Choice('wideProp', 'wide guide', ['propagates', 'cut off'], (p, A) => A.wideProp),
        Choice('narrowCut', 'narrow section', ['cut off', 'propagates'], (p, A) => A.narrowCut),
      ],
      hints: [r`Cutoff line with \(m=1\), \(n=0\), once for each width. Then: is \(\beta\) real (\(k_0>k_c\), i.e. \(f>f_c\)) or imaginary?`],
      working: (p, A) => W({
        given: r`air-filled (\(\mu_r=\varepsilon_r=1\)), \(f=${nt(p.f / G, 3)}\) GHz, wide \(a=${n(p.a)}\) m, narrow \(a=${n(p.an)}\) m`,
        need: r`both TE\(_{10}\) cutoffs, and whether the wave travels in each`,
        formulas: [r`\(f_{c,mn}=\dfrac{c}{2\sqrt{\mu_r\varepsilon_r}}\sqrt{\left(\dfrac{m}{a}\right)^2+\left(\dfrac{n}{b}\right)^2}\) (sheet §2)`,
          r`\(k_c=\sqrt{(m\pi/a)^2+(n\pi/b)^2},\quad \beta=\sqrt{\mu_r\varepsilon_r k_0^2-k_c^2}\) (sheet §2)`],
        work: [r`TE\(_{10}\) in air: \(m=1\), \(n=0\): \(f_{c,10}=\dfrac{c}{2}\cdot\dfrac{1}{a}=\dfrac{c}{2a}\)`,
          r`wide: \(f_c=\dfrac{3\times10^8}{2(${n(p.a)})}=${n(A.fcW)}\ \text{GHz}${A.wideProp ? '>' : r`\lt`}${nt(p.f / G, 3)}\ \text{GHz}\)`,
          r`narrow: \(f_c=\dfrac{3\times10^8}{2(${n(p.an)})}=${n(A.fcN)}\ \text{GHz}${A.narrowCut ? r`\lt` : '>'}${nt(p.f / G, 3)}\ \text{GHz}\)`,
          r`\(\beta\) real \(\Leftrightarrow k_0>k_c \Leftrightarrow \dfrac{2\pi f}{c}>\dfrac{\pi}{a}\Leftrightarrow f>\dfrac{c}{2a}=f_c\)`,
          r`so the wave travels where \(f>f_c\); where \(f\lt f_c\), \(\beta\) is imaginary and the field decays`],
        therefore: r`the wave ${A.wideProp ? 'is cut off' : 'propagates'} in the wide guide and ${A.narrowCut ? 'propagates' : 'is cut off'} in the narrow section.`,
      }),
      draws: 'The guide is drawn with its cut-off section shaded.', pulse: ['field'],
    },
    {
      id: 'alpha', title: 'Attenuation constant',
      do: r`In the narrow section, find \(\alpha\) in Np/m (TE\(_{10}\), \(n=1\), and use the <i>narrow</i> width).`,
      formula: [{ sheet: 'wg.beta', near: ['wg.fc', 'wg.vel', 'wg.zte'] }, { sheet: 'c.lambda', near: ['c.consts', 'wg.vel', 'c.eta'] }],
      derivation: r`Below cutoff \(k_c>k_0\), so the sheet's \(\beta=\sqrt{k_0^2-k_c^2}\) is imaginary: \(\beta=-j\alpha\) with \(\alpha=\sqrt{k_c^2-k_0^2}=\sqrt{(\pi/a)^2-(\omega/c)^2}\). The field goes as \(e^{-\alpha z}\).`,
      fields: [F('alpha', r`\(\alpha\)`, (p, A) => A.alpha, { unit: 'Np/m' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.alpha - Math.sqrt(Math.abs((Math.PI / p.a) ** 2 - A.k ** 2))) < 0.02 * v.alpha, say: 'That used the wide guide. The decay happens in the narrow section: use its width.' }],
      hints: [r`\(k_c\) from the sheet with \(m=1\), \(n=0\) and the narrow width; \(k_0=\omega/c\). Below cutoff \(k_0^2-k_c^2\) is negative: \(\beta=-j\alpha\).`],
      working: (p, A) => W({
        given: r`\(f=${nt(p.f / G, 3)}\) GHz, air, narrow width \(a=${n(p.an)}\) m, TE\(_{10}\) (\(m=1\), \(n=0\))`,
        need: r`\(\alpha\) in Np/m`,
        formulas: [r`\(k_c=\sqrt{(m\pi/a)^2+(n\pi/b)^2},\quad \beta=\sqrt{\mu_r\varepsilon_r k_0^2-k_c^2}\) (sheet §2)`, r`\(\omega=2\pi f,\quad k_0=\omega/c\) (sheet §1)`],
        work: [r`identity \(\sqrt{-x}=\pm j\sqrt{x}\) for \(x>0\); the root that decays along \(+z\) is \(-j\)`,
          r`below cutoff \(k_c>k_0\): \(\beta=\sqrt{k_0^2-k_c^2}=\sqrt{-(k_c^2-k_0^2)}=-j\alpha\)`,
          r`so \(\alpha=\sqrt{k_c^2-k_0^2}\) and the field goes as \(e^{-j\beta z}=e^{-j(-j\alpha)z}=e^{-\alpha z}\)`,
          r`\(k_c=\dfrac{\pi}{a}=\dfrac{\pi}{${n(p.an)}}=${n(A.kc)}\) rad/m`,
          r`\(k_0=\dfrac{2\pi f}{c}=\dfrac{2\pi(${nt(p.f / G, 3)}\times10^9)}{3\times10^8}=${n(A.k)}\) rad/m`,
          r`\(\alpha=\sqrt{${n(A.kc)}^2-${n(A.k)}^2}\)`,
          r`\(=\sqrt{${n(A.kc ** 2)}-${n(A.k ** 2)}}=${n(A.alpha)}\) Np/m`],
        therefore: r`\(\alpha=${n(A.alpha)}\) Np/m.`,
      }),
      draws: 'The field decays through the section.', pulse: ['field'],
    },
    {
      id: 'db', title: 'In dB per cm',
      do: r`Convert \(\alpha\) to dB/cm.`,
      formula: { sheet: 'c.db', near: ['c.dbm', 'tl.loss', 'c.s11'] },
      derivation: r`Over 1 m the field drops by \(e^{-\alpha}\), so in dB: \(20\log_{10}e^{\alpha}=\alpha\,(20\log_{10}e)=8.686\,\alpha\). That is where "1 Np = 8.686 dB" comes from.`,
      fields: [F('dBcm', 'attenuation', (p, A) => A.dBcm, { unit: 'dB/cm' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.dBcm - A.alpha * rf.NP_DB) < 0.02 * A.alpha * rf.NP_DB, say: 'That is dB per metre. Divide by 100 for dB per cm.' }],
      hints: [r`The field falls as \(e^{-\alpha z}\): put \(|V_2/V_1|=e^{-\alpha}\) (per metre) into \(20\log_{10}\). Then 1 m = 100 cm.`],
      working: (p, A) => W({
        given: r`\(\alpha=${n(A.alpha)}\) Np/m; the field goes as \(e^{-\alpha z}\)`,
        need: r`the attenuation in dB/cm`,
        formulas: r`\(\text{dB}=20\log_{10}|V_2/V_1|=10\log_{10}(P_2/P_1)\) (sheet §1)`,
        work: [r`over \(z=1\) m: \(|V_2/V_1|=e^{-\alpha}\); a field (voltage) ratio, so \(20\log_{10}\)`,
          r`log rule \(\log_{10}e^{x}=x\log_{10}e\), and \(20\log_{10}e=20(0.4343)=8.686\)`,
          r`\(\text{dB}=20\log_{10}e^{-\alpha}=-\alpha(20\log_{10}e)=-8.686\,\alpha\)`,
          r`so the loss is \(8.686\,\alpha=8.686(${n(A.alpha)})=${n(A.alpha * rf.NP_DB)}\) dB/m`,
          r`\(1\ \text{m}=100\ \text{cm}\): \(\dfrac{${n(A.alpha * rf.NP_DB)}}{100}=${n(A.dBcm)}\) dB/cm`],
        therefore: r`the section attenuates \(${n(A.dBcm)}\) dB/cm.`,
      }),
      draws: 'The dB scale is drawn along the guide.', pulse: ['db'],
    },
    {
      id: 'len', title: 'Length for the attenuation',
      do: p => r`How long must the section be for ${p.att} dB?`,
      formula: { sheet: 'c.db', near: ['tl.loss', 'c.dbm', 'friis.lfs'] },
      fields: [F('len', r`\(\ell\)`, (p, A) => A.len, { unit: 'cm' })],
      hints: [p => r`Over the length \(\ell\), \(|V_2/V_1|=e^{-\alpha\ell}\). Set its \(20\log_{10}\) loss equal to ${p.att} dB and solve for \(\ell\).`],
      working: (p, A) => W({
        given: r`\(\alpha=${n(A.alpha)}\) Np/m, wanted attenuation ${p.att} dB`,
        need: r`\(\ell\)`,
        formulas: r`\(\text{dB}=20\log_{10}|V_2/V_1|=10\log_{10}(P_2/P_1)\) (sheet §1)`,
        work: [r`over \(\ell\): \(|V_2/V_1|=e^{-\alpha\ell}\) (a field ratio, so \(20\log_{10}\))`,
          r`log rule \(\log_{10}e^{x}=x\log_{10}e\), with \(20\log_{10}e=8.686\)`,
          r`loss \(=-20\log_{10}e^{-\alpha\ell}=\alpha\ell(20\log_{10}e)=8.686\,\alpha\ell\) dB`,
          r`\(8.686\,\alpha\ell=${p.att}\ \Rightarrow\ \ell=\dfrac{${p.att}}{8.686\,\alpha}\)`,
          r`\(\ell=\dfrac{${p.att}}{8.686(${n(A.alpha)})}=\dfrac{${p.att}}{${n(A.alpha * rf.NP_DB)}}=${n(A.len / 100)}\) m`,
          r`\(=${n(A.len / 100)}\times100\) cm \(=${n(A.len)}\) cm`],
        therefore: r`\(\ell=${n(A.len)}\) cm.`,
      }),
      draws: 'The section is drawn at your length.', pulse: ['db', 'field'],
    },
  ],

  plots: [
    {
      id: 'field', title: 'The field through the attenuator', h: 200, hover: 'xy',
      legend: [['--a', 'field'], ['--warn', 'cut-off section']],
      draw(cv, { p, A, v, done, fin }) {
        if (!done('cut')) { const f = frame(cv, [0, 10], [-1.25, 1.25], { xl: 'z (cm)', yticks: [-1, 0, 1] }); note(f, 'Find the cutoffs to draw the guide.'); return f; }
        const L = done('len') ? (fin ? v.len : A.len) : 2.5, bW = Math.sqrt(A.k ** 2 - (Math.PI / p.a) ** 2) / 100, al = done('alpha') ? A.alpha / 100 : 0;
        const z1 = 3, z2 = z1 + L, zmax = z2 + 3;
        const f = zWave(cv, [
          { z0: 0, z1, kind: 'wave', beta: bW },
          { z0: z1, z1: z2, kind: 'decay', alpha: al, shade: true, col: css('--warn') },
          { z0: z2, z1: zmax, kind: 'wave', beta: bW },
        ], zmax, { xl: 'z (cm)' });
        text(f, z1, 1.1, done('alpha') ? `e^(−αz), α = ${nt(A.alpha, 4)} Np/m` : 'cut off', css('--warn'), 4, 0);
        return f;
      },
    },
    {
      id: 'db', title: 'Power level along the guide (dB)', h: 200, hover: 'xy',
      draw(cv, { p, A, v, done, fin }) {
        const L = fin ? v.len : A.len, att = (L / 100) * rf.NP_DB * A.alpha, top = Math.max(p.att, att) * 1.15;
        const f = frame(cv, [0, L + 6], [-top, 5], { xl: 'z (cm)', yl: 'dB' });
        if (!done('db')) { note(f, 'Convert α to dB/cm to draw this.'); return f; }
        const z1 = 3, z2 = z1 + (done('len') ? L : top / A.dBcm);
        band(f, z1, z2, css('--warn'), { vertical: true, alpha: 0.1 });
        line(f, [0, z1, z2, z2 + 3], [0, 0, -(z2 - z1) * A.dBcm, -(z2 - z1) * A.dBcm], css('--a'), 2.5);
        line(f, [0, L + 6], [-p.att, -p.att], css('--b'), 1, [4, 4]);
        text(f, 0, -p.att, `target −${p.att} dB`, css('--b'), 6, -6);
        if (done('len')) text(f, z2, -(z2 - z1) * A.dBcm, `ℓ = ${nt(z2 - z1, 4)} cm`, css('--a'), 6, 14);
        return f;
      },
    },
  ],

  controls: [{ id: 'len', label: 'section length (cm)', min: 0.5, max: (p, A) => +(2 * A.len).toFixed(1), step: 0.05, init: (p, A) => +A.len.toFixed(2) }],
  readout: ({ A, v }) => `ℓ = ${nt(v.len, 4)} cm → ${nt(v.len * A.dBcm, 4)} dB (field × ${(Math.exp(-A.alpha * v.len / 100)).toExponential(2)})`,
  controlsNote: 'Attenuation in dB is linear in length: double the section, double the dB. The field itself falls exponentially.',

  remember: [
    r`Below cutoff: \(\alpha=\sqrt{(\pi/a)^2-(\omega/c)^2}\) Np/m, with \(a\) the narrow width.`,
    r`dB \(=8.686\,\alpha\ell\); divide dB/m by 100 for dB/cm.`,
    'An evanescent section reflects power; it does not absorb it.',
  ],
};
