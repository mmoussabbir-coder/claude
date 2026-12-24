// 33rd performance: THE PRINT WORKS. Everything rolls, everything is printed on both sides.

import { beasts, draw } from '../draw';
import type { CampaignChapter } from '../campaign';
import { GOALS, STORY } from '../story';

export const CHAPTER_5: CampaignChapter = {
  number: 33,
  title: ['L’IMPRIMERIE', 'THE PRINT WORKS'],
  sub: GOALS[4],
  zone: 5,
  rooms: [
    { old: 'pw_g1_chaine', name: ['La rotative', 'The Rotary Press'], hint: ['Les tapis te portent, et leur élan reste dans ton saut.', 'The belts carry you, and their speed stays in your jump.'] },
    { old: 'pw_g2_contre', name: ['À rebrousse-papier', 'Against the Grain'], hint: ['À contresens, le tapis te freine. Saute tôt.', 'Against the belt you are slower. Jump early.'] },
    {
      id: 'pw_g50_recto',
      name: ['Recto, verso', 'Recto, Verso'],
      hint: ['Le tapis ne s’arrête pas au mur. Toi non plus, si tu tournes à temps.', 'The belt does not stop at the wall. Neither do you, if you turn in time.'],
      map: draw(`56x16 .0,8,55,10 .1,2,54,10 ]7,11,14,11 ■13,2,13,10 .16,11,20,14 ^16,14,20,14 ]21,11,28,11 □25,2,25,10 .30,11,35,14 ^30,14,35,14 ]36,11,45,11 ■39,2,39,10 □43,2,43,10 .47,11,50,14 ^47,14,50,14`),
    },
    {
      id: 'pw_g55_ciseaux',
      name: ['Les ciseaux', 'The Scissors'],
      hint: ['Ils foncent droit et se plantent dans le mur. Un tremplin, ça se saute.', 'They run straight and stick in the wall. A springboard is for jumping on.'],
      map: draw(`58x20 .0,7,57,9 .1,2,56,14 #0,10,5,19 #27,10,32,19 #53,10,57,19 ▲36,14,38,14`),
      extra: beasts('ciseaux10,14 ciseaux42,14 mite46,8b'),
    },
    { old: 'pw_g3_tri', name: ['Le tri', 'Sorting'], hint: ['On passe à travers un tapis par en dessous.', 'You can go through a belt from below.'] },
    { old: 'pw_g15_trois_coups', name: ['Trois coups', 'Three Knocks'], hint: ['Frappe le tampon en l’air : ce qui est plein se vide, ce qui est vide se remplit.', 'Hit the stamp in mid-air: what is solid empties, what is empty fills.'] },
    {
      id: 'pw_g51_epreuves',
      name: ['Les épreuves', 'The Proofs'],
      hint: ['Un petit tapis, un grand saut.', 'A short belt, a long jump.'],
      map: draw(`54x18 .0,10,53,12 .1,2,52,12 .8,13,45,16 ^8,16,45,16 #11,13,14,16 [11,13,14,13 □18,12,19,12 #23,13,27,16 ]23,13,27,13 ■34,11,35,11 □39,10,40,10 ▲40,9,40,9 O18,7`),
      extra: beasts('sac26,4'),
    },
    { old: 'pw_g7_monte_charge', name: ['Le monte-papier', 'The Paper Lift'], hint: ['Il ne t’attend pas.', 'It will not wait for you.'] },
    { old: 'pw_g8_navettes', name: ['Les chariots', 'The Carriages'], hint: ['Saute quand ils se croisent.', 'Jump when they pass each other.'] },
    {
      id: 'pw_g52_couleurs',
      name: ['Quatre couleurs', 'Four Colours'],
      hint: ['Le tampon change la couleur. F change le côté. Il faut les deux.', 'The stamp changes the colour. F changes the side. You need both.'],
      map: draw(`56x16 .0,9,55,11 .1,2,54,11 Z9,8,9,8 X13,2,13,11 ■18,2,18,11 Z22,8,22,8 Y26,2,26,11 .28,12,31,14 ^28,14,31,14 □33,2,33,11 Z37,8,37,8 X41,2,41,7 ■41,8,41,11 X46,2,46,11`),
    },
    { old: 'pw_g11_laminoir', name: ['Le laminoir', 'The Rolling Mill'], hint: ['Le ressort te lance, ta ruée finit le travail. Puis le tampon.', 'The spring throws you, your dash does the rest. Then the stamp.'] },
    {
      id: 'pw_g53_rouleau',
      name: ['Le rouleau', 'The Roller'],
      hint: ['Il colle tout ce qu’il touche. Cours.', 'It pastes over everything it touches. Run.'],
      extra: [{ kind: 'chase', col: 6, row: 9, rotation: 0, moveSpeed: 4.4 }],
      map: draw(`96x16 .0,8,95,10 .1,2,94,10 ]9,11,17,11 .19,11,24,14 ^19,14,24,14 ■28,2,28,10 #33,9,35,10 .38,11,46,14 ^38,14,46,14 □41,10,43,10 [49,11,56,11 □53,2,53,10 #58,2,60,8 .63,11,72,14 ^63,14,72,14 ■65,10,66,10 □70,9,71,9 ]75,11,82,11 .84,11,89,14 ^84,14,89,14`),
    },
    {
      id: 'pw_g54_fumoir',
      name: ['Le fumoir', 'The Smoking Room'],
      map: draw(`40x16 .0,10,39,12 .1,2,38,12`),
    },
  ],
  story: STORY[4],
};
