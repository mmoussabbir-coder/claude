// 3. Chalk and pastel on black paper: only the light is drawn, the night is the paper itself.
import { noise } from '../render/mesh';
import { flakes, SUN, W, type Role, type Shape } from './scene';
import { grain, line, over, sheet, trace, type Ctx } from './kit';

const C: Record<Role, [string, number, string]> = { // colour of the strokes, how much, colour of the edge
  sun: ['#ff7a4a', 1.7, '#ffd0a0'], cloud: ['#8fa9c9', 0.7, '#b9cbe2'], peakLit: ['#4f7fa8', 0.85, '#7fb0d2'], peakShade: ['#2c4c78', 0.7, '#3f6796'], peakSnow: ['#e6f0fa', 1.0, '#ffffff'], peakSnowShade: ['#6f8fbd', 0.8, '#9db8dc'], hill2: ['#5f86b4', 0.55, '#9cc0e4'], hill: ['#86aed6', 0.55, '#cfe4f7'],
  wall: ['#7a5a4a', 0.6, '#c9a07a'], wall2: ['#5a6a7a', 0.6, '#a9b9c9'], roof: ['#dcebfa', 1.0, '#ffffff'], window: ['#ffc94d', 2.4, '#ffe9a8'], wood: ['#8a6a58', 0.7, '#c7a68c'], smoke: ['#8f9cb5', 0.55, '#a9b6cc'], firFar: ['#2f8f86', 0.9, '#4fb5a6'], fir: ['#2a9484', 1.0, '#58cdb2'], firGold: ['#d9952f', 1.2, '#ffcc66'], firSnow: ['#dfeefb', 1.1, '#ffffff'], trunk: ['#8a6048', 0.7, '#b58a6a'],
  gorge: ['#37506f', 0.6, '#5b7a9e'],
  earth: ['#6b5a78', 0.42, '#8f88ac'], stone: ['#7d7896', 0.7, '#b5afd0'], snow: ['#e8f3fd', 1.15, '#ffffff'], post: ['#4f86a8', 0.9, '#8cc4e4'], postGable: ['#c9813a', 0.9, '#f2b45e'], door: ['#d9a13f', 1.1, '#ffd98a'], trim: ['#f2ead8', 0.9, '#ffffff'], iron: ['#6a7488', 0.7, '#a5b0c6'], box: ['#ffc733', 1.6, '#ffe58f'], letter: ['#fff8e6', 1.4, '#ffffff'], lamp: ['#ffb84a', 1, '#ffb84a'], puff: ['#e4f1ff', 0.95, '#ffffff'],
  fur: ['#d9a06a', 1.45, '#ffd9a8'], furBack: ['#8a5a3c', 1.2, '#b98258'], pale: ['#fff0da', 1.6, '#ffffff'], pink: ['#ff9a8c', 1.6, '#ffc2b8'], cap: ['#4a78d8', 1.3, '#9cc0ff'], badge: ['#ffd95a', 2, '#fff0b0'], scarf: ['#ff3f35', 2.2, '#ff8f7a'], scarfBack: ['#b3202c', 1.6, '#d9404a'], bag: ['#b8682f', 1.3, '#f0a868'], eye: ['#0c0e16', 0, '#0c0e16'], shine: ['#ffffff', 3, '#ffffff'], burrow: ['#ffc94d', 1, '#ffc94d'],
};
export function craie(out: Ctx, shapes: Shape[]): void {
  const w = out.canvas.width, h = out.canvas.height, U = w / W, c = sheet(w, h); c.scale(U, U); c.lineCap = c.lineJoin = 'round';
  // the sky: wide strokes turning round the light
  for (let i = 0; i < 2600; i++) { const a = i * 2.39996, R = 2.1 + 19 * Math.sqrt(i / 2600), x = SUN[0] + Math.cos(a) * R * 1.15, y = SUN[1] + Math.sin(a) * R * 0.8; if (y > 11.5 || y < -0.5) continue; const l = Math.exp(-(R - 2) / 4.5), q = 0.35 + 0.35 * Math.abs(noise(i, 3)), d = a + 1.57 + 0.1 * noise(x, y); c.strokeStyle = l > 0.55 ? '#ff9a62' : l > 0.32 ? '#c98a8f' : l > 0.16 ? '#4f86ad' : '#2b5686'; c.globalAlpha = 0.16 + 0.42 * l + 0.10 * Math.abs(noise(x * 0.4, y)); c.lineWidth = 0.075; c.beginPath(); c.moveTo(x - Math.cos(d) * q * 1.15, y - Math.sin(d) * q * 0.8); c.lineTo(x + Math.cos(d) * q * 1.15, y + Math.sin(d) * q * 0.8); c.stroke(); }
  c.globalAlpha = 1;
  shapes.forEach((s, n) => {
    const [col, much, edge] = C[s.k];
    if (s.k === 'lamp') { const g = c.createRadialGradient(22, 8, 0.1, 22, 8, 2.6); g.addColorStop(0, 'rgba(255,184,74,.75)'); g.addColorStop(1, 'rgba(255,184,74,0)'); c.fillStyle = g; c.fillRect(19, 5, 6, 6); return; }
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = c.strokeStyle = '#000'; trace(c, s.p); c.fill(); if (s.hero) { c.lineWidth = 0.10; c.stroke(); } c.globalCompositeOperation = 'source-over';
    c.save(); trace(c, s.p); c.clip(); c.strokeStyle = col;
    if (much > 1.3) { c.fillStyle = col; c.globalAlpha = 0.5; c.fillRect(-1, -1, 40, 30); }
    const st = Math.max(0.05, 0.15 * s.size ** 0.5) * (s.hero ? 0.6 : 1);
    over(s, st, n * 5 + 2, (x, y, a, l, r) => { const v = Math.max(0, l * much); if (v < 0.09 + r() * 0.09) return; const q = st * (1.6 + r() * 1.7), b = a + (r() - 0.5) * 0.3; c.globalAlpha = Math.min(0.95, 0.25 + v * 0.62); c.lineWidth = st * (0.55 + 0.5 * r()); c.beginPath(); c.moveTo(x - Math.cos(b) * q, y - Math.sin(b) * q); c.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); c.stroke(); });
    c.restore(); c.globalAlpha = s.far > 0.7 ? 0.7 : 0.92; c.strokeStyle = edge; if (s.k !== 'eye') line(c, [...s.p, s.p[0]], s.hero ? 0.042 : s.far > 0.7 ? 0.035 : 0.05 * Math.max(0.55, s.size ** 0.4), 0.7, n);
    for (const l of s.lines) { c.globalAlpha = 0.6; line(c, l.p, l.w * 0.8, 0.6, n + 3); } c.globalAlpha = 1;
  });
  c.fillStyle = '#f4faff'; for (const f of flakes(260, 5)) { c.globalAlpha = 0.9; c.beginPath(); c.arc(f.x, f.y, f.r * 0.85, 0, 7); c.fill(); } c.globalAlpha = 1;
  // chalk only catches the teeth of the paper; a little dust stays around
  const dust = sheet(w >> 3, h >> 3); dust.drawImage(c.canvas, 0, 0, w >> 3, h >> 3); const soft = sheet(w, h); soft.filter = 'blur(14px)'; soft.drawImage(dust.canvas, 0, 0, w, h);
  const A = c.getImageData(0, 0, w, h).data, B = soft.getImageData(0, 0, w, h).data, g1 = grain(w, h, 0.62, 4), g2 = grain(w, h, 0.21, 9), g3 = grain(w, h, 0.012, 2), img = out.createImageData(w, h), D = img.data;
  for (let i = 0; i < w * h; i++) { const j = i * 4, t = g1[i] * 0.62 + g2[i] * 0.38, a = A[j + 3] / 255, k = Math.max(0, Math.min(1, (a * 1.18 - t * 0.92) * 3.2 + 0.16)) * (a > 0 ? 1 : 0), d = (B[j + 3] / 255) * 0.13, p = 0.9 + 0.35 * t + 0.25 * (g3[i] - 0.5); for (let q = 0; q < 3; q++) D[j + q] = [17, 19, 28][q] * p * (1 - k) + A[j + q] * k * (0.9 + 0.2 * t) + B[j + q] * d; D[j + 3] = 255; }
  out.putImageData(img, 0, 0);
}
