// The whole round, in order.
import type { Room } from '../sim/world.ts';
import { ROOMS as CH1, WORDS as W1 } from './ch1.ts';
import { CH2 } from './ch2.ts';
import { CH3 } from './ch3.ts';
import { CH4 } from './ch4.ts';
export const ROOMS: Room[] = [...CH1, ...CH2, ...CH3, ...CH4];
export const CHAPTERS: { name: [string, string]; first: string }[] = [{ name: ['Le dernier soir', 'The last evening'], first: '1-1' }, { name: ['La route', 'The road'], first: '2-1' }, { name: ['La forêt', 'The forest'], first: '3-1' }, { name: ['Le premier train', 'The first train'], first: '4-1' }];
export const chapterOf = (id: string): number => Number(id.split('-')[0]);
/** Where his thoughts come, once, when he has stopped. */
/** Said before the first blow, as long as none has landed; then how many are left. */
export const BOSS_WORDS = {
  plough: { fr: 'Il dort au volant ! [dive] sous la neige, laisse-le passer, puis jaillis derrière et sonne sa cloche.', en: 'He is asleep at the wheel! [dive] under the snow, let him pass, then burst out behind and ring his bell.' },
  owl: { fr: 'Sous la neige, elle ne voit rien : elle fonce au bruit et reste coincée. Esquive, puis [dive] sur elle.', en: 'Under the snow she sees nothing: she strikes at the sound and gets stuck. Dodge, then [dive] into her.' },
  left: { fr: ['', 'Encore une fois.', 'Encore deux fois.'], en: ['', 'Once more.', 'Twice more.'] },
};
export const WORDS: { room: string; x: number; to: number; fr: string; en: string }[] = [...W1,
  { room: '2-1', x: 0, to: 14, fr: 'La neige a gelé. Il faut tomber dessus : saute, puis [dive] vers le bas.', en: 'The snow has frozen. Fall on it: jump, then [dive] downward.' },
  { room: '2-4', x: 0, to: 6, fr: 'La route est coupée. Pas la tournée.', en: 'The road is cut. The round is not.' },
  { room: '2-6', x: 0, to: 10, fr: 'Une lampe, là-bas, à la gare. Elle s’éteint tard.', en: 'A lamp, over there, at the station. It goes out late.' },
  { room: '3-1', x: 0, to: 9, fr: 'Elle est légère, celle-ci. Elle tombe dès qu’on la touche.', en: 'This one is light. It falls as soon as you touch it.' },
  { room: '3-2', x: 0, to: 8, fr: 'On me regarde. Sous un sapin ou sous la neige, elle me perd.', en: 'I am being watched. Under a fir or under the snow, she loses me.' },
  { room: '4-1', x: 0, to: 14, fr: 'Le vent du col. Sous la neige, il n’existe pas.', en: 'The wind of the pass. Under the snow it does not exist.' },
  { room: '4-5', x: 0, to: 12, fr: 'Le train. Il ne doit pas arriver avant moi.', en: 'The train. It must not get there before me.' },
];
