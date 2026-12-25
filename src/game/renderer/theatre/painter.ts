// Gives the painters' worker its orders (paintWorker.ts), and hangs what they send back: one band of a picture per image
// of the game, so that taking it to the graphics card is never felt. Without a worker the page paints by itself, a board
// at a time (stage.ts).

import { canvas, getDensity } from './bake';
import type { Delivery, Order, Picture } from './paintWorker';
import type { SetPicture } from './set';
import type { Glass } from '../glass';

type Body<O> = O extends { n: number; density: number } ? Omit<O, 'n' | 'density'> : never;
type Done = (d: Delivery) => void;

class Hand {
  private worker: Worker | null = null;
  private ready = false;
  private next = 1;
  private readonly waiting = new Map<number, Done>();

  hire(fonts: ReadonlyArray<readonly [string, ArrayBuffer]>): void {
    // Inlined, like the one for sounds: the desktop build runs from files.
    import('./paintWorker?worker&inline')
      .then(({ default: PaintWorker }) => {
        const w = new PaintWorker({ name: 'painter' });
        w.onmessage = ({ data }: MessageEvent<Delivery>) => {
          if (data.ready) this.ready = true;
          const done = this.waiting.get(data.n);
          this.waiting.delete(data.n);
          if (done) done(data);
          else close(data);
        };
        w.onerror = () => {
          this.ready = false;
          this.worker = null;
          this.waiting.clear();
          failed.forEach((f) => f());
        };
        this.worker = w;
        w.postMessage({ n: 0, fonts } satisfies Order);
      })
      .catch(() => {});
  }
  get here(): boolean {
    return this.ready && this.worker !== null;
  }
  get busy(): number {
    return this.waiting.size;
  }
  order(body: Body<Order>, done: Done): void {
    const n = this.next++;
    this.waiting.set(n, done);
    this.worker!.postMessage({ ...body, n, density: getDensity() });
  }
  /** What is being painted is of no use any more. */
  forget(): void {
    this.waiting.clear();
  }
}
function close(d: Delivery): void {
  for (const p of [d.back, d.near, ...(d.pages ?? [])]) p?.strips.forEach((b) => b.close());
  for (const m of d.movers ?? []) m.bits.close();
  d.face?.close();
}
const failed = new Set<() => void>();
export const onPainterLost = (f: () => void): void => void failed.add(f);

/** One for the sets, that take long, and one for the walls, that are wanted soon. */
export const setPainter = new Hand();
export const wallPainter = new Hand();
/** And one for the people, drawn again twelve times a second (folk.ts). */
export const folkPainter = new Hand();
/** And one for the posters and the pages of the two other looks. */
export const pagePainter = new Hand();

if (typeof window !== 'undefined' && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') {
  import('./fontBytes')
    .then(({ FONTS }) => {
      setPainter.hire(FONTS);
      wallPainter.hire(FONTS);
      folkPainter.hire(FONTS);
      pagePainter.hire(FONTS);
    })
    .catch(() => {});
}

/** The bands still to be hung, and what to do once a picture is whole. */
interface Hanging { pics: Array<{ from: Picture; g: CanvasRenderingContext2D; x: number }>; done: () => void }
let hanging: Hanging[] = [];

/** Straight to the card when it lays the pictures: here they would be kept a second time, for nothing. */
export function receive(d: Delivery, glass: Glass | null, wanted: boolean, done: (s: SetPicture) => void): void {
  const [bw, bh, nw, nh] = d.size!;
  if (glass && [d.back!, d.near!].every((p) => glass.holds(p.w, p.h))) {
    const bands = (p: Picture) => p.strips.map((bits, i) => ({ bits, x: i * p.strips[0].width }));
    glass.receive('theatre', d.back!.w, d.back!.h, bands(d.back!), wanted, (back) => glass.receive('theatre', d.near!.w, d.near!.h, bands(d.near!), wanted, (near) => done({ back, near, bw, bh, nw, nh })));
    return;
  }
  const pics = [d.back!, d.near!].map((from) => ({ from, g: canvas(from.w, from.h)[1], x: 0 }));
  hanging.push({ pics, done: () => done({ back: pics[0].g.canvas, near: pics[1].g.canvas, bw, bh, nw, nh }) });
}
/** The pages of a delivery, once the card has them all. */
export function takeAll(by: string, d: Delivery, glass: Glass | null, wanted: boolean, done: (cvs: HTMLCanvasElement[]) => void): void {
  const cvs: HTMLCanvasElement[] = [];
  const pages = d.pages!;
  // The card was taken away meanwhile: the page does it all again.
  if (!glass?.works) return close(d);
  for (const p of pages) {
    glass.receive(by, p.w, p.h, p.strips.map((bits, i) => ({ bits, x: i * p.strips[0].width })), wanted, (cv) => {
      cvs.push(cv);
      if (cvs.length === pages.length) done(cvs);
    });
  }
}
/** The squares of a room and of `m` more around it; rows and columns keep their numbers. */
export function sparse(from: number[][], c0: number, r0: number, cols: number, rows: number, m: number): number[][] {
  const out: number[][] = [];
  for (let r = Math.max(0, r0 - m); r < Math.min(from.length, r0 + rows + m); r++) {
    const row: number[] = [];
    for (let c = Math.max(0, c0 - m); c < Math.min(from[r]?.length ?? 0, c0 + cols + m); c++) row[c] = from[r][c];
    out[r] = row;
  }
  return out;
}

/** Once per image of the game. */
export function hangOne(): void {
  const h = hanging[0];
  if (!h) return;
  const p = h.pics.find((q) => q.from.strips.length);
  if (p) {
    const b = p.from.strips.shift()!;
    p.g.drawImage(b, p.x, 0);
    p.x += b.width;
    b.close();
  }
  if (h.pics.every((q) => !q.from.strips.length)) {
    hanging.shift();
    h.done();
  }
}
export function dropHanging(glass: Glass | null): void {
  for (const h of hanging) for (const p of h.pics) p.from.strips.forEach((b) => b.close());
  hanging = [];
  glass?.refuse('theatre');
  setPainter.forget();
  wallPainter.forget();
}
