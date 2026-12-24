// 29th performance: THE STAGE. Running, walls, the dash; then the other side of the set.

import { beasts, draw } from '../draw';
import type { CampaignChapter } from '../campaign';
import { GOALS, STORY } from '../story';

export const CHAPTER_1: CampaignChapter = {
  number: 29,
  title: ['LA SCÈNE', 'THE STAGE'],
  sub: GOALS[0],
  zone: 0,
  rooms: [
    {
      id: 'pw_c50_rideau',
      name: ['Lever de rideau', 'Curtain Up'],
      hint: ['Avance. Saute par-dessus ce qui pique.', 'Walk on. Jump over whatever is sharp.'],
      map: draw(`42x16 .1,2,41,12 @4,12 #13,12,16,12 #17,11,19,12 .23,13,25,14 ^23,14,25,14 #30,12,33,12 #34,11,41,12 .30,13,29,13 o24,10`.replace(' .30,13,29,13', '')),
    },
    {
      id: 'pw_c51_jardin',
      name: ['Côté jardin', 'Stage Right'],
      hint: ['Saute contre un mur pour monter.', 'Jump off a wall to climb it.'],
      map: draw(`44x16 .0,8,8,10 .1,2,42,10 #9,1,9,7 #12,6,14,10 .15,6,30,14 ^15,14,30,14 #18,6,20,14 #25,7,26,14 #31,6,43,14 .43,3,43,5 .0,5,0,7 #0,2,0,7`),
    },
    {
      id: 'pw_c52_cour',
      name: ['Côté cour', 'Stage Left'],
      hint: ['Maj : la ruée. Elle se dirige, même vers le haut.', 'Shift: the dash. Aim it, even upwards.'],
      map: draw(`46x16 .0,7,44,9 .1,2,44,9 .10,10,15,14 ^10,14,15,14 .24,10,30,14 ^24,14,30,14 #37,6,45,15 .45,3,45,5 o27,6`),
    },
    {
      id: 'pw_c53_trou',
      name: ['Le trou du souffleur', 'The Prompter’s Box'],
      hint: ['Les planches tremblent, puis tombent. Ne traîne pas.', 'The planks shake, then drop. Do not linger.'],
      map: draw(`46x16 .0,8,44,10 .1,2,44,10 .14,11,33,14 ^14,14,33,14 F16,11,18,11 F21,10,23,10 F26,9,28,9 F31,10,32,10 .45,8,45,10`),
    },
    {
      id: 'pw_c54_porte',
      name: ['La porte du fond', 'The Back Door'],
      hint: ['F : passer derrière le décor, et revenir.', 'F: go behind the set, and back.'],
      abilities: { 1: 'envers' },
      map: draw(`40x16 .0,9,38,11 .1,3,38,11 111,11 ■17,3,18,11 □25,3,26,11 .39,9,39,11 ■31,8,33,8`),
    },
    {
      id: 'pw_c55_cote',
      name: ['Devant, derrière', 'Front and Back'],
      hint: ['Les pointillés montrent ce qui t’attend de l’autre côté.', 'The dotted lines show what waits on the other side.'],
      map: draw(`46x16 .0,8,44,10 .1,2,44,10 .9,11,36,14 ^9,14,36,14 ■11,10,14,10 □18,10,21,10 ■25,9,28,9 □32,9,34,9 #37,8,45,15 .45,5,45,7 o23,6`),
    },
    {
      id: 'pw_c56_vol',
      name: ['En plein saut', 'Mid-Air'],
      hint: ['Tourne pendant le saut : le sol arrive avant toi.', 'Turn while you jump: the floor gets there before you.'],
      map: draw(`48x16 .0,9,46,11 .1,2,46,11 .8,12,40,14 ^8,14,40,14 ■10,11,12,11 □17,10,18,10 ■23,9,24,9 □29,9,30,9 ■35,10,36,10 .47,9,47,11`),
    },
    {
      id: 'pw_c65_tempete',
      name: ['La tempête', 'The Storm'],
      hint: ['Monte dans la barque, et reste dedans. Tourne quand quelque chose arrive.', 'Get in the boat, and stay in it. Turn when something comes.'],
      map: draw(`70x17 .0,9,69,11 .1,2,68,11 .7,12,60,15 ^7,15,60,15 ■17,8,17,11 □23,8,23,11 #29,11,29,11 ▲35,11,37,11 △41,11,43,11 ■48,8,48,11 □50,8,50,11 #55,11,55,11`),
      extra: [{ kind: 'zip_track', col: 8, row: 12, rotation: 0, moveDist: 50, moveSpeed: 4.6 }],
    },
    {
      id: 'pw_c57_peigne',
      name: ['Le peigne', 'The Comb'],
      hint: ['Ne t’arrête pas de courir. Tourne à chaque rangée.', 'Never stop running. Turn at every row.'],
      map: draw(`60x16 .0,9,59,11 .1,8,58,11 ▲9,11,15,11 △16,11,22,11 ▲23,11,29,11 △30,11,36,11 .37,6,41,11 ▲42,11,47,11 △48,11,53,11 ▽42,8,47,8 ▼48,8,53,8 ▽9,8,15,8 ▼16,8,22,8 ▽23,8,29,8 ▼30,8,36,8`),
    },
    {
      id: 'pw_c64_sacs',
      name: ['Les contrepoids', 'The Counterweights'],
      hint: ['Ne reste pas dessous.', 'Do not stand underneath.'],
      map: draw(`48x15 .0,8,47,10 .1,2,46,10 .13,11,16,13 ^13,13,16,13 .27,11,30,13 ^27,13,30,13`),
      extra: beasts('sac8,4 sac19,4 sac22,4b sac25,4 sac33,4x sac36,4b sac39,4x'),
    },
    {
      id: 'pw_c58_echelle',
      name: ['Derrière l’échelle', 'Behind the Ladder'],
      hint: ['Monte entre les deux côtés.', 'Climb between the two sides.'],
      map: draw(`34x28 .0,23,24,25 .1,2,32,25 #1,2,9,20 #25,9,32,27 #20,2,24,3 ■11,22,13,22 □16,20,18,20 ■21,18,23,18 □16,16,18,16 ■11,14,13,14 □16,12,18,12 ■20,10,22,10 .33,6,33,8 .0,20,0,22 #0,20,0,22 o11,9 O16,8`),
    },
    {
      id: 'pw_c59_battantes',
      name: ['Portes battantes', 'Swing Doors'],
      hint: ['Une porte se ferme quand l’autre s’ouvre.', 'One door shuts when the other opens.'],
      map: draw(`54x16 .0,9,52,11 .1,7,52,11 ■11,7,12,11 □16,7,17,11 ■21,7,22,11 .25,12,30,14 ^25,14,30,14 □28,7,28,14 ■33,7,34,11 .37,12,43,14 ^37,14,43,14 □37,7,37,10 ■43,7,43,10 .53,9,53,11`),
    },
    {
      id: 'pw_c60_facade',
      name: ['La façade', 'The Façade'],
      hint: ['En bas, les murs sont derrière. En haut, la sortie est devant.', 'Down low, the walls are behind. Up high, the way out is in front.'],
      map: draw(`46x20 .0,14,44,16 .1,2,44,16 ■8,8,10,13 #15,12,45,19 .18,12,27,14 □18,7,19,11 ■18,2,19,6 #24,5,30,7 #28,8,30,19 □24,8,25,14 □24,2,25,4 #31,8,45,19 .45,5,45,7 o9,6`),
    },
    {
      id: 'pw_c61_magasin',
      name: ['Le magasin', 'The Store'],
      hint: ['', ''],
      map: draw(`48x16 .0,8,47,10 .1,2,46,10 .22,11,25,13 #22,13,25,15 -22,11,25,11`),
    },
    {
      id: 'pw_c62_noir',
      name: ['Tout s’éteint', 'Lights Out'],
      hint: ['Cours. Ne te retourne pas.', 'Run. Do not look back.'],
      extra: [{ kind: 'chase', col: 7, row: 9, rotation: 0, moveSpeed: 3.9 }],
      map: draw(`76x16 .0,8,75,10 .1,3,74,10 .8,11,68,14 ^8,14,68,14 F9,11,13,11 ■16,11,18,11 F21,10,23,10 □26,10,28,10 F31,10,34,10 ■37,3,37,8 F37,10,39,10 □42,9,44,9 ■47,10,49,10 F52,10,54,10 □54,3,54,8 F57,9,59,9 ■62,10,64,10 □66,10,68,10`),
    },
    {
      id: 'pw_c63_salut',
      name: ['Le salut', 'The Bow'],
      hint: ['Dernier tableau. Tout ce que tu sais, dans l’ordre que tu veux.', 'Last scene. Everything you know, in any order you like.'],
      map: draw(`60x18 .0,11,58,13 .1,2,58,13 .9,14,49,16 ^9,16,49,16 ■11,13,13,13 □17,12,19,12 ■23,11,24,11 □28,10,29,10 ■33,8,35,8 ▲35,7,35,7 □39,10,40,10 ■44,12,46,12 .59,11,59,13 o31,4`),
    },
  ],
  story: STORY[0],
};
