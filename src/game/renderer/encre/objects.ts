// Tiles and things that move or change, redrawn in the notebook's hand.
// The rules: black holds; an outline holds for a while; white helps (painted = ready, contour = spent); red kills.

import { drawFolk, isFolk } from '../folk';
import { drawKeepsake } from '../precisionFx';
import { drawResidents } from '../residents';
import { drawBehindWalls, drawCraft, drawTrapeze } from '../boat';
import { drawLetter, drawTicket } from '../letters';
import type { GameSimulation } from '../../simulation';
import type { GravityRenderer } from '../../renderer';
import { conveyorSpeed } from '../../conveyors';
import { isSwingAnchor } from '../../simulation/grapple';
import { ORBIT_RADIUS } from '../../simulation/orbit';
import { PORTAL_CHANNELS } from '../../portals';
import { getPortalSeams } from '../../portalSeams';
import { sectorLabel, t as tr } from '../../i18n';
import { tileReach } from '../../reach';
import { TILE_SIZE as T, TileType, WireType, type Rotation } from '../../types';
import { windStreamCells } from '../precisionFx';
import { tracePortalSymbol } from '../portalSymbols';
import { arcPts, blot, box, curvePts, hatch, INK as BLACK, line, mix, noise1, pageOf, PRINT, RED, RED_DEEP, Rng, shape, stroke, strokePath, WHITE, write, type Ctx, type Page, type Pt } from './ink';
import { drawNova, type Pose } from './nova';
import { keyPowers, platePowers, shotPowers, threadPowers, trackPowers } from '../powers';
import { drawCreatures } from '../creatures';
import { ENCRE_POWERS } from './powers';
import { sprite, take, useInk } from './sprites';
import type { View } from './index';

let INK = BLACK;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function turned(c: Ctx, x: number, y: number, rot: number, f: () => void): void {
  c.save();
  c.translate(x + T / 2, y + T / 2);
  if (rot) c.rotate((rot * Math.PI) / 2);
  c.translate(-T / 2, -T / 2);
  f();
  c.restore();
}

export function drawObjects(rd: GravityRenderer, c: Ctx, sim: GameSimulation, p: Page, v: View): void {
  INK = p.ink;
  useInk(INK);
  const { cols, rows } = sim.level;
  const c0 = Math.max(0, Math.floor(v.x / T) - 1);
  const c1 = Math.min(cols - 1, Math.ceil((v.x + v.w) / T) + 1);
  const r0 = Math.max(0, Math.floor(v.y / T) - 1);
  const r1 = Math.min(rows - 1, Math.ceil((v.y + v.h) / T) + 1);
  const time = sim.worldTime;
  const at = (col: number, row: number) => sim.tiles[row]?.[col];
  const later: Array<() => void> = [];

  if (sim.level.precision) cables(c, sim, p, c0, c1, r0, r1, time);

  for (let r = r0; r <= r1; r++)
    for (let col = c0; col <= c1; col++) {
      const t = sim.tiles[r][col];
      if (t === 0 || t === TileType.SOLID || t === TileType.SPIKE || t === TileType.ICE) continue;
      const x = col * T;
      const y = r * T;
      const idx = r * cols + col;
      const rot = ((sim.rotations[r]?.[col] ?? 0) & 3) as Rotation;
      const id = `${p.paper}|${t}`;
      switch (t) {
        case TileType.FALL:
          fallPlank(c, sim, p, col, r, idx, time);
          break;
        case TileType.ONEWAY:
        case TileType.THIN_SOLID:
        case TileType.BRIDGE_DECK:
          turned(c, x, y, rot, () => ledge(c, id, col, t === TileType.ONEWAY));
          break;
        case TileType.CRACK:
          sprite(c, `${id}${col % 5}${r % 5}${at(col - 1, r) === t}${at(col + 1, r) === t}${at(col, r - 1) === t}${at(col, r + 1) === t}`, x, y, 4, 4, T + 8, T + 8, (k, g) => cracked(k, g, at(col - 1, r) === t, at(col + 1, r) === t, at(col, r - 1) === t, at(col, r + 1) === t));
          break;
        case TileType.BEAT_A:
        case TileType.BEAT_B: {
          const isA = t === TileType.BEAT_A;
          const on = (isA ? sim.beatPhaseOn : !sim.beatPhaseOn) && !sim.beatGhostSet.has(idx);
          const soon = Math.max(0, sim.beatPeriod - sim.beatTimer) < 0.36;
          beat(c, p, x, y, isA ? 1 : 2, on, soon && Math.floor(time * 16) % 2 === 0, col);
          break;
        }
        case TileType.SWITCH_A:
        case TileType.SWITCH_B: {
          const isA = t === TileType.SWITCH_A;
          const on = isA ? sim.switchBlockOn : !sim.switchBlockOn;
          beat(c, p, x, y, isA ? 3 : 4, on && !sim.switchGhostSet.has(idx), false, col);
          break;
        }
        case TileType.SWITCH_TRIG:
          selector(c, p, x, y, sim.switchBlockOn, sim.switchFlashTimer);
          break;
        case TileType.BOUNCE:
          turned(c, x, y, rot, () => spring(c, p, clamp01((sim.bounceAnimMap.get(idx) ?? 0) / 0.36), take(time, col)));
          break;
        case TileType.CONVEY_L:
        case TileType.CONVEY_R:
          belt(c, p, x, y, t === TileType.CONVEY_R ? 1 : -1, time * conveyorSpeed(sim.rotations[r]?.[col]), at(col - 1, r) === t, at(col + 1, r) === t);
          break;
        case TileType.PLASMA:
          molten(c, x, y, at(col, r - 1) !== t, time, col);
          break;
        case TileType.WATER:
          water(c, p, x, y, at(col, r - 1) !== t, time, col, sim.anyFreezeActive() && sim.cellFreezeLeft(col, r) > 0);
          break;
        case TileType.LASER_GATE: {
          const on = sim.laserAnimMap.get(idx) ?? (sim.laserActive ? 1 : 0);
          turned(c, x, y, rot, () => laser(c, on, time, sim.anyFreezeActive() && sim.cellFreezeLeft(col, r) > 0));
          break;
        }
        case TileType.ELECTRO_WALL:
          electro(c, x, y, time, col + r);
          break;
        case TileType.TESLA_NODE:
          rail(c, p, x, y, sim.players.some((pl) => pl.teslaSurf !== null), time, col + r);
          break;
        case TileType.WIND: {
          const n = windStreamCells(sim, col, r);
          const frozen = sim.anyFreezeActive() && sim.cellFreezeLeft(col, r) > 0;
          fan(c, p, x, y, rot, time, frozen);
          if (!frozen && n > 0) later.push(() => gust(c, x + T / 2, y + T / 2, rot, n * T, time, col * 7 + r));
          break;
        }
        case TileType.ANTIGRAV:
          floaty(c, p, x, y, time, col, r, at(col - 1, r) !== t, at(col + 1, r) !== t, at(col, r - 1) !== t, at(col, r + 1) !== t);
          break;
        case TileType.DREAM:
          dream(c, p, x, y, time, col, r, at(col - 1, r) !== t, at(col + 1, r) !== t, at(col, r - 1) !== t, at(col, r + 1) !== t);
          break;
        case TileType.BUMPER:
          bumper(c, p, x, y, rot, sim.bumperAnimMap.get(idx) ?? 0);
          break;
        case TileType.GLASS: {
          const gb = sim.glassBlocks.find((g) => g.col === col && g.row === r);
          glass(c, p, x, y, gb ? gb.state : 'solid', col + r);
          break;
        }
        case TileType.STICKY:
          sprite(c, `${id}${col % 4}`, x, y, 6, 6, T + 12, T + 12, (k, g) => sticky(k, g));
          break;
        case TileType.PORTAL_A:
        case TileType.PORTAL_B:
          portal(c, sim, p, x, y, col, r, time);
          break;
        case TileType.KINETIC_MEM:
          memory(c, p, x, y, sim.kineticWave !== null, time);
          break;
        case TileType.STAR: {
          const held = sim.players.find((pl) => pl.orbit?.star === idx)?.orbit ?? null;
          star(c, p, x, y, rot === 1, (sim.starDark.get(idx) ?? 0) <= time, held ? held.spin : 0, held ? clamp01(1 - held.time / held.hold) : 1, time);
          break;
        }
        case TileType.CRYO_PISTON: {
          const cp = sim.cryoPistons.find((q) => q.col === col && q.row === r);
          piston(c, p, x, y, rot, cp ? cp.extProg * tileReach(t, sim.rotations[r]?.[col]) * T : 0);
          break;
        }
        // Editor-only tiles that no campaign room uses keep their old drawing for now.
        case TileType.E_GATE:
          rd.drawEGateTile(c, x, y, col, r, sim.tiles, rot, sim.gateOpenMap.get(idx) ?? 0, Boolean(sim.powered[idx]), themeStub(sim), time);
          break;
        case TileType.BRIDGE:
          rd.drawBridgeBeamTile(c, x, y, col, r, sim.tiles, sim.bridgeChargeMap.get(idx) ?? 0, themeStub(sim), time);
          break;
        case TileType.KEY_DOOR:
          rd.drawKeyDoorTile(c, x, y, col, r, sim.tiles, rot, sim.unlockedKeyDoors, time, sim.keyDoorAnimMap.get(idx) ?? (sim.unlockedKeyDoors.has(idx) ? 1 : 0));
          break;
      }
    }
  for (const f of later) f();

  const seen = (x: number, y: number, m = 200) => x > v.x - m && x < v.x + v.w + m && y > v.y - m && y < v.y + v.h + m;

  // A hidden mechanism of the older worlds: switched wires, plates, crates, enemies keep their old look.
  legacy(rd, c, sim, v);

  platePowers(ENCRE_POWERS, c, sim);
  trackPowers(ENCRE_POWERS, c, sim);
  for (const mp of sim.platforms) if (mp.trapeze) drawTrapeze(c, 'encre', mp);
  else if (seen(mp.x, mp.y)) platform(c, p, mp.x, mp.y, mp.w, mp.h, mp.axis === 'h' ? [mp.baseX - mp.ampX, mp.baseY, mp.baseX + mp.ampX, mp.baseY] : mp.axis === 'v' ? [mp.baseX, mp.baseY - mp.ampY, mp.baseX, mp.baseY + mp.ampY] : null);
  for (const dc of sim.dashCrystals) if (seen(dc.x, dc.y)) crystal(c, p, dc.x, dc.y, dc.kind, dc.active, time, dc.phase);
  drawResidents(c, sim, 'encre', v.x - 200, v.x + v.w + 200, v.y, v.y + v.h, { ink: INK, paper: p.paper });
  for (const st of sim.storyTriggers) if (st.prop && seen(st.x, st.y)) {
    const [x, y] = [st.x + 56, st.y + 32];
    if (isFolk(st.prop)) drawFolk(c, st.prop, 'encre', x, y, time, { facing: sim.player.x < x ? -1 : 1, talk: sim.talking === st.prop, inks: { ink: INK, paper: p.paper } });
    else if (!drawKeepsake(c, st.prop, x, y, time)) prop(c, p, st.prop, x, y, st.triggered, st.id === sim.readableStoryId, time, st.cutsceneId);
  }
  for (const cp of sim.checkpoints) if (seen(cp.x, cp.y)) {
    lantern(c, p, cp.x, cp.y, cp.active, time);
    // The map opens from here.
    if (cp.active && sim.worldMode && sim.players.some((pl) => !pl.bubbleRespawn && Math.hypot(pl.x - cp.x, pl.y - (cp.y - 30)) < 85)) keycap(c, cp.x, cp.y - 158, 'Tab');
  }
  grapples(rd, c, sim, p, seen);
  threadPowers(ENCRE_POWERS, c, sim);
  for (const s of sim.collectibles) if (!s.collected && s.kind === 'key' && seen(s.x, s.y)) doorKey(c, s.x, s.y + Math.sin(time * 2.2 + s.phase) * 4);
  for (const s of sim.collectibles) if (!s.collected && s.kind === 'mega_shard' && seen(s.x, s.y)) drawLetter(c, s.x, s.y, time);
  for (const s of sim.collectibles) if (!s.collected && s.kind === 'shard' && seen(s.x, s.y)) drawTicket(c, s.x, s.y + (s.carriedByEnemyId ? 0 : Math.sin(time * 2.2 + s.phase) * 4), time + s.phase, { paper: WHITE, ink: INK, band: '#d9261c' });
  for (const ap of sim.abilityPickups) if (!ap.collected && seen(ap.x, ap.y)) (ap.abilityKey === 'freeze' ? blotter : gift)(c, p, ap.x, ap.y + Math.sin(time * 2 + ap.phase) * 4, time);
  if (sim.hasExit && seen(sim.exitPoint.x, sim.exitPoint.y)) well(c, p, sim.exitPoint.x, sim.exitPoint.y - 50, 40, 56, time);
  airlocks(c, sim, v, time);
  drawCreatures('encre', c, sim, v);
  shotPowers(ENCRE_POWERS, c, sim);
  keyPowers(ENCRE_POWERS, c, sim, () => doorKey(c, -4, 0));
}

/** An old iron key, cut out in white. */
function doorKey(c: Ctx, x: number, y: number): void {
  for (const [w, ink] of [[13, INK], [6, WHITE]] as const) {
    c.strokeStyle = ink;
    c.lineWidth = w;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    c.arc(x - 12, y, 8, 0, 7);
    c.moveTo(x - 4, y);
    c.lineTo(x + 20, y);
    c.lineTo(x + 20, y + 9);
    c.moveTo(x + 11, y);
    c.lineTo(x + 11, y + 8);
    c.stroke();
  }
}

type Theme = Parameters<GravityRenderer['drawPlatformVisual']>[6];
import { ZONES } from '../../types';
const themeStub = (sim: GameSimulation): Theme => ZONES[sim.level.zone];

/** Whether a map has cables to draw. Asked once per map: the story is one map of two million squares. */
const cabled = new WeakMap<object, boolean>();
function wired(wires: GameSimulation['wires']): boolean {
  const look = () => wires.some((row) => row.some((w) => w !== WireType.NONE && w !== WireType.CONDUIT));
  // A single room is quick to read, and the editor changes it in place.
  if (wires.length * (wires[0]?.length ?? 0) < 6000) return look();
  let any = cabled.get(wires);
  if (any === undefined) cabled.set(wires, (any = look()));
  return any;
}

function legacy(rd: GravityRenderer, c: Ctx, sim: GameSimulation, v: View): void {
  if (!sim.level.precision || wired(sim.wires))
    rd.drawWiringLayer(c, sim.tiles, sim.wires, sim.rotations, sim.level.cols, sim.level.rows, sim.powered, sim.activeSwitches, sim.capacitorCharges, sim.worldTime, themeStub(sim), null, null, Math.max(0, Math.floor(v.x / T)), Math.min(sim.level.cols - 1, Math.ceil((v.x + v.w) / T)), Math.max(0, Math.floor(v.y / T)), Math.min(sim.level.rows - 1, Math.ceil((v.y + v.h) / T)), sim.leverAnimMap, sim.tubeRotateAnimMap);
  for (const pl of sim.plates) rd.drawPlateVisual(c, pl.col * T, pl.rotation === 2 ? pl.row * T : (pl.row + 1) * T, pl.rotation, sim.plateDepressMap.get(pl.id) ?? 0, themeStub(sim), sim.worldTime);
  drawBehindWalls(c, 'encre', sim.zipTracks, sim.worldTime);
  for (const z of sim.zipTracks) if (z.sail) drawCraft(c, 'encre', z, sim.worldTime);
  else rd.drawZipTrackVisual(c, z.startX, z.startY, z.endX, z.endY, z.x, z.y, z.w, z.h, z.rotation, z.state, sim.worldTime);
  for (const d of sim.roomDoors) {
    const near = Math.min(...sim.players.map((pl) => Math.hypot(pl.x - d.x, pl.y - d.y)));
    rd.drawRoomDoorPortal(c, d.x, d.y, d.rotation, Boolean(d.targetRoomId), sim.worldTime, undefined, clamp01(1 - near / 145));
  }
  for (const pl of sim.players) if (pl.carriedTube) rd.drawCarriedTubeAndGhost(c, sim, themeStub(sim), pl);
  for (const cr of sim.crates) rd.drawCrateVisual(c, cr.x, cr.y, cr.floating, Boolean(cr.dockedPlateId), cr.bobPhase, sim.worldTime, themeStub(sim));
}

/* ------------------------------------------------------------------ ground */

function ledge(c: Ctx, id: string, col: number, oneway: boolean): void {
  sprite(c, `${id}l${col % 5}${oneway}`, 0, 0, 2, 4, T + 4, 30, (k, r) => {
    k.fillStyle = INK;
    k.beginPath();
    strokePath(k, [[-1, 4], [T + 1, 4]], 8, r, { taper: 0, wob: 0.6 });
    if (oneway) for (let i = 0; i < 6; i++) strokePath(k, [[4 + i * 11, 8], [9 + i * 11, r.range(14, 22)]], 2.4, r, { taper: 0.02, taperEnd: 0.7 });
    k.fill();
  });
}

/** A plank on two nails. Outlined, not black: it holds, but not for long. */
function plankAt(c: Ctx, x: number, y: number, col: number, state: 'whole' | 'going'): void {
  sprite(c, `plank${col % 4}${state}`, x, y, 6, 6, T + 12, 46, (k, r) => {
    shape(k, [[1, 1], [T - 1, 1], [T - 2, 15], [2, 16]], mix(WHITE, '#d9c9a4', 0.55), 3.6, INK, r, 0.8);
    k.fillStyle = INK;
    k.beginPath();
    strokePath(k, [[-1, 2], [T + 1, 2]], 4.4, r, { taper: 0 });
    strokePath(k, curvePts([[6, 9], [24, 6], [40, 10], [58, 8]], 8), 1.4, r, { taper: 0.3 });
    strokePath(k, [[12, 12.5], [34, 13]], 1.2, r, { taper: 0.3 });
    // Splinters already hanging from it.
    for (const [q, l] of [[11, 11], [17, 6], [38, 8], [T - 14, 13], [T - 9, 6]]) strokePath(k, [[q, 16], [q + 2, 16 + l]], 3, r, { taper: 0, taperEnd: 0.9 });
    if (state === 'going') {
      strokePath(k, [[22, 1], [27, 7], [23, 10], [29, 17]], 3, r, { taper: 0.1 });
      strokePath(k, [[45, 1], [41, 8], [47, 17]], 3, r, { taper: 0.1 });
    }
    k.fill();
    k.beginPath();
    k.arc(8, 8, 2.2, 0, 7);
    k.arc(T - 8, 8, 2.2, 0, 7);
    k.fill();
  });
}

function fallPlank(c: Ctx, sim: GameSimulation, p: Page, col: number, row: number, idx: number, time: number): void {
  const x = col * T;
  const y = row * T;
  const cr = sim.crumbles.find((b) => b.col === col && b.row === row);
  const back = sim.crumbleRespawnMap.get(idx);
  if (cr && cr.state === 'fallen') {
    // Where it will come back: corners only.
    sprite(c, `plankgone${p.far}`, x, y, 4, 4, T + 8, 30, (k, r) => {
      k.fillStyle = p.far;
      k.beginPath();
      for (const q of [[[1, 8], [1, 1], [12, 1]], [[T - 12, 1], [T - 1, 1], [T - 1, 8]], [[24, 1], [38, 1]]] as Pt[][]) strokePath(k, q, 2, r, { taper: 0.1 });
      k.fill();
    });
    if (cr.offsetY < 400) {
      c.save();
      c.translate(x + T / 2, y + cr.offsetY + 8);
      c.rotate(((col % 2 ? 1 : -1) * cr.offsetY) / 700);
      c.translate(-T / 2, -8);
      plankAt(c, 0, 0, col, 'going');
      c.restore();
    }
    return;
  }
  if (back !== undefined && back < 1) {
    c.save();
    c.beginPath();
    c.rect(x - 6, y - 6, (T + 12) * back, 50);
    c.clip();
    plankAt(c, x, y, col, 'whole');
    c.restore();
    return;
  }
  const shaking = cr?.state === 'shaking';
  plankAt(c, x + (shaking ? Math.sin(time * 70 + col) * 1.8 : 0), y + (cr ? cr.offsetY : 0) + (shaking ? 2 : 0), col, shaking ? 'going' : 'whole');
}

/** A wall that a dash opens: still black, but the white is already through it. */
function cracked(k: Ctx, r: Rng, l: boolean, ri: boolean, u: boolean, d: boolean): void {
  k.fillStyle = INK;
  k.fillRect(l ? -1 : 0, u ? -1 : 0, T + (l ? 1 : 0) + (ri ? 1 : 0), T + (u ? 1 : 0) + (d ? 1 : 0));
  k.beginPath();
  const o = { taper: 0, wob: 1.6, vary: 0.5 };
  if (!u) strokePath(k, [[0, 2], [T, 2]], 5, r, o);
  if (!d) strokePath(k, [[0, T - 2], [T, T - 2]], 5, r, o);
  if (!l) strokePath(k, [[2, 0], [2, T]], 5, r, o);
  if (!ri) strokePath(k, [[T - 2, 0], [T - 2, T]], 5, r, o);
  k.fill();
  k.fillStyle = WHITE;
  k.beginPath();
  const cx = T / 2 + r.range(-9, 9);
  const cy = T / 2 + r.range(-9, 9);
  // Cracks run to the middle of each side, so the blocks of one wall share them.
  for (const [ex, ey] of [[T / 2, 0], [T, T / 2], [T / 2, T], [0, T / 2]] as Pt[]) {
    const mx = (cx + ex) / 2 + r.range(-10, 10);
    const my = (cy + ey) / 2 + r.range(-10, 10);
    strokePath(k, [[cx, cy], [mx, my], [ex, ey]], 5, r, { taper: 0, wob: 1, vary: 0.6 });
    strokePath(k, [[mx, my], [mx + r.range(-19, 19), my + r.range(-19, 19)]], 3, r, { taper: 0, taperEnd: 0.8 });
  }
  k.fill();
}

/** Blocks that take turns. Marks: one stroke, two strokes (the beat), a disc, a square (the selector). */
function beat(c: Ctx, p: Page, x: number, y: number, mark: number, on: boolean, flash: boolean, salt: number): void {
  const glyph = (k: Ctx, r: Rng, col: string) => {
    k.fillStyle = col;
    k.beginPath();
    if (mark === 1) strokePath(k, [[33, 17], [31, 47]], 8, r, { taper: 0.1 });
    else if (mark === 2) {
      strokePath(k, [[25, 17], [23, 47]], 7, r, { taper: 0.1 });
      strokePath(k, [[41, 17], [39, 47]], 7, r, { taper: 0.1 });
    } else if (mark === 3) k.arc(T / 2, T / 2, 11, 0, 7);
    else k.rect(T / 2 - 10, T / 2 - 10, 20, 20);
    k.fill();
  };
  if (on && !flash)
    sprite(c, `beat${mark}on${p.paper}${salt % 3}`, x, y, 3, 3, T + 6, T + 6, (k, r) => {
      k.fillStyle = INK;
      k.fillRect(0, 0, T, T);
      k.beginPath();
      strokePath(k, [[1, 1], [T - 1, 1], [T - 1, T - 1], [1, T - 1], [1, 1]], 3, r, { taper: 0, wob: 0.8 });
      k.fill();
      box(k, 7, 7, T - 14, T - 14, null, 2, p.reserve, r, 0);
      glyph(k, r, p.reserve);
    });
  else
    sprite(c, `beat${mark}off${p.paper}${flash}${salt % 3}`, x, y, 3, 3, T + 6, T + 6, (k, r) => {
      const col = flash ? INK : p.far;
      k.fillStyle = col;
      k.beginPath();
      const w = flash ? 4 : 2.2;
      for (let i = 0; i < 4; i++) {
        const a = 4 + i * 15;
        strokePath(k, [[a, 2], [a + 9, 2]], w, r, { taper: 0.1 });
        strokePath(k, [[a, T - 2], [a + 9, T - 2]], w, r, { taper: 0.1 });
        strokePath(k, [[2, a], [2, a + 9]], w, r, { taper: 0.1 });
        strokePath(k, [[T - 2, a], [T - 2, a + 9]], w, r, { taper: 0.1 });
      }
      k.fill();
      k.globalAlpha = flash ? 1 : 0.5;
      glyph(k, r, col);
    });
}

function selector(c: Ctx, p: Page, x: number, y: number, on: boolean, flash: number): void {
  sprite(c, `sel${on}${p.paper}`, x, y, 4, 4, T + 8, T + 8, (k, r) => {
    shape(k, [[4, 4], [T - 4, 4], [T - 4, T - 4], [4, T - 4]], WHITE, 5, INK, r);
    k.fillStyle = INK;
    k.beginPath();
    if (on) k.arc(T / 2, T / 2, 13, 0, 7);
    else k.rect(T / 2 - 12, T / 2 - 12, 24, 24);
    k.fill();
  });
  if (flash > 0) ring(c, x + T / 2, y + T / 2, 40 + (1 - flash) * 26, 3, INK, 9);
}

function sticky(k: Ctx, r: Rng): void {
  k.fillStyle = INK;
  k.fillRect(0, 0, T, T);
  for (let i = 0; i < 5; i++) {
    k.beginPath();
    k.ellipse(6 + i * 13, 1, 8, r.range(4, 6), 0, 0, 7);
    k.ellipse(6 + i * 13, T - 1, 8, r.range(4, 6), 0, 0, 7);
    k.ellipse(1, 6 + i * 13, r.range(4, 6), 8, 0, 0, 7);
    k.ellipse(T - 1, 6 + i * 13, r.range(4, 6), 8, 0, 0, 7);
    k.fill();
  }
  k.fillStyle = WHITE;
  k.beginPath();
  for (let i = 0; i < 6; i++) strokePath(k, arcPts(r.range(10, 54), r.range(10, 54), 5, 4, 3.4, 5.4), 2, r, { taper: 0.3 });
  k.fill();
}

/* -------------------------------------------------------------- mechanisms */

function spring(c: Ctx, p: Page, k: number, tk: number): void {
  const push = k > 0.72 ? -8 * Math.sin(((1 - k) / 0.28) * Math.PI) : Math.sin(k * Math.PI) * 16;
  const top = 49 - push;
  const r = new Rng(tk);
  c.fillStyle = INK;
  c.beginPath();
  strokePath(c, [[9, T - 3], [T - 9, T - 3]], 6, r, { taper: 0 });
  const z: Pt[] = [];
  for (let i = 0; i <= 6; i++) z.push([i % 2 ? 44 : 20, T - 6 - ((T - 8 - top) * i) / 6]);
  strokePath(c, z, 2.8, r, { taper: 0, wob: 0.3 });
  c.fill();
  shape(c, [[7, top - 6], [T - 7, top - 6], [T - 10, top + 3], [10, top + 3]], WHITE, 3.2, INK, r, 0.4);
  void p;
}

function belt(c: Ctx, p: Page, x: number, y: number, dir: number, s: number, l: boolean, ri: boolean): void {
  c.fillStyle = INK;
  c.fillRect(x, y, T, 26);
  c.save();
  c.beginPath();
  c.rect(x, y, T, 26);
  c.clip();
  c.fillStyle = p.reserve;
  const o = (((s * 60 * dir) % 32) + 32) % 32;
  for (let i = -1; i < 3; i++) {
    const q = x + i * 32 + o;
    c.beginPath();
    c.moveTo(q, y + 6);
    c.lineTo(q + 10 * dir, y + 13);
    c.lineTo(q, y + 20);
    c.lineTo(q + 7 * dir, y + 20);
    c.lineTo(q + 17 * dir, y + 13);
    c.lineTo(q + 7 * dir, y + 6);
    c.fill();
  }
  c.restore();
  if (!l || !ri) {
    c.fillStyle = INK;
    c.beginPath();
    c.arc(l ? x + T : x, y + 13, 13, 0, 7);
    c.fill();
  }
}

function piston(c: Ctx, p: Page, x: number, y: number, rot: number, ext: number): void {
  turned(c, x, y, rot, () => {
    if (ext > 1) {
      c.fillStyle = mix(p.paper, '#ffffff', 0.5);
      c.fillRect(3, -ext, T - 6, ext);
      const r = new Rng(4);
      c.fillStyle = INK;
      c.beginPath();
      for (const q of [3, T - 3]) strokePath(c, [[q, 0], [q, -ext]], 5, r, { taper: 0 });
      strokePath(c, [[0, -ext + 2], [T, -ext + 2]], 6, r, { taper: 0 });
      c.fill();
    }
    sprite(c, 'piston', 0, 0, 2, 2, T + 4, T + 4, (k, r) => {
      k.fillStyle = INK;
      k.fillRect(0, 0, T, T);
      k.fillStyle = WHITE;
      k.beginPath();
      strokePath(k, [[T / 2, 48], [T / 2, 14]], 5, r, { taper: 0 });
      strokePath(k, [[18, 28], [T / 2, 13], [46, 28]], 5, r, { taper: 0 });
      k.fill();
    });
  });
}

/**
 * The power lines Nova rides: a white core in a black sleeve, drawn along the very steps the ride takes. A free end is
 * bared: its hairs show the way she is thrown out.
 */
function cables(c: Ctx, sim: GameSimulation, p: Page, c0: number, c1: number, r0: number, r1: number, time: number): void {
  const ways = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
  const live = sim.players.some((pl) => pl.teslaSurf !== null);
  for (let r = r0; r <= r1; r++)
    for (let col = c0; col <= c1; col++) {
      if (!sim.wires[r]?.[col]) continue;
      let mask = 0;
      ways.forEach(([dx, dy], i) => {
        if (sim.canTeslaStep(col, r, col + dx, r + dy)) mask |= 1 << i;
      });
      const n = ways.filter((_, i) => mask & (1 << i)).length;
      const end = n === 1;
      sprite(c, `cable${mask}|${(col + r) % 3}|${live ? take(time, col + r) : 0}|${p.paper}`, col * T, r * T, 20, 20, T + 40, T + 40, (k, g) => {
        const m = T / 2;
        const arms = ways.filter((_, i) => mask & (1 << i));
        const lines: Pt[][] = [];
        if (arms.length === 2 && arms[0][0] + arms[1][0] === 0) lines.push([[m + arms[0][0] * (m + 1), m + arms[0][1] * (m + 1)], [m + arms[1][0] * (m + 1), m + arms[1][1] * (m + 1)]]);
        else for (const [dx, dy] of arms) lines.push([[m, m], [m + dx * (m + 1), m + dy * (m + 1)]]);
        const lay = (w: number, col2: string) => {
          k.fillStyle = col2;
          k.beginPath();
          for (const l of lines) strokePath(k, l, w, g, { taper: 0, wob: 0.5 });
          k.fill();
          if (arms.length !== 2 || arms[0][0] + arms[1][0] !== 0) {
            k.beginPath();
            k.arc(m, m, w / 2, 0, 7);
            k.fill();
          }
        };
        if (end) {
          const [dx, dy] = [-arms[0][0], -arms[0][1]];
          for (let i = -2; i <= 2; i++) {
            const a = Math.atan2(dy, dx) + i * 0.3;
            const l = 40 - Math.abs(i) * 5;
            stroke(k, [[m, m], [m + Math.cos(a) * l, m + Math.sin(a) * l]], 8, INK, g, { taper: 0.05, taperEnd: 0.6, wob: 1 });
            stroke(k, [[m, m], [m + Math.cos(a) * (l - 5), m + Math.sin(a) * (l - 5)]], 4, WHITE, g, { taper: 0.05, taperEnd: 0.6, wob: 1 });
          }
        }
        lay(18, INK);
        lay(live ? 11 : 8, WHITE);
      });
    }
}

function rail(c: Ctx, p: Page, x: number, y: number, live: boolean, time: number, salt: number): void {
  sprite(c, `rail${live}${live ? Math.floor(time * 12 + salt) % 3 : 0}${p.paper}`, x, y, 2, 2, T + 4, T + 4, (k, r) => {
    shape(k, [[3, 3], [T - 3, 3], [T - 3, T - 3], [3, T - 3]], WHITE, 5, INK, r);
    k.fillStyle = INK;
    k.beginPath();
    strokePath(k, [[36, 10], [23, 34], [34, 33], [27, 54], [43, 28], [32, 29], [40, 10]], live ? 5 : 3, r, { taper: 0, wob: live ? 2 : 0.6 });
    k.fill();
  });
}

function fan(c: Ctx, p: Page, x: number, y: number, rot: number, time: number, frozen: boolean): void {
  turned(c, x, y, rot, () => {
    sprite(c, `fan${p.paper}`, 0, 0, 3, 3, T + 6, T + 6, (k, r) => {
      k.fillStyle = INK;
      k.fillRect(0, 0, T, T);
      k.beginPath();
      strokePath(k, [[1, 1], [T - 1, 1], [T - 1, T - 1], [1, T - 1], [1, 1]], 4, r, { taper: 0, wob: 0.8 });
      k.fill();
      k.fillStyle = p.reserve;
      k.beginPath();
      k.arc(T / 2, T / 2, 25, 0, 7);
      k.fill();
      hatch(k, 6, 6, T - 6, T - 6, 0.8, 5, 3, INK, r, (qx, qy) => (Math.hypot(qx - 32, qy - 32) < 25 ? (qy - 20) / 40 : 0), { step: 5 });
    });
    c.save();
    c.translate(T / 2, T / 2);
    c.rotate(frozen ? 0.3 : (Math.floor(time * 24) / 24) * 13);
    c.fillStyle = INK;
    for (let i = 0; i < 3; i++) {
      c.rotate((Math.PI * 2) / 3);
      c.beginPath();
      c.moveTo(0, -4);
      c.quadraticCurveTo(14, -17, 24, -6);
      c.quadraticCurveTo(16, 0, 0, 4);
      c.fill();
    }
    c.beginPath();
    c.arc(0, 0, 5.5, 0, 7);
    c.fill();
    c.restore();
  });
}

/** Wind: long strokes of white that run with it and curl where it dies. */
function gust(c: Ctx, x: number, y: number, rot: number, len: number, time: number, salt: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(((rot - 1) * Math.PI) / 2);
  const r0 = T / 2;
  c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const seed = salt * 5 + i;
    const k = (time * (0.62 + (seed % 3) * 0.1) + seed * 0.317) % 1;
    const lane = (i - 1) * 21 + noise1(seed, 3) * 9;
    const L = 130 + (seed % 4) * 40;
    const head = r0 + k * (len + L * 0.4);
    const pts: Pt[] = [];
    const w: number[] = [];
    for (let j = 0; j <= 14; j++) {
      const u = j / 14;
      const q = head - L * (1 - u);
      if (q < r0 || q > r0 + len) continue;
      pts.push([q, lane + Math.sin(q * 0.013 + seed) * 7]);
      w.push(u);
    }
    if (pts.length < 3) continue;
    // Curl, when the front reaches the end of the stream.
    if (head > r0 + len - 30) {
      const [ex, ey] = pts[pts.length - 1];
      const s = i % 2 ? 1 : -1;
      pts.push(...arcPts(ex, ey - 11 * s, 11, 11, (Math.PI / 2) * s, (Math.PI / 2 - 4.1) * s, 9).map((q) => q as Pt));
    }
    c.fillStyle = WHITE;
    c.beginPath();
    strokePath(c, pts, 5, new Rng(seed), { taper: 0.6, taperEnd: 0.12, wob: 0.4, vary: 0.2, step: 5 });
    c.fill();
  }
  c.restore();
}

function molten(c: Ctx, x: number, y: number, top: boolean, time: number, col: number): void {
  c.fillStyle = RED;
  if (!top) {
    c.fillRect(x, y, T, T);
    return;
  }
  // Same slashes as the spikes, thrown up by the bath: it kills the same way.
  const y0 = y + 16;
  c.fillRect(x, y0, T, T - 16);
  c.beginPath();
  c.moveTo(x, y0 + 2);
  for (let i = 0; i < 4; i++) {
    const h = 10 + noise1(time * 1.7 + (col * 4 + i) * 0.9, 5) * 9;
    c.quadraticCurveTo(x + i * 16 + 5, y0, x + i * 16 + 9, y0 - h);
    c.quadraticCurveTo(x + i * 16 + 11, y0, x + i * 16 + 16, y0 + 2);
  }
  c.fill();
  c.fillStyle = RED_DEEP;
  c.beginPath();
  strokePath(c, [[x + 6, y0 + 14], [x + 30, y0 + 16], [x + 54, y0 + 13]], 3, new Rng(col + (Math.floor(time * 3) % 3)), { taper: 0.4 });
  c.fill();
}

function water(c: Ctx, p: Page, x: number, y: number, top: boolean, time: number, col: number, frozen: boolean): void {
  c.fillStyle = frozen ? mix(p.paper, '#ffffff', 0.5) : p.wash3;
  const y0 = top ? y + 8 : y;
  c.fillRect(x, y0, T, T - (y0 - y));
  const r = new Rng(col * 3 + (Math.floor(time * 2.5) % 3));
  c.fillStyle = INK;
  c.beginPath();
  if (top) strokePath(c, frozen ? [[x, y0 + 2], [x + T, y0 + 2]] : [[x, y0], [x + 16, y0 + 5], [x + 32, y0], [x + 48, y0 + 5], [x + T, y0]], frozen ? 6 : 3.4, r, { taper: 0 });
  strokePath(c, [[x + 12, y + 34], [x + 26, y + 37], [x + 42, y + 33]], 1.8, r, { taper: 0.4 });
  c.fill();
}

function laser(c: Ctx, on: number, time: number, frozen: boolean): void {
  const r = new Rng(Math.floor(time * 20) % 5);
  c.fillStyle = INK;
  c.fillRect(20, 0, 24, 5);
  c.fillRect(20, T - 5, 24, 5);
  if (frozen) {
    c.fillStyle = WHITE;
    c.fillRect(27, 0, 10, T);
    c.fillStyle = INK;
    c.beginPath();
    for (const q of [26, 38]) strokePath(c, [[q, 0], [q, T]], 3, r, { taper: 0 });
    c.fill();
    return;
  }
  if (on > 0.05) {
    c.fillStyle = RED;
    c.beginPath();
    for (const q of [26, 32, 38]) strokePath(c, [[q, -1], [q + r.range(-4, 4), 32], [q, T + 1]], 6.5 * on, r, { taper: 0, wob: 2 });
    c.fill();
  } else {
    c.fillStyle = RED_DEEP;
    c.beginPath();
    for (let i = 0; i < 4; i++) strokePath(c, [[32, 7 + i * 14], [32, 13 + i * 14]], 2, r, { taper: 0.1 });
    c.fill();
  }
}

function electro(c: Ctx, x: number, y: number, time: number, salt: number): void {
  sprite(c, `electro${(Math.floor(time * 9) + salt) % 4}`, x, y, 8, 8, T + 16, T + 16, (k, r) => {
    k.fillStyle = INK;
    k.fillRect(0, 0, T, T);
    k.fillStyle = RED;
    k.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = r.range(0, 6.28);
      const q: Pt = [32 + Math.cos(a) * 36, 32 + Math.sin(a) * 36];
      strokePath(k, [[32 + Math.cos(a + 0.5) * 12, 32 + Math.sin(a + 0.5) * 12], [32 + Math.cos(a - 0.2) * 24, 32 + Math.sin(a - 0.2) * 24], q], 6, r, { taper: 0, taperEnd: 0.6, wob: 2 });
    }
    k.fill();
  });
}

function floaty(c: Ctx, p: Page, x: number, y: number, time: number, col: number, row: number, l: boolean, ri: boolean, u: boolean, d: boolean): void {
  c.fillStyle = mix(p.paper, '#ffffff', 0.3);
  c.fillRect(x, y, T, T);
  const r = new Rng(col * 31 + row * 7 + take(time, col + row));
  c.fillStyle = WHITE;
  // Bubbles: open circles that rise either way, since nothing falls here.
  const s = (col * 73 + row * 151) % 97;
  const by = y + T - ((time * (9 + (s % 7)) + s * 3) % T);
  c.beginPath();
  strokePath(c, arcPts(x + 12 + ((s * 7) % 40), by, 5 + (s % 4), 5 + (s % 4), 0.3, 6), 2.6, r, { taper: 0.1, wob: 0.3 });
  c.fill();
  c.fillStyle = INK;
  c.beginPath();
  const dash = (a: Pt, b: Pt) => {
    for (let i = 0; i < 3; i++) {
      const q = (i + 0.15) / 3;
      const w = (i + 0.75) / 3;
      strokePath(c, [[a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q], [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w]], 2.6, r, { taper: 0.2, wob: 0.6 });
    }
  };
  if (l) dash([x, y], [x, y + T]);
  if (ri) dash([x + T, y], [x + T, y + T]);
  if (u) dash([x, y], [x + T, y]);
  if (d) dash([x, y + T], [x + T, y + T]);
  c.fill();
}

/** Matter a dash swims through: white gouache not yet dry, with the brush still in it. */
function dream(c: Ctx, p: Page, x: number, y: number, time: number, col: number, row: number, l: boolean, ri: boolean, u: boolean, d: boolean): void {
  c.fillStyle = mix(WHITE, p.paper, 0.22);
  c.fillRect(x, y, T, T);
  c.fillStyle = p.wash2;
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const yy = y + 9 + i * 16;
    const pts: Pt[] = [];
    for (let k = 0; k <= 6; k++) {
      const q = x + (k / 6) * T;
      pts.push([q, yy + Math.sin(q * 0.021 + time * 0.9 + (row * 4 + i) * 0.9) * 6]);
    }
    strokePath(c, pts, 3 + ((i + row) % 3) * 1.6, new Rng(7), { taper: 0, wob: 0, vary: 0 });
  }
  c.fill();
  const r = new Rng(col * 31 + row * 7 + take(time, 1));
  c.fillStyle = INK;
  c.beginPath();
  const o = { taper: 0, wob: 1.6, vary: 0.4 };
  if (l) strokePath(c, [[x + 2, y], [x + 2, y + T]], 4, r, o);
  if (ri) strokePath(c, [[x + T - 2, y], [x + T - 2, y + T]], 4, r, o);
  if (u) strokePath(c, [[x, y + 2], [x + T, y + 2]], 4, r, o);
  if (d) strokePath(c, [[x, y + T - 2], [x + T, y + T - 2]], 4, r, o);
  c.fill();
}

function bumper(c: Ctx, p: Page, x: number, y: number, rot: number, flash: number): void {
  c.save();
  c.translate(x + T / 2, y + T / 2);
  c.rotate([-0.25, 0.25, 0.75, -0.75][rot & 3] * Math.PI);
  const s = 1 + flash * 0.25;
  c.scale(s, s);
  sprite(c, `bump${p.paper}`, 0, 0, 34, 34, 68, 68, (k, r) => {
    shape(k, arcPts(0, 0, 28, 28, 0, 6.1, 18), WHITE, 4.4, INK, r);
    k.fillStyle = INK;
    k.beginPath();
    k.moveTo(21, 0);
    k.lineTo(-3, -16);
    k.lineTo(2, -5);
    k.lineTo(-19, -5);
    k.lineTo(-19, 5);
    k.lineTo(2, 5);
    k.lineTo(-3, 16);
    k.fill();
  });
  c.restore();
}

function glass(c: Ctx, p: Page, x: number, y: number, state: string, salt: number): void {
  if (state === 'shattered') {
    sprite(c, `glassgone${p.far}`, x, y, 2, 2, T + 4, T + 4, (k, r) => {
      k.fillStyle = p.far;
      k.beginPath();
      for (const q of [[[3, 14], [3, 3], [14, 3]], [[T - 14, 3], [T - 3, 3], [T - 3, 14]], [[T - 3, T - 14], [T - 3, T - 3], [T - 14, T - 3]], [[14, T - 3], [3, T - 3], [3, T - 14]]] as Pt[][]) strokePath(k, q, 2, r);
      k.fill();
    });
    return;
  }
  sprite(c, `glass${state}${salt % 3}${p.paper}`, x, y, 2, 2, T + 4, T + 4, (k, r) => {
    shape(k, [[2, 2], [T - 2, 2], [T - 2, T - 2], [2, T - 2]], mix(p.paper, '#ffffff', 0.62), 3.6, INK, r, 0.6);
    k.fillStyle = INK;
    k.beginPath();
    strokePath(k, [[14, 40], [40, 12]], 2, r, { taper: 0.4 });
    strokePath(k, [[22, 46], [44, 22]], 1.4, r, { taper: 0.4 });
    if (state === 'cracking') for (let i = 0; i < 6; i++) strokePath(k, [[32, 32], [r.range(2, 62), r.range(2, 62)]], 3, r, { taper: 0.02 });
    k.fill();
  });
}

function memory(c: Ctx, p: Page, x: number, y: number, live: boolean, time: number): void {
  sprite(c, `mem${live}${p.paper}${live ? Math.floor(time * 8) % 3 : 0}`, x, y, 3, 3, T + 6, T + 6, (k, r) => {
    k.fillStyle = INK;
    k.fillRect(0, 0, T, T);
    k.fillStyle = WHITE;
    k.beginPath();
    const n = live ? 3 : 2;
    for (let i = 0; i < n; i++) strokePath(k, arcPts(20 - i * 2, 32, 10 + i * 11, 10 + i * 11, -0.9, 0.9), live ? 5 : 3.2, r, { taper: 0.1 });
    k.arc(17, 32, 4.5, 0, 7);
    k.fill();
  });
}

function portal(c: Ctx, sim: GameSimulation, p: Page, x: number, y: number, col: number, row: number, time: number): void {
  const n = sim.portalNetwork().at(col, row);
  const cx = x + T / 2;
  const cy = y + T / 2;
  well(c, p, cx, cy, 27, 30, time);
  if (n) {
    c.save();
    c.translate(cx, cy - 46);
    tracePortalSymbol(c, PORTAL_CHANNELS[n.settings.channel].symbol, 9);
    c.fillStyle = WHITE;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.stroke();
    c.restore();
  }
}

/** A hole in the page: black, and the spiral of the pen going down. */
export function well(c: Ctx, p: Page, x: number, y: number, rx: number, ry: number, time: number): void {
  const r = new Rng(take(time, 2));
  shape(c, arcPts(x, y, rx, ry, 0, 6.2, 26), INK, 4, INK, r);
  c.fillStyle = p.reserve;
  c.beginPath();
  for (let arm = 0; arm < 3; arm++) {
    const pts: Pt[] = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      const a = u * 4.4 + arm * 2.09 + time * 1.6;
      pts.push([x + Math.cos(a) * rx * (0.9 - u * 0.8), y + Math.sin(a) * ry * (0.9 - u * 0.8)]);
    }
    strokePath(c, pts, Math.min(5, rx * 0.12), r, { taper: 0.05, taperEnd: 0.7, wob: 0.3 });
  }
  c.fill();
}

function star(c: Ctx, p: Page, x: number, y: number, dying: boolean, on: boolean, spin: number, left: number, time: number): void {
  const cx = x + T / 2;
  const cy = y + T / 2;
  const r = new Rng(take(time, x));
  c.fillStyle = on ? INK : p.far;
  c.beginPath();
  const n = dying ? 9 : 16;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (spin ? spin * time * 2.4 : time * 0.2);
    if (spin && i / n > left) continue;
    strokePath(c, arcPts(cx, cy, ORBIT_RADIUS, ORBIT_RADIUS, a, a + (dying ? 0.1 : 0.2), 4), spin ? 4 : 2.4, r, { taper: 0.1, wob: 0.4 });
  }
  c.fill();
  sprite(c, `star${dying}${on}${p.paper}${take(time, x)}`, cx, cy, 40, 40, 80, 80, (k, q) => {
    const pts: Pt[] = [];
    const m = dying ? 5 : 8;
    for (let i = 0; i < m * 2; i++) pts.push([Math.cos((i / m) * Math.PI) * (i % 2 ? 13 : 28 + q.range(-3, 4)), Math.sin((i / m) * Math.PI) * (i % 2 ? 13 : 28 + q.range(-3, 4))]);
    shape(k, pts, on ? WHITE : p.paper, 3.6, on ? INK : p.far, q);
  });
}

/* ------------------------------------------------------------------ things */

function platform(c: Ctx, p: Page, x: number, y: number, w: number, h: number, track: [number, number, number, number] | null): void {
  if (track) line(c, track[0], track[1], track[2], track[3], 2.4, p.far, new Rng(1), { taper: 0.01 });
  sprite(c, `plat${w}x${h}${p.paper}`, x, y, w / 2 + 6, h / 2 + 6, w + 12, h + 22, (k, r) => {
    k.fillStyle = INK;
    k.fillRect(-w / 2, -h / 2, w, h);
    k.beginPath();
    strokePath(k, [[-w / 2, -h / 2 + 2], [w / 2, -h / 2 + 2]], 5, r, { taper: 0 });
    k.fill();
    k.fillStyle = p.reserve;
    for (const s of [-1, 1]) {
      k.beginPath();
      k.arc(s * w * 0.3, 0, Math.min(7, h * 0.3), 0, 7);
      k.fill();
    }
  });
}

function crystal(c: Ctx, p: Page, x: number, y: number, kind: 'dash' | 'gravity', on: boolean, time: number, phase: number): void {
  const tk = take(time, phase * 10);
  const bob = on ? Math.sin(time * 2.4 + phase) * 3 : 0;
  if (kind === 'dash') {
    sprite(c, `cd${on}${tk}${p.paper}`, x, y + bob, 46, 52, 92, 104, (k, r) => {
      const pts: Pt[] = [[2, -31], [21, -7], [3, 30], [-19, -4]];
      shape(k, pts, on ? WHITE : null, on ? 4.6 : 2.2, on ? INK : p.far, r, 0.8);
      k.fillStyle = on ? INK : p.far;
      k.beginPath();
      if (on) {
        strokePath(k, [[-18, -4], [-3, 2], [20, -7]], 2.2, r, { taper: 0.05 });
        strokePath(k, [[2, -30], [-3, 2], [3, 29]], 2.2, r, { taper: 0.05 });
        for (let i = 0; i < 4; i++) strokePath(k, [[1 + i * 4, -1 - i], [3 + i * 1.6, 22 - i * 5]], 1.6, r, { taper: 0.3 });
        // Short rays, as one draws something that matters.
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * 6.283 + 0.2;
          strokePath(k, [[Math.cos(a) * 34, Math.sin(a) * 39], [Math.cos(a) * r.range(40, 44), Math.sin(a) * r.range(46, 50)]], 2.6, r, { taper: 0.1 });
        }
      }
      k.fill();
    });
    return;
  }
  // Gravity: a drop that keeps turning over inside a white disc.
  sprite(c, `cg${on}${tk}${p.paper}`, x, y + bob, 44, 44, 88, 88, (k, r) => {
    if (on) shape(k, arcPts(0, 0, 27, 27, 0, 6.24, 44), WHITE, 4.6, INK, r, 0.5);
    else {
      k.fillStyle = p.far;
      k.beginPath();
      for (let i = 0; i < 7; i++) strokePath(k, arcPts(0, 0, 27, 27, i * 0.9, i * 0.9 + 0.5, 5), 2.2, r);
      k.fill();
    }
    if (on) {
      k.fillStyle = INK;
      k.beginPath();
      for (let i = 0; i < 4; i++) {
        const s = i < 2 ? -1 : 1;
        const q = i % 2 ? -9 : 9;
        strokePath(k, [[q, s * 34], [q * 0.9, s * 41]], 2.6, r, { taper: 0.1 });
      }
      strokePath(k, [[0, -34], [0, -43]], 2.6, r);
      strokePath(k, [[0, 34], [0, 43]], 2.6, r);
      k.fill();
    }
  });
  c.save();
  c.translate(x, y + bob);
  const cyc = (time * 0.55 + phase) % 2;
  const flip = cyc < 1 ? 1 : -1;
  const near = Math.min(cyc % 1, 1 - (cyc % 1));
  c.scale(1, flip * Math.min(1, near * 9 + 0.1));
  // On white, whatever the page: the drop is dark.
  c.fillStyle = on ? (p.night ? p.paper : INK) : p.far;
  c.beginPath();
  c.moveTo(-2, -20);
  c.bezierCurveTo(0, -9, -12, -6, -12, 5);
  c.bezierCurveTo(-12, 19, 12, 19, 12, 5);
  c.bezierCurveTo(12, -6, 3, -8, -2, -20);
  if (on) c.fill();
  else {
    c.strokeStyle = p.far;
    c.lineWidth = 2;
    c.stroke();
  }
  c.restore();
}

/** Checkpoint: one of the lamps she left on the way. Lit, the page is bare white around it. */
function lantern(c: Ctx, p: Page, x: number, y: number, on: boolean, time: number): void {
  const tk = on ? take(time, 4) : 0;
  sprite(c, `lamp${on}${tk}${p.paper}`, x, y, 90, 160, 180, 164, (k, r) => {
    if (on) {
      k.fillStyle = mix(p.paper, '#ffffff', 0.6);
      k.beginPath();
      k.arc(18, -86, 62, 0, 7);
      k.fill();
      k.fillStyle = INK;
      k.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.283;
        strokePath(k, [[18 + Math.cos(a) * 45, -86 + Math.sin(a) * 45], [18 + Math.cos(a) * r.range(52, 60), -86 + Math.sin(a) * r.range(52, 60)]], 2.2, r, { taper: 0.2 });
      }
      k.fill();
    }
    k.fillStyle = INK;
    k.beginPath();
    strokePath(k, [[-12, -1], [-13, -60], [-12, -122]], 5.4, r, { taper: 0 });
    strokePath(k, curvePts([[-12, -120], [-8, -134], [12, -134], [18, -118]], 10), 4, r, { taper: 0 });
    strokePath(k, [[-26, -2], [4, -2]], 6, r, { taper: 0.02 });
    strokePath(k, [[-12, -30], [-24, -4]], 3, r, { taper: 0 });
    k.fill();
    // The lantern itself.
    shape(k, [[8, -103], [28, -103], [32, -72], [4, -72]], on ? WHITE : p.paper, 3.6, INK, r, 0.5);
    k.fillStyle = INK;
    k.beginPath();
    k.moveTo(5, -103);
    k.lineTo(18, -118);
    k.lineTo(31, -103);
    k.fill();
    k.fillRect(2, -73, 32, 6);
    if (on) {
      k.beginPath();
      k.moveTo(18, -97);
      k.bezierCurveTo(26, -86, 24, -77, 18, -77);
      k.bezierCurveTo(12, -77, 11, -86, 18, -97);
      k.fill();
    } else hatch(k, 6, -101, 30, -74, 1, 5, 2.4, INK, r, () => 0.8, { step: 4 });
  });
}

/** A desk blotter: a rocker with a knob, its paper already stained, and what it has dried under it. */
function blotter(c: Ctx, p: Page, x: number, y: number, time: number): void {
  sprite(c, `blotter${take(time, 1)}${p.paper}`, x, y - 4, 56, 50, 112, 100, (k, r) => {
    k.lineCap = 'round';
    // the paper, curved under the wood
    shape(k, [[-40, -4], [-34, 14], [-18, 26], [0, 30], [18, 26], [34, 14], [40, -4]], WHITE, 5, INK, r);
    k.fillStyle = INK;
    for (const [bx, by, br] of [[-14, 19, 5], [6, 22, 7], [20, 14, 3.5]]) {
      k.beginPath();
      k.ellipse(bx, by, br, br * 0.6, 0.2, 0, 7);
      k.fill();
    }
    // the board and the knob
    shape(k, [[-44, -14], [44, -14], [44, -2], [-44, -2]], INK, 4, INK, r);
    shape(k, arcPts(0, -31, 11, 10, 0, 6.1, 16), WHITE, 5, INK, r);
    k.beginPath();
    strokePath(k, [[0, -22], [0, -13]], 8, r, { taper: 0.05 });
    for (const s of [-1, 1]) strokePath(k, [[s * 50, 24], [s * 46, 34]], 3, r, { taper: 0.1 });
    k.fill();
  });
}

/** A splinter of the false sky she lit for the crew: a star cut out of paper. */
function gift(c: Ctx, p: Page, x: number, y: number, time: number): void {
  sprite(c, `gift${take(time, 1)}${p.paper}`, x, y, 50, 50, 100, 100, (k, r) => {
    shape(k, arcPts(0, 0, 32, 32, 0, 6.1, 24), WHITE, 5, INK, r);
    k.fillStyle = INK;
    k.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      strokePath(k, [[Math.cos(a) * 38, Math.sin(a) * 38], [Math.cos(a) * 47, Math.sin(a) * 47]], 3, r, { taper: 0.1 });
    }
    strokePath(k, [[0, -17], [0, 17]], 6, r, { taper: 0.05 });
    strokePath(k, [[-17, 0], [17, 0]], 6, r, { taper: 0.05 });
    k.fill();
  });
}

/* ------------------------------------------------------------- the grapple */

function grapples(rd: GravityRenderer, c: Ctx, sim: GameSimulation, p: Page, seen: (x: number, y: number, m?: number) => boolean): void {
  const pl = sim.player;
  const time = sim.worldTime;
  const aimed = pl.grappleActive || sim.celesteRespawn || pl.orbit ? null : sim.grappleTarget(pl);
  for (const n of sim.grappleNodes) {
    if (!seen(n.x, n.y, 400 + n.amp)) continue;
    const swing = isSwingAnchor(n);
    const held = sim.players.some((q) => q.grappleActive?.nodeId === n.id);
    const spent = !held && pl.grappleSpent.includes(n.id);
    if (n.amp > 0) {
      sprite(c, `rail${n.amp}`, n.baseX, n.y, n.amp + 30, 16, n.amp * 2 + 60, 32, (k, r) => {
        k.fillStyle = INK;
        k.beginPath();
        strokePath(k, [[-n.amp - 22, -3], [n.amp + 22, -3]], 4, r, { taper: 0 });
        strokePath(k, [[-n.amp - 22, 4], [n.amp + 22, 4]], 2, r, { taper: 0 });
        for (let i = -n.amp; i <= n.amp; i += 32) strokePath(k, [[i, -3], [i + 3, 4]], 2, r, { taper: 0 });
        for (const s of [-1, 1]) strokePath(k, [[s * (n.amp + 22), -13], [s * (n.amp + 22), 13]], 6, r, { taper: 0 });
        k.fill();
      });
    } else {
      // Hung from the first wall above.
      const col = Math.floor(n.x / T);
      let row = Math.floor(n.y / T) - 1;
      while (row > 0 && sim.tiles[row]?.[col] === TileType.AIR) row--;
      const top = (row + 1) * T;
      if (sim.tiles[row]?.[col] === TileType.SOLID && n.y - top > 24) line(c, n.x, top - 3, n.x, n.y - 20, 3.4, INK, new Rng(n.id), { taper: 0, wob: 0.8 });
    }
    if (aimed === n) {
      const dx = n.x - pl.x;
      const dy = n.y - pl.y;
      const d = Math.hypot(dx, dy) || 1;
      c.fillStyle = INK;
      c.beginPath();
      const r = new Rng(take(time));
      for (let q = 40 + ((time * 40) % 26); q < d - 40; q += 26) strokePath(c, [[pl.x + (dx / d) * q, pl.y + (dy / d) * q], [pl.x + (dx / d) * (q + 13), pl.y + (dy / d) * (q + 13)]], 3, r, { taper: 0.1, wob: 0.4 });
      c.fill();
      ring(c, n.x, n.y, 40 + Math.sin(time * 7) * 2, 3, INK, take(time));
      keycap(c, n.x, n.y - 72, rd.grappleKey);
    }
    sprite(c, `anchor${swing}${held}${spent}${take(time, n.phase)}${p.paper}`, n.x, n.y, 40, 40, 80, 100, (k, r) => {
      const col = spent ? p.far : INK;
      if (swing) {
        k.fillStyle = col;
        k.beginPath();
        strokePath(k, [[0, 18], [2, 38]], 3.4, r, { taper: 0 });
        k.fill();
        shape(k, arcPts(2, 45, 8, 8, 0, 6.24, 24), spent ? null : INK, 3, col, r);
      } else {
        k.fillStyle = col;
        k.beginPath();
        for (let i = 0; i < 3; i++) {
          const a = -1.57 + i * 2.094 + 1.05;
          strokePath(k, curvePts([[Math.cos(a) * 18, Math.sin(a) * 18], [Math.cos(a) * 34, Math.sin(a) * 34], [Math.cos(a + 0.65) * 32, Math.sin(a + 0.65) * 32]], 8), 7, r, { taper: 0, taperEnd: 0.7 });
        }
        k.fill();
      }
      shape(k, arcPts(0, 0, 18, 18, 0, 6.24, 36), spent ? p.paper : WHITE, spent ? 2.6 : 5.6, col, r, 0.6);
      k.fillStyle = col;
      k.beginPath();
      k.arc(0, 0, held ? 8 : 4.5, 0, 7);
      k.fill();
    });
  }
}

/** The rope Nova throws is the one round her waist: laid strands, black on a paper edge. */
export function drawRopeTo(c: Ctx, x0: number, y0: number, x1: number, y1: number, paper: string): void {
  const r = new Rng(8);
  const d = Math.hypot(x1 - x0, y1 - y0) || 1;
  const ux = (x1 - x0) / d;
  const uy = (y1 - y0) / d;
  c.fillStyle = paper;
  c.beginPath();
  strokePath(c, [[x0, y0], [x1, y1]], 10, r, { taper: 0, wob: 0, vary: 0 });
  c.fill();
  c.fillStyle = INK;
  c.beginPath();
  strokePath(c, [[x0, y0], [x1, y1]], 6, r, { taper: 0, wob: 0.3, vary: 0.05 });
  c.fill();
  c.fillStyle = WHITE;
  c.beginPath();
  for (let q = 14; q < d - 14; q += 11) {
    const x = x0 + ux * q;
    const y = y0 + uy * q;
    strokePath(c, [[x - uy * 2.4 - ux * 3, y + ux * 2.4 - uy * 3], [x + uy * 2.4 + ux * 3, y - ux * 2.4 + uy * 3]], 1.8, r, { taper: 0, wob: 0, vary: 0 });
  }
  c.fill();
}

export function keycap(c: Ctx, x: number, y: number, label: string): void {
  sprite(c, `key${label}`, x, y, 50, 24, 100, 48, (k, r) => {
    k.font = `24px ${PRINT}`;
    const w = Math.max(30, k.measureText(label).width + 20);
    shape(k, [[-w / 2, -17], [w / 2, -17], [w / 2, 15], [-w / 2, 15]], WHITE, 3, INK, r, 0.7);
    k.fillStyle = INK;
    k.fillRect(-w / 2 + 1, 13, w, 5);
    write(k, label, 0, 8, 24, INK, { font: PRINT, align: 'center', weight: 0.6 });
  });
}

export function ring(c: Ctx, x: number, y: number, rad: number, w: number, col: string, seed: number): void {
  c.fillStyle = col;
  c.beginPath();
  const r = new Rng(seed);
  for (let i = 0; i < 4; i++) strokePath(c, arcPts(x, y, rad, rad, i * 1.571 + 0.12, i * 1.571 + 1.3, 9), w, r, { taper: 0.2, wob: 0.8 });
  c.fill();
}

/* ------------------------------------------------------------------- story */

function prop(c: Ctx, p: Page, kind: string, x: number, y: number, read: boolean, near: boolean, time: number, scene?: string): void {
  if (kind === 'nova_carcass') {
    // One of the earlier ones, lying where she stopped. Only the drawing is left of her.
    const pose: Pose = { facing: 1, flip: 1, tilt: 0, state: 'idle', run: 0, vx: 0, vy: 0, sx: 1, sy: 1, dash: false, charge: false, time: 0, take: 0, eyes: 'shut' };
    c.save();
    c.translate(x, y - 14);
    c.rotate(-1.42);
    drawNova(c, 0, 0, pose, p.paper);
    c.restore();
    const n = /nova(\d)/.exec(scene ?? '')?.[1];
    if (n) sprite(c, `nb${n}`, x + 34, y - 46, 40, 34, 80, 44, (k) => write(k, `n° ${n}`, 0, 0, 27, INK, { align: 'center', rot: -0.08 }));
  } else {
    // The Heart speaks here: a horn on a post, and the slip of paper it prints.
    sprite(c, `horn${read}${p.paper}`, x, y, 50, 130, 100, 134, (k, r) => {
      k.fillStyle = INK;
      k.beginPath();
      strokePath(k, [[0, 0], [-1, -62]], 7, r, { taper: 0 });
      strokePath(k, [[-19, -2], [19, -2]], 7, r, { taper: 0 });
      k.fill();
      shape(k, [[-24, -98], [22, -98], [24, -58], [-22, -58]], INK, 3, INK, r);
      shape(k, [[-9, -112], [15, -125], [21, -92], [-5, -90]], read ? p.paper : WHITE, 3, INK, r);
      k.fillStyle = INK;
      k.beginPath();
      if (!read) for (let i = 0; i < 3; i++) strokePath(k, [[-2 + i * 1.6, -109 + i * 6], [13 + i * 1.5, -116 + i * 6]], 1.7, r, { taper: 0.1 });
      k.fill();
      k.fillStyle = p.reserve;
      for (let i = 0; i < 4; i++) k.fillRect(-15 + i * 9, -82, 4, 15);
    });
  }
  if (near) {
    const label = tr('prompt.read').replace('↑', '').trim();
    keycap(c, x, y - 152 + Math.sin(time * 4) * 2, '↑ ' + label);
  }
}

/** Between two chapters: the page is torn through. */
function airlocks(c: Ctx, sim: GameSimulation, v: View, time: number): void {
  if (sim.continuousRegions.length === 0 || !sim.level.precision) return;
  for (const pair of getPortalSeams(sim))
    for (const [side, other] of [[pair.a, pair.b], [pair.b, pair.a]] as const) {
      if (side.x < v.x - 140 || side.x > v.x + v.w + 140 || side.y1 < v.y - 120 || side.y0 > v.y + v.h + 120) continue;
      const to = pageOf(other.regionId, other.zone);
      const h = (side.y1 - side.y0) / 2 + 2;
      well(c, to, side.x, (side.y0 + side.y1) / 2, 50, h, time);
      const target = sim.continuousRegions.find((q) => q.id === other.regionId);
      const name = sectorLabel(target?.name ?? '', other.zone);
      sprite(c, `to${name}`, side.x, side.y0 - 16, 200, 34, 400, 44, (k) => {
        k.font = `26px ${PRINT}`;
        const w = k.measureText(name).width + 26;
        stroke(k, [[-w / 2, -9], [w / 2, -9]], 34, INK, new Rng(name), { taper: 0.03, wob: 2 });
        write(k, name, 0, 0, 26, to.paper, { font: PRINT, align: 'center', weight: 0 });
      });
    }
}

export { blot };
