// 4. Pixel art: 480 x 270 points, a short palette, light laid in dots, one dark line around who matters.
import { noise } from '../render/mesh';
import { flakes, SUN, W, type Role, type Shape } from './scene';
import { box, hex, inside, sheet, type Ctx } from './kit';

/** From dark to light. */
const R: Record<Role, string[]> = {
  sun: ['#ffd9a0', '#fff1cf', '#fff7e0'], cloud: ['#3f6f8c', '#6fa3ae', '#b9d3c4', '#f3ecd2'], peakShade: ['#1b3a57', '#24506b', '#2f667d'], peakLit: ['#2f667d', '#4d8a94', '#86b3a6', '#cfcf9f'], peakSnow: ['#a9cfd0', '#e9f1e2', '#fffbe9'], peakSnowShade: ['#4d8a9c', '#7fb4bd', '#a9cfd0'], hill2: ['#5d9aa6', '#8fc0bf', '#c9e0d2'], hill: ['#6fa8bd', '#a4cfd6', '#dcefe8'],
  wall: ['#4a2f33', '#7a4639', '#a86643'], wall2: ['#3d3b4a', '#5f5a5f', '#8a7a6a'], roof: ['#a9cfd6', '#e6f3ee', '#ffffff'], window: ['#ffb338', '#ffd75e', '#fff0a0'], wood: ['#33232b', '#54363a', '#7a4f48'], smoke: ['#7fa3ae', '#b9cfcb', '#e6ead8'], firFar: ['#123a44', '#1c5557', '#2f7564', '#5a9a72'], fir: ['#0b2430', '#103b42', '#1b5a50', '#38805a', '#7aa85f'], firGold: ['#6b3324', '#a85a28', '#dd9032', '#ffcb58'], firSnow: ['#6fa8bd', '#b5dbe0', '#eef8f3', '#ffffff'], trunk: ['#23181f', '#3f2a2c'],
  gorge: ['#1d3550', '#2b5068', '#447486', '#6b9aa0'],
  earth: ['#130f1c', '#1f1829', '#33253a', '#51384a', '#7a5254'], stone: ['#2b2333', '#54475a', '#857580', '#b8a79c'], snow: ['#4f86b0', '#8fc1d8', '#d3ecf0', '#ffffff'], post: ['#16343f', '#1f4c55', '#2f6a6c', '#4f8c80'], postGable: ['#8a4b26', '#c47a30', '#eba643', '#ffcf6b'], door: ['#7a4024', '#b56a2c', '#e39a3e'], trim: ['#b8a98c', '#ead9b4', '#fff6dc'], iron: ['#14121c', '#2a2836', '#4a4a5a'], box: ['#c47a14', '#f2b21e', '#ffdb4d'], letter: ['#e0cfa8', '#fff6dc', '#ffffff'], lamp: ['#ffb338'], puff: ['#7db4d2', '#c9e6ee', '#ffffff'],
  fur: ['#5c3526', '#8f5a35', '#c48a4e', '#ebbd78'], furBack: ['#4a2b24', '#6b4230', '#8a5a3c'], pale: ['#d9b98f', '#fbe9c6', '#fff8e4'], pink: ['#c75f5a', '#f08f7a', '#ffb39a'], cap: ['#141d3f', '#22356b', '#3b59a3'], badge: ['#ffcf3d', '#ffe98a'], scarf: ['#8a1226', '#cf2230', '#ff4a38', '#ff7a55'], scarfBack: ['#6b0d24', '#9c1829'], bag: ['#4a2417', '#7a3f20', '#b0662f'], eye: ['#120c14'], shine: ['#ffffff'], burrow: ['#ffb338'],
};
const SKY = ['#0f2a47', '#143b5a', '#1b5069', '#2a6a78', '#458a86', '#74a98c', '#aac48f', '#dcd596', '#f8d98a', '#ffc073'];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export function pixel(out: Ctx, shapes: Shape[]): void {
  const w = 480, h = 270, U = w / W, small = sheet(w, h), img = small.createImageData(w, h), D = img.data, own = new Int16Array(w * h).fill(-1);
  const put = (x: number, y: number, c: string) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const j = (y * w + x) * 4, v = hex(c); D[j] = v[0]; D[j + 1] = v[1]; D[j + 2] = v[2]; D[j + 3] = 255; };
  const tone = (r: string[], l: number, x: number, y: number) => r[Math.max(0, Math.min(r.length - 1, Math.floor(l * r.length + (BAYER[(y & 3) * 4 + (x & 3)] - 0.5) * 0.62)))];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / U, v = y / U, d = Math.hypot(u - SUN[0], (v - SUN[1]) * 1.25); put(x, y, tone(SKY, Math.min(1, Math.max(v / 13.5 * 0.86, 0.96 - d / 7.5) + 0.03 * noise(u * 0.3, v * 2.2)), x, y)); }
  shapes.forEach((s, n) => {
    const r = R[s.k];
    if (s.k === 'lamp') { for (let y = 85; y < 155; y++) for (let x = 290; x < 370; x++) { const d = Math.hypot(x - 330, y - 120) / 34, j = (y * w + x) * 4; if (d < 1 && BAYER[(y & 3) * 4 + (x & 3)] < (1 - d) * 0.75) { D[j] = Math.min(255, D[j] + 85); D[j + 1] = Math.min(255, D[j + 1] + 50); D[j + 2] = Math.min(255, D[j + 2] + 8); } } return; }
    const [x0, y0, x1, y1] = box(s.p); let any = 0;
    for (let y = Math.floor(y0 * U); y <= y1 * U; y++) for (let x = Math.floor(x0 * U); x <= x1 * U; x++) { const u = (x + 0.5) / U, v = (y + 0.5) / U; if (x < 0 || y < 0 || x >= w || y >= h || !inside(s.p, u, v)) continue; any++; put(x, y, tone(r, s.light(u, v), x, y)); own[y * w + x] = s.hero ? 1000 : n; }
    if (!any) put(Math.round(((x0 + x1) / 2) * U), Math.round(((y0 + y1) / 2) * U), r[r.length - 1]);
    // the shape cuts itself out: its lower left points one tone darker
    if (!s.hero && s.far < 0.9 && any > 30 && s.k !== 'earth' && s.k !== 'hill' && s.k !== 'hill2') for (let y = Math.floor(y0 * U); y <= y1 * U; y++) for (let x = Math.floor(x0 * U); x <= x1 * U; x++) if (x > 0 && y < h - 1 && x < w && y >= 0 && own[y * w + x] === n && (own[(y + 1) * w + x] !== n || own[y * w + x - 1] !== n)) put(x, y, r[0]);
    for (const l of s.lines) for (let i = 1; i < l.p.length; i++) { const a = l.p[i - 1], b = l.p[i], k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * U); for (let q = 0; q <= k; q++) { const x = Math.floor((a[0] + ((b[0] - a[0]) * q) / k) * U), y = Math.floor((a[1] + ((b[1] - a[1]) * q) / k) * U); if (s.k === 'pale' ? own[y * w + x] >= 0 || i < 3 : own[y * w + x] === (s.hero ? 1000 : n)) put(x, y, s.k === 'pale' ? '#8a5a4a' : s.k === 'earth' ? '#51384a' : r[0]); } }
  });
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (own[i] !== 1000 && (own[i - 1] === 1000 || own[i + 1] === 1000 || own[i - w] === 1000 || own[i + w] === 1000)) put(x, y, '#1a1020'); }
  for (const f of flakes(170, 5)) { const x = Math.round(f.x * U), y = Math.round(f.y * U); put(x, y, '#ffffff'); if (f.r > 0.05) { put(x + 1, y, '#ffffff'); put(x, y + 1, '#d3ecf0'); put(x + 1, y + 1, '#d3ecf0'); } }
  small.putImageData(img, 0, 0); out.imageSmoothingEnabled = false; out.drawImage(small.canvas, 0, 0, out.canvas.width, out.canvas.height);
}
