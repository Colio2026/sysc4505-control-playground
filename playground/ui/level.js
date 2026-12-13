// The level screen: the problem, the step cards on the left, the plots your answers build on the right.
import {
  startRun, submitStep, submitFormula, submitBuild, takeHint, reveal, pendingFormula, fieldsOf, answerOf,
  totals, drawContext, controlOpen, controlValue, controlRange, GRAPHICAL, gaugesOpen, rightRaw, redoStep,
} from '../engine/run.js';
import { formulasOf, fullTex, formulaKey, rightBuild, blanksOf } from '../engine/formula.js';
import * as progress from '../engine/progress.js';
import { mountBuilder } from './builder.js';
import { mountSheetPick, sheetHtml } from './sheetpick.js';
import { attachPlotInput } from './plotinput.js';
import { esc, typeset, toast, starsHtml, labelOf } from './util.js';
import { nt } from '../kit.js';

export function showLevel(root, { setId, set, entry, level, next, config, query }) {
  const key = `${setId}/${entry.id}`;
  // answering: the step shown as current (the one a Check answers); lastDone: the step answered most recently.
  let run, raw = {}, armShow = false, lastShown = -1, shuffle = 1, pickSel = null, answering = -1, lastDone = -1;
  const frames = {}, inputs = {};
  const H = v => (typeof v === 'function' ? v(run.p, run.A) : v ?? '');
  const plotTitle = id => (level.plots.find(p => p.id === id) || {}).title || 'plot';

  // The plot answers the current step is waiting for, and which one a plot's clicks go to.
  const graphFields = () => (run.finished || pendingFormula(run) >= 0 ? [] : fieldsOf(level.steps[run.i]).filter(f => GRAPHICAL.has(f.type)));
  function activeFor(plotId) {
    const fs = graphFields().filter(f => f.plot === plotId);
    if (!fs.length) return null;
    const f = fs.find(x => x.id === pickSel) || fs.find(x => raw[x.id] == null) || fs[0];
    return { field: f, value: raw[f.id] };
  }

  // How an answer reads in a step card: typed numbers, choices and plot answers alike.
  function fmtAnswer(f, val) {
    const unit = f.unit ? ` ${H(f.unit)}` : '';
    switch (f.type) {
      case 'choice': return esc(H(f.options)[val]);
      case 'point': {
        // On a Smith chart a point is reported as z = r + jx, the numbers printed on the chart (not as Gamma's x/y).
        if (level.plots.find(q => q.id === f.plot)?.hover === 'gamma') {
          const [x, y] = val, den = (1 - x) ** 2 + y * y;
          if (den < 1e-9) return 'z = ∞';
          const zr = (1 - x * x - y * y) / den, zi = (2 * y) / den;
          return `z = ${zr.toFixed(2)} ${zi < 0 ? '−' : '+'} j${Math.abs(zi).toFixed(2)}`;
        }
        if (f.compare === 'x') return nt(val[0]) + unit;
        if (f.compare === 'y') return nt(val[1]) + unit;
        return Math.abs(val[1]) < 1e-9 ? nt(val[0]) : `${nt(val[0])} ${val[1] < 0 ? '−' : '+'} j${nt(Math.abs(val[1]))}`;
      }
      case 'dir': return `${nt(val)}°`;
      case 'segments': {
        const cuts = H(f.cuts), ends = ['−∞', ...cuts.map(c => nt(c)), '+∞'];
        const on = val.map((b, k) => (b ? `${ends[k]} to ${ends[k + 1]}` : null)).filter(Boolean);
        return on.length ? on.join(', ') : 'none';
      }
      case 'sketch': return 'sketched';
      default: return nt(val) + unit;
    }
  }

  const variants = Object.entries(level.params.variants || {});
  const examTip = level.sheet ? 'Learn shows each formula and where it is on your sheet. Exam makes you pick the line from the sheet, and is where stars are earned.'
    : 'Learn shows the formulas. Exam makes you rebuild them, and is where stars are earned.';
  root.innerHTML = `
    <div class="lvhead">
      <div class="grow">
        <div class="note" style="margin:0"><a href="#/">${esc(set.title)}</a> · ${labelOf(entry)} · ${esc(level.source || '')}</div>
        <h1>${esc(level.title)}</h1>
        <p class="sub">${level.tagline || ''}</p>
      </div>
      <div class="seg" title="${esc(examTip)}">
        <button data-mode="learn">Learn</button><button data-mode="exam">Exam</button>
      </div>
      <button data-num="pdf">${esc(level.params.pdfLabel || 'PDF numbers')}</button>
      ${variants.map(([id, v]) => `<button data-var="${esc(id)}">${esc(v.label)}</button>`).join('')}
      <button data-num="remix">New numbers</button>
      ${level.sheet ? '<button data-act="sheet" class="sheetbtn">📄 Formula sheet</button>' : ''}
    </div>
    <div class="grid"><div class="col" id="left"></div><div class="plots" id="right"></div></div>
    ${level.sheet ? '<aside class="sheetpanel" hidden><div class="btns" style="margin:0 0 8px"><button data-act="sheet">Close</button></div><div class="sheetbody"></div></aside>' : ''}`;
  const left = root.querySelector('#left'), right = root.querySelector('#right'), panel = root.querySelector('.sheetpanel');

  // The formula sheet, as on the exam. Learn mode marks the lines the current step uses; Exam mode does not.
  function renderSheet() {
    if (!panel || panel.hidden) return;
    const step = run.finished ? null : level.steps[run.i];
    const hl = run.mode === 'learn' && step ? formulasOf(step).filter(f => f.sheet).map(f => f.sheet) : [];
    const body = panel.querySelector('.sheetbody');
    body.innerHTML = sheetHtml(level.sheet, hl);
    typeset(body);
  }
  if (panel) {
    root.addEventListener('click', e => {
      if (!e.target.closest('[data-act="sheet"]')) return;
      panel.hidden = !panel.hidden;
      root.classList.toggle('withsheet', !panel.hidden);
      renderSheet();
    });
  }

  // ---------- right column: plots and sliders ----------
  // Shown under every Smith chart: what the point is and what the printed numbers are.
  const SMITH_KEY = `<div class="smithkey"><b>Reading this chart</b><ul>
    <li><b>A point is Γ.</b> Its distance from the centre is |Γ| (centre = 0, rim = 1). Its angle is measured from the right-hand half of the horizontal line.</li>
    <li><b>Numbers printed on the horizontal line are r</b> = resistance ÷ Z₀. <b>Numbers round the rim are x</b> = reactance ÷ Z₀. A load in ohms sits where its r circle meets its x arc: that is how you find Γ without dividing complex numbers.</li>
    <li><b>The dashed circle</b> is every spot with the same |Γ|. Walking along the line keeps |Γ| the same and only turns Γ round this circle (clockwise toward the generator).</li>
  </ul></div>`;

  function buildRight() {
    right.innerHTML = level.plots.map(pl => `
      <div class="card plotcard" data-plot="${pl.id}"><div class="plothead"><h3>${pl.title}</h3>${pl.svg ? '' : '<div class="plotbar" hidden></div>'}</div>
        ${pl.svg ? '<div class="svgbox"></div>'
    : `<div class="plotwrap"><canvas class="main" height="${pl.h || 260}"></canvas><canvas class="over" tabindex="0"></canvas></div>
        <div class="hoverout"></div><div class="measureout"></div>`}
        ${pl.legend ? `<div class="legend">${pl.legend.map(([c, t]) => `<span><i style="background:var(${c})"></i>${t}</span>`).join('')}</div>` : ''}
        ${pl.note ? `<div class="note">${pl.note}</div>` : ''}
        ${pl.hover === 'gamma' && run.mode !== 'exam' ? SMITH_KEY : ''}
      </div>`).join('') + '<div class="card" id="controls" hidden></div>';
    for (const k of Object.keys(inputs)) delete inputs[k];
    level.plots.filter(pl => !pl.svg).forEach(pl => {
      inputs[pl.id] = attachPlotInput(right.querySelector(`[data-plot="${pl.id}"]`), pl, {
        frame: () => frames[pl.id],
        run: () => run,
        ctx: () => drawContext(run),
        active: () => activeFor(pl.id),
        gauges: () => gaugesOpen(run, pl),
        set: value => {
          const act = activeFor(pl.id);
          if (!act) return;
          if (value === undefined) delete raw[act.field.id]; else raw[act.field.id] = value;
          pickSel = act.field.id;
          syncPicks(false);
        },
      });
    });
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
          inputs[pl.id].draw();
        }
      } catch (e) { console.error(`plot ${pl.id}`, e); }
    }
  }

  // Refresh the "placed at ..." chips of the current step (and the overlays) without re-rendering the typed boxes.
  function syncPicks(overlays = true) {
    for (const f of graphFields()) {
      const chip = left.querySelector(`.pickfld[data-f="${f.id}"]`);
      if (!chip) continue;
      chip.classList.toggle('sel', (activeFor(f.plot) || {}).field === f);
      chip.querySelector('.pickval').innerHTML = pickText(f);
    }
    if (overlays) Object.values(inputs).forEach(i => i.draw());
  }
  function pickText(f) {
    const v = raw[f.id], where = `on the plot “${esc(plotTitle(f.plot))}”`;
    if (f.type === 'segments') { const n = (v || []).filter(Boolean).length; return `${n} stretch${n === 1 ? '' : 'es'} on · click the real axis ${where}`; }
    if (f.type === 'sketch') return v && v.length ? `${v.length} stroke${v.length === 1 ? '' : 's'} drawn` : `draw ${where}`;
    if (v == null) return `not placed yet · ${f.type === 'dir' ? 'drag' : 'click'} ${where}`;
    return `<b>${fmtAnswer(f, v)}</b>`;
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
  // On a course with a sheet, say where each formula is on it, or that it is not on it (so it must be known).
  const sheetTag = f => (f.sheet ? ` <span class="sheetref">on your sheet, ${f.ref} ${esc(f.section)}</span>`
    : f.offSheet ? ' <span class="offsheet">not on your sheet: know this one</span>' : '');
  const formulaHtml = f => `<div class="formula">${f.name || sheetTag(f) ? `<div class="fname">${f.name || ''}${sheetTag(f)}</div>` : ''}\\[${esc(fullTex(f.tex))}\\]</div>`;

  function fieldHtml(f) {
    const lab = H(f.label);
    if (GRAPHICAL.has(f.type)) {
      const verb = { point: 'Place', dir: 'Aim', segments: 'Toggle', sketch: 'Draw' }[f.type];
      return `<div class="fld pickfld" data-f="${f.id}"><button type="button" data-pick="${f.id}">✎ ${lab || verb}</button><span class="pickval">${pickText(f)}</span></div>`;
    }
    if (f.type === 'choice') {
      return `<label class="fld" data-f="${f.id}">${lab ? `<span>${lab}</span>` : ''}<select data-in="${f.id}"><option value="">choose…</option>${
        H(f.options).map((o, i) => `<option value="${i}"${String(raw[f.id]) === String(i) ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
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

  function answerSummary(step, st) {
    if (step.build) return `\\(${fullTex(step.build.tex)}\\)`;
    const valText = f => {
      let s = fmtAnswer(f, answerOf(run, f));
      if (st.graph && f.id in st.graph) s += ` <span class="ok">(yours ${fmtAnswer(f, st.values[f.id])}: graph-paper ✓)</span>`;
      return s;
    };
    return (step.fields || []).map(f => {
      if (f.group) return `${f.short ?? H(f.label) ?? ''} [${f.fields.map(c => (c.given != null ? H(c.given) : valText(c))).join(', ')}]`;
      const lab = f.short ?? H(f.label);
      // A label that already ends in =, : or < ("K <", "from s =") needs no second equals sign.
      return `${lab}${!lab ? '' : /[=:<]\s*(?:\\\))?\s*$/.test(lab) ? ' ' : ' = '}${valText(f)}`;
    }).join(' · ');
  }

  // The step answered most recently: its "what this means" is highlighted.
  const freshStep = () => (lastDone >= 0 && run.steps[lastDone]?.done ? lastDone : run.steps.map(s => s.done && !s.skipped).lastIndexOf(true));

  function stepHtml(step, k) {
    const st = run.steps[k], fs = formulasOf(step);
    if (st.skipped) return '';                       // the other method's step (Day 9: zero given / bisector)
    const title = H(step.title), num = run.steps.slice(0, k + 1).filter(s => !s.skipped).length;
    const deriv = step.derivation ? `<details class="deriv"><summary>Where this comes from</summary>${H(step.derivation)}</details>` : '';
    if (st.done) {
      return `<details class="card step done" data-step="${k}"${k === lastShown || query.open === 'all' ? ' open' : ''}>
        <summary><div class="head"><span class="num">✓</span><h3>${title}</h3><button class="redo" data-act="redo" data-k="${k}" title="Clear this step and answer it again (does not change your stars)">↺ Redo this step</button></div>
        <div class="do done-q">${H(step.do)}</div>
        <div class="ans">${answerSummary(step, st)}${st.revealed ? ' <span class="warn">(shown)</span>' : ''}</div>
        ${step.draws ? `<div class="drew">▸ ${H(step.draws)}</div>` : ''}
        ${level.insights?.[step.id] ? `<div class="means${k === freshStep() ? ' fresh' : ''}"><span class="means-h">What this means for the design</span>${H(level.insights[step.id])}</div>` : ''}</summary>
        ${fs.map(formulaHtml).join('')}${deriv}
        <div class="working"><div class="lbl">Working</div>${H(step.working)}</div></details>`;
    }
    if (k !== run.i) {
      return `<div class="card step locked"><div class="head"><span class="num">${num}</span><h3>${title}</h3></div></div>`;
    }
    const pend = pendingFormula(run);
    // Exam mode: the question and the answer boxes only. Formulas show in Learn mode (and on finished steps).
    const fhtml = run.mode === 'exam' ? '' : fs.map(formulaHtml).join('');
    const body = step.build ? '<div class="buildhost" data-answer></div>'
      : `<div class="fields">${(step.fields || []).map(f => (f.group ? groupHtml(f) : fieldHtml(f))).join('')}</div>`;
    const nh = (step.hints || []).length, shown = (step.hints || []).slice(0, st.hints);
    return `<div class="card step cur" data-step="${k}">
      <div class="head"><span class="num">${num}</span><h3>${title}</h3></div>
      <div class="do">${H(step.do)}</div>${fhtml}${run.mode === 'learn' ? deriv : ''}
      ${pend >= 0 ? `<p class="lockmsg">${fs[pend].sheet ? 'Exam mode: pick the line from your formula sheet to unlock the answer boxes.' : 'Exam mode: rebuild the formula from memory to unlock the answer boxes.'}</p>` : body}
      <div class="btns">${pend >= 0 || step.build ? '' : '<button class="go" data-act="check">Check</button>'}
        ${run.mode === 'exam' ? '' /* Exam mode: the same level with no help at all */ : `<button data-act="hint"${st.hints >= nh ? ' disabled' : ''}>Hint (${nh - st.hints} left)</button>
        <button data-act="show">${armShow ? 'Sure? Click again' : 'Show me'}</button>`}</div>
      <div class="feedback"></div>
      <div class="hints">${shown.map(hh => `<div>${typeof hh === 'function' ? hh(run.p, run.A) : hh}</div>`).join('')}</div></div>`;
  }

  function finishHtml() {
    const t = totals(run), rec = progress.load().levels[key] || { stars: 0 };
    const all = level.steps.flatMap(formulasOf);
    const uniq = [...new Map(all.map(f => [formulaKey(f), f])).values()];
    return `<div class="card finish">
      <h3>Level cleared${run.variant ? ` (${esc(level.params.variants[run.variant].label.toLowerCase())})` : run.seed === null ? '' : ' (new numbers)'}</h3>
      ${run.mode === 'exam' ? `<div>${starsHtml(run.stars)}</div>` : `<p class="note" style="margin-top:0">Learn mode clears the level. Stars are earned in Exam mode: the same questions, with no formulas shown.</p>`}
      <p class="mono">wrong tries ${t.wrong} · hints ${t.hints} · shown ${t.reveals} · best ${'★'.repeat(rec.stars) || 'no stars yet'}</p>
      <div class="btns">
        ${run.mode === 'learn' ? '<button class="go" data-act="exam">Now in Exam mode</button>' : '<button data-act="again">Exam again</button>'}
        <button data-act="remix"${run.mode === 'learn' ? '' : ' class="go"'}>New numbers</button>
        ${next ? `<a href="#/level/${setId}/${next.id}"><button>Next: ${labelOf(next)} →</button></a>` : ''}
      </div>
      <h3 style="margin-top:14px">What to remember</h3>
      <ul class="remember">${(level.remember || []).map(r => `<li>${r}</li>`).join('')}</ul>
      ${uniq.map(formulaHtml).join('')}
      <p class="note">The sliders under the plots are now unlocked. Break it on purpose and watch what moves.</p></div>`;
  }

  function renderLeft() {
    // Real-axis stretches start all off, so a toggle is never "empty".
    for (const f of graphFields()) if (f.type === 'segments' && raw[f.id] == null) raw[f.id] = H(f.cuts).concat([0]).map(() => false);
    const intro = level.intro ? `<div class="intro"><div class="lbl">Why this problem</div>${H(level.intro)}</div>` : '';
    const which = run.variant ? ` <span class="warn">· ${esc(level.params.variants[run.variant].label.toLowerCase())}</span>` : run.seed === null ? '' : ' <span class="warn">· new numbers</span>';
    answering = run.finished ? -1 : run.i;
    left.innerHTML = `<div class="card problem"><h3>The problem${which}</h3>${intro}${level.problem(run.p, run.A)}</div>`
      + level.steps.map(stepHtml).join('') + (run.finished ? finishHtml() : '');
    left.querySelectorAll('.buildhost').forEach(host => {
      const step = level.steps[run.i], seed = shuffle + run.i * 31 + (+host.dataset.fj || 0) * 7;
      if (host.dataset.answer != null) {
        mountBuilder(host, step.build, { seed, check: c => submitBuild(run, c), onDone: () => setTimeout(afterStep, 450) });
      } else {
        const j = +host.dataset.fj, f = formulasOf(step)[j];
        const onDone = () => { progress.recordFormula(formulaKey(f)); setTimeout(() => { renderLeft(); syncPicks(); }, 450); };
        if (f.sheet) mountSheetPick(host, f, level.sheetIndex, { seed, check: id => submitFormula(run, j, id), onDone });
        else mountBuilder(host, f, { seed, check: c => submitFormula(run, j, c), onDone });
      }
    });
    typeset(left);
    renderSheet();
  }

  function afterStep() {
    const k = answering >= 0 ? answering : run.steps.map(s => s.done && !s.skipped).lastIndexOf(true), step = level.steps[k], st = run.steps[k];
    lastDone = k;
    raw = {}; armShow = false; pickSel = null;
    if (run.finished) progress.recordLevel(key, run.stars);
    const g = Object.keys(st.graph || {});
    toast(`✓ ${H(step.draws) || 'Correct'}${g.length ? ' <span style="opacity:.75">(graph-paper precision: exact values in the step card)</span>' : ''}`);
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
      l.classList.toggle('good', !!res.results[id]);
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
    const pk = e.target.closest('[data-pick]');
    if (pk) {
      pickSel = pk.dataset.pick;
      const f = graphFields().find(x => x.id === pickSel);
      if (f && inputs[f.plot]) inputs[f.plot].useAnswer();
      syncPicks();
      return;
    }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'redo') {
      e.preventDefault();                              // the button sits in a <summary>: do not toggle the card
      if (redoStep(run, +b.dataset.k)) {
        raw = {}; armShow = false; pickSel = null;
        renderLeft(); redraw(); renderControls();
        const cur = left.querySelector('.step.cur');
        if (cur) cur.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      return;
    }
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
    if (b.dataset.mode) start(b.dataset.mode, run.seed, run.variant);
    else if (b.dataset.num === 'pdf') start(run.mode, null);
    else if (b.dataset.var) start(run.mode, null, b.dataset.var);
    else if (b.dataset.num === 'remix') start(run.mode, 1 + Math.floor(Math.random() * 1e6));
  });

  function start(mode, seed, variant = null) {
    run = startRun(level, { mode, seed, variant, config });
    raw = {}; armShow = false; lastShown = -1; pickSel = null; lastDone = -1; shuffle = 1 + Math.floor(Math.random() * 1e6);
    root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
    root.querySelector('[data-num="pdf"]').disabled = seed === null && !variant;
    root.querySelectorAll('[data-var]').forEach(b => { b.disabled = b.dataset.var === variant; });
    buildRight(); renderLeft(); redraw(); renderControls();
    window.scrollTo(0, 0);
  }

  // ?auto=all or ?auto=N plays steps with the right answers (used by the tests and for screenshots).
  function autoplay(count) {
    while (!run.finished && count-- > 0) {
      const step = level.steps[run.i];
      formulasOf(step).forEach((f, j) => { if (run.mode === 'exam') submitFormula(run, j, rightBuild(f)); });
      if (step.build) submitBuild(run, blanksOf(step.build.tex));
      else submitStep(run, rightRaw(run, step));
    }
    if (run.finished) progress.recordLevel(key, run.stars);
    renderLeft(); redraw(); renderControls();
  }

  // A link may ask for a number set this level does not have (?variant=daily): open the practice numbers instead.
  const variant = query.variant && level.params.variants?.[query.variant] ? query.variant : null;
  start(query.mode === 'exam' ? 'exam' : 'learn', query.seed ? +query.seed : null, variant);
  if (query.auto) autoplay(query.auto === 'all' ? 1e9 : +query.auto);
  if (query.sheet && panel) { panel.hidden = false; root.classList.add('withsheet'); renderSheet(); }
  const onResize = () => redraw();
  window.addEventListener('resize', onResize);
  return () => window.removeEventListener('resize', onResize);
}
