// Time response of num(s)/den(s) to an input u(t), zero initial conditions (RK4 on the controllable form).
// The transfer function must be proper (degree of num <= degree of den).
export function sim(num, den, u, tEnd, N = 2400) {
  const a = den.map(x => x / den[0]), n = a.length - 1;
  const b = new Array(n + 1).fill(0);
  num.forEach((x, i) => { b[n + 1 - num.length + i] = x / den[0]; });
  const d = b[0], cc = [];
  for (let k = 1; k <= n; k++) cc[k] = b[k] - a[k] * d;
  const f = (x, t) => {
    const dx = new Array(n);
    for (let i = 0; i < n - 1; i++) dx[i] = x[i + 1];
    let s = u(t);
    for (let k = 1; k <= n; k++) s -= a[k] * x[n - k];
    dx[n - 1] = s;
    return dx;
  };
  const out = (x, t) => { let y = d * u(t); for (let k = 1; k <= n; k++) y += cc[k] * x[n - k]; return y; };
  let x = new Array(n).fill(0);
  const dt = tEnd / N, T = [], Y = [];
  for (let i = 0; i <= N; i++) {
    const t = i * dt;
    T.push(t); Y.push(out(x, t));
    const k1 = f(x, t), k2 = f(x.map((v, j) => v + dt / 2 * k1[j]), t + dt / 2),
      k3 = f(x.map((v, j) => v + dt / 2 * k2[j]), t + dt / 2), k4 = f(x.map((v, j) => v + dt * k3[j]), t + dt);
    x = x.map((v, j) => v + dt / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
  }
  return { T, Y };
}
