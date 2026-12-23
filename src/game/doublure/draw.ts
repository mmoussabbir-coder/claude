// Rooms written as a list of rectangles: "40x16 .1,2,39,12 #14,12,17,12 @3,12".
// The room starts as solid wall; each word is a sign of the maps (asciiRooms.ts) and the cells it covers, from
// column,row to column,row. Later words cover earlier ones.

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
