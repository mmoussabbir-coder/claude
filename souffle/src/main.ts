// The loop: read the hand, run the rules at their own pace, look, listen.
import { STEP, type Input, type RoomSpec } from './core/types.ts';
import { createCamera } from './core/camera.ts';
import { createSim, type World } from './sim/index.ts';
import { createRenderer, type Film } from './render/index.ts';
import { placeFor } from './render/places/index.ts';
import { createBody } from './actors/goutte.ts';
import { createThings } from './actors/things.ts';
import { ROOMS } from './levels/index.ts';
import { drawTitle } from './ui/title.ts';
import { createHint } from './ui/hint.ts';
import { createPace } from './core/pace.ts';
import { TRIAL } from './core/trial.ts';

const q = new URLSearchParams(location.search);
const rooms = new Map<string, RoomSpec>([TRIAL, ...ROOMS].map((r) => [r.id, r]));
const canvas = document.createElement('canvas');
document.getElementById('game')!.append(canvas);
const picture = createRenderer(canvas)!;
const eye = createCamera(), body = createBody(), things = createThings();
const film: Film = { fade: 1, veil: [0.012, 0.01, 0.012], exposure: 1, flash: 0 };

const keys = new Set<string>();
addEventListener('keydown', (e) => { keys.add(e.code); if (/Arrow|Space/.test(e.code)) e.preventDefault(); });
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
const held: Input = { x: 0, y: 0, jump: false, turn: false };
const any = (...k: string[]) => k.some((c) => keys.has(c));
function hand(): Input {
  held.x = (any('ArrowRight', 'KeyD') ? 1 : 0) - (any('ArrowLeft', 'KeyA') ? 1 : 0);
  held.y = (any('ArrowDown', 'KeyS') ? 1 : 0) - (any('ArrowUp', 'KeyW') ? 1 : 0);
  held.jump = any('Space', 'KeyC'); held.turn = any('ShiftLeft', 'ShiftRight', 'KeyX');
  const pad = navigator.getGamepads?.().find((p) => p?.connected);
  if (pad) {
    const dead = (v: number) => (Math.abs(v) < 0.28 ? 0 : v);
    held.x ||= dead(pad.axes[0]) || Number(pad.buttons[15]?.pressed ?? 0) - Number(pad.buttons[14]?.pressed ?? 0);
    held.y ||= dead(pad.axes[1]) || Number(pad.buttons[13]?.pressed ?? 0) - Number(pad.buttons[12]?.pressed ?? 0);
    held.jump ||= !!pad.buttons[0]?.pressed; held.turn ||= !!(pad.buttons[2]?.pressed || pad.buttons[1]?.pressed || pad.buttons[7]?.pressed);
  }
  return held;
}

let world!: World, seen = 0;
function open(id: string, at?: { x: number; y: number }): void {
  const room = rooms.get(id) ?? TRIAL;
  world = createSim(room, at, world ? { from: world } : {});
  picture.room(world.cells, world.cols, world.rows, placeFor(room));
  seen = world.cellsVersion; things.room(world); body.snap(); eye.cut(world);
}

let scale = Number(q.get('scale') ?? 1);
function fit(): void {
  const d = Math.min(devicePixelRatio || 1, 2), w = Math.max(320, Math.round(innerWidth * d)), h = Math.max(180, Math.round(innerHeight * d));
  canvas.width = w; canvas.height = h; canvas.style.width = '100vw'; canvas.style.height = '100vh';
  // never more points than a 1440p screen: beyond, one pays without seeing
  const k = Math.min(1, Math.sqrt((2560 * 1440) / (w * h))) * scale;
  picture.size(Math.round(w * k), Math.round(h * k));
}
addEventListener('resize', fit);
fit();
open(q.get('room') ?? TRIAL.id);

const pace = createPace((s) => { scale = s; fit(); }, scale);
const counter = q.has('fps') || world.room.id === 'trial' ? document.createElement('div') : null;
if (counter) { counter.style.cssText = 'position:fixed;right:14px;bottom:10px;font:600 13px system-ui;color:#cfe3ea;opacity:.75;font-variant-numeric:tabular-nums'; document.body.append(counter); }
let shown = 0;
const lang: 'fr' | 'en' = q.get('lang') === 'en' ? 'en' : 'fr';
/** Seconds on the title; -1 once the game has begun. */
let titled = q.has('script') && !q.has('title') ? -1 : 0;
let last = 0, owed = 0, clock = 0, veil = 1, going: World['leaving'] = null;
function look(dt: number): void {
  const alpha = owed / STEP;
  for (const e of world.events) {
    body.event(e);
    if (e.type === 'shatter' || e.type === 'shock') eye.hit(0.8); else if (e.type === 'splat') eye.hit(e.power * 0.5); else if (e.type === 'paneBreak') eye.hit(0.45);
  }
  world.events.length = 0;
  if (world.cellsVersion !== seen) { seen = world.cellsVersion; picture.cells(world.cells); }
  body.step(world, alpha, dt); eye.step(world, alpha, dt, true);
  film.fade = Math.max(0, 1 - veil);
  picture.draw(clock, eye.out, body.hidden ? null : body.look, film, (f) => {
    things.draw(world, f, clock, dt);
    if (titled >= 0) drawTitle(f, lang, eye.out.x + 0.6, eye.out.y - 0.6, titled);
    if (!body.hidden) { const h = body.warmth; f.lamp({ x: body.x, y: body.y, z: -0.2, colour: [0.6 + 0.4 * h, 0.85 - 0.43 * h, 1 - 0.88 * h], power: 1.5 + 3.8 * h + body.look.pulse * 1.5, reach: 7 + 3 * h, haze: 0.7 }); }
  });
}
function run(dt: number, input: Input): void {
  owed += dt; clock += dt; if (titled >= 0) titled += dt;
  while (owed >= STEP) { if (!going) world.step(input); owed -= STEP; if (world.leaving && !going) going = world.leaving; }
  if (going) { veil = Math.min(1, veil + dt * 7); if (veil >= 1) { open(going.room, going.at); going = null; } } else veil = Math.max(0, veil - dt * 4.5);
}
let before = 0;
const hint = titled >= 0 ? createHint(lang) : null;
const begin = () => { if (titled > 1.2) { titled = -1; hint?.show(false); } };
addEventListener('keydown', begin); addEventListener('pointerdown', begin);
const still: Input = { x: 0, y: 0, jump: false, turn: false };
function turn(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  pace.frame((now - before) / 1000); before = now;
  const input = hand();
  if (titled > 3) hint?.show(true);
  if (titled >= 0 && (input.jump || input.turn)) begin();
  run(dt, titled >= 0 ? still : input); look(dt);
  if (counter && now - shown > 500) { shown = now; counter.textContent = `${Math.round(pace.fps)} images/s · finesse ${Math.round(scale * 100)} %`; }
  requestAnimationFrame(turn);
}
if (q.has('zoom')) eye.cam.zoom = Number(q.get('zoom'));
if (q.has('script')) {
  // for checks: play given keys for given seconds, then draw one picture
  Object.assign(window, { play(steps: [number, Partial<Input>][], fps = 60) { for (const [s, i] of steps) { const input = { x: 0, y: 0, jump: false, turn: false, ...i }; for (let k = 0; k < Math.round(s * fps); k++) { run(1 / fps, input); look(1 / fps); } } return { x: world.me.x, y: world.me.y, vx: world.me.vx, heat: world.me.heat, room: world.room.id }; }, quick(steps: [number, Partial<Input>][]) { for (const [s, i] of steps) { const input = { x: 0, y: 0, jump: false, turn: false, ...i }; for (let k = 0; k < Math.round(s * 60); k++) { run(1 / 60, input); body.step(world, 0, 1 / 60); for (const e of world.events) body.event(e); world.events.length = 0; eye.step(world, 0, 1 / 60, false); } } look(1 / 60); return { x: world.me.x, y: world.me.y, vx: world.me.vx, heat: world.me.heat, room: world.room.id }; }, ready: true });
} else requestAnimationFrame(turn);
