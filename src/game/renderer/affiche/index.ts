// The look of the game, "Le Tirage": see docs/styles/affiche.md. The renderer wears it in chapters 5 to 8.

import * as things from './things';
import * as tiles from './tiles';
import { drawNovaLayer } from './frame';

export { renderPoster, drawChips, drawWords, copyNumber } from './frame';
export { setCards } from './cards';

/** Printed versions of the renderer's own methods, by name. */
const REPLACED = [
  'drawSpikeTile', 'drawCrackedWallTile', 'drawFallTile', 'drawBeatBlockTile', 'drawWindTurbineTile',
  'drawDashCrystalVisual', 'drawGravityCrystalVisual', 'drawGravChargeCue', 'drawCheckpointVisual', 'drawShardOrKeyVisual',
  'drawStoryProp', 'drawReadPrompt',
] as const;

const TILES = [
  'drawOneWayTile', 'drawThinSolidTile', 'drawConveyorTile', 'drawSwitchBlockTile', 'drawSwitchTriggerTile', 'drawCryoGlassTile',
  'drawCryoPistonTile', 'drawCryoPistonShaft', 'drawPlatformVisual', 'drawLiquidTile', 'drawLaserGateTile', 'drawElectroWallTile',
  'drawBouncePadTile', 'drawTurboBumperTile', 'drawKineticMemTile', 'drawDreamBlockTile', 'drawStarTile', 'drawPortalTile',
  'drawWiringLayer', 'drawTeslaNodeTile', 'drawAbilityCapsule', 'drawExitPortal',
] as const;

/** What the poster look puts in place of the renderer's own methods, by name. */
export const POSTER_METHODS: Record<string, unknown> = {
  ...Object.fromEntries(REPLACED.map((n) => [n, things[n]])),
  ...Object.fromEntries(TILES.map((n) => [n, tiles[n]])),
  drawPlayerLayer: drawNovaLayer,
};
