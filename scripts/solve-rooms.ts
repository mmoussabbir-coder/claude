// Solves the rooms of a chapter with the real engine and records the solutions.
//
//   npx tsx scripts/solve-rooms.ts foundry            all rooms of chapter 5
//   npx tsx scripts/solve-rooms.ts abyss pw_h4_mur    some rooms of chapter 6 (others keep theirs)
//   npx tsx scripts/solve-rooms.ts abyss --measure    also measure how forgiving each path is
//   npx tsx scripts/solve-rooms.ts foundry --tolerance-only   only measure the recorded paths
//   npx tsx scripts/solve-rooms.ts archives --max=200000     a bigger search (default 50000 states)
//   npx tsx scripts/solve-rooms.ts cathedral --once   one arrival time, for rooms where nothing moves by itself
//   npx tsx scripts/solve-rooms.ts cathedral --fine   the exact search (chapters 1 to 4, 10 and 11 use a rougher one, see coarse)
//   npx tsx scripts/solve-rooms.ts abyss --coarse    the rougher search, for a chapter that uses the exact one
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
import { CH7_ROOMS } from '../src/game/worlds/centralRooms';
import { CH8_ROOMS } from '../src/game/worlds/archivesRooms';
import { CH9_ROOMS } from '../src/game/worlds/cryoLabWorld';
import { CH10_ROOMS } from '../src/game/worlds/glassCathedralWorld';
import { CH11_ROOMS } from '../src/game/worlds/observatoryWorld';
import { CH12_ROOMS } from '../src/game/worlds/mooringsWorld';
import { CH1_ROOMS, CH2_ROOMS, CH3_ROOMS, CH4_ROOMS } from '../src/game/worlds/protocolRooms';
import type { ChainedRoom } from '../src/game/worlds/asciiRooms';
import { compileWorldToContinuousPlayfield } from '../src/game/worldSchema';
import { solveRoom, timingTolerance, traceSolution, type SolveOptions, type SolverMove } from '../src/game/roomSolver';

const CHAPTERS: Record<string, { rooms: ChainedRoom[]; file: string; freeze?: boolean; coarse?: boolean; lowExit?: boolean; noFlip?: boolean }> = {
  // Chapter 1 sits on a fixed corridor, whose openings are on rows 3 to 5 (the first room ends lower).
  fall: { rooms: CH1_ROOMS.map((r) => ({ ...r, entry: 3, exit: r.id === 'pw_c1_eveil' ? 11 : 3 })), file: 'fallSolutions.json', coarse: true, noFlip: true },
  lab: { rooms: CH2_ROOMS, file: 'labSolutions.json', coarse: true, noFlip: true },
  core: { rooms: CH3_ROOMS, file: 'coreSolutions.json', coarse: true },
  zero: { rooms: CH4_ROOMS, file: 'zeroSolutions.json', coarse: true },
  foundry: { rooms: CH5_ROOMS, file: 'foundrySolutions.json' },
  abyss: { rooms: CH6_ROOMS, file: 'abyssSolutions.json' },
  central: { rooms: CH7_ROOMS, file: 'centralSolutions.json' },
  archives: { rooms: CH8_ROOMS, file: 'archivesSolutions.json' },
  cryo: { rooms: CH9_ROOMS, file: 'cryoChapterSolutions.json', freeze: true, lowExit: true },
  cathedral: { rooms: CH10_ROOMS, file: 'cathedralSolutions.json', coarse: true, lowExit: true },
  observatory: { rooms: CH11_ROOMS, file: 'observatorySolutions.json', coarse: true, lowExit: true },
  moorings: { rooms: CH12_ROOMS, file: 'mooringsSolutions.json', coarse: true, lowExit: true },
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
// --max=N: a bigger search, for rooms whose solution lies deeper, and to make sure a variant fails for
// good rather than for want of states.
const maxArg = args.find((a) => a.startsWith('--max='));
const maxNodes = maxArg ? Number(maxArg.slice('--max='.length)) : undefined;
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/game/worlds', chapter.file);
const world = createProtocolWorld();
const compiled = compileWorldToContinuousPlayfield(world, null);
const recorded: Record<string, SolverMove[]> = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
let failures = 0;

/** Writes one room's path at once, over the file as it is now: several runs can solve different rooms side by side. */
function save(id: string, moves: SolverMove[]): void {
  const now: Record<string, SolverMove[]> = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
  now[id] = moves;
  fs.writeFileSync(OUT, JSON.stringify(now, null, 0) + '\n');
}

for (const def of chapter.rooms) {
  if (want.size && !want.has(def.id)) continue;
  const room = world.rooms.find((r) => r.level.id === def.id)!;
  const region = compiled.regions.find((r) => r.id === def.id)!;
  const base: SolveOptions = {
    abilities: { dash: true, gravityFlip: !chapter.noFlip, freeze: !!chapter.freeze },
    maxNodes: maxNodes ?? 50000,
    coarse: (chapter.coarse || args.includes('--coarse')) && !args.includes('--fine'),
    worldCol0: region.localCol0,
    worldRow0: region.localRow0,
    // Chapters 9 to 12 give the lowest open row of an exit, the other chapters the highest.
    exitRow: room.level.entities.some((e) => e.kind === 'exit') ? undefined : chapter.lowExit ? def.exit : def.exit + 1,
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
  for (const startDelay of args.includes('--once') ? [0] : [0, 80, 160]) {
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
    if (startDelay === 0) save(def.id, res.moves);
    let line =
      `delay ${startDelay}: ${res.seconds.toFixed(1)} s, ${res.explored} states — switch ×${trace.switchToggles}, belt ${trace.beltFrames}f, ` +
      `platform ${trace.platformFrames}f, dashes ${trace.dashes}, flips ${trace.flips}, crystals ${trace.crystals}, springs ${trace.springs}, ` +
      `dreams ${trace.dreams}, arrows ${trace.arrows}, tesla ${trace.teslaRides}, glue ${trace.glueFrames}f`;
    if (measure && startDelay === 0) {
      const tol = timingTolerance(room, opts, res.moves);
      line += ` | tolerance ±2f ${(tol.at2 * 100).toFixed(0)}%, ±4f ${(tol.at4 * 100).toFixed(0)}%`;
    }
    report.push(line);
  }
  console.log(`${def.id}\n  ${report.join('\n  ')}`);
}

console.log(failures ? `\n${failures} room(s) not solved` : '\nall rooms solved');
process.exitCode = failures ? 1 : 0;
