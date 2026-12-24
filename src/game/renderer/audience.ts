// The house: twelve people of 1931, painted on card and cut out, each in three liveries. Seen from the stage, so all
// of them from the front, and all with an opinion. The chin is at the origin; a head is about 90 units tall.

import { Brush, blend, type Mat } from './brush';
import { still } from './pen';
import { brow, cheek, eye, hand, type Act, type Mood } from './cast';

type C = CanvasRenderingContext2D;

const FLESH: readonly Mat[] = [['#ecc29a', 'W', 'p'], ['#d9a273', 'W', 'p'], ['#a56f4c', 'W', 'p'], ['#f0cfb0', 'W', 'p'], ['#80533a', 'W', 'w']];
const WHITE: Mat = ['#f2e8d2', 'W', 'p'];
const BLACK: Mat = ['#262030', 'K', 'k'];
const GOLD: Mat = ['#d9a441', 'B', 'p'];
const RED: Mat = ['#bf3426', 'R', 'r'];
const m = (hex: string): Mat => [hex, 'K', 'k'];

interface Look { skin: Mat; hair: Mat; cloth: Mat; second: Mat; hat: Mat; v: number }
type Sitter = (b: Brush, k: Look, act: (mood: Mood, x?: number, y?: number, shut?: boolean, talk?: number) => Act) => void;

const bust = (b: Brush, cloth: Mat, w = 82, slope = 30): void => void b.blob(cloth, [-w, 150, -w, 150, -w + 2, 70, -w + 16, 34, -24, slope - 18, 0, slope - 14, 24, slope - 18, w - 16, 34, w - 2, 70, w, 150, w, 150], { shade: 16, rim: 3 });
/** Lips a little redder than the face they are in. */
const lips = (k: Look): Mat => [blend(k.skin[0], '#a3262c', 0.62), 'R', 'r'];
/** An open jacket over a shirt. */
const jacket = (b: Brush, k: Look, w = 80): void => {
  bust(b, k.cloth, w);
  b.blob(WHITE, [-20, 14, 20, 14, 10, 74, 0, 100, -10, 74], { shade: 4 });
  for (const s of [-1, 1]) {
    b.blob(k.cloth, [s * 22, 12, s * 22, 12, s * 50, 32, s * 46, 60, s * 34, 62, s * 40, 70, s * 40, 70, s * 2, 122, s * 2, 122, s * 13, 70], { shade: s > 0 ? 5 : 2, rim: 2 });
    b.stroke([s * 60, 78, s * 58, 110, s * 60, 150], 2.4);
  }
  b.egg(GOLD, 3, 134, 4, 4, 0, { shade: 1.4, line: 0.8 });
};
const neck = (b: Brush, skin: Mat, w = 17): void => void b.blob(skin, [-w, -14, w, -14, w + 2, 24, 0, 34, -w - 2, 24], { shade: 7 });
const face = (b: Brush, skin: Mat, w: number, top: number, jaw: number): Path2D => b.blob(skin, [-w, top + 34, -w * 0.72, top + 8, 0, top, w * 0.72, top + 8, w, top + 34, w * 0.97, -30, w * jaw, -8, w * 0.36, 3, 0, 5, -w * 0.36, 3, -w * jaw, -8, -w * 0.97, -30], { shade: 9, rim: 2 });
const ears = (b: Brush, skin: Mat, w: number, y = -38): void => { for (const s of [-1, 1]) b.blob(skin, [s * w * 0.95, y - 12, s * (w + 9), y - 14, s * (w + 10), y, s * w * 0.95, y + 8], { shade: 2.6 }); };
const tux = (b: Brush, k: Look): void => {
  bust(b, BLACK, 86);
  b.blob(WHITE, [-22, 16, 22, 16, 15, 80, 0, 104, -15, 80], { shade: 5 });
  b.blob(k.cloth, [-24, 14, -24, 14, -50, 34, -42, 62, -42, 62, -4, 112, -4, 112, -14, 70], { shade: 3 });
  b.blob(k.cloth, [24, 14, 24, 14, 50, 34, 42, 62, 42, 62, 4, 112, 4, 112, 14, 70], { shade: 5 });
  b.blob(BLACK, [-24, 22, -4, 30, 4, 30, 24, 22, 24, 42, 4, 35, -4, 35, -24, 42], { shade: 2, flat: true });
};

const HOUSE: readonly Sitter[] = [
  // The banker. He owns two boxes and is asleep in neither.
  (b, k, act) => {
    tux(b, k);
    b.blob(k.skin, [-36, -14, 36, -14, 42, 8, 24, 26, 0, 30, -24, 26, -42, 8], { shade: 8 });
    ears(b, k.skin, 38);
    const f = face(b, k.skin, 40, -88, 0.98);
    b.inside(f, () => { cheek(b, -24, -24, 18); cheek(b, 26, -24, 18); });
    eye(b, -15, -46, 6.6, act('plain'), 0.36, 0, k.skin);
    eye(b, 16, -46, 6.6, act('plain'), 0.2, 0, k.skin);
    b.stroke([28, -44, 34, -10, 26, 40, 30, 70], 1.6, b.dark, 0.8);
    const ring: number[] = [];
    for (let i = 0; i <= 18; i++) ring.push(16 + Math.cos(i * 0.349) * 12.5, -45 + Math.sin(i * 0.349) * 12.5);
    b.stroke(ring, 5, b.dark, 0.9);
    b.stroke(ring, 2.6, b.color(GOLD), 0.9);
    brow(b, k.hair, -15, -60, 11, 6, act('plain'), 1);
    brow(b, k.hair, 17, -65, 11, 6, act('plain'), -1);
    b.blob([blend(k.skin[0], '#c4533c', 0.5), 'R', 'r'], [-8, -46, 8, -46, 14, -30, 8, -24, -8, -24, -14, -30], { shade: 4 });
    b.stroke([-9, -9, 0, -7, 9, -9], 2.4);
    b.blob(k.hair, [0, -24, 13, -25, 27, -15, 40, -22, 34, -9, 18, -7, 6, -13, 0, -16, -6, -13, -18, -7, -34, -9, -40, -22, -27, -15, -13, -25], { shade: 4, rim: 2 });
    b.blob(BLACK, [-34, -78, -34, -78, -38, -154, -38, -154, 0, -160, 38, -154, 38, -154, 34, -78, 34, -78], { shade: 9, rim: 4 });
    b.stroke([-34, -90, 0, -84, 34, -90], 11, b.color(k.second), 0.95);
    b.blob(BLACK, [-60, -84, -56, -90, -30, -80, 0, -77, 30, -80, 56, -90, 60, -84, 34, -68, 0, -64, -34, -68], { shade: 3, rim: 2.4 });
  },
  // The dowager: she saw the first one, in 1891, and it was better.
  (b, k, act) => {
    bust(b, k.cloth, 74);
    b.blob(k.skin, [-40, 40, -20, 20, -14, -14, 14, -14, 20, 20, 40, 40, 0, 66], { shade: 8 });
    for (let i = 0; i < 11; i++) b.egg(WHITE, -25 + i * 5, 17 + Math.sin((i / 10) * Math.PI) * 11, 4.4, 4.4, 0, { shade: 1.4, line: 0.7 });
    b.blob(k.hair, [-38, -40, -48, -78, -30, -108, 0, -118, 30, -108, 48, -78, 38, -40, 30, -60, -30, -60], { shade: 9, rim: 3 });
    for (const x of [-26, -9, 9, 26]) b.stroke([x * 0.7, -64, x * 1.2, -88, x * 0.8, -108], 2, blend(b.color(k.hair), '#2a1020', 0.5), 0.2);
    const f = face(b, k.skin, 30, -84, 0.74);
    b.inside(f, () => { cheek(b, -17, -28, 13); cheek(b, 18, -28, 13); });
    b.blob(k.hair, [-31, -52, -29, -76, 0, -88, 29, -76, 31, -52, 20, -68, 0, -72, -20, -68], { shade: 3 });
    b.stroke([-8, -13, 0, -15, 8, -13], 2);
    b.blob(lips(k), [-7, -14, -3, -18, 0, -16, 3, -18, 7, -14, 0, -9], { shade: 0, line: 0.7 });
    b.blob(k.skin, [-3, -44, 3, -44, 6, -27, 0, -23, -6, -27], { shade: 2, line: 0.7 });
    // The glasses on their stick: she holds them as one holds a grudge.
    b.limb(GOLD, [23, -46, 4, 50, -4, 4, 52, 40, 4], { shade: 1 });
    for (const s of [-1, 1]) {
      b.egg(GOLD, s * 13, -47, 12.5, 11.5, 0, { shade: 3, rim: 1.6 });
      b.egg(['#cfe2e2', 'W', 'p'], s * 13, -47, 8.6, 8, 0, { shade: 0, line: 0.6 });
      eye(b, s * 13, -46, 6, act('plain', 0.3, 0.2), 0.4, 0, k.skin);
      brow(b, k.hair, s * 14, -66, 9, 3.6, act('worry'), s < 0 ? 1 : -1);
    }
    b.limb(WHITE, [70, 150, 25, 66, 84, 23, 53, 46, 19], { shade: 6 });
    hand(b, WHITE, 52, 46, -1.5, 'grip', 0.92);
    // Tiara, with the stones that are left.
    b.blob(GOLD, [-27, -92, -27, -92, -20, -108, -13, -98, -13, -98, 0, -122, 0, -122, 13, -98, 13, -98, 20, -108, 27, -92, 27, -92, 0, -99], { shade: 2.4, rim: 1.6 });
    b.egg(RED, 0, -106, 4.6, 5.6, 0, { shade: 1.4, line: 0.7 });
    // The boa
    for (let i = 0; i < 9; i++) b.egg(k.second, -64 + i * 5.4 - (i > 4 ? (i - 4) * 5 : 0), 34 + i * 13, 17, 13, 0.6, { shade: 5, line: 0.7 });
  },
  // The sleeper. Act I, eighth minute.
  (b, k, act) => {
    jacket(b, k);
    b.blob(k.second, [-7, 22, 7, 22, 4, 34, 11, 86, 0, 98, -10, 86, -4, 34], { shade: 3 });
    b.at(8, 12, 0.36, 1, () => {
      neck(b, k.skin, 15);
      ears(b, k.skin, 31);
      const f = face(b, k.skin, 33, -88, 0.86);
      b.inside(f, () => { cheek(b, -18, -26, 14); cheek(b, 20, -26, 14); });
      eye(b, -13, -48, 7, act('plain', 0, 0, true), 0.5, 0, k.skin);
      eye(b, 14, -48, 7, act('plain', 0, 0, true), 0.5, 0, k.skin);
      b.stroke([-21, -40, -13, -36, -6, -39], 1.6);
      b.stroke([7, -39, 14, -36, 22, -40], 1.6);
      brow(b, k.hair, -14, -62, 9, 5, act('sad'), 1);
      brow(b, k.hair, 15, -62, 9, 5, act('sad'), -1);
      b.blob(k.skin, [-4, -48, 5, -48, 10, -30, 3, -24, -6, -26, -9, -32], { shade: 3.4, line: 0.8 });
      b.blob(['#5a1f26', 'K', 'k'], [-9, -15, 2, -19, 12, -14, 10, 0, 1, 4, -8, -1], { shade: 0, line: 0.8 });
      b.blob(lips(k), [-5, -3, 2, -6, 8, -2, 2, 2], { shade: 0, line: 0 });
      b.at(-6, -76, -0.24, 1, () => {
        b.blob(k.hat, [-33, 0, -34, -28, -18, -46, 4, -48, 26, -40, 34, -20, 32, 0], { shade: 8, rim: 3 });
        b.stroke([-33, -8, 0, -4, 33, -8], 8, b.color(k.second), 0.95);
        b.blob(k.hat, [-50, -4, -44, -10, 0, 0, 44, -10, 50, -4, 34, 8, 0, 12, -34, 8], { shade: 3, rim: 2 });
      });
    });
  },
  // The modern one: she came for the interval.
  (b, k, act) => {
    neck(b, k.skin, 13);
    b.blob(k.skin, [-60, 150, -60, 150, -62, 60, -44, 34, -14, 20, 14, 20, 44, 34, 62, 60, 60, 150, 60, 150], { shade: 11, rim: 2.4 });
    b.blob(k.cloth, [-52, 150, -52, 150, -50, 86, -40, 36, -40, 36, -34, 74, 0, 92, 34, 74, 40, 36, 40, 36, 50, 86, 52, 150, 52, 150], { shade: 9, rim: 2 });
    for (let i = 0; i < 9; i++) b.egg(GOLD, -30 + i * 7.5, 30 + Math.sin((i / 8) * Math.PI) * 46, 3.6, 3.6, 0, { shade: 1, line: 0.7 });
    b.blob(k.hair, [-36, -14, -40, -50, -28, -84, 28, -84, 40, -50, 36, -14, 36, -14, 24, -26, 24, -60, -24, -60, -24, -26, -36, -14], { shade: 6, rim: 2.6 });
    const f = face(b, k.skin, 29, -84, 0.72);
    b.inside(f, () => { cheek(b, -16, -26, 12); cheek(b, 17, -26, 12); });
    for (const s of [-1, 1]) {
      b.mark(b.look === 'theatre' ? '#7c5a86' : b.dark, [s * 5, -46, s * 14, -57, s * 25, -47, s * 14, -40], 0.7);
      eye(b, s * 13, -46, 7, act('plain', -0.9, -0.1), 0.46, s * 0.1, k.skin);
      b.stroke([s * 20, -48, s * 27, -53], 2.2, b.dark, 0.3);
      b.stroke([s * 5, -62, s * 13, -67, s * 23, -62], 2.2);
      b.blob(k.hair, [s * 22, -60, s * 31, -52, s * 33, -28, s * 18, -20, s * 18, -20, s * 25, -34], { shade: 3 });
    }
    b.stroke([-2, -30, 1, -26, 5, -29], 1.8);
    b.blob(lips(k), [-6, -14, -2.5, -17.5, 0, -15.5, 2.5, -17.5, 6, -14, 0, -9], { shade: 0, line: 0.7 });
    // Cloche, pulled down to the opinion.
    b.blob(k.hat, [-37, -50, -38, -84, -20, -110, 6, -114, 30, -102, 39, -76, 37, -48, 37, -48, 20, -60, 0, -63, -20, -60], { shade: 10, rim: 3.4 });
    b.stroke([-37, -62, 0, -75, 38, -60], 8, b.color(k.second), 0.9);
    b.blob(k.second, [24, -82, 40, -94, 46, -78, 40, -62, 24, -64, 18, -73], { shade: 3 });
    b.egg(GOLD, 32, -77, 4.6, 4.6, 0, { shade: 1, line: 0.7 });
    b.limb(k.skin, [-60, 124, 19, -72, 60, 16, -46, 18, 12], { shade: 5 });
    hand(b, k.skin, -46, 18, -1.1, 'pinch', 0.86);
    b.limb(BLACK, [-38, -12, 3.4, -10, -12, 3], { shade: 0, flat: true });
    b.limb(WHITE, [-52, -13, 4, -39, -12, 4], { shade: 0, line: 0.7 });
    b.stroke([-54, -16, -62, -40, -50, -62, -60, -92], 3, b.look === 'theatre' ? '#cfc4b4' : b.dark, 0.1);
  },
  // The critic. Three lines on Thursday; two of them are about the chairs.
  (b, k, act) => {
    bust(b, k.cloth, 66, 34);
    b.blob(BLACK, [-24, 10, 0, 18, 24, 10, 28, 40, 14, 62, 0, 50, -14, 62, -28, 40], { shade: 4, rim: 2 });
    neck(b, k.skin, 12);
    ears(b, k.skin, 26, -46);
    const f = b.blob(k.skin, [-27, -60, -24, -92, 0, -106, 24, -92, 27, -60, 24, -34, 14, -10, 0, 0, -14, -10, -24, -34], { shade: 9, rim: 2 });
    b.inside(f, () => { b.mark(blend(b.color(k.skin), '#5a2a3a', 0.35), [-24, -36, -14, -30, -16, -16], 0.7); b.mark(blend(b.color(k.skin), '#5a2a3a', 0.35), [24, -36, 14, -30, 16, -16], 0.7); b.stroke([-14, -80, 0, -84, 14, -80], 1.5); b.stroke([-10, -87, 0, -90, 10, -87], 1.5); });
    b.blob(k.hair, [-27, -62, -34, -78, -28, -104, -8, -114, 10, -112, 30, -102, 34, -76, 27, -62, 25, -84, 10, -98, 4, -104, -12, -98, -25, -84], { shade: 4, rim: 2.4 });
    eye(b, -11, -54, 6, act('anger', 0.1, 0.5), 0.42, 0, k.skin);
    eye(b, 12, -54, 6, act('anger', 0.1, 0.5), 0.42, 0, k.skin);
    brow(b, k.hair, -12, -68, 10, 5, act('anger'), 1);
    brow(b, k.hair, 13, -68, 10, 5, act('anger'), -1);
    b.blob(k.skin, [-3, -56, 3, -56, 5, -36, 9, -26, 0, -20, -9, -26, -5, -36], { shade: 3, line: 0.8 });
    for (const x of [-11, 12]) { const r: number[] = []; for (let i = 0; i <= 14; i++) r.push(x + Math.cos(i * 0.449) * 10, -52 + Math.sin(i * 0.449) * 9); b.stroke(r, 2.4, b.dark, 0.9); }
    b.blob(k.hair, [0, -19, 16, -13, 24, -19, 14, -8, 0, -12, -14, -8, -24, -19, -16, -13], { shade: 2 });
    b.stroke([-7, -5, 0, -8, 7, -5], 2);
    b.blob(k.hair, [-9, -3, 9, -3, 5, 14, 0, 30, 0, 30, -5, 14], { shade: 3 });
    b.at(-22, 84, -0.14, 1, () => {
      b.solid(WHITE, [-26, -28, 24, -28, 24, 30, -26, 30], { shade: 4, line: 0.9 });
      for (let i = 0; i < 4; i++) b.stroke([-20, -18 + i * 9, 0, -19 + i * 9, 18 - i * 5, -18 + i * 9], 1.8, i === 3 ? b.color(RED) : b.dark);
    });
    b.limb(k.cloth, [60, 130, 28, 48, 96, 24, 26, 92, 17], { shade: 6 });
    hand(b, k.skin, 26, 92, 3.0, 'pinch', 0.95, -1);
    b.limb(RED, [-4, 74, 4, 12, 108, 4], { shade: 1 });
  },
  // From the docks, up in the gods, and he has understood everything.
  (b, k, act) => {
    bust(b, k.cloth, 92, 34);
    b.stroke([0, 60, 2, 100, 0, 150], 2.6);
    for (const y of [74, 104, 134]) b.egg(WHITE, 9, y, 4, 4, 0, { shade: 1.4, line: 0.8 });
    b.solid(k.second, [36, 88, 62, 86, 63, 112, 38, 114], { shade: 3, line: 0.8 });
    b.blob(k.skin, [-28, -16, 28, -16, 34, 22, 0, 34, -34, 22], { shade: 7 });
    b.blob(k.second, [-40, 12, -14, 24, 14, 24, 40, 12, 44, 34, 12, 48, -14, 48, -44, 34], { shade: 5, rim: 2 });
    b.blob(k.second, [2, 40, 24, 42, 30, 84, 14, 96, 4, 80], { shade: 4 });
    ears(b, k.skin, 38);
    const f = face(b, k.skin, 38, -84, 0.96);
    b.inside(f, () => { cheek(b, -22, -26, 16); cheek(b, 24, -26, 16); for (let i = 0; i < 22; i++) b.dot(b.dark, -26 + (i * 31) % 54, -11 + ((i * 7) % 13), 1, 1, 0, 0.5); });
    eye(b, -15, -46, 6.4, act('joy', 0, 0), 0.3, 0, k.skin);
    eye(b, 16, -46, 6.4, act('joy', 0, 0), 0.3, 0, k.skin);
    brow(b, k.hair, -15, -58, 12, 7, act('joy'), 1);
    brow(b, k.hair, 16, -58, 12, 7, act('joy'), -1);
    b.blob(k.skin, [-5, -46, 3, -48, 5, -40, 12, -34, 9, -24, -4, -23, -10, -29, -4, -36], { shade: 4, line: 0.9 });
    const g = b.blob(['#5a1f26', 'K', 'k'], [-20, -19, 0, -15, 21, -19, 14, -4, 0, 0, -13, -4], { shade: 0, line: 0.9 });
    b.inside(g, () => { b.solid(WHITE, [-18, -20, 19, -20, 18, -10, -17, -10], { shade: 0, line: 0.3 }); b.solid(GOLD, [5, -18, 11, -18, 11, -10, 5, -10], { shade: 0, line: 0.3 }); });
    b.blob(k.hat, [-42, -62, -48, -80, -34, -100, 0, -106, 36, -100, 50, -82, 40, -62, 0, -72], { shade: 8, rim: 3 });
    b.stroke([0, -105, 4, -90, 2, -76], 1.8);
    b.stroke([-22, -102, -20, -86, -28, -70], 1.8);
    b.stroke([24, -102, 26, -88, 32, -72], 1.8);
    b.blob(k.hat, [-34, -66, 0, -78, 34, -66, 40, -58, 20, -56, 0, -58, -20, -56, -40, -58], { shade: 3, rim: 2 });
  },
  // Nine years old, on two cushions, holding her breath since the curtain.
  (b, k, act) => {
    b.at(0, 42, 0, 0.82, () => {
      bust(b, k.cloth, 58, 26);
      neck(b, k.skin, 11);
      b.blob(WHITE, [-34, 20, -10, 14, 0, 22, 10, 14, 34, 20, 30, 42, 4, 40, 0, 32, -4, 40, -30, 42], { shade: 3 });
      for (const s of [-1, 1]) {
        b.blob(k.hair, [s * 34, -50, s * 58, -52, s * 64, -20, s * 52, 14, s * 46, -8, s * 36, -24], { shade: 5, rim: 2 });
        b.blob(k.second, [s * 36, -44, s * 50, -58, s * 52, -40, s * 50, -26], { shade: 2 });
      }
      b.blob(k.hair, [-42, -34, -44, -72, -22, -96, 22, -96, 44, -72, 42, -34], { shade: 6, rim: 2.4 });
      const f = face(b, k.skin, 38, -84, 0.9);
      b.inside(f, () => { cheek(b, -24, -20, 15); cheek(b, 25, -20, 15); });
      b.blob(k.hair, [-38, -48, -36, -78, 0, -92, 36, -78, 38, -48, 38, -48, 22, -62, -22, -62, -38, -48], { shade: 4, rim: 2 });
      eye(b, -15, -38, 11, act('worry', 0, -0.35), 0.06, 0, k.skin);
      eye(b, 16, -38, 11, act('worry', 0, -0.35), 0.06, 0, k.skin);
      brow(b, k.hair, -15, -52, 8, 3.4, act('worry'), 1);
      brow(b, k.hair, 16, -52, 8, 3.4, act('worry'), -1);
      b.stroke([-3, -21, 0, -19, 4, -21], 1.8);
      b.blob(['#5a1f26', 'K', 'k'], [-5, -12, 0, -14, 6, -12, 5, -4, 0, -2, -4, -4], { shade: 0, line: 0.8 });
      b.blob(k.second, [0, -92, -26, -112, -34, -92, -26, -78], { shade: 4, rim: 2 });
      b.blob(k.second, [0, -92, 26, -112, 34, -92, 26, -78], { shade: 4, rim: 2 });
      b.egg(k.second, 0, -93, 7, 7, 0, { shade: 2 });
      for (const s of [-1, 1]) b.at(s * 24, 66, 0, 1, () => { b.c.scale(s, 1); hand(b, k.skin, 0, 0, -2.0, 'grip', 0.8); });
    });
  },
  // The pastry cook. He came straight from the oven, hat and all: nobody behind him has ever seen a play.
  (b, k, act) => {
    bust(b, WHITE, 82, 28);
    neck(b, k.skin, 17);
    b.blob(['#c4311f', 'R', 'r'], [-30, 4, 0, 18, 30, 4, 34, 24, 8, 34, 14, 60, -4, 60, -8, 34, -34, 24], { shade: 5, rim: 2 });
    for (const x of [-30, 34]) for (const y of [58, 88]) b.egg(BLACK, x, y, 4, 4, 0, { shade: 0, line: 0.6 });
    ears(b, k.skin, 34);
    const f = face(b, k.skin, 35, -82, 0.96);
    b.inside(f, () => { cheek(b, -20, -26, 17); cheek(b, 21, -26, 17); });
    eye(b, -13, -45, 5.8, act('plain', 0, -0.8), 0.2, 0, k.skin);
    eye(b, 14, -45, 5.8, act('plain', 0, -0.8), 0.2, 0, k.skin);
    brow(b, k.hair, -14, -59, 9, 5, act('worry'), 1);
    brow(b, k.hair, 15, -59, 9, 5, act('worry'), -1);
    b.blob(k.skin, [-5, -44, 5, -44, 10, -29, 0, -24, -10, -29], { shade: 3, line: 0.7 });
    b.blob(k.hair, [0, -22, 12, -24, 26, -15, 18, -10, 0, -15, -18, -10, -26, -15, -12, -24], { shade: 3, rim: 1.4 });
    b.stroke([-7, -8, 0, -5, 8, -9], 2.2);
    // The hat: a band, and a cloud above it.
    b.blob(WHITE, [-34, -112, -56, -122, -58, -144, -36, -154, -18, -166, 8, -167, 30, -157, 54, -149, 58, -126, 36, -112], { shade: 9, rim: 3 });
    b.blob(WHITE, [-36, -72, -36, -72, -34, -120, -34, -120, 34, -120, 34, -120, 36, -72, 36, -72, 0, -66], { shade: 7, rim: 2.4 });
    for (const x of [-20, -4, 12, 26]) b.stroke([x, -114, x * 1.25, -134], 2, b.dark, 0.3);
  },
  // The sailor: his ship left at six.
  (b, k, act) => {
    bust(b, WHITE, 86, 32);
    neck(b, k.skin, 17);
    b.blob(['#2f4f7a', 'B', 'k'], [-30, 6, -16, 16, 0, 48, 16, 16, 30, 6, 74, 34, 60, 62, 18, 58, 0, 74, -18, 58, -60, 62, -74, 34], { shade: 6, rim: 2 });
    for (const o of [0, 6]) { b.stroke([-66, 40 + o, -54, 52 + o, -18, 50 + o], 2.2, b.look === 'theatre' ? '#f2e8d2' : b.paper); b.stroke([66, 40 + o, 54, 52 + o, 18, 50 + o], 2.2, b.look === 'theatre' ? '#f2e8d2' : b.paper); }
    ears(b, k.skin, 32, -36);
    const f = face(b, k.skin, 33, -84, 0.92);
    b.inside(f, () => { cheek(b, -19, -26, 15); cheek(b, 20, -26, 15); });
    b.blob(k.hair, [-33, -48, -34, -74, 0, -84, 34, -74, 33, -48, 25, -64, -25, -64], { shade: 3 });
    eye(b, -13, -46, 6.6, act('plain', 0.7, -0.2), 0.22, 0, k.skin);
    eye(b, 14, -46, 6.6, act('plain', 0.7, -0.2), 0.22, 0, k.skin);
    brow(b, k.hair, -13, -59, 10, 6, act('plain'), 1);
    brow(b, k.hair, 15, -62, 10, 6, act('plain'), -1);
    b.blob(k.skin, [-4, -46, 4, -46, 9, -30, 2, -25, -8, -29], { shade: 3, line: 0.8 });
    b.stroke([-10, -14, 2, -10, 15, -18], 2.6);
    b.stroke([15, -21, 18, -17, 16, -13], 1.5);
    b.blob(WHITE, [-40, -76, -42, -92, -24, -104, 24, -106, 42, -94, 40, -76], { shade: 5, rim: 2 });
    b.limb(['#2f4f7a', 'B', 'k'], [-37, -72, 13, 0, -80, 13, 37, -72, 13], { shade: 3 });
    b.egg(RED, 0, -108, 11, 9.5, 0, { shade: 3.4, rim: 2 });
  },
  // The lady with the fan: what she thinks is behind it.
  (b, k, act) => {
    bust(b, k.cloth, 78);
    neck(b, k.skin, 13);
    b.blob(k.hair, [-34, -26, -42, -64, -30, -98, 0, -108, 30, -98, 42, -64, 34, -26], { shade: 8, rim: 3 });
    b.egg(k.hair, 14, -114, 21, 17, 0.2, { shade: 5, rim: 2.4 });
    const f = face(b, k.skin, 30, -84, 0.76);
    b.inside(f, () => cheek(b, -18, -30, 13));
    b.blob(k.hair, [-31, -46, -34, -74, -10, -90, 14, -88, 33, -72, 31, -48, 31, -48, 22, -68, 4, -76, 4, -76, -18, -66], { shade: 4, rim: 2 });
    for (const s of [-1, 1]) {
      eye(b, s * 13, -49, 7.6, act('plain', 1, 0), 0.3, s * 0.06, k.skin);
      b.stroke([s * 20, -51, s * 28, -57], 2.2, b.dark, 0.3);
      b.stroke([s * 5, -66, s * 14, -71, s * 24, -65], 2.4);
    }
    b.egg(GOLD, -34, -24, 4, 7, 0, { shade: 1.4, line: 0.8 });
    // The fan
    const cx = 30, cy = 52;
    const leaf: number[] = [];
    for (let i = 0; i <= 10; i++) { const u = -2.95 + i * 0.235; const r = i % 2 ? 92 : 86; leaf.push(cx + Math.cos(u) * r, cy + Math.sin(u) * r); }
    for (let i = 10; i >= 0; i--) { const u = -2.95 + i * 0.235; leaf.push(cx + Math.cos(u) * 40, cy + Math.sin(u) * 40); }
    b.blob(k.second, leaf, { shade: 9, rim: 3 });
    for (let i = 0; i <= 10; i++) { const u = -2.95 + i * 0.235; b.stroke([cx, cy, cx + Math.cos(u) * 46, cy + Math.sin(u) * 46, cx + Math.cos(u) * 86, cy + Math.sin(u) * 86], 2.6, i % 2 ? b.dark : b.color(GOLD), 0.7); }
    b.limb(WHITE, [72, 146, 24, 62, 92, 22, 36, 62, 17], { shade: 6 });
    hand(b, WHITE, 38, 64, -2.3, 'grip', 0.9);
  },
  // Aunt Hortense and the bird that comes with her.
  (b, k, act) => {
    bust(b, k.cloth, 84, 36);
    b.blob(['#7a5a3e', 'W', 'w'], [-54, 22, -20, 14, 0, 26, 20, 14, 54, 22, 62, 50, 24, 60, 0, 48, -24, 60, -62, 50], { shade: 9, rim: 3 });
    b.blob(k.skin, [-32, -14, 32, -14, 34, 12, 0, 26, -34, 12], { shade: 6 });
    b.blob(k.hair, [-42, -24, -46, -62, -20, -88, 20, -88, 46, -62, 42, -24], { shade: 6, rim: 2.4 });
    const f = face(b, k.skin, 36, -80, 0.98);
    b.inside(f, () => { cheek(b, -22, -24, 17); cheek(b, 23, -24, 17); });
    eye(b, -14, -45, 6.4, act('plain', -0.4, 0), 0.24, 0, k.skin);
    eye(b, 15, -45, 6.4, act('plain', -0.4, 0), 0.24, 0, k.skin);
    brow(b, k.hair, -14, -60, 9, 4, act('worry'), 1);
    brow(b, k.hair, 15, -60, 9, 4, act('worry'), -1);
    b.blob(k.skin, [-5, -40, 5, -40, 9, -29, 0, -24, -9, -29], { shade: 2.6, line: 0.8 });
    b.blob(lips(k), [-9, -13, -4, -17, 0, -15, 4, -17, 9, -13, 5, -6, 0, -5, -5, -6], { shade: 0, line: 0.8 });
    b.stroke([-18, -6, -14, 0], 1.5);
    b.stroke([18, -6, 14, 0], 1.5);
    b.blob(k.hat, [-72, -72, -56, -84, -30, -84, 30, -84, 60, -86, 74, -74, 44, -62, 0, -60, -44, -62], { shade: 6, rim: 3 });
    b.blob(k.hat, [-34, -78, -32, -100, 0, -108, 32, -100, 34, -78, 0, -74], { shade: 6, rim: 2.6 });
    for (const [x, y, r, q] of [[-24, -90, 11, 0], [-8, -86, 9, 1], [-38, -84, 8, 1]] as const) { b.egg(q ? k.second : RED, x, y, r, r * 0.9, 0, { shade: 3, rim: 1.6 }); b.dot(b.color(GOLD), x, y, r * 0.3); }
    // Stuffed, or very patient.
    b.at(22, -108, -0.1, 1, () => {
      b.blob(['#4f8a94', 'B', 'w'], [-22, 6, -48, 18, -44, 8, -20, -6, 0, -16, 12, -26, 24, -24, 26, -12, 16, 4, 0, 12], { shade: 5, rim: 2 });
      b.blob(GOLD, [25, -19, 25, -19, 38, -14, 38, -14, 26, -11], { shade: 0, line: 0.8 });
      b.dot('#ffffff', 17, -18, 3.6);
      b.dot(b.dark, 18, -18, 1.9);
      b.blob(['#3f6a72', 'K', 'k'], [-14, -4, 2, -8, 8, 2, -8, 8, -26, 10], { shade: 2 });
    });
  },
  // The professor, who is reading the play, to check.
  (b, k, act) => {
    jacket(b, k);
    ears(b, k.skin, 34);
    for (const s of [-1, 1]) b.blob(k.hair, [s * 28, -58, s * 40, -78, s * 58, -76, s * 54, -56, s * 62, -42, s * 46, -34, s * 34, -34], { shade: 4, rim: 2 });
    const f = face(b, k.skin, 35, -98, 0.86);
    b.inside(f, () => { cheek(b, -20, -28, 14); cheek(b, 21, -28, 14); b.stroke([-16, -78, 0, -82, 16, -78], 1.5); b.mark('#ffffff', [-16, -94, -4, -96, -10, -84], 0.35); });
    eye(b, -14, -46, 6, act('plain', 0, 0.9), 0.4, 0, k.skin);
    eye(b, 15, -46, 6, act('plain', 0, 0.9), 0.4, 0, k.skin);
    brow(b, k.hair, -15, -62, 13, 8, act('worry'), 1);
    brow(b, k.hair, 16, -62, 13, 8, act('worry'), -1);
    b.blob(k.skin, [-5, -46, 5, -46, 12, -28, 0, -20, -12, -28], { shade: 3.6, line: 0.9 });
    // A beard in which things have been lost.
    b.blob(k.hair, [-36, -40, -30, -18, -14, -21, 0, -15, 14, -21, 30, -18, 36, -40, 42, -6, 32, 30, 14, 42, 6, 56, -8, 44, -30, 32, -42, -6], { shade: 9, rim: 2.8 });
    b.stroke([-8, -9, 0, -7, 9, -9], 3, b.look === 'theatre' ? '#5a1f26' : b.dark, 0.6);
    for (const p of [[-24, -4, -20, 14, -12, 28], [22, -4, 20, 14, 12, 28], [-4, 4, -2, 22, 2, 38]]) b.stroke(p, 2, blend(b.color(k.hair), '#2a1828', 0.5), 0.1);
    b.at(0, 92, 0.04, 1, () => {
      b.blob(m('#6d3a2c'), [-58, -20, -58, -20, 0, -14, 58, -20, 58, -20, 56, 34, 56, 34, 0, 38, -56, 34, -56, 34], { shade: 6, rim: 2 });
      b.stroke([0, -14, 0, 37], 3);
      b.stroke([-46, 2, -26, 4, -12, 3], 3, b.color(GOLD), 0.8);
      b.stroke([12, 3, 26, 4, 46, 2], 3, b.color(GOLD), 0.8);
    });
    for (const s of [-1, 1]) b.at(s * 58, 104, 0, 1, () => { b.c.scale(-s, 1); hand(b, k.skin, 0, 0, 0, 'grip', 0.9); });
  },
];

export const SITTERS = HOUSE.length;
const LIVERY: ReadonlyArray<readonly [Mat, Mat, Mat, Mat]> = [
  // hair, cloth, second cloth, hat
  [m('#4a3028'), m('#6f2f42'), ['#d9a441', 'B', 'p'], m('#35506a')],
  [['#c9c4bc', 'W', 'p'], m('#2f5a5e'), ['#c4543a', 'R', 'r'], m('#5a3a5c')],
  [['#a8522c', 'W', 'w'], m('#3c4a72'), ['#8fae9a', 'W', 'w'], m('#6a4a30')],
];

/** Units of a sheet round the chin: left, up, right, down. */
const BOX = [118, 172, 118, 150] as const;
/** `card` and `turned` are cut-outs, painted side or bare side; `shape` and `cut` their outlines in one colour. */
type Side = 'front' | 'shape' | 'cut' | 'card' | 'turned';
const kept = new Map<string, HTMLCanvasElement>();

/** One of them, painted. `id` runs through the people first, then through the liveries. */
function sheet(id: number, px: number, side: Side, tint = ''): HTMLCanvasElement {
  const key = `${id}|${px}|${side}|${tint}`;
  const old = kept.get(key);
  if (old) return old;
  const [l, u, r, d] = BOX;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil((l + r) * px);
  cv.height = Math.ceil((u + d) * px);
  const g = cv.getContext('2d')!;
  if (side === 'front') {
    const v = Math.floor(id / SITTERS) % 3;
    const [hair, cloth, second, hat] = LIVERY[(v + id) % 3];
    const look: Look = { skin: FLESH[(id * 7 + v * 3) % 5], hair: id % SITTERS === 7 ? m('#4a3028') : hair, cloth, second, hat, v };
    g.setTransform(px, 0, 0, px, l * px, u * px);
    HOUSE[id % SITTERS](new Brush(g, 'theatre', undefined, Math.max(1, Math.min(2.2, 0.8 / px))), look, (mood, x = 0.1, y = -0.15, shut = false, talk = 0) => ({ t: 0, talk, shut, mood, gaze: [x, y] }));
    // The footlights reach them from below; the top of a head belongs to the dark.
    g.globalCompositeOperation = 'source-atop';
    const light = g.createLinearGradient(0, -150, 0, 120);
    light.addColorStop(0, 'rgba(20,14,44,0.42)');
    light.addColorStop(0.55, 'rgba(20,14,44,0)');
    light.addColorStop(1, 'rgba(255,170,80,0.2)');
    g.fillStyle = light;
    g.fillRect(-l, -u, l + r, u + d);
  } else if (side === 'card' || side === 'turned') {
    g.drawImage(sheet(id, px, 'cut', '#4a2e16'), 6 * px, 6 * px);
    g.drawImage(sheet(id, px, 'cut', '#d8b482'), 0, 0);
    if (side === 'card') g.drawImage(sheet(id, px, 'front'), 0, 0);
    else {
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(96,60,28,0.35)';
      for (let x = 0; x < cv.width; x += 7 * px) g.fillRect(x, 0, 2 * px, cv.height);
    }
  } else {
    // The same outline, a finger wider for the board, in one colour.
    const f = sheet(id, px, 'front');
    const e = side === 'shape' ? 0 : 5 * px;
    for (let i = 0; i < (e ? 12 : 1); i++) g.drawImage(f, Math.cos(i * 0.524) * e, Math.sin(i * 0.524) * e);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = tint;
    g.fillRect(0, 0, cv.width, cv.height);
  }
  // What only served to make a cut-out is not kept.
  if (side === 'cut' && (tint === '#4a2e16' || tint === '#d8b482')) return cv;
  kept.set(key, still(cv));
  if (kept.size > 420) kept.delete(kept.keys().next().value!);
  return cv;
}

/** Puts one in a seat, chin at (x, y), a head 31 · s units tall. `dark` 0…1 covers them with `night`. */
export function drawSitter(c: C, id: number, x: number, y: number, s: number, o: { px?: number; lean?: number; flip?: boolean; dark?: number; night?: string; side?: 'front' | 'back'; board?: boolean } = {}): void {
  const px = o.px ?? 1;
  const k = 0.36 * s;
  const [l, u, r, d] = BOX;
  const dark = o.dark ?? 0;
  c.save();
  c.translate(x, y);
  if (o.lean) c.rotate(o.lean);
  c.scale(o.flip ? -k : k, k);
  if (dark < 0.97) c.drawImage(sheet(id, px, o.board ? (o.side === 'back' ? 'turned' : 'card') : 'front'), -l, -u, l + r, u + d);
  if (dark > 0.02) {
    c.globalAlpha *= dark;
    c.drawImage(sheet(id, px, o.board ? 'cut' : 'shape', o.night ?? '#12080c'), -l, -u, l + r, u + d);
  }
  c.restore();
}

/** Whom to put in a seat: two neighbours are never alike. */
export const sitterAt = (row: number, seat: number): number => (seat * 5 + row * 7 + ((seat * seat + row * 3) % 4) * 12) % (SITTERS * 3);
