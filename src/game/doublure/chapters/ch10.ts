// 38th performance: THE FOOTNOTES. Marks that send you elsewhere in the text.

import { draw } from '../draw';
import type { CampaignChapter } from '../campaign';

export const CHAPTER_10: CampaignChapter = {
  number: 38,
  title: ['LES RENVOIS', 'THE FOOTNOTES'],
  sub: ['Voir plus bas', 'See below'],
  zone: 8,
  rooms: [
    { old: 'pw_l1_premier', name: ['Voir page 9', 'See Page 9'], hint: ['Entre dans un renvoi : tu sors par celui qui porte le même signe.', 'Go into a mark: you come out of the one that bears the same sign.'] },
    { old: 'pw_l2_chute', name: ['Voir plus bas', 'See Below'], hint: ['La vitesse de ta chute passe avec toi. Laisse-toi tomber, puis tiens la droite.', 'The speed of your fall goes through with you. Let yourself drop, then hold right.'] },
    { old: 'pw_l3_labyrinthe', name: ['Notes sur les notes', 'Notes on the Notes'], hint: ['Chaque signe a son jumeau. Regarde avant d’entrer.', 'Every sign has its twin. Look before you go in.'] },
    { old: 'pw_l4_verre', name: ['Papier de verre', 'Glass Paper'], hint: ['Le verre porte celui qui court. Ralentis, et il casse.', 'Glass bears one who runs. Slow down, and it breaks.'] },
    {
      id: 'pw_l50_verso',
      name: ['Voir au verso', 'See Overleaf'],
      hint: ['Le renvoi te sort du mauvais côté de la page.', 'The mark brings you out on the wrong side of the page.'],
      portals: ['A>!', 'A<'],
      map: draw(`50x18 .0,10,49,12 .1,2,48,12 #14,1,16,13 014,12,14,12 016,5,16,5 .17,13,40,16 ^17,16,40,16 □22,12,25,12 ■31,11,33,11 □37,2,37,8 ■38,12,39,12`),
    },
    { old: 'pw_l6_vitrail', name: ['Les vitres', 'The Panes'], hint: ['Une ruée traverse le verre. En l’air aussi.', 'A dash goes through glass. In mid-air too.'] },
    { old: 'pw_l7_fusee', name: ['Retour à la ligne', 'New Line'], hint: ['Tomber de haut, c’est repartir haut.', 'To fall from high is to start again high.'] },
    {
      id: 'pw_l51_ibidem',
      name: ['Ibidem', 'Ibidem'],
      hint: ['Trois cases, trois signes. Et une porte qui n’est que d’un côté.', 'Three boxes, three signs. And a door that is only there on one side.'],
      portals: ['A>!', 'B>!', 'C>!', 'A<', 'C<', 'B<'],
      map: draw(`58x16 .0,9,57,11 .1,2,56,11 #13,1,14,11 #28,1,29,11 #43,1,44,11 013,11,13,11 029,5,29,5 043,11,43,11 014,5,14,5 028,11,28,11 044,5,44,5 ■36,2,36,11 .31,12,34,14 ^31,14,34,14 .17,12,22,14 ^17,14,22,14 □25,2,25,11 ▲46,11,50,11`),
    },
    { old: 'pw_l9_echo', name: ['Répétition', 'Repetition'], hint: ['Le bloc retient ton mouvement et te le rend au suivant. Donne-lui un bel élan.', 'The block keeps your movement and gives it back at the next one. Give it a good run-up.'] },
    { old: 'pw_l12_ricochet', name: ['Les ricochets', 'Ricochets'], hint: ['Un seul élan, rejoué de bloc en bloc. Chaque bloc te rend ta ruée.', 'One run-up, replayed from block to block. Each block gives your dash back.'] },
    { old: 'pw_l14_plongeon', name: ['Le plongeon', 'The Plunge'], hint: ['Casse le verre sous tes pieds, tombe, et garde une ruée pour la vitre.', 'Break the glass under your feet, fall, and keep a dash for the pane.'] },
    { old: 'pw_l16_examen', name: ['Errata', 'Errata'], hint: ['Signe, écho, verre : une seule envolée.', 'Sign, echo, glass: a single flight.'] },
    {
      id: 'pw_l52_souffleuse',
      name: ['Le trou de la souffleuse', 'The Prompter’s Box'],
      map: draw(`40x16 .0,10,39,12 .1,2,38,12`),
    },
  ],
  story: [],
};
