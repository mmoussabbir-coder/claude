// Which ways a block or an object can be turned, in words, and what each way becomes in a mirror. The number stored
// in a room does not mean the same thing for everything: a turret's 0 is the ceiling, a zip rail's 0 goes right.

import type { EntityKind, PaletteItem, Rotation } from './types';
import { TileType, WireType } from './types';

export interface Orientation {
  value: Rotation;
  label: string;
}

/** What is being turned: a tile, a wire or an object. */
export type Turnable = Pick<PaletteItem, 'layer' | 'tileType' | 'wireType' | 'entityKind'>;

const four = (a: string, b: string, c: string, d: string): Orientation[] => [a, b, c, d].map((label, value) => ({ value: value as Rotation, label }));
const two = (a: string, b: string): Orientation[] => four(a, b, '', '').slice(0, 2);

const ARROWS = four('↑', '→', '↓', '←');
const DIAGONALS = four('↗', '↘', '↙', '↖');
const SURFACES: Orientation[] = [
  { value: 0, label: 'Au sol' },
  { value: 2, label: 'Au plafond' },
];

const TILES: Partial<Record<TileType, Orientation[]>> = {
  [TileType.STAR]: two('Reste allumée', 'S’éteint après usage'),
  [TileType.BUMPER]: DIAGONALS,
};
for (const t of [
  TileType.SPIKE,
  TileType.SPIKE_FRONT,
  TileType.SPIKE_BACK,
  TileType.BOUNCE,
  TileType.LASER_GATE,
  TileType.E_GATE,
  TileType.KEY_DOOR,
  TileType.ONEWAY,
  TileType.BRIDGE_DECK,
  TileType.PORTAL_A,
  TileType.PORTAL_B,
  TileType.THIN_SOLID,
  TileType.WIND,
  TileType.CRYO_PISTON,
])
  TILES[t] = ARROWS;

const ENTITIES: Partial<Record<EntityKind, Orientation[]>> = {
  plate: ARROWS,
  room_door: ARROWS,
  plat_arc: four('↓', '←', '↑', '→'),
  zip_track: four('→', '↓', '←', '↑'),
  grapple_node: two('Jaune : te tire', 'Bleu : te balance'),
  sentinel: two('Part à droite', 'Part à gauche'),
  shooter: two('Regarde à droite', 'Regarde à gauche'),
  shield: two('Regarde à gauche', 'Regarde à droite'),
  turret: four('Au plafond', 'Mur gauche', 'Au sol', 'Mur droit'),
  cutter: four('Sol →', 'Sol ←', 'Plafond →', 'Plafond ←'),
  glaive: SURFACES,
  dredge: SURFACES,
};

/** The ways it can be turned, or null when it has only one. */
export function orientationsOf(thing: Turnable): readonly Orientation[] | null {
  if (thing.layer === 'tile') return (thing.tileType !== undefined && TILES[thing.tileType]) || null;
  if (thing.layer === 'wire')
    return thing.wireType === WireType.TUBE_STRAIGHT || thing.wireType === WireType.TUBE_TEE ? ARROWS : thing.wireType === WireType.TUBE_ELBOW ? DIAGONALS : null;
  return (thing.entityKind !== undefined && ENTITIES[thing.entityKind]) || null;
}

/** The next way round. A value the thing does not know (left by another block) becomes its first one. */
export function turned(thing: Turnable, value: number): Rotation {
  const ways = orientationsOf(thing);
  if (!ways) return 0;
  const i = ways.findIndex((w) => w.value === (value & 3));
  return ways[(i + 1) % ways.length].value;
}

/** The value itself when the thing knows it, else its first way. */
export function fitOrientation(thing: Turnable, value: number): Rotation {
  const ways = orientationsOf(thing);
  if (!ways) return 0;
  return ways.find((w) => w.value === (value & 3))?.value ?? ways[0].value;
}

export type MirrorAxis = 'h' | 'v';

/** The way it faces in a mirror: 'h' swaps left and right, 'v' swaps up and down. */
export function mirroredRotation(thing: Turnable, value: number, axis: MirrorAxis): Rotation {
  const r = (value & 3) as Rotation;
  const h = axis === 'h';
  const swapSides = (h ? (r & 1 ? r ^ 2 : r) : r & 1 ? r : r ^ 2) as Rotation;
  if (thing.layer === 'tile') {
    if (thing.tileType === TileType.STAR) return r;
    if (thing.tileType === TileType.BUMPER) return (h ? 3 - r : r ^ 1) as Rotation;
    return swapSides;
  }
  if (thing.layer === 'wire') return thing.wireType === WireType.TUBE_ELBOW ? ((h ? 3 - r : r ^ 1) as Rotation) : swapSides;
  switch (thing.entityKind) {
    case 'grapple_node':
      return r;
    case 'sentinel':
    case 'shooter':
    case 'shield':
      return (h ? r ^ 1 : r) as Rotation;
    case 'cutter':
      return (h ? r ^ 1 : r ^ 2) as Rotation;
    case 'zip_track':
      return (h ? (r & 1 ? r : r ^ 2) : r & 1 ? r ^ 2 : r) as Rotation;
    default:
      return swapSides;
  }
}
