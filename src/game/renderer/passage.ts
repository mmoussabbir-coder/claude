// From one part of the story to the next, the game changes hands. The last picture of the old style is a thing
// that gets destroyed, and the new style was behind it all along:
//  - theatre → poster: the strings snap, the painted flats fall one after the other;
//  - poster → ink: the sheet is torn from top to bottom and the two halves are pulled away.
// The game waits meanwhile (App does not step it). Any other change of style is a short dissolve that stops nothing.

import type { GameStyle } from '../style';
import type { Fan, Glass } from './glass';
import { redrawn, still } from './pen';
import { FLATS, flatGoes, RIP, stringsSnap } from './passageTimes';

type Ctx = CanvasRenderingContext2D;
type Kind = 'fall' | 'tear' | 'dissolve';

const LENGTH: Record<Kind, number> = { fall: 2.5, tear: 2.1, dissolve: 0.28 };
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** The same accidents every time. */
const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

export class Passage {
  /** In main memory: the card is read once, when it is kept, then takes it back once and shows it. */
  private old = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  constructor() {
    still(this.old.canvas);
  }
  private kind: Kind = 'dissolve';
  private t0 = -1;
  /** She is in the airlock to the next part: the picture is kept as it was, the usual wipe is not shown. */
  private armed = false;

  /** True while the game must wait. */
  get holds(): boolean {
    return this.t0 >= 0 && this.kind !== 'dissolve';
  }

  /** Nothing of an old picture is being shown. */
  get still(): boolean {
    return !this.armed && this.t0 < 0;
  }

  /** The passage being shown, for the sound that goes with it. */
  get moment(): 'fall' | 'tear' | null {
    return this.t0 >= 0 && this.kind !== 'dissolve' ? this.kind : null;
  }

  arm(screen: HTMLCanvasElement, w: number, h: number): void {
    if (this.armed) return;
    this.keep(screen, w, h);
    this.armed = true;
  }

  /** At the size of the picture, that the card may show with fewer pixels. */
  private keep(screen: HTMLCanvasElement, w: number, h: number): void {
    this.old.canvas.width = w;
    this.old.canvas.height = h;
    this.old.drawImage(screen, 0, 0, w, h);
    redrawn(this.old.canvas);
  }

  /** `screen` still shows the last frame of the old style. `story`: this is the campaign going from one part to the next. */
  start(from: GameStyle, to: GameStyle, story: boolean, screen: HTMLCanvasElement, w: number, h: number, calm: boolean): void {
    this.kind = calm || !story ? 'dissolve' : from === 'theatre' && to === 'affiche' ? 'fall' : from === 'affiche' && to === 'encre' ? 'tear' : 'dissolve';
    if (!this.armed) this.keep(screen, w, h);
    this.armed = false;
    this.t0 = performance.now();
  }

  stop(): void {
    this.armed = false;
    this.t0 = -1;
  }

  /** Draws what is left of the old picture over the new one. */
  draw(ctx: Ctx, glass: Glass | null = null): void {
    if (this.armed) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(this.old.canvas, 0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.restore();
      return;
    }
    if (this.t0 < 0) return;
    const t = (performance.now() - this.t0) / 1000;
    if (t >= LENGTH[this.kind]) {
      this.stop();
      return;
    }
    const { width: w, height: h } = ctx.canvas;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (this.kind === 'fall') this.fall(ctx, w, h, t);
    else if (this.kind === 'tear') this.tear(ctx, w, h, t, glass);
    else {
      ctx.globalAlpha = 1 - t / LENGTH.dissolve;
      ctx.drawImage(this.old.canvas, 0, 0, w, h);
    }
    ctx.restore();
  }

  private fall(ctx: Ctx, w: number, h: number, t: number): void {
    const flats = FLATS;
    const u = h / 720;
    let x = 0;
    const edges = [0];
    for (let i = 1; i < flats; i++) edges.push((x += (w / flats) * (0.78 + noise(i) * 0.44)));
    edges.push(w);
    for (let i = 0; i < flats; i++) {
      const a = edges[i];
      const b = edges[i + 1];
      const go = flatGoes(i);
      const s = Math.max(0, t - go);
      const tremble = t < go ? Math.sin(t * 46 + i * 2) * 1.6 * u * clamp01((t - 0.15) * 3) : 0;
      const drop = 2100 * u * s * s;
      const lean = (noise(i + 20) - 0.5) * 0.9 * s;
      if (drop < h * 1.4) {
        ctx.save();
        ctx.translate((a + b) / 2 + tremble, h + drop);
        ctx.rotate(lean);
        // The board behind the paint shows as a thick edge.
        ctx.fillStyle = 'rgba(12, 10, 14, 0.4)';
        if (s > 0) ctx.fillRect(-(b - a) / 2 + 12 * u, -h + 14 * u, b - a, h);
        ctx.fillStyle = '#b98f5c';
        if (s > 0) ctx.fillRect(-(b - a) / 2 - 5 * u, -h, b - a + 10 * u, h);
        ctx.drawImage(this.old.canvas, a, 0, b - a, h, -(b - a) / 2, -h, b - a + 1, h);
        ctx.restore();
      }
    }
    // The strings, once all the flats are there: between two of them, each would be sent to the card apart.
    for (let i = 0; i < flats; i++) {
      const a = edges[i];
      const b = edges[i + 1];
      const go = flatGoes(i);
      const tremble = t < go ? Math.sin(t * 46 + i * 2) * 1.6 * u * clamp01((t - 0.15) * 3) : 0;
      // Its two strings: taut, then cut from above, then gone with it.
      const cut = stringsSnap(i);
      ctx.strokeStyle = '#fbf4e2';
      ctx.lineWidth = 2.4 * u;
      ctx.lineCap = 'round';
      for (const k of [0.24, 0.76]) {
        const px = a + (b - a) * k;
        const len = h * (0.3 + noise(i + k * 10) * 0.12);
        const c = Math.max(0, t - cut);
        ctx.beginPath();
        if (c <= 0) {
          if (t < 0.12) continue;
          ctx.moveTo(px, 0);
          ctx.lineTo(px + tremble, len);
        } else {
          const top = 1500 * u * c * c;
          if (top > h * 1.6) continue;
          const curl = Math.min(90 * u, c * 420 * u) * (k < 0.5 ? -1 : 1);
          ctx.moveTo(px + curl, top - len * 0.1);
          ctx.bezierCurveTo(px - curl, top + len * 0.2, px + curl * 0.8, top + len * 0.6, px, top + len);
        }
        ctx.stroke();
      }
    }
  }

  /** The line of the tear, from the top of the sheet: how far it stands from the middle at height y (0..1). */
  private rip(y: number, side: number): number {
    const slow = Math.sin(y * 5.1 + 0.6) * 0.055 + Math.sin(y * 12.7) * 0.018;
    const i = Math.floor(y * 90);
    return 0.52 + slow + (noise(i) - 0.5) * 0.008 + side * (0.004 + noise(i + 300) * 0.012);
  }

  private tear(ctx: Ctx, w: number, h: number, t: number, glass: Glass | null): void {
    const run = clamp01((t - RIP.from) / RIP.sec);
    const reach = run * run * (3 - 2 * run);
    const away = Math.max(0, t - RIP.away);
    const pull = (0.02 * reach + 1.1 * away * away) * w;
    const steps = 90;
    for (const side of [-1, 1]) {
      if (glass) {
        this.half(glass, w, h, side, reach, away, pull);
        continue;
      }
      const path = (fringe: number) => {
        ctx.beginPath();
        ctx.moveTo(side < 0 ? -4 : w + 4, -4);
        for (let i = 0; i <= steps; i++) {
          const y = i / steps;
          // Below the point it has reached, the sheet is still whole.
          const open = clamp01((reach - y) * 9 + (reach >= 1 ? 1 : 0));
          ctx.lineTo((this.rip(y, 0) + (this.rip(y, side) - this.rip(y, 0)) * open) * w - side * fringe * open, y * h - (i ? 0 : 4));
        }
        ctx.lineTo(this.rip(1, 0) * w, h + 4);
        ctx.lineTo(side < 0 ? -4 : w + 4, h + 4);
        ctx.closePath();
      };
      ctx.save();
      // Each half turns on its bottom corner as it is pulled off.
      ctx.translate(side < 0 ? 0 : w, h);
      ctx.rotate(side * (0.012 * reach + 0.5 * away * away));
      ctx.translate(side * pull - (side < 0 ? 0 : w), -h);
      if (reach > 0) {
        ctx.save();
        ctx.translate(-side * w * 0.006, h * 0.012);
        path(0);
        ctx.fillStyle = 'rgba(15, 8, 5, 0.35)';
        ctx.fill();
        ctx.restore();
        // The white heart of the paper, where the ink came off.
        path(0);
        ctx.fillStyle = '#fffaf0';
        ctx.fill();
      }
      path(-w * 0.008);
      ctx.clip();
      ctx.drawImage(this.old.canvas, 0, 0, w, h);
      ctx.restore();
    }
  }

  /** The same half of the sheet, cut and laid by the card: it is as large as the screen. */
  private half(glass: Glass, w: number, h: number, side: number, reach: number, away: number, pull: number): void {
    const turn = side * (0.012 * reach + 0.5 * away * away);
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const pivot = side < 0 ? 0 : w;
    const at = (x: number, y: number): [number, number] => {
      const X = x - pivot + side * pull;
      const Y = y - h;
      return [pivot + X * cos - Y * sin, h + X * sin + Y * cos];
    };
    const edge = side < 0 ? -4 : w + 4;
    const rows = 90;
    /** The half, in bands seen each from the outer edge of the sheet. */
    const bands = (fringe: number, dx = 0, dy = 0): Fan[] => {
      const x = (i: number): number => {
        const y = i / rows;
        const open = clamp01((reach - y) * 9 + (reach >= 1 ? 1 : 0));
        return (this.rip(y, 0) + (this.rip(y, side) - this.rip(y, 0)) * open) * w - side * fringe * open;
      };
      const out: Fan[] = [];
      for (let i = 0; i < rows; i += 10) {
        const [y0, y1] = [i ? (i / rows) * h : -4, i + 10 === rows ? h + 4 : ((i + 10) / rows) * h];
        const around = [...at(edge + dx, y0 + dy)];
        for (let q = i; q <= i + 10; q++) around.push(...at(x(q) + dx, (q === i ? y0 : q === i + 10 ? y1 : (q / rows) * h) + dy));
        around.push(...at(edge + dx, y1 + dy));
        const [X, Y] = at(edge + side * -1 + dx, (y0 + y1) / 2 + dy);
        out.push({ x: X, y: Y, around });
      }
      return out;
    };
    const all = [0, 0, w, h] as const;
    if (reach > 0) {
      glass.inside(glass.cutOut(bands(0, -side * w * 0.006, h * 0.012)));
      glass.plain(all, 15 / 255, 8 / 255, 5 / 255, 0.35);
      glass.inside(glass.cutOut(bands(0)));
      glass.plain(all, 1, 250 / 255, 240 / 255);
    }
    glass.inside(glass.cutOut(bands(-w * 0.008)));
    glass.slant(this.old.canvas, [at(0, 0), at(w, 0), at(w, h), at(0, h)]);
    glass.inside(0);
  }
}
