// 36th performance: THE BOX OFFICE. Shutters that change over, tickets stamped once, and the Bill Poster.

import { beasts, draw } from '../draw';
import type { CampaignChapter } from '../campaign';
import { GOALS, STORY } from '../story';

export const CHAPTER_8: CampaignChapter = {
  number: 36,
  title: ['LE GUICHET', 'THE BOX OFFICE'],
  sub: GOALS[7],
  zone: 7,
  rooms: [
    { old: 'pw_j1_selecteur', name: ['Le tampon', 'The Stamp'], hint: ['Le tampon bascule à chaque contact, de n’importe quel côté.', 'The stamp changes over at every touch, from any side.'] },
    { old: 'pw_j11_trait', name: ['D’un seul trait', 'In One Stroke'], hint: ['Deux cloisons fêlées, une seule ruée. D’où pars-tu ?', 'Two cracked partitions, one dash. Where do you start from?'] },
    { old: 'pw_j2_mur_porteur', name: ['Le mur porteur', 'The Load-Bearing Wall'], hint: ['Tout ce qui se casse n’est pas fait pour être cassé.', 'Not everything that breaks was meant to be broken.'] },
    {
      id: 'pw_j50_ferme',
      name: ['Guichet fermé', 'Window Closed'],
      hint: ['Un tampon, une fêlure, un côté. Dans l’ordre.', 'A stamp, a crack, a side. In that order.'],
      map: draw(`58x16 .0,9,57,11 .1,2,56,11 Z9,8,9,8 X13,2,13,11 C18,2,18,11 □23,2,23,11 .26,12,37,14 ^26,14,37,14 □28,11,29,11 ■33,10,34,10 C41,2,41,11 Z45,8,45,8 Y49,2,49,7 ■49,8,49,11 Y53,2,53,11`),
    },
    { old: 'pw_j3_budget', name: ['La monnaie', 'Small Change'], hint: ['Un cristal pris avec une ruée encore en poche est un cristal perdu.', 'A crystal taken with a dash still in hand is a crystal wasted.'] },
    { old: 'pw_j12_demi_tour', name: ['Le pont perdu', 'The Lost Bridge'], hint: ['La porte s’ouvre, le pont s’en va. Où veux-tu tomber ?', 'The door opens, the bridge leaves. Where do you want to fall?'] },
    {
      id: 'pw_j51_etages',
      name: ['La queue', 'The Queue'],
      hint: ['Une ruée vers le bas casse le plancher fêlé. Pour les autres, tourne.', 'A downward dash breaks a cracked floor. For the others, turn.'],
      map: draw(`30x32 .0,3,2,5 .3,3,26,28 C3,7,26,7 △3,11,12,11 ■3,12,26,12 ▲17,11,26,11 C3,17,26,17 □3,22,26,22 △12,21,26,21 ▲3,28,10,28 .27,26,29,28 O20,9`),
    },
    {
      id: 'pw_j54_refuse',
      name: ['Refusé', 'Refused'],
      hint: ['Le tapis recule. Les tampons, non.', 'The belt goes backwards. The stamps do not.'],
      map: draw(`52x15 .0,8,51,10 .1,3,50,10 [9,11,19,11 ▲22,10,23,10 ]26,11,36,11 △25,10,25,10 ▲39,10,41,10`),
      extra: beasts('sac11,4 sac15,4b sac18,4 sac24,4x sac28,4b sac32,4 sac35,4b sac43,4x'),
    },
    { old: 'pw_j7_parite', name: ['Compte tes pas', 'Count Your Steps'], hint: ['Chaque saut frappe le plafond. Compte.', 'Every jump hits the ceiling. Count.'] },
    { old: 'pw_j14_cheminee', name: ['La cheminée qui compte', 'The Chimney That Counts'], hint: ['Chaque rebond change le mur d’en face.', 'Every bounce changes the wall opposite.'] },
    { old: 'pw_j8_chemin_definitif', name: ['Ni repris ni échangé', 'No Refunds'], hint: ['Une fois cassé, c’est cassé.', 'Once broken, it is broken.'] },
    { old: 'pw_j5_lecture', name: ['Le bureau des objets trouvés', 'Lost Property'] },
    {
      id: 'pw_j52_colleur',
      name: ['Le Colleur', 'The Bill Poster'],
      hint: ['Décolle les coins : touche celui qui bouge. Regarde de quel côté l’affiche va tomber.', 'Peel the corners: touch the one that moves. Watch which side the bill will land on.'],
      extra: [{ kind: 'duel', col: 0, row: 0, rotation: 0, duel: 'colleur', marks: [[7, 9, 2], [26, 9, 2], [14, 7, 0], [16, 3, 1], [6, 5, 0], [26, 5, 0], [20, 7, 1], [16, 12, 0], [5, 12, 1]] }],
      map: draw(`33x16 .0,11,32,13 .1,1,31,13 □5,11,8,11 ■12,9,15,9 □19,9,21,9 ■25,11,28,11 ■5,7,8,7 □14,5,18,5 ■24,7,27,7 △14,13,18,13`),
    },
    {
      id: 'pw_j53_affiche',
      name: ['Sous l’affiche', 'Under the Poster'],
      map: draw(`46x16 .0,10,45,12 .1,2,44,12`),
    },
  ],
  story: STORY[7],
};
