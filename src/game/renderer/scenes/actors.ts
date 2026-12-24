// The people and the lamp, as the pictures of the story need them.

import { Brush } from '../brush';
import { CAST, hand, type Act } from '../cast';
import { drawFolk, type Folk, type FolkPose, type Mood } from '../folk';
import { LIMP, paintPuppet, REST, SKIN, type Pose } from '../theatre/puppet';
import { glow, TAU, type C } from '../stagecraft';

export { LIMP, REST, type Folk, type Mood, type Pose };

/** Feet at (x, y), 120 · s units tall. */
export function person(c: C, who: Folk, x: number, y: number, s: number, t: number, facing: 1 | -1 = 1, o: Omit<FolkPose, 'facing'> = {}): void {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  drawFolk(c, who, 'theatre', 0, 0, t, { facing, ...o });
  c.restore();
}

/** Only the outline of somebody, cut in black card. */
export function outline(c: C, who: Folk, x: number, y: number, s: number, t: number, facing: 1 | -1 = 1): void {
  c.save();
  c.filter = 'brightness(0.06)';
  person(c, who, x, y, s, t, facing);
  c.restore();
}

/** A face alone, very close: centre at (x, y), about 110 · s tall. */
export function closeFace(c: C, who: Folk, x: number, y: number, s: number, turn: number, act: Partial<Act> & { t: number }, flip = 1): void {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(s * flip, s);
  CAST[who].head(new Brush(c, 'theatre', undefined, Math.max(0.5, 1.7 / s)), { talk: 0, shut: false, mood: 'plain', gaze: [0, 0], ...act });
  c.restore();
}
/** Opens and shuts by itself. */
export const blink = (t: number, k: number): boolean => (t + k * 1.3) % 3.4 < 0.13;

/** A hand and its sleeve, coming from (x0, y0). */
export function arm(c: C, x: number, y: number, a: number, s: number, sleeve: string, skin: string, pose: 'grip' | 'open' | 'point' | 'pinch' | 'rest', o: { cuff?: string; length?: number; flip?: number; bend?: number } = {}): void {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s * (o.flip ?? 1));
  const b = new Brush(c, 'theatre', undefined, Math.max(0.7, 2.4 / s));
  const L = o.length ?? 200;
  const bend = o.bend ?? 0;
  b.limb([sleeve, 'K', 'k'], [-L, bend, 46, -L * 0.45, bend * 0.4, 36, -14, 0, 23], { shade: 9, rim: 3 });
  b.limb([o.cuff ?? '#f0e6cf', 'W', 'p'], [-17, 0, 25, -6, 0, 23], { shade: 4 });
  hand(b, [skin, 'W', 'p'], 0, 0, 0, pose, 1.15);
  c.restore();
}

/** The lamp and her body: feet at (x, y). */
export function nova(c: C, x: number, y: number, s: number, t: number, o: { pose?: Partial<Pose>; bulb?: number; light?: number; strings?: number; facing?: 1 | -1; limp?: boolean; n?: number } = {}): void {
  const bulb = o.bulb ?? 1;
  const pose: Pose = { ...(o.limp ? LIMP : REST), ...o.pose };
  c.save();
  c.translate(x, y - 21.5 * s);
  const up = o.strings ?? 0;
  if (up > 0) {
    c.strokeStyle = 'rgba(240,226,196,0.6)';
    c.lineWidth = 1.7;
    c.beginPath();
    for (const [dx, dy, tx] of [[0, -42, 0], [-13, -8, -34], [13, -8, 34]]) {
      c.moveTo(dx * s, dy * s);
      c.lineTo(tx * s * 0.8, (dy - 40) * s * 1.2 - up);
    }
    c.stroke();
  }
  c.scale(s * (o.facing ?? 1), s);
  glow(c, 0, -22, 78, '255,206,120', 0.5 * (o.light ?? bulb));
  paintPuppet(c, pose, SKIN(bulb, true), bulb, { spin: t, eyes: { x: 0.5, y: 0.1, open: bulb > 0.3 ? 1 : 0.1, kind: 'plain' } });
  c.restore();
}

/** A paper label on a string. */
export function label(c: C, x: number, y: number, s: number, text: string, a = 0): void {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s);
  const b = new Brush(c, 'theatre', undefined, 1.2);
  b.stroke([0, -26, 0, -8], 1.6, '#2a1a14', 1);
  b.solid(['#efe2c2', 'W', 'p'], [-14, -6, -8, -13, 8, -13, 14, -6, 14, 17, -14, 17], { shade: 3 });
  c.fillStyle = '#2a1616';
  c.beginPath();
  c.arc(0, -8, 1.8, 0, TAU);
  c.fill();
  c.font = '20px "League Gothic", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 0, 6);
  c.restore();
}
