// The people at work in the rooms (doublure/residents.ts). They are cut out of card and moved by hand: they hop from one
// foot to the other when they walk, turn round like a page, jump when somebody rushes past, and hide their eyes when
// the understudy falls. Nothing here is read by the game.

import type { GameSimulation } from '../simulation';
import { TILE_SIZE as T } from '../types';
import type { GameStyle } from '../style';
import { RESIDENTS, type Resident } from '../doublure/residents';
import { Brush } from './brush';
import { drawFolk, type Folk, type Mood } from './folk';

type C = CanvasRenderingContext2D;
interface Being {
  x: number;
  /** Height above the floor, and its speed. */
  up: number;
  v: number;
  /** −1 to 1: a page being turned. */
  turn: number;
  face: 1 | -1;
  goal: number;
  wait: number;
  step: number;
  mood: Mood;
  /** Until when that mood lasts. */
  until: number;
  /** 0 hidden under the floor, 1 out. */
  out: number;
  /** 1 in this room, 0 gone through the floor: somebody who is wanted in the next room cannot be in both. */
  here: number;
  /** Whether they want to be out: decided with a margin both ways, or they would tremble on the edge of the hatch. */
  wants: boolean;
  /** Next time a sudden move can surprise them. */
  calm: number;
}
interface Memory { t: number; deaths: number; dash: boolean; beings: Map<string, Being> }
const memories = new WeakMap<object, Memory>();

const chance = (n: number): number => {
  const x = Math.sin(n * 12.9898 + 78.2) * 43758.5453;
  return x - Math.floor(x);
};

/** A room can be redrawn in the editor: nobody is left standing inside a wall, or on nothing. */
function stands(sim: GameSimulation, col: number, row: number): boolean {
  const there = (r: number): boolean => {
    const t = sim.tiles[r]?.[col] ?? 0;
    return t !== 0 && t !== (sim.worldSide === 1 ? 36 : 37);
  };
  return !there(row) && there(row + 1);
}

export function drawResidents(c: C, sim: GameSimulation, look: GameStyle, vx0: number, vx1: number, vy0: number, vy1: number, inks?: { ink: string; paper: string }): void {
  sim.voiceAt = null;
  const near = sim.continuousRegions.filter((g) => RESIDENTS[g.id] && g.localCol0 * T < vx1 && (g.localCol0 + g.cols) * T > vx0 && g.localRow0 * T < vy1 && (g.localRow0 + g.rows) * T > vy0);
  let m = memories.get(sim);
  if (!m) memories.set(sim, (m = { t: sim.worldTime, deaths: sim.deaths, dash: false, beings: new Map() }));
  const dt = Math.max(0, Math.min(0.05, sim.worldTime - m.t));
  const fell = sim.deaths > m.deaths || (sim.celesteRespawn?.phase === 'burst' && sim.celesteRespawn.timer > 0.2);
  const dash = sim.player.dashTimer > 0;
  const rushed = dash && !m.dash;
  m.t = sim.worldTime;
  m.deaths = sim.deaths;
  m.dash = dash;
  // Everybody is in one place at a time: the room she is in, if they have something to do there; else where they already are.
  const places = near.flatMap((g) => RESIDENTS[g.id].map((r, i) => ({ r, key: `${g.id}/${i}`, inHers: g.id === sim.currentRegionId, x: (g.localCol0 + r.at[0] + 0.5) * T })));
  const placeOf = (who: string): { key: string; free: boolean } => {
    const all = places.filter((q) => q.r.who === who);
    const best = all.find((q) => q.inHers) ?? all.find((q) => (m.beings.get(q.key)?.here ?? 0) > 0) ?? all.reduce((a, q) => (Math.abs(q.x - sim.player.x) < Math.abs(a.x - sim.player.x) ? q : a));
    return { key: best.key, free: all.every((q) => q === best || (m.beings.get(q.key)?.here ?? 0) <= 0) };
  };
  for (const g of near) RESIDENTS[g.id].forEach((r, i) => {
    const key = `${g.id}/${i}`;
    const x0 = (g.localCol0 + r.at[0] + 0.5) * T;
    const y = (g.localRow0 + r.at[1] + (r.who === 'horn' ? 0 : 1)) * T;
    if (r.who === 'horn' && sim.talking === 'anselme') sim.voiceAt = { x: x0 + 10, y: y + 60 };
    if (r.who === 'horn') return horn(c, look, x0, y, sim.worldTime, sim.talking === 'anselme');
    if (!stands(sim, g.localCol0 + r.at[0], g.localRow0 + r.at[1])) return;
    let b = m.beings.get(key);
    if (!b) m.beings.set(key, (b = { x: x0, up: 0, v: 0, turn: -1, face: -1, goal: x0, wait: 1 + i, step: 0, mood: 'plain', until: 0, out: r.job === 'pop' ? 0 : 1, here: places.filter((q) => q.r.who === r.who).length > 1 ? 0 : 1, wants: false, calm: 0 }));
    const place = placeOf(r.who);
    if (place.key !== key) b.here = Math.max(0, b.here - dt * 3.6);
    else if (place.free) b.here = Math.min(1, b.here + dt * 4.2);
    if (b.here <= 0) return;
    const end = r.to === undefined ? x0 : (g.localCol0 + r.to + 0.5) * T;
    live(sim, r, b, x0, end, y, dt, fell, rushed, key.length + i, (g.localCol0 + g.cols) * T);
    if (sim.talking === r.who && place.key === key) sim.voiceAt = { x: b.x, y: y - 70 };
    show(c, sim, look, r, b, y, inks);
  });
}

function live(sim: GameSimulation, r: Resident, b: Being, x0: number, x1: number, y: number, dt: number, fell: boolean, rushed: boolean, seed: number, exit: number): void {
  const p = sim.player;
  const t = sim.worldTime;
  const dx = p.x - b.x;
  const close = Math.abs(dx) < 330 && Math.abs(p.y - y) < 420;
  const talk = sim.talking === r.who;
  const feel = (mood: Mood, sec: number, jump = 0): void => {
    b.mood = mood;
    b.until = t + sec;
    if (jump && b.up <= 0) b.v = jump;
  };
  if (t > b.until) b.mood = talk ? sim.talkingFeel ?? 'plain' : r.job === 'chase' && close ? 'anger' : 'plain';
  if (fell && close && b.mood !== 'sad') feel(r.who === 'falot' ? 'anger' : 'worry', 2.6, 210);
  else if (rushed && Math.abs(dx) < 190 && t > b.calm) {
    feel('worry', 0.9, 330);
    b.calm = t + 5;
  }
  // Gravity, for card.
  b.v -= 1500 * dt;
  b.up = Math.max(0, b.up + b.v * dt);
  if (b.up <= 0) b.v = Math.max(0, b.v);

  let speed = 0;
  if (r.job === 'pop') {
    // Out when somebody comes, down when they stand on the lid, and out again only once they have really moved off.
    const far = Math.abs(dx);
    const level = Math.abs(p.y - y) < (b.wants ? 340 : 280);
    b.wants = talk || (level && (b.wants ? far > 62 && far < 420 : far > 118 && far < 360));
    b.out = b.wants ? Math.min(1, b.out + dt * 5) : Math.max(0, b.out - dt * 6.5);
  } else if (r.job === 'chase') {
    const run = p.x > b.x + 60 && p.x < x1 + 260 && Math.abs(p.vx) > 90;
    b.goal = run ? Math.min(x1, p.x - 70) : p.x < x0 ? x0 : b.goal;
    speed = 215;
  } else if (r.job === 'cheer') {
    if (p.x > exit - 13 * T) {
      feel('joy', 1);
      if (b.up <= 0 && Math.sin((t - (r.late ?? 0)) * 5.2) > 0.9) b.v = 250;
    }
  } else if (r.job === 'stay' && r.to !== undefined) {
    speed = 74;
    if (talk || (close && Math.abs(dx) < 170)) b.goal = b.x;
    else if (Math.abs(b.goal - b.x) < 3) {
      b.wait -= dt;
      if (b.wait <= 0) {
        b.goal = b.goal === x1 || chance(Math.floor(t) + seed) < 0.5 ? x0 : x1;
        b.wait = 2.5 + chance(Math.floor(t * 3) + seed) * 4;
      }
    }
  }
  const way = b.goal - b.x;
  const moving = speed > 0 && Math.abs(way) > 2;
  if (moving) {
    b.x += Math.sign(way) * Math.min(Math.abs(way), speed * dt);
    b.step += dt * (speed > 100 ? 13 : 7.4);
    b.face = way > 0 ? 1 : -1;
  } else {
    b.step = Math.round(b.step / Math.PI) * Math.PI;
    if (r.job === 'crank') b.face = 1;
    // Not while they stand right in front: they would keep turning round.
    else if ((close || talk) && Math.abs(dx) > 24) b.face = dx > 0 ? 1 : -1;
  }
  b.turn += (b.face - b.turn) * (1 - Math.exp(-dt * 13));
}

function show(c: C, sim: GameSimulation, look: GameStyle, r: Resident, b: Being, y: number, inks?: { ink: string; paper: string }): void {
  const t = sim.worldTime;
  const who = r.who as Folk;
  const talk = sim.talking === who;
  const hop = Math.abs(Math.sin(b.step)) * (r.job === 'chase' ? 12 : 7);
  const rock = Math.sin(b.step) * (r.job === 'chase' ? 0.1 : 0.06);
  // Talking makes the whole of one move, not only the jaw.
  const beat = talk ? Math.abs(Math.sin(t * 7.5)) * 3.4 : 0;
  const lean = talk ? Math.sin(t * 3.1) * 0.035 : 0;
  const draw = (): void => drawFolk(c, who, look, 0, 0, t, { inks, facing: b.turn < 0 ? -1 : 1, talk, mood: b.mood, gaze: Math.abs(sim.player.x - b.x) < 420 ? [0.8, Math.max(-0.8, Math.min(0.8, (sim.player.y - y + 90) / 220))] : undefined });
  if (r.job === 'crank') winch(c, look, b.x + 74, y, t);
  if (r.job === 'pop' || b.here < 1) {
    const out = Math.min(b.out, b.here);
    if (out < 0.02) return hatch(c, look, b.x, y, 0);
    hatch(c, look, b.x, y, Math.min(1, out * 1.6));
    c.save();
    c.beginPath();
    c.rect(b.x - 140, y - 260, 280, 260);
    c.clip();
    // Up with a small bounce, down smoothly.
    const rise = out * out * (3 - 2 * out) + (b.wants ? Math.sin(out * Math.PI) * 0.12 : 0);
    // As deep as they are tall.
    paper(c, b.x, y + (1 - rise) * (r.who === 'miette' ? 96 : 200), b.up + beat, lean, b.turn, draw);
    c.restore();
  } else paper(c, b.x, y, b.up + hop + beat, rock + lean + (r.job === 'crank' ? Math.sin(t * 5) * 0.07 : 0), b.turn, draw);
  if (talk && b.out > 0.5) {
    // Three strokes of the pen beside the mouth.
    const s = b.turn < 0 ? -1 : 1;
    const head = y - (who === 'miette' ? 46 : 116) - b.up;
    const q = 1 + 0.25 * Math.sin(t * 22);
    c.strokeStyle = look === 'encre' ? '#16110f' : '#fff2d4';
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    c.beginPath();
    for (const a of [-0.6, -0.1, 0.4]) {
      c.moveTo(b.x + s * (34 + 4 * Math.cos(a)), head + Math.sin(a) * 20);
      c.lineTo(b.x + s * (34 + 13 * q * Math.cos(a)), head + Math.sin(a) * (20 + 12 * q));
    }
    c.stroke();
  }
}

/** A figure of card, turned like a page and rocked on its foot. */
function paper(c: C, x: number, y: number, up: number, rock: number, turn: number, draw: () => void): void {
  const w = Math.max(0.07, Math.min(1, Math.abs(turn)));
  // Its shadow on the floor
  c.fillStyle = `rgba(10,6,16,${(0.34 / (1 + up * 0.03)).toFixed(3)})`;
  c.beginPath();
  c.ellipse(x + 4, y + 2, (36 - Math.min(16, up * 0.2)) * w, 5, 0, 0, 7);
  c.fill();
  c.save();
  c.translate(x, y - up);
  c.rotate(rock);
  // It gives a little under its own weight when it lands.
  const give = up > 0 ? Math.min(0.05, up * 0.002) : 0;
  c.scale(w * (1 - give), 1 + give);
  draw();
  c.restore();
}

const wood = (look: GameStyle, a: string, k: string): string => (look === 'affiche' ? k : look === 'encre' ? '#f6eedb' : a);

/** The lid of a trap in the floor, and the dark under it. */
function hatch(c: C, look: GameStyle, x: number, y: number, open: number): void {
  c.save();
  c.translate(x, y);
  c.fillStyle = 'rgba(16,8,18,0.85)';
  c.fillRect(-58, -2, 116, 7);
  c.save();
  c.translate(-58, 0);
  c.rotate(-open * 1.95);
  c.fillStyle = '#1b1216';
  c.fillRect(-1, -5, 118, 9);
  c.fillStyle = wood(look, '#c49259', '#ffffff');
  c.fillRect(1, -3.4, 114, 5.8);
  c.fillStyle = 'rgba(60,34,16,0.5)';
  for (const q of [30, 58, 86]) c.fillRect(q, -3.4, 1.8, 5.8);
  c.restore();
  c.restore();
}

/** A winch: a wheel with a handle, on two legs, and its rope to the flies. */
function winch(c: C, look: GameStyle, x: number, y: number, t: number): void {
  const b = new Brush(c, look === 'neon' ? 'theatre' : look, undefined, 1);
  c.save();
  c.translate(x, y);
  c.strokeStyle = '#d8c090';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(22, -58);
  c.lineTo(26, -900);
  c.stroke();
  b.limb(['#7a5a42', 'K', 'k'], [-20, 2, 8, 0, -54, 7], { shade: 2 });
  b.limb(['#7a5a42', 'K', 'k'], [24, 2, 8, 2, -54, 7], { shade: 2 });
  b.egg(['#b98a43', 'B', 'p'], 2, -56, 25, 25, 0, { shade: 4 });
  b.egg(['#2a1f2a', 'K', 'k'], 2, -56, 15, 15, 0, { shade: 0, rim: 0, flat: true });
  const a = t * 5;
  for (let i = 0; i < 3; i++) b.stroke([2, -56, 2 + Math.cos(a + i * 2.09) * 20, -56 + Math.sin(a + i * 2.09) * 20], 5, '#d9a950', 0.7);
  b.limb(['#c4311f', 'R', 'r'], [2 + Math.cos(a) * 30, -56 + Math.sin(a) * 30, 7, -10 + Math.cos(a) * 30, -56 + Math.sin(a) * 30, 7], { shade: 1 });
  c.restore();
}

/** The loudspeaker the stage manager talks through. It swings on its wire, and shakes when he has something to say. */
function horn(c: C, look: GameStyle, x: number, y: number, t: number, talk: boolean): void {
  const b = new Brush(c, look === 'neon' ? 'theatre' : look, undefined, 1);
  const a = Math.sin(t * 0.9 + x) * 0.05 + (talk ? Math.sin(t * 34) * 0.045 : 0);
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.strokeStyle = '#17101a';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(0, -4);
  c.lineTo(0, 44);
  c.moveTo(5, -4);
  c.quadraticCurveTo(26, 22, 9, 46);
  c.stroke();
  c.translate(0, 62);
  const s = talk ? 1 + 0.05 * Math.abs(Math.sin(t * 17)) : 1;
  c.scale(s, s);
  b.egg(['#5d3a26', 'K', 'k'], -12, 0, 15, 17, 0, { shade: 4 });
  b.blob(['#d9a441', 'B', 'p'], [-6, -10, 14, -15, 40, -32, 40, -32, 45, 0, 40, 32, 40, 32, 14, 15, -6, 10], { shade: 7, rim: 3 });
  b.egg(['#3a2018', 'K', 'k'], 41, 0, 7, 28, 0, { shade: 0, rim: 0, flat: true });
  b.egg(['#c99a4a', 'B', 'p'], 38, 0, 4, 10, 0, { shade: 1 });
  // A small lamp: red when somebody is at the other end.
  c.fillStyle = talk ? '#ff5a34' : '#5a2a22';
  c.beginPath();
  c.arc(-12, -12, 4.4, 0, 7);
  c.fill();
  if (talk) {
    c.strokeStyle = look === 'encre' ? '#16110f' : 'rgba(255,240,206,0.85)';
    c.lineWidth = 3;
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const u = (t * 2.2 + i / 3) % 1;
      c.globalAlpha = 1 - u;
      c.beginPath();
      c.arc(30, 0, 34 + u * 46, -0.55, 0.55);
      c.stroke();
    }
  }
  c.restore();
}
