// The few things that move on the posters themselves. Printed over the sheet, clipped to the air of the room.

import type { GameSimulation } from '../../simulation';
import { fan, washer } from './parts';
import { canvas, T, type Ctx, type Inks } from './ink';
import type { Sheet } from './sheets';

const cache = new Map<string, HTMLCanvasElement>();

let eyeX = 0;
let eyeY = 0;

/** `c` is in tiles of the room (1 unit = 1 world px). */
type Mover = (c: Ctx, sim: GameSimulation, sheet: Sheet, a: string, ab: string, px: number, py: number) => void;

const MOVERS: Record<string, Mover> = {
  // The examiner's hole follows her, slowly.
  pw_c10_examen: (c, _sim, sheet, _a, _ab, px, py) => {
    const cx = 27 * T;
    const cy = 7.4 * T;
    const d = Math.hypot(px - cx, py - cy) || 1;
    const reach = Math.min(3.6 * T, d * 0.5);
    eyeX += (((px - cx) / d) * reach - eyeX) * 0.05;
    eyeY += (((py - cy) / d) * reach * 0.8 - eyeY) * 0.05;
    c.fillStyle = sheet.inks.stock;
    c.beginPath();
    c.arc(cx + eyeX, cy + eyeY, 2.3 * T, 0, Math.PI * 2);
    c.fill();
  },
  // The pendulum of the metronome keeps the time of the blocks.
  pw_d6_metronome: (c, sim, _sheet, a) => {
    const beat = sim.beatTimer / Math.max(0.01, sim.beatPeriod);
    const swing = Math.cos(beat * Math.PI) * (sim.beatPhaseOn ? 1 : -1);
    c.save();
    c.translate(18 * T, -4 * T);
    c.rotate(swing * 0.62);
    c.fillStyle = a;
    c.fillRect(-0.22 * T, 0, 0.44 * T, 9.7 * T);
    c.translate(0, 12 * T);
    c.fill(washer(2.7, 0.9, 0, 0.5), 'evenodd');
    c.restore();
  },
  // The great fan behind the headwind.
  pw_f11_contrevent: (c, sim, sheet, a) => {
    const key = `fan|${a}`;
    let img = cache.get(key);
    if (!img) {
      const [cv, g] = canvas(12 * T, 12 * T);
      g.translate(6 * T, 6 * T);
      g.fillStyle = sheet.inks.b;
      g.fill(fan(5.9, 7, 1), 'evenodd');
      cache.set(key, (img = cv));
    }
    c.save();
    c.translate(33 * T, 7.6 * T);
    c.rotate(-sim.worldTime * 0.35);
    c.drawImage(img, -6 * T, -6 * T);
    c.restore();
  },
};

export function drawMovers(c: Ctx, sim: GameSimulation, sheet: Sheet, flipped: boolean): void {
  const m = MOVERS[sheet.room.id];
  if (!m) return;
  const ink: Inks = sheet.inks;
  const ox = sheet.region.c0 * T;
  const oy = sheet.region.r0 * T;
  c.save();
  c.translate(ox, oy);
  c.clip(sheet.air);
  m(c, sim, sheet, flipped ? ink.b : ink.a, ink.ab, sim.player.x - ox, sim.player.y - oy);
  c.restore();
}
