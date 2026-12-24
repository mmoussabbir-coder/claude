// Multiplayer (1-8 couch players) simulation step: shared world mechanics, per-player physics via
// withPlayer, bubble respawn, solid-player collisions, catch-up pull, race tracking & framing camera.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { CONVEYOR_BASE_SPEED, CONVEYOR_CRATE_FACTOR } from '../conveyors';
import { sectorLabel, t } from '../i18n';
import { findSeamlessTargetAtEdge } from '../worldSchema';
import { isCarryableWire } from '../wiring';
import { evaluateSyncPlates, stepChainedPlayers, stepCoopTeamwork } from './coopMechanics';
import {
  EdgeDirection,
  EdgeNeighborRoom,
  GravityDir,
  TILE_SIZE,
  TileType,
  WireType,
  ZONES,
} from '../types';
import {
  ABILITY_LABELS,
  touchesPickup,
  type Collectible,
  type CrateEntity,
  type GameSimulation,
  type InputState,
  type PlayerState,
} from '../simulation';
import { clamp } from './helpers';
import { cadence, runAmount, stepStride, WALK_SPEED } from './stride';

const WARN_TICK_MARKS = [1.55, 1.05, 0.6, 0.25];
const INHERITED_MOMENTUM_TIME = 2.5;
const BELT_CARRY_EASE = 0.002;
const WIND_CARRY_EASE = 0.06;
const TESLA_SURF_SPEED = 1250;
const STICKY_SPEED = 140;
const STICKY_JUMP_VY = 560;

const EMPTY_INPUT: InputState = {
  left: false,
  right: false,
  up: false,
  down: false,
  jumpHeld: false,
};

function popPlayerFromBubble(sim: GameSimulation, p: PlayerState, destX: number, destY: number, restoreFullHp: boolean): void {
  p.bubbleRespawn = null;
  p.x = destX;
  p.y = destY;
  p.prevX = destX;
  p.prevY = destY;
  p.vx = 0;
  p.stride = WALK_SPEED;
  p.vy = -130 * p.gravDir;
  p.grounded = false;
  p.dashTimer = 0;
  p.dashBuf = 0;
  p.slamming = false;
  p.inDreamBlock = false;
  p.hp = restoreFullHp ? p.maxHp : Math.max(1, p.hp);
  p.invuln = 0.9;
  sim.refillDash(true, p);
  p.airJumpsLeft = sim.level.abilities.doubleJump ? 1 : 0;
  sim.resetAntenna(p);
  sim.applySquash(0.76, 1.28, p);
  const popSfx = (sim.audio as { bubblePop?: () => void } | undefined)?.bubblePop;
  if (popSfx) popSfx.call(sim.audio);
  else sim.audio?.celesteReform();
  sim.addShockwave(p.x, p.y, 76, p.colorHex || '#8affc8', 360);
  sim.spawnParticles(p.x, p.y, 16, p.colorHex || '#8affc8', 160, 0.34, 3.0, 0, 'bubble');
}

function resolveSolidPlayers(sim: GameSimulation, dt: number): void {
  const active = sim.livingPlayers().filter((pl) => !pl.inDreamBlock && !pl.teslaSurf && !pl.grappleActive);
  for (let i = 0; i < active.length; i++) {
    const a = active[i];
    for (let j = i + 1; j < active.length; j++) {
      const b = active[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const ox = (a.w + b.w) * 0.5 - Math.abs(dx);
      const oy = (a.h + b.h) * 0.5 - Math.abs(dy);
      if (ox <= 0 || oy <= 0) continue;

      if (oy <= ox && !a.inZeroG && !b.inZeroG) {
        // Stand cleanly on friend's head (in normal or inverted gravity)
        if (dy > 0 && a.gravDir === 1 && a.vy >= -25) {
          a.y = b.y - (a.h + b.h) * 0.5 - 0.01;
          a.vy = Math.min(0, b.vy);
          a.grounded = true;
          a.airMomentumTimer = 0;
          if (!a.wasGrounded && a.dashTimer <= 0) sim.refillDash(true, a);
          a.airJumpsLeft = sim.level.abilities.doubleJump ? 1 : 0;
          sim.moveEntityClamped(a, b.vx * dt * 0.75, 0, true);
          continue;
        }
        if (dy < 0 && b.gravDir === 1 && b.vy >= -25) {
          b.y = a.y - (a.h + b.h) * 0.5 - 0.01;
          b.vy = Math.min(0, a.vy);
          b.grounded = true;
          b.airMomentumTimer = 0;
          if (!b.wasGrounded && b.dashTimer <= 0) sim.refillDash(true, b);
          b.airJumpsLeft = sim.level.abilities.doubleJump ? 1 : 0;
          sim.moveEntityClamped(b, a.vx * dt * 0.75, 0, true);
          continue;
        }
        if (dy < 0 && a.gravDir === -1 && a.vy <= 25) {
          a.y = b.y + (a.h + b.h) * 0.5 + 0.01;
          a.vy = Math.max(0, b.vy);
          a.grounded = true;
          a.airMomentumTimer = 0;
          if (!a.wasGrounded && a.dashTimer <= 0) sim.refillDash(true, a);
          a.airJumpsLeft = sim.level.abilities.doubleJump ? 1 : 0;
          sim.moveEntityClamped(a, b.vx * dt * 0.75, 0, true);
          continue;
        }
        if (dy > 0 && b.gravDir === -1 && b.vy <= 25) {
          b.y = a.y + (a.h + b.h) * 0.5 + 0.01;
          b.vy = Math.max(0, a.vy);
          b.grounded = true;
          b.airMomentumTimer = 0;
          if (!b.wasGrounded && b.dashTimer <= 0) sim.refillDash(true, b);
          b.airJumpsLeft = sim.level.abilities.doubleJump ? 1 : 0;
          sim.moveEntityClamped(b, a.vx * dt * 0.75, 0, true);
          continue;
        }
      }

      if (ox < oy) {
        const s = Math.sign(dx) || (a.playerIndex < b.playerIndex ? 1 : -1);
        sim.moveEntityClamped(a, -s * ox * 0.5, 0, true);
        sim.moveEntityClamped(b, s * ox * 0.5, 0, true);
        const midVx = (a.vx + b.vx) * 0.5;
        if (Math.sign(a.vx) === s) a.vx = midVx;
        if (Math.sign(b.vx) === -s) b.vx = midVx;
      } else {
        const s = Math.sign(dy) || 1;
        sim.moveEntityClamped(a, 0, -s * oy * 0.5, true);
        sim.moveEntityClamped(b, 0, s * oy * 0.5, true);
      }
    }
  }
}

function stepSharedCrates(sim: GameSimulation, dt: number): void {
  const theme = ZONES[sim.level.zone];
  const living = sim.livingPlayers();

  // Collect pressure plates
  for (const pl of sim.plates) {
    pl.pressed = pl.latchedByCrate;
    const plX = (pl.col + 0.5) * TILE_SIZE;
    const plY = pl.rotation === 2 ? pl.row * TILE_SIZE : (pl.row + 1) * TILE_SIZE;
    for (const plBody of living) {
      const pRefY = pl.rotation === 2 ? plBody.y - plBody.h * 0.5 : plBody.y + plBody.h * 0.5;
      if (Math.abs(plBody.x - plX) < 32 && Math.abs(pRefY - plY) < 20) {
        pl.pressed = true;
        break;
      }
    }
    if (!pl.pressed) {
      for (const plBody of living) {
        if (plBody.hackedEnemyId === null) continue;
        const hEnt = sim.enemies.find((en) => en.id === plBody.hackedEnemyId && en.alive);
        if (hEnt) {
          const hRefY = pl.rotation === 2 ? hEnt.y - 22 : hEnt.y + 22;
          if (Math.abs(hEnt.x - plX) < 34 && Math.abs(hRefY - plY) < 24) {
            pl.pressed = true;
            break;
          }
        }
      }
    }
    if (!pl.pressed) {
      for (const s of sim.enemies) {
        if (!s.alive || s.kind !== 'shield' || s.shieldBulwarkTimer <= 0) continue;
        const sRefY = pl.rotation === 2 ? s.y - 22 : s.y + 22;
        if (Math.abs(s.x - plX) < 34 && Math.abs(sRefY - plY) < 24) {
          pl.pressed = true;
          break;
        }
      }
    }
    if (sim.players.length === 1 && !pl.latchedByCrate && (pl.soloHoldSec ?? 0) > 0) {
      if (pl.pressed) {
        pl.echoTimer = pl.soloHoldSec!;
      } else if (pl.echoTimer > 0) {
        pl.echoTimer = Math.max(0, pl.echoTimer - dt);
        if (pl.echoTimer > 0) pl.pressed = true;
      }
    } else {
      pl.echoTimer = 0;
    }
  }
  evaluateSyncPlates(sim);

  for (const plBody of living) plBody.pushingCrate = false;

  for (const c of sim.crates) {
    c.bobPhase += dt * 2.4;
    if (c.dockedPlateId) {
      const pl = sim.plates.find((x) => x.id === c.dockedPlateId);
      if (pl) {
        const tx = (pl.col + 0.5) * TILE_SIZE;
        const ty =
          pl.rotation === 2
            ? pl.row * TILE_SIZE + c.h * 0.5 + 4
            : (pl.row + 1) * TILE_SIZE - c.h * 0.5 - 4;
        c.x += (tx - c.x) * Math.min(1, dt * 10);
        c.y += (ty - c.y) * Math.min(1, dt * 10);
        pl.pressed = true;
        pl.latchedByCrate = true;
      }
      for (const p of living) {
        const ddx = c.x - p.x;
        const ddy = c.y - p.y;
        const dox = (p.w + c.w) * 0.5 - Math.abs(ddx);
        const doy = (p.h + c.h) * 0.5 - Math.abs(ddy);
        if (dox > 4 && doy > 0 && doy <= dox && ddy > 0 && p.gravDir === 1 && !p.inZeroG && p.vy >= -15) {
          p.y = c.y - (c.h + p.h) * 0.5 - 0.01;
          p.vy = 0;
          p.grounded = true;
          p.underfootMaterial = 'crate';
        }
      }
      continue;
    }

    const cCol = clamp(Math.floor(c.x / TILE_SIZE), 0, sim.level.cols - 1);
    const cRow = clamp(Math.floor(c.y / TILE_SIZE), 0, sim.level.rows - 1);
    const inAntigrav = c.floating || sim.tiles[cRow][cCol] === TileType.ANTIGRAV;
    if (inAntigrav && Math.random() < 0.22) {
      sim.spawnParticles(c.x + (Math.random() - 0.5) * 26, c.y + 18, 1, '#57d2ff', 35, 0.45, 2.2, -30, 'bubble');
    }

    for (const p of living) {
      const dx = c.x - p.x;
      const dy = c.y - p.y;
      const ox = (p.w + c.w) * 0.5 - Math.abs(dx);
      const oy = (p.h + c.h) * 0.5 - Math.abs(dy);
      if (ox > 0 && oy > 0) {
        if (oy <= ox && !p.inZeroG && ((dy > 0 && p.gravDir === 1 && p.vy >= -15) || (dy < 0 && p.gravDir === -1 && p.vy <= 15))) {
          const dir = dy > 0 ? -1 : 1;
          p.y = c.y + dir * ((c.h + p.h) * 0.5 + 0.01);
          p.vy = 0;
          p.grounded = true;
          p.underfootMaterial = 'crate';
          sim.moveEntityClamped(p, c.vx * dt, 0, true);
        } else if (ox < oy) {
          const s = Math.sign(dx) || 1;
          p.pushingCrate = true;
          sim.moveEntityClamped(c, s * ox * 0.65, 0, false);
          sim.moveEntityClamped(p, -s * ox * 0.35, 0, true);
          c.vx = clamp(p.vx * 0.85 + s * 45, -195, 195);
          if (Math.abs(c.vx) > 28 && Math.random() < 0.45) {
            sim.spawnParticles(c.x - s * 16, c.y + c.h * 0.5 - 2, 1, '#f59e0b', 75, 0.24, 2.2, 180, 'spark');
          }
        } else {
          const s = Math.sign(dy) || 1;
          sim.moveEntityClamped(c, 0, s * oy * 0.6, false);
          sim.moveEntityClamped(p, 0, -s * oy * 0.4, true);
          if (inAntigrav) {
            c.vy = clamp(c.vy + s * 80 + p.vy * 0.4, -220, 220);
          } else {
            p.vy = 0;
          }
        }
      }
    }

    if (inAntigrav) {
      const drag = Math.pow(0.18, dt);
      c.vx *= drag;
      c.vy *= drag;
    } else {
      c.vy = clamp(c.vy + 1300 * dt, -600, 680);
      c.vx *= Math.pow(0.05, dt);
    }
    c.vx = clamp(c.vx, -260, 260);
    c.vy = clamp(c.vy, -360, 680);

    c.portalCd = Math.max(0, c.portalCd - dt);
    const prevCrateY = c.y;
    const prevCrateVy = c.vy;
    const cHit = sim.resolveGridCollisions(c, dt, false);
    if (prevCrateVy > 180 && c.vy === 0 && !inAntigrav) {
      sim.spawnParticles(c.x, c.y + c.h * 0.5, 8, '#b8c4d9', 95, 0.28, 3.0, 90, 'smoke');
    }
    if (cHit.touchedFloorTile === TileType.CONVEY_L || cHit.touchedFloorTile === TileType.CONVEY_R) {
      const belt = sim.conveyorSpeedAt(cHit.floorCol, cHit.floorRow);
      const beltDir = cHit.touchedFloorTile === TileType.CONVEY_R ? 1 : -1;
      sim.moveEntityClamped(c, beltDir * CONVEYOR_BASE_SPEED * CONVEYOR_CRATE_FACTOR * belt * dt, 0, false);
      const minVx = 125 * belt;
      c.vx = beltDir > 0 ? Math.max(c.vx, minVx) : Math.min(c.vx, -minVx);
    }
    if (cHit.bounceLaunchX !== 0) {
      c.vx = Math.sign(cHit.bounceLaunchX) * 520;
      c.vy = -220;
      if (cHit.bounceCol >= 0 && cHit.bounceRow >= 0) {
        sim.bounceAnimMap.set(cHit.bounceRow * sim.level.cols + cHit.bounceCol, 0.36);
      }
      sim.audio?.bounce();
    } else if (cHit.bounceLaunchY !== 0 && !inAntigrav) {
      c.vy = Math.sign(cHit.bounceLaunchY) * 580;
      if (cHit.bounceCol >= 0 && cHit.bounceRow >= 0) {
        sim.bounceAnimMap.set(cHit.bounceRow * sim.level.cols + cHit.bounceCol, 0.36);
      }
      sim.audio?.bounce();
    }
    sim.tryPortalTeleport(c, false);

    if (!inAntigrav) {
      for (const mp of sim.platforms) {
        const halfW = mp.w * 0.5;
        const halfH = mp.h * 0.5;
        if (Math.abs(c.x - mp.x) < halfW + c.w * 0.4) {
          const cBot = c.y + c.h * 0.5;
          const prevBot = prevCrateY + c.h * 0.5;
          const platTop = mp.y - halfH;
          const cSnapTol = Math.max(4, Math.abs(mp.y - mp.prevY) + 4);
          if (c.vy >= -20 && prevBot <= mp.prevY - halfH + 14 && cBot >= platTop - cSnapTol) {
            c.y = platTop - c.h * 0.5;
            c.vy = 0;
            sim.moveEntityClamped(c, mp.x - mp.prevX, 0, false);
          }
        }
      }
    }

    for (const pl of sim.plates) {
      if (pl.latchedByCrate) continue;
      const plX = (pl.col + 0.5) * TILE_SIZE;
      const plY =
        pl.rotation === 2
          ? pl.row * TILE_SIZE + c.h * 0.5 + 4
          : (pl.row + 1) * TILE_SIZE - c.h * 0.5 - 4;
      if (Math.hypot(c.x - plX, c.y - plY) < 54) {
        c.dockedPlateId = pl.id;
        pl.latchedByCrate = true;
        pl.pressed = true;
        sim.score += 200;
        sim.audio?.plateDock();
        sim.addShockwave(plX, plY, 130, theme.accent, 420);
        sim.addFloatingText(plX, plY - 26, '+200', '#38f9d7', 1.1);
        sim.showToast('Crate docked on Pressure Plate! (+200)');
        break;
      }
    }
  }

  for (let i = 0; i < sim.crates.length; i++) {
    const a = sim.crates[i];
    if (a.dockedPlateId) continue;
    for (let j = i + 1; j < sim.crates.length; j++) {
      const b = sim.crates[j];
      if (b.dockedPlateId) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const ox = (a.w + b.w) * 0.5 - Math.abs(dx);
      const oy = (a.h + b.h) * 0.5 - Math.abs(dy);
      if (ox > 0 && oy > 0) {
        if (ox < oy) {
          const s = Math.sign(dx) || 1;
          sim.moveEntityClamped(a, -s * ox * 0.5, 0, false);
          sim.moveEntityClamped(b, s * ox * 0.5, 0, false);
        } else {
          const s = Math.sign(dy) || 1;
          sim.moveEntityClamped(a, 0, -s * oy * 0.5, false);
          sim.moveEntityClamped(b, 0, s * oy * 0.5, false);
        }
      }
    }
  }
}

export function runStepMulti(
  this: GameSimulation,
  rawDt: number,
  inputs: InputState[],
  titleDemoMode = false
): void {
  const dt = Math.min(rawDt || 0.016, 0.05);
  const leadPlayer = this.players[0];
  for (const pl of this.players) {
    if (this.assist.infiniteDash) pl.airDashUsed = false;
  }
  const anySlowed = !titleDemoMode && this.outcome === 'none' && this.players.some((pl) => !pl.bubbleRespawn && pl.slowTimer > 0);
  const worldDt = anySlowed ? dt * 0.35 : dt;

  this.worldTime += worldDt;
  this.trauma = Math.max(0, this.trauma - dt * 2.1);

  if (this.toastTimer > 0) {
    this.toastTimer -= dt;
    if (this.toastTimer <= 0) this.toastMessage = null;
  }
  if (this.botwWarpTimer > 0) {
    this.botwWarpTimer = Math.max(0, this.botwWarpTimer - dt);
  }

  // Celeste Death Burst -> Glitch Wipe -> All-Player Reassembly when whole squad wiped
  if (this.celesteRespawn) {
    const cr = this.celesteRespawn;
    if (Math.hypot(leadPlayer.x - cr.expectPx, leadPlayer.y - cr.expectPy) > 6 || leadPlayer.invuln <= 0) {
      this.celesteRespawn = null;
    } else {
      cr.timer += dt;
      this.updatePlatforms(dt);
      this.updateVisualFX(dt);

      const focusX = cr.phase === 'burst' ? cr.deathX : cr.targetX;
      const focusY = cr.phase === 'burst' ? cr.deathY : cr.targetY;
      const camTx = clamp(focusX - this.camera.w * 0.5, 0, Math.max(0, this.level.cols * TILE_SIZE - this.camera.w));
      const camTy = clamp(focusY - this.camera.h * 0.52, 0, Math.max(0, this.level.rows * TILE_SIZE - this.camera.h));
      this.camera.x += (camTx - this.camera.x) * Math.min(1, dt * 11.5);
      this.camera.y += (camTy - this.camera.y) * Math.min(1, dt * 11.5);

      if (cr.phase === 'burst' && cr.timer >= cr.duration) {
        for (let pi = 0; pi < this.players.length; pi++) {
          const pl = this.players[pi];
          const customPad = !this.lastCheckpointAnchor ? this.mpSpawnPoints[pi + 1] : undefined;
          if (customPad) {
            pl.x = customPad.x;
            pl.y = customPad.y;
          } else {
            const step = this.players.length > 1 ? Math.min(16, 64 / (this.players.length - 1)) : 0;
            const stagger = this.players.length > 1 ? (pi - (this.players.length - 1) * 0.5) * step : 0;
            const candX = cr.targetX + stagger;
            const candRow = clamp(Math.floor(cr.targetY / TILE_SIZE), 0, this.level.rows - 1);
            const leftCol = clamp(Math.floor((candX - pl.w * 0.4) / TILE_SIZE), 0, this.level.cols - 1);
            const rightCol = clamp(Math.floor((candX + pl.w * 0.4) / TILE_SIZE), 0, this.level.cols - 1);
            pl.x =
              !this.isTileSolid(leftCol, candRow, false) && !this.isTileSolid(rightCol, candRow, false)
                ? candX
                : cr.targetX;
            pl.y = cr.targetY;
          }
          pl.prevX = pl.x;
          pl.prevY = pl.y;
          pl.vx = 0;
          pl.stride = WALK_SPEED;
          pl.vy = 0;
          pl.gravDir = cr.targetGravDir;
          pl.visualFlip = cr.targetGravDir;
          pl.inZeroG = false;
          pl.inHorizonZeroG = false;
          pl.horizonInverted = false;
          pl.inDreamBlock = false;
          pl.bubbleRespawn = null;
          this.refillDash(true, pl);
          pl.dashTimer = 0;
          pl.dashBuf = 0;
          pl.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
          if (this.level.precision) {
            pl.gravCharge = this.anchorGravCharge;
            // A new try starts with the freeze ready: no waiting for the cooldown of the try that failed.
            pl.freezeTimer = 0;
            pl.frozenCells.clear();
            pl.freezeCenters.length = 0;
            pl.freezeCd = 0;
            // So do portals, and a movement recorded in a memory block is forgotten.
            pl.portalCd = 0;
            pl.kineticWave = null;
            this.resetStars(pl);
            this.resetGrapple(pl);
          }
          if (cr.restoreFullHp) {
            pl.hp = pl.maxHp;
          }
          pl.invuln = 0.9;
          this.resetAntenna(pl);
        }
        if (this.level.precision) {
          this.setSwitchStateQuiet(this.anchorSwitchOn);
          this.setSideQuiet(this.player.anchorSide);
          this.restoreGlass();
          this.resetEnemies();
          this.switchContact = true;
          for (const dc of this.dashCrystals) {
            dc.active = true;
            dc.respawnTimer = 0;
          }
        }
        if (cr.returnToCheckpoint) {
          for (const c of this.crates) {
            if (!c.dockedPlateId) {
              c.x = c.startX;
              c.y = c.startY;
              c.vx = 0;
              c.vy = 0;
            }
          }
          if (this.continuousRegions.length > 0) {
            const reg = this.getRegionAtPixel(leadPlayer.x, leadPlayer.y);
            if (reg) {
              this.currentRegionId = reg.id;
              this.level.name = reg.name;
              this.level.hint = reg.hint;
              this.level.zone = reg.zone;
              this.audio?.setZone(reg.zone);
            }
          }
          this.smoothCamBounds = null;
          leadPlayer.safeRespawnPoint = { x: leadPlayer.x, y: leadPlayer.y, gravDir: 1 };
          this.snapCamera();
        } else {
          this.cameraFocusX = leadPlayer.x;
          this.cameraFocusY = leadPlayer.y;
          this.cameraLookX = 0;
          this.cameraLookY = 0;
        }
        for (const cb of this.crumbles) {
          cb.state = 'solid';
          cb.timer = 0;
          cb.offsetY = 0;
        }
        this.projectiles = [];
        this.enemyWaves = [];
        cr.phase = 'reform';
        cr.timer = 0;
        cr.duration = 0.22;
        cr.expectPx = leadPlayer.x;
        cr.expectPy = leadPlayer.y;
        this.audio?.celesteReform();
      } else if (cr.phase === 'reform' && cr.timer >= cr.duration) {
        this.celesteRespawn = null;
        for (const pl of this.players) {
          this.applySquash(0.74, 1.3, pl);
          this.addShockwave(pl.x, pl.y, 82, cr.color, 360);
          this.spawnParticles(pl.x, pl.y, 12, cr.color, 130, 0.3, 2.8, 0);
        }
      }
      return;
    }
  }

  if (this.defeatBeatTimer > 0) {
    this.defeatBeatTimer -= dt;
    this.updateVisualFX(dt);
    if (this.defeatBeatTimer <= 0) {
      this.outcome = 'defeat';
    }
    return;
  }

  // Victory ascension pulls all teammates cleanly into the exit portal
  if (this.victoryAscension) {
    this.victoryAscension.timer += dt;
    const u = clamp(this.victoryAscension.timer / this.victoryAscension.dur, 0, 1);
    const ease = u * u * (3 - 2 * u);
    const portalY = this.exitPoint.y - 52;
    for (let pi = 0; pi < this.players.length; pi++) {
      const pl = this.players[pi];
      pl.bubbleRespawn = null;
      const sx0 = pl.prevX;
      const sy0 = pl.prevY;
      pl.x = sx0 + (this.exitPoint.x - sx0) * ease;
      pl.y = sy0 + (portalY - sy0) * ease - Math.sin(u * Math.PI) * 16;
      pl.vx = 0;
      pl.vy = 0;
      pl.sx = Math.max(0.08, 1 - ease * 0.9);
      pl.sy = Math.max(0.08, 1 + ease * 0.45);
      pl.tiltAngle = ease * Math.PI * 3.5;
    }
    if (Math.random() < 0.75) {
      this.spawnParticles(this.exitPoint.x, portalY, 2, ZONES[this.level.zone].accent, 140, 0.35, 3.0, -40, 'spark');
    }
    this.updateVisualFX(dt);
    if (this.victoryAscension.timer >= this.victoryAscension.dur) {
      this.victoryAscension = null;
      this.outcome = 'victory';
    }
    return;
  }

  if (this.outcome !== 'none') {
    this.updateVisualFX(dt);
    return;
  }

  if (titleDemoMode) {
    const worldW = this.level.cols * TILE_SIZE;
    const worldH = this.level.rows * TILE_SIZE;
    const maxX = Math.max(0, worldW - this.camera.w);
    this.camera.x = maxX * (0.5 - 0.5 * Math.cos(this.worldTime * 0.14));
    this.camera.y = Math.max(0, (worldH - this.camera.h) * 0.5);
    this.updatePlatforms(dt);
    for (const pl of this.players) this.updateVerletAntenna(dt, pl);
    return;
  }

  if (this.zoneBlendTimer > 0) {
    this.zoneBlendTimer = Math.max(0, this.zoneBlendTimer - dt);
    if (this.zoneBlendTimer === 0) this.zoneBlendFrom = null;
  }

  // Airlock portal jump pulls the whole squad through seamlessly
  if (this.portalJump) {
    const pj = this.portalJump;
    pj.t += dt;
    if (!pj.swapped && pj.t >= pj.half) {
      pj.swapped = true;
      const dir = pj.to.side === 'left' ? 1 : -1;
      for (let pi = 0; pi < this.players.length; pi++) {
        const pl = this.players[pi];
        pl.bubbleRespawn = null;
        pl.x = pj.to.x + dir * (TILE_SIZE * 1.1 + pl.w / 2 + pi * 14);
        pl.y += pj.to.y0 - pj.from.y0;
        pl.vy = 0;
        pl.vx = dir * Math.max(Math.abs(pl.vx), 160);
        pl.facing = dir;
      }
      this.portalCd = 0.5;
      this.snapCamera();
    }
    if (pj.t >= pj.half * 2) {
      this.portalJump = null;
    } else {
      this.updateVisualFX(dt);
      for (const pl of this.players) this.updateVerletAntenna(dt, pl);
      return;
    }
  }
  if (this.portalCd > 0) {
    this.portalCd -= dt;
  } else if (this.level.precision && this.outcome === 'none' && !this.cutsceneActive) {
    this.checkPortalEntry();
    for (const pl of this.livingPlayers()) this.withPlayer(pl, () => this.checkCurtains());
    this.updateChases(dt);
    this.updateDuels(dt);
    this.updateCritters(dt);
    this.sideDenied = Math.max(0, this.sideDenied - dt);
  }

  // Cutscene choreography runs on lead player and gathers teammates neatly
  if (this.cutsceneActive) {
    this.updateVisualFX(dt);
    this.withPlayer(leadPlayer, () => {
      leadPlayer.visualFlip += (leadPlayer.gravDir - leadPlayer.visualFlip) * Math.min(1, dt * 14);
      leadPlayer.svx += ((1 - leadPlayer.sx) * 230 - leadPlayer.svx * 16) * dt;
      leadPlayer.svy += ((1 - leadPlayer.sy) * 230 - leadPlayer.svy * 16) * dt;
      leadPlayer.sx += leadPlayer.svx * dt;
      leadPlayer.sy += leadPlayer.svy * dt;
      if (this.cutsceneActorCmd && this.cutsceneActorCmd.remaining > 0) {
        const cmd = this.cutsceneActorCmd;
        cmd.remaining -= dt;
        const speed = cmd.action === 'dash' ? 680 : cmd.action === 'run' ? 275 : cmd.action === 'walk' ? 145 : 0;
        if (speed > 0 && cmd.targetX !== undefined) {
          const dxToTarget = cmd.targetX - leadPlayer.x;
          if (Math.abs(dxToTarget) > 6) {
            const dir: 1 | -1 = dxToTarget > 0 ? 1 : -1;
            leadPlayer.facing = dir;
            leadPlayer.vx = dir * speed;
            leadPlayer.vy = clamp(leadPlayer.vy + 1800 * leadPlayer.gravDir * dt, -900, 900);
            this.resolveGridCollisions(leadPlayer, dt, true);
            leadPlayer.state = cmd.action === 'dash' ? 'dash' : 'run';
            leadPlayer.runCycle += dt * cadence(leadPlayer.vx);
          } else {
            leadPlayer.vx = 0;
            leadPlayer.state = 'idle';
          }
        } else {
          leadPlayer.vx = 0;
          leadPlayer.vy = clamp(leadPlayer.vy + 1800 * leadPlayer.gravDir * dt, -900, 900);
          this.resolveGridCollisions(leadPlayer, dt, true);
          leadPlayer.state = 'idle';
        }
        if (cmd.remaining <= 0) {
          leadPlayer.vx = 0;
          leadPlayer.state = 'idle';
          this.cutsceneActorCmd = null;
        }
      }
      this.updateVerletAntenna(dt, leadPlayer);
    });
    for (let pi = 1; pi < this.players.length; pi++) {
      const pl = this.players[pi];
      pl.vx = 0;
      pl.vy = 0;
      pl.state = 'idle';
      this.updateVerletAntenna(dt, pl);
    }
    this.cameraZoom += (this.cutsceneTargetZoom - this.cameraZoom) * Math.min(1, dt * 4.5);
    if (this.cutsceneCameraTarget) {
      this.camera.x += (this.cutsceneCameraTarget.x - this.camera.x) * Math.min(1, dt * 4.2);
      this.camera.y += (this.cutsceneCameraTarget.y - this.camera.y) * Math.min(1, dt * 4.2);
    } else {
      const worldW = this.level.cols * TILE_SIZE;
      const worldH = this.level.rows * TILE_SIZE;
      const tx = clamp(leadPlayer.x + leadPlayer.facing * 50 - this.camera.w * 0.5, 0, Math.max(0, worldW - this.camera.w));
      const ty = clamp(leadPlayer.y - this.camera.h * 0.52, 0, Math.max(0, worldH - this.camera.h));
      this.camera.x += (tx - this.camera.x) * Math.min(1, dt * 4.5);
      this.camera.y += (ty - this.camera.y) * Math.min(1, dt * 4.5);
    }
    return;
  }

  if (this.doorTransitionCd > 0) {
    this.doorTransitionCd = Math.max(0, this.doorTransitionCd - dt);
  }

  if (this.hitstop > 0) {
    this.hitstop -= dt;
    this.updateVisualFX(dt);
    return;
  }

  if (this.outcome === 'none') {
    this.elapsedTime += dt;
  }

  const theme = ZONES[this.level.zone];

  // 1. Shared world ticks (platforms, crumbles, micro-animation decays, shared platforming blocks)
  this.updatePlatforms(worldDt);
  for (const cr of this.crumbles) {
    const crIdx = cr.row * this.level.cols + cr.col;
    if (cr.state === 'shaking') {
      cr.timer -= worldDt;
      if (Math.random() < 0.35) {
        this.spawnParticles((cr.col + 0.2 + Math.random() * 0.6) * TILE_SIZE, (cr.row + 0.3) * TILE_SIZE, 1, '#ffb347', 70, 0.3, 2.2, 240, 'spark');
      }
      if (cr.timer <= 0) {
        cr.state = 'fallen';
        cr.timer = 4.2;
        this.audio?.crumbleFall();
        this.spawnParticles((cr.col + 0.5) * TILE_SIZE, (cr.row + 0.5) * TILE_SIZE, 14, theme.wallEdge, 140, 0.5, 4.2, 280, 'shard');
      }
    } else if (cr.state === 'fallen') {
      cr.offsetY += 320 * worldDt;
      cr.timer -= worldDt;
      if (cr.timer <= 0) {
        cr.state = 'solid';
        cr.offsetY = 0;
        this.crumbleRespawnMap.set(crIdx, 0.01);
        const nearAny = this.players.some((pl) => Math.hypot(pl.x - (cr.col + 0.5) * TILE_SIZE, pl.y - (cr.row + 0.5) * TILE_SIZE) < TILE_SIZE * 9);
        if (nearAny) this.audio?.crumbleReform();
        this.spawnParticles((cr.col + 0.5) * TILE_SIZE, (cr.row + 0.5) * TILE_SIZE, 8, '#38f9d7', 90, 0.35, 2.6, 0, 'spark');
      }
    }
  }

  this.lockedDoorToastCd = Math.max(0, this.lockedDoorToastCd - dt);
  this.magnetSfxCd = Math.max(0, this.magnetSfxCd - dt);
  this.switchToggleCd = Math.max(0, this.switchToggleCd - dt);
  this.switchFlashTimer = Math.max(0, this.switchFlashTimer - dt);
  this.cryoPistonSfxCd = Math.max(0, this.cryoPistonSfxCd - dt);
  this.hackAlertSfxCd = Math.max(0, this.hackAlertSfxCd - dt);

  for (const [k, v] of this.bounceAnimMap) {
    if (v - dt <= 0) this.bounceAnimMap.delete(k);
    else this.bounceAnimMap.set(k, v - dt);
  }
  for (const [k, v] of this.bumperAnimMap) {
    if (v - dt <= 0) this.bumperAnimMap.delete(k);
    else this.bumperAnimMap.set(k, v - dt);
  }
  for (const [k, v] of this.bridgeSagMap) {
    const nv = v - dt * 16;
    if (nv <= 0.05) this.bridgeSagMap.delete(k);
    else this.bridgeSagMap.set(k, nv);
  }
  for (const [k, v] of this.portalFlashMap) {
    if (v - dt <= 0) this.portalFlashMap.delete(k);
    else this.portalFlashMap.set(k, v - dt);
  }

  // Clear anti-crush ghost blocks only once NO living player overlaps them
  if (this.switchGhostSet.size > 0 || this.beatGhostSet.size > 0) {
    const livingNow = this.livingPlayers();
    for (const ghostSet of [this.switchGhostSet, this.beatGhostSet]) {
      for (const idx of Array.from(ghostSet)) {
        const gc = idx % this.level.cols;
        const gr = (idx - gc) / this.level.cols;
        const rx0 = gc * TILE_SIZE;
        const ry0 = gr * TILE_SIZE;
        const anyOverlap = livingNow.some((pl) => {
          const hw = pl.w * 0.5;
          const hh = pl.h * 0.5;
          return pl.x + hw > rx0 && pl.x - hw < rx0 + TILE_SIZE && pl.y + hh > ry0 && pl.y - hh < ry0 + TILE_SIZE;
        });
        if (!anyOverlap) ghostSet.delete(idx);
      }
    }
  }

  const pistonSteps = this.updateSharedPlatformingBlocks(dt, worldDt);

  let anyThruster = false;
  let anyInWind = false;

  // 2. Per-player simulation pass
  for (let pi = 0; pi < this.players.length; pi++) {
    const p = this.players[pi];
    const input = inputs[pi] ?? EMPTY_INPUT;

    this.withPlayer(p, () => {
      if (p.bubbleRespawn) {
        const b = p.bubbleRespawn;
        b.grace = Math.max(0, b.grace - dt);
        b.timer -= dt;
        const living = this.livingPlayers();
        const mate = living.length > 0 ? this.nearestLivingPlayer(p.x, p.y) : null;
        const goalX = mate ? mate.x - mate.facing * 24 : b.targetX;
        const goalY = mate ? mate.y - 24 * mate.gravDir + Math.sin(this.worldTime * 5 + pi) * 6 : b.targetY;
        const driftSpd = b.catchup ? 9.5 : 5.2;
        p.x += (goalX - p.x) * Math.min(1, dt * driftSpd);
        p.y += (goalY - p.y) * Math.min(1, dt * driftSpd);
        p.visualFlip += (p.gravDir - p.visualFlip) * Math.min(1, dt * 14);
        this.updateVerletAntenna(dt, p);
        p.state = 'idle';

        const touchedMate =
          b.grace <= 0 ? living.find((m) => Math.hypot(m.x - p.x, m.y - p.y) < 42) : undefined;
        if (touchedMate) {
          popPlayerFromBubble(this, p, touchedMate.x, touchedMate.y - 8 * touchedMate.gravDir, b.restoreFullHp);
        } else if (b.timer <= 0) {
          const destX = mate ? mate.x : b.targetX;
          const destY = mate ? mate.y - 8 * mate.gravDir : b.targetY;
          popPlayerFromBubble(this, p, destX, destY, b.restoreFullHp);
        }
        return;
      }

      const isSlowed = this.outcome === 'none' && p.slowTimer > 0;
      const playerDt = isSlowed ? dt * 0.88 : dt;

      // Zero-G detection
      p.prevX = p.x;
      p.prevY = p.y;
      const pCol = clamp(Math.floor(p.x / TILE_SIZE), 0, this.level.cols - 1);
      const pRow = clamp(Math.floor(p.y / TILE_SIZE), 0, this.level.rows - 1);
      const prevZeroG = p.inZeroG;
      let inHorizonZone = false;
      let horizonInv = false;
      for (const he of this.enemies) {
        if (he.alive && he.kind === 'horizon') {
          if (Math.hypot(p.x - he.x, p.y - he.y) <= he.horizonFieldR && this.hasLineOfSight(he.x, he.y, p.x, p.y)) {
            inHorizonZone = true;
            if (he.horizonInvertedTimer > 0) horizonInv = true;
          }
        }
      }
      p.inHorizonZeroG = inHorizonZone;
      p.horizonInverted = horizonInv;
      p.inZeroG = this.tiles[pRow][pCol] === TileType.ANTIGRAV || inHorizonZone;
      if (!p.inZeroG && prevZeroG && this.outcome === 'none') this.audio?.zeroGExit();
      if (p.inZeroG && !prevZeroG) {
        if (this.outcome === 'none') this.audio?.zeroGEnter();
        p.gravDir = 1;
        this.addShockwave(p.x, p.y, 64, '#57d2ff', 310);
        this.spawnParticles(p.x, p.y, 12, theme.accent, 110, 0.35, 2.8, 0, 'bubble');
      }

      // Per-player cooldowns & warning ticks
      p.dashCd = Math.max(0, p.dashCd - dt);
      p.dashBuf = Math.max(0, p.dashBuf - dt);
      if (
        p.dashBuf > 0 &&
        p.dashCd <= 0 &&
        p.dashTimer <= 0 &&
        (!p.airDashUsed || p.grounded || p.inZeroG) &&
        this.outcome === 'none' &&
        p.hackedEnemyId === null
      ) {
        this.triggerDash(input);
      }
      p.flipCd = Math.max(0, p.flipCd - dt);
      p.freezeCd = Math.max(0, p.freezeCd - dt);
      p.freezeFlash = Math.max(0, p.freezeFlash - dt);
      const prevFreeze = p.freezeTimer;
      p.freezeTimer = Math.max(0, p.freezeTimer - dt);
      if (prevFreeze > 0 && p.freezeTimer > 0) {
        for (const mark of WARN_TICK_MARKS) {
          if (prevFreeze > mark && p.freezeTimer <= mark) {
            this.audio?.freezeWarnTick(mark <= 0.65);
            break;
          }
        }
      }
      if (p.prevFreezeActive && p.freezeTimer <= 0) {
        this.freezeEndFlash = 0.55;
        this.audio?.freezeEnd();
        this.shatterFreezeField(p);
      }
      p.prevFreezeActive = p.freezeTimer > 0;

      p.slowCd = Math.max(0, p.slowCd - dt);
      const prevSlow = p.slowTimer;
      p.slowTimer = Math.max(0, p.slowTimer - dt);
      if (prevSlow > 0 && p.slowTimer > 0) {
        for (const mark of WARN_TICK_MARKS) {
          if (prevSlow > mark && p.slowTimer <= mark) {
            this.audio?.slowTimeWarnTick(mark <= 0.65);
            break;
          }
        }
      }
      if (p.prevSlowActive && p.slowTimer <= 0) {
        this.slowEndFlash = 0.55;
        this.audio?.slowTimeEnd();
        this.addShockwave(p.x, p.y, 160, '#a78bfa', 440);
      }
      p.prevSlowActive = p.slowTimer > 0;

      p.flipDeniedTimer = Math.max(0, p.flipDeniedTimer - dt);
      p.gravPickupLock = Math.max(0, p.gravPickupLock - dt);
      p.jumpBuf = Math.max(0, p.jumpBuf - dt);
      p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);
      p.bounceLockTimer = Math.max(0, p.bounceLockTimer - dt);
      p.airMomentumTimer = Math.max(0, p.airMomentumTimer - dt);
      p.wallCoyoteTimer = Math.max(0, p.wallCoyoteTimer - dt);
      p.wallJumpLockTimer = Math.max(0, p.wallJumpLockTimer - dt);
      p.pogoAnimTimer = Math.max(0, p.pogoAnimTimer - dt);
      p.pogoGraceTimer = Math.max(0, p.pogoGraceTimer - dt);
      p.bunnyHopTimer = Math.max(0, p.bunnyHopTimer - dt);
      p.bumperCd = Math.max(0, p.bumperCd - dt);
      p.chronoSnapCd = Math.max(0, p.chronoSnapCd - dt);
      p.laserGrindTimer = Math.max(0, p.laserGrindTimer - dt);
      if (p.laserGrindTimer <= 0) p.laserGrindAxis = null;
      p.teslaExitCd = Math.max(0, p.teslaExitCd - dt);
      p.laserGrindSfxCd = Math.max(0, p.laserGrindSfxCd - dt);
      if (p.chronoAnchor) {
        p.chronoAnchor.timer -= dt;
        if (p.chronoAnchor.timer <= 0) p.chronoAnchor = null;
      }
      p.portalCd = Math.max(0, p.portalCd - dt);
      p.invuln = Math.max(0, p.invuln - dt);
      p.hitFlash = Math.max(0, p.hitFlash - dt);
      p.jumpAnimTimer = Math.max(0, p.jumpAnimTimer - dt);
      p.doubleJumpAnimTimer = Math.max(0, p.doubleJumpAnimTimer - dt);
      p.hackCooldown = Math.max(0, p.hackCooldown - dt);
      p.hackActionCd = Math.max(0, p.hackActionCd - dt);

      const pInWind = this.updatePlayerPlatformingBlocks(dt, playerDt, input, pistonSteps);
      if (pInWind) {
        anyInWind = true;
        if (!p.windStreamPrev && p.windGustCd <= 0) {
          this.audio?.windGust();
          p.windGustCd = 0.6;
        }
      }
      p.windGustCd = Math.max(0, p.windGustCd - dt);
      p.windStreamPrev = pInWind;

      if (p.grounded) p.lastWallJumpDir = 0;
      p.wasGrounded = p.grounded;
      if (p.grounded || p.inZeroG) {
        p.airFlipUsed = false;
        p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
        if (p.inZeroG || (p.dashTimer <= 0 && p.dashCd <= 0)) p.airDashUsed = false;
      }

      const isHacking = p.hackedEnemyId !== null && this.outcome === 'none';
      const ix = this.outcome === 'none' && !isHacking ? (input.right ? 1 : 0) - (input.left ? 1 : 0) : 0;
      const iy = this.outcome === 'none' && !isHacking ? (input.down ? 1 : 0) - (input.up ? 1 : 0) : 0;
      if (ix !== 0 && p.dashTimer <= 0 && p.slingshotTimer <= 0) p.facing = ix > 0 ? 1 : -1;

      p.thrusterOn = false;
      p.thrustX = 0;
      p.thrustY = 0;

      if (p.slingshotTimer > 0) {
        p.slingshotTimer = Math.max(0, p.slingshotTimer - dt);
        const target = this.enemies.find((en) => en.alive && en.id === p.slingshotTargetId);
        if (target) {
          const dx = target.x - p.x;
          const dy = target.y - p.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          p.vx = (dx / d) * 920;
          p.vy = (dy / d) * 920;
          p.facing = dx >= 0 ? 1 : -1;
        } else {
          p.slingshotTimer = 0;
          p.slingshotTargetId = null;
        }
        p.slingshotTrail.unshift({ x: p.x, y: p.y });
        if (p.slingshotTrail.length > 14) p.slingshotTrail.pop();
        if (p.slingshotTimer <= 0) p.slingshotTargetId = null;
      } else {
        if (p.slingshotTrail.length > 0) p.slingshotTrail.pop();
      }

      if (p.slingshotTimer > 0) {
        // Ballistic slingshot velocity preserved
      } else if (p.teslaSurf) {
        const ts = p.teslaSurf;
        if (p.jumpBuf > 0 && this.outcome === 'none') {
          const ejectVx = ts.dirX !== 0 ? ts.dirX * 680 : ix * 440;
          const ejectVy = ts.dirY < 0 ? -740 * p.gravDir : -620 * p.gravDir;
          p.vx = ejectVx;
          p.vy = ejectVy;
          if (Math.abs(ejectVx) > 20) p.facing = ejectVx >= 0 ? 1 : -1;
          p.jumpBuf = 0;
          this.refillDash(true, p);
          p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
          p.airMomentumTimer = 0.65;
          p.bounceLockTimer = 0.25;
          p.grounded = false;
          p.teslaSurf = null;
          p.teslaExitCd = 0.22;
          this.audio?.teslaExit();
          this.addShockwave(p.x, p.y, 88, '#38f9d7', 460);
          this.spawnParticles(p.x, p.y, 18, '#38f9d7', 240, 0.36, 3.4, 0, 'spark');
        } else {
          let remDist = TESLA_SURF_SPEED * playerDt;
          let safety = 0;
          while (remDist > 0 && p.teslaSurf && safety++ < 8) {
            const curTs = p.teslaSurf;
            const tx = (curTs.targetCol + 0.5) * TILE_SIZE;
            const ty = (curTs.targetRow + 0.5) * TILE_SIZE;
            const dx = tx - p.x;
            const dy = ty - p.y;
            const d = Math.hypot(dx, dy);
            if (d > remDist) {
              p.x += (dx / d) * remDist;
              p.y += (dy / d) * remDist;
              remDist = 0;
            } else {
              p.x = tx;
              p.y = ty;
              remDist -= d;
              if (this.wires[curTs.targetRow]?.[curTs.targetCol] === WireType.SWITCH) {
                const sIdx = curTs.targetRow * this.level.cols + curTs.targetCol;
                const nextOn = !this.activeSwitches.has(sIdx);
                if (nextOn) this.activeSwitches.add(sIdx);
                else this.activeSwitches.delete(sIdx);
                this.recomputeWiring();
                this.audio?.powerSwitch(nextOn);
                this.addShockwave(tx, ty, 110, '#38f9d7', 420);
              }
              const nextCell = this.pickNextTeslaCell(
                curTs.targetCol,
                curTs.targetRow,
                curTs.curCol,
                curTs.curRow,
                curTs.dirX,
                curTs.dirY,
                ix,
                iy
              );
              if (nextCell) {
                curTs.prevCol = curTs.curCol;
                curTs.prevRow = curTs.curRow;
                curTs.curCol = curTs.targetCol;
                curTs.curRow = curTs.targetRow;
                curTs.targetCol = nextCell.col;
                curTs.targetRow = nextCell.row;
                curTs.dirX = nextCell.col - curTs.curCol;
                curTs.dirY = nextCell.row - curTs.curRow;
              } else {
                const exitDir = this.getTeslaExitDir(curTs.targetCol, curTs.targetRow, curTs.dirX, curTs.dirY);
                const outDx = exitDir.dx;
                const outDy = exitDir.dy;
                const aheadBlocked = this.isTileSolid(curTs.targetCol + outDx, curTs.targetRow + outDy, false);
                if (aheadBlocked && outDy === 0) {
                  p.vx = outDx * 360;
                  p.vy = -660 * p.gravDir;
                } else {
                  p.vx = outDx * 760;
                  p.vy = outDy !== 0 ? outDy * 760 : -260 * p.gravDir;
                }
                if (outDx !== 0) p.facing = outDx > 0 ? 1 : -1;
                this.refillDash(true, p);
                p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
                p.airMomentumTimer = 0.65;
                p.bounceLockTimer = 0.28;
                p.grounded = false;
                p.teslaSurf = null;
                p.teslaExitCd = 0.22;
                this.audio?.teslaExit();
                this.addShockwave(p.x, p.y, 96, '#38f9d7', 480);
                this.spawnParticles(p.x, p.y, 22, '#38f9d7', 260, 0.38, 3.6, 0, 'spark');
                break;
              }
            }
          }
          if (p.teslaSurf) {
            p.vx = p.teslaSurf.dirX * TESLA_SURF_SPEED;
            p.vy = p.teslaSurf.dirY * TESLA_SURF_SPEED;
            if (p.teslaSurf.dirX !== 0) p.facing = p.teslaSurf.dirX > 0 ? 1 : -1;
            p.grounded = false;
            p.invuln = Math.max(p.invuln, 0.12);
            p.teslaSurf.trail.unshift({ x: p.x, y: p.y });
            if (p.teslaSurf.trail.length > 18) p.teslaSurf.trail.pop();
          }
        }
      } else if (this.stepOrbit(p, playerDt)) {
        // Circling a star, or just let go: orbit.ts set her speed.
      } else if (this.stepGrapple(p, playerDt, ix)) {
        // On the rope, or just thrown: grapple.ts set her speed.
      } else if (p.grappleActive) {
        const g = p.grappleActive;
        g.timer -= dt;
        const gdx = g.x - p.x;
        const gdy = g.y - p.y;
        const gd = Math.hypot(gdx, gdy);
        if (gd > 26 && g.timer > 0) {
          g.dirX = gdx / gd;
          g.dirY = gdy / gd;
          p.vx = g.dirX * 760;
          p.vy = g.dirY * 760;
          p.facing = g.dirX >= 0 ? 1 : -1;
        } else {
          p.vx = g.dirX * 520;
          p.vy = Math.min(-340 * p.gravDir, g.dirY * 520 - 160 * p.gravDir);
          p.airMomentumTimer = 0.55;
          p.bounceLockTimer = 0.22;
          p.grappleActive = null;
        }
      } else if (p.slamming) {
        p.vx = 0;
        p.vy = 1040 * p.gravDir;
        if (Math.random() < 0.85) {
          this.afterimages.push({ x: p.x, y: p.y, facing: p.facing, flip: p.visualFlip, tilt: p.tiltAngle, alpha: 0.55, tint: '#ff8a5c', player: p.playerIndex });
        }
      } else if (p.dashTimer > 0) {
        if (
          p.jumpBuf > 0 &&
          this.outcome === 'none' &&
          !p.inZeroG &&
          !p.inDreamBlock &&
          (p.grounded || p.coyote > 0) &&
          Math.abs(p.dashDirX) > 0.2 &&
          p.dashDirY * p.gravDir >= -0.05
        ) {
          const dirSign = Math.sign(p.dashDirX) || p.facing;
          const isTrueWavedash = p.dashDirY * p.gravDir > 0.15;
          p.dashTimer = 0;
          if (isTrueWavedash) this.refillDash(true, p);
          else p.dashCd = Math.min(p.dashCd, 0.18);
          p.vx = dirSign * 560;
          p.vy = -515 * p.gravDir;
          p.grounded = false;
          p.coyote = 0;
          p.jumpBuf = 0;
          p.airMomentumTimer = 0.65;
          p.jumpAnimTimer = 0.34;
          p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
          this.applySquash(1.36, 0.72, p);
          this.audio?.wavedash();
          this.addShockwave(p.x, p.y + p.gravDir * 18, 76, '#38f9d7', 420);
          this.spawnParticles(p.x, p.y + p.gravDir * 18, 16, '#facc15', 220, 0.34, 3.4, 80, 'spark');
          this.addFloatingText(p.x, p.y - 26, t(isTrueWavedash ? 'fx.wavedash' : 'fx.hyper'), '#facc15', 0.95);
        } else {
          p.dashTimer = Math.max(0, p.dashTimer - dt);
          const dashSpd = p.inDreamBlock ? 780 : 820;
          p.vx = p.dashDirX * dashSpd;
          p.vy = p.dashDirY * dashSpd;
          if (Math.random() < 0.8) {
            this.afterimages.push({
              x: p.x,
              player: p.playerIndex,
              y: p.y,
              facing: p.facing,
              flip: p.visualFlip,
              tilt: p.tiltAngle,
              alpha: 0.65,
              tint: p.inDreamBlock ? '#5eead4' : p.colorHex,
            });
          }
          if (p.dashTimer <= 0 && !p.inDreamBlock) {
            p.vx = p.dashDirX * 360;
            p.vy = p.dashDirY * 220;
            p.airMomentumTimer = Math.max(p.airMomentumTimer, 0.14);
          }
        }
      } else if (p.inZeroG) {
        const thrustAcc = 1220;
        const maxZeroG = 350;
        if (ix !== 0 || iy !== 0) {
          const len = Math.hypot(ix, iy);
          const nx = ix / len;
          const ny = iy / len;
          p.vx += nx * thrustAcc * dt;
          p.vy += ny * thrustAcc * dt;
          p.thrusterOn = true;
          p.thrustX = nx;
          p.thrustY = ny;
          anyThruster = true;
        }
        if (p.horizonInverted) p.vy -= 760 * dt;
        const drag = Math.pow(0.08, dt);
        p.vx *= drag;
        p.vy *= drag;
        const spd = Math.hypot(p.vx, p.vy);
        if (spd > maxZeroG) {
          p.vx = (p.vx / spd) * maxZeroG;
          p.vy = (p.vy / spd) * maxZeroG;
        }
      } else {
        let maxMagRatio = 0;
        let magPullDirX = 0;
        for (const me of this.enemies) {
          if (
            me.alive &&
            me.kind === 'magnet' &&
            me.state === 'attract' &&
            me.id !== p.hackedEnemyId &&
            me.hackStunTimer <= 0 &&
            this.hasLineOfSight(me.x, me.y, p.x, p.y)
          ) {
            const md = Math.hypot(me.x - p.x, me.y - p.y);
            if (md < 440) {
              const r = clamp(1 - md / 440, 0.25, 1);
              if (r > maxMagRatio) {
                maxMagRatio = r;
                magPullDirX = Math.sign(me.x - p.x);
              }
            }
          }
        }
        const underMagnetPull = maxMagRatio > 0;
        const maxSpd = p.onSurface === 'sticky' ? STICKY_SPEED : p.onSurface === 'ice' ? 390 : 325;
        const baseAcc = p.grounded
          ? p.onSurface === 'ice'
            ? 780
            : p.onSurface === 'sticky'
            ? 3400
            : 2600
          : 1850;
        const fightingMagnet = underMagnetPull && ix !== 0 && ix === -magPullDirX;
        const acc = fightingMagnet ? baseAcc * (1 - 0.18 * maxMagRatio) : baseAcc;
        const fric = p.grounded
          ? p.onSurface === 'ice'
            ? 240
            : p.onSurface === 'sticky'
            ? 4200
            : 2400
          : 620;
        const stride = stepStride(p, ix, dt);
        const top = p.grounded && p.onSurface !== 'ice' && p.onSurface !== 'sticky' ? Math.min(maxSpd, stride) : maxSpd;

        if (ix !== 0) {
          if (p.wallJumpLockTimer > 0) {
            p.vx += ix * acc * 0.25 * dt;
          } else if ((p.bounceLockTimer > 0 || p.airMomentumTimer > 0) && Math.abs(p.vx) > maxSpd && Math.sign(ix) === Math.sign(p.vx)) {
            // Preserve momentum
          } else if ((p.bounceLockTimer > 0 || p.airMomentumTimer > 0) && Math.abs(p.vx) > maxSpd) {
            p.vx += ix * acc * (p.airMomentumTimer > 0 ? 0.72 : 0.42) * dt;
          } else if (
            (p.beltCarry || (p.windCarry && !p.windStreamPrev)) &&
            Math.abs(p.vx) > maxSpd &&
            Math.sign(ix) === Math.sign(p.vx)
          ) {
            const excess = Math.abs(p.vx) - maxSpd;
            p.vx = Math.sign(p.vx) * (maxSpd + excess * Math.pow(p.beltCarry ? BELT_CARRY_EASE : WIND_CARRY_EASE, dt));
          } else {
            p.vx = clamp(p.vx + ix * acc * dt, -top, top);
          }
        } else if (underMagnetPull) {
          p.vx *= Math.pow(0.16, dt);
        } else if (p.bounceLockTimer > 0 && Math.abs(p.vx) > maxSpd) {
          p.vx *= Math.pow(0.45, dt);
        } else if (p.airMomentumTimer > 0 && !p.grounded) {
          p.vx *= Math.pow(0.76, dt);
        } else if (Math.abs(p.vx) <= fric * dt) {
          p.vx = 0;
        } else {
          p.vx -= Math.sign(p.vx) * fric * dt;
        }

        if (Math.abs(p.vx) <= maxSpd || p.dashTimer > 0) {
          p.beltCarry = false;
          p.windCarry = false;
        }
        const vyCap = p.bounceLockTimer > 0 ? 980 : 860;
        p.vy = clamp(p.vy + 1460 * p.gravDir * dt, -vyCap, vyCap);

        if (p.wallSlideDir !== 0 && !p.grounded && p.vy * p.gravDir > 155) {
          p.vy = 155 * p.gravDir;
        }

        if (p.grounded) p.coyote = 0.11;
        else p.coyote = Math.max(0, p.coyote - dt);

        if (p.jumpBuf > 0 && this.outcome === 'none') {
          if (p.laserGrindTimer > 0) {
            const gDir = ix !== 0 ? ix : p.facing;
            p.vx = gDir * Math.max(Math.abs(p.vx), 460);
            p.vy = -660 * p.gravDir;
            p.facing = gDir >= 0 ? 1 : -1;
            p.laserGrindTimer = 0;
            p.laserGrindAxis = null;
            this.refillDash(true, p);
            p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
            p.airMomentumTimer = 0.62;
            p.grounded = false;
            p.jumpBuf = 0;
            p.jumpAnimTimer = 0.3;
            this.applySquash(0.78, 1.28, p);
            this.audio?.jump();
          } else if (p.coyote > 0) {
            const inheritedVx = p.ridingPlatVx;
            const inheritedVy =
              p.ridingPlatVy * p.gravDir < 0
                ? p.ridingPlatVy * 0.72
                : clamp(p.ridingPlatVy * p.gravDir, 0, 180) * p.gravDir * 0.35;
            p.beltCarry = false;
            if (Math.abs(inheritedVx) > 12) {
              p.vx = clamp(p.vx + inheritedVx, -820, 820);
              p.airMomentumTimer = INHERITED_MOMENTUM_TIME;
              p.beltCarry = true;
            } else if (p.bunnyHopTimer > 0 && Math.abs(p.bunnyHopVx) > 335 && (ix === 0 || Math.sign(ix) === Math.sign(p.bunnyHopVx))) {
              p.vx = clamp(p.bunnyHopVx * 0.92, -780, 780);
              p.airMomentumTimer = 0.56;
            } else if (p.onSurface === 'ice' && Math.abs(p.vx) > 330) {
              p.airMomentumTimer = 0.52;
            } else if (p.windCarry && Math.abs(p.vx) > maxSpd) {
              p.airMomentumTimer = INHERITED_MOMENTUM_TIME;
            }
            p.vy = (p.onSurface === 'sticky' ? -STICKY_JUMP_VY : -650) * p.gravDir + inheritedVy;
            p.ridingPlatVx = 0;
            p.ridingPlatVy = 0;
            p.grounded = false;
            p.coyote = 0;
            p.bunnyHopTimer = 0;
            p.jumpBuf = 0;
            p.jumpAnimTimer = 0.3;
            p.doubleJumpAnimTimer = 0;
            this.applySquash(0.82, 1.22, p);
            this.audio?.jump();
            this.addShockwave(p.x, p.y + p.gravDir * 20, 34, theme.accent, 210);
            this.spawnParticles(p.x, p.y + p.gravDir * 22, 10, theme.accent, 125, 0.32, 3, 140);
          } else if (input.down && this.tryPogoStrike()) {
            // handled
          } else if (p.wallCoyoteTimer > 0 && p.wallCoyoteDir !== 0 && p.wallCoyoteDir !== p.lastWallJumpDir) {
            const kickDir = (-p.wallCoyoteDir) as 1 | -1;
            p.vx = kickDir * 395;
            p.vy = -615 * p.gravDir;
            p.facing = kickDir;
            p.wallJumpLockTimer = 0.13;
            p.lastWallJumpDir = p.wallCoyoteDir;
            p.wallCoyoteTimer = 0;
            p.wallSlideDir = 0;
            p.jumpBuf = 0;
            p.jumpAnimTimer = 0.3;
            this.applySquash(0.8, 1.24, p);
            this.audio?.wallJump();
            this.addShockwave(p.x - kickDir * 14, p.y, 44, theme.accent, 280);
          } else if (p.airJumpsLeft > 0 && this.level.abilities.doubleJump) {
            p.vy = -595 * p.gravDir;
            p.airJumpsLeft -= 1;
            p.jumpBuf = 0;
            p.jumpAnimTimer = 0;
            p.doubleJumpAnimTimer = 0.44;
            this.applySquash(0.84, 1.2, p);
            this.audio?.airJump();
            this.addShockwave(p.x, p.y + p.gravDir * 20, 62, '#57d2ff', 330);
          }
        }
        if (!input.jumpHeld && p.bounceLockTimer <= 0 && p.vy * p.gravDir < -220) {
          p.vy *= Math.pow(0.0005, playerDt);
        }
      }

      // Magnet enemy tractor pull
      if (this.outcome === 'none' && p.dashTimer <= 0 && p.slingshotTimer <= 0) {
        for (const me of this.enemies) {
          if (!me.alive || me.kind !== 'magnet' || me.state !== 'attract') continue;
          const mdx = me.x - p.x;
          const mdy = me.y - p.y;
          const md = Math.hypot(mdx, mdy);
          if (md > 20 && md < 440) {
            const ratio = clamp(1 - md / 440, 0.28, 1);
            const nx = mdx / md;
            const ny = mdy / md;
            const pullH = (p.grounded ? 1900 : 1480) * ratio;
            const pullV = (p.inZeroG ? 1100 : 1480) * ratio;
            p.vx = clamp(p.vx + nx * pullH * dt, -430, 430);
            if (p.inZeroG || !p.grounded) {
              p.vy = clamp(p.vy + ny * pullV * dt, -520, 520);
            } else if (mdy * p.gravDir < -18 && ratio > 0.42) {
              p.vy = clamp(p.vy + ny * pullV * dt, -380, 380);
              if (p.vy * p.gravDir < -55) p.grounded = false;
            }
          }
        }
      }

      const prevPlayerY = p.y;
      const hitInfo = p.teslaSurf
        ? {
            touchedFloorTile: TileType.AIR,
            floorCol: -1,
            floorRow: -1,
            bounceLaunchX: 0,
            bounceLaunchY: 0,
            bounceCol: -1,
            bounceRow: -1,
          }
        : this.resolveGridCollisions(p, playerDt, true, input);

      if (hitInfo.bounceLaunchX !== 0) {
        p.vx = hitInfo.bounceLaunchX;
        p.vy = -310 * p.gravDir;
        p.grounded = false;
        p.dashTimer = 0;
        p.bounceLockTimer = 0.28;
        this.refillDash(true, p);
        p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
        if (hitInfo.bounceCol >= 0 && hitInfo.bounceRow >= 0) {
          this.bounceAnimMap.set(hitInfo.bounceRow * this.level.cols + hitInfo.bounceCol, 0.36);
        }
        this.applySquash(1.32, 0.74, p);
        this.audio?.bounce();
        this.haptic('bounce');
        this.addShockwave(p.x, p.y, 72, '#00d4ff', 420);
      }
      if (hitInfo.bounceLaunchY !== 0) {
        const wasSlam = p.slamming;
        p.slamming = false;
        p.vy = hitInfo.bounceLaunchY;
        p.grounded = false;
        p.dashTimer = 0;
        p.bounceLockTimer = wasSlam ? 0.48 : 0.38;
        this.refillDash(true, p);
        p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
        if (hitInfo.bounceCol >= 0 && hitInfo.bounceRow >= 0) {
          this.bounceAnimMap.set(hitInfo.bounceRow * this.level.cols + hitInfo.bounceCol, 0.36);
        }
        this.applySquash(0.72, 1.36, p);
        if (wasSlam) this.audio?.slamImpact();
        this.audio?.bounce();
        this.haptic('bounce');
        this.addShockwave(p.x, p.y + Math.sign(-hitInfo.bounceLaunchY) * 22, wasSlam ? 112 : 76, '#00d4ff', 440);
      }

      if (this.outcome === 'none') {
        this.tryPortalTeleport(p, true);
      }
      this.settleOrbit(p, hitInfo.bounceLaunchX !== 0 || hitInfo.bounceLaunchY !== 0);
      this.settleGrapple(p, hitInfo.bounceLaunchX !== 0 || hitInfo.bounceLaunchY !== 0);
      this.tryStarCatch(p, playerDt);

      // Wall slide & wall coyote
      p.wallSlideDir = 0;
      if (!p.grounded && !p.inZeroG && p.dashTimer <= 0 && !p.slamming && !p.grappleActive && p.wallJumpLockTimer <= 0) {
        const midR = clamp(Math.floor(p.y / TILE_SIZE), 0, this.level.rows - 1);
        const topR = clamp(Math.floor((p.y - p.h * 0.28) / TILE_SIZE), 0, this.level.rows - 1);
        const botR = clamp(Math.floor((p.y + p.h * 0.28) / TILE_SIZE), 0, this.level.rows - 1);
        const rCol = Math.floor((p.x + p.w * 0.5 + 5) / TILE_SIZE);
        const lCol = Math.floor((p.x - p.w * 0.5 - 5) / TILE_SIZE);
        const wallRight = this.isWallClimbable(rCol, midR) || this.isWallClimbable(rCol, topR) || this.isWallClimbable(rCol, botR);
        const wallLeft = this.isWallClimbable(lCol, midR) || this.isWallClimbable(lCol, topR) || this.isWallClimbable(lCol, botR);
        if (wallRight) {
          p.wallCoyoteDir = 1;
          p.wallCoyoteTimer = 0.13;
          if (ix > 0 && p.vy * p.gravDir > 0) {
            p.wallSlideDir = 1;
            if (p.vy * p.gravDir > 155) p.vy = 155 * p.gravDir;
          }
        } else if (wallLeft) {
          p.wallCoyoteDir = -1;
          p.wallCoyoteTimer = 0.13;
          if (ix < 0 && p.vy * p.gravDir > 0) {
            p.wallSlideDir = -1;
            if (p.vy * p.gravDir > 155) p.vy = 155 * p.gravDir;
          }
        }
      }

      p.onSurface = 'normal';
      let onConveyorVx = 0;
      if (p.grounded) {
        if (!p.wasGrounded && Math.abs(p.vx) > 335) {
          p.bunnyHopTimer = 0.13;
          p.bunnyHopVx = p.vx;
        }
        if (!p.wasGrounded && p.dashTimer <= 0) this.refillDash(true, p);
        else if (p.dashTimer <= 0 && p.dashCd <= 0) p.airDashUsed = false;
        p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
        p.airMomentumTimer = 0;
        if (p.slamming) {
          p.slamming = false;
          this.audio?.slamImpact();
          this.trauma = Math.min(1, this.trauma + 0.42);
          this.addShockwave(p.x, p.y + p.gravDir * 20, 128, '#ff8a5c', 480);
          this.toggleSwitchesNearby(p.x, p.y + p.gravDir * 20, 88);
          for (const e of this.enemies) {
            if (e.alive && Math.hypot(e.x - p.x, e.y - p.y) <= 105) {
              this.damageHostileEnemy(e, 2, e.x >= p.x ? 1 : -1, 'SLAM');
            }
          }
        }
        if (hitInfo.touchedFloorTile === TileType.ICE || (hitInfo.touchedFloorTile === TileType.WATER && this.isCellFrozen(hitInfo.floorCol, hitInfo.floorRow))) {
          p.onSurface = 'ice';
        } else if (hitInfo.touchedFloorTile === TileType.STICKY) {
          p.onSurface = 'sticky';
          p.vx = clamp(p.vx, -STICKY_SPEED, STICKY_SPEED);
          p.beltCarry = false;
          p.windCarry = false;
        } else if (hitInfo.touchedFloorTile === TileType.CONVEY_L || hitInfo.touchedFloorTile === TileType.CONVEY_R) {
          const beltVx =
            (hitInfo.touchedFloorTile === TileType.CONVEY_R ? 1 : -1) *
            CONVEYOR_BASE_SPEED *
            this.conveyorSpeedAt(hitInfo.floorCol, hitInfo.floorRow);
          this.moveEntityClamped(p, beltVx * playerDt, 0, true);
          onConveyorVx = beltVx;
        } else if (hitInfo.touchedFloorTile === TileType.FALL) {
          const cr = this.crumbles.find((b) => b.col === hitInfo.floorCol && b.row === hitInfo.floorRow);
          if (cr && cr.state === 'solid') {
            cr.state = 'shaking';
            cr.timer = 0.52;
            this.audio?.crumbleShake();
          }
        } else if (hitInfo.touchedFloorTile === TileType.GLASS) {
          if (!this.isCellFrozen(hitInfo.floorCol, hitInfo.floorRow) && p.dashTimer <= 0 && Math.abs(p.vx) < 250) {
            const gb = this.glassBlocks.find((b) => b.col === hitInfo.floorCol && b.row === hitInfo.floorRow);
            if (gb && gb.state === 'solid') {
              gb.state = 'cracking';
              gb.timer = 0.14;
            }
          }
        }
      }

      // Moving platform & zip track riders
      let standingOnDynamic = false;
      let standingOnHover = false;
      let carriedPlatVx = 0;
      let carriedPlatVy = 0;
      const safePlayerDt = Math.max(1 / 240, playerDt);
      for (const mp of this.platforms) {
        const halfW = mp.w * 0.5;
        const halfH = mp.h * 0.5;
        const platDx = mp.x - mp.prevX;
        const platDy = mp.y - mp.prevY;
        const vSnapTol = Math.max(4, Math.abs(platDy) + 4);
        if (Math.abs(p.x - mp.x) < halfW + p.w * 0.45 && !p.inZeroG) {
          if (p.gravDir === 1) {
            const pBot = p.y + p.h * 0.5;
            const prevBot = prevPlayerY + p.h * 0.5;
            const platTop = mp.y - halfH;
            if (p.vy >= -20 && prevBot <= mp.prevY - halfH + 14 && pBot >= platTop - vSnapTol) {
              this.moveEntityClamped(p, platDx, platTop - p.h * 0.5 - p.y, true);
              p.vy = 0;
              p.grounded = true;
              p.airMomentumTimer = 0;
              standingOnDynamic = true;
              standingOnHover = true;
              carriedPlatVx = platDx / safePlayerDt;
              carriedPlatVy = platDy / safePlayerDt;
            }
          } else {
            const pTop = p.y - p.h * 0.5;
            const prevTop = prevPlayerY - p.h * 0.5;
            const platBot = mp.y + halfH;
            if (p.vy <= 20 && prevTop >= mp.prevY + halfH - 14 && pTop <= platBot + vSnapTol) {
              this.moveEntityClamped(p, platDx, platBot + p.h * 0.5 - p.y, true);
              p.vy = 0;
              p.grounded = true;
              p.airMomentumTimer = 0;
              standingOnDynamic = true;
              standingOnHover = true;
              carriedPlatVx = platDx / safePlayerDt;
              carriedPlatVy = platDy / safePlayerDt;
            }
          }
        }
      }

      for (const zt of this.zipTracks) {
        const halfW = zt.w * 0.5;
        const halfH = zt.h * 0.5;
        const zDx = zt.x - zt.prevX;
        const zDy = zt.y - zt.prevY;
        const vSnapTol = Math.max(6, Math.abs(zDy) + 6);
        if (Math.abs(p.x - zt.x) < halfW + p.w * 0.45 && !p.inZeroG) {
          const pBot = p.y + p.h * 0.5;
          const prevBot = prevPlayerY + p.h * 0.5;
          const zTop = zt.y - halfH;
          if (p.gravDir === 1 && p.vy >= -20 && prevBot <= zt.prevY - halfH + 16 && pBot >= zTop - vSnapTol) {
            this.moveEntityClamped(p, zDx, zTop - p.h * 0.5 - p.y, true);
            p.vy = 0;
            p.grounded = true;
            p.airMomentumTimer = 0;
            standingOnDynamic = true;
            standingOnHover = true;
            carriedPlatVx = zDx / safePlayerDt;
            carriedPlatVy = zDy / safePlayerDt;
            if (zt.state === 'idle') {
              zt.state = 'zip';
              if (!zt.sail) this.audio?.zipLaunch();
              this.addShockwave(zt.x, zt.y, 64, '#38f9d7', 380);
            }
          }
        }
        if (zt.state === 'idle' && Math.abs(p.x - zt.x) <= halfW + p.w * 0.5 + 6 && Math.abs(p.y - zt.y) <= halfH + p.h * 0.5) {
          zt.state = 'zip';
          if (!zt.sail) this.audio?.zipLaunch();
          this.addShockwave(zt.x, zt.y, 64, '#38f9d7', 380);
        }
      }

      if (standingOnDynamic) {
        p.ridingPlatVx = carriedPlatVx;
        p.ridingPlatVy = carriedPlatVy;
        if (p.dashTimer <= 0 && !p.wasGrounded) this.refillDash(true, p);
        else if (p.dashTimer <= 0 && p.dashCd <= 0) p.airDashUsed = false;
      } else if (onConveyorVx !== 0) {
        p.ridingPlatVx = onConveyorVx;
        p.ridingPlatVy = 0;
      } else if (p.grounded || p.coyote <= 0) {
        p.ridingPlatVx = 0;
        p.ridingPlatVy = 0;
      }

      // Magnet beam per player
      p.magnetMode = 'off';
      p.magnetTarget = null;
      if (this.level.abilities.magnet && this.outcome === 'none' && (input.magnetAttract || input.magnetRepel)) {
        const attract = !!input.magnetAttract;
        p.magnetMode = attract ? 'attract' : 'repel';
        let bestCrate: CrateEntity | null = null;
        let bestDist = 360;
        for (const c of this.crates) {
          if (c.dockedPlateId) continue;
          const d = Math.hypot(c.x - p.x, c.y - p.y);
          if (d < bestDist && d > 18) {
            bestDist = d;
            bestCrate = c;
          }
        }
        if (bestCrate) {
          p.magnetTarget = { x: bestCrate.x, y: bestCrate.y };
          const dx = bestCrate.x - p.x;
          const dy = bestCrate.y - p.y;
          const dist = Math.hypot(dx, dy) || 1;
          const dir = attract ? -1 : 1;
          bestCrate.vx = clamp(bestCrate.vx + (dx / dist) * dir * 920 * dt, -300, 300);
          bestCrate.vy = clamp(bestCrate.vy + (dy / dist) * dir * (bestCrate.floating ? 920 : 480) * dt, -340, 420);
        }
        if (!attract) {
          for (const pr of this.projectiles) {
            const dx = pr.x - p.x;
            const dy = pr.y - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 4 && dist < 190) {
              pr.vx += (dx / dist) * 1100 * dt;
              pr.vy += (dy / dist) * 1100 * dt;
              if (!p.magnetTarget) p.magnetTarget = { x: pr.x, y: pr.y };
            }
          }
        }
        if (this.magnetSfxCd <= 0) {
          this.magnetSfxCd = 0.28;
          this.audio?.magnetPulse(attract);
        }
      }

      // Shield deck riding
      let standingOnShield = false;
      for (const s of this.enemies) {
        if (!s.alive || s.kind !== 'shield' || s.shieldBulwarkTimer <= 0) continue;
        const deckW = 58;
        const deckTop = s.y - 24;
        const pFeet = p.y + p.h * 0.5;
        if (
          Math.abs(p.x - s.x) <= (p.w + deckW) * 0.5 &&
          p.gravDir === 1 &&
          !p.inZeroG &&
          p.vy >= -20 &&
          pFeet >= deckTop - 8 &&
          pFeet <= s.y + 10
        ) {
          p.y = deckTop - p.h * 0.5 - 0.01;
          p.vy = 0;
          p.grounded = true;
          standingOnShield = true;
        }
      }

      if (standingOnHover) p.underfootMaterial = 'hover';
      else if (hitInfo.touchedFloorTile === TileType.ICE) p.underfootMaterial = 'ice';
      else if (hitInfo.touchedFloorTile === TileType.WATER && this.isCellFrozen(hitInfo.floorCol, hitInfo.floorRow)) p.underfootMaterial = 'water_ice';
      else if (hitInfo.touchedFloorTile === TileType.STICKY) p.underfootMaterial = 'sticky';
      else if (hitInfo.touchedFloorTile === TileType.CONVEY_L || hitInfo.touchedFloorTile === TileType.CONVEY_R) p.underfootMaterial = 'conveyor';
      else if (hitInfo.touchedFloorTile === TileType.BRIDGE || hitInfo.touchedFloorTile === TileType.BRIDGE_DECK) p.underfootMaterial = 'bridge';
      else if (hitInfo.touchedFloorTile === TileType.FALL) p.underfootMaterial = 'crumble';
      else p.underfootMaterial = 'metal';

      if (!p.grounded && !p.inZeroG) {
        p.fallPeakVy = Math.max(p.fallPeakVy, Math.abs(p.vy));
      }
      if (p.grounded && !p.wasGrounded && !p.inZeroG) {
        const heavyFall = p.fallPeakVy > 620;
        this.applySquash(heavyFall ? 1.38 : 1.22, heavyFall ? 0.68 : 0.8, p);
        this.audio?.land(p.underfootMaterial);
        if (heavyFall) this.haptic('land');
        p.fallPeakVy = 0;
      } else if (p.grounded) {
        p.fallPeakVy = 0;
      }

      // Hazards check
      const px0 = p.x - p.w * 0.324;
      const px1 = p.x + p.w * 0.324;
      const py0 = p.y - p.h * 0.37;
      const py1 = p.y + p.h * 0.37;
      const cMin = clamp(Math.floor(px0 / TILE_SIZE), 0, this.level.cols - 1);
      const cMax = clamp(Math.floor(px1 / TILE_SIZE), 0, this.level.cols - 1);
      const rMin = clamp(Math.floor(py0 / TILE_SIZE), 0, this.level.rows - 1);
      const rMax = clamp(Math.floor(py1 / TILE_SIZE), 0, this.level.rows - 1);
      let hazardHit = false;
      let hitWaterY: number | null = null;
      if (!p.teslaSurf) {
        for (let r = rMin; r <= rMax && !hazardHit; r++) {
          for (let c = cMin; c <= cMax && !hazardHit; c++) {
            const tTile = this.tiles[r][c];
            const rot = (this.rotations[r]?.[c] ?? 0) & 3;
            const tx = c * TILE_SIZE;
            const ty = r * TILE_SIZE;
            if (this.spikeUp(tTile) && p.pogoGraceTimer <= 0) {
              if (rot === 0) {
                if (!standingOnShield && px0 < tx + 58 && px1 > tx + 6 && py0 < ty + 64 && py1 > ty + 24) hazardHit = true;
              } else if (rot === 1) {
                if (px0 < tx + 40 && px1 > tx && py0 < ty + 58 && py1 > ty + 6) hazardHit = true;
              } else if (rot === 2) {
                if (px0 < tx + 58 && px1 > tx + 6 && py0 < ty + 40 && py1 > ty) hazardHit = true;
              } else {
                if (px0 < tx + 64 && px1 > tx + 24 && py0 < ty + 58 && py1 > ty + 6) hazardHit = true;
              }
            } else if (tTile === TileType.PLASMA) {
              if (!standingOnShield && px0 < tx + 62 && px1 > tx + 2 && py0 < ty + 64 && py1 > ty + 12) hazardHit = true;
            } else if (tTile === TileType.WATER && !this.isCellFrozen(c, r)) {
              if (px0 < tx + 62 && px1 > tx + 2 && py0 < ty + 64 && py1 > ty + 10) {
                hazardHit = true;
                hitWaterY = ty + 12;
              }
            } else if (tTile === TileType.LASER_GATE && this.laserActive) {
              const gateBlockedByShield = this.enemies.some(
                (s) =>
                  s.alive &&
                  s.kind === 'shield' &&
                  (this.players.some((pl) => pl.hackedEnemyId === s.id) || s.shieldBulwarkTimer > 0) &&
                  Math.hypot(s.x - (tx + 32), s.y - (ty + 32)) < 46
              );
              if (!gateBlockedByShield) {
                const isHoriz = rot % 2 === 1;
                const overlapsBeam = isHoriz
                  ? px0 < tx + 64 && px1 > tx && py0 < ty + 44 && py1 > ty + 20
                  : px0 < tx + 44 && px1 > tx + 20 && py0 < ty + 64 && py1 > ty;
                if (overlapsBeam) {
                  if (this.isCellFrozen(c, r)) {
                    if (isHoriz && p.vy * p.gravDir >= -200) {
                      p.laserGrindTimer = 0.14;
                      p.laserGrindAxis = 'h';
                      this.refillDash(true, p);
                      p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
                      p.grounded = false;
                      const gDir = ix !== 0 ? ix : Math.abs(p.vx) > 40 ? Math.sign(p.vx) : p.facing;
                      p.vx = gDir * 540;
                      p.vy = 0;
                      p.y += (ty + 22 - p.y) * Math.min(1, dt * 18);
                      p.facing = gDir >= 0 ? 1 : -1;
                      p.airMomentumTimer = 0.55;
                    } else if (!isHoriz) {
                      p.laserGrindTimer = 0.14;
                      p.laserGrindAxis = 'v';
                      this.refillDash(true, p);
                      p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
                      p.grounded = false;
                      p.vy = -460 * p.gravDir;
                      p.vx *= 0.85;
                      p.x += (tx + 32 - p.x) * Math.min(1, dt * 16);
                    }
                    if (p.laserGrindSfxCd <= 0) {
                      p.laserGrindSfxCd = 0.12;
                      this.audio?.laserGrindTick();
                    }
                  } else {
                    hazardHit = true;
                  }
                }
              }
            }
          }
        }
      }

      let voidFall = false;
      if (!hazardHit && this.outcome === 'none' && !this.celesteRespawn) {
        const worldH = this.level.rows * TILE_SIZE;
        if (p.gravDir > 0 ? p.y > worldH + 96 : p.y < -96) {
          hazardHit = true;
          voidFall = true;
        }
      }
      if (hazardHit) {
        if (hitWaterY !== null) {
          this.waterSplashes.push({ x: p.x, y: hitWaterY, r: 6, maxR: 48, alpha: 0.9, color: '#7dd3fc' });
          this.spawnParticles(p.x, hitWaterY, 14, '#7dd3fc', 190, 0.45, 3.2, 420, 'droplet');
        }
        if (voidFall && this.assist.invincible) {
          p.x = p.safeRespawnPoint.x;
          p.y = p.safeRespawnPoint.y;
          p.vx = 0;
          p.vy = 0;
          p.gravDir = p.safeRespawnPoint.gravDir;
        } else {
          this.damagePlayer(true, p);
        }
      } else if (
        this.outcome === 'none' &&
        !this.celesteRespawn &&
        (!this.level.precision || p.precisionAnchorPending) &&
        p.grounded &&
        !p.inZeroG &&
        !standingOnDynamic &&
        !standingOnShield &&
        p.dashTimer <= 0 &&
        p.slingshotTimer <= 0 &&
        (hitInfo.touchedFloorTile === TileType.SOLID ||
          hitInfo.touchedFloorTile === TileType.THIN_SOLID ||
          hitInfo.touchedFloorTile === TileType.ONEWAY ||
          hitInfo.touchedFloorTile === TileType.BRIDGE_DECK ||
          hitInfo.touchedFloorTile === TileType.ICE ||
          hitInfo.touchedFloorTile === TileType.STICKY ||
          hitInfo.touchedFloorTile === TileType.BRIDGE)
      ) {
        p.safeRespawnPoint = { x: p.x, y: p.y, gravDir: p.gravDir };
        if (p.precisionAnchorPending) {
          p.anchorGravCharge = p.gravCharge;
          p.anchorSwitchOn = this.switchBlockOn;
          p.anchorSide = this.worldSide;
        }
        p.precisionAnchorPending = false;
      }

      // Neural hack update
      if (p.hackedEnemyId !== null && this.outcome === 'none') {
        const controlled = this.enemies.find((en) => en.id === p.hackedEnemyId && en.alive);
        if (!controlled) this.ejectHack('lost');
        else {
          p.hackLinkVisualTimer = Math.max(0, p.hackLinkVisualTimer - dt);
          p.hackBattery = Math.max(0, p.hackBattery - dt);
          this.updateHackedEnemy(controlled, dt, input);
          if (p.hackBattery <= 0) this.ejectHack('battery');
        }
      }

      // Per-player hack candidate lock & body danger detection
      if (p.hackedEnemyId !== null && this.outcome === 'none') {
        p.hackCandidateId = null;
        let danger = false;
        for (const other of this.enemies) {
          if (!other.alive || this.players.some((pl) => pl.hackedEnemyId === other.id) || other.hackStunTimer > 0) continue;
          if (Math.hypot(other.x - p.x, other.y - p.y) < 155) {
            danger = true;
            break;
          }
          if (other.kind === 'shooter') {
            for (const sb of other.shooterBolts) {
              if (Math.hypot(sb.x - p.x, sb.y - p.y) < 150) {
                danger = true;
                break;
              }
            }
            if (danger) break;
          }
        }
        if (!danger) {
          for (const pr of this.projectiles) {
            if (Math.hypot(pr.x - p.x, pr.y - p.y) < 145) {
              danger = true;
              break;
            }
          }
        }
        if (danger && !p.hackBodyDanger && this.hackAlertSfxCd <= 0) {
          this.audio?.hackAlert();
          this.hackAlertSfxCd = 1.6;
        }
        p.hackBodyDanger = danger;
      } else {
        p.hackBodyDanger = false;
        let cand: string | null = null;
        if (this.level.abilities.hacking && p.hackCooldown <= 0 && this.outcome === 'none') {
          let bestD = 285;
          for (const en of this.enemies) {
            if (!this.isEnemyHackable(en)) continue;
            const d = Math.hypot(en.x - p.x, en.y - p.y);
            if (d < bestD) {
              bestD = d;
              cand = en.id;
            }
          }
        }
        p.hackCandidateId = cand;
      }

      // Nearby switch / tube for this player
      const activeActor = this.getActiveActor();
      const canCarryTubeNow = !activeActor.enemy || this.canEnemyCarryTube(activeActor.enemy.kind);
      p.nearSwitchIdx = null;
      p.nearTubeIdx = null;
      let bestSwDist = 78;
      let bestTubeDist = 96;
      const acCol = Math.floor(activeActor.x / TILE_SIZE);
      const acRow = Math.floor(activeActor.y / TILE_SIZE);
      for (let r = Math.max(0, acRow - 2); r <= Math.min(this.level.rows - 1, acRow + 2); r++) {
        for (let c = Math.max(0, acCol - 2); c <= Math.min(this.level.cols - 1, acCol + 2); c++) {
          const wt = this.wires[r][c];
          if (wt === WireType.SWITCH) {
            const d = Math.hypot(activeActor.x - (c + 0.5) * TILE_SIZE, activeActor.y - (r + 0.5) * TILE_SIZE);
            if (d < bestSwDist) {
              bestSwDist = d;
              p.nearSwitchIdx = r * this.level.cols + c;
            }
          } else if (!p.carriedTube && canCarryTubeNow && isCarryableWire(wt)) {
            const d = Math.hypot(activeActor.x - (c + 0.5) * TILE_SIZE, activeActor.y - (r + 0.5) * TILE_SIZE);
            if (d < bestTubeDist) {
              bestTubeDist = d;
              p.nearTubeIdx = r * this.level.cols + c;
            }
          }
        }
      }
      this.updateTubeGhost(input);

      // Visual springs & antenna
      p.visualFlip += (p.gravDir - p.visualFlip) * Math.min(1, dt * 16);
      p.shadowBlend += ((p.inZeroG ? 0 : 1) - p.shadowBlend) * Math.min(1, dt * 10);
      const targetTilt = p.inZeroG
        ? clamp(p.vx * 0.0011, -0.36, 0.36) * p.facing
        : p.dashTimer > 0
        ? 0.24
        : p.grounded && Math.abs(p.vx) > 25
        ? 0.02 + 0.07 * runAmount(p.vx)
        : 0;
      p.tiltAngle += (targetTilt - p.tiltAngle) * Math.min(1, dt * 12);
      p.svx += ((1 - p.sx) * 230 - p.svx * 16) * dt;
      p.svy += ((1 - p.sy) * 230 - p.svy * 16) * dt;
      p.sx += p.svx * dt;
      p.sy += p.svy * dt;
      p.skidding = Boolean(
        p.grounded && !p.inZeroG && p.dashTimer <= 0 && Math.abs(p.vx) > 135 &&
        ((ix !== 0 && Math.sign(ix) !== Math.sign(p.vx)) || p.onSurface === 'ice')
      );
      if (p.dashTimer > 0) p.state = 'dash';
      else if (p.inZeroG) p.state = 'zerog';
      else if (!p.grounded) p.state = p.vy * p.gravDir < 0 ? 'jump' : 'fall';
      else if (Math.abs(p.vx) > 22) {
        p.state = 'run';
        const prevStride = Math.floor(p.runCycle / Math.PI);
        p.runCycle += dt * cadence(p.vx);
        const nextStride = Math.floor(p.runCycle / Math.PI);
        if (nextStride !== prevStride && this.outcome === 'none' && !this.celesteRespawn) {
          this.audio?.footstep(p.underfootMaterial);
        }
      } else p.state = 'idle';

      this.updateVerletAntenna(dt, p);
    });
  }

  this.audio?.setThrusterHum(anyThruster && this.outcome === 'none');
  this.updateWindSound(anyInWind, dt);

  // 3. Solid-player collisions if enabled + Live Co-op Boost / Dash Relay + Team Chain constraint
  if (this.solidPlayers && this.players.length > 1 && this.outcome === 'none') {
    resolveSolidPlayers(this, dt);
  }
  stepCoopTeamwork(this, dt);
  stepChainedPlayers(this, dt);

  // 4. Shared crates & plates
  stepSharedCrates(this, dt);
  this.anyPlateActive = this.plates.some((pl) => pl.pressed || pl.latchedByCrate);
  const nextLaserActive = !this.anyPlateActive;
  if (nextLaserActive !== this.laserActive) {
    const startVal = this.laserActive ? 1 : 0;
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        if (this.tiles[r][c] === TileType.LASER_GATE) this.laserAnimMap.set(r * this.level.cols + c, startVal);
      }
    }
    this.laserActive = nextLaserActive;
  }

  // 5. Shared enemies & projectiles & wiring
  this.updateHackBolts(dt);
  this.updateEnemies(worldDt);
  this.updateProjectiles(worldDt);

  const prevHackNodesSize = this.hackPowerNodes.size;
  for (const [idx, rem] of this.hackPowerNodes.entries()) {
    if (rem - dt <= 0) this.hackPowerNodes.delete(idx);
    else this.hackPowerNodes.set(idx, rem - dt);
  }
  if (this.hackPowerNodes.size !== prevHackNodesSize) this.wiringDirty = true;

  let plateSig = 0;
  for (let i = 0; i < this.plates.length; i++) if (this.plates[i].pressed || this.plates[i].latchedByCrate) plateSig ^= (i + 1) * 7919;
  let paraSig = 0;
  for (let i = 0; i < this.enemies.length; i++) {
    const en = this.enemies[i];
    if (en.kind === 'parasite' && en.alive && !this.players.some((pl) => pl.hackedEnemyId === en.id) && en.hackStunTimer <= 0) {
      paraSig = (paraSig * 31 + Math.floor(en.x / TILE_SIZE) * 257 + Math.floor(en.y / TILE_SIZE) * 65537 + 1) | 0;
    }
  }
  let switchSig = 0;
  for (const sw of this.activeSwitches) switchSig = (switchSig + sw * 131 + 17) | 0;
  const wiringSig = `${this.tilesRevision}|${switchSig}|${plateSig}|${paraSig}|${this.hackPowerNodes.size}`;
  if (this.wiringDirty || wiringSig !== this.lastWiringSig) {
    this.lastWiringSig = wiringSig;
    this.recomputeWiring();
  }
  if (this.capacitorCells.length > 0) {
    const fedSet = this.cachedFedCaps.length > 0 ? new Set(this.cachedFedCaps) : null;
    let capCrossed = false;
    for (const cap of this.capacitorCells) {
      const prev = this.capacitorCharges.get(cap.idx) ?? 0;
      const isFed = fedSet !== null && fedSet.has(cap.idx);
      if (!isFed && prev === 0) continue;
      if (isFed && prev === 1) continue;
      if (!isFed && !this.capacitorLoadSet.has(cap.idx)) continue;
      const next = isFed ? Math.min(1, prev + dt * 1.65) : Math.max(0, prev - dt * 0.18);
      this.capacitorCharges.set(cap.idx, next);
      if ((prev < 0.15 && next >= 0.15) || (prev >= 0.15 && next < 0.15) || (prev > 0.01 && next <= 0.01)) capCrossed = true;
    }
    if (capCrossed) this.recomputeWiring();
  }
  for (const [idx, open] of this.gateOpenMap.entries()) {
    const target = this.powered[idx] ? 1 : 0;
    this.gateOpenMap.set(idx, open + (target - open) * Math.min(1, dt * 6));
  }
  for (const [idx, charge] of this.bridgeChargeMap.entries()) {
    const target = this.powered[idx] ? 1 : 0;
    this.bridgeChargeMap.set(idx, charge + (target - charge) * Math.min(1, dt * 5.5));
  }

  // 6. Shared Key Doors, Collectibles, Checkpoints, Ability Pickups, Story Triggers, Edge Crossings & Exits
  const living = this.livingPlayers();
  if (this.keysHeld > 0 && this.outcome === 'none' && !this.celesteRespawn) {
    for (const p of living) {
      const kdC0 = Math.max(0, Math.floor(p.x / TILE_SIZE) - 2);
      const kdC1 = Math.min(this.level.cols - 1, Math.floor(p.x / TILE_SIZE) + 2);
      const kdR0 = Math.max(1, Math.floor(p.y / TILE_SIZE) - 2);
      const kdR1 = Math.min(this.level.rows - 2, Math.floor(p.y / TILE_SIZE) + 2);
      let launchedFlight = false;
      for (let c = kdC0; c <= kdC1 && !launchedFlight && this.keysHeld > 0; c++) {
        if (this.keyFlights.some((kf) => kf.targetCol === c)) continue;
        for (let r = kdR0; r <= kdR1; r++) {
          if (this.tiles[r][c] === TileType.KEY_DOOR && !this.unlockedKeyDoors.has(r * this.level.cols + c)) {
            let minR = r;
            let maxR = r;
            while (minR - 1 > 0 && this.tiles[minR - 1][c] === TileType.KEY_DOOR) minR--;
            while (maxR + 1 < this.level.rows - 1 && this.tiles[maxR + 1][c] === TileType.KEY_DOOR) maxR++;
            const midR = Math.floor((minR + maxR) * 0.5);
            const doorCx = (c + 0.5) * TILE_SIZE;
            const doorCy = ((minR + maxR + 1) * 0.5) * TILE_SIZE;
            if (Math.hypot(p.x - doorCx, p.y - doorCy) < 92) {
              this.keysHeld--;
              this.keyFlights.push({
                id: `kf_${c}_${midR}_${this.worldTime.toFixed(3)}`,
                startX: p.x,
                startY: p.y - 18,
                curX: p.x,
                curY: p.y - 18,
                targetX: doorCx,
                targetY: doorCy,
                targetCol: c,
                targetRow: midR,
                t: 0,
                dur: 1.2,
                lockTurnPlayed: false,
              });
              this.audio?.keyFly();
              launchedFlight = true;
              break;
            }
          }
        }
      }
    }
  }

  const collectItemShared = (col: Collectible) => {
    col.collected = true;
    col.carriedByEnemyId = null;
    col.deliveringToPlayer = false;
    this.collectedEntityIds.add(col.id);
    if (col.kind === 'key') {
      this.keysHeld++;
      this.score += 150;
      this.audio?.keyPickup();
      this.pickupBurstAnims.push({ x: col.x, y: col.y, startX: col.x, startY: col.y, kind: 'key', color: '#ffd166', t: 0, dur: 0.34 });
      this.addFloatingText(col.x, col.y - 20, '+150 🔑', '#ffd166', 1.1);
    } else {
      const isMega = col.kind === 'mega_shard';
      this.shardComboCount = this.shardComboTimer > 0 ? this.shardComboCount + 1 : 0;
      this.shardComboTimer = 1.35;
      const addPts = isMega ? 500 : 100;
      this.score += addPts;
      this.audio?.shard(isMega, this.shardComboCount);
      const burstCol = isMega ? '#fff275' : theme.accent;
      this.pickupBurstAnims.push({ x: col.x, y: col.y, startX: col.x, startY: col.y, kind: isMega ? 'mega_shard' : 'shard', color: burstCol, t: 0, dur: isMega ? 0.42 : 0.28 });
      this.addFloatingText(col.x, col.y - 18, `+${addPts}`, burstCol, isMega ? 1.25 : 0.95);
      if (isMega) {
        this.addShockwave(col.x, col.y, 140, '#fff275', 420);
        this.showToast(t('toast.megaShard'));
      }
    }
  };

  for (const col of this.collectibles) {
    if (col.collected) continue;
    if (col.deliveringToPlayer) {
      const near = this.nearestLivingPlayer(col.x, col.y);
      const dx = near.x - col.x;
      const dy = near.y - col.y;
      const d = Math.hypot(dx, dy);
      if (d < 26) collectItemShared(col);
      else {
        const step = Math.min(d, 720 * dt);
        col.x += (dx / d) * step;
        col.y += (dy / d) * step;
      }
      continue;
    }
    const rad = col.kind === 'mega_shard' ? 38 : 32;
    if (living.some((p) => Math.hypot(p.x - col.x, p.y - col.y) < rad)) {
      collectItemShared(col);
    }
  }

  for (const cp of this.checkpoints) {
    const hitter = living.find((p) => Math.hypot(p.x - cp.x, p.y - (cp.y - 32)) < 48);
    if (hitter && (!cp.active || (this.worldMode && this.players.some((pl) => pl.hp < pl.maxHp)))) {
      cp.active = true;
      this.activatedCheckpointIds.add(cp.id);
      for (const pl of this.players) {
        pl.hp = pl.maxHp;
        pl.safeRespawnPoint = { x: cp.x, y: cp.y - 25, gravDir: 1 };
      }
      this.lastCheckpointAnchor = { x: cp.x, y: cp.y - 25 };
      this.lastCheckpointSaved = { id: cp.id, x: cp.x, y: cp.y - 25 };
      this.audio?.checkpoint();
      this.addShockwave(cp.x, cp.y - 36, 105, '#38f9d7', 360);
      this.addFloatingText(cp.x, cp.y - 54, this.level.precision ? t('fx.saved') : t('fx.heal'), '#38f9d7', 1.12);
    }
  }

  for (const ap of this.abilityPickups) {
    if (ap.collected) continue;
    if (living.some((p) => touchesPickup(p, ap))) {
      ap.collected = true;
      ap.takenAt = this.worldTime;
      this.collectedEntityIds.add(ap.id);
      this.level.abilities[ap.abilityKey] = true;
      if (ap.abilityKey === 'doubleJump') {
        for (const pl of this.players) pl.airJumpsLeft = Math.max(pl.airJumpsLeft, 1);
      }
      this.pendingAbilityUnlock = ap.abilityKey;
      this.unlockBannerKey = ap.abilityKey;
      this.unlockBannerTimer = 5;
      const meta = ABILITY_LABELS[ap.abilityKey];
      this.score += 500;
      this.audio?.powerUp();
      this.addShockwave(ap.x, ap.y, 150, meta.color, 420);
    }
  }

  // Story triggers (any living player)
  leadPlayer.readableStoryId = null;
  const p0Input = inputs[0] ?? EMPTY_INPUT;
  const upPressed = p0Input.up && !leadPlayer.readUpHeld;
  leadPlayer.readUpHeld = p0Input.up;
  for (const st of this.storyTriggers) {
    if (!st.cutsceneId) continue;
    if (st.optional) {
      if (this.outcome === 'none' && leadPlayer.grounded && Math.abs(leadPlayer.x - (st.x + 56)) <= 60 && Math.abs(leadPlayer.y - st.y) <= 70) {
        leadPlayer.readableStoryId = st.id;
        if (upPressed) {
          st.triggered = true;
          this.playedCutsceneIds.add(st.cutsceneId);
          this.pendingCutsceneTrigger = st.cutsceneId;
        }
      }
      continue;
    }
    if (st.triggered || (st.after && !this.waitedFor(st, leadPlayer.x))) continue;
    if (living.some((p) => (st.aside ? Math.abs(p.x - st.x) < 40 && Math.abs(p.y - st.y) < TILE_SIZE * 9 : Math.hypot(p.x - st.x, p.y - st.y) < 46))) {
      st.triggered = true;
      if (!this.playedCutsceneIds.has(st.cutsceneId)) {
        this.playedCutsceneIds.add(st.cutsceneId);
        this.pendingCutsceneTrigger = st.cutsceneId;
      }
    }
  }

  // Edge crossing transition triggered by lead / first crossing player
  if (this.entryEdgeSuppress) {
    if (living.every((p) =>
      (this.entryEdgeSuppress !== 'left' || p.x > 16) &&
      (this.entryEdgeSuppress !== 'right' || p.x < this.level.cols * TILE_SIZE - 16) &&
      (this.entryEdgeSuppress !== 'top' || p.y > 16) &&
      (this.entryEdgeSuppress !== 'bottom' || p.y < this.level.rows * TILE_SIZE - 16)
    )) {
      this.entryEdgeSuppress = null;
    }
  }

  if (this.outcome === 'none' && !this.pendingTransition && this.doorTransitionCd <= 0 && this.edgeNeighbors.length > 0) {
    const worldW = this.level.cols * TILE_SIZE;
    const worldH = this.level.rows * TILE_SIZE;
    const camGlobalX = this.worldCol * TILE_SIZE + this.camera.x;
    const camGlobalY = this.worldRow * TILE_SIZE + this.camera.y;
    for (let pi = 0; pi < this.players.length; pi++) {
      const p = this.players[pi];
      if (p.bubbleRespawn) continue;
      const inp = inputs[pi] ?? EMPTY_INPUT;
      const gX = this.worldCol * TILE_SIZE + p.x;
      const gY = this.worldRow * TILE_SIZE + p.y;
      const rowCell = clamp(Math.floor(p.y / TILE_SIZE), 0, this.level.rows - 1);
      const colCell = clamp(Math.floor(p.x / TILE_SIZE), 0, this.level.cols - 1);
      let exitEdge: EdgeDirection | null = null;
      let target: EdgeNeighborRoom | null = null;
      if (this.entryEdgeSuppress !== 'right' && p.x >= worldW + 2 && (inp.right || p.vx > 8 || p.dashTimer > 0) && !this.isTileSolid(this.level.cols - 1, rowCell, false)) {
        target = findSeamlessTargetAtEdge(this.edgeNeighbors, 'right', (this.worldCol + this.level.cols) * TILE_SIZE, gY);
        if (target) exitEdge = 'right';
      } else if (this.entryEdgeSuppress !== 'left' && p.x <= -2 && (inp.left || p.vx < -8 || p.dashTimer > 0) && !this.isTileSolid(0, rowCell, false)) {
        target = findSeamlessTargetAtEdge(this.edgeNeighbors, 'left', this.worldCol * TILE_SIZE, gY);
        if (target) exitEdge = 'left';
      } else if (this.entryEdgeSuppress !== 'bottom' && p.y >= worldH + 2 && (p.vy > 8 || inp.down) && !this.isTileSolid(colCell, this.level.rows - 1, false)) {
        target = findSeamlessTargetAtEdge(this.edgeNeighbors, 'bottom', gX, (this.worldRow + this.level.rows) * TILE_SIZE);
        if (target) exitEdge = 'bottom';
      } else if (this.entryEdgeSuppress !== 'top' && p.y <= -2 && (p.vy < -8 || inp.up) && !this.isTileSolid(colCell, 0, false)) {
        target = findSeamlessTargetAtEdge(this.edgeNeighbors, 'top', gX, this.worldRow * TILE_SIZE);
        if (target) exitEdge = 'top';
      }
      if (exitEdge && target) {
        if (this.mpMode === 'race') {
          p.raceRoomWins++;
          this.raceLastWinner = p.playerIndex;
        }
        this.pendingTransition = {
          fromRoomId: this.level.id,
          exitEdge,
          targetRoomId: target.roomId,
          globalX: gX,
          globalY: gY,
          enterVx: p.vx,
          enterVy: p.vy,
          enterGravDir: p.gravDir,
          enterFacing: p.facing,
          cameraGlobalX: camGlobalX,
          cameraGlobalY: camGlobalY,
          zoneBlendFrom: this.level.zone !== target.zone ? this.level.zone : undefined,
        };
        break;
      }
    }
  }

  // Exit Portal check (Co-Op: first living player clears room & pulls others; Race: crowns winner!)
  if (this.hasExit && this.outcome === 'none' && !this.victoryAscension) {
    const winner = living.find((p) => Math.hypot(p.x - this.exitPoint.x, p.y - (this.exitPoint.y - 52)) < 46);
    if (winner) {
      if (this.mpMode === 'race') {
        winner.raceFinishTime = this.elapsedTime;
        winner.raceRoomWins++;
        this.raceLastWinner = winner.playerIndex;
      }
      for (const pl of this.players) {
        pl.prevX = pl.x;
        pl.prevY = pl.y;
      }
      this.victoryAscension = { timer: 0, dur: 0.78, startX: winner.x, startY: winner.y };
      this.score += 1000;
      this.audio?.setThrusterHum(false);
      this.audio?.victory();
      this.addShockwave(this.exitPoint.x, this.exitPoint.y - 52, 220, theme.accent, 520);
      this.spawnParticles(this.exitPoint.x, this.exitPoint.y - 52, 46, theme.accent, 280, 0.9, 4.5, 20, 'spark');
      const winText =
        this.mpMode === 'race'
          ? `P${winner.playerIndex + 1} FINISH!`
          : this.level.precision
          ? t('fx.exit')
          : t('fx.exitScore');
      this.addFloatingText(this.exitPoint.x, this.exitPoint.y - 84, winText, winner.colorHex || theme.accent, 1.3);
    }
  }

  this.updateVisualFX(dt);

  // Continuous regions + Race room-win award + catch-up pull for separated players
  if (this.continuousRegions.length > 0 && living.length > 0) {
    // 1. In Race mode, score each newly reached region independently per player so
    //    crossing first always awards +1 even while teammates straddle the doorway.
    if (this.mpMode === 'race') {
      for (const p of living) {
        const pr = this.getRegionAtPixel(p.x, p.y);
        if (pr && !this.raceAwardedRegions.has(pr.id)) {
          this.raceAwardedRegions.add(pr.id);
          p.raceRoomWins++;
          this.raceLastWinner = p.playerIndex;
          this.raceRoomNumber++;
          this.addFloatingText(p.x, p.y - 42, `P${p.playerIndex + 1} +1`, p.colorHex, 1.15);
        }
      }
    }

    // 2. Consensus region tracking — never ping-pong currentRegionId between two rooms
    //    when teammates stand on opposite sides of a doorway.
    //    Switch only when:
    //    (a) no living player remains in currentRegionId, OR
    //    (b) a strict majority (> 50%) of living players are inside the same other room, OR
    //    (c) a player pushes far (> 480px) into an unvisited room ahead of everyone in currentRegionId.
    type RegEntry = {
      reg: GameSimulation['continuousRegions'][number];
      lead: (typeof living)[number];
      count: number;
    };
    const currentPlayers: typeof living = [];
    const otherRegs = new Map<string, RegEntry>();
    for (const p of living) {
      const pr = this.getRegionAtPixel(p.x, p.y);
      if (!pr) continue;
      if (pr.id === this.currentRegionId) {
        currentPlayers.push(p);
      } else {
        const existing = otherRegs.get(pr.id);
        if (existing) existing.count++;
        else otherRegs.set(pr.id, { reg: pr, lead: p, count: 1 });
      }
    }

    let nextEntry: RegEntry | null = null;
    if (currentPlayers.length === 0 && otherRegs.size > 0) {
      for (const entry of otherRegs.values()) {
        if (!nextEntry || entry.count > nextEntry.count) nextEntry = entry;
      }
    } else if (otherRegs.size > 0) {
      for (const entry of otherRegs.values()) {
        if (entry.count > living.length * 0.5) {
          nextEntry = entry;
          break;
        }
        const farFromCurrent = currentPlayers.every(
          (cp) => Math.hypot(entry.lead.x - cp.x, entry.lead.y - cp.y) > 480
        );
        if (farFromCurrent && !this.visitedRegionIds.has(entry.reg.id)) {
          nextEntry = entry;
          break;
        }
      }
    }

    if (nextEntry && nextEntry.reg.id !== this.currentRegionId) {
      const reg = nextEntry.reg;
      const regLead = nextEntry.lead;
      const wasVisited = this.visitedRegionIds.has(reg.id);
      const prevZone = this.level.zone;
      if (this.level.precision && !wasVisited) {
        for (const pl of this.players) {
          pl.precisionAnchorPending = true;
          pl.switchContact = true;
        }
        this.setSwitchStateQuiet(true);
      }
      this.currentRegionId = reg.id;
      this.visitedRegionIds.add(reg.id);
      this.level.name = reg.name;
      this.level.hint = reg.hint;
      this.level.zone = reg.zone;
      this.pendingRoomChange = reg.id;
      if (!wasVisited) {
        this.sectorBanner = {
          title: reg.name,
          subtitle: sectorLabel(reg.name, reg.zone) || ZONES[reg.zone].name,
          color: ZONES[reg.zone].accent,
          timer: 2.6,
          maxTimer: 2.6,
        };
      }
      if (reg.zone !== prevZone) {
        this.zoneBlendFrom = prevZone;
        this.zoneBlendTimer = 0.55;
        this.audio?.setZone(reg.zone);
        this.startZoneShutter(prevZone, reg.zone);
      }
      // Pull straggling teammates to the new room if separated across room seam
      for (let pi = 0; pi < this.players.length; pi++) {
        const pl = this.players[pi];
        if (pl === regLead || pl.bubbleRespawn) continue;
        if (Math.hypot(pl.x - regLead.x, pl.y - regLead.y) > 480) {
          pl.bubbleRespawn = {
            timer: 0.75,
            grace: 0.15,
            targetX: regLead.x,
            targetY: regLead.y,
            restoreFullHp: false,
            catchup: true,
          };
          pl.vx = 0;
          pl.vy = 0;
        }
      }
    }
  }

  // Distance catch-up pull in wide single-room / co-op so no player gets stranded offscreen
  if (living.length > 1) {
    const anchor = living[0];
    for (let i = 1; i < living.length; i++) {
      const other = living[i];
      if (Math.hypot(other.x - anchor.x, other.y - anchor.y) > 1050) {
        other.bubbleRespawn = {
          timer: 0.85,
          grace: 0.15,
          targetX: anchor.x,
          targetY: anchor.y,
          restoreFullHp: false,
          catchup: true,
        };
        other.vx = 0;
        other.vy = 0;
      }
    }
  }

  // 7. Framing Multiplayer Camera (dynamic zoom within [0.70, 1.0] & midpoint clamped to room/world)
  const camGroup = living.length > 0 ? living : this.players;
  let minPx = Infinity;
  let maxPx = -Infinity;
  let minPy = Infinity;
  let maxPy = -Infinity;
  for (const p of camGroup) {
    minPx = Math.min(minPx, p.x);
    maxPx = Math.max(maxPx, p.x);
    minPy = Math.min(minPy, p.y);
    maxPy = Math.max(maxPy, p.y);
  }
  const midX = (minPx + maxPx) * 0.5;
  const midY = (minPy + maxPy) * 0.5;
  const spanX = maxPx - minPx;
  const spanY = maxPy - minPy;
  const zoomNeeded = Math.min(
    this.camera.w / Math.max(this.camera.w, spanX + 340),
    this.camera.h / Math.max(this.camera.h, spanY + 260)
  );
  const targetZoom = clamp(zoomNeeded, 0.70, 1.0);
  this.cameraZoom += (targetZoom - this.cameraZoom) * Math.min(1, dt * 4.5);

  const viewW = this.camera.w / Math.max(0.5, this.cameraZoom);
  const viewH = this.camera.h / Math.max(0.5, this.cameraZoom);
  const worldW = this.level.cols * TILE_SIZE;
  const worldH = this.level.rows * TILE_SIZE;

  if (this.cameraFocusX === 0 && this.cameraFocusY === 0) {
    this.cameraFocusX = midX;
    this.cameraFocusY = midY;
  } else {
    this.cameraFocusX += (midX - this.cameraFocusX) * Math.min(1, dt * 6.5);
    this.cameraFocusY += (midY - this.cameraFocusY) * Math.min(1, dt * 6.5);
  }

  let minCamX = 0;
  let maxCamX = Math.max(0, worldW - viewW);
  let minCamY = 0;
  let maxCamY = Math.max(0, worldH - viewH);
  if (this.continuousRegions.length > 0) {
    const activeReg =
      this.continuousRegions.find((r) => r.id === this.currentRegionId) ??
      this.getRegionAtPixel(midX, midY);
    if (activeReg) {
      // Treat connected same-zone rooms occupied by teammates as one continuous playfield
      // (mirroring single-player hasOpenNeighbor + smoothCamBounds) so crossing or straddling
      // a doorway glides smoothly with zero clamp snap or zigzag vibration.
      const focusRegs = new Map<string, typeof activeReg>();
      focusRegs.set(activeReg.id, activeReg);
      for (const p of camGroup) {
        const pr = this.getRegionAtPixel(p.x, p.y);
        if (pr && (!this.level.precision || pr.zone === activeReg.zone)) {
          focusRegs.set(pr.id, pr);
        }
      }

      let rLeft = Infinity;
      let rRight = -Infinity;
      let rTop = Infinity;
      let rBot = -Infinity;
      for (const reg of focusRegs.values()) {
        rLeft = Math.min(rLeft, reg.localCol0 * TILE_SIZE);
        rRight = Math.max(rRight, (reg.localCol0 + reg.cols) * TILE_SIZE);
        rTop = Math.min(rTop, reg.localRow0 * TILE_SIZE);
        rBot = Math.max(rBot, (reg.localRow0 + reg.rows) * TILE_SIZE);
      }

      const hasOpenNeighbor = (side: 'left' | 'right' | 'top' | 'bottom') => {
        for (const baseReg of focusRegs.values()) {
          const bLeft = baseReg.localCol0 * TILE_SIZE;
          const bRight = (baseReg.localCol0 + baseReg.cols) * TILE_SIZE;
          const bTop = baseReg.localRow0 * TILE_SIZE;
          const bBot = (baseReg.localRow0 + baseReg.rows) * TILE_SIZE;
          const hit = this.continuousRegions.some((other) => {
            if (focusRegs.has(other.id) || (this.level.precision && other.zone !== activeReg.zone)) {
              return false;
            }
            const oLeft = other.localCol0 * TILE_SIZE;
            const oRight = (other.localCol0 + other.cols) * TILE_SIZE;
            const oTop = other.localRow0 * TILE_SIZE;
            const oBot = (other.localRow0 + other.rows) * TILE_SIZE;
            if (side === 'right') return oLeft === bRight && oTop < bBot && oBot > bTop;
            if (side === 'left') return oRight === bLeft && oTop < bBot && oBot > bTop;
            if (side === 'bottom') return oTop === bBot && oLeft < bRight && oRight > bLeft;
            return oBot === bTop && oLeft < bRight && oRight > bLeft;
          });
          if (hit) return true;
        }
        return false;
      };

      const goalMinX = hasOpenNeighbor('left') ? 0 : rLeft;
      const goalMaxX = hasOpenNeighbor('right')
        ? Math.max(goalMinX, worldW - viewW)
        : Math.max(goalMinX, rRight - viewW);
      const goalMinY = hasOpenNeighbor('top') ? 0 : rTop;
      const goalMaxY = hasOpenNeighbor('bottom')
        ? Math.max(goalMinY, worldH - viewH)
        : Math.max(goalMinY, rBot - viewH);

      if (!this.smoothCamBounds) {
        this.smoothCamBounds = { minX: goalMinX, maxX: goalMaxX, minY: goalMinY, maxY: goalMaxY };
      } else {
        const xLerp = Math.min(1, dt * 5.0);
        const yLerp = Math.min(1, dt * 3.0);
        this.smoothCamBounds.minX += (goalMinX - this.smoothCamBounds.minX) * xLerp;
        this.smoothCamBounds.maxX += (goalMaxX - this.smoothCamBounds.maxX) * xLerp;
        this.smoothCamBounds.minY += (goalMinY - this.smoothCamBounds.minY) * yLerp;
        this.smoothCamBounds.maxY += (goalMaxY - this.smoothCamBounds.maxY) * yLerp;
      }
      minCamX = this.smoothCamBounds.minX;
      maxCamX = Math.max(minCamX, this.smoothCamBounds.maxX);
      minCamY = this.smoothCamBounds.minY;
      maxCamY = Math.max(minCamY, this.smoothCamBounds.maxY);
    }
  }

  const targetX = clamp(this.cameraFocusX - viewW * 0.5, minCamX, maxCamX);
  const targetY = clamp(this.cameraFocusY - viewH * 0.52, minCamY, maxCamY);
  this.camera.x += (targetX - this.camera.x) * Math.min(1, dt * 6.0);
  this.camera.y += (targetY - this.camera.y) * Math.min(1, dt * 6.0);
}
