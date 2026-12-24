// 30th performance: BELOW STAGE. Trapdoors, springs, the machinery that keeps time.

import { beasts, draw } from '../draw';
import type { CampaignChapter } from '../campaign';
import { GOALS, STORY } from '../story';

export const CHAPTER_2: CampaignChapter = {
  number: 30,
  title: ['LES DESSOUS', 'BELOW STAGE'],
  sub: GOALS[1],
  zone: 1,
  rooms: [
    {
      id: 'pw_d50_trappes',
      name: ['Les trappes', 'The Trapdoors'],
      hint: ['Un plancher qui n’est là que d’un côté, c’est une trappe.', 'A floor that is only there on one side is a trapdoor.'],
      map: draw(`30x30 .0,3,2,5 .3,3,26,26 ■3,6,26,6 □3,11,26,11 △10,10,17,10 ■3,16,26,16 ▲3,15,7,15 ▲19,15,26,15 □3,21,26,21 △3,20,14,20 ▲3,26,12,26 .27,24,29,26 o5,19`),
    },
    { old: 'pw_d1_battement', name: ['Le métronome', 'The Metronome'], hint: ['Ces blocs vont et viennent en mesure. Écoute le tic.', 'These blocks come and go in time. Listen for the tick.'] },
    { old: 'pw_d4_mur', name: ['Portes à temps', 'Doors in Time'], hint: ['Passe chaque porte quand elle est creuse.', 'Go through each door while it is hollow.'] },
    {
      id: 'pw_d51_double_fond',
      name: ['Double fond', 'False Bottom'],
      hint: ['Le ressort te lance dans le plafond. Le plafond a un autre côté.', 'The spring throws you at the ceiling. The ceiling has another side.'],
      map: draw(`44x18 .0,11,14,13 .1,2,42,13 #15,6,17,17 ■10,9,14,9 B12,14,13,14 #29,6,31,17 □24,9,28,9 B26,14,27,14 .32,14,41,16 ^32,16,41,16 ■34,11,35,11 □38,11,39,11 .43,11,43,13 O26,6`),
      extra: beasts('mite7,7'),
    },
    { old: 'pw_d7_ressort', name: ['Le ressort', 'The Spring'], hint: ['Le ressort te lance sans prendre ta ruée. Garde-la pour le haut.', 'The spring throws you without spending your dash. Keep it for the top.'] },
    { old: 'pw_d9_puits', name: ['Le puits à ressorts', 'The Spring Shaft'] },
    {
      id: 'pw_d54_mites',
      name: ['Les mites', 'The Moths'],
      hint: ['Elles viennent à la lumière. Une ruée les brûle, et ta ruée revient.', 'They come to the light. A dash burns them, and your dash comes back.'],
      map: draw(`48x16 .0,8,47,11 .1,2,46,11 .12,12,18,14 ^12,14,18,14 .28,12,35,14 ^28,14,35,14 △22,11,23,11`),
      extra: beasts('mite16,9 sac25,4x mite32,9b'),
    },
    {
      id: 'pw_d52_quatre_temps',
      name: ['Quatre temps', 'Four Beats'],
      hint: ['Un pas en mesure, un pas derrière.', 'One step in time, one step behind.'],
      map: draw(`48x16 .0,8,47,10 .1,2,46,10 .9,11,39,14 ^9,14,39,14 (11,11,13,11 □17,11,18,11 )22,11,24,11 ■28,10,29,10 (33,11,35,11 □37,10,38,10`),
    },
    { old: 'pw_d14_fleche', name: ['La flèche', 'The Arrow'], hint: ['Les flèches te projettent et te rendent ta ruée.', 'Arrows throw you and give your dash back.'] },
    { old: 'pw_d16_fleches_rythme', name: ['Flèches et mesure', 'Arrows in Time'] },
    {
      id: 'pw_d56_lapin',
      name: ['Le lapin du chapeau', 'The Rabbit from the Hat'],
      hint: ['Il saute là où tu es. Fais-le retomber dans son chapeau.', 'He hops to where you are. Have him land in his hat.'],
      extra: [{ kind: 'duel', col: 0, row: 0, rotation: 0, duel: 'lapin', marks: [[16, 13, 2], [8, 13, 2], [25, 13, 1], [16, 13, 0]] }],
      map: draw(`33x16 .0,11,32,13 .1,1,31,13 -5,10,8,10 -24,10,27,10`),
    },
    {
      id: 'pw_d53_monte_plats',
      name: ['Le monte-plats', 'The Dumbwaiter'],
      hint: ['Rebondis, tourne, pose-toi sur ce que tu viens de traverser.', 'Bounce, turn, and land on what you just went through.'],
      map: draw(`40x20 .0,13,12,15 .4,2,12,15 ■4,11,12,11 B7,16,8,16 B10,10,11,10 □4,7,12,7 .13,3,39,6 ▲17,6,20,6 △21,6,24,6 ▲25,6,28,6 △29,6,32,6`),
    },
    {
      id: 'pw_d55_maison',
      name: ['La maison coupée en deux', 'The House Cut in Half'],
      hint: ['Monte sur le plateau, et reste dessus. Chaque plancher n’est là que d’un côté.', 'Step on the tray, and stay on it. Each floor is only there on one side.'],
      map: draw(`26x55 .0,48,8,50 .1,3,24,50 .9,51,17,53 ^9,53,17,53 #1,44,8,44 #18,44,24,44 ■9,44,17,44 ▼9,45,17,45 #1,37,8,37 #18,37,24,37 □9,37,17,37 ▽9,38,17,38 #1,30,8,30 #18,30,24,30 ■9,30,12,30 ▼9,31,12,31 □13,30,17,30 ▽13,31,17,31 #1,23,8,23 #18,23,24,23 □9,23,12,23 ▽9,24,12,24 ■13,23,17,23 ▼13,24,17,24 #1,16,8,16 #18,16,24,16 ■9,16,17,16 ▼9,17,17,17 □9,11,17,11 ▽9,12,17,12 #1,9,8,9 #18,9,25,54 .18,10,24,15 .18,17,24,22 .18,24,24,29 .18,31,24,36 .18,38,24,43 .18,45,24,50 .25,6,25,8 o7,26`),
      extra: [{ kind: 'zip_track', col: 13, row: 51, rotation: 3, moveDist: 42, moveSpeed: 3.5 }],
    },
    { old: 'pw_d18_fleches_ressorts', name: ['Tout ce qui pousse', 'Everything That Pushes'] },
    { old: 'pw_d20_machine', name: ['La machinerie', 'The Machinery'], hint: ['Personne ne sait à quoi sert le dernier levier.', 'Nobody knows what the last lever is for.'] },
  ],
  story: STORY[1],
};
