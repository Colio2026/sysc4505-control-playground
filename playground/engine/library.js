// The level library: /library/index.json lists the sets, each set.json lists its levels, each level is a module.
const getJson = async url => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); };

export async function loadLibrary() {
  const index = await getJson('/library/index.json');
  const sets = await Promise.all(index.sets.map(id => getJson(`/library/${id}/set.json`)));
  const cache = {};
  return {
    sets,
    async level(setId, levelId) {
      const k = `${setId}/${levelId}`;
      if (!cache[k]) {
        const entry = sets.find(s => s.id === setId).levels.find(l => l.id === levelId);
        cache[k] = (await import(`/library/${setId}/${entry.dir}/level.js`)).default;
      }
      return cache[k];
    },
  };
}
export { getJson };
