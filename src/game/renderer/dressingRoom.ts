// The mirror of the dressing room: a table with its bulbs, a rail of clothes, and Nova trying a costume on.

import type { CostumeId } from '../doublure/wardrobe';
import type { GameStyle } from '../style';
import { drawNova as printNova, STAND } from './affiche/nova';
import { Brush, type Mat } from './brush';
import { drawNova as inkNova } from './encre/nova';
import type { Air } from './costumes';
import { groundOf } from './playerFigures';
import { paintPuppet, REST, SKIN } from './theatre/puppet';

type C = CanvasRenderingContext2D;

/** Her, alone, standing with what she tries on; `s` 1 is her size in the game. */
export function drawDressed(c: C, look: GameStyle, id: CostumeId | null, x: number, y: number, s: number, t: number): void {
  // She breathes, and turns to look at her other side now and then.
  const turn = Math.sin(t * 0.55) > 0.72 ? -1 : 1;
  const breath = Math.sin(t * 2.1);
  const air: Air = { t, wind: 0.08 + breath * 0.05, fall: 0, behind: Math.sin(t * 0.55) < -0.6 };
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  if (look === 'affiche') printNova(c, { ...STAND, headY: STAND.headY + breath * 0.5 }, 0, 0, turn, 1, { robe: id ? { id, air } : null });
  else if (look === 'encre') {
    inkNova(c, 0, 0, { facing: turn, flip: 1, tilt: 0, state: 'idle', run: 0, vx: 0, vy: 0, sx: 1, sy: 1, dash: true, charge: false, time: t, take: 0, robe: id, behind: air.behind }, '#fffdf3');
  } else {
    c.scale(turn, 1);
    paintPuppet(c, { ...REST, head: -0.12 + breath * 0.03, bob: breath * 0.4, ab: [0.2 + breath * 0.05, -0.2] }, SKIN(1, true), 1, { robe: id ? { id, air } : null, straight: [turn, 1] });
  }
  c.restore();
}

const WOOD: Mat = ['#8a5a34', 'R', 'p'];
const TABLE: Mat = ['#5e3a24', 'K', 'k'];
const CLOTHS: Mat[] = [['#a3352b', 'R', 'r'], ['#2f5a63', 'B', 'p'], ['#d6a441', 'W', 'p'], ['#5a3a5c', 'K', 'k'], ['#e8d9b8', 'W', 'p']];

export function drawMirror(c: C, look: GameStyle, w: number, h: number, id: CostumeId | null, t: number): void {
  const b = new Brush(c, look, undefined, 1.4);
  const ground = groundOf(look);
  c.fillStyle = ground;
  c.fillRect(0, 0, w, h);
  if (look === 'theatre') {
    const g = c.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h * 0.5, w * 0.85);
    g.addColorStop(0, 'rgba(255,214,140,0.42)');
    g.addColorStop(1, 'rgba(20,8,14,0.62)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
  // The rail behind, on both sides of the mirror.
  b.stroke([-6, 34, w + 6, 34], 5, b.dark, 0);
  for (let i = 0; i < 10; i++) {
    const x = i < 5 ? 2 + i * 13 : w - 2 - (i - 5) * 13;
    const sway = Math.sin(t * 0.8 + i) * 1.6;
    const len = 96 + ((i * 37) % 60);
    const m = CLOTHS[(i * 3) % CLOTHS.length];
    b.stroke([x, 34, x, 44], 2, b.dark, 0);
    b.blob(m, [x - 4, 44, x + 4, 44, x + 12, 56, x + 13 + sway, 44 + len, x - 13 + sway, 46 + len, x - 12, 56], { shade: 4 });
    b.stroke([x - 2, 60, x - 5 + sway, 38 + len], 1.2, b.dark, 0.5);
  }
  const [l, u, r, d] = [w * 0.17, h * 0.1, w * 0.83, h * 0.83];
  b.solid(WOOD, [l - 16, u - 16, r + 16, u - 16, r + 16, d + 14, l - 16, d + 14], { shade: 8, rim: 3 });
  const glass = b.solid([look === 'theatre' ? '#3c4b58' : ground, 'W', 'p'], [l, u, r, u, r, d, l, d], { shade: 0 });
  b.inside(glass, () => {
    if (look === 'theatre') {
      const g = c.createRadialGradient(w / 2, h * 0.55, 10, w / 2, h * 0.5, w * 0.5);
      g.addColorStop(0, 'rgba(255,232,180,0.75)');
      g.addColorStop(1, 'rgba(60,75,88,0)');
      c.fillStyle = g;
      c.fillRect(l, u, r - l, d - u);
    }
    // The light and the shine of the glass.
    c.fillStyle = look === 'theatre' ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.42)';
    c.beginPath();
    for (const [x, k] of [[l + 14, 34], [l + 62, 12]] as const) { c.moveTo(x, u); c.lineTo(x + k, u); c.lineTo(x + k - 90, d); c.lineTo(x - 90, d); c.closePath(); }
    c.fill();
    drawDressed(c, look, id, w / 2, h * 0.585, w / 92, t);
  });
  for (let i = 0; i < 7; i++) {
    for (const x of [l - 8, r + 8]) {
      const y = u + ((d - u) * (i + 0.5)) / 7;
      const lit = Math.sin(t * 13 + i * 5 + x) > -0.985;
      if (look === 'theatre' && lit) { const g = c.createRadialGradient(x, y, 1, x, y, 24); g.addColorStop(0, 'rgba(255,220,130,0.65)'); g.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = g; c.fillRect(x - 24, y - 24, 48, 48); }
      b.egg([lit ? '#fff0b8' : '#8c7a55', lit ? 'W' : 'K', lit ? 'p' : 'k'], x, y, 6, 6, 0, { shade: lit ? 0 : 1.4 });
    }
  }
  // The table, with what is always on it.
  const top = d + 12;
  b.solid(TABLE, [-8, top + 14, w + 8, top + 14, w + 8, h + 9, -8, h + 9], { shade: 0 });
  b.solid(WOOD, [-8, top + 6, w + 8, top + 4, w + 8, top + 17, -8, top + 18], { shade: 4, rim: 2 });
  b.solid(['#c4483a', 'R', 'r'], [w * 0.1, top + 6, w * 0.1 + 2, top - 13, w * 0.1 + 24, top - 13, w * 0.1 + 26, top + 6], { shade: 4 });
  for (const [x, y, a] of [[5, -30, -0.2], [12, -36, 0.05], [19, -31, 0.25]]) b.stroke([w * 0.1 + 13, top - 13, w * 0.1 + x + a * 20, top + y], 2.4, b.dark, 0.2);
  b.egg(['#f0dcc0', 'W', 'p'], w * 0.84, top - 1, 20, 7, 0, { shade: 2 });
  b.egg(['#efb0a0', 'R', 'p'], w * 0.84, top - 8, 14, 8, 0, { shade: 3 });
  b.solid(['#f6eedb', 'W', 'p'], [w * 0.5 - 22, top + 9, w * 0.5 + 20, top + 6, w * 0.5 + 22, top + 14, w * 0.5 - 20, top + 16], { shade: 0 });
}
