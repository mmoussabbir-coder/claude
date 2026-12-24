// 39th performance: THE ASTERISKS. Small stars at the foot of a page, and the hand that strikes things out.

import { beasts, draw } from '../draw';
import type { CampaignChapter } from '../campaign';
import { GOALS, STORY } from '../story';

export const CHAPTER_11: CampaignChapter = {
  number: 39,
  title: ['LES ASTÉRISQUES', 'THE ASTERISKS'],
  sub: GOALS[10],
  zone: 11,
  rooms: [
    { old: 'pw_m1_premiere', name: ['Le premier astérisque', 'The First Asterisk'], hint: ['Saute vers lui : il t’attrape. Saute encore : tu pars tout droit.', 'Jump at it: it catches you. Jump again: you fly straight off.'] },
    { old: 'pw_m2_hauteur', name: ['Le lancer', 'The Throw'], hint: ['Lâche-le quand tu montes : il te lance plus haut qu’un saut.', 'Let go as you rise: it throws you higher than a jump.'] },
    { old: 'pw_m3_sens', name: ['Le bon côté', 'The Right Side'], hint: ['Le côté par lequel tu arrives décide du sens où tu tournes.', 'The side you come from decides which way you turn.'] },
    { old: 'pw_m4_constellation', name: ['De note en note', 'From Note to Note'], hint: ['Sans jamais toucher la ligne.', 'Without ever touching the line.'] },
    {
      id: 'pw_m50_paragraphe',
      name: ['Entre parenthèses', 'In Brackets'],
      hint: ['Vise d’abord. Choisis ta page ensuite.', 'Aim first. Choose your page afterwards.'],
      map: draw(`54x18 .0,10,53,12 .1,2,52,12 .9,13,45,16 ^9,16,45,16 z13,10,13,10 □20,12,23,12 z28,9,28,9 ■35,11,38,11 O24,8`),
    },
    { old: 'pw_m7_filante', name: ['Une étoile qui file', 'A Shooting Star'], hint: ['Arrive vite, tu repars vite. Entre avec une ruée.', 'Arrive fast, leave fast. Go in with a dash.'] },
    { old: 'pw_m9_cadran', name: ['Le cadran', 'The Dial'], hint: ['À chaque passage, tu frappes le tampon. Compte avant de lâcher.', 'At each pass you hit the stamp. Count before you let go.'] },
    {
      id: 'pw_m54_regards',
      name: ['Deux critiques', 'Two Critics'],
      hint: ['Tu peux tourner le décor pendant que l’étoile te tient.', 'You can turn the set while the star holds you.'],
      map: draw(`62x18 .0,10,61,12 .1,2,60,12 .10,13,50,16 ^10,16,50,16 z14,10,14,10 #19,12,24,16 z29,10,29,10 □34,12,38,12 z43,10,43,10 ■48,12,50,12`),
      extra: beasts('masque14,5 masque29,5 aiguille36,11b'),
    },
    { old: 'pw_m10_lucarne', name: ['La lucarne', 'The Skylight'], hint: ['L’ouverture est étroite. Vise, puis lâche.', 'The opening is narrow. Aim, then let go.'] },
    {
      id: 'pw_m51_barre',
      name: ['Barré', 'Struck Out'],
      hint: ['Ne laisse pas le trait finir sa phrase.', 'Do not let the line finish its sentence.'],
      extra: [{ kind: 'chase', col: 6, row: 9, rotation: 0, moveSpeed: 4.3 }],
      map: draw(`94x18 .0,9,93,11 .1,2,92,11 .12,12,22,16 ^12,16,22,16 z16,9,16,9 ■30,2,30,11 .36,12,52,16 ^36,16,52,16 □39,11,41,11 z46,8,46,8 □58,2,58,11 #63,10,64,11 .69,12,84,16 ^69,16,84,16 z73,9,73,9 ■79,11,81,11`),
    },
    { old: 'pw_m11_eclipse', name: ['L’éclipse', 'The Ellipsis'], hint: ['Lance-toi dans le renvoi : ta vitesse te suit.', 'Throw yourself into the mark: your speed follows.'] },
    { old: 'pw_m15_puits', name: ['Cinq étoiles', 'Five Stars'], hint: ['Une seule montée. C’est aussi ce que dit la critique.', 'A single climb. So say the reviews.'] },
    {
      id: 'pw_m52_rature',
      name: ['La Rature', 'The Strikeout'],
      hint: ['Reprends les mots de la dernière page, dans l’ordre. Le trait ne barre qu’un côté du papier.', 'Take back the words of the last page, in order. The line only strikes one side of the paper.'],
      extra: [{ kind: 'duel', col: 0, row: 0, rotation: 0, duel: 'rature', marks: [[6, 9, 2], [15, 7, 0], [25, 8, 1], [26, 4, 0], [16, 3, 1], [6, 4, 2]] }],
      map: draw(`33x16 .0,11,32,13 .1,1,31,13 ■4,11,8,11 □10,10,13,10 ■14,9,18,9 □20,11,22,11 □23,10,27,10 ■24,6,28,6 □14,5,18,5 ■4,6,8,6 △11,13,15,13 ▲20,13,23,13`),
    },
    {
      id: 'pw_m53_page',
      name: ['La dernière page', 'The Last Page'],
      map: draw(`40x16 .0,10,39,12 .1,2,38,12`),
    },
  ],
  story: STORY[10],
};
