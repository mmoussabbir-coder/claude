// The encores: one more turn of each performance, for whoever has brought back all its tickets. One room each, no
// checkpoint, and everything the performance taught at once. They are played on their own (App.tsx), outside the
// campaign and its save; which ones are done is read in the best scores.

import type { LevelAbilities, LevelData, PlacedEntity, ZoneId } from '../types';
import { getLang } from '../i18n';
import { compileAsciiRoom } from '../worlds/asciiRooms';
import type { Pair } from './campaign';
import { beasts, draw } from './draw';

export interface Encore {
  id: string;
  /** Chapter it answers, from 1. */
  chapter: number;
  name: Pair;
  /** What is written on its poster. */
  line: Pair;
  zone: ZoneId;
  map: string[];
  extra?: Array<Omit<PlacedEntity, 'id'>>;
  portals?: string[];
}

export const ENCORES: readonly Encore[] = [
  {
    id: 'pw_c90_rappel', chapter: 1, zone: 0,
    name: ['Encore la scène', 'The Stage, Again'], line: ['Le public a payé pour une fois. Il en veut deux.', 'They paid for one. They want two.'],
    map: draw(`100x18 .1,2,98,10 @3,10 .9,11,88,16 ^9,16,88,16 ■12,11,13,11 □17,10,18,10 ■22,2,22,15 ■26,11,26,11 □29,2,29,15 □33,11,33,11 F37,10,38,10 F42,9,43,9 #46,11,58,16 ▲47,10,50,10 △51,10,54,10 ▲55,10,57,10 ■62,9,62,9 □66,8,66,8 ■70,7,70,7 ■74,2,74,15 □78,11,78,11 □81,2,81,15 ■85,11,85,11 E95,10`),
  },
  {
    id: 'pw_d90_rappel', chapter: 2, zone: 1,
    name: ['Encore les dessous', 'Below, Again'], line: ['Attention à la marche. Et à la suivante.', 'Mind the step. And the next one.'],
    map: draw(`98x20 .1,2,96,13 @3,13 .9,14,86,18 ^9,18,86,18 B12,14,13,14 #18,10,19,18 (24,9,25,9 □28,11,28,11 )32,12,33,12 ■37,11,37,11 B41,14,41,14 ■45,2,45,18 □48,9,49,9 (53,12,54,12 ■58,11,59,11 #63,13,72,18 ▲64,12,66,12 △67,12,69,12 ▲70,12,71,12 B76,15,76,15 □79,2,79,18 ■83,9,83,9 E93,13`),
    extra: beasts('mite30,8 mite50,6b mite68,8x'),
  },
  {
    id: 'pw_e90_rappel', chapter: 3, zone: 3,
    name: ['Encore les cintres', 'The Flies, Again'], line: ['Le haut est en bas. Jusqu’à nouvel ordre.', 'Up is down. Until further notice.'],
    map: draw(`96x18 .1,3,94,12 @3,12 .9,13,84,16 ^9,16,84,16 &7,10 v9,3,84,3 #9,3,12,3 ■16,3,18,3 □22,3,24,3 &28,6 ■31,13,32,13 □36,12,37,12 &40,9 #43,3,44,3 □48,3,48,3 ■52,3,53,3 &56,6 □59,13,59,13 ■63,12,63,12 &66,9 □69,3,70,3 ■74,3,75,3 &78,6 #82,13,95,17 E91,12`),
    extra: beasts('sac34,4 mite50,9x'),
  },
  {
    id: 'pw_f90_rappel', chapter: 4, zone: 4,
    name: ['Encore les coulisses', 'The Wings, Again'], line: ['Il y a un courant d’air. C’est le mot.', 'There is a draught. That is the word.'],
    map: draw(`98x20 .1,2,96,12 @3,12 .9,13,86,18 ^9,18,86,18 A11,2,38,17 v11,1,38,1 ■15,2,16,10 □20,8,21,17 ■25,2,26,9 □30,9,31,17 ■35,2,36,8 #39,13,42,18 ■46,12,46,12 F50,11,51,11 □55,10,55,10 A59,2,76,17 v59,1,76,1 □62,2,63,8 ■66,6,67,17 □71,2,72,9 ■75,8,75,17 □80,12,80,12 E93,12`),
  },
  {
    id: 'pw_g90_rappel', chapter: 5, zone: 5,
    name: ['Encore l’imprimerie', 'The Presses, Again'], line: ['Tirage limité. À un exemplaire, si tu tombes.', 'Limited edition. Of one, if you fall.'],
    map: draw(`100x18 .1,2,98,10 @3,10 .9,11,88,16 ^9,16,88,16 [11,11,15,11 ■18,2,18,15 ]21,11,24,11 □28,10,28,10 Z31,8,31,8 X34,2,34,15 ■37,11,38,11 [42,10,46,10 ▲44,9,44,9 □49,2,49,15 ]52,11,56,11 △54,10,54,10 Z59,7,59,7 Y62,2,62,15 □66,11,66,11 ■70,9,70,9 [74,11,79,11 ▲76,10,77,10 ■82,2,82,15 □85,11,85,11 E95,10`),
    extra: beasts('sac30,4b sac48,4 sac72,4x'),
  },
  {
    id: 'pw_h90_rappel', chapter: 6, zone: 2,
    name: ['Encore les affiches', 'The Posters, Again'], line: ['Traverser sans déchirer. Ou en déchirant, tant pis.', 'Go through without tearing. Or tearing, never mind.'],
    map: draw(`100x18 .1,2,98,10 @3,10 .9,11,88,16 ^9,16,88,16 %12,5,17,12 □21,11,21,11 %25,3,29,8 ■33,2,33,15 %36,8,41,13 ■45,10,45,10 □48,2,48,15 %51,4,55,9 %59,5,64,12 □68,10,68,10 %72,3,76,8 ■79,2,79,15 □83,11,84,11 E95,10`),
    extra: beasts('mite47,6b mite70,6x'),
  },
  {
    id: 'pw_i90_rappel', chapter: 7, zone: 6,
    name: ['Encore les enseignes', 'The Signs, Again'], line: ['Le courant est rétabli. Hélas.', 'The power is back. Alas.'],
    map: draw(`98x18 .1,2,96,11 @3,11 .9,12,86,16 ^9,16,86,16 $8,11,8,11 :9,11,18,11 :18,7,18,11 :18,7,22,7 □25,10,28,10 ■31,10,32,10 $33,9,33,9 :34,9,40,9 :40,5,40,9 :40,5,43,5 ■45,2,45,15 #46,11,56,16 ▲49,10,50,10 △52,10,53,10 $57,10,57,10 :58,10,63,10 :63,10,63,12 :63,12,67,12 □70,2,70,15 ■73,9,73,9 □77,8,77,8 □80,2,80,7 ■83,11,83,11 E93,11`),
    extra: beasts('mite51,7b mite75,5x'),
  },
  {
    id: 'pw_j90_rappel', chapter: 8, zone: 7,
    name: ['Encore l’atelier', 'The Workshop, Again'], line: ['Colle fraîche. Ne pas s’appuyer.', 'Wet paste. Do not lean.'],
    map: draw(`100x18 .1,2,98,11 @3,11 .9,12,88,16 ^9,16,88,16 □12,12,13,12 C17,2,17,15 ■21,11,21,11 Z24,8,24,8 X27,2,27,15 C30,2,30,15 □34,11,34,11 ■38,9,38,9 □41,2,41,15 [44,12,49,12 ▲46,11,46,11 △48,11,48,11 C52,2,52,15 ■56,11,56,11 Z59,8,59,8 Y62,2,62,15 □65,10,65,10 ■69,9,70,9 ■74,2,74,15 □78,11,78,11 ■83,10,83,10 E95,11`),
    extra: beasts('sac36,4 sac54,4b sac67,4x'),
  },
  {
    id: 'pw_k90_rappel', chapter: 9, zone: 2,
    name: ['Encore la marge', 'The Margin, Again'], line: ['L’encre n’a pas eu le temps de sécher.', 'The ink never had time to dry.'],
    map: draw(`100x18 .1,2,98,10 @3,10 ~9,11,20,11 .9,12,20,15 ^9,15,20,15 .9,12,88,16 ^9,16,88,16 ■15,2,15,10 .21,11,88,11 =22,10,28,10 □32,10,32,10 ■36,9,36,9 ~40,11,49,11 #44,2,46,8 □49,2,49,10 ■53,10,53,10 =57,9,63,9 □60,2,60,8 □67,10,67,10 ■71,9,71,9 ~75,11,86,11 ■79,2,79,10 □83,2,83,10 E95,10`),
    extra: beasts('aiguille34,6 aiguille69,6b'),
  },
  {
    id: 'pw_l90_rappel', chapter: 10, zone: 8,
    name: ['Encore les renvois', 'The Footnotes, Again'], line: ['Voir plus haut. Puis plus bas. Puis plus haut.', 'See above. Then below. Then above.'],
    portals: ['B>!', 'A>!', 'C>!', 'C<', 'A<', 'B<'],
    map: draw(`92x18 .1,2,90,11 @3,11 .8,12,80,16 ^8,16,80,16 #22,1,23,17 #46,1,47,17 #68,1,69,17 ■12,12,13,12 □17,11,18,11 022,8,22,8 047,5,47,5 023,5,23,5 □27,12,27,12 ■31,11,31,11 □35,10,35,10 ■39,9,39,9 046,7,46,7 068,8,68,8 069,6,69,6 ■51,11,51,11 □55,10,55,10 ■59,2,59,15 □63,10,64,10 ■73,12,73,12 □77,11,77,11 E87,11`),
    extra: beasts('masque33,5 masque57,5'),
  },
  {
    id: 'pw_m90_rappel', chapter: 11, zone: 11,
    name: ['Encore le ciel', 'The Sky, Again'], line: ['Les étoiles sont en carton. La chute, non.', 'The stars are cardboard. The fall is not.'],
    map: draw(`100x18 .1,2,98,11 @3,11 .9,12,88,16 ^9,16,88,16 z12,9 □17,11,18,11 z22,9 z28,8 ■32,2,32,15 ■35,11,36,11 z40,8 z45,8 □49,11,50,11 ■54,10,55,10 z59,7 z64,7 ■68,2,68,15 z70,7 □75,11,76,11 z80,8 #84,12,99,17 E95,11`),
    extra: beasts('masque20,5 masque54,5'),
  },
  {
    id: 'pw_n90_rappel', chapter: 12, zone: 10,
    name: ['Encore le rideau', 'The Curtain, Again'], line: ['Après celui-là, on éteint vraiment.', 'After this one, the lights really go out.'],
    map: draw(`108x18 .1,1,106,12 @3,12 .9,13,96,16 ^9,16,96,16 +13,9 □19,12,20,12 +24,8 ■28,2,28,15 ■32,12,32,12 z36,9 □41,11,41,11 +45,7 +51,6 □55,2,55,15 ■58,12,58,12 =62,11,67,11 □71,11,71,11 z75,8 ■79,2,79,15 +82,7 +88,8 □93,12,93,12 E103,12`),
    extra: beasts('aiguille34,8 masque60,5'),
  },
];

/** What she can do by the end of a chapter. */
export const abilitiesOf = (chapter: number): LevelAbilities => ({ gravityFlip: false, dash: true, envers: true, freeze: chapter >= 9, doubleJump: false, slowTime: false, magnet: false, hacking: false });

export function encoreLevel(e: Encore): LevelData {
  const k = getLang() === 'en' ? 1 : 0;
  const { level } = compileAsciiRoom({ id: e.id, name: e.name[k], hint: '', map: e.map, extra: e.extra as never, portals: e.portals, x: 0, y: 0 } as never, e.zone);
  level.abilities = abilitiesOf(e.chapter);
  return level;
}
