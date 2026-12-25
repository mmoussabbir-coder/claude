// The notebook open on the table: the page, its black masses, what is drawn on it.

import { TILE_SIZE as T, TileType } from '../../types';
import { getLang } from '../../i18n';
import { drawBoards, drawChalk, drawTeeth, inkTooth } from '../faceTiles';
import { sheetOfPaper, type StudioLook, type StudioRoom } from '../studio/look';
import { mix, pageOf, paperZone, Rng, type Ctx } from './ink';
import { handsReady } from './index';
import { drawNotes } from './notes';
import { drawObjects } from './objects';
import { drawPeople } from './people';
import { angleOf, bakeScene, type Mover } from './scene';
import { holdScale } from './sprites';
import { bakeShade, bakeWalls, drawSpike, isMass, type Area, type Grid } from './walls';

const gridOf = ({ sim }: StudioRoom): Grid => ({ tiles: sim.tiles, rot: sim.rotations, cols: sim.level.cols, rows: sim.level.rows });
const areaOf = ({ level }: StudioRoom): Area => ({ id: level.id, zone: paperZone(level.id, level.zone), col0: 0, row0: 0, cols: level.cols, rows: level.rows });
const pageFor = ({ level }: StudioRoom) => pageOf(level.id, level.zone);

const held = (d: number, f: () => void): void => {
  holdScale(d);
  try {
    f();
  } finally {
    holdScale(0);
  }
};

export const INK_STUDIO: StudioLook = {
  suit: (level) => {
    const p = pageOf(level.id, level.zone);
    return p.paper + p.ink;
  },
  decorKey: (room) => `${handsReady()}${getLang()}`,
  *decor(room, d) {
    const a = areaOf(room);
    const page = pageFor(room);
    const [cv, c] = sheetOfPaper(a.cols * T, a.rows * T, d);
    const movers: Mover[] = [];
    yield* bakeScene(c, gridOf(room), a, page, 0, d, movers);
    for (const mv of movers) {
      c.save();
      c.translate(mv.x, mv.y);
      c.rotate(angleOf(mv.turn, room.sim));
      c.drawImage(mv.cv, -mv.ox, -mv.oy, mv.cv.width / d, mv.cv.height / d);
      c.restore();
    }
    drawNotes(c, a, page, 1);
    return cv;
  },
  paper: (room) => pageFor(room).paper,
  wallCode: (t, rot) => (t === TileType.SPIKE ? 100 + (rot & 3) : isMass(t) || t === TileType.ICE || t === TileType.STICKY ? t : 0),
  // The black at once, exactly where it blocks; its edges, its rooms and its shadow come with finish().
  walls: (g, room, c0, r0, c1, r1) => quickInk(g, room, c0, r0, c1, r1),
  reach: 0,
  *finish(room, d) {
    const a = areaOf(room);
    const page = pageFor(room);
    const grid = gridOf(room);
    const [walls, w] = sheetOfPaper(a.cols * T, a.rows * T, d);
    yield* bakeWalls(w, grid, a, page, true);
    const [cv, c] = sheetOfPaper(a.cols * T, a.rows * T, d);
    yield* bakeShade(c, grid, a, page, 1);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(walls, 0, 0);
    // The little rooms inside the walls fade: while building, black is where one cannot go.
    c.setTransform(d, 0, 0, d, 0, 0);
    c.globalAlpha = 0.45;
    c.fillStyle = page.ink;
    c.beginPath();
    for (let row = 0; row < a.rows; row++) for (let col = 0; col < a.cols; col++) if (isMass(grid.tiles[row][col])) c.rect(col * T, row * T, T, T);
    c.fill();
    c.globalAlpha = 1;
    return cv;
  },
  things: (r, ctx, room, v, d) =>
    held(d, () => {
      drawBoards('encre', ctx, room.sim, v, pageFor(room));
      drawTeeth(room.sim, v, inkTooth(ctx));
      drawChalk('encre', ctx, room.sim, v, pageFor(room));
      drawObjects(r, ctx, room.sim, pageFor(room), v);
    }),
  nova: (r, ctx, room, v, d) => held(d, () => drawPeople(r, ctx, room.sim, pageFor(room), v)),
  inks: (room) => ({
    halo: pageFor(room).ink,
    // The blue of squared paper: it shows on the page and on the black.
    gridLight: 'rgba(86,140,236,0.36)',
    gridDark: 'rgba(86,140,236,0.12)',
    tint: 'rgba(40,110,255,0.24)',
    line: '#ffffff',
    table: mix(pageFor(room).ink, '#3a3430', 0.35),
  }),
};

function quickInk(g: Ctx, room: StudioRoom, c0: number, r0: number, c1: number, r1: number): void {
  const page = pageFor(room);
  const { tiles, rotations } = room.sim;
  const rnd = new Rng('quick');
  for (let row = r0; row < r1; row++)
    for (let col = c0; col < c1; col++) {
      const t = tiles[row]?.[col];
      const x = col * T;
      const y = row * T;
      if (isMass(t)) {
        g.fillStyle = page.ink;
        g.fillRect(x, y, T, T);
      } else if (t === TileType.ICE) {
        g.fillStyle = mix(page.paper, '#ffffff', 0.5);
        g.fillRect(x, y, T, T);
        g.strokeStyle = page.ink;
        g.lineWidth = 5;
        g.strokeRect(x + 2.5, y + 2.5, T - 5, T - 5);
      } else if (t === TileType.SPIKE) {
        rnd.pin(col, row, 9);
        drawSpike(g, x, y, (rotations[row]?.[col] ?? 0) & 3, rnd);
      }
    }
}
