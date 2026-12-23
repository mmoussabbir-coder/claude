// The one who crossed: Suzanne, twenty-three, in the dress Pélagie made. In colour, or cut in black card.

import { Brush, type Mat } from '../brush';
import { cheek, eye, hand, type Act } from '../cast';
import { type C } from '../stagecraft';

export interface Stance {
  /** Arms: angle above the horizontal, left and right (radians). */
  arms?: readonly [number, number];
  /** How far the elbows give. */
  soft?: number;
  /** Feet: -1…1, one before the other. */
  step?: number;
  /** One foot off the ground. */
  lift?: number;
  /** Where the hair and the hem are blown. */
  wind?: number;
  head?: number;
  barefoot?: boolean;
  shadow?: boolean;
  act?: Partial<Act>;
}
const NIGHT: Mat = ['#170d10', 'K', 'k'];

export function acrobat(c: C, x: number, y: number, s: number, tilt: number, o: Stance = {}): void {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(s, s);
  const b = new Brush(c, 'theatre', undefined, Math.max(0.6, 1.6 / Math.max(0.6, s)));
  const flat = o.shadow ? { shade: 0, rim: 0, line: 0.4 } : {};
  const k = (m: string): Mat => (o.shadow ? NIGHT : [m, 'K', 'k']);
  const [skin, dress, sash, hair, shoe, tights] = [k('#edc29c'), k('#e6a93e'), k('#b8342a'), k('#4a2a24'), k('#c4311f'), k('#f0dfca')];
  const step = o.step ?? 0.4;
  const lift = o.lift ?? 0;
  const wind = o.wind ?? 0;
  const [al, ar] = o.arms ?? [0.12, 0.12];
  const soft = o.soft ?? 0.25;
  const leg = (sx: number, dx: number, up: number, bare: boolean): void => {
    const fx = dx;
    const fy = -4 - up;
    b.limb(tights, [sx, -108, 17, (sx + fx) / 2 + 4 + up * 0.3, -56 - up * 0.7, 13, fx, fy - 6, 8], { shade: 4, ...flat });
    b.blob(bare ? skin : shoe, [fx - 6, fy - 9, fx + 5, fy - 9, fx + 13, fy - 1, fx + 22, fy + 4, fx + 2, fy + 5, fx - 7, fy + 3], { shade: 2, ...flat });
  };
  const arm = (side: number, a: number): void => {
    const ex = side * (20 + Math.cos(a) * 34);
    const ey = -172 - Math.sin(a) * 34 + soft * 12;
    const hx = ex + side * Math.cos(a + soft * 0.9) * 36;
    const hy = ey - Math.sin(a + soft * 0.9) * 36;
    b.limb(skin, [side * 17, -174, 13, ex, ey, 11, hx, hy, 8], { shade: 3, ...flat });
    if (o.shadow) b.egg(skin, hx, hy, 6, 5, 0, flat);
    else { c.save(); c.translate(hx, hy); c.scale(side, 1); hand(b, skin, 0, 0, -a - soft * 0.5, a < -0.6 ? 'rest' : 'open', 0.52); c.restore(); }
  };
  leg(-6, -4 - step * 22, 0, false);
  leg(6, 4 + step * 26, lift * 34, Boolean(o.barefoot));
  arm(-1, al);
  arm(1, ar);
  // A long neck, a straight back: she learned early not to look at her feet.
  b.limb(skin, [0, -176, 11, 1, -196, 9], { shade: 3, ...flat });
  b.blob(dress, [-17, -180, -8, -174, 0, -170, 8, -174, 17, -180, 19, -152, 13, -128, 30, -106, 46 + wind * 6, -76, 52 + wind * 12, -58, 52 + wind * 12, -58, 34 + wind * 10, -64, 17 + wind * 8, -54, 0 + wind * 7, -62, -17 + wind * 7, -54, -34 + wind * 8, -64, -52 + wind * 8, -56, -52 + wind * 8, -56, -44, -78, -30, -106, -13, -128, -19, -152], { shade: 9, rim: 3, ...flat });
  if (!o.shadow) for (const p of [[-8, -120, -18 + wind * 3, -90, -24 + wind * 7, -62], [2, -120, 2 + wind * 3, -90, 4 + wind * 7, -62], [10, -120, 24 + wind * 3, -90, 34 + wind * 9, -66]]) b.stroke(p, 2.4, '#94601c', 0.1);
  b.blob(sash, [-14, -134, 14, -134, 15, -124, 0, -120, -15, -124], { shade: 2, ...flat });
  b.blob(sash, [-12, -128, -20 + wind * 8, -104, -14 + wind * 18, -76, -26 + wind * 18, -78, -27 + wind * 6, -104, -17, -128], { shade: 2, ...flat });
  // The head
  c.translate(1, -210);
  c.rotate(o.head ?? 0);
  c.scale(0.36, 0.36);
  young(new Brush(c, 'theatre', undefined, 2.6), { t: 0, talk: 0, shut: false, mood: 'plain', gaze: [0.2, 0.2], ...o.act }, wind, o.shadow);
  c.restore();
}

/** Her face at twenty-three: about 100 units tall, centred. The same nose as the lady with the umbrella. */
export function young(b: Brush, a: Act, wind = 0, shadow = false): void {
  const flat = shadow ? { shade: 0, rim: 0, line: 0.4 } : {};
  const skin: Mat = shadow ? NIGHT : ['#f0c8a4', 'W', 'p'];
  const hair: Mat = shadow ? NIGHT : ['#4a2a24', 'K', 'k'];
  b.blob(hair, [-34, -20, -40, -52, -10, -74, 26, -68, 44, -38, 38, -4, 24, 8, -22, 12], { shade: 9, rim: 3, ...flat });
  b.egg(hair, -20, -70, 23, 19, -0.4, { shade: 7, rim: 3, ...flat });
  b.blob(hair, [-34, -10, -46 - wind * 8, 8, -50 - wind * 20, 30, -44 - wind * 22, 30, -36 - wind * 4, 12, -28, 2], { shade: 2, ...flat });
  if (shadow) { b.egg(skin, 6, -8, 32, 42, 0, flat); return; }
  const f = b.blob(skin, [-24, -26, -4, -46, 22, -42, 35, -24, 36, -6, 34, 12, 26, 28, 14, 39, 2, 38, -13, 27, -23, 10, -27, -8], { shade: 7, rim: 2.4 });
  b.inside(f, () => { cheek(b, -6, 12, 17); cheek(b, 30, 10, 14); });
  b.blob(skin, [-24, -8, -34, -14, -36, -2, -30, 8, -23, 6], { shade: 2.4 });
  eye(b, 2, -8, 9.4, a, 0.1, 0.03, skin);
  eye(b, 27, -9, 8, a, 0.1, -0.03, skin);
  // Paint for the last row: a long line at the corner of each eye.
  if (!a.shut) {
    b.stroke([-6, -10, -13, -15], 2.2, b.dark, 0.2);
    b.stroke([34, -11, 39, -15], 1.8, b.dark, 0.2);
  }
  const up = a.mood === 'worry' || a.mood === 'sad' ? 3 : 0;
  b.stroke([-9, -23 + up * 0.4, 0, -28 - up * 0.4, 11, -26 - up], 3.2, '#4a2a24', 0.2);
  b.stroke([22, -26 - up, 29, -28 - up * 0.4, 36, -23 + up * 0.4], 3, '#4a2a24', 0.2);
  b.blob(skin, [16, -8, 19, -9, 25, 3, 28, 9, 24, 12, 17, 11, 15, 5], { shade: 2, line: 0.7 });
  const o = a.talk * 8;
  const lip: Mat = ['#b8403a', 'R', 'r'];
  if (o > 0.5) { b.blob(['#6a1a24', 'K', 'k'], [6, 21, 14, 19, 22, 21, 20, 24 + o, 14, 25 + o, 8, 24 + o], { shade: 0, rim: 0, line: 0.8 }); b.stroke([6, 21, 10, 19, 14, 20, 18, 19, 22, 21], 2.6, '#b8403a', 0.5); }
  else b.blob(lip, a.mood === 'worry' || a.mood === 'sad' ? [6, 24, 10, 20.6, 14, 21.6, 18, 20.4, 22, 23.4, 14, 26] : [5, 21, 10, 19.4, 14, 20.8, 18, 19.2, 23, 20, 14, 25.4], { shade: 0, rim: 0, line: 0.5 });
  b.blob(hair, [-28, -14, -32, -44, -8, -62, 22, -58, 40, -36, 40, -16, 40, -16, 30, -34, 14, -38, 14, -38, 4, -28, -12, -24, -22, -10], { shade: 5, rim: 2.6 });
  b.stroke([-20, -40, 0, -52, 22, -48], 2.4, '#7a4c3c');
  b.egg(['#d9a441', 'B', 'p'], -30, 12, 4.4, 4.4, 0, { shade: 1 });
}
