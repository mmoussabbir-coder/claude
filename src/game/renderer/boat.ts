// What carries her a long way: the cardboard boat of the storm (chapter 1), the lift of the house cut in half (chapter 2),
// and the balloon that goes round the sky (chapter 3). Her deck is at the top of its box; it noses into the waves as it goes.

import type { GameStyle } from '../style';
import type { MovingPlatform, ZipTrackEntity } from '../simulation';
import { Brush } from './brush';
import { still } from './pen';

type C = CanvasRenderingContext2D;
const cache = new Map<GameStyle, HTMLCanvasElement>();
const W = 300;
const H = 380;
/** Where the middle of the deck is in the picture. */
const DX = 150;
const DY = 290;

function picture(look: GameStyle): HTMLCanvasElement {
  const had = cache.get(look);
  if (had) return had;
  const cv = still(document.createElement('canvas'));
  cv.width = W * 2;
  cv.height = H * 2;
  const c = cv.getContext('2d')!;
  c.scale(2, 2);
  c.translate(DX, DY);
  const b = new Brush(c, look === 'neon' ? 'theatre' : look, undefined, 1.2);
  b.limb(['#8a5b3c', 'K', 'k'], [-22, 4, 10, -20, -262, 6], { shade: 2 });
  // Two sails, sewn out of an old poster, with a patch.
  b.blob(['#f0e4cc', 'W', 'w'], [-12, -252, 34, -206, 74, -120, 80, -58, 80, -58, 40, -48, -12, -50, -12, -50], { shade: 11 });
  b.blob(['#d9745a', 'R', 'r'], [-28, -236, -56, -168, -92, -66, -92, -66, -58, -52, -28, -52, -28, -52], { shade: 9 });
  b.stroke([-4, -208, 26, -174, 52, -112], 3, '#8a7a66', 0.5);
  b.stroke([-4, -140, 32, -110, 70, -84], 3, '#8a7a66', 0.5);
  b.solid(['#8fb0b4', 'B', 'p'], [16, -128, 44, -122, 40, -96, 12, -102], { shade: 3 });
  for (const q of [[18, -132, 20, -122], [42, -126, 41, -116], [14, -106, 16, -96], [40, -100, 38, -90]]) b.stroke(q, 2.4, '#3a2a28', 0.9);
  b.solid(['#e0b24a', 'B', 'p'], [-20, -262, 22, -276, -20, -288], { shade: 2 });
  // The hull: planks, a rope along the side, a name.
  b.blob(['#b1764c', 'K', 'k'], [-94, 0, -94, 0, -40, 3, 40, 3, 96, -6, 118, -20, 118, -20, 96, 30, 66, 54, -60, 54, -84, 30], { shade: 11, rim: 4 });
  b.stroke([-86, 18, 0, 23, 98, 12], 3, '#5a3524', 0.7);
  b.stroke([-74, 36, 0, 41, 84, 32], 3, '#5a3524', 0.7);
  for (let i = 0; i < 7; i++) b.stroke([-82 + i * 26, 5, -69 + i * 26, 12, -56 + i * 26, 5], 4, '#ecd6a4', 0.95);
  c.fillStyle = look === 'encre' ? '#fffdf3' : '#f6e8c8';
  c.font = '700 17px "League Gothic", sans-serif';
  c.textAlign = 'center';
  c.fillText('L’INSUBMERSIBLE', 2, 35);
  cache.set(look, cv);
  return cv;
}

function drawBoat(c: C, look: GameStyle, x: number, y: number, h: number, dir: number, moving: boolean, t: number): void {
  const a = moving ? Math.sin(x / 62 + 1.1) * 0.05 * dir : Math.sin(t * 1.3) * 0.018;
  const top = y - h / 2;
  // Foam at the bow, cut out of paper.
  if (moving) {
    c.fillStyle = look === 'encre' ? '#fffdf3' : '#e6f0ee';
    for (let i = 0; i < 5; i++) {
      const u = (t * 1.9 + i / 5) % 1;
      const r = 11 * (1 - u) + 3;
      c.globalAlpha = 1 - u;
      c.beginPath();
      c.arc(x + dir * (104 + u * 40), top + 42 - Math.sin(u * Math.PI) * (24 + i * 5), r, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  c.save();
  c.translate(x, top);
  c.rotate(a);
  c.drawImage(picture(look), -DX, -DY, W, H);
  c.restore();
}

/** The lift: a tray for a very large dinner, its two ropes, and the wheels at the top of the shaft. */
function drawLift(c: C, look: GameStyle, x: number, y: number, h: number, top: number, moving: boolean, t: number): void {
  const deck = y - h / 2;
  const b = new Brush(c, look === 'neon' ? 'theatre' : look, undefined, 1.2);
  const ink = look === 'encre' ? '#16110f' : '#17101a';
  const up = top - 300;
  for (const q of [-78, 78]) {
    const sway = moving ? Math.sin(t * 9 + q) * 1.6 : 0;
    for (const [w, k] of [[7, ink], [3.6, look === 'encre' ? '#fffdf3' : '#e0c896']] as const) {
      c.strokeStyle = k;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x + q, up);
      c.quadraticCurveTo(x + q + sway, (up + deck) / 2, x + q, deck + 14);
      c.stroke();
    }
  }
  b.solid(['#b98a58', 'B', 'p'], [x - 88, deck, x + 88, deck, x + 84, deck + 24, x - 84, deck + 24], { shade: 6, rim: 4 });
  b.solid(['#d9a441', 'B', 'p'], [x - 72, deck + 24, x + 72, deck + 24, x + 60, deck + 36, x - 60, deck + 36], { shade: 4 });
  for (const q of [-78, 78]) {
    b.solid(['#d9a441', 'B', 'p'], [x + q - 9, deck - 26, x + q + 9, deck - 26, x + q + 9, deck + 16, x + q - 9, deck + 16], { shade: 3 });
    b.egg(['#f0c56a', 'W', 'p'], x + q, deck - 32, 8, 8, 0, { shade: 3 });
  }
  c.fillStyle = look === 'affiche' ? '#ffffff' : ink;
  c.font = '700 20px "League Gothic", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('PLATS CHAUDS', x, deck + 13);
  c.textBaseline = 'alphabetic';
}

const silks = new Map<GameStyle, HTMLCanvasElement>();
const BW = 460;
const BH = 640;

function silk(look: GameStyle): HTMLCanvasElement {
  const had = silks.get(look);
  if (had) return had;
  const cv = document.createElement('canvas');
  cv.width = BW * 1.5;
  cv.height = BH * 1.5;
  const c = cv.getContext('2d')!;
  c.scale(1.5, 1.5);
  c.translate(BW / 2, BH - 20);
  const b = new Brush(c, look === 'neon' ? 'theatre' : look, undefined, 1.3);
  const rope = look === 'encre' ? '#16110f' : '#e6d2a0';
  // From the ring down to the four corners of the basket.
  for (const [u, v] of [[-34, -80], [-14, -36], [14, 36], [34, 80]]) b.stroke([u, -196, (u + v) / 2, -100, v, 0], 3.2, rope, 0.95);
  b.solid(['#b98a58', 'B', 'p'], [-42, -206, 42, -206, 38, -188, -38, -188], { shade: 3 });
  // Bed sheets, sewn side by side; no two from the same bed.
  b.blob(['#d0503e', 'R', 'r'], [0, -608, 104, -588, 186, -516, 204, -424, 170, -330, 92, -246, 40, -204, -40, -204, -92, -246, -170, -330, -204, -424, -186, -516, -104, -588], { shade: 24, rim: 6 });
  for (const q of [-1, 1]) b.blob(['#f0dcae', 'W', 'w'], [q * 34, -604, q * 98, -582, q * 146, -508, q * 156, -420, q * 126, -320, q * 62, -226, q * 28, -206, q * 62, -320, q * 78, -424, q * 70, -520], { shade: 12, line: 0.7 });
  b.blob(['#e0ac4a', 'B', 'p'], [0, -606, 24, -560, 32, -424, 24, -300, 10, -206, -10, -206, -24, -300, -32, -424, -24, -560], { shade: 6, line: 0.7 });
  // A patch with flowers on it, and one with a button.
  b.solid(['#7fa8a0', 'B', 'p'], [92, -476, 146, -470, 140, -418, 88, -424], { shade: 4 });
  for (const [x, y] of [[104, -460], [126, -452], [110, -438]]) b.egg(['#f8ecd0', 'W', 'w'], x, y, 5, 5, 0, { shade: 0, line: 0.5 });
  b.solid(['#8a6aa6', 'R', 'r'], [-150, -388, -100, -396, -94, -346, -142, -340], { shade: 4 });
  // The belt, with its scallops.
  for (let i = 0; i < 7; i++) {
    const x = -168 + i * 56;
    const y = -330 + Math.cos(((x + 14) / 180) * 1.35) * 18;
    b.blob([i % 2 ? '#d9a441' : '#f6e6c0', 'W', 'p'], [x - 26, y - 6, x + 26, y - 6, x + 22, y + 18, x, y + 30, x - 22, y + 18], { shade: 4, line: 0.7 });
  }
  silks.set(look, cv);
  return cv;
}

/** The silk of the balloon. It is drawn before the walls, and goes by behind them: only the basket has to find a way through. */
function drawSilk(c: C, look: GameStyle, x: number, y: number, h: number, moving: boolean, t: number): void {
  c.save();
  c.translate(x, y - h / 2 + 6);
  c.rotate(Math.sin(t * 0.9) * 0.02 - (moving ? 0.03 : 0));
  c.drawImage(silk(look), -BW / 2, -BH + 20, BW, BH);
  c.restore();
}

function drawBasket(c: C, look: GameStyle, x: number, y: number, h: number, moving: boolean, t: number): void {
  const b = new Brush(c, look === 'neon' ? 'theatre' : look, undefined, 1.2);
  const deck = y - h / 2;
  c.save();
  c.translate(x, deck);
  c.rotate(Math.sin(t * 1.1) * (moving ? 0.022 : 0.012));
  for (const q of [-58, 58]) {
    b.stroke([q, 20, q * 1.12, 44, q * 1.1, 66], 3, look === 'encre' ? '#16110f' : '#e0c896', 0.95);
    b.blob(['#c2a06c', 'W', 'p'], [q * 1.1 - 8, 62, q * 1.1 + 8, 62, q * 1.1 + 17, 84, q * 1.1 + 12, 98, q * 1.1 - 12, 98, q * 1.1 - 17, 84], { shade: 4 });
  }
  b.solid(['#b98a58', 'B', 'p'], [-84, 0, 84, 0, 70, 58, -70, 58], { shade: 8, rim: 4 });
  // Wicker
  for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) b.stroke([-72 + i * 19 + (r % 2) * 8, 17 + r * 13, -65 + i * 19 + (r % 2) * 8, 22 + r * 13, -58 + i * 19 + (r % 2) * 8, 17 + r * 13], 3, '#6d4a2c', 0.75);
  b.solid(['#d0503e', 'R', 'r'], [-90, -3, 90, -3, 88, 11, -88, 11], { shade: 4, rim: 3 });
  c.restore();
}

const away = (z: ZipTrackEntity): boolean => z.state === 'zip' || z.state === 'return';

export function drawCraft(c: C, look: GameStyle, z: ZipTrackEntity, t: number): void {
  if (z.craft === 'balloon') drawBasket(c, look, z.x, z.y, z.h, away(z), t);
  else if (z.rotation & 1) drawLift(c, look, z.x, z.y, z.h, Math.min(z.startY, z.endY), away(z), t);
  else drawBoat(c, look, z.x, z.y, z.h, Math.sign(z.endX - z.startX), away(z), t);
}

/** A trapeze: a padded bar on two ropes, from its hook in the top of the tent. */
export function drawTrapeze(c: C, look: GameStyle, m: MovingPlatform): void {
  const b = new Brush(c, look === 'neon' ? 'theatre' : look, undefined, 1.2);
  const ink = look === 'encre' ? '#16110f' : '#17101a';
  const top = m.y - m.h / 2;
  for (const q of [-1, 1]) {
    for (const [w, k] of [[7, ink], [3.6, look === 'encre' ? '#fffdf3' : '#ecd6a4']] as const) {
      c.strokeStyle = k;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(m.baseX + q * 20, m.baseY);
      c.lineTo(m.x + q * 50, top + 8);
      c.stroke();
    }
    b.egg(['#d9a441', 'B', 'p'], m.baseX + q * 20, m.baseY, 8, 8, 0, { shade: 2 });
  }
  b.limb(['#d9a441', 'B', 'p'], [m.x - m.w / 2 - 4, top + 9, 8, m.x + m.w / 2 + 4, top + 9, 8], { shade: 3 });
  b.solid(['#d0503e', 'R', 'r'], [m.x - 44, top, m.x + 44, top, m.x + 44, top + 19, m.x - 44, top + 19], { shade: 5, rim: 3 });
  for (const q of [-28, 0, 28]) b.stroke([m.x + q - 5, top + 2, m.x + q + 5, top + 17], 5, '#f6e6c0', 0.95);
  for (const q of [-1, 1]) b.egg(['#f0c56a', 'W', 'p'], m.x + q * (m.w / 2 + 3), top + 9, 9, 9, 0, { shade: 3 });
}

/** What of it goes by behind the walls. */
export function drawBehindWalls(c: C, look: GameStyle, tracks: readonly ZipTrackEntity[], t: number): void {
  for (const z of tracks) if (z.craft === 'balloon') drawSilk(c, look, z.x, z.y, z.h, away(z), t);
}
