// Complex numbers as [re, im] pairs.
export const C = (re, im = 0) => [re, im];
export const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const csub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const cdiv = (a, b) => {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
};
export const cabs = a => Math.hypot(a[0], a[1]);
export const carg = a => Math.atan2(a[1], a[0]);
export const deg = r => r * 180 / Math.PI;
export const rad = d => d * Math.PI / 180;
// Wrap an angle in degrees into (-180, 180].
export const wrap180 = d => {
  const x = ((d + 180) % 360 + 360) % 360 - 180;
  return x === -180 ? 180 : x;
};
