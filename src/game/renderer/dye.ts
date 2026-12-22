// The enemies and the rarer machines have one drawing for all the looks. In a look other than the first, that
// drawing is dyed: each neon colour becomes the ink that says the same thing there (danger, use, body, light).

import type { GameStyle } from '../style';
import { isSomebodys } from './players';

interface Inks {
  /** Dark bodies, from the darkest up. */
  body: readonly [string, string];
  /** What hurts. */
  danger: string;
  /** What helps, moves or can be used. */
  use: string;
  /** What a key opens. */
  gold: string;
  /** The lightest parts. */
  light: string;
}

const INKS: Record<Exclude<GameStyle, 'neon'>, Inks> = {
  theatre: { body: ['#5a3f2e', '#a98355'], danger: '#e2432f', use: '#f0c878', gold: '#f4b62c', light: '#fff3d2' },
  affiche: { body: ['#15100f', '#15100f'], danger: '#ff3a1d', use: '#1b35ff', gold: '#1b35ff', light: '#ffffff' },
  encre: { body: ['#16110f', '#16110f'], danger: '#d9261c', use: '#fffdf3', gold: '#fffdf3', light: '#fffdf3' },
};

/** The drawings that a look may not have of its own. */
export const SHARED_DRAWINGS = [
  'drawEnemyEntity', 'drawPlateVisual', 'drawCrateVisual', 'drawZipTrackVisual', 'drawGrappleNodeVisual', 'drawRoomDoorPortal',
  'drawCarriedTubeAndGhost', 'drawAbilityCapsule', 'drawExitPortal', 'drawWiringLayer', 'drawBridgeDeckTile', 'drawConveyorTile',
  'drawPortalTile', 'drawTeslaNodeTile', 'drawCryoPistonTile', 'drawCryoPistonShaft', 'drawKineticMemTile', 'drawElectroWallTile',
  'drawLaserGateTile', 'drawEGateTile', 'drawBridgeBeamTile', 'drawKeyDoorTile', 'drawNeuralHackWorldFX', 'drawNeuralHackScreenHUD',
] as const;

type Rgba = [number, number, number, number];

function read(css: string): Rgba | null {
  if (css[0] === '#') {
    const h = css.length < 6 ? css.replace(/[0-9a-f]/gi, '$&$&') : css;
    const v = (i: number) => parseInt(h.slice(i, i + 2), 16);
    return h.length < 7 ? null : [v(1), v(3), v(5), h.length > 7 ? v(7) / 255 : 1];
  }
  const n = css.startsWith('rgb') ? css.match(/[\d.]+/g)?.map(Number) : null;
  return n && n.length >= 3 ? [n[0], n[1], n[2], n[3] ?? 1] : null;
}

/** The ink of a look that stands for a neon colour. */
export function dyed(css: string, look: Exclude<GameStyle, 'neon'>): string {
  const c = read(css);
  if (!c) return css;
  const [r, g, b, a] = c;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const inks = INKS[look];
  let ink: string;
  if (max < 78) ink = inks.body[0];
  else if (max - min < 42) ink = max > 170 ? inks.light : inks.body[1];
  else {
    const d = max - min;
    const hue = (60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4)) % 360;
    // Violet and pink are what the machine's creatures are made of: they hurt.
    if (hue < 22 || hue > 262) ink = max < 130 ? inks.body[1] : inks.danger;
    else if (hue < 70) ink = inks.gold;
    else ink = max < 150 ? inks.body[1] : inks.use;
  }
  if (a >= 1) return ink;
  const [ir, ig, ib] = read(ink)!;
  return `rgba(${ir},${ig},${ib},${a})`;
}

const cache = new Map<string, string>();
const inkOf = (css: string, look: Exclude<GameStyle, 'neon'>): string => {
  if (isSomebodys(css)) return css;
  const key = look[0] + css;
  let ink = cache.get(key);
  if (ink === undefined) {
    // Colours with a moving opacity make many keys: start again rather than grow for ever.
    if (cache.size > 6000) cache.clear();
    ink = dyed(css, look);
    cache.set(key, ink);
  }
  return ink;
};

type Ctx = CanvasRenderingContext2D;
let bath: Exclude<GameStyle, 'neon'> | null = null;
const prepared = new WeakSet<Ctx>();

/** The context answers as before, but while a drawing is in the bath every colour given to it is dyed. */
function prepare(c: Ctx): void {
  if (prepared.has(c)) return;
  prepared.add(c);
  const proto = Object.getPrototypeOf(c) as object;
  for (const name of ['fillStyle', 'strokeStyle', 'shadowColor'] as const) {
    const own = Object.getOwnPropertyDescriptor(proto, name);
    if (!own?.get || !own.set) continue;
    Object.defineProperty(c, name, {
      configurable: true,
      get: own.get,
      set(this: Ctx, v: unknown) {
        own.set!.call(this, bath && typeof v === 'string' ? inkOf(v, bath) : v);
      },
    });
  }
  for (const name of ['createLinearGradient', 'createRadialGradient'] as const) {
    const make = c[name] as (...a: number[]) => CanvasGradient;
    (c as unknown as Record<string, unknown>)[name] = (...a: number[]) => {
      const g = make.apply(c, a);
      const look = bath;
      if (look) {
        const stop = g.addColorStop.bind(g);
        g.addColorStop = (at, css) => stop(at, inkOf(css, look));
      }
      return g;
    };
  }
}

/** The same drawing, in the inks of a look. */
export function dye(draw: (...a: unknown[]) => unknown, look: Exclude<GameStyle, 'neon'>): (...a: unknown[]) => unknown {
  return function (this: unknown, ...a: unknown[]) {
    prepare(a[0] as Ctx);
    const before = bath;
    bath = look;
    try {
      return draw.apply(this, a);
    } finally {
      bath = before;
    }
  };
}
