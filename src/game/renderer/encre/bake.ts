// A page of the notebook, drawn: what stands behind, the walls, the shadows, the notes. Done by a worker while the game
// is played, by the page elsewhere (index.ts).

import { TILE_SIZE as T } from '../../types';
import { Rng, type Ctx, type Page } from './ink';
import { drawNotes } from './notes';
import { bakeScene, type Mover } from './scene';
import { bakeShade, bakeWalls, type Area, type Grid } from './walls';

/** Extra width baked round the scenery, for a slight slide behind the walls. */
export const SLIDE = 48;

const sheet = (w: number, h: number, k: number): [HTMLCanvasElement, Ctx] => {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(w * k));
  cv.height = Math.max(1, Math.ceil(h * k));
  const c = cv.getContext('2d')!;
  c.scale(k, k);
  return [cv, c];
};

/** The pictures of a page, made one after the other. */
export interface Leaf {
  scene: HTMLCanvasElement;
  movers: Mover[];
  /** Walls, shadows and notes, for gravity down and gravity up. */
  front: { 1: HTMLCanvasElement | null; [-1]: HTMLCanvasElement | null };
  walls: HTMLCanvasElement;
  /** There is something to show for one gravity at least. */
  ready: boolean;
}
export interface PageJob { g: Grid; a: Area; k: number; page: Page; /** With two faces each side is a page of its own, and needs the shadows of one gravity only. */ gravs: ReadonlyArray<1 | -1> }

export function blankLeaf(a: Area, k: number): Leaf {
  const [scene, sc] = sheet(a.cols * T + SLIDE * 2, a.rows * T, k);
  sc.translate(SLIDE, 0);
  const [walls] = sheet(a.cols * T, a.rows * T, k);
  return { scene, walls, movers: [], front: { 1: null, [-1]: null }, ready: false };
}

/** `made`: this picture is finished. */
export function* bakePage(b: Leaf, { g, a, k, page, gravs }: PageJob, made: (cv: HTMLCanvasElement) => void = () => {}): Generator<void> {
  const W = a.cols * T;
  const H = a.rows * T;
  const sc = b.scene.getContext('2d')!;
  yield* bakeScene(sc, g, a, page, SLIDE, k, b.movers);
  if (gravs.length === 1 && gravs[0] === -1) nightSky(sc, g, a, page);
  made(b.scene);
  yield* bakeWalls(b.walls.getContext('2d')!, g, a, page);
  for (const grav of gravs) {
    const [cv, c] = sheet(W, H, k);
    yield* bakeShade(c, g, a, page, grav);
    drawNotes(c, a, page, grav);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(b.walls, 0, 0);
    c.restore();
    b.front[grav] = cv;
    made(cv);
    b.ready = true;
    yield;
  }
  b.walls.width = b.walls.height = 1;
}

/** What only the negative of a page shows: the dots the point of the pen left, that are stars once the page is night. */
function nightSky(c: Ctx, g: Grid, a: Area, p: Page): void {
  const r = new Rng(`night${a.id}`);
  const dots = (n: number, s0: number, s1: number, col: string): void => {
    c.fillStyle = col;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const x = r.range(0, a.cols * T);
      // More of them high up.
      const y = r.range(0, 1) * r.range(0.25, 1) * a.rows * T;
      if (g.tiles[a.row0 + Math.floor(y / T)]?.[a.col0 + Math.floor(x / T)] === 1) continue;
      const s = r.range(s0, s1);
      c.moveTo(x + s, y);
      c.ellipse(x, y, s, s * r.range(0.75, 1), r.range(0, 3), 0, Math.PI * 2);
    }
    c.fill();
  };
  const area = a.cols * a.rows;
  dots(Math.round(area * 0.5), 0.9, 1.7, p.far);
  dots(Math.round(area * 0.16), 1.6, 2.8, p.ink);
  // A few that shine: five short strokes of the pen.
  c.fillStyle = p.ink;
  for (let i = 0; i < area / 70; i++) {
    const x = r.range(1, a.cols - 1) * T;
    const y = r.range(1, a.rows * 0.7) * T;
    if (g.tiles[a.row0 + Math.floor(y / T)]?.[a.col0 + Math.floor(x / T)] === 1) continue;
    const s = r.range(8, 17);
    c.beginPath();
    for (let q = 0; q < 10; q++) {
      const d = q % 2 ? s * 0.3 : s * 0.8;
      const t = (q / 10) * Math.PI * 2 - Math.PI / 2 + s;
      if (q) c.lineTo(x + Math.cos(t) * d, y + Math.sin(t) * d);
      else c.moveTo(x + Math.cos(t) * d, y + Math.sin(t) * d);
    }
    c.fill();
  }
}

