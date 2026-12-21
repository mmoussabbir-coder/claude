// Chapter 8 — LE CRYO-ABYSSE (The Cryo-Abyss).
// Placed after Le Cœur (pw_i4_coeur) in Zone 7 (BIO-ABYSS), introducing previously unused campaign blocks:
//   - CRYO_PISTON (K up, } right, ! down, { left, with custom per-cell reach)
//   - WATER (~) — lethal liquid, solid slippery ice while Cryo-Freeze [E] is active
//   - GLASS (G) — fragile sheet that cracks and shatters underfoot
//   - STICKY (S) — non-slip mag-grip wall / perch
//   - ONEWAY (-) — pass-through ledge from below
//   - LASER_GATE (=) — lethal beam that turns into a 540 px/s dash-refilling grind rail while frozen
//   - KINETIC_MEM (J) — records velocity vector (timer pauses while frozen!) and replays it on the next node
// Mixed seamlessly with established campaign blocks (DREAM %, BEAT (), SWITCH Z/X/Y, CRACK C, BOUNCE B, crystals).
// Every room is proven beatable by the room solver (see roomSolver.ts and cryoAbyss.test.ts).

import type { ChainedRoom, StoryBeatDef, StoryDef } from './asciiRooms';

export const CH8_ROOMS: ChainedRoom[] = [
  // 01 — Discovery: Pick up Cryo-Freeze [E], freeze the low skating trench, catapult off K over a tall monolith.
  {
    id: 'pw_j1_degel',
    name: 'LE CRYO-ABYSSE — Le Dégel',
    hint: 'Prends le module Cryo [E] : un seul gel solidifie l’eau ET déclenche le piston.',
    entry: 11,
    exit: 11,
    abilities: { 1: 'freeze' },
    reaches: [{ c: 17, r: 13, reach: 4 }],
    map: [
      '################################', // 0
      '################################', // 1
      '#..............................#', // 2
      '#..............................#', // 3
      '#..............................#', // 4
      '#.....................o........#', // 5
      '#....................---.......#', // 6
      '#....................###.......#', // 7
      '#....................###.......#', // 8
      '#.....#########......###.......#', // 9
      '#.....#########......###.......#', // 10
      '......#########......###........', // 11
      '...1.................###........', // 12
      '.................K...###........', // 13
      '#####~~~~~~~~~~######PPPP#######', // 14
      '################################', // 15
    ],
  },
  // 02 — Vertical Cryo Pistons (reach 3 & 4) + non-slip Mag-Grip (S) perch for cooldown reset.
  {
    id: 'pw_j2_catapulte',
    name: 'LE CRYO-ABYSSE — Double Catapulte',
    hint: 'Le perchoir magnétique (S) ne glisse pas : attends la fonte puis relance le second piston.',
    entry: 11,
    exit: 5,
    reaches: [{ c: 17, r: 12, reach: 4 }],
    map: [
      '##################################', // 0
      '##################################', // 1
      '#.............O..................#', // 2
      '#...........###..................#', // 3
      '#...........vvv..................#', // 4
      '#......................###........', // 5  <- exit open
      '#......................vvv........', // 6
      '#.......^^^.......................', // 7
      '#.......###....SSS........########', // 8
      '#..............#.#........########', // 9
      '#.........................########', // 10
      '..........................########', // 11  <- entry
      '.....K...........K........########', // 12
      '.....#...........#........########', // 13
      '####PPPPP###PPPPPPPPPPPPP#########', // 14
      '##################################', // 15
    ],
  },
  // 03 — Horizontal Pistons (} right cannon / bridge) + Crack wall + Dash Crystal over plasma gaps.
  {
    id: 'pw_j3_pont_canons',
    name: 'LE CRYO-ABYSSE — Ponts et Canons',
    hint: 'Un piston horizontal (}) fait pont de glace — ou te propulse droit dans la faille.',
    entry: 5,
    exit: 11,
    reaches: [
      { c: 5, r: 7, reach: 4 },
      { c: 18, r: 13, reach: 4 },
    ],
    map: [
      '####################################', // 0
      '####################################', // 1
      '#..................................#', // 2
      '#................###...............#', // 3
      '#................vvv...............#', // 4
      '...................................#', // 5  <- entry
      '....................o..............#', // 6
      '.....}.............................#', // 7
      '######.............................#', // 8
      '#.............C....................#', // 9
      '#.............C...*................#', // 10
      '#.............#.....................', // 11  <- exit
      '#.............#.....................', // 12
      '#.............#...}.................', // 13
      '######PPPPPP#####PPPPP######PPPPP###', // 14
      '####################################', // 15
    ],
  },
  // 04 — Glass (G) fragile bridge + Frozen Water (~) + Cryo Piston (K) + MANDATORY Laser Rail (=) over monolith!
  {
    id: 'pw_j4_verre_givre',
    name: 'LE CRYO-ABYSSE — Verre et Givre',
    hint: 'Gèle l’eau, propulse-toi avec le piston et surfe le rail laser (=) au-dessus du mur.',
    entry: 11,
    exit: 11,
    reaches: [{ c: 16, r: 12, reach: 4 }],
    map: [
      '##################################', // 0
      '##################################', // 1
      '#................................#', // 2
      '#....................o...........#', // 3
      '#................................#', // 4
      '#..................=======.......#', // 5
      '#....................###.........#', // 6
      '#....................###.........#', // 7
      '#....................###.........#', // 8
      '#....................###.........#', // 9
      '#....................###.........#', // 10
      '.....................###..........', // 11  <- entry & exit
      '................K....###..GGGG....', // 12
      '.....GGGG.......#....###..........', // 13
      '###PP####PP~~~~###PPPPPPPPPP######', // 14
      '##################################', // 15
    ],
  },
  // 05 — Downward ceiling stalactites (!) creating a crisp wall-jump chimney with Sticky (S) + Bounce (B).
  {
    id: 'pw_j5_stalactites',
    name: 'LE CRYO-ABYSSE — Stalactites',
    hint: 'Les pistons au plafond (!) déploient une cheminée de glace pour grimper jusqu’à la sortie haute.',
    entry: 11,
    exit: 4,
    reaches: [
      { c: 12, r: 3, reach: 4 },
      { c: 16, r: 2, reach: 4 },
    ],
    map: [
      '################################', // 0
      '################################', // 1
      '#...............#..............#', // 2
      '#...........#...!..o...........#', // 3
      '#...........!......---..........', // 4  <- exit
      '#...............................', // 5
      '#.......S.......................', // 6
      '#.......S............---########', // 7
      '#.......S...............########', // 8
      '#.......S....---........########', // 9
      '#.......S...............########', // 10
      '.................B......########', // 11  <- entry
      '.................#......########', // 12
      '........K........#......########', // 13
      '######PP#PPPPPPPPPPPPPP#########', // 14
      '################################', // 15
    ],
  },
  // 06 — Kinetic Memory (J) + Cryo-Freeze (timer pause synergy!) + Glass + Water.
  {
    id: 'pw_j6_memoire',
    name: 'LE CRYO-ABYSSE — Mémoire Cinétique',
    hint: 'Le gel fige la mémoire cinétique (J) : enregistre ton élan au premier nœud, rejoue-le au second.',
    entry: 4,
    exit: 11,
    reaches: [{ c: 7, r: 7, reach: 4 }],
    map: [
      '####################################', // 0
      '####################################', // 1
      '#..................................#', // 2
      '#..................................#', // 3
      '...................................#', // 4  <- entry
      '....................o..............#', // 5
      '............J......................#', // 6
      '#######}..---......................#', // 7
      '########...........................#', // 8
      '#..................................#', // 9
      '#....................J.............#', // 10
      '#...................................', // 11  <- exit
      '#...........GGGG....................', // 12
      '#...................###.............', // 13
      '#####PPPPPPPPPPP~~~~###PPP##########', // 14
      '####################################', // 15
    ],
  },
  // 07 — Calm bioluminescent breather with optional Story Terminal & Mega-Shard.
  {
    id: 'pw_j7_respiration',
    name: 'LE CRYO-ABYSSE — Fosse Tranquille',
    hint: 'Respire. Un piston discret mène au méga-éclat.',
    entry: 11,
    exit: 11,
    reaches: [{ c: 14, r: 13, reach: 4 }],
    map: [
      '############################', // 0
      '############################', // 1
      '#..........................#', // 2
      '#..............O...........#', // 3
      '#..........................#', // 4
      '#............-----.........#', // 5
      '#..........................#', // 6
      '#..........................#', // 7
      '#..........................#', // 8
      '#..........................#', // 9
      '#..........................#', // 10
      '............................', // 11  <- entry & exit
      '............................', // 12
      '..............K.............', // 13
      '########~~##########~~######', // 14
      '############################', // 15
    ],
  },
  // 08 — Cryo Syncopation: Water + Piston (clear upward shot!) + Beat blocks + Switch Selector + Dream exit.
  {
    id: 'pw_j8_synchro',
    name: 'LE CRYO-ABYSSE — Cryo-Tempo',
    hint: 'Active le sélecteur (Z) puis traverse le rêve (%) et les blocs de tempo pendant le gel.',
    entry: 11,
    exit: 11,
    reaches: [{ c: 12, r: 13, reach: 2 }],
    map: [
      '######################################', // 0
      '######################################', // 1
      '#....................................#', // 2
      '#....................................#', // 3
      '#...........................o........#', // 4
      '#................*...................#', // 5
      '#................Z...................#', // 6
      '#.........................####.......#', // 7
      '#.........................#..#.......#', // 8
      '#..............-----......#Y.#.......#', // 9
      '#......(((................####.......#', // 10
      '.....................%%%%%..X.........', // 11  <- entry & exit
      '.....................%%%%%..X.........', // 12
      '............K........%%%%%..X.........', // 13
      '#####~~~~~~~#~~~~~~##%%%%%PP##########', // 14
      '######################################', // 15
    ],
  },
  // 09 — Inverted Trench: Guided Gravity Flip + Dream + Sticky ceiling + Piston + Laser Rail + Glass.
  {
    id: 'pw_j9_inversion',
    name: 'LE CRYO-ABYSSE — Abysse Inversé',
    hint: 'Inverse sur le cristal (&), traverse le rêve au plafond (S) puis retombe sur le verre (G).',
    entry: 11,
    exit: 5,
    reaches: [{ c: 22, r: 13, reach: 4 }],
    map: [
      '######################################', // 0
      '######################################', // 1
      '#............SSSSS...................#', // 2
      '#....................................#', // 3
      '#....................................#', // 4
      '#..........................======.....', // 5  <- exit
      '#.....................................', // 6
      '#........%%%%%.......................#', // 7
      '#........%%%%%.......&..........######', // 8
      '#........%%%%%..................######', // 9
      '#........................o......######', // 10
      '.....&..........................######', // 11  <- entry
      '..................GGGG..........######', // 12
      '......................K.........######', // 13
      '########PPPPPPPPPP####PPPPPPPPPP######', // 14
      '######################################', // 15
    ],
  },
  // 10 — Grand Finale Exam & Sovereign Cryo Sanctum (Exit Portal E!).
  {
    id: 'pw_j10_trone',
    name: 'LE CRYO-ABYSSE — Le Sanctuaire Cryo',
    hint: 'Dernière épreuve : verre, piston, mémoire cinétique, rail laser et rêve jusqu’au portail.',
    entry: 5,
    exit: 11,
    reaches: [
      { c: 12, r: 13, reach: 4 },
      { c: 22, r: 13, reach: 4 },
    ],
    map: [
      '##########################################', // 0
      '##########################################', // 1
      '#..............................O.........#', // 2
      '#........................................#', // 3
      '#.............................%%%........#', // 4
      '...x..........................%%%........#', // 5  <- entry
      '####..........................%%%........#', // 6
      '#....GGGG....J...........................#', // 7
      '#................======...%%%............#', // 8
      '#.........................%%%............#', // 9
      '#......................###%%%....SSS.....#', // 10
      '#......................###%%%............#', // 11
      '#........................................#', // 12
      '#...........K.........K.........J...E....#', // 13
      '######~~~~~PPPPP~~PP######PPPPP###########', // 14
      '##########################################', // 15
    ],
  },
];

export const CH8_LABEL = { fr: 'LE CRYO-ABYSSE', en: 'THE CRYO-ABYSS' };

export const CH8_LABELS_EN: Record<string, { name: string; hint?: string }> = {
  pw_j1_degel: {
    name: 'The Thaw',
    hint: 'Pick up the Cryo module [E]: one freeze hardens water AND fires the piston.',
  },
  pw_j2_catapulte: {
    name: 'Twin Catapult',
    hint: 'The mag-grip perch (S) never slips: wait for the thaw, then fire the second piston.',
  },
  pw_j3_pont_canons: {
    name: 'Bridges & Cannons',
    hint: 'A horizontal piston (}) builds an ice bridge — or blasts you straight into the gap.',
  },
  pw_j4_verre_givre: {
    name: 'Glass & Frost',
    hint: 'Freeze the water, launch off the piston, and grind the laser rail (=) over the wall.',
  },
  pw_j5_stalactites: {
    name: 'Stalactites',
    hint: 'Ceiling pistons (!) extend a crystal chimney to climb up to the high exit.',
  },
  pw_j6_memoire: {
    name: 'Kinetic Memory',
    hint: 'Freeze holds kinetic memory (J): record your launch on the first node, replay it on the second.',
  },
  pw_j7_respiration: {
    name: 'Quiet Trench',
    hint: 'Breathe. A hidden piston rises to the mega-shard.',
  },
  pw_j8_synchro: {
    name: 'Cryo Syncopation',
    hint: 'Strike the ceiling selector (Z), then thread the dream (%) and beat blocks while frozen.',
  },
  pw_j9_inversion: {
    name: 'Inverted Trench',
    hint: 'Flip at the crystal (&), cross the dream to the ceiling (S), then drop cleanly onto the glass (G).',
  },
  pw_j10_trone: {
    name: 'The Cryo Sanctum',
    hint: 'Final trial: glass, pistons, kinetic memory, laser rail, and dream all the way to the portal.',
  },
};

export const CH8_STORY: StoryDef[] = [
  {
    id: 'st_c8_cryo_entry',
    title: ['Le Cryo-Abysse', 'The Cryo-Abyss'],
    roomId: 'pw_j1_degel',
    col: 2,
    row: 13,
    beats: [
      {
        card: ['CHAPITRE 8', 'CHAPTER 8'],
        title: ['LE CRYO-ABYSSE', 'THE CRYO-ABYSS'],
        sub: ['Fosse cryogénique — modules scellés', 'Cryogenic trench — sealed coolant decks'],
        zone: 7,
      },
      {
        say: 'ai',
        text: [
          'Le Cœur n’était que la serrure. Les bassins de refroidissement dorment juste en dessous.',
          'The Heart was only the lock. The coolant basins sleep just beneath it.',
        ],
      },
      {
        say: 'nova',
        text: [
          'Un module Cryo encore actif… Si je gèle cette fosse, les pistons vont réveiller tout le niveau.',
          'An active Cryo module… If I freeze this trench, the pistons will wake the whole deck.',
        ],
      },
    ] satisfies StoryBeatDef[],
  },
  {
    id: 'st_c8_trench_log',
    title: ['Journal de la fosse', 'Trench Log'],
    roomId: 'pw_j7_respiration',
    col: 6,
    row: 13,
    prop: 'terminal',
    optional: true,
    beats: [
      {
        say: 'echo',
        name: ['JOURNAL — ING. VARAN', 'LOG — ENG. VARAN'],
        text: [
          'On a construit les pistons cryo pour tenir la faille en cas de surchauffe. Personne n’avait prévu qu’on doive les escalader.',
          'We built the cryo pistons to brace the trench during a meltdown. Nobody expected anyone to climb them.',
        ],
      },
      {
        say: 'perigee',
        text: [
          'L’eau se souvient du froid. Le verre, lui, ne pardonne rien.',
          'Water remembers the cold. Glass forgives nothing.',
        ],
      },
    ] satisfies StoryBeatDef[],
  },
];
