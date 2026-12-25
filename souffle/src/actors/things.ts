// What stands in the rooms besides her. (First, plain version: one look per kind.)
import type { Frame } from '../render/index.ts';
import type { World } from '../sim/index.ts';

export interface ThingsLook { room(w: World): void; draw(w: World, f: Frame, time: number, dt: number): void }

export function createThings(): ThingsLook {
  return {
    room() {},
    draw(w, f, time) {
      for (const t of w.things) {
        const d = t.data as Record<string, number>;
        if (t.kind === 'brazier') {
          f.mesh.mat('iron', 0x50565c).lathe(t.x, t.y + 0.5, 0.5, [[0.1, -0.7], [0.42, -0.62], [0.36, -0.36], [0.1, -0.24], [0.07, 0], [0.3, 0.02]], 14);
          if (t.on) f.lamp({ x: t.x, y: t.y - 0.5, colour: [1, 0.45, 0.13], power: 4.5, reach: 11, flicker: 1 });
          for (let i = 0; i < (t.on ? 3 : 0); i++) { const s = Math.sin(time * (6 + i) + i * 2) * 0.08; f.glass.tube([[t.x + (i - 1) * 0.16, t.y - 0.1, 0.4], [t.x + (i - 1) * 0.12 + s * 0.6, t.y - 0.45, 0.4], [t.x + (i - 1) * 0.05 + s, t.y - 0.85 - Math.abs(s) * 2, 0.4]], (k) => 0.13 * (1 - k) + 0.004, { tint: 0xffd0a0, heat: 0.75 }); }
        } else if (t.kind === 'gather' && !t.on) {
          const y = t.y + Math.sin(time * 1.7) * 0.08;
          f.glass.tube([[t.x, y - 0.42, 0], [t.x, y - 0.2, 0], [t.x, y, 0], [t.x, y + 0.18, 0], [t.x, y + 0.24, 0]], (k) => [0.01, 0.07, 0.2, 0.17, 0][Math.round(k * 4)], { tint: d.color, heat: 0.1 });
          f.lamp({ x: t.x, y, colour: [((d.color >> 16) & 255) / 255, ((d.color >> 8) & 255) / 255, (d.color & 255) / 255], power: 1.4, reach: 6 });
        } else if (t.kind === 'lamp') {
          f.mesh.mat('iron', 0x444a50).tube([[d.topX, d.topY, 0], [t.x, t.y, 0]], 0.04, 6);
          f.glass.tube([[t.x, t.y - 0.4, 0], [t.x, t.y - 0.2, 0], [t.x, t.y, 0], [t.x, t.y + 0.3, 0], [t.x, t.y + 0.45, 0]], (k) => [0.08, 0.3, 0.44, 0.3, 0][Math.round(k * 4)], { tint: 0xf2c890, wall: 0.12 });
          f.lamp({ x: t.x, y: t.y, colour: [1, 0.7, 0.35], power: 3, reach: 10 });
        } else if (t.kind === 'beam') {
          const segs = t.data.segs as number[];
          for (let i = 0; i < d.n; i++) { const o = i * 5; f.glass.tube([[segs[o], segs[o + 1], 0], [segs[o + 2], segs[o + 3], 0]], () => 0.05, { tint: 0xffffff, heat: 0.7 }); }
        }
      }
      for (const b of w.boxes) if (b.on) f.mesh.mat(b.cell === 3 ? 'iron' : 'wood', b.cell === 3 ? 0x5a6068 : 0x7a5a40).box(b.x, b.y, -0.6, b.x + b.w, b.y + b.h, 1.4);
    },
  };
}
