// The level screen: the problem, the step cards on the left, the plots your answers build on the right.
import {
  startRun, submitStep, submitFormula, submitBuild, takeHint, reveal, pendingFormula, fieldsOf, answerOf,
  totals, drawContext, controlOpen, controlValue, controlRange,
} from '../engine/run.js';
import { formulasOf, fullTex, formulaKey, blanksOf } from '../engine/formula.js';
import * as progress from '../engine/progress.js';
import { mountBuilder } from './builder.js';
import { esc, typeset, toast, starsHtml } from './util.js';
import { nt, css } from '../kit.js';

export function showLevel(root, { setId, set, entry, level, next, config, query }) {
  const key = `${setId}/${entry.id}`;
  let run, raw = {}, armShow = false, lastShown = -1, shuffle = 1;
  const frames = {}, measure = {};
  const H = v => (typeof v === 'function' ? v(run.p, run.A) : v ?? '');

  root.innerHTML = `
    <div class="lvhead">
      <div class="grow">
        <div class="note" style="margin:0"><a href="#/">${esc(set.title)}</a> · Day ${entry.day} · ${esc(level.source || '')}</div>
        <h1>${esc(level.title)}</h1>
        <p class="sub">${level.tagline || ''}</p>
      </div>
      <div class="seg" title="Learn shows the formulas. Exam makes you rebuild them, and is where stars are earned.">
        <button data-mode="learn">Learn</button><button data-mode="exam">Exam</button>
      </div>
      <button data-num="pdf">PDF numbers</button><button data-num="remix">New numbers</button>
    </div>
    <div class="grid"><div class="col" id="left"></div><div class="plots" id="right"></div></div>`;
  const left = root.querySelector('#left'), right = root.querySelector('#right');

  // ---------- right column: plots and sliders ----------
  function buildRight() {
    right.innerHTML = level.plots.map(pl => `
      <div class="card plotcard" data-plot="${pl.id}"><h3>${pl.title}</h3>
        ${pl.svg ? '<div class="svgbox"></div>'
    : `<div style="position:relative"><canvas class="main" height="${pl.h || 260}"></canvas>${pl.measure ? '<canvas class="measure" style="position:absolute;inset:0;background:none"></canvas>' : ''}</div>`}
        ${pl.measure ? '<div class="measureout">Ruler and protractor: drag from one point to another. It snaps to marked points.</div>' : ''}
        ${pl.legend ? `<div class="legend">${pl.legend.map(([c, t]) => `<span><i style="background:var(${c})"></i>${t}</span>`).join('')}</div>` : ''}
        ${pl.note ? `<div class="note">${pl.note}</div>` : ''}
      </div>`).join('') + '<div class="card" id="controls" hidden></div>';
    level.plots.filter(pl => pl.measure).forEach(pl => attachMeasure(pl, right.querySelector(`[data-plot="${pl.id}"]`)));
    typeset(right);
  }

  function redraw() {
    const c = drawContext(run);
    for (const pl of level.plots) {
      const card = right.querySelector(`[data-plot="${pl.id}"]`);
      try {
        if (pl.svg) { const box = card.querySelector('.svgbox'); box.innerHTML = pl.svg(c); if (pl.tex) typeset(box); }
        else {
          const cv = card.querySelector('canvas.main');
          frames[pl.id] = pl.draw(cv, c) || null;
          cv.plotFrame = frames[pl.id];   // lets the UI test find where a data point is on screen
          if (pl.measure) drawMeasure(pl, card);
        }
      } catch (e) { console.error(`plot ${pl.id}`, e); }
    }
  }

  function attachMeasure(pl, card) {
    const ov = card.querySelector('canvas.measure');
    let drag = false;
    const at = e => {
      const f = frames[pl.id];
      if (!f) return null;
      const r = ov.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
      let best = null, bd = 13;
      for (const s of f.snaps) { const d = Math.hypot(f.X(s[0]) - px, f.Y(s[1]) - py); if (d < bd) { bd = d; best = s; } }
      if (best) return [best[0], best[1]];
      return [f.invX(px), Math.abs(f.Y(0) - py) < 6 ? 0 : f.invY(py)];
    };
    ov.addEventListener('pointerdown', e => { const a = at(e); if (!a) return; drag = true; ov.setPointerCapture(e.pointerId); measure[pl.id] = { a, b: a }; drawMeasure(pl, card); });
    ov.addEventListener('pointermove', e => { if (!drag) return; const b = at(e); if (b) { measure[pl.id].b = b; drawMeasure(pl, card); } });
    ov.addEventListener('pointerup', () => { drag = false; });
  }

  function drawMeasure(pl, card) {
    const ov = card.querySelector('canvas.measure'), cv = card.querySelector('canvas.main'), f = frames[pl.id];
    const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    ov.width = w * dpr; ov.height = h * dpr; ov.style.width = w + 'px'; ov.style.height = h + 'px';
    const g = ov.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const m = measure[pl.id];
    if (!m || !f) return;
    const [ax, ay] = m.a, [bx, by] = m.b, col = css('--d');
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2;
    g.beginPath(); g.moveTo(f.X(ax), f.Y(ay)); g.lineTo(f.X(bx), f.Y(by)); g.stroke();
    g.setLineDash([3, 3]); g.lineWidth = 1; g.beginPath(); g.moveTo(f.X(ax), f.Y(ay)); g.lineTo(f.X(ax) + 46, f.Y(ay)); g.stroke(); g.setLineDash([]);
    [[ax, ay], [bx, by]].forEach(([x, y]) => { g.beginPath(); g.arc(f.X(x), f.Y(y), 3.5, 0, 7); g.fill(); });
    const len = Math.hypot(bx - ax, by - ay), ang = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
    card.querySelector('.measureout').innerHTML = len < 1e-9 ? 'Drag to a second point.'
      : `from (${nt(ax, 3)}, ${nt(ay, 3)}) to (${nt(bx, 3)}, ${nt(by, 3)}): <b>length ${len.toFixed(3)}</b>, <b>angle ${ang.toFixed(1)}°</b> from the +real direction`;
  }

  function renderControls() {
    const box = right.querySelector('#controls'), open = (level.controls || []).filter(c => controlOpen(run, c));
    box.hidden = !open.length;
    if (!open.length) { box.innerHTML = ''; return; }
    box.innerHTML = `<h3>Play with it</h3>${open.map(c => `
      <div class="ctl"><label><span>${c.label}</span><span class="val" data-val="${c.id}"></span></label>
      <input type="range" data-c="${c.id}" min="${controlRange(run, c).min}" max="${controlRange(run, c).max}" step="${controlRange(run, c).step}" value="${controlValue(run, c)}"></div>`).join('')}
      ${level.readout ? '<div class="readout"></div>' : ''}${level.controlsNote ? `<div class="note">${level.controlsNote}</div>` : ''}`;
    const sync = () => {
      open.forEach(c => { box.querySelector(`[data-val="${c.id}"]`).textContent = nt(controlValue(run, c), 4); });
      if (level.readout) box.querySelector('.readout').innerHTML = level.readout(drawContext(run));
    };
    box.oninput = e => { const id = e.target.dataset.c; if (!id) return; run.v[id] = +e.target.value; sync(); redraw(); };
    sync();
    typeset(box);
  }

  // ---------- left column: problem and steps ----------
  const formulaHtml = f => `<div class="formula">${f.name ? `<div class="fname">${f.name}</div>` : ''}\\[${fullTex(f.tex)}\\]</div>`;

  function fieldHtml(f) {
    const lab = H(f.label);
    if (f.type === 'choice') {
      return `<label class="fld" data-f="${f.id}">${lab ? `<span>${lab}</span>` : ''}<select data-in="${f.id}"><option value="">choose…</option>${
        f.options.map((o, i) => `<option value="${i}"${String(raw[f.id]) === String(i) ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
    }
    return `<label class="fld" data-f="${f.id}">${lab ? `<span>${lab}</span>` : ''}<input data-in="${f.id}" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${esc(raw[f.id] ?? '')}">${f.unit ? `<span class="unit">${H(f.unit)}</span>` : ''}</label>`;
  }

  function groupHtml(g) {
    const rows = !!g.rows;
    let cells = '';
    if (g.heads) cells += (rows ? '<span></span>' : '') + g.heads.map(hd => `<span class="hd">${hd}</span>`).join('');
    g.fields.forEach((f, k) => {
      if (rows && k % g.cols === 0) cells += `<span class="hd">${g.rows[k / g.cols]}</span>`;
      cells += f.given != null ? `<span class="given">${H(f.given)}</span>` : fieldHtml({ ...f, label: '' });
    });
    return `<div class="gridbox${g.matrix ? ' matrix' : ''}">${g.label ? `<span>${H(g.label)}</span>` : ''}<div class="cells" style="grid-template-columns:repeat(${g.cols + (rows ? 1 : 0)},auto)">${cells}</div>${g.after ? `<span>${H(g.after)}</span>` : ''}</div>`;
  }

  const valText = f => (f.type === 'choice' ? esc(f.options[answerOf(run, f)]) : nt(answerOf(run, f)) + (f.unit ? ` ${H(f.unit)}` : ''));
  function answerSummary(step) {
    if (step.build) return `\\(${fullTex(step.build.tex)}\\)`;
    return (step.fields || []).map(f => {
      if (f.group) return `${f.short ?? H(f.label) ?? ''} [${f.fields.map(c => (c.given != null ? H(c.given) : valText(c))).join(', ')}]`;
      const lab = f.short ?? H(f.label);
      // A label that already ends in =, : or < ("K <", "from s =") needs no second equals sign.
      return `${lab}${!lab ? '' : /[=:<]\s*(?:\\\))?\s*$/.test(lab) ? ' ' : ' = '}${valText(f)}`;
    }).join(' · ');
  }

  function stepHtml(step, k) {
    const st = run.steps[k], fs = formulasOf(step), title = H(step.title);
    const deriv = step.derivation ? `<details class="deriv"><summary>Where this comes from</summary>${H(step.derivation)}</details>` : '';
    if (st.done) {
      return `<details class="card step done" data-step="${k}"${k === lastShown ? ' open' : ''}>
        <summary><div class="head"><span class="num">✓</span><h3>${title}</h3></div>
        <div class="ans">${answerSummary(step)}${st.revealed ? ' <span class="warn">(shown)</span>' : ''}</div>
        ${step.draws ? `<div class="drew">▸ ${H(step.draws)}</div>` : ''}</summary>
        <div class="do">${H(step.do)}</div>${fs.map(formulaHtml).join('')}${deriv}
        <div class="working"><div class="lbl">Working</div>${H(step.working)}</div></details>`;
    }
    if (k !== run.i) {
      return `<div class="card step locked"><div class="head"><span class="num">${k + 1}</span><h3>${run.mode === 'exam' ? 'What comes next? Hidden in Exam mode' : title}</h3></div></div>`;
    }
    const pend = pendingFormula(run);
    let fhtml = '';
    fs.forEach((f, j) => {
      if (run.mode === 'exam' && !st.fdone[j]) { if (j === pend) fhtml += `<div class="buildhost" data-fj="${j}"></div>`; return; }
      fhtml += formulaHtml(f);
    });
    const body = step.build ? '<div class="buildhost" data-answer></div>'
      : `<div class="fields">${(step.fields || []).map(f => (f.group ? groupHtml(f) : fieldHtml(f))).join('')}</div>`;
    const nh = (step.hints || []).length, shown = (step.hints || []).slice(0, st.hints);
    return `<div class="card step cur" data-step="${k}">
      <div class="head"><span class="num">${k + 1}</span><h3>${title}</h3></div>
      <div class="do">${H(step.do)}</div>${fhtml}${run.mode === 'learn' ? deriv : ''}
      ${pend >= 0 ? '<p class="lockmsg">Exam mode: rebuild the formula from memory to unlock the answer boxes.</p>' : body}
      <div class="btns">${pend >= 0 || step.build ? '' : '<button class="go" data-act="check">Check</button>'}
        <button data-act="hint"${st.hints >= nh ? ' disabled' : ''}>Hint (${nh - st.hints} left)</button>
        <button data-act="show">${armShow ? (run.mode === 'exam' ? 'Sure? Caps the level at 1 star' : 'Sure? Click again') : 'Show me'}</button></div>
      <div class="feedback"></div>
      <div class="hints">${shown.map(hh => `<div>${typeof hh === 'function' ? hh(run.p, run.A) : hh}</div>`).join('')}</div></div>`;
  }

  function finishHtml() {
    const t = totals(run), rec = progress.load().levels[key] || { stars: 0 };
    const all = level.steps.flatMap(formulasOf);
    const uniq = [...new Map(all.map(f => [formulaKey(f), f])).values()];
    return `<div class="card finish">
      <h3>Level cleared${run.seed === null ? '' : ' (new numbers)'}</h3>
      ${run.mode === 'exam' ? `<div>${starsHtml(run.stars)}</div>` : '<p class="note" style="margin-top:0">Learn mode clears the level. Stars are earned in Exam mode, where the formulas are hidden.</p>'}
      <p class="mono">wrong tries ${t.wrong} · hints ${t.hints} · shown ${t.reveals} · best ${'★'.repeat(rec.stars) || 'no stars yet'}</p>
      <div class="btns">
        ${run.mode === 'learn' ? '<button class="go" data-act="exam">Now in Exam mode</button>' : '<button data-act="again">Exam again</button>'}
        <button data-act="remix"${run.mode === 'learn' ? '' : ' class="go"'}>New numbers</button>
        ${next ? `<a href="#/level/${setId}/${next.id}"><button>Next: Day ${next.day} →</button></a>` : ''}
      </div>
      <h3 style="margin-top:14px">What to remember</h3>
      <ul class="remember">${(level.remember || []).map(r => `<li>${r}</li>`).join('')}</ul>
      ${uniq.map(formulaHtml).join('')}
      <p class="note">The sliders under the plots are now unlocked. Break it on purpose and watch what moves.</p></div>`;
  }

  function renderLeft() {
    left.innerHTML = `<div class="card problem"><h3>The problem${run.seed === null ? '' : ' <span class="warn">· new numbers</span>'}</h3>${level.problem(run.p, run.A)}</div>`
      + level.steps.map(stepHtml).join('') + (run.finished ? finishHtml() : '');
    left.querySelectorAll('.buildhost').forEach(host => {
      const step = level.steps[run.i], seed = shuffle + run.i * 31 + (+host.dataset.fj || 0) * 7;
      if (host.dataset.answer != null) {
        mountBuilder(host, step.build, { seed, check: c => submitBuild(run, c), onDone: () => setTimeout(afterStep, 450) });
      } else {
        const j = +host.dataset.fj, f = formulasOf(step)[j];
        mountBuilder(host, f, { seed, check: c => submitFormula(run, j, c), onDone: () => { progress.recordFormula(formulaKey(f)); setTimeout(renderLeft, 450); } });
      }
    });
    typeset(left);
  }

  function afterStep() {
    const step = level.steps[run.i - 1];
    raw = {}; armShow = false;
    if (run.finished) progress.recordLevel(key, run.stars);
    toast(`✓ ${H(step.draws) || 'Correct'}`);
    renderLeft(); redraw(); renderControls();
    right.querySelectorAll('.plotcard').forEach(c => {
      if (step.pulse && !step.pulse.includes(c.dataset.plot)) return;
      c.classList.remove('pulse'); void c.offsetWidth; c.classList.add('pulse');
    });
    const cur = left.querySelector('.step.cur, .finish');
    if (cur) cur.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function doCheck() {
    const res = submitStep(run, raw);
    if (res.ok) { afterStep(); return; }
    left.querySelectorAll('.step.cur .fld').forEach(l => {
      const id = l.dataset.f;
      l.classList.toggle('good', res.results[id] === true);
      l.classList.toggle('wrong', res.results[id] === false || (res.missing || []).includes(id));
    });
    const fb = left.querySelector('.step.cur .feedback');
    fb.innerHTML = `<span class="${res.incomplete ? 'warn' : 'bad'}">${res.message}</span>`;
    typeset(fb);
  }

  left.addEventListener('input', e => { if (e.target.dataset.in) raw[e.target.dataset.in] = e.target.value; });
  left.addEventListener('change', e => { if (e.target.dataset.in) raw[e.target.dataset.in] = e.target.value; });
  left.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.in) { e.preventDefault(); doCheck(); } });
  left.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'check') doCheck();
    else if (act === 'hint') { takeHint(run); renderLeft(); }
    else if (act === 'show') {
      if (!armShow) { armShow = true; renderLeft(); return; }
      lastShown = run.i; reveal(run); afterStep();
    } else if (act === 'exam' || act === 'again') start('exam', run.seed);
    else if (act === 'remix') start(run.mode, 1 + Math.floor(Math.random() * 1e6));
  });
  root.querySelector('.lvhead').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.mode) start(b.dataset.mode, run.seed);
    else if (b.dataset.num === 'pdf') start(run.mode, null);
    else if (b.dataset.num === 'remix') start(run.mode, 1 + Math.floor(Math.random() * 1e6));
  });

  function start(mode, seed) {
    run = startRun(level, { mode, seed, config });
    raw = {}; armShow = false; lastShown = -1; shuffle = 1 + Math.floor(Math.random() * 1e6);
    Object.keys(measure).forEach(k => delete measure[k]);
    root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
    root.querySelector('[data-num="pdf"]').disabled = seed === null;
    buildRight(); renderLeft(); redraw(); renderControls();
    window.scrollTo(0, 0);
  }

  // ?auto=all or ?auto=N plays steps with the right answers (used by the tests and for screenshots).
  function autoplay(count) {
    while (!run.finished && count-- > 0) {
      const step = level.steps[run.i];
      formulasOf(step).forEach((f, j) => { if (run.mode === 'exam') submitFormula(run, j, blanksOf(f.tex)); });
      if (step.build) submitBuild(run, blanksOf(step.build.tex));
      else { const r = {}; fieldsOf(step).forEach(f => { r[f.id] = answerOf(run, f); }); submitStep(run, r); }
    }
    if (run.finished) progress.recordLevel(key, run.stars);
    renderLeft(); redraw(); renderControls();
  }

  start(query.mode === 'exam' ? 'exam' : 'learn', query.seed ? +query.seed : null);
  if (query.auto) autoplay(query.auto === 'all' ? 1e9 : +query.auto);
  const onResize = () => redraw();
  window.addEventListener('resize', onResize);
  return () => window.removeEventListener('resize', onResize);
}
