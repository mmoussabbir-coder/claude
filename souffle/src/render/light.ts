// Lamps: up to fourteen in a picture. The strongest near the view are kept.
import { MAX_LIGHTS } from './shaders/scene';

export interface Lamp {
  x: number; y: number;
  /** Depth: 0 in the plane where she lives, more for lamps on the far wall. */
  z?: number;
  colour: [number, number, number];
  power: number;
  /** Tiles. */
  reach?: number;
  /** How much its beam shows in the dust, 1 usual. */
  haze?: number;
  /** 0 steady to 1 a flame in the wind. */
  flicker?: number;
  /** Follows the furnace (Place.fire). */
  fire?: boolean;
}

export class Lamps {
  at = new Float32Array(MAX_LIGHTS * 4);
  is = new Float32Array(MAX_LIGHTS * 4);
  count = 0;
  private score = new Float32Array(MAX_LIGHTS);

  begin(): void { this.count = 0; }

  add(l: Lamp, time: number, cx: number, cy: number, gain = 1): void {
    const reach = l.reach ?? 14;
    const far = Math.max(0, Math.hypot(Math.max(0, Math.abs(l.x - cx) - 14), Math.max(0, Math.abs(l.y - cy) - 8)));
    if (far > reach) return;
    const f = l.flicker ?? 0;
    // a flame: slow lean, quick tremble, and now and then a gasp
    const s = l.x * 3.1 + l.y * 1.7;
    const live = f ? 1 - f * (0.10 + 0.10 * Math.sin(time * 7.3 + s) * Math.sin(time * 3.1 + s * 2) + 0.07 * Math.sin(time * 17 + s * 5) + 0.12 * Math.max(0, Math.sin(time * 1.3 + s) - 0.7)) : 1;
    const p = l.power * live * gain, score = (p * reach) / (1 + far);
    let i = this.count;
    if (i < MAX_LIGHTS) this.count++;
    else {
      i = 0;
      for (let k = 1; k < MAX_LIGHTS; k++) if (this.score[k] < this.score[i]) i = k;
      if (this.score[i] >= score) return;
    }
    this.score[i] = score;
    const o = i * 4;
    this.at[o] = l.x + (f ? Math.sin(time * 5.1 + s) * 0.05 * f : 0); this.at[o + 1] = l.y; this.at[o + 2] = l.z ?? 0; this.at[o + 3] = reach;
    this.is[o] = l.colour[0] * p; this.is[o + 1] = l.colour[1] * p; this.is[o + 2] = l.colour[2] * p; this.is[o + 3] = l.haze ?? 1;
  }
}
