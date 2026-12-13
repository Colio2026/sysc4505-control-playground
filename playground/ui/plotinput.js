// Everything the pointer does on a canvas plot: the hover readout and crosshair, the ruler and protractor, and answering
// on the plot (place a point, drag a direction, toggle real-axis stretches, draw a sketch). Lives on a transparent canvas
// laid over the plot, so redrawing it never redraws the plot itself.
import { angleSum, gainAt } from '../core/rootlocus.js';
import { wrap180 } from '../core/complex.js';
import { nt, css } from '../kit.js';

const fmt = (x, d = 3) => nt(x, d);
const fix = (x, d) => x.toFixed(d).replace('-', '−');          // fixed decimals, with a real minus sign
const cplx = (x, y) => `${fmt(x)} ${y < 0 ? '−' : '+'} j${fmt(Math.abs(y))}`;

// api: frame() -> the plot's frame, run() -> the current run, active() -> {field, value} or null,
//      set(value) stores the answer for the active field, gauges() -> whether the live angle/gain gauges are on.
export function attachPlotInput(card, pl, api) {
  const ov = card.querySelector('canvas.over'), bar = card.querySelector('.plotbar');
  const hoverOut = card.querySelector('.hoverout'), measureOut = card.querySelector('.measureout');
  let tool = null, ruler = null, hover = null, drag = null, lastActive = null;
  const call = x => (typeof x === 'function' ? x(api.run().p, api.run().A) : x);

  // ---------- coordinates ----------
  const local = e => { const r = ov.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const toData = (f, [px, py]) => [f.invX(px), f.invY(py)];
  function snapped(f, pxy) {
    let best = null, bd = 13;
    // The ruler snaps to every marked point, and to the point the player has just placed (to measure from it).
    const act = api.active(), placed = act && act.field.type === 'point' && Array.isArray(act.value) ? [act.value] : [];
    for (const s of [...f.snaps, ...placed, ...extraSnaps()]) { const d = Math.hypot(f.X(s[0]) - pxy[0], f.Y(s[1]) - pxy[1]); if (d < bd) { bd = d; best = s; } }
    if (best) return [best[0], best[1]];
    const [x, y] = toData(f, pxy);
    return [x, Math.abs(f.Y(0) - pxy[1]) < 6 ? 0 : y];
  }
  function constrained(field, [x, y]) {
    const c = call(field.constrain);
    if (!c) return [x, y];
    if (c.x != null) return [c.x, y];
    if (c.y != null) return [x, c.y];
    if (c.circle) {                                    // slides round a circle (constant |Γ| on a Smith chart)
      const [[cx, cy], R] = c.circle, d = Math.hypot(x - cx, y - cy) || 1;
      return [cx + (R * (x - cx)) / d, cy + (R * (y - cy)) / d];
    }
    if (c.line) {
      const [[x0, y0], deg] = c.line, ux = Math.cos(deg * Math.PI / 180), uy = Math.sin(deg * Math.PI / 180);
      const t = Math.max(0, (x - x0) * ux + (y - y0) * uy);
      return [x0 + t * ux, y0 + t * uy];
    }
    return [x, y];
  }

  // Points the plot asks the ruler to snap to even though it does not mark them (plot.snaps: ctx => [[re, im], ...]).
  const extraSnaps = () => { try { return pl.snaps ? pl.snaps(api.ctx()) : []; } catch { return []; } };

  // ---------- the toolbar ----------
  const answerKind = { point: 'Place', dir: 'Aim', segments: 'Toggle', sketch: 'Draw' };
  function toolbar() {
    const act = api.active();
    const tools = [];
    if (act) tools.push(['answer', `✎ ${answerKind[act.field.type]}`]);
    if (pl.measure) tools.push(['ruler', '📏 Ruler']);
    // A step that wants an answer on this plot switches the plot to answering.
    const id = act ? act.field.id : null;
    if (id !== lastActive) { lastActive = id; if (id) tool = 'answer'; }
    if (!tools.some(t => t[0] === tool)) tool = tools.length ? tools[0][0] : null;
    const extra = act && tool === 'answer'
      ? (act.field.type === 'sketch' ? '<button data-act="undo">Undo stroke</button><button data-act="clear">Clear</button>'
        : act.field.type === 'point' || act.field.type === 'dir' ? '<button data-act="clear">Clear</button>' : '')
      : tool === 'ruler' && ruler ? '<button data-act="clearruler">Clear ruler</button>' : '';
    bar.hidden = !tools.length;
    bar.innerHTML = tools.map(([id, label]) => `<button data-tool="${id}" class="${id === tool ? 'on' : ''}">${label}</button>`).join('') + extra;
    ov.style.cursor = tool === 'answer' && act?.field.type === 'sketch' ? 'crosshair' : tool ? 'crosshair' : 'default';
  }
  bar.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const act = api.active();
    if (b.dataset.tool) tool = b.dataset.tool;
    else if (b.dataset.act === 'clearruler') ruler = null;
    else if (b.dataset.act === 'clear' && act) api.set(act.field.type === 'segments' ? act.value.map(() => false) : undefined);
    else if (b.dataset.act === 'undo' && act && Array.isArray(act.value)) api.set(act.value.slice(0, -1));
    draw();
  });

  // ---------- pointer ----------
  ov.addEventListener('pointerdown', e => {
    const f = api.frame(), act = api.active();
    if (!f || !tool) return;
    const pxy = local(e);
    if (tool === 'ruler') { const a = snapped(f, pxy); ruler = { a, b: a }; drag = 'ruler'; }
    else if (act) {
      const fld = act.field;
      if (fld.type === 'point') { api.set(constrained(fld, toData(f, pxy))); drag = 'point'; }
      else if (fld.type === 'dir') { api.set(angleTo(fld, toData(f, pxy))); drag = 'dir'; }
      else if (fld.type === 'segments') { toggle(f, fld, act.value, pxy); }
      else if (fld.type === 'sketch') { api.set([...(act.value || []), [toData(f, pxy)]]); drag = 'sketch'; }
    }
    if (drag) { try { ov.setPointerCapture(e.pointerId); } catch { /* synthetic or already-released pointer */ } }
    draw();
  });
  ov.addEventListener('pointermove', e => {
    const f = api.frame();
    if (!f) return;
    const pxy = local(e);
    hover = toData(f, pxy);
    const act = api.active();
    if (drag === 'ruler') ruler.b = snapped(f, pxy);
    else if (drag === 'point' && act) api.set(constrained(act.field, hover));
    else if (drag === 'dir' && act) api.set(angleTo(act.field, hover));
    else if (drag === 'sketch' && act && act.value?.length) {
      const strokes = act.value, last = strokes[strokes.length - 1], q = last[last.length - 1];
      if (Math.hypot(f.X(q[0]) - pxy[0], f.Y(q[1]) - pxy[1]) >= 3) { last.push(hover); api.set(strokes); }
    }
    draw();
  });
  const end = () => { drag = null; };
  ov.addEventListener('pointerup', end);
  ov.addEventListener('pointercancel', end);
  ov.addEventListener('pointerleave', () => { if (!drag) { hover = null; draw(); } });
  // Arrow keys nudge a placed point by one pixel (along its constraint).
  ov.addEventListener('keydown', e => {
    const f = api.frame(), act = api.active();
    if (!f || !act || act.field.type !== 'point' || !Array.isArray(act.value)) return;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    api.set(constrained(act.field, toData(f, [f.X(act.value[0]) + d[0], f.Y(act.value[1]) + d[1]])));
    draw();
  });

  // A direction in degrees from +real (or, with field.axis 'z' on a polar pattern, theta from +z, positive to the right).
  function angleTo(field, [x, y]) {
    const [ax, ay] = call(field.anchor), phi = Math.atan2(y - ay, x - ax) * 180 / Math.PI;
    return field.axis === 'z' ? wrap180(90 - phi) : phi;
  }
  const drawAngle = (field, v) => (field.axis === 'z' ? 90 - v : v);
  function toggle(f, field, value, [px, py]) {
    if (Math.abs(py - f.Y(0)) > 18) return;
    const x = f.invX(px), cuts = call(field.cuts), k = cuts.filter(c => c < x).length;
    const v = (value || cuts.concat([0]).map(() => false)).slice();
    v[k] = !v[k];
    api.set(v);
  }

  // ---------- readouts ----------
  function hoverText(x, y) {
    const kind = pl.hover || 'xy';
    if (kind === 's') {
      const r = Math.hypot(x, y);
      let s = `s = ${cplx(x, y)} · |s| = ${fmt(r)}`;
      if (x < 0 && r > 1e-9) {
        const th = Math.atan2(Math.abs(y), -x) * 180 / Math.PI;
        s += ` · θ = ${th.toFixed(1)}° from −real (ζ = ${(-x / r).toFixed(3)}, β = ${(90 - th).toFixed(1)}° from jω)`;
      } else if (x > 0) s += ' · right half-plane';
      const g = api.gauges();
      if (g.angle) {
        const { poles = [], zeros = [], k = 1 } = pl.loop(api.ctx());
        const ang = wrap180(angleSum(poles, zeros, [x, y])), off = Math.abs(wrap180(ang + 180));
        s += `<br><span class="gauge">Learn gauge: ∠G = ${fix(ang, 1)}° ${off < 1 ? '<b class="ok">on the locus</b>' : `(${fix(off, 1)}° off the locus)`}`
          + `${g.gain ? ` · K = ${fmt(gainAt(poles, zeros, [x, y], k))}` : ''}</span>`;
      }
      return s;
    }
    if (kind === 'gamma') {
      // A point on the Smith chart is a reflection coefficient; read Γ, the normalized impedance and the VSWR.
      const g = Math.hypot(x, y);
      if (g > 1.001) return `|Γ| = ${fmt(g)}: outside the chart (passive loads have |Γ| ≤ 1)`;
      const den = (1 - x) ** 2 + y * y, zr = (1 - x * x - y * y) / den, zi = (2 * y) / den;
      const z0 = pl.z0 ? pl.z0(api.ctx()) : null;
      return `z = ${z2(zr, zi)} · Γ = ${fmt(g)} ∠ ${fix(Math.atan2(y, x) * 180 / Math.PI, 1)}°${z0 ? ` · Z = ${cplx(zr * z0, zi * z0)} Ω` : ''} · VSWR = ${g < 0.9999 ? fmt((1 + g) / (1 - g)) : '∞'}`;
    }
    if (kind === 'polar') {
      const th = Math.atan2(x, y) * 180 / Math.PI, rr = Math.hypot(x, y);
      return `θ = ${fix(Math.abs(th), 1)}° from +z (${th >= 0 ? 'right' : 'left'} half) · |pattern| = ${fmt(rr)} of the maximum`;
    }
    if (kind === 'bode-mag') return `ω = ${fmt(x)} rad/s · ${fix(y, 2)} dB`;
    if (kind === 'bode-ph') return `ω = ${fmt(x)} rad/s · ${fix(y, 1)}°`;
    if (kind === 'time') return `t = ${fmt(x)} s · ${fmt(y)}`;
    return `x = ${fmt(x)} · y = ${fmt(y)}`;
  }

  function rulerText() {
    if (!ruler) return tool === 'ruler' ? 'Ruler and protractor: drag from one point to another. It snaps to marked points.' : '';
    const [ax, ay] = ruler.a, [bx, by] = ruler.b, len = Math.hypot(bx - ax, by - ay);
    if (len < 1e-9) return 'Ruler: drag to a second point.';
    const ang = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
    return `Ruler from (${fmt(ax)}, ${fmt(ay)}) to (${fmt(bx)}, ${fmt(by)}): <b>length ${len.toFixed(3)}</b>, <b>angle ${fix(ang, 1)}°</b> from the +real direction`;
  }

  // ---------- drawing ----------
  function draw() {
    toolbar();
    const cv = card.querySelector('canvas.main'), f = api.frame();
    const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (ov.width !== Math.round(w * dpr) || ov.height !== Math.round(h * dpr)) { ov.width = w * dpr; ov.height = h * dpr; }
    ov.style.width = w + 'px'; ov.style.height = h + 'px';
    const g = ov.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    if (!f) return;
    const X = x => f.X(x), Y = y => f.Y(y);
    g.save(); g.beginPath(); g.rect(f.L, f.Tp, f.w - f.L - f.R, f.h - f.Tp - f.B); g.clip();

    const act = api.active();
    if (act) drawAnswer(g, f, act.field, act.value, X, Y);

    if (ruler) {
      const [ax, ay] = ruler.a, [bx, by] = ruler.b, col = css('--d');
      g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2;
      g.beginPath(); g.moveTo(X(ax), Y(ay)); g.lineTo(X(bx), Y(by)); g.stroke();
      g.setLineDash([3, 3]); g.lineWidth = 1; g.beginPath(); g.moveTo(X(ax), Y(ay)); g.lineTo(X(ax) + 46, Y(ay)); g.stroke(); g.setLineDash([]);
      [[ax, ay], [bx, by]].forEach(([x, y]) => { g.beginPath(); g.arc(X(x), Y(y), 3.5, 0, 7); g.fill(); });
    }

    if (hover) {
      g.strokeStyle = css('--muted'); g.globalAlpha = 0.55; g.lineWidth = 1; g.setLineDash([2, 3]);
      const [hx, hy] = hover;
      g.beginPath(); g.moveTo(X(hx), f.Tp); g.lineTo(X(hx), f.h - f.B); g.moveTo(f.L, Y(hy)); g.lineTo(f.w - f.R, Y(hy)); g.stroke();
      if (pl.hover === 's' && hx < 0) { g.setLineDash([]); g.globalAlpha = 0.35; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(hx), Y(hy)); g.stroke(); }
      g.setLineDash([]); g.globalAlpha = 1;
    }
    g.restore();

    hoverOut.innerHTML = hover ? hoverText(hover[0], hover[1]) : `<span class="note">${pl.hover === 's' ? 'Hover to read s, |s| and the angle from the origin.' : 'Hover to read values off the plot.'}</span>`;
    measureOut.innerHTML = tool === 'ruler' || !act ? rulerText() : answerText(act.field, act.value);
  }

  // A point on the Smith chart is a reflection coefficient: say it as Γ (size and angle) and as z.
  function gammaText(x, y) {
    const den = (1 - x) ** 2 + y * y, zr = (1 - x * x - y * y) / den, zi = (2 * y) / den;
    return `z = ${z2(zr, zi)} · Γ = ${fmt(Math.hypot(x, y))} ∠ ${fix(Math.atan2(y, x) * 180 / Math.PI, 1)}°`;
  }
  // z = r + jx to two decimals: the precision the chart's printed numbers can be read to.
  function z2(zr, zi) {
    return `${zr.toFixed(2)} ${zi < 0 ? '−' : '+'} j${Math.abs(zi).toFixed(2)}`;
  }

  function answerText(field, value) {
    if (field.type === 'point') {
      if (!Array.isArray(value)) return 'Click on the plot to place it. Drag to adjust; arrow keys nudge it.';
      const bode = (pl.hover || '').startsWith('bode');
      const k = field.compare === 'x' ? `${bode ? 'ω' : 'σ'} = ${fmt(value[0])}${bode ? ' rad/s' : ''}`
        : field.compare === 'y' ? (pl.hover === 'bode-ph' ? `${fix(value[1], 1)}°` : pl.hover === 'bode-mag' ? `${fix(value[1], 2)} dB` : fmt(value[1]))
          : pl.hover === 'gamma' ? gammaText(value[0], value[1])
            : `s = ${cplx(value[0], value[1])}`;
      const pr = protractorAngle(field, value);
      return `Placed: <b>${k}</b>${pr == null ? '' : ` · protractor: <b>${pr.toFixed(1)}°</b> from the reference line`}`;
    }
    if (field.type === 'dir') return typeof value === 'number' ? (field.axis === 'z' ? `Arrow at <b>θ = ${fix(Math.abs(value), 1)}°</b> from the +z axis` : `Arrow at <b>${fix(value, 1)}°</b> from the +real direction`) : 'Click and drag from anywhere to aim the arrow.';
    if (field.type === 'segments') {
      const n = (value || []).filter(Boolean).length;
      return `Click on the real axis to switch a stretch on or off. ${n} on.`;
    }
    if (field.type === 'sketch') {
      const n = (value || []).length;
      return n ? `${n} stroke${n === 1 ? '' : 's'} drawn. Draw every branch, then Check.` : 'Draw the locus with the mouse: hold the button down and trace each branch.';
    }
    return '';
  }

  // field.rays: (p, A) => the poles (and zeros, with {zero: true}) to draw rays from. Learn mode only.
  function learnRays(field, tip) {
    if (!field.rays || !tip || api.run().mode !== 'learn') return null;
    const rays = call(field.rays).map(q => {
      const from = Array.isArray(q) ? q : q.at, ang = Math.atan2(tip[1] - from[1], tip[0] - from[0]) * 180 / Math.PI;
      return { from, ang, zero: !!q.zero };
    });
    return { rays, total: rays.reduce((s, r) => s + (r.zero ? -r.ang : r.ang), 0) };
  }

  function protractorAngle(field, value) {
    const pr = call(field.protractor);
    if (!pr || !Array.isArray(value)) return null;
    const a1 = Math.atan2(pr.ref[1] - pr.at[1], pr.ref[0] - pr.at[0]), a2 = Math.atan2(value[1] - pr.at[1], value[0] - pr.at[0]);
    return Math.abs(wrap180((a2 - a1) * 180 / Math.PI));
  }

  function drawAnswer(g, f, field, value, X, Y) {
    const blue = css('--a'), orange = css('--b'), purple = css('--d');
    if (field.type === 'point') {
      const c = call(field.constrain);
      g.strokeStyle = purple; g.globalAlpha = 0.5; g.lineWidth = 1.5; g.setLineDash([6, 4]);
      if (c?.y != null) { g.beginPath(); g.moveTo(f.L, Y(c.y)); g.lineTo(f.w - f.R, Y(c.y)); g.stroke(); }
      if (c?.x != null) { g.beginPath(); g.moveTo(X(c.x), f.Tp); g.lineTo(X(c.x), f.h - f.B); g.stroke(); }
      if (c?.line) {
        const [[x0, y0], deg] = c.line, L = 1e3, ux = Math.cos(deg * Math.PI / 180), uy = Math.sin(deg * Math.PI / 180);
        g.beginPath(); g.moveTo(X(x0), Y(y0)); g.lineTo(X(x0 + L * ux), Y(y0 + L * uy)); g.stroke();
      }
      g.setLineDash([]); g.globalAlpha = 1;
      const pr = call(field.protractor), tip = Array.isArray(value) ? value : hover ? constrained(field, hover) : null;
      if (pr && tip) {
        g.strokeStyle = purple; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(X(pr.at[0]), Y(pr.at[1])); g.lineTo(X(pr.ref[0]), Y(pr.ref[1])); g.stroke();
        g.setLineDash([5, 3]); g.beginPath(); g.moveTo(X(pr.at[0]), Y(pr.at[1])); g.lineTo(X(tip[0]), Y(tip[1])); g.stroke(); g.setLineDash([]);
        const a1 = Math.atan2(-(pr.ref[1] - pr.at[1]), pr.ref[0] - pr.at[0]), a2 = Math.atan2(-(tip[1] - pr.at[1]), tip[0] - pr.at[0]);
        let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        g.beginPath(); g.arc(X(pr.at[0]), Y(pr.at[1]), 34, -a1, -a1 - d, d > 0); g.stroke();
        g.fillStyle = purple; g.font = '12px "JetBrains Mono", Consolas, monospace';
        g.fillText(`${Math.abs(d * 180 / Math.PI).toFixed(1)}°`, X(pr.at[0]) + 40 * Math.cos(-a1 - d / 2) - 14, Y(pr.at[1]) + 40 * Math.sin(-a1 - d / 2) + 4);
      }
      // Learn mode only: the protractor work done for you, rays from each pole with their angles (field.rays).
      const sum = learnRays(field, tip);
      if (sum) {
        g.font = '11px "JetBrains Mono", Consolas, monospace';
        for (const r of sum.rays) {
          g.strokeStyle = blue; g.globalAlpha = 0.8; g.lineWidth = 1.2; g.setLineDash([5, 3]);
          g.beginPath(); g.moveTo(X(r.from[0]), Y(r.from[1])); g.lineTo(X(tip[0]), Y(tip[1])); g.stroke(); g.setLineDash([]);
          g.globalAlpha = 1; g.fillStyle = blue; g.fillText(`${r.ang.toFixed(1)}°`, X(r.from[0]) + 4, Y(r.from[1]) + 16);
        }
        g.fillStyle = Math.abs(sum.total - 180) < 1 ? css('--c') : blue; g.font = '12px "JetBrains Mono", Consolas, monospace';
        g.fillText(`Σ angles = ${sum.total.toFixed(1)}° (need 180°)`, f.L + 8, f.Tp + 16);
      }
      if (Array.isArray(value)) {
        g.strokeStyle = orange; g.fillStyle = orange; g.lineWidth = 2;
        g.beginPath(); g.arc(X(value[0]), Y(value[1]), 8, 0, 7); g.stroke();
        g.beginPath(); g.arc(X(value[0]), Y(value[1]), 2.5, 0, 7); g.fill();
      }
    } else if (field.type === 'dir') {
      const [ax, ay] = call(field.anchor);
      const arrow = (deg, col, alpha) => {
        const r = 70, t = deg * Math.PI / 180, x0 = X(ax), y0 = Y(ay), x1 = x0 + r * Math.cos(t), y1 = y0 - r * Math.sin(t);
        g.globalAlpha = alpha; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        const th = Math.atan2(y1 - y0, x1 - x0);
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - 10 * Math.cos(th - 0.4), y1 - 10 * Math.sin(th - 0.4)); g.lineTo(x1 - 10 * Math.cos(th + 0.4), y1 - 10 * Math.sin(th + 0.4)); g.closePath(); g.fill();
        g.globalAlpha = 1;
      };
      g.strokeStyle = purple; g.setLineDash([3, 3]); g.lineWidth = 1;
      g.beginPath(); g.moveTo(X(ax), Y(ay)); field.axis === 'z' ? g.lineTo(X(ax), Y(ay) - 50) : g.lineTo(X(ax) + 50, Y(ay)); g.stroke(); g.setLineDash([]);
      if (hover && typeof value !== 'number') arrow(drawAngle(field, angleTo(field, hover)), orange, 0.35);
      if (typeof value === 'number') {
        arrow(drawAngle(field, value), orange, 1);
        g.fillStyle = orange; g.font = '12px "JetBrains Mono", Consolas, monospace';
        g.fillText(field.axis === 'z' ? `θ = ${fix(Math.abs(value), 1)}°` : `${fix(value, 1)}°`, X(ax) + 12, Y(ay) - 10);
      }
    } else if (field.type === 'segments') {
      const cuts = call(field.cuts), ends = [f.xr[0] - 1e3, ...cuts, f.xr[1] + 1e3], v = value || [];
      for (let k = 0; k < ends.length - 1; k++) {
        const on = !!v[k], under = hover && Math.abs(Y(hover[1]) - Y(0)) < 18 && hover[0] > ends[k] && hover[0] < ends[k + 1];
        g.strokeStyle = on ? blue : css('--muted'); g.globalAlpha = on ? 1 : under ? 0.6 : 0.18; g.lineWidth = on ? 6 : 6;
        g.beginPath(); g.moveTo(X(ends[k]) + 4, Y(0)); g.lineTo(X(ends[k + 1]) - 4, Y(0)); g.stroke();
      }
      g.globalAlpha = 1;
    } else if (field.type === 'sketch') {
      g.strokeStyle = blue; g.lineWidth = 2.5; g.lineJoin = 'round'; g.lineCap = 'round';
      for (const s of value || []) {
        g.beginPath();
        s.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
        if (s.length === 1) g.lineTo(X(s[0][0]) + 0.1, Y(s[0][1]));
        g.stroke();
      }
    }
  }

  return {
    draw,
    useAnswer() { if (api.active()) { tool = 'answer'; draw(); } },
    reset() { ruler = null; hover = null; drag = null; tool = null; lastActive = null; },
  };
}
