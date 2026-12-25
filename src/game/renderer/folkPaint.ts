// One drawing of one of the people (see folk.ts): done by a worker while the game is played, by the page elsewhere.

import type { GameStyle } from '../style';
import { Brush, type Inks } from './brush';
import { CAST, type Act } from './cast';

type C = CanvasRenderingContext2D;

/** Room of the sheet around the feet: left, up, right, down, in units of the drawing. */
export const SHEET = [130, 372, 170, 24] as const;

/** `px`: pixels for one unit of the drawing. */
export interface FolkDrawing { who: keyof typeof CAST; look: GameStyle; inks?: Inks; px: number; act: Act }

export const sizeOf = (px: number): [number, number] => [Math.ceil((SHEET[0] + SHEET[2]) * px), Math.ceil((SHEET[1] + SHEET[3]) * px)];

/** Lines hold at any distance: the smaller somebody is drawn, the thicker the pen. */
const penAt = (px: number): number => Math.max(0.85, Math.min(2.1, 1.05 / Math.max(0.3, px)));

let spare: C | null = null;

/** Draws them on this sheet, of the size given by `sizeOf`. */
export function paintFolk(g: C, { who, look, inks, px, act }: FolkDrawing): void {
  const [w, h] = sizeOf(px);
  const draw = (c: C): void => {
    c.setTransform(px, 0, 0, px, SHEET[0] * px, SHEET[1] * px);
    c.scale(1, 1 + Math.sin(act.t * 1.9 + who.length) * 0.006);
    CAST[who].body(new Brush(c, look, inks, penAt(px)), act);
  };
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, w, h);
  if (look === 'encre') return draw(g);
  spare ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const { canvas } = spare;
  if (canvas.width < w || canvas.height < h) {
    canvas.width = Math.max(w, canvas.width);
    canvas.height = Math.max(h, canvas.height);
  }
  spare.setTransform(1, 0, 0, 1, 0, 0);
  spare.clearRect(0, 0, canvas.width, canvas.height);
  draw(spare);
  // Glued on (paper left round it), or cut out of card (its shadow falls on what is behind).
  if (look === 'affiche') for (let i = 0; i < 14; i++) g.drawImage(canvas, 0, 0, w, h, Math.cos(i * 0.449) * 7 * px, Math.sin(i * 0.449) * 7 * px, w, h);
  else g.drawImage(canvas, 0, 0, w, h, 7 * px, 9 * px, w, h);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = look === 'affiche' ? '#ffffff' : 'rgba(8,5,14,0.5)';
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  g.drawImage(canvas, 0, 0, w, h, 0, 0, w, h);
}
