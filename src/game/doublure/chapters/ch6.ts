// 34th performance: THE HOARDINGS. Posters pasted over posters: with a dash, she goes through the paper.

import { beasts, draw } from '../draw';
import type { CampaignChapter } from '../campaign';
import { GOALS, STORY } from '../story';

export const CHAPTER_6: CampaignChapter = {
  number: 34,
  title: ['LES PALISSADES', 'THE HOARDINGS'],
  sub: GOALS[5],
  zone: 2,
  rooms: [
    { old: 'pw_h1_lisiere', name: ['Première couche', 'First Layer'], hint: ['Une épaisseur de papier : fonce dedans, il te laisse passer.', 'A thickness of paper: dash into it and it lets you through.'] },
    { old: 'pw_h2_relance', name: ['Deuxième couche', 'Second Layer'], hint: ['En sortant du papier, ta ruée est revenue. Sers-t’en tout de suite.', 'When you come out of the paper your dash is back. Use it at once.'] },
    { old: 'pw_h3_diagonale', name: ['En travers', 'Crosswise'], hint: ['Le papier garde ta direction, même en diagonale.', 'The paper keeps your direction, even on a slant.'] },
    {
      id: 'pw_h50_affiches',
      name: ['Affiche contre affiche', 'Poster Against Poster'],
      hint: ['Sors du papier du bon côté.', 'Come out of the paper on the right side.'],
      map: draw(`54x18 .0,10,53,12 .1,2,52,12 .9,13,46,16 ^9,16,46,16 %12,6,18,12 □22,12,24,12 %28,5,34,11 ■38,11,40,11`),
    },
    { old: 'pw_h14_plongee', name: ['La plongée', 'The Dive'], hint: ['On traverse aussi vers le bas.', 'You can go through downwards too.'] },
    { old: 'pw_h5_fleches', name: ['Suivez la flèche', 'Follow the Arrow'], hint: ['La flèche te lance et te rend ta ruée : garde-la pour le papier.', 'The arrow throws you and gives your dash back: keep it for the paper.'] },
    {
      id: 'pw_h51_decollage',
      name: ['Décollage', 'Peeling Off'],
      hint: ['Vers le haut, à travers tout ce qui a été collé.', 'Upwards, through everything that was ever pasted.'],
      map: draw(`30x30 .0,25,29,27 .1,2,28,27 #0,2,0,24 %5,18,11,22 ■14,17,18,17 %13,8,19,12 □8,7,11,7 #22,6,29,29 .22,3,29,5 ▲14,16,15,16 O5,4`),
    },
    {
      id: 'pw_h54_decoupage',
      name: ['Découpage', 'Cutting Out'],
      hint: ['Passe derrière eux : ils foncent de ton côté.', 'Get behind them: they run to your side.'],
      map: draw(`60x18 .0,6,59,8 .1,2,58,12 #0,9,5,17 .12,13,17,15 ^12,15,17,15 #24,9,27,17 .37,13,40,15 ^37,15,40,15 #54,9,59,17`),
      extra: beasts('ciseaux9,12 ciseaux47,12 mite35,7b'),
    },
    { old: 'pw_h6_chapelet', name: ['Le collier de papier', 'The Paper Chain'], hint: ['Papier, ruée, papier. Ne touche jamais le fond.', 'Paper, dash, paper. Never touch the bottom.'] },
    { old: 'pw_h15_archipel', name: ['L’archipel', 'The Archipelago'] },
    { old: 'pw_h8_tempo', name: ['Papier compté', 'Measured Paper'], hint: ['Le mur au bout bat la mesure. Pars pour arriver quand il est creux.', 'The wall at the end beats time. Leave so as to arrive when it is hollow.'] },
    {
      id: 'pw_h52_lacere',
      name: ['Lacéré', 'Torn Off'],
      hint: ['Ne contourne pas le papier : traverse.', 'Do not go round the paper: go through.'],
      extra: [{ kind: 'chase', col: 6, row: 9, rotation: 0, moveSpeed: 4.4 }],
      map: draw(`98x16 .0,8,97,10 .1,2,96,10 %13,2,17,10 .22,11,33,14 ^22,14,33,14 %25,5,30,12 ■38,2,38,10 %43,2,48,10 □53,2,53,10 .56,11,71,14 ^56,14,71,14 %58,4,62,11 %66,4,69,11 #76,9,78,10 %82,2,86,10 ■90,2,90,10`),
    },
    {
      id: 'pw_h55_machine',
      name: ['La machine à coudre', 'The Sewing Machine'],
      hint: ['Quand l’aiguille reste coincée, fonce à travers le fil.', 'When the needle is stuck, dash through the thread.'],
      extra: [{ kind: 'duel', col: 0, row: 0, rotation: 0, duel: 'machine', marks: [[3, 5, 2], [29, 5, 2], [3, 5, 1], [29, 5, 0], [3, 5, 1]] }],
      map: draw(`33x16 .0,11,32,13 .1,1,31,13`),
    },
    {
      id: 'pw_h53_ourlet',
      name: ['L’ourlet', 'The Hem'],
      map: draw(`40x16 .0,10,39,12 .1,2,38,12`),
    },
  ],
  story: STORY[5],
};
