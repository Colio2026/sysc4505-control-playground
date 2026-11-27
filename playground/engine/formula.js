// Formula templates. A formula is {name, tex, wrong}: tex marks each blank with [[...]], wrong lists distractor tiles.
//   K_v=\lim_{s\to0}[[s]]\,G(s)
const BLANK = /\[\[([\s\S]*?)\]\]/g;

export const fullTex = tex => tex.replace(BLANK, '$1');
export const blanksOf = tex => [...tex.matchAll(BLANK)].map(m => m[1]);
export const formulaKey = f => f.id || fullTex(f.tex).replace(/\s+/g, '');
export const formulasOf = step => (step.formula ? [].concat(step.formula) : []);

// Tiles for the bank: one per blank (duplicates kept) plus the distractors, shuffled.
export function tilesFor(f, rng) {
  const tiles = [...blanksOf(f.tex), ...(f.wrong || [])];
  for (let i = tiles.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; }
  return tiles;
}

// chosen[i] is the tile text placed in blank i. Returns {ok, wrong: [blank indices]}.
export function checkBuild(f, chosen) {
  const want = blanksOf(f.tex), wrong = [];
  want.forEach((w, i) => { if (chosen[i] !== w) wrong.push(i); });
  return { ok: wrong.length === 0, wrong };
}

// TeX for the formula with blanks drawn as boxes: filled with chosen[i], "?" in the next one to fill.
export function buildTex(f, chosen) {
  let i = -1;
  const next = blanksOf(f.tex).findIndex((_, k) => chosen[k] == null);
  return f.tex.replace(BLANK, () => {
    i++;
    if (chosen[i] != null) return `\\class{blkfill}{\\boxed{${chosen[i]}}}`;
    return i === next ? '\\class{blknext}{\\boxed{\\;?\\;}}' : '\\class{blk}{\\boxed{\\phantom{\\;?\\;}}}';
  });
}
