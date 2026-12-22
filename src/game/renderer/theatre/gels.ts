// The lighting plot. The set is always the same pale card: a chapter only changes the gels in front of the lamps.
// One rule for the whole game: nothing is painted but what kills (red lacquer) and what lives (Nova's yellow shade, brass).

import type { ZoneId } from '../../types';

export type Motif = 'shaft' | 'screens' | 'furnace' | 'sky' | 'flies' | 'columns';

export interface Gel {
  motif: Motif;
  /** Back cloth: far from the cloth lamps, and right against them. */
  skyDark: string;
  skyGlow: string;
  /** Painted flats, from the farthest to the nearest. */
  flats: [string, string, string];
  /** Shadow colour on the flats. */
  shade: string;
  /** The card the walls are made of, under this chapter's light. */
  card: string;
  cardShade: string;
  /** Colour of the house light on everything the lamp does not reach (multiplied). */
  dim: string;
  /** Light in the glass (ice, windows). */
  glass: string;
  /** 1: lit from above; -1: from the footlights. */
  key: 1 | -1;
}

export const RED = '#c8281f';
export const RED_DARK = '#7a1512';
export const RED_LIGHT = '#ff6a4d';
export const YELLOW = '#f4b62c';
export const YELLOW_DARK = '#a8691a';
export const YELLOW_LIGHT = '#ffdc78';
export const BRASS = '#c79a4b';
export const BRASS_DARK = '#6d4c22';
export const BRASS_LIGHT = '#f6dc9c';
export const BULB = '#fff3d2';
export const INK = '#17151a';
export const WOOD = '#dcc09a';
export const WOOD_DARK = '#8d6a4a';

const G = (motif: Motif, skyDark: string, skyGlow: string, flats: [string, string, string], shade: string, card: string, cardShade: string, dim: string, glass: string, key: 1 | -1 = 1): Gel => ({ motif, skyDark, skyGlow, flats, shade, card, cardShade, dim, glass, key });

export const GELS: Record<ZoneId, Gel> = {
  // Shadows never are a darker version of the light: they lean to the other side of the wheel.
  // 1 The Fall: steel blue, very cold, the lamp is the only warm thing.
  0: G('shaft', '#0a2038', '#cfe6ea', ['#86b0c2', '#457493', '#214a69'], '#05142a', '#e9e8dd', '#8496a2', '#a2bfce', '#cdeaf4'),
  // 2 The Lab: mercury light, green towards teal.
  1: G('screens', '#10292c', '#e9f0c6', ['#b9cba2', '#6d927c', '#2f534f'], '#071a1e', '#ecebd8', '#8c9c8c', '#b3c8b2', '#dcefd2'),
  // 9 Cryo / 6 Abyss
  2: G('shaft', '#0b1e33', '#a5c9de', ['#6e95b4', '#43688a', '#27445f'], '#06121f', '#dbe0e0', '#7f90a0', '#9ab4cc', '#c8e4f4'),
  // 3 The Core: footlights, amber from below, plum above.
  3: G('furnace', '#1f1130', '#ffb45c', ['#eba05a', '#8c4d63', '#3d2652'], '#140923', '#f4e0c4', '#a88078', '#cfa78a', '#ffd9b0', -1),
  // 4 Point Zero: a black box, one white lamp, a painted sky.
  4: G('sky', '#0a0c16', '#3d4a68', ['#5b6678', '#384152', '#222936'], '#04050c', '#eceae4', '#7e828c', '#a4abbc', '#dfe8f0'),
  5: G('furnace', '#1b1511', '#d3a05a', ['#94683c', '#5c4029', '#352519'], '#0e0a07', '#e6d8c0', '#96805f', '#bda488', '#ecd9b0', -1),
  6: G('screens', '#141d24', '#c9c08a', ['#7f8a80', '#4f5b5c', '#2f393d'], '#0a0f13', '#dfdccb', '#85897f', '#a8b4ae', '#e6e4c0'),
  7: G('columns', '#1d1720', '#d8c4a4', ['#97826f', '#645348', '#3b302f'], '#0e0b10', '#e4dac6', '#94846f', '#b9a698', '#efe2c2'),
  8: G('columns', '#231a22', '#f0c58a', ['#b98d6c', '#7c5a51', '#4a3539'], '#120c12', '#eadcc6', '#9c8272', '#c6aa9c', '#ffe2b0'),
  9: G('shaft', '#06211f', '#a9d3b2', ['#6b9c86', '#3f6e63', '#234742'], '#04120f', '#dbe0cf', '#7f9585', '#9cbcae', '#cdeed8'),
  // 12 The Moorings: the fly floor at first light, rose on indigo.
  10: G('flies', '#251f3e', '#ffcaa4', ['#d99b92', '#8a6382', '#463a60'], '#120e26', '#f1e3d9', '#a48c9a', '#c7adb6', '#ffe0d0'),
  11: G('sky', '#0c1020', '#6d6a86', ['#6a6a84', '#434560', '#282b40'], '#05070f', '#e2ddd8', '#84818f', '#a3a4ba', '#e6e2f4'),
};

export const rgb = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
export function mix(a: string, b: string, t: number): string {
  const p = rgb(a);
  const q = rgb(b);
  const h = (i: number) => Math.round(p[i] + (q[i] - p[i]) * t).toString(16).padStart(2, '0');
  return `#${h(0)}${h(1)}${h(2)}`;
}
export function rgba(hex: string, a: number): string {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${a.toFixed(3)})`;
}
