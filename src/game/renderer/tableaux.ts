// Full pictures of the great moments of the story, drawn on a 1600 × 900 board and set to cover the screen.
// `age` is the time since the picture came up: some of them change while one looks.

import { SCENES, type Scene } from './scenes';
import { house } from './scenes/house';
import { ahead, span } from './stagecraft';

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

/** Ages at which a picture shows layers it had not shown before. */
const SHOTS: Partial<Record<Tableau, readonly number[]>> = {
  carton: [0.1, 1], lever: [1, 7, 12, 16, 18.6], servante: [1, 6], abat_jour: [0.5, 3.5, 6], peinte: [0.1, 1.4], ombre_falot: [0.4, 1.5], ombre_vrai: [1, 5, 8, 10.6, 14], porte: [1], porte_ouverte: [0.1, 1],
  tous: [0.1, 1.2, 2.3, 3.4, 5, 8], jour: [0.5, 4, 5, 8], rang_a: [1, 5], trieste: [1, 5],
};
let blind: C | null = null;
/** Paints ahead of time one missing layer of a picture. False when nothing is missing. */
export function prepareTableau(name: Tableau, after = 0): boolean {
  if (!blind) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    blind = cv.getContext('2d');
  }
  if (!blind) return false;
  for (const age of SHOTS[name] ?? [1]) {
    if (age < after) continue;
    ahead.on = true;
    ahead.left = 1;
    try {
      PICTURES[name](blind, 0, age);
    } finally {
      ahead.on = false;
    }
    if (ahead.left < 1) return true;
  }
  return false;
}

const PICTURES: Record<Tableau, (c: C, t: number, age: number) => void> = {
  salle: (c, t, age) => house(c, t, 0, age),
  carton: (c, t, age) => house(c, t, span(age, 0.25, 1.9), age),
  ...SCENES,
};
