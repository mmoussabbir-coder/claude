// The people of the theatre: the stage manager, the prompter, the dresser, the fireman, the bill poster, and the lady
// with the umbrella. One set of shapes each, in card, in print or in ink according to the look. The same drawing
// serves in the rooms and for the portraits of the dialogues.
//
// Origin at the feet; about 120 units tall; facing right.

import type { GameStyle } from '../style';

type C = CanvasRenderingContext2D;
export type Folk = 'anselme' | 'miette' | 'pelagie' | 'falot' | 'colleur' | 'suzanne';
export const FOLK: readonly Folk[] = ['anselme', 'miette', 'pelagie', 'falot', 'colleur', 'suzanne'];
export const isFolk = (s: string | undefined): s is Folk => FOLK.includes(s as Folk);

/** Head box of each one, for portraits: centre x, centre y, half size. */
export const HEADS: Record<Folk, readonly [number, number, number]> = {
  anselme: [2, -103, 25],
  miette: [0, -34, 30],
  pelagie: [2, -84, 27],
  falot: [2, -88, 30],
  colleur: [4, -112, 30],
  suzanne: [2, -92, 27],
};

type Role = 'coat' | 'coat2' | 'skin' | 'hair' | 'accent' | 'metal' | 'paper' | 'dark' | 'red';
type Pal = Record<Role, string> & { line: string; lw: number };

const COATS: Record<Folk, readonly [string, string, string, string]> = {
  // coat, second cloth, hair, accent
  anselme: ['#2b2f3d', '#59607a', '#ece6da', '#c79a4b'],
  miette: ['#5b4a78', '#8d79ad', '#6b4a35', '#f4d58c'],
  pelagie: ['#8d3a55', '#c9798c', '#d2512f', '#f1c04e'],
  falot: ['#7a2a20', '#b14a33', '#d7a93e', '#e8c15c'],
  colleur: ['#4a5a52', '#76877a', '#d8cdb4', '#d9482b'],
  suzanne: ['#3d6476', '#6f98a6', '#d9d8d6', '#e6b04a'],
};

export interface FolkInks { ink: string; paper: string }

function palette(who: Folk, look: GameStyle, inks?: FolkInks): Pal {
  const [coat, coat2, hair, accent] = COATS[who];
  if (look === 'encre') {
    const ink = inks?.ink ?? '#16110f';
    const paper = inks?.paper ?? '#f3ecd9';
    return { coat: ink, coat2: paper, skin: paper, hair: who === 'miette' || who === 'colleur' ? ink : paper, accent: paper, metal: paper, paper, dark: ink, red: '#d9261c', line: ink, lw: 2 };
  }
  if (look === 'affiche') {
    const key = '#15100f';
    return { coat: key, coat2: '#1b35ff', skin: '#ffffff', hair: who === 'pelagie' ? '#ff3a1d' : '#ffffff', accent: '#ffffff', metal: '#1b35ff', paper: '#ffffff', dark: key, red: '#ff3a1d', line: key, lw: 1.6 };
  }
  return { coat, coat2, skin: '#eccfae', hair, accent, metal: '#d5a54c', paper: '#f5ecd6', dark: '#1b161c', red: '#c8281f', line: '#1b1216', lw: 1.7 };
}

/** The pen: fills a shape, then goes round it. */
class Hand {
  constructor(private c: C, private p: Pal) {}
  shape(role: Role | null, path: (c: C) => void, line = true): void {
    const { c, p } = this;
    c.beginPath();
    path(c);
    if (role) {
      c.fillStyle = p[role];
      c.fill();
    }
    if (line) {
      c.strokeStyle = p.line;
      c.lineWidth = p.lw;
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.stroke();
    }
  }
  poly(role: Role | null, pts: readonly number[], line = true): void {
    this.shape(role, (c) => {
      for (let i = 0; i < pts.length; i += 2) i ? c.lineTo(pts[i], pts[i + 1]) : c.moveTo(pts[i], pts[i + 1]);
      c.closePath();
    }, line);
  }
  ball(role: Role | null, x: number, y: number, rx: number, ry = rx, line = true): void {
    this.shape(role, (c) => c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2), line);
  }
  stick(role: Role, w: number, pts: readonly number[]): void {
    const { c, p } = this;
    const go = (): void => {
      c.beginPath();
      for (let i = 0; i < pts.length; i += 2) i ? c.lineTo(pts[i], pts[i + 1]) : c.moveTo(pts[i], pts[i + 1]);
      c.stroke();
    };
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = p.line;
    c.lineWidth = w + p.lw * 1.7;
    go();
    c.strokeStyle = p[role];
    c.lineWidth = w;
    go();
  }
  eyes(x: number, y: number, gap: number, r: number, shut: boolean): void {
    const { c, p } = this;
    c.fillStyle = p.dark;
    for (const dx of [0, gap]) {
      c.beginPath();
      if (shut) c.rect(x + dx - r, y, r * 2, 1.2);
      else c.arc(x + dx, y, r, 0, 7);
      c.fill();
    }
  }
}

const DRAW: Record<Folk, (h: Hand, c: C, t: number, talk: number, shut: boolean) => void> = {
  anselme(h, c, t, talk, shut) {
    h.stick('dark', 5, [-6, -44, -7, -3, 0, -2]);
    h.stick('dark', 5, [6, -44, 7, -3, 14, -2]);
    // The long coat, a clipboard under the arm, a stopwatch in the hand.
    h.poly('coat', [-10, -84, 10, -84, 16, -40, 12, -24, -14, -24, -16, -40]);
    h.poly('paper', [-3, -84, 7, -84, 3, -64]);
    h.poly('red', [0, -82, 5, -82, 4, -68, 2, -66, 0, -69], false);
    h.stick('coat', 6, [9, -79, 21, -66, 25, -74 + Math.sin(t * 2) * 1.5]);
    h.ball('metal', 26, -78 + Math.sin(t * 2) * 1.5, 5);
    h.poly('paper', [-20, -70, -6, -72, -4, -50, -18, -48]);
    h.stick('coat', 6, [-9, -79, -17, -64, -8, -57]);
    c.save();
    c.translate(0, talk);
    h.poly('skin', [-3, -90, 5, -90, 5, -82, -3, -82]);
    h.shape('skin', (k) => k.ellipse(2, -102, 11, 14, 0, 0, 7));
    h.poly('skin', [11, -104, 20, -99, 11, -97]);
    // White hair at the sides, a moustache that has seen forty seasons.
    h.shape('hair', (k) => { k.moveTo(-9, -110); k.quadraticCurveTo(-16, -104, -10, -95); k.quadraticCurveTo(-6, -100, -7, -110); k.closePath(); });
    h.shape('hair', (k) => { k.moveTo(3, -95); k.quadraticCurveTo(12, -100, 19, -92); k.quadraticCurveTo(12, -89, 9, -92); k.quadraticCurveTo(4, -88, -1, -92); k.closePath(); });
    h.ball(null, 9, -105, 4.6);
    h.ball(null, -1, -105, 4.2);
    h.eyes(0, -105, 9, 1.7, shut);
    // The headset, and its wire that runs down to nowhere.
    h.shape(null, (k) => k.arc(0, -104, 15, Math.PI * 1.08, Math.PI * 1.8));
    h.ball('dark', -11, -102, 5, 6);
    h.shape(null, (k) => { k.moveTo(-10, -97); k.quadraticCurveTo(-2, -86, 10, -89); });
    c.restore();
  },
  miette(h, c, t, talk, shut) {
    // She lives in the prompter's box: a hood, two hands, a book, two round glasses.
    h.shape('coat2', (k) => { k.moveTo(-40, 0); k.quadraticCurveTo(-42, -58, 0, -60); k.quadraticCurveTo(42, -58, 40, 0); k.closePath(); });
    h.shape('dark', (k) => { k.moveTo(-32, 0); k.quadraticCurveTo(-34, -50, 0, -52); k.quadraticCurveTo(34, -50, 32, 0); k.closePath(); });
    c.save();
    c.translate(Math.sin(t * 0.7) * 1.5, talk);
    h.poly('coat', [-17, 0, -12, -18, 12, -18, 17, 0]);
    h.ball('hair', 0, -44, 9, 7);
    h.stick('accent', 2, [-13, -47, 12, -42]);
    h.shape('skin', (k) => k.ellipse(0, -28, 12.5, 13, 0, 0, 7));
    h.shape('hair', (k) => { k.moveTo(-13, -27); k.quadraticCurveTo(-12, -43, 0, -43); k.quadraticCurveTo(12, -43, 13, -27); k.quadraticCurveTo(6, -37, 0, -36); k.quadraticCurveTo(-7, -37, -13, -27); });
    h.ball('paper', -6, -27, 6);
    h.ball('paper', 7, -27, 6);
    h.eyes(-5, -27, 12, 2.2, shut);
    if (talk) h.ball('dark', 1, -18, 2.6, 1.8, false);
    c.restore();
    h.poly('paper', [-22, -6, 0, -10, 22, -6, 22, 3, 0, 0, -22, 3]);
    h.shape(null, (k) => { k.moveTo(0, -10); k.lineTo(0, 0); });
    h.ball('skin', -21, -3, 4);
    h.ball('skin', 21, -3, 4);
  },
  pelagie(h, c, t, talk, shut) {
    h.stick('dark', 6, [-9, -22, -9, -3, -3, -2]);
    h.stick('dark', 6, [9, -22, 9, -3, 15, -2]);
    h.shape('coat', (k) => { k.moveTo(-12, -72); k.quadraticCurveTo(-34, -36, -28, -16); k.lineTo(28, -16); k.quadraticCurveTo(34, -36, 13, -72); k.closePath(); });
    h.shape('paper', (k) => { k.moveTo(-9, -48); k.lineTo(14, -48); k.lineTo(18, -20); k.lineTo(-12, -20); k.closePath(); });
    // The tape measure, round her neck since the first night.
    h.stick('accent', 4, [-8, -71, -13, -40]);
    h.stick('accent', 4, [10, -71, 17, -46, 14, -34]);
    const sew = Math.sin(t * 5) * 5;
    h.stick('coat2', 8, [12, -64, 27, -52, 30, -62 + sew]);
    h.ball('skin', 30, -65 + sew, 4.4);
    h.stick('paper', 1.4, [31, -67 + sew, 37, -77 + sew]);
    h.stick('coat2', 8, [-13, -64, -24, -48, -10, -42]);
    h.ball('skin', -9, -42, 4.4);
    c.save();
    c.translate(0, talk);
    h.shape('skin', (k) => k.ellipse(2, -82, 14, 13, 0, 0, 7));
    // Her hair is a pincushion; the pins are real.
    h.shape('hair', (k) => { k.moveTo(-13, -82); k.quadraticCurveTo(-22, -106, 2, -108); k.quadraticCurveTo(24, -106, 16, -83); k.quadraticCurveTo(10, -94, 0, -93); k.quadraticCurveTo(-8, -93, -13, -82); });
    for (const [x, y, a, b] of [[-10, -101, -17, -110], [2, -106, 3, -117], [12, -101, 19, -109]]) {
      h.stick('metal', 1.4, [x, y, a, b]);
      h.ball('accent', a, b, 2.6);
    }
    h.eyes(1, -83, 9, 1.9, shut);
    h.ball('red', 14, -78, 0.1, 0.1, false);
    h.shape(null, (k) => { k.moveTo(2, -75); k.quadraticCurveTo(7, talk ? -70 : -73, 12, -76); });
    h.stick('metal', 1, [10, -75, 20, -73]);
    c.restore();
  },
  falot(h, c, t, talk, shut) {
    h.stick('dark', 8, [-10, -26, -10, -4, -3, -3]);
    h.stick('dark', 8, [10, -26, 10, -4, 18, -3]);
    h.shape('coat', (k) => { k.moveTo(-18, -72); k.lineTo(20, -72); k.quadraticCurveTo(30, -46, 24, -20); k.lineTo(-22, -20); k.quadraticCurveTo(-28, -46, -18, -72); });
    h.poly('dark', [-25, -42, 27, -42, 27, -35, -25, -35]);
    h.poly('metal', [0, -44, 9, -44, 9, -33, 0, -33]);
    for (const y of [-64, -54]) for (const x of [-6, 9]) h.ball('metal', x, y, 2.4);
    // The bucket of sand: article 12.
    const sw = Math.sin(t * 1.6) * 2;
    h.stick('coat2', 9, [-19, -66, -29, -46]);
    h.shape(null, (k) => k.arc(-31 + sw, -36, 8, Math.PI, 0));
    h.poly('red', [-40 + sw, -36, -22 + sw, -36, -25 + sw, -18, -37 + sw, -18]);
    h.stick('coat2', 9, [20, -66, 31, -54, 26, -46]);
    h.ball('skin', 25, -45, 4.6);
    c.save();
    c.translate(0, talk);
    h.shape('skin', (k) => k.ellipse(3, -82, 14, 12, 0, 0, 7));
    h.poly('skin', [15, -86, 25, -81, 15, -78]);
    h.shape('dark', (k) => { k.moveTo(3, -76); k.quadraticCurveTo(14, -84, 28, -72); k.quadraticCurveTo(18, -69, 11, -73); k.quadraticCurveTo(2, -66, -8, -73); k.quadraticCurveTo(-2, -78, 3, -76); });
    h.eyes(6, -86, 8, 1.8, shut);
    // The brass helmet with its crest.
    h.shape('metal', (k) => { k.moveTo(-15, -88); k.quadraticCurveTo(-16, -112, 3, -113); k.quadraticCurveTo(21, -112, 21, -89); k.lineTo(28, -87); k.lineTo(27, -84); k.lineTo(-20, -82); k.lineTo(-21, -86); k.closePath(); });
    h.shape('metal', (k) => { k.moveTo(-13, -104); k.quadraticCurveTo(0, -126, 20, -108); k.quadraticCurveTo(4, -116, -13, -104); });
    h.ball('red', 10, -98, 4.6);
    c.restore();
  },
  colleur(h, c, t, talk) {
    h.stick('dark', 5, [-6, -52, -9, -28, -7, -3, 0, -2]);
    h.stick('dark', 5, [6, -52, 10, -28, 8, -3, 16, -2]);
    h.poly('coat', [-11, -92, 11, -92, 14, -46, -13, -46]);
    h.poly('paper', [-9, -78, 6, -80, 8, -58, -7, -56]);
    const d = Math.sin(t * 1.3) * 3;
    h.stick('coat', 6, [10, -88, 26, -78, 30, -96 + d]);
    h.stick('accent', 3, [26, -58 + d, 36, -132 + d]);
    h.poly('paper', [28, -132 + d, 46, -130 + d, 44, -144 + d, 30, -146 + d]);
    h.stick('coat', 6, [-10, -88, -20, -68, -18, -52]);
    h.poly('coat2', [-27, -50, -9, -50, -11, -34, -25, -34]);
    c.save();
    c.translate(0, talk * 0.6);
    c.rotate(Math.sin(t * 0.9) * 0.03);
    // Nobody has seen his face. There is a bill on it.
    h.shape('skin', (k) => k.ellipse(2, -110, 12, 14, 0, 0, 7));
    h.poly('paper', [-13, -124, 18, -127, 20, -97, -11, -94]);
    h.poly('red', [-9, -119, 14, -121, 14, -115, -9, -113], false);
    h.poly('dark', [-8, -109, 15, -111, 15, -108.500, -8, -106.500], false);
    h.poly('dark', [-8, -103, 9, -104.500, 9, -102, -8, -100.500], false);
    h.poly('coat2', [-14, -124, 19, -128, 12, -140, 2, -148, -6, -138]);
    c.restore();
  },
  suzanne(h, c, t, talk, shut) {
    h.stick('dark', 5, [-6, -30, -6, -3, 1, -2]);
    h.stick('red', 5, [6, -14, 6, -3, 13, -2]);
    h.stick('dark', 5, [6, -30, 6, -14]);
    h.shape('coat', (k) => { k.moveTo(-10, -76); k.quadraticCurveTo(-22, -46, -20, -24); k.lineTo(20, -24); k.quadraticCurveTo(22, -46, 12, -76); k.closePath(); });
    for (const y of [-62, -50, -38]) h.ball('accent', 3, y, 2);
    h.stick('coat2', 7, [-10, -70, -20, -52, -14, -44]);
    h.poly('dark', [-26, -44, -6, -44, -4, -28, -28, -28]);
    h.stick('coat2', 7, [11, -70, 24, -64, 24, -80]);
    h.ball('skin', 24, -82, 4);
    c.save();
    c.translate(0, talk);
    h.shape('skin', (k) => k.ellipse(3, -90, 11.500, 13, 0, 0, 7));
    h.shape('hair', (k) => { k.moveTo(-10, -86); k.quadraticCurveTo(-16, -108, 4, -108); k.quadraticCurveTo(20, -107, 15, -90); k.quadraticCurveTo(12, -99, 3, -100); k.quadraticCurveTo(-5, -98, -6, -84); k.closePath(); });
    h.eyes(5, -91, 7, 1.7, shut);
    h.shape(null, (k) => { k.moveTo(5, -83); k.quadraticCurveTo(9, talk ? -79 : -81.500, 13, -84); });
    c.restore();
    // The umbrella.
    h.stick('dark', 2, [24, -76, 24, -136]);
    h.shape('red', (k) => { k.moveTo(-26, -126); k.quadraticCurveTo(-12, -156, 24, -158); k.quadraticCurveTo(60, -156, 74, -126); k.quadraticCurveTo(62, -133, 49, -126); k.quadraticCurveTo(37, -134, 24, -126); k.quadraticCurveTo(11, -134, -1, -126); k.quadraticCurveTo(-13, -133, -26, -126); });
    h.shape(null, (k) => { k.moveTo(24, -158); k.quadraticCurveTo(4, -148, -1, -126); k.moveTo(24, -158); k.quadraticCurveTo(44, -148, 49, -126); });
  },
};

export interface FolkPose { talk?: boolean; facing?: 1 | -1; inks?: FolkInks }

/** Draws one of them, feet at (x, y). `t` in seconds. */
export function drawFolk(c: C, who: Folk, look: GameStyle, x: number, y: number, t: number, pose: FolkPose = {}): void {
  const p = palette(who, look, pose.inks);
  const talk = pose.talk ? Math.round(Math.abs(Math.sin(t * 13)) * 2) : 0;
  const shut = (t + who.length * 0.7) % 4.1 < 0.12;
  c.save();
  c.translate(x, y);
  c.scale(pose.facing ?? 1, 1);
  c.scale(1, 1 + Math.sin(t * 1.9 + who.length) * 0.006);
  if (look !== 'encre') {
    // Cut out of card (a dark edge and a shadow), or glued on (a white edge).
    const edge = { ...p, line: look === 'affiche' ? '#ffffff' : '#120c10', lw: look === 'affiche' ? 7 : 3.4 };
    for (const k of Object.keys(edge) as Array<keyof Pal>) if (k !== 'lw') (edge as Record<string, unknown>)[k] = edge.line;
    if (look !== 'affiche') {
      c.save();
      c.shadowColor = 'rgba(6,4,10,0.55)';
      c.shadowBlur = 0;
      c.shadowOffsetX = 5;
      c.shadowOffsetY = 6;
      DRAW[who](new Hand(c, edge), c, t, talk, shut);
      c.restore();
    } else DRAW[who](new Hand(c, edge), c, t, talk, shut);
  }
  DRAW[who](new Hand(c, p), c, t, talk, shut);
  c.restore();
}

/** The head alone in a square of `size` at (0, 0). */
export function drawFolkHead(c: C, who: Folk, look: GameStyle, size: number, t: number, pose: FolkPose = {}): void {
  const [hx, hy, half] = HEADS[who];
  const k = size / (half * 2);
  c.save();
  c.beginPath();
  c.rect(0, 0, size, size);
  c.clip();
  c.scale(k, k);
  drawFolk(c, who, look, half - hx, half - hy, t, pose);
  c.restore();
}
