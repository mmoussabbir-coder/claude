// What stands in the rooms besides her: each kind the rules know, as an object of the glassworks.
// Iron, clay, copper, wood are models made once (render/fx: `part`), glass is blown again at each picture, fire is a shader.
import type { Frame } from '../render/index.ts';
import { fxOf } from '../render/fx/index.ts';
import type { World } from '../sim/index.ts';
import type { GameEvent } from '../core/types.ts';
import { smooth, Spring } from './forge.ts';
import { brazier, breath, gather, lamp, type LampMind } from './things-fire.ts';

export interface ThingsLook {
  room(w: World): void;
  /** Optional: what happened, so that things may answer (a brazier flares when she is reborn, a cart feels her land). */
  event(e: GameEvent, w: World): void;
  /** `alpha`: how far between two steps of the rules, 0 to 1. */
  draw(w: World, f: Frame, time: number, dt: number, alpha?: number): void;
}

export function createThings(): ThingsLook {
  let lamps: (LampMind | null)[] = [], reborn = 99;
  return {
    room(w) {
      lamps = w.things.map((t) => (t.kind === 'lamp' ? { bend: new Spring(0, 90, 5), flame: new Spring(0, 60, 6), was: 0, first: true } : null));
      reborn = 99;
    },
    event(e) { if (e.type === 'reborn') reborn = 0; },
    draw(w, f, time, dt, alpha = 1) {
      const fx = fxOf(f), me = w.me; reborn += dt;
      const kick = Math.exp(-reborn * 2.6) * smooth(0, 0.05, reborn);
      for (let i = 0; i < w.things.length; i++) {
        const t = w.things[i];
        if (t.kind === 'brazier') brazier(f, fx, t, time, w.p.brazier === i ? kick : 0);
        else if (t.kind === 'lamp') lamp(f, fx, t, time, dt, lamps[i]!, alpha, me.hangsOn === i);
        else if (t.kind === 'gather') gather(f, fx, t, time, w);
        else if (t.kind === 'breath') breath(f, fx, t, time, me.alive ? 1 - smooth(1, 4.5, Math.hypot(me.x - t.x, me.y - t.y)) : 0);
      }
    },
  };
}
