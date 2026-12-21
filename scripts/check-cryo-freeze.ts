// Shows that no room of the Labo Cryo (chapter 9) can be crossed without Cryo Freeze, with the dash and the
// gravity flip Nova has by then. A room crossed here does not need its idea: change it.
//
//   npx tsx scripts/check-cryo-freeze.ts                 every room (slow: a few minutes per room)
//   npx tsx scripts/check-cryo-freeze.ts pw_k5_ilots     some rooms (run several side by side to go faster)
//
// The paths that do cross them, with the freeze, are recorded by scripts/solve-rooms.ts cryo.

import { createProtocolWorld } from '../src/game/worlds/protocolWorld';
import { CH9_ROOMS } from '../src/game/worlds/cryoLabWorld';
import { compileWorldToContinuousPlayfield } from '../src/game/worldSchema';
import { solveRoom } from '../src/game/roomSolver';

const want = new Set(process.argv.slice(2));
const world = createProtocolWorld();
const compiled = compileWorldToContinuousPlayfield(world, null);
let failures = 0;

for (const def of CH9_ROOMS) {
  if (want.size && !want.has(def.id)) continue;
  const room = world.rooms.find((r) => r.level.id === def.id)!;
  const region = compiled.regions.find((r) => r.id === def.id)!;
  // Without the freeze module lying in the first room either.
  const bare = { ...room, level: { ...room.level, entities: room.level.entities.filter((e) => e.kind !== 'ability_pickup') } };
  const res = solveRoom(bare, {
    abilities: { dash: true, gravityFlip: true, freeze: false },
    maxNodes: 15000,
    worldCol0: region.localCol0,
    worldRow0: region.localRow0,
    exitRow: room.level.entities.some((e) => e.kind === 'exit') ? undefined : def.exit,
  });
  console.log(`${def.id.padEnd(24)} without freeze: ${res.solved ? 'CROSSED — the room does not need it' : `cannot be crossed (furthest column ${res.bestCol.toFixed(1)} of ${room.level.cols}, ${res.explored} states)`}`);
  if (res.solved) failures++;
}
process.exitCode = failures ? 1 : 0;
