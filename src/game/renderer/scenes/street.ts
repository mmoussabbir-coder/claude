// The street she always hoped for: rain, a café, a station clock. Then she walks up to it.

import { Brush, blend } from '../brush';
import { beam, boards, clamp, fill, FONT, glow, H, HAND, hash, mat, poly, rain, shades, still, strokes, TAU, vignette, W, type C } from '../stagecraft';
import { nova } from './actors';

function town(g: C): void {
  fill(g, shades(g, 0, 0, 0, 700, [[0, '#0d1830'], [0.55, '#2c4666'], [1, '#6e8ca0']]));
  strokes(g, 0, 0, W, 520, '#8fb0c8', '#0a1428', 260, 8, -0.2, 0.15, 2.2);
  const b = new Brush(g, 'theatre', undefined, 1.9);
  // Roofs far behind.
  for (let i = 0; i < 15; i++) {
    const x = i * 112 - 20;
    const h = 90 + hash(i) * 110;
    poly(g, blend('#3c5a78', '#6e8ca0', 0.3 + hash(i + 4) * 0.3), [x, 620, x, 620 - h, x + 40, 580 - h, x + 112, 620 - h, x + 112, 620]);
    fill(g, '#34506c', x + 74, 566 - h, 14, 44);
  }
  // The station and its glass front.
  b.solid(mat('#7c92a2'), [540, 380, 1060, 380, 1060, 706, 540, 706], { shade: 20, rim: 4 });
  b.solid(mat('#566c80'), [516, 384, 800, 268, 1084, 384, 1084, 402, 516, 402], { shade: 12, rim: 4 });
  for (let i = 0; i < 5; i++) {
    const x = 566 + i * 96;
    const p: number[] = [x, 706, x, 540];
    for (let k = 0; k <= 8; k++) p.push(x + 42 - Math.cos((k / 8) * Math.PI) * 42, 540 - Math.sin((k / 8) * Math.PI) * 42);
    p.push(x + 84, 706);
    b.solid(mat('#43576a'), p.map((v, j) => (j % 2 ? v - 6 : x + 42 + (v - x - 42) * 1.12)), { shade: 4 });
    b.solid(mat('#f6cf7a'), p, { shade: 9, rim: 0 });
    for (const q of [0.33, 0.67]) b.stroke([x + 84 * q, 706, x + 84 * q, 506], 3.6, '#5c4420', 1);
    b.stroke([x, 600, x + 84, 600], 3.6, '#5c4420', 1);
    b.stroke([x, 545, x + 84, 545], 3.6, '#5c4420', 1);
  }
  b.egg(mat('#4a3a2c'), 800, 338, 50, 50, 0, { shade: 6, rim: 3 });
  b.egg(mat('#f7efd8'), 800, 338, 40, 40, 0, { shade: 4 });
  for (let i = 0; i < 12; i++) b.stroke([800 + Math.sin(i * 0.5236) * 32, 338 - Math.cos(i * 0.5236) * 32, 800 + Math.sin(i * 0.5236) * 37, 338 - Math.cos(i * 0.5236) * 37], 3, '#1b1216', 1);
  b.stroke([800, 338, 800 + Math.sin(-0.44) * 21, 338 - Math.cos(-0.44) * 21], 7, '#1b1216', 0.8);
  b.stroke([800, 338, 800 + Math.sin(1.05) * 32, 338 - Math.cos(1.05) * 32], 5, '#1b1216', 0.8);
  // Houses; those of the front row have shutters, balconies, somebody up late.
  const block = (x: number, w: number, h: number, col: string, side: number, seed: number): void => {
    const top = 706 - h;
    b.solid(mat(col), [x, 706, x, top, x + w, top + side * 34, x + w, 706], { shade: 22, rim: 4 });
    b.solid(mat(blend(col, '#0c1424', 0.5)), [x - 12, top - 16, x + w + 12, top - 16 + side * 34, x + w + 12, top + 6 + side * 34, x - 12, top + 6], { shade: 5, rim: 3 });
    const n = Math.floor(w / 82);
    for (let r = 0; r * 112 < h - 130; r++)
      for (let k = 0; k < n; k++) {
        const px = x + (w - n * 82) / 2 + k * 82 + 22;
        const py = top + 52 + r * 112 + side * 34 * ((px - x) / w);
        const lit = hash(seed + r * 7 + k * 3) > 0.55;
        b.solid(mat(blend(col, '#ffe2b0', 0.24)), [px - 6, py - 6, px + 44, py - 6, px + 44, py + 72, px - 6, py + 72], { shade: 2, line: 0.7 });
        b.solid(mat(lit ? '#f8cd6e' : '#16243a'), [px, py, px + 38, py, px + 38, py + 66, px, py + 66], { shade: lit ? 7 : 4, rim: 0, line: 0.6 });
        b.stroke([px + 19, py, px + 19, py + 66], 2.6, lit ? '#6e4a1c' : '#0a1424', 1);
        b.stroke([px, py + 26, px + 38, py + 26], 2.6, lit ? '#6e4a1c' : '#0a1424', 1);
        const sh = blend(col, seed % 2 ? '#3a5a50' : '#6a3436', 0.7);
        for (const s of [-1, 1]) b.solid(mat(sh), [px + 19 + s * 26, py - 3, px + 19 + s * 44, py - 3, px + 19 + s * 44, py + 69, px + 19 + s * 26, py + 69], { shade: 3, line: 0.8 });
        if (lit && hash(seed + r + k * 9) > 0.7) b.blob(mat('#3a2230'), [px + 9, py + 66, px + 11, py + 44, px + 16, py + 40, px + 14, py + 30, px + 20, py + 23, px + 26, py + 30, px + 24, py + 40, px + 30, py + 45, px + 32, py + 66], { shade: 0, line: 0 });
        b.solid(mat('#28384a'), [px - 10, py + 72, px + 48, py + 72, px + 48, py + 77, px - 10, py + 77], { shade: 1, line: 0.7 });
      }
  };
  block(300, 250, 470, '#5a7488', 1, 5);
  block(1050, 250, 480, '#5c7082', -1, 8);
  block(-30, 350, 600, '#4a6078', 1, 1);
  block(1280, 350, 620, '#465a72', -1, 3);
  // The café.
  b.solid(mat('#7a2a24'), [40, 512, 326, 512, 326, 712, 40, 712], { shade: 9, rim: 3 });
  b.solid(mat('#f9d584'), [64, 586, 226, 586, 226, 688, 64, 688], { shade: 9, rim: 0 });
  b.solid(mat('#f9d584'), [246, 586, 306, 586, 306, 706, 246, 706], { shade: 8, rim: 0 });
  for (const x of [118, 172]) b.stroke([x, 586, x, 688], 4, '#5c2a1c', 1);
  for (const x of [92, 146, 200]) { b.stroke([x, 688, x, 668], 4, '#3a1a18', 1); b.egg(mat('#3a1a18'), x, 666, 18, 4, 0, { shade: 0 }); b.egg(mat('#c4311f'), x - 4, 658, 4, 6, 0, { shade: 1, line: 0.6 }); }
  b.solid(mat('#1d1418'), [30, 436, 336, 436, 336, 508, 30, 508], { shade: 5, rim: 3 });
  b.solid(mat('#6b1f1c'), [38, 444, 328, 444, 328, 500, 38, 500], { shade: 4 });
  g.fillStyle = '#f4dda6';
  g.font = `50px ${FONT}`;
  g.textAlign = 'center';
  g.fillText('CAFÉ DE LA GARE', 183, 490);
  for (let i = 0; i < 9; i++) b.blob(mat(i % 2 ? '#efe2c4' : '#c4281c'), [32 + i * 34, 508, 32 + i * 34, 508, 66 + i * 34, 508, 66 + i * 34, 508, 64 + i * 37, 562, 48 + i * 37, 576, 27 + i * 37, 562], { shade: 6, rim: 2, line: 0.9 });
  // Lamp-posts.
  for (const [x, s] of [[430, 1], [1180, 1]] as const) {
    b.limb(mat('#1c2432'), [x, 720, 13, x, 470, 8], { shade: 3 });
    b.blob(mat('#1c2432'), [x - 20, 722, x - 12, 700, x + 12, 700, x + 20, 722], { shade: 3 });
    b.solid(mat('#ffe4a0'), [x - 13 * s, 432, x + 13, 432, x + 9, 470, x - 9, 470], { shade: 3, rim: 0 });
    b.blob(mat('#1c2432'), [x - 18, 433, x, 412, x + 18, 433], { shade: 2 });
  }
}

/** Wet cobbles, with the windows lying in them. */
function ground(g: C): void {
  fill(g, shades(g, 0, 700, 0, H, [[0, '#3a4c60'], [1, '#141e2e']]), 0, 700, W, 200);
  const b = new Brush(g, 'theatre', undefined, 1.4);
  for (let r = 0; r < 9; r++) {
    const y = 706 + r * r * 2.2 + r * 5;
    const h = 7 + r * 4.4;
    const w = 26 + r * 13;
    for (let i = -1; i * w < W + w; i++) {
      const v = hash(r * 80 + i);
      b.blob(mat(blend(v > 0.5 ? '#5a7086' : '#34475c', '#101a2a', r * 0.05)), [i * w + (r % 2) * w * 0.5 + 2, y, i * w + (r % 2) * w * 0.5 + w - 2, y, i * w + (r % 2) * w * 0.5 + w - 1, y + h * 0.6, i * w + (r % 2) * w * 0.5 + w * 0.5, y + h * 0.9, i * w + (r % 2) * w * 0.5 + 1, y + h * 0.6], { shade: 2 + r * 0.4, rim: 1.2, line: 0.6 });
    }
  }
}

export function street(c: C, t: number, seen: number): void {
  still(c, 'town', town);
  still(c, 'ground', ground, 0, 696, W, 204);
  const live = 1 - seen;
  const tw = 0.9 + 0.1 * Math.sin(t * 9) * Math.sin(t * 3.1);
  for (const x of [430, 1180]) glow(c, x, 450, 210, '255,214,130', 0.62 * tw * (0.35 + live * 0.65));
  glow(c, 800, 600, 420, '255,206,120', 0.34, 0.6);
  glow(c, 170, 640, 260, '255,196,100', 0.5, 0.7);
  c.save();
  c.globalCompositeOperation = 'screen';
  for (const [x, w, a] of [[170, 120, 0.3], [430, 30, 0.4], [800, 230, 0.22], [1180, 30, 0.4]] as const) {
    c.fillStyle = shades(c, 0, 708, 0, 880, [[0, `rgba(255,200,110,${a})`], [1, 'rgba(255,200,110,0)']]);
    for (let i = 0; i < 9; i++) c.fillRect(x - w + Math.sin(t * 2.2 * live + i) * 6 * live + (i % 2) * 8, 710 + i * 18, w * 2 - (i % 3) * w * 0.4, 9);
  }
  c.restore();
  // The rain falls. Then it stops falling: it was only strokes of paint.
  rain(c, seen > 0 ? 3.1 : t, -40, 1760, 0, 860, 320, 0.62);
  if (live > 0.1) {
    c.strokeStyle = `rgba(220,236,248,${0.5 * live})`;
    c.lineWidth = 1.8;
    for (let i = 0; i < 26; i++) {
      const k = (t * 1.6 + hash(i)) % 1;
      const n = Math.floor(t * 1.6 + hash(i));
      const x = hash(i * 7 + n) * W;
      const y = 726 + hash(i * 3 + n * 5) * 160;
      c.globalAlpha = 1 - k;
      c.beginPath();
      c.ellipse(x, y, 4 + k * 20, 1.4 + k * 6, 0, 0, TAU);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  if (seen > 0) {
    c.save();
    c.globalAlpha = clamp(seen * 1.2);
    still(c, 'behind', behind);
    c.restore();
    beam(c, 800, 790, 30, 800, 60, 560 * seen, '255,214,140', 0.3 * seen);
    glow(c, 800, 560, 420 + seen * 380, '255,190,100', 0.46 * seen);
  }
  vignette(c, 0.62, 800, 520);
  // She walks up to it, and lifts her hand.
  nova(c, 800, 852, 3.8, t, { pose: { head: -0.12 - seen * 0.1, af: [-0.35 - seen * 1.5, -0.2 - seen * 0.4], ab: [0.3, 0.1], lean: seen * 0.05 } });
}

/** What the light finds: seams, a bare corner, battens, the painter's note. */
function behind(g: C): void {
  g.clearRect(0, 0, W, H);
  const b = new Brush(g, 'theatre', undefined, 1.6);
  for (const x of [400, 800, 1200]) {
    b.stroke([x, -10, x + 2, 400, x - 1, 810], 5, 'rgba(14,8,14,0.75)', 1);
    b.stroke([x + 4, -10, x + 6, 400, x + 3, 810], 2, 'rgba(255,240,210,0.35)', 1);
    for (let y = 14; y < 800; y += 28) b.stroke([x - 11, y, x + 1, y + 6, x + 13, y + 1], 3, '#e8d8b0', 0.5);
  }
  // The paint stops here.
  b.blob(mat('#c2a476'), [1620, -20, 1620, -20, 1620, 390, 1620, 390, 1570, 330, 1530, 300, 1500, 220, 1450, 180, 1410, 110, 1340, 70, 1320, -20, 1320, -20], { shade: 14, rim: 5 });
  b.limb(mat('#7a5230'), [1354, 20, 26, 1620, 268, 26], { shade: 7, rim: 3 });
  b.limb(mat('#8a5e36'), [1500, -20, 26, 1500, 176, 26], { shade: 7, rim: 3 });
  b.blob(mat('#efe0ba'), [1318, -20, 1318, -20, 1340, 72, 1412, 112, 1450, 182, 1502, 222, 1530, 302, 1572, 332, 1622, 392, 1622, 392, 1580, 398, 1528, 352, 1478, 296, 1448, 236, 1392, 196, 1352, 140, 1296, 104, 1280, 40], { shade: 9, rim: 4 });
  g.fillStyle = 'rgba(16,10,16,0.5)';
  g.fillRect(0, 796, W, 10);
  boards(g, 806, H, '#7c4a2c', 800, 560, 16, 7);
  g.fillStyle = 'rgba(250,240,210,0.92)';
  g.font = `42px ${HAND}`;
  g.textAlign = 'left';
  g.fillText('Rue, pluie. 12 m × 7. Ne pas plier.', 54, 780);
}
