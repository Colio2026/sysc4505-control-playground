// Small DOM helpers: build elements, typeset math, toast, stars.
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

// MathJax loads async; typeset calls are chained so they never overlap.
let chain = null;
function ready() {
  return new Promise(res => {
    const t = () => (window.MathJax && window.MathJax.typesetPromise ? window.MathJax.startup.promise.then(res) : setTimeout(t, 40));
    t();
  });
}
export function typeset(node) {
  chain = (chain || ready()).then(() => (node.isConnected ? window.MathJax.typesetPromise([node]) : null))
    .catch(e => { console.warn('typeset', e); });
  return chain;
}
export function forgetMath() {
  chain = (chain || ready()).then(() => window.MathJax.typesetClear()).catch(() => {});
}

let toastTimer = null;
export function toast(msg) {
  const t = document.getElementById('toast');
  t.innerHTML = msg;
  t.classList.add('on');
  typeset(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 2600);
}

export const starsHtml = n => `<span class="stars">${'<b>★</b>'.repeat(n)}${'★'.repeat(3 - n)}</span>`;

// How a level is named on screen: "Day 7" for the SYSC daily problems, "Problem 2.3" for a numbered problem set,
// and the label as it is ("A5 Q4") when it does not start with a digit.
export const labelOf = entry => (entry.label ? (/^\d/.test(entry.label) ? `Problem ${entry.label}` : entry.label) : `Day ${entry.day}`);
