// Can it be finished?   npx tsx souffle/src/sim/prove.ts <room | all> [--to <room or thing>] [--from x,y] [--seconds n] [--all] [--save] [--quiet]
// Without --to: every exit of the room. With --all: also every drop, bottle and brazier.
// --save keeps the hand it found in souffle/test/proofs/, where a test plays it again: a later change that breaks the room is seen at once.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { RoomSpec } from '../core/types.ts';
import { drawn, replay, search } from './walker.ts';

const args = process.argv.slice(2);
const opt = (name: string): string | undefined => { const k = args.indexOf(`--${name}`); return k < 0 ? undefined : args[k + 1]; };
const has = (name: string) => args.includes(`--${name}`);
const id = args.find((a, k) => !a.startsWith('--') && !['--to', '--from', '--seconds', '--file'].includes(args[k - 1] ?? ''));

let ROOMS: RoomSpec[] = [];
try {
  const file = opt('file');
  const m = (await import(file ? join(process.cwd(), file) : '../levels/index.ts')) as { ROOMS?: RoomSpec[] };
  ROOMS = m.ROOMS ?? [];
} catch (e) { console.error(`The rooms could not be read: ${(e as Error).message}`); process.exit(2); }
if (!id || (id !== 'all' && !ROOMS.some((r) => r.id === id))) {
  console.error(id ? `No room is called ${id}.` : 'Which room?');
  console.error(`Rooms: ${ROOMS.map((r) => r.id).join(', ') || '(none yet)'}`);
  process.exit(2);
}
const at = opt('from')?.split(',').map(Number);
const from = at ? { x: at[0], y: at[1] } : undefined;
let bad = 0;
for (const room of ROOMS.filter((r) => id === 'all' || r.id === id)) {
  const goals = opt('to') !== undefined ? [opt('to')!] : room.exits.map((e) => e.room);
  if (has('all')) room.things.forEach((t, i) => { if (['gather', 'breath', 'brazier', 'receiver'].includes(t.kind)) goals.push(t.id ?? `${t.kind}${i}`); });
  if (!goals.length) console.log(`${room.id}: no exit`);
  for (const to of new Set(goals)) {
    try {
      const f = search(room, { to, from, seconds: Number(opt('seconds') ?? 45) });
      const again = f.ok ? replay(room, f.hand, from) : null;
      const sure = again !== null && (again.leaving?.room === to || again.things.some((t) => t.id === to && t.on));
      if (!sure) bad++;
      console.log(`${sure ? 'yes' : f.ok ? 'NO (the replay differs!)' : 'NO '} ${room.id} -> ${to}: ${f.ok ? `${f.seconds.toFixed(1)} s of play, ${f.hand.length} gestures` : `closest at ${f.closest.x.toFixed(1)}, ${f.closest.y.toFixed(1)} (${f.closest.left.toFixed(0)} tiles left)`}  [${f.looked} looked at, ${f.took.toFixed(1)} s]`);
      if (f.ok && !has('quiet') && id !== 'all') console.log(drawn(room, f.hand, from));
      if (f.ok && has('save')) {
        const dir = join(dirname(fileURLToPath(import.meta.url)), '../../test/proofs');
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, `${room.id}--${to}.json`), JSON.stringify({ room: room.id, to, from, hand: f.hand }) + '\n');
      }
    } catch (e) { bad++; console.log(`NO  ${room.id} -> ${to}: ${(e as Error).message}`); }
  }
}
process.exit(bad ? 1 : 0);
