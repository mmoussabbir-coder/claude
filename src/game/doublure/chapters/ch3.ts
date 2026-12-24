// 31st performance: THE FLIES. Sandbags pull her up; the ceiling becomes a floor.

import { beasts, draw } from '../draw';
import type { CampaignChapter } from '../campaign';
import { GOALS, STORY } from '../story';

export const CHAPTER_3: CampaignChapter = {
  number: 31,
  title: ['LES CINTRES', 'THE FLIES'],
  sub: GOALS[2],
  zone: 3,
  rooms: [
    {
      id: 'pw_e50_contrepoids',
      name: ['Le contrepoids', 'The Counterweight'],
      hint: ['Attrape le contrepoids : il descend, tu montes.', 'Grab the counterweight: it goes down, you go up.'],
      map: draw(`42x16 .0,8,41,10 .1,3,40,10 &10,8 .13,11,27,14 ^13,14,27,14 #1,1,40,2 &30,5`),
    },
    { old: 'pw_c12_cheminee', name: ['La cheminée', 'The Chimney'] },
    {
      id: 'pw_e51_plafond',
      name: ['Tête en bas', 'Head Down'],
      hint: ['Au plafond aussi, le décor a deux côtés.', 'The set has two sides on the ceiling too.'],
      map: draw(`52x16 .0,9,51,11 .1,2,50,11 &7,8 .10,12,41,14 ^10,14,41,14 v12,2,40,2 ■11,2,15,2 #16,2,18,2 □19,2,23,2 ■24,2,28,2 #29,2,31,2 □32,2,36,2 ■37,2,41,2 &44,4`),
    },
    { old: 'pw_c14_escalier', name: ['L’escalier de service', 'The Back Stairs'] },
    {
      id: 'pw_e52_passerelles',
      name: ['Les passerelles', 'The Catwalks'],
      hint: ['Monte, tourne, monte encore. Tes propres pieds ferment la route.', 'Up, turn, up again. Your own feet close the way.'],
      map: draw(`32x30 .0,22,30,24 .1,2,30,24 ■4,23,9,23 □12,21,17,21 ■20,19,25,19 □12,17,17,17 ■4,15,9,15 □4,13,8,13 ■10,11,13,11 □15,9,19,9 ■21,7,25,7 #27,7,31,29 .27,3,31,6 △12,20,13,20 ▲24,18,25,18 #28,22,31,29 o6,10 O16,5`),
      extra: beasts('mite22,12b mite22,24'),
    },
    { old: 'pw_d21_spirale', name: ['La spirale', 'The Spiral'] },
    {
      id: 'pw_e53_deux_sacs',
      name: ['Deux sacs de sable', 'Two Sandbags'],
      hint: ['Un sac pour monter, un sac pour descendre. Vise.', 'One bag to go up, one bag to come down. Aim.'],
      map: draw(`50x18 .0,11,49,13 .1,3,48,13 .9,14,40,16 ^9,16,40,16 &7,10 v9,3,40,3 #9,3,14,3 &17,5 #20,13,24,16 &23,10 #26,3,31,3 &34,5 #37,13,40,16`),
    },
    { old: 'pw_d5_horloge', name: ['L’horloge du foyer', 'The Lobby Clock'], hint: ['Elle s’est arrêtée à onze heures dix.', 'It stopped at ten past eleven.'] },
    {
      id: 'pw_e57_ballon',
      name: ['Le tour du ciel', 'Around the Sky'],
      hint: ['Monte dans la nacelle. Route bouchée ? Tombe au plafond, cours, et retombe dedans.', 'Get in the basket. Way blocked? Fall to the ceiling, run, and drop back in.'],
      map: draw(`74x19 .0,11,73,13 .1,2,72,13 .7,14,64,17 ^7,17,64,17 #17,13,17,13 &24,11 #21,2,39,4 #28,7,31,13 &36,5 &42,11 #40,2,44,4 ■45,3,48,4 □49,3,52,4 v45,2,52,2 #53,2,60,4 #46,8,50,13 &57,5 o18,9 o47,6`),
      extra: [{ kind: 'zip_track', col: 8, row: 14, rotation: 0, moveDist: 54, moveSpeed: 4.6, craft: 'balloon' }],
    },
    {
      id: 'pw_e54_perches',
      name: ['Les perches', 'The Battens'],
      hint: ['Elles montent et descendent. Le plancher aussi, à sa façon.', 'They go up and down. So does the floor, in its own way.'],
      map: draw(`50x18 .0,10,49,12 .1,2,48,12 .9,13,40,16 ^9,16,40,16 V12,12 □17,11,18,11 V23,11 ■28,10,29,10 V34,11 □38,12,39,12`),
    },
    { old: 'pw_e7b_chute', name: ['Chute libre', 'Free Fall'], hint: ['En tombant, on peut encore choisir où.', 'While falling, one can still choose where.'] },
    {
      id: 'pw_e55_corde',
      name: ['Le mot qu’on ne dit pas', 'The Word Nobody Says'],
      map: draw(`44x18 .0,11,43,13 .1,2,42,13`),
    },
    {
      id: 'pw_e56_vertige',
      name: ['Vertige', 'Vertigo'],
      hint: ['Ne t’arrête pas au milieu.', 'Do not stop in the middle.'],
      map: draw(`64x18 .0,11,63,13 .1,2,62,13 .9,14,54,16 ^9,16,54,16 ■11,13,12,13 □16,12,17,12 &19,9 v18,2,54,2 #18,2,23,2 ■24,2,28,2 □29,2,33,2 #34,2,37,2 &38,5 #37,12,41,16 □45,11,46,11 ■50,12,51,12`),
    },
  ],
  story: STORY[2],
};
