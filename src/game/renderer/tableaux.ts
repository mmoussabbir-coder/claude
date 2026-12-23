// Full pictures of the great moments of the story, drawn on a 1600 × 900 board and set to cover the screen.
// `age` is the time since the picture came up: some of them change while one looks.

import { SCENES, type Scene } from './scenes';
import { paintPuppet, REST, SKIN, type Pose } from './theatre/puppet';

type C = CanvasRenderingContext2D;
export type Tableau = 'salle' | 'carton' | Scene;
export const TABLEAUX: readonly Tableau[] = ['salle', 'carton', ...(Object.keys(SCENES) as Scene[])];

export const BOARD_W = 1600;
export const BOARD_H = 900;

const hash = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const ease = (x: number): number => {
  const k = Math.max(0, Math.min(1, x));
  return k * k * (3 - 2 * k);
};

export function drawTableau(c: C, name: Tableau, w: number, h: number, t: number, age: number): void {
  const k = Math.max(w / BOARD_W, h / BOARD_H);
  c.save();
  c.fillStyle = '#07060a';
  c.fillRect(0, 0, w, h);
  c.translate((w - BOARD_W * k) / 2, (h - BOARD_H * k) / 2);
  c.scale(k, k);
  c.beginPath();
  c.rect(0, 0, BOARD_W, BOARD_H);
  c.clip();
  PICTURES[name](c, t, age);
  c.restore();
}

const PICTURES: Record<Tableau, (c: C, t: number, age: number) => void> = {
  salle: (c, t) => house(c, t, 0),
  carton: (c, t, age) => house(c, t, ease((age - 0.25) / 1.5)),
  ...SCENES,
};

/* ------------------------------------------------ the house, seen from the stage */

/** The audience: dark shapes until the lamp turns to them. `lit` goes from 0 to 1. */
function house(c: C, t: number, lit: number): void {
  const wall = c.createLinearGradient(0, 0, 0, 900);
  wall.addColorStop(0, '#12070b');
  wall.addColorStop(0.6, '#2a0d12');
  wall.addColorStop(1, '#130608');
  c.fillStyle = wall;
  c.fillRect(0, 0, 1600, 900);
  // Three balconies, curving round the house.
  for (let b = 0; b < 3; b++) {
    const y = 120 + b * 150;
    const dip = 60 + b * 22;
    c.fillStyle = ['#1b090d', '#260c11', '#310f14'][b];
    c.beginPath();
    c.moveTo(-20, y - 40);
    c.quadraticCurveTo(800, y - 40 + dip * 2, 1620, y - 40);
    c.lineTo(1620, y + 58);
    c.quadraticCurveTo(800, y + 58 + dip * 2, -20, y + 58);
    c.fill();
    const at = (u: number): [number, number] => [u * 1600, y - 40 + dip * 4 * u * (1 - u)];
    for (let i = 0; i < 26 - b * 2; i++) {
      const u = (i + 0.5) / (26 - b * 2);
      const [x, yy] = at(u);
      sitter(c, x, yy + 14, 0.42 + b * 0.09, b * 100 + i, lit * 0.8, t);
    }
    // The front of the balcony, with its gilding.
    c.fillStyle = ['#3b1216', '#4a161a', '#5a1b1e'][b];
    c.beginPath();
    c.moveTo(-20, y + 6);
    c.quadraticCurveTo(800, y + 6 + dip * 2, 1620, y + 6);
    c.lineTo(1620, y + 56);
    c.quadraticCurveTo(800, y + 56 + dip * 2, -20, y + 56);
    c.fill();
    c.strokeStyle = `rgba(214,166,82,${0.35 + lit * 0.4})`;
    c.lineWidth = 3;
    for (const o of [8, 50]) {
      c.beginPath();
      c.moveTo(-20, y + o);
      c.quadraticCurveTo(800, y + o + dip * 2, 1620, y + o);
      c.stroke();
    }
    for (let i = 0; i < 17; i++) {
      const [x, yy] = at((i + 0.5) / 17);
      c.beginPath();
      c.ellipse(x, yy + 69, 26, 10, 0, 0, Math.PI);
      c.stroke();
    }
  }
  // The stalls, row after row, nearer and nearer.
  for (let r = 0; r < 5; r++) {
    const y = 560 + r * 56;
    const s = 0.62 + r * 0.17;
    const n = 17 - r * 2;
    for (let i = 0; i < n; i++) {
      const x = 800 + (i - (n - 1) / 2) * 112 * s + (r % 2) * 20;
      sitter(c, x, y, s, 500 + r * 40 + i, lit, t);
    }
    c.fillStyle = `rgb(${40 + r * 9 + lit * 26},${9 + r * 2 + lit * 6},${13 + r * 2 + lit * 6})`;
    c.fillRect(0, y + 52 * s, 1600, 90);
  }
  // The light of her lamp, going over them.
  if (lit > 0) {
    c.save();
    c.globalCompositeOperation = 'screen';
    const g = c.createRadialGradient(800, 660, 40, 800, 480, 300 + lit * 760);
    g.addColorStop(0, `rgba(255,214,130,${0.46 * lit})`);
    g.addColorStop(0.5, `rgba(240,150,70,${0.17 * lit})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 1600, 900);
    c.restore();
  }
  // Boards, footlights, and her back.
  const boards = c.createLinearGradient(0, 800, 0, 900);
  boards.addColorStop(0, '#4c2c1a');
  boards.addColorStop(1, '#23130c');
  c.fillStyle = boards;
  c.fillRect(0, 806, 1600, 94);
  c.strokeStyle = 'rgba(0,0,0,0.45)';
  c.lineWidth = 3;
  for (let i = -7; i <= 7; i++) {
    c.beginPath();
    c.moveTo(800 + i * 104, 806);
    c.lineTo(800 + i * 150, 900);
    c.stroke();
  }
  for (let i = 0; i < 11; i++) {
    const x = 90 + i * 142;
    const flame = 0.8 + 0.2 * Math.sin(t * 7 + i * 2.1);
    const g = c.createRadialGradient(x, 800, 2, x, 780, 100);
    g.addColorStop(0, `rgba(255,205,120,${0.5 * flame})`);
    g.addColorStop(1, 'rgba(255,170,80,0)');
    c.fillStyle = g;
    c.fillRect(x - 100, 680, 200, 130);
    c.fillStyle = '#1a0e0a';
    c.beginPath();
    c.arc(x, 818, 26, Math.PI, 0);
    c.fill();
    c.strokeStyle = '#a87734';
    c.lineWidth = 2;
    c.stroke();
  }
  const bow = lit > 0 ? 0 : 0.45 * ease(Math.sin(t * 0.9) * 0.5 + 0.5);
  const pose: Pose = { ...REST, lean: bow, head: -0.05 + bow * 0.4 + lit * -0.12, af: [-0.35 - bow, -0.2], ab: [0.4 + bow, 0.1] };
  c.save();
  c.translate(800, 762);
  c.scale(3.4, 3.4);
  const glow = c.createRadialGradient(0, -20, 2, 0, -20, 60);
  glow.addColorStop(0, `rgba(255,224,150,${0.35 + lit * 0.45})`);
  glow.addColorStop(1, 'rgba(255,200,110,0)');
  c.fillStyle = glow;
  c.fillRect(-70, -90, 140, 140);
  paintPuppet(c, pose, SKIN(0.7 + lit * 0.3, true), 0.7 + lit * 0.3, { spin: t, filament: 1 });
  c.restore();
}

const CLOTHES = ['#3c5a6e', '#7c2f33', '#4d5c37', '#6d4a78', '#96632c', '#2f3b52', '#8a7a52'];

/** Somebody in the audience. In the dark, a shape; in the light, a piece of cardboard on a stick. */
function sitter(c: C, x: number, y: number, s: number, seed: number, lit: number, t: number): void {
  const a = hash(seed);
  const b = hash(seed + 0.37);
  if (a < 0.07) return; // an empty seat
  const back = b > 0.93; // put the wrong way round
  c.save();
  c.translate(x, y + (lit > 0.5 ? 0 : Math.sin(t * 0.7 + seed) * 0.6));
  c.rotate((b - 0.5) * 0.09 + (lit > 0.6 && a > 0.94 ? 0.22 : 0));
  c.scale(s, s);
  const card = `rgb(${18 + lit * 178},${9 + lit * 136},${13 + lit * 78})`;
  if (lit > 0.35) {
    // The strut that holds it up.
    c.strokeStyle = `rgba(92,60,30,${lit})`;
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(18, -40);
    c.lineTo(44, 60);
    c.stroke();
    // The thickness of the cardboard.
    c.save();
    c.translate(4, 3);
    figure(c, a);
    c.fillStyle = `rgba(74,46,22,${lit})`;
    c.fill();
    c.restore();
  }
  figure(c, a);
  c.fillStyle = card;
  c.fill();
  if (lit < 0.9) {
    c.strokeStyle = `rgba(190,90,70,${0.28 * (1 - lit)})`;
    c.lineWidth = 2;
    c.stroke();
  }
  if (lit > 0.15) {
    c.globalAlpha = ease((lit - 0.15) / 0.6);
    c.save();
    figure(c, a);
    c.clip();
    if (back) {
      c.strokeStyle = 'rgba(96,62,30,0.75)';
      c.lineWidth = 2;
      for (let i = -50; i < 50; i += 7) {
        c.beginPath();
        c.moveTo(i, -120);
        c.lineTo(i, 70);
        c.stroke();
      }
    } else {
      // Paint, laid on quickly: it does not quite reach the edge.
      c.fillStyle = CLOTHES[Math.floor(b * CLOTHES.length)];
      c.beginPath();
      c.moveTo(-32, 80);
      c.quadraticCurveTo(-34, -2, -8, -8);
      c.lineTo(9, -7);
      c.quadraticCurveTo(33, 0, 33, 80);
      c.fill();
      c.fillStyle = '#efe0bd';
      c.beginPath();
      c.moveTo(-8, -8);
      c.lineTo(0, 14);
      c.lineTo(8, -8);
      c.fill();
    }
    c.restore();
    if (!back) {
      c.fillStyle = '#e7bd8f';
      c.beginPath();
      c.ellipse(0, -28, 16, 19, 0, 0, 7);
      c.fill();
      c.fillStyle = '#c4533c';
      c.beginPath();
      c.arc(-9, -23, 4, 0, 7);
      c.arc(9, -23, 4, 0, 7);
      c.fill();
      c.fillStyle = '#20120c';
      c.beginPath();
      c.arc(-6, -31, 2.4, 0, 7);
      c.arc(6, -31, 2.4, 0, 7);
      c.fill();
      c.strokeStyle = '#20120c';
      c.lineWidth = 2;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(0, -25, 8, 0.35, Math.PI - 0.35);
      c.stroke();
    } else {
      c.fillStyle = '#efe0bd';
      c.fillRect(-13, 14, 27, 15);
      c.fillStyle = '#20120c';
      c.font = '700 13px "League Gothic", sans-serif';
      c.textAlign = 'center';
      c.fillText(`× ${12 + (seed % 7) * 4}`, 0, 26);
    }
  }
  c.restore();
}

/** Head, shoulders and hat, in one cut. */
function figure(c: C, a: number): void {
  const kind = Math.floor(a * 60) % 6;
  c.beginPath();
  c.moveTo(-40, 80);
  c.quadraticCurveTo(-42, -4, -10, -9);
  c.quadraticCurveTo(-20, -18, -20, -30);
  if (kind === 0) {
    // top hat
    c.lineTo(-29, -42);
    c.lineTo(-17, -44);
    c.lineTo(-19, -78);
    c.lineTo(19, -78);
    c.lineTo(17, -44);
    c.lineTo(29, -42);
    c.lineTo(20, -30);
  } else if (kind === 1) {
    // a bun
    c.quadraticCurveTo(-22, -48, -9, -52);
    c.quadraticCurveTo(-16, -70, 0, -71);
    c.quadraticCurveTo(16, -70, 9, -52);
    c.quadraticCurveTo(22, -48, 20, -30);
  } else if (kind === 2) {
    // a feather
    c.quadraticCurveTo(-21, -52, 0, -54);
    c.quadraticCurveTo(18, -92, 38, -84);
    c.quadraticCurveTo(30, -62, 12, -51);
    c.quadraticCurveTo(21, -44, 20, -30);
  } else if (kind === 3) {
    // a cap
    c.quadraticCurveTo(-23, -54, 0, -56);
    c.quadraticCurveTo(20, -56, 22, -44);
    c.lineTo(36, -40);
    c.lineTo(20, -36);
  } else if (kind === 4) {
    // a wide hat
    c.lineTo(-40, -40);
    c.quadraticCurveTo(-20, -48, -17, -48);
    c.quadraticCurveTo(0, -72, 17, -48);
    c.quadraticCurveTo(20, -48, 40, -40);
    c.lineTo(20, -30);
  } else {
    c.quadraticCurveTo(-20, -52, 0, -52);
    c.quadraticCurveTo(20, -52, 20, -30);
  }
  c.quadraticCurveTo(20, -18, 10, -9);
  c.quadraticCurveTo(42, -4, 40, 80);
  c.closePath();
}
