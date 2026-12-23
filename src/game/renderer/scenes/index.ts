// The pictures of the story, on a 1600 × 900 board. Some are films of a few seconds: `age` runs them.

import { span, type C } from '../stagecraft';
import { door } from './door';
import { daylight, everybody, rowA, trieste } from './ends';
import { ghostLight, shadeOn, tornPage } from './lamp';
import { lever } from './lever';
import { asItWas, shadow } from './shadows';
import { workshop } from './shop';
import { street } from './street';

export type Scene = 'lever' | 'atelier' | 'rue' | 'peinte' | 'ombre_loin' | 'ombre_falot' | 'ombre_pelagie' | 'ombre_anselme' | 'ombre_miette' | 'ombre_vrai' | 'servante' | 'abat_jour' | 'page' | 'porte' | 'porte_ouverte' | 'dame' | 'jour' | 'rang_a' | 'trieste' | 'tous';
export const SCENES: Record<Scene, (c: C, t: number, age: number) => void> = {
  lever,
  atelier: workshop,
  rue: (c, t) => street(c, t, 0),
  peinte: (c, t, age) => street(c, t, span(age, 0.2, 1.8)),
  ombre_loin: (c, t, age) => shadow(c, t, age, 'loin'),
  ombre_falot: (c, t, age) => shadow(c, t, age, 'falot'),
  ombre_pelagie: (c, t, age) => shadow(c, t, age, 'pelagie'),
  ombre_anselme: (c, t, age) => shadow(c, t, age, 'anselme'),
  ombre_miette: (c, t, age) => shadow(c, t, age, 'miette'),
  ombre_vrai: asItWas,
  servante: ghostLight,
  abat_jour: shadeOn,
  page: tornPage,
  porte: (c, t, age) => door(c, t, 0, false, age),
  porte_ouverte: (c, t, age) => door(c, t, span(age, 0, 1.8), true, age),
  dame: (c, t) => door(c, t, 1, true),
  jour: daylight,
  rang_a: rowA,
  trieste,
  tous: everybody,
};
