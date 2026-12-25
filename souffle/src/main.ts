// The loop, and the order of things: title, scene, play, pause. It owns nothing but the order: rules, picture, sound and words have their own folders.
import { STEP, type Input, type RoomSpec } from './core/types.ts';
import { createCamera } from './core/camera.ts';
import { keep, loadSave, newGame } from './core/save.ts';
import { createPace } from './core/pace.ts';
import { createStage } from './core/stage.ts';
import { shop } from './core/shop.ts';
import { TRIAL } from './core/trial.ts';
import { createSim, T, type World } from './sim/index.ts';
import { createRenderer, type Film, type Place } from './render/index.ts';
import { placeFor } from './render/places/index.ts';
import { Mesh } from './render/mesh.ts';
import { Tubes } from './render/tubes.ts';
import { createBody } from './actors/goutte.ts';
import { createThings } from './actors/things.ts';
import { ROOMS } from './levels/index.ts';
import { line, LINES, type Line } from './story/lines.ts';
import { SCENES, type Scene } from './story/scenes.ts';
import { drawTitle } from './ui/title.ts';
import { createPanel, type Choice } from './ui/panel.ts';

const q = new URLSearchParams(location.search), scripted = q.has('script');
const save = loadSave(), rooms = new Map<string, RoomSpec>([TRIAL, ...ROOMS].map((r) => [r.id, r]));
const panel = createPanel(save.settings);
const canvas = document.createElement('canvas');
document.getElementById('game')!.append(canvas);
const made = (() => { try { return createRenderer(canvas); } catch (e) { console.error(e); return null; } })();
if (!made) panel.loading(panel.t('broken'));
const picture = made!;
const eye = createCamera(), body = createBody(), things = createThings();
const film: Film = { fade: 1, veil: [0.012, 0.01, 0.012], exposure: 1, flash: 0 };

/* ------------------------------------------------------------ the hand */
const keys = new Set<string>(), pressed = new Set<string>();
addEventListener('keydown', (e) => { if (!e.repeat) pressed.add(e.code); keys.add(e.code); if (/Arrow|Space|Tab/.test(e.code)) e.preventDefault(); });
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); if (mode === 'play' && !scripted) pause(); });
addEventListener('pointerdown', () => { if (mode === 'title' && !panel.open) pressed.add('Enter'); });
const held: Input = { x: 0, y: 0, jump: false, turn: false }, still: Input = { x: 0, y: 0, jump: false, turn: false };
const any = (...k: string[]) => k.some((c) => keys.has(c));
const padWas: boolean[] = []; let axisWas = 0;
function hand(): Input {
  held.x = (any('ArrowRight', 'KeyD') ? 1 : 0) - (any('ArrowLeft', 'KeyA') ? 1 : 0);
  held.y = (any('ArrowDown', 'KeyS') ? 1 : 0) - (any('ArrowUp', 'KeyW') ? 1 : 0);
  held.jump = any('Space', 'KeyC'); held.turn = any('ShiftLeft', 'ShiftRight', 'KeyX');
  const pad = navigator.getGamepads?.().find((p) => p?.connected);
  if (pad) {
    const dead = (v: number) => (Math.abs(v) < 0.28 ? 0 : v), b = (i: number) => !!pad.buttons[i]?.pressed;
    held.x ||= dead(pad.axes[0]) || Number(b(15)) - Number(b(14)); held.y ||= dead(pad.axes[1]) || Number(b(13)) - Number(b(12));
    held.jump ||= b(0); held.turn ||= b(2) || b(1) || b(7);
    const now = [b(0), b(1), b(9), b(12), b(13)], names = ['Enter', 'Escape', 'Pause', 'ArrowUp', 'ArrowDown'];
    now.forEach((v, i) => { if (v && !padWas[i] && (panel.open || mode === 'title' || i === 2)) pressed.add(i === 1 && !panel.open ? '' : names[i]); padWas[i] = v; });
    const ax = Math.abs(pad.axes[1]) > 0.6 ? Math.sign(pad.axes[1]) : 0; if (ax && ax !== axisWas && panel.open) pressed.add(ax > 0 ? 'ArrowDown' : 'ArrowUp'); axisWas = ax;
  }
  return held;
}

/* ------------------------------------------------------------ rooms */
let world!: World, place!: Place, seen = 0, /** The room the renderer holds; '' for a made-up set. */ standing = '';
type Mode = 'title' | 'scene' | 'play' | 'pause';
let mode: Mode = 'title';

function open(id: string, at?: { x: number; y: number }, fresh = false): void {
  const room = rooms.get(id) ?? rooms.get(ROOMS[0]?.id ?? TRIAL.id)!;
  world = createSim(room, at, { from: fresh ? undefined : world, taken: save.taken[room.id] });
  if (fresh) world.me.tints.push(...save.tints);
  place = placeFor(room);
  picture.room(world.cells, world.cols, world.rows, place); standing = room.id;
  seen = world.cellsVersion; things.room(world); body.snap(); eye.cut(world);
  stillFor = 0; pending = null;
}

/* ------------------------------------------------------------ words */
let stillFor = 0, pending: { id: string; at: number } | null = null, talk = 0;
function speak(l: Line): void { panel.say(l[save.settings.lang], l.hold); talk = l.hold; if (l.then) pending = { id: l.then.id, at: l.hold + l.then.after }; }
/** Lines wait for her to stand still, in the right place, and are said once. */
function listen(dt: number): void {
  const me = world.me;
  stillFor = me.alive && (me.grounded || me.cling) && Math.hypot(me.vx, me.vy) < 1.2 ? stillFor + dt : 0;
  talk = Math.max(0, talk - dt);
  if (pending) { pending.at -= dt; if (pending.at <= 0) { const l = line(pending.id); pending = null; speak(l); } return; }
  if (talk > 0) return;
  for (const l of LINES) {
    const w = l.when;
    if (!w || w.room !== world.room.id || stillFor < w.still || save.heard.includes(l.id)) continue;
    if (w.zone && !(me.x >= w.zone.x && me.x <= w.zone.x + w.zone.w && me.y >= w.zone.y && me.y <= w.zone.y + w.zone.h)) continue;
    save.heard.push(l.id); speak(l);
  }
}

/* ------------------------------------------------------------ scenes */
let current: Scene | null = null, holding = 0;
/** Nothing at all, for the first breath: only what gives its own light is seen. */
const dark = (): Place => ({ mesh: new Mesh(), glass: new Tubes(), lamps: [], sky: [0, 0, 0], ground: [0, 0, 0], mist: [0.004, 0.003, 0.003] });
const stage = createStage(shop, {
  set(where) { if (typeof where === 'object') { if (standing !== where.room) open(where.room, undefined, true); } else { standing = ''; place = where === 'dark' ? dark() : placeFor({ ...ROOMS[0], id: `set-${where}`, place: where, map: ['..'], exits: [], things: [], start: { x: 0, y: 0 }, name: ['', ''], chapter: 1 }); picture.room(new Uint8Array(2), 2, 1, place); } },
  sound() {},
  line: (id) => speak(line(id)),
  end() {
    const s = current!; current = null; panel.skip(0); if (!save.seen.includes(s.id)) save.seen.push(s.id);
    if (!rooms.has(s.next.room)) { save.room = null; save.at = null; keep(save); standing = ''; title(); titled = 0; veil = 1; panel.say(panel.t('tobe'), 6); return; }
    open(rooms.has(s.next.room) ? s.next.room : ROOMS[0].id, s.next.at, true);
    world.me.heat = s.next.heat; world.me.warmth = s.next.heat === 'hot' ? 1 : 0; world.soft = s.next.heat === 'hot';
    if (s.next.seamless) { eye.cam.x = stage.cam.x; eye.cam.y = stage.cam.y; } else veil = 1;
    mode = 'play'; remember();
  },
});
function show(id: string): void { current = SCENES.find((s) => s.id === id)!; mode = 'scene'; holding = -1; panel.hide(); stage.start(current); }

/* ------------------------------------------------------------ save and menus */
function remember(): void { save.room = world.room.id; save.at = { x: world.me.x, y: world.me.y }; save.heat = world.me.heat; save.tints = [...world.me.tints]; keep(save); }
const pct = (v: number) => `${Math.round(v * 100)} %`;
const step = (v: number, d: number) => { const n = Math.round((v + d * 0.1) * 10) / 10; return n > 1.01 ? 0 : n < -0.01 ? 1 : n; };
function settings(goBack: () => void): void {
  inSettings = true; const back = () => { inSettings = false; goBack(); };
  const s = save.settings, yes = (v: boolean) => panel.t(v ? 'on' : 'off');
  const list: Choice[] = [
    { say: () => panel.t('music'), value: () => pct(s.music), side: (d) => { s.music = step(s.music, d); } },
    { say: () => panel.t('effects'), value: () => pct(s.effects), side: (d) => { s.effects = step(s.effects, d); } },
    { say: () => panel.t('shake'), value: () => yes(s.shake), side: () => { s.shake = !s.shake; } },
    { say: () => panel.t('calm'), value: () => yes(s.calm), side: () => { s.calm = !s.calm; } },
    { say: () => panel.t('lang'), value: () => panel.t('name'), side: () => { s.lang = s.lang === 'fr' ? 'en' : 'fr'; } },
    { say: () => panel.t('full'), act: () => { if (document.fullscreenElement) void document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); } },
    { say: () => panel.t('back'), act: () => { keep(save); back(); } },
  ];
  leaveMenu = () => { keep(save); back(); };
  panel.show(list, true, true, false);
}
let leaveMenu: (() => void) | null = null, inSettings = false;
function pause(): void {
  mode = 'pause'; leaveMenu = play;
  panel.show([{ say: () => panel.t('resume'), act: play }, { say: () => panel.t('settings'), act: () => settings(pause) }, { say: () => panel.t('title'), act: title }], true, true, true);
}
function play(): void { mode = 'play'; panel.hide(); pressed.clear(); }
function begin(): void { newGame(save); keep(save); titled = -1; if (q.has('room')) { open(q.get('room')!, undefined, true); play(); } else show('opening'); }
function resume(): void { titled = -1; open(save.room!, save.at ?? undefined, true); veil = 1; if (save.heat === 'cold') { world.me.heat = 'cold'; world.me.warmth = 0; world.soft = false; } play(); }
function title(): void {
  if (world && mode !== 'title') remember();
  mode = 'title'; titled = Math.max(titled, 0); leaveMenu = null; panel.hide();
  open(ROOMS[0]?.id ?? TRIAL.id, undefined, true);
}
function titleMenu(): void {
  leaveMenu = null; let sure = false;
  const list: Choice[] = save.room
    ? [{ say: () => panel.t('go'), act: resume }, { say: () => (sure ? panel.t('sure') : panel.t('again')), act: () => { if (sure) begin(); else { sure = true; panel.repaint(); } } }]
    : [{ say: () => panel.t('start'), act: begin }];
  list.push({ say: () => panel.t('settings'), act: () => settings(titleMenu) });
  panel.show(list, false, false, true);
}
function menuKeys(): void {
  for (const k of pressed) {
    if (panel.open) {
      if (k === 'ArrowDown' || k === 'KeyS') panel.move(1); else if (k === 'ArrowUp' || k === 'KeyW') panel.move(-1);
      else if (k === 'ArrowRight' || k === 'KeyD') panel.side(1); else if (k === 'ArrowLeft' || k === 'KeyA') panel.side(-1);
      else if (k === 'Enter' || k === 'Space' || k === 'KeyC') { panel.press(); break; } else if (k === 'Escape' || k === 'Pause') { leaveMenu?.(); break; }
    } else if (mode === 'play' && (k === 'Escape' || k === 'KeyP' || k === 'Pause')) { pause(); break; }
  }
  pressed.clear();
}

/* ------------------------------------------------------------ size and pace */
let scale = Number(q.get('scale') ?? 1);
function fit(): void {
  const d = Math.min(devicePixelRatio || 1, 2), w = Math.max(320, Math.round(innerWidth * d)), h = Math.max(180, Math.round(innerHeight * d));
  canvas.width = w; canvas.height = h; canvas.style.width = '100vw'; canvas.style.height = '100vh';
  // never more points than a 1440p screen: beyond, one pays without seeing
  const k = Math.min(1, Math.sqrt((2560 * 1440) / (w * h))) * scale;
  picture.size(Math.round(w * k), Math.round(h * k));
}
addEventListener('resize', fit);
const pace = createPace((s) => { scale = s; fit(); }, scale);

/* ------------------------------------------------------------ one picture */
let titled = -1, owed = 0, clock = 0, veil = 1, going: World['leaving'] = null;
function run(dt: number, input: Input): void {
  clock += dt;
  if (titled >= 0) titled += dt;
  panel.step(dt);
  if (mode === 'scene') {
    // any key held long enough skips the scene
    const hold = keys.size > 0 || input.jump || input.turn; if (holding < 0) holding = hold ? -1 : 0; else holding = hold ? holding + dt : Math.max(0, holding - dt * 3);
    panel.skip(Math.max(0, holding) / 0.7);
    if (holding > 0.7) { panel.hush(); veil = 1; stage.stop(); } else stage.step(dt);
    veil = Math.max(0, veil - dt * 2);
    return;
  }
  if (mode === 'pause') return;
  if (mode === 'play') { save.seconds += dt; listen(dt); }
  owed += dt;
  while (owed >= STEP) { if (!going) world.step(mode === 'title' ? still : input); owed -= STEP; if (world.leaving && !going) going = world.leaving; }
  if (going) { veil = Math.min(1, veil + dt * 7); if (veil >= 1) { open(going.room, going.at); going = null; remember(); } } else veil = Math.max(0, veil - dt * 4.5);
}
function look(dt: number): void {
  const inScene = mode === 'scene', alpha = Math.min(1, owed / STEP);
  for (const e of world.events) {
    body.event(e);
    if (e.type === 'shatter' || e.type === 'shock') { eye.hit(0.8); save.deaths++; } else if (e.type === 'splat') eye.hit(e.power * 0.5); else if (e.type === 'paneBreak') eye.hit(0.45);
    else if (e.type === 'gather' || e.type === 'breath') { (save.taken[world.room.id] ??= []).push(e.what ?? ''); remember(); } else if (e.type === 'brazier') remember();
  }
  world.events.length = 0;
  if (world.cellsVersion !== seen) { seen = world.cellsVersion; picture.cells(world.cells); }
  if (inScene) {
    if (stage.shake) eye.hit(stage.shake * dt * 5);
    film.fade = stage.fade * (1 - veil); film.flash = stage.flash * (save.settings.calm ? 0.25 : 1);
    picture.draw(clock, stage.cam, null, film, (f) => stage.draw(f, place), undefined, stage);
    return;
  }
  body.step(world, alpha, mode === 'pause' ? 0 : dt); eye.step(world, alpha, mode === 'pause' ? 0 : dt, save.settings.shake);
  film.fade = Math.max(0, 1 - veil); film.flash = 0;
  picture.draw(clock, eye.out, body.hidden ? null : body.look, film, (f) => {
    things.draw(world, f, clock, dt);
    if (titled >= 0 && !inSettings) drawTitle(f, save.settings.lang, eye.out.x + 0.6, eye.out.y - 0.6, titled);
    if (!body.hidden) { const h = body.warmth; f.lamp({ x: body.x, y: body.y, z: -0.2, colour: [0.6 + 0.4 * h, 0.85 - 0.43 * h, 1 - 0.88 * h], power: 1.5 + 3.8 * h + body.look.pulse * 1.5, reach: 7 + 3 * h, haze: 0.7 }); }
  });
}

const counter = q.has('fps') || /fps/.test(location.hash) ? document.createElement('div') : null;
if (counter) { counter.style.cssText = 'position:fixed;right:14px;bottom:10px;font:600 13px system-ui;color:#cfe3ea;opacity:.75;font-variant-numeric:tabular-nums'; document.body.append(counter); }
let last = 0, shown = 0;
function turn(now: number): void {
  const real = (now - last) / 1000, dt = Math.min(0.05, real || 0);
  last = now; pace.frame(real);
  const input = hand();
  menuKeys();
  if (mode === 'title' && titled > 3.4 && !panel.open) titleMenu();
  run(dt, input); look(dt);
  if (counter && now - shown > 500) { shown = now; counter.textContent = `${Math.round(pace.fps)} images/s · ${Math.round(scale * 100)} %`; }
  requestAnimationFrame(turn);
}

if (made) {
  fit();
  if (scripted) {
    // for checks: play given keys for given seconds, then draw one picture
    mode = 'play'; open(q.get('room') ?? ROOMS[0]?.id ?? TRIAL.id, undefined, true); veil = 0;
    if (q.has('title')) { mode = 'title'; titled = 0; }
    if (q.has('scene')) show(q.get('scene')!);
    if (q.has('zoom')) eye.cam.zoom = Number(q.get('zoom'));
    Object.assign(window, {
      ready: true, world: () => world, T,
      quick(steps: [number, Partial<Input>][]) {
        for (const [s, i] of steps) {
          const input = { ...still, ...i };
          for (let k = 0; k < Math.round(s * 60); k++) { run(1 / 60, input); if (mode !== 'scene') { body.step(world, 1, 1 / 60); for (const e of world.events) body.event(e); world.events.length = 0; eye.step(world, 1, 1 / 60, false); } }
        }
        look(1 / 60);
        return { x: +world.me.x.toFixed(2), y: +world.me.y.toFixed(2), vx: +world.me.vx.toFixed(1), heat: world.me.heat, alive: world.me.alive, room: world.room.id, mode };
      },
    });
  } else { title(); requestAnimationFrame(turn); }
}
