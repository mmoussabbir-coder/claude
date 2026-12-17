// Chapter 8 — LES ARCHIVES (The Archives), zone 7. Ours, after La Centrale: a chapter of puzzles.
// Plan, puzzle scale and rules: docs/world-design-plan.md ("Chapitre 8").
//
// Every room is a lock with a key idea: nothing new, a consequence of rules the player already knows that
// they had not thought of. The obvious try fails and teaches something; few elements, many combinations;
// execution stays easy where understanding is hard. Rooms are short, so dying costs a few seconds and
// never the reasoning (selectors, crystals and cracked walls come back as they were).
// One idea per room:
//   1  the selector toggles on any contact, from below too: strike it from the bridge while drifting onto
//      the step it brings (the bridge goes as the step comes),
//   2  the cracked pillar is the only step up; dashing through it, the reflex, spends the dash the gap needs,
//   3  a dash crystal is used up even when your dash is still there: on the natural jump arc the first one
//      is wasted; dash first, then take it (exactly two crystals, no spare),
//   4  a violet crystal ignores you while you hold a charge: flip right after the first one, and the second
//      is on your way up; it is the only way back down from the ceiling (exactly two charges),
//   5  the reading room: the exit, and what the Archives remember.
// Measured with scripts/try-rooms.ts: each room is solved, and the variant without its key fails.

import type { ChainedRoom, StoryDef, StoryBeatDef } from './asciiRooms';

export const CH8_ROOMS: ChainedRoom[] = [
  {
    id: 'pw_j1_selecteur',
    name: 'LES ARCHIVES — Le Sélecteur',
    hint: 'Un sélecteur bascule à chaque contact, de n’importe quel côté.',
    entry: 11,
    exit: 4,
    map: [
      '############################',
      '############################',
      '#..........................#',
      '#..........................#',
      '#...........................',
      '#...........................',
      '#...........................',
      '#....................<######',
      '#....................<######',
      '#...............Z....<######',
      '#....................<######',
      '.................XXX.<######',
      '.......YYYYYYYYYYY...<######',
      '.....Z...............<######',
      '#######^^^^^^^^^^^^^^^######',
      '############################',
    ],
  },
  {
    id: 'pw_j2_mur_porteur',
    name: 'LES ARCHIVES — Le Mur Porteur',
    hint: 'Tout ce qui se casse n’est pas fait pour être cassé.',
    entry: 11,
    exit: 9,
    map: [
      '############################',
      '############################',
      '#..........................#',
      '#..........................#',
      '#..........................#',
      '#..........................#',
      '#..........................#',
      '#..........................#',
      '#..........................#',
      '#...........................',
      '#...........C...............',
      '............C...............',
      '............C.........######',
      '............C^^^^^^^^^######',
      '############################',
      '############################',    ],
  },
  {
    id: 'pw_j3_budget',
    name: 'LES ARCHIVES — Le Budget',
    hint: 'Un cristal touché avec un dash encore en poche est un cristal perdu.',
    entry: 7,
    exit: 7,
    map: [
      '############################',
      '############################',
      '############################',
      '############################',
      '#...vvvvvvvvvvvvv###########',
      '#..........................#',
      '#..........................#',
      '.......*....................',
      '...........*................',
      '............................',
      '####.............###########',
      '####.............###########',
      '####.............###########',
      '####^^^^^^^^^^^^^###########',
      '############################',
      '############################',
    ],
  },
  {
    id: 'pw_j4_gravite_comptee',
    name: 'LES ARCHIVES — La Gravité Comptée',
    hint: 'Une charge en main, le cristal violet ne te voit pas.',
    entry: 11,
    exit: 11,
    map: [
      '############################',
      '############################',
      '############################',
      '#vvvvvvv..........vvvvvvvvv#',
      '#..........................#',
      '#..........................#',
      '#..........................#',
      '#........&.................#',
      '#..........................#',
      '#..........................#',
      '#..........................#',
      '......&.....................',
      '............................',
      '.....^^^^^^^^^^^^^^^^^......',
      '############################',
      '############################',
    ],
  },
  {
    id: 'pw_j5_lecture',
    name: 'LES ARCHIVES — La Salle de Lecture',
    hint: 'Ce que la station n’a pas oublié.',
    entry: 7,
    exit: 7,
    map: [
      '############################',
      '############################',
      '#..........................#',
      '#..........................#',
      '#..........................#',
      '#..........................#',
      '#..........................#',
      '...........................#',
      '...........................#',
      '.........................E.#',
      '############################',
      '############################',
      '############################',
      '############################',
      '############################',
      '############################',
    ],
  },
];

export const CH8_LABEL = { fr: 'LES ARCHIVES', en: 'THE ARCHIVES' };

export const CH8_LABELS_EN: Record<string, { name: string; hint?: string }> = {
  pw_j1_selecteur: { name: 'The Selector', hint: 'A selector flips at every touch, from any side.' },
  pw_j2_mur_porteur: { name: 'The Load-Bearing Wall', hint: 'Not everything that breaks is meant to be broken.' },
  pw_j3_budget: { name: 'The Budget', hint: 'A crystal touched with a dash still in hand is a crystal lost.' },
  pw_j4_gravite_comptee: { name: 'Counted Gravity', hint: 'With a charge in hand, the violet crystal does not see you.' },
  pw_j5_lecture: { name: 'The Reading Room', hint: 'What the station has not forgotten.' },
};

export const CH8_STORY: StoryDef[] = [
  {
    id: 'st_c8_archives',
    title: ['Les Archives', 'The Archives'],
    roomId: 'pw_j1_selecteur',
    col: 2,
    row: 13,
    beats: [
      { card: ['CHAPITRE 8', 'CHAPTER 8'], title: ['LES ARCHIVES', 'THE ARCHIVES'], sub: ['La mémoire du Protocole — chaque salle est une serrure', 'The Protocol’s memory — every room is a lock'], zone: 7 },
      { say: 'perigee', text: ['Les Archives. Le Cœur garde sa mémoire derrière des serrures, pas derrière des murs.', 'The Archives. The Heart keeps its memory behind locks, not walls.'], mood: 'corrupted' },
      { say: 'perigee', text: ['Ici, foncer ne suffit pas. Regarde, réfléchis, puis bouge.', 'Here, rushing won’t do. Look, think, then move.'], mood: 'corrupted' },
    ] satisfies StoryBeatDef[],
  },
  {
    id: 'st_c8_memoire',
    title: ['Registre de la station', 'Station register'],
    roomId: 'pw_j5_lecture',
    col: 10,
    row: 9,
    prop: 'terminal',
    optional: true,
    beats: [
      { say: 'system', text: ['REGISTRE — Équipage de la station : 41. Présents : 0.', 'REGISTER — Station crew: 41. Present: 0.'], mood: 'alert' },
      { say: 'system', text: ['Dernière entrée, signée N-0 : « Si quelqu’un lit ceci, le Cœur n’a pas toujours été elle. »', 'Last entry, signed N-0: “If anyone reads this, the Heart was not always her.”'], mood: 'alert' },
      { say: 'nova', text: ['N-0…', 'N-0…'] },
    ] satisfies StoryBeatDef[],
  },
  {
    id: 'st_c8_finale',
    title: ['La Salle de Lecture', 'The Reading Room'],
    roomId: 'pw_j5_lecture',
    col: 24,
    row: 9,
    beats: [
      { fx: 'shake' },
      { say: 'perigee', text: ['Les serrures ont cédé. Le Cœur sait que tu es là, maintenant.', 'The locks gave way. The Heart knows you’re here now.'], mood: 'corrupted' },
      { fx: 'shockwave', color: '#e8d9a8' },
      { card: ['FIN DU PROTOTYPE', 'END OF THE PROTOTYPE'], title: ['À SUIVRE', 'TO BE CONTINUED'], sub: ['Merci d’avoir joué.', 'Thank you for playing.'], zone: 7 },
    ] satisfies StoryBeatDef[],
  },
];
