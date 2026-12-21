// Chapter 7 — LE CŒUR (The Heart / Finale Challenge Wing).
// Combines mechanics from all previous chapters (dream blocks, gravity flip, selectors, beat blocks,
// conveyors, turrets, springs, turbo arrows, dash crystals) into an escalating 6/10 -> 7/10 precision
// gauntlet leading to the Sovereign Heart Exit Portal (E).
// Every room is proven beatable by the room solver (see roomSolver.ts and finale.test.ts).

import type { ChainedRoom, StoryBeatDef, StoryDef } from './asciiRooms';

export const CH7_ROOMS: ChainedRoom[] = [
  {
    id: 'pw_i1_seuil',
    name: 'LE CŒUR — Le Seuil',
    hint: 'Enchaîne rêve, ressort et cristal de dash sans toucher le plasma.',
    entry: 11,
    exit: 11,
    map: [
      '################################',
      '################################',
      '#..............................#',
      '#....................o.........#',
      '#...................###........#',
      '#..............................#',
      '#.............*................#',
      '#...............%%%%%%.........#',
      '#...............%%%%%%.........#',
      '#...............%%%%%%.........#',
      '#......%%%%%....%%%%%%.........#',
      '.......%%%%%....................',
      '.......%%%%%...........B........',
      '.......%%%%%B..........#........',
      '#####PP%%%%%#PPPPPPPPP###P######',
      '################################',
    ],
  },
  {
    id: 'pw_i2_cadence',
    name: 'LE CŒUR — Contretemps',
    hint: 'Garde l’élan du tapis, suis le tempo des blocs et évite la tourelle.',
    entry: 11,
    exit: 11,
    map: [
      '################################',
      '################################',
      '#......................###.....#',
      '#.......................t......#',
      '#...................o..........#',
      '#..............................#',
      '#..............................#',
      '#..............................#',
      '#..............................#',
      '#..................*...........#',
      '#..............................#',
      '................................',
      '..........(((..)))....(((.......',
      '..........(((..)))....(((.......',
      '###]]]]]]]PPPPPPPP#PPPPPPP######',
      '################################',
    ],
  },
  {
    id: 'pw_i3_miroir',
    name: 'LE CŒUR — Inversion Onirique',
    hint: 'Inverse au-dessus du rêve, frappe le sélecteur au plafond puis traverse.',
    entry: 11,
    exit: 6,
    map: [
      '################################',
      '################################',
      '#.......Z.......#########......#',
      '#...............#########..o...#',
      '#...............#########......#',
      '#................%%%%X%%%......#',
      '#................%%%%X%%%.......',
      '#................%%%%X%%%.......',
      '#................%%%%X%%%.......',
      '#...............#########......#',
      '#...............#########......#',
      '.....&...%%%%%..#########......#',
      '.........%%%%%..#########......#',
      '.........%%%%%..#########......#',
      '#####PPPPPPPPPPPPPPPPPPYYYY#####',
      '################################',
    ],
  },
  {
    id: 'pw_i4_coeur',
    name: 'LE CŒUR — Le Cœur Souverain',
    hint: 'Dernier élan jusqu’au Cœur.',
    entry: 6,
    exit: 11,
    map: [
      '##################################',
      '##################################',
      '#................................#',
      '#....................O...........#',
      '....................###..........#',
      '.................................#',
      '.................................#',
      '#####............................#',
      '#................................#',
      '#..........%%%%%...%%%%..........#',
      '#..........%%%%%.*.%%%%...........',
      '#..........%%%%%...%%%%...........',
      '#..........%%%%%...%%%%..(((......',
      '#..x....U................(((......',
      '#######PPPPPPPPPPPPPPPPPPPP#######',
      '##################################',
    ],
  },
];

export const CH7_LABEL = { fr: 'LE CŒUR', en: 'THE HEART' };

export const CH7_LABELS_EN: Record<string, { name: string; hint?: string }> = {
  pw_i1_seuil: {
    name: 'The Threshold',
    hint: 'Chain dream blocks, the spring, and the dash crystal without touching the plasma.',
  },
  pw_i2_cadence: {
    name: 'Counterbeat',
    hint: 'Carry the belt momentum, read the beat blocks, and weave past the turret.',
  },
  pw_i3_miroir: {
    name: 'Dream Inversion',
    hint: 'Flip gravity above the dream, strike the ceiling selector, then dash through.',
  },
  pw_i4_coeur: {
    name: 'The Sovereign Heart',
    hint: 'One final ascent into the Heart.',
  },
};

export const CH7_STORY: StoryDef[] = [
  {
    id: 'st_c7_heart_entry',
    title: ['Le Cœur', 'The Heart'],
    roomId: 'pw_i1_seuil',
    col: 2,
    row: 13,
    beats: [
      {
        card: ['CHAPITRE 7', 'CHAPTER 7'],
        title: ['LE CŒUR', 'THE HEART'],
        sub: ['Chambre souveraine — niveau final', 'Sovereign chamber — final ascent'],
        zone: 4,
      },
      {
        say: 'ai',
        text: [
          'Tu es allée plus loin qu’aucune autre, Nova. Plus rien ne sépare tes mains du Cœur.',
          'You have gone farther than any unit before you, Nova. Nothing stands between your hands and the Heart.',
        ],
      },
      {
        say: 'perigee',
        text: [
          'Ne t’arrête pas. Rends-leur le ciel.',
          'Do not stop now. Give them back the sky.',
        ],
        mood: 'corrupted',
      },
    ] satisfies StoryBeatDef[],
  },
];
