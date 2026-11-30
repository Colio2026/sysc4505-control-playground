// Entry point: load the config and the library index, then route on the URL hash.
import { DEFAULTS } from '../engine/run.js';
import * as progress from '../engine/progress.js';
import { loadLibrary, getJson } from '../engine/library.js';
import { showLevel } from './level.js';
import { showMap, showDeck, showDrill, showSettings } from './pages.js';
import { forgetMath, esc, labelOf } from './util.js';

const app = document.getElementById('app');
let lib, config, cleanup = null;

async function route() {
  if (cleanup) { cleanup(); cleanup = null; }
  forgetMath();
  const [path, qs = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const query = Object.fromEntries(new URLSearchParams(qs)), parts = path.split('/').filter(Boolean);
  const page = parts[0] || 'map';
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === (page === 'level' ? 'map' : page)));
  try {
    if (page === 'level') {
      const set = lib.sets.find(s => s.id === parts[1]), k = set ? set.levels.findIndex(l => l.id === parts[2]) : -1;
      if (k < 0) throw new Error('No such level');
      const pr = progress.load(), prev = set.levels[k - 1];
      if (!pr.settings.unlockAll && prev && !(pr.levels[`${set.id}/${prev.id}`] || {}).cleared && !query.auto) {
        app.innerHTML = `<div class="card" style="max-width:560px"><h3>Locked</h3><p>Clear ${labelOf(prev)} (${esc(prev.title)}) first, or turn on “Unlock all levels” in <a href="#/settings">Settings</a>.</p><p><a href="#/level/${set.id}/${prev.id}">Go to ${labelOf(prev)}</a></p></div>`;
        return;
      }
      const level = await lib.level(set.id, parts[2]);
      cleanup = showLevel(app, { setId: set.id, set, entry: set.levels[k], level, next: set.levels[k + 1], config, query });
    } else if (page === 'deck') await showDeck(app, lib);
    else if (page === 'drill') await showDrill(app, lib);
    else if (page === 'settings') showSettings(app, lib);
    else showMap(app, lib);
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="card"><h3>Something broke</h3><pre class="mono">${esc(e.stack || e)}</pre></div>`;
  }
}

(async () => {
  try {
    const cfg = await getJson('/config/default.json').catch(() => ({}));
    config = { tol: { ...DEFAULTS.tol, ...(cfg.tol || {}) }, stars: { ...DEFAULTS.stars, ...(cfg.stars || {}) } };
    if (cfg.unlockAllByDefault && localStorage.getItem('sysc4505.progress.v1') === null) progress.setSetting('unlockAll', true);
    lib = await loadLibrary();
    window.addEventListener('hashchange', route);
    await route();
  } catch (e) {
    app.innerHTML = `<div class="card"><h3>Could not start</h3><p>Run the app with <b>run.bat</b> (or <span class="mono">python main.py</span>); it cannot be opened as a file.</p><pre class="mono">${esc(e.stack || e)}</pre></div>`;
  }
})();
