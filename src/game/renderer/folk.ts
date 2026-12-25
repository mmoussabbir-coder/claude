// The people of the theatre: the stage manager, the prompter, the dresser, the fireman, the bill poster, and the lady
// with the umbrella. Who they are and how they are drawn is in cast.ts; here they are put on the stage. They move on
// twos, twelve drawings a second, like figures under a rostrum camera; each drawing is kept until the next one
// (folkPaint.ts).
//
// Origin at the feet; about 120 units tall; facing right.

import type { GameStyle } from '../style';
import type { Inks } from './brush';
import { CAST, type Act, type Mood } from './cast';
import { paintFolk, SHEET, sizeOf, type FolkDrawing } from './folkPaint';
import { letGo } from './memory';
import { redrawn, still } from './pen';
import { folkPainter, onPainterLost } from './theatre/painter';

type C = CanvasRenderingContext2D;
export type Folk = keyof typeof CAST;
export const FOLK = Object.keys(CAST) as readonly Folk[];
export const isFolk = (s: string | undefined): s is Folk => FOLK.includes(s as Folk);

export type FolkInks = Inks;
export type { Mood };
export interface FolkPose {
  talk?: boolean;
  facing?: 1 | -1;
  inks?: FolkInks;
  mood?: Mood;
  /** Where they look, −1 to 1, in front of them and down. */
  gaze?: readonly [number, number];
  /** Umbrella shut. */
  indoors?: boolean;
}

/** Bodies are drawn twice as large as they stand in the rooms. */
const K = 0.5;
const FPS = 12;
const LOOP = 16;

const wave = (i: number): number => {
  const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};

function actOf(who: Folk, t: number, pose: FolkPose): Act {
  const own = who.length * 1.7 + who.charCodeAt(1);
  // Each on their own beat: they are never all drawn again in the same image of the game.
  const count = Math.floor(t * FPS + own * 0.37);
  // Sixteen drawings, there and back. Whoever talks never makes the same face twice.
  const back = count % (LOOP * 2 - 2);
  const i = pose.talk ? count : back < LOOP ? back : LOOP * 2 - 2 - back;
  // Glances last a second or two; then something else is more interesting.
  const g = Math.floor((t + own) / 1.9);
  const gaze = pose.gaze ? ([pose.gaze[0], Math.round(pose.gaze[1] * 2) / 2] as const) : ([0.55 - (wave(g) > 0.72 ? 1.1 : 0), wave(g + 50) > 0.8 ? 0.6 : 0.05] as const);
  const syllable = wave(Math.floor(i / 1.5) + own);
  return { t: i / FPS, talk: pose.talk ? (syllable < 0.28 ? 0 : 0.25 + syllable * 0.75) : 0, shut: (t + own * 0.7) % 3.7 < 0.13, mood: pose.mood ?? 'plain', gaze, facing: pose.facing, indoors: pose.indoors };
}

/** Somebody as last drawn. There is one sheet for each of them, drawn over and over: a new one for each drawing would
 *  leave hundreds behind, and the game would stop while the browser puts them away. */
interface Figure { g: C; px: number; frame: string; asked: string; seen: number; used: number }
const figures = new Map<string, Figure>();
let clock = 0;
const KEPT = 12;

let away = false;
let image = 0;
/** Around each image of the game: they are drawn by a worker then, a moment before they are seen. */
export function folkAway(on: boolean): void {
  away = on;
  if (on) image++;
}
onPainterLost(() => figures.clear());

/** The sheet of somebody. The same person may stand twice in one picture, doing two things: two sheets then. */
function figureOf(key: string, frame: string, now: number): Figure {
  let f: Figure | undefined;
  for (let i = 0; i < 3; i++) {
    f = figures.get(key + i);
    if (!f) {
      f = { g: document.createElement('canvas').getContext('2d', { willReadFrequently: true })!, px: 0, frame: '', asked: '', seen: NaN, used: 0 };
      figures.set(key + i, f);
      if (figures.size > KEPT) {
        const [old, gone] = [...figures.entries()].reduce((a, b) => (b[1].used < a[1].used && b[1] !== f ? b : a));
        figures.delete(old);
        letGo(gone.g.canvas);
      }
    }
    if (f.seen !== now || f.asked === frame) break;
  }
  f!.seen = now;
  f!.used = ++clock;
  return f!;
}

function resize({ g }: Figure, px: number): void {
  const [w, h] = sizeOf(px);
  if (g.canvas.width === w && g.canvas.height === h) return;
  g.canvas.width = w;
  g.canvas.height = h;
}

/** Has it drawn as wanted: at once, or as soon as the worker sends it. */
function redraw(f: Figure, frame: string, d: FolkDrawing): void {
  if (f.asked === frame) return;
  const cv = f.g.canvas;
  if (away && folkPainter.here) {
    // One at a time: what comes in between is skipped.
    if (f.asked !== f.frame) return;
    f.asked = frame;
    folkPainter.order({ folk: d }, ({ face: bits }) => {
      if (f.asked === frame) {
        resize(f, d.px);
        f.g.setTransform(1, 0, 0, 1, 0, 0);
        f.g.globalCompositeOperation = 'copy';
        f.g.drawImage(bits!, 0, 0);
        f.frame = frame;
        f.px = d.px;
        redrawn(cv);
      }
      bits!.close();
    });
    return;
  }
  f.asked = f.frame = frame;
  f.px = d.px;
  resize(f, d.px);
  paintFolk(f.g, d);
  redrawn(cv);
}

/** Draws one of them, feet at (x, y). `t` in seconds. */
export function drawFolk(c: C, who: Folk, look: GameStyle, x: number, y: number, t: number, pose: FolkPose = {}): void {
  const m = c.getTransform();
  // Pixels for one unit of the drawing, by steps, so that a slow zoom does not start a new sheet every frame. Upright:
  // somebody who turns round is a card seen from the side, and only gets narrower.
  const want = Math.hypot(m.c, m.d) * K;
  const px = Math.min(4, Math.pow(1.25, Math.ceil(Math.log(Math.max(0.12, want)) / Math.log(1.25))));
  const act = actOf(who, t, pose);
  const face = pose.facing ?? 1;
  const inks = pose.inks;
  const frame = `${px.toFixed(3)}|${face}${act.mood}${act.talk.toFixed(2)}|${Math.round(act.t * FPS)}${act.shut}|${act.gaze[0]},${act.gaze[1]}`;
  const f = figureOf(`${who}|${look}|${pose.indoors ? 'i' : ''}|${inks ? inks.ink + inks.paper : ''}|${away ? 'a' : ''}`, frame, away ? image : t);
  redraw(f, frame, { who, look, inks: inks && { ...inks }, px, act });
  // Not drawn yet: a moment from now.
  if (!f.frame) return;
  const cv = still(f.g.canvas);
  c.save();
  c.translate(x, y);
  c.scale(face * K, K);
  c.drawImage(cv, -SHEET[0], -SHEET[1], cv.width / f.px, cv.height / f.px);
  c.restore();
}
