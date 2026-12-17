// Tries the rooms of a chapter one by one, each alone (not placed in the campaign), while they are being
// designed: solves each with the real engine and reports what the path found really used.
//
//   npx tsx scripts/try-rooms.ts central                 every room of chapter 7
//   npx tsx scripts/try-rooms.ts central pw_i3_roche     some rooms
//   npx tsx scripts/try-rooms.ts central --without=$     also solve each room with those map characters
//                                                        turned into air: it must FAIL, or the room can be
//                                                        finished without what it teaches
//   npx tsx scripts/try-rooms.ts central --measure       also measure how exact the inputs must be
//
// Once the chapter is placed in the campaign, scripts/solve-rooms.ts proves it in place and records the
// solutions the tests replay.

import { compileAsciiRoom, type ChainedRoom } from '../src/game/worlds/asciiRooms';
import { CH5_ROOMS } from '../src/game/worlds/foundryRooms';
import { CH6_ROOMS } from '../src/game/worlds/abyssRooms';
import { CH7_ROOMS } from '../src/game/worlds/centralRooms';
import { solveRoom, timingTolerance, traceSolution, type SolveOptions } from '../src/game/roomSolver';

const CHAPTERS: Record<string, ChainedRoom[]> = { foundry: CH5_ROOMS, abyss: CH6_ROOMS, central: CH7_ROOMS };

const args = process.argv.slice(2);
const rooms = CHAPTERS[args[0]];
if (!rooms) {
  console.error(`usage: try-rooms.ts <${Object.keys(CHAPTERS).join('|')}> [room ids] [--without=<chars>] [--measure]`);
  process.exit(2);
}
const measure = args.includes('--measure');
const without = args.find((a) => a.startsWith('--without='))?.slice('--without='.length) ?? '';
const want = new Set(args.slice(1).filter((a) => !a.startsWith('--')));

/** A map with the given characters removed: a wire in the rock stays rock, Mag-Grip becomes plain floor. */
function strip(map: string[], chars: string): string[] {
  return map.map((line) => [...line].map((ch) => (chars.includes(ch) ? (ch === ';' || ch === 'S' ? '#' : '.') : ch)).join(''));
}

let failures = 0;
for (const def of rooms) {
  if (want.size && !want.has(def.id)) continue;
  const opts: SolveOptions = { abilities: { dash: true, gravityFlip: true }, maxNodes: 40000, exitRow: def.exit + 1 };
  const room = compileAsciiRoom({ ...def, x: 0, y: 0 }, 6);
  const res = solveRoom(room, opts);
  if (!res.solved) {
    failures++;
    console.log(`${def.id}: FAIL — furthest (${res.bestCol.toFixed(1)}, ${res.bestRow.toFixed(1)}), ${res.explored} states, ${(res.ms / 1000).toFixed(1)} s`);
    continue;
  }
  const tr = traceSolution(room, opts, res.moves);
  let line =
    `${def.id}: ${res.seconds.toFixed(1)} s of play, ${res.explored} states — tesla ${tr.teslaRides}, glue ${tr.glueFrames}f, dashes ${tr.dashes}, ` +
    `crumble/beat: switch ${tr.switchToggles}, springs ${tr.springs}, arrows ${tr.arrows}${tr.reached ? '' : ' (does not replay!)'}`;
  if (measure) {
    const tol = timingTolerance(room, opts, res.moves);
    line += ` | tolerance ±2f ${(tol.at2 * 100).toFixed(0)}%, ±4f ${(tol.at4 * 100).toFixed(0)}%`;
  }
  console.log(line);
  if (without) {
    const bare = compileAsciiRoom({ ...def, map: strip(def.map, without), x: 0, y: 0 }, 6);
    const skip = solveRoom(bare, { ...opts, maxNodes: 12000 });
    console.log(skip.solved ? `  !! also finished WITHOUT "${without}" (${skip.seconds.toFixed(1)} s): the room can be skipped around` : `  ok: impossible without "${without}"`);
    if (skip.solved) failures++;
  }
}
process.exitCode = failures ? 1 : 0;
