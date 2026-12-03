// Drives the real app inside an iframe, the way a person would: type, click, drag. Run by pytest in headless Edge.
const frame = document.getElementById('app'), fails = [], passed = [];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const doc = () => frame.contentDocument;
const $ = sel => doc().querySelector(sel);
const $$ = sel => [...doc().querySelectorAll(sel)];

async function until(fn, what, ms = 8000) {
  for (let t = 0; t < ms; t += 50) { try { const v = fn(); if (v) return v; } catch { /* not ready */ } await sleep(50); }
  throw new Error(`timed out waiting for ${what}`);
}
async function open(hash) {
  frame.src = 'about:blank';
  await sleep(60);
  frame.src = `/playground/#${hash}`;
  await until(() => doc() && doc().querySelector('#app') && !doc().querySelector('#app').textContent.includes('Loading'), `page ${hash}`);
  await sleep(150);
  if (doc().body.textContent.includes('Something broke') || doc().body.textContent.includes('Could not start')) throw new Error(`the app reported an error on ${hash}`);
}
function type(input, text) {
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
const click = el => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
const curTitle = () => $('.step.cur h3').textContent;
async function test(name, fn) {
  try { await fn(); passed.push(name); } catch (e) { fails.push(`${name}: ${e.message}`); }
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };

// Pointer events on a plot's overlay, in data coordinates (s-plane re/im, or ω/dB on a Bode plot).
async function plotOf(id) {
  const card = await until(() => $(`[data-plot="${id}"]`), `plot ${id}`);
  const f = await until(() => card.querySelector('canvas.main').plotFrame, `the frame of plot ${id}`);
  const ov = card.querySelector('canvas.over');
  const at = (x, y) => { const r = ov.getBoundingClientRect(); return { clientX: r.left + f.X(x), clientY: r.top + f.Y(y), pointerId: 1, bubbles: true, buttons: 1 }; };
  const fire = (type, x, y) => ov.dispatchEvent(new PointerEvent(type, at(x, y)));
  return {
    card, f, ov,
    click: (x, y) => { fire('pointerdown', x, y); fire('pointerup', x, y); },
    drag: pts => { fire('pointerdown', ...pts[0]); pts.slice(1).forEach(p => fire('pointermove', ...p)); fire('pointerup', ...pts[pts.length - 1]); },
    hover: (x, y) => ov.dispatchEvent(new PointerEvent('pointermove', { ...at(x, y), buttons: 0 })),
    tool: name => { const b = card.querySelector(`.plotbar [data-tool="${name}"]`); if (b) click(b); },
  };
}
const check = async () => { click($('.step.cur [data-act="check"]')); await sleep(650); };
const feedback = () => ($('.step.cur .feedback') || {}).textContent || '';

async function main() {
  localStorage.setItem('sysc4505.progress.v1', JSON.stringify({ levels: {}, formulas: {}, settings: { unlockAll: true } }));

  await test('map shows both courses, every level, and the ELEC chapters', async () => {
    await open('/');
    const want = (await Promise.all(['set1', 'elec4503'].map(async id => (await (await fetch(`/library/${id}/set.json`)).json()).levels.length))).reduce((a, b) => a + b, 0);
    expect($$('.lvl').length === want, `found ${$$('.lvl').length} level cards, want ${want}`);
    expect($$('.course').length === 2, 'expected a block per course');
    expect(/WAVEGUIDES/i.test($$('.chapter-h').map(h => h.textContent).join(' ')), 'no chapter heading');
    expect(/PROBLEM 1\.2/.test($$('.lvl .day').map(d => d.textContent).join(' ')), 'ELEC cards should be labelled by problem number');
  });

  await test('ELEC: the formula sheet panel opens with every section', async () => {
    await open('/level/elec4503/p1_2?auto=0');
    click($('[data-act="sheet"]'));
    await until(() => $('.sheetpanel:not([hidden]) .sheet-line'), 'the sheet panel');
    expect($$('.sheet-sec').length === 7, `found ${$$('.sheet-sec').length} sections`);
    expect($$('.sheet-line.hl').length >= 1, 'Learn mode should mark the line the current step uses');
  });

  await test('ELEC Exam: pick the right line from the sheet to unlock the boxes', async () => {
    await open('/level/elec4503/p1_2?mode=exam&auto=0');
    await until(() => $$('.step.cur .sp-opt').length >= 3, 'the sheet picker');
    expect(!$('.step.cur .fields'), 'answer boxes are visible before the line is picked');
    const wrong = $$('.step.cur .sp-opt').find(b => b.dataset.id !== 'wg.cutoffs');
    click(wrong); await sleep(80);
    expect(/Not that one/.test($('.step.cur .sp-msg').textContent), 'a wrong line was not refused');
    click($$('.step.cur .sp-opt').find(b => b.dataset.id === 'wg.cutoffs'));
    await until(() => $('.step.cur .fields'), 'the answer boxes after the right line');
    expect(!$$('.sheet-line.hl').length, 'Exam mode must not mark lines on the sheet');
  });

  await test('ELEC: daily numbers switch the problem and its answers', async () => {
    await open('/level/elec4503/p1_2?auto=0');
    click($('[data-var="daily"]'));
    await until(() => /daily numbers/.test($('.problem h3').textContent), 'the daily problem');
    expect($('[data-var="daily"]').disabled, 'the daily button should show it is active');
    expect(!/17 GHz/.test($('.problem').textContent), 'the daily problem has one test frequency');
  });

  await test('ELEC 2.2: the Smith chart reads Γ, z, Z and VSWR; the load slides on its circle', async () => {
    await open('/level/elec4503/p2_2?auto=1');
    const sm = await plotOf('smith');
    sm.hover(3 / 7, 0);                                    // |Γ| = 0.4286 on the right: r = S = 2.5, Z = 187.5 Ω
    const out = sm.card.querySelector('.hoverout').textContent;
    expect(/Γ = 0\.42\d/.test(out) && /z = 2\.5/.test(out) && /Z = 18[78]/.test(out) && /VSWR = 2\.5/.test(out), `Smith hover said "${out}"`);
    sm.click(-0.3, 0.05);                                  // wrong side: projected onto the circle, refused with a reason
    type($('.step.cur input'), '187.5');
    await check();
    expect(/minimum side/.test(feedback()), `the left crossing got "${feedback()}"`);
    sm.click(0.3, 0.3);                                    // off the circle: projected onto |Γ| = 0.4286 at 45°
    const chip = $('.step.cur .pickfld').textContent;
    expect(/0\.30\d* \+ j0\.30/.test(chip), `the point was not projected onto the VSWR circle: "${chip}"`);
    sm.click(0.6, 0.02);
    await check();
    expect(/Voltage minimum at the load/.test(curTitle()), `still on "${curTitle()}" (${feedback()})`);
  });

  await test('ELEC 3.1: the polar pattern reads θ from the array axis', async () => {
    await open('/level/elec4503/p3_1?auto=2');
    const pat = await plotOf('pat');
    pat.hover(-0.5 * Math.sin(Math.PI / 3), 0.5 * Math.cos(Math.PI / 3));     // left half, 60° from +z, half radius
    const out = pat.card.querySelector('.hoverout').textContent;
    expect(/θ = 60\.0° from \+z \(left half\)/.test(out) && /= 0\.50* of the maximum/.test(out), `polar hover said "${out}"`);
  });

  await test('a finished step shows its question and can be redone, then the level carries on', async () => {
    await open('/level/elec4503/p2_2?auto=2');                       // steps 1 and 2 done, step 3 current
    const done = $$('.step.done');
    expect(done.length === 2 && done.every(d => d.querySelector('.done-q') && d.querySelector('.done-q').textContent.trim().length > 10), 'finished steps do not show their question');
    const third = curTitle();
    click(done[0].querySelector('[data-act="redo"]'));
    await sleep(300);
    expect(/Reflection magnitude/.test(curTitle()), `redo did not reopen step 1; current is "${curTitle()}"`);
    expect($$('.step.done').length === 1, 'step 2 should stay done during the redo');
    type($('.step.cur input'), '3/7');
    await check();
    expect(curTitle() === third, `after the redo the level should return to "${third}", not "${curTitle()}"`);
  });

  await test('wrong answer keeps the step locked and explains', async () => {
    await open('/level/set1/day05');
    await until(() => $('.step.cur input'), 'the first answer box');
    const title = curTitle();
    type($('.step.cur input'), '3');
    click($('.step.cur [data-act="check"]'));
    await sleep(100);
    expect(curTitle() === title, 'the step advanced on a wrong answer');
    expect($('.step.cur .fld.wrong'), 'the wrong box was not marked');
    expect(/order/.test($('.step.cur .feedback').textContent), `feedback was "${$('.step.cur .feedback').textContent}"`);
  });

  await test('empty boxes are caught', async () => {
    type($('.step.cur input'), '');
    click($('.step.cur [data-act="check"]'));
    await sleep(100);
    expect(/Fill every box/.test($('.step.cur .feedback').textContent), 'no "fill every box" message');
  });

  await test('hint button shows a hint', async () => {
    click($('.step.cur [data-act="hint"]'));
    await sleep(100);
    expect($$('.step.cur .hints div').length === 1, 'no hint appeared');
  });

  await test('right answer (Enter key) advances and the plot stays alive', async () => {
    const input = $('.step.cur input');
    type(input, '1');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await sleep(700);
    expect($$('.step.done').length === 1, 'the step was not marked done');
    expect(/Position constant/.test(curTitle()), `now on "${curTitle()}"`);
    type($('.step.cur input'), 'inf');
    click($('.step.cur [data-act="check"]'));
    await sleep(700);
    expect(/Velocity constant/.test(curTitle()), `inf was not accepted; on "${curTitle()}"`);
  });

  await test('Show me needs two clicks, fills the step and marks it', async () => {
    click($('.step.cur [data-act="show"]'));
    await sleep(100);
    expect(/Velocity constant/.test(curTitle()), 'one click already revealed');
    click($('.step.cur [data-act="show"]'));
    await sleep(700);
    expect($$('.step.done').length === 3, 'the step was not completed');
    expect(/shown/.test($$('.step.done')[2].textContent), 'the step is not marked as shown');
    expect($$('.step.done')[2].open, 'the working of a shown step should be open');
  });

  await test('exam mode: formula tiles gate the answer boxes', async () => {
    await open('/level/set1/day05?mode=exam');
    await until(() => $('.step.cur .tile'), 'the tile bank');
    expect(!$('.step.cur .fields'), 'answer boxes are visible before the formula is built');
    expect(/Hidden in Exam mode/.test($('.step.locked h3').textContent), 'later step titles are not hidden');
    // Step 1 has two blanks. Click tiles until the boxes appear; wrong tiles go back to the bank.
    for (let n = 0; n < 60 && !$('.step.cur .fields'); n++) {
      const free = $$('.step.cur .tile:not(.used)');
      click(free[n % free.length]);
      await sleep(520);
    }
    expect($('.step.cur .fields'), 'the answer boxes never unlocked');
    type($('.step.cur input'), '1');
    click($('.step.cur [data-act="check"]'));
    await sleep(700);
    expect($$('.step.done').length === 1, 'the exam step did not complete');
  });

  await test('ruler measures length and angle between snapped points', async () => {
    await open('/level/set1/day08?auto=all');
    const sp = await plotOf('sp');
    sp.tool('ruler');
    sp.drag([[0, 0], [-0.97, 1.75]]);       // near s1 = -1 + j1.732: should snap to it
    const out = sp.card.querySelector('.measureout').textContent;
    expect(/length 2\.000/.test(out) && /angle 120\.0°/.test(out), `ruler said "${out}"`);
  });

  await test('hover readout gives s, |s| and the angle from the origin', async () => {
    const sp = await plotOf('sp');
    sp.hover(-1, 1.732);
    const out = sp.card.querySelector('.hoverout').textContent;
    expect(/s = −1(\.00)? \+ j1\.73/.test(out) && /\|s\| = 2/.test(out) && /θ = 60\.0°/.test(out) && /ζ = 0\.500/.test(out), `hover said "${out}"`);
  });

  await test('Day 7: real-axis stretches are toggled on the plot', async () => {
    await open('/level/set1/day07?auto=1');
    const sp = await plotOf('sp');
    sp.click(-3, 0);                       // left of both poles: wrong
    await check();
    expect(/even count/.test(feedback()), `feedback was "${feedback()}"`);
    sp.click(-3, 0); sp.click(-1, 0);      // switch the wrong one off, the right one on
    await check();
    expect(/Centroid/.test(curTitle()), `still on "${curTitle()}"`);
  });

  await test('Day 7: breakaway clicked on the axis, K accepted at graph-paper precision', async () => {
    await open('/level/set1/day07?auto=5');
    const sp = await plotOf('sp');
    sp.click(-0.8, 0.6);                   // off the axis: snaps down onto it
    const chip = $('.step.cur .pickfld').textContent;
    expect(/−0\.8\b|−0\.80/.test(chip) && !/j/.test(chip), `the point did not snap onto the real axis: "${chip}"`);
    type($('.step.cur input'), '5.0');     // exact 5.223: 4% off, inside graph-paper precision
    await check();
    expect(/Angles to the complex pole/.test(curTitle()), `still on "${curTitle()}" (${feedback()})`);
    expect(/graph-paper/.test($$('.step.done')[5].textContent), 'the graph-paper acceptance is not shown');
  });

  await test('Day 7: departure arrow is dragged', async () => {
    await open('/level/set1/day07?auto=7');
    const sp = await plotOf('sp');
    sp.drag([[-2, 2], [-2.5, 1.5], [-3, 1]]);   // from the upper pole toward −135°
    await check();
    expect(/jω crossing/.test(curTitle()), `still on "${curTitle()}" (${feedback()})`);
  });

  await test('Day 7: freehand sketch is graded (missing branch named, full sketch passes)', async () => {
    const lvl = (await import('/library/set1/day07_root_locus_sketch/level.js')).default;
    const p = lvl.params.pdf, A = lvl.solve(p), fld = lvl.steps.find(s => s.id === 'sketch').fields[0];
    const branches = fld.ans(p, A), view = fld.view(p, A);
    const inView = q => q[0] > view.x[0] && q[0] < view.x[1] && q[1] > view.y[0] && q[1] < view.y[1];
    await open('/level/set1/day07?auto=9');
    const sp = await plotOf('sp');
    sp.hover(-1, 1);
    expect(/∠G = /.test(sp.card.querySelector('.hoverout').textContent), 'Learn mode should show the gauges during the sketch');
    const strokes = branches.map(b => b.filter(inView).filter((_, i) => i % 3 === 0)).filter(s => s.length > 2);
    sp.drag(strokes[0]);
    await check();
    expect(/Not drawn yet/.test(feedback()), `a one-branch sketch got "${feedback()}"`);
    strokes.slice(1).forEach(s => sp.drag(s));
    await check();
    await until(() => $('.finish'), 'the finish card');
  });

  await test('Day 7: Exam mode has no gauges', async () => {
    await open('/level/set1/day07?auto=9&mode=exam');
    const sp = await plotOf('sp');
    sp.hover(-1, 1);
    expect(!/∠G/.test(sp.card.querySelector('.hoverout').textContent), 'Exam mode showed the ∠G gauge');
  });

  await test('Day 8: the test point slides on the ζ line; feedback says which way to move it', async () => {
    await open('/level/set1/day08?auto=2');
    const sp = await plotOf('sp');
    sp.click(-0.5, 0.866);                  // |s| = 1 on the ζ = 0.5 line: too close in
    await check();
    expect(/less than 180°/.test(feedback()) && /away from the origin/.test(feedback()), `feedback was "${feedback()}"`);
    sp.click(-0.95, 1.80);                  // off the line: projected onto it, near s1 = -1 + j1.732
    const chip = $('.step.cur .pickfld').textContent;
    expect(/−1(\.0\d*)? \+ j1\.7/.test(chip), `the point was not projected onto the ζ line: "${chip}"`);
    await check();
    expect(/product of distances/.test(curTitle()), `still on "${curTitle()}" (${feedback()})`);
  });

  await test('Day 9 (zero given): the pole is placed with the protractor at s₁', async () => {
    await open('/level/set1/day09?auto=4');
    const sp = await plotOf('sp');
    sp.click(-5.6, 0.4);
    const out = sp.card.querySelector('.measureout').textContent;
    expect(/σ = −5\.6/.test(out) && /protractor: 3\d\.\d°/.test(out), `placing the pole said "${out}"`);
    await check();
    expect(/Kc from the magnitude/.test(curTitle()), `still on "${curTitle()}" (${feedback()})`);
  });

  await test('Day 9 (bisector method): drag the bisector, then place zero and pole', async () => {
    const lvl = (await import('/library/set1/day09_lead_compensator/level.js')).default;
    const { startRun } = await import('/playground/engine/run.js');
    let seed = 0, run;
    do { run = startRun(lvl, { seed: ++seed }); } while (run.p.method !== 'bisector' && seed < 50);
    const A = run.A, s1 = [A.s1re, A.s1im], g = A.bis * Math.PI / 180;
    await open(`/level/set1/day09?seed=${seed}&auto=3`);
    const sp = await plotOf('sp');
    expect(/Bisect/.test(curTitle()), `seed ${seed} is on "${curTitle()}"`);
    sp.drag([s1, [s1[0] + Math.cos(g), s1[1] + Math.sin(g)], [s1[0] + 2 * Math.cos(g), s1[1] + 2 * Math.sin(g)]]);
    await check();
    expect(/Zero and pole/.test(curTitle()), `still on "${curTitle()}" (${feedback()})`);
    click($('.step.cur [data-pick="bz"]')); sp.click(-A.pp, 0);       // zero and pole swapped on purpose
    click($('.step.cur [data-pick="bp"]')); sp.click(-A.z, 0);
    await check();
    expect(/swapped/.test(feedback()), `swapping them got "${feedback()}"`);
    click($('.step.cur [data-pick="bz"]')); sp.click(-A.z, 0);
    click($('.step.cur [data-pick="bp"]')); sp.click(-A.pp, 0);
    await check();
    expect(/Kc from the magnitude/.test(curTitle()), `still on "${curTitle()}" (${feedback()})`);
  });

  await test('Day 10: crossover and phase are read off the Bode plots', async () => {
    await open('/level/set1/day10?auto=2');
    const mag = await plotOf('mag');
    mag.hover(1.2, -3);
    expect(/ω = 1\.2\d* rad\/s · −?\d+\.\d+ dB/.test(mag.card.querySelector('.hoverout').textContent), `Bode hover said "${mag.card.querySelector('.hoverout').textContent}"`);
    mag.click(1.414, 2);                   // the straight-line crossing: a named near-miss
    await check();
    expect(/straight lines/.test(feedback()), `the straight-line crossing got "${feedback()}"`);
    mag.click(1.22, 2);                    // slides onto the 0 dB line
    await check();
    expect(/Phase margin/.test(curTitle()), `still on "${curTitle()}" (${feedback()})`);
    const ph = await plotOf('ph');
    ph.click(3, -157);                     // slides onto the vertical at ωgc
    type($('.step.cur input'), '22');      // exact 22.5: inside graph-paper precision
    await check();
    expect(/Phase crossover/.test(curTitle()), `still on "${curTitle()}" (${feedback()})`);
  });

  await test('Day 8: Learn gauges show ∠G before K is found, and K only after', async () => {
    await open('/level/set1/day08?auto=3');
    let sp = await plotOf('sp');
    sp.hover(-1, 1.732);
    let out = sp.card.querySelector('.hoverout').textContent;
    expect(/∠G = /.test(out) && !/K = /.test(out), `before measuring K the hover said "${out}"`);
    await open('/level/set1/day08?auto=4');
    sp = await plotOf('sp');
    sp.hover(-1, 1.732);
    out = sp.card.querySelector('.hoverout').textContent;
    expect(/K = 2[78]/.test(out), `after measuring K the hover said "${out}"`);
    await open('/level/set1/day08?auto=3&mode=exam');
    sp = await plotOf('sp');
    sp.hover(-1, 1.732);
    expect(!/∠G/.test(sp.card.querySelector('.hoverout').textContent), 'Exam mode showed a gauge');
  });

  await test('tile answers (DC motor) accept the right tiles', async () => {
    await open('/level/set1/day04');
    await until(() => $('.step.cur .tile'), 'the gear tiles');
    for (let n = 0; n < 40 && !/Armature/.test(curTitle()); n++) {
      const free = $$('.step.cur .tile:not(.used)');
      if (free.length) click(free[n % free.length]);
      await sleep(520);
    }
    expect(/Armature/.test(curTitle()), `still on "${curTitle()}"`);
    await until(() => /gears/.test($('[data-plot="model"]').textContent), 'the model panel to fill');
  });

  await test('finishing a level saves progress and unlocks the sliders', async () => {
    await open('/level/set1/day06?auto=all&mode=exam');
    await until(() => $('.finish'), 'the finish card');
    expect($$('.finish .stars b').length === 3, 'a clean exam run should show 3 stars');
    expect($$('#controls input[type=range]').length === 2, 'both K sliders should be unlocked');
    const saved = JSON.parse(frame.contentWindow.localStorage.getItem('sysc4505.progress.v1'));
    expect(saved.levels['set1/day06'] && saved.levels['set1/day06'].stars === 3, 'progress was not saved');
  });

  await test('formula deck and drill load', async () => {
    await open('/deck');
    await until(() => $$('.fcard').length > 40, 'the formula cards');
    // Every formula must fit inside a step card (about 400 px of room), or its blanks would be off-screen in Exam mode.
    await until(() => $$('.fcard .body mjx-container svg').length >= $$('.fcard').length, 'MathJax to typeset the deck', 20000);
    const wide = $$('.fcard').map(c => [c.querySelector('h3').textContent, Math.round(c.querySelector('.body svg').getBoundingClientRect().width)]).filter(([, w]) => w > 385);
    expect(!wide.length, `formulas too wide for a step card: ${wide.map(([name, w]) => `${name} (${w}px)`).join('; ')}`);
    await open('/drill');
    // A drill card is either tiles to rebuild (a formula to know) or a sheet question (a formula on the allowed sheet).
    await until(() => $('#drill .tile') || $('#drill .sp-opt'), 'a drill formula');
  });

  await test('every level renders finished without an error', async () => {
    for (let d = 1; d <= 10; d++) {
      const id = `day${String(d).padStart(2, '0')}`;
      await open(`/level/set1/${id}?auto=all`);
      await until(() => $('.finish'), `${id} finish card`);
      expect($$('.step.done').length >= 5, `${id}: too few steps`);
      expect(!/undefined|NaN/.test($('#left').textContent), `${id}: broken text on the page`);
    }
    const elec = await (await fetch('/library/elec4503/set.json')).json();
    for (const { id } of elec.levels) {
      for (const q of ['auto=all', 'auto=all&variant=daily']) {
        await open(`/level/elec4503/${id}?${q}`);
        if (q.includes('daily') && !$('[data-var="daily"]')) continue;          // no daily numbers for this level
        await until(() => $('.finish'), `${id} (${q}) finish card`);
        expect(!/undefined|NaN/.test($('#left').textContent), `${id} (${q}): broken text on the page`);
      }
    }
  });
}

main().catch(e => fails.push(`crashed: ${e.message}`)).then(() => {
  document.getElementById('result').textContent = JSON.stringify({ ok: fails.length === 0, passed, failures: fails }, null, 1);
  document.title = fails.length ? 'FAIL' : 'PASS';
});
