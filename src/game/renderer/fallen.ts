// The understudies who fell, sitting behind the set (simulation/fallen.ts). Seen only from behind.

import type { GameSimulation } from '../simulation';
import type { Fallen } from '../simulation/fallen';
import type { GameStyle } from '../style';

type C = CanvasRenderingContext2D;
interface Suit { line: string; shade: string; shade2: string; body: string; tag: string; ink: string; string: string }

const SUITS: Record<GameStyle, Suit> = {
  theatre: { line: '#140e10', shade: '#8d7a55', shade2: '#b39c6d', body: '#3d3440', tag: '#efe3c6', ink: '#2a1a14', string: 'rgba(240,226,196,0.55)' },
  affiche: { line: '#ffffff', shade: '#8fa0ff', shade2: '#c4ccff', body: '#15100f', tag: '#ffffff', ink: '#15100f', string: 'rgba(255,255,255,0.7)' },
  encre: { line: '#16110f', shade: '#fffdf3', shade2: '#fffdf3', body: '#16110f', tag: '#fffdf3', ink: '#16110f', string: 'rgba(150,140,130,0.8)' },
  neon: { line: '#0a1022', shade: '#5b77a8', shade2: '#87a3d0', body: '#1b2748', tag: '#dbe6ff', ink: '#0a1022', string: 'rgba(160,190,255,0.5)' },
};

/** Clapping lasts this long. */
const CLAP = 1.9;

export function drawFallen(look: GameStyle, c: C, sim: GameSimulation, v: { x: number; y: number; w: number; h: number }, inks?: { ink: string; paper: string }): void {
  if (sim.worldSide !== 1 || !sim.fallen.length) return;
  const suit = inks ? { ...SUITS[look], line: inks.ink, body: inks.ink, ink: inks.ink, shade: inks.paper, shade2: inks.paper, tag: inks.paper } : SUITS[look];
  const age = sim.worldTime - sim.sideT0;
  for (const f of sim.fallen) {
    if (f.x < v.x - 60 || f.x > v.x + v.w + 60 || f.y < v.y - 60 || f.y > v.y + v.h + 80) continue;
    const show = Math.min(1, Math.max(0, (age - Math.hypot(f.x - sim.player.x, f.y - sim.player.y) / 5200) / 0.2));
    if (show > 0) one(c, suit, sim, f, show, look);
  }
}

function one(c: C, s: Suit, sim: GameSimulation, f: Fallen, show: number, look: GameStyle): void {
  const t = sim.worldTime + f.n * 0.61;
  const clap = sim.worldTime - sim.clapT0;
  const clapping = clap >= 0 && clap < CLAP + (f.n % 5) * 0.12;
  const swing = f.from !== undefined ? Math.sin(t * 0.9) * 0.05 : 0;
  c.save();
  c.globalAlpha = show * (look === 'theatre' ? 0.92 : 0.85);
  if (f.from !== undefined) {
    c.translate(f.x, f.from);
    c.rotate(swing);
    c.strokeStyle = s.string;
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-7, 0);
    c.lineTo(-7, f.y - f.from - 34);
    c.moveTo(7, 0);
    c.lineTo(7, f.y - f.from - 34);
    c.stroke();
    c.translate(0, f.y - f.from);
  } else c.translate(f.x, f.y);
  const face = sim.player.x < f.x ? -1 : 1;
  c.scale(face, 1);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.strokeStyle = s.line;
  c.lineWidth = look === 'affiche' ? 3 : 2;
  // Legs in front of her, the back a little round.
  c.fillStyle = s.body;
  c.beginPath();
  c.moveTo(-8, -1);
  c.quadraticCurveTo(-11, -18, -3, -21);
  c.quadraticCurveTo(6, -20, 6, -8);
  c.lineTo(17, -6);
  c.lineTo(18, 0);
  c.lineTo(-8, 0);
  c.closePath();
  c.stroke();
  c.fill();
  // Hands: on her knees, or clapping.
  const beat = clapping ? Math.abs(Math.sin(sim.worldTime * 15 + f.n)) : 0;
  c.lineWidth = 3.4;
  c.strokeStyle = s.body;
  c.beginPath();
  c.moveTo(-1, -16);
  if (clapping) {
    c.lineTo(9, -15 - beat * 5);
    c.moveTo(3, -16);
    c.lineTo(11, -20 + beat * 4);
  } else c.lineTo(9, -8);
  c.stroke();
  // The lamp on her head is out. It turns to follow the one that is lit.
  const dy = Math.max(-0.35, Math.min(0.35, (sim.player.y - f.y) / 900));
  c.save();
  c.translate(1, -23 - (clapping ? beat * 1.5 : Math.sin(t * 1.3) * 0.5));
  c.rotate(dy);
  c.lineWidth = look === 'affiche' ? 3 : 2;
  c.strokeStyle = s.line;
  c.fillStyle = s.shade;
  c.beginPath();
  c.moveTo(-11, -1);
  c.quadraticCurveTo(-10, -13, -2, -15);
  c.lineTo(3, -15);
  c.quadraticCurveTo(11, -13, 12, -1);
  c.closePath();
  c.stroke();
  c.fill();
  c.fillStyle = s.shade2;
  c.fillRect(-9, -4, 19, 2.4);
  if (look === 'encre') {
    c.beginPath();
    c.moveTo(-11, -1);
    c.quadraticCurveTo(-10, -13, -2, -15);
    c.lineTo(3, -15);
    c.quadraticCurveTo(11, -13, 12, -1);
    c.closePath();
    c.stroke();
  }
  c.restore();
  // Her number, on a tag.
  c.scale(face, 1);
  c.rotate(-0.12);
  c.fillStyle = s.tag;
  c.strokeStyle = s.line;
  c.lineWidth = 1.4;
  const label = String(f.n);
  c.font = '700 9px "League Gothic", "Arial Narrow", sans-serif';
  const w = c.measureText(label).width + 6;
  c.beginPath();
  c.rect(-9 * face - w / 2, -14, w, 10);
  c.stroke();
  c.fill();
  c.fillStyle = s.ink;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(label, -9 * face, -8.6);
  c.restore();
}
