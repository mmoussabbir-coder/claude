// The model theatre with the house lights on: a room to work in. The set and its boxes are those of the play, but the
// light is even, the decor stays where the room is, and the boxes have a small depth that never hides a cell.

import { drawCreatures } from '../creatures';
import { TILE_SIZE as T, ZONES } from '../../types';
import { eachSticky } from '../sticky';
import { drawBoards, drawChalk, drawTeeth } from '../faceTiles';
import { sheetOfPaper, type Bake, type Ctx, type StudioLook, type StudioRoom } from '../studio/look';
import { handOfSim } from './stage';
import { setDensity } from './bake';
import { INK, mix, rgba } from './gels';
import { gelOfRoom } from './finish';
import { now } from './props';
import { drawFelt } from './props2';
import { bakeSet, type SetPicture } from './set';
import { isCard, isGlass, paintFace, paintGlass, tones } from './walls';

const gelFor = (room: StudioRoom) => gelOfRoom(room.level.id, room.level.zone);
/** Depth of the boxes, and where the house light throws their shadow: less than a cell, so an edit stays local. */
const DEEP = 13;
const THROW: [number, number] = [26, 34];

export const STAGE_STUDIO: StudioLook = {
  suit: (level) => String(level.zone),
  decorKey: () => '',
  *decor(room, d): Bake {
    const gel = gelFor(room);
    const W = room.level.cols * T;
    const H = room.level.rows * T;
    const work = bakeSet(room.level.id, gel, W, H, Math.min(W, 1280), Math.min(H, 720));
    let set: SetPicture | null = null;
    while (!set) {
      setDensity(d);
      const step = work.next();
      if (step.done) set = step.value;
      yield;
    }
    const [cv, c] = sheetOfPaper(W, H, d);
    // As large as the room: here nothing slides behind the walls.
    for (const [pic, w, h] of [[set.back, set.bw, set.bh], [set.near, set.nw, set.nh]] as const) {
      const s = Math.max(1, W / w, H / h);
      c.drawImage(pic, W / 2 - (w * s) / 2, H / 2 - (h * s) / 2, w * s, h * s);
    }
    yield;
    const lit = c.createLinearGradient(0, 0, 0, H);
    const [hi, lo] = [mix(gel.shade, '#ffffff', 0.9), mix(gel.shade, '#ffffff', 0.6)];
    lit.addColorStop(0, gel.key > 0 ? lo : hi);
    lit.addColorStop(1, gel.key > 0 ? hi : lo);
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = lit;
    c.fillRect(0, 0, W, H);
    // A little haze: what is far must not be taken for something one has placed.
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = rgba(gel.flats[1], 0.3);
    c.fillRect(0, 0, W, H);
    return cv;
  },
  paper: (room) => gelFor(room).flats[1],
  wallCode: (t) => (isCard(t) || isGlass(t) ? t : 0),
  walls: paintBoxes,
  reach: 1,
  things: (r, ctx, room, v, d) => {
    const { sim } = room;
    setDensity(d);
    now.sim = sim;
    handOfSim(sim).update(sim);
    eachSticky(sim, v.x, v.y, v.w, v.h, (x, y, open) => drawFelt(ctx, x, y, open));
    drawBoards('theatre', ctx, sim, v);
    drawTeeth(sim, v, (x, y, rot) => r.drawSpikeTile(ctx, x, y, rot, ZONES[room.level.zone], 0));
    drawChalk('theatre', ctx, sim, v);
    r.deferPlayer = true;
    r.drawWorldPass3(ctx, sim, ZONES[room.level.zone], v.x, v.w, v.y, v.h);
    r.deferPlayer = false;
    r.drawZeroGFieldsUnlit(ctx, sim, v.x, v.y, v.w, v.h);
    drawCreatures('theatre', ctx, sim, v);
  },
  nova: (r, ctx, room, _v, d) => {
    setDensity(d);
    now.sim = room.sim;
    r.drawPlayerLayer(ctx, room.sim, ZONES[room.level.zone]);
  },
  inks: () => ({
    halo: INK,
    gridLight: 'rgba(255,250,235,0.2)',
    gridDark: 'rgba(23,21,26,0.2)',
    tint: 'rgba(255,220,120,0.26)',
    line: '#fff3d2',
    table: '#131118',
  }),
};

function paintBoxes(g: Ctx, room: StudioRoom, c0: number, r0: number, c1: number, r1: number): void {
  const { sim } = room;
  const gel = gelFor(room);
  const at = (c: number, r: number) => sim.tiles[r]?.[c];
  // An edge left open leads to the next room: no box stands there.
  const card = (c: number, r: number) => c >= 0 && r >= 0 && c < room.level.cols && r < room.level.rows && isCard(at(c, r));

  // 1. Their shadow on the set.
  g.fillStyle = rgba(gel.shade, 0.42);
  g.beginPath();
  for (let r = r0 - 1; r < r1 + 1; r++) for (let c = c0 - 1; c < c1 + 1; c++) if (card(c, r)) g.rect(c * T + THROW[0], r * T + THROW[1] * gel.key, T, T);
  g.fill();

  // 2. Their depth: a narrow band inside the opening, mitred in the corners.
  const tone = tones(gel, gel.key);
  const D = DEEP;
  const band = (tint: string, pts: Array<[number, number]>) => {
    g.fillStyle = tint;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.fill();
  };
  for (let r = r0; r < r1; r++) {
    for (let c = c0; c < c1; c++) {
      if (card(c, r)) continue;
      const x = c * T;
      const y = r * T;
      const [up, right, down, left] = [card(c, r - 1), card(c + 1, r), card(c, r + 1), card(c - 1, r)];
      if (down) band(tone[0], [[x, y + T], [x + T, y + T], [x + T - (right ? D : 0), y + T - D], [x + (left ? D : 0), y + T - D]]);
      if (up) band(tone[2], [[x, y], [x + T, y], [x + T - (right ? D : 0), y + D], [x + (left ? D : 0), y + D]]);
      if (left) band(tone[1], [[x, y], [x, y + T], [x + D, y + T - (down ? D : 0)], [x + D, y + (up ? D : 0)]]);
      if (right) band(tone[3], [[x + T, y], [x + T, y + T], [x + T - D, y + T - (down ? D : 0)], [x + T - D, y + (up ? D : 0)]]);
    }
  }

  // 3. Their front, a little tinted by the lamps of the chapter.
  g.save();
  g.translate(c0 * T, r0 * T);
  paintFace(g, sim, c0, r0, c1, r1);
  g.restore();
  g.fillStyle = rgba(mix(gel.dim, gel.shade, 0.25), 0.3);
  g.beginPath();
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) if (card(c, r)) g.rect(c * T, r * T, T, T);
  g.fill();
  g.save();
  g.translate(c0 * T, r0 * T);
  paintGlass(g, sim, c0, r0, c1, r1);
  g.restore();
}
