// The store (chapter 1): costumes under their covers, on two long rails. From behind the set one sees what the covers
// are for: twenty-eight puppets, each with its number, and one empty hook.

import type { GameSimulation } from '../simulation';
import { paintPuppetHung } from './theatre/puppet';

type C = CanvasRenderingContext2D;

export const STORE_W = 42 * 64;
const EACH = 14;

/** `x`, `floor`: the left end of the rails and the floor of the room. */
export function drawStore(c: C, sim: GameSimulation, x: number, floor: number): void {
  const behind = sim.worldSide === 1;
  const age = sim.worldTime - sim.sideT0;
  for (let row = 0; row < 2; row++) {
    const rail = floor - 520 + row * 214;
    const x0 = x + row * 74;
    c.strokeStyle = '#1c1210';
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(x0 - 40, rail);
    c.lineTo(x0 + STORE_W - 60, rail);
    c.stroke();
    c.strokeStyle = '#8a6636';
    c.lineWidth = 4;
    c.stroke();
    for (let i = 0; i < EACH + (row ? 1 : 0); i++) {
      const n = row * EACH + i + 1;
      const px = x0 + 40 + i * 172;
      const sway = Math.sin(sim.worldTime * 0.8 + n * 1.7) * 0.02 + Math.exp(-Math.max(0, age) * 1.6) * Math.sin(age * 7 + n) * 0.08 * (age < 4 ? 1 : 0);
      c.save();
      c.translate(px, rail);
      c.rotate(sway);
      c.strokeStyle = '#b98a43';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 5, 6, Math.PI * 0.9, Math.PI * 2.3);
      c.lineTo(0, 22);
      c.stroke();
      if (n === 29) {
        tag(c, 0, 30, '29');
      } else if (behind) {
        paintPuppetHung(c, 0, 118, 20, 1.75, '#2c2118', '#a88a58', '#120b09', n, false);
        tag(c, 15, 122, String(n));
      } else cover(c, n);
      c.restore();
    }
  }
}

/** A grey cover, tied at the neck, with something long in it. */
function cover(c: C, n: number): void {
  const w = 27 + ((n * 7) % 5);
  const h = 146 + ((n * 13) % 9);
  c.fillStyle = n % 3 ? '#4c4550' : '#564b4e';
  c.strokeStyle = '#171114';
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(-5, 22);
  c.quadraticCurveTo(-w, 32, -w, 62);
  c.quadraticCurveTo(-w - 3, h * 0.7, -w + 3, h);
  c.quadraticCurveTo(-w / 2, h + 7, 0, h);
  c.quadraticCurveTo(w / 2, h - 5, w - 2, h + 2);
  c.quadraticCurveTo(w + 3, h * 0.6, w, 62);
  c.quadraticCurveTo(w, 32, 5, 22);
  c.closePath();
  c.fill();
  c.stroke();
  c.strokeStyle = 'rgba(20,12,16,0.5)';
  c.lineWidth = 2;
  for (const f of [-0.45, 0.1, 0.55]) {
    c.beginPath();
    c.moveTo(w * f * 0.4, 40);
    c.quadraticCurveTo(w * f, h * 0.5, w * f * 1.05, h - 6);
    c.stroke();
  }
  c.fillStyle = '#c9b98f';
  c.fillRect(-6, 22, 12, 4);
}

function tag(c: C, x: number, y: number, text: string): void {
  c.save();
  c.translate(x, y);
  c.rotate(0.1);
  c.fillStyle = '#efe3c6';
  c.strokeStyle = '#1c1210';
  c.lineWidth = 1.6;
  c.beginPath();
  c.rect(-14, 0, 28, 20);
  c.fill();
  c.stroke();
  c.fillStyle = '#2a1a14';
  c.font = '700 17px "League Gothic", "Arial Narrow", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 0, 11);
  c.restore();
}
