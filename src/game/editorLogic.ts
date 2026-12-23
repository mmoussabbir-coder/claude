import { cloneLevel, ensureRotationsGrid, nextEntityId } from './levelSchema';
import { LevelData, PaletteItem, PlacedEntity, Rotation, TileType, WireType } from './types';
import { isElectricTube } from './wiring';
import { isPortalTile, withRotation } from './portals';
import { orientationsOf, turned, type Turnable } from './orientation';

export interface EditorHistory {
  past: LevelData[];
  present: LevelData;
  future: LevelData[];
  maxDepth: number;
}

/** Where every room of the world stood, for a step of the history that changed the size of this one. */
export type RoomPlaces = ReadonlyMap<string, { worldCol: number; worldRow: number }>;
const places = new WeakMap<LevelData, RoomPlaces>();
/** Remembers the places that go with a state of the room: undoing back to it puts the other rooms back too. */
export const keepPlaces = (level: LevelData, at: RoomPlaces): void => void places.set(level, at);
export const placesOf = (level: LevelData): RoomPlaces | undefined => places.get(level);

const copyOf = (level: LevelData): LevelData => {
  const copy = cloneLevel(level);
  const at = places.get(level);
  if (at) places.set(copy, at);
  return copy;
};

export function createHistory(initial: LevelData, maxDepth = 60): EditorHistory {
  return {
    past: [],
    present: copyOf(initial),
    future: [],
    maxDepth,
  };
}

export function pushHistory(history: EditorHistory, nextLevel: LevelData): EditorHistory {
  const nextPast = [...history.past, copyOf(history.present)];
  if (nextPast.length > history.maxDepth) {
    nextPast.shift();
  }
  return {
    past: nextPast,
    present: copyOf(nextLevel),
    future: [],
    maxDepth: history.maxDepth,
  };
}

export function undoHistory(history: EditorHistory): EditorHistory {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  return {
    past: history.past.slice(0, -1),
    present: copyOf(previous),
    future: [copyOf(history.present), ...history.future],
    maxDepth: history.maxDepth,
  };
}

export function redoHistory(history: EditorHistory): EditorHistory {
  if (history.future.length === 0) return history;
  const next = history.future[0];
  return {
    past: [...history.past, copyOf(history.present)],
    present: copyOf(next),
    future: history.future.slice(1),
    maxDepth: history.maxDepth,
  };
}

function isLockedEdgeCell(level: LevelData, col: number, row: number, allowBorderEdit = false): boolean {
  const isCorner = (col <= 0 || col >= level.cols - 1) && (row <= 0 || row >= level.rows - 1);
  if (allowBorderEdit) return isCorner;
  return col <= 0 || col >= level.cols - 1 || row <= 0 || row >= level.rows - 1;
}

export function isRotatableTile(t: TileType): boolean {
  return (
    t === TileType.SPIKE ||
    t === TileType.SPIKE_FRONT ||
    t === TileType.SPIKE_BACK ||
    t === TileType.BOUNCE ||
    t === TileType.LASER_GATE ||
    t === TileType.E_GATE ||
    t === TileType.KEY_DOOR ||
    t === TileType.ONEWAY ||
    t === TileType.BRIDGE_DECK ||
    t === TileType.PORTAL_A ||
    t === TileType.PORTAL_B ||
    t === TileType.CONVEY_L ||
    t === TileType.CONVEY_R ||
    t === TileType.THIN_SOLID ||
    t === TileType.WIND ||
    t === TileType.BUMPER ||
    t === TileType.CRYO_PISTON
  );
}

/**
 * Applies a single palette item at (col, row) mutating a cloned level cleanly.
 * Outer border walls are protected so levels cannot accidentally leak out-of-bounds.
 */
export function applyBrushAt(
  level: LevelData,
  col: number,
  row: number,
  item: PaletteItem,
  rotation: number = 0,
  allowBorderEdit = false,
  entityOverrides?: Partial<PlacedEntity>
): LevelData {
  if (col < 0 || col >= level.cols || row < 0 || row >= level.rows) return level;
  if (isLockedEdgeCell(level, col, row, allowBorderEdit)) return level;

  const next = cloneLevel(level);
  applyBrushInPlace(next, col, row, item, rotation, allowBorderEdit, entityOverrides);
  next.updatedAt = Date.now();
  return next;
}

/**
 * Same as applyBrushAt, on the level itself. `rotation` is the cell's rotation value: 0–3, or for a
 * portal its packed settings (channel, exit only, world: see portals.ts).
 */
export function applyBrushInPlace(
  level: LevelData,
  col: number,
  row: number,
  item: PaletteItem,
  rotation: number = 0,
  allowBorderEdit = false,
  entityOverrides?: Partial<PlacedEntity>
): void {
  if (col < 0 || col >= level.cols || row < 0 || row >= level.rows) return;
  if (isLockedEdgeCell(level, col, row, allowBorderEdit)) return;
  if (!level.rotations) level.rotations = ensureRotationsGrid(level);

  if (item.layer === 'tile' && item.tileType !== undefined) {
    level.tiles[row][col] = item.tileType;
    level.rotations[row][col] = item.rotatable ? rotation : 0;
    // Synchronize wiring node helper for E_GATE and BRIDGE so BFS connects seamlessly
    if (item.tileType === TileType.E_GATE) {
      level.wires[row][col] = WireType.GATE_NODE;
    } else if (item.tileType === TileType.BRIDGE) {
      level.wires[row][col] = WireType.BRIDGE_NODE;
    } else if (
      level.wires[row][col] === WireType.GATE_NODE ||
      level.wires[row][col] === WireType.BRIDGE_NODE
    ) {
      level.wires[row][col] = WireType.NONE;
    }
    // Remove overlapping non-parasite entities if placing a solid blocking wall
    if (item.tileType === TileType.SOLID || item.tileType === TileType.CRACK) {
      level.entities = level.entities.filter(
        (e) => !(e.col === col && e.row === row && e.kind !== 'parasite')
      );
    }
  } else if (item.layer === 'wire' && item.wireType !== undefined) {
    level.wires[row][col] = item.wireType;
    if (isElectricTube(item.wireType)) {
      level.rotations[row][col] = rotation;
    }
  } else if (item.layer === 'entity' && item.entityKind !== undefined) {
    const kind = item.entityKind;
    // Enforce uniqueness for spawn, exit, and boss
    if (kind === 'spawn' || kind === 'exit' || kind === 'boss') {
      level.entities = level.entities.filter((e) => e.kind !== kind);
    }
    // Replace any existing entity on the exact same cell
    level.entities = level.entities.filter((e) => !(e.col === col && e.row === row));
    let extraOverrides: Partial<PlacedEntity> = {};
    if (kind === 'spawn_slot') {
      const requested = entityOverrides?.playerSlot;
      const usedSlots = new Set(
        level.entities
          .filter((e) => e.kind === 'spawn_slot' && typeof e.playerSlot === 'number')
          .map((e) => e.playerSlot!)
      );
      let slot =
        typeof requested === 'number' && Number.isInteger(requested) && requested >= 2 && requested <= 8
          ? requested
          : 2;
      if (typeof requested !== 'number') {
        for (let s = 2; s <= 8; s++) {
          if (!usedSlots.has(s)) {
            slot = s;
            break;
          }
        }
        // If all 7 slots already exist, move slot 8 cleanly instead of duplicating
        if (usedSlots.size >= 7) {
          slot = 8;
        }
      }
      level.entities = level.entities.filter((e) => !(e.kind === 'spawn_slot' && e.playerSlot === slot));
      extraOverrides = { playerSlot: slot };
    }
    level.entities.push({
      ...(entityOverrides ?? {}),
      ...extraOverrides,
      id: nextEntityId(kind),
      kind,
      col,
      row,
      rotation: item.rotatable ? ((rotation & 3) as Rotation) : 0,
      ...(item.abilityKey ? { abilityKey: item.abilityKey } : {}),
    });
    // Ensure spawn/exit/objects are not buried inside solid rock (keep ANTIGRAV intact!)
    if (kind !== 'parasite' && level.tiles[row][col] === TileType.SOLID) {
      level.tiles[row][col] = TileType.AIR;
    }
  }
}

/**
 * Rotates an already-placed entity, electric conduit tube, or rotatable tile at (col, row) clockwise by 90°.
 */
export function rotateCellAt(
  level: LevelData,
  col: number,
  row: number,
  allowBorderEdit = false
): { level: LevelData; rotated: boolean; label: string } {
  if (col < 0 || col >= level.cols || row < 0 || row >= level.rows) {
    return { level, rotated: false, label: '' };
  }
  if (isLockedEdgeCell(level, col, row, allowBorderEdit)) return { level, rotated: false, label: '' };

  const next = cloneLevel(level);
  const rotations = (next.rotations = ensureRotationsGrid(next));
  const done = (thing: Turnable, rot: Rotation) => {
    next.updatedAt = Date.now();
    return { level: next, rotated: true, label: orientationsOf(thing)?.find((o) => o.value === rot)?.label ?? '' };
  };

  // The object of the cell first, then a tube, then the block itself.
  const ent = next.entities.find((e) => e.col === col && e.row === row);
  if (ent) {
    const thing: Turnable = { layer: 'entity', entityKind: ent.kind };
    if (orientationsOf(thing)) {
      ent.rotation = turned(thing, ent.rotation ?? 0);
      return done(thing, ent.rotation);
    }
  }
  const wireType = next.wires[row][col] as WireType;
  if (isElectricTube(wireType)) {
    const thing: Turnable = { layer: 'wire', wireType };
    const rot = turned(thing, rotations[row][col]);
    rotations[row][col] = rot;
    return done(thing, rot);
  }
  const t = next.tiles[row][col] as TileType;
  if (t === TileType.CONVEY_L || t === TileType.CONVEY_R) {
    next.tiles[row][col] = t === TileType.CONVEY_L ? TileType.CONVEY_R : TileType.CONVEY_L;
    next.updatedAt = Date.now();
    return { level: next, rotated: true, label: t === TileType.CONVEY_L ? '→' : '←' };
  }
  const thing: Turnable = { layer: 'tile', tileType: t };
  if (orientationsOf(thing)) {
    const rot = turned(thing, rotations[row][col]);
    // withRotation keeps what is stored above the rotation (a portal's channel, a reach).
    rotations[row][col] = withRotation(rotations[row][col], rot);
    return done(thing, rot);
  }

  return { level, rotated: false, label: '' };
}

export function eraseCellInPlace(
  level: LevelData,
  col: number,
  row: number,
  allowBorderEdit = false
): void {
  if (col < 0 || col >= level.cols || row < 0 || row >= level.rows) return;
  if (isLockedEdgeCell(level, col, row, allowBorderEdit)) return;
  if (!level.rotations) level.rotations = ensureRotationsGrid(level);
  level.entities = level.entities.filter((e) => !(e.col === col && e.row === row));
  level.wires[row][col] = WireType.NONE;
  level.tiles[row][col] = TileType.AIR;
  level.rotations[row][col] = 0;
  level.updatedAt = Date.now();
}

export function eraseCellAt(
  level: LevelData,
  col: number,
  row: number,
  allowBorderEdit = false
): LevelData {
  if (col < 0 || col >= level.cols || row < 0 || row >= level.rows) return level;
  if (isLockedEdgeCell(level, col, row, allowBorderEdit)) return level;

  const next = cloneLevel(level);
  eraseCellInPlace(next, col, row, allowBorderEdit);
  return next;
}

export function applyRectFill(
  level: LevelData,
  c0: number,
  r0: number,
  c1: number,
  r1: number,
  item: PaletteItem,
  rotation: number = 0,
  allowBorderEdit = false,
  entityOverrides?: Partial<PlacedEntity>
): LevelData {
  const pad = allowBorderEdit ? 0 : 1;
  const minC = Math.max(pad, Math.min(c0, c1));
  const maxC = Math.min(level.cols - 1 - pad, Math.max(c0, c1));
  const minR = Math.max(pad, Math.min(r0, r1));
  const maxR = Math.min(level.rows - 1 - pad, Math.max(r0, r1));

  // Don't rect-spam unique entities
  if (item.layer === 'entity' && (item.entityKind === 'spawn' || item.entityKind === 'exit' || item.entityKind === 'boss')) {
    return applyBrushAt(level, c1, r1, item, rotation, allowBorderEdit, entityOverrides);
  }

  const next = cloneLevel(level);
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      applyBrushInPlace(next, c, r, item, rotation, allowBorderEdit, entityOverrides);
    }
  }
  next.updatedAt = Date.now();
  return next;
}

export function applyFloodFill(
  level: LevelData,
  startCol: number,
  startRow: number,
  item: PaletteItem,
  rotation: number = 0,
  allowBorderEdit = false
): LevelData {
  if (isLockedEdgeCell(level, startCol, startRow, allowBorderEdit)) return level;
  if (item.layer !== 'tile' || item.tileType === undefined) {
    return applyBrushAt(level, startCol, startRow, item, rotation, allowBorderEdit);
  }

  const targetTile = level.tiles[startRow][startCol];
  const fillTile = item.tileType;
  if (targetTile === fillTile) return level;

  const next = cloneLevel(level);
  const visited = new Uint8Array(level.cols * level.rows);
  const stack: Array<[number, number]> = [[startCol, startRow]];

  while (stack.length > 0) {
    const [c, r] = stack.pop()!;
    if (c < 0 || c >= next.cols || r < 0 || r >= next.rows) continue;
    if (isLockedEdgeCell(next, c, r, allowBorderEdit)) continue;
    const idx = r * next.cols + c;
    if (visited[idx]) continue;
    if (next.tiles[r][c] !== targetTile) continue;

    visited[idx] = 1;
    applyBrushInPlace(next, c, r, item, rotation, allowBorderEdit);

    stack.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }

  next.updatedAt = Date.now();
  return next;
}

export function pickPaletteIdAt(
  level: LevelData,
  col: number,
  row: number,
  palette: PaletteItem[]
): string | null {
  if (col < 0 || col >= level.cols || row < 0 || row >= level.rows) return null;

  const ent = level.entities.find((e) => e.col === col && e.row === row);
  if (ent) {
    const match = palette.find(
      (p) => p.layer === 'entity' && p.entityKind === ent.kind && (!ent.abilityKey || p.abilityKey === ent.abilityKey)
    );
    if (match) return match.id;
  }

  const w = level.wires[row][col];
  if (w !== WireType.NONE && w !== WireType.GATE_NODE && w !== WireType.BRIDGE_NODE) {
    const match = palette.find((p) => p.layer === 'wire' && p.wireType === w);
    if (match) return match.id;
  }

  const t = level.tiles[row][col];
  if (t !== TileType.AIR) {
    // Every portal (old A / B ones too) is the one Portail item; its channel comes from the cell.
    const match = isPortalTile(t)
      ? palette.find((p) => p.layer === 'tile' && p.tileType === TileType.PORTAL_A)
      : palette.find((p) => p.layer === 'tile' && p.tileType === t);
    if (match) return match.id;
  }

  return null;
}
