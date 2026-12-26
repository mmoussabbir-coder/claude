// A large picture is given to the graphics card in squares that are all of one size. The card then never has to find
// room for a new picture, nor to give back the room of an old one, while she plays: the squares of a picture that has
// served are written over by the next one (glass.ts). On a card that shares the memory of the computer, finding room for
// thirty megabytes at once stops the game for a tenth of a second.

/** Side of a square of the picture, in pixels, and of the texture that holds it: one more pixel all around, of what is
 *  next to it, so that no line shows between two of them when the picture is laid at another size. */
export const SQUARE = 256;
export const HELD = SQUARE + 2;

/** `squares`: line after line, each with its border. */
export interface Picture { w: number; h: number; squares: ImageBitmap[] }

export const across = (w: number): number => Math.ceil(w / SQUARE);
/** The part of the picture that square `i` shows: left, top, width, height. */
export function squareAt(w: number, h: number, i: number): readonly [number, number, number, number] {
  const n = across(w);
  const x = (i % n) * SQUARE;
  const y = Math.floor(i / n) * SQUARE;
  return [x, y, Math.min(SQUARE, w - x), Math.min(SQUARE, h - y)];
}

/** Cuts a picture, that is taken off its canvas; `sheet` gives a new canvas and `bits` takes what is on it. */
export function cut(cv: HTMLCanvasElement, sheet: (w: number, h: number) => [HTMLCanvasElement, CanvasRenderingContext2D], bits: (cv: HTMLCanvasElement) => ImageBitmap): Picture {
  const { width: W, height: H } = cv;
  // Once and for all: copied from a canvas, everything drawn on it is drawn again for each square.
  const all = bits(cv);
  const squares: ImageBitmap[] = [];
  for (let i = 0; i < across(W) * Math.ceil(H / SQUARE); i++) {
    const [x, y, w, h] = squareAt(W, H, i);
    const [s, g] = sheet(w + 2, h + 2);
    g.drawImage(all, 1 - x, 1 - y);
    // At the edge of the picture there is nothing next to it: the last pixels are said twice.
    if (x === 0) g.drawImage(all, 0, y, 1, h, 0, 1, 1, h);
    if (x + w === W) g.drawImage(all, W - 1, y, 1, h, w + 1, 1, 1, h);
    if (y === 0) g.drawImage(s, 0, 1, w + 2, 1, 0, 0, w + 2, 1);
    if (y + h === H) g.drawImage(s, 0, h, w + 2, 1, 0, h + 1, w + 2, 1);
    squares.push(bits(s));
  }
  all.close();
  return { w: W, h: H, squares };
}

/** Puts square `i` back in its place, on a canvas. */
export function putBack(g: CanvasRenderingContext2D, p: Picture, i: number, bits: ImageBitmap): void {
  const [x, y, w, h] = squareAt(p.w, p.h, i);
  g.drawImage(bits, 1, 1, w, h, x, y, w, h);
}
export const discard = (p: Picture | null | undefined): void => void p?.squares.splice(0).forEach((b) => b.close());
