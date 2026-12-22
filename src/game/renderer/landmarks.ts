// One thing to remember in some rooms of the first four chapters: the pod Nova woke up in, the giant that
// did not make it, the eye that watches the last test of the lab...
//
// They stand behind the room, in the colours of the scenery: never as dark, as sharp or as bright as what
// Nova can touch. Nothing here plays any part in the game.

import type { GameSimulation } from '../simulation';
import { TILE_SIZE as T, type ZoneId } from '../types';

type Ctx = CanvasRenderingContext2D;
interface Tone {
  /** The mass of the thing, its shadows, its edge, and its lamps. */
  body: string;
  dark: string;
  edge: string;
  lamp: string;
}
interface Eye {
  time: number;
  /** Nova, seen from the landmark (pixels). */
  dx: number;
  dy: number;
}
type Paint = (g: Ctx, tone: Tone, eye: Eye) => void;

const TONES: Partial<Record<ZoneId, Tone>> = {
  0: { body: '#34597f', dark: '#26456a', edge: '#6d9ccb', lamp: '#d4f0ff' },
  1: { body: '#4a3a88', dark: '#382a6c', edge: '#8a74cf', lamp: '#ffe0b0' },
  3: { body: '#5a3a35', dark: '#432a29', edge: '#a06d52', lamp: '#ffc27a' },
  4: { body: '#3b659a', dark: '#2c4f7f', edge: '#7fa9d8', lamp: '#b6f7e4' },
};

const TAU = Math.PI * 2;
const disc = (g: Ctx, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
};
const box = (g: Ctx, x: number, y: number, w: number, h: number, r = 0) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
function halo(g: Ctx, x: number, y: number, r: number, col: string, a: number): void {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, col);
  gr.addColorStop(1, `${col}00`);
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = a;
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.restore();
}

/** The rescue pod, split open. Origin: on the floor. */
const pod: Paint = (g, k, { time }) => {
  halo(g, 10, -90, 190, k.lamp, 0.22 + 0.05 * Math.sin(time * 1.3));
  g.save();
  g.rotate(-0.16);
  g.fillStyle = k.body;
  box(g, -120, -172, 250, 178, 82);
  g.fill();
  g.strokeStyle = k.edge;
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = k.lamp;
  g.globalAlpha = 0.34;
  box(g, -56, -140, 116, 120, 44);
  g.fill();
  g.globalAlpha = 1;
  g.fillStyle = k.dark;
  box(g, -30, -84, 64, 62, 14);
  g.fill();
  g.fillRect(-124, -96, 26, 40);
  g.restore();
  // Its hatch, thrown aside.
  g.save();
  g.translate(176, -14);
  g.rotate(0.5);
  g.fillStyle = k.body;
  box(g, -46, -14, 92, 24, 12);
  g.fill();
  g.strokeStyle = k.edge;
  g.lineWidth = 3;
  g.stroke();
  g.restore();
};

/** A lift cage, still on its cable. Origin: the ceiling. */
const cage: Paint = (g, k, { time }) => {
  g.rotate(Math.sin(time * 0.6) * 0.03);
  g.fillStyle = k.body;
  g.strokeStyle = k.edge;
  g.fillRect(-4, 0, 8, 92);
  g.beginPath();
  g.moveTo(-52, 118);
  g.lineTo(0, 88);
  g.lineTo(52, 118);
  g.lineWidth = 6;
  g.strokeStyle = k.body;
  g.stroke();
  g.fillRect(-62, 116, 124, 14);
  g.fillRect(-62, 236, 124, 14);
  for (const x of [-58, -30, -3, 25, 52]) g.fillRect(x, 126, 6, 112);
  g.fillStyle = k.lamp;
  g.globalAlpha = 0.7 + 0.3 * Math.sin(time * 5.1) * Math.sin(time * 1.7);
  g.fillRect(-10, 130, 20, 6);
};

/** A cluster of crystals taller than Nova. Origin: the floor. */
const crystals: Paint = (g, k, { time }) => {
  halo(g, 0, -150, 260, k.edge, 0.22);
  for (const [x, h, w, a, shine] of [[-96, 170, 46, -0.42, 0.2], [82, 210, 54, 0.32, 0.26], [-30, 330, 74, -0.1, 0.34], [38, 250, 58, 0.12, 0.3]] as const) {
    g.save();
    g.translate(x, 6);
    g.rotate(a);
    g.beginPath();
    g.moveTo(-w / 2, 0);
    g.lineTo(-w / 2, -h * 0.76);
    g.lineTo(-w * 0.06, -h);
    g.lineTo(w / 2, -h * 0.82);
    g.lineTo(w / 2, 0);
    g.closePath();
    g.fillStyle = k.body;
    g.fill();
    g.globalAlpha = shine + 0.06 * Math.sin(time * 0.9 + x);
    g.fillStyle = k.lamp;
    g.beginPath();
    g.moveTo(-w / 2, 0);
    g.lineTo(-w / 2, -h * 0.76);
    g.lineTo(-w * 0.06, -h);
    g.lineTo(-w * 0.02, 0);
    g.fill();
    g.restore();
  }
};

/** The head and hand of a unit ten times Nova's size, caught in the rock. Origin: the floor. */
const giant: Paint = (g, k, { time }) => {
  g.save();
  g.translate(-70, 10);
  g.rotate(0.14);
  g.fillStyle = k.body;
  box(g, -170, -260, 340, 280, 96);
  g.fill();
  g.strokeStyle = k.edge;
  g.lineWidth = 5;
  g.stroke();
  g.fillRect(-206, -170, 40, 96);
  g.fillStyle = k.dark;
  box(g, -112, -206, 250, 138, 62);
  g.fill();
  // One eye still has a little current in it.
  const on = Math.max(0, Math.sin(time * 0.7)) * (Math.sin(time * 9) > -0.7 ? 1 : 0.4);
  g.fillStyle = k.lamp;
  g.globalAlpha = 0.16 + 0.5 * on;
  box(g, 40, -160, 40, 50, 14);
  g.fill();
  g.globalAlpha = 0.12;
  box(g, -44, -160, 40, 50, 14);
  g.fill();
  g.restore();
  g.fillStyle = k.body;
  g.strokeStyle = k.edge;
  g.lineWidth = 4;
  box(g, 172, -46, 160, 70, 22);
  g.fill();
  g.stroke();
  for (const [x, h, a] of [[196, 128, -0.24], [232, 156, -0.08], [270, 146, 0.08], [306, 112, 0.26]] as const) {
    g.save();
    g.translate(x, 8);
    g.rotate(a);
    box(g, -15, -h, 30, h * 0.52, 13);
    g.fill();
    g.stroke();
    box(g, -13, -h * 0.5, 26, h * 0.5, 8);
    g.fill();
    g.stroke();
    g.restore();
  }
};

/** A pendulum as tall as the hall. Origin: the ceiling. */
const pendulum: Paint = (g, k, { time }) => {
  g.fillStyle = k.body;
  box(g, -46, -10, 92, 54, 10);
  g.fill();
  g.rotate(Math.sin(time * 1.4) * 0.42);
  g.fillRect(-5, 20, 10, 380);
  disc(g, 0, 430, 62);
  g.fill();
  g.strokeStyle = k.edge;
  g.lineWidth = 5;
  g.stroke();
  disc(g, 0, 430, 34);
  g.fillStyle = k.dark;
  g.fill();
  disc(g, 0, 430, 13);
  g.fillStyle = k.lamp;
  g.globalAlpha = 0.8;
  g.fill();
};

/** A clock with no numbers and one hand too many. Origin: its centre. */
const clock: Paint = (g, k, { time }) => {
  halo(g, 0, 0, 240, k.lamp, 0.14);
  disc(g, 0, 0, 150);
  g.fillStyle = k.body;
  g.fill();
  g.strokeStyle = k.edge;
  g.lineWidth = 8;
  g.stroke();
  disc(g, 0, 0, 124);
  g.fillStyle = k.dark;
  g.fill();
  g.fillStyle = k.edge;
  for (let i = 0; i < 12; i++) {
    g.save();
    g.rotate((i / 12) * TAU);
    g.fillRect(-3, -116, 6, i % 3 ? 12 : 24);
    g.restore();
  }
  for (const [len, w, speed] of [[62, 11, 0.02], [96, 7, 0.24], [104, 3, 1]] as const) {
    g.save();
    g.rotate(speed === 1 ? (Math.floor(time) / 60) * TAU : time * speed);
    g.fillStyle = speed === 1 ? k.lamp : k.edge;
    g.fillRect(-w / 2, -len, w, len + 14);
    g.restore();
  }
};

/** A tank whose unit is awake: it turns its head to Nova. Origin: the floor. */
const sleeper: Paint = (g, k, { time, dx, dy }) => {
  const near = Math.max(0, 1 - Math.hypot(dx, dy) / 700);
  halo(g, 0, -150, 210, '#9fc4ff', 0.18 + near * 0.16);
  g.fillStyle = k.body;
  g.fillRect(-84, -26, 168, 26);
  g.fillRect(-74, -318, 148, 30);
  g.fillRect(-12, -520, 24, 210);
  g.fillStyle = '#a9c4ff';
  g.globalAlpha = 0.3;
  g.fillRect(-62, -290, 124, 266);
  g.globalAlpha = 1;
  const y = Math.sin(time * 0.8) * 7;
  const look = Math.max(-1, Math.min(1, dx / 300)) * 9;
  g.fillStyle = k.dark;
  box(g, -20, -168 + y, 40, 56, 12);
  g.fill();
  box(g, -27, -222 + y, 54, 46, 17);
  g.fill();
  g.fillRect(-15, -112 + y, 11, 34);
  g.fillRect(4, -112 + y, 11, 34);
  g.fillStyle = k.lamp;
  g.globalAlpha = 0.2 + near * 0.8;
  if (Math.sin(time * 0.9) > -0.96) for (const x of [-9, 9]) g.fillRect(x - 4 + look, -205 + y, 8, 11);
  g.globalAlpha = 0.4;
  g.fillStyle = '#e8f1ff';
  for (let i = 0; i < 5; i++) {
    const up = (time * (18 + i * 5) + i * 60) % 250;
    disc(g, -40 + ((i * 37) % 80), -30 - up, 2 + (i % 3));
    g.fill();
  }
};

/** The eye of the machine: it never stops looking at Nova. Origin: its centre. */
const eye: Paint = (g, k, { time, dx, dy }) => {
  const d = Math.hypot(dx, dy) || 1;
  const reach = Math.min(34, d / 9);
  halo(g, 0, 0, 300, k.lamp, 0.16);
  g.fillStyle = k.body;
  for (let i = 0; i < 8; i++) {
    g.save();
    g.rotate((i / 8) * TAU + time * 0.05);
    g.fillRect(-15, -190, 30, 60);
    g.restore();
  }
  disc(g, 0, 0, 148);
  g.fill();
  g.strokeStyle = k.edge;
  g.lineWidth = 7;
  g.stroke();
  disc(g, 0, 0, 108);
  g.fillStyle = k.dark;
  g.fill();
  const [x, y] = [(dx / d) * reach, (dy / d) * reach];
  disc(g, x, y, 60);
  g.fillStyle = k.edge;
  g.fill();
  disc(g, x * 1.2, y * 1.2, 26 + Math.sin(time * 1.1) * 3);
  g.fillStyle = k.lamp;
  g.globalAlpha = 0.95;
  g.fill();
};

/** Pinball targets, for the room of the ricochets. Origin: its centre. */
const target: Paint = (g, k, { time }) => {
  for (const [i, r] of [150, 108, 66, 26].entries()) {
    disc(g, 0, 0, r);
    g.fillStyle = i % 2 ? k.edge : k.body;
    g.globalAlpha = i === 3 ? 0.7 + 0.3 * Math.sin(time * 3) : 0.75;
    if (i === 3) g.fillStyle = k.lamp;
    g.fill();
  }
};

/** A magnet strong enough to turn gravity over. Origin: its top. */
const magnet: Paint = (g, k, { time }) => {
  g.fillStyle = k.body;
  g.fillRect(-10, -60, 20, 90);
  g.beginPath();
  g.arc(0, 170, 150, Math.PI, 0);
  g.lineTo(150, 330);
  g.lineTo(82, 330);
  g.lineTo(82, 170);
  g.arc(0, 170, 82, 0, Math.PI, true);
  g.lineTo(-82, 330);
  g.lineTo(-150, 330);
  g.closePath();
  g.fill();
  g.strokeStyle = k.edge;
  g.lineWidth = 5;
  g.stroke();
  g.fillStyle = k.lamp;
  g.globalAlpha = 0.6;
  g.fillRect(-150, 296, 68, 34);
  g.fillRect(82, 296, 68, 34);
  g.strokeStyle = k.lamp;
  g.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const s = (time * 0.35 + i / 4) % 1;
    g.globalAlpha = 0.45 * (1 - s) * Math.min(1, s * 5);
    g.beginPath();
    g.ellipse(0, 336, 116, 26 + s * 130, 0, 0, Math.PI);
    g.stroke();
  }
};

/** An open furnace, its fire breathing. Origin: the floor. */
const furnace: Paint = (g, k, { time }) => {
  const breath = 0.5 + 0.5 * Math.sin(time * 1.1);
  halo(g, 0, -120, 380, '#ff9d4a', 0.3 + breath * 0.12);
  g.fillStyle = k.body;
  g.beginPath();
  g.moveTo(-190, 0);
  g.lineTo(-190, -190);
  g.quadraticCurveTo(0, -400, 190, -190);
  g.lineTo(190, 0);
  g.fill();
  g.strokeStyle = k.edge;
  g.lineWidth = 6;
  g.stroke();
  g.fillRect(-52, -520, 104, 230);
  const mouth = () => {
    g.beginPath();
    g.moveTo(-112, 0);
    g.lineTo(-112, -100);
    g.quadraticCurveTo(0, -226, 112, -100);
    g.lineTo(112, 0);
    g.closePath();
  };
  mouth();
  const fire = g.createLinearGradient(0, -190, 0, 0);
  fire.addColorStop(0, '#a8492c');
  fire.addColorStop(0.6, '#f08a3c');
  fire.addColorStop(1, '#ffd98a');
  g.fillStyle = fire;
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = '#ffe9b8';
  for (let i = 0; i < 6; i++) {
    const h = 40 + 34 * Math.abs(Math.sin(time * (1.6 + i * 0.23) + i * 2));
    g.globalAlpha = 0.3;
    g.beginPath();
    g.moveTo(-104 + i * 36, 4);
    g.quadraticCurveTo(-100 + i * 36, -h * 0.5, -84 + i * 36 + Math.sin(time * 2 + i) * 8, -h);
    g.quadraticCurveTo(-68 + i * 36, -h * 0.5, -64 + i * 36, 4);
    g.fill();
  }
  g.restore();
  g.fillStyle = k.dark;
  for (let i = 0; i < 5; i++) g.fillRect(-92 + i * 42, -34, 14, 34);
};

/** A ship nobody came back to. Origin: the floor. */
const ship: Paint = (g, k, { time }) => {
  g.fillStyle = k.body;
  g.beginPath();
  g.moveTo(-250, -56);
  g.quadraticCurveTo(-130, -178, 70, -170);
  g.quadraticCurveTo(210, -160, 268, -84);
  g.lineTo(230, -40);
  g.lineTo(-210, -36);
  g.closePath();
  g.fill();
  g.strokeStyle = k.edge;
  g.lineWidth = 5;
  g.stroke();
  g.beginPath();
  g.moveTo(-210, -110);
  g.lineTo(-262, -206);
  g.lineTo(-170, -186);
  g.lineTo(-96, -146);
  g.fill();
  g.fillRect(-150, -40, 14, 40);
  g.fillRect(138, -44, 14, 44);
  g.fillStyle = k.lamp;
  g.globalAlpha = 0.45;
  g.beginPath();
  g.moveTo(96, -152);
  g.quadraticCurveTo(178, -148, 214, -96);
  g.lineTo(112, -100);
  g.fill();
  g.globalAlpha = 0.25 + 0.6 * (Math.sin(time * 2.2) > 0.4 ? 1 : 0);
  disc(g, -216, -198, 6);
  g.fill();
};

/** A turbine behind the wall. Origin: its centre. */
const turbine: Paint = (g, k, { time }) => {
  disc(g, 0, 0, 176);
  g.fillStyle = k.dark;
  g.fill();
  g.strokeStyle = k.body;
  g.lineWidth = 26;
  g.stroke();
  g.save();
  g.rotate(time * 0.9);
  g.fillStyle = k.edge;
  g.globalAlpha = 0.75;
  for (let i = 0; i < 6; i++) {
    g.rotate(TAU / 6);
    g.beginPath();
    g.moveTo(16, -10);
    g.quadraticCurveTo(90, -58, 152, -30);
    g.quadraticCurveTo(96, -6, 16, 12);
    g.fill();
  }
  g.restore();
  disc(g, 0, 0, 30);
  g.fillStyle = k.body;
  g.fill();
};

/** The great airlock, shut. Origin: the floor. */
const airlock: Paint = (g, k, { time }) => {
  g.fillStyle = k.body;
  disc(g, 0, -170, 196);
  g.fill();
  g.strokeStyle = k.edge;
  g.lineWidth = 7;
  g.stroke();
  disc(g, 0, -170, 150);
  g.fillStyle = k.dark;
  g.fill();
  g.strokeStyle = k.edge;
  g.lineWidth = 4;
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3;
    g.moveTo(Math.cos(a) * 26, -170 + Math.sin(a) * 26);
    g.lineTo(Math.cos(a + 0.5) * 150, -170 + Math.sin(a + 0.5) * 150);
  }
  g.stroke();
  g.fillStyle = k.lamp;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    g.globalAlpha = i === Math.floor(time * 3) % 12 ? 0.95 : 0.25;
    disc(g, Math.cos(a) * 173, -170 + Math.sin(a) * 173, 7);
    g.fill();
  }
};

/** Where each one stands: room → [thing, column, row, size]. Rows count from the top of the room, floors included. */
const PLACES: Record<string, Array<[Paint, number, number, number]>> = {
  pw_c1_eveil: [[pod, 6.5, 14, 1]],
  pw_c2_puits: [[cage, 10.5, 16, 0.9]],
  pw_c4_glace: [[crystals, 13, 14, 1]],
  pw_c12_cheminee: [[turbine, 12, 18, 0.62]],
  pw_c7_cristal: [[crystals, 20.5, 6, 0.85]],
  pw_c10_examen: [[giant, 23.5, 14, 1.15]],
  pw_d1_battement: [[clock, 13, 4.6, 0.8]],
  pw_d5_horloge: [[clock, 5.6, 17, 0.62]],
  pw_d6_metronome: [[pendulum, 21, 2, 1.2]],
  pw_d11_repos: [[sleeper, 24, 6, 0.95], [sleeper, 3, 6, 0.8]],
  pw_d15_ricochets: [[target, 16, 7.5, 1.1]],
  pw_d19_repos: [[sleeper, 18.5, 6, 0.95]],
  pw_d22_final: [[eye, 20, 6, 1.15]],
  pw_e1_module: [[magnet, 11.5, 4, 1.1]],
  pw_e5_repos: [[furnace, 24, 6, 0.8]],
  pw_e7d_veille: [[furnace, 13.5, 12, 1.25]],
  pw_f3_courant: [[turbine, 11, 8.5, 1.1]],
  pw_f5_repos: [[ship, 16.5, 14, 0.95]],
  pw_f11_contrevent: [[turbine, 30, 6, 1.1]],
  pw_f7_examen: [[airlock, 38.5, 8, 0.85]],
};

export function drawLandmarks(ctx: Ctx, sim: GameSimulation, camX: number, camY: number, viewW: number, viewH: number): void {
  for (const room of sim.continuousRegions) {
    const places = PLACES[room.id];
    if (!places) continue;
    const x0 = room.localCol0 * T;
    const y0 = room.localRow0 * T;
    if (x0 > camX + viewW + 400 || x0 + room.cols * T < camX - 400 || y0 > camY + viewH || y0 + room.rows * T < camY) continue;
    const tone = TONES[room.zone];
    if (!tone) continue;
    for (const [paint, col, row, size] of places) {
      const x = x0 + col * T;
      const y = y0 + row * T;
      ctx.save();
      ctx.translate(x - camX, y - camY);
      ctx.scale(size, size);
      paint(ctx, tone, { time: sim.worldTime, dx: (sim.player.x - x) / size, dy: (sim.player.y - y) / size });
      ctx.restore();
    }
  }
}
