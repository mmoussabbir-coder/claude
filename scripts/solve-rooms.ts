// Solves the rooms of a chapter with the real engine and records the solutions.
//
//   npx tsx scripts/solve-rooms.ts foundry            all rooms of chapter 5
//   npx tsx scripts/solve-rooms.ts abyss pw_h4_mur    some rooms of chapter 6 (others keep theirs)
//   npx tsx scripts/solve-rooms.ts abyss --measure    also measure how forgiving each path is
//   npx tsx scripts/solve-rooms.ts foundry --tolerance-only   only measure the recorded paths
//
// For each room it searches a path from the entrance at three arrival times (moving platforms and
// tempo blocks are periodic), checks the path replays exactly, reports which mechanics the path really
// used (so a room that can be skipped around shows up), and writes the chapter's solutions file, which
// the tests replay. With --measure it also reports the timing tolerance of the path found (see
// timingTolerance in roomSolver.ts): the lower, the more exact the inputs must be.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createProtocolWorld } from '../src/game/worlds/protocolWorld';
import { CH5_ROOMS } from '../src/game/worlds/foundryRooms';
import { CH6_ROOMS } from '../src/game/worlds/abyssRooms';
import { CH7_ROOMS } from '../src/game/worlds/finaleRooms';
import { CH8_ROOMS } from '../src/game/worlds/cryoAbyssRooms';
import type { ChainedRoom } from '../src/game/worlds/asciiRooms';
import { compileWorldToContinuousPlayfield } from '../src/game/worldSchema';
import { solveRoom, timingTolerance, traceSolution, type SolveOptions, type SolverMove } from '../src/game/roomSolver';

const CHAPTERS: Record<string, { rooms: ChainedRoom[]; file: string; freeze?: boolean }> = {
  foundry: { rooms: CH5_ROOMS, file: 'foundrySolutions.json' },
  abyss: { rooms: CH6_ROOMS, file: 'abyssSolutions.json' },
  finale: { rooms: CH7_ROOMS, file: 'finaleSolutions.json' },
  cryo: { rooms: CH8_ROOMS, file: 'cryoAbyssSolutions.json', freeze: true },
};

const args = process.argv.slice(2);
const chapter = CHAPTERS[args[0]];
if (!chapter) {
  console.error(`usage: solve-rooms.ts <${Object.keys(CHAPTERS).join('|')}> [room ids] [--measure]`);
  process.exit(2);
}
const measure = args.includes('--measure');
const toleranceOnly = args.includes('--tolerance-only');
const want = new Set(args.slice(1).filter((a) => !a.startsWith('--')));
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/game/worlds', chapter.file);
const world = createProtocolWorld();
const compiled = compileWorldToContinuousPlayfield(world, null);
const recorded: Record<string, SolverMove[]> = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
let failures = 0;

for (const def of chapter.rooms) {
  if (want.size && !want.has(def.id)) continue;
  const room = world.rooms.find((r) => r.level.id === def.id)!;
  const region = compiled.regions.find((r) => r.id === def.id)!;
  const hasPickup = room.level.entities.some((e) => e.kind === 'ability_pickup' && e.abilityKey === 'freeze');
  const base: SolveOptions = {
    abilities: {
      dash: true,
      gravityFlip: true,
      ...(chapter.freeze && !hasPickup ? { freeze: true } : {}),
    },
    maxNodes: chapter.freeze ? 90000 : 50000,
    worldCol0: region.localCol0,
    worldRow0: region.localRow0,
    exitRow: room.level.entities.some((e) => e.kind === 'exit') ? undefined : def.exit + 1,
  };
  if (toleranceOnly) {
    const moves = recorded[def.id];
    if (!moves) {
      console.log(`${def.id}: no recorded path`);
      continue;
    }
    const tol = timingTolerance(room, base, moves);
    console.log(`${def.id.padEnd(24)} ±2f ${(tol.at2 * 100).toFixed(0).padStart(3)}%   ±4f ${(tol.at4 * 100).toFixed(0).padStart(3)}%`);
    continue;
  }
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
    let line =
      `delay ${startDelay}: ${res.seconds.toFixed(1)} s, ${res.explored} states — switch ×${trace.switchToggles}, belt ${trace.beltFrames}f, ` +
      `platform ${trace.platformFrames}f, dashes ${trace.dashes}, flips ${trace.flips}, crystals ${trace.crystals}, springs ${trace.springs}, ` +
      `dreams ${trace.dreams}, arrows ${trace.arrows}, freeze ×${trace.freezes}, piston ×${trace.pistonLaunches}, ` +
      `iceH2O ${trace.frozenWaterFrames}f, glass ${trace.glassFrames}f, sticky ${trace.stickyFrames}f, kinetic ×${trace.kineticTriggers}`;
    if (measure && startDelay === 0) {
      const tol = timingTolerance(room, opts, res.moves);
      line += ` | tolerance ±2f ${(tol.at2 * 100).toFixed(0)}%, ±4f ${(tol.at4 * 100).toFixed(0)}%`;
    }
    report.push(line);
  }
  console.log(`${def.id}\n  ${report.join('\n  ')}`);
}

if (!toleranceOnly) fs.writeFileSync(OUT, JSON.stringify(recorded, null, 0) + '\n');
console.log(failures ? `\n${failures} room(s) not solved` : '\nall rooms solved');
process.exitCode = failures ? 1 : 0;
