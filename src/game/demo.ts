// The free demo: the first four chapters of the campaign, with their own ending.
// Built with GP_DEMO=1 (npm run build:demo); without it nothing here is used and the game is complete.

import type { ZoneId } from './types';

declare const __GP_DEMO__: boolean | undefined;

export const IS_DEMO: boolean = typeof __GP_DEMO__ !== 'undefined' && __GP_DEMO__ === true;

declare const __GP_FRIENDS__: boolean | undefined;

/** The version sent to friends (npm run build:friends): the whole game and its multiplayer, without the editor and the
 *  level codes, and with a way to say what they think. */
export const IS_FRIENDS: boolean = typeof __GP_FRIENDS__ !== 'undefined' && __GP_FRIENDS__ === true;

/** Neither the editor nor shared levels. */
export const GAME_ONLY = IS_DEMO || IS_FRIENDS;

/** Chapters in the demo. */
export const DEMO_CHAPTERS = 4;

/** Address of the game's Steam page. Empty until the page exists: the "wishlist" button then stays hidden. */
export const STEAM_PAGE_URL = '';

/** The chapters only the full game has, shown at the end of the demo. demo.test.ts checks them against the campaign. */
export const FULL_GAME_CHAPTERS: ReadonlyArray<{
  index: 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
  zone: ZoneId;
  title: readonly [string, string];
  rooms: number;
}> = [
  { index: 5, zone: 5, title: ['L’Imprimerie', 'The Print Works'], rooms: 13 },
  { index: 6, zone: 2, title: ['Les Palissades', 'The Hoardings'], rooms: 13 },
  { index: 7, zone: 6, title: ['Les Enseignes', 'The Signs'], rooms: 13 },
  { index: 8, zone: 7, title: ['Le Guichet', 'The Box Office'], rooms: 14 },
  { index: 9, zone: 2, title: ['La Marge', 'The Margin'], rooms: 16 },
  { index: 10, zone: 8, title: ['Les Renvois', 'The Footnotes'], rooms: 15 },
  { index: 11, zone: 11, title: ['Les Astérisques', 'The Asterisks'], rooms: 14 },
  { index: 12, zone: 10, title: ['La Corde', 'The Rope'], rooms: 15 },
];
