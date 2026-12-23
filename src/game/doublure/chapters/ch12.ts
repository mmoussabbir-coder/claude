// 40th performance: THE ROPE. Everybody holds it. She crosses the house, from the stage to the door.

import { draw } from '../draw';
import type { CampaignChapter } from '../campaign';

export const CHAPTER_12: CampaignChapter = {
  number: 40,
  title: ['LA CORDE', 'THE ROPE'],
  sub: ['La Traversée, acte III', 'The Crossing, act III'],
  zone: 10,
  rooms: [
    { old: 'pw_n1_crochet', name: ['Le crochet', 'The Hook'], hint: ['C : lance la… lance-la. Elle te tire, puis te jette de l’autre côté.', 'C: throw the… throw it. It pulls you, then flings you to the other side.'] },
    { old: 'pw_n2_ligne', name: ['Dans l’axe', 'In Line'], hint: ['Tu pars dans l’axe. Tire d’en dessous, tu montes.', 'You leave along its line. Shoot from below, and you rise.'] },
    { old: 'pw_n3_corde', name: ['D’un crochet à l’autre', 'Hook to Hook'], hint: ['Un crochet ne sert qu’une fois tant que tu n’as pas touché le sol.', 'A hook works only once until you touch the ground.'] },
    { old: 'pw_n6_balancier', name: ['Le balancier', 'The Swing'], hint: ['Le crochet bleu te garde. Saute pour lâcher, en montant.', 'The blue hook keeps you. Jump to let go, as you rise.'] },
    {
      id: 'pw_n50_deux_bouts',
      name: ['Les deux bouts', 'Both Ends'],
      hint: ['Un bout devant, un bout derrière.', 'One end in front, one end behind.'],
      map: draw(`60x18 .0,10,59,12 .1,2,58,12 .9,13,51,16 ^9,16,51,16 +15,8,15,8 □23,12,25,12 +31,8,31,8 ■39,12,41,12 g46,7,46,7`),
    },
    { old: 'pw_n5_plongeon', name: ['Le contrepoids', 'The Counterweight'], hint: ['Tire vers le bas, et elle te jette vers le bas.', 'Shoot downwards, and it flings you downwards.'] },
    { old: 'pw_n7_longueur', name: ['Deux doigts', 'Two Fingers'], hint: ['Elle garde sa longueur. Accroche-toi de près pour passer au-dessus.', 'It keeps its length. Hook on from close to pass above.'] },
    { old: 'pw_n9_metronome', name: ['Suspendue', 'Hanging'], hint: ['Au bout, tu as tout ton temps. Attends que le mur s’ouvre.', 'At the end of it you have all the time in the world. Wait for the wall to open.'] },
    { old: 'pw_n12_songe', name: ['Sans filet', 'Without a Net'] },
    { old: 'pw_n15_chariot', name: ['Le chariot', 'The Carriage'], hint: ['Le crochet roule sur son rail. Voyage avec lui.', 'The hook rolls on its rail. Travel with it.'] },
    { old: 'pw_n19_examen', name: ['Répétition générale', 'Dress Rehearsal'], hint: ['Sans toucher le sol.', 'Without touching the ground.'] },
    {
      id: 'pw_n51_coulisse',
      name: ['Le bord du plateau', 'The Edge of the Stage'],
      map: draw(`36x18 .0,10,35,12 .1,2,34,12`),
    },
    {
      id: 'pw_n52_traversee',
      name: ['La Traversée', 'The Crossing'],
      extra: [{ kind: 'chase', col: 7, row: 10, rotation: 0, moveSpeed: 4.0 }],
      map: draw(`150x18 .0,10,149,12 .1,1,148,12 .9,13,140,16 ^9,16,140,16 +15,7,15,7 □23,12,26,12 +32,7,32,7 ■40,12,43,12 +49,7,49,7 #57,12,61,16 ■65,11,67,11 □72,10,74,10 +80,6,80,6 □88,12,91,12 +97,7,97,7 #105,12,110,16 +116,7,116,7 ■124,12,127,12 +133,7,133,7`),
    },
    {
      id: 'pw_n53_porte',
      name: ['L’entrée des artistes', 'The Stage Door'],
      map: draw(`44x16 .0,10,42,12 .1,2,42,12 E42,12,42,12`),
    },
  ],
  story: [],
};
