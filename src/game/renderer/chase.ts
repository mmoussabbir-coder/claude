// What runs after her (simulation/chase.ts), in each look: the safety curtain, the bill poster's roller, a stroke of
// ink. Drawn last, over the light: nothing is left of the room behind it.

import type { GameSimulation } from '../simulation';
import type { GameStyle } from '../style';

type C = CanvasRenderingContext2D;
const FONT = '"League Gothic", "Arial Narrow", sans-serif';

const hash = (n: number): number => {
  const x = Math.sin(n * 91.7 + 13.1) * 43758.5453;
  return x - Math.floor(x);
};

export function drawChases(look: GameStyle, c: C, sim: GameSimulation, x0: number, y0: number, w: number, h: number): void {
  for (const ch of sim.chases) {
    if (!ch.on || ch.x < x0 - 260 || ch.x > x0 + w + 260) continue;
    const x = ch.x;
    c.save();
    if (look === 'affiche') roller(c, x, x0, y0, h, sim.worldTime);
    else if (look === 'encre') stroke(c, x, x0, y0, h, sim.worldTime);
    else curtain(c, x, x0, y0, h, sim.worldTime);
    c.restore();
  }
}

/** Iron, closing sideways: ribs, rivets, a striped edge and its beacon. */
function curtain(c: C, x: number, x0: number, y0: number, h: number, t: number): void {
  c.fillStyle = '#08070a';
  c.fillRect(x0 - 20, y0 - 20, x - 150 - x0 + 20, h + 40);
  const g = c.createLinearGradient(x - 170, 0, x, 0);
  g.addColorStop(0, '#08070a');
  g.addColorStop(0.3, '#2c2f36');
  g.addColorStop(1, '#565c66');
  c.fillStyle = g;
  c.fillRect(x - 170, y0 - 20, 170, h + 40);
  const jig = Math.sin(t * 46) * 1.6;
  c.translate(0, jig);
  for (let i = 0; i < 4; i++) {
    c.fillStyle = 'rgba(8,8,12,0.5)';
    c.fillRect(x - 158 + i * 32, y0 - 20, 7, h + 40);
    c.fillStyle = 'rgba(220,226,236,0.16)';
    c.fillRect(x - 151 + i * 32, y0 - 20, 3, h + 40);
  }
  // The striped edge.
  c.save();
  c.beginPath();
  c.rect(x - 26, y0 - 20, 26, h + 40);
  c.clip();
  c.fillStyle = '#efe6cf';
  c.fillRect(x - 26, y0 - 20, 26, h + 40);
  c.fillStyle = '#c4281c';
  for (let y = Math.floor(y0 / 56) * 56 - 56; y < y0 + h + 60; y += 56) {
    c.beginPath();
    c.moveTo(x - 26, y + 28);
    c.lineTo(x, y);
    c.lineTo(x, y + 28);
    c.lineTo(x - 26, y + 56);
    c.fill();
  }
  c.restore();
  c.fillStyle = '#0c0b0e';
  c.fillRect(x - 30, y0 - 20, 4, h + 40);
  c.fillRect(x - 2, y0 - 20, 3, h + 40);
  c.save();
  c.translate(x - 88, y0 + h * 0.5);
  c.rotate(-Math.PI / 2);
  c.font = `64px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = 'rgba(239,230,207,0.82)';
  c.fillText('RIDEAU DE FER', 0, 0);
  c.restore();
  // Its warning light, turning.
  const beam = 0.5 + 0.5 * Math.sin(t * 9);
  const glow = c.createRadialGradient(x, y0 + 70, 4, x, y0 + 70, 260);
  glow.addColorStop(0, `rgba(255,80,50,${0.55 * beam})`);
  glow.addColorStop(1, 'rgba(255,60,40,0)');
  c.fillStyle = glow;
  c.fillRect(x - 40, y0 - 200, 320, 540);
  // Sparks where it scrapes the floor.
  c.strokeStyle = '#ffd98a';
  c.lineWidth = 2.4;
  for (let i = 0; i < 9; i++) {
    const p = (t * 3.1 + hash(i)) % 1;
    const y = y0 + h * hash(i * 3.7);
    c.globalAlpha = 1 - p;
    c.beginPath();
    c.moveTo(x + p * 70, y - p * 30 + p * p * 60);
    c.lineTo(x + p * 70 + 9, y - p * 30 + p * p * 60 - 4);
    c.stroke();
  }
}

/** A roller of paste, laying the same bill over everything. */
function roller(c: C, x: number, x0: number, y0: number, h: number, t: number): void {
  c.fillStyle = '#ffd23a';
  c.fillRect(x0 - 20, y0 - 20, x - 40 - x0 + 20, h + 40);
  c.save();
  c.beginPath();
  c.rect(x0 - 20, y0 - 20, x - 40 - x0 + 20, h + 40);
  c.clip();
  c.fillStyle = '#15100f';
  c.font = `190px ${FONT}`;
  c.textBaseline = 'top';
  c.textAlign = 'left';
  const step = 640;
  for (let y = Math.floor(y0 / 210) * 210; y < y0 + h; y += 210)
    for (let q = Math.floor(x0 / step) * step - step; q < x; q += step) {
      const odd = Math.floor(y / 210) & 1;
      c.fillStyle = odd ? '#e0261a' : '#15100f';
      c.fillText(odd ? 'DEMAIN' : 'DERNIÈRE', q + odd * 180, y);
    }
  c.restore();
  // Wet paste, dripping ahead.
  c.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 12; i++) {
    const y = y0 + ((hash(i) * h + t * 60) % h);
    c.beginPath();
    c.ellipse(x + 8 + hash(i + 3) * 16, y, 5 + hash(i) * 6, 9 + hash(i + 7) * 14, 0, 0, 7);
    c.fill();
  }
  c.fillStyle = '#15100f';
  c.fillRect(x - 74, y0 - 20, 78, h + 40);
  c.fillStyle = '#ffffff';
  c.fillRect(x - 69, y0 - 20, 68, h + 40);
  c.fillStyle = '#15100f';
  for (let i = 0; i < 40; i++) {
    const p = (hash(i) + t * 1.4) % 1;
    c.globalAlpha = 0.55;
    c.fillRect(x - 69 + p * 66, y0 - 20 + (i / 40) * (h + 40), 3, h / 44);
  }
}

/** She is being struck out: one thick line, to and fro, faster and faster. */
function stroke(c: C, x: number, x0: number, y0: number, h: number, t: number): void {
  c.fillStyle = '#14100f';
  c.fillRect(x0 - 20, y0 - 20, Math.max(0, x - 250 - x0 + 20), h + 40);
  c.strokeStyle = '#14100f';
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.lineWidth = 34;
  const boil = Math.floor(t * 12);
  c.beginPath();
  let first = true;
  for (let k = 0; k < 13; k++) {
    const px = x - 262 + k * 20;
    const up = k % 2 === 0;
    for (let i = 0; i <= 8; i++) {
      const u = up ? i / 8 : 1 - i / 8;
      const y = y0 - 30 + u * (h + 60);
      const q = px + u * 14 + Math.sin(u * 5 + k * 1.7) * 13 + (hash(boil + k * 9 + i) - 0.5) * 9;
      if (first) c.moveTo(q, y);
      else c.lineTo(q, y);
      first = false;
    }
  }
  c.stroke();
  // The nib, running down the front of it.
  const y = y0 + h * (0.5 - 0.5 * Math.cos(t * 13));
  c.fillStyle = '#d9261c';
  c.beginPath();
  c.arc(x - 6, y, 13, 0, 7);
  c.fill();
  c.fillStyle = '#14100f';
  for (let i = 0; i < 10; i++) {
    const p = (t * 2.2 + hash(i)) % 1;
    c.beginPath();
    c.arc(x + p * 90 * hash(i + 2) + 6, y0 + hash(i * 5 + Math.floor(t * 2.2 + hash(i))) * h, 6 * (1 - p) + 1, 0, 7);
    c.fill();
  }
}
