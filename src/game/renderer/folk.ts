// The people of the theatre: the stage manager, the prompter, the dresser, the fireman, the bill poster, and the lady
// with the umbrella. Who they are and how they are drawn is in cast.ts; here they are put on the stage. They move on
// twos, twelve drawings a second, like figures under a rostrum camera; each drawing is kept until the next one.
//
// Origin at the feet; about 120 units tall; facing right.

import type { GameStyle } from '../style';
import { Brush, type Inks } from './brush';
import { CAST, type Act, type Mood } from './cast';
import { still } from './pen';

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
/** Room of the sheet around the feet: left, up, right, down, in units of the drawing. */
const SHEET = [130, 372, 170, 24] as const;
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
  // Sixteen drawings, there and back: each is made once, and kept. Whoever talks never makes the same face twice.
  const back = count % (LOOP * 2 - 2);
  const i = pose.talk ? count : back < LOOP ? back : LOOP * 2 - 2 - back;
  // Glances last a second or two; then something else is more interesting.
  const g = Math.floor((t + own) / 1.9);
  const gaze = pose.gaze ? ([pose.gaze[0], Math.round(pose.gaze[1] * 2) / 2] as const) : ([0.55 - (wave(g) > 0.72 ? 1.1 : 0), wave(g + 50) > 0.8 ? 0.6 : 0.05] as const);
  const syllable = wave(Math.floor(i / 1.5) + own);
  return { t: i / FPS, talk: pose.talk ? (syllable < 0.28 ? 0 : 0.25 + syllable * 0.75) : 0, shut: (t + own * 0.7) % 3.7 < 0.13, mood: pose.mood ?? 'plain', gaze, facing: pose.facing, indoors: pose.indoors };
}

interface Sheet { cv: HTMLCanvasElement; frame: string; used: number }
const sheets = new Map<string, Sheet>();
let clock = 0;
/** About three people at rest, seen from where she may stand. */
const KEPT = 150;
let spare: HTMLCanvasElement | null = null;

/** Lines hold at any distance: the smaller somebody is drawn, the thicker the pen. */
const penAt = (px: number): number => Math.max(0.85, Math.min(2.1, 1.05 / Math.max(0.3, px)));

function sheetOf(key: string, frame: string, w: number, h: number, draw: (g: C) => void, edge: 'card' | 'glued' | null, px: number): HTMLCanvasElement {
  let s = sheets.get(key);
  // Drawings that will come back get a sheet each.
  if (!s) {
    s = { cv: document.createElement('canvas'), frame: '', used: 0 };
    s.cv.width = w;
    s.cv.height = h;
    sheets.set(key, s);
    if (sheets.size > KEPT) {
      const old = [...sheets.entries()].reduce((a, b) => (b[1].used < a[1].used ? b : a));
      sheets.delete(old[0]);
    }
  }
  s.used = ++clock;
  if (s.frame === frame) return s.cv;
  s.frame = frame;
  const g = s.cv.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);
  if (!edge) {
    draw(g);
    return s.cv;
  }
  spare ??= document.createElement('canvas');
  if (spare.width < w || spare.height < h) {
    spare.width = Math.max(w, spare.width);
    spare.height = Math.max(h, spare.height);
  }
  const p = spare.getContext('2d')!;
  p.setTransform(1, 0, 0, 1, 0, 0);
  p.clearRect(0, 0, spare.width, spare.height);
  draw(p);
  // Cut out of card (its shadow falls on what is behind), or glued on (paper left round it).
  if (edge === 'card') g.drawImage(spare, 0, 0, w, h, 7 * px, 9 * px, w, h);
  else for (let i = 0; i < 14; i++) g.drawImage(spare, 0, 0, w, h, Math.cos(i * 0.449) * 7 * px, Math.sin(i * 0.449) * 7 * px, w, h);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = edge === 'card' ? 'rgba(8,5,14,0.5)' : '#ffffff';
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  g.drawImage(spare, 0, 0, w, h, 0, 0, w, h);
  return s.cv;
}

/** Draws one of them, feet at (x, y). `t` in seconds. */
export function drawFolk(c: C, who: Folk, look: GameStyle, x: number, y: number, t: number, pose: FolkPose = {}): void {
  const m = c.getTransform();
  // Pixels for one unit of the drawing, by steps, so that a slow zoom does not start a new sheet every frame.
  const want = Math.hypot(m.a, m.b) * K;
  const px = Math.min(4, Math.pow(1.25, Math.ceil(Math.log(Math.max(0.12, want)) / Math.log(1.25))));
  const a = actOf(who, t, pose);
  const face = pose.facing ?? 1;
  const [l, u, r, d] = SHEET;
  const w = Math.ceil((l + r) * px);
  const h = Math.ceil((u + d) * px);
  const inks = pose.inks;
  const cv = sheetOf(
    `${who}|${look}|${px.toFixed(3)}|${pose.talk ? 1 : 0}${face}${a.mood}${pose.indoors ? 'i' : ''}|${inks ? inks.ink + inks.paper : ''}${pose.talk ? '' : `|${Math.round(a.t * FPS)}${a.shut}${a.gaze[0]},${a.gaze[1]}`}`,
    `${Math.round(a.t * FPS)}|${a.shut}|${a.gaze[0]},${a.gaze[1]}`,
    w, h,
    (g) => {
      g.setTransform(px, 0, 0, px, l * px, u * px);
      const breath = 1 + Math.sin(a.t * 1.9 + who.length) * 0.006;
      g.scale(1, breath);
      CAST[who].body(new Brush(g, look, inks, penAt(px)), a);
    },
    look === 'encre' ? null : look === 'affiche' ? 'glued' : 'card',
    px
  );
  // At rest, each drawing has a sheet of its own.
  if (!pose.talk) still(cv);
  c.save();
  c.translate(x, y);
  c.scale(face * K, K);
  c.drawImage(cv, -l, -u, w / px, h / px);
  c.restore();
}
