// 37th performance: THE MARGIN. The set has been sold; they play on the manuscript. The blotter dries the ink.

import { draw } from '../draw';
import type { CampaignChapter } from '../campaign';

export const CHAPTER_9: CampaignChapter = {
  number: 37,
  title: ['LA MARGE', 'THE MARGIN'],
  sub: ['Ne rien écrire ici', 'Do not write here'],
  zone: 2,
  rooms: [
    { old: 'pw_k1_lac', name: ['Le buvard', 'The Blotter'], hint: ['E : le buvard sèche l’encre autour de toi. La flaque est large, réappuie en marchant.', 'E: the blotter dries the ink around you. The puddle is wide, press again as you walk.'] },
    { old: 'pw_k5_ilots', name: ['Les pâtés', 'The Blots'], hint: ['Des pâtés d’encre flottent au-dessus des pointes. Secs, ce sont des marches.', 'Blots of ink hang above the spikes. Dry, they are steps.'] },
    { old: 'pw_k2_ascenseur', name: ['Le presse-papiers', 'The Paperweight'], hint: ['Monte dessus et appuie sur E : il te lance vers le haut.', 'Stand on it and press E: it throws you upwards.'] },
    {
      id: 'pw_k50_bavures',
      name: ['Les bavures', 'Smudges'],
      hint: ['Une page se lit des deux côtés. L’encre aussi traverse.', 'A page reads on both sides. The ink goes through too.'],
      map: draw(`62x16 .0,8,61,10 .1,2,60,10 ~9,11,25,11 □14,2,14,10 ■20,2,20,10 ~32,11,51,11 ■36,2,36,10 □41,2,41,10 ■46,2,46,10`),
    },
    { old: 'pw_k6_chute', name: ['La chute', 'The Fall'], hint: ['En bas, de l’encre. Sèche-la juste avant d’arriver.', 'Ink at the bottom. Dry it just before you land.'] },
    { old: 'pw_k3_rail', name: ['La ligne rouge', 'The Red Line'], hint: ['Une ligne rouge séchée devient un rail. E au bord, puis encore pendant que tu glisses.', 'A red line, once dry, is a rail. E at the edge, then again as you slide.'] },
    {
      id: 'pw_k51_interligne',
      name: ['Interligne', 'Double Spacing'],
      hint: ['Glisse, tourne, glisse.', 'Slide, turn, slide.'],
      map: draw(`64x16 .0,8,63,10 .1,2,62,10 .8,11,24,13 ^8,13,24,13 =8,11,24,11 ■15,2,15,10 .31,11,54,13 ^31,13,54,13 =31,11,54,11 □38,2,38,10 ■46,2,46,10`),
    },
    { old: 'pw_k7_cascade', name: ['La coulure', 'The Drip'], hint: ['Une coulure sèche est un mur : rebondis dessus, réappuie sur E en montant.', 'A dry drip is a wall: bounce off it, press E again as you climb.'] },
    { old: 'pw_k9_bon_endroit', name: ['Le bon endroit', 'The Right Spot'], hint: ['Le presse-papiers du plafond ferme le passage si tu le sèches. Appuie un peu avant le bord.', 'The paperweight in the ceiling shuts the way if you dry it. Press a little before the edge.'] },
    { old: 'pw_k14_rails_montants', name: ['Souligné trois fois', 'Underlined Three Times'], hint: ['Chaque ligne te rend ta ruée : sers-t’en pour atteindre la suivante.', 'Each line gives your dash back: use it to reach the next.'] },
    {
      id: 'pw_k52_rature',
      name: ['Raturé', 'Crossed Out'],
      hint: ['Quelqu’un corrige. Sors de la phrase.', 'Somebody is correcting. Get out of the sentence.'],
      extra: [{ kind: 'chase', col: 6, row: 9, rotation: 0, moveSpeed: 4.4 }],
      map: draw(`96x16 .0,8,95,10 .1,2,94,10 ~11,11,22,11 ■26,2,26,10 .30,11,40,14 ^30,14,40,14 □33,10,34,10 =45,11,58,11 .45,12,58,13 ^45,13,58,13 #64,9,66,10 ~69,11,82,11 □74,2,74,10 ■79,2,79,10 #87,9,88,10`),
    },
    { old: 'pw_k15_tour', name: ['La tour', 'The Tower'], hint: ['Un trait pour monter, un trait pour traverser.', 'One stroke to go up, one stroke to go across.'] },
    {
      id: 'pw_k53_manuscrit',
      name: ['Le manuscrit', 'The Manuscript'],
      map: draw(`40x16 .0,10,39,12 .1,2,38,12`),
    },
  ],
  story: [],
};
