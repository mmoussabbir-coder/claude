// The people of the theatre, drawn. Each one has a silhouette that can be told from the back row: a heron (Anselme),
// a mouse in a shell (Miette), a bell (Pélagie), a stove (Falot), a ladder that walks (the Bill Poster), a mast (Suzanne).
//
// Bodies are 240 units tall, feet at the origin, facing right. Heads are drawn on their own sheet, about 110 units
// tall around their own centre, and set on the shoulders.

import { Brush, blend, type Mat, type Pts } from './brush';

export type Mood = 'plain' | 'worry' | 'anger' | 'joy' | 'sad';
/** What a drawing needs to know of the moment. */
export interface Act {
  t: number;
  /** Mouth, 0 shut to 1 open. */
  talk: number;
  shut: boolean;
  mood: Mood;
  /** Where the eyes go, −1 to 1. */
  gaze: readonly [number, number];
  /** −1 when the drawing is shown the other way round: what is written must still be read. */
  facing?: 1 | -1;
  /** Umbrellas are shut in here. */
  indoors?: boolean;
}
export interface Person {
  /** Everything, feet at the origin. */
  body(b: Brush, a: Act): void;
  /** The head on its own sheet. */
  head(b: Brush, a: Act): void;
  /** For portraits: what of the head's sheet is shown: centre and half side. */
  frame: readonly [number, number, number];
}

/* ------------------------------------------------------------ colours shared */

const SKIN: Mat = ['#e9bf98', 'W', 'p'];
const WHITE: Mat = ['#f4ecd8', 'W', 'p'];
const BLACK: Mat = ['#231d2b', 'K', 'k'];
const BRASS: Mat = ['#d9a441', 'B', 'p'];
const RED: Mat = ['#c4311f', 'R', 'r'];

/* --------------------------------------------------------- parts of a person */

type HandPose = 'grip' | 'open' | 'point' | 'pinch' | 'rest';
/** A hand, the wrist at (x, y), stretched along `a`. */
export function hand(b: Brush, m: Mat, x: number, y: number, a: number, pose: HandPose, s = 1, flip = 1): void {
  b.at(x, y, a, s, () => {
    const f = (p: Pts): void => void b.limb(m, p, { line: 0.75, shade: 1.6, rim: 0 });
    if (pose === 'rest') {
      b.blob(m, [-4, -6, 8, -8, 20, -5, 28, 2, 26, 7, 16, 7, 6, 8, -4, 6], { line: 0.8, shade: 2.5 });
      b.stroke([13, 1, 20, 2, 26, 4], 1.1);
      f([6, -5, 5, 14, -9, 4.4]);
      return;
    }
    if (pose === 'point') {
      f([10, -4, 6.5, 22, -6, 5.5, 34, -7, 4]);
      b.blob(m, [-4, -7, 8, -9, 17, -5, 19, 3, 13, 10, 3, 9, -4, 6], { line: 0.8, shade: 2.5 });
      for (let i = 0; i < 3; i++) f([9 + i * 0.6, 0 + i * 4, 5.4, 17 - i, 1 + i * 4, 5]);
      f([2, -5, 5.4, 11, -1, 4.6]);
      return;
    }
    if (pose === 'open') {
      f([8, -4, 6, 19, -13, 5, 26, -17, 3.6]);
      f([10, 0, 6, 25, -5, 5, 33, -7, 3.6]);
      f([10, 3, 6, 25, 4, 5, 33, 4, 3.6]);
      f([8, 6, 5.6, 20, 12, 4.6, 26, 15, 3.4]);
      b.blob(m, [-4, -7, 6, -9, 14, -6, 15, 4, 11, 9, 2, 9, -4, 6], { line: 0.7, shade: 2 });
      f([1, -5, 5.6, 4, -15, 4.8, 9, -21, 3.8]);
      return;
    }
    if (pose === 'pinch') {
      f([9, 5, 5.6, 19, 9, 4.8, 22, 15, 3.6]);
      f([10, 1, 5.8, 22, 3, 4.8, 28, 8, 3.6]);
      b.blob(m, [-4, -7, 7, -9, 15, -5, 16, 3, 11, 9, 2, 9, -4, 6], { line: 0.8, shade: 2.2 });
      f([9, -4, 5.8, 20, -8, 5, 28, -4, 3.6]);
      f([2, -6, 5.8, 13, -15, 5, 27, -6, 3.6]);
      return;
    }
    // A fist round something that runs across it.
    b.blob(m, [-5, -7, 5, -10, 15, -8, 19, 0, 15, 9, 5, 11, -5, 7], { line: 0.85, shade: 2.6 });
    for (let i = 0; i < 4; i++) f([6 + (i === 0 || i === 3 ? 0 : 1.4), -8 + i * 5.2, 5.6, 16 + (i === 0 || i === 3 ? 0 : 1.6), -7.4 + i * 4.8, 5.4]);
    f([1, -6 * flip, 5.6, 12, -9.5 * flip, 5]);
  });
}

/** An eye under its lid. Small, wet, and looking somewhere. */
export function eye(b: Brush, x: number, y: number, r: number, a: Act, lid = 0.3, tilt = 0, flesh: Mat = SKIN): void {
  const skin = b.color(flesh);
  b.at(x, y, tilt, 1, () => {
    if (a.shut || a.mood === 'joy') {
      b.stroke(a.mood === 'joy' && !a.shut ? [-r, r * 0.35, 0, -r * 0.55, r, r * 0.35] : [-r, 0, 0, r * 0.55, r, 0], r * 0.5);
      return;
    }
    const white = b.egg(WHITE, 0, 0, r, r * 0.92, 0, { line: 0.55, shade: 0, rim: 0 });
    b.inside(white, () => {
      b.dot(b.dark, a.gaze[0] * r * 0.36, a.gaze[1] * r * 0.3 + r * 0.08, r * 0.5);
      b.dot('#ffffff', a.gaze[0] * r * 0.36 - r * 0.18, a.gaze[1] * r * 0.3 - r * 0.14, r * 0.17);
      const l = lid + (a.mood === 'worry' ? -0.12 : a.mood === 'anger' ? 0.12 : a.mood === 'sad' ? 0.16 : 0);
      b.c.fillStyle = b.look === 'theatre' ? blend(skin, '#7a3a44', 0.3) : b.look === 'affiche' ? '#ffffff' : skin;
      b.c.fillRect(-r * 1.4, -r * 1.4, r * 2.8, r * 0.48 + r * 1.84 * l);
    });
    const ly = -r * 0.92 + r * 1.84 * (lid + (a.mood === 'sad' ? 0.16 : a.mood === 'anger' ? 0.12 : a.mood === 'worry' ? -0.12 : 0));
    b.stroke([-r * 1.12, ly + r * 0.34, -r * 0.4, ly - r * 0.06, r * 0.5, ly - r * 0.02, r * 1.18, ly + r * 0.4], r * 0.42);
  });
}

/** Eyebrows do half of the acting. `side` −1 for the far one… the inner end rises when worried, falls when angry. */
export function brow(b: Brush, m: Mat, x: number, y: number, w: number, h: number, a: Act, inner: 1 | -1): void {
  const k = a.mood === 'worry' ? -0.34 : a.mood === 'sad' ? -0.42 : a.mood === 'anger' ? 0.42 : a.mood === 'joy' ? -0.05 : 0;
  const up = a.mood === 'worry' ? -4 : a.mood === 'joy' ? -5 : a.mood === 'anger' ? 3 : 0;
  b.at(x, y + up - a.talk * 1.4, k * inner, 1, () => b.blob(m, [-w, h * 0.5, -w * 0.5, -h * 0.55, w * 0.3, -h * 0.75, w * 1.05, h * 0.1, w * 0.4, h * 0.42, -w * 0.3, h * 0.5], { line: 0.6, shade: 0, rim: 0 }));
}

export function cheek(b: Brush, x: number, y: number, r: number): void {
  if (b.look !== 'theatre') return;
  const g = b.c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(201,84,62,0.5)');
  g.addColorStop(1, 'rgba(201,84,62,0)');
  b.c.fillStyle = g;
  b.c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Sets a head on its neck: the same drawing as the portrait, smaller, with lines that stay as thick. */
function setHead(b: Brush, p: Person, a: Act, x: number, y: number, turn: number, k = 0.6): void {
  const small = new Brush(b.c, b.look, { ink: b.ink, paper: b.paper }, 1.7 / k * 0.78);
  b.at(x, y, turn, k, () => p.head(small, a));
}

/* ------------------------------------------------------------------ Anselme */

const COAT: Mat = ['#2c3044', 'K', 'k'];
const COAT_IN: Mat = ['#7c2f35', 'R', 'w'];
const GREY: Mat = ['#d9d3c8', 'W', 'p'];
const TROUSERS: Mat = ['#474a5c', 'K', 'k'];

const anselme: Person = {
  frame: [8, -6, 66],
  head(b, a) {
    const nod = a.talk;
    // Wild white hair behind the ear, what is left of it.
    b.blob(GREY, [-14, -30, -30, -36, -50, -34, -50, -34, -44, -26, -44, -26, -62, -20, -62, -20, -50, -12, -50, -12, -62, -2, -62, -2, -46, 0, -46, 0, -52, 12, -52, 12, -36, 12, -20, 8, -12, -6], { shade: 5 });
    // The skull, long, and a chin that has given up.
    const face = b.blob(SKIN, [-10, -66, 10, -66, 27, -54, 33, -36, 31, -22, 34, -4, 33, 16, 25, 34, 12, 44, -2, 43, -14, 32, -22, 12, -32, 0, -38, -22, -34, -46, -24, -60], { shade: 8, rim: 2 });
    b.inside(face, () => {
      cheek(b, 16, 14, 18);
      b.stroke([-18, -52, -4, -57, 14, -55, 24, -48], 1.4);
      b.stroke([-16, -43, 0, -47, 16, -45, 26, -40], 1.4);
    });
    // Ear
    b.blob(SKIN, [-20, -12, -10, -18, -5, -8, -8, 4, -16, 8, -22, 0], { shade: 3 });
    eye(b, 5, -15, 7, a, 0.36);
    eye(b, 27, -17, 5.6, a, 0.36);
    b.stroke([-1, -5, 5, -3, 12, -6], 1.4);
    brow(b, GREY, 3, -30, 12, 10, a, 1);
    brow(b, GREY, 28, -32, 8, 9, a, -1);
    // Mouth, behind the moustache; it only shows when he speaks.
    if (nod > 0.05) b.blob(BLACK, [12, 32, 24, 30, 30, 34, 26, 36 + nod * 9, 16, 36 + nod * 9], { shade: 0, rim: 0, line: 0.4 });
    // The nose: a beak.
    b.blob(SKIN, [18, -20, 25, -18, 38, -8, 55, 8, 64, 20, 62, 28, 53, 30, 44, 25, 34, 24, 24, 20, 19, 6], { shade: 5, rim: 2 });
    b.stroke([46, 22, 50, 18, 55, 20], 1.6);
    b.stroke([26, 18, 24, 13, 27, 8], 1.4);
    // Forty seasons of moustache.
    b.at(28, 26 + nod * 1.6, 0.04 + nod * 0.05, 1, () => {
      b.blob(GREY, [2, -4, 12, -4, 24, 2, 30, 14, 31, 28, 31, 28, 24, 20, 14, 14, 4, 12, -8, 17, -18, 26, -28, 28, -28, 28, -26, 14, -17, 3, -6, -3], { shade: 6 });
      b.stroke([2, 0, 14, 4, 24, 14], 1.1);
      b.stroke([-2, 1, -12, 7, -21, 19], 1.1);
      b.stroke([4, 3, 12, 8, 20, 15], 0.9);
    });
    // Half-moon glasses, low on the beak.
    for (const [x, y, r] of [[13, -2, 12], [40, -4, 9.5]] as const) {
      const g = b.look === 'theatre' ? 'rgba(214,236,240,0.42)' : b.look === 'affiche' ? '#ffffff' : b.paper;
      b.mark(g, [x - r, y - 3, x - r, y - 3, x + r, y - 4, x + r, y - 4, x + r * 0.8, y + 4, x, y + 8, x - r * 0.8, y + 5], b.look === 'theatre' ? 1 : 0.7);
      b.stroke([x - r, y - 3, x, y - 4, x + r, y - 4], 3, b.look === 'affiche' ? b.color(BRASS) : b.dark, 0.7);
      b.stroke([x - r, y - 3, x - r * 0.8, y + 5, x, y + 8, x + r * 0.8, y + 4, x + r, y - 4], 2, b.look === 'affiche' ? b.color(BRASS) : b.dark, 0.7);
    }
    b.stroke([25, -3, 28, -7, 31, -4], 2.2, b.dark, 0.7);
    b.stroke([1, -4, -10, -8], 1.8, b.dark, 0.7);
    // The headset: a steel band, a cup of brown bakelite, and the microphone in front of the moustache.
    b.limb(BLACK, [-18, -14, 6, -26, -42, 6, -14, -68, 6, 8, -73, 5], { shade: 2, flat: true });
    b.egg(['#5d3a26', 'K', 'k'], -15, -5, 14, 18, 0.1, { shade: 5, rim: 2.4 });
    b.egg(BRASS, -13, -5, 7.5, 10, 0.1, { shade: 3 });
    b.dot(b.dark, -13, -5, 2.4);
    b.stroke([-10, 11, 0, 38, 24, 48, 40, 48], 3.4, b.dark, 0.8);
    b.egg(BLACK, 43, 47, 6.5, 5, -0.2, { shade: 2, flat: true });
  },
  body(b, a) {
    const { t } = a;
    const sway = Math.sin(t * 1.1) * 1.4;
    // The wire of the headset goes down behind him, to nowhere.
    b.stroke([-14, -190, -46, -150, -44, -80, -60, -30, -52, -3, -74, 0], 3.2, b.dark, 0.6);
    // Legs of a wader: one straight, one tired.
    b.limb(TROUSERS, [4, -104, 19, 5, -54, 13, 9, -10, 11], { shade: 4 });
    b.blob(BLACK, [2, -13, 16, -13, 22, -8, 38, -4, 42, 0, 42, 0, 2, 0, 2, 0], { shade: 2, flat: true });
    b.limb(TROUSERS, [-8, -104, 20, -13, -56, 14, -9, -10, 12], { shade: 4 });
    b.blob(BLACK, [-17, -13, -3, -13, 3, -8, 20, -4, 24, 0, 24, 0, -17, 0, -17, 0], { shade: 2, flat: true });
    // Far arm behind: it holds the stopwatch up to the light.
    b.limb(COAT, [18, -168, 17, 40, -142, 14, 52, -164 + sway, 12], { shade: 4 });
    b.limb(WHITE, [51, -163 + sway, 13, 54, -170 + sway, 13], { shade: 2 });
    b.stroke([60, -186 + sway, 66, -160, 48, -132, 26, -126], 2, b.color(BRASS), 0.8);
    hand(b, SKIN, 54, -170 + sway, -1.25, 'pinch', 0.95);
    b.egg(BRASS, 64, -204 + sway, 12.5, 12.5, 0, { shade: 4, rim: 2 });
    b.egg(WHITE, 64, -204 + sway, 8.6, 8.6, 0, { shade: 0, line: 0.6 });
    b.at(64, -204 + sway, t * 0.9, 1, () => b.stroke([0, 2, 0, -7.6], 2, b.dark, 0.6));
    b.limb(BRASS, [64, -218 + sway, 5, 64, -221 + sway, 5], { shade: 0 });
    // Tailcoat: hunched back, nothing in the belly, tails like a folded wing.
    b.blob(COAT, [-6, -186, 8, -186, 20, -172, 23, -150, 18, -124, 20, -104, 14, -90, 14, -90, -4, -92, -12, -70, -22, -44, -34, -26, -34, -26, -42, -40, -40, -76, -34, -112, -36, -146, -28, -172, -18, -183], { shade: 10, rim: 2.4 });
    b.blob(COAT_IN, [-8, -88, -4, -92, -14, -66, -24, -42, -34, -28, -26, -58, -16, -84], { shade: 2, line: 0.5 });
    b.blob(WHITE, [4, -184, 14, -178, 19, -160, 15, -132, 15, -132, 8, -152, 2, -172], { shade: 2, line: 0.7 });
    b.stroke([1, -176, 8, -150, 14, -128, 17, -104], 2.4);
    for (let i = 0; i < 3; i++) b.egg(BRASS, 9 + i * 2.6, -132 + i * 13, 2.6, 2.6, 0, { shade: 0, line: 0.6 });
    b.blob(RED, [6, -184, 16, -190, 18, -180, 16, -174, 7, -178, -3, -174, -4, -184], { shade: 2, line: 0.7 });
    // Near arm: the running order, held against the ribs since the first night.
    b.at(12, -122, -0.16, 1, () => {
      b.solid(['#8a5b34', 'K', 'k'], [-17, -24, 21, -24, 21, 28, -17, 28], { shade: 3, line: 0.9 });
      b.solid(WHITE, [-14, -20, 18, -20, 18, 24, -14, 24], { shade: 0, line: 0.4 });
      for (let i = 0; i < 6; i++) b.stroke([-10, -12 + i * 6, 2, -13 + i * 6, 14 - (i % 3) * 5, -12 + i * 6], 1.6, i === 2 ? b.color(RED) : b.dark, 0.6);
      b.limb(BRASS, [-5, -24, 6, 9, -24, 6], { shade: 1 });
    });
    b.limb(COAT, [-20, -168, 21, -38, -132, 17, -10, -110, 14], { shade: 6, rim: 2 });
    b.blob(['#6d5a4a', 'B', 'w'], [-42, -138, -33, -141, -28, -132, -34, -124, -42, -128], { shade: 0, line: 0.6 });
    b.limb(WHITE, [-10, -110, 14, -3, -108, 13], { shade: 2 });
    hand(b, SKIN, -2, -108, 0.12, 'rest', 0.92);
    setHead(b, anselme, a, 10, -218 + a.talk, 0.1 + sway * 0.01, 0.6);
  },
};

/* ------------------------------------------------------------------- Miette */

const SHELL: Mat = ['#c9973f', 'B', 'p'];
const HOLE: Mat = ['#1c1420', 'K', 'k'];
const WOOL: Mat = ['#6b5a9c', 'B', 'w'];
const BROWN: Mat = ['#5b3828', 'K', 'k'];
const PENCIL: Mat = ['#e8b23a', 'R', 'r'];

const miette: Person = {
  frame: [2, -10, 62],
  head(b, a) {
    // A bun made in a hurry, with everything she writes with stuck in it.
    b.limb(PENCIL, [-46, -66, 5.5, 22, -84, 5.5], { shade: 1.6 });
    b.blob(WHITE, [22, -87, 30, -86, 30, -86, 22, -81], { shade: 0, line: 0.6 });
    b.blob(BROWN, [-26, -58, -30, -76, -16, -90, 2, -88, 14, -76, 12, -60], { shade: 5, rim: 2.4 });
    b.stroke([-22, -70, -10, -80, 6, -76], 1.8, b.look === 'theatre' ? '#94644a' : b.paper);
    b.stroke([-20, -62, -4, -70, 8, -66], 1.8, b.look === 'theatre' ? '#94644a' : b.paper);
    b.limb(['#c4311f', 'W', 'p'], [-34, -88, 5.5, 26, -62, 5.5], { shade: 1.6 });
    // Hair to the jaw, cut by herself.
    b.blob(BROWN, [-4, -66, 24, -60, 42, -38, 46, -10, 50, 16, 50, 16, 38, 10, 36, 20, 36, 20, 26, 8, -24, 8, -34, 22, -34, 22, -38, 10, -52, 18, -52, 18, -48, -10, -44, -38, -28, -60], { shade: 7, rim: 2.4 });
    // Ears, larger than one would choose.
    b.blob(SKIN, [-38, -14, -48, -20, -50, -8, -44, 4, -36, 4], { shade: 3 });
    b.blob(SKIN, [38, -14, 47, -20, 49, -8, 43, 4, 36, 4], { shade: 3 });
    const face = b.blob(SKIN, [-36, -20, -28, -40, 0, -46, 28, -40, 36, -20, 34, 2, 24, 22, 10, 37, 2, 40, -8, 36, -23, 22, -34, 2], { shade: 7, rim: 2 });
    b.inside(face, () => {
      cheek(b, -22, 14, 15);
      cheek(b, 25, 14, 15);
      for (const [x, y] of [[-24, 13], [-18, 17], [-14, 12], [20, 13], [25, 17], [30, 12]]) b.dot(b.look === 'theatre' ? '#a85a3c' : b.dark, x, y, 1.3);
    });
    // The fringe
    b.blob(BROWN, [-38, -12, -40, -34, -22, -54, 4, -54, 28, -48, 40, -30, 39, -12, 39, -12, 30, -26, 30, -26, 20, -20, 20, -20, 12, -31, 12, -31, 0, -23, 0, -23, -8, -33, -8, -33, -20, -21, -20, -21, -28, -28, -28, -28], { shade: 5, rim: 2.2 });
    // The glasses: two shop windows. The light of the stage in each of them.
    const lens = (x: number, r: number): void => {
      const g = b.egg(['#f6f0dc', 'W', 'p'], x, -4, r, r, 0, { shade: 0, rim: 0, line: 0 });
      b.inside(g, () => {
        eye(b, x + a.gaze[0] * 1.5, -3, 9.6, { ...a, shut: a.shut }, 0.12);
        if (b.look === 'theatre') b.mark('#ffffff', [x - r, -14, x - r * 0.2, -22, x + 1, -20, x - r * 0.9, 4], 0.4);
      });
      const ring: number[] = [];
      for (let i = 0; i <= 24; i++) ring.push(x + Math.cos((i / 24) * 6.283) * r, -4 + Math.sin((i / 24) * 6.283) * r);
      b.stroke(ring, 6.4, b.dark, 0.92);
      b.stroke(ring, 3, b.look === 'theatre' ? '#d9a441' : b.look === 'affiche' ? '#1b35ff' : b.paper, 0.92);
    };
    lens(-17, 17.5);
    lens(20, 16.5);
    b.stroke([-1, -6, 2, -9, 5, -6], 3.4, b.dark, 0.8);
    brow(b, BROWN, -18, -28, 9, 5, a, 1);
    brow(b, BROWN, 21, -28, 8, 5, a, -1);
    // A small nose that has read a lot, two front teeth.
    b.blob(['#e3a883', 'W', 'p'], [-1, 6, 4, 5, 9, 10, 7, 15, 1, 15, -3, 11], { shade: 2, line: 0.75 });
    const o = a.talk;
    if (o > 0.05 || a.mood === 'joy') {
      const h = 3 + o * 9;
      const m = b.blob(['#5a1f26', 'K', 'k'], [-7, 21, 2, 20, 12, 21, 9, 22 + h, 2, 24 + h, -5, 22 + h], { shade: 0, rim: 0, line: 0.7, flat: true });
      b.inside(m, () => b.solid(WHITE, [-3, 18, 7, 18, 7, 25, -3, 25], { shade: 0, rim: 0, line: 0.3 }));
    } else {
      b.stroke(a.mood === 'sad' || a.mood === 'worry' ? [-5, 26, 2, 23, 9, 26] : [-6, 23, 2, 26, 11, 22], 2.4);
      b.solid(WHITE, [-1, 24.5, 5.5, 24.2, 5.2, 28.5, -0.6, 28.7], { shade: 0, rim: 0, line: 0.35 });
    }
  },
  body(b, a) {
    const { t } = a;
    const bob = Math.sin(t * 0.7) * 2;
    // The prompter's shell, gilded for the audience and bare on her side.
    const rib: number[] = [];
    for (let i = 0; i <= 10; i++) {
      const u = Math.PI + (i / 10) * Math.PI;
      rib.push(Math.cos(u) * 92, -8 + Math.sin(u) * 128);
      if (i < 10) {
        const v = Math.PI + ((i + 0.5) / 10) * Math.PI;
        rib.push(Math.cos(v) * 101, -8 + Math.sin(v) * 139);
      }
    }
    b.blob(SHELL, [-94, 0, -94, 0, ...rib, 94, 0, 94, 0], { shade: 10, rim: 3 });
    for (let i = 1; i < 10; i++) {
      const u = Math.PI + (i / 10) * Math.PI;
      b.stroke([Math.cos(u) * 66, -6 + Math.sin(u) * 92, Math.cos(u) * 90, -8 + Math.sin(u) * 126], 3, b.look === 'affiche' ? '#ffffff' : b.dark);
    }
    const hole = b.blob(HOLE, [-72, 0, -72, 0, -70, -52, -48, -86, 0, -100, 48, -86, 70, -52, 72, 0, 72, 0], { shade: 0, rim: 0, flat: true });
    b.inside(hole, () => {
      if (b.look === 'theatre') {
        const g = b.c.createRadialGradient(0, -18, 8, 0, -30, 84);
        g.addColorStop(0, 'rgba(240,190,104,0.6)');
        g.addColorStop(1, 'rgba(240,190,104,0)');
        b.c.fillStyle = g;
        b.c.fillRect(-90, -120, 180, 130);
      }
      // Books behind her, in piles.
      const spines: readonly Mat[] = [['#8c3a34', 'R', 'r'], ['#3f6a72', 'B', 'w'], ['#d2b06a', 'W', 'p'], ['#5b4b78', 'B', 'w'], ['#a8552f', 'R', 'p']];
      for (let i = 0; i < 6; i++) b.solid(spines[i % 5], [-70 + (i % 3) * 2, -14 - i * 11, -36 + (i % 2) * 3, -14 - i * 11, -36 + (i % 2) * 3, -4 - i * 11, -70 + (i % 3) * 2, -4 - i * 11], { shade: 2, line: 0.6 });
      for (let i = 0; i < 4; i++) b.solid(spines[(i + 2) % 5], [40 - (i % 2) * 3, -14 - i * 11, 72, -14 - i * 11, 72, -4 - i * 11, 40 - (i % 2) * 3, -4 - i * 11], { shade: 2, line: 0.6 });
    });
    b.blob(WOOL, [-34, 0, -34, 0, -32, -20, -14, -34, 14, -34, 32, -20, 34, 0, 34, 0], { shade: 6 });
    b.blob(WHITE, [-12, -33, 0, -24, 12, -33, 18, -26, 4, -16, 0, -22, -4, -16, -18, -26], { shade: 1.5, line: 0.7 });
    setHead(b, miette, a, bob, -52 + a.talk, bob * 0.012, 0.62);
    // The book, open on the edge of the stage, and her fingers on the line.
    b.blob(BROWN, [-54, -4, -54, -4, -2, -14, 0, -10, 2, -14, 54, -4, 54, -4, 54, 5, 54, 5, -54, 5, -54, 5], { shade: 2, flat: true });
    b.blob(WHITE, [-51, -8, -51, -8, -26, -20, 0, -11, 0, -11, 0, 0, 0, 0, -26, -7, -51, 1, -51, 1], { shade: 3, line: 0.8 });
    b.blob(WHITE, [51, -8, 51, -8, 26, -20, 0, -11, 0, -11, 0, 0, 0, 0, 26, -7, 51, 1, 51, 1], { shade: 3, line: 0.8 });
    for (let i = 0; i < 3; i++) {
      b.stroke([-42, -7 + i * 3.4, -26, -13 + i * 3.6, -8, -7 + i * 3], 1.2, i === 1 ? b.color(RED) : b.dark);
      b.stroke([8, -7 + i * 3, 26, -13 + i * 3.6, 42, -7 + i * 3.4], 1.2);
    }
    b.limb(WOOL, [-32, -14, 14, -52, -4, 12], { shade: 3 });
    b.limb(WOOL, [32, -14, 14, 50, -2, 12], { shade: 3 });
    hand(b, SKIN, -52, -3, -0.12, 'rest', 0.72);
    b.at(50, 0, 0, 1, () => { b.c.scale(-1, 1); hand(b, SKIN, 0, -1, -0.1, 'point', 0.68); });
  },
};

/* ------------------------------------------------------------------ Pélagie */

const DRESS: Mat = ['#8e2f4c', 'K', 'k'];
const SLEEVE: Mat = ['#c4677c', 'B', 'p'];
const HAIR_RED: Mat = ['#d9502a', 'R', 'p'];
const TAPE: Mat = ['#f0c048', 'W', 'p'];
const APRON: Mat = ['#efe3c6', 'W', 'p'];

const pelagie: Person = {
  frame: [0, -26, 78],
  head(b, a) {
    // Hair wound up like a ball of wool, tall as a cake. It is where the pins live.
    b.blob(HAIR_RED, [-30, -30, -46, -52, -40, -82, -14, -98, 16, -98, 38, -82, 42, -54, 30, -30], { shade: 10, rim: 3 });
    for (const p of [[-40, -58, -16, -46, 14, -44, 38, -54], [-42, -72, -12, -60, 16, -60, 40, -70], [-30, -88, -6, -76, 18, -76, 33, -86]]) b.stroke(p, 2.4, b.look === 'theatre' ? '#8e2a1c' : b.dark);
    for (const [x, y, a1, m] of [[-26, -78, -0.62, 0], [-4, -92, -0.1, 1], [18, -86, 0.34, 2], [32, -66, 0.85, 0]] as const) {
      b.at(x, y, a1, 1, () => {
        b.limb(['#c8ccd6', 'W', 'p'], [0, 8, 2.4, 0, -22, 2.4], { shade: 0, line: 0.8 });
        b.egg(([RED, TAPE, ['#4f8a94', 'B', 'k']] as readonly Mat[])[m], 0, -25, 5.6, 5.6, 0, { shade: 2, rim: 1.4, line: 0.8 });
      });
    }
    // A bobbin for each ear.
    b.solid(['#4f8a94', 'B', 'w'], [-42, 4, -32, 4, -32, 20, -42, 20], { shade: 2.6, line: 0.8 });
    b.limb(['#b98a4e', 'W', 'p'], [-44, 3, 4.5, -30, 3, 4.5], { shade: 0, line: 0.7 });
    b.limb(['#b98a4e', 'W', 'p'], [-44, 21, 4.5, -30, 21, 4.5], { shade: 0, line: 0.7 });
    // Broad cheeks, a chin and the chin of that chin.
    b.blob(SKIN, [-22, 26, 22, 26, 30, 38, 18, 52, -4, 54, -24, 46, -28, 34], { shade: 7 });
    const face = b.blob(SKIN, [-34, -22, -20, -40, 6, -44, 28, -36, 37, -18, 38, 4, 40, 18, 30, 34, 12, 42, -8, 41, -26, 32, -37, 14, -38, -6], { shade: 8, rim: 2 });
    b.inside(face, () => {
      cheek(b, -18, 16, 20);
      cheek(b, 30, 15, 17);
    });
    b.stroke([-10, 34, 4, 37, 16, 33], 1.4);
    // The hairline: two waves drawn back from a parting, and a curl that never obeyed.
    b.blob(HAIR_RED, [-40, 2, -43, -20, -34, -42, -6, -50, 18, -48, 36, -38, 42, -16, 40, 0, 40, 0, 35, -14, 26, -28, 12, -36, 12, -36, -2, -30, -18, -24, -28, -12, -32, 6, -30, 16, -36, 18], { shade: 5, rim: 2.4 });
    b.stroke([12, -37, -6, -40, -26, -28, -36, -8], 2, b.look === 'theatre' ? '#8e2a1c' : b.dark);
    b.stroke([14, -37, 28, -34, 37, -20], 2, b.look === 'theatre' ? '#8e2a1c' : b.dark);
    b.stroke([-33, 12, -30, 24, -24, 20, -28, 15], 2.6, b.look === 'theatre' ? '#d9502a' : b.dark, 0.5);
    // Eyes that have seen every actor in his underwear.
    const shadow = b.look === 'theatre' ? '#5f8f96' : b.look === 'affiche' ? '#1b35ff' : blend(b.paper, b.ink, 0.35);
    if (!a.shut && a.mood !== 'joy') {
      b.mark(shadow, [-19, -10, -10, -19, 2, -11, -8, -6], 0.85);
      b.mark(shadow, [15, -11, 25, -19, 34, -10, 25, -6], 0.85);
    }
    eye(b, -8, -8, 8, a, 0.42, 0.06);
    eye(b, 24, -9, 7, a, 0.42, -0.06);
    for (const [x, s] of [[-16, -1], [31, 1]] as const) b.stroke([x, -8, x + s * 6, -12], 2.2, b.dark, 0.3);
    brow(b, ['#8e2a1c', 'K', 'k'], -9, -22, 11, 4, a, 1);
    brow(b, ['#8e2a1c', 'K', 'k'], 24, -23, 8.5, 4, a, -1);
    b.blob(['#e0a37e', 'W', 'p'], [8, -6, 14, -6, 20, 4, 22, 11, 15, 15, 7, 13, 6, 6], { shade: 3, line: 0.8 });
    b.dot(b.dark, -14, 17, 2);
    // The mouth holds two pins and an opinion.
    const o = a.talk * 8;
    const lips: Mat = ['#b3262d', 'R', 'r'];
    const m = b.blob(lips, [-2, 23, 6, 19, 12, 21, 18, 19, 28, 22, 21, 28 + o, 12, 30 + o, 3, 28 + o], { shade: 0, rim: 1.2, line: 0.8 });
    if (o > 1) b.inside(m, () => b.mark('#4a1420', [3, 23, 12, 23, 22, 23, 18, 26 + o * 0.8, 6, 26 + o * 0.8]));
    else b.stroke(a.mood === 'worry' || a.mood === 'sad' ? [0, 26, 12, 23, 26, 26] : [-1, 23, 12, 25, 27, 21], 1.8);
    b.at(20, 24, 0.1 + a.talk * 0.1, 1, () => {
      b.limb(['#c8ccd6', 'W', 'p'], [0, 0, 2, 26, -3, 2], { shade: 0, line: 0.7 });
      b.egg(TAPE, 28, -3.4, 3.6, 3.6, 0, { shade: 0, line: 0.7 });
      b.limb(['#c8ccd6', 'W', 'p'], [0, 2, 2, 24, 7, 2], { shade: 0, line: 0.7 });
      b.egg(RED, 26, 7.5, 3.6, 3.6, 0, { shade: 0, line: 0.7 });
    });
  },
  body(b, a) {
    const { t } = a;
    const sew = Math.sin(t * 4.2);
    // Slippers.
    for (const x of [-26, 22]) {
      b.limb(['#5a3a4c', 'K', 'k'], [x, -30, 15, x, -10, 13], { shade: 3 });
      b.blob(['#3f6a72', 'B', 'p'], [x - 11, -10, x + 8, -12, x + 24, -5, x + 27, 0, x + 27, 0, x - 12, 0, x - 12, 0], { shade: 2.5 });
      b.egg(TAPE, x + 16, -8, 4.4, 4.4, 0, { shade: 1, line: 0.7 });
    }
    // Far arm: the needle goes up, and the thread with it.
    b.limb(SLEEVE, [34, -138, 25, 62, -112, 21, 72, -134 + sew * 8, 16], { shade: 6 });
    hand(b, SKIN, 73, -140 + sew * 8, -1.05, 'pinch', 1);
    b.stroke([8, -92, 34, -100, 62, -128 + sew * 4, 92, -170 + sew * 10], 1.6, b.color(RED), 0.8);
    b.limb(['#dfe3ea', 'W', 'p'], [84, -160 + sew * 8, 2.4, 97, -180 + sew * 12, 1.6], { shade: 0, line: 0.7 });
    // The dress: a bell that has rung for every costume in the house.
    const skirt = b.blob(DRESS, [-24, -158, 6, -164, 32, -156, 38, -132, 44, -110, 58, -78, 66, -44, 64, -22, 64, -22, 34, -16, 0, -14, -34, -16, -66, -22, -66, -22, -68, -48, -58, -82, -44, -112, -36, -136], { shade: 14, rim: 3 });
    b.inside(skirt, () => {
      for (const p of [[-34, -100, -46, -60, -46, -14], [-12, -96, -18, -60, -16, -10], [40, -98, 48, -60, 46, -14]]) b.stroke(p, 3, b.look === 'theatre' ? '#5d1a34' : b.look === 'affiche' ? '#ffffff' : b.paper, 0.1);
    });
    const apron = b.blob(APRON, [-16, -112, 26, -114, 38, -78, 44, -36, 20, -26, -8, -26, -30, -34, -28, -76], { shade: 7, rim: 2 });
    b.inside(apron, () => {
      // Patches; none of them matches.
      b.solid(['#4f8a94', 'B', 'w'], [-22, -60, -2, -64, 0, -42, -20, -38], { shade: 0, line: 0.5 });
      b.solid(['#d98a3c', 'R', 'r'], [20, -56, 40, -52, 38, -30, 18, -34], { shade: 0, line: 0.5 });
      for (let i = 0; i < 4; i++) b.stroke([-20 + i * 6, -63 - i, -19 + i * 6, -58 - i], 1.4);
    });
    b.limb(DRESS, [-22, -112, 9, 6, -108, 9, 32, -114, 9], { shade: 2 });
    // Scissors at the belt.
    b.at(-28, -98, 0.24, 1, () => {
      b.stroke([0, -10, 0, 4], 2, b.dark, 0.8);
      b.egg(['#c8ccd6', 'W', 'p'], -5, 8, 6, 7, 0.3, { shade: 1.5, line: 0.9 });
      b.egg(['#c8ccd6', 'W', 'p'], 6, 8, 6, 7, -0.3, { shade: 1.5, line: 0.9 });
      b.dot(b.dark, -5, 8, 2.8, 3.8, 0.3);
      b.dot(b.dark, 6, 8, 2.8, 3.8, -0.3);
      b.blob(['#dfe3ea', 'W', 'p'], [-4, 14, 4, 14, 3, 34, 0, 42, 0, 42, -3, 34], { shade: 1.5, line: 0.8 });
    });
    // The tape measure, round her neck since the first night.
    b.limb(TAPE, [-20, -160, 8, -26, -130, 8, -22, -100, 8, -34, -76, 8], { shade: 2 });
    b.limb(TAPE, [24, -160, 8, 32, -132, 8, 28, -112, 8], { shade: 2 });
    for (let i = 0; i < 5; i++) b.stroke([-28 + i * 1.2, -146 + i * 12, -22 + i * 1.2, -146 + i * 12], 1.4);
    // Near arm: strong, and it holds the hem.
    b.limb(SLEEVE, [-34, -138, 27, -58, -104, 23, -24, -88, 17], { shade: 7, rim: 2.4 });
    b.limb(SKIN, [-26, -89, 14, -10, -90, 12], { shade: 3 });
    hand(b, SKIN, -10, -90, -0.05, 'grip', 0.96);
    b.blob(['#e0ae4c', 'B', 'p'], [0, -98, 16, -100, 30, -88, 26, -72, 30, -58, 14, -62, 4, -56, 2, -76], { shade: 4 });
    setHead(b, pelagie, a, 6, -188 + a.talk, Math.sin(t * 0.9) * 0.03, 0.66);
  },
};

/* -------------------------------------------------------------------- Falot */

const TUNIC: Mat = ['#3a4668', 'K', 'k'];
const LEATHER: Mat = ['#4b2c1e', 'K', 'k'];
const TASH: Mat = ['#2a1a18', 'K', 'k'];

const falot: Person = {
  frame: [4, -8, 72],
  head(b, a) {
    const o = a.talk;
    // Neck like a bollard, jaw like a drawer.
    b.blob(SKIN, [-28, 10, 26, 10, 30, 40, -30, 42], { shade: 6 });
    const face = b.blob(SKIN, [-36, -26, 30, -28, 38, -8, 41, 14, 40, 36 + o * 3, 26, 50 + o * 4, 0, 54 + o * 4, -24, 48 + o * 3, -38, 28, -40, 0], { shade: 9, rim: 2 });
    b.inside(face, () => {
      cheek(b, -14, 14, 20);
      cheek(b, 34, 14, 16);
      if (b.look !== 'affiche') for (let i = 0; i < 16; i++) b.dot(b.look === 'theatre' ? '#a97b62' : b.dark, -28 + (i * 37) % 62, 38 + ((i * 13) % 12), 0.9);
    });
    b.blob(SKIN, [-38, -2, -48, -8, -52, 4, -46, 16, -37, 14], { shade: 3 });
    b.stroke([-45, 1, -43, 9], 1.4);
    eye(b, 2, -8, 6, a, 0.3);
    eye(b, 27, -9, 5.2, a, 0.3);
    b.stroke([-5, 0, 2, 3, 9, 0], 1.4);
    // Mouth, somewhere under there.
    if (o > 0.05) b.blob(['#4a1420', 'K', 'k'], [2, 34, 16, 32, 30, 34, 26, 40 + o * 9, 16, 42 + o * 9, 6, 40 + o * 9], { shade: 0, rim: 0, line: 0.6, flat: true });
    // The moustache: waxed, regulation, three handbreadths.
    b.at(17, 26 + o * 1.5, Math.sin(a.t * 13) * 0.02 * o, 1, () => {
      b.blob(TASH, [0, -7, 13, -9, 28, -2, 38, 0, 48, -9, 47, -20, 47, -20, 57, -10, 53, 5, 40, 14, 22, 15, 8, 11, 0, 7, -10, 13, -26, 17, -44, 14, -58, 2, -60, -14, -60, -14, -50, -5, -38, -2, -26, -5, -12, -9], { shade: 5, rim: 3 });
      const light = b.look === 'theatre' ? '#6e4a3e' : b.look === 'affiche' ? '#ffffff' : b.paper;
      b.stroke([4, -2, 18, 2, 34, 7], 1.8, light);
      b.stroke([-4, -2, -20, 3, -42, 5], 1.8, light);
      b.stroke([-8, 4, -24, 9, -38, 9], 1.4, light);
    });
    b.blob(['#d9745a', 'R', 'r'], [10, -8, 18, -10, 30, 0, 36, 10, 32, 20, 20, 22, 9, 18, 6, 8], { shade: 4, rim: 2.4 });
    b.stroke([24, 17, 27, 13, 32, 14], 1.6);
    // Under the peak, brows like two brushes.
    brow(b, TASH, 0, -20, 13, 8, a, 1);
    brow(b, TASH, 28, -21, 10, 8, a, -1);
    // The helmet: polished every night for forty years, for a fire that never came.
    b.blob(BRASS, [-54, -22, -50, -30, -44, -34, -44, -60, -26, -84, 4, -90, 32, -80, 44, -58, 44, -36, 56, -28, 68, -16, 68, -16, 40, -20, 0, -24, -30, -20], { shade: 12, rim: 4 });
    b.blob(['#f0c866', 'W', 'w'], [-44, -70, -34, -96, -6, -110, 26, -100, 42, -78, 42, -78, 20, -88, -4, -92, -26, -84], { shade: 5, rim: 2.4 });
    for (let i = 0; i < 5; i++) b.stroke([-32 + i * 14, -84 - Math.sin((i + 0.6) * 0.62) * 9, -30 + i * 14, -96 - Math.sin((i + 0.6) * 0.62) * 11], 2);
    b.stroke([-46, -38, -10, -44, 24, -42, 44, -36], 3.4);
    // The badge: a flame under a bucket.
    b.blob(RED, [2, -78, 20, -78, 22, -60, 11, -48, 0, -60], { shade: 3, rim: 1.6 });
    b.blob(TAPE, [11, -74, 17, -64, 11, -56, 5, -64], { shade: 0, line: 0.6 });
    // Chin strap.
    b.stroke([-42, -22, -40, 24, -20, 50 + o * 4, 6, 56 + o * 4], 4.6, b.dark, 0.8);
    b.egg(BRASS, -40, 14, 4.6, 4.6, 0, { shade: 1, line: 0.8 });
  },
  body(b, a) {
    const { t } = a;
    const sw = Math.sin(t * 1.6) * 0.12;
    // Two short legs in boots made for somebody else.
    for (const x of [-26, 24]) {
      b.limb(TUNIC, [x, -62, 30, x, -30, 27], { shade: 5 });
      b.blob(LEATHER, [x - 17, -36, x + 16, -36, x + 16, -18, x + 30, -11, x + 34, 0, x + 34, 0, x - 18, 0, x - 18, 0], { shade: 5, rim: 2.2 });
      b.stroke([x - 15, -29, x, -26, x + 15, -29], 2.2, b.look === 'theatre' ? '#8a5a3c' : b.look === 'affiche' ? '#ffffff' : b.paper);
    }
    // Axe on the back.
    b.at(-34, -146, -0.5, 1, () => {
      b.limb(['#a8703c', 'W', 'p'], [0, 92, 7, 0, -40, 7], { shade: 2 });
      b.blob(RED, [-6, -46, 6, -46, 22, -52, 30, -36, 24, -20, 6, -28, -6, -28], { shade: 4, rim: 2 });
      b.blob(['#dfe3ea', 'W', 'p'], [24, -53, 24, -53, 34, -36, 26, -18, 26, -18, 22, -36], { shade: 0, line: 0.7 });
    });
    // Far arm: salutes the regulations.
    b.limb(TUNIC, [48, -152, 32, 82, -124, 28, 70, -92, 22], { shade: 7 });
    b.limb(['#e8dcc0', 'W', 'p'], [71, -94, 25, 66, -84, 24], { shade: 3 });
    hand(b, ['#e8dcc0', 'W', 'p'], 64, -80, 2.2, 'grip', 1.25);
    // The stove.
    const coat = b.blob(TUNIC, [-50, -170, -20, -182, 22, -182, 50, -168, 66, -136, 72, -100, 64, -66, 58, -48, 58, -48, 0, -42, -58, -48, -58, -48, -68, -70, -76, -104, -68, -140], { shade: 16, rim: 3.4 });
    b.inside(coat, () => {
      b.stroke([14, -184, 24, -130, 22, -44], 2.6, b.look === 'theatre' ? '#1c2138' : b.look === 'affiche' ? '#ffffff' : b.paper, 0.5);
      b.blob(RED, [-34, -188, 40, -188, 36, -168, 4, -162, -30, -168], { shade: 3, line: 0.8 });
    });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.egg(BRASS, 16 + s * (22 - i * 2.4) + i, -152 + i * 18, 4.8, 4.8, 0, { shade: 1.8, rim: 1.2, line: 0.8 });
    // Medals, all of them for attendance.
    for (let i = 0; i < 3; i++) {
      const x = -38 + i * 12;
      b.solid(i === 1 ? ['#4f8a94', 'B', 'w'] : RED, [x - 4, -146, x + 4, -146, x + 4, -134, x, -130, x - 4, -134], { shade: 0, line: 0.6 });
      b.egg(BRASS, x, -125 + Math.sin(t * 2 + i) * 0.6, 5, 5, 0, { shade: 1.6, rim: 1.2, line: 0.7 });
    }
    b.limb(LEATHER, [-70, -86, 15, 0, -78, 15, 68, -84, 15], { shade: 3, flat: true });
    b.solid(BRASS, [10, -92, 34, -92, 34, -66, 10, -66], { shade: 3, rim: 2 });
    b.solid(['#7a5326', 'W', 'w'], [16, -86, 28, -86, 28, -72, 16, -72], { shade: 0, line: 0.6 });
    // Epaulette, near arm, bucket of sand: article 12.
    b.limb(TUNIC, [-54, -154, 36, -84, -118, 31, -86, -80, 24], { shade: 9, rim: 3 });
    b.blob(BRASS, [-72, -170, -48, -178, -32, -164, -46, -152, -70, -152], { shade: 3, rim: 2 });
    for (let i = 0; i < 5; i++) b.stroke([-70 + i * 6.4, -154, -71 + i * 6.6, -142], 2.6, b.color(BRASS));
    b.limb(['#e8dcc0', 'W', 'p'], [-86, -82, 27, -86, -72, 26], { shade: 3 });
    b.at(-86, -58, sw, 1, () => {
      b.stroke([-22, 34, -20, 8, 0, 0, 20, 8, 22, 34], 3.4, b.dark, 0.8);
      b.blob(['#e2c68c', 'W', 'p'], [-22, 32, -8, 22, 8, 21, 22, 32], { shade: 0, line: 0.7 });
      b.solid(RED, [-25, 30, 25, 30, 18, 58, -18, 58], { shade: 7, rim: 2.6 });
      b.stroke([-24, 37, 0, 39, 24, 37], 2);
    });
    hand(b, ['#e8dcc0', 'W', 'p'], -86, -68, 1.55, 'grip', 1.25);
    setHead(b, falot, a, 10, -204 + a.talk * 1.4, Math.sin(t * 1.2) * 0.015, 0.7);
  },
};

/* ------------------------------------------------------------ the bill poster */

const RAG: Mat = ['#5c6a58', 'K', 'k'];
const GLUE: Mat = ['#f0e6c8', 'W', 'p'];
const BILL_Y: Mat = ['#e8b23a', 'W', 'p'];
const BILL_T: Mat = ['#4f9a94', 'B', 'w'];

const colleur: Person = {
  frame: [4, -14, 74],
  head(b, a) {
    // A hat folded out of yesterday's paper.
    b.blob(GLUE, [-48, -34, -48, -34, -20, -70, 2, -98, 2, -98, 26, -74, 52, -40, 52, -40, 20, -46, -14, -42], { shade: 9, rim: 3 });
    b.stroke([2, -96, 4, -70, 2, -46], 2);
    for (const p of [[-26, -52, -10, -60, -2, -62], [-30, -46, -14, -52, -4, -54], [10, -62, 22, -58, 34, -50], [10, -55, 22, -52, 36, -46]]) b.stroke(p, 1.8, b.dark, 0.7);
    b.blob(BILL_T, [-52, -30, -52, -30, -16, -40, 20, -44, 56, -36, 56, -36, 50, -26, 18, -32, -14, -29, -48, -20, -48, -20], { shade: 3 });
    // No one has seen his face: bills, pasted one on the other, and each has kept a piece of somebody.
    const turn = Math.sin(a.t * 0.9) * 0.03;
    b.at(0, 0, turn, 1, () => {
      b.blob(BILL_Y, [-38, -26, -38, -26, 20, -34, 42, -28, 42, -28, 44, 10, 38, 46, 38, 46, 10, 58, -22, 52, -36, 40, -36, 40, -42, 6], { shade: 8, rim: 2.4 });
      // a singer's eye, very made up
      const e = b.blob(WHITE, [-36, -24, -36, -24, 4, -30, 10, -30, 10, -30, 4, -14, 8, 2, 8, 2, -14, 8, -36, 6, -36, 6, -32, -8], { shade: 3, line: 0.7 });
      b.inside(e, () => {
        b.mark(['#a33a5c', 'R', 'r'], [-30, -10, -14, -22, 4, -10, -14, -4], 0.9);
        b.egg(WHITE, -13, -8, 11, 7.5, 0, { shade: 0, line: 0.8 });
        b.dot(b.dark, -13 + a.gaze[0] * 4, -8 + a.gaze[1] * 2, 5);
        b.dot('#ffffff', -15 + a.gaze[0] * 4, -10, 1.7);
        for (let i = 0; i < 5; i++) b.stroke([-23 + i * 5, -14 - Math.sin(i * 0.8) * 2, -26 + i * 6, -22 - Math.sin(i * 0.8) * 2], 2, b.dark, 0.4);
      });
      // a gentleman's eye, upside down in its corner
      const g = b.blob(BILL_T, [14, -31, 14, -31, 43, -27, 43, -27, 44, 4, 44, 4, 30, 0, 17, 6, 17, 6, 20, -10], { shade: 3, line: 0.7 });
      b.inside(g, () => {
        b.stroke([20, -21, 30, -25, 41, -20], 5, b.dark, 0.4);
        b.dot('#ffffff', 30, -11, 8, 5);
        b.dot(b.dark, 30 + a.gaze[0] * 3, -11, 4);
      });
      // and a smile that sold toothpaste
      const s = b.blob(WHITE, [-34, 14, -34, 14, -8, 9, 16, 12, 40, 9, 40, 9, 37, 34, 37, 34, 12, 42, -14, 38, -33, 40, -33, 40, -30, 26], { shade: 4, line: 0.7 });
      const o = a.mood === 'anger' ? -1 : 1;
      b.inside(s, () => {
        const m = b.blob(RED, [-20, 22, 0, 24 - o * 2, 22, 21, 26, 24, 14, 32 + o * 3, 0, 34 + o * 3, -14, 31 + o * 2, -24, 25], { shade: 0, line: 0.6 });
        b.inside(m, () => {
          b.mark('#ffffff', [-15, 24, 2, 26, 20, 23, 12, 30, 0, 31, -10, 29]);
          for (let i = 0; i < 6; i++) b.stroke([-11 + i * 5.4, 23, -11 + i * 5.4, 32], 1, b.dark, 0.6);
        });
      });
      b.mark(['#c4311f', 'R', 'r'], [-34, 42, -34, 42, -10, 40, 12, 44, 12, 44, 10, 52, 10, 52, -12, 48, -30, 48, -30, 48]);
      // edges that have come unstuck
      const curl = Math.sin(a.t * 2.1) * 2;
      b.blob(GLUE, [28, 40, 28, 40, 46, 34 + curl, 52, 42 + curl, 40, 48], { shade: 2, line: 0.7 });
      b.blob(GLUE, [-40, 24, -40, 24, -52, 26 - curl, -54, 36 - curl, -38, 36], { shade: 2, line: 0.7 });
    });
  },
  body(b, a) {
    const { t } = a;
    const d = Math.sin(t * 1.3) * 5;
    // The ladder on his back, four rungs, one missing.
    b.at(-26, -150, -0.2, 1, () => {
      const wood: Mat = ['#b07a44', 'W', 'p'];
      for (const x of [-15, 15]) b.limb(wood, [x, -92, 8, x, 108, 8], { shade: 2.4 });
      for (const y of [-70, -36, 34, 68]) b.limb(wood, [-15, y, 6, 15, y, 6], { shade: 1.6 });
    });
    // Legs, too long, with paper on the knees.
    b.limb(RAG, [10, -122, 20, 26, -66, 14, 16, -10, 13], { shade: 5 });
    b.blob(LEATHER, [6, -13, 24, -13, 30, -7, 48, -4, 52, 0, 52, 0, 6, 0, 6, 0], { shade: 2, flat: true });
    b.limb(RAG, [-10, -122, 21, -20, -64, 15, -14, -10, 13], { shade: 5 });
    b.blob(LEATHER, [-23, -13, -6, -13, 0, -7, 18, -4, 22, 0, 22, 0, -24, 0, -24, 0], { shade: 2, flat: true });
    b.solid(BILL_Y, [-30, -76, -10, -72, -12, -52, -32, -56], { shade: 2, line: 0.7 });
    // Far arm and the brush, as tall as he is.
    b.limb(RAG, [20, -200, 18, 56, -170, 15, 66, -198 + d, 12], { shade: 5 });
    b.at(68, -196 + d, 0.16, 1, () => {
      b.limb(['#c4311f', 'R', 'r'], [0, 150, 6, 0, -86, 6], { shade: 2 });
      b.solid(['#b07a44', 'B', 'k'], [-24, -100, 24, -100, 21, -84, -21, -84], { shade: 3 });
      b.blob(GLUE, [-26, -128, -10, -134, 8, -133, 26, -128, 24, -100, 24, -100, -24, -100, -24, -100], { shade: 7, rim: 2.4 });
      for (let i = 0; i < 7; i++) b.stroke([-20 + i * 6.6, -128, -19 + i * 6.4, -102], 1.6);
      b.blob(GLUE, [-14, -86, -8, -86, -9, -62 + d, -12, -56 + d, -15, -64 + d], { shade: 1, line: 0.6 });
    });
    hand(b, SKIN, 66, -200 + d, -1.2, 'grip', 1);
    // The coat: the same bills, by the kilo.
    const coat = b.blob(RAG, [-20, -212, 4, -218, 22, -208, 32, -170, 34, -130, 44, -92, 44, -92, 28, -98, 18, -84, 18, -84, 4, -96, -10, -82, -10, -82, -22, -96, -42, -86, -42, -86, -34, -128, -34, -172], { shade: 10, rim: 2.6 });
    b.inside(coat, () => {
      b.solid(BILL_Y, [-32, -186, 2, -194, 8, -152, -28, -146], { shade: 3, line: 0.6 });
      b.solid(RED, [6, -178, 36, -172, 32, -138, 4, -146], { shade: 3, line: 0.6 });
      b.solid(WHITE, [-36, -142, -4, -148, 0, -112, -36, -108], { shade: 3, line: 0.6 });
      b.solid(BILL_T, [2, -140, 38, -134, 40, -100, 4, -104], { shade: 3, line: 0.6 });
      const { c } = b;
      c.save();
      c.fillStyle = b.dark;
      c.font = '21px "League Gothic", sans-serif';
      c.textAlign = 'center';
      c.translate(-14, -164);
      c.rotate(-0.2);
      c.save();
      c.scale(a.facing ?? 1, 1);
      c.fillText('SOIR', 0, 2);
      c.restore();
      c.translate(0, 41);
      c.scale(a.facing ?? 1, 1);
      c.fillText('DEM.', 0, 0);
      c.restore();
      for (let i = 0; i < 3; i++) b.stroke([8, -128 + i * 8, 20, -127 + i * 8, 34, -123 + i * 8], 2.4, b.look === 'affiche' ? '#ffffff' : b.dark, 0.7);
    });
    // Scarf
    b.blob(['#a33a5c', 'R', 'r'], [-22, -216, 0, -224, 22, -216, 24, -204, 0, -198, -24, -204], { shade: 4 });
    b.blob(['#a33a5c', 'R', 'r'], [-20, -206, -10, -204, -16, -180, -22, -166 + d * 0.4, -34, -170 + d * 0.4, -26, -186], { shade: 3 });
    // Near arm and the bucket of paste.
    b.limb(RAG, [-22, -198, 21, -48, -156, 17, -46, -112, 13], { shade: 6, rim: 2 });
    b.at(-46, -96, Math.sin(t * 1.3 + 1) * 0.06, 1, () => {
      b.stroke([-20, 26, -18, 4, 0, -4, 18, 4, 20, 26], 3, b.dark, 0.8);
      b.blob(GLUE, [-20, 22, -6, 14, 10, 16, 20, 22, 20, 28, -20, 28], { shade: 0, line: 0.7 });
      b.solid(['#7d8894', 'B', 'w'], [-22, 24, 22, 24, 17, 56, -17, 56], { shade: 7, rim: 2.6 });
      b.blob(GLUE, [-14, 22, -2, 22, -3, 38, -7, 44, -11, 36], { shade: 1, line: 0.6 });
    });
    hand(b, SKIN, -46, -110, 1.6, 'grip', 1);
    setHead(b, colleur, a, 6, -246, 0.05 + Math.sin(t * 0.7) * 0.03, 0.6);
  },
};

/* ------------------------------------------------------------------ Suzanne */

const LODEN: Mat = ['#2f6470', 'K', 'k'];
const SILVER: Mat = ['#cfd2d6', 'W', 'p'];
const SCARF: Mat = ['#e0a83c', 'B', 'w'];
const LEAD: Mat = ['#3a3340', 'K', 'k'];

const suzanne: Person = {
  frame: [4, -8, 64],
  head(b, a) {
    // Grey, cut straight, still wet.
    b.blob(SILVER, [-6, -62, 22, -58, 36, -40, 36, -22, 10, -26, -16, 10, -22, 26, -22, 26, -38, 20, -46, 0, -44, -30, -30, -54], { shade: 8, rim: 2.4 });
    // A long neck: she has looked down on people from very high, and it has stayed with her.
    b.blob(SKIN, [-16, 14, 10, 20, 12, 60, -18, 60], { shade: 6 });
    const face = b.blob(SKIN, [-20, -28, 0, -44, 22, -40, 32, -24, 32, -8, 34, 8, 28, 24, 16, 38, 4, 40, -10, 32, -20, 14, -24, -8], { shade: 7, rim: 2 });
    b.inside(face, () => {
      cheek(b, -4, 12, 15);
      cheek(b, 28, 10, 12);
    });
    eye(b, 2, -10, 7, a, 0.3, 0.04);
    eye(b, 24, -11, 5.8, a, 0.3, -0.04);
    // Lines from having laughed at the sea.
    b.stroke([-8, -9, -15, -13], 1.2, b.dark, 0.3);
    b.stroke([-8, -6, -16, -5], 1.2, b.dark, 0.3);
    b.stroke([-7, -3, -14, 2], 1.2, b.dark, 0.3);
    b.stroke([-3, 0, 3, 2, 9, 0], 1.1);
    brow(b, ['#8c8890', 'K', 'k'], 1, -24, 10, 4, a, 1);
    brow(b, ['#8c8890', 'K', 'k'], 24, -25, 7.5, 4, a, -1);
    b.blob(['#e3ac88', 'W', 'p'], [14, -12, 18, -12, 27, 2, 32, 10, 26, 14, 16, 13, 13, 6], { shade: 2.4, line: 0.8 });
    const o = a.talk * 7;
    if (o > 0.5) b.blob(['#7a2430', 'R', 'r'], [4, 21, 14, 20, 24, 21, 20, 25 + o, 13, 26 + o, 7, 25 + o], { shade: 0, rim: 0, line: 0.8 });
    else b.stroke(a.mood === 'worry' || a.mood === 'sad' ? [4, 25, 14, 21, 24, 24] : [2, 21, 13, 25, 25, 19], 2.6);
    b.stroke([-3, 14, -1, 20, 1, 24], 1.1);
    // The fringe, and one side of the hair in front.
    b.blob(SILVER, [-26, -24, -22, -48, 2, -60, 26, -54, 36, -38, 36, -24, 36, -24, 24, -34, 10, -33, 10, -33, 6, -26, 6, -26, -6, -33, -14, -14, -20, 8, -20, 28, -20, 28, -32, 24, -34, 0], { shade: 6, rim: 2.4 });
    for (const p of [[-20, -44, -4, -54, 16, -50], [-28, -24, -26, -2, -28, 18], [8, -56, 24, -48, 32, -36]]) b.stroke(p, 1.8, b.look === 'theatre' ? '#8b8f9a' : b.dark);
    b.egg(BRASS, -14, 16, 3.6, 3.6, 0, { shade: 0, line: 0.8 });
  },
  body(b, a) {
    const { t } = a;
    const wind = Math.sin(t * 1.7);
    // Feet like on a rope: one behind the other, turned out. The shoes do not match.
    b.limb(['#c9a98c', 'W', 'p'], [8, -48, 11, 10, -12, 9], { shade: 2.6 });
    b.blob(RED, [3, -13, 16, -15, 22, -8, 38, -3, 40, 0, 40, 0, 4, 0, 4, 0], { shade: 2.4, rim: 1.6 });
    b.limb(['#c9a98c', 'W', 'p'], [-8, -48, 11, -8, -12, 9], { shade: 2.6 });
    b.blob(LEAD, [-15, -13, -2, -15, 2, -8, 16, -3, 18, 0, 18, 0, -16, 0, -16, 0], { shade: 2, flat: true });
    // The arm that holds the umbrella.
    if (a.indoors) {
      b.at(47, -112, -0.13, 1, () => {
        b.limb(LEAD, [0, 0, 4, 0, 112, 3], { shade: 0, flat: true });
        b.blob(RED, [-5, 8, 5, 8, 11, 26, 9, 62, 2, 100, -2, 100, -9, 62, -10, 26], { shade: 5, rim: 2.4 });
        b.stroke([2, 12, 4, 50, 0, 96], 1.8, b.dark, 0.5);
        b.stroke([-9, 40, 0, 46, 10, 40], 3, b.dark, 0.8);
        b.stroke([0, 6, 0, -12, 7, -20, 15, -13, 14, -6], 5, b.look === 'theatre' ? '#5a3a24' : b.dark, 0.9);
      });
      b.limb(LODEN, [18, -178, 18, 35, -146, 15, 44, -118, 13], { shade: 5 });
    } else b.limb(LODEN, [18, -178, 18, 40, -152, 15, 46, -178, 13], { shade: 5 });
    // The coat falls straight, and the wind has the hem.
    const coat = b.blob(LODEN, [-16, -194, 6, -198, 22, -190, 26, -160, 22, -130, 30, -84, 38 + wind * 2, -44, 38 + wind * 2, -44, 12, -38, -16, -40, -42 - wind * 3, -46, -42 - wind * 3, -46, -32, -90, -24, -132, -28, -168], { shade: 11, rim: 2.8 });
    b.inside(coat, () => {
      b.stroke([8, -194, 14, -130, 12, -38], 2.4, b.look === 'theatre' ? '#143640' : b.look === 'affiche' ? '#ffffff' : b.paper, 0.4);
      b.stroke([-14, -128, -20, -80, -22, -40], 3, b.look === 'theatre' ? '#1d4752' : b.look === 'affiche' ? '#ffffff' : b.paper, 0.1);
    });
    for (let i = 0; i < 4; i++) b.egg(BRASS, 4, -166 + i * 24, 3.8, 3.8, 0, { shade: 1.2, line: 0.8 });
    b.limb(LODEN, [-24, -130, 9, 0, -127, 9, 24, -130, 9], { shade: 2, line: 0.9 });
    // Scarf, twice round, one end loose.
    b.blob(SCARF, [-18, -204, 4, -210, 22, -202, 26, -188, 4, -180, -20, -186], { shade: 5, rim: 2 });
    b.stroke([-14, -194, 4, -190, 22, -194], 2);
    b.blob(SCARF, [-14, -190, -4, -188, -14, -168, -34, -156 + wind * 3, -48, -148 + wind * 5, -52, -158 + wind * 5, -36, -168 + wind * 3], { shade: 4 });
    for (let i = 0; i < 3; i++) b.stroke([-48 + i, -156 + i * 3.4 + wind * 5, -57 + i, -153 + i * 4 + wind * 6], 2, b.color(SCARF), 0.7);
    // Near arm, handbag: three sentences prepared, all of them bad.
    b.limb(LODEN, [-22, -178, 20, -38, -140, 16, -30, -106, 13], { shade: 6, rim: 2 });
    b.stroke([-40, -74, -36, -98, -28, -104, -18, -98, -14, -74], 3, b.dark, 0.8);
    b.blob(['#8a4a2c', 'B', 'k'], [-48, -76, -48, -76, -28, -80, -6, -76, -6, -76, -4, -50, -28, -46, -52, -50], { shade: 5, rim: 2 });
    b.stroke([-50, -64, -28, -60, -6, -64], 1.8);
    b.egg(BRASS, -28, -66, 3.6, 3.6, 0, { shade: 0, line: 0.7 });
    hand(b, SKIN, -30, -104, 1.55, 'grip', 0.85);
    setHead(b, suzanne, a, 6, -226 + a.talk, -0.04, 0.56);
    if (a.indoors) {
      hand(b, SKIN, 45, -114, 1.3, 'grip', 0.85);
      return;
    }
    // The umbrella: eight ribs, red, seen from half the harbour.
    const lean = wind * 0.012;
    b.at(47, -186, 0.05 + lean, 1, () => {
      b.stroke([0, 30, 0, 40, 6, 44, 11, 38], 4.4, b.dark, 0.8);
      b.limb(LEAD, [0, 32, 3.6, 0, -118, 3.6], { shade: 0, flat: true });
      const dome = b.blob(RED, [-92, -58, -92, -58, -84, -92, -50, -120, 0, -130, 50, -120, 84, -92, 92, -58, 92, -58, 74, -70, 55, -60, 55, -60, 38, -72, 18, -60, 18, -60, 0, -72, -18, -60, -18, -60, -38, -72, -55, -60, -55, -60, -74, -70], { shade: 13, rim: 3.4 });
      b.inside(dome, () => {
        for (const [x, y, u] of [[-55, -60, -34], [-18, -60, -11], [18, -60, 11], [55, -60, 34]] as const) b.stroke([0, -130, u, -108, x, y], 2.4, b.dark, 0.7);
      });
      b.limb(LEAD, [0, -128, 5, 0, -140, 2.4], { shade: 0, flat: true });
      for (const x of [-92, -55, -18, 18, 55, 92]) b.dot(b.dark, x, -57, 2.2);
    });
    hand(b, SKIN, 45, -176, -1.35, 'grip', 0.85);
  },
};

export const CAST = { anselme, miette, pelagie, falot, colleur, suzanne } as const;
