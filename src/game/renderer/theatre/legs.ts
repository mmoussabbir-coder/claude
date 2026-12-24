// Between two sets hangs a « leg »: a narrow length of velvet from the flies to the floor. In a theatre it hides where one
// picture stops and the next one starts; here too. Behind the walls, in front of the painted flats.

import { TILE_SIZE as T, type ZoneId } from '../../types';
import type { Glass } from '../glass';
import { spriteOf, type Ctx } from './bake';
import { gelOfRoom } from './finish';
import { mix, rgba } from './gels';
import { sceneOf } from './scenes1';

interface Region { id: string; zone: ZoneId; localCol0: number; localRow0: number; cols: number; rows: number }

/** Half the width of the cloth, and of the shadow around it. */
const HALF = 104;
const DARK = 210;
const TALL = 256;

/** Folds run straight down: one short length serves for any height. */
function velvet(colour: string, shade: string): HTMLCanvasElement {
  return spriteOf(`leg|${colour}|${shade}`, [-DARK, 0, DARK * 2, TALL], (g) => {
    const s = g.createLinearGradient(-DARK, 0, DARK, 0);
    const edge = (DARK - HALF) / (DARK * 2);
    s.addColorStop(0, rgba(shade, 0));
    s.addColorStop(edge * 0.55, rgba(shade, 0.22));
    s.addColorStop(edge, rgba(shade, 0.72));
    s.addColorStop(1 - edge, rgba(shade, 0.72));
    s.addColorStop(1 - edge * 0.55, rgba(shade, 0.22));
    s.addColorStop(1, rgba(shade, 0));
    g.fillStyle = s;
    g.fillRect(-DARK, 0, DARK * 2, TALL);
    // Seven folds, none as wide as the next.
    const w = [22, 31, 27, 35, 25, 38, 30];
    let px = -HALF;
    for (const [i, q] of w.entries()) {
      const f = g.createLinearGradient(px, 0, px + q, 0);
      f.addColorStop(0, mix(colour, shade, 0.82));
      f.addColorStop(0.3, mix(colour, shade, 0.4));
      f.addColorStop(0.62, mix(colour, '#ffd9b8', 0.1 + (i % 3) * 0.05));
      f.addColorStop(0.8, mix(colour, shade, 0.12));
      f.addColorStop(1, mix(colour, shade, 0.7));
      g.fillStyle = f;
      g.fillRect(px, 0, q + 0.6, TALL);
      px += q;
    }
    g.fillStyle = 'rgba(23,15,26,0.85)';
    g.fillRect(-HALF - 2.5, 0, 3.5, TALL);
    g.fillRect(HALF - 1, 0, 3.5, TALL);
    // A braid down each side
    for (const e of [-HALF + 6, HALF - 10]) {
      g.fillStyle = mix('#c8923e', shade, 0.25);
      g.fillRect(e, 0, 4.4, TALL);
      g.fillStyle = 'rgba(255,236,190,0.4)';
      g.fillRect(e, 0, 1.2, TALL);
    }
  });
}

const pairs = new WeakMap<readonly Region[], Array<readonly [Region, Region]>>();
/** The rooms that stand side by side and need a cloth between them. */
function seams(all: readonly Region[]): Array<readonly [Region, Region]> {
  let out = pairs.get(all);
  if (!out) {
    out = [];
    for (const a of all) for (const b of all)
      if (a.localCol0 + a.cols === b.localCol0 && a.zone === b.zone && (sceneOf(a.id) || sceneOf(b.id)) && Math.max(a.localRow0, b.localRow0) < Math.min(a.localRow0 + a.rows, b.localRow0 + b.rows)) out.push([a, b]);
    pairs.set(all, out);
  }
  return out;
}

/** Hides every place where two sets touch. All the rooms are looked at, not only those in view: the cloth is wide, and
 *  half of it still shows when the room on its other side has just left the picture. */
export function drawLegs(c: Ctx, all: readonly Region[], camX: number, camY: number, vw: number, vh: number, t: number, card?: { glass: Glass; scale: number } | null): void {
  for (const [a, b] of seams(all)) {
    if (Math.abs(b.localCol0 * T - camX - vw / 2) > vw / 2 + DARK + 20) continue;
    const y0 = Math.max(Math.min(a.localRow0, b.localRow0) * T - camY, -60);
    const y1 = Math.min(Math.max(a.localRow0 + a.rows, b.localRow0 + b.rows) * T - camY, vh + 60);
    if (y1 <= y0) continue;
    const x = b.localCol0 * T - camX;
    const cloth = velvet('#74243a', mix(gelOfRoom(a.id, a.zone).shade, gelOfRoom(b.id, b.zone).shade, 0.5));
    const lean = Math.sin(t * 0.7 + b.localCol0) * 0.004;
    if (card) {
      const at = (dx: number, y: number): [number, number] => [(x + dx + lean * y) * card.scale, y * card.scale];
      card.glass.slant(cloth, [at(-DARK, y0), at(DARK, y0), at(DARK, y1), at(-DARK, y1)]);
      continue;
    }
    c.save();
    c.transform(1, 0, lean, 1, x, 0);
    c.drawImage(cloth, -DARK, y0, DARK * 2, y1 - y0);
    c.restore();
  }
}
