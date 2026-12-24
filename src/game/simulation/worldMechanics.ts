// Interactive world: cracked walls, switches, wiring, portals, key doors, special platforming blocks, moving platforms.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { t } from '../i18n';
import { FREEZE_FLASH_TIME, FREEZE_RADIUS, Rotation, TILE_SIZE, TileType, WireType, ZONES } from '../types';
import { canPortConnect, computeWiringPower, getCellPortMask, isElectricTube, PORT_D, PORT_L, PORT_R, PORT_U } from '../wiring';
import type { CryoPistonState, GameSimulation, InputState, PlayerState } from '../simulation';
import { clamp } from './helpers';
import { conveyorSpeed } from '../conveyors';
import { buildPortalNetwork, collectPortals, isPortalTile, portalGroupKey, PORTAL_CHANNELS, readPortal, type PortalNetwork, type PortalNode } from '../portals';
import { WIND_REACH, tileReach } from '../reach';
import { beatNearness, windNearness } from '../audio/windFalloff';

/** Speed from a horizontal wind stream lasts the whole flight once she leaves it (landing ends it). */
const WIND_AIR_CARRY_TIME = 2.5;

export function shatterCrackedAt(this: GameSimulation, col: number, row: number): boolean {
  if (col <= 0 || col >= this.level.cols - 1 || row <= 0 || row >= this.level.rows - 1) return false;
  if (this.tiles[row][col] !== TileType.CRACK) return false;
  this.tiles[row][col] = TileType.AIR;
  this.brokenCrackCells.add(row * this.level.cols + col);
  if (this.level.precision) this.cracksSinceAnchor.push(row * this.level.cols + col);
  this.autoTileDirty = true;
  const cx = (col + 0.5) * TILE_SIZE;
  const cy = (row + 0.5) * TILE_SIZE;
  this.audio?.destroy();
  this.addShockwave(cx, cy, 88, '#38f9d7', 420);
  this.spawnParticles(cx, cy, 18, '#ff8a5c', 220, 0.45, 4.2, 240);
  this.trauma = Math.min(1, this.trauma + 0.32);
  return true;
}

export function shatterCrackedNearby(this: GameSimulation, x: number, y: number, radius: number): number {
  let broken = 0;
  const c0 = clamp(Math.floor((x - radius) / TILE_SIZE), 1, this.level.cols - 2);
  const c1 = clamp(Math.floor((x + radius) / TILE_SIZE), 1, this.level.cols - 2);
  const r0 = clamp(Math.floor((y - radius) / TILE_SIZE), 1, this.level.rows - 2);
  const r1 = clamp(Math.floor((y + radius) / TILE_SIZE), 1, this.level.rows - 2);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const cx = (c + 0.5) * TILE_SIZE;
      const cy = (r + 0.5) * TILE_SIZE;
      if (Math.hypot(cx - x, cy - y) <= radius + 24) {
        if (this.shatterCrackedAt(c, r)) broken++;
      }
    }
  }
  return broken;
}

export function toggleSwitchesNearby(this: GameSimulation, x: number, y: number, radius: number): void {
  const c0 = clamp(Math.floor((x - radius) / TILE_SIZE), 0, this.level.cols - 1);
  const c1 = clamp(Math.floor((x + radius) / TILE_SIZE), 0, this.level.cols - 1);
  const r0 = clamp(Math.floor((y - radius) / TILE_SIZE), 0, this.level.rows - 1);
  const r1 = clamp(Math.floor((y + radius) / TILE_SIZE), 0, this.level.rows - 1);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const cx = (c + 0.5) * TILE_SIZE;
      const cy = (r + 0.5) * TILE_SIZE;
      if (Math.hypot(cx - x, cy - y) > radius + 24) continue;
      if (this.tiles[r][c] === TileType.SWITCH_TRIG) {
        this.triggerSwitchBlocks(c, r);
      }
      if (this.wires[r][c] === WireType.SWITCH) {
        const idx = r * this.level.cols + c;
        const willTurnOn = !this.activeSwitches.has(idx);
        if (willTurnOn) this.activeSwitches.add(idx);
        else this.activeSwitches.delete(idx);
        if (!this.leverAnimMap.has(idx)) {
          this.leverAnimMap.set(idx, willTurnOn ? 0 : 1);
        }
        this.recomputeWiring();
        this.audio?.powerUp();
        this.addShockwave(cx, cy, 110, '#38f9d7', 420);
        this.spawnParticles(cx, cy, 14, willTurnOn ? '#38f9d7' : '#ff2a78', 165, 0.38, 3.4, 30, 'spark');
      }
    }
  }
}

export function recomputeWiring(this: GameSimulation): number[] {
  const aliveParasites = this.enemies
    .filter((e) => e.kind === 'parasite' && e.alive && !this.players.some((pl) => pl.hackedEnemyId === e.id) && e.hackStunTimer <= 0)
    .map((e) => ({ col: Math.floor(e.x / TILE_SIZE), row: Math.floor(e.y / TILE_SIZE) }));

  const activePlates = this.plates
    .filter((p) => p.pressed || p.latchedByCrate)
    .map((p) => ({ col: p.col, row: p.row }));

  const extraPowerSources: Array<{ col: number; row: number }> = [];
  for (const idx of this.hackPowerNodes.keys()) {
    const col = idx % this.level.cols;
    const row = (idx - col) / this.level.cols;
    extraPowerSources.push({ col, row });
  }

  const res = computeWiringPower({
    cols: this.level.cols,
    rows: this.level.rows,
    tiles: this.tiles,
    wires: this.wires,
    rotations: this.rotations,
    activeSwitches: this.activeSwitches,
    activePlates,
    aliveParasites,
    capacitorCharges: this.capacitorCharges,
    extraPowerSources,
    outPowered: this.powered,
    outQueue: this.wireQueueBuf,
    precomputedSources: this.wireSourceCells,
    seedChargedCapacitors: true,
  });
  this.cachedFedCaps = res.fedCapacitors;
  this.capacitorLoadSet.clear();
  if (this.capacitorCells.length > 0) {
    const dirs: ReadonlyArray<readonly [number, number, number, number]> = [
      [1, 0, PORT_R, PORT_L],
      [-1, 0, PORT_L, PORT_R],
      [0, 1, PORT_D, PORT_U],
      [0, -1, PORT_U, PORT_D],
    ];
    for (const cap of this.capacitorCells) {
      if ((this.capacitorCharges.get(cap.idx) ?? 0) <= 0.01) continue;
      // Flood connected downstream devices (ignoring SOURCE / OFF SWITCH / Parasites) to check if connected to a load
      const vis = new Set<number>([cap.idx]);
      const q = [cap.idx];
      let foundLoad = false;
      while (q.length > 0 && !foundLoad) {
        const cur = q.pop()!;
        const cx = cur % this.level.cols;
        const cy = (cur - cx) / this.level.cols;
        const t = this.tiles[cy][cx];
        if (t === TileType.E_GATE || t === TileType.BRIDGE) {
          foundLoad = true;
          break;
        }
        const curMask = getCellPortMask(this.tiles, this.wires, this.rotations, cx, cy);
        for (const [dx, dy, outBit, inBit] of dirs) {
          if ((curMask & outBit) === 0) continue;
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || nx >= this.level.cols || ny < 0 || ny >= this.level.rows) continue;
          const nIdx = ny * this.level.cols + nx;
          if (vis.has(nIdx)) continue;
          const nw = this.wires[ny][nx];
          if (nw === WireType.SOURCE) continue;
          if (nw === WireType.SWITCH && !this.activeSwitches.has(nIdx)) continue;
          if (aliveParasites.some((par) => par.col === nx && par.row === ny)) continue;
          const nMask = getCellPortMask(this.tiles, this.wires, this.rotations, nx, ny);
          if ((nMask & inBit) === 0) continue;
          vis.add(nIdx);
          q.push(nIdx);
        }
      }
      if (foundLoad) this.capacitorLoadSet.add(cap.idx);
    }
  }
  this.wiringDirty = false;
  return res.fedCapacitors;
}

export function shatterCrackTile(this: GameSimulation, c: number, r: number): void {
  if (c <= 0 || c >= this.level.cols - 1 || r <= 0 || r >= this.level.rows - 1) return;
  if (this.tiles[r][c] !== TileType.CRACK) return;

  const hasAntigravNeighbor =
    this.tiles[r]?.[c - 1] === TileType.ANTIGRAV ||
    this.tiles[r]?.[c + 1] === TileType.ANTIGRAV ||
    this.tiles[r - 1]?.[c] === TileType.ANTIGRAV ||
    this.tiles[r + 1]?.[c] === TileType.ANTIGRAV;
  this.tiles[r][c] = hasAntigravNeighbor ? TileType.ANTIGRAV : TileType.AIR;
  this.brokenCrackCells.add(r * this.level.cols + c);
  if (this.level.precision) this.cracksSinceAnchor.push(r * this.level.cols + c);
  this.autoTileDirty = true;
  this.wiringDirty = true;
  this.tilesRevision++;

  const cx = (c + 0.5) * TILE_SIZE;
  const cy = (r + 0.5) * TILE_SIZE;
  this.spawnParticles(cx, cy, 16, '#95addb', 260, 0.52, 4.8, 120);
  this.spawnParticles(cx, cy, 12, '#ff8a5c', 300, 0.44, 3.6, 30);
  for (let k = 0; k < 7; k++) {
    const ang = (k / 7) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
    const spd = 135 + Math.random() * 175;
    this.crackBreakAnims.push({
      x: cx + (Math.random() - 0.5) * 26,
      y: cy + (Math.random() - 0.5) * 26,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 90,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 15,
      size: 6 + Math.random() * 6,
      color: k % 2 === 0 ? '#7992c4' : '#ff8a5c',
      life: 0.65,
      maxLife: 0.65,
    });
  }
  this.addShockwave(cx, cy, 68, '#ff8a5c', 380);
  // The dash goes on through: every block it touches breaks (a thick wall, or several in a row).
  // The impact freeze and the message come once per dash, not once per block.
  const firstOfDash = this.markDashBreak();
  if (firstOfDash) this.hitstop = 0.045;
  this.trauma = Math.min(1, this.trauma + (firstOfDash ? 0.45 : 0.18));
  this.score += 150;
  this.audio?.destroy();
  if (firstOfDash) this.showToast('Cloison fissurée brisée ! (+150)');
}

/** Precision respawn: the cracked walls broken since the anchor stand again (not one Nova would be inside). */
export function restoreCracksSinceAnchor(this: GameSimulation): void {
  if (this.cracksSinceAnchor.length === 0) return;
  const p = this.player;
  const cols = this.level.cols;
  const keep: number[] = [];
  for (const idx of this.cracksSinceAnchor) {
    const c = idx % cols;
    const r = Math.floor(idx / cols);
    const inside = Math.abs((c + 0.5) * TILE_SIZE - p.x) < TILE_SIZE * 0.5 + p.w * 0.5 && Math.abs((r + 0.5) * TILE_SIZE - p.y) < TILE_SIZE * 0.5 + p.h * 0.5;
    if (inside) { keep.push(idx); continue; }
    this.tiles[r][c] = TileType.CRACK;
    this.brokenCrackCells.delete(idx);
  }
  this.cracksSinceAnchor = keep;
  this.autoTileDirty = true;
  this.wiringDirty = true;
  this.tilesRevision++;
}

/** Notes a block broken by the dash; true if it is the first one of this dash. */
export function markDashBreak(this: GameSimulation): boolean {
  const first = this.worldTime - this.lastDashBreakTime > 0.3;
  this.lastDashBreakTime = this.worldTime;
  return first;
}

/** Blocks a dash smashes through: cracked walls, and glass that is not already broken. */
export function isDashBreakable(this: GameSimulation, c: number, r: number): boolean {
  const t = this.tiles[r]?.[c];
  if (t === TileType.CRACK) return c > 0 && c < this.level.cols - 1 && r > 0 && r < this.level.rows - 1;
  if (t === TileType.GLASS) {
    const gb = this.glassBlocks.find((b) => b.col === c && b.row === r);
    return !!gb && gb.state !== 'shattered';
  }
  return false;
}

/** Breaks a block the dash ran into (see isDashBreakable). Glass reforms later; cracked walls stay open. */
export function dashBreakAt(this: GameSimulation, c: number, r: number): void {
  const t = this.tiles[r]?.[c];
  if (t === TileType.CRACK) {
    this.shatterCrackTile(c, r);
    return;
  }
  if (t !== TileType.GLASS) return;
  const gb = this.glassBlocks.find((b) => b.col === c && b.row === r);
  if (!gb || gb.state === 'shattered') return;
  gb.state = 'shattered';
  gb.timer = 3.5;
  const gx = (c + 0.5) * TILE_SIZE;
  const gy = (r + 0.5) * TILE_SIZE;
  this.audio?.glassShatter();
  this.spawnParticles(gx, gy, 16, '#bae6fd', 230, 0.45, 3.6, 260, 'shard');
  const firstOfDash = this.markDashBreak();
  if (firstOfDash) this.hitstop = 0.035;
  this.trauma = Math.min(1, this.trauma + (firstOfDash ? 0.3 : 0.12));
}

/** After a death: broken glass is whole again at once. */
export function restoreGlass(this: GameSimulation): void {
  for (const gb of this.glassBlocks) {
    gb.state = 'solid';
    gb.timer = 0;
  }
}

/**
 * Sets the switch blocks without the toggle effects (precision rules put them back as they were when
 * the room was entered). A block that turns solid around Nova stays passable until she steps out.
 */
export function setSwitchStateQuiet(this: GameSimulation, on: boolean): void {
  if (this.switchBlockOn === on) return;
  this.switchBlockOn = on;
  const activeType = on ? TileType.SWITCH_A : TileType.SWITCH_B;
  for (const p of this.players) {
    const hw = p.w * 0.5 - 2;
    const hh = p.h * 0.5 - 2;
    for (let r = Math.max(0, Math.floor((p.y - hh) / TILE_SIZE)); r <= Math.min(this.level.rows - 1, Math.floor((p.y + hh) / TILE_SIZE)); r++) {
      for (let c = Math.max(0, Math.floor((p.x - hw) / TILE_SIZE)); c <= Math.min(this.level.cols - 1, Math.floor((p.x + hw) / TILE_SIZE)); c++) {
        if (this.tiles[r][c] === activeType) this.switchGhostSet.add(r * this.level.cols + c);
      }
    }
  }
}

export function triggerSwitchBlocks(this: GameSimulation, hitCol: number, hitRow: number): void {
  if (this.switchToggleCd > 0) return;
  this.switchBlockOn = !this.switchBlockOn;
  this.switchToggleCd = 0.28;
  this.switchFlashTimer = 0.42;
  this.switchMorphProg = 0;

  // Emit energy link pulses from Switch Trigger toward active Switch Blocks
  const swCx = (hitCol + 0.5) * TILE_SIZE;
  const swCy = (hitRow + 0.5) * TILE_SIZE;
  const activeTargetTile = this.switchBlockOn ? TileType.SWITCH_A : TileType.SWITCH_B;
  let pulseCount = 0;
  for (let r = 0; r < this.level.rows && pulseCount < 14; r++) {
    for (let c = 0; c < this.level.cols && pulseCount < 14; c++) {
      if (this.tiles[r][c] === activeTargetTile) {
        const tx = (c + 0.5) * TILE_SIZE;
        const ty = (r + 0.5) * TILE_SIZE;
        if (Math.hypot(tx - swCx, ty - swCy) <= 680) {
          this.switchLinkPulses.push({
            x0: swCx,
            y0: swCy,
            x1: tx,
            y1: ty,
            color: this.switchBlockOn ? '#38f9d7' : '#e040fb',
            t: 0,
            dur: 0.26,
          });
          pulseCount++;
        }
      }
    }
  }

  // Anti-crush safety: any newly-solid Switch Block overlapping any living player stays ghosted until exited
  const activeType = this.switchBlockOn ? TileType.SWITCH_A : TileType.SWITCH_B;
  for (const p of this.players) {
    const hw = p.w * 0.5 - 2;
    const hh = p.h * 0.5 - 2;
    const c0 = Math.max(0, Math.floor((p.x - hw) / TILE_SIZE));
    const c1 = Math.min(this.level.cols - 1, Math.floor((p.x + hw) / TILE_SIZE));
    const r0 = Math.max(0, Math.floor((p.y - hh) / TILE_SIZE));
    const r1 = Math.min(this.level.rows - 1, Math.floor((p.y + hh) / TILE_SIZE));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (this.tiles[r][c] === activeType) {
          this.switchGhostSet.add(r * this.level.cols + c);
        }
      }
    }
  }

  const cx = swCx;
  const cy = swCy;
  const col = this.switchBlockOn ? '#38f9d7' : '#e040fb';
  this.audio?.switchBlock(this.switchBlockOn);
  this.addShockwave(cx, cy, 120, col, 480);
  this.spawnParticles(cx, cy, 18, col, 220, 0.36, 3.4, 20);
  this.trauma = Math.min(1, this.trauma + 0.2);
  if (!this.level.precision) this.showToast(t(this.switchBlockOn ? 'toast.switchOn' : 'toast.switchOff'));
}

/** Speed multiplier of the conveyor belt at a cell (1 = normal; set per belt in the studio). */
export function conveyorSpeedAt(this: GameSimulation, col: number, row: number): number {
  return conveyorSpeed(this.rotations[row]?.[col]);
}

/** Portal networks of the current playfield, rebuilt when its tiles change (portals never move in play). */
const portalNetworkCache = new WeakMap<number[][], { rev: number; regions: unknown; rotations: unknown; net: PortalNetwork }>();

/** The portal network of the playfield: one area per room in a world, else the whole level. */
export function portalNetwork(this: GameSimulation): PortalNetwork {
  const hit = portalNetworkCache.get(this.tiles);
  if (hit && hit.rev === this.tilesRevision && hit.regions === this.continuousRegions && hit.rotations === this.rotations) {
    return hit.net;
  }
  const nodes: PortalNode[] = [];
  if (this.continuousRegions.length > 0) {
    this.continuousRegions.forEach((reg, index) => {
      nodes.push(
        ...collectPortals(this.tiles, this.rotations, {
          id: reg.id,
          index,
          col0: reg.localCol0,
          row0: reg.localRow0,
          cols: reg.cols,
          rows: reg.rows,
        })
      );
    });
  } else {
    nodes.push(...collectPortals(this.tiles, this.rotations, { id: null, index: 0, col0: 0, row0: 0, cols: this.level.cols, rows: this.level.rows }));
  }
  const net = buildPortalNetwork(nodes);
  portalNetworkCache.set(this.tiles, { rev: this.tilesRevision, regions: this.continuousRegions, rotations: this.rotations, net });
  return net;
}

/**
 * Where entering the portal at (col, row) sends you (see portals.ts): the next portal of its loop, its
 * channel in its room, or for a world portal, the world portals of its channel in every room.
 */
export function findLinkedPortal(this: GameSimulation, col: number, row: number): PortalNode | null {
  const net = this.portalNetwork();
  const from = net.at(col, row);
  return from ? net.destinationOf(from) : null;
}
/**
 * Seconds before the portals of one loop can take Nova (or a crate) again: no endless bouncing between two
 * portals. The other channels stay open, so one trip can lead straight into the next.
 */
export const PORTAL_COOLDOWN = 2;

/** Entering faster than this (a fall of about two rows) and coming out sideways, Nova keeps her speed in the air this long. */
const PORTAL_FLING_SPEED = 560;
const PORTAL_FLING_TIME = 0.9;

/** How close to a portal's centre Nova (or a crate) must be for it to take her. */
const PORTAL_REACH = 28;

/**
 * Bodies a portal has just set down inside a portal's reach (only when there was no free cell beside
 * it). A portal does not take them again until they have left it: standing still never warps.
 */
const portalLatched = new WeakSet<object>();
export function tryPortalTeleport(this: GameSimulation, 
  ent: { x: number; y: number; w: number; h: number; vx: number; vy: number; portalCd: number; portalBusy?: Record<string, number>; grounded?: boolean },
  isPlayer: boolean
): boolean {
  const c = clamp(Math.floor(ent.x / TILE_SIZE), 0, this.level.cols - 1);
  const r = clamp(Math.floor(ent.y / TILE_SIZE), 0, this.level.rows - 1);
  const t = this.tiles[r][c];
  const pcx = (c + 0.5) * TILE_SIZE;
  const pcy = (r + 0.5) * TILE_SIZE;
  const inReach = isPortalTile(t) && Math.hypot(ent.x - pcx, ent.y - pcy) <= PORTAL_REACH;
  if (!inReach) {
    portalLatched.delete(ent);
    return false;
  }
  if (portalLatched.has(ent)) return false;
  const loopNode = this.portalNetwork().at(c, r);
  const loopKey = loopNode ? portalGroupKey(loopNode) : '';
  if (ent.portalCd > 0 && (ent.portalBusy?.[loopKey] ?? 0) > this.worldTime) return false;

  // An exit-only portal, or one alone in its loop, takes no one.
  const dest = this.findLinkedPortal(c, r);
  if (!dest) return false;
  const src = readPortal(t, this.rotations[r]?.[c]);

  const srcRot = src.rot;
  const dstRot = dest.settings.rot;
  const normalFor = (rot: Rotation): [number, number] => {
    if (rot === 1) return [1, 0];
    if (rot === 2) return [0, 1];
    if (rot === 3) return [-1, 0];
    return [0, -1];
  };
  const [nx, ny] = normalFor(dstRot);

  const destCx = (dest.col + 0.5) * TILE_SIZE;
  const destCy = (dest.row + 0.5) * TILE_SIZE;
  // Nova comes out BESIDE the exit portal (the free cell it faces; for a floor portal, the side she
  // was heading to), never on it: standing still after a warp must not warp her back.
  const pl = isPlayer ? (ent as PlayerState) : null;
  const heading =
    Math.abs(ent.vx) > 20 ? Math.sign(ent.vx) : pl ? (pl.facing >= 0 ? 1 : -1) : 1;
  const tries: Array<[number, number]> =
    dstRot === 0
      ? [[heading, 0], [-heading, 0], [0, -1]]
      : dstRot === 2
        ? [[0, 1], [heading, 0], [-heading, 0]]
        : [[nx, 0], [nx, -1], [nx, 1], [0, -1]];
  const freeCell = (col: number, row: number): boolean => {
    if (col < 0 || row < 0 || col >= this.level.cols || row >= this.level.rows) return false;
    const tile = this.tiles[row][col];
    return !isPortalTile(tile) && !this.isTileSolid(col, row, !isPlayer);
  };
  let tx = destCx;
  let ty = destCy;
  let beside = false;
  for (const [dc, dr] of tries) {
    const col = dest.col + dc;
    const row = dest.row + dr;
    if (!freeCell(col, row)) continue;
    tx = (col + 0.5) * TILE_SIZE;
    ty = (row + 0.5) * TILE_SIZE;
    // Beside a floor portal, stand on the floor rather than float at the cell's middle.
    if (dr === 0 && row + 1 < this.level.rows && this.isTileSolid(col, row + 1, !isPlayer)) {
      ty = (row + 1) * TILE_SIZE - ent.h / 2 - 0.5;
    }
    beside = true;
    break;
  }

  const spd = Math.hypot(ent.vx, ent.vy);
  if (srcRot !== dstRot) {
    const launchSpd = Math.max(spd, dstRot === 0 ? 460 : 340);
    ent.vx = nx * launchSpd;
    ent.vy = ny * launchSpd;
    if (pl && Math.abs(nx) > 0.5) {
      pl.facing = nx > 0 ? 1 : -1;
      pl.bounceLockTimer = Math.max(pl.bounceLockTimer, 0.22);
      // Precision rules: the speed of a long fall becomes a long flight, not a quarter of a second of it.
      if (this.level.precision && pl.dashTimer <= 0 && spd > PORTAL_FLING_SPEED) pl.airMomentumTimer = Math.max(pl.airMomentumTimer, PORTAL_FLING_TIME);
    } else if (pl && ny < -0.5) {
      pl.bounceLockTimer = Math.max(pl.bounceLockTimer, 0.26);
    }
  }
  if (pl && pl.dashTimer > 0 && srcRot !== dstRot) {
    pl.dashDirX = nx;
    pl.dashDirY = ny;
  }

  ent.x = tx;
  ent.y = ty;
  // Loops still recharging from earlier trips keep their own time.
  const busy: Record<string, number> = { [loopKey]: this.worldTime + PORTAL_COOLDOWN };
  if (ent.portalCd > 0) for (const key in ent.portalBusy) if (key !== loopKey && ent.portalBusy[key] > this.worldTime) busy[key] = ent.portalBusy[key];
  ent.portalBusy = busy;
  ent.portalCd = PORTAL_COOLDOWN;
  // No free cell beside it: she is set on the portal, which waits until she has stepped off it.
  if (beside) portalLatched.delete(ent);
  else portalLatched.add(ent);
  if (ent.grounded !== undefined) ent.grounded = false;
  if (pl) {
    pl.prevX = tx;
    pl.prevY = ty;
    pl.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
    this.applySquash(0.76, 1.28, pl);
  }

  const srcIdx = r * this.level.cols + c;
  const dstIdx = dest.row * this.level.cols + dest.col;
  this.portalFlashMap.set(srcIdx, 0.44);
  this.portalFlashMap.set(dstIdx, 0.44);

  const srcCol = PORTAL_CHANNELS[src.channel].primary;
  const dstCol = PORTAL_CHANNELS[dest.settings.channel].primary;
  if (isPlayer) {
    this.portalWarpAnim = { x: tx, y: ty, color: dstCol, timer: 0, dur: 0.28, kind: 'out' };
    this.chromaticFlash = Math.max(this.chromaticFlash, 0.32);
    // A world portal can send her to another room, far away: cut the camera there instead of panning.
    if (dest.area !== null && this.continuousRegions.length > 0) {
      const from = this.portalNetwork().at(c, r);
      if (from && from.area !== dest.area) this.snapCamera();
    }
  }
  this.addShockwave(pcx, pcy, 74, srcCol, 420);
  this.addShockwave(destCx, destCy, 86, dstCol, 460);
  this.spawnParticles(pcx, pcy, 16, srcCol, 200, 0.34, 3.4, 0, 'spark');
  this.spawnParticles(destCx, destCy, 20, dstCol, 230, 0.38, 3.6, 0, 'spark');
  this.audio?.portalWarp(dest.settings.channel % 2 === 0);
  return true;
}

export function completeKeyDoorUnlock(this: GameSimulation, hitCol: number, hitRow: number): void {
  const theme = ZONES[this.level.zone];
  for (let dr = -3; dr <= 3; dr++) {
    const r = hitRow + dr;
    if (r > 0 && r < this.level.rows - 1 && this.tiles[r][hitCol] === TileType.KEY_DOOR) {
      const idx = r * this.level.cols + hitCol;
      this.unlockedKeyDoors.add(idx);
      if (!this.keyDoorAnimMap.has(idx)) {
        this.keyDoorAnimMap.set(idx, 0.02);
      }
      this.spawnParticles((hitCol + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 12, '#ffd166', 180, 0.45, 3.5, 40);
    }
  }
  this.audio?.doorOpen();
  this.addShockwave((hitCol + 0.5) * TILE_SIZE, (hitRow + 0.5) * TILE_SIZE, 130, theme.accent, 420);
  this.showToast('Security Door unlocked!');
}

export function unlockKeyDoorColumn(this: GameSimulation, hitCol: number, hitRow: number): boolean {
  const flightIdx = this.keyFlights.findIndex((kf) => kf.targetCol === hitCol);
  if (flightIdx >= 0) {
    // Wait for the key flight + insertion + lock-turn animation to finish before unlocking
    return false;
  }
  if (this.keysHeld <= 0) {
    if (this.lockedDoorToastCd <= 0) {
      this.lockedDoorToastCd = 2.0;
      this.showToast('Locked Security Door — Find the Security Key!');
    }
    return false;
  }
  let minR = hitRow;
  let maxR = hitRow;
  while (minR - 1 > 0 && this.tiles[minR - 1][hitCol] === TileType.KEY_DOOR) minR--;
  while (maxR + 1 < this.level.rows - 1 && this.tiles[maxR + 1][hitCol] === TileType.KEY_DOOR) maxR++;
  const midR = Math.floor((minR + maxR) * 0.5);
  const doorCx = (hitCol + 0.5) * TILE_SIZE;
  const doorCy = ((minR + maxR + 1) * 0.5) * TILE_SIZE;
  this.keysHeld--;
  this.keyFlights.push({
    id: `kf_${hitCol}_${midR}_${this.worldTime.toFixed(3)}`,
    startX: this.player.x,
    startY: this.player.y - 18,
    curX: this.player.x,
    curY: this.player.y - 18,
    targetX: doorCx,
    targetY: doorCy,
    targetCol: hitCol,
    targetRow: midR,
    t: 0,
    dur: 1.2,
    lockTurnPlayed: false,
  });
  this.audio?.keyFly();
  this.spawnParticles(this.player.x, this.player.y - 16, 8, '#ffd166', 140, 0.34, 3.0, -20);
  return false;
}

/** Beat block cells of each loaded room, rebuilt when the tiles change. */
const beatCellCache = new WeakMap<GameSimulation, { rev: number; cells: Array<[number, number]> }>();

/** Distance (tiles) from nearest living Nova to the nearest beat block, Infinity when there is none. */
export function nearestBeatBlockTiles(sim: GameSimulation): number {
  let cache = beatCellCache.get(sim);
  if (!cache || cache.rev !== sim.tilesRevision) {
    const cells: Array<[number, number]> = [];
    for (let r = 0; r < sim.level.rows; r++)
      for (let c = 0; c < sim.level.cols; c++) {
        const t = sim.tiles[r][c];
        if (t === TileType.BEAT_A || t === TileType.BEAT_B) cells.push([c, r]);
      }
    cache = { rev: sim.tilesRevision, cells };
    beatCellCache.set(sim, cache);
  }
  let nearest = Infinity;
  for (const pl of sim.livingPlayers()) {
    const pc = pl.x / TILE_SIZE;
    const pr = pl.y / TILE_SIZE;
    for (const [c, r] of cache.cells) nearest = Math.min(nearest, Math.hypot(c + 0.5 - pc, r + 0.5 - pr));
  }
  return nearest;
}

/** True while at least one player's Cryo Freeze [E] is running (somewhere in the room). */
export function anyFreezeActive(this: GameSimulation): boolean {
  return this.players.some((pl) => !pl.bubbleRespawn && pl.freezeTimer > 0);
}

/** Key of a tile in PlayerState.frozenCells; it also works for cells a little outside the room (neighbour rooms). */
function frozenCellKey(c: number, r: number): number {
  return (r + 1024) * 65536 + (c + 1024);
}

/**
 * Cryo Freeze [E] freezes at each press of E (the first starts the freeze; more presses while it runs freeze
 * again around her): what lies within FREEZE_RADIUS of the player at that moment. Walking freezes nothing.
 * Returns the seconds of cold left at a point inside one of those circles (the longest), or 0. Used for
 * enemies and other moving things.
 */
export function freezeLeftAt(this: GameSimulation, x: number, y: number): number {
  let left = 0;
  const r2 = FREEZE_RADIUS * FREEZE_RADIUS;
  for (const pl of this.players) {
    if (pl.bubbleRespawn || pl.freezeTimer <= left) continue;
    for (const ctr of pl.freezeCenters) {
      const dx = x - ctr.x;
      const dy = y - ctr.y;
      if (dx * dx + dy * dy <= r2) {
        left = pl.freezeTimer;
        break;
      }
    }
  }
  return left;
}

/** Tiles frozen by a cast stay frozen until that player's freeze ends. Returns the seconds of ice left, or 0. */
export function cellFreezeLeft(this: GameSimulation, c: number, r: number): number {
  let left = 0;
  const key = frozenCellKey(c, r);
  for (const pl of this.players) {
    if (pl.bubbleRespawn || pl.freezeTimer <= left) continue;
    if (pl.frozenCells.has(key)) left = pl.freezeTimer;
  }
  return left;
}

export function isCellFrozen(this: GameSimulation, c: number, r: number): boolean {
  return this.cellFreezeLeft(c, r) > 0;
}

/**
 * A press of E: freezes every tile whose centre lies within FREEZE_RADIUS of the player, right now, on top
 * of what earlier presses of the same freeze froze.
 */
export function freezeAround(this: GameSimulation, pl: PlayerState): void {
  pl.freezeX = pl.x;
  pl.freezeY = pl.y;
  pl.freezeFlash = FREEZE_FLASH_TIME;
  pl.freezeCenters.push({ x: pl.x, y: pl.y });
  const reach = Math.ceil(FREEZE_RADIUS / TILE_SIZE);
  const pc = Math.floor(pl.x / TILE_SIZE);
  const pr = Math.floor(pl.y / TILE_SIZE);
  const r2 = FREEZE_RADIUS * FREEZE_RADIUS;
  for (let r = pr - reach; r <= pr + reach; r++) {
    for (let c = pc - reach; c <= pc + reach; c++) {
      const dx = (c + 0.5) * TILE_SIZE - pl.x;
      const dy = (r + 0.5) * TILE_SIZE - pl.y;
      if (dx * dx + dy * dy <= r2) pl.frozenCells.add(frozenCellKey(c, r));
    }
  }
}

/** The freeze is over: its ice breaks up on the water it had frozen. */
export function shatterFreezeField(this: GameSimulation, pl: PlayerState): void {
  this.addShockwave(pl.x, pl.y, 170, '#7ff0ff', 440);
  let n = 0;
  for (const key of pl.frozenCells) {
    const c = (key % 65536) - 1024;
    const r = Math.floor(key / 65536) - 1024;
    if (this.tiles[r]?.[c] !== TileType.WATER) continue;
    this.spawnParticles((c + 0.5) * TILE_SIZE, (r + 0.3) * TILE_SIZE, 2, '#e0faff', 110, 0.5, 3, 260, 'shard');
    if (++n >= 40) break;
  }
  pl.frozenCells.clear();
  pl.freezeCenters.length = 0;
}

export function isFrozenAt(this: GameSimulation, x: number, y: number): boolean {
  return this.freezeLeftAt(x, y) > 0;
}

export function updateNewPlatformingBlocks(this: GameSimulation, dt: number, worldDt: number, playerDt: number, input: InputState): void {
  const pistonSteps = this.updateSharedPlatformingBlocks(dt, worldDt);
  const inWind = this.updatePlayerPlatformingBlocks(dt, playerDt, input, pistonSteps);
  this.updateWindSound(inWind, dt);
}

export function updateSharedPlatformingBlocks(
  this: GameSimulation,
  dt: number,
  worldDt: number
): Array<{ cp: CryoPistonState; dx: number; dy: number; prevCells: number; activeCells: number; frozen: boolean }> {
  // 1. Beat Blocks (auto-alternating rhythmic 1-2 blocks, dilated by Slow Time via worldDt!)
  if (this.hasBeatBlocks && this.outcome === 'none') {
    this.beatTimer += worldDt;
    if (this.beatTimer >= this.beatPeriod) {
      this.beatTimer -= this.beatPeriod;
      this.beatPhaseOn = !this.beatPhaseOn;
      // Anti-crush safety for newly-solidified Beat Blocks overlapping any living Nova
      const activeBeat = this.beatPhaseOn ? TileType.BEAT_A : TileType.BEAT_B;
      for (const pl of this.players) {
        const hw = pl.w * 0.5 - 2;
        const hh = pl.h * 0.5 - 2;
        const c0 = clamp(Math.floor((pl.x - hw) / TILE_SIZE), 0, this.level.cols - 1);
        const c1 = clamp(Math.floor((pl.x + hw) / TILE_SIZE), 0, this.level.cols - 1);
        const r0 = clamp(Math.floor((pl.y - hh) / TILE_SIZE), 0, this.level.rows - 1);
        const r1 = clamp(Math.floor((pl.y + hh) / TILE_SIZE), 0, this.level.rows - 1);
        for (let r = r0; r <= r1; r++) {
          for (let c = c0; c <= c1; c++) {
            if (this.tiles[r][c] === activeBeat) {
              this.beatGhostSet.add(r * this.level.cols + c);
            }
          }
        }
      }
      // The tick comes from the blocks: loud beside one, fading with distance, silent far away.
      this.audio?.beatTick(this.beatPhaseOn, beatNearness(nearestBeatBlockTiles(this)));
    }
  }

  // 2. Cryo Glass cracking & reforming
  for (const gb of this.glassBlocks) {
    if (gb.state === 'cracking') {
      gb.timer -= worldDt;
      if (gb.timer <= 0) {
        gb.state = 'shattered';
        gb.timer = 3.5;
        const gx = (gb.col + 0.5) * TILE_SIZE;
        const gy = (gb.row + 0.5) * TILE_SIZE;
        this.audio?.glassShatter();
        this.spawnParticles(gx, gy, 16, '#bae6fd', 210, 0.45, 3.6, 260, 'shard');
      }
    } else if (gb.state === 'shattered') {
      gb.timer -= worldDt;
      // Never reform around any living player: wait until all are clear of the cell.
      const inside = this.players.some(
        (pl) =>
          !pl.bubbleRespawn &&
          Math.abs(pl.x - (gb.col + 0.5) * TILE_SIZE) < TILE_SIZE * 0.5 + pl.w * 0.5 &&
          Math.abs(pl.y - (gb.row + 0.5) * TILE_SIZE) < TILE_SIZE * 0.5 + pl.h * 0.5
      );
      if (gb.timer <= 0 && !inside) {
        gb.state = 'solid';
        gb.timer = 0;
        const gx = (gb.col + 0.5) * TILE_SIZE;
        const gy = (gb.row + 0.5) * TILE_SIZE;
        this.spawnParticles(gx, gy, 8, '#7dd3fc', 100, 0.3, 2.4, 0, 'spark');
      }
    }
  }

  // 3a. Dash Crystal cooldown respawn ticks
  for (const dc of this.dashCrystals) {
    if (!dc.active) {
      dc.respawnTimer -= worldDt;
      if (dc.respawnTimer <= 0) {
        dc.active = true;
        dc.respawnTimer = 0;
        this.spawnParticles(dc.x, dc.y, 10, '#34d399', 110, 0.32, 2.6, 0, 'spark');
      }
    }
  }

  // 4. Zip-Track kinetic rail blocks (scaled by worldDt)
  for (const zt of this.zipTracks) {
    zt.prevX = zt.x;
    zt.prevY = zt.y;
    const totalDist = Math.max(1, Math.hypot(zt.endX - zt.startX, zt.endY - zt.startY));
    if (zt.sail) {
      // A boat: it leaves with whoever steps in, waits at the other side, and hurries back when it is empty.
      // Whoever has fallen up runs along the ceiling and means to come back down into it.
      const above = this.players.some((pl) => pl.gravDir < 0 && !pl.bubbleRespawn && Math.abs(pl.x - zt.x) < TILE_SIZE * 12);
      zt.empty = above ? 0 : (zt.empty ?? 0) + worldDt;
      if (zt.state === 'zip') {
        // It gathers way, and it slows down for the landing.
        const left = (1 - zt.progress) * totalDist;
        const way = Math.min(1, 0.25 + (zt.progress * totalDist) / 150, 0.3 + left / 130);
        zt.progress = Math.min(1, zt.progress + ((zt.sail * way) / totalDist) * worldDt);
        if (zt.empty > 2.2) zt.state = 'return';
      } else if (zt.state === 'return') {
        zt.progress = Math.max(0, zt.progress - (820 / totalDist) * worldDt);
        if (zt.progress <= 0) zt.state = 'idle';
      }
      const far = zt.progress * totalDist;
      zt.x = zt.startX + (zt.endX - zt.startX) * zt.progress;
      // A boat rocks; a lift does not.
      if (zt.rotation & 1) zt.y = zt.startY + (zt.endY - zt.startY) * zt.progress;
      else zt.y = zt.startY + Math.sin(far / 62) * 9 * Math.min(1, far / 120, (totalDist - far) / 90);
      continue;
    }
    if (zt.state === 'zip') {
      zt.progress = Math.min(1, zt.progress + (540 / totalDist) * worldDt);
      if (Math.random() < 0.5) {
        this.spawnParticles(zt.x, zt.y, 1, '#38f9d7', 90, 0.22, 2.4, 0, 'spark');
      }
      if (zt.progress >= 1) {
        zt.state = 'pause';
        zt.pauseTimer = 0.35;
        this.trauma = Math.min(1, this.trauma + 0.14);
      }
    } else if (zt.state === 'pause') {
      zt.pauseTimer -= worldDt;
      if (zt.pauseTimer <= 0) zt.state = 'return';
    } else if (zt.state === 'return') {
      zt.progress = Math.max(0, zt.progress - (140 / totalDist) * worldDt);
      if (zt.progress <= 0) zt.state = 'idle';
    }
    zt.x = zt.startX + (zt.endX - zt.startX) * zt.progress;
    zt.y = zt.startY + (zt.endY - zt.startY) * zt.progress;
  }

  // 5a. Grapple Anchor Node flash decay
  for (const gn of this.grappleNodes) {
    if (gn.activeFlash > 0) gn.activeFlash = Math.max(0, gn.activeFlash - dt);
  }

  // 9a. Cryo-Dilating Pistons expansion & solid map update
  const pistonSteps: Array<{ cp: CryoPistonState; dx: number; dy: number; prevCells: number; activeCells: number; frozen: boolean }> = [];
  if (this.cryoPistons.length > 0) {
    this.cryoPistonSolidSet.clear();
    const pDirs: ReadonlyArray<[number, number]> = [
      [0, -1], // 0: UP
      [1, 0],  // 1: RIGHT
      [0, 1],  // 2: DOWN
      [-1, 0], // 3: LEFT
    ];
    for (const cp of this.cryoPistons) {
      const [dx, dy] = pDirs[cp.rot & 3];
      let avail = 0;
      const reach = tileReach(TileType.CRYO_PISTON, this.rotations[cp.row]?.[cp.col]);
      for (let s = 1; s <= reach; s++) {
        const nc = cp.col + dx * s;
        const nr = cp.row + dy * s;
        if (nc < 0 || nc >= this.level.cols || nr < 0 || nr >= this.level.rows) break;
        const nt = this.tiles[nr][nc];
        if (
          nt === TileType.SOLID ||
          nt === TileType.ICE ||
          nt === TileType.CRACK ||
          nt === TileType.SWITCH_TRIG ||
          nt === TileType.ELECTRO_WALL ||
          nt === TileType.CRYO_PISTON ||
          nt === TileType.STICKY
        ) {
          break;
        }
        avail = s;
      }
      cp.maxCells = avail;
      const prevCells = Math.min(avail, Math.ceil(cp.extProg * avail - 0.001));
      // A piston swells while its base sits inside a freeze circle, and shrinks back once the circle has left.
      const frozen = this.isCellFrozen(cp.col, cp.row);
      if (frozen && avail > 0) {
        if (cp.extProg === 0 && this.cryoPistonSfxCd <= 0) {
          this.cryoPistonSfxCd = 0.16;
          this.audio?.cryoPistonExtend();
        }
        cp.extProg = Math.min(1, cp.extProg + dt * 6.5);
      } else {
        cp.extProg = Math.max(0, cp.extProg - dt * 4.5);
      }
      const activeCells = Math.min(avail, Math.ceil(cp.extProg * avail - 0.001));
      for (let s = 1; s <= activeCells; s++) {
        const nc = cp.col + dx * s;
        const nr = cp.row + dy * s;
        this.cryoPistonSolidSet.add(nr * this.level.cols + nc);
      }
      if (frozen && activeCells > prevCells) {
        pistonSteps.push({ cp, dx, dy, prevCells, activeCells, frozen });
      }
    }
  }

  // 11a. Shared worldDt decay for Kinetic Memory across all players
  for (const pl of this.players) {
    if (pl.kineticWave) {
      pl.kineticWave.cooldown = Math.max(0, pl.kineticWave.cooldown - dt);
      if (!this.isFrozenAt(pl.x, pl.y)) {
        pl.kineticWave.timer -= worldDt;
      }
      if (pl.kineticWave.timer <= 0) {
        pl.kineticWave = null;
      }
    }
  }

  return pistonSteps;
}

export function updatePlayerPlatformingBlocks(
  this: GameSimulation,
  dt: number,
  playerDt: number,
  input: InputState,
  pistonSteps: Array<{ cp: CryoPistonState; dx: number; dy: number; prevCells: number; activeCells: number; frozen: boolean }>
): boolean {
  const p = this.player;

  // 3b. Dash Crystals pickup
  for (const dc of this.dashCrystals) {
    if (!dc.active) continue;
    if (dc.kind === 'gravity') {
      if (this.outcome === 'none' && p.gravCharge < 1 && p.gravPickupLock <= 0 && p.flipCd <= 0 && Math.hypot(p.x - dc.x, p.y - dc.y) < 36) {
        dc.active = false;
        dc.respawnTimer = 2.4;
        if (this.level.abilities.envers) this.flipOnTouch(dc.x, dc.y);
        else p.gravCharge = 1;
        this.hitstop = Math.max(this.hitstop, 0.032);
        this.audio?.gravityCrystal();
        this.addShockwave(dc.x, dc.y, 74, '#c084fc', 420);
        this.spawnParticles(dc.x, dc.y, 18, '#c084fc', 220, 0.38, 3.4, 40, 'shard');
        this.pushFx('crystal', dc.x, dc.y, 0, '#c084fc');
      }
    } else if (this.outcome === 'none' && Math.hypot(p.x - dc.x, p.y - dc.y) < 36) {
      dc.active = false;
      dc.respawnTimer = 2.4;
      this.refillDash(true);
      p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
      this.hitstop = Math.max(this.hitstop, 0.032);
      this.audio?.crystalRefill();
      this.addShockwave(dc.x, dc.y, 74, '#34d399', 420);
      this.spawnParticles(dc.x, dc.y, 18, '#34d399', 220, 0.38, 3.4, 40, 'shard');
      this.pushFx('crystal', dc.x, dc.y, 0, '#34d399');
    }
  }

  // 5b. Grapple Anchor Nodes (auto-snap with Magnet Attract [X] or triggerInteract [C])
  if (
    this.grappleNodes.length > 0 &&
    !this.grappleActive &&
    this.outcome === 'none' &&
    this.hackedEnemyId === null &&
    input.magnetAttract
  ) {
    if (!this.level.precision) this.tryGrappleSnap();
    else if (!p.grappleKeyHeld) this.triggerGrapple(p);
  }
  p.grappleKeyHeld = !!input.magnetAttract;

  // 6. Dream Blocks (phase through while dashing -> exit boost + Dash & Double Jump reset!)
  const pCol = clamp(Math.floor(p.x / TILE_SIZE), 0, this.level.cols - 1);
  const pRow = clamp(Math.floor(p.y / TILE_SIZE), 0, this.level.rows - 1);
  let nowInDream = false;
  {
    const hw = p.w * 0.5 - 3;
    const hh = p.h * 0.5 - 3;
    const c0 = clamp(Math.floor((p.x - hw) / TILE_SIZE), 0, this.level.cols - 1);
    const c1 = clamp(Math.floor((p.x + hw) / TILE_SIZE), 0, this.level.cols - 1);
    const r0 = clamp(Math.floor((p.y - hh) / TILE_SIZE), 0, this.level.rows - 1);
    const r1 = clamp(Math.floor((p.y + hh) / TILE_SIZE), 0, this.level.rows - 1);
    for (let r = r0; r <= r1 && !nowInDream; r++) {
      for (let c = c0; c <= c1; c++) {
        if (this.tiles[r]?.[c] === TileType.DREAM) {
          nowInDream = true;
          break;
        }
      }
    }
  }
  let dreamDeath = false;
  if (
    p.inDreamBlock &&
    nowInDream &&
    this.outcome === 'none' &&
    !this.celesteRespawn &&
    ((Math.abs(p.dashDirX) > 0.2 && Math.abs(p.vx) < 1) || (Math.abs(p.dashDirY) > 0.2 && Math.abs(p.vy) < 1))
  ) {
    p.dashTimer = 0;
    this.damagePlayer(true);
    dreamDeath = true;
  }
  if (dreamDeath) {
    // Nothing more: no exit boost, no dash refill.
  } else if (nowInDream && (p.dashTimer > 0 || p.inDreamBlock)) {
    if (!p.inDreamBlock) {
      p.inDreamBlock = true;
      this.audio?.dreamPhase(false);
      this.audio?.setDreamHum(true);
      this.addShockwave(p.x, p.y, 64, '#5eead4', 360);
    }
    p.dashTimer = Math.max(p.dashTimer, 0.08);
    if (Math.random() < 0.7) {
      this.spawnParticles(p.x, p.y, 1, Math.random() < 0.3 ? '#f0abfc' : '#a5f3fc', 90, 0.3, 2.8, 0, 'spark');
    }
  } else if (p.inDreamBlock && !nowInDream) {
    p.inDreamBlock = false;
    p.dashTimer = 0;
    this.refillDash(true);
    p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
    p.vx = p.dashDirX * 540;
    p.vy = p.dashDirY * 540 - (Math.abs(p.dashDirY) < 0.2 ? 190 * p.gravDir : 0);
    p.airMomentumTimer = 0.52;
    p.bounceLockTimer = 0.2;
    this.audio?.setDreamHum(this.players.some((pl) => !pl.bubbleRespawn && pl.inDreamBlock));
    this.audio?.dreamPhase(true);
    this.addShockwave(p.x, p.y, 82, '#5eead4', 440);
    this.spawnParticles(p.x, p.y, 16, '#a5f3fc', 220, 0.36, 3.4, 0, 'spark');
  }

  // 7. Wind Turbines (4-way directional airflow over the turbine's reach, 4 blocks unless set in the studio — Cryo Freeze [E] stops blades!)
  let inWindStream = false;
  if (this.outcome === 'none' && p.dashTimer <= 0 && !p.slamming && !this.grappleActive) {
    const windDirs: ReadonlyArray<[number, number, number]> = [
      [0, -1, 0], // rot 0: UP
      [1, 0, 1],  // rot 1: RIGHT
      [0, 1, 2],  // rot 2: DOWN
      [-1, 0, 3], // rot 3: LEFT
    ];
    let windApplied = false;
    for (const [dx, dy, rotMatch] of windDirs) {
      for (let step = 0; step <= WIND_REACH.max; step++) {
        const sc = pCol - dx * step;
        const sr = pRow - dy * step;
        if (sc < 0 || sc >= this.level.cols || sr < 0 || sr >= this.level.rows) break;
        const st = this.tiles[sr][sc];
        if (
          st === TileType.WIND &&
          // A turbine inside a freeze circle stops blowing.
          !this.isCellFrozen(sc, sr) &&
          ((this.rotations[sr]?.[sc] ?? 0) & 3) === rotMatch &&
          step <= tileReach(TileType.WIND, this.rotations[sr]?.[sc])
        ) {
          if (dx === 0 && dy === -1) {
            p.vy = clamp(p.vy - 2150 * playerDt, -460, 420);
            p.grounded = false;
          } else if (dx === 0 && dy === 1) {
            p.vy = clamp(p.vy + 1250 * playerDt, -540, 760);
          } else {
            p.vx = clamp(p.vx + dx * 1450 * playerDt, -540, 540);
            p.airMomentumTimer = Math.max(p.airMomentumTimer, p.grounded ? 0.18 : WIND_AIR_CARRY_TIME);
            p.windCarry = true;
          }
          if (Math.random() < 0.35) {
            this.spawnParticles(p.x - dx * 16, p.y - dy * 16, 1, '#bae6fd', 120, 0.25, 2.2, 0, 'spark');
          }
          windApplied = true;
          inWindStream = true;
          break;
        }
        if (step > 0 && this.isTileSolid(sc, sr, false)) break;
      }
      if (windApplied) break;
    }
  }

  // 8. Turbo Bumpers
  if (this.outcome === 'none' && p.bumperCd <= 0) {
    const cMin = clamp(pCol - 1, 0, this.level.cols - 1);
    const cMax = clamp(pCol + 1, 0, this.level.cols - 1);
    const rMin = clamp(pRow - 1, 0, this.level.rows - 1);
    const rMax = clamp(pRow + 1, 0, this.level.rows - 1);
    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        if (this.tiles[r][c] !== TileType.BUMPER) continue;
        const bx = (c + 0.5) * TILE_SIZE;
        const by = (r + 0.5) * TILE_SIZE;
        if (Math.hypot(p.x - bx, p.y - by) < 38) {
          const rot = (this.rotations[r]?.[c] ?? 0) & 3;
          const diag: ReadonlyArray<[number, number]> = [
            [0.7071, -0.7071],
            [0.7071, 0.7071],
            [-0.7071, 0.7071],
            [-0.7071, -0.7071],
          ];
          const [nx, ny] = diag[rot];
          p.vx = nx * 860;
          p.vy = ny * 860;
          p.facing = nx >= 0 ? 1 : -1;
          p.grounded = false;
          p.dashTimer = 0;
          p.slamming = false;
          this.refillDash(true);
          p.bumperCd = 0.26;
          p.bounceLockTimer = 0.34;
          p.airMomentumTimer = 0.52;
          p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
          this.bumperAnimMap.set(r * this.level.cols + c, 0.38);
          this.hitstop = Math.max(this.hitstop, 0.032);
          this.applySquash(1.32, 0.74);
          this.audio?.turboBumper();
          this.addShockwave(bx, by, 86, '#facc15', 460);
          this.spawnParticles(bx, by, 18, '#facc15', 240, 0.36, 3.6, 40, 'spark');
          break;
        }
      }
      if (p.bumperCd > 0) break;
    }
  }

  // 9b. Cryo Piston Catapult check against this player
  for (const st of pistonSteps) {
    const { cp, dx, dy, activeCells, frozen } = st;
    if (frozen && this.outcome === 'none' && !this.teslaSurf) {
      const hw = p.w * 0.5;
      const hh = p.h * 0.5;
      let hitShaft = false;
      for (let s = 1; s <= activeCells; s++) {
        const rx0 = (cp.col + dx * s) * TILE_SIZE - 4;
        const ry0 = (cp.row + dy * s) * TILE_SIZE - 4;
        if (p.x + hw > rx0 && p.x - hw < rx0 + TILE_SIZE + 8 && p.y + hh > ry0 && p.y - hh < ry0 + TILE_SIZE + 8) {
          hitShaft = true;
          break;
        }
      }
      if (hitShaft) {
        const tipCol = cp.col + dx * activeCells;
        const tipRow = cp.row + dy * activeCells;
        if (dy === -1) {
          p.y = tipRow * TILE_SIZE - hh - 2;
          p.vy = -780 * p.gravDir;
          p.grounded = false;
          p.bounceLockTimer = 0.36;
          p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
        } else if (dx !== 0) {
          p.x = dx > 0 ? (tipCol + 1) * TILE_SIZE + hw + 2 : tipCol * TILE_SIZE - hw - 2;
          p.vx = dx * 680;
          p.vy = -300 * p.gravDir;
          p.facing = dx > 0 ? 1 : -1;
          p.grounded = false;
          p.airMomentumTimer = 0.58;
          p.bounceLockTimer = 0.32;
          p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
        } else {
          p.y = (tipRow + 1) * TILE_SIZE + hh + 2;
          p.vy = 540 * p.gravDir;
          p.grounded = false;
        }
        this.applySquash(dx !== 0 ? 1.3 : 0.74, dx !== 0 ? 0.76 : 1.32);
        this.addShockwave((tipCol + 0.5) * TILE_SIZE, (tipRow + 0.5) * TILE_SIZE, 92, '#7dd3fc', 440);
        this.spawnParticles(p.x, p.y, 18, '#bae6fd', 220, 0.4, 3.6, 80, 'shard');
      }
    }
  }

  // 10. Conducteur Tesla
  if (
    this.outcome === 'none' &&
    !this.teslaSurf &&
    this.teslaExitCd <= 0 &&
    p.dashTimer > 0 &&
    this.hackedEnemyId === null
  ) {
    let startCol = -1;
    let startRow = -1;
    if (this.tiles[pRow]?.[pCol] === TileType.TESLA_NODE) {
      startCol = pCol;
      startRow = pRow;
    } else {
      const cMinT = clamp(pCol - 1, 0, this.level.cols - 1);
      const cMaxT = clamp(pCol + 1, 0, this.level.cols - 1);
      const rMinT = clamp(pRow - 1, 0, this.level.rows - 1);
      const rMaxT = clamp(pRow + 1, 0, this.level.rows - 1);
      let bestDist = 48;
      for (let r = rMinT; r <= rMaxT; r++) {
        for (let c = cMinT; c <= cMaxT; c++) {
          if (this.tiles[r][c] === TileType.TESLA_NODE) {
            const d = Math.hypot(p.x - (c + 0.5) * TILE_SIZE, p.y - (r + 0.5) * TILE_SIZE);
            if (d < bestDist) {
              bestDist = d;
              startCol = c;
              startRow = r;
            }
          }
        }
      }
      if (startCol < 0 && this.wires[pRow]?.[pCol] !== WireType.NONE) {
        const adjDirs: ReadonlyArray<[number, number]> = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
        const adjTesla = adjDirs.some(([dx, dy]) => {
          const nc = pCol + dx;
          const nr = pRow + dy;
          return this.tiles[nr]?.[nc] === TileType.TESLA_NODE && this.canTeslaStep(pCol, pRow, nc, nr);
        });
        if (adjTesla) {
          startCol = pCol;
          startRow = pRow;
        }
      }
    }

    if (startCol >= 0) {
      const dirs: ReadonlyArray<[number, number]> = [
        [1, 0],
        [-1, 0],
        [0, -1],
        [0, 1],
      ];
      let bestNext: { col: number; row: number; score: number } | null = null;
      for (const [dx, dy] of dirs) {
        const nc = startCol + dx;
        const nr = startRow + dy;
        if (!this.canTeslaStep(startCol, startRow, nc, nr)) continue;
        const score = dx * p.dashDirX + dy * p.dashDirY;
        if (!bestNext || score > bestNext.score) {
          bestNext = { col: nc, row: nr, score };
        }
      }
      if (bestNext) {
        const sx = (startCol + 0.5) * TILE_SIZE;
        const sy = (startRow + 0.5) * TILE_SIZE;
        p.x = sx;
        p.y = sy;
        p.dashTimer = 0;
        p.slamming = false;
        this.grappleActive = null;
        this.teslaSurf = {
          curCol: startCol,
          curRow: startRow,
          prevCol: startCol,
          prevRow: startRow,
          targetCol: bestNext.col,
          targetRow: bestNext.row,
          dirX: bestNext.col - startCol,
          dirY: bestNext.row - startRow,
          trail: [{ x: sx, y: sy }],
        };
        if (this.wires[startRow]?.[startCol] === WireType.SWITCH) {
          const sIdx = startRow * this.level.cols + startCol;
          const nextOn = !this.activeSwitches.has(sIdx);
          if (nextOn) this.activeSwitches.add(sIdx);
          else this.activeSwitches.delete(sIdx);
          this.recomputeWiring();
          this.audio?.powerSwitch(nextOn);
        }
        this.audio?.teslaEnter();
        this.addShockwave(sx, sy, 88, '#38f9d7', 460);
        this.spawnParticles(sx, sy, 18, '#7dd3fc', 220, 0.32, 3.2, 0, 'spark');
      }
    }
  }

  if (this.outcome !== 'none' || !this.players.some((pl) => !pl.bubbleRespawn && pl.teslaSurf)) {
    this.audio?.setTeslaCurrent(false);
  }

  // 11b. Bloc Mémoire Cinétique
  if (this.outcome === 'none' && !this.teslaSurf && this.hackedEnemyId === null) {
    let kCol = -1;
    let kRow = -1;
    if (this.tiles[pRow]?.[pCol] === TileType.KINETIC_MEM) {
      kCol = pCol;
      kRow = pRow;
    } else {
      const cMinK = clamp(pCol - 1, 0, this.level.cols - 1);
      const cMaxK = clamp(pCol + 1, 0, this.level.cols - 1);
      const rMinK = clamp(pRow - 1, 0, this.level.rows - 1);
      const rMaxK = clamp(pRow + 1, 0, this.level.rows - 1);
      for (let r = rMinK; r <= rMaxK && kCol < 0; r++) {
        for (let c = cMinK; c <= cMaxK; c++) {
          if (this.tiles[r][c] === TileType.KINETIC_MEM) {
            const d = Math.hypot(p.x - (c + 0.5) * TILE_SIZE, p.y - (r + 0.5) * TILE_SIZE);
            if (d < 34) {
              kCol = c;
              kRow = r;
              break;
            }
          }
        }
      }
    }
    if (kCol >= 0) {
      const kIdx = kRow * this.level.cols + kCol;
      const kx = (kCol + 0.5) * TILE_SIZE;
      const ky = (kRow + 0.5) * TILE_SIZE;
      if (!this.kineticWave) {
        const spd = Math.hypot(p.vx, p.vy);
        if (spd > 140) {
          const targetSpd = clamp(spd * 1.15, 580, 860);
          let recVx = (p.vx / spd) * targetSpd;
          let recVy = (p.vy / spd) * targetSpd;
          if (Math.abs(recVy) < 60 && Math.abs(recVx) > 250) {
            recVy = -140 * p.gravDir;
          }
          this.kineticWave = {
            vx: recVx,
            vy: recVy,
            timer: 6.0,
            maxTimer: 6.0,
            sourceIdx: kIdx,
            cooldown: 0.24,
          };
          this.audio?.kineticRecord();
          this.addShockwave(kx, ky, 86, '#fbbf24', 420);
          this.spawnParticles(kx, ky, 16, '#fbbf24', 200, 0.36, 3.2, 0, 'spark');
          this.addFloatingText(kx, ky - 26, t('fx.recorded'), '#fbbf24', 0.9);
        }
      } else if (kIdx !== this.kineticWave.sourceIdx || this.kineticWave.cooldown <= 0) {
        p.vx = this.kineticWave.vx;
        p.vy = this.kineticWave.vy;
        if (Math.abs(p.vx) > 20) p.facing = p.vx >= 0 ? 1 : -1;
        p.grounded = false;
        p.dashTimer = 0;
        p.slamming = false;
        this.refillDash(true);
        p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
        p.airMomentumTimer = 0.65;
        p.bounceLockTimer = 0.34;
        this.kineticWave.sourceIdx = kIdx;
        this.kineticWave.cooldown = 0.28;
        this.kineticWave.timer = Math.max(this.kineticWave.timer, 4.5);
        this.hitstop = Math.max(this.hitstop, 0.03);
        this.applySquash(1.28, 0.78);
        this.audio?.kineticReplay();
        this.addShockwave(kx, ky, 102, '#38f9d7', 500);
        this.spawnParticles(kx, ky, 20, '#38f9d7', 260, 0.38, 3.6, 0, 'spark');
        this.addFloatingText(kx, ky - 26, t('fx.replayed'), '#38f9d7', 0.95);
      }
    }
  }
  return inWindStream;
}

export function isTeslaConductive(this: GameSimulation, c: number, r: number): boolean {
  if (c < 0 || c >= this.level.cols || r < 0 || r >= this.level.rows) return false;
  return this.tiles[r][c] === TileType.TESLA_NODE || this.wires[r][c] !== WireType.NONE;
}

export function canTeslaStep(this: GameSimulation, c1: number, r1: number, c2: number, r2: number): boolean {
  if (!this.isTeslaConductive(c1, r1) || !this.isTeslaConductive(c2, r2)) return false;
  return canPortConnect(this.tiles, this.wires, this.rotations, c1, r1, c2, r2);
}

export function getTeslaExitDir(
  this: GameSimulation,
  col: number,
  row: number,
  dirX: number,
  dirY: number
): { dx: number; dy: number } {
  const w = this.wires[row]?.[col] ?? WireType.NONE;
  if (isElectricTube(w)) {
    const mask = getCellPortMask(this.tiles, this.wires, this.rotations, col, row);
    const inBit = dirX === 1 ? PORT_L : dirX === -1 ? PORT_R : dirY === 1 ? PORT_U : PORT_D;
    const outMask = mask & ~inBit;
    const dirs: ReadonlyArray<readonly [number, number, number]> = [
      [1, 0, PORT_R],
      [-1, 0, PORT_L],
      [0, -1, PORT_U],
      [0, 1, PORT_D],
    ];
    let match: { dx: number; dy: number } | null = null;
    for (const [dx, dy, bit] of dirs) {
      if ((outMask & bit) !== 0) {
        if (match) {
          match = null;
          break;
        }
        match = { dx, dy };
      }
    }
    if (match) return match;
  }
  return { dx: dirX, dy: dirY };
}

export function pickNextTeslaCell(this: GameSimulation, 
  c: number,
  r: number,
  prevC: number,
  prevR: number,
  dirX: number,
  dirY: number,
  ix: number,
  iy: number
): { col: number; row: number } | null {
  // 1. Prefer straight ahead if conductive & port-connected
  const sc = c + dirX;
  const sr = r + dirY;
  const straightOk = (sc !== prevC || sr !== prevR) && this.canTeslaStep(c, r, sc, sr);
  // 2. Check perpendicular branches (if player steers into a T-junction, honor their input if port is open!)
  const dirs: ReadonlyArray<[number, number]> = [
    [1, 0],
    [-1, 0],
    [0, -1],
    [0, 1],
  ];
  if (ix !== 0 || iy !== 0) {
    // A direction held across the wire takes the side branch first: holding right+up on a wire that runs
    // right still turns up at the junction (players rarely let go of the way they are going).
    const side: [number, number] = dirX !== 0 ? [0, iy] : [ix, 0];
    if (side[0] !== 0 || side[1] !== 0) {
      const nc = c + side[0];
      const nr = r + side[1];
      if ((nc !== prevC || nr !== prevR) && this.isTeslaConductive(nc, nr)) return { col: nc, row: nr };
    }
    for (const [dx, dy] of dirs) {
      if ((dx === ix && ix !== 0) || (dy === iy && iy !== 0)) {
        const nc = c + dx;
        const nr = r + dy;
        if ((nc !== prevC || nr !== prevR) && this.canTeslaStep(c, r, nc, nr)) {
          return { col: nc, row: nr };
        }
      }
    }
  }
  if (straightOk) return { col: sc, row: sr };
  // 3. Otherwise take any available port-connected 90° turn
  for (const [dx, dy] of dirs) {
    const nc = c + dx;
    const nr = r + dy;
    if ((nc !== prevC || nr !== prevR) && this.canTeslaStep(c, r, nc, nr)) {
      return { col: nc, row: nr };
    }
  }
  return null;
}

export function updatePlatforms(this: GameSimulation, dt: number): void {
  this.moveAnchors();
  for (const mp of this.platforms) {
    mp.prevX = mp.x;
    mp.prevY = mp.y;
    if (mp.axis === 'arc') {
      const r = mp.arcRadiusPx ?? 140;
      const cAng = mp.arcCenterAngle ?? Math.PI * 0.5;
      const ang = mp.arcFullCircle
        ? cAng + this.worldTime * mp.speed + mp.phase
        : cAng + Math.sin(this.worldTime * mp.speed + mp.phase) * (mp.arcHalfRad ?? Math.PI * 0.4);
      mp.x = mp.baseX + Math.cos(ang) * r;
      mp.y = mp.baseY + Math.sin(ang) * r;
    } else {
      mp.x = mp.baseX + Math.sin(this.worldTime * mp.speed + mp.phase) * mp.ampX;
      mp.y = mp.baseY + Math.sin(this.worldTime * mp.speed + mp.phase) * mp.ampY;
    }
  }
}

/**
 * Wind ambience: a gust when entering a stream, then a rumble that grows as the player nears any wind
 * turbine (within 8 tiles) and brightens inside a stream.
 */
export function updateWindSound(this: GameSimulation, inStream: boolean, dt: number): void {
  this.windGustCd = Math.max(0, this.windGustCd - dt);
  if (inStream && !this.windStreamPrev && this.windGustCd <= 0) {
    this.audio?.windGust();
    this.windGustCd = 0.6;
  }
  this.windStreamPrev = inStream;
  if (!this.audio) return;
  if (!this.windTileCache || this.windTileCache.rev !== this.tilesRevision) {
    const cells: Array<[number, number]> = [];
    for (let r = 0; r < this.level.rows; r++)
      for (let c = 0; c < this.level.cols; c++) if (this.tiles[r][c] === TileType.WIND) cells.push([c, r]);
    this.windTileCache = { rev: this.tilesRevision, cells };
  }
  let nearest = Infinity;
  if (this.outcome === 'none') {
    for (const pl of this.livingPlayers()) {
      const pc = pl.x / TILE_SIZE;
      const pr = pl.y / TILE_SIZE;
      for (const [c, r] of this.windTileCache.cells) if (!this.isCellFrozen(c, r)) nearest = Math.min(nearest, Math.hypot(c + 0.5 - pc, r + 0.5 - pr));
    }
  }
  const near = windNearness(nearest);
  this.audio.setWindAmbience(near, inStream);
}
