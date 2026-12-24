// 40th performance: THE ROPE. Everybody holds it. She crosses the house, from the stage to the door.

import { beasts, draw } from '../draw';
import type { CampaignChapter } from '../campaign';
import { GOALS, STORY } from '../story';

export const CHAPTER_12: CampaignChapter = {
  number: 40,
  title: ['LA CORDE', 'THE ROPE'],
  sub: GOALS[11],
  zone: 10,
  rooms: [
    { old: 'pw_n1_crochet', name: ['Le crochet', 'The Hook'], hint: ['C : lance la… lance-la. Elle te tire, puis te jette de l’autre côté.', 'C: throw the… throw it. It pulls you, then flings you to the other side.'] },
    { old: 'pw_n2_ligne', name: ['Dans l’axe', 'In Line'], hint: ['Tu pars dans l’axe. Tire d’en dessous, tu montes.', 'You leave along its line. Shoot from below, and you rise.'] },
    { old: 'pw_n3_corde', name: ['D’un crochet à l’autre', 'Hook to Hook'], hint: ['Un crochet ne sert qu’une fois tant que tu n’as pas touché le sol.', 'A hook works only once until you touch the ground.'] },
    { old: 'pw_n6_balancier', name: ['Le balancier', 'The Swing'], hint: ['Le crochet qui porte un plomb te garde. Saute pour lâcher, en montant.', 'The hook with a lead weight keeps you. Jump to let go, as you rise.'] },
    {
      id: 'pw_n50_deux_bouts',
      name: ['Les deux bouts', 'Both Ends'],
      hint: ['Un bout devant, un bout derrière.', 'One end in front, one end behind.'],
      map: draw(`60x18 .0,10,59,12 .1,2,58,12 .9,13,51,16 ^9,16,51,16 +13,9,13,9 □19,12,24,12 +28,9,28,9 ■33,12,39,12 g44,7,44,7 O38,8`),
    },
    { old: 'pw_n5_plongeon', name: ['Le contrepoids', 'The Counterweight'], hint: ['Tire vers le bas, et elle te jette vers le bas.', 'Shoot downwards, and it flings you downwards.'] },
    { old: 'pw_n7_longueur', name: ['Deux doigts', 'Two Fingers'], hint: ['Elle garde sa longueur. Accroche-toi de près pour passer au-dessus.', 'It keeps its length. Hook on from close to pass above.'] },
    { old: 'pw_n9_metronome', name: ['Suspendue', 'Hanging'], hint: ['Au bout, tu as tout ton temps. Attends que le mur s’ouvre.', 'At the end of it you have all the time in the world. Wait for the wall to open.'] },
    {
      id: 'pw_n54_cousu',
      name: ['Cousu main', 'Hand-Sewn'],
      hint: ['Un point devant, un point derrière, et la corde entre les deux.', 'A stitch in front, a stitch behind, and the rope in between.'],
      map: draw(`72x18 .0,10,71,12 .1,2,70,12 .9,13,62,16 ^9,16,62,16 +13,9,13,9 #19,12,24,16 +28,9,28,9 □33,12,39,12 +44,9,44,9 ■49,12,54,12 +58,9,58,9`),
      extra: beasts('aiguille21,11b masque36,5 aiguille51,11'),
    },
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
      map: draw(`150x18 .0,10,149,12 .1,1,148,12 .9,13,140,16 ^9,16,140,16 +13,9,13,9 □19,12,24,12 +28,9,28,9 ■33,12,40,12 +44,9,44,9 #49,12,58,16 ■62,11,64,11 □69,10,71,10 +76,6,76,6 □81,12,87,12 +91,9,91,9 #96,12,105,16 +109,9,109,9 ■114,12,121,12 +125,9,125,9 #130,12,140,16`),
    },
    {
      id: 'pw_n53_porte',
      name: ['L’entrée des artistes', 'The Stage Door'],
      hint: ['À droite, la rue. À gauche, la scène.', 'On the right, the street. On the left, the stage.'],
      map: draw(`44x16 .0,10,42,12 .1,2,42,12`),
    },
  ],
  story: STORY[11],
};
