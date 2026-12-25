// Those who have understood, and play plainly: they prove that every boss can be beaten without luck. One file each.
import { createWorld, type Input, type Room, type World } from '../../src/sim/world.ts';
export const toward = (w: World, x: number, y: number, dive = true): Input => { const dx = x - w.me.x, dy = y - (w.me.y - 0.4), l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l, jump: false, dive }; };
export function fight(R: Room, bot: (w: World) => Input, most = 90): { won: boolean; seconds: number; falls: number } { const w = createWorld(R); let falls = 0; while (w.time < most && !w.boss!.won) { w.step(bot(w)); for (const e of w.events) if (e.type === 'die') falls++; w.events.length = 0; } return { won: w.boss!.won, seconds: w.time, falls }; }
