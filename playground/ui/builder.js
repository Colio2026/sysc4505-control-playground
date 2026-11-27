// The formula builder: a formula with blanks and a bank of tiles. Click tiles to fill the blanks in order.
import { blanksOf, tilesFor, buildTex, checkBuild } from '../engine/formula.js';
import { mulberry32 } from '../engine/run.js';
import { typeset } from './util.js';

// check(chosen) -> {ok, wrong: [indices]} is supplied by the caller so the engine keeps score.
export function mountBuilder(host, formula, { seed = 1, check, onDone } = {}) {
  const n = blanksOf(formula.tex).length;
  const tiles = tilesFor(formula, mulberry32(seed));
  const chosen = new Array(n).fill(null), from = new Array(n).fill(-1);
  let locked = false;
  host.innerHTML = `<div class="builder">
    ${formula.name ? `<div class="fname note" style="margin:0 0 4px">${formula.name}</div>` : ''}
    <div class="show"></div>
    <div class="bank">${tiles.map((t, k) => `<button class="tile" data-k="${k}">\\(${t}\\)</button>`).join('')}</div>
    <div class="btns"><button data-undo>Undo</button><span class="msg"></span></div></div>`;
  const show = host.querySelector('.show'), msg = host.querySelector('.msg');
  const draw = () => {
    show.innerHTML = `\\[${buildTex(formula, chosen)}\\]`;
    typeset(show);
    host.querySelectorAll('.tile').forEach(b => b.classList.toggle('used', from.includes(+b.dataset.k)));
  };
  const judge = () => {
    const res = (check || (c => checkBuild(formula, c)))(chosen.slice());
    if (res.ok) {
      locked = true;
      msg.innerHTML = '<span class="ok">✓ That is it.</span>';
      if (onDone) onDone();
      return;
    }
    msg.innerHTML = '<span class="bad">Not quite. The wrong tiles went back to the bank.</span>';
    res.wrong.forEach(i => { chosen[i] = null; from[i] = -1; });
    draw();
  };
  host.querySelector('.bank').addEventListener('click', e => {
    const b = e.target.closest('.tile');
    if (!b || locked) return;
    const i = chosen.indexOf(null);
    if (i < 0) return;
    chosen[i] = tiles[+b.dataset.k]; from[i] = +b.dataset.k;
    msg.textContent = '';
    draw();
    if (!chosen.includes(null)) judge();
  });
  host.querySelector('[data-undo]').addEventListener('click', () => {
    if (locked) return;
    let i = n - 1;
    while (i >= 0 && chosen[i] === null) i--;
    if (i >= 0) { chosen[i] = null; from[i] = -1; draw(); }
  });
  draw();
  typeset(host.querySelector('.bank'));
}
