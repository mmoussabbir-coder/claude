// One frame of the model theatre, from the back cloth to the curtain. Drawing only: nothing here changes the game.

import { drawBehindWalls } from '../boat';
import { drawCreatures } from '../creatures';
import { eachSticky } from '../sticky';
import { drawFelt } from './props2';
import { drawFallen } from '../fallen';
import { drawBoards, drawChalk, drawTeeth } from '../faceTiles';
import type { GravityRenderer } from '../../renderer';
import type { GameSimulation } from '../../simulation';
import { MAX_PARTICLES } from '../../simulation';
import { TILE_SIZE, ZONES, type RenderPipelineFlags, type Rotation, type ZoneId } from '../../types';
import { getPortalSeams, type PortalSeamLike } from './seams';
import { drawCompany, guestOf } from '../company';
import { clamp, rgbOf } from '../helpers';
import { drawPortalGuides } from '../portalGuides';
import { playerPowers, screenPowers, shotPowers } from '../powers';
import { THEATRE_POWERS } from './powers';
import { getDensity, hash, setDensity, type Ctx } from './bake';
import { GELS, INK, mix, rgba, type Gel } from './gels';
import { clearLight, lightCloth, lightPool, throwOf, type Lamp } from './light';
import { now } from './props';
import { BACK_S, NEAR_S, bakeSet, type SetPicture } from './set';
import { Stagehand } from './actor';
import { drawLegs } from './legs';
import { askChunk, forgetWalls } from './wallsAhead';
import { CHUNK, clearWalls, drawDepth, getChunk, recheckWalls, isCard, isGlass, type Chunk } from './walls';
import { doing } from '../../hitches';
import { onlyOnCard, type Glass } from '../glass';
import { letGo } from '../memory';
import { drawNameCard } from './card';
import { facesNow, frontOf, goneOf, topSide, twoFaces, type Faces, type Side } from '../faces';
import { HOUSE, MARGIN, RIGGING, backGel, bakeBackstage, gelBetween } from './backstage';
import { gelOfRoom } from './finish';
import { dropHanging, hangOne, onPainterLost, receive, setPainter, wallPainter } from './painter';
import { sceneOf } from './scenes1';

const T = TILE_SIZE;

interface Region { id: string; zone: ZoneId; localCol0: number; localRow0: number; cols: number; rows: number }

const sets = new Map<string, SetPicture>();
const hands = new WeakMap<object, Stagehand>();
export function handOfSim(sim: GameSimulation): Stagehand {
  let h = hands.get(sim);
  if (!h) {
    h = new Stagehand();
    hands.set(sim, h);
  }
  return h;
}

let turn = false;
/** The graphics card, when it lays the large pictures itself, and pixels of the canvas for one unit of the drawing. */
let glass: Glass | null = null;
let scale = 1;
/** The card that says when it is taken away. */
let heard: Glass | null = null;
let lastTiles: unknown = null;
let lastKey = '';

function regionsOf(sim: GameSimulation): Region[] {
  if (sim.continuousRegions.length > 0) return sim.continuousRegions as unknown as Region[];
  return [{ id: sim.level.id, zone: sim.level.zone, localCol0: 0, localRow0: 0, cols: sim.level.cols, rows: sim.level.rows }];
}

interface Job { key: string; gen: Generator<void, SetPicture> }
const jobs = new Map<string, Job>();
/** Given to the painters' worker, and not back yet. */
const ordered = new Set<string>();
onPainterLost(() => ordered.clear());
/** Rooms that came into view before their picture: it is lit up when it comes. */
const late = new Map<string, number>();
const LIGHT_UP = 0.45;
/** Everything is painted again: the size of the picture has changed. */
function clearSets(): void {
  clearWalls();
  forgetWalls();
  for (const s of sets.values()) letGo(s.back, s.near);
  sets.clear();
  jobs.clear();
  ordered.clear();
  late.clear();
  dropHanging(glass);
}
const keyOf = (reg: Region, viewW: number, viewH: number, side: Side = 0) =>
  // Behind the set there is one house, whatever the room.
  side ? 'back' : `${reg.id}|${reg.zone}|${reg.cols}x${reg.rows}|${Math.round(viewW)}x${Math.round(viewH)}`;

/** How many pictures are kept: a painter who works apart can be further ahead. */
const room = (): number => (twoFaces() ? 8 : 5) + (setPainter.here ? 2 : 0);
function keep(key: string, s: SetPicture): SetPicture {
  if (!sets.has(key)) glass?.expect(s.back, s.near);
  sets.delete(key);
  sets.set(key, s);
  if (sets.size > room()) {
    // The house serves behind every room: it stays.
    const oldest = [...sets.keys()].find((k) => k !== 'back')!;
    const gone = sets.get(oldest)!;
    sets.delete(oldest);
    letGo(gone.back, gone.near);
  }
  return s;
}
function jobFor(reg: Region, viewW: number, viewH: number, side: Side): Job {
  const key = keyOf(reg, viewW, viewH, side);
  let j = jobs.get(key);
  if (!j) {
    j = { key, gen: (side ? bakeBackstage : bakeSet)(reg.id, gelOfRoom(reg.id, reg.zone), reg.cols * T, reg.rows * T, viewW, viewH) };
    jobs.set(key, j);
    if (jobs.size > 4) jobs.delete(jobs.keys().next().value!);
  }
  return j;
}
/** Asks the painters for a room. False if there are none: the page does it itself. */
function order(key: string, reg: Region, viewW: number, viewH: number, side: Side, now = false): boolean {
  if (ordered.has(key)) return true;
  if (!setPainter.here || jobs.has(key)) return false;
  if (setPainter.busy >= 2 && !now) return true;
  ordered.add(key);
  setPainter.order({ set: { id: reg.id, zone: reg.zone, w: reg.cols * T, h: reg.rows * T, viewW, viewH, side } }, (d) =>
    receive(d, glass, late.has(key), (s) => {
      ordered.delete(key);
      if (sets.has(key)) letGo(s.back, s.near);
      else keep(key, s);
      if (late.has(key)) late.set(key, performance.now() / 1000);
    }));
  return true;
}
/** The picture of a room in view: normally ready; finished on the spot if nobody is at work on it. */
function setFor(reg: Region, viewW: number, viewH: number, side: Side = 0): SetPicture | null {
  const key = keyOf(reg, viewW, viewH, side);
  const had = sets.get(key);
  if (had && (glass || !onlyOnCard(had.back))) return keep(key, had);
  if (had) sets.delete(key);
  if (order(key, reg, viewW, viewH, side, true)) {
    if (!late.has(key)) late.set(key, 0);
    return null;
  }
  const j = jobFor(reg, viewW, viewH, side);
  doing('decor');
  for (;;) {
    const r = j.gen.next();
    if (r.done) {
      jobs.delete(key);
      return keep(key, r.value);
    }
  }
}
/** Works a few milliseconds on the room the camera is getting close to. */
function prepare(reg: Region, viewW: number, viewH: number, ms: number, side: Side = 0): void {
  const key = keyOf(reg, viewW, viewH, side);
  if (sets.has(key) || order(key, reg, viewW, viewH, side)) return;
  const j = jobFor(reg, viewW, viewH, side);
  const t0 = performance.now();
  do {
    const r = j.gen.next();
    if (r.done) {
      jobs.delete(key);
      keep(key, r.value);
      return;
    }
  } while (performance.now() - t0 < ms);
}

/** A room she will be carried to, that is not next door: painted ahead like the others. True once it is ready. */
export function paintAhead(sim: GameSimulation, g: { id: string }, density: number, viewW: number, viewH: number, side: Side): boolean {
  if (setDensity(density)) {
    clearSets();
  }
  const reg = regionsOf(sim).find((x) => x.id === g.id);
  if (!reg || sets.has(keyOf(reg, viewW, viewH, side))) return true;
  prepare(reg, viewW, viewH, 1.5, side);
  return false;
}

const boxOf = (x: number, y: number, w: number, h: number): [number, number, number, number] => [x * scale, y * scale, (x + w) * scale, (y + h) * scale];

export function renderStage(r: GravityRenderer, ctx: Ctx, sim: GameSimulation, viewW: number, viewH: number, flags: RenderPipelineFlags): void {
  const m = ctx.getTransform();
  if (setDensity(m.a)) clearSets();
  const levelKey = `${sim.level.id}|${sim.level.updatedAt ?? 0}`;
  if (sim.autoTileDirty || lastTiles !== sim.tiles || lastKey !== levelKey) {
    if (lastTiles !== sim.tiles || lastKey !== levelKey) {
      clearWalls();
      forgetWalls();
    }
    else recheckWalls();
    clearLight();
    lastTiles = sim.tiles;
    lastKey = levelKey;
    sim.autoTileDirty = false;
  }
  // With the card, `ctx` is the pen: glass.ink() before each thing drawn with it, and pictures go between.
  glass = r.glass && r.glass.works && r.glassOn ? r.glass : null;
  if (r.glass) r.glass.used = !!glass;
  if (glass && glass !== heard) {
    heard = glass;
    glass.onLost(clearSets);
  }
  if (glass) {
    glass.begin(ctx.canvas.width, ctx.canvas.height);
    ctx = glass.pen;
    ctx.setTransform(m);
  }
  hangOne();
  now.sim = sim;
  const hand = handOfSim(sim);
  hand.update(sim);

  const shake = flags.screenShake === false ? 0 : sim.trauma * sim.trauma * 8;
  const z = clamp(sim.cameraZoom || 1, 0.65, 2);
  const vw = viewW / z;
  const vh = viewH / z;
  // On whole pixels of the screen, not of the world: on a sharp screen a slow camera would move in steps.
  const snap = (v: number) => Math.round(v * m.a) / m.a;
  const camX = snap(sim.camera.x + (Math.random() - 0.5) * 2 * shake) + (viewW - vw) / 2;
  const camY = snap(sim.camera.y + (Math.random() - 0.5) * 2 * shake) + (viewH - vh) / 2;
  r.audioFrames.camCX = camX + vw / 2;
  r.audioFrames.halfW = Math.max(200, vw / 2);
  const faces = facesNow(sim);
  const front = gelHere(sim);
  const gel = faces ? gelNow(faces, sim.worldTime, front) : front;
  scale = m.a * z;
  const vpx = camX + vw / 2;
  const vpy = camY + vh / 2 - 30;
  const p = sim.player;

  ctx.save();
  if (z !== 1) ctx.scale(z, z);
  if (glass) glass.plain([0, 0, vw * scale, vh * scale], ...rgbOf(gel.skyDark));
  else {
    ctx.fillStyle = gel.skyDark;
    ctx.fillRect(0, 0, vw, vh);
  }

  // 1. the painted flats of each room in view, clipped to its walls
  const regs = regionsOf(sim).filter((g) => g.localCol0 * T < camX + vw && (g.localCol0 + g.cols) * T > camX && g.localRow0 * T < camY + vh && (g.localRow0 + g.rows) * T > camY);
  const paintSets = (side: Side): void => {
  if (side) {
    // The house goes on from room to room: it hangs from the place of the camera in the world, not from the rooms.
    const s = regs.length ? setFor(regs[0], viewW, viewH, 1) : null;
    if (!s) return;
    const lit = late.get('back');
    glass?.lay();
    glass?.within(regs.map((g) => boxOf(g.localCol0 * T - camX, g.localRow0 * T - camY, g.cols * T, g.rows * T)));
    ctx.save();
    ctx.beginPath();
    for (const g of regs) ctx.rect(g.localCol0 * T - camX, g.localRow0 * T - camY, g.cols * T, g.rows * T);
    ctx.clip();
    if (lit !== undefined) {
      const u = (performance.now() / 1000 - lit) / LIGHT_UP;
      if (u >= 1) late.delete('back');
      else ctx.globalAlpha = Math.max(0, u);
    }
    const gx = sim.worldCol * T + camX;
    const gy = sim.worldRow * T + camY;
    tiled(ctx, s.back, gx * BACK_S, gy * BACK_S, HOUSE, vw, vh, z);
    tiled(ctx, s.near, gx * NEAR_S, gy * NEAR_S, RIGGING, vw, vh, z);
    ctx.restore();
    glass?.lay();
    glass?.within(null);
    return;
  }
  for (const g of regs) {
    const x0 = g.localCol0 * T - camX;
    const y0 = g.localRow0 * T - camY;
    const w = g.cols * T;
    const h = g.rows * T;
    const s = setFor(g, viewW, viewH, side);
    if (!s) continue;
    const lit = late.get(keyOf(g, viewW, viewH, side));
    const dx = x0 + w / 2 - vw / 2;
    const dy = y0 + h / 2 - vh / 2;
    glass?.lay();
    glass?.within([boxOf(x0, y0, w, h)]);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();
    if (lit !== undefined) {
      const u = (performance.now() / 1000 - lit) / LIGHT_UP;
      if (u >= 1) late.delete(keyOf(g, viewW, viewH, side));
      else ctx.globalAlpha = Math.max(0, u);
    }
    layer(ctx, s.back, vw / 2 + dx * BACK_S - s.bw / 2, vh / 2 + dy * BACK_S - s.bh / 2, z);
    if (!side && g.zone === sim.level.zone && hasBeat(sim, g) && !sceneOf(g.id)) glass?.ink(), drawMetronome(ctx, sim, GELS[g.zone], vw / 2 + dx * 0.65 - w * 0.04, vh / 2 + dy * 0.65 + 330, hand.up);
    const scene = side ? null : sceneOf(g.id);
    const nearS = scene?.depth ?? NEAR_S;
    layer(ctx, s.near, vw / 2 + dx * nearS - s.nw / 2, vh / 2 + dy * nearS - s.nh / 2, z);
    if (scene?.live) {
      glass?.ink();
      ctx.save();
      ctx.translate(vw / 2 + dx * nearS, vh / 2 + dy * nearS);
      scene.live({ g: ctx, t: sim.worldTime, floor: (scene.floor * T - h / 2) * nearS, top: (scene.top * T - h / 2) * nearS, W: s.nw, H: s.nh, gel: scene.gel, mid: -dx * nearS, beat: (sim.beatPhaseOn ? 1 : -1) * Math.cos(clamp(sim.beatTimer / sim.beatPeriod, 0, 1) * Math.PI) });
      ctx.restore();
    }
    ctx.restore();
    glass?.lay();
    glass?.within(null);
  }
  drawLegs(ctx, regionsOf(sim), camX, camY, vw, vh, sim.worldTime, glass && { glass, scale });
  };
  if (!faces) paintSets(0);
  else {
    paintSets(faces.base);
    for (const w of faces.waves) {
      // An opening cut in the cloth, that grows: its card edge shows, and drops a shadow on what is behind.
      const R = frontOf(w, sim.worldTime, { x: camX, y: camY, w: vw, h: vh });
      const at = [(w.x - camX) * scale, (w.y - camY) * scale] as const;
      glass?.lay();
      ctx.save();
      if (glass) {
        glass.circle(...at, R * scale);
        glass.plain([0, 0, vw * scale, vh * scale], ...rgbOf('#f3e4c4'));
        glass.circle(...at, (R - 7) * scale);
      } else {
        ctx.beginPath();
        ctx.arc(w.x - camX, w.y - camY, R, 0, Math.PI * 2);
        ctx.fillStyle = '#f3e4c4';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(w.x - camX, w.y - camY, R - 7, 0, Math.PI * 2);
      ctx.clip();
      paintSets(w.side);
      if (glass) {
        const far = R + 28;
        const [clear, dark] = [[5 / 255, 4 / 255, 12 / 255, 0], [5 / 255, 4 / 255, 12 / 255, 0.5]] as const;
        glass.glow((w.x - camX + 8) * scale, (w.y - camY + 14) * scale, far * scale, [[0, clear], [Math.max(0, (R - 17) / far), clear], [Math.max(0.01, (R - 15) / far), dark], [1, dark]]);
      } else {
        ctx.beginPath();
        ctx.arc(w.x - camX + 8, w.y - camY + 14, R + 6, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(5,4,12,0.5)';
        ctx.lineWidth = 44;
        ctx.stroke();
      }
      ctx.restore();
      glass?.lay();
      glass?.circle(0, 0, 0);
    }
    // The other side is painted ahead, a board at a time: turning round must not wait for the painter.
    other: for (const g of regs) for (const side of [0, 1] as const) if (!sets.has(keyOf(g, viewW, viewH, side))) {
      prepare(g, viewW, viewH, 3, side);
      break other;
    }
  }

  // the nearest room out of view is painted meanwhile, one board at a time
  // It will be seen from the side she is on.
  const shown: Side = faces ? topSide(faces) : 0;
  let next: Region | null = null;
  let nextSide = shown;
  // Then from the other side: she may turn round as soon as she is in.
  let held = regs.length * (faces ? 2 : 1);
  for (const side of faces ? [shown, (1 - shown) as Side] : [shown]) {
    let best = vw * (side === shown ? 1.6 : 0.8);
    for (const g of regionsOf(sim)) {
      const gx = Math.max(g.localCol0 * T - (camX + vw), camX - (g.localCol0 + g.cols) * T, 0);
      const gy = Math.max(g.localRow0 * T - (camY + vh), camY - (g.localRow0 + g.rows) * T, 0);
      const d = Math.max(gx, gy);
      if (d <= 0 || d >= best) continue;
      const key = keyOf(g, viewW, viewH, side);
      const had = sets.get(key);
      if (had || ordered.has(key)) {
        // Near enough to be wanted soon: not the one to throw away.
        if (had) keep(key, had);
        held++;
        continue;
      }
      best = d;
      next = g;
      nextSide = side;
    }
    if (next) break;
  }
  turn = !turn;
  if (held >= room()) next = null;
  if (next && (turn || setPainter.here)) prepare(next, viewW, viewH, 1.5, nextSide);

  // 2. light on them, with the shadow of everything that stands in front
  const lampX = p.x + p.facing * 8;
  const lampY = p.y - 14 * p.gravDir;
  const cr = sim.celesteRespawn;
  const lx = cr ? (cr.phase === 'burst' ? cr.deathX : cr.targetX) : lampX;
  const ly = cr ? (cr.phase === 'burst' ? cr.deathY : cr.targetY) : lampY;
  const state = { up: hand.up, bulb: hand.glow, house: hand.house, spot: hand.spot, more: hand.extraSpots() };
  const solids: Array<[number, number, number, number]> = [];
  const c0 = Math.max(0, Math.floor(camX / T));
  const c1 = Math.min(sim.level.cols - 1, Math.floor((camX + vw) / T));
  const r0 = Math.max(0, Math.floor(camY / T));
  const r1 = Math.min(sim.level.rows - 1, Math.floor((camY + vh) / T));
  for (let row = r0; row <= r1; row++) {
    const line = sim.tiles[row];
    for (let c = c0; c <= c1; c++) {
      const t = line[c];
      if (t === 9) {
        const st = sim.crumbles.find((b) => b.col === c && b.row === row);
        if (!st || st.state !== 'fallen') solids.push([c * T, row * T, T, 16]);
      } else if (t === 36 ? sim.worldSide === 0 : t === 37 ? sim.worldSide === 1 : t === 27 ? sim.beatPhaseOn : t === 28 ? !sim.beatPhaseOn : t === 22 ? sim.switchBlockOn : t === 23 ? !sim.switchBlockOn : false) solids.push([c * T, row * T, T, T]);
    }
  }
  for (const mp of sim.platforms) solids.push([mp.x - mp.w / 2, mp.y - mp.h / 2, mp.w, mp.h]);
  lightCloth(ctx, sim, gel, state, camX, camY, vw, vh, lx, ly, solids, glass);
  glass?.ink();

  ctx.save();
  ctx.translate(-camX, -camY);
  if (!cr && !r.hidePlayer) {
    for (const pl of sim.players) if (!pl.bubbleRespawn && !pl.teslaSurf) hand.drawCast(ctx, sim, pl, gel.shade);
    for (const peer of r.remotePeers) hand.drawCast(ctx, sim, guestOf(sim, peer), gel.shade);
  }

  drawBehindWalls(ctx, 'theatre', sim.zipTracks, sim.worldTime);

  // 3. the set itself: the depth of the boxes, then their front faces
  const cc0 = Math.max(0, Math.floor(camX / (CHUNK * T)));
  const cc1 = Math.min(Math.ceil(sim.level.cols / CHUNK) - 1, Math.floor((camX + vw) / (CHUNK * T)));
  const cr0 = Math.max(0, Math.floor(camY / (CHUNK * T)));
  const cr1 = Math.min(Math.ceil(sim.level.rows / CHUNK) - 1, Math.floor((camY + vh) / (CHUNK * T)));
  const list: Chunk[] = [];
  const later = glass !== null && wallPainter.here;
  for (let a = cr0; a <= cr1; a++) for (let b = cc0; b <= cc1; b++) list.push(getChunk(sim, b, a, false, null, later));
  drawDepth(ctx, list, gel, vpx, vpy, hand.up * gel.key, [camX, camY, camX + vw, camY + vh], glass && { glass, scale });
  let i = 0;
  for (let a = cr0; a <= cr1; a++) {
    for (let b = cc0; b <= cc1; b++) {
      const f = list[i++].face;
      if (f && !faces?.waves.length) layerWorld(ctx, faces?.base ? getChunk(sim, b, a, true, null, later).face! : f, b * CHUNK * T, a * CHUNK * T, camX, camY, z);
    }
  }
  if (faces?.waves.length) turnBoards(ctx, sim, faces, camX, camY, vw, vh, gel);
  // the next chunk is prepared one per frame, ahead of Nova
  if (!turn || !next) ahead: for (let a = Math.max(0, cr0 - 1); a <= cr1 + 1; a++) {
    for (let b = Math.max(0, cc0 - 1); b <= cc1 + 1; b++) {
      if (a * CHUNK >= sim.level.rows || b * CHUNK >= sim.level.cols) continue;
      const before = performance.now();
      // Both sides of what is in view: she may turn round. Around it, the side she is on.
      const seen = a >= cr0 && a <= cr1 && b >= cc0 && b <= cc1;
      if ((seen || !shown) && !askChunk(sim, b, a, false, glass)) getChunk(sim, b, a);
      if (faces && (seen || shown) && !askChunk(sim, b, a, true, glass)) getChunk(sim, b, a, true);
      if (performance.now() - before > 0.6) break ahead;
    }
  }

  // 4. props, dangers, enemies
  glass?.ink();
  hand.drawHeaps(ctx, sim, camX, camY, vw, vh);
  r.deferPlayer = true;
  drawBoards('theatre', ctx, sim, { x: camX, y: camY, w: vw, h: vh });
  eachSticky(sim, camX, camY, vw, vh, (x, y, open) => drawFelt(ctx, x, y, open));
  r.drawWorldPass3(ctx, sim, ZONES[sim.level.zone], camX, vw, camY, vh);
  r.deferPlayer = false;
  r.drawZeroGFieldsUnlit(ctx, sim, camX, camY, vw, vh);
  drawScraps(ctx, sim, gel);
  ctx.restore();

  // 5. light on everything
  const lamps: Lamp[] = [{ x: lx, y: ly, r: 460, color: '#ffe6bd', power: 0.62 * state.bulb }];
  // Everybody carries a bulb: nobody plays in the dark because somebody else is first.
  if (!cr) for (const q of [...sim.players.slice(1), ...r.remotePeers]) lamps.push({ x: q.x, y: q.y - 14 * q.gravDir, r: 300, color: '#ffe6bd', power: 0.4 });
  // when she falls the spot closes on what is left of her
  if (cr) lamps.push({ x: hand.spot.x, y: hand.spot.y, r: hand.spot.r * 1.7, color: '#fff0d6', power: cr.phase === 'burst' ? 1 : 0.6 });
  for (const cp of sim.checkpoints) if (cp.active) lamps.push({ x: cp.x + 16, y: cp.y - 98, r: 360, color: '#ffd9a0', power: 0.6 });
  for (const co of sim.collectibles) if (!co.collected) lamps.push({ x: co.x, y: co.y, r: 230, color: '#ffe2ac', power: 0.6 });
  for (const ap of sim.abilityPickups) if (ap.abilityKey === 'envers') lamps.push({ x: ap.x, y: ap.y - 60, r: ap.collected ? 420 : 300, color: '#ffdca0', power: ap.collected ? 0.85 : 0.7 });
  for (const dc of sim.dashCrystals) if (dc.active) lamps.push({ x: dc.x, y: dc.y, r: 170, color: '#ffe0b0', power: 0.62 });
  for (const gn of sim.grappleNodes) lamps.push({ x: gn.x, y: gn.y, r: 200, color: '#ffe0b0', power: 0.6 });
  lightPool(ctx, sim, gel, state, camX, camY, vw, vh, lamps, glass);
  glass?.ink();

  // the lacquer keeps its red in the dark: what kills is never lost in a shadow
  ctx.save();
  ctx.translate(-camX, -camY);
  ctx.globalAlpha = 0.62 * hand.house;
  for (let row = r0; row <= r1; row++) for (let c = c0; c <= c1; c++) if (sim.tiles[row][c] === 11) r.drawSpikeTile(ctx, c * T, row * T, ((sim.rotations[row]?.[c] ?? 0) & 3) as Rotation, ZONES[sim.level.zone], 0);
  ctx.globalAlpha = 1;
  const face = { x: camX, y: camY, w: vw, h: vh };
  drawTeeth(sim, face, (x, y, rot) => r.drawSpikeTile(ctx, x, y, rot, ZONES[sim.level.zone], 0));
  drawChalk('theatre', ctx, sim, face);
  drawFallen('theatre', ctx, sim, face);
  ctx.restore();

  // 6. curtains between chapters, portals, Nova
  ctx.save();
  ctx.translate(-camX, -camY);
  drawCurtains(ctx, sim, camX, camY, vw, vh);
  drawPortalGuides(ctx, sim, camX, camY, vw, vh);
  // After the light, like her: what acts must be seen wherever it is.
  drawCreatures('theatre', ctx, sim, { x: camX, y: camY, w: vw, h: vh });
  shotPowers(THEATRE_POWERS, ctx, sim);
  if (!r.hidePlayer) playerPowers(THEATRE_POWERS, ctx, sim);
  r.drawPlayerLayer(ctx, sim, ZONES[sim.level.zone]);
  drawCompany(r, ctx, sim, { x: camX, y: camY, w: vw, h: vh });
  r.drawActors(ctx, sim, camX, camY, vw, vh);
  ctx.restore();
  ctx.restore();

  if (sim.players.some((pl) => pl.hackedEnemyId !== null) && sim.outcome === 'none') r.drawNeuralHackScreenHUD(ctx, sim, camX, camY, vw, vh);

  screenPowers(r, ctx, sim, viewW, viewH);
  if (sim.sectorBanner) drawNameCard(ctx, sim, viewW, viewH);
  if (sim.portalJump) drawCurtainJump(ctx, sim, viewW, viewH);
  glass?.ink();
  r.last?.(ctx);
  glass?.end();
}

/** The gels in front of the lamps, for the room she is in: they are changed over half a second when she goes to the next. */
const hung = { id: '', level: '', from: GELS[0], to: GELS[0], t0: -9 };
function gelHere(sim: GameSimulation): Gel {
  const id = sim.currentRegionId ?? sim.level.id;
  const want = gelOfRoom(id, sim.level.zone);
  const now = performance.now() / 1000;
  const u = clamp((now - hung.t0) / 0.6, 0, 1);
  if (want !== hung.to) {
    // Another chapter hangs its lamps behind a curtain: nothing to be seen changing.
    const near = hung.id !== '' && hung.level === sim.level.id;
    Object.assign(hung, { from: near ? gelBetween(hung.from, hung.to, u) : want, to: want, t0: near ? now : -9, level: sim.level.id, id });
    return hung.from;
  }
  return gelBetween(hung.from, hung.to, u * u * (3 - 2 * u));
}

/** The lamps change their gels while the set turns. */
function gelNow(f: Faces, now: number, gel: Gel): Gel {
  const w = f.waves[f.waves.length - 1];
  const u = w ? goneOf(w, now) : 1;
  return gelBetween(gel, backGel(gel), topSide(f) ? u : 1 - u);
}

/** World px over which a board goes from one side to the other. */
const BAND = 300;

/** The boards turn over one square after the other, like the letters of a departure board, as the wave reaches them. */
function turnBoards(c: Ctx, sim: GameSimulation, f: Faces, camX: number, camY: number, vw: number, vh: number, gel: Gel): void {
  const k = getDensity();
  const now = sim.worldTime;
  const fronts = f.waves.map((w) => ({ w, R: frontOf(w, now, { x: camX, y: camY, w: vw, h: vh }) * (1 + (BAND * goneOf(w, now)) / 1400) }));
  const c0 = Math.max(0, Math.floor(camX / T));
  const c1 = Math.min(sim.level.cols - 1, Math.floor((camX + vw) / T));
  const r0 = Math.max(0, Math.floor(camY / T));
  const r1 = Math.min(sim.level.rows - 1, Math.floor((camY + vh) / T));
  const dark = mix(gel.shade, '#000000', 0.3);
  for (let r = r0; r <= r1; r++) {
    for (let col = c0; col <= c1; col++) {
      const t = sim.tiles[r][col];
      if (!isCard(t) && !isGlass(t)) continue;
      // Which side this square shows, and how far round it is.
      let side: Side = f.base;
      let turnBy = 1;
      for (const { w, R } of fronts) {
        const d = Math.hypot((col + 0.5) * T - w.x, (r + 0.5) * T - w.y);
        const u = clamp((R - d) / BAND, 0, 1);
        if (u <= 0) continue;
        const shown = Math.cos(u * Math.PI);
        if (shown < 0) side = w.side;
        turnBy = Math.abs(shown);
      }
      const cc = Math.floor(col / CHUNK);
      const cr = Math.floor(r / CHUNK);
      const face = getChunk(sim, cc, cr, side === 1, null, glass !== null && wallPainter.here).face;
      if (!face) continue;
      const sx = (col - cc * CHUNK) * T * k;
      const sy = (r - cr * CHUNK) * T * k;
      if (turnBy > 0.995) {
        if (glass) glass.image(face, boxOf(col * T - camX, r * T - camY, T, T), { from: [sx, sy, sx + T * k, sy + T * k] });
        else c.drawImage(face, sx, sy, T * k, T * k, col * T, r * T, T + 0.4, T + 0.4);
        continue;
      }
      const h = T * Math.max(0.03, turnBy);
      const y = r * T + (T - h) / 2;
      if (glass) {
        const to = boxOf(col * T - camX, y - camY, T, h);
        glass.plain(boxOf(col * T - camX, r * T - camY, T, T), ...rgbOf(dark));
        glass.image(face, to, { from: [sx, sy, sx + T * k, sy + T * k] });
        glass.plain(to, 6 / 255, 5 / 255, 14 / 255, (1 - turnBy) * 0.55);
        continue;
      }
      c.fillStyle = dark;
      c.fillRect(col * T, r * T, T + 0.4, T + 0.4);
      c.drawImage(face, sx, sy, T * k, T * k, col * T, y, T, h);
      c.fillStyle = `rgba(6,5,14,${((1 - turnBy) * 0.55).toFixed(3)})`;
      c.fillRect(col * T, y, T, h);
    }
  }
}

/** Copies a baked picture at whole pixels: 1:1, no resampling. */
function layer(ctx: Ctx, cv: HTMLCanvasElement, x: number, y: number, z: number): void {
  const k = getDensity();
  if (glass) {
    const X = z === 1 ? Math.round(x * k) : x * scale;
    const Y = z === 1 ? Math.round(y * k) : y * scale;
    glass.image(cv, [X, Y, X + cv.width * z, Y + cv.height * z], { alpha: ctx.globalAlpha });
    return;
  }
  if (z !== 1) {
    ctx.drawImage(cv, x, y, cv.width / k, cv.height / k);
    return;
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(cv, Math.round(x * k), Math.round(y * k));
  ctx.restore();
}

/** A picture that repeats itself, seen from (ox, oy). */
function tiled(ctx: Ctx, cv: HTMLCanvasElement, ox: number, oy: number, size: { w: number; h: number }, vw: number, vh: number, z: number): void {
  const k = getDensity();
  const m = MARGIN * k;
  const wrap = (v: number, n: number): number => ((v % n) + n) % n;
  ctx.save();
  // On whole pixels of the screen when it can be, so that no line shows where it meets itself.
  if (z === 1) ctx.setTransform(1, 0, 0, 1, 0, 0);
  else ctx.scale(1 / k, 1 / k);
  const W = Math.round(size.w * k);
  const H = Math.round(size.h * k);
  // Half a pixel more than the tile when it is scaled.
  const over = z === 1 ? 0 : 1;
  for (let y = -Math.round(wrap(oy, size.h) * k); y < vh * k; y += H)
    for (let x = -Math.round(wrap(ox, size.w) * k); x < vw * k; x += W) {
      const sx = Math.max(0, -x);
      const sy = Math.max(0, -y);
      const w = Math.min(W - sx, vw * k - x - sx + 2);
      const h = Math.min(H - sy, vh * k - y - sy + 2);
      if (w > 0 && h > 0 && glass) glass.image(cv, [(x + sx) * z, (y + sy) * z, (x + sx + w) * z, (y + sy + h) * z], { from: [m + sx, m + sy, m + sx + w, m + sy + h], alpha: ctx.globalAlpha });
      else if (w > 0 && h > 0) ctx.drawImage(cv, m + sx, m + sy, w + over, h + over, x + sx, y + sy, w + over, h + over);
    }
  ctx.restore();
}

function layerWorld(ctx: Ctx, cv: HTMLCanvasElement, wx: number, wy: number, camX: number, camY: number, z: number): void {
  const k = getDensity();
  if (glass) {
    const X = Math.round((wx - camX) * scale);
    const Y = Math.round((wy - camY) * scale);
    // Edge to edge when it is scaled, as it is when it is not.
    glass.image(cv, z === 1 ? [X, Y, X + cv.width, Y + cv.height] : [X, Y, Math.round((wx - camX) * scale + cv.width * z), Math.round((wy - camY) * scale + cv.height * z)]);
    return;
  }
  if (z !== 1) {
    ctx.drawImage(cv, wx, wy, CHUNK * T, (cv.height / k));
    return;
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(cv, Math.round((wx - camX) * k), Math.round((wy - camY) * k));
  ctx.restore();
}

/** Dust and bits of card: what the sparks of the game look like here. */
function drawScraps(c: Ctx, sim: GameSimulation, gel: Gel): void {
  if (sim.celesteRespawn) return;
  const light = mix(gel.card, '#ffffff', 0.4);
  let n = 0;
  for (let i = 0; i < MAX_PARTICLES; i++) {
    const q = sim.particles[i];
    if (!q.active) continue;
    if (++n % 2) continue;
    const u = clamp(q.life / q.maxLife, 0, 1);
    const a = hash(i, 3) * 6.28 + sim.worldTime * (hash(i, 4) - 0.5) * 16;
    const s = 2.6 + hash(i, 5) * 3.4;
    c.fillStyle = rgba(hash(i, 6) < 0.22 ? '#c79a4b' : light, 0.85 * Math.min(1, u * 1.8));
    const x = Math.cos(a) * s;
    const y = Math.sin(a) * s;
    c.beginPath();
    c.moveTo(q.x + x, q.y + y);
    c.lineTo(q.x - y * 0.6, q.y + x * 0.6);
    c.lineTo(q.x - x, q.y - y);
    c.lineTo(q.x + y * 0.3, q.y - x * 0.3);
    c.fill();
  }
}

/** A chapter ends at a curtain, in the colour of the next lamp. */
function drawCurtains(c: Ctx, sim: GameSimulation, camX: number, camY: number, vw: number, vh: number): void {
  if (sim.continuousRegions.length === 0 || !sim.level.precision) return;
  for (const pair of getPortalSeams(sim)) {
    for (const [side, other] of [[pair.a, pair.b], [pair.b, pair.a]] as Array<[PortalSeamLike, PortalSeamLike]>) {
      if (side.x < camX - 140 || side.x > camX + vw + 140 || side.y1 < camY - 140 || side.y0 > camY + vh + 140) continue;
      const g = GELS[other.zone];
      drape(c, side.x - 58, side.y0 - 6, 116, side.y1 - side.y0 + 6, g, sim.worldTime, 0.2);
      c.fillStyle = INK;
      c.fillRect(side.x - 70, side.y0 - 18, 140, 14);
      c.fillStyle = '#c79a4b';
      c.fillRect(side.x - 68, side.y0 - 16, 136, 8);
      c.fillStyle = '#f6dc9c';
      c.fillRect(side.x - 68, side.y0 - 16, 136, 2.5);
    }
  }
}

/** Heavy cloth: vertical folds, a hem that never hangs quite still. */
function drape(c: Ctx, x: number, y: number, w: number, h: number, g: Gel, t: number, sway: number, onScreen: Glass | null = null): void {
  const n = Math.max(4, Math.round(w / 26));
  const a = mix(g.flats[1], g.skyGlow, 0.28);
  const [dark, light, half] = [mix(a, g.shade, 0.75), mix(a, '#ffffff', 0.12), mix(a, g.shade, 0.6)].map((k) => [...rgbOf(k), 1] as const);
  for (let i = 0; i < n; i++) {
    const x0 = x + (i * w) / n;
    const x1 = x + ((i + 1) * w) / n;
    const d = Math.sin(t * 1.3 + i * 0.9) * 8 * sway;
    if (onScreen) {
      const q = scale;
      const [m0, m1] = [x0 + (x1 - x0) * 0.45, x1 + 0.6];
      onScreen.shape([[x0 * q, y * q], [m0 * q, y * q], [(m0 + d) * q, (y + h) * q], [(x0 + d) * q, (y + h) * q]], [dark, light, light, dark]);
      onScreen.shape([[m0 * q, y * q], [m1 * q, y * q], [(m1 + d) * q, (y + h) * q], [(m0 + d) * q, (y + h) * q]], [light, half, half, light]);
      continue;
    }
    const f = c.createLinearGradient(x0, 0, x1, 0);
    f.addColorStop(0, mix(a, g.shade, 0.75));
    f.addColorStop(0.45, mix(a, '#ffffff', 0.12));
    f.addColorStop(1, mix(a, g.shade, 0.6));
    c.fillStyle = f;
    c.beginPath();
    c.moveTo(x0, y);
    c.lineTo(x1 + 0.6, y);
    c.lineTo(x1 + 0.6 + d, y + h);
    c.lineTo(x0 + d, y + h);
    c.fill();
  }
}

/** Between two chapters the house curtain closes on one and opens on the other. */
function drawCurtainJump(c: Ctx, sim: GameSimulation, viewW: number, viewH: number): void {
  const pj = sim.portalJump!;
  const k = pj.t / pj.half;
  const shut = k < 1 ? k * k * (3 - 2 * k) : Math.max(0, 1 - (k - 1) * (k - 1) * (3 - 2 * (k - 1)));
  if (shut <= 0.002) return;
  const g = GELS[(k < 1 ? pj.to : pj.to).zone as ZoneId];
  const w = (viewW / 2 + 30) * shut;
  // As large as the screen when it is shut: laid by the card.
  drape(c, -20, -10, w + 20, viewH + 20, g, sim.worldTime * 3, 2.5 * (1 - shut), glass);
  drape(c, viewW - w, -10, w + 20, viewH + 20, g, sim.worldTime * 3 + 2, 2.5 * (1 - shut), glass);
}

const beats = new Map<string, boolean>();
function hasBeat(sim: GameSimulation, g: Region): boolean {
  const key = `${sim.level.id}|${g.id}`;
  let v = beats.get(key);
  if (v === undefined) {
    v = false;
    for (let r = g.localRow0; r < g.localRow0 + g.rows && !v; r++) for (let c = g.localCol0; c < g.localCol0 + g.cols; c++) if (sim.tiles[r]?.[c] === 27 || sim.tiles[r]?.[c] === 28) { v = true; break; }
    beats.set(key, v);
  }
  return v;
}

/** The rod of a metronome taller than the set. It leans left while the I boxes are there, right for the II boxes. */
function drawMetronome(c: Ctx, sim: GameSimulation, gel: Gel, x: number, y: number, up: number): void {
  const u = clamp(sim.beatTimer / sim.beatPeriod, 0, 1);
  const side = sim.beatPhaseOn ? -1 : 1;
  // it knocks at each end, exactly when the boxes change
  const a = -side * Math.cos(u * Math.PI) * 0.62;
  const L = 700;
  const rod = (fill: string, light: string) => {
    c.fillStyle = fill;
    c.fillRect(-9, -L, 18, L);
    c.fillStyle = light;
    c.fillRect(-9, -L, 4, L);
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(-58, -L * 0.74);
    c.lineTo(58, -L * 0.74);
    c.lineTo(40, -L * 0.6);
    c.lineTo(-40, -L * 0.6);
    c.fill();
    c.fillStyle = light;
    c.fillRect(-58, -L * 0.74, 116, 5);
  };
  const [dx, dy] = throwOf(up);
  for (const [ox, oy, f, l, al] of [[dx * 0.8, dy * 0.6, gel.shade, gel.shade, 0.42], [0, 0, mix(gel.flats[1], gel.shade, 0.5), gel.flats[0], 1]] as const) {
    c.save();
    c.globalAlpha = al;
    c.translate(x + ox, y + oy);
    c.rotate(a);
    rod(f, l);
    c.restore();
  }
}
