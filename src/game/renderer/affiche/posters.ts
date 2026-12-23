// What is printed on each poster. A few rooms have their own composition; the others are composed from their
// name, set as large as the room allows, and the parts of their chapter.
// Coordinates are tiles, from the top left corner of the room.

import { CAP_HEIGHT, type Press } from './press';
import { bearing, fan, fins, flange, gear, half, rod, shackle, stamp, strip, washer } from './parts';
import { random, seedOf, typeFont, T, type Ctx } from './ink';
import { standingUnit, unitHead, type Pose } from './nova';

export interface Room {
  id: string;
  /** Title of the room alone, in capitals. */
  title: string;
  /** Title of the poster glued under this one, when it has one of its own. */
  under?: string;
  letter: string;
  cols: number;
  rows: number;
  /** Place in the campaign, from 1. */
  sheet: number;
  /** Free box of the room: the smallest one holding all its air. */
  free: { c0: number; r0: number; c1: number; r1: number };
}

type Poster = (p: Press, room: Room, rnd: () => number) => void;

/* ------------------------------------------------------------ the parts of each chapter */

type PartMaker = (size: number, rnd: () => number) => Path2D;
const PARTS: Record<string, PartMaker[]> = {
  c: [(s, r) => washer(s, s * 0.42, s * 0.2 * (r() - 0.5), -s * 0.22), (s) => flange(s, s * 0.5, 8, s * 0.07), (s) => washer(s, s * 0.7)],
  d: [(s) => strip(s * 2.6, s * 0.7, 6, s * 0.13), (s) => washer(s, s * 0.3), (s) => rod(s * 2.2, s * 0.62, s * 0.34, s * 0.16)],
  e: [(s) => gear(s, 14, s * 0.13, s * 0.22, 5), (s) => gear(s, 22, s * 0.08, s * 0.55), (s) => flange(s, s * 0.3, 6, s * 0.12)],
  f: [(s) => fan(s, 5, s * 0.2), (s) => washer(s, s * 0.82), (s) => half(s)],
  g: [(s) => strip(s * 3, s * 0.6, 9, s * 0.16, true), (s) => gear(s, 10, s * 0.2, s * 0.3), (s) => rod(s * 2, s * 0.5, s * 0.5, s * 0.2)],
  h: [(s) => washer(s, s * 0.6, s * 0.18, 0), (s) => washer(s, s * 0.22, -s * 0.4, 0), (s) => half(s)],
  i: [(s) => fins(s * 2, s * 1.6, 9), (s) => bearing(s, 9), (s) => strip(s * 2.6, s * 0.5, 4, s * 0.16)],
  j: [(s) => strip(s * 2.4, s * 1.1, 12, s * 0.06, true), (s) => strip(s * 2.4, s * 0.4, 7, s * 0.1, true), (s) => washer(s, s * 0.16)],
  k: [(s) => fins(s * 2.2, s * 1.8, 12), (s) => flange(s, s * 0.6, 12, s * 0.06), (s) => washer(s, s * 0.5)],
  l: [(s) => flange(s, s * 0.2, 12, s * 0.15), (s) => fan(s, 8, s * 0.18), (s) => half(s)],
  m: [(s) => bearing(s, 11), (s) => washer(s, s * 0.93), (s) => washer(s, s * 0.35, s * 0.3, 0)],
  n: [(s) => shackle(s * 0.8, s * 0.24, s * 0.7), (s) => washer(s, s * 0.62), (s) => rod(s * 2, s * 0.5, s * 0.36, s * 0.14)],
};

/* ------------------------------------------------------------------------ lettering */

let measure: CanvasRenderingContext2D | null = null;
function widthOf(text: string, size: number): number {
  measure ??= document.createElement('canvas').getContext('2d')!;
  measure.font = typeFont(100, 0);
  return (measure.measureText(text).width / 100) * (size / CAP_HEIGHT);
}

/** Cuts a title in lines (inside words if it must) so that its letters come out as large as possible. */
function setLarge(title: string, w: number, h: number): { lines: string[]; size: number } {
  const words = title.split(/\s+/);
  const options: string[][] = [[title]];
  for (let k = 1; k < words.length; k++) options.push([words.slice(0, k).join(' '), words.slice(k).join(' ')]);
  if (words.length > 2) options.push(words);
  if (words.length === 1 && title.length > 5) {
    const mid = Math.ceil(title.length / 2);
    options.push([title.slice(0, mid), title.slice(mid)]);
  }
  let best = { lines: options[0], size: 0 };
  for (const lines of options) {
    const widest = Math.max(...lines.map((l) => widthOf(l, 1)));
    const size = Math.min(w / widest, h / (lines.length * 1.14));
    if (size > best.size) best = { lines, size };
  }
  return best;
}

function setTitle(p: Press, g: Ctx, title: string, x: number, y: number, w: number, h: number, bottom = false): void {
  const { lines, size } = setLarge(title, w, h);
  const total = lines.length * size * 1.14 - size * 0.14;
  let base = bottom ? y + h - total + size : y + (h - total) / 2 + size;
  for (const line of lines) {
    p.text(g, line, x, base, size);
    base += size * 1.14;
  }
}

/* ------------------------------------------------------------------- composed rooms */

const POSTERS: Record<string, Poster> = {
  // The Exam: the examiner's head, and the word cut in two. Its eye follows Nova (see moving.ts).
  pw_c10_examen: (p) => {
    p.light(p.w, 2, 0, 20, 15, (x, y) => {
      const c = 13.6 - y * 0.42;
      const half0 = 1.2 + y * 0.28;
      return Math.abs(x - c) < half0 ? 0.62 - y * 0.036 : 0;
    });
    p.text(p.b, 'EXA', 2.6, 6.6, 3.7);
    p.text(p.b, 'MEN', 2.6, 11, 3.7);
    stamp(p.a, washer(6.6, 0), 27, 7.4);
    stamp(p.a, washer(2.6, 1.3, 0.5, -0.3), 13.6, 11.2);
  },
  // Metronome: the word beats, the pendulum hangs over it (moving.ts).
  pw_d6_metronome: (p) => {
    p.text(p.b, 'MÉTRO', 2.4, 8.1, 4.5);
    p.text(p.b, 'NOME', 7.2, 13.4, 4.5);
    stamp(p.w, half(9), 18, 15.2);
    stamp(p.a, strip(26, 0.55, 13, 0.16), 18, 2.3);
  },
  // Zigzag: one half of the word for each floor.
  pw_e3_zigzag: (p) => {
    p.text(p.b, 'ZIG', 2, 12.9, 5.4);
    p.text(p.b, 'ZAG', 33.6, 5.2, 5.4, { turn: Math.PI });
    stamp(p.a, gear(5.8, 14, 0.8, 1.2, 5), 18.4, 8.6, 0.12);
    stamp(p.a, gear(3.4, 10, 0.7, 0.9), 27.3, 11.5, 0.3);
    stamp(p.a, gear(2.9, 9, 0.7, 0.8), 9.9, 6, 0.1);
  },
  // Headwind: the fan is at the far end, and the letters nearest to it are already going over.
  pw_f11_contrevent: (p) => {
    stamp(p.a, half(13.5), 15, 21);
    p.text(p.b, 'V', 0.9, 7.9, 4.5);
    p.text(p.b, 'E', 7.6, 7.7, 4.5, { turn: -0.05 });
    p.text(p.b, 'N', 13.9, 7.9, 4.5, { turn: -0.13 });
    p.text(p.b, 'T', 21.4, 7.9, 4.5, { turn: -0.32 });
  },
  // The Quay: the last ship leaves; the first Nova stays to hold the rope.
  pw_n8_quai: (p) => {
    stamp(p.a, washer(4.7, 0), 13.2, 5.8);
    // The ship: one long shell with its row of portholes, already half out of the sheet.
    const hull = new Path2D();
    hull.moveTo(40 * T, 1.6 * T);
    hull.lineTo(20 * T, 1.6 * T);
    hull.bezierCurveTo(16.4 * T, 1.6 * T, 14 * T, 3.6 * T, 14 * T, 5.7 * T);
    hull.bezierCurveTo(14 * T, 7.8 * T, 16.4 * T, 9.8 * T, 20 * T, 9.8 * T);
    hull.lineTo(40 * T, 9.8 * T);
    hull.closePath();
    for (let i = 0; i < 7; i++) {
      hull.moveTo((20.6 + i * 2.3) * T, 4.4 * T);
      hull.arc((19.8 + i * 2.3) * T, 4.4 * T, 0.8 * T, 0, Math.PI * 2);
    }
    p.b.fill(hull, 'evenodd');
    p.b.fillRect(24 * T, 0, 5 * T, 1.7 * T);
    p.text(p.a, 'QUAI', 13.4, 13.99, 3.5);
    // N-0, seen from behind the sun: her head in one ink, her coat in the other.
    for (const [plate, part] of [[p.b, standingUnit(HOLDING)], [p.a, unitHead(HOLDING)]] as const) {
      plate.save();
      plate.translate(5.6 * T, 14 * T);
      plate.scale(5.6, 5.6);
      plate.fill(part, plate === p.a ? 'evenodd' : 'nonzero');
      plate.restore();
    }
    const rope = (x0: number, y0: number, x1: number, y1: number, sag: number) => {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        pts.push([(x0 + (x1 - x0) * u) * T, (y0 + (y1 - y0) * u + sag * 4 * u * (1 - u)) * T]);
      }
      p.top.save();
      p.top.lineWidth = 17;
      p.top.beginPath();
      pts.forEach(([x, y], i) => (i ? p.top.lineTo(x, y) : p.top.moveTo(x, y)));
      p.top.stroke();
      p.top.restore();
      return pts;
    };
    rope(8.05, 9.95, 14.9, 6.2, 1.2);
    stamp(p.top, washer(0.42, 0.18), 15.1, 6.05);
  },
};

const HOLDING: Partial<Pose> = { gx: 0.7, gy: -0.7, hand: { x: 25, y: -20 }, lean: 0, headX: -2, hbx: -15, hfx: 10, f1x: -8, f2x: 9 };

const generic: Poster = (p, room, rnd) => {
  const { c0, r0, c1, r1 } = room.free;
  const w = c1 - c0;
  const h = r1 - r0;
  const parts = PARTS[room.letter] ?? PARTS.c;
  const side = rnd() < 0.5 ? 0 : 1;
  const big = Math.min(w, h * 1.4) * (0.42 + rnd() * 0.12);
  const bx = side ? c1 - big * (0.35 + rnd() * 0.5) : c0 + big * (0.35 + rnd() * 0.5);
  const by = r0 + h * (0.25 + rnd() * 0.5);
  stamp(p.a, parts[0](big, rnd), bx, by, rnd() * 6);
  stamp(p.a, parts[1](big * 0.45, rnd), side ? c0 + w * 0.16 : c1 - w * 0.16, r0 + h * (0.2 + rnd() * 0.6), (rnd() - 0.5) * 0.8);
  if (w > 20) stamp(p.w, parts[2](big * 0.36, rnd), c0 + w * (0.4 + rnd() * 0.25), r0 + h * (0.15 + rnd() * 0.2), (rnd() - 0.5) * 0.6);
  setTitle(p, p.b, room.title, c0 + 0.7, r0 + 0.8, w - 1.4, h - 1.6, rnd() < 0.6);
};

/**
 * The poster under the poster: the first campaign of the station, when the units were still something to look up to.
 * Its head and its title are the right way up for somebody walking on the ceiling.
 */
export function composeUnder(p: Press, room: Room): void {
  const { c0, r0, c1, r1 } = room.free;
  const w = c1 - c0;
  const h = r1 - r0;
  const band = h * 0.27;
  const foot = r1 - 2.4;
  const top = foot - band;
  // One sun for each screen's width of wall, its rays over everything but the band of the title.
  const suns = Math.max(1, Math.round(w / 26));
  for (let i = 0; i < suns; i++) {
    const x = c0 + (w * (i + 0.5)) / suns;
    const span = w / suns / 2;
    const y = r0 + h * 0.32;
    const R = Math.min(h * 0.33, span * 0.62);
    p.a.save();
    p.a.beginPath();
    p.a.rect((x - span) * T, r0 * T, span * 2 * T, (top - 0.3 - r0) * T);
    p.a.clip();
    p.a.beginPath();
    for (let q = 0; q < 22; q++) {
      const a = (q / 22) * Math.PI * 2 + 0.07;
      p.a.moveTo(x * T, y * T);
      p.a.arc(x * T, y * T, 60 * T, a, a + Math.PI / 22);
      p.a.closePath();
    }
    p.a.fill();
    p.a.restore();
    stamp(p.b, washer(R, 0), x, y);
    // The unit in front of it, cut out of the inks: upside down, like whoever looks at it now.
    const u = (R * T) / 32;
    for (const plate of [p.a, p.b]) {
      plate.save();
      plate.globalCompositeOperation = 'destination-out';
      plate.translate(x * T, y * T - 28 * u);
      plate.scale(i % 2 ? -u : u, -u);
      plate.fill(standingUnit(PROUD));
      plate.fill(unitHead(PROUD), 'evenodd');
      plate.restore();
    }
  }
  const { lines, size } = setLarge(room.under ?? room.title, w * 0.96, band);
  lines.forEach((line, i) => p.text(p.a, line, (c0 + c1) / 2, foot - size * (lines.length - 1 - i) * 1.14 - size, size, { turn: Math.PI, align: 'center' }));
}
const PROUD: Partial<Pose> = { gx: 0.6, gy: -0.5, lean: 0, headX: 0, hbx: -17, hby: 6, hfx: 16, hfy: 6, f1x: -7, f2x: 7 };

export function compose(p: Press, room: Room): void {
  (POSTERS[room.id] ?? generic)(p, room, random(seedOf(room.id)));
}
