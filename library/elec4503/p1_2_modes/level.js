// ELEC 4503 practice 1.2: modes in an X-band waveguide (WR-90). Cutoffs, the single-mode band, which modes propagate.
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 1 (same guide, one test frequency).
import { F, Choice, n, nt, pick, rf } from '../../../playground/kit.js';
import { modeChart } from '../common.js';

const r = String.raw, G = 1e9;
const fc = (p, m, k) => rf.fcMN(m, k, p.a, p.b);
// Every mode (TE and TM listed separately) below the top of the chart, in order of cutoff.
function modeList(p, fmax) {
  const out = [];
  for (const md of rf.modesBelow(p.a, p.b, fmax)) {
    out.push({ name: `TE${md.m}${md.n}`, fc: md.fc });
    if (md.tm) out.push({ name: `TM${md.m}${md.n}`, fc: md.fc });
  }
  return out;
}
// "TE10", "TE10, TE20", ... : the possible answers to "which modes propagate", one per number of modes.
const prefixes = list => list.map((_, i) => list.slice(0, i + 1).map(m => m.name).join(', '));

function solve(p) {
  const list = modeList(p, p.fmax), count = f => list.filter(m => m.fc < f).length;
  return {
    list, fc10: fc(p, 1, 0) / G, fc20: fc(p, 2, 0) / G, fc01: fc(p, 0, 1) / G, fc11: fc(p, 1, 1) / G,
    fc30: fc(p, 3, 0) / G, fc21: fc(p, 2, 1) / G,
    bandLo: fc(p, 1, 0) / G, bandHi: Math.min(fc(p, 2, 0), fc(p, 0, 1)) / G,
    nA: count(p.fA), nB: p.fB ? count(p.fB) : 0,
  };
}
const mm = x => +(x * 1e3).toFixed(2);

export default {
  id: 'p1_2',
  title: 'Modes in an X-band waveguide',
  source: 'Practice §1 Prob 2 · daily numbers: Day 1',
  tagline: 'A waveguide passes a mode only above its cutoff. Find the cutoffs, and you know which modes travel at any frequency, and where the guide is single-mode.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { a: 22.86e-3, b: 10.16e-3, fmax: 20e9, fA: 15e9, fB: 17e9 },
    variants: { daily: { label: 'Daily numbers', p: { a: 22.86e-3, b: 10.16e-3, fmax: 17e9, fA: 15e9, fB: null } } },
    remix: rng => {
      const a = pick(rng, [15.8, 19.05, 22.86, 28.5, 34.85]) * 1e-3, b = a * pick(rng, [0.4, 0.44, 0.5]);
      const p = { a, b, fmax: 1.5 * fc({ a, b }, 2, 0), fA: 0, fB: 0 };
      const A = solve({ ...p, fA: 1, fB: 1 });
      const fs = A.list.map(m => m.fc);
      // Test frequencies strictly between two cutoffs, well clear of both (graph-paper friendly).
      const gaps = fs.slice(0, -1).map((x, i) => [x, fs[i + 1]]).filter(([x, y]) => y - x > 0.06 * x);
      if (gaps.length < 2) return null;
      const g1 = gaps[1 + Math.floor(rng() * (gaps.length - 1))], g2 = gaps[Math.floor(rng() * gaps.length)];
      p.fA = Math.round(((g1[0] + g1[1]) / 2) / 1e8) * 1e8; p.fB = Math.round(((g2[0] + g2[1]) / 2) / 1e8) * 1e8;
      if (p.fA === p.fB || p.fA <= fs[0] || p.fB <= fs[0]) return null;
      return fs.length >= 5 && fs.length <= 8 ? p : null;
    },
  },
  key: { fc10: 6.557, fc20: 13.115, fc01: 14.754, fc11: 16.145, fc30: 19.672, fc21: 19.740, bandLo: 6.557, bandHi: 13.115, nA: 3, nB: 5 },
  keys: { daily: { fc10: 6.562, fc20: 13.12, fc01: 14.76, fc11: 16.16, bandLo: 6.562, bandHi: 13.12, nA: 3 } },
  solve,

  problem: p => r`<p>An air-filled rectangular waveguide has \(a=${mm(p.a)}\) mm and \(b=${mm(p.b)}\) mm.</p>
    <p>Determine: <b>a)</b> the cutoff frequencies of ${p.fB ? r`all modes below ${nt(p.fmax / G, 3)} GHz` : r`TE\(_{10}\), TE\(_{20}\), TE\(_{01}\) and TE\(_{11}\)`},
    <b>b)</b> the frequency range of single-mode (TE\(_{10}\)) operation, and <b>c)</b> the modes that can propagate at ${nt(p.fA / G, 3)} GHz${p.fB ? r` and at ${nt(p.fB / G, 3)} GHz` : ''}.</p>`,

  intro: r`A waveguide is a high-pass device: each mode has a cutoff frequency and only travels above it.
    Below the first cutoff nothing gets through; above the second, two modes travel at once with different speeds and the signal smears.
    So the first question about any guide is its cutoffs: they tell you the band where it carries exactly one mode, which is the band it is used in.`,
  insights: {
    fc10: (p, A) => r`TE\(_{10}\) is the dominant mode: nothing propagates below ${nt(A.fc10, 4)} GHz. Its cutoff depends only on the wide side \(a\): half a wavelength has to fit across it.`,
    fc2: (p, A) => r`The next two candidates are TE\(_{20}\) (a full wavelength across \(a\)) at ${nt(A.fc20, 4)} GHz and TE\(_{01}\) (half a wavelength across \(b\)) at ${nt(A.fc01, 4)} GHz. Because \(a>2b\), TE\(_{20}\) comes first.`,
    fc11: (p, A) => r`TE\(_{11}\) and TM\(_{11}\) share a cutoff at ${nt(A.fc11, 4)} GHz: two different field patterns that start propagating together. TM needs both indices non-zero.`,
    more: (p, A) => r`TE\(_{30}\) (${nt(A.fc30, 4)} GHz) and TE\(_{21}\)/TM\(_{21}\) (${nt(A.fc21, 4)} GHz) complete the list below ${nt(p.fmax / G, 3)} GHz. Each new mode is one more path for the signal.`,
    band: (p, A) => r`Between ${nt(A.bandLo, 4)} and ${nt(A.bandHi, 4)} GHz only TE\(_{10}\) travels: this is the band WR-90 is sold for (X band, 8.2 to 12.4 GHz sits inside it with margin at both ends).`,
    prop: (p, A) => r`At ${nt(p.fA / G, 3)} GHz, ${A.nA} mode${A.nA > 1 ? 's' : ''} travel${A.nA > 1 ? '' : 's'}. ${A.nA > 1 ? 'Outside the single-mode band a guide is a poor channel: each mode travels at its own speed, so a pulse arrives smeared.' : 'Inside the single-mode band: a clean channel.'}`,
    propB: (p, A) => r`At ${nt((p.fB || 0) / G, 3)} GHz, ${A.nB} modes. The higher you go, the more modes switch on; that is why guides are used just above their first cutoff.`,
  },

  steps: [
    {
      id: 'fc10', title: '(a) The dominant mode, TE10',
      do: r`Find the cutoff of TE\(_{10}\). The rest of the problem is measured against it.`,
      formula: { sheet: 'wg.cutoffs', near: ['wg.fc', 'wg.band', 'c.lambda'] },
      fields: [F('fc10', r`\(f_{c,10}\)`, (p, A) => A.fc10, { unit: 'GHz' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.fc10 - A.fc01) < 0.02 * A.fc01, say: r`That used \(b\). TE\(_{10}\) has its half-wavelength across the wide side \(a\).` }],
      hints: [p => r`\(f_{c1}=c/(2a)=\dfrac{3\times10^8}{2\times${n(p.a)}}\) Hz.`],
      working: (p, A) => r`\[f_{c,10}=\frac{c}{2a}=\frac{3\times10^8}{2(${n(p.a)})}=${n(A.fc10)}\ \text{GHz}\]`,
      draws: 'TE10 is on the mode chart.', pulse: ['chart'],
    },
    {
      id: 'fc2', title: '(a) TE20 and TE01',
      do: r`Find the cutoffs of TE\(_{20}\) and TE\(_{01}\).`,
      formula: { sheet: 'wg.cutoffs', near: ['wg.fc', 'wg.beta', 'wg.band'] },
      fields: [F('fc20', r`\(f_{c,20}\)`, (p, A) => A.fc20, { unit: 'GHz' }), F('fc01', r`\(f_{c,01}\)`, (p, A) => A.fc01, { unit: 'GHz' })],
      hints: [r`TE\(_{20}\) is twice the TE\(_{10}\) cutoff. TE\(_{01}\) is the same formula with \(b\) instead of \(a\).`],
      working: (p, A) => r`\[f_{c,20}=\frac{c}{a}=${n(A.fc20)}\ \text{GHz},\qquad f_{c,01}=\frac{c}{2b}=\frac{3\times10^8}{2(${n(p.b)})}=${n(A.fc01)}\ \text{GHz}\]`,
      draws: 'TE20 and TE01 join the chart.', pulse: ['chart'],
    },
    {
      id: 'fc11', title: '(a) TE11 and TM11',
      do: r`Modes with both indices non-zero need the general cutoff formula. Find the TE\(_{11}\)/TM\(_{11}\) cutoff.`,
      formula: { name: 'Cutoff of the mn mode', tex: r`f_{c,mn}=\frac{c}{2}\sqrt{\left(\frac{[[m]]}{a}\right)^2+\left(\frac{[[n]]}{b}\right)^2}`, wrong: ['2m', 'n^2', r`\pi`] },
      derivation: r`The sheet gives \(f_{c,n}=nc/(2a)\) for TE\(_{n0}\) only. In general the cutoff wavenumber is \(k_c=\sqrt{(m\pi/a)^2+(n\pi/b)^2}\) and \(f_c=ck_c/(2\pi)\): put \(n=0\) and you get the sheet's line back.`,
      fields: [F('fc11', r`\(f_{c,11}\)`, (p, A) => A.fc11, { unit: 'GHz' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.fc11 - (A.fc10 + A.fc01)) < 0.02 * (A.fc10 + A.fc01), say: 'The cutoffs do not add: they add in quadrature, under a square root.' }],
      hints: [(p, A) => r`\(f_{c,11}=\sqrt{f_{c,10}^2+f_{c,01}^2}=\sqrt{${n(A.fc10)}^2+${n(A.fc01)}^2}\)`],
      working: (p, A) => r`\[f_{c,11}=\frac{c}{2}\sqrt{\frac{1}{a^2}+\frac{1}{b^2}}=\sqrt{f_{c,10}^2+f_{c,01}^2}=${n(A.fc11)}\ \text{GHz}\]`,
      draws: 'TE11 and TM11 are on the chart.', pulse: ['chart'],
    },
    {
      id: 'more', title: '(a) The rest below the top frequency', when: p => !!p.fB,
      do: p => r`Which other modes start below ${nt(p.fmax / G, 3)} GHz? Find the TE\(_{30}\) and TE\(_{21}\)/TM\(_{21}\) cutoffs.`,
      formula: { name: 'Cutoff of the mn mode', tex: r`f_{c,mn}=\frac{c}{2}\sqrt{\left(\frac{[[m]]}{a}\right)^2+\left(\frac{[[n]]}{b}\right)^2}`, wrong: ['2m', 'n^2', r`\pi`] },
      fields: [F('fc30', r`\(f_{c,30}\)`, (p, A) => A.fc30, { unit: 'GHz' }), F('fc21', r`\(f_{c,21}\)`, (p, A) => A.fc21, { unit: 'GHz' })],
      hints: [r`\(f_{c,30}=3f_{c,10}\). \(f_{c,21}=\sqrt{f_{c,20}^2+f_{c,01}^2}\).`],
      working: (p, A) => r`\[f_{c,30}=3f_{c,10}=${n(A.fc30)}\ \text{GHz},\qquad f_{c,21}=\sqrt{f_{c,20}^2+f_{c,01}^2}=${n(A.fc21)}\ \text{GHz}\]`,
      draws: 'The chart is complete.', pulse: ['chart'],
    },
    {
      id: 'band', title: '(b) Single-mode band',
      do: r`Over what range does only TE\(_{10}\) propagate? Give both ends.`,
      formula: { sheet: 'wg.band', near: ['wg.cutoffs', 'wg.fc', 'wg.vel'] },
      fields: [F('bandLo', 'from', (p, A) => A.bandLo, { unit: 'GHz' }), F('bandHi', 'to', (p, A) => A.bandHi, { unit: 'GHz' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.bandHi - A.fc01) < 0.02 * A.fc01 && A.fc01 > A.fc20, say: 'TE20 starts before TE01 here: the single-mode band ends at the second mode, whichever it is.' }],
      hints: ['From the first cutoff to the second one, whichever mode that is.'],
      working: (p, A) => r`\[${n(A.bandLo)}\ \text{GHz}\lt f\lt ${n(A.bandHi)}\ \text{GHz}\] The upper end is TE\(_{${A.fc20 < A.fc01 ? '20' : '01'}}\), the next mode to switch on.`,
      draws: 'The single-mode band is shaded.', pulse: ['chart'],
    },
    {
      id: 'prop', title: '(c) Which modes propagate',
      do: p => r`A mode propagates when the frequency is above its cutoff. Which modes travel at ${nt(p.fA / G, 3)} GHz${p.fB ? r` and at ${nt(p.fB / G, 3)} GHz` : ''}?`,
      formula: { sheet: 'wg.beta', near: ['wg.alpha', 'wg.cutoffs', 'wg.vel'] },
      derivation: r`\(\beta_z\) is real (the mode travels) only when \(\omega/c\) is bigger than the cutoff term; below it the square root turns imaginary and the mode decays instead (that is the attenuator of Prob. 4).`,
      fields: [Choice('nA', p => `at ${nt(p.fA / G, 3)} GHz`, (p, A) => prefixes(A.list), (p, A) => A.nA - 1)],
      hints: ['Draw a vertical line at the frequency on the mode chart: every bar it crosses is a propagating mode.'],
      working: (p, A) => r`At ${nt(p.fA / G, 3)} GHz every mode with a lower cutoff travels: ${prefixes(A.list)[A.nA - 1]}.`,
      draws: 'The test frequency is drawn across the chart.', pulse: ['chart'],
    },
    {
      id: 'propB', title: '(c) And at the second frequency', when: p => !!p.fB,
      do: p => r`Same question at ${nt(p.fB / G, 3)} GHz.`,
      formula: { sheet: 'wg.beta', near: ['wg.alpha', 'wg.cutoffs', 'wg.vel'] },
      fields: [Choice('nB', p => `at ${nt((p.fB || 0) / G, 3)} GHz`, (p, A) => prefixes(A.list), (p, A) => Math.max(0, A.nB - 1))],
      hints: ['Count the cutoffs below this frequency. TE and TM with the same indices count as two modes.'],
      working: (p, A) => r`At ${nt((p.fB || 0) / G, 3)} GHz: ${prefixes(A.list)[Math.max(0, A.nB - 1)]}.`,
      draws: 'The second frequency is drawn across the chart.', pulse: ['chart'],
    },
  ],

  plots: [
    {
      id: 'chart', title: 'Mode chart: each mode propagates to the right of its cutoff', h: 280, hover: 'xy',
      draw(cv, { p, A, v, done, fin }) {
        const shown = { TE10: done('fc10'), TE20: done('fc2'), TE01: done('fc2'), TE11: done('fc11'), TM11: done('fc11') };
        const modes = A.list.map(m => ({ ...m, show: shown[m.name] ?? done('more') }));
        const ops = [];
        if (done('prop')) ops.push({ f: p.fA });
        if (done('propB')) ops.push({ f: p.fB });
        if (fin) ops.push({ f: v.f * G, label: `${nt(v.f, 3)} GHz (slider)` });
        return modeChart(cv, modes, { fmax: p.fmax * 1.02, ops, band: done('band') ? [A.bandLo * G, A.bandHi * G] : null });
      },
    },
  ],

  controls: [{ id: 'f', label: 'frequency (GHz)', min: 0.5, max: p => +(p.fmax / G).toFixed(1), step: 0.05, init: p => +(p.fA / G).toFixed(2) }],
  readout: ({ A, v }) => {
    const on = A.list.filter(m => m.fc < v.f * G).map(m => m.name);
    return `${nt(v.f, 3)} GHz: ${on.length ? on.join(', ') : 'nothing propagates (below every cutoff)'}`;
  },
  controlsNote: 'Slide the frequency across the chart: below the first cutoff the guide passes nothing; in the shaded band it passes exactly one mode.',

  remember: [
    r`TE\(_{n0}\): \(f_c=nc/(2a)\); TE\(_{01}\): \(c/(2b)\) (on the sheet). General \(f_{c,mn}=\frac{c}{2}\sqrt{(m/a)^2+(n/b)^2}\) (not on the sheet).`,
    r`TM modes need \(m,n\ge1\); TE\(_{mn}\) and TM\(_{mn}\) share a cutoff.`,
    r`Single-mode band: from the first cutoff to the second (TE\(_{20}\) when \(a>2b\)).`,
    'A mode propagates when f is above its cutoff; list them by reading the chart at that frequency.',
  ],
};
