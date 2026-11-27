// The other screens: level map, formula deck, drill, settings.
import * as progress from '../engine/progress.js';
import { formulasOf, formulaKey, fullTex, checkBuild } from '../engine/formula.js';
import { mountBuilder } from './builder.js';
import { esc, typeset, toast, starsHtml } from './util.js';

const isOpen = (pr, set, k) => pr.settings.unlockAll || k === 0 || !!(pr.levels[`${set.id}/${set.levels[k - 1].id}`] || {}).cleared;

export function showMap(root, lib) {
  const pr = progress.load();
  let html = '<h1>Levels</h1><p class="sub">One level per day of the problem set. Do the math on paper, type the values, and your answers draw the plots.</p>';
  for (const set of lib.sets) {
    const recs = set.levels.map(l => pr.levels[`${set.id}/${l.id}`] || { cleared: false, stars: 0 });
    html += `<h2>${esc(set.title)} <span class="note">· ${recs.filter(r => r.cleared).length} / ${set.levels.length} cleared · ${recs.reduce((s, r) => s + r.stars, 0)} ★</span></h2><div class="setgrid">`;
    set.levels.forEach((l, k) => {
      const r = recs[k], open = isOpen(pr, set, k);
      html += `<a class="card lvl${open ? '' : ' locked'}${r.cleared ? ' cleared' : ''}" href="#/level/${set.id}/${l.id}">
        <div class="day">DAY ${l.day}</div><h3>${esc(l.title)}</h3>
        <div class="builds">Builds on: ${esc(l.builds || 'nothing, start here')}</div>
        ${starsHtml(r.stars)}<span class="badge ${r.cleared ? 'ok' : ''}">${open ? (r.cleared ? 'cleared' : 'open') : '🔒 clear the level before'}</span></a>`;
    });
    html += '</div>';
  }
  html += '<p class="note">Locked levels open when you clear the one before. To jump ahead, turn on “Unlock all levels” in Settings.</p>';
  root.innerHTML = html;
}

// Every formula of every level, in level order: [{set, entry, f, key, open}].
async function allFormulas(lib) {
  const pr = progress.load(), out = [];
  for (const set of lib.sets) {
    for (const [k, entry] of set.levels.entries()) {
      const level = await lib.level(set.id, entry.id), seen = new Set();
      for (const f of level.steps.flatMap(formulasOf)) {
        const key = formulaKey(f);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ set, entry, f, key, open: pr.settings.unlockAll || !!(pr.levels[`${set.id}/${entry.id}`] || {}).cleared, n: pr.formulas[key] || 0, k });
      }
    }
  }
  return out;
}

export async function showDeck(root, lib) {
  root.innerHTML = '<h1>Formula deck</h1><p class="sub">The formula sheet you are not allowed to bring. Clearing a level adds its formulas; the count is how many times you have rebuilt each one from memory.</p><p class="note">Loading…</p>';
  const all = await allFormulas(lib);
  let html = '', last = '';
  for (const it of all) {
    const head = `${it.set.id}/${it.entry.id}`;
    if (head !== last) { html += `${last ? '</div>' : ''}<h2>Day ${it.entry.day}: ${esc(it.entry.title)}</h2><div class="deckgrid">`; last = head; }
    html += `<div class="card fcard${it.open ? '' : ' locked'}"><h3>${it.f.name || 'Formula'}</h3>
      <div class="body">\\[${fullTex(it.f.tex)}\\]</div>
      <div class="pips">${it.open ? `rebuilt ${it.n}×${it.n >= 3 ? ' <span class="ok">· solid</span>' : ''}` : 'Clear the level to add this'}</div></div>`;
  }
  root.querySelector('.note').outerHTML = html + (last ? '</div>' : '');
  typeset(root);
}

export async function showDrill(root, lib) {
  root.innerHTML = '<h1>Drill</h1><p class="sub">Rebuild a formula from memory. The ones you have rebuilt least come up most.</p><div class="card" id="drill" style="max-width:720px"><p class="note">Loading…</p></div>';
  const pool = (await allFormulas(lib)).filter(it => it.open), box = root.querySelector('#drill');
  if (!pool.length) { box.innerHTML = '<p>Clear a level first (or turn on “Unlock all levels” in Settings). Its formulas then show up here.</p>'; return; }
  let streak = 0, prev = null;
  const next = () => {
    const pr = progress.load();
    const weights = pool.map(it => (it.key === prev ? 0.05 : 1 / (1 + (pr.formulas[it.key] || 0))));
    let r = Math.random() * weights.reduce((a, b) => a + b, 0), it = pool[0];
    for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) { it = pool[i]; break; } }
    prev = it.key;
    box.innerHTML = `<div class="note" style="margin:0 0 6px">Day ${it.entry.day} · ${esc(it.entry.title)} · streak ${streak}</div><div id="host"></div>
      <div class="btns"><button data-skip>Skip (resets the streak)</button></div>`;
    let missed = false;
    mountBuilder(box.querySelector('#host'), it.f, {
      seed: 1 + Math.floor(Math.random() * 1e6),
      check: chosen => { const res = checkBuild(it.f, chosen); if (!res.ok) missed = true; return res; },
      onDone: () => { progress.recordFormula(it.key); streak = missed ? 0 : streak + 1; toast(missed ? 'Got there. Streak reset.' : `✓ Streak ${streak}`); setTimeout(next, 700); },
    });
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
