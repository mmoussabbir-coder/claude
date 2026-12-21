// Solves the rooms of the Labo Cryo (the World Studio's freeze tutorial world) with the real engine and
// records the solutions, which cryoLab.test.ts replays.
//
//   npx tsx scripts/solve-cryo-lab.ts                 solve every room (with Cryo Freeze)
//   npx tsx scripts/solve-cryo-lab.ts --without       also show that no room can be crossed without it,
//                                                     even with a dash as in the game (chapter 9)
//                                                     (slow: a few minutes per room)
// The rooms as chapter 9 of the game are solved by scripts/solve-rooms.ts cryo.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCryoLabWorld } from '../src/game/worlds/cryoLabWorld';
import { solveRoom, type SolverMove } from '../src/game/roomSolver';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/game/worlds/cryoLabSolutions.json');
const without = process.argv.includes('--without');
const world = createCryoLabWorld();
const recorded: Record<string, SolverMove[]> = {};
let failures = 0;

for (const room of world.rooms) {
  const id = room.level.id;
  const res = solveRoom(room, { abilities: { freeze: true, dash: false, gravityFlip: false }, maxNodes: 30000 });
  const presses = res.moves.filter((m) => m.freeze).length;
  console.log(`${id.padEnd(20)} ${res.solved ? `solved in ${res.seconds.toFixed(1)} s, ${presses} press(es) of E` : `FAIL (furthest ${res.bestCol.toFixed(1)})`}`);
  if (res.solved) recorded[id] = res.moves;
  else failures++;
  if (without) {
    for (const dash of [false, true]) {
      const bare = solveRoom(room, { abilities: { freeze: false, dash, gravityFlip: false }, maxNodes: 15000 });
      const how = dash ? 'with a dash, without freeze' : 'without freeze';
      console.log(`${''.padEnd(20)} ${how}: ${bare.solved ? 'CROSSED — the room does not need it' : 'cannot be crossed'}`);
      if (bare.solved) failures++;
    }
  }
}
fs.writeFileSync(OUT, `${JSON.stringify(recorded, null, 0)}\n`);
console.log(`wrote ${path.relative(process.cwd(), OUT)}`);
process.exit(failures ? 1 : 0);
