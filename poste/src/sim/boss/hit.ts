import type { Boss, Hands } from './index.ts';
/** A blow that counts. The last one wins. */
export function hit(b: Boss, h: Hands, state: string): void { b.hits++; b.t = 0; b.state = state; h.say('hit', { x: b.x, y: b.y, power: b.hits }); if (b.hits >= b.need) win(b, h); }
export function win(b: Boss, h: Hands): void { b.won = true; b.t = 0; b.state = 'won'; b.sparks.length = 0; h.say('won', { x: b.x, y: b.y }); }
