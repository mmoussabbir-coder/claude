// ASCII room format used by the Protocol campaign.
// A room is a list of equal-length strings; each character is a tile (TILE_LEGEND), an entity on an
// empty cell (ENTITY_LEGEND), a Tesla wire (WIRE_LEGEND), or a digit 1–9 naming an ability pickup declared in
// `abilities`.

import { createEmptyLevel } from '../levelSchema';
import {
  AbilityKey,
  CutsceneMood, Feeling,
  CutsceneSequence,
  CutsceneSpeakerId,
  CutsceneStep,
  EntityKind,
  LevelAbilities,
  PlacedEntity,
  StoryProp,
  TileType,
  WireType,
  WorldData,
  WorldRoom,
  ZoneId,
} from '../types';
import { pick } from '../i18n';
import { packPortal } from '../portals';
import { withReach } from '../reach';

export interface AsciiRoomBase {
  id: string;
  name: string;
  hint?: string;
  map: string[];
  /** Ability pickups: map digit → ability. */
  abilities?: Partial<Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9, AbilityKey>>;
  /** Extra entities that the map cannot express (moving platforms with custom paths…). */
  extra?: Omit<PlacedEntity, 'id'>[];
  /** Optional orthogonal wire segments painted on the wiring overlay layer. */
  wireRuns?: Array<{ c0: number; r0: number; c1: number; r1: number; t?: WireType }>;
  /** Optional custom reach overrides (1..8 for Cryo Pistons, 1..12 for Wind Turbines). */
  reaches?: Array<{ c: number; r: number; reach: number }>;
  /**
   * The portals of the map ('0' cells), in reading order: a channel A–H, the side Nova comes out of (^ > v <),
   * then '!' for an exit-only portal, then its place in the loop (default: reading order). 'B>', 'A^!', 'C<2'.
   */
  portals?: string[];
}

/** A room with an absolute world position. */
export interface AsciiRoom extends AsciiRoomBase {
  x: number;
  y: number;
}

/** A room placed by chaining: `entry`/`exit` are the rows of its left and right openings. */
export interface ChainedRoom extends AsciiRoomBase {
  entry: number;
  exit: number;
}

export const TILE_LEGEND: Record<string, { t: TileType; rot?: number }> = {
  '#': { t: TileType.SOLID },
  '.': { t: TileType.AIR },
  '-': { t: TileType.ONEWAY },
  I: { t: TileType.ICE },
  S: { t: TileType.STICKY },
  B: { t: TileType.BOUNCE },
  C: { t: TileType.CRACK },
  F: { t: TileType.FALL },
  A: { t: TileType.ANTIGRAV },
  '^': { t: TileType.SPIKE, rot: 0 },
  '>': { t: TileType.SPIKE, rot: 1 },
  v: { t: TileType.SPIKE, rot: 2 },
  '<': { t: TileType.SPIKE, rot: 3 },
  P: { t: TileType.PLASMA },
  '~': { t: TileType.WATER },
  L: { t: TileType.LASER_GATE, rot: 0 },
  '=': { t: TileType.LASER_GATE, rot: 1 },
  G: { t: TileType.GLASS },
  K: { t: TileType.CRYO_PISTON, rot: 0 },
  '}': { t: TileType.CRYO_PISTON, rot: 1 },
  '!': { t: TileType.CRYO_PISTON, rot: 2 },
  '{': { t: TileType.CRYO_PISTON, rot: 3 },
  J: { t: TileType.KINETIC_MEM },
  // A star, and a dying star.
  z: { t: TileType.STAR },
  q: { t: TileType.STAR, rot: 1 },
  '[': { t: TileType.CONVEY_L },
  ']': { t: TileType.CONVEY_R },
  U: { t: TileType.BUMPER, rot: 0 },
  N: { t: TileType.BUMPER, rot: 1 },
  M: { t: TileType.BUMPER, rot: 2 },
  Q: { t: TileType.BUMPER, rot: 3 },
  '(': { t: TileType.BEAT_A },
  ')': { t: TileType.BEAT_B },
  W: { t: TileType.WIND, rot: 0 },
  R: { t: TileType.WIND, rot: 1 },
  D: { t: TileType.WIND, rot: 2 },
  T: { t: TileType.WIND, rot: 3 },
  X: { t: TileType.SWITCH_A },
  Y: { t: TileType.SWITCH_B },
  Z: { t: TileType.SWITCH_TRIG },
  '%': { t: TileType.DREAM },
  '|': { t: TileType.E_GATE, rot: 0 },
  // ':' is the Tesla wire (WIRE_LEGEND below), so the sideways energy gate takes the backtick.
  '`': { t: TileType.E_GATE, rot: 1 },
  '_': { t: TileType.BRIDGE },
  $: { t: TileType.TESLA_NODE },
  e: { t: TileType.ELECTRO_WALL },
  // The two sides of the set: full signs stand on the front, hollow ones on the back.
  '■': { t: TileType.FACE_FRONT },
  '□': { t: TileType.FACE_BACK },
  '▲': { t: TileType.SPIKE_FRONT, rot: 0 },
  '▶': { t: TileType.SPIKE_FRONT, rot: 1 },
  '▼': { t: TileType.SPIKE_FRONT, rot: 2 },
  '◀': { t: TileType.SPIKE_FRONT, rot: 3 },
  '△': { t: TileType.SPIKE_BACK, rot: 0 },
  '▷': { t: TileType.SPIKE_BACK, rot: 1 },
  '▽': { t: TileType.SPIKE_BACK, rot: 2 },
  '◁': { t: TileType.SPIKE_BACK, rot: 3 },
  '◐': { t: TileType.CURTAIN },
};

/**
 * Tesla wire (a conduit on the wiring layer), over air or running inside the rock: a dash into a Tesla node ($)
 * sends Nova along the wire it touches.
 */
export const WIRE_LEGEND: Record<string, TileType> = {
  ':': TileType.AIR,
  ';': TileType.SOLID,
};

export const ENTITY_LEGEND: Record<string, { kind: EntityKind; rotation?: 0 | 1 | 2 | 3 }> = {
  '@': { kind: 'spawn' },
  o: { kind: 'shard' },
  O: { kind: 'mega_shard' },
  x: { kind: 'checkpoint' },
  E: { kind: 'exit' },
  '*': { kind: 'dash_crystal' },
  '&': { kind: 'gravity_crystal' },
  // The hook, the swing anchor, and the same two on a rail (3 cells each way; `extra` for other rails).
  '+': { kind: 'grapple_node' },
  g: { kind: 'grapple_node', rotation: 1 },
  r: { kind: 'grapple_node', rotation: 0 },
  n: { kind: 'grapple_node', rotation: 1 },
  s: { kind: 'sentinel' },
  d: { kind: 'drone' },
  t: { kind: 'turret', rotation: 0 },
  u: { kind: 'turret', rotation: 2 },
  j: { kind: 'jumper' },
  h: { kind: 'shield' },
  b: { kind: 'blinker' },
  k: { kind: 'parasite' },
  p: { kind: 'pendulum' },
  m: { kind: 'manta' },
  l: { kind: 'lens' },
  c: { kind: 'cutter' },
  a: { kind: 'alarm' },
  H: { kind: 'plat_h' },
  V: { kind: 'plat_v' },
};

export class AsciiRoomError extends Error {}

const NO_ABILITIES: LevelAbilities = {
  gravityFlip: false,
  dash: false,
  freeze: false,
  doubleJump: false,
  slowTime: false,
  magnet: false,
  hacking: false,
};

/** Compiles one ASCII room into a precision-mode level placed at its world position. */
export function compileAsciiRoom(room: AsciiRoom, zone: ZoneId): WorldRoom {
  const rows = room.map.length;
  const cols = room.map[0].length;
  room.map.forEach((line, r) => {
    if (line.length !== cols) throw new AsciiRoomError(`${room.id}: row ${r} is ${line.length} wide instead of ${cols}`);
  });
  const level = createEmptyLevel(room.name, zone, cols, rows);
  level.id = room.id;
  level.isBuiltIn = true;
  level.entities = [];
  level.hint = room.hint ?? '';
  level.precision = true;
  level.abilities = { ...NO_ABILITIES };
  level.rotations ||= Array.from({ length: rows }, () => Array(cols).fill(0));

  let serial = 0;
  let portalSerial = 0;
  const portalPlaces: Record<string, number> = {};
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = room.map[r][c];
      const wired = WIRE_LEGEND[ch];
      if (wired !== undefined) {
        level.tiles[r][c] = wired;
        level.rotations[r][c] = 0;
        level.wires[r][c] = WireType.CONDUIT;
        continue;
      }
      if (ch === '0') {
        const def = /^([A-H])([\^>v<])(!?)(\d*)$/.exec(room.portals?.[portalSerial++] ?? '');
        if (!def) throw new AsciiRoomError(`${room.id}: portal ${portalSerial} at (${c}, ${r}) is not declared, or badly`);
        portalPlaces[def[1]] = (portalPlaces[def[1]] ?? 0) + 1;
        level.tiles[r][c] = TileType.PORTAL_A;
        level.rotations[r][c] = packPortal({
          rot: '^>v<'.indexOf(def[2]),
          channel: def[1].charCodeAt(0) - 65,
          exitOnly: def[3] === '!',
          place: def[4] ? Number(def[4]) : portalPlaces[def[1]],
        });
        continue;
      }
      const tile = TILE_LEGEND[ch];
      if (tile) {
        level.tiles[r][c] = tile.t;
        level.rotations[r][c] = tile.rot ?? 0;
        continue;
      }
      level.tiles[r][c] = TileType.AIR;
      level.rotations[r][c] = 0;
      const ent = ENTITY_LEGEND[ch];
      if (ent) {
        const placed: PlacedEntity = { id: `${room.id}_${ch}${serial++}`, kind: ent.kind, col: c, row: r, rotation: ent.rotation ?? 0 };
        if (ent.kind === 'plat_h' || ent.kind === 'plat_v') {
          placed.moveDist = 3;
          placed.moveSpeed = 1.6;
        }
        if (ch === 'r' || ch === 'n') placed.moveDist = 3;
        level.entities.push(placed);
      } else if (/[1-9]/.test(ch)) {
        const ability = room.abilities?.[Number(ch) as 1];
        if (!ability) throw new AsciiRoomError(`${room.id}: ability ${ch} is not declared`);
        level.entities.push({ id: `${room.id}_ab_${ability}`, kind: 'ability_pickup', col: c, row: r, rotation: 0, abilityKey: ability });
      } else {
        throw new AsciiRoomError(`${room.id}: unknown character "${ch}" at (${c}, ${r})`);
      }
    }
  }
  if (portalSerial !== (room.portals?.length ?? 0)) throw new AsciiRoomError(`${room.id}: ${room.portals?.length} portals declared, ${portalSerial} on the map`);
  for (const extra of room.extra ?? []) level.entities.push({ ...extra, id: `${room.id}_x${serial++}` } as PlacedEntity);
  for (const run of room.wireRuns ?? []) {
    const wt = run.t ?? WireType.CONDUIT;
    const dc = run.c1 === run.c0 ? 0 : run.c1 > run.c0 ? 1 : -1;
    const dr = run.r1 === run.r0 ? 0 : run.r1 > run.r0 ? 1 : -1;
    let c = run.c0;
    let r = run.r0;
    for (;;) {
      if (r >= 0 && r < rows && c >= 0 && c < cols) {
        level.wires[r][c] = wt;
      }
      if (c === run.c1 && r === run.r1) break;
      if (c !== run.c1) c += dc;
      else if (r !== run.r1) r += dr;
    }
  }
  for (const ov of room.reaches ?? []) {
    if (ov.r >= 0 && ov.r < rows && ov.c >= 0 && ov.c < cols) {
      level.rotations[ov.r][ov.c] = withReach(level.tiles[ov.r][ov.c], level.rotations[ov.r][ov.c], ov.reach);
    }
  }
  return { level, worldCol: room.x, worldRow: room.y };
}

/**
 * Places chained rooms left to right starting at (col, exitRow): each room's entry row lines up with the
 * previous room's exit row.
 */
export function chainRooms(rooms: ChainedRoom[], startCol: number, startExitRow: number): AsciiRoom[] {
  let col = startCol;
  let exitRow = startExitRow;
  return rooms.map(({ entry, exit, ...room }) => {
    const y = exitRow - entry;
    const placed: AsciiRoom = { ...room, x: col, y };
    col += room.map[0].length;
    exitRow = y + exit;
    return placed;
  });
}

/* ---------------------------------------------------------------- story */

export type StoryBeatDef =
  | { say: CutsceneSpeakerId; name?: readonly [string, string]; text: readonly [string, string]; mood?: CutsceneMood; feel?: Feeling }
  | { card: readonly [string, string]; title: readonly [string, string]; sub?: readonly [string, string]; zone?: ZoneId }
  | { wait: number }
  | { open: readonly [string, string]; title: readonly [string, string]; sub?: readonly [string, string]; gap?: number; cane?: boolean }
  | { fx: 'shake' | 'shockwave' | 'flash' | 'slowmo' | 'applause' | 'knock' | 'door'; color?: string; sec?: number }
  /** A full picture (renderer/tableaux.ts), kept under the lines that follow; null goes back to the play. */
  | { picture: string | null; sec?: number };

export interface StoryDef {
  id: string;
  title: readonly [string, string];
  roomId: string;
  col: number;
  row: number;
  prop?: StoryProp;
  /** Read only if the player stops at the prop and presses Up (needs a prop); never forced on them. */
  optional?: boolean;
  /** Said while one plays on, as she passes the column. */
  aside?: boolean;
  after?: string;
  beats: StoryBeatDef[];
}

/** Builds the cutscene for a story scene in the current language. */
export function buildStoryCutscene(story: StoryDef, speakerNames: Record<CutsceneSpeakerId, readonly [string, string]>): CutsceneSequence {
  const steps: CutsceneStep[] = story.beats.map((beat, i) => {
    const id = `${story.id}_${i}`;
    if ('say' in beat) {
      return { id, type: 'dialogue', speaker: beat.say, name: pick(beat.name ?? speakerNames[beat.say]), text: pick(beat.text), mood: beat.mood, ...(beat.feel ? { feel: beat.feel } : {}) };
    }
    if ('card' in beat) {
      return {
        id,
        type: 'title_card',
        kicker: pick(beat.card),
        title: pick(beat.title),
        subtitle: beat.sub ? pick(beat.sub) : undefined,
        zone: beat.zone,
        durationSec: 2.6,
      };
    }
    if ('open' in beat) return { id, type: 'opening', number: pick(beat.open), title: pick(beat.title), subtitle: beat.sub ? pick(beat.sub) : undefined, gap: beat.gap ?? 0.7, cane: beat.cane };
    if ('wait' in beat) return { id, type: 'wait', durationSec: beat.wait };
    if ('picture' in beat) return { id, type: 'tableau', picture: beat.picture ?? undefined, durationSec: beat.sec ?? 0.9 };
    return { id, type: 'fx', effect: beat.fx, color: beat.color, durationSec: beat.sec ?? 0.35 };
  });
  return { id: story.id, title: pick(story.title), steps, ...(story.aside ? { aside: true } : {}) };
}

/** Adds a story trigger (and its cutscene) to the room of each scene. */
export function attachStory(world: WorldData, stories: StoryDef[], speakerNames: Record<CutsceneSpeakerId, readonly [string, string]>): WorldData {
  for (const story of stories) {
    const room = world.rooms.find((r) => r.level.id === story.roomId);
    if (!room) throw new Error(`story: room ${story.roomId} not found`);
    // Off the map (col -1): nothing to walk past, the end of a confrontation calls it.
    if (story.col >= 0) room.level.entities.push({
      id: `${story.id}_trigger`,
      kind: 'story_trigger',
      col: story.col,
      row: story.row,
      rotation: 0,
      cutsceneId: story.id,
      prop: story.prop,
      optional: story.optional && story.prop ? true : undefined,
      aside: story.aside || undefined,
      after: story.after,
    });
    world.cutscenes.push(buildStoryCutscene(story, speakerNames));
  }
  return world;
}
