// The print shop with the room on the table: its poster, its walls in the key ink, its parts. No sheet passes in front.

import { TILE_SIZE as T, TileType, ZONES } from '../../types';
import { eachSticky } from '../sticky';
import { drawBoards, drawChalk, drawTeeth } from '../faceTiles';
import { sheetOfPaper, type StudioLook, type StudioRoom } from '../studio/look';
import { BLACK, inksOf, letterOf, useInks, wearOf } from './ink';
import { drawFields } from './frame';
import { compose } from './posters';
import { Press } from './press';
import { printWalls, widestWall } from './print';
import { numberOnTable, roomOf, typeReady } from './sheets';
import { drawGlue } from './tiles';

const inksFor = (room: StudioRoom) => inksOf(letterOf(room.level.id, room.level.zone));
const boxOf = (room: StudioRoom) => ({ c0: 0, r0: 0, cols: room.level.cols, rows: room.level.rows });
const posterRoom = ({ level, sim, sheet }: StudioRoom) =>
  roomOf(sim, { id: level.id, name: level.name, zone: level.zone, localCol0: 0, localRow0: 0, cols: level.cols, rows: level.rows }, sheet);
const isDark = (hex: string) => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16) < 330;

export const POSTER_STUDIO: StudioLook = {
  suit: (level) => letterOf(level.id, level.zone),
  decorKey: (room) => {
    const p = posterRoom(room);
    return [p.title, p.letter, p.free.c0, p.free.r0, p.free.c1, p.free.r1, typeReady()].join('|');
  },
  *decor(room, d) {
    numberOnTable.set(room.level.id, room.sheet);
    const p = posterRoom(room);
    const inks = inksFor(room);
    // Six plates are open at once while a sheet is pressed: a very large room is pressed a little smaller.
    const k = Math.min(d, Math.sqrt(9e6 / (p.cols * p.rows * T * T)));
    const press = new Press(p.cols * T, p.rows * T, k, wearOf(p.letter, 0));
    yield;
    compose(press, p);
    yield;
    const [cv, out] = sheetOfPaper(p.cols * T, p.rows * T, k);
    yield* press.run(out, inks, false);
    return cv;
  },
  paper: (room) => inksFor(room).stock,
  wallCode: (t) => (t === TileType.SOLID || t === TileType.ICE || t === TileType.STICKY ? t : 0),
  walls: (g, room) => {
    const p = posterRoom(room);
    printWalls(g, room.sim, boxOf(room), p, inksFor(room), wearOf(p.letter, 0));
  },
  reach: 1,
  wallsKey: (room) => {
    const w = widestWall(room.sim, boxOf(room));
    return `${room.sheet}|${typeReady()}|${w ? [w.c, w.r, w.w, w.h].join() : ''}`;
  },
  things: (r, ctx, room, v, d) => {
    const { sim } = room;
    useInks(sim);
    drawFields(ctx, sim, { camX: v.x, camY: v.y, w: v.w, h: v.h, scale: d });
    eachSticky(sim, v.x, v.y, v.w, v.h, (x, y, open) => drawGlue(ctx, x, y, open));
    drawBoards('affiche', ctx, sim, v);
    drawTeeth(sim, v, (x, y, rot) => r.drawSpikeTile(ctx, x, y, rot, ZONES[room.level.zone], 0));
    drawChalk('affiche', ctx, sim, v);
    r.deferPlayer = true;
    r.drawWorldPass3(ctx, sim, ZONES[room.level.zone], v.x, v.w, v.y, v.h);
    r.deferPlayer = false;
  },
  nova: (r, ctx, room) => {
    useInks(room.sim);
    r.drawPlayerLayer(ctx, room.sim, ZONES[room.level.zone]);
  },
  inks: (room) => ({
    halo: BLACK,
    gridLight: 'rgba(255,255,255,0.34)',
    gridDark: 'rgba(21,16,15,0.2)',
    tint: isDark(inksFor(room).stock) ? 'rgba(255,255,255,0.24)' : 'rgba(27,53,255,0.22)',
    line: '#ffffff',
    table: '#1d1a19',
  }),
};
