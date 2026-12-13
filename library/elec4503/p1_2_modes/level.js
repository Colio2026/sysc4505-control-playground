// ELEC 4503 practice 1.2: modes in an X-band waveguide (WR-90). Cutoffs, the single-mode band, which modes propagate.
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 1 (same guide, one test frequency).
import { F, W, Choice, n, nt, pick, rf } from '../../../playground/kit.js';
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
const giv = p => r`air-filled (\(\mu_r=\varepsilon_r=1\)), \(c=3\times10^8\) m/s, \(a=${mm(p.a)}\) mm \(=${n(p.a)}\) m, \(b=${mm(p.b)}\) mm \(=${n(p.b)}\) m`;
// The sheet lines as printed, for the workings.
const FC = r`\(f_{c,mn}=\dfrac{c}{2\sqrt{\mu_r\varepsilon_r}}\sqrt{\left(\dfrac{m}{a}\right)^2+\left(\dfrac{n}{b}\right)^2}\) (sheet §2)`;
const BAND = r`single-mode (TE\(_{10}\) only): \(f_{c,10}\lt f\lt\min(f_{c,20},f_{c,01})\) (sheet §2)`;
const BETA = r`\(k_c=\sqrt{(m\pi/a)^2+(n\pi/b)^2},\quad \beta=\sqrt{\mu_r\varepsilon_r k_0^2-k_c^2}\) (sheet §2)`;
// From the sheet's beta line to "a mode travels when f > fc".
const travels = [r`\(\beta\) is real (the mode travels) when \(\mu_r\varepsilon_rk_0^2>k_c^2\); in air \(k_0>k_c\)`,
  r`\(k_0=\dfrac{2\pi f}{c}\), so \(\dfrac{2\pi f}{c}>k_c\ \Leftrightarrow\ f>\dfrac{ck_c}{2\pi}\)`,
  r`\(\dfrac{ck_c}{2\pi}=\dfrac{c}{2}\sqrt{\left(\dfrac{m}{a}\right)^2+\left(\dfrac{n}{b}\right)^2}=f_{c,mn}\)`,
  r`so a mode travels when \(f>f_{c,mn}\) and is cut off (decays) when \(f\lt f_{c,mn}\)`];
// One line per mode: its cutoff against the test frequency, and whether it travels.
const cmpLines = (A, f) => A.list.map(m => r`${m.name.slice(0, 2)}\(_{${m.name.slice(2)}}\): \(f_c=${n(m.fc / G)}\ \text{GHz}${m.fc < f ? r`\lt` : '>'}${nt(f / G, 3)}\ \text{GHz}\) \(\Rightarrow\) ${m.fc < f ? 'travels' : 'cut off'}`);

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
      formula: { sheet: 'wg.fc', near: ['wg.band', 'c.lambda', 'wg.beta'] },
      fields: [F('fc10', r`\(f_{c,10}\)`, (p, A) => A.fc10, { unit: 'GHz' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.fc10 - A.fc01) < 0.02 * A.fc01, say: r`That used \(b\). TE\(_{10}\) has its half-wavelength across the wide side \(a\).` }],
      hints: [r`Put \(m=1\), \(n=0\) and air (\(\mu_r=\varepsilon_r=1\)) into the cutoff line, with \(a\) in metres.`],
      working: (p, A) => W({
        given: giv(p),
        need: r`\(f_{c,10}\)`,
        formulas: FC,
        work: [r`TE\(_{10}\): \(m=1\), \(n=0\), \(\sqrt{\mu_r\varepsilon_r}=1\)`,
          r`\(f_{c,10}=\dfrac{c}{2}\sqrt{\left(\dfrac{1}{a}\right)^2+0}=\dfrac{c}{2a}\)`,
          r`\(f_{c,10}=\dfrac{3\times10^8}{2(${n(p.a)})}=${n(A.fc10)}\times10^9\) Hz`],
        therefore: r`\(f_{c,10}=${n(A.fc10)}\) GHz.`,
      }),
      draws: 'TE10 is on the mode chart.', pulse: ['chart'],
    },
    {
      id: 'fc2', title: '(a) TE20 and TE01',
      do: r`Find the cutoffs of TE\(_{20}\) and TE\(_{01}\).`,
      formula: { sheet: 'wg.fc', near: ['wg.beta', 'wg.band', 'c.lambda'] },
      fields: [F('fc20', r`\(f_{c,20}\)`, (p, A) => A.fc20, { unit: 'GHz' }), F('fc01', r`\(f_{c,01}\)`, (p, A) => A.fc01, { unit: 'GHz' })],
      hints: [r`Same cutoff line twice: \(m=2\), \(n=0\) for TE\(_{20}\); \(m=0\), \(n=1\) for TE\(_{01}\). A zero index drops its term.`],
      working: (p, A) => W({
        given: giv(p),
        need: r`\(f_{c,20}\) and \(f_{c,01}\)`,
        formulas: FC,
        work: [r`TE\(_{20}\): \(m=2\), \(n=0\): \(f_{c,20}=\dfrac{c}{2}\cdot\dfrac{2}{a}=\dfrac{c}{a}\)`,
          r`\(f_{c,20}=\dfrac{3\times10^8}{${n(p.a)}}=${n(A.fc20)}\times10^9\) Hz`,
          r`TE\(_{01}\): \(m=0\), \(n=1\): \(f_{c,01}=\dfrac{c}{2}\cdot\dfrac{1}{b}=\dfrac{c}{2b}\)`,
          r`\(f_{c,01}=\dfrac{3\times10^8}{2(${n(p.b)})}=${n(A.fc01)}\times10^9\) Hz`],
        therefore: r`\(f_{c,20}=${n(A.fc20)}\) GHz and \(f_{c,01}=${n(A.fc01)}\) GHz.`,
      }),
      draws: 'TE20 and TE01 join the chart.', pulse: ['chart'],
    },
    {
      id: 'fc11', title: '(a) TE11 and TM11',
      do: r`Find the TE\(_{11}\)/TM\(_{11}\) cutoff.`,
      formula: { sheet: 'wg.fc', near: ['wg.beta', 'wg.band', 'wg.modes'] },
      derivation: r`The cutoff wavenumber is \(k_c=\sqrt{(m\pi/a)^2+(n\pi/b)^2}\) and \(f_c=ck_c/(2\pi)\), which is the sheet's \(f_{c,mn}\) line in air. With \(n=0\) it is \(mc/(2a)\).`,
      fields: [F('fc11', r`\(f_{c,11}\)`, (p, A) => A.fc11, { unit: 'GHz' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.fc11 - (A.fc10 + A.fc01)) < 0.02 * (A.fc10 + A.fc01), say: 'The cutoffs do not add: they add in quadrature, under a square root.' }],
      hints: [r`Put \(m=n=1\) and air into the cutoff line: both terms stay under the square root.`],
      working: (p, A) => W({
        given: r`${giv(p)}; \(m=1\), \(n=1\)`,
        need: r`\(f_{c,11}\) (TE\(_{11}\) and TM\(_{11}\) share it)`,
        formulas: FC,
        work: [r`\(f_{c,11}=\dfrac{c}{2}\sqrt{\left(\dfrac{1}{a}\right)^2+\left(\dfrac{1}{b}\right)^2}\)`,
          r`\(\left(\dfrac{1}{${n(p.a)}}\right)^2=${n(1 / p.a ** 2)}\) m\(^{-2}\), \(\ \left(\dfrac{1}{${n(p.b)}}\right)^2=${n(1 / p.b ** 2)}\) m\(^{-2}\)`,
          r`sum \(=${n(1 / p.a ** 2 + 1 / p.b ** 2)}\) m\(^{-2}\), \(\sqrt{\ }=${n(Math.sqrt(1 / p.a ** 2 + 1 / p.b ** 2))}\) m\(^{-1}\)`,
          r`\(f_{c,11}=\dfrac{3\times10^8}{2}(${n(Math.sqrt(1 / p.a ** 2 + 1 / p.b ** 2))})=${n(A.fc11)}\times10^9\) Hz`],
        therefore: r`\(f_{c,11}=${n(A.fc11)}\) GHz.`,
      }),
      draws: 'TE11 and TM11 are on the chart.', pulse: ['chart'],
    },
    {
      id: 'more', title: '(a) The rest below the top frequency', when: p => !!p.fB,
      do: p => r`Which other modes start below ${nt(p.fmax / G, 3)} GHz? Find the TE\(_{30}\) and TE\(_{21}\)/TM\(_{21}\) cutoffs.`,
      formula: { sheet: 'wg.fc', near: ['wg.modes', 'wg.band', 'wg.beta'] },
      fields: [F('fc30', r`\(f_{c,30}\)`, (p, A) => A.fc30, { unit: 'GHz' }), F('fc21', r`\(f_{c,21}\)`, (p, A) => A.fc21, { unit: 'GHz' })],
      hints: [r`The cutoff line again: \(m=3\), \(n=0\) for TE\(_{30}\); \(m=2\), \(n=1\) for TE\(_{21}\) (TM\(_{21}\) shares it).`],
      working: (p, A) => W({
        given: r`${giv(p)}`,
        need: r`\(f_{c,30}\) and \(f_{c,21}\)`,
        formulas: FC,
        work: [r`TE\(_{30}\): \(m=3\), \(n=0\): \(f_{c,30}=\dfrac{c}{2}\cdot\dfrac{3}{a}=\dfrac{3c}{2a}\)`,
          r`\(f_{c,30}=\dfrac{3(3\times10^8)}{2(${n(p.a)})}=${n(A.fc30)}\times10^9\) Hz`,
          r`TE\(_{21}\): \(m=2\), \(n=1\): \(f_{c,21}=\dfrac{c}{2}\sqrt{\left(\dfrac{2}{a}\right)^2+\left(\dfrac{1}{b}\right)^2}\)`,
          r`\(\left(\dfrac{2}{${n(p.a)}}\right)^2=${n(4 / p.a ** 2)}\) m\(^{-2}\), \(\ \left(\dfrac{1}{${n(p.b)}}\right)^2=${n(1 / p.b ** 2)}\) m\(^{-2}\)`,
          r`\(\sqrt{${n(4 / p.a ** 2 + 1 / p.b ** 2)}}=${n(Math.sqrt(4 / p.a ** 2 + 1 / p.b ** 2))}\) m\(^{-1}\)`,
          r`\(f_{c,21}=\dfrac{3\times10^8}{2}(${n(Math.sqrt(4 / p.a ** 2 + 1 / p.b ** 2))})=${n(A.fc21)}\times10^9\) Hz`],
        therefore: r`\(f_{c,30}=${n(A.fc30)}\) GHz and \(f_{c,21}=${n(A.fc21)}\) GHz (TE\(_{21}\) and TM\(_{21}\)).`,
      }),
      draws: 'The chart is complete.', pulse: ['chart'],
    },
    {
      id: 'band', title: '(b) Single-mode band',
      do: r`Over what range does only TE\(_{10}\) propagate? Give both ends.`,
      formula: { sheet: 'wg.band', near: ['wg.fc', 'wg.vel', 'wg.modes'] },
      fields: [F('bandLo', 'from', (p, A) => A.bandLo, { unit: 'GHz' }), F('bandHi', 'to', (p, A) => A.bandHi, { unit: 'GHz' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.bandHi - A.fc01) < 0.02 * A.fc01 && A.fc01 > A.fc20, say: 'TE20 starts before TE01 here: the single-mode band ends at the second mode, whichever it is.' }],
      hints: [r`The single-mode line: the lower end is \(f_{c,10}\), the upper end the smaller of \(f_{c,20}\) and \(f_{c,01}\), all from (a).`],
      working: (p, A) => W({
        given: r`\(f_{c,10}=${n(A.fc10)}\), \(f_{c,20}=${n(A.fc20)}\), \(f_{c,01}=${n(A.fc01)}\) GHz`,
        need: r`the range where only TE\(_{10}\) travels`,
        formulas: BAND,
        work: [r`lower end: \(f_{c,10}=${n(A.bandLo)}\) GHz`,
          r`upper end: \(\min(f_{c,20},f_{c,01})=\min(${n(A.fc20)},\ ${n(A.fc01)})=${n(A.bandHi)}\) GHz (TE\(_{${A.fc20 < A.fc01 ? '20' : '01'}}\))`],
        therefore: r`only TE\(_{10}\) travels for \(${n(A.bandLo)}\ \text{GHz}\lt f\lt ${n(A.bandHi)}\ \text{GHz}\).`,
      }),
      draws: 'The single-mode band is shaded.', pulse: ['chart'],
    },
    {
      id: 'prop', title: '(c) Which modes propagate',
      do: p => r`Which modes travel at ${nt(p.fA / G, 3)} GHz${p.fB ? r` and at ${nt(p.fB / G, 3)} GHz` : ''}?`,
      formula: { sheet: 'wg.beta', near: ['wg.fc', 'wg.band', 'wg.vel'] },
      derivation: r`\(\beta\) is real (the mode travels) only when \(k_0\) is bigger than \(k_c\); below it the square root turns imaginary and the mode decays instead (that is the attenuator of Prob. 4).`,
      fields: [Choice('nA', p => `at ${nt(p.fA / G, 3)} GHz`, (p, A) => prefixes(A.list), (p, A) => A.nA - 1)],
      hints: [r`A mode travels when its \(\beta\) is real. Turn that into a condition on \(f\), then compare the frequency with each cutoff from (a), or draw a vertical line at it on the mode chart.`],
      working: (p, A) => W({
        given: r`\(f=${nt(p.fA / G, 3)}\) GHz and the cutoffs from (a)`,
        need: r`the modes that propagate at ${nt(p.fA / G, 3)} GHz`,
        formulas: BETA,
        work: [...travels, ...cmpLines(A, p.fA)],
        therefore: r`at ${nt(p.fA / G, 3)} GHz: ${prefixes(A.list)[A.nA - 1]} (${A.nA} mode${A.nA > 1 ? 's' : ''}).`,
      }),
      draws: 'The test frequency is drawn across the chart.', pulse: ['chart'],
    },
    {
      id: 'propB', title: '(c) And at the second frequency', when: p => !!p.fB,
      do: p => r`Same question at ${nt(p.fB / G, 3)} GHz.`,
      formula: [{ sheet: 'wg.beta', near: ['wg.fc', 'wg.band', 'wg.vel'] }, { sheet: 'wg.modes', near: ['wg.band', 'wg.fc', 'wg.zte'] }],
      fields: [Choice('nB', p => `at ${nt((p.fB || 0) / G, 3)} GHz`, (p, A) => prefixes(A.list), (p, A) => Math.max(0, A.nB - 1))],
      hints: ['Count the cutoffs below this frequency. Check which index pairs allow a TM mode as well as a TE mode: each counts.'],
      working: (p, A) => W({
        given: r`\(f=${nt((p.fB || 0) / G, 3)}\) GHz and the cutoffs from (a)`,
        need: r`the modes that propagate at ${nt((p.fB || 0) / G, 3)} GHz`,
        formulas: [BETA, r`TE\(_{mn}\): \(m,n\) not both zero; TM\(_{mn}\) requires \(m,n\ge1\) (sheet §2)`],
        work: [r`from \(\beta\) real: a mode travels when \(f>f_{c,mn}\) (as at the first frequency)`,
          r`every \(m,n\ge1\) pair is two modes, TE\(_{mn}\) and TM\(_{mn}\), with the same cutoff`,
          ...cmpLines(A, p.fB || 0)],
        therefore: r`at ${nt((p.fB || 0) / G, 3)} GHz: ${prefixes(A.list)[Math.max(0, A.nB - 1)]} (${A.nB} modes).`,
      }),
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
    r`On the sheet: \(f_{c,mn}=\frac{c}{2}\sqrt{(m/a)^2+(n/b)^2}\) in air, so TE\(_{n0}\): \(f_c=nc/(2a)\) and TE\(_{01}\): \(c/(2b)\).`,
    r`TM modes need \(m,n\ge1\); TE\(_{mn}\) and TM\(_{mn}\) share a cutoff.`,
    r`Single-mode band: from the first cutoff to the second (TE\(_{20}\) when \(a>2b\)).`,
    'A mode propagates when f is above its cutoff; list them by reading the chart at that frequency.',
  ],
};
