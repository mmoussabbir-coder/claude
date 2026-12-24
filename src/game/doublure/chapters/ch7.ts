// 35th performance: THE SIGNS. Above the roofs, the neon tubes: a dash into a socket, and she is the current.

import { beasts, draw } from '../draw';
import type { CampaignChapter } from '../campaign';
import { GOALS, STORY } from '../story';

export const CHAPTER_7: CampaignChapter = {
  number: 35,
  title: ['LES ENSEIGNES', 'THE SIGNS'],
  sub: GOALS[6],
  zone: 6,
  rooms: [
    { old: 'pw_i1_prise', name: ['La prise', 'The Socket'], hint: ['Une ruée dans la prise, et tu deviens le courant.', 'Dash into the socket, and you become the current.'] },
    { old: 'pw_i2_jaillissement', name: ['Le bout du fil', 'The End of the Wire'], hint: ['Au bout, le courant te recrache, ta ruée revenue.', 'At the end, the current spits you out with your dash back.'] },
    {
      id: 'pw_i50_enseigne',
      name: ['Enseigne double face', 'Two-Sided Sign'],
      hint: ['Choisis ton côté avant que le fil te lâche.', 'Choose your side before the wire lets go of you.'],
      map: draw(`56x18 .0,10,55,12 .1,2,54,12 .9,13,48,16 ^9,16,48,16 $8,12,8,12 :9,12,16,12 :16,7,16,12 :16,7,19,7 □25,11,28,11 $29,10,29,10 :30,10,37,10 :37,5,37,10 :37,5,39,5 ■44,11,46,11`),
    },
    { old: 'pw_i4_aiguillage', name: ['L’aiguillage', 'The Junction'], hint: ['Tiens la direction au croisement : le courant la suit.', 'Hold a direction at the crossing: the current follows it.'] },
    { old: 'pw_i14_grand_huit', name: ['Le grand huit', 'The Big Dipper'], hint: ['Le premier fil te jette vers la deuxième prise. Garde ta ruée.', 'The first wire throws you at the second socket. Keep your dash.'] },
    { old: 'pw_i6_relais', name: ['Le relais', 'The Relay'] },
    {
      id: 'pw_i51_facade',
      name: ['La façade', 'The Front'],
      hint: ['Un étage devant, un étage derrière, et du courant entre les deux.', 'One floor in front, one behind, and current in between.'],
      map: draw(`34x30 .0,25,33,27 .1,2,32,27 $7,26,7,26 :7,19,7,25 ■3,22,6,22 □9,20,14,20 $17,18,17,18 :17,11,17,17 □12,13,15,13 ■19,12,23,12 #0,2,0,24 #26,9,33,29 .26,6,33,8 ▲22,11,23,11 O4,18`),
    },
    {
      id: 'pw_i54_nuit',
      name: ['Papillons de nuit', 'Night Moths'],
      hint: ['Deux mites, deux ruées de plus.', 'Two moths, two more dashes.'],
      map: draw(`56x16 .0,8,55,11 .1,2,54,11 .12,12,20,14 ^12,14,20,14 .29,12,38,14 ^29,14,38,14`),
      extra: beasts('mite15,9 mite18,8 mite32,9b mite36,8x'),
    },
    { old: 'pw_i10_rythme', name: ['En alternatif', 'Alternating'], hint: ['Si le mur est plein quand tu arrives, le courant te renvoie en l’air. Creux, il te jette dans les pics.', 'If the wall is full when you arrive, the current sends you up. Hollow, it throws you on the spikes.'] },
    { old: 'pw_i11_court_circuit', name: ['Court-circuit', 'Short Circuit'], hint: ['Deux croisements. Une seule ligne ne finit pas dans les pics.', 'Two crossings. Only one line does not end on the spikes.'] },
    {
      id: 'pw_i52_panne',
      name: ['Panne de secteur', 'Power Cut'],
      hint: ['Tout s’éteint derrière toi.', 'Everything goes out behind you.'],
      extra: [{ kind: 'chase', col: 6, row: 9, rotation: 0, moveSpeed: 4.5 }],
      map: draw(`98x18 .0,9,97,11 .1,2,96,11 .12,12,28,16 ^12,16,28,16 $11,11,11,11 :12,11,19,11 :19,8,19,11 :19,8,24,8 ■35,2,35,11 #40,10,42,11 .46,12,62,16 ^46,16,62,16 $43,9,43,9 :44,9,52,9 :52,6,52,9 :52,6,55,6 □60,11,62,11 □67,2,67,11 .71,12,88,16 ^71,16,88,16 ■73,11,75,11 $76,10,76,10 :77,10,84,10 :84,8,84,10 :84,8,86,8`),
    },
    { old: 'pw_i13_transformateur', name: ['Le transformateur', 'The Transformer'], hint: ['Le grand circuit. Laisse-toi porter.', 'The great circuit. Let it carry you.'] },
    {
      id: 'pw_i55_treuils',
      name: ['Les treuils', 'The Winches'],
      hint: ['Un treuil te ramène par un fil. Saute par-dessus les ciseaux : ils passent, et le coupent.', 'A winch reels you in by a string. Jump over the scissors: they run through, and cut it.'],
      extra: [{ kind: 'duel', col: 0, row: 0, rotation: 0, duel: 'treuil', marks: [[4, 13, 2], [28, 13, 2], [4, 13, 2], [28, 13, 2], [4, 13, 2]] }, ...beasts('ciseaux25,13 ciseaux7,13b')],
      map: draw(`33x16 .0,11,32,13 .1,1,31,13 -13,10,19,10`),
    },
    {
      id: 'pw_i53_regie',
      name: ['La régie', 'The Prompt Desk'],
      map: draw(`40x16 .0,10,39,12 .1,2,38,12`),
    },
  ],
  story: STORY[6],
};
