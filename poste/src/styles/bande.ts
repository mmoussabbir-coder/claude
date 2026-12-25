// 2. A page of comics: one even line, flat colours, two tones and no more, a few hatches where it is dark.
import { noise } from '../render/mesh';
import { flakes, H, SUN, W, type Role, type Shape } from './scene';
import { over, trace, type Ctx } from './kit';

const INK = '#1d1a2b';
/** Lit colour, shade colour. */
const C: Record<Role, [string, string]> = {
  sun: ['#fff3c9', '#fff3c9'], cloud: ['#fffaf0', '#f6cfa8'], peakLit: ['#f2a27a', '#f2a27a'], peakShade: ['#8a6a9a', '#8a6a9a'], peakSnow: ['#fffaf0', '#fffaf0'], peakSnowShade: ['#c3c4e6', '#c3c4e6'], hill2: ['#ffe9d2', '#e9c9d6'], hill: ['#dfe9f5', '#b9c8e8'],
  wall: ['#d9824a', '#a4553f'], wall2: ['#3f8f8a', '#2c6671'], roof: ['#fffaf0', '#c9d3ee'], window: ['#ffd84d', '#ffd84d'], wood: ['#8f5a48', '#5d3a40'], smoke: ['#fff3e2', '#ecc7c0'], firFar: ['#2f9a86', '#226c74'], fir: ['#1f9180', '#155a6b'], firGold: ['#f7b538', '#d8772f'], firSnow: ['#fffdf6', '#bfd0ee'], trunk: ['#7a4a45', '#4f3040'],
  gorge: ['#9a86b8', '#7d6aa3'],
  earth: ['#5a3f6b', '#3d2c55'], stone: ['#8b6a94', '#5f4877'], snow: ['#fffdf6', '#b7cdee'], post: ['#e85d43', '#b53d44'], postGable: ['#f9b84a', '#e08a3a'], door: ['#1f8f93', '#176a7a'], trim: ['#fff6e4', '#e2d3cf'], iron: ['#3a3350', '#2a2540'], box: ['#ffd23f', '#e69a2b'], letter: ['#fffdf6', '#e8dccb'], lamp: ['#ffe08a', '#ffe08a'], puff: ['#fffdf6', '#bcd2f0'],
  fur: ['#d99a5b', '#a86648'], furBack: ['#94573f', '#94573f'], pale: ['#fff3df', '#e8cfb8'], pink: ['#f08a7e', '#f08a7e'], cap: ['#2c4fa3', '#1e3677'], badge: ['#ffd23f', '#ffd23f'], scarf: ['#ff3b30', '#b81f38'], scarfBack: ['#a31b36', '#a31b36'], bag: ['#a85b32', '#743a30'], eye: ['#1d1a2b', '#1d1a2b'], shine: ['#ffffff', '#ffffff'], burrow: ['#ffd84d', '#ffd84d'],
};
export function bande(c: Ctx, shapes: Shape[]): void {
  const U = c.canvas.width / W; c.scale(U, U); c.lineJoin = c.lineCap = 'round';
  // the sky in flat steps, each edge drawn by hand
  const steps = ['#2aa7b8', '#4dbcbd', '#7fd0be', '#b5dfb8', '#e9e6a6', '#ffd98a', '#ffbf7a']; c.fillStyle = steps[0]; c.fillRect(0, 0, W, H);
  steps.slice(1).forEach((s, i) => { c.fillStyle = s; c.beginPath(); c.moveTo(-1, H); for (let x = -1; x <= W + 1; x += 0.4) c.lineTo(x, 2.0 + i * 1.45 + 0.35 * noise(x * 0.16, i * 3) + 0.10 * noise(x * 0.6, i) - 1.7 * Math.exp(-(((x - SUN[0]) / 5) ** 2))); c.lineTo(W + 1, H); c.fill(); });
  for (const [r, a] of [[3.1, 0.35], [2.4, 0.5]]) { c.fillStyle = `rgba(255,243,201,${a})`; c.beginPath(); c.arc(SUN[0], SUN[1], r, 0, 7); c.fill(); }
  shapes.forEach((s, n) => {
    const [lit, dark] = C[s.k];
    if (s.k === 'lamp') { c.fillStyle = 'rgba(255,224,138,.38)'; for (const q of [1.15, 0.75]) { c.beginPath(); c.arc(22, 8, q, 0, 7); c.fill(); } return; }
    c.save(); trace(c, s.p); c.fillStyle = dark; c.fill(); c.clip();
    // light comes from the right, from above: the lit tone is the same shape, pushed towards it
    const big = s.k === 'fir' || s.k === 'firGold' || s.k === 'firFar' ? 0.42 * s.size : s.k === 'snow' || s.k === 'puff' || s.k === 'cloud' ? 0.22 * Math.max(0.5, s.size) : s.k === 'earth' || s.k === 'hill' || s.k === 'hill2' ? 0 : 0.13 * s.size ** 0.7;
    c.fillStyle = lit; c.save(); c.translate(big * 0.85, -big * 0.75); trace(c, s.p); c.fill(); c.restore();
    if (s.k === 'earth') { c.fillStyle = dark; s.lines.forEach((l, i) => { if (i % 2) return; const m = s.lines[i + 1]; if (!m) return; trace(c, [...l.p, ...[...m.p].reverse()]); c.fill(); }); }
    if (s.k === 'hill' || s.k === 'hill2') { c.strokeStyle = dark; c.lineWidth = 0.05; over(s, 0.5, n + 9, (x, y, a, _l, r) => { if (r() < 0.4) return; const q = 0.2 + r() * 0.4; c.beginPath(); c.moveTo(x - q, y - q * Math.tan(a)); c.lineTo(x + q, y + q * Math.tan(a)); c.stroke(); }); }
    // hatches, only in the deepest shade
    if (['peakShade', 'fir', 'firFar', 'earth', 'post', 'fur', 'cap', 'bag', 'wood'].includes(s.k)) { c.strokeStyle = INK; c.globalAlpha = s.far > 0.7 ? 0.35 : 0.75; const st = s.hero ? 0.085 : s.k === 'earth' ? 0.2 : 0.15; c.lineWidth = s.hero ? 0.022 : 0.026; over(s, st, n * 3 + 1, (x, y, _a, l, r) => { if (l > (s.k === 'peakShade' ? 0.12 : 0.17) + 0.06 * r()) return; const q = st * 1.25, a = s.hero ? 0.95 : 0.85; c.beginPath(); c.moveTo(x - Math.cos(a) * q, y + Math.sin(a) * q); c.lineTo(x + Math.cos(a) * q, y - Math.sin(a) * q); c.stroke(); }); c.globalAlpha = 1; }
    c.restore();
    const w = s.hero ? 0.062 : s.far > 0.7 ? 0.032 : s.far > 0.3 ? 0.036 : 0.055; c.strokeStyle = s.far > 0.7 ? '#4b3f6b' : INK;
    if (s.k !== 'sun' && s.k !== 'shine') { c.lineWidth = w; trace(c, s.p); c.stroke(); }
    c.lineWidth = Math.min(w, 0.04); for (const l of s.lines) { if (s.k === 'cloud') c.strokeStyle = '#e9a98a'; if (s.k === 'earth') c.strokeStyle = 'rgba(29,26,43,.55)'; trace(c, l.p, false); c.stroke(); c.strokeStyle = INK; }
  });
  for (const f of flakes(150, 5)) { c.fillStyle = '#fffdf6'; c.strokeStyle = INK; c.lineWidth = 0.022; c.beginPath(); c.arc(f.x, f.y, f.r * 1.05, 0, 7); c.fill(); if (f.r > 0.05) c.stroke(); }
  // speed, as comics write it
  c.strokeStyle = INK; for (const [x, y, l] of [[9.4, 6.7, 1.5], [8.7, 7.5, 1.9], [9.9, 8.9, 1.1]]) { c.lineWidth = 0.05; c.beginPath(); c.moveTo(x, y + 0.2); c.lineTo(x + l, y - 0.02); c.stroke(); }
}
