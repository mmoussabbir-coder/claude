// Rooms written as a list of rectangles: "40x16 .1,2,39,12 #14,12,17,12 @3,12".
// The room starts as solid wall; each word is a sign of the maps (asciiRooms.ts) and the cells it covers, from
// column,row to column,row. Later words cover earlier ones.

import type { PlacedEntity } from '../types';
import { isCritter } from '../simulation/critters';

export function draw(plan: string): string[] {
  const [size, ...words] = plan.trim().split(/\s+/);
  const [w, h] = size.split('x').map(Number);
  const map = Array.from({ length: h }, () => Array<string>(w).fill('#'));
  for (const word of words) {
    const [c0, r0, c1 = c0, r1 = r0] = word.slice(1).split(',').map(Number);
    if (![c0, r0, c1, r1].every(Number.isInteger) || c0 < 0 || r0 < 0 || c1 >= w || r1 >= h || c1 < c0 || r1 < r0) throw new Error(`draw: "${word}" does not fit in ${size}`);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) map[r][c] = word[0];
  }
  return map.map((r) => r.join(''));
}

/** Creatures of a room (simulation/critters.ts): "mite16,7 sac24,3b" — kind, column, row, then b for the back of the set, x for both sides. */
export function beasts(plan: string): Array<Omit<PlacedEntity, 'id'>> {
  return plan.trim().split(/\s+/).map((word) => {
    const m = /^([a-z]+?)(\d+),(\d+)([bx]?)$/.exec(word);
    if (!m || !isCritter(m[1])) throw new Error(`beasts: "${word}"`);
    return { kind: m[1], col: Number(m[2]), row: Number(m[3]), rotation: 0, ...(m[4] ? { face: m[4] === 'b' ? 1 : 2 } : {}) } as Omit<PlacedEntity, 'id'>;
  });
}
