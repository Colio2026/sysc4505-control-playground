// The other screens: level map, formula deck, drill, settings.
import * as progress from '../engine/progress.js';
import { formulasOf, formulaKey, fullTex, checkBuild } from '../engine/formula.js';
import { mountBuilder } from './builder.js';
import { mountSheetPick } from './sheetpick.js';
import { esc, typeset, toast, starsHtml, labelOf } from './util.js';

const isOpen = (pr, set, k) => pr.settings.unlockAll || k === 0 || !!(pr.levels[`${set.id}/${set.levels[k - 1].id}`] || {}).cleared;

export function showMap(root, lib) {
  const pr = progress.load();
  let html = '<h1>Levels</h1><p class="sub">Do the math on paper, type the values or answer on the plot, and your answers draw the plots. Levels get harder as you go.</p>';
  for (const set of lib.sets) {
    const recs = set.levels.map(l => pr.levels[`${set.id}/${l.id}`] || { cleared: false, stars: 0 });
    html += `<section class="course"><div class="course-h"><span class="course-tag">${esc(set.course || '')}</span><h2>${esc(set.title)}</h2>
      <span class="note">${recs.filter(r => r.cleared).length} / ${set.levels.length} cleared · ${recs.reduce((s, r) => s + r.stars, 0)} ★</span></div>
      ${set.blurb ? `<p class="sub">${esc(set.blurb)}</p>` : ''}`;
    const card = k => {
      const l = set.levels[k], r = recs[k], open = isOpen(pr, set, k);
      return `<a class="card lvl${open ? '' : ' locked'}${r.cleared ? ' cleared' : ''}" href="#/level/${set.id}/${l.id}">
        <div class="day">${esc(labelOf(l).toUpperCase())}</div><h3>${esc(l.title)}</h3>
        <div class="builds">${l.builds ? `Builds on: ${esc(l.builds)}` : 'Start here'}</div>
        ${starsHtml(r.stars)}<span class="badge ${r.cleared ? 'ok' : ''}">${open ? (r.cleared ? 'cleared' : 'open') : '🔒 locked'}</span></a>`;
    };
    // Chapters (optional) group the cards under sub-headings; the unlock chain still follows set.levels.
    const groups = set.chapters ? set.chapters.map(c => ({ title: c.title, ks: c.levels.map(id => set.levels.findIndex(l => l.id === id)).filter(k => k >= 0) }))
      : [{ title: null, ks: set.levels.map((_, k) => k) }];
    for (const g of groups) html += `${g.title ? `<h3 class="chapter-h">${esc(g.title)}</h3>` : ''}<div class="setgrid">${g.ks.map(card).join('')}</div>`;
    html += '</section>';
  }
  html += '<p class="note">Locked levels open when you clear the one before. To jump ahead, turn on “Unlock all levels” in Settings.</p>';
  root.innerHTML = html;
}

// Every formula of every level, in level order: [{set, entry, level, step, f, key, open}].
async function allFormulas(lib) {
  const pr = progress.load(), out = [];
  for (const set of lib.sets) {
    for (const [k, entry] of set.levels.entries()) {
      const level = await lib.level(set.id, entry.id), seen = new Set();
      for (const step of level.steps) {
        for (const f of formulasOf(step)) {
          const key = formulaKey(f);
          if (seen.has(key)) continue;
          seen.add(key);
          out.push({ set, entry, level, step, f, key, open: pr.settings.unlockAll || !!(pr.levels[`${set.id}/${entry.id}`] || {}).cleared, n: pr.formulas[key] || 0, k });
        }
      }
    }
  }
  return out;
}

export async function showDeck(root, lib) {
  root.innerHTML = '<h1>Formula deck</h1><p class="sub">Every formula the levels use, by course. Clearing a level adds its formulas; the count is how many times you have rebuilt (or, on a sheet course, picked) each one.</p><p class="note">Loading…</p>';
  const all = await allFormulas(lib);
  let html = '', lastSet = '', last = '';
  for (const it of all) {
    if (it.set.id !== lastSet) {
      html += `${last ? '</div>' : ''}<h2 class="deck-course">${esc(it.set.course || it.set.title)}${it.set.sheet ? ' <span class="note">· formula sheet allowed: the deck marks what is on it</span>' : ' <span class="note">· no formula sheet: know every one</span>'}</h2>`;
      lastSet = it.set.id; last = '';
    }
    const head = `${it.set.id}/${it.entry.id}`;
    if (head !== last) { html += `${last ? '</div>' : ''}<h3 class="chapter-h">${labelOf(it.entry)}: ${esc(it.entry.title)}</h3><div class="deckgrid">`; last = head; }
    const tag = it.f.sheet ? `<span class="sheetref">on your sheet, ${it.f.ref}</span>` : it.f.offSheet ? '<span class="offsheet">not on your sheet</span>' : '';
    html += `<div class="card fcard${it.open ? '' : ' locked'}"><h3>${it.f.name || 'Formula'} ${tag}</h3>
      <div class="body">\\[${esc(fullTex(it.f.tex))}\\]</div>
      <div class="pips">${it.open ? `${it.f.sheet ? 'picked' : 'rebuilt'} ${it.n}×${it.n >= 3 ? ' <span class="ok">· solid</span>' : ''}` : 'Clear the level to add this'}</div></div>`;
  }
  root.querySelector('.note').outerHTML = html + (last ? '</div>' : '');
  typeset(root);
}

export async function showDrill(root, lib) {
  root.innerHTML = '<h1>Drill</h1><p class="sub">Formulas you must know by heart come up as tiles to rebuild. Formulas on an allowed sheet come up as a question: which line of the sheet do you need? The ones you have done least come up most.</p><div class="card" id="drill" style="max-width:760px"><p class="note">Loading…</p></div>';
  const pool = (await allFormulas(lib)).filter(it => it.open), box = root.querySelector('#drill');
  if (!pool.length) { box.innerHTML = '<p>Clear a level first (or turn on “Unlock all levels” in Settings). Its formulas then show up here.</p>'; return; }
  let streak = 0, prev = null;
  const next = () => {
    const pr = progress.load();
    const weights = pool.map(it => (it.key === prev ? 0.05 : 1 / (1 + (pr.formulas[it.key] || 0))));
    let r = Math.random() * weights.reduce((a, b) => a + b, 0), it = pool[0];
    for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) { it = pool[i]; break; } }
    prev = it.key;
    box.innerHTML = `<div class="note" style="margin:0 0 6px">${esc(it.set.course || '')} · ${labelOf(it.entry)} · ${esc(it.entry.title)} · streak ${streak}</div><div id="host"></div>
      <div class="btns"><button data-skip>Skip (resets the streak)</button></div>`;
    let missed = false;
    const onDone = () => { progress.recordFormula(it.key); streak = missed ? 0 : streak + 1; toast(missed ? 'Got there. Streak reset.' : `✓ Streak ${streak}`); setTimeout(next, 700); };
    if (it.f.sheet) {
      // The step's own instruction, with the level's practice numbers, then: which line?
      const p = it.level.params.pdf, A = it.level.solve(p), d = typeof it.step.do === 'function' ? it.step.do(p, A) : it.step.do;
      mountSheetPick(box.querySelector('#host'), it.f, it.level.sheetIndex, {
        seed: 1 + Math.floor(Math.random() * 1e6),
        question: `<div class="sp-task">${d}</div>Which line of your formula sheet do you need?`,
        check: id => { const res = checkBuild(it.f, id); if (!res.ok) missed = true; return res; },
        onDone,
      });
    } else {
      mountBuilder(box.querySelector('#host'), it.f, {
        seed: 1 + Math.floor(Math.random() * 1e6),
        check: chosen => { const res = checkBuild(it.f, chosen); if (!res.ok) missed = true; return res; },
        onDone,
      });
    }
    box.querySelector('[data-skip]').onclick = () => { streak = 0; next(); };
  };
  next();
}

export function showSettings(root, lib) {
  const pr = progress.load();
  root.innerHTML = `<h1>Settings</h1>
    <div class="card" style="max-width:640px">
      <label style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="unlock"${pr.settings.unlockAll ? ' checked' : ''}> Unlock all levels (skip the order)</label>
      <p class="note">Progress is saved in this browser, for http://localhost:${location.port}. Export it to keep a copy or move it to another machine.</p>
      <div class="btns"><button id="exp">Export progress</button><button id="imp">Import progress</button><button id="reset">Reset progress</button>
      <input type="file" id="file" accept=".json" hidden></div>
    </div>`;
  root.querySelector('#unlock').onchange = e => { progress.setSetting('unlockAll', e.target.checked); toast(e.target.checked ? 'All levels unlocked' : 'Levels unlock in order'); };
  root.querySelector('#exp').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([progress.exportText()], { type: 'application/json' }));
    a.download = 'sysc4505-progress.json'; a.click();
  };
  root.querySelector('#imp').onclick = () => root.querySelector('#file').click();
  root.querySelector('#file').onchange = async e => {
    try { progress.importText(await e.target.files[0].text()); toast('Progress imported'); showSettings(root, lib); } catch { toast('That file is not a progress export'); }
  };
  let armed = false;
  root.querySelector('#reset').onclick = e => {
    if (!armed) { armed = true; e.target.textContent = 'Sure? This erases stars and cleared levels'; return; }
    progress.reset(); toast('Progress reset'); showSettings(root, lib);
  };
}
