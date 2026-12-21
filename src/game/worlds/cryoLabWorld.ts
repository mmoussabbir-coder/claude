// LE LABO CRYO — a small world to learn Cryo Freeze [E], offered as a template in the World Studio.
// Freeze is the only power (no dash, no gravity flip), so each room is about it:
//   1  the frozen lake: one press freezes about four tiles around Nova; the lake is wider, so press E
//      again as you walk (each press freezes around where you stand, the time left goes on),
//   2  the cryo lift: stand on the piston and press E; it swells up five blocks and throws you up to the
//      ledge, seven blocks high, that no jump reaches (not even with a dash, in the game),
//   3  the laser rail: a frozen laser is a rail you slide along; spikes under it and over it, so no
//      jumping across; each stretch is nine tiles, longer than one freeze: press E at the edge and again
//      as you slide,
//   4  the piston bridge: two pistons, each one gap long (eight tiles, more than a dashed jump), eleven
//      tiles apart, so no single press reaches both: cross on the first bridge and press E again on the
//      pillar. Hurry: when the ice melts, the bridges go back in.
// Each room was checked by replaying a path through it (cryoLab.test.ts).

import type { WorldData } from '../types';
import { chainRooms, compileAsciiRoom, type ChainedRoom, type StoryBeatDef, type StoryDef } from './asciiRooms';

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
      '#................................#',
      '#..............o..................',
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
    exit: 4,
    map: [
      '##############################',
      '#............................#',
      '#.............................',
      '#.....................o.......',
      '#.............................',
      '#................#############',
      '#................#############',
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
    reaches: [{ c: 16, r: 12, reach: 5 }],
  },
  {
    id: 'cryo_3_rail',
    name: 'LABO CRYO — Le Rail Laser',
    hint: 'Un laser gelé devient un rail. Appuie sur E au bord, puis encore pendant que tu glisses.',
    entry: 11,
    exit: 11,
    map: [
      '##################################',
      '#.......####################.....#',
      '#.......####################.....#',
      '#.......####################.....#',
      '#.......####################.....#',
      '#.......####################.....#',
      '#.......####################.....#',
      '#.......####################.....#',
      '#.......####################.....#',
      '........vvvvvvvvv##vvvvvvvvv.o....',
      '..................................',
      '....x...=========..=========......',
      '########^^^^^^^^^##^^^^^^^^^######',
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
      '######################################',
      '#....................................#',
      '#....................................#',
      '#....................................#',
      '#....................................#',
      '#....................................#',
      '#....................................#',
      '#....................................#',
      '#....................................#',
      '................o....................#',
      '.....................................#',
      '....x.............................E..#',
      '#######}........##}........###########',
      '########^^^^^^^^###^^^^^^^^###########',
      '######################################',
      '######################################',
    ],
    reaches: [
      { c: 7, r: 12, reach: 8 },
      { c: 18, r: 12, reach: 8 },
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

/* ------------------------------------------------- chapter 9 of the game */

// The same rooms are chapter 9 of the game, LABO CRYO (zone 2), after Les Archives. There Nova also has her
// dash, so the rooms are built so that a dash never replaces the freeze (scripts/solve-rooms.ts cryo).
// The first room is entered from the left, through the airlock from the Reading Room, and holds the
// freeze module; the game ends at the exit of the last room.

const CH9_IDS: Record<string, string> = {
  cryo_1_lac: 'pw_k1_lac',
  cryo_2_ascenseur: 'pw_k2_ascenseur',
  cryo_3_rail: 'pw_k3_rail',
  cryo_4_pont: 'pw_k4_pont',
};

export const CH9_ROOMS: ChainedRoom[] = CRYO_LAB_ROOMS.map((room, i) => {
  const id = CH9_IDS[room.id];
  if (i > 0) return { ...room, id };
  // The way in from the airlock, and the freeze module where the template's spawn stands.
  const map = room.map.map((line, r) => {
    const opened = r >= room.entry - 2 && r <= room.entry ? `.${line.slice(1)}` : line;
    return opened.replace('@', '1');
  });
  return { ...room, id, map, abilities: { 1: 'freeze' } };
});

export const CH9_LABEL = { fr: 'LABO CRYO', en: 'CRYO LAB' };

export const CH9_LABELS_EN: Record<string, { name: string; hint?: string }> = {
  pw_k1_lac: { name: 'The Frozen Lake', hint: 'E freezes everything around you. The lake is wide: press E again as you walk.' },
  pw_k2_ascenseur: { name: 'The Lift', hint: 'Stand on the ice piston and press E: it throws you upward.' },
  pw_k3_rail: { name: 'The Laser Rail', hint: 'A frozen laser becomes a rail. Press E at the edge, then again as you slide.' },
  pw_k4_pont: { name: 'The Piston Bridge', hint: 'Freeze the first piston, cross, then press E again on the pillar. Quick: the ice melts!' },
};

export const CH9_STORY: StoryDef[] = [
  {
    id: 'st_c9_cryo',
    title: ['Le Labo Cryo', 'The Cryo Lab'],
    roomId: 'pw_k1_lac',
    col: 1,
    row: 11,
    beats: [
      { card: ['CHAPITRE 9', 'CHAPTER 9'], title: ['LABO CRYO', 'CRYO LAB'], sub: ['Là où la station gardait son froid', 'Where the station kept its cold'], zone: 2 },
      { say: 'perigee', text: ['Un module de gel. Prends-le : E gèle tout ce qui t’entoure.', 'A freeze module. Take it: E freezes everything around you.'], mood: 'corrupted' },
      { say: 'perigee', text: ['L’eau devient un sol, un laser devient un rail. Mais la glace fond vite.', 'Water becomes floor, a laser becomes a rail. But ice melts fast.'], mood: 'corrupted' },
    ] satisfies StoryBeatDef[],
  },
  {
    id: 'st_c9_finale',
    title: ['La sortie du Labo', 'Out of the Lab'],
    roomId: 'pw_k4_pont',
    col: 31,
    row: 11,
    beats: [
      { fx: 'shockwave', color: '#7ff0ff' },
      { card: ['FIN DU PROTOTYPE', 'END OF THE PROTOTYPE'], title: ['À SUIVRE', 'TO BE CONTINUED'], sub: ['Merci d’avoir joué.', 'Thank you for playing.'], zone: 2 },
    ] satisfies StoryBeatDef[],
  },
];
