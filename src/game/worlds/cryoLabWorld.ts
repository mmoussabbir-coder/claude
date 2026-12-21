// LE LABO CRYO — a small world to learn Cryo Freeze [E], offered as a template in the World Studio.
// Freeze is the only power (no dash, no gravity flip), so each room is about it:
//   1  the frozen lake: one press freezes about four tiles around Nova; the lake is wider, so press E
//      again as you walk (each press freezes around where you stand, the time left goes on),
//   2  the cryo lift: stand on the piston and press E; it swells up three blocks and throws you up to the
//      ledge a jump could never reach,
//   3  the laser rail: a frozen laser is a rail you slide along; spikes under it and over it, so no
//      jumping across; press E at the edge, and again on each pillar as you go,
//   4  the piston bridge: two pistons, each one gap long, ten tiles apart, so no single press reaches
//      both: cross on the first bridge and press E again on the pillar. Hurry: when the ice melts, the
//      bridges go back in.
// Each room was checked by replaying a path through it (cryoLab.test.ts).

import type { WorldData } from '../types';
import { chainRooms, compileAsciiRoom, type ChainedRoom } from './asciiRooms';

export const CRYO_LAB_ROOMS: ChainedRoom[] = [
  {
    id: 'cryo_1_lac',
    name: 'LABO CRYO — Le Lac Gelé',
    hint: 'E gèle tout autour de toi. Le lac est large : réappuie sur E en marchant.',
    entry: 11,
    exit: 11,
    map: [
      '##################################',
      '#................................#',
      '#................................#',
      '#................................#',
      '#................................#',
      '#................................#',
      '#................................#',
      '#................................#',
      '#..............o.................#',
      '#.............III.................',
      '#.................................',
      '#.@.x.............................',
      '#######~~~~~~~~~~~~~~~~###########',
      '##################################',
      '##################################',
      '##################################',
    ],
  },
  {
    id: 'cryo_2_ascenseur',
    name: 'LABO CRYO — L’Ascenseur',
    hint: 'Monte sur le piston de glace et appuie sur E : il te propulse vers le haut.',
    entry: 11,
    exit: 6,
    map: [
      '##############################',
      '#............................#',
      '#............................#',
      '#............................#',
      '#.............................',
      '#.....................o.......',
      '#.............................',
      '#................#############',
      '#................#############',
      '.................#############',
      '.................#############',
      '.....x...........#############',
      '################K#############',
      '##############################',
      '##############################',
      '##############################',
    ],
  },
  {
    id: 'cryo_3_rail',
    name: 'LABO CRYO — Le Rail Laser',
    hint: 'Un laser gelé devient un rail. Appuie sur E au bord, puis sur chaque pilier.',
    entry: 11,
    exit: 11,
    map: [
      '##################################',
      '#................................#',
      '#................................#',
      '#................................#',
      '#................................#',
      '#................................#',
      '#................................#',
      '#................................#',
      '#.......################.........#',
      '........vvvv##vvvv##vvvv.o........',
      '..................................',
      '....x...====..====..====..........',
      '########^^^^##^^^^##^^^^##########',
      '##################################',
      '##################################',
      '##################################',
    ],
  },
  {
    id: 'cryo_4_pont',
    name: 'LABO CRYO — Le Pont de Pistons',
    hint: 'Gèle le premier piston, traverse, puis réappuie sur E au pilier. Vite : la glace fond !',
    entry: 11,
    exit: 11,
    map: [
      '##################################',
      '#................................#',
      '#................................#',
      '#................................#',
      '#................................#',
      '#................................#',
      '#................................#',
      '#................................#',
      '#................................#',
      '..............o..................#',
      '.................................#',
      '....x.........................E..#',
      '#######}.......##}.......#########',
      '########^^^^^^^###^^^^^^^#########',
      '##################################',
      '##################################',
    ],
    reaches: [
      { c: 7, r: 12, reach: 7 },
      { c: 17, r: 12, reach: 7 },
    ],
  },
];

export const CRYO_LAB_WORLD_ID = 'world_cryo_lab';

export function createCryoLabWorld(): WorldData {
  const placed = chainRooms(CRYO_LAB_ROOMS, 0, 11);
  return {
    id: CRYO_LAB_WORLD_ID,
    name: 'Labo Cryo',
    startRoomId: CRYO_LAB_ROOMS[0].id,
    startAbilities: { gravityFlip: false, dash: false, freeze: true, slowTime: false, magnet: false, doubleJump: false, hacking: false },
    rooms: placed.map((room) => {
      const wr = compileAsciiRoom(room, 2);
      wr.level.abilities = { ...wr.level.abilities, freeze: true };
      wr.level.isBuiltIn = false;
      return wr;
    }),
    cutscenes: [],
    isBuiltIn: true,
    updatedAt: Date.now(),
  };
}
