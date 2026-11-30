// The level library: /library/index.json lists the sets, each set.json lists its levels, each level is a module.
// A set may name a formula sheet (set.sheet, a module in the set's folder): formulas that point at a sheet line
// ({sheet: 'tl.gamma'}) get that line's TeX and name filled in here, and the level gets the sheet to show in a panel.
const getJson = async url => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); };

// {id: {id, tex, name, section, ref}} for every line of a sheet.
export function sheetIndex(sheet) {
  const out = {};
  sheet.sections.forEach((sec, i) => sec.lines.forEach(line => {
    out[line.id] = { ...line, section: sec.title, ref: `§${i + 1}` };
  }));
  return out;
}

export async function loadLibrary() {
  const index = await getJson('/library/index.json');
  const sets = await Promise.all(index.sets.map(id => getJson(`/library/${id}/set.json`)));
  const cache = {}, sheets = {};

  async function sheetOf(set) {
    if (!set.sheet) return null;
    if (!sheets[set.id]) {
      const sheet = (await import(`/library/${set.id}/${set.sheet}`)).default;
      sheets[set.id] = { sheet, index: sheetIndex(sheet) };
    }
    return sheets[set.id];
  }

  return {
    sets,
    sheet: async setId => sheetOf(sets.find(s => s.id === setId)),
    async level(setId, levelId) {
      const k = `${setId}/${levelId}`;
      if (!cache[k]) {
        const set = sets.find(s => s.id === setId), entry = set.levels.find(l => l.id === levelId);
        const level = (await import(`/library/${setId}/${entry.dir}/level.js`)).default;
        const sh = await sheetOf(set);
        if (sh) {
          level.sheet = sh.sheet; level.sheetIndex = sh.index;
          for (const step of level.steps) {
            for (const f of [].concat(step.formula || [])) {
              if (!f.sheet) { f.offSheet = true; continue; }          // not on the course's sheet: know it by heart
              const line = sh.index[f.sheet];
              if (!line) throw new Error(`${levelId}: step ${step.id} names unknown sheet line "${f.sheet}"`);
              for (const id of f.near || []) if (!sh.index[id]) throw new Error(`${levelId}: step ${step.id} lists unknown look-alike "${id}"`);
              f.tex = line.tex; f.name = f.name || line.name; f.ref = line.ref; f.section = line.section;
            }
          }
        }
        cache[k] = level;
      }
      return cache[k];
    },
  };
}
export { getJson };
