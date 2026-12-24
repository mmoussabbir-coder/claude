// 32nd performance: THE FLYING ACT. Wind machines, weightlessness, and Fire Officer Falot, who wants everybody out.

import { beasts, draw } from '../draw';
import type { CampaignChapter } from '../campaign';
import { GOALS, STORY } from '../story';

export const CHAPTER_4: CampaignChapter = {
  number: 32,
  title: ['LES VOLS', 'THE FLYING ACT'],
  sub: GOALS[3],
  zone: 4,
  rooms: [
    { old: 'pw_f1_apesanteur', name: ['La machine à voler', 'The Flying Machine'], hint: ['Dans le ciel en pointillés, tu flottes. Ta ruée n’y coûte rien.', 'In the dotted sky you float. Dashing costs nothing there.'] },
    { old: 'pw_f8_slalom', name: ['Sous la mer', 'Under the Sea'], hint: ['Dessous, dessus, dessous.', 'Under, over, under.'] },
    {
      id: 'pw_f50_nuages',
      name: ['Le voyage dans la Lune', 'A Trip to the Moon'],
      hint: ['En l’air aussi, on peut passer derrière.', 'One can go behind in mid-air too.'],
      map: draw(`50x18 .0,7,49,9 .1,2,48,15 A9,2,40,15 #1,10,8,17 #41,10,49,17 ^9,16,40,16 v9,1,40,1 ■13,2,14,10 □19,7,20,15 ■25,2,26,9 □25,12,26,15 □31,2,32,8 ■31,9,32,15 ■37,2,38,6 #37,11,38,15`),
    },
    { old: 'pw_f3_courant', name: ['Le ventilateur', 'The Fan'], hint: ['Il souffle vers le haut. Laisse-toi porter.', 'It blows upwards. Let it carry you.'] },
    { old: 'pw_f9_cheminees', name: ['Deux souffles', 'Two Draughts'] },
    {
      id: 'pw_f55_lanterne',
      name: ['La lanterne', 'The Lantern Shaft'],
      hint: ['Une ruée vers le haut, une mite, une autre ruée.', 'Dash up, a moth, dash up again.'],
      map: draw(`26x26 .0,20,2,22 .1,2,24,22 #18,7,25,25 .24,4,25,6 ■11,19,15,19 □3,15,7,15 ■12,11,15,11`),
      extra: beasts('mite9,19 mite9,15b mite17,9x'),
    },
    {
      id: 'pw_f51_volets',
      name: ['Les volets', 'The Shutters'],
      hint: ['Le vent te monte jusqu’au plancher suivant. Ouvre-le au bon moment.', 'The wind lifts you to the next floor. Open it at the right time.'],
      reaches: [{ c: 8, r: 27, reach: 12 }, { c: 9, r: 27, reach: 12 }, { c: 13, r: 17, reach: 10 }, { c: 14, r: 17, reach: 10 }],
      map: draw(`34x30 .0,24,12,26 .4,3,14,26 #0,3,3,23 W8,27,9,27 #13,24,14,27 ■4,19,14,19 #4,18,5,19 #13,18,14,19 W13,17,14,17 □4,12,12,12 ■13,10,14,10 .15,5,33,7 .15,3,20,7 #21,3,33,4 ▲20,7,22,7 △26,7,28,7 O5,8`),
    },
    { old: 'pw_f13_cloisons', name: ['Les quatre saisons', 'The Four Seasons'], hint: ['Une cloison fêlée se traverse en ruée.', 'A cracked partition gives way to a dash.'] },
    { old: 'pw_f10_soufflerie', name: ['Vent dans le dos', 'Wind Behind You'] },
    { old: 'pw_f15_souffle', name: ['À bout de souffle', 'Out of Breath'] },
    {
      id: 'pw_f56_trapeze',
      name: ['Les trapèzes', 'The Trapezes'],
      hint: ['Saute quand le trapèze remonte : c’est lui qui te lance.', 'Jump as the trapeze swings up: it throws you.'],
      map: draw(`74x28 .1,1,72,23 #0,10,5,27 #0,0,5,6 .0,7,5,9 B6,24,66,24 #68,10,73,27 #68,0,73,6 .68,7,73,9 -6,22,7,22 -6,20,7,20 -6,18,7,18 -6,16,7,16 -6,14,7,14 -6,12,7,12 -40,22,42,22 -40,20,42,20 -40,18,42,18 -40,16,42,16 -40,14,42,14 -40,12,42,12 -40,10,42,10 <67,11,67,23 ■37,1,37,9 □53,1,53,14 o29,6 o60,13`),
      extra: [[12, 0], [28, Math.PI], [45, 0], [61, Math.PI]].map(([col, phase]) => ({ kind: 'plat_arc' as const, col, row: 2, rotation: 0 as const, arcDeg: 100, arcRadius: 8, moveSpeed: 1.5, craft: 'trapeze' as const, phase })),
    },
    {
      id: 'pw_f52_evacuation',
      name: ['Évacuation', 'Evacuation'],
      hint: ['Article 1 : on évacue.', 'Article 1: everybody out.'],
      extra: [{ kind: 'chase', col: 6, row: 9, rotation: 0, moveSpeed: 4.2 }],
      map: draw(`92x16 .0,8,91,10 .1,2,90,10 #14,9,17,10 ■23,7,23,10 .28,11,34,14 ^28,14,34,14 □30,10,31,10 □39,2,39,10 #46,9,49,10 .53,11,63,14 ^53,14,63,14 ■55,10,56,10 □60,9,61,9 #67,2,68,6 ■74,2,74,10 .78,11,86,14 ^78,14,86,14 F79,11,80,11 □83,10,84,10`),
    },
    {
      id: 'pw_f53_falot',
      name: ['Le brigadier Falot', 'Fire Officer Falot'],
      hint: ['Sonne l’alarme : touche la cloche qui bouge. Le jet ne mouille que d’un côté du décor.', 'Ring the alarm: touch the bell that moves. The hose only reaches one side of the set.'],
      extra: [{ kind: 'duel', col: 0, row: 0, rotation: 0, duel: 'falot', marks: [[6, 7, 2], [24, 7, 2], [15, 5, 2], [8, 4, 0], [22, 4, 1], [15, 9, 0], [5, 9, 1], [25, 5, 2]] }],
      map: draw(`31x16 .0,10,30,12 .1,1,29,12 ■4,10,8,10 □11,9,13,9 ■17,9,19,9 □22,10,26,10 □6,7,9,7 ■21,7,24,7 △13,12,17,12`),
    },
    {
      id: 'pw_f54_rue',
      name: ['La rue', 'The Street'],
      map: draw(`46x16 .0,10,45,12 .1,1,44,12`),
    },
  ],
  story: STORY[3],
};
