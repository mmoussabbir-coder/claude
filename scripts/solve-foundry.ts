// Solves every room of chapter 5 (La Fonderie) with the real engine and records the solutions.
//
//   npx tsx scripts/solve-foundry.ts            all rooms
//   npx tsx scripts/solve-foundry.ts pw_g7_...  some rooms (others keep their recorded solution)
//
// For each room it searches a path from the entrance at three arrival times (moving platforms are
// periodic), checks the path replays exactly, reports which mechanics the path really used (so a room
// that can be skipped around shows up), and writes src/game/worlds/foundrySolutions.json, which the
// tests replay (foundry.test.ts).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createProtocolWorld } from '../src/game/worlds/protocolWorld';
import { CH5_ROOMS } from '../src/game/worlds/foundryRooms';
import { compileWorldToContinuousPlayfield } from '../src/game/worldSchema';
import { solveRoom, traceSolution, type SolveOptions, type SolverMove } from '../src/game/roomSolver';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/game/worlds/foundrySolutions.json');
const want = new Set(process.argv.slice(2));
const world = createProtocolWorld();
const compiled = compileWorldToContinuousPlayfield(world, null);
const recorded: Record<string, SolverMove[]> = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
let failures = 0;

for (const def of CH5_ROOMS) {
  if (want.size && !want.has(def.id)) continue;
  const room = world.rooms.find((r) => r.level.id === def.id)!;
  const region = compiled.regions.find((r) => r.id === def.id)!;
  const base: SolveOptions = {
    abilities: { dash: true, gravityFlip: true },
    maxNodes: 50000,
    worldCol0: region.localCol0,
    worldRow0: region.localRow0,
    exitRow: room.level.entities.some((e) => e.kind === 'exit') ? undefined : def.exit + 1,
  };
  const report: string[] = [];
  for (const startDelay of [0, 80, 160]) {
    const opts = { ...base, startDelay };
    const res = solveRoom(room, opts);
    if (!res.solved) {
      report.push(`delay ${startDelay}: FAIL (furthest ${res.bestCol.toFixed(1)}, ${res.bestRow.toFixed(1)}; ${res.explored} states)`);
      failures++;
      break;
    }
    const trace = traceSolution(room, opts, res.moves);
    if (!trace.reached) {
      report.push(`delay ${startDelay}: path does not replay`);
      failures++;
      break;
    }
    if (startDelay === 0) recorded[def.id] = res.moves;
    report.push(
      `delay ${startDelay}: ${res.seconds.toFixed(1)} s, ${res.explored} states — switch ×${trace.switchToggles}, belt ${trace.beltFrames}f, platform ${trace.platformFrames}f, dashes ${trace.dashes}, flips ${trace.flips}, crystals ${trace.crystals}, springs ${trace.springs}`
    );
  }
  console.log(`${def.id}\n  ${report.join('\n  ')}`);
}

fs.writeFileSync(OUT, JSON.stringify(recorded, null, 0) + '\n');
console.log(failures ? `\n${failures} room(s) not solved` : '\nall rooms solved');
process.exitCode = failures ? 1 : 0;
