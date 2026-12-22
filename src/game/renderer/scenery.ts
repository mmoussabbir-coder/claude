// Scenery of the first four chapters: one place each, not one backdrop in four colours.
//   zone 0  La Chute     a chasm lit from the hole Nova fell through
//   zone 1  Le Labo      a tall hall with windows, and units asleep in their tanks
//   zone 3  Le Noyau     a forge, lit from below
//   zone 4  Point Zéro   the outside of the station, above a planet
//
// The rule that keeps the rooms readable: the scenery is a light haze and the walls in front of it are
// dark with a bright rim. Far things are pale and soft, near things darker, nothing here is as dark or as
// sharp as a wall, and nothing uses the colours of what kills or helps.
//
// Everything is painted once per zone into a few wrapping layers; only light and slow machinery move.

import type { ZoneId } from '../types';

const W = 2048;
const H = 1280;

type Ctx = CanvasRenderingContext2D;

interface Layer {
  img: HTMLCanvasElement;
  /** How much the layer follows the camera (0 = the sky, 1 = the room). */
  speed: number;
}

interface Scenery {
  sky: HTMLCanvasElement;
  layers: Layer[];
}

export const SCENERY_ZONES: ReadonlySet<ZoneId> = new Set<ZoneId>([0, 1, 3, 4]);

function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function random(seed: number): () => number {
  let s = Math.max(1, seed | 0);
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Vertical gradient from [stop, colour] pairs. */
function ramp(g: Ctx, y0: number, y1: number, stops: Array<[number, string]>): CanvasGradient {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  for (const [at, col] of stops) gr.addColorStop(at, col);
  return gr;
}

function glow(g: Ctx, x: number, y: number, rx: number, ry: number, col: string, alpha: number): void {
  g.save();
  g.translate(x, y);
  g.scale(1, ry / rx);
  g.globalAlpha = alpha;
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  gr.addColorStop(0, col);
  gr.addColorStop(1, `${col}00`);
  g.fillStyle = gr;
  g.fillRect(-rx, -rx, rx * 2, rx * 2);
  g.restore();
}

/**
 * A layer whose left and right edges meet. `res` below 1 paints it smaller: enlarged again on screen it
 * comes out soft, which is what makes it look far away.
 */
function layer(speed: number, res: number, seed: number, paint: (g: Ctx, rnd: () => number) => void): Layer {
  const [img, g] = canvas(Math.round(W * res), Math.round(H * res));
  for (const shift of [-W, 0, W]) {
    g.setTransform(res, 0, 0, res, shift * res, 0);
    paint(g, random(seed));
  }
  return { img, speed };
}

function sky(paint: (g: Ctx) => void): HTMLCanvasElement {
  const [img, g] = canvas(512, 320);
  g.scale(0.25, 0.25);
  paint(g);
  return img;
}

// ---------------------------------------------------------------------------
// Zone 0: the chasm
// ---------------------------------------------------------------------------

/** A mass of rock hanging from the top or rising from the bottom, with broken sides. */
function crag(g: Ctx, rnd: () => number, x: number, w: number, len: number, fromTop: boolean): void {
  const y0 = fromTop ? -20 : H + 20;
  const dir = fromTop ? 1 : -1;
  const steps = 7;
  g.beginPath();
  g.moveTo(x - w * 0.5, y0);
  for (let i = 1; i <= steps; i++) {
    const k = i / steps;
    const half = w * 0.5 * (1 - k * k * 0.82);
    g.lineTo(x - half + (rnd() - 0.5) * w * 0.16, y0 + dir * len * (k - 0.06));
    g.lineTo(x - half + (rnd() - 0.2) * w * 0.12, y0 + dir * len * k);
  }
  for (let i = steps; i >= 1; i--) {
    const k = i / steps;
    const half = w * 0.5 * (1 - k * k * 0.82);
    g.lineTo(x + half - (rnd() - 0.2) * w * 0.12, y0 + dir * len * k);
    g.lineTo(x + half + (rnd() - 0.5) * w * 0.16, y0 + dir * len * (k - 0.06));
  }
  g.lineTo(x + w * 0.5, y0);
  g.closePath();
  g.fill();
}

/** A girder of the station that fell with Nova. */
function girder(g: Ctx, x: number, y: number, len: number, thick: number, angle: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.lineWidth = thick * 0.16;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(len, 0);
  g.moveTo(0, thick);
  g.lineTo(len * 0.94, thick);
  for (let i = 0; i * thick < len - thick; i++) {
    g.moveTo(i * thick, i % 2 ? 0 : thick);
    g.lineTo((i + 1) * thick, i % 2 ? thick : 0);
  }
  g.stroke();
  g.restore();
}

function paintFall(): Scenery {
  return {
    sky: sky((g) => {
      g.fillStyle = ramp(g, 0, H, [[0, '#86b2dc'], [0.3, '#5684b8'], [0.68, '#355b8a'], [1, '#213c60']]);
      g.fillRect(0, 0, W, H);
      glow(g, W * 0.52, -40, 900, 620, '#d6efff', 0.6);
      glow(g, W * 0.2, H * 0.9, 900, 420, '#4a86bd', 0.4);
    }),
    layers: [
      layer(0.08, 0.25, 71, (g, rnd) => {
        g.fillStyle = '#5380b0';
        for (let i = 0; i < 7; i++) crag(g, rnd, i * 293 + rnd() * 120, 240 + rnd() * 160, 380 + rnd() * 460, i % 2 === 0);
        g.fillStyle = ramp(g, H * 0.5, H, [[0, '#3f6b9a00'], [1, '#3f6b9a']]);
        g.fillRect(0, H * 0.5, W, H * 0.5);
      }),
      layer(0.2, 0.5, 72, (g, rnd) => {
        // What is left of the ring Nova was in: a great broken arc across the chasm.
        g.strokeStyle = '#3d6592';
        g.lineWidth = 46;
        g.beginPath();
        g.arc(1240, 980, 720, Math.PI * 1.08, Math.PI * 1.52);
        g.stroke();
        g.lineWidth = 12;
        g.beginPath();
        g.arc(1240, 980, 640, Math.PI * 1.1, Math.PI * 1.46);
        g.stroke();
        for (let a = 1.1; a < 1.5; a += 0.045) {
          const [c, s] = [Math.cos(Math.PI * a), Math.sin(Math.PI * a)];
          g.beginPath();
          g.moveTo(1240 + c * 640, 980 + s * 640);
          g.lineTo(1240 + c * 720, 980 + s * 720);
          g.stroke();
        }
        g.fillStyle = '#3a618c';
        for (let i = 0; i < 6; i++) crag(g, rnd, i * 341 + rnd() * 140, 170 + rnd() * 130, 260 + rnd() * 420, i % 3 !== 1);
      }),
      layer(0.38, 0.75, 73, (g, rnd) => {
        g.strokeStyle = '#2c4f76';
        girder(g, 120, 330, 620, 54, 0.2);
        girder(g, 1150, 160, 520, 44, -0.34);
        g.lineWidth = 5;
        for (let i = 0; i < 9; i++) {
          const x = rnd() * W;
          const l = 200 + rnd() * 420;
          g.beginPath();
          g.moveTo(x, -10);
          g.quadraticCurveTo(x + 18 * (rnd() - 0.5), l * 0.6, x + 30 * (rnd() - 0.5), l);
          g.stroke();
        }
        g.fillStyle = '#2b4c72';
        for (let i = 0; i < 5; i++) crag(g, rnd, i * 420 + rnd() * 160, 210 + rnd() * 120, 170 + rnd() * 260, i % 2 === 1);
      }),
    ],
  };
}

// ---------------------------------------------------------------------------
// Zone 1: the hall
// ---------------------------------------------------------------------------

function archPath(g: Ctx, x: number, y: number, w: number, h: number): void {
  g.beginPath();
  g.moveTo(x, y + h);
  g.lineTo(x, y + w * 0.5);
  g.arc(x + w * 0.5, y + w * 0.5, w * 0.5, Math.PI, 0);
  g.lineTo(x + w, y + h);
  g.closePath();
}

/** A tank with a unit like Nova asleep in it. */
function tank(g: Ctx, x: number, y: number, s: number, broken: boolean): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = '#4a3a86';
  g.fillRect(-46, -6, 92, 26);
  g.fillRect(-40, -196, 80, 22);
  g.fillRect(-8, -400, 16, 210);
  if (!broken) {
    g.fillStyle = ramp(g, -176, -6, [[0, '#8fa8ea'], [0.5, '#7fb6e6'], [1, '#6f86d8']]);
    g.globalAlpha = 0.5;
    g.fillRect(-34, -176, 68, 170);
    g.globalAlpha = 0.95;
    g.fillStyle = '#4a4590';
    g.beginPath();
    g.roundRect(-14, -138, 28, 24, 9);
    g.roundRect(-11, -112, 22, 32, 7);
    g.rect(-9, -80, 6, 20);
    g.rect(3, -80, 6, 20);
    g.fill();
    g.fillStyle = '#e6f0ff';
    g.globalAlpha = 0.28;
    g.fillRect(-28, -170, 7, 156);
    g.globalAlpha = 1;
  } else {
    g.strokeStyle = '#8f9be6';
    g.globalAlpha = 0.6;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-34, -6);
    g.lineTo(-34, -60);
    g.lineTo(-22, -40);
    g.moveTo(34, -6);
    g.lineTo(34, -92);
    g.lineTo(24, -70);
    g.stroke();
    g.globalAlpha = 1;
  }
  g.restore();
}

function paintLab(): Scenery {
  return {
    sky: sky((g) => {
      g.fillStyle = ramp(g, 0, H, [[0, '#4b3a8c'], [0.45, '#7d62c4'], [0.75, '#6a4fae'], [1, '#3c2c72']]);
      g.fillRect(0, 0, W, H);
      glow(g, W * 0.5, H * 0.46, 1100, 480, '#c5aefa', 0.4);
    }),
    layers: [
      layer(0.1, 0.5, 81, (g) => {
        // The wall of the hall, with tall windows on the night outside.
        g.fillStyle = '#6b52b0';
        g.fillRect(0, 0, W, H);
        g.fillStyle = '#7a60c2';
        g.fillRect(0, 150, W, 26);
        g.fillRect(0, 1010, W, 40);
        for (let i = 0; i < 4; i++) {
          const x = i * 512 + 96;
          archPath(g, x, 230, 320, 700);
          g.fillStyle = ramp(g, 230, 930, [[0, '#b9a7f4'], [0.5, '#a796ee'], [1, '#d3b8f2']]);
          g.fill();
          g.save();
          g.clip();
          glow(g, x + 200, 480, 260, 260, '#f3e9ff', 0.55);
          if (i === 1) {
            g.fillStyle = '#e9dcff';
            g.beginPath();
            g.arc(x + 210, 440, 74, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#b9a7f4';
            g.beginPath();
            g.arc(x + 240, 424, 66, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = '#8f7bd6';
          for (let k = 0; k < 5; k++) g.fillRect(x + k * 68 - 6 + ((i * 37) % 24), 700 + ((k * 53 + i * 31) % 120), 46, 300);
          g.restore();
          g.strokeStyle = '#5b449c';
          g.lineWidth = 16;
          archPath(g, x, 230, 320, 700);
          g.stroke();
          g.lineWidth = 8;
          g.beginPath();
          g.moveTo(x + 160, 230);
          g.lineTo(x + 160, 930);
          for (const y of [430, 600, 770]) {
            g.moveTo(x, y);
            g.lineTo(x + 320, y);
          }
          g.stroke();
          g.fillStyle = '#5b449c';
          g.fillRect(x - 76, 0, 40, H);
        }
      }),
      layer(0.24, 0.6, 82, (g) => {
        // A gallery, and the tanks on it.
        g.fillStyle = '#4e3d8e';
        g.fillRect(0, 900, W, 22);
        g.fillRect(0, 922, W, 6);
        for (let x = 0; x < W; x += 256) {
          g.fillRect(x + 118, 922, 20, H);
          g.beginPath();
          g.moveTo(x + 60, 922);
          g.lineTo(x + 128, 1010);
          g.lineTo(x + 196, 922);
          g.lineTo(x + 176, 922);
          g.lineTo(x + 128, 984);
          g.lineTo(x + 80, 922);
          g.fill();
        }
        for (const [i, x] of [150, 330, 510, 1100, 1280, 1700].entries()) tank(g, x, 892, 1.15, i === 3);
        // The gyroscope the gravity tests are named after.
        g.strokeStyle = '#4e3d8e';
        g.lineWidth = 18;
        g.beginPath();
        g.arc(820, 360, 150, 0, Math.PI * 2);
        g.stroke();
        g.lineWidth = 12;
        g.beginPath();
        g.ellipse(820, 360, 150, 52, 0.5, 0, Math.PI * 2);
        g.ellipse(820, 360, 104, 34, -0.9, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = '#4e3d8e';
        g.beginPath();
        g.arc(820, 360, 24, 0, Math.PI * 2);
        g.fill();
        g.fillRect(812, 0, 16, 210);
      }),
      layer(0.42, 0.75, 83, (g) => {
        g.fillStyle = '#3f3078';
        for (const x of [60, 980]) {
          g.fillRect(x, 0, 74, H);
          g.fillRect(x - 14, 330, 102, 26);
          g.fillRect(x - 14, 860, 102, 26);
        }
        g.strokeStyle = '#3f3078';
        g.lineWidth = 9;
        for (const [x, d] of [[300, 260], [640, 190], [1250, 320], [1480, 220], [1800, 280]] as const) {
          g.beginPath();
          g.moveTo(x, -10);
          g.lineTo(x, d);
          g.stroke();
          g.beginPath();
          g.moveTo(x - 40, d + 26);
          g.lineTo(x - 18, d - 4);
          g.lineTo(x + 18, d - 4);
          g.lineTo(x + 40, d + 26);
          g.closePath();
          g.fill();
          g.save();
          g.fillStyle = '#ffe6bd';
          g.globalAlpha = 0.9;
          g.fillRect(x - 30, d + 25, 60, 5);
          g.restore();
        }
      }),
    ],
  };
}

// ---------------------------------------------------------------------------
// Zone 3: the forge
// ---------------------------------------------------------------------------

function gearPath(g: Ctx, r: number, teeth: number): void {
  g.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const q = (Math.PI * 2) / teeth;
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    g.lineTo(Math.cos(a + q * 0.16) * r * 1.13, Math.sin(a + q * 0.16) * r * 1.13);
    g.lineTo(Math.cos(a + q * 0.42) * r * 1.13, Math.sin(a + q * 0.42) * r * 1.13);
    g.lineTo(Math.cos(a + q * 0.58) * r, Math.sin(a + q * 0.58) * r);
  }
  g.closePath();
  g.moveTo(r * 0.72, 0);
  g.arc(0, 0, r * 0.72, 0, Math.PI * 2, true);
}

const gears = new Map<string, HTMLCanvasElement>();
function gearSprite(col: string): HTMLCanvasElement {
  let img = gears.get(col);
  if (img) return img;
  const [c, g] = canvas(256, 256);
  g.translate(128, 128);
  g.fillStyle = col;
  gearPath(g, 108, 16);
  g.fill('evenodd');
  g.beginPath();
  g.arc(0, 0, 24, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 15;
  g.strokeStyle = col;
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.moveTo(0, 0);
    g.lineTo(Math.cos(a) * 84, Math.sin(a) * 84);
  }
  g.stroke();
  gears.set(col, (img = c));
  return img;
}

function chain(g: Ctx, x: number, y0: number, y1: number, s: number): void {
  g.lineWidth = s * 0.34;
  for (let y = y0, i = 0; y < y1; y += s * 1.35, i++) {
    g.beginPath();
    g.ellipse(x, y, i % 2 ? s * 0.2 : s * 0.5, s * 0.82, 0, 0, Math.PI * 2);
    g.stroke();
  }
}

function paintForge(): Scenery {
  return {
    sky: sky((g) => {
      g.fillStyle = ramp(g, 0, H, [[0, '#3d2a34'], [0.4, '#6d463f'], [0.74, '#a86a45'], [1, '#d79250']]);
      g.fillRect(0, 0, W, H);
      glow(g, W * 0.5, H * 1.02, 1200, 520, '#ffd58a', 0.6);
    }),
    layers: [
      layer(0.08, 0.3, 91, (g, rnd) => {
        // Blast furnaces and their chimneys, in the smoke.
        g.fillStyle = '#80533f';
        for (let i = 0; i < 6; i++) {
          const x = i * 341 + rnd() * 90;
          const top = 380 + rnd() * 260;
          const w = 130 + rnd() * 70;
          g.beginPath();
          g.moveTo(x - w * 0.36, top);
          g.lineTo(x + w * 0.36, top);
          g.lineTo(x + w * 0.42, top + 210);
          g.lineTo(x + w * 0.74, top + 380);
          g.lineTo(x + w * 0.74, H);
          g.lineTo(x - w * 0.74, H);
          g.lineTo(x - w * 0.74, top + 380);
          g.lineTo(x - w * 0.42, top + 210);
          g.fill();
          g.fillRect(x - w * 0.5, top - 22, w, 26);
          g.fillRect(x + w * 1.0, top - 190, 36, H);
        }
      }),
      layer(0.2, 0.5, 92, (g) => {
        // The core: a coil the size of a cathedral, and what goes round it.
        g.strokeStyle = '#67423a';
        g.lineWidth = 44;
        g.beginPath();
        g.arc(1040, 560, 330, 0, Math.PI * 2);
        g.stroke();
        g.lineWidth = 14;
        g.beginPath();
        g.arc(1040, 560, 268, 0, Math.PI * 2);
        g.stroke();
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          g.save();
          g.translate(1040 + Math.cos(a) * 330, 560 + Math.sin(a) * 330);
          g.rotate(a);
          g.fillStyle = '#5a3833';
          g.fillRect(-44, -34, 88, 68);
          g.fillStyle = '#f3b56a';
          g.globalAlpha = 0.6;
          g.fillRect(-30, -4, 60, 8);
          g.restore();
        }
        g.fillStyle = '#67423a';
        g.fillRect(1016, 890, 48, H);
        g.fillRect(0, 1010, W, 30);
        for (let x = 0; x < W; x += 128) g.fillRect(x + 54, 1040, 16, H);
        for (const x of [180, 420, 1640, 1880]) {
          g.fillRect(x, 300, 70, 740);
          g.fillRect(x - 16, 300, 102, 26);
          g.fillRect(x - 16, 620, 102, 26);
        }
      }),
      layer(0.4, 0.75, 93, (g) => {
        g.strokeStyle = '#4c302f';
        g.fillStyle = '#4c302f';
        chain(g, 210, -20, 420, 30);
        chain(g, 760, -20, 250, 30);
        chain(g, 1320, -20, 520, 30);
        chain(g, 1790, -20, 330, 30);
        // A ladle at the end of one chain.
        g.beginPath();
        g.moveTo(1240, 520);
        g.lineTo(1400, 520);
        g.lineTo(1376, 650);
        g.lineTo(1264, 650);
        g.fill();
        g.fillRect(1226, 508, 188, 20);
        g.fillRect(0, 60, W, 26);
        g.fillRect(0, 108, W, 12);
        for (let x = 0; x < W; x += 128) g.fillRect(x, 80, 12, 34);
      }),
    ],
  };
}

// ---------------------------------------------------------------------------
// Zone 4: outside
// ---------------------------------------------------------------------------

function paintOrbit(): Scenery {
  return {
    sky: sky((g) => {
      g.fillStyle = ramp(g, 0, H, [[0, '#26387a'], [0.4, '#3d64a8'], [0.72, '#54a0c2'], [1, '#8fe0d2']]);
      g.fillRect(0, 0, W, H);
      glow(g, W * 0.24, H * 0.24, 620, 320, '#7a78d8', 0.42);
      glow(g, W * 0.8, H * 0.36, 520, 260, '#4aa6c4', 0.36);
    }),
    layers: [
      layer(0.03, 1, 101, (g, rnd) => {
        g.fillStyle = '#eef6ff';
        for (let i = 0; i < 260; i++) {
          const y = rnd() * H * 0.86;
          g.globalAlpha = (0.25 + rnd() * 0.65) * (1 - y / H);
          const r = 0.8 + rnd() * rnd() * 2.6;
          g.beginPath();
          g.arc(rnd() * W, y, r, 0, Math.PI * 2);
          g.fill();
        }
        g.globalAlpha = 1;
      }),
      layer(0.06, 0.5, 102, (g, rnd) => {
        // The planet: its lit edge fills the bottom of the picture. Its sides meet the layer's edges flat.
        const top = (x: number) => 930 - Math.cos(((x - W / 2) / W) * Math.PI * 2) * 90;
        const limb = (lift: number) => {
          g.beginPath();
          g.moveTo(0, H + 10);
          for (let x = 0; x <= W; x += 32) g.lineTo(x, top(x) - lift);
          g.lineTo(W, H + 10);
          g.closePath();
        };
        for (const [lift, a] of [[80, 0.08], [48, 0.12], [22, 0.2], [8, 0.4]] as const) {
          limb(lift);
          g.fillStyle = '#b8fff0';
          g.globalAlpha = a;
          g.fill();
        }
        g.globalAlpha = 1;
        limb(0);
        g.fillStyle = ramp(g, 830, H, [[0, '#7fd6cf'], [0.16, '#4f9fb0'], [0.6, '#33708f'], [1, '#2a5678']]);
        g.fill();
        g.save();
        g.clip();
        g.fillStyle = '#cfeee9';
        for (let i = 0; i < 26; i++) {
          g.globalAlpha = 0.1 + rnd() * 0.16;
          g.beginPath();
          g.ellipse(rnd() * W, 900 + rnd() * 340, 90 + rnd() * 220, 6 + rnd() * 14, -0.05, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
      }),
      layer(0.2, 0.6, 103, (g) => {
        // Another arm of the station.
        g.fillStyle = '#3f6da2';
        g.strokeStyle = '#3f6da2';
        g.fillRect(0, 430, W, 14);
        g.fillRect(0, 486, W, 14);
        g.lineWidth = 6;
        g.beginPath();
        for (let x = 0; x < W; x += 64) {
          g.moveTo(x, x % 128 ? 440 : 490);
          g.lineTo(x + 64, x % 128 ? 490 : 440);
        }
        g.stroke();
        for (const [x, w, h] of [[260, 230, 120], [980, 300, 150], [1560, 190, 110]] as const) {
          g.beginPath();
          g.roundRect(x, 465 - h / 2, w, h, 26);
          g.fill();
          g.fillStyle = '#d9fff2';
          g.globalAlpha = 0.75;
          for (let k = 0; k < w / 34 - 1; k++) if ((k * 7 + x) % 5 > 1) g.fillRect(x + 22 + k * 34, 452, 16, 11);
          g.globalAlpha = 1;
          g.fillStyle = '#3f6da2';
        }
        for (const x of [640, 1360, 1880]) {
          g.fillRect(x - 5, 250, 10, 430);
          for (const y of [250, 540]) {
            for (let k = 0; k < 3; k++) {
              g.fillRect(x - 118, y + k * 46, 104, 40);
              g.fillRect(x + 14, y + k * 46, 104, 40);
            }
          }
        }
      }),
      layer(0.4, 0.75, 104, (g, rnd) => {
        g.strokeStyle = '#32588a';
        g.fillStyle = '#32588a';
        girder(g, -60, 120, 760, 60, 0.05);
        girder(g, 1180, 1010, 640, 52, -0.09);
        for (let i = 0; i < 14; i++) {
          const s = 10 + rnd() * 26;
          g.save();
          g.translate(rnd() * W, 240 + rnd() * 700);
          g.rotate(rnd() * 3);
          g.beginPath();
          g.moveTo(-s, -s * 0.4);
          g.lineTo(s * 0.3, -s * 0.8);
          g.lineTo(s, s * 0.2);
          g.lineTo(-s * 0.2, s * 0.7);
          g.fill();
          g.restore();
        }
      }),
    ],
  };
}

// ---------------------------------------------------------------------------

const built = new Map<ZoneId, Scenery>();

export function sceneryOf(zone: ZoneId): Scenery | null {
  if (!SCENERY_ZONES.has(zone)) return null;
  let s = built.get(zone);
  if (!s) built.set(zone, (s = zone === 0 ? paintFall() : zone === 1 ? paintLab() : zone === 3 ? paintForge() : paintOrbit()));
  return s;
}

const wrap = (v: number, n: number) => ((v % n) + n) % n;

/** Slides back and forth over [0, room]: a layer never runs out, however far the rooms climb. */
function slide(v: number, room: number): number {
  if (room <= 0) return 0;
  const k = wrap(v, room * 2);
  return k < room ? k : room * 2 - k;
}

/** Paints the scenery of a zone. Returns false for zones that have none (the caller draws the old backdrop). */
export function drawScenery(ctx: Ctx, zone: ZoneId, camX: number, camY: number, viewW: number, viewH: number, time: number, skyOnly = false): boolean {
  const s = sceneryOf(zone);
  if (!s) return false;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(s.sky, 0, 0, viewW, viewH);
  if (skyOnly) {
    ctx.restore();
    return true;
  }
  const scale = Math.max(1, (viewH * 1.12) / H);
  const w = W * scale;
  const h = H * scale;
  for (const [i, l] of s.layers.entries()) {
    const ox = -wrap(camX * l.speed, w);
    const oy = -slide(camY * l.speed * 0.5 + (h - viewH) * 0.5, h - viewH);
    for (let x = ox; x < viewW; x += w) ctx.drawImage(l.img, x, oy, w, h);
    if (zone === 3 && i === 1) drawGears(ctx, camX, oy, viewW, scale, time);
    if (zone === 0 && i === 1) drawShafts(ctx, camX, viewW, viewH, time);
  }
  if (zone === 3) drawEmbers(ctx, camX, camY, viewW, viewH, time);
  ctx.restore();
  return true;
}

function drawGears(ctx: Ctx, camX: number, oy: number, viewW: number, scale: number, time: number): void {
  const img = gearSprite('#583731');
  const span = 1500 * scale;
  for (const [x, y, r, dir] of [[120, 250, 150, 1], [356, 400, 112, -1], [1010, 800, 190, 1]] as const) {
    const sx = wrap(x * scale - camX * 0.28, span) - 300 * scale;
    if (sx > viewW + 300) continue;
    ctx.save();
    ctx.translate(sx, oy + y * scale);
    ctx.rotate((time * 0.12 * dir * 150) / r + (dir < 0 ? 0.2 : 0));
    ctx.drawImage(img, -r * scale, -r * scale, r * 2 * scale, r * 2 * scale);
    ctx.restore();
  }
}

/** Daylight falling into the chasm. */
function drawShafts(ctx: Ctx, camX: number, viewW: number, viewH: number, time: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const span = viewW + 900;
  for (let i = 0; i < 4; i++) {
    const x = wrap(i * 610 - camX * 0.16, span) - 450;
    const w = 90 + (i % 3) * 70;
    const lean = 260 + i * 30;
    const g = ctx.createLinearGradient(0, 0, 0, viewH * 0.95);
    g.addColorStop(0, '#cfe9ff');
    g.addColorStop(1, '#cfe9ff00');
    ctx.fillStyle = g;
    ctx.globalAlpha = 0.13 + 0.035 * Math.sin(time * 0.5 + i * 1.7);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + w, 0);
    ctx.lineTo(x + w * 1.9 - lean, viewH);
    ctx.lineTo(x - lean, viewH);
    ctx.fill();
  }
  ctx.restore();
}

/** Sparks going up from the furnaces. */
function drawEmbers(ctx: Ctx, camX: number, camY: number, viewW: number, viewH: number, time: number): void {
  ctx.fillStyle = '#ffdc9a';
  for (let i = 0; i < 34; i++) {
    const x = wrap(i * 173 + Math.sin(time * 0.8 + i) * 26 - camX * 0.5, viewW + 40) - 20;
    const y = wrap(i * 97 - time * (26 + (i % 5) * 9) - camY * 0.5, viewH + 40) - 20;
    ctx.globalAlpha = 0.5 * (y / viewH) * (0.6 + 0.4 * Math.sin(time * 3 + i));
    if (ctx.globalAlpha <= 0.02) continue;
    const r = 1.3 + (i % 3) * 0.7;
    ctx.fillRect(x, y, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;
}
