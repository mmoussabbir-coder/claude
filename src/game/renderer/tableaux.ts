// Full pictures of the great moments of the story, drawn on a 1600 × 900 board and set to cover the screen.
// `age` is the time since the picture came up: some of them change while one looks.

import { SCENES, type Scene } from './scenes';
import { house } from './scenes/house';
import { span } from './stagecraft';

type C = CanvasRenderingContext2D;
export type Tableau = 'salle' | 'carton' | Scene;
export const TABLEAUX: readonly Tableau[] = ['salle', 'carton', ...(Object.keys(SCENES) as Scene[])];

export const BOARD_W = 1600;
export const BOARD_H = 900;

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
  salle: (c, t, age) => house(c, t, 0, age),
  carton: (c, t, age) => house(c, t, span(age, 0.25, 1.9), age),
  ...SCENES,
};
