// The order of things: title, room, pause, next room. Rules, picture, sound and words live in their own folders.
import { createChalk } from './chalk/index.ts';
import { createCamera } from './play/camera.ts';
import { createPace } from './play/pace.ts';
import { createShow } from './play/show.ts';
import { keep, loadSave, newGame } from './play/save.ts';
import { ROOMS, WORDS } from './rooms/ch1.ts';
import { createWorld, STEP, STILL, type Input, type World } from './sim/world.ts';
import { createSound } from './sound/index.ts';
import { createPanel, type Choice } from './ui/panel.ts';

const q = new URLSearchParams(location.search), scripted = q.has('script'), save = loadSave(), panel = createPanel(save.settings);
const canvas = document.createElement('canvas'); document.getElementById('game')!.append(canvas);
const chalk = (() => { try { return createChalk(canvas); } catch (e) { console.error(e); panel.loading(panel.t('broken')); return null; } })()!;
type Mode = 'title' | 'play' | 'pause' | 'over'; let mode: Mode = 'title', scale = Number(q.get('scale') ?? 1);
function fit(): void { const d = Math.min(devicePixelRatio || 1, 2), w = Math.max(320, Math.round(innerWidth * d)), h = Math.max(180, Math.round(innerHeight * d)), k = Math.min(1, Math.sqrt((2560 * 1440) / (w * h))) * scale; canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); chalk.size(canvas.width, canvas.height); }
if (chalk) fit(); const show = chalk && createShow(chalk), eye = createCamera(), sound = createSound(save.settings);

/* the hand */
const keys = new Set<string>(), pressed = new Set<string>(), held: Input = { x: 0, y: 0, jump: false, dive: false };
addEventListener('keydown', (e) => { if (!e.repeat) pressed.add(e.code); keys.add(e.code); panel.pad = false; sound.wake(); if (/Arrow|Space|Tab/.test(e.code)) e.preventDefault(); });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); if (mode === 'play' && !scripted) pause(); }); addEventListener('pointerdown', () => sound.wake()); addEventListener('contextmenu', (e) => e.preventDefault());
const any = (...k: string[]) => k.some((c) => keys.has(c)), was: boolean[] = []; let axis = 0;
function hand(): Input {
  held.x = Number(any('ArrowRight', 'KeyD')) - Number(any('ArrowLeft', 'KeyA')); held.y = Number(any('ArrowDown', 'KeyS')) - Number(any('ArrowUp', 'KeyW')); held.jump = any('Space', 'KeyC', 'KeyK'); held.dive = any('ShiftLeft', 'ShiftRight', 'KeyX', 'KeyJ');
  const p = navigator.getGamepads?.().find((g) => g?.connected);
  if (p) {
    const dead = (v: number) => (Math.abs(v) < 0.26 ? 0 : v), b = (i: number) => !!p.buttons[i]?.pressed; const px = dead(p.axes[0]) || Number(b(15)) - Number(b(14)), py = dead(p.axes[1]) || Number(b(13)) - Number(b(12)); held.x ||= px; held.y ||= py; held.jump ||= b(0) || b(1); held.dive ||= b(2) || b(7) || b(5) || b(6); if (px || py || p.buttons.some((g) => g.pressed)) { panel.pad = true; sound.wake(); }
    [b(0), b(1), b(9), b(12), b(13), b(14), b(15)].forEach((v, i) => { if (v && !was[i] && (panel.open || i === 2)) pressed.add(['Enter', 'Escape', 'Pause', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'][i]); was[i] = v; }); const a = Math.abs(p.axes[1]) > 0.6 ? Math.sign(p.axes[1]) : 0; if (a && a !== axis && panel.open) pressed.add(a > 0 ? 'ArrowDown' : 'ArrowUp'); axis = a;
  }
  return held;
}

/* rooms */
let world!: World, veil = 1, leaving = false, owed = 0, clock = 0, px = 0, py = 0, still = 0, waiting = false, freeze = 0;
function open(id: string, at?: { x: number; y: number } | null, name = true): void { const R = ROOMS.find((r) => r.id === id) ?? ROOMS[0]; world = createWorld(R, at ?? R.start, save.taken); show.load(R); show.snap(world); eye.cut(world, chalk.wide); px = world.me.x; py = world.me.y; owed = 0; still = 0; waiting = true; leaving = false; if (name) panel.where(R.name[save.settings.lang === 'fr' ? 0 : 1]); sound.room(R); }
function remember(): void { save.room = world.room.id; save.at = { ...world.at }; save.taken = [...world.taken]; keep(save); }
function next(): void { const i = ROOMS.indexOf(world.room); world.taken.forEach((t) => { if (!save.taken.includes(t)) save.taken.push(t); }); if (i + 1 < ROOMS.length) { open(ROOMS[i + 1].id); remember(); } else over(); }
function over(): void { mode = 'over'; const all = ROOMS.reduce((n, r) => n + r.things.filter((t) => t.kind === 'letter').length, 0); save.room = null; save.at = null; keep(save); panel.over([panel.t('end'), panel.t('endMore'), `${panel.t('letters')} : ${save.taken.length} / ${all}   ·   ${panel.t('falls')} : ${save.falls}`]); overFor = 0; }
let overFor = 0;
function listen(dt: number): void { still = world.me.ground && Math.abs(world.me.vx) < 0.5 ? still + dt : 0; if (still < 0.45) return; for (const w of WORDS) { const k = `${w.room}-${w.x}`; if (w.room !== world.room.id || world.me.x < w.x || world.me.x > w.to || save.heard.includes(k)) continue; save.heard.push(k); panel.say(w[save.settings.lang], 5.2); return; } }

/* menus */
let leave: (() => void) | null = null; const pct = (v: number) => `${Math.round(v * 100)} %`, turn = (v: number, d: number) => { const n = Math.round((v + d * 0.1) * 10) / 10; return n > 1.01 ? 0 : n < -0.01 ? 1 : n; };
function settings(back: () => void): void {
  const s = save.settings, yes = (v: boolean) => panel.t(v ? 'on' : 'off'), out = () => { keep(save); back(); }; leave = out; panel.titled(false);
  panel.show([{ say: () => panel.t('music'), value: () => pct(s.music), side: (d) => { s.music = turn(s.music, d); sound.level(); } }, { say: () => panel.t('effects'), value: () => pct(s.effects), side: (d) => { s.effects = turn(s.effects, d); sound.level(); sound.play('box'); } }, { say: () => panel.t('shake'), value: () => yes(s.shake), side: () => { s.shake = !s.shake; } }, { say: () => panel.t('calm'), value: () => yes(s.calm), side: () => { s.calm = !s.calm; } }, { say: () => panel.t('lang'), value: () => panel.t('name'), side: () => { s.lang = s.lang === 'fr' ? 'en' : 'fr'; } }, { say: () => panel.t('full'), act: () => { if (document.fullscreenElement) void document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); } }, { say: () => panel.t('back'), act: out }], { mid: true, dark: true, keys: true });
}
function pause(): void { mode = 'pause'; leave = play; sound.hush(true); panel.show([{ say: () => panel.t('resume'), act: play }, { say: () => panel.t('retry'), act: () => { open(world.room.id, world.at, false); veil = 1; play(); } }, { say: () => panel.t('settings'), act: () => settings(pause) }, { say: () => panel.t('title'), act: () => { remember(); title(); } }], { mid: true, dark: true, keys: true }); }
function play(): void { mode = 'play'; leave = null; panel.titled(false); panel.hide(); pressed.clear(); sound.hush(false); }
function title(): void { mode = 'title'; panel.hide(); open(ROOMS[0].id, { x: 11.9, y: 11 }, false); eye.cam.x = eye.out.x = chalk.wide / 2; veil = 1; menu(); }
function menu(): void {
  leave = null; let sure = false; panel.titled(true); const begin = () => { newGame(save); keep(save); open(ROOMS[0].id); veil = 1; play(); };
  const l: Choice[] = save.room ? [{ say: () => panel.t('go'), act: () => { open(save.room!, save.at); veil = 1; play(); } }, { say: () => panel.t(sure ? 'sure' : 'again'), act: () => { if (sure) begin(); else { sure = true; panel.repaint(); } } }] : [{ say: () => panel.t('start'), act: begin }]; l.push({ say: () => panel.t('settings'), act: () => settings(menu) }); panel.show(l, { keys: true });
}
function menuKeys(): void {
  for (const k of pressed) {
    if (panel.open) { if (k === 'ArrowDown' || k === 'KeyS') { panel.move(1); sound.play('tick'); } else if (k === 'ArrowUp' || k === 'KeyW') { panel.move(-1); sound.play('tick'); } else if (k === 'ArrowRight' || k === 'KeyD') panel.side(1); else if (k === 'ArrowLeft' || k === 'KeyA') panel.side(-1); else if (k === 'Enter' || k === 'Space' || k === 'KeyC') { sound.play('press'); panel.press(); break; } else if (k === 'Escape' || k === 'Pause') { leave?.(); break; } }
    else if (mode === 'play' && (k === 'Escape' || k === 'KeyP' || k === 'Pause')) { pause(); break; } else if (mode === 'over' && overFor > 1.5) { title(); break; }
  }
  pressed.clear();
}

/* one picture */
function run(dt: number, i: Input): void {
  clock += dt; panel.step(dt); if (mode === 'over') overFor += dt; if (mode === 'pause') return;
  // nothing appears before it is entirely drawn
  if (waiting) { if (!show.ready(6)) { show.step(world, world.me.x, world.me.y, STILL, 0); return; } waiting = false; panel.loading(null); }
  if (mode === 'play') { save.seconds += dt; listen(dt); }
  if (freeze > 0) freeze -= dt; else owed += dt;
  while (owed >= STEP) { px = world.me.x; py = world.me.y; if (!leaving) world.step(mode === 'play' ? i : STILL); owed -= STEP; if (world.done) leaving = true; }
  for (const e of world.events) { show.event(e); sound.event(e); if (e.type === 'die') { eye.hit(0.75); save.falls++; } else if (e.type === 'burst') eye.hit(0.22 * (e.power ?? 1)); else if (e.type === 'land' && (e.power ?? 0) > 17) eye.hit(0.25); else if (e.type === 'back') { px = world.me.x; py = world.me.y; if (world.room.slide) eye.cut(world, chalk.wide); } else if (e.type === 'box') { remember(); } } world.events.length = 0;
  if (leaving && mode === 'play') { veil = Math.min(1, veil + dt * 4.2); if (veil >= 1) next(); } else veil = Math.max(0, veil - dt * 1.9);
  const a = Math.min(1, owed / STEP), x = Math.hypot(world.me.x - px, world.me.y - py) > 2 ? world.me.x : px + (world.me.x - px) * a, y = Math.hypot(world.me.x - px, world.me.y - py) > 2 ? world.me.y : py + (world.me.y - py) * a;
  show.step(world, x, y, i, dt, mode === 'title' ? (clock % 14 > 10.5 ? 'read' : 'stand') : undefined); show.hare.letter = mode === 'title' && clock % 14 > 10.5; if (mode !== 'title') eye.step(world, x, y, chalk.wide, dt, save.settings.shake); if (world.room.slide && world.sliding && world.me.alive) eye.hit(dt * 1.5);
  sound.follow(world, show.under, dt);
}
const look = () => { show.draw(world, eye.out, clock, save.settings.calm); chalk.end({ fade: 1 - veil, under: show.under, flash: 0 }); };
const counter = q.has('fps') || /fps/.test(location.hash) ? document.createElement('div') : null; if (counter) { counter.style.cssText = 'position:fixed;right:14px;bottom:10px;font:600 13px system-ui;color:#cfe3ea;opacity:.8;font-variant-numeric:tabular-nums'; document.body.append(counter); }
const pace = createPace((s) => { scale = s; fit(); }, scale); let last = 0, shown = 0;
function frame(now: number): void { const real = (now - last) / 1000, dt = Math.min(0.05, real || 0); last = now; if (!waiting) pace.frame(real); const i = hand(); menuKeys(); run(dt, i); look(); if (counter && now - shown > 500) { shown = now; counter.textContent = `${Math.round(pace.fps)} images/s · ${canvas.width} × ${canvas.height}`; } requestAnimationFrame(frame); }

if (chalk) {
  addEventListener('resize', fit);
  if (scripted) {
    // for checks: given keys for given seconds, then one picture
    if (q.has('title')) title(); else { mode = 'play'; panel.loading(null); open(q.get('room') ?? '1-1', q.has('x') ? { x: Number(q.get('x')), y: Number(q.get('y')) } : null, false); } while (!show.ready(999)); waiting = false; veil = 0;
    Object.assign(window, { ready: true, world: () => world, openRoom: (id: string) => { open(id); }, quick(steps: [number, Partial<Input>][]) { for (const [s, i] of steps) for (let k = 0; k < Math.round(s * 60); k++) { run(1 / 60, { ...STILL, ...i }); while (waiting) run(1 / 60, STILL); } look(); const m = world.me; return { room: world.room.id, x: +m.x.toFixed(2), y: +m.y.toFixed(2), vx: +m.vx.toFixed(1), vy: +m.vy.toFixed(1), swim: m.swim, alive: m.alive, mode }; } }); look();
  } else { panel.loading(panel.t('load')); title(); requestAnimationFrame(frame); }
}
