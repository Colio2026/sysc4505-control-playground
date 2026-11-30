// ELEC 4503 practice 1.1: waveguide design. Choose a and b so the operating frequency sits a margin above TE10 and the
// same margin below the next mode. Daily numbers: Finals Daily Problems, ELEC 4503 Day 2.
import { F, Choice, n, nt, pick, rf, frame, line, text, band, css, note } from '../../../playground/kit.js';
import { modeChart } from '../common.js';

const r = String.raw, G = 1e9, cm = x => x * 100;

function solve(p) {
  const fc10 = p.f / (1 + p.m), fnext = p.f / (1 - p.m), a = rf.C0 / (2 * fc10), fc20 = 2 * fc10;
  const te01next = fc20 > fnext, b = rf.C0 / (2 * fnext);
  return { fc10: fc10 / G, fnext: fnext / G, a: cm(a), b: cm(b), fc20: fc20 / G, next: te01next ? 1 : 0, fc11: Math.hypot(fc10, fnext) / G, aM: a, bM: b };
}
const pct = m => Math.round(m * 100);

export default {
  id: 'p1_1',
  title: 'Waveguide design',
  source: 'Practice §1 Prob 1 · daily numbers: Day 2',
  tagline: 'Turn the cutoff formula around: pick the operating margins first, and the guide dimensions follow.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { f: 12e9, m: 0.2 },
    variants: { daily: { label: 'Daily numbers', p: { f: 9e9, m: 0.15, extra: true } } },
    remix: rng => ({ f: pick(rng, [6, 8, 10, 12, 15, 18, 24]) * G, m: pick(rng, [0.1, 0.15, 0.2, 0.25]), extra: rng() < 0.5 }),
  },
  key: { fc10: 10, a: 1.499, fnext: 15, b: 0.9993, fc20: 20 },
  keys: { daily: { fc10: 7.826, a: 1.917, fnext: 10.59, b: 1.417, fc11: 13.17, fc20: 15.65 } },
  solve,

  problem: p => r`<p>An air-filled rectangular waveguide is to be built to operate at ${nt(p.f / G, 3)} GHz in the dominant mode.
    Specify \(a\) and \(b\) so that the operating frequency is ${pct(p.m)}% higher than the TE\(_{10}\) cutoff and ${pct(p.m)}% below the cutoff of the next higher mode.
    Which mode is the next higher mode?${p.extra ? r` Also find \(f_c\) for TE\(_{20}\) and TE\(_{11}\).` : ''}</p>`,

  intro: r`Problem 1.2 went from dimensions to cutoffs. Design goes the other way: you decide how much margin the operating frequency needs on each side
    (away from TE\(_{10}\)'s cutoff, where the guide is lossy and dispersive, and away from the next mode, which would make it multimode),
    and the dimensions follow. \(a\) sets the bottom of the band, \(b\) is chosen so the next mode does not spoil the top.`,
  insights: {
    fc10: (p, A) => r`TE\(_{10}\) must cut off at ${nt(A.fc10, 4)} GHz: the operating frequency then sits ${pct(p.m)}% above it, safely in the propagating region.`,
    a: (p, A) => r`\(a=${nt(A.a, 4)}\) cm fixes the bottom of the band. It also fixes TE\(_{20}\), at exactly twice the TE\(_{10}\) cutoff.`,
    fnext: (p, A) => r`Whatever mode comes next must not start below ${nt(A.fnext, 4)} GHz, so the guide stays single-mode at ${nt(p.f / G, 3)} GHz with ${pct(p.m)}% to spare.`,
    which: (p, A) => r`TE\(_{20}\) starts at ${nt(A.fc20, 4)} GHz, ${A.next ? 'above' : 'below'} the ${nt(A.fnext, 4)} GHz limit, so ${A.next ? r`the next mode is TE\(_{01}\), and \(b\) decides where it sits` : r`TE\(_{20}\) is the next mode and the margin cannot be met with this \(a\)`}.`,
    b: (p, A) => r`\(b=${nt(A.b, 4)}\) cm puts TE\(_{01}\) exactly at ${nt(A.fnext, 4)} GHz. A thinner guide would push TE\(_{01}\) higher (more margin) but carries less power before breakdown.`,
    others: (p, A) => r`TE\(_{11}\) at ${nt(A.fc11, 4)} GHz and TE\(_{20}\) at ${nt(A.fc20, 4)} GHz are both above the limit: the design really is single-mode at ${nt(p.f / G, 3)} GHz.`,
  },

  steps: [
    {
      id: 'fc10', title: 'TE10 cutoff from the lower margin', noFormula: true,
      do: p => r`The guide runs at \(f=${nt(p.f / G, 3)}\) GHz, and that must be ${pct(p.m)}% higher than the TE\(_{10}\) cutoff. Find the cutoff \(f_{c,10}\).`,
      fields: [F('fc10', r`\(f_{c,10}\)`, (p, A) => A.fc10, { unit: 'GHz' })],
      mistakes: [{ when: (v, p) => Math.abs(v.fc10 - p.f * (1 - p.m) / G) < 0.01 * p.f / G, say: (v, p) => r`\(f\) is ${pct(p.m)}% <i>above</i> the cutoff, so divide \(f\) by \(${n(1 + p.m)}\); do not multiply by \(${n(1 - p.m)}\).` }],
      hints: [
        p => r`"${pct(p.m)}% higher than the cutoff" means the operating frequency is the cutoff plus ${pct(p.m)}% of it: \(f=f_{c,10}+${n(p.m)}f_{c,10}=${n(1 + p.m)}\,f_{c,10}\).`,
        p => r`So \(${nt(p.f / G, 3)}\ \text{GHz}=${n(1 + p.m)}\,f_{c,10}\): divide the ${nt(p.f / G, 3)} GHz by \(${n(1 + p.m)}\).`,
      ],
      working: (p, A) => r`\[f_{c,10}=\frac{${nt(p.f / G, 3)}}{${n(1 + p.m)}}=${n(A.fc10)}\ \text{GHz}\]`,
      draws: 'The operating frequency and the TE10 limit are on the chart.', pulse: ['chart'],
    },
    {
      id: 'a', title: 'The width a',
      do: r`Choose \(a\) so that TE\(_{10}\) cuts off there. Give it in cm.`,
      formula: { sheet: 'wg.cutoffs', near: ['wg.fc', 'wg.band', 'c.lambda'] },
      fields: [F('a', r`\(a\)`, (p, A) => A.a, { unit: 'cm' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.a - A.a / 100) < 0.01 * A.a / 100, say: 'That is in metres. This box wants cm.' }],
      hints: [(p, A) => r`\(f_{c1}=c/(2a)\Rightarrow a=c/(2f_{c1})=\dfrac{3\times10^8}{2\times${n(A.fc10)}\times10^9}\)`],
      working: (p, A) => r`\[a=\frac{c}{2f_{c,10}}=\frac{3\times10^8}{2(${n(A.fc10)}\times10^9)}=${n(A.a)}\ \text{cm}\]`,
      draws: 'TE10 and TE20 are on the chart.', pulse: ['chart'],
    },
    {
      id: 'fnext', title: 'The limit for the next mode', noFormula: true,
      do: p => r`The same \(${nt(p.f / G, 3)}\) GHz must also be ${pct(p.m)}% below the cutoff of the next mode. Find that cutoff \(f_{c,\text{next}}\).`,
      fields: [F('fnext', r`\(f_{c,\text{next}}\)`, (p, A) => A.fnext, { unit: 'GHz' })],
      hints: [
        p => r`"${pct(p.m)}% below the cutoff" means \(f=f_{c,\text{next}}-${n(p.m)}f_{c,\text{next}}=${n(1 - p.m)}\,f_{c,\text{next}}\).`,
        p => r`So \(${nt(p.f / G, 3)}\ \text{GHz}=${n(1 - p.m)}\,f_{c,\text{next}}\): divide the ${nt(p.f / G, 3)} GHz by \(${n(1 - p.m)}\).`,
      ],
      working: (p, A) => r`\[f_{c,\text{next}}=\frac{${nt(p.f / G, 3)}}{${n(1 - p.m)}}=${n(A.fnext)}\ \text{GHz}\]`,
      draws: 'The upper limit is on the chart.', pulse: ['chart'],
    },
    {
      id: 'which', title: 'Which mode comes next?',
      do: r`TE\(_{20}\) is fixed by \(a\). Find its cutoff and decide which mode is the next one above TE\(_{10}\).`,
      formula: { sheet: 'wg.cutoffs', near: ['wg.fc', 'wg.band', 'wg.beta'] },
      fields: [F('fc20', r`\(f_{c,20}\)`, (p, A) => A.fc20, { unit: 'GHz' }), Choice('next', 'next mode', ['TE20', 'TE01'], (p, A) => A.next)],
      hints: [(p, A) => r`\(f_{c,20}=2f_{c,10}=${n(A.fc20)}\) GHz. Compare it with ${n(A.fnext)} GHz.`],
      working: (p, A) => r`\(f_{c,20}=c/a=${n(A.fc20)}\) GHz ${A.next ? '>' : '<'} ${n(A.fnext)} GHz, so the next mode is TE\(_{${A.next ? '01' : '20'}}\).`,
    },
    {
      id: 'b', title: 'The height b',
      do: r`Choose \(b\) so that TE\(_{01}\) cuts off at the upper limit. Give it in cm.`,
      formula: { sheet: 'wg.cutoffs', near: ['wg.fc', 'wg.band', 'c.lambda'] },
      fields: [F('b', r`\(b\)`, (p, A) => A.b, { unit: 'cm' })],
      hints: [(p, A) => r`\(f_{c01}=c/(2b)\Rightarrow b=c/(2f_{c01})\), with \(f_{c01}=${n(A.fnext)}\) GHz.`],
      working: (p, A) => r`\[b=\frac{c}{2f_{c,\text{next}}}=\frac{3\times10^8}{2(${n(A.fnext)}\times10^9)}=${n(A.b)}\ \text{cm}\]`,
      draws: 'TE01 is on the chart, right at the limit.', pulse: ['chart'],
    },
    {
      id: 'others', title: 'Check the higher modes', when: p => !!p.extra,
      do: r`Find the TE\(_{11}\) cutoff with your \(a\) and \(b\).`,
      formula: { name: 'Cutoff of the mn mode', tex: r`f_{c,mn}=\frac{c}{2}\sqrt{\left(\frac{[[m]]}{a}\right)^2+\left(\frac{[[n]]}{b}\right)^2}`, wrong: ['2m', 'n^2', r`\pi`] },
      fields: [F('fc11', r`\(f_{c,11}\)`, (p, A) => A.fc11, { unit: 'GHz' })],
      hints: [(p, A) => r`\(f_{c,11}=\sqrt{f_{c,10}^2+f_{c,01}^2}=\sqrt{${n(A.fc10)}^2+${n(A.fnext)}^2}\)`],
      working: (p, A) => r`\[f_{c,11}=\sqrt{${n(A.fc10)}^2+${n(A.fnext)}^2}=${n(A.fc11)}\ \text{GHz}\]`,
      draws: 'TE11 is on the chart.', pulse: ['chart'],
    },
  ],

  plots: [
    {
      id: 'chart', title: 'Mode chart of your design', h: 260, hover: 'xy',
      draw(cv, { p, A, v, done, fin }) {
        const aM = fin ? v.a / 1000 : A.aM, bM = fin ? v.b / 1000 : A.bM, fmax = 2.2 * A.fc10 * G;
        const list = done('a') ? rf.modesBelow(aM, bM, fmax).flatMap(m => (m.tm ? [{ name: `TE${m.m}${m.n}`, fc: m.fc }, { name: `TM${m.m}${m.n}`, fc: m.fc }] : [{ name: `TE${m.m}${m.n}`, fc: m.fc }])) : [];
        const show = m => (m.name === 'TE10' || m.name === 'TE20' || m.name === 'TE30' ? done('a') : done('b'));
        const ops = [{ f: p.f, label: `${nt(p.f / G, 3)} GHz` }];
        const f = modeChart(cv, list.length ? list.map(m => ({ ...m, show: show(m) })) : [{ name: '?', fc: 1, show: false }], { fmax, ops });
        if (done('fc10')) band(f, A.fc10, p.f / G, css('--warn'), { vertical: true, alpha: 0.12 });
        if (done('fnext')) band(f, p.f / G, A.fnext, css('--warn'), { vertical: true, alpha: 0.12 });
        if (done('fc10')) text(f, A.fc10, 0.6, `−${pct(p.m)}%`, css('--warn'), 4, 0);
        if (done('fnext')) text(f, A.fnext, 0.6, `+${pct(p.m)}%`, css('--warn'), -36, 0);
        return f;
      },
    },
  ],

  controls: [
    { id: 'a', label: 'a (mm)', min: 5, max: p => Math.round(rf.C0 / (2 * p.f / 1.6) * 1000 * 2), step: 0.1, init: (p, A) => +(A.a * 10).toFixed(2) },
    { id: 'b', label: 'b (mm)', min: 2, max: p => Math.round(rf.C0 / (2 * p.f / 1.6) * 1000 * 1.2), step: 0.1, init: (p, A) => +(A.b * 10).toFixed(2) },
  ],
  readout: ({ p, v }) => {
    const aM = v.a / 1000, bM = v.b / 1000, ms = rf.modesBelow(aM, bM, 4 * p.f), f1 = ms[0]?.fc, f2 = ms[1]?.fc;
    return `TE10 cutoff ${nt(f1 / G, 4)} GHz, next (${ms[1]?.name}) ${nt(f2 / G, 4)} GHz\nat ${nt(p.f / G, 3)} GHz: ${p.f > f1 && p.f < f2 ? `<span class="ok">single mode</span>, margins +${nt(100 * (p.f / f1 - 1), 3)}% / −${nt(100 * (1 - p.f / f2), 3)}%` : '<span class="bad">not single mode</span>'}`;
  },
  controlsNote: 'Shrink a and TE10 moves up toward the operating frequency; grow b and TE01 comes down to meet it. The design is the pair that leaves equal room on both sides.',

  remember: [
    r`"\(x\%\) above the cutoff": \(f=(1+x)f_c\). "\(x\%\) below": \(f=(1-x)f_c\).`,
    r`\(a=c/(2f_{c,10})\) sets the bottom of the band; TE\(_{20}\) is then fixed at \(2f_{c,10}\).`,
    r`If TE\(_{20}\) is above the upper limit, the next mode is TE\(_{01}\) and \(b=c/(2f_{c,\text{next}})\).`,
  ],
};
