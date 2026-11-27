// Saved progress (browser localStorage): cleared levels, best stars, formula mastery, settings.
const KEY = 'sysc4505.progress.v1';
const blank = () => ({ levels: {}, formulas: {}, settings: { unlockAll: false } });

export function load() {
  try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return blank(); }
}
export function save(pr) { try { localStorage.setItem(KEY, JSON.stringify(pr)); } catch { /* private mode */ } }

export function recordLevel(key, stars) {
  const pr = load(), cur = pr.levels[key] || { cleared: false, stars: 0, plays: 0 };
  pr.levels[key] = { cleared: true, stars: Math.max(cur.stars, stars), plays: cur.plays + 1 };
  save(pr);
  return pr.levels[key];
}
export function recordFormula(key) {
  const pr = load();
  pr.formulas[key] = (pr.formulas[key] || 0) + 1;
  save(pr);
}
export function setSetting(name, value) { const pr = load(); pr.settings[name] = value; save(pr); }
export const exportText = () => JSON.stringify(load(), null, 2);
export function importText(text) { const pr = Object.assign(blank(), JSON.parse(text)); save(pr); return pr; }
export function reset() { save(blank()); }
