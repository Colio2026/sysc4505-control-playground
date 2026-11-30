// Exam mode on a course with a formula sheet: pick the line you need from the sheet (among look-alikes).
import { mulberry32 } from '../engine/run.js';
import { esc, typeset } from './util.js';

// The line, its look-alikes (formula.near, else other lines of the same section), shuffled; at most four.
export function sheetOptions(f, index, seed) {
  const right = index[f.sheet], rng = mulberry32(seed);
  let near = (f.near || []).filter(id => index[id] && id !== f.sheet);
  if (near.length < 3) {
    const same = Object.values(index).filter(l => l.section === right.section && l.id !== f.sheet && !near.includes(l.id)).map(l => l.id);
    while (near.length < 3 && same.length) near.push(same.splice(Math.floor(rng() * same.length), 1)[0]);
  }
  const opts = [f.sheet, ...near.slice(0, 3)];
  for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  return opts.map(id => index[id]);
}

// check(id) -> {ok} keeps score in the engine; onDone() runs once the right line is picked.
export function mountSheetPick(host, f, index, { seed = 1, check, onDone, question } = {}) {
  const opts = sheetOptions(f, index, seed);
  host.innerHTML = `<div class="sheetpick">
    <div class="sp-q">${question || 'Which line of your formula sheet do you need here?'}</div>
    <div class="sp-opts">${opts.map(l => `<button class="sp-opt" data-id="${esc(l.id)}"><span class="sp-ref">${l.ref} ${esc(l.section)}</span>\\(${esc(l.tex)}\\)</button>`).join('')}</div>
    <div class="sp-msg"></div></div>`;
  const msg = host.querySelector('.sp-msg');
  let done = false;
  host.querySelector('.sp-opts').addEventListener('click', e => {
    const b = e.target.closest('.sp-opt');
    if (!b || done || b.disabled) return;
    const res = check(b.dataset.id);
    if (res.ok) {
      done = true;
      b.classList.add('right');
      msg.innerHTML = '<span class="ok">✓ That is the line.</span>';
      if (onDone) onDone();
    } else {
      b.classList.add('wrong'); b.disabled = true;
      msg.innerHTML = '<span class="bad">Not that one. Read what the step asks for again.</span>';
    }
  });
  typeset(host);
}

// The whole sheet, for the side panel. highlight: ids to mark (Learn mode only).
export function sheetHtml(sheet, highlight = []) {
  return `<div class="sheet-title">${esc(sheet.title)}</div>` + sheet.sections.map((sec, i) => `
    <div class="sheet-sec"><div class="sheet-h">§${i + 1} ${esc(sec.title)}</div>
    ${sec.lines.map(l => `<div class="sheet-line${highlight.includes(l.id) ? ' hl' : ''}" data-line="${esc(l.id)}">\\(${esc(l.tex)}\\)</div>`).join('')}</div>`).join('');
}
