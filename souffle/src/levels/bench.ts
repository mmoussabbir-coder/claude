// Where things stand round Irène's bench, in tiles of room c1-01. The opening, room 1 and room 14 all look at the same place.
export const BENCH = {
  /** Middle of the furnace mouth, open to the right. */
  mouth: { x: 4.4, y: 9.4 },
  /** The iron rest that carries the pipe. */
  rest: { x: 8.6, y: 9 },
  /** The cool end of the pipe (her mouth) and the end that carries the glass. */
  pipeFrom: { x: 6.6, y: 7.9 },
  pipeEnd: { x: 12.4, y: 8.2 },
  /** The floor under it: this is where she is born. */
  floor: { x: 12.4, y: 13 },
  /** The window on the sea: centre and size. */
  window: { x: 20, y: 5.6, w: 4.4, h: 3.8 },
  /** The big door, in the back wall: middle of its sill. Rain comes in under it and runs into the drain in front. */
  door: { x: 35, y: 13 },
} as const;

/** The room of Les Pinces (c1-15): the other side of the same furnace. Rules in pinces.md. */
export const PINCES = {
  mouth: { x: 6, y: 14 },
  floorY: 18,
  railY: 3,
  /** Second bite: the high bend, between the two brick pillars. */
  highPipe: { x: 16, y: 8 },
  /** Third bite: the main, seven tiles of it that she can stand on (cells 25 to 31, row 12). */
  mainPipe: { x: 28, y: 12.5 },
  /** Under the chimney. */
  hood: { x: 24, y: 4 },
  /** First bite: the upright in front of the oven. */
  uprightPipe: { x: 36, y: 15.5 },
  belt: { x: 32, y: 18, w: 12 },
  oven: { x: 44, y: 15 },
} as const;
