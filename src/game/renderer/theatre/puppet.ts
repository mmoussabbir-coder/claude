// Nova: an enamel lampshade, a bulb, a turned wooden body, a brass key in the back, and the strings that hold her.
// Her face is the light itself: two drops of ink on the bulb. The rest she says with the tilt of the shade and the weight
// of her limbs. Shade, lit face, key and rope: the same four things make her in the three styles.

import { runAmount } from '../../simulation/stride';
import type { CostumeId } from '../../doublure/wardrobe';
import type { PlayerState } from '../../simulation';
import { Brush } from '../brush';
import { drawCostume, type Air } from '../costumes';
import { lumOf, type PlayerMark } from '../players';
import type { Ctx } from './bake';
import { BRASS, BRASS_DARK, BRASS_LIGHT, BULB, INK, WOOD, WOOD_DARK, YELLOW, YELLOW_DARK, YELLOW_LIGHT, mix, rgba } from './gels';

export interface Pose {
  /** Whole body lean (radians, + forward). */
  lean: number;
  bob: number;
  /** Shade tilt: negative looks up and ahead, positive bows. */
  head: number;
  /** How far the shade lifts off its neck. */
  lift: number;
  ab: [number, number];
  af: [number, number];
  lb: [number, number];
  lf: [number, number];
}
/** Her eyes: where they look (−1 to 1), how open they are, and what is in them. */
export interface Eyes { x: number; y: number; open: number; kind: 'plain' | 'wide' | 'slit' | 'joy' | 'out' }
const CALM: Eyes = { x: 0.5, y: 0, open: 1, kind: 'plain' };
/** Height of the rim of her shade. */
const RIM = -15.6;
export const REST: Pose = { lean: 0, bob: 0, head: -0.16, lift: 0, ab: [0.2, -0.2], af: [-0.14, -0.3], lb: [0.1, 0.05], lf: [-0.08, 0.06] };
/** What is left when nobody holds the strings. */
export const LIMP: Pose = { lean: 0.05, bob: 0, head: 0.55, lift: -1, ab: [0.06, 0.04], af: [-0.05, -0.02], lb: [0.08, 0.1], lf: [-0.03, 0.12] };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const l2 = (a: [number, number], b: [number, number], t: number): [number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export const blend = (a: Pose, b: Pose, t: number): Pose => ({
  lean: lerp(a.lean, b.lean, t),
  bob: lerp(a.bob, b.bob, t),
  head: lerp(a.head, b.head, t),
  lift: lerp(a.lift, b.lift, t),
  ab: l2(a.ab, b.ab, t),
  af: l2(a.af, b.af, t),
  lb: l2(a.lb, b.lb, t),
  lf: l2(a.lf, b.lf, t),
});

/** The posture she is pulled towards, from what she is doing. */
export function postureOf(p: PlayerState, t: number): Pose {
  const s = Math.sin(p.runCycle);
  const k = Math.cos(p.runCycle);
  if (p.dashTimer > 0 || p.state === 'dash') {
    // shot forward behind her own shade, everything else trails
    const up = p.dashDirY * p.gravDir;
    const a = Math.atan2(up, Math.abs(p.dashDirX) || 0.001);
    return { lean: 1.15 + a * 0.9, bob: 0, head: -0.05 + 0.3, lift: 3, ab: [0.35, 0.1], af: [0.1, 0.15], lb: [0.12, 0.1], lf: [-0.12, 0.2] };
  }
  if (p.grappleActive) return { lean: 0.15, bob: 0, head: -0.45, lift: 1, ab: [2.7, 0.1], af: [-2.8, 0.1], lb: [0.4, 0.5], lf: [0.1, 0.6] };
  if (p.wallSlideDir !== 0) return { lean: -0.1, bob: 0, head: 0.3, lift: 0, ab: [0.3, 0.3], af: [-2.2, -0.3], lb: [0.2, 0.7], lf: [-0.7, 1] };
  if (p.state === 'zerog') return { lean: 0.1, bob: Math.sin(t * 2.4) * 2, head: -0.3 + Math.sin(t * 1.7) * 0.12, lift: 2, ab: [1.2, -0.4], af: [-1.3, 0.3], lb: [0.5, 0.5], lf: [-0.2, 0.7] };
  if (p.pushingCrate) return { lean: 0.28, bob: 0, head: 0.1, lift: 0, ab: [-1.3, -0.1], af: [-1.45, -0.1], lb: [0.7 + s * 0.4, 0.3], lf: [-0.2 - s * 0.4, 0.5] };
  if (p.skidding) return { lean: -0.3, bob: 0, head: -0.35, lift: 0, ab: [0.9, -0.3], af: [-0.5, -0.3], lb: [-0.35, 0.3], lf: [-0.7, 0.15] };
  if (p.state === 'jump') {
    // pulled up by the hands: arms high, legs hanging behind
    return { lean: 0.06, bob: 0, head: -0.42, lift: -0.5, ab: [2.35, 0.3], af: [-2.55, -0.2], lb: [0.55, 0.55], lf: [0.05, 0.9] };
  }
  if (p.state === 'fall') {
    // the strings go slack: the shade floats up, she looks down
    const f = Math.min(1, Math.abs(p.vy) / 700);
    return { lean: -0.05, bob: 0, head: 0.24, lift: 2 + f * 3, ab: [1.5 + Math.sin(t * 17) * 0.14, 0.7], af: [-1.6 - Math.sin(t * 15) * 0.14, -0.7], lb: [0.35, 0.5], lf: [-0.4, 0.45] };
  }
  if (p.state === 'run') {
    const go = runAmount(p.vx);
    const run: Pose = { lean: 0.2, bob: -Math.abs(k) * 2.6, head: 0.02 + Math.sin(p.runCycle * 2) * 0.07, lift: Math.abs(k) * 1.4, ab: [-s * 0.95 + 0.15, -0.55], af: [s * 0.95 - 0.1, -0.6], lb: [s * 0.95, 0.2 + Math.max(0, -k) * 0.95], lf: [-s * 0.95, 0.2 + Math.max(0, k) * 0.95] };
    if (go >= 1) return run;
    // walking: upright, the head nodding on every step, short steps on nearly straight legs, arms hanging
    const walk: Pose = { lean: 0.05, bob: -Math.abs(k) * 1.3, head: -0.1 + Math.sin(p.runCycle * 2) * 0.05, lift: Math.abs(k) * 0.5, ab: [-s * 0.4 + 0.12, -0.22], af: [s * 0.4 - 0.08, -0.3], lb: [s * 0.5, 0.06 + Math.max(0, -k) * 0.5], lf: [-s * 0.5, 0.06 + Math.max(0, k) * 0.5] };
    return blend(walk, run, go);
  }
  // idle: a slow breath; now and then she looks up along her strings
  const br = Math.sin(t * 1.9);
  const look = Math.max(0, Math.sin(t * 0.37) - 0.82) * 5;
  return { lean: 0.02 + br * 0.012, bob: br * 0.7, head: -0.1 + br * 0.05 - look * 0.5, lift: 0.4 + br * 0.5, ab: [0.24 + br * 0.04, -0.25], af: [-0.16 - br * 0.04, -0.35], lb: [0.13, 0.02], lf: [-0.1, 0.04] };
}

export interface Skin {
  shade: string;
  shadeDark: string;
  shadeLight: string;
  wood: string;
  woodDark: string;
  ink: string | null;
  inside: string;
  bulb: string;
  key: boolean;
  /** Who she is, when several play: her own lampshade, her number on it. */
  who?: PlayerMark | null;
}
/** The enamel of a player's shade. The palest and the darkest still show their light and their hollow. */
export function enamelled(k: Skin, who: PlayerMark | null): Skin {
  if (!who) return k;
  const l = lumOf(who.ink);
  return { ...k, who, shade: who.ink, shadeDark: mix(who.ink, l > 0.7 ? '#8a7f74' : INK, l > 0.7 ? 0.42 : 0.4), shadeLight: mix(who.ink, '#ffffff', l < 0.12 ? 0.42 : 0.6) };
}
export const SKIN = (bulb: number, key: boolean): Skin => ({
  shade: YELLOW,
  shadeDark: YELLOW_DARK,
  shadeLight: YELLOW_LIGHT,
  wood: WOOD,
  woodDark: WOOD_DARK,
  ink: INK,
  inside: mix('#5a4a2c', '#fff0b8', bulb),
  bulb: mix('#6f6a5c', BULB, bulb),
  key,
});
export const FLATSKIN = (color: string, who: PlayerMark | null = null): Skin => ({ who, shade: color, shadeDark: color, shadeLight: color, wood: color, woodDark: color, ink: null, inside: color, bulb: color, key: false });

/** The shade alone, its rim at y = 0. */
export function shadePath(c: Ctx): void {
  c.moveTo(-18.5, 0);
  c.lineTo(-17.2, -2.4);
  c.bezierCurveTo(-16.6, -12.5, -10.5, -16, -5.4, -17);
  c.lineTo(-5, -22.5);
  c.lineTo(5, -22.5);
  c.lineTo(5.4, -17);
  c.bezierCurveTo(10.5, -16, 16.6, -12.5, 17.2, -2.4);
  c.lineTo(18.5, 0);
  c.closePath();
}

/* When several play, each has another lampshade: a dome, a cone, a drum, a beehive, a pagoda, a tulip, a bell, a wide tray.
   Rims stay at y = 0 and leave the bulb where it is, so that they all act the same way. */
interface ShadeShape {
  /** Half width of the rim. */
  rim: number;
  /** Top of the shade: where its string is tied. */
  top: number;
  path: (c: Ctx) => void;
  /** Where the number is painted, and how tall. */
  y: number;
  size: number;
}
const SHADES: readonly ShadeShape[] = [
  { rim: 18.5, top: 22.5, path: shadePath, y: -5.6, size: 18 },
  // cone
  { rim: 22, top: 29, path: (c) => { c.moveTo(-22.5, 0); c.lineTo(-21.5, -2.6); c.lineTo(-5, -29); c.lineTo(5, -29); c.lineTo(21.5, -2.6); c.lineTo(22.5, 0); c.closePath(); }, y: -6, size: 19 },
  // drum
  { rim: 16.5, top: 26, path: (c) => { c.moveTo(-17, 0); c.lineTo(-15.5, -26); c.lineTo(15.5, -26); c.lineTo(17, 0); c.closePath(); }, y: -6.6, size: 23 },
  // beehive: three rolls
  { rim: 17.5, top: 28, path: (c) => { c.moveTo(-17, 0); c.bezierCurveTo(-22, 0, -22, -10, -14, -10); c.bezierCurveTo(-18.5, -10, -18.5, -19.5, -9.5, -19.5); c.bezierCurveTo(-13, -19.5, -13, -28, -6, -28); c.lineTo(6, -28); c.bezierCurveTo(13, -28, 13, -19.5, 9.5, -19.5); c.bezierCurveTo(18.5, -19.5, 18.5, -10, 14, -10); c.bezierCurveTo(22, -10, 22, 0, 17, 0); c.closePath(); }, y: -6.8, size: 22 },
  // pagoda: the eaves turn up
  { rim: 19, top: 27, path: (c) => { c.moveTo(-18, 0.6); c.quadraticCurveTo(-24, -3, -27.5, -10); c.quadraticCurveTo(-15.5, -9, -10, -27); c.lineTo(10, -27); c.quadraticCurveTo(15.5, -9, 27.5, -10); c.quadraticCurveTo(24, -3, 18, 0.6); c.closePath(); }, y: -6.4, size: 21 },
  // tulip: open at the top, three petals
  { rim: 15, top: 26, path: (c) => { c.moveTo(-15, 0); c.bezierCurveTo(-22, -7, -21, -18, -18.5, -28); c.quadraticCurveTo(-10, -28, -7, -21); c.quadraticCurveTo(-4, -28, 0, -30); c.quadraticCurveTo(4, -28, 7, -21); c.quadraticCurveTo(10, -28, 18.5, -28); c.bezierCurveTo(21, -18, 22, -7, 15, 0); c.closePath(); }, y: -5.6, size: 19 },
  // bell: tall, with a flared lip
  { rim: 20, top: 31, path: (c) => { c.moveTo(-21, 0); c.lineTo(-20, -2.8); c.bezierCurveTo(-11, -5, -12.5, -15, -11.5, -21); c.bezierCurveTo(-10.8, -28.5, -6, -31, 0, -31); c.bezierCurveTo(6, -31, 10.8, -28.5, 11.5, -21); c.bezierCurveTo(12.5, -15, 11, -5, 20, -2.8); c.lineTo(21, 0); c.closePath(); }, y: -8, size: 23 },
  // tray: flat and wide, on a collar
  { rim: 25, top: 24, path: (c) => { c.moveTo(-27.5, 0); c.lineTo(-26.5, -5.4); c.lineTo(-10.5, -9); c.lineTo(-10, -24); c.lineTo(10, -24); c.lineTo(10.5, -9); c.lineTo(26.5, -5.4); c.lineTo(27.5, 0); c.closePath(); }, y: -7.4, size: 19 },
];
export const shadeOf = (who: PlayerMark | null | undefined): ShadeShape => SHADES[(who?.slot ?? 0) % SHADES.length];

/** How far a number may lean on its shade and still be read at a glance (radians). */
const MAX_LEAN = 0.3;

/** Her face under the shade. */
const FX = 1.8;
const FY = 5.8;
const FR = 8.3;

/** Two drops of ink. They do most of the acting, in every style. */
export function drawEyes(c: Ctx, x: number, y: number, e: Eyes, ink: string, size = 1): void {
  c.fillStyle = ink;
  c.strokeStyle = ink;
  c.lineWidth = 1.7 * size;
  c.lineCap = 'round';
  for (const s of [-1, 1]) {
    const px = x + s * 2.9 * size;
    c.beginPath();
    if (e.kind === 'out') {
      c.moveTo(px - 1.6 * size, y - 1.6 * size);
      c.lineTo(px + 1.6 * size, y + 1.6 * size);
      c.moveTo(px + 1.6 * size, y - 1.6 * size);
      c.lineTo(px - 1.6 * size, y + 1.6 * size);
      c.stroke();
    } else if (e.kind === 'joy') {
      c.arc(px, y + 0.9 * size, 1.9 * size, Math.PI * 1.08, Math.PI * 1.92);
      c.stroke();
    } else if (e.kind === 'slit' || e.open < 0.25) {
      c.moveTo(px - 1.8 * size, y - (e.kind === 'slit' ? 0.9 * s * size : 0));
      c.lineTo(px + 1.8 * size, y);
      c.stroke();
    } else {
      const w = e.kind === 'wide' ? 1.25 : 1;
      c.ellipse(px, y, 1.45 * w * size, 2.6 * w * size * e.open, 0, 0, 7);
      c.fill();
    }
  }
}

/** `straight`: how the drawing is mirrored, so that the number can be painted the right way round. */
export function paintShade(c: Ctx, k: Skin, bulb: number, eyes: Eyes = CALM, straight: readonly [number, number] = [1, 1]): void {
  const S = shadeOf(k.who);
  const shadePath = S.path;
  const up = S.top - 22.5;
  const mouth = () => {
    c.beginPath();
    c.ellipse(0, 0.4, S.rim, k.who ? S.rim * 0.25 : 6.2, 0, 0, 7);
  };
  if (k.ink) {
    c.strokeStyle = k.ink;
    c.lineWidth = 2.2;
    c.lineJoin = 'round';
    c.beginPath();
    shadePath(c);
    c.stroke();
    mouth();
    c.stroke();
    c.fillStyle = k.ink;
    c.beginPath();
    c.arc(FX, FY, FR + 1.1, 0, 7);
    c.fill();
  }
  c.fillStyle = k.shade;
  c.beginPath();
  shadePath(c);
  c.fill();
  if (k.ink) {
    c.save();
    c.beginPath();
    shadePath(c);
    c.clip();
    const f = c.createLinearGradient(-17, -8, 18, 0);
    f.addColorStop(0, k.shade);
    f.addColorStop(0.5, k.shade);
    f.addColorStop(0.74, k.shadeDark);
    f.addColorStop(1, mix(k.shadeDark, k.shade, 0.5));
    c.fillStyle = f;
    c.fillRect(-28, -30, 56, 33);
    c.fillStyle = k.shadeLight;
    c.beginPath();
    c.ellipse(-9.6 - (S.rim - 18.5) * 0.7, -9, 2.3, 5.4, 0.62, 0, 7);
    c.fill();
    if (!k.who) {
      c.fillStyle = 'rgba(40,20,8,0.55)';
      c.fillRect(-6, -17.6, 12, 1.5);
    }
    c.restore();
    if (k.who) {
      // Her number, painted on the front by the one who made her.
      c.save();
      // Turned about its own middle, so that it stays on the enamel when she hangs upside down.
      const mid = S.y - S.size * 0.36;
      c.translate(0, mid);
      c.scale(straight[0], straight[1]);
      // In a dash she flies head first: the number leans with her a little, never lies down.
      const m = c.getTransform();
      const lean = Math.atan2(m.b, m.a);
      if (Math.abs(lean) > MAX_LEAN) c.rotate(Math.sign(lean) * MAX_LEAN - lean);
      c.font = `${S.size}px "League Gothic", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      c.fillStyle = k.who.on;
      c.strokeStyle = k.who.on;
      c.lineWidth = 0.9;
      c.fillText(k.who.n, 0, S.size * 0.36);
      c.strokeText(k.who.n, 0, S.size * 0.36);
      c.restore();
    }
  }
  c.fillStyle = k.inside;
  mouth();
  c.fill();
  c.fillStyle = k.bulb;
  c.beginPath();
  c.arc(FX, FY, FR, 0, 7);
  c.fill();
  if (k.ink) {
    // The shade throws a little shadow on the top of her face.
    c.save();
    c.beginPath();
    c.arc(FX, FY, FR, 0, 7);
    c.clip();
    c.fillStyle = `rgba(214,140,40,${(0.18 + 0.3 * bulb).toFixed(2)})`;
    c.beginPath();
    c.ellipse(FX - 2, FY - FR, FR * 1.3, 4.4, 0, 0, 7);
    c.fill();
    c.restore();
    drawEyes(c, FX + eyes.x * 2.7, FY + 1.1 + eyes.y * 2.3, eyes, '#2a1a1c');
    c.fillStyle = k.ink;
    c.fillRect(-3.4, -26.6 - up, 6.8, 4.8);
    c.fillStyle = BRASS;
    c.fillRect(-2, -25.6 - up, 4, 3.6);
  }
}

function limb(c: Ctx, x: number, y: number, a: [number, number], l1: number, l2_: number, w: number, k: Skin, back: boolean, foot: boolean): void {
  c.save();
  c.translate(x, y);
  c.rotate(a[0]);
  const col = back ? mix(k.wood, k.woodDark, k.ink ? 0.55 : 0) : k.wood;
  const seg = (len: number, wide: number) => {
    if (k.ink) {
      c.fillStyle = k.ink;
      c.beginPath();
      c.roundRect(-wide / 2 - 1.1, -1.1, wide + 2.2, len + 2.2, 2.4);
      c.fill();
    }
    c.fillStyle = col;
    c.beginPath();
    c.roundRect(-wide / 2, 0, wide, len, 1.8);
    c.fill();
  };
  seg(l1, w);
  c.translate(0, l1 + 0.6);
  c.rotate(a[1]);
  seg(l2_, w * 0.86);
  if (foot) {
    c.translate(0, l2_ - 1);
    c.rotate(-(a[0] + a[1]) * 0.55);
    if (k.ink) {
      c.fillStyle = k.ink;
      c.beginPath();
      c.moveTo(-w * 0.7 - 1, 4.4);
      c.lineTo(-w * 0.6 - 1, -1.4);
      c.lineTo(w * 0.6, -1.4);
      c.lineTo(w * 1.5 + 1, 4.4);
      c.fill();
    } else {
      c.fillStyle = col;
      c.fillRect(-w * 0.6, 0, w * 1.8, 4);
    }
  } else {
    c.fillStyle = k.ink ?? col;
    c.beginPath();
    c.arc(0, l2_ + 1.2, w * 0.62 + (k.ink ? 1 : 0), 0, 7);
    c.fill();
    if (k.ink) {
      c.fillStyle = back ? WOOD_DARK : mix(WOOD, '#ffffff', 0.25);
      c.beginPath();
      c.arc(0, l2_ + 1.2, w * 0.5, 0, 7);
      c.fill();
    }
  }
  c.restore();
}

/** Where a hand ends up, in the puppet's own space (before the lean). */
export function handOf(x: number, y: number, a: [number, number]): [number, number] {
  const x1 = x - Math.sin(a[0]) * 9;
  const y1 = y + Math.cos(a[0]) * 9;
  return [x1 - Math.sin(a[0] + a[1]) * 9, y1 + Math.cos(a[0] + a[1]) * 9];
}

const SH_B: [number, number] = [-4.4, -4];
const SH_F: [number, number] = [4.4, -4];

/** The whole puppet around (0, 0), looking right, feet at y = 23. */
export function paintPuppet(c: Ctx, q: Pose, k: Skin, bulb: number, o: { spin?: number; eyes?: Eyes; mark?: string; straight?: readonly [number, number]; robe?: { id: CostumeId; air: Air } | null } = {}): void {
  c.save();
  c.rotate(q.lean);
  c.translate(0, q.bob);
  const robe = (under: boolean): void => {
    if (!o.robe || k.who || !k.ink) return;
    c.save();
    c.translate(0.5, RIM - q.lift);
    if (!under) c.rotate(q.head * 0.8);
    c.translate(0, -7);
    drawCostume(c, 'theatre', o.robe.id, under, o.robe.air, new Brush(c, 'theatre', undefined, 1));
    c.restore();
  };
  robe(true);
  // the key, seen from its edge as it turns
  if (k.key) {
    c.save();
    c.translate(-6, -1);
    const turn = Math.cos(o.spin ?? 0.5);
    c.fillStyle = BRASS_DARK;
    c.fillRect(-7, -1.4, 7, 2.8);
    c.translate(-8, 0);
    c.scale(1, Math.max(0.16, Math.abs(turn)));
    c.strokeStyle = INK;
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(-0.4, -5.4, 3.6, 5, 0, 0, 7);
    c.ellipse(-0.4, 5.4, 3.6, 5, 0, 0, 7);
    c.stroke();
    c.strokeStyle = turn > 0 ? BRASS_LIGHT : BRASS;
    c.lineWidth = 2.4;
    c.stroke();
    c.restore();
  }
  limb(c, SH_B[0], SH_B[1], q.ab, 8.4, 8, 3.2, k, true, false);
  limb(c, -2.4, 6, q.lb, 8, 7.4, 3.4, k, true, true);
  limb(c, 2.4, 6, q.lf, 8, 7.4, 3.6, k, false, true);
  // neck rod
  c.fillStyle = k.ink ?? k.wood;
  c.fillRect(-1.8, -17 - q.lift, 3.6, 13 + q.lift);
  if (k.ink) {
    c.fillStyle = BRASS;
    c.fillRect(-0.8, -16 - q.lift, 1.6, 11 + q.lift);
  }
  // turned body
  const body = () => {
    c.beginPath();
    c.moveTo(-3, -7);
    c.bezierCurveTo(-8, -6.6, -7.6, -1, -4.6, 2);
    c.lineTo(-5.4, 7.6);
    c.lineTo(5.4, 7.6);
    c.lineTo(4.6, 2);
    c.bezierCurveTo(7.6, -1, 8, -6.6, 3, -7);
    c.closePath();
  };
  if (k.ink) {
    body();
    c.strokeStyle = k.ink;
    c.lineWidth = 2.2;
    c.stroke();
  }
  body();
  c.fillStyle = k.wood;
  c.fill();
  if (k.ink) {
    c.save();
    c.clip();
    c.fillStyle = rgba(k.woodDark, 0.75);
    c.beginPath();
    c.moveTo(-10, -6);
    c.lineTo(-4.6, -6);
    c.bezierCurveTo(-7, 0, -4, 6, -3.4, 12);
    c.lineTo(-10, 12);
    c.fill();
    // light falls on her from her own shade
    c.fillStyle = `rgba(255,244,205,${(0.75 * bulb).toFixed(3)})`;
    c.beginPath();
    c.ellipse(2, -7, 6, 4, 0, 0, 7);
    c.fill();
    c.fillStyle = rgba(k.ink, 0.75);
    c.fillRect(-8, 2, 16, 1.4);
    if (o.mark) {
      c.font = '6px "League Gothic", sans-serif';
      c.textAlign = 'center';
      c.fillStyle = 'rgba(60,30,14,0.85)';
      c.fillText(o.mark, 1, 0.4);
    }
    c.restore();
  }
  // N-0's rope, across her and coiled at the hip: the one thing that is the same in every style
  if (k.ink) {
    c.lineCap = 'round';
    for (const [w, col] of [[3.4, k.ink], [1.6, '#e9d3a0']] as const) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(4.6, -5.6);
      c.lineTo(-4.4, 3.4);
      c.moveTo(-2.6, 5.6);
      c.ellipse(-5.8, 5.6, 3.2, 4.2, 0, 0, 7);
      c.stroke();
    }
  }
  limb(c, SH_F[0], SH_F[1], q.af, 8.4, 8, 3.4, k, false, false);
  // the shade
  c.save();
  c.translate(0.5, RIM - q.lift);
  c.rotate(q.head);
  paintShade(c, k, bulb, o.eyes, o.straight);
  c.restore();
  robe(false);
  c.restore();
}

/** Points of the strings in the puppet's space: knob, back hand, front hand. */
export function stringPoints(q: Pose, who: PlayerMark | null = null): Array<[number, number]> {
  const knob = shadeOf(who).top + 3.5;
  const co = Math.cos(q.lean);
  const si = Math.sin(q.lean);
  const turn = (p: [number, number]): [number, number] => [p[0] * co - (p[1] + q.bob) * si, p[0] * si + (p[1] + q.bob) * co];
  return [turn([0.5 + Math.sin(q.head) * knob, RIM - q.lift - Math.cos(q.head) * knob]), turn(handOf(SH_B[0], SH_B[1], q.ab)), turn(handOf(SH_F[0], SH_F[1], q.af))];
}

/** One of the earlier units, hung in the wings: a flat picture for the painted set. */
export function paintPuppetHung(g: Ctx, x: number, y: number, top: number, s: number, dark: string, light: string, shade: string, i: number, shadow = true): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const q: Pose = { ...LIMP, head: 0.35 + (i % 3) * 0.18, lean: ((i % 2) - 0.5) * 0.08 };
  g.strokeStyle = rgba(shade, 0.75);
  g.lineWidth = 1;
  g.beginPath();
  for (const p of stringPoints(q)) {
    g.moveTo(p[0], p[1]);
    g.lineTo(p[0] * 0.8, (top - y) / s);
  }
  g.stroke();
  if (shadow) {
    g.save();
    g.translate(16, 20);
    g.globalAlpha = 0.35;
    paintPuppet(g, q, FLATSKIN(shade), 0);
    g.restore();
  }
  paintPuppet(g, q, { shade: mix(dark, light, 0.75), shadeDark: dark, shadeLight: mix(light, '#ffffff', 0.18), wood: mix(dark, light, 0.4), woodDark: dark, ink: mix(shade, dark, 0.4), inside: dark, bulb: mix(dark, light, 0.5), key: false }, 0, {});
  g.restore();
}
