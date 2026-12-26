// The order of things: title, room, pause, next room. Rules, picture, sound and words live in their own folders.
import { createChalk } from './chalk/index.ts';
import { createCamera } from './play/camera.ts';
import { createPace } from './play/pace.ts';
import { createShow } from './play/show.ts';
import { keep, loadSave, newGame } from './play/save.ts';
import { CHAPTERS, chapterOf, READY, ROOMS, WORDS } from './rooms/index.ts';
import { createStage } from './play/stage.ts';
import { count, lettersOf, TO } from './play/post.ts';
import { porchOf } from './play/story.ts';
import { createPost } from './ui/post.ts';
import type { Act } from './hare/hare.ts';
import { createWorld, STEP, STILL, type Input, type World } from './sim/world.ts';
import { createSound } from './sound/index.ts';
import { createPanel, type Choice } from './ui/panel.ts';

const q = new URLSearchParams(location.search), scripted = q.has('script'), save = loadSave(), panel = createPanel(save.settings);
const canvas = document.createElement('canvas'); document.getElementById('game')!.append(canvas);
const chalk = (() => { try { return createChalk(canvas); } catch (e) { console.error(e); panel.loading(panel.t('broken')); return null; } })()!;
type Mode = 'title' | 'play' | 'pause' | 'over' | 'scene' | 'card' | 'post'; let mode: Mode = 'title', scale = Number(q.get('scale') ?? 1);
function fit(): void { const d = Math.min(devicePixelRatio || 1, 2), w = Math.max(320, Math.round(innerWidth * d)), h = Math.max(180, Math.round(innerHeight * d)), k = Math.min(1, Math.sqrt((2560 * 1440) / (w * h))) * scale; canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); chalk.size(canvas.width, canvas.height); }
if (chalk) fit(); const show = chalk && createShow(chalk), eye = createCamera(), post = chalk && createPost(chalk, () => save), sound = createSound(save.settings);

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
    [b(0), b(1), b(9), b(12), b(13), b(14), b(15)].forEach((v, i) => { if (v && !was[i] && (panel.open || mode === 'post' || i === 2 || (i === 0 && mode !== 'play'))) pressed.add(['Enter', 'Escape', 'Pause', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'][i]); was[i] = v; }); const a = Math.abs(p.axes[1]) > 0.6 ? Math.sign(p.axes[1]) : 0; if (a && a !== axis && (panel.open || mode === 'post')) pressed.add(a > 0 ? 'ArrowDown' : 'ArrowUp'); axis = a;
  }
  return held;
}

/* rooms */
let world!: World, veil = 1, leaving = false, owed = 0, clock = 0, px = 0, py = 0, still = 0, waiting = false, freeze = 0;
function open(id: string, at?: { x: number; y: number } | null, name = true): void { const R = ROOMS.find((r) => r.id === id) ?? ROOMS[0]; world = createWorld(R, at ?? R.start, save.taken); show.load(R); show.snap(world); eye.cut(world, chalk.wide); stage.load(); near = 0; if (!save.seen.includes(R.id)) save.seen.push(R.id); px = world.me.x; py = world.me.y; owed = 0; still = 0; waiting = true; leaving = false; if (name) panel.where(R.name[save.settings.lang === 'fr' ? 0 : 1]); sound.room(R); }
function remember(): void { save.room = world.room.id; save.at = { ...world.at }; save.taken = [...world.taken]; keep(save); }
function next(): void { const i = ROOMS.indexOf(world.room); world.taken.forEach((t) => { if (!save.taken.includes(t)) save.taken.push(t); }); if (i + 1 >= ROOMS.length) return last(); const n = ROOMS[i + 1], c = chapterOf(n.id); if (c > READY && !q.has('all')) { mode = 'over'; overFor = 0; remember(); panel.over([panel.t('soon'), panel.t('soonMore')]); return; } if (c !== chapterOf(world.room.id)) return card(c); open(n.id); remember(); }
/** Between two chapters. The next room is drawn while one looks at the letter. */
let cardFor = 0, cardN = 1; function card(c: number): void { mode = 'card'; cardFor = 0; cardN = c; save.open = Math.max(save.open, c); open(CHAPTERS[c - 1].first, null, false); remember(); veil = 0; panel.hush(); panel.titled(false); panel.hide(); panel.card(`${panel.t('chapter')} ${c}`, CHAPTERS[c - 1].name[save.settings.lang === 'fr' ? 0 : 1]); sound.card(c); }
/* people */
const stage = createStage({ show, panel, sound, save, world: () => world, eye: () => zoomed(), end: over });
/** The end of the round, whatever way one got there. */
function last(): void { open(ROOMS[ROOMS.length - 1].id, null, false); const p = porchOf(world); open(world.room.id, { x: Math.max(1, Math.min(world.room.cols - 1, p.x + p.s * 4.6)), y: p.y }, false); world.me.face = -p.s as 1 | -1; show.snap(world); mode = 'play'; veil = 1; }
function over(): void { mode = 'over'; const all = ROOMS.reduce((n, r) => n + r.things.filter((t) => t.kind === 'letter').length, 0); const eight = TO.filter((_, i) => count(save, i + 1).given > 0).length; save.room = null; save.at = null; save.done = true; save.open = CHAPTERS.length; keep(save); const mn = Math.floor(save.seconds / 60), sec = String(Math.floor(save.seconds % 60)).padStart(2, '0'); panel.over([panel.t('end'), panel.t(eight === 8 ? 'endAll' : 'endMore'), `${panel.t('letters')} : ${save.taken.length} / ${all}   ·   ${panel.t('falls')} : ${save.falls}   ·   ${panel.t('time')} : ${mn}:${sec}`]); overFor = 0; }
let overFor = 0; function said(): void { mode = 'play'; pressed.clear(); }
function listen(dt: number): void { still = world.me.ground && Math.abs(world.me.vx) < 0.5 ? still + dt : 0; if (still < 0.45) return; for (const w of WORDS) { const k = `${w.room}-${w.x}`; if (w.room !== world.room.id || world.me.x < w.x || world.me.x > w.to || save.heard.includes(k)) continue; save.heard.push(k); panel.say(w[save.settings.lang], 5.2); return; } }

/* menus */
let leave: (() => void) | null = null; const pct = (v: number) => `${Math.round(v * 100)} %`, turn = (v: number, d: number) => { const n = Math.round((v + d * 0.1) * 10) / 10; return n > 1.01 ? 0 : n < -0.01 ? 1 : n; };
function settings(back: () => void): void {
  const s = save.settings, yes = (v: boolean) => panel.t(v ? 'on' : 'off'), out = () => { keep(save); back(); }; leave = out; panel.titled(false);
  panel.show([{ say: () => panel.t('music'), value: () => pct(s.music), side: (d) => { s.music = turn(s.music, d); sound.level(); } }, { say: () => panel.t('effects'), value: () => pct(s.effects), side: (d) => { s.effects = turn(s.effects, d); sound.level(); sound.play('box'); } }, { say: () => panel.t('shake'), value: () => yes(s.shake), side: () => { s.shake = !s.shake; } }, { say: () => panel.t('calm'), value: () => yes(s.calm), side: () => { s.calm = !s.calm; } }, { say: () => panel.t('lang'), value: () => panel.t('name'), side: () => { s.lang = s.lang === 'fr' ? 'en' : 'fr'; } }, { say: () => panel.t('full'), act: () => { if (document.fullscreenElement) void document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); } }, { say: () => panel.t('back'), act: out }], { mid: true, dark: true, keys: true });
}
function pause(): void { mode = 'pause'; leave = play; sound.hush(true); panel.show([{ say: () => panel.t('resume'), act: play }, { say: () => panel.t('post'), act: () => { save.taken = [...world.taken]; mail(pause); } }, { say: () => panel.t('retry'), act: () => { open(world.room.id, world.at, false); veil = 1; play(); } }, { say: () => panel.t('settings'), act: () => settings(pause) }, { say: () => panel.t('title'), act: () => { remember(); title(); } }], { mid: true, dark: true, keys: true }); }
function mail(back: () => void): void { panel.titled(false); panel.hide(); mode = 'post'; leave = () => { post.hide(); back(); }; post.show(() => leave?.()); }
function play(): void { mode = 'play'; leave = null; panel.titled(false); panel.hide(); pressed.clear(); sound.hush(false); }
function title(): void { mode = 'title'; panel.quiet(); panel.uncard(); panel.hide(); open(ROOMS[0].id, { x: 11.9, y: 11 }, false); eye.cam.x = eye.out.x = chalk.wide / 2; veil = 1; menu(); }
function menu(): void {
  leave = null; let sure = false; panel.titled(true); const begin = () => { newGame(save); keep(save); card(1); };
  const l: Choice[] = save.room ? [{ say: () => panel.t('go'), act: () => { open(save.room!, save.at); veil = 1; play(); } }, { say: () => panel.t(sure ? 'sure' : 'again'), act: () => { if (sure) begin(); else { sure = true; panel.repaint(); } } }] : [{ say: () => panel.t('start'), act: begin }]; if (save.open > 1) l.push({ say: () => panel.t('chapters'), act: chapters }, { say: () => panel.t('post'), act: () => mail(() => { mode = 'title'; menu(); }) }); l.push({ say: () => panel.t('settings'), act: () => settings(menu) }); panel.show(l, { keys: true });
}
/** Rooms where he has been, and letters, for one chapter. */
const sofar = (c: number): string => { const l = ROOMS.filter((r) => chapterOf(r.id) === c), n = count(save, c); return `${l.filter((r) => save.seen.includes(r.id)).length} / ${l.length} ${panel.t('rooms')}   ·   ${n.found} / ${n.all} ${panel.t('mail')}`; };
function chapters(): void { leave = menu; panel.titled(false); const replay = (c: number) => { save.heard = save.heard.filter((h) => Number(h.replace('scene-', '').split('-')[0]) < c); card(c); }; panel.show([...CHAPTERS.slice(0, save.open).map((c, i) => ({ say: () => `${i + 1}. ${c.name[save.settings.lang === 'fr' ? 0 : 1]}`, more: () => sofar(i + 1), act: () => replay(i + 1) })), { say: () => panel.t('back'), act: menu }], { mid: true, dark: true, two: save.open > 4 }); }
function menuKeys(): void {
  for (const k of pressed) {
    if (mode === 'post') { const d = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[k]; if (d) { post.move(d[0], d[1]); sound.play('tick'); } else if (/Escape|Enter|Space|Pause|KeyC/.test(k)) { sound.play('press'); leave?.(); break; } continue; }
    if (panel.open) { if (k === 'ArrowDown' || k === 'KeyS') { panel.move(1); sound.play('tick'); } else if (k === 'ArrowUp' || k === 'KeyW') { panel.move(-1); sound.play('tick'); } else if (k === 'ArrowRight' || k === 'KeyD') panel.side(1); else if (k === 'ArrowLeft' || k === 'KeyA') panel.side(-1); else if (k === 'Enter' || k === 'Space' || k === 'KeyC') { sound.play('press'); panel.press(); break; } else if (k === 'Escape' || k === 'Pause') { leave?.(); break; } }
    else if (mode === 'scene') { if (k === 'Escape' || k === 'Pause') { stage.skip(); if (!stage.on) said(); break; } if (/Enter|Space|KeyC|KeyX|KeyJ|Shift|KeyK|Arrow(Right|Down)/.test(k)) { stage.press(); break; } }
    else if (mode === 'card') { if (cardFor > 1.1) cardFor = 9; break; }
    else if (mode === 'play' && (k === 'Escape' || k === 'KeyP' || k === 'Pause')) { pause(); break; } else if (mode === 'over' && overFor > 1.5) { title(); break; }
  }
  pressed.clear();
}

/* one picture */
function run(dt: number, i: Input): void {
  clock += dt; panel.step(dt); if (mode === 'over') overFor += dt; if (mode === 'pause') return; if (mode === 'post') { post.step(dt); return; }
  // nothing appears before it is entirely drawn
  if (mode === 'card') { cardFor += dt; const ok = show.ready(3); if (cardFor > 4.2 && ok) { waiting = false; panel.uncard(); veil = 1; play(); panel.where(world.room.name[save.settings.lang === 'fr' ? 0 : 1]); } return; }
  if (waiting) { if (!show.ready(6)) { show.step(world, world.me.x, world.me.y, STILL, 0); return; } waiting = false; panel.loading(null); }
  if (mode === 'play') { save.seconds += dt; listen(dt); if (!leaving && stage.ask()) mode = 'scene'; } if (mode === 'play' || mode === 'scene') if (stage.step(dt) && mode === 'scene') said();
  if (freeze > 0) freeze -= dt; else owed += dt;
  while (owed >= STEP) { px = world.me.x; py = world.me.y; if (!leaving) world.step(mode === 'play' ? i : mode === 'scene' ? stage.input : STILL); owed -= STEP; if (world.done) leaving = true; }
  for (const e of world.events) { show.event(e); sound.event(e); if (e.type === 'die') { eye.hit(0.75); save.falls++; } else if (e.type === 'burst') eye.hit(0.22 * (e.power ?? 1)); else if (e.type === 'land' && (e.power ?? 0) > 17) eye.hit(0.25); else if (e.type === 'back') { px = world.me.x; py = world.me.y; if (world.room.slide) eye.cut(world, chalk.wide); } else if (e.type === 'box') { remember(); } else if (e.type === 'hit') { eye.hit(0.8); freeze = 0.09; panel.quiet(); } else if (e.type === 'strike') eye.hit(0.4); else if (e.type === 'crack') eye.hit(0.3); else if (e.type === 'caught') eye.hit(0.5); } world.events.length = 0;
  if (leaving && mode === 'play') { veil = Math.min(1, veil + dt * 4.2); if (veil >= 1) next(); } else veil = Math.max(0, veil - dt * 1.9);
  const a = Math.min(1, owed / STEP), x = Math.hypot(world.me.x - px, world.me.y - py) > 2 ? world.me.x : px + (world.me.x - px) * a, y = Math.hypot(world.me.x - px, world.me.y - py) > 2 ? world.me.y : py + (world.me.y - py) * a;
  show.step(world, x, y, mode === 'scene' ? stage.input : i, dt, pose(), stage.finale ? 'glad' : undefined); show.hare.letter = (mode === 'title' && clock % 14 > 10.5) || (mode === 'scene' && stage.handed); if (mode !== 'title') eye.step(world, x, y, chalk.wide, dt, save.settings.shake); if (world.room.slide && world.sliding && world.me.alive) eye.hit(dt * 1.5);
  lean(dt); sound.follow(world, show.under, dt);
}
/** The picture comes nearer when people talk. `near` goes from 0 to 1. */
let near = 0, pan = 0; const spot = { x: 0, y: 0, z: 0.45 };
function lean(dt: number): void { const on = (mode === 'scene' && (stage.on || stage.finale)) || (mode === 'over' && stage.finale); near = Math.max(0, Math.min(1, near + (on ? dt * 1.1 : -dt * 2.2))); if (!on) return; const f = stage.focus; if (stage.finale) { const half = chalk!.wide / 2, goal = world.room.cols < half * 2 ? world.room.cols / 2 : Math.max(half, Math.min(world.room.cols - half, f.x)); if (near < 0.05) pan = eye.out.x; pan += (goal - pan) * Math.min(1, dt * 1.4); eye.out.x = pan; } const z = 1 + spot.z, h = 7.2 - 7.2 / z, half = chalk!.wide / 2, w = half * (1 - 1 / z), cx = eye.out.x, tx = Math.max(cx - w, Math.min(cx + w, f.x)), ty = Math.max(eye.out.y - h, Math.min(eye.out.y + h, f.y)); if (near < 0.05) { spot.x = tx; spot.y = ty; spot.z = f.z; } const k = Math.min(1, dt * 2); spot.x += (tx - spot.x) * k; spot.y += (ty - spot.y) * k; spot.z += (f.z - spot.z) * k; spot.x = Math.max(cx - w, Math.min(cx + w, spot.x)); spot.y = Math.max(eye.out.y - h, Math.min(eye.out.y + h, spot.y)); }
const zoomed = () => { const e = near * near * (3 - 2 * near), z = 1 + spot.z * e; return { z, x: eye.out.x + (spot.x - eye.out.x) * e, y: eye.out.y + (spot.y - eye.out.y) * e }; };
const pose = (): Act | undefined => (mode === 'title' ? (clock % 14 > 10.5 ? 'read' : 'stand') : mode === 'scene' && world.me.ground && !stage.input.x ? (stage.handed ? 'read' : 'stand') : undefined);
const look = () => { if (mode === 'post') { post.draw(clock); return; } if (mode === 'card') { show.card(cardN, cardFor, clock); chalk.end({ fade: cardFor > 3.8 ? Math.max(0, 1 - (cardFor - 3.8) * 2.6) : Math.min(1, cardFor * 2), under: 0, flash: 0 }); return; } show.draw(world, eye.out, clock, save.settings.calm); for (const g of stage.glows) chalk.glow(...g); chalk.end({ fade: 1 - veil, under: show.under, flash: 0, close: mode === 'play' && world.room.watch ? Math.min(1, world.seen * 1.05) : 0, at: { x: show.hare.b.x, y: show.hare.b.y - 0.6 }, zoom: zoomed().z, to: zoomed() }); };
const counter = q.has('fps') || /fps/.test(location.hash) ? document.createElement('div') : null; if (counter) { counter.style.cssText = 'position:fixed;right:14px;bottom:10px;font:600 13px system-ui;color:#cfe3ea;opacity:.8;font-variant-numeric:tabular-nums'; document.body.append(counter); }
const pace = createPace((s) => { scale = s; fit(); }, scale); let before = 0, shown = 0;
function frame(now: number): void { const real = (now - before) / 1000, dt = Math.min(0.05, real || 0); before = now; if (!waiting) pace.frame(real); const i = hand(); menuKeys(); run(dt, i); look(); if (counter && now - shown > 500) { shown = now; counter.textContent = `${Math.round(pace.fps)} images/s · ${canvas.width} × ${canvas.height}`; } requestAnimationFrame(frame); }

if (chalk) {
  addEventListener('resize', fit);
  if (scripted) {
    // for checks: given keys for given seconds, then one picture
    if (q.has('title')) title(); else { mode = 'play'; panel.loading(null); open(q.get('room') ?? '1-1', q.has('x') ? { x: Number(q.get('x')), y: Number(q.get('y')) } : null, false); } while (!show.ready(999)); waiting = false; veil = 0; if (q.has('card')) { card(Number(q.get('card'))); cardFor = 2; } if (q.has('last')) { const k = q.get('last'); if (k === 'none' || k === 'some' || k === 'all') stage.everybody(k); last(); while (!show.ready(999)); waiting = false; veil = 0; }
    Object.assign(window, { ready: true, mail: () => mail(title), chapters, pause, menu, letters: CHAPTERS.map((_, c) => lettersOf(c + 1)), world: () => world, cast: show.cast, save, stage, openRoom: (id: string) => { open(id); }, glance(x: number, y = world.room.rows - 7.2) { eye.out.x = Math.max(chalk.wide / 2, Math.min(world.room.cols - chalk.wide / 2, x)); eye.out.y = y; look(); }, quick(steps: [number, Partial<Input> | ((w: World) => Input)][]) { for (const [s, i] of steps) for (let k = 0; k < Math.round(s * 60); k++) { menuKeys(); run(1 / 60, typeof i === 'function' ? i(world) : { ...STILL, ...i }); while (waiting) run(1 / 60, STILL); } look(); const m = world.me; return { room: world.room.id, x: +m.x.toFixed(2), y: +m.y.toFixed(2), vx: +m.vx.toFixed(1), vy: +m.vy.toFixed(1), swim: m.swim, alive: m.alive, mode }; } }); look();
  } else { panel.loading(panel.t('load')); title(); requestAnimationFrame(frame); }
}
