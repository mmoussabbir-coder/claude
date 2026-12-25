// Prints the numbers of TUNING.md, measured by playing: npx tsx souffle/src/sim/measure.ts
import type { Input, RoomSpec, ThingSpec } from '../core/types.ts';
import { createSim, type World } from './index.ts';

export function box(w: number, h: number, edit?: (g: string[][]) => void, things: ThingSpec[] = [], chapter = 1): RoomSpec {
  const g = Array.from({ length: h }, (_, r) => Array.from({ length: w }, (_, c) => (r === 0 || r === h - 1 || c === 0 || c === w - 1 ? '#' : '.')));
  edit?.(g);
  return { id: 'measure', name: ['', ''], chapter, map: g.map((r) => r.join('')), things, start: { x: 2, y: h - 2 }, exits: [], place: '' };
}
const I = (x = 0, y = 0, jump = false, turn = false): Input => ({ x, y, jump, turn });
const run = (s: World, i: Input, n: number, each?: () => void) => { for (let k = 0; k < n; k++) { s.step(i); each?.(); } };
const f = (v: number) => v.toFixed(2);
const T9 = 11;
const out: string[] = [];
const say = (s: string) => out.push(s);

function jump(cold: boolean, hold: number, running: boolean) {
  const s = createSim(box(80, 30), { x: 10, y: 28 });
  run(s, I(), 30); if (cold) { run(s, I(0, 0, false, true), 1); run(s, I(), 20); }
  if (running) run(s, I(1), 160);
  const x0 = s.me.x, y0 = s.me.y + s.me.hh; let top = y0, tTop = 0, n = 0, x3 = 0;
  do { s.step(I(running ? 1 : 0, 0, n < hold * 120)); n++; const b = s.me.y + s.me.hh; if (b < top - 1e-9) { top = b; tTop = n / 120; } if (n === 60) x3 = s.me.x - x0; } while (!s.me.grounded && n < 600);
  return { h: y0 - top, d: s.me.x - x0, t: n / 120, tTop, v: s.me.vx, x3 };
}
for (const cold of [false, true]) {
  const a = jump(cold, 1, false), b = jump(cold, 0.02, false), c = jump(cold, 1, true);
  say(`${cold ? 'cold' : 'hot '} jump: height ${f(a.h)}, shortest tap ${f(b.h)}, top after ${f(a.tTop)} s, whole ${f(a.t)} s; running at ${f(c.v)}: distance ${f(c.d)}`);
}
{ // time to full speed, stopping distance
  const s = createSim(box(80, 10)); run(s, I(), 30); let n = 0; while (s.me.vx < 7.3 && n < 500) { s.step(I(1)); n++; } const x = s.me.x; let m = 0; while (s.me.vx > 0.01 && m < 500) { s.step(I()); m++; }
  say(`hot run 7.4: reached in ${f(n / 120)} s, stops in ${f(m / 120)} s over ${f(s.me.x - x)}`);
}
/** Wall in the open air: she holds its middle. */
function slingFrom(side: 'left' | 'up', x: number, y: number, pull: number, coldAt: number | null, w = 90, h = 60) {
  const c = side === 'left' ? 30 : 30, r = 34;
  const s = createSim(box(w, h, (g) => { if (side === 'left') for (let k = 20; k < h - 1; k++) g[k][c - 1] = '#'; else for (let k = 10; k < 60; k++) g[r - 1][k] = '#'; }), side === 'left' ? { x: c + 0.38 + 1e-4, y: r } : { x: c, y: r + 0.42 + 1e-3 });
  let n = 0;
  if (side === 'up') s.me.vy = -8;
  while (!s.me.cling && n < 200) { s.step(side === 'left' ? I(-1) : I(0, -1)); n++; }
  run(s, I(), 5);
  const x0 = s.me.x, y0 = s.me.y;
  n = 0; do { s.step(I(x, y)); n++; } while (s.me.pull < pull && n < 100);
  const pulled = s.me.pull, tPull = n / 120;
  s.step(I(0, 0, true));
  const v = Math.hypot(s.me.vx, s.me.vy);
  let top = s.me.y, level = NaN, xTop = s.me.x, t = 0, x1 = NaN; const path: string[] = [];
  for (let k = 0; k < 500; k++) {
    if (coldAt !== null && k === Math.round(coldAt * 120)) s.step(I(0, 0, false, true)); else s.step(I(Math.sign(x), 0));
    if (s.me.y < top) { top = s.me.y; xTop = s.me.x; }
    if (k % 12 === 0) path.push(`${f(s.me.x - x0)},${f(y0 - s.me.y)}`);
    if (Number.isNaN(level) && s.me.vy > 0 && s.me.y >= y0) { level = s.me.x - x0; t = (k + 1) / 120; }
    if (Number.isNaN(x1) && s.me.vy > 0 && s.me.y >= y0 + 4) x1 = s.me.x - x0;
    if (s.me.grounded || s.me.cling || !s.me.alive) break;
  }
  return { v, up: y0 - top, xTop: xTop - x0, level, below: x1, t, pulled, tPull, path };
}
say('\nSlings, from where she held the wall. "level": how far when back at the height of the hold; "4 below": how far when 4 tiles under it.');
for (const [name, side, x, y] of [['up', 'left', 0, -1], ['up-right', 'left', 1, -1], ['right', 'left', 1, 0], ['down-right', 'left', 1, 1], ['down', 'up', 0, 1], ['down-right (ceiling)', 'up', 1, 1]] as const)
  for (const cold of [null, 0]) {
    const a = slingFrom(side, x, y, 0.985, cold);
    say(`${name.padEnd(21)} ${cold === null ? 'hot ' : 'cold'} pull ${f(a.pulled)} in ${f(a.tPull)} s, speed ${f(a.v)}: rises ${f(a.up)} (at ${f(a.xTop)} across), level ${f(a.level)}, 4 below ${f(a.below)}`);
    if (process.argv.includes('-v')) say('   ' + a.path.join('  '));
  }
{ const a = slingFrom('left', 1, -1, 0.5, null); say(`up-right, half pull (${f(a.pulled)} in ${f(a.tPull)} s): speed ${f(a.v)}, rises ${f(a.up)}, level ${f(a.level)}`); }
{ // wall jump
  const s = createSim(box(60, 40, (g) => { for (let k = 5; k < 39; k++) g[k][9] = '#'; }), { x: 10.3801, y: 25 }); let n = 0; while (!s.me.cling && n < 99) { s.step(I(-1)); n++; }
  const x0 = s.me.x, y0 = s.me.y; let top = y0; s.step(I(0, 0, true)); for (let k = 0; k < 60; k++) { s.step(I(1, 0, true)); top = Math.min(top, s.me.y); }
  let k = 0; while (s.me.y < y0 && k++ < 300) s.step(I(1, 0, true));
  say(`\nwall jump: rises ${f(y0 - top)}, back at the same height ${f(s.me.x - x0)} away`);
  const q = createSim(box(60, 60, (g) => { for (let k2 = 5; k2 < 59; k2++) g[k2][9] = '#'; }), { x: 10.3801, y: 45 }); n = 0; while (!q.me.cling && n++ < 99) q.step(I(-1));
  const y1 = q.me.y; let j = 0; for (let k2 = 0; k2 < 240; k2++) { q.step(I(-1, 0, j++ % 60 < 40)); }
  say(`climbing one wall by jumping again and again: ${f((y1 - q.me.y) / 2)} tiles a second`);
}
say('\nCold slides on the flat, hands off:');
for (const v of [8.6, 12, 16, 20, 25]) {
  const s = createSim(box(400, 10)); run(s, I(), 40); s.step(I(0, 0, false, true)); run(s, I(), 20); s.p.gs = v; s.me.vx = v; const x = s.me.x; let n = 0, half = 0; while (s.p.gs > 0.05 && n < 5000) { s.step(I()); n++; if (!half && s.p.gs < T9) half = s.me.x - x; }
  say(`  from ${v}: ${f(s.me.x - x)} tiles in ${f(n / 120)} s; fast enough for a pane during ${v > T9 ? f(half) : '0'} tiles`);
}

say('\nSlopes, cold, holding forward all the way:');
for (const h of [1, 2, 3, 4, 6, 8]) for (const v0 of [0, 8.6]) {
  const s = createSim(box(80, 14, (g) => { for (let k = 0; k < h; k++) { g[12 - h + 1 + k][20 + k] = '\\'; for (let r = 12 - h + 1 + k; r < 13; r++) for (let c = 1; c < 20 + k + (r > 12 - h + 1 + k ? 1 : 0); c++) if (g[r][c] === '.') g[r][c] = '#'; } }), { x: v0 ? 6 : 19.2, y: 12.5 - h });
  run(s, I(), 40); s.step(I(0, 0, false, true)); run(s, I(), 20);
  let n = 0; while (s.me.x < 21 + h && n++ < 600) s.step(I(1)); run(s, I(), 10);
  say(`  ${h} high, arriving at ${v0 || 'rest'}: leaves at ${f(s.p.gs)}`);
}
say('\nCold falls on hard ground:');
for (let h = 3; h <= 12; h += 0.5) {
  const s = createSim(box(20, 30), { x: 10.01, y: 29 - h - 0.42 }); s.step(I(0, 0, false, true)); let n = 0, d = 0; while (s.me.alive && !s.me.grounded && n++ < 500) { s.step(I()); d = Math.max(d, s.me.danger); }
  say(`  ${h}: ${s.me.alive ? 'whole' : 'BREAKS'} (danger ${f(d)})`); if (!s.me.alive) break;
}
say('\nSkips on water (start height 1 above, cold, holding forward):');
for (const v of [10, 13, 16, 20, 25]) {
  const s = createSim(box(200, 14, (g) => { for (let c = 10; c < 199; c++) { g[10][c] = g[11][c] = g[12][c] = '~'; } }), { x: 5, y: 8.5 });
  s.step(I(0, 0, false, true)); s.me.vx = v; s.me.x = 9; let n = 0; const x = 10; while (!s.me.inWater && n++ < 2000) s.step(I(1)); say(`  at ${v}: ${s.events.filter((e) => e.type === 'skip').length} skips, ${f(s.me.x - x)} tiles`);
}
{ // in water
  const s = createSim(box(30, 30, (g) => { for (let r = 10; r < 29; r++) for (let c = 1; c < 29; c++) g[r][c] = '~'; }), { x: 10.5, y: 8 });
  s.step(I(0, 0, false, true)); run(s, I(), 700); const y = s.me.y; let top = y; s.step(I(0, 0, true)); for (let k = 0; k < 300; k++) { s.step(I(0, 0, true)); top = Math.min(top, s.me.y); } say(`\nunder water: walks at 4.4, jump rises ${f(y - top)}`);
  for (const deep of [1, 2, 3]) { const q = createSim(box(30, 20, (g) => { for (let r = 19 - deep; r < 19; r++) for (let c = 1; c < 29; c++) g[r][c] = '~'; }), { x: 10.5, y: 15 }); q.step(I(0, 0, false, true)); run(q, I(), 500); q.step(I(0, 0, true)); let t = q.me.y; for (let k = 0; k < 200; k++) { q.step(I(0, 0, true)); t = Math.min(t, q.me.y); } say(`  from the bottom of ${deep} deep: feet reach ${f(19 - deep - (t + q.me.hh))} above the surface`); }
}
if (import.meta.url === `file://${process.argv[1]}`) console.log(out.join('\n'));
