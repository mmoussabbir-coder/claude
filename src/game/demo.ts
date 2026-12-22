// The free demo: the first four chapters of the campaign, with their own ending.
// Built with GP_DEMO=1 (npm run build:demo); without it nothing here is used and the game is complete.

import type { ZoneId } from './types';

declare const __GP_DEMO__: boolean | undefined;

export const IS_DEMO: boolean = typeof __GP_DEMO__ !== 'undefined' && __GP_DEMO__ === true;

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
  { index: 5, zone: 5, title: ['La Fonderie', 'The Foundry'], rooms: 15 },
  { index: 6, zone: 2, title: ['L’Abîme', 'The Abyss'], rooms: 15 },
  { index: 7, zone: 6, title: ['La Centrale', 'The Power Plant'], rooms: 15 },
  { index: 8, zone: 7, title: ['Les Archives', 'The Archives'], rooms: 15 },
  { index: 9, zone: 2, title: ['Labo Cryo', 'Cryo Lab'], rooms: 16 },
  { index: 10, zone: 8, title: ['La Cathédrale de Verre', 'The Glass Cathedral'], rooms: 16 },
  { index: 11, zone: 11, title: ['L’Observatoire', 'The Observatory'], rooms: 20 },
  { index: 12, zone: 10, title: ['Les Amarres', 'The Moorings'], rooms: 20 },
];
