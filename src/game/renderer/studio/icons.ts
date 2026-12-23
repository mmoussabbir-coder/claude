// A block alone, as the look of the room draws it: for the palette, and under the cursor before it is placed.

import { GravityRenderer } from '../../renderer';
import { createEmptyLevel } from '../../levelSchema';
import { styleOfRoom, withStyle } from '../../style';
import { TILE_SIZE as T, type LevelData, type PaletteItem, type Rotation } from '../../types';
import { frozenRoom, STUDIO_LOOKS } from './board';
import { sheetOfPaper, type LookName } from './look';

/** Cells around the block that its picture may spill over. */
const SIDE = 5;
const MID = 2;
const DENSITY = 1;

export interface BlockPicture {
  /** SIDE x SIDE cells, the block in the middle one, on nothing. */
  cv: HTMLCanvasElement;
  /** What is really drawn, in pixels of `cv`. */
  box: { x: number; y: number; s: number };
  paper: string;
}

const pictures = new Map<string, BlockPicture | null>();
let painter: GravityRenderer | null = null;

/** Things the play never shows keep the drawing of the tools. */
const HIDDEN = new Set(['spawn_slot', 'story_trigger']);

/** Everything the picture of a block depends on in its room. */
export function suitOf(level: LevelData): string {
  const look = styleOfRoom(level);
  return look === 'neon' ? look : `${look}|${STUDIO_LOOKS[look].suit(level)}`;
}

/** Null when the look has no picture of its own for it (first look of the game, or a thing never shown). */
export function blockPicture(level: LevelData, item: PaletteItem, rot: Rotation = 0): BlockPicture | null {
  const look = styleOfRoom(level);
  if (look === 'neon' || (item.entityKind && HIDDEN.has(item.entityKind))) return null;
  const key = `${suitOf(level)}|${item.id}|${rot}`;
  const had = pictures.get(key);
  if (had !== undefined) return had;
  let made: BlockPicture | null = null;
  try {
    made = draw(level, look, item, rot);
  } catch {
    // Its drawing in the tools' own style stays.
  }
  pictures.set(key, made);
  if (pictures.size > 700) pictures.delete(pictures.keys().next().value!);
  return made;
}

function draw(room: LevelData, look: LookName, item: PaletteItem, rot: Rotation): BlockPicture | null {
  const level = withStyle({ ...createEmptyLevel('x', room.zone, SIDE, SIDE), id: room.id }, look);
  for (const row of level.tiles) row.fill(0);
  level.entities = [];
  // No ring of the hacking power round the enemies of the palette.
  level.abilities = { ...level.abilities, hacking: false };
  if (item.layer === 'entity' && item.entityKind) level.entities.push({ id: 'icon', kind: item.entityKind, col: MID, row: MID, rotation: rot, abilityKey: item.abilityKey } as LevelData['entities'][number]);
  else if (item.layer === 'wire' && item.wireType !== undefined) level.wires[MID][MID] = item.wireType;
  else if (item.tileType !== undefined) level.tiles[MID][MID] = item.tileType;
  if (level.rotations) level.rotations[MID][MID] = rot;

  const rd = (painter ??= new GravityRenderer());
  rd.wear(look);
  const table = STUDIO_LOOKS[look];
  const frozen = frozenRoom(level);
  frozen.sim.worldTime = 0.85;
  const [cv, g] = sheetOfPaper(SIDE * T, SIDE * T, DENSITY);
  const view = { x: 0, y: 0, w: SIDE * T, h: SIDE * T };
  if (item.layer === 'tile') table.walls(g, frozen, 0, 0, SIDE, SIDE);
  if (item.entityKind === 'spawn') table.nova(rd, g, frozen, view, DENSITY);
  else table.things(rd, g, frozen, view, DENSITY);
  const box = inkBox(g, cv.width);
  return box && { cv, box, paper: table.paper(frozen) };
}

/** The square that holds what is drawn: at least three quarters of a cell, at most three cells. Shadows do not count. */
function inkBox(g: CanvasRenderingContext2D, n: number): BlockPicture['box'] | null {
  const px = g.getImageData(0, 0, n, n).data;
  let [x0, y0, x1, y1] = [n, n, -1, -1];
  for (let y = 0; y < n; y++) {
    let [first, last, count] = [n, -1, 0];
    for (let x = 0; x < n; x++)
      if (px[(y * n + x) * 4 + 3] > 140) {
        first = Math.min(first, x);
        last = x;
        count++;
      }
    // A line with next to nothing on it is a string of the theatre, going up to the ceiling.
    if (count < 7) continue;
    x0 = Math.min(x0, first);
    x1 = Math.max(x1, last);
    y0 = Math.min(y0, y);
    y1 = y;
  }
  if (x1 < 0) return null;
  const cell = n / SIDE;
  const s = Math.min(cell * 3, Math.max(cell * 0.75, x1 - x0, y1 - y0) + cell * 0.16);
  const mid = (a: number, b: number) => (s >= cell * 3 ? n / 2 : (a + b) / 2);
  return { x: mid(x0, x1) - s / 2, y: mid(y0, y1) - s / 2, s };
}

/* ------------------------------------------------- a few at a time, for the palette */

const waiting = new Set<() => void>();
let timer = 0;
function serve(): void {
  timer = 0;
  const end = performance.now() + 7;
  for (const job of waiting) {
    waiting.delete(job);
    job();
    if (performance.now() > end) break;
  }
  if (waiting.size) timer = window.setTimeout(serve, 12);
}

/** Calls back with the picture once it is made. Returns a function that gives up. */
export function askBlockPicture(level: LevelData, item: PaletteItem, done: (pic: BlockPicture | null) => void): () => void {
  const job = () => done(blockPicture(level, item));
  waiting.add(job);
  if (!timer) timer = window.setTimeout(serve, 0);
  return () => waiting.delete(job);
}
