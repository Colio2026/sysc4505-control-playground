// Formula templates. A formula is {name, tex, wrong}: tex marks each blank with [[...]], wrong lists distractor tiles.
//   K_v=\lim_{s\to0}[[s]]\,G(s)
const BLANK = /\[\[([\s\S]*?)\]\]/g;

// Each filled blank is wrapped in braces: `\quad[[D(s)]]` must not become the unknown command `\quadD(s)`.
export const fullTex = tex => tex.replace(BLANK, '{$1}');
export const blanksOf = tex => [...tex.matchAll(BLANK)].map(m => m[1]);
// The key that saved progress is stored under: keep it brace-free so existing counts still match.
export const formulaKey = f => (f.sheet ? `sheet:${f.sheet}` : f.id || f.tex.replace(BLANK, '$1').replace(/\s+/g, ''));
export const formulasOf = step => (step.formula ? [].concat(step.formula) : []);

// A formula can instead point at a line of the course's formula sheet: {sheet: 'tl.gamma', near: ['tl.zd', ...]}.
// The library fills in its tex from the sheet. In Exam mode the player picks that line from the sheet instead of
// rebuilding it from tiles (the course allows a sheet, so choosing the right line is the skill).
export const isSheet = f => !!f.sheet;
// The answer that completes a formula: the blanks in order, or the sheet line's id.
export const rightBuild = f => (f.sheet ? f.sheet : blanksOf(f.tex));
// A wrong attempt, for the tests: a look-alike line, or the first blank filled with a distractor.
export function wrongBuild(f) {
  if (f.sheet) return (f.near || [])[0] || 'not-a-line';
  const b = blanksOf(f.tex); b[0] = f.wrong[0]; return b;
}

// Tiles for the bank: one per blank (duplicates kept) plus the distractors, shuffled.
export function tilesFor(f, rng) {
  const tiles = [...blanksOf(f.tex), ...(f.wrong || [])];
  for (let i = tiles.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; }
  return tiles;
}

// chosen[i] is the tile text placed in blank i (or, for a sheet formula, the id of the line picked). Returns {ok, wrong}.
export function checkBuild(f, chosen) {
  if (f.sheet) return chosen === f.sheet ? { ok: true, wrong: [] } : { ok: false, wrong: [0] };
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
