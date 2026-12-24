// The cardboard boat of the storm (chapter 1). Her deck is at the top of its box; it noses into the waves as it goes.

import type { GameStyle } from '../style';
import { Brush } from './brush';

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
  const cv = document.createElement('canvas');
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

export function drawBoat(c: C, look: GameStyle, x: number, y: number, h: number, dir: number, moving: boolean, t: number): void {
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
