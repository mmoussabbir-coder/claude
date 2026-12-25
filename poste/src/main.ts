// The order of things: title, room, pause, next room. Rules, picture, sound and words live in their own folders.
import { createChalk } from './chalk/index.ts';
import { createCamera } from './play/camera.ts';
import { createPace } from './play/pace.ts';
import { createShow } from './play/show.ts';
import { keep, loadSave, newGame } from './play/save.ts';
import { BOSS_WORDS, CHAPTERS, chapterOf, ROOMS, WORDS } from './rooms/index.ts';
import { EPILOGUE, sceneOf, settle, type Line } from './play/story.ts';
import { HEIGHT, INKS } from './cast/people.ts';
import { THEMES } from './chalk/sky.ts';
import type { Act } from './hare/hare.ts';
import { createWorld, STEP, STILL, type Input, type World } from './sim/world.ts';
import { createSound } from './sound/index.ts';
import { createPanel, type Choice } from './ui/panel.ts';

const q = new URLSearchParams(location.search), scripted = q.has('script'), save = loadSave(), panel = createPanel(save.settings);
const canvas = document.createElement('canvas'); document.getElementById('game')!.append(canvas);
const chalk = (() => { try { return createChalk(canvas); } catch (e) { console.error(e); panel.loading(panel.t('broken')); return null; } })()!;
type Mode = 'title' | 'play' | 'pause' | 'over' | 'scene' | 'card' | 'last'; let mode: Mode = 'title', scale = Number(q.get('scale') ?? 1);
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
    [b(0), b(1), b(9), b(12), b(13), b(14), b(15)].forEach((v, i) => { if (v && !was[i] && (panel.open || i === 2 || (i === 0 && mode !== 'play'))) pressed.add(['Enter', 'Escape', 'Pause', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'][i]); was[i] = v; }); const a = Math.abs(p.axes[1]) > 0.6 ? Math.sign(p.axes[1]) : 0; if (a && a !== axis && panel.open) pressed.add(a > 0 ? 'ArrowDown' : 'ArrowUp'); axis = a;
  }
  return held;
}

/* rooms */
let world!: World, veil = 1, leaving = false, owed = 0, clock = 0, px = 0, py = 0, still = 0, waiting = false, freeze = 0;
function open(id: string, at?: { x: number; y: number } | null, name = true): void { const R = ROOMS.find((r) => r.id === id) ?? ROOMS[0]; world = createWorld(R, at ?? R.start, save.taken); show.load(R); show.snap(world); eye.cut(world, chalk.wide); settle(show, world); px = world.me.x; py = world.me.y; owed = 0; still = 0; waiting = true; leaving = false; if (name) panel.where(R.name[save.settings.lang === 'fr' ? 0 : 1]); sound.room(R); }
function remember(): void { save.room = world.room.id; save.at = { ...world.at }; save.taken = [...world.taken]; keep(save); }
function next(): void { const i = ROOMS.indexOf(world.room); world.taken.forEach((t) => { if (!save.taken.includes(t)) save.taken.push(t); }); if (i + 1 >= ROOMS.length) return last(); const n = ROOMS[i + 1], c = chapterOf(n.id); if (c !== chapterOf(world.room.id)) return card(c); open(n.id); remember(); }
/** Between two chapters. The next room is drawn while one looks at the letter. */
let cardFor = 0, cardN = 1; function card(c: number): void { mode = 'card'; cardFor = 0; cardN = c; save.open = Math.max(save.open, c); open(CHAPTERS[c - 1].first, null, false); remember(); veil = 0; panel.hush(); panel.titled(false); panel.hide(); panel.card(`${panel.t('chapter')} ${c}`, CHAPTERS[c - 1].name[save.settings.lang === 'fr' ? 0 : 1]); sound.card(c); }
/* people */
let lines: Line[] = [], at = -1, since = 0, handed = false, reading = false, sceneRoom = '';
function scene(l: Line[]): void { mode = 'scene'; lines = l; at = -1; since = 0; handed = false; reading = false; sceneRoom = world.room.id; panel.hush(); sound.scene(true); say(); }
function say(): void {
  at++; since = 0; if (at >= lines.length) return hushed(); const l = lines[at]; show.cast.speaks = l.who; panel.speak(l[save.settings.lang], INKS[l.who]); turn_(l);
  if (l.then === 'train') { show.cast.train = 1; world.train = -14; sound.play('whistle'); } if (l.then === 'wake') show.cast.lamps = 1;
}
function turn_(l: Line): void { if (l.then === 'show') handed = true; if (l.then === 'fold' || l.then === 'give' || l.then === 'read') handed = false; reading = l.then === 'read' || (reading && l.then !== 'give'); const m = show.cast.list.find((a) => a.who === 'margot'); if (m) m.does = reading ? 'read' : at >= 2 && sceneRoom === '4-6' ? 'hold' : 'idle'; }
function hushed(): void { panel.quiet(); show.cast.speaks = null; handed = false; sound.scene(false); if (mode === 'last') { lastAt = Math.max(lastAt, 0.001); return; } save.heard.push(`scene-${sceneRoom}`); keep(save); if (sceneRoom === '4-6') { leaving = true; } mode = 'play'; pressed.clear(); }
function mayTalk(): void { const s = sceneOf(world.room.id); if (!s || save.heard.includes(`scene-${s.room}`)) return; if (s.from === 'won') { if (!world.boss?.won || world.boss.t < 1.1) return; if (!show.cast.list.length) show.cast.list = s.cast(world); if (!world.me.ground) return; } else if (world.me.x < s.from || !world.me.ground) return; scene(s.lines); }
function actors(dt: number): void {
  since += dt; const l = lines[at]; if (l) { const a = show.cast.list.find((q) => q.who === l.who), x = l.who === 'leon' ? world.me.x : l.who === 'hortense' ? world.boss?.x ?? 13 : a?.x ?? world.me.x, y = world.me.y - Math.max(HEIGHT[l.who], ...show.cast.list.map((q) => HEIGHT[q.who]), world.boss?.won ? HEIGHT.hortense : 0), c = zoomed(), u = (innerHeight / 14.4) * c.z; if (panel.talk(innerWidth / 2 + (x - c.x) * u, innerHeight / 2 + (y - c.y) * u, dt)) sound.write(l.who); }
  const o = show.cast.list[0] ?? (world.boss?.won ? { x: world.boss.x } : null); if (o && mode === 'scene') { world.me.face = o.x > world.me.x ? 1 : -1; if ('face' in o && Math.abs(o.x - world.me.x) > 0.3) o.face = world.me.x > o.x ? 1 : -1; }
}
/* the last picture: home, in the morning */
let lastAt = 0, walkIn = 0; function last(): void { mode = 'last'; lines = []; near = 0; lastAt = 0; walkIn = 0; const R = ROOMS[0]; world = createWorld(R, { x: 14.0, y: 11 }, save.taken); world.me.face = -1; show.load(R, { ...THEMES[3], sun: { x: 8.2, y: -2.2, r: 1.6 }, land: 'village' }); show.snap(world); show.cast.list = [{ who: 'anatole', x: 9.35, y: 11, face: -1, does: 'sleep' }, { who: 'margot', x: 13.0, y: 11, face: -1 }]; show.cast.bags = [[14.75, 11]]; eye.cut(world, chalk.wide); px = world.me.x; py = world.me.y; waiting = true; leaving = false; veil = 1; sound.home(); save.done = true; save.open = CHAPTERS.length; keep(save); }
function lastStep(dt: number): void {
  const [a, m] = show.cast.list; walkIn += dt; if (walkIn > 1.4 && m.x > 11.1) m.x -= dt * 1.1; if (m.x <= 11.1 && lines !== EPILOGUE) { lines = EPILOGUE; at = -1; sceneRoom = 'last'; say(); }
  if (lines === EPILOGUE && at === 0 && since > 1.0) { a.does = 'idle'; a.face = 1; } if (lastAt > 0) { lastAt += dt; show.cast.lamps = Math.max(0, 1 - Math.max(0, lastAt - 0.8) * 0.9); if (lastAt > 5.2) { lines = []; over(); } }
}
function over(): void { mode = 'over'; const all = ROOMS.reduce((n, r) => n + r.things.filter((t) => t.kind === 'letter').length, 0); save.room = null; save.at = null; keep(save); const mn = Math.floor(save.seconds / 60), sec = String(Math.floor(save.seconds % 60)).padStart(2, '0'); panel.over([panel.t('end'), panel.t('endMore'), `${panel.t('letters')} : ${save.taken.length} / ${all}   ·   ${panel.t('falls')} : ${save.falls}   ·   ${panel.t('time')} : ${mn}:${sec}`]); overFor = 0; }
let overFor = 0;
let briefed = false;
function listen(dt: number): void {
  // whoever has not landed a blow yet is told again at every try
  const b = world.boss; if (b && !b.won && !b.hits && b.t < 0) { if (!briefed && world.me.alive && b.t > -2.75) { briefed = true; panel.say(BOSS_WORDS[b.kind][save.settings.lang], 5.6, true); } } else briefed = false;
  still = world.me.ground && Math.abs(world.me.vx) < 0.5 ? still + dt : 0; if (still < 0.45) return; for (const w of WORDS) { const k = `${w.room}-${w.x}`; if (w.room !== world.room.id || world.me.x < w.x || world.me.x > w.to || save.heard.includes(k)) continue; save.heard.push(k); panel.say(w[save.settings.lang], 5.2); return; } }

/* menus */
let leave: (() => void) | null = null; const pct = (v: number) => `${Math.round(v * 100)} %`, turn = (v: number, d: number) => { const n = Math.round((v + d * 0.1) * 10) / 10; return n > 1.01 ? 0 : n < -0.01 ? 1 : n; };
function settings(back: () => void): void {
  const s = save.settings, yes = (v: boolean) => panel.t(v ? 'on' : 'off'), out = () => { keep(save); back(); }; leave = out; panel.titled(false);
  panel.show([{ say: () => panel.t('music'), value: () => pct(s.music), side: (d) => { s.music = turn(s.music, d); sound.level(); } }, { say: () => panel.t('effects'), value: () => pct(s.effects), side: (d) => { s.effects = turn(s.effects, d); sound.level(); sound.play('box'); } }, { say: () => panel.t('shake'), value: () => yes(s.shake), side: () => { s.shake = !s.shake; } }, { say: () => panel.t('calm'), value: () => yes(s.calm), side: () => { s.calm = !s.calm; } }, { say: () => panel.t('lang'), value: () => panel.t('name'), side: () => { s.lang = s.lang === 'fr' ? 'en' : 'fr'; } }, { say: () => panel.t('full'), act: () => { if (document.fullscreenElement) void document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); } }, { say: () => panel.t('back'), act: out }], { mid: true, dark: true, keys: true });
}
function pause(): void { mode = 'pause'; leave = play; sound.hush(true); panel.show([{ say: () => panel.t('resume'), act: play }, { say: () => panel.t('retry'), act: () => { open(world.room.id, world.at, false); veil = 1; play(); } }, { say: () => panel.t('settings'), act: () => settings(pause) }, { say: () => panel.t('title'), act: () => { remember(); title(); } }], { mid: true, dark: true, keys: true }); }
function play(): void { mode = 'play'; leave = null; panel.titled(false); panel.hide(); pressed.clear(); sound.hush(false); }
function title(): void { mode = 'title'; lines = []; panel.quiet(); panel.uncard(); panel.hide(); open(ROOMS[0].id, { x: 11.9, y: 11 }, false); eye.cam.x = eye.out.x = chalk.wide / 2; veil = 1; menu(); }
function menu(): void {
  leave = null; let sure = false; panel.titled(true); const begin = () => { newGame(save); keep(save); card(1); };
  const l: Choice[] = save.room ? [{ say: () => panel.t('go'), act: () => { open(save.room!, save.at); veil = 1; play(); } }, { say: () => panel.t(sure ? 'sure' : 'again'), act: () => { if (sure) begin(); else { sure = true; panel.repaint(); } } }] : [{ say: () => panel.t('start'), act: begin }]; if (save.open > 1) l.push({ say: () => panel.t('chapters'), act: chapters }); l.push({ say: () => panel.t('settings'), act: () => settings(menu) }); panel.show(l, { keys: true });
}
function chapters(): void { leave = menu; panel.titled(false); panel.show([...CHAPTERS.slice(0, save.open).map((c, i) => ({ say: () => `${i + 1}. ${c.name[save.settings.lang === 'fr' ? 0 : 1]}`, act: () => { save.heard = save.heard.filter((h) => Number(h.replace('scene-', '').split('-')[0]) < i + 1); card(i + 1); } })), { say: () => panel.t('back'), act: menu }], { mid: true, dark: true }); }
function menuKeys(): void {
  for (const k of pressed) {
    if (panel.open) { if (k === 'ArrowDown' || k === 'KeyS') { panel.move(1); sound.play('tick'); } else if (k === 'ArrowUp' || k === 'KeyW') { panel.move(-1); sound.play('tick'); } else if (k === 'ArrowRight' || k === 'KeyD') panel.side(1); else if (k === 'ArrowLeft' || k === 'KeyA') panel.side(-1); else if (k === 'Enter' || k === 'Space' || k === 'KeyC') { sound.play('press'); panel.press(); break; } else if (k === 'Escape' || k === 'Pause') { leave?.(); break; } }
    else if (mode === 'scene' || (mode === 'last' && lines === EPILOGUE && at === 0)) { if (k === 'Escape' || k === 'Pause') { at = lines.length; if (sceneRoom === '4-6') { show.cast.train = 2; world.train = 15.5; } hushed(); break; } if (/Enter|Space|KeyC|KeyX|KeyJ|Shift|KeyK|Arrow(Right|Down)/.test(k)) { if (!panel.told) panel.tellAll(); else if (since > 0.25) say(); break; } }
    else if (mode === 'card') { if (cardFor > 1.1) cardFor = 9; break; }
    else if (mode === 'play' && (k === 'Escape' || k === 'KeyP' || k === 'Pause')) { pause(); break; } else if (mode === 'over' && overFor > 1.5) { title(); break; }
  }
  pressed.clear();
}

/* one picture */
function run(dt: number, i: Input): void {
  clock += dt; panel.step(dt); if (mode === 'over') overFor += dt; if (mode === 'pause') return;
  // nothing appears before it is entirely drawn
  if (mode === 'card') { cardFor += dt; const ok = show.ready(3); if (cardFor > 4.2 && ok) { waiting = false; panel.uncard(); veil = 1; play(); panel.where(world.room.name[save.settings.lang === 'fr' ? 0 : 1]); } return; }
  if (waiting) { if (!show.ready(6)) { show.step(world, world.me.x, world.me.y, STILL, 0); return; } waiting = false; panel.loading(null); }
  if (mode === 'play') { save.seconds += dt; listen(dt); if (!leaving && !waiting) mayTalk(); } if (mode === 'scene' || mode === 'last') actors(dt); if (mode === 'last') lastStep(dt);
  if (show.cast.train === 1) { const d = 15.5 - world.train; world.train += Math.min(d, Math.max(0.25, Math.min(11, d * 1.15)) * dt); if (d < 0.05) show.cast.train = 2; }
  if (freeze > 0) freeze -= dt; else owed += dt;
  while (owed >= STEP) { px = world.me.x; py = world.me.y; if (!leaving) world.step(mode === 'play' ? i : STILL); owed -= STEP; if (world.done) leaving = true; }
  for (const e of world.events) { show.event(e); sound.event(e); if (e.type === 'die') { eye.hit(0.75); save.falls++; } else if (e.type === 'burst') eye.hit(0.22 * (e.power ?? 1)); else if (e.type === 'land' && (e.power ?? 0) > 17) eye.hit(0.25); else if (e.type === 'back') { px = world.me.x; py = world.me.y; if (world.room.slide) eye.cut(world, chalk.wide); } else if (e.type === 'box') { remember(); } else if (e.type === 'hit') { eye.hit(0.8); freeze = 0.09; const b = world.boss; if (b && !b.won) panel.say(BOSS_WORDS.left[save.settings.lang][b.need - b.hits], 2.4, true); else panel.quiet(); } else if (e.type === 'strike') eye.hit(0.4); else if (e.type === 'crack') eye.hit(0.3); else if (e.type === 'caught') eye.hit(0.5); } world.events.length = 0;
  if (leaving && mode === 'play') { veil = Math.min(1, veil + dt * 4.2); if (veil >= 1) next(); } else veil = Math.max(0, veil - dt * 1.9);
  const a = Math.min(1, owed / STEP), x = Math.hypot(world.me.x - px, world.me.y - py) > 2 ? world.me.x : px + (world.me.x - px) * a, y = Math.hypot(world.me.x - px, world.me.y - py) > 2 ? world.me.y : py + (world.me.y - py) * a;
  show.step(world, x, y, i, dt, pose(), mode === 'last' ? 'glad' : undefined); show.hare.letter = (mode === 'title' && clock % 14 > 10.5) || handed; if (mode !== 'title') eye.step(world, x, y, chalk.wide, dt, save.settings.shake); if (world.room.slide && world.sliding && world.me.alive) eye.hit(dt * 1.5);
  lean(dt); sound.follow(world, show.under, dt);
}
/** The picture comes nearer when people talk. `near` goes from 0 to 1. */
let near = 0; const spot = { x: 0, y: 0 }; const ZOOM = 0.45;
function lean(dt: number): void { const on = (mode === 'scene' || mode === 'last') && lines.length > 0; near = Math.max(0, Math.min(1, near + (on ? dt * 1.1 : -dt * 2.2))); if (!on) return; const o = show.cast.list[0] ?? (world.boss?.won ? world.boss : null), z = 1 + ZOOM, h = 7.2 - 7.2 / z, w = chalk!.wide / 2 * (1 - 1 / z), X = o ? (o.x + world.me.x) / 2 : world.me.x, Y = world.me.y - 2.55, tx = Math.max(eye.out.x - w, Math.min(eye.out.x + w, X)), ty = Math.max(eye.out.y - h, Math.min(eye.out.y + h, Y)); if (near < 0.05) { spot.x = tx; spot.y = ty; } spot.x += (tx - spot.x) * Math.min(1, dt * 2); spot.y += (ty - spot.y) * Math.min(1, dt * 2); }
const zoomed = () => { const e = near * near * (3 - 2 * near), z = 1 + ZOOM * e; return { z, x: eye.out.x + (spot.x - eye.out.x) * e, y: eye.out.y + (spot.y - eye.out.y) * e }; };
const pose = (): Act | undefined => (mode === 'title' ? (clock % 14 > 10.5 ? 'read' : 'stand') : mode === 'scene' && world.me.ground ? (handed ? 'read' : 'stand') : undefined);
const look = () => { if (mode === 'card') { show.card(cardN, cardFor, clock); chalk.end({ fade: cardFor > 3.8 ? Math.max(0, 1 - (cardFor - 3.8) * 2.6) : Math.min(1, cardFor * 2), under: 0, flash: 0 }); return; } show.draw(world, eye.out, clock, save.settings.calm); chalk.end({ fade: 1 - veil, under: show.under, flash: 0, close: mode === 'play' && world.room.watch ? Math.min(1, world.seen * 1.05) : 0, at: { x: show.hare.b.x, y: show.hare.b.y - 0.6 }, zoom: zoomed().z, to: zoomed() }); };
const counter = q.has('fps') || /fps/.test(location.hash) ? document.createElement('div') : null; if (counter) { counter.style.cssText = 'position:fixed;right:14px;bottom:10px;font:600 13px system-ui;color:#cfe3ea;opacity:.8;font-variant-numeric:tabular-nums'; document.body.append(counter); }
const pace = createPace((s) => { scale = s; fit(); }, scale); let before = 0, shown = 0;
function frame(now: number): void { const real = (now - before) / 1000, dt = Math.min(0.05, real || 0); before = now; if (!waiting) pace.frame(real); const i = hand(); menuKeys(); run(dt, i); look(); if (counter && now - shown > 500) { shown = now; counter.textContent = `${Math.round(pace.fps)} images/s · ${canvas.width} × ${canvas.height}`; } requestAnimationFrame(frame); }

if (chalk) {
  addEventListener('resize', fit);
  if (scripted) {
    // for checks: given keys for given seconds, then one picture
    if (q.has('title')) title(); else { mode = 'play'; panel.loading(null); open(q.get('room') ?? '1-1', q.has('x') ? { x: Number(q.get('x')), y: Number(q.get('y')) } : null, false); } while (!show.ready(999)); waiting = false; veil = 0; if (q.has('card')) { card(Number(q.get('card'))); cardFor = 2; } if (q.has('last')) { last(); while (!show.ready(999)); waiting = false; veil = 0; }
    Object.assign(window, { ready: true, world: () => world, openRoom: (id: string) => { open(id); }, glance(x: number) { eye.out.x = Math.max(chalk.wide / 2, Math.min(world.room.cols - chalk.wide / 2, x)); eye.out.y = world.room.rows - 7.2; look(); }, quick(steps: [number, Partial<Input> | ((w: World) => Input)][]) { for (const [s, i] of steps) for (let k = 0; k < Math.round(s * 60); k++) { menuKeys(); run(1 / 60, typeof i === 'function' ? i(world) : { ...STILL, ...i }); while (waiting) run(1 / 60, STILL); } look(); const m = world.me; return { room: world.room.id, x: +m.x.toFixed(2), y: +m.y.toFixed(2), vx: +m.vx.toFixed(1), vy: +m.vy.toFixed(1), swim: m.swim, alive: m.alive, mode }; } }); look();
  } else { panel.loading(panel.t('load')); title(); requestAnimationFrame(frame); }
}
