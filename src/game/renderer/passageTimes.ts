// When things happen in the two passages of the story (seconds): the picture (passage.ts) and the sound
// (audio/looks/passages.ts) both follow these.

const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

export const FLATS = 7;
/** The flats go in no order, the one she stands in front of last. */
const ORDER = [2, 5, 0, 4, 6, 1, 3];
/** A flat starts to fall. */
export const flatGoes = (i: number) => 0.62 + ORDER.indexOf(i) * 0.17;
/** Its strings are cut a little before. */
export const stringsSnap = (i: number) => flatGoes(i) - 0.34 + noise(i + 40) * 0.12;

/** The poster: the rip runs from the top to the bottom, then the halves are pulled away. */
export const RIP = { from: 0.18, sec: 0.62, away: 0.78 };
