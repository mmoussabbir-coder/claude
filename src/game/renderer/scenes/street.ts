// The outside: a station, a café, rain. Then one steps back, and it is a cloth: twelve metres by seven.

import { clamp, dust, FONT, glow, hash, HAND, mix, rain, shades, TAU, type C } from '../stagecraft';
import { AMBER, card, hole, lamp, lit, NIGHT, piece, press, shape, sheet, tone } from './cut';
import { plane, planks, WIDE, type Cam } from './house';

const WINDOW = '255,206,120';
/** A row of houses: windows are holes, and somebody is at home in some of them. */
function houses(g: C, x0: number, x1: number, base: number, h0: number, h1: number, w: number, seed: number): void {
  for (let i = 0, x = x0; x < x1; i++) {
    const wd = w * (0.8 + hash(seed + i) * 0.5);
    const h = h0 + hash(seed + i + 0.4) * (h1 - h0);
    const top = base - h;
    g.fillRect(x, top, wd + 1, h + 400);
    // Roof, chimneys
    if (hash(seed + i + 0.6) > 0.4) { g.beginPath(); g.moveTo(x - 7, top + 1); g.lineTo(x + wd * 0.18, top - 42); g.lineTo(x + wd * 0.82, top - 42); g.lineTo(x + wd + 7, top + 1); g.fill(); } else g.fillRect(x - 6, top - 9, wd + 12, 13);
    for (let q = 0; q < 2; q++) g.fillRect(x + wd * (0.24 + q * 0.4), top - 72 + q * 12, 17, 60);
    const cols = Math.max(2, Math.floor(wd / 52));
    hole(g, () => {
      for (let r = 0; r * 74 + 24 < h - 60; r++) for (let k = 0; k < cols; k++) {
        const v = hash(seed + i * 17 + r * 5 + k);
        const wx = x + 14 + (k * (wd - 24)) / cols;
        const wy = top + 22 + r * 74;
        if (v < 0.42) { g.lineWidth = 1.6; g.strokeRect(wx + 3, wy, 24, 42); continue; }
        g.fillRect(wx + 3, wy, 24, 42);
        g.save();
        g.globalCompositeOperation = 'source-over';
        g.fillRect(wx + 14, wy, 2.4, 42);
        g.fillRect(wx + 3, wy + 15, 24, 2.4);
        if (v > 0.9) { g.beginPath(); g.arc(wx + 11, wy + 26, 6, 0, TAU); g.fill(); g.fillRect(wx + 3, wy + 32, 16, 12); }
        g.restore();
      }
    });
    x += wd;
  }
}

function town(c: C, t: number, cam: Cam, live: number): void {
  lit(c, NIGHT, 800, 520, 900, 0.62);
  plane(c, cam, 0.3, () => sheet(c, 'rue0', { paper: NIGHT, depth: 0.42, light: [800, 560], ...WIDE }, (g) => houses(g, -200, 1800, 640, 220, 420, 96, 11)));
  plane(c, cam, 0.5, () => {
    // Warm behind the glass of the station.
    c.fillStyle = shades(c, 0, 420, 0, 720, [[0, '#ffc86e'], [1, '#ffe9b8']]);
    c.fillRect(530, 340, 540, 372);
    for (let i = 0; i < 7; i++) { const x = 560 + ((i * 97 + t * (i % 2 ? 9 : -7) * live + 2000) % 480); c.fillStyle = 'rgba(120,60,40,0.55)'; c.fill(shape(`M${x - 13} 712C${x - 13} 668 ${x - 10} 654 ${x - 5} 650A9 11 0 1 1 ${x + 5} 650C${x + 10} 654 ${x + 13} 668 ${x + 13} 712Z`)); }
    sheet(c, 'rue1', { paper: NIGHT, depth: 0.6, light: [800, 600], ...WIDE }, (g) => {
      g.fillRect(-200, 716, 2000, 400);
      g.beginPath(); g.moveTo(520, 720); g.lineTo(520, 330); g.lineTo(800, 196); g.lineTo(1080, 330); g.lineTo(1080, 720); g.fill();
      g.fillRect(496, 322, 608, 16);
      hole(g, () => {
        g.beginPath(); g.arc(800, 282, 39, 0, TAU); g.fill();
        for (let i = 0; i < 5; i++) { const x = 552 + i * 101; g.beginPath(); g.moveTo(x, 700); g.lineTo(x, 470); g.arc(x + 46, 470, 46, Math.PI, 0); g.lineTo(x + 92, 700); g.fill(); }
        g.font = `52px ${FONT}`; g.textAlign = 'center'; g.fillText('GARE', 800, 396);
        g.lineWidth = 2; g.strokeRect(700, 348, 200, 60);
      });
      for (let i = 0; i < 5; i++) { const x = 552 + i * 101; for (const q of [30, 60]) g.fillRect(x + q, 424, 3, 280); for (const y of [470, 540, 610]) g.fillRect(x, y, 92, 3); }
    });
    // Ten past eleven, always.
    c.fillStyle = '#fff3cc'; c.beginPath(); c.arc(800, 282, 36, 0, TAU); c.fill();
    c.strokeStyle = tone(NIGHT, 0.95); c.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; c.lineWidth = i % 3 ? 1.8 : 3.6; c.beginPath(); c.moveTo(800 + Math.cos(a) * 28, 282 + Math.sin(a) * 28); c.lineTo(800 + Math.cos(a) * 32, 282 + Math.sin(a) * 32); c.stroke(); }
    for (const [a, l, w] of [[-Math.PI / 2 + (11.17 / 12) * TAU, 17, 4.6], [-Math.PI / 2 + TAU / 6, 25, 3.4]]) { c.lineWidth = w; c.beginPath(); c.moveTo(800, 282); c.lineTo(800 + Math.cos(a) * l, 282 + Math.sin(a) * l); c.stroke(); }
  });
  plane(c, cam, 0.8, () => {
    c.fillStyle = '#ffcf7c';
    c.fillRect(70, 540, 320, 200);
    for (const [x0, x1, y0] of [[-160, 440, 330], [1170, 1780, 290]]) { c.fillStyle = shades(c, 0, y0, 0, 520, [[0, 'rgba(255,190,96,0)'], [0.3, 'rgba(255,196,104,0.9)'], [1, 'rgba(255,196,104,0.9)']]); c.fillRect(x0, y0 + 70, x1 - x0, 560 - y0 - 40); }
    sheet(c, 'rue2', { paper: NIGHT, depth: 0.8, light: [800, 620], ...WIDE }, (g) => {
      g.fillRect(-200, 744, 2000, 400);
      houses(g, -200, 470, 744, 380, 640, 190, 51);
      houses(g, 1150, 1800, 744, 420, 660, 190, 77);
      // The café, its awning, two tables under it.
      g.fillRect(60, 520, 380, 240);
      hole(g, () => { g.fillRect(84, 600, 190, 118); g.fillRect(300, 600, 70, 146); g.font = `46px ${FONT}`; g.textAlign = 'center'; g.fillText('CAFÉ DE LA GARE', 250, 566); });
      for (const x of [146, 210]) g.fillRect(x, 600, 4, 118);
      g.beginPath(); g.moveTo(46, 578); g.lineTo(454, 578); g.lineTo(476, 616); for (let i = 0; i < 9; i++) g.quadraticCurveTo(476 - (i + 0.5) * 50, 640, 476 - (i + 1) * 50, 616); g.fill();
      for (const x of [130, 190, 245]) { g.fillRect(x - 2, 688, 4, 40); g.fillRect(x - 20, 686, 40, 5); }
    });
  });
  plane(c, cam, 1, () => {
    sheet(c, 'rue3', { paper: NIGHT, depth: 0.9, light: [800, 740], ...WIDE }, (g) => {
      g.fillRect(-200, 772, 2000, 300);
      hole(g, () => { g.lineWidth = 2; g.globalAlpha = 0.8; for (let r = 0; r < 7; r++) { const y = 780 + r * r * 2.6 + r * 9; const w = 46 + r * 14; for (let i = -6; i < 40; i++) { g.beginPath(); g.ellipse(i * w + (r % 2) * w * 0.5, y + 14 + r * 2, w * 0.45, 8 + r * 2.3, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); } } });
      for (const x of [500, 1120]) { g.fillRect(x - 4, 440, 8, 350); g.fillRect(x - 12, 760, 24, 24); g.fillRect(x - 26, 470, 52, 5); g.beginPath(); g.moveTo(x - 24, 400); g.lineTo(x, 376); g.lineTo(x + 24, 400); g.fill(); g.beginPath(); g.moveTo(x - 17, 400); g.lineTo(x + 17, 400); g.lineTo(x + 11, 442); g.lineTo(x - 11, 442); g.fill(); hole(g, () => g.fill(shape(`M${x - 12} 404H${x + 12}L${x + 8} 438H${x - 8}Z`))); }
    });
    const tw = 0.9 + 0.1 * Math.sin(t * 9) * Math.sin(t * 3.1);
    for (const x of [500, 1120]) { c.fillStyle = '#fff0bc'; c.fill(shape(`M${x - 11} 405H${x + 11}L${x + 7} 437H${x - 7}Z`)); glow(c, x, 420, 240, WINDOW, 0.8 * tw); }
    // The light lies in the wet stones.
    c.save();
    c.globalCompositeOperation = 'screen';
    for (const [x, w] of [[190, 110], [500, 24], [800, 200], [1120, 24]] as const) for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(255,200,110,${0.22 - i * 0.022})`; c.fillRect(x - w + Math.sin(t * 2.2 * live + i) * 7 * live, 786 + i * 13, w * 2 - (i % 3) * w * 0.4, 5); }
    c.restore();
  });
}

export function street(c: C, t: number, seen: number): void {
  // One steps back: the town is on a cloth, and the cloth hangs in a theatre.
  const z = mix(1, 0.7, seen);
  const cam: Cam = { x: 800 + Math.sin(t * 0.2) * 10 * (1 - seen), y: 450, z: 1.04 };
  const rainy = seen > 0 ? 3.1 : t;
  if (seen > 0) {
    lit(c, AMBER, 800, 420, 1200, 0.9);
    sheet(c, 'dos0', { paper: AMBER, depth: 0.72, light: [800, 420], ...WIDE }, (g) => { for (let i = 0; i < 12; i++) { g.fillRect(-160 + i * 180, -100, 6, 1000); } g.fillRect(-200, 20, 2000, 20); g.fillRect(-200, 780, 2000, 300); for (const x of [30, 1500]) { g.fillRect(x, -100, 10, 1000); g.fillRect(x + 62, -100, 10, 1000); for (let i = 0; i < 17; i++) g.fillRect(x, -60 + i * 52, 70, 7); } });
  }
  c.save();
  c.translate(800, mix(450, 400, seen));
  c.scale(z, z);
  c.translate(-800, -450);
  c.beginPath();
  c.rect(-1, -1, 1602, 902);
  c.save();
  c.clip();
  town(c, t, cam, 1 - seen);
  rain(c, rainy, -40, 1760, 0, 900, 260, 0.55);
  if (seen < 0.9) {
    c.strokeStyle = `rgba(220,236,248,${0.5 * (1 - seen)})`;
    c.lineWidth = 1.8;
    for (let i = 0; i < 26; i++) { const k = (t * 1.6 + hash(i)) % 1; const n = Math.floor(t * 1.6 + hash(i)); c.globalAlpha = 1 - k; c.beginPath(); c.ellipse(hash(i * 7 + n) * 1600, 790 + hash(i * 3 + n * 5) * 100, 4 + k * 20, 1.4 + k * 6, 0, 0, TAU); c.stroke(); }
    c.globalAlpha = 1;
  }
  press(c, 0.6, 800, 560);
  if (seen > 0) {
    // It has been folded; it is sewn from five widths; it moves a little.
    for (let i = 0; i < 5; i++) { const x = 160 + i * 320; const g = c.createLinearGradient(x - 90, 0, x + 90, 0); const a = 0.2 * seen * (1 + 0.3 * Math.sin(t * 0.9 + i)); g.addColorStop(0, 'rgba(255,240,210,0)'); g.addColorStop(0.47, `rgba(255,240,210,${a})`); g.addColorStop(0.53, `rgba(8,6,20,${a * 1.5})`); g.addColorStop(1, 'rgba(8,6,20,0)'); c.fillStyle = g; c.fillRect(x - 90, 0, 180, 900); }
  }
  c.restore();
  if (seen > 0) {
    c.globalAlpha = clamp(seen * 3);
    const k = card(AMBER, 0.95, 0, 1, 0.6);
    piece(c, shape('M-40 -30H1640V4H-40ZM-30 896H1630V924H-30Z'), k, z);
    for (let i = 0; i < 9; i++) { c.fillStyle = k.col; c.fillRect(30 + i * 192, -500, 6, 480); piece(c, shape(`M${20 + i * 192} -36H${46 + i * 192}V10H${20 + i * 192}Z`), k, z); }
    c.fillStyle = '#f0dcae';
    c.font = `44px ${HAND}`;
    c.textAlign = 'left';
    c.fillText('Rue, pluie. 12 m × 7. Ne pas plier.', 24, 962);
    c.globalAlpha = 1;
  }
  c.restore();
  if (seen > 0) {
    c.save();
    c.globalAlpha = clamp(seen * 1.6);
    c.translate(0, (1 - seen) * 160);
    sheet(c, 'dos1', { paper: AMBER, depth: 0.88, light: [800, 760], ...WIDE }, (g) => planks(g, 808, 1000, 800, 160));
    c.restore();
    dust(c, t, 40, 200, 60, 1200, 760, 0.6 * seen);
  }
  // She walks up to it, and lifts her hand.
  lamp(c, card(NIGHT, 1, 0, -1, 0.6), { x: 800, y: 862, s: 3.6, head: -0.1 - seen * 0.12, arms: [0.3, -0.3 - seen * 2], lean: seen * 0.04, key: t * 0.6 });
  press(c, 0.3 * seen, 800, 520);
}
