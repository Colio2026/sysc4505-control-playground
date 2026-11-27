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

async function main() {
  localStorage.setItem('sysc4505.progress.v1', JSON.stringify({ levels: {}, formulas: {}, settings: { unlockAll: true } }));

  await test('map lists ten levels', async () => {
    await open('/');
    expect($$('.lvl').length === 10, `found ${$$('.lvl').length} level cards`);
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
    await open('/level/set1/day08?auto=2');
    const ov = await until(() => $('canvas.measure'), 'the measuring overlay');
    const f = await until(() => $('canvas.main').plotFrame, 'the plot frame');
    const r = ov.getBoundingClientRect();
    const at = (x, y) => ({ clientX: r.left + f.X(x), clientY: r.top + f.Y(y), pointerId: 1, bubbles: true });
    ov.dispatchEvent(new PointerEvent('pointerdown', at(0, 0)));
    ov.dispatchEvent(new PointerEvent('pointermove', at(-0.97, 1.75)));       // near s1 = -1 + j1.732: should snap
    ov.dispatchEvent(new PointerEvent('pointerup', at(-0.97, 1.75)));
    const out = $('.measureout').textContent;
    expect(/length 2\.000/.test(out) && /angle 120\.0°/.test(out), `ruler said "${out}"`);
  });

  await test('slider moves the test point and updates the readout', async () => {
    const slider = await until(() => $('#controls input[type=range]'), 'the test point slider');
    slider.value = '2';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(100);
    expect(/on the locus/.test($('#controls .readout').textContent) && !/not on the locus/.test($('#controls .readout').textContent), `readout: ${$('#controls .readout').textContent}`);
    expect(!/K = 28/.test($('#controls .readout').textContent), 'the readout gives K away before it is found');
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
    await until(() => $('#drill .tile'), 'a drill formula');
  });

  await test('every level renders finished without an error', async () => {
    for (let d = 1; d <= 10; d++) {
      const id = `day${String(d).padStart(2, '0')}`;
      await open(`/level/set1/${id}?auto=all`);
      await until(() => $('.finish'), `${id} finish card`);
      expect($$('.step.done').length >= 5, `${id}: too few steps`);
      expect(!/undefined|NaN/.test($('#left').textContent), `${id}: broken text on the page`);
    }
  });
}

main().catch(e => fails.push(`crashed: ${e.message}`)).then(() => {
  document.getElementById('result').textContent = JSON.stringify({ ok: fails.length === 0, passed, failures: fails }, null, 1);
  document.title = fails.length ? 'FAIL' : 'PASS';
});
