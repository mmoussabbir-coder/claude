// Gives the painters' worker its orders (paintWorker.ts), and hangs what they send back: one band of a picture per image
// of the game, so that taking it to the graphics card is never felt. Without a worker the page paints by itself, a board
// at a time (stage.ts).

import { canvas, getDensity } from './bake';
import type { Delivery, Order, Picture } from './paintWorker';
import type { SetPicture } from './set';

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
          else for (const b of [...(data.back?.strips ?? []), ...(data.near?.strips ?? []), ...(data.face ? [data.face] : [])]) b.close();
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
const failed = new Set<() => void>();
export const onPainterLost = (f: () => void): void => void failed.add(f);

/** One for the sets, that take long, and one for the walls, that are wanted soon. */
export const setPainter = new Hand();
export const wallPainter = new Hand();

if (typeof window !== 'undefined' && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') {
  import('./fontBytes')
    .then(({ FONTS }) => {
      setPainter.hire(FONTS);
      wallPainter.hire(FONTS);
    })
    .catch(() => {});
}

/** The bands still to be hung, and what to do once a picture is whole. */
interface Hanging { pics: Array<{ from: Picture; g: CanvasRenderingContext2D; x: number }>; done: () => void }
let hanging: Hanging[] = [];

export function receive(d: Delivery, done: (s: SetPicture) => void): void {
  const [bw, bh, nw, nh] = d.size!;
  const pics = [d.back!, d.near!].map((from) => ({ from, g: canvas(from.w, from.h)[1], x: 0 }));
  hanging.push({ pics, done: () => done({ back: pics[0].g.canvas, near: pics[1].g.canvas, bw, bh, nw, nh }) });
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
export function dropHanging(): void {
  for (const h of hanging) for (const p of h.pics) p.from.strips.forEach((b) => b.close());
  hanging = [];
  setPainter.forget();
  wallPainter.forget();
}
