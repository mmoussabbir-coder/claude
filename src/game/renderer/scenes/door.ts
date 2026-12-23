// The stage door, seen from inside. It is green, and it has been knocked on forty times.

import { Brush } from '../brush';
import { beam, boards, bricks, camera, clamp, fill, FONT, glow, H, hash, mat, poly, rain, shades, span, still, strokes, vignette, W, type C } from '../stagecraft';
import { label, nova, person } from './actors';

function wall(g: C): void {
  bricks(g, 0, 0, W, 790, '#5e3f3c', 4, 1.1);
  fill(g, shades(g, 0, 0, 0, 790, [[0, 'rgba(10,6,14,0.72)'], [1, 'rgba(10,6,14,0.12)']]), 0, 0, W, 790);
  const b = new Brush(g, 'theatre', undefined, 1.9);
  // Lower half painted, long ago, in the green of corridors.
  b.solid(mat('#33463c'), [-10, 520, 1610, 520, 1610, 792, -10, 792], { shade: 6 });
  strokes(g, 0, 526, W, 262, '#7a9a7c', '#0c1412', 200, 14, 0, 0.13, 1.4);
  fill(g, '#1a1418', 0, 512, W, 9);
  boards(g, 784, H, '#5c3a28', 800, 560, 15, 12);
  // Pipes, fire bucket, the board of keys, a coat nobody took.
  b.limb(mat('#6a5a52'), [1440, -20, 26, 1440, 560, 26, 1610, 580, 26], { shade: 8, rim: 3 });
  for (const y of [120, 380]) b.solid(mat('#4a3c38'), [1420, y, 1460, y, 1460, y + 22, 1420, y + 22], { shade: 4, rim: 2 });
  b.solid(mat('#6d4226'), [1140, 270, 1340, 270, 1340, 440, 1140, 440], { shade: 7, rim: 3 });
  for (let i = 0; i < 10; i++) { const x = 1166 + (i % 5) * 37; const y = 306 + Math.floor(i / 5) * 72; b.egg(mat('#d9a441'), x, y, 4, 4, 0, { shade: 1 }); if (i !== 3) { b.limb(mat('#c9a050'), [x, y + 10, 4, x, y + 34, 4], { shade: 0 }); b.egg(mat('#d9a441'), x, y + 12, 7, 7, 0, { shade: 2 }); b.solid(mat('#d9a441'), [x, y + 27, x + 9, y + 27, x + 9, y + 34, x, y + 34], { shade: 0 }); } }
  for (const [x, s] of [[190, 1], [290, 0.9]] as const) { b.solid(mat('#d9a441'), [x - 8, 330, x + 8, 330, x + 8, 342, x - 8, 342], { shade: 2 }); b.stroke([x - 24, 372, x, 342, x + 24, 372], 3.4, '#1b1216', 0.9); b.solid(mat('#b8301f'), [x - 28 * s, 370, x + 28 * s, 370, x + 20 * s, 420, x - 20 * s, 420], { shade: 7, rim: 3 }); g.fillStyle = '#f0dfc0'; g.font = `24px ${FONT}`; g.textAlign = 'center'; g.fillText('FEU', x - 1, 404); }
  b.stroke([418, 292, 418, 304], 5, '#1b1216', 1);
  b.blob(mat('#4a4058'), [384, 330, 402, 306, 434, 306, 454, 330, 462, 440, 474, 600, 474, 600, 428, 612, 424, 600, 414, 612, 366, 604, 366, 604, 374, 440], { shade: 13, rim: 4 });
  for (const q of [-1, 1]) { b.limb(mat('#43394f'), [419 + q * 34, 330, 24, 419 + q * 46, 420, 22, 419 + q * 45, 500, 20], { shade: 6, rim: 3 }); b.solid(mat('#5a4c68'), [419 + q * 45 - 13, 486, 419 + q * 45 + 13, 486, 419 + q * 45 + 13, 506, 419 + q * 45 - 13, 506], { shade: 3 }); }
  for (const q of [-1, 1]) b.blob(mat('#5a4c68'), [419, 306, 419 + q * 20, 310, 419 + q * 32, 344, 419 + q * 14, 356, 419, 392], { shade: 4, rim: 2 });
  b.stroke([419, 392, 420, 604], 2.6, 'rgba(10,6,16,0.7)');
  for (let i = 0; i < 4; i++) b.egg(mat('#d9a441'), 428, 410 + i * 40, 4.4, 4.4, 0, { shade: 1 });
  b.solid(mat('#4a4058'), [372, 520, 402, 516, 404, 526, 374, 530], { shade: 2 });
  b.egg(mat('#d9a441'), 418, 292, 6, 6, 0, { shade: 2 });
  g.fillStyle = '#ead9b0';
  b.solid(mat('#241a1c'), [598, 34, 1002, 34, 1002, 104, 598, 104], { shade: 5, rim: 3 });
  g.font = `58px ${FONT}`;
  g.textAlign = 'center';
  g.fillStyle = '#f0cf86';
  g.fillText('ENTRÉE DES ARTISTES', 800, 89);
}

const X0 = 560, X1 = 1040, Y0 = 150, Y1 = 784;
function outside(g: C): void {
  fill(g, shades(g, 0, Y0, 0, Y1, [[0, '#101c34'], [0.7, '#3f6080'], [1, '#6e8ca0']]), X0, Y0, 480, 634);
  const b = new Brush(g, 'theatre', undefined, 1.5);
  strokes(g, X0, Y0, 480, 500, '#a0c0d6', '#0a1428', 90, 8, -0.3, 0.16, 1.6);
  b.solid(mat('#2a405a'), [540, 790, 540, 260, 660, 310, 660, 790], { shade: 10, rim: 2 });
  b.solid(mat('#34506a'), [950, 790, 950, 340, 1060, 300, 1060, 790], { shade: 10, rim: 2 });
  for (const [x, y, l] of [[580, 360, 1], [620, 370, 0], [580, 470, 0], [620, 478, 1], [980, 420, 1], [1012, 412, 0], [980, 530, 0]] as const) b.solid(mat(l ? '#f6cc72' : '#152438'), [x, y, x + 20, y, x + 20, y + 44, x, y + 44], { shade: 3, rim: 0, line: 0.7 });
  b.limb(mat('#101a28'), [918, 790, 11, 918, 330, 7], { shade: 2 });
  b.solid(mat('#ffe8b0'), [906, 296, 930, 296, 926, 330, 910, 330], { shade: 2, rim: 0 });
  b.blob(mat('#101a28'), [902, 298, 918, 280, 934, 298], { shade: 1 });
  fill(g, shades(g, 0, 716, 0, 790, [[0, '#3a546c'], [1, '#1c2c40']]), X0, 716, 480, 74);
}

function leaf(g: C): void {
  const b = new Brush(g, 'theatre', undefined, 1.8);
  b.solid(mat('#2f6b50'), [0, 0, 480, 0, 480, 634, 0, 634], { shade: 16, rim: 5 });
  for (const [y, h] of [[44, 230], [318, 262]]) for (const x of [44, 254]) {
    b.solid(mat('#275a43'), [x, y, x + 182, y, x + 182, y + h, x, y + h], { shade: 7, rim: 0 });
    b.solid(mat('#347657'), [x + 15, y + 15, x + 167, y + 15, x + 167, y + h - 15, x + 15, y + h - 15], { shade: 9, rim: 4 });
  }
  // The paint has gone where a hand kept hitting it.
  for (let i = 0; i < 12; i++) b.mark(i % 3 ? '#8fb09a' : '#5a3c28', [210 + hash(i) * 60, 236 + hash(i + 4) * 80, 226 + hash(i) * 60, 230 + hash(i + 4) * 80, 232 + hash(i) * 60, 244 + hash(i + 4) * 80, 218 + hash(i) * 60, 250 + hash(i + 4) * 80], 0.6);
  b.solid(mat('#c9913c'), [432, 280, 462, 280, 462, 384, 432, 384], { shade: 5, rim: 3 });
  b.egg(mat('#e8b85a'), 447, 318, 17, 17, 0, { shade: 6, rim: 4 });
  b.dot('#1b1216', 447, 358, 4.4, 7);
}

/** `open` 0…1. */
export function door(c: C, t: number, open: number, lady: boolean, age = 9): void {
  const near = lady ? 1.03 + open * 0.05 : 1.02 + clamp(age / 6) * 0.05;
  camera(c, 800, 462, near, () => {
    still(c, 'wall', wall);
    c.save();
    c.beginPath();
    c.rect(X0, Y0, X1 - X0, Y1 - Y0);
    c.clip();
    if (open > 0) {
      still(c, 'yard', outside, X0, Y0, 480, 640);
      glow(c, 918, 312, 220, '255,226,160', 0.9);
      rain(c, t, X0 - 20, X1 + 110, Y0, Y1, 90, 0.5);
      if (lady) person(c, 'suzanne', 800, 782, 3.55, t, -1, { gaze: [0.8, 0.4], mood: age < 2 ? 'worry' : 'plain' });
      rain(c, t + 3, X0 - 20, X1 + 110, Y0, Y1, 70, 0.65);
    }
    c.restore();
    // The leaf turns on its hinges.
    const w = 480 * (1 - open * 0.84);
    c.save();
    c.transform(w / 480, (-open * 46) / 480, 0, 1, X0, Y0);
    still(c, 'leaf', leaf, 0, 0, 480, 634);
    if (open > 0) fill(c, `rgba(6,10,14,${open * 0.45})`, 0, 0, 480, 634);
    c.restore();
    if (open > 0) poly(c, '#18382b', [X0 + w, Y0 - open * 46, X0 + w + 13, Y0 - open * 46 + 8, X0 + w + 13, Y1 - open * 46 + 6, X0 + w, Y1 - open * 46]);
    still(c, 'frame', (g) => {
      const b = new Brush(g, 'theatre', undefined, 1.8);
      for (const p of [[532, 122, 562, 150, 562, 790, 532, 790], [1068, 122, 1038, 150, 1038, 790, 1068, 790], [532, 122, 1068, 122, 1038, 150, 562, 150]]) b.solid(mat('#4a2e22'), p, { shade: 6, rim: 3 });
      b.solid(mat('#6a5040'), [552, 780, 1048, 780, 1060, 796, 540, 796], { shade: 3, rim: 2 });
    }, 520, 110, 560, 690);
    label(c, 1090, 560, 1.7, 'N° 7', 0.05);
    // The line of light under it.
    if (open < 0.05) { glow(c, 800, 788, 300, '190,220,246', 0.75, 0.24); fill(c, '#dfeefa', X0 + 6, 781, 468, 3); }
    // The street light comes in, and lies down on the floor.
    if (open > 0) { beam(c, 800, 792, 236 * open, 660, 1000, 420 * open, '190,216,240', 0.62 * open); glow(c, 800, 500, 520, '170,206,240', 0.3 * open); }
    nova(c, lady ? 400 : 460, 852, lady ? 4 : 3.7, t, { pose: { head: lady ? -0.2 : -0.12, af: [-0.2 - span(age, 0, 1.4) * (lady ? 0.3 : 0.7), -0.3] }, light: 0.9 });
  });
  vignette(c, 0.72);
}

