// Assignment 1, shared by a1a (the reduction) and a1bcd (Bode, sine and step response).
// The simulation diagram of Assignment 1, drawn at each stage of its reduction, and H(s) as polynomials.
import { dg, pmul } from '../../playground/kit.js';

// H(s) = (s + 1) / ((s^2 + a1 s + a2)(s + a3))
export const quad = p => [1, p.a1, p.a2];
export const tfNum = () => [1, 1];
export const tfDen = p => pmul(quad(p), [1, p.a3]);

// stage 0: the assignment's diagram. 1: the e branch moved in front of the first integrator (front block s + 1).
// 2: the a1 loop reduced. 3: the a2 loop reduced. 4: the a3 loop reduced. 5: one block.
export function simDiagram(stage = 0) {
  const { svgOpen, svgClose, block, sumj, wire, txt, dot } = dg, y = 50;
  const I = (cx, o = {}) => block(cx, y, '∫', { w: 36, h: 38, ...o });
  const lbl = (x, s) => txt(x, y - 9, s, { size: 12 });
  let s = txt(6, y + 5, 'e(t)', { anchor: 'start' });

  // The output stage (x2 -> summing junction -> integrator -> y, a3 fed back), shared by stages 0 to 2.
  const outStage = () => {
    const i3 = I(435), a3 = block(435, 108, 'a₃');
    return sumj(380, y, { l: '+', b: '−' }) + wire([[391, y], [i3.l, y]]) + i3.svg + wire([[i3.r, y], [532, y]]) + dot(495, y) + lbl(512, 'y')
      + txt(538, y + 5, 'y(t)', { anchor: 'start' }) + wire([[495, y], [495, 108], [a3.r, 108]]) + a3.svg + wire([[a3.l, 108], [380, 108], [380, y + 11]]);
  };
  // The lower-left junction that adds the a1 and a2 paths (entries from the right and from below, both +).
  const lowerSum = (x, yy) => sumj(x, yy) + txt(x + 18, yy - 6, '+', { size: 12 }) + txt(x - 9, yy + 24, '+', { size: 12 });

  if (stage === 0) {
    const i1 = I(145), i2 = I(290), a1 = block(175, 108, 'a₁'), a2 = block(175, 162, 'a₂');
    s += wire([[36, y], [79, y]]) + dot(52, y) + wire([[52, y], [52, 14], [215, 14], [215, y - 11]]);
    s += sumj(90, y, { l: '+', b: '−' }) + wire([[101, y], [i1.l, y]]) + i1.svg + wire([[i1.r, y], [204, y]]) + txt(182, y + 17, 'x₁', { size: 12 });
    s += sumj(215, y) + txt(198, y - 7, '+', { size: 12 }) + txt(231, y - 16, '+', { size: 12 });
    s += wire([[226, y], [i2.l, y]]) + i2.svg + dot(250, y) + wire([[i2.r, y], [369, y]]) + dot(345, y) + lbl(326, 'x₂');
    s += wire([[250, y], [250, 108], [a1.r, 108]]) + a1.svg + wire([[a1.l, 108], [101, 108]]) + lowerSum(90, 108);
    s += wire([[345, y], [345, 162], [a2.r, 162]]) + a2.svg + wire([[a2.l, 162], [90, 162], [90, 119]]);
    s += wire([[90, 97], [90, y + 11]]) + outStage();
    return svgOpen(580, 182) + s + svgClose;
  }
  const front = block(84, y, 's + 1', { cls: stage === 1 ? 'hi' : '' });
  s += wire([[36, y], [front.l, y]]) + front.svg;
  if (stage === 1) {
    const i1 = I(205), i2 = I(290), a1 = block(205, 108, 'a₁'), a2 = block(230, 162, 'a₂');
    s += wire([[front.r, y], [139, y]]) + sumj(150, y, { l: '+', b: '−' }) + wire([[161, y], [i1.l, y]]) + i1.svg;
    s += wire([[i1.r, y], [i2.l, y]]) + dot(250, y) + txt(250, y - 22, 'x₁+e', { size: 12 }) + i2.svg + wire([[i2.r, y], [369, y]]) + dot(345, y) + lbl(326, 'x₂');
    s += wire([[250, y], [250, 108], [a1.r, 108]]) + a1.svg + wire([[a1.l, 108], [161, 108]]) + lowerSum(150, 108);
    s += wire([[345, y], [345, 162], [a2.r, 162]]) + a2.svg + wire([[a2.l, 162], [150, 162], [150, 119]]);
    s += wire([[150, 97], [150, y + 11]]) + outStage();
    return svgOpen(580, 182) + s + svgClose;
  }
  if (stage === 2) {
    const bA = block(216, y, { n: '1', d: 's + a₁' }, { cls: 'hi' }), bB = block(292, y, { n: '1', d: 's' }), a2 = block(250, 118, 'a₂');
    s += wire([[front.r, y], [139, y]]) + sumj(150, y, { l: '+', b: '−' }) + wire([[161, y], [bA.l, y]]) + bA.svg + wire([[bA.r, y], [bB.l, y]]) + bB.svg;
    s += wire([[bB.r, y], [369, y]]) + dot(345, y) + lbl(330, 'x₂');
    s += wire([[345, y], [345, 118], [a2.r, 118]]) + a2.svg + wire([[a2.l, 118], [150, 118], [150, y + 11]]) + outStage();
    return svgOpen(580, 140) + s + svgClose;
  }
  const bM = block(216, y, { n: '1', d: 's² + a₁s + a₂' }, { cls: stage === 3 ? 'hi' : '' });
  s += wire([[front.r, y], [bM.l, y]]) + bM.svg;
  if (stage === 3) {
    s += wire([[bM.r, y], [369, y]]) + lbl(330, 'x₂') + outStage();
    return svgOpen(580, 130) + s + svgClose;
  }
  if (stage === 4) {
    const bO = block(338, y, { n: '1', d: 's + a₃' }, { cls: 'hi' });
    s += wire([[bM.r, y], [bO.l, y]]) + bO.svg + wire([[bO.r, y], [420, y]]) + txt(426, y + 5, 'y(t)', { anchor: 'start' });
    return svgOpen(470, 84) + s + svgClose;
  }
  const one = txt(6, y + 5, 'e(t)', { anchor: 'start' }), b = block(200, y, { n: 's + 1', d: '(s² + a₁s + a₂)(s + a₃)' }, { cls: 'hi' });
  return svgOpen(420, 84) + one + wire([[36, y], [b.l, y]]) + b.svg + wire([[b.r, y], [360, y]]) + txt(366, y + 5, 'y(t)', { anchor: 'start' }) + svgClose;
}
