// Reads every room and says what doesn't hold together: npx tsx souffle/src/levels/check.ts [room id, to see it]
import { Cell } from '../core/types.ts';
import { createSim, knownKinds } from '../sim/index.ts';
import { ROOMS } from './index.ts';

/** Things that only the picture knows. */
const SEEN = new Set(['window', 'tongs', 'coolpipe', 'goblet', 'oven', 'screen', 'furnace', 'pipe', 'bigdoor', 'farTongs', 'hooks', 'mug']);
const bad: string[] = [];
const by = new Map(ROOMS.map((r) => [r.id, r]));
for (const r of ROOMS) {
  const say = (s: string) => bad.push(`${r.id}: ${s}`);
  const w = r.map[0].length, h = r.map.length;
  r.map.forEach((row, y) => { if (row.length !== w) say(`row ${y} is ${row.length} long, not ${w}`); });
  const air = (x: number, y: number) => '.~%|-'.includes(r.map[y]?.[x] ?? '#');
  if (!air(r.start.x, r.start.y)) say('the start is in something solid');
  if (air(r.start.x, r.start.y + 1)) say('nothing under the start');
  // Openings of the border that are no exit, and exits that are closed.
  const open = { left: [] as number[], right: [] as number[], up: [] as number[], down: [] as number[] };
  for (let y = 0; y < h; y++) { if (air(0, y)) open.left.push(y); if (air(w - 1, y)) open.right.push(y); }
  for (let x = 0; x < w; x++) { if (air(x, 0)) open.up.push(x); }
  for (const e of r.exits) {
    for (let i = e.from; i <= e.to; i++) if (!open[e.side].includes(i) && e.side !== 'down') say(`exit ${e.side} ${i} is closed`);
    const to = by.get(e.room);
    if (!to) say(`exit to ${e.room}, which isn't there`);
    else {
      const ok = '.~'.includes(to.map[e.at.y]?.[e.at.x] ?? '#') && !'.~'.includes(to.map[e.at.y + 1]?.[e.at.x] ?? '.');
      if (!ok) say(`arrives in ${e.room} at ${e.at.x},${e.at.y}: not a floor`);
      if (!to.exits.some((b) => b.room === r.id)) say(`no way back from ${e.room}`);
    }
  }
  for (const side of ['left', 'right'] as const) for (const i of open[side]) if (!r.exits.some((e) => e.side === side && i >= e.from && i <= e.to)) say(`open border ${side} ${i} with no exit`);
  const kinds = new Set(knownKinds());
  for (const t of r.things) {
    if (!kinds.has(t.kind) && !SEEN.has(t.kind)) say(`nobody knows a "${t.kind}"`);
    if (['brazier', 'gather', 'receiver', 'breath'].includes(t.kind) && !'.'.includes(r.map[Math.floor(t.y)]?.[Math.floor(t.x)] ?? '#')) say(`${t.kind} at ${t.x},${t.y} is inside something`);
    if (t.kind === 'brazier' && !'#I=%/\\'.includes(r.map[Math.floor(t.y) + 1]?.[Math.floor(t.x)] ?? '.')) say(`brazier at ${t.x},${t.y} has no floor`);
  }
  // Slopes: a foot and a head that meet the ground.
  r.map.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== '/' && c !== '\\') return;
    if (air(x, y + 1)) say(`slope at ${x},${y} floats`);
    if (!air(x, y - 1)) say(`slope at ${x},${y} is covered`);
  }));
  const sim = createSim(r);
  for (let k = 0; k < 240; k++) sim.step({ x: 0, y: 0, jump: false, turn: false });
  if (!sim.me.alive || !sim.me.grounded) say('she can’t stand still at the start');
  void Cell;
}
const show = by.get(process.argv[2] ?? '');
if (show) {
  const w = show.map[0].length;
  console.log(`${show.id}  ${show.name[1]}  ${w}x${show.map.length}`);
  console.log('    ' + Array.from({ length: w }, (_, i) => (i % 10 ? ' ' : String(i / 10))).join('') + '\n    ' + Array.from({ length: w }, (_, i) => i % 10).join(''));
  show.map.forEach((row, y) => {
    const o = [...row];
    for (const t of show.things) if (Math.floor(t.y) === y && o[Math.floor(t.x)] === '.') o[Math.floor(t.x)] = t.kind[0];
    if (show.start.y === y) o[show.start.x] = '@';
    console.log(String(y).padStart(3) + ' ' + o.join(''));
  });
}
console.log(bad.length ? bad.join('\n') : `${ROOMS.length} rooms hold together`);
if (bad.length) process.exitCode = 1;
