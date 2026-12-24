// Main world pass (pass 3): dynamic world, particles and effects drawn over the cached tiles.
// Methods of GravityRenderer, attached to its prototype in ../renderer.ts.

import { drawBehindWalls, drawCraft, drawTrapeze } from './boat';
import { drawBoards, drawChalk, drawTeeth } from './faceTiles';
import { GameSimulation, MAX_PARTICLES } from '../simulation';
import { drawTeslaCurrent, drawTeslaReform, teslaReformProgress, updateTeslaForm } from './teslaForm';
import { conveyorSpeed } from '../conveyors';
import { FREEZE_RADIUS, Rotation, TILE_SIZE, TileType, ZoneTheme } from '../types';
import { dreamEdgeMask } from './dreamEdges';
import { PORTAL_COOLDOWN } from '../simulation/worldMechanics';
import { DYING_STAR_DARK } from '../simulation/orbit';
import { portalGroupKey } from '../portals';
import type { GravityRenderer } from '../renderer';
import { clamp } from './helpers';
import { drawFxEventsWorld } from './precisionOverlays';
import * as neonRopes from './grapple';
import * as posterRopes from './affiche/things';
import { drawBackDoor } from './theatre/backDoor';
import { drawNetTile } from './theatre/props';
import * as stageRopes from './theatre/rigging';
import { handOfSim } from './theatre/stage';
import { drawCreatures, neonTells, reachOf } from './creatures';
import { drawChips, drawWords } from './affiche/frame';
import { drawCold, drawWarpKey } from './affiche/tiles';
import { keyPowers, platePowers, powersOf, threadPowers, trackPowers, worldAnswers } from './powers';
import { isSwingAnchor } from '../simulation/grapple';
import { tileReach } from '../reach';
import { windStreamCells } from './precisionFx';
import { drawContour } from './outline';
import { SCENERY_ZONES } from './scenery';
import { drawPlayerAura, drawWorldAmbientLightning } from './atmosphere';
import { drawFreezeField, drawThawBadge } from './freezeField';
import { drawSpark, guestOf } from './company';
import { markOf, tintOf } from './players';

export function drawWorldPass3(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  sim: GameSimulation,
  theme: ZoneTheme,
  camX: number,
  viewW: number,
  camY = 0,
  viewH = sim.level.rows * TILE_SIZE
): void {
  // The printed looks draw rings, beams and waves in their own hand (powers.ts); the blocks marked !own are neon's.
  const own = powersOf(this.look);
  const ropes = this.look === 'affiche' ? posterRopes : this.look === 'theatre' ? stageRopes : neonRopes;
  const { cols, rows } = sim.level;
  const minC = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
  const maxC = Math.min(cols - 1, Math.ceil((camX + viewW) / TILE_SIZE) + 1);
  const minR = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
  const maxR = Math.min(rows - 1, Math.ceil((camY + viewH) / TILE_SIZE) + 1);
  // Cryo Freeze [E] only reaches a circle around each casting player: ask per cell.
  const freezeOn = sim.anyFreezeActive();
  const coldLeft = (col: number, row: number): number => (freezeOn ? sim.cellFreezeLeft(col, row) : 0);

  if (this.look === 'neon') {
    const face = { x: camX, y: camY, w: viewW, h: viewH };
    drawBoards('neon', c, sim, face);
    drawTeeth(sim, face, (x, y, rot) => this.drawSpikeTile(c, x, y, rot, theme, sim.worldTime));
    drawChalk('neon', c, sim, face);
  }

  // 1. ANTIGRAV Zero-G fields
  if (this.look === 'neon') for (let r = Math.max(0, minR); r <= Math.min(rows - 1, maxR); r++) {
    for (let col = Math.max(0, minC); col <= Math.min(cols - 1, maxC); col++) {
      if (sim.tiles[r][col] !== TileType.ANTIGRAV) continue;
      const x = col * TILE_SIZE;
      const y = r * TILE_SIZE;
      const pulse = 0.5 + 0.5 * Math.sin(sim.worldTime * 2.4 + (col + r) * 0.35);
      c.fillStyle = `rgba(138, 255, 200, ${(0.13 + pulse * 0.05).toFixed(3)})`;
      c.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      c.strokeStyle = 'rgba(138, 255, 200, 0.2)';
      c.lineWidth = 1;
      const driftY = (sim.worldTime * 18) % TILE_SIZE;
      c.beginPath();
      c.moveTo(x, y + driftY);
      c.lineTo(x + TILE_SIZE, y + driftY);
      c.stroke();
      // Two rising bubbles per cell, each with its own stable seed and speed.
      for (let b = 0; b < 2; b++) {
        const seed = (col * 73 + r * 151 + b * 37) % 97;
        const by = y + TILE_SIZE - (((sim.worldTime * (10 + (seed % 7)) + seed * 3) % TILE_SIZE) + 0);
        const bx = x + 10 + ((seed * 7) % 44) + Math.sin(sim.worldTime * 1.7 + seed) * 4;
        c.strokeStyle = 'rgba(200, 255, 230, 0.45)';
        c.beginPath();
        c.arc(bx, by, 2 + (seed % 3), 0, Math.PI * 2);
        c.stroke();
      }

      const topT = sim.tiles[r - 1]?.[col];
      const botT = sim.tiles[r + 1]?.[col];
      const leftT = sim.tiles[r]?.[col - 1];
      const rightT = sim.tiles[r]?.[col + 1];
      c.save();
      c.shadowColor = '#8affc8';
      c.shadowBlur = 10;
      c.fillStyle = `rgba(138, 255, 200, ${(0.6 + pulse * 0.3).toFixed(3)})`;
      if (topT !== TileType.ANTIGRAV && topT !== TileType.SOLID) c.fillRect(x, y, TILE_SIZE, 3);
      if (botT !== TileType.ANTIGRAV && botT !== TileType.SOLID) c.fillRect(x, y + TILE_SIZE - 3, TILE_SIZE, 3);
      if (leftT !== TileType.ANTIGRAV && leftT !== TileType.SOLID) c.fillRect(x, y, 3, TILE_SIZE);
      if (rightT !== TileType.ANTIGRAV && rightT !== TileType.SOLID) c.fillRect(x + TILE_SIZE - 3, y, 3, TILE_SIZE);
      c.restore();
    }
  }

  // 2. Wiring conduits & Conductive Electric Tubes (viewport-culled & directional port-aware!)
  // How much of a portal's recharge is left: only the loop Nova went through recharges, the others stay bright.
  const portalRecharge = (col: number, r: number): number => {
    let left = 0;
    for (const pl of sim.players) {
      if (pl.portalCd <= 0 || !pl.portalBusy) continue;
      const node = sim.portalNetwork().at(col, r);
      if (node) left = Math.max(left, Math.min(pl.portalCd, (pl.portalBusy[portalGroupKey(node)] ?? 0) - sim.worldTime));
    }
    return left / PORTAL_COOLDOWN;
  };
  const maxSlow = sim.players.reduce((m, pl) => Math.max(m, pl.slowTimer), 0);
  const anyTeslaSurf = sim.players.some((pl) => pl.teslaSurf !== null);
  const hlSwitch = sim.players.find((pl) => pl.nearSwitchIdx !== null)?.nearSwitchIdx ?? null;
  const hlTube = hlSwitch === null ? (sim.players.find((pl) => pl.nearTubeIdx !== null)?.nearTubeIdx ?? null) : null;
  this.drawWiringLayer(
    c,
    sim.tiles,
    sim.wires,
    sim.rotations,
    cols,
    rows,
    sim.powered,
    sim.activeSwitches,
    sim.capacitorCharges,
    sim.worldTime,
    theme,
    hlSwitch,
    hlTube,
    minC,
    maxC,
    minR,
    maxR,
    sim.leverAnimMap,
    sim.tubeRotateAnimMap
  );
  const vx0 = camX - 260;
  const vx1 = camX + viewW + 260;
  const vy0 = camY - 260;
  const vy1 = camY + viewH + 260;

  // 3. Dynamic Tiles (Bounce, Conveyors, Crack, Fall, Spike, Plasma, Water, Laser, E-Gate, Bridge, Key Door)
  for (let r = minR; r <= maxR; r++) {
    for (let col = minC; col <= maxC; col++) {
      const t = sim.tiles[r][col];
      const rot = ((sim.rotations[r]?.[col] ?? 0) & 3) as Rotation;
      const x = col * TILE_SIZE;
      const y = r * TILE_SIZE;
      const idx = r * cols + col;

      if (t === TileType.ONEWAY) {
        this.drawOneWayTile(c, x, y, rot, theme, sim.worldTime);
      } else if (t === TileType.THIN_SOLID) {
        this.drawThinSolidTile(c, x, y, col, r, sim.tiles, sim.rotations, rot, theme);
      } else if (t === TileType.BRIDGE_DECK) {
        this.drawBridgeDeckTile(
          c,
          x,
          y,
          col,
          r,
          rot,
          sim.tiles,
          theme,
          sim.bridgeSagMap.get(idx) ?? 0,
          sim.worldTime
        );
      } else if (t === TileType.BOUNCE) {
        const row = sim.tiles[r];
        let c0 = col;
        let c1 = col;
        if (this.look === 'theatre' && !rot) {
          while (row[c0 - 1] === TileType.BOUNCE) c0--;
          while (row[c1 + 1] === TileType.BOUNCE) c1++;
        }
        if (c1 - c0 < 7) {
          this.drawBouncePadTile(c, x, y, rot, sim.worldTime, sim.bounceAnimMap.get(idx) ?? 0);
        } else drawNetTile(c, x, y, x + (c0 - col) * TILE_SIZE, x + (c1 + 1 - col) * TILE_SIZE, sim.worldTime, (q) => {
          let d = 0;
          for (const [k, v] of sim.bounceAnimMap) {
            const at = k - r * sim.level.cols;
            if (at < c0 || at > c1) continue;
            const far = Math.abs(q - (x + (at - col + 0.5) * TILE_SIZE)) / 150;
            if (far < 1) d += Math.cos((v / 0.36 - 1) * 9) * (v / 0.36) * 15 * (1 - far) * (1 - far);
          }
          return d;
        });
      } else if (t === TileType.CONVEY_L || t === TileType.CONVEY_R) {
        this.drawConveyorTile(c, x, y, col, r, sim.tiles, t === TileType.CONVEY_R ? 1 : -1, sim.worldTime, conveyorSpeed(sim.rotations[r]?.[col]));
      } else if (t === TileType.CRACK) {
        this.drawCrackedWallTile(c, x, y, col, r, sim.tiles, theme, sim.worldTime);
      } else if (t === TileType.PORTAL_A || t === TileType.PORTAL_B) {
        this.drawPortalTile(
          c,
          x,
          y,
          t,
          sim.rotations[r]?.[col],
          sim.worldTime,
          sim.portalFlashMap.get(idx) ?? 0,
          portalRecharge(col, r)
        );
      } else if (t === TileType.SWITCH_TRIG) {
        this.drawSwitchTriggerTile(c, x, y, sim.switchBlockOn, sim.worldTime, sim.switchFlashTimer);
      } else if (t === TileType.SWITCH_A || t === TileType.SWITCH_B) {
        const isA = t === TileType.SWITCH_A;
        const solid = isA ? sim.switchBlockOn : !sim.switchBlockOn;
        this.drawSwitchBlockTile(c, x, y, isA, solid, sim.switchGhostSet.has(idx), sim.worldTime, sim.switchFlashTimer, sim.switchMorphProg);
      } else if (t === TileType.FALL) {
        const cr = sim.crumbles.find((b) => b.col === col && b.row === r);
        const respProg = sim.crumbleRespawnMap.get(idx);
        if (cr && cr.state === 'fallen') {
          this.drawFallTile(c, x, y, 0.22, false, true, sim.worldTime, col);
          if (cr.offsetY <= 180) {
            const alpha = Math.max(0, 1 - cr.offsetY / 180);
            this.drawFallTile(c, x, y + cr.offsetY, alpha, false, false, sim.worldTime, col);
          }
        } else if (respProg !== undefined && respProg < 1) {
          const ease = 1 - Math.pow(1 - respProg, 3);
          const sc = 0.52 + 0.48 * ease;
          c.save();
          c.translate(x + TILE_SIZE * 0.5, y + 10);
          c.scale(sc, sc);
          c.translate(-(x + TILE_SIZE * 0.5), -(y + 10));
          this.drawFallTile(c, x, y, 0.35 + 0.65 * ease, false, false, sim.worldTime, col);
          c.strokeStyle = '#ffd166';
          c.globalAlpha = 1 - ease;
          c.lineWidth = 2;
          c.strokeRect(x + 2, y, TILE_SIZE - 4, 18);
          c.restore();
        } else {
          const isShaking = cr?.state === 'shaking';
          const shakeX = isShaking ? (Math.random() - 0.5) * 4 : 0;
          this.drawFallTile(c, x + shakeX, y + (cr ? cr.offsetY : 0), 1, Boolean(isShaking), false, sim.worldTime, col);
        }
      } else if (t === TileType.SPIKE) {
        this.drawSpikeTile(c, x, y, rot, theme, sim.worldTime);
      } else if (t === TileType.PLASMA) {
        this.drawLiquidTile(c, x, y, sim.tiles, col, r, true, false, sim.worldTime, 0, 0);
      } else if (t === TileType.WATER) {
        {
          const left = coldLeft(col, r);
          this.drawLiquidTile(c, x, y, sim.tiles, col, r, false, left > 0, sim.worldTime, sim.waterFreezeWave, left);
        }
      } else if (t === TileType.LASER_GATE) {
        const laserInt = sim.laserAnimMap.get(idx) ?? (sim.laserActive ? 1 : 0);
        this.drawLaserGateTile(c, x, y, col, r, sim.tiles, rot, sim.laserActive, theme, sim.worldTime, laserInt, coldLeft(col, r) > 0);
      } else if (t === TileType.E_GATE) {
        this.drawEGateTile(c, x, y, col, r, sim.tiles, rot, sim.gateOpenMap.get(idx) ?? 0, Boolean(sim.powered[idx]), theme, sim.worldTime);
      } else if (t === TileType.BRIDGE) {
        this.drawBridgeBeamTile(c, x, y, col, r, sim.tiles, sim.bridgeChargeMap.get(idx) ?? 0, theme, sim.worldTime);
      } else if (t === TileType.KEY_DOOR) {
        const doorOpenProg = sim.keyDoorAnimMap.get(idx) ?? (sim.unlockedKeyDoors.has(idx) ? 1 : 0);
        if (doorOpenProg < 0.98) {
          this.drawKeyDoorTile(
            c,
            x,
            y,
            col,
            r,
            sim.tiles,
            rot,
            doorOpenProg > 0 ? undefined : sim.unlockedKeyDoors,
            sim.worldTime,
            doorOpenProg
          );
        }
      } else if (t === TileType.DREAM) {
        const cx = x + TILE_SIZE * 0.5;
        const cy = y + TILE_SIZE * 0.5;
        const dreamPl =
          sim.players.find((pl) => !pl.bubbleRespawn && pl.inDreamBlock) ??
          sim.nearestLivingPlayer(cx, cy);
        // Nova bends the field: fully while she flies through it, a little when she is beside it.
        const well = { x: dreamPl.x, y: dreamPl.y, strength: dreamPl.inDreamBlock ? 1 : 0.35 };
        this.drawDreamBlockTile(c, x, y, sim.worldTime, dreamEdgeMask(sim.tiles, col, r), well);
      } else if (t === TileType.WIND) {
        this.drawWindTurbineTile(c, x, y, rot, sim.worldTime, coldLeft(col, r) > 0, windStreamCells(sim, col, r));
      } else if (t === TileType.BEAT_A || t === TileType.BEAT_B) {
        const isA = t === TileType.BEAT_A;
        const solid = isA ? sim.beatPhaseOn : !sim.beatPhaseOn;
        this.drawBeatBlockTile(
          c,
          x,
          y,
          isA,
          solid,
          sim.beatGhostSet.has(idx),
          sim.worldTime,
          sim.beatTimer,
          sim.beatPeriod
        );
      } else if (t === TileType.BUMPER) {
        this.drawTurboBumperTile(c, x, y, rot, sim.worldTime, sim.bumperAnimMap.get(idx) ?? 0);
      } else if (t === TileType.GLASS) {
        const gb = sim.glassBlocks.find((g) => g.col === col && g.row === r);
        const state = gb ? gb.state : 'solid';
        const crackProg = gb && gb.state === 'cracking' ? clamp(1 - gb.timer / 0.14, 0, 1) : 0;
        this.drawCryoGlassTile(c, x, y, state, crackProg, coldLeft(col, r) > 0, sim.worldTime);
      } else if (t === TileType.ELECTRO_WALL) {
        this.drawElectroWallTile(c, x, y, col, r, sim.tiles, sim.worldTime);
      } else if (t === TileType.TESLA_NODE) {
        const energized = anyTeslaSurf || Boolean(sim.powered[idx]);
        this.drawTeslaNodeTile(c, x, y, sim.worldTime, energized);
      } else if (t === TileType.CRYO_PISTON) {
        const cp = sim.cryoPistons.find((p2) => p2.col === col && p2.row === r);
        this.drawCryoPistonTile(c, x, y, rot, cp ? cp.extProg : 0, tileReach(t, sim.rotations[r]?.[col]), sim.worldTime, false);
      } else if (t === TileType.KINETIC_MEM) {
        this.drawKineticMemTile(c, x, y, sim.worldTime, sim.kineticWave);
      } else if (t === TileType.STAR) {
        const held = sim.players.find((pl) => pl.orbit?.star === idx)?.orbit ?? null;
        const dark = (sim.starDark.get(idx) ?? 0) - sim.worldTime;
        this.drawStarTile(c, x, y, sim.worldTime, rot === 1, dark > 0 ? clamp(1 - dark / DYING_STAR_DARK, 0, 1) : 1, held);
      }
    }
  }

  // 3b. Extended Cryo-Dilating Piston crystal-ice shafts (rendered above air tiles so they never clip)
  for (const cp of sim.cryoPistons) {
    if (cp.extProg <= 0.02 || cp.maxCells <= 0) continue;
    const cpx = cp.col * TILE_SIZE;
    const cpy = cp.row * TILE_SIZE;
    const shaftReach = (cp.maxCells + 1) * TILE_SIZE;
    if (cpx < vx0 - shaftReach || cpx > vx1 + shaftReach || cpy < vy0 - shaftReach || cpy > vy1 + shaftReach) continue;
    this.drawCryoPistonShaft(c, cp.col, cp.row, cp.rot, cp.extProg, cp.maxCells, sim.worldTime);
  }

  // 4. Pressure Plates (viewport-culled, floor or ceiling-mounted when rotated 180°)
  for (const pl of sim.plates) {
    const px = pl.col * TILE_SIZE;
    const py = pl.rotation === 2 ? pl.row * TILE_SIZE : (pl.row + 1) * TILE_SIZE;
    if (px < vx0 || px > vx1 || py < vy0 || py > vy1) continue;
    const depAmt = sim.plateDepressMap.get(pl.id) ?? (pl.pressed || pl.latchedByCrate ? 1 : 0);
    this.drawPlateVisual(c, px, py, pl.rotation, depAmt, theme, sim.worldTime);
    if (own) continue;
    if (pl.echoTimer > 0 && (pl.soloHoldSec ?? 0) > 0 && !pl.latchedByCrate) {
      const ratio = Math.max(0, Math.min(1, pl.echoTimer / pl.soloHoldSec!));
      const warn = pl.echoTimer < 2.5;
      const pulse = 0.55 + 0.25 * Math.sin(sim.worldTime * (warn ? 14 : 5));
      const ec = warn ? '#facc15' : '#57d2ff';
      const cx = px + TILE_SIZE * 0.5;
      const dirY = pl.rotation === 2 ? 1 : -1;
      const cy = py + dirY * 30;
      c.save();
      c.globalAlpha = pulse * (0.45 + 0.55 * ratio);
      // Holographic Echo silhouette standing on the plate
      c.fillStyle = ec;
      c.beginPath();
      c.roundRect(cx - 10, cy - 10, 20, 26, 6);
      c.fill();
      c.beginPath();
      c.arc(cx, cy - 16, 8.5, 0, Math.PI * 2);
      c.fill();
      // Countdown ring
      const ringY = py + dirY * 68;
      c.globalAlpha = 0.92;
      c.strokeStyle = 'rgba(7, 13, 24, 0.72)';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(cx, ringY, 11, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = ec;
      c.lineWidth = 2.6;
      c.beginPath();
      c.arc(
        cx,
        ringY,
        11,
        -Math.PI * 0.5,
        -Math.PI * 0.5 + Math.PI * 2 * ratio
      );
      c.stroke();
      c.restore();
    } else if ((pl.soloHoldSec ?? 0) > 0 && !pl.pressed && !pl.latchedByCrate) {
      // Subtle dual-mode diamond glyph above idle co-op relay plates
      const cx = px + TILE_SIZE * 0.5;
      const dirY = pl.rotation === 2 ? 1 : -1;
      const gy = py + dirY * 22 + Math.sin(sim.worldTime * 3.2 + pl.col) * 2.5;
      c.save();
      c.globalAlpha = 0.55;
      c.strokeStyle = sim.players.length >= 2 ? '#8affc8' : '#57d2ff';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(cx, gy - 6);
      c.lineTo(cx + 6, gy);
      c.lineTo(cx, gy + 6);
      c.lineTo(cx - 6, gy);
      c.closePath();
      c.stroke();
      c.restore();
    }
  }

  // 4b. Synchronized multi-player plate arcs (connect paired `syncGroup` plates visually)
  const syncGroups = new Map<string, typeof sim.plates>();
  for (const pl of sim.plates) {
    if (!pl.syncGroup) continue;
    let list = syncGroups.get(pl.syncGroup);
    if (!list) {
      list = [];
      syncGroups.set(pl.syncGroup, list);
    }
    list.push(pl);
  }
  if (own) platePowers(own, c, sim);
  for (const [groupId, list] of syncGroups) {
    if (own || list.length < 2) continue;
    const latched = sim.coopSyncLatched.has(groupId);
    c.save();
    c.strokeStyle = latched ? '#8affc8' : '#ffd166';
    c.lineWidth = latched ? 3 : 2;
    c.globalAlpha = latched ? 0.85 : 0.45 + 0.25 * Math.sin(sim.worldTime * 6);
    if (!latched) c.setLineDash([8, 6]);
    for (let i = 0; i < list.length - 1; i++) {
      const a = list[i];
      const b = list[i + 1];
      const ax = (a.col + 0.5) * TILE_SIZE;
      const ay = (a.row + 0.72) * TILE_SIZE;
      const bx = (b.col + 0.5) * TILE_SIZE;
      const by = (b.row + 0.72) * TILE_SIZE;
      const mx = (ax + bx) * 0.5;
      const my = Math.min(ay, by) - 34;
      c.beginPath();
      c.moveTo(ax, ay);
      c.quadraticCurveTo(mx, my, bx, by);
      c.stroke();
    }
    c.setLineDash([]);
    for (const pl of list) {
      const px = (pl.col + 0.5) * TILE_SIZE;
      const py = pl.rotation === 2 ? pl.row * TILE_SIZE + 20 : (pl.row + 1) * TILE_SIZE - 26;
      c.globalAlpha = latched ? 0.95 : 0.75 + 0.2 * Math.sin(sim.worldTime * 6);
      c.beginPath();
      c.arc(px, py, 9, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.arc(px, py, 4, 0, Math.PI * 2);
      c.fillStyle = latched ? '#8affc8' : '#ffd166';
      c.fill();
    }
    c.restore();
  }

  // 4c. Physical Team Chain (when `chainedPlayers` is ON) or soft Co-op Energy Tether
  if (sim.players.length >= 2) {
    const living = sim.livingPlayers();
    if (sim.chainedPlayers) {
      const MAX_LEN = 260;
      // Brass on the stage, black offcuts on the posters. Never red there: a tie holds, it does not kill.
      const [slack, tight, taut, other, inside] =
        this.look === 'theatre' ? ['#c79a4b', '#e9c57c', '#fff3d2', '#f6dc9c', '#17151a']
        : this.look === 'affiche' ? ['#15100f', '#15100f', '#15100f', '#15100f', '#ffffff']
        : ['#8affc8', '#facc15', '#ff4d5a', '#dbeafe', 'rgba(11, 16, 36, 0.7)'];
      for (let i = 0; i < living.length - 1; i++) {
        const a = living[i];
        const b = living[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 6) continue;
        const tension = Math.max(0, Math.min(1, dist / MAX_LEN));
        const sag = Math.max(0, 1 - tension) * 34;
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5 + sag;
        const chainColor = tension > 0.92 ? taut : tension > 0.72 ? tight : slack;
        const linkCount = Math.max(5, Math.min(20, Math.round(dist / 16)));
        c.save();
        // Subtle glow backing line when taut
        if (tension > 0.72) {
          c.strokeStyle = chainColor;
          c.globalAlpha = 0.25 + (tension - 0.72) * 1.4;
          c.lineWidth = 7;
          c.beginPath();
          c.moveTo(a.x, a.y);
          c.quadraticCurveTo(mx, my, b.x, b.y);
          c.stroke();
        }
        // Individual interlocking oval chain links along the catenary curve
        c.globalAlpha = 0.96;
        for (let k = 0; k <= linkCount; k++) {
          const u = k / linkCount;
          const inv = 1 - u;
          const lx = inv * inv * a.x + 2 * inv * u * mx + u * u * b.x;
          const ly = inv * inv * a.y + 2 * inv * u * my + u * u * b.y;
          const tx = 2 * inv * (mx - a.x) + 2 * u * (b.x - mx);
          const ty = 2 * inv * (my - a.y) + 2 * u * (b.y - my);
          const ang = Math.atan2(ty, tx);
          c.save();
          c.translate(lx, ly);
          c.rotate(ang);
          c.strokeStyle = k % 2 === 0 ? chainColor : other;
          c.lineWidth = 2.4;
          c.fillStyle = inside;
          c.beginPath();
          c.ellipse(0, 0, 7.5, k % 2 === 0 ? 3.8 : 2.1, 0, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.restore();
        }
        // Anchor rings on each player's waist
        for (const endP of [a, b]) {
          c.fillStyle = chainColor;
          c.beginPath();
          c.arc(endP.x, endP.y, 4.2, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      }
    } else {
      for (let i = 0; i < living.length; i++) {
        const a = living[i];
        for (let j = i + 1; j < living.length; j++) {
          const b = living[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist > 230 || dist < 12) continue;
          const alpha = Math.max(0, 1 - dist / 230) * 0.58;
          const grad = c.createLinearGradient(a.x, a.y, b.x, b.y);
          grad.addColorStop(0, tintOf(a) || '#57d2ff');
          grad.addColorStop(1, tintOf(b) || '#8affc8');
          const mx = (a.x + b.x) * 0.5;
          const my = (a.y + b.y) * 0.5 + Math.sin(sim.worldTime * 7 + i + j) * 8;
          c.save();
          c.globalAlpha = alpha;
          c.strokeStyle = grad;
          c.lineWidth = dist < 110 ? 3 : 2;
          c.beginPath();
          c.moveTo(a.x, a.y);
          c.quadraticCurveTo(mx, my, b.x, b.y);
          c.stroke();
          c.restore();
        }
      }
    }
  }

  // 4d. Solo Holographic Echo Twin ([C] place / [Up+C] swap)
  if (!own && sim.coopEchoTwin && sim.players.length === 1) {
    const tw = sim.coopEchoTwin;
    const pulse = 0.6 + 0.25 * Math.sin(tw.pulse);
    c.save();
    c.translate(tw.x, tw.y);
    if (tw.gravDir === -1) c.scale(1, -1);
    c.globalAlpha = pulse;
    c.strokeStyle = '#57d2ff';
    c.fillStyle = 'rgba(87, 210, 255, 0.34)';
    c.lineWidth = 2.2;
    // Outer spinning halo ring
    c.beginPath();
    c.arc(0, 0, 26, tw.pulse * 0.5, tw.pulse * 0.5 + Math.PI * 1.45);
    c.stroke();
    // Hologram Nova silhouette
    c.beginPath();
    c.roundRect(-11, -14, 22, 32, 7);
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(0, -14, 9, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#e0f7ff';
    c.fillRect(tw.facing > 0 ? 1 : -8, -17, 7, 4);
    c.restore();

    // Subtle key badge above the Echo Twin
    c.save();
    c.globalAlpha = 0.85;
    c.font = 'bold 9px monospace';
    c.textAlign = 'center';
    c.fillStyle = '#07131e';
    c.beginPath();
    c.roundRect(tw.x - 24, tw.y - 48, 48, 14, 4);
    c.fill();
    c.strokeStyle = '#57d2ff';
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = '#e0f7ff';
    c.fillText('ÉCHO · C', tw.x, tw.y - 38);
    c.restore();
  }

  // 5. Moving Platforms (viewport-culled)
  if (own) trackPowers(own, c, sim);
  for (const mp of sim.platforms) {
    if (mp.trapeze) {
      if (mp.x > vx0 - 700 && mp.x < vx1 + 700) drawTrapeze(c, this.look, mp);
      continue;
    }
    if (!own && mp.axis === 'arc') {
      const r = mp.arcRadiusPx ?? 140;
      const cAng = mp.arcCenterAngle ?? Math.PI * 0.5;
      const halfRad = mp.arcHalfRad ?? Math.PI * 0.4;
      if (
        mp.baseX + r >= vx0 &&
        mp.baseX - r <= vx1 &&
        mp.baseY + r >= vy0 &&
        mp.baseY - r <= vy1
      ) {
        c.save();
        // Faint orbital rail & energy tether from pivot hub to platform
        c.strokeStyle = 'rgba(56, 249, 215, 0.28)';
        c.lineWidth = 2;
        c.setLineDash([7, 7]);
        c.beginPath();
        if (mp.arcFullCircle) {
          c.arc(mp.baseX, mp.baseY, r, 0, Math.PI * 2);
        } else {
          c.arc(mp.baseX, mp.baseY, r, cAng - halfRad, cAng + halfRad);
        }
        c.stroke();
        c.setLineDash([]);

        c.strokeStyle = 'rgba(121, 140, 224, 0.32)';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(mp.baseX, mp.baseY);
        c.lineTo(mp.x, mp.y);
        c.stroke();

        // Pivot anchor hub
        c.fillStyle = '#121b38';
        c.strokeStyle = theme.accent;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(mp.baseX, mp.baseY, 7, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#38f9d7';
        c.beginPath();
        c.arc(mp.baseX, mp.baseY, 2.5, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }
    if (mp.x < vx0 || mp.x > vx1 || mp.y < vy0 || mp.y > vy1) continue;
    this.drawPlatformVisual(c, mp.x, mp.y, mp.w, mp.h, sim.worldTime, theme);
  }

  // 5b. Zip-Tracks, Dash Crystals & Grapple Anchors
  for (const zt of sim.zipTracks) {
    const minX = Math.min(zt.startX, zt.endX) - 64;
    const maxX = Math.max(zt.startX, zt.endX) + 64;
    const minY = Math.min(zt.startY, zt.endY) - 64;
    const maxY = Math.max(zt.startY, zt.endY) + 64;
    if (maxX < vx0 || minX > vx1 || maxY < vy0 || minY > vy1) continue;
    if (zt.sail) {
      if (this.look !== 'theatre') drawBehindWalls(c, this.look, [zt], sim.worldTime);
      drawCraft(c, this.look, zt, sim.worldTime);
      continue;
    }
    this.drawZipTrackVisual(
      c,
      zt.startX,
      zt.startY,
      zt.endX,
      zt.endY,
      zt.x,
      zt.y,
      zt.w,
      zt.h,
      zt.rotation,
      zt.state,
      sim.worldTime
    );
  }
  for (const dc of sim.dashCrystals) {
    if (dc.x < vx0 || dc.x > vx1 || dc.y < vy0 || dc.y > vy1) continue;
    const prog = dc.active ? 1 : clamp(1 - dc.respawnTimer / 2.4, 0, 1);
    this.drawDashCrystalVisual(c, dc.x, dc.y, dc.active, prog, sim.worldTime, dc.kind ?? 'dash');
  }
  this.drawPrecisionScenery(c, sim, vx0, vx1, vy0, vy1);
  if (sim.level.precision) {
    const p = sim.player;
    const aimed = p.grappleActive || sim.celesteRespawn || p.orbit ? null : sim.grappleTarget(p);
    const visible = sim.grappleNodes.filter((gn) => gn.baseX + gn.amp > vx0 && gn.baseX - gn.amp < vx1 && gn.y > vy0 && gn.y < vy1);
    for (const gn of visible) {
      // Hung from the first wall above (a rail: by both ends).
      for (const x of gn.amp > 0 ? [gn.baseX - gn.amp, gn.baseX + gn.amp] : [gn.x]) {
        const col = Math.floor(x / TILE_SIZE);
        let row = Math.floor(gn.y / TILE_SIZE) - 1;
        while (row > 0 && sim.tiles[row]?.[col] === TileType.AIR) row--;
        if (sim.tiles[row]?.[col] === TileType.SOLID) ropes.drawAnchorCable(c, x, gn.y, (row + 1) * TILE_SIZE);
      }
      ropes.drawAnchorRail(c, gn.baseX, gn.y, gn.amp, isSwingAnchor(gn));
    }
    if (aimed) ropes.drawAim(c, p, aimed, isSwingAnchor(aimed), sim.worldTime, this.grappleKey);
    for (const gn of visible) {
      const held = sim.players.some((pl) => pl.grappleActive?.nodeId === gn.id);
      const look = held ? 'held' : p.grappleSpent.includes(gn.id) ? 'spent' : aimed === gn ? 'aimed' : 'ready';
      ropes.drawAnchor(c, gn.x, gn.y, isSwingAnchor(gn), look, sim.worldTime, gn.amp > 0);
    }
  } else for (const gn of sim.grappleNodes) {
    if (gn.x < vx0 || gn.x > vx1 || gn.y < vy0 || gn.y > vy1) continue;
    const isAct = sim.players.some((pl) => pl.grappleActive?.nodeId === gn.id);
    const inRange = sim.players.some((pl) => !pl.bubbleRespawn && Math.hypot(pl.x - gn.x, pl.y - gn.y) <= 290);
    this.drawGrappleNodeVisual(c, gn.x, gn.y, sim.worldTime, isAct, inRange);
  }

  // 6. Crates & Float Crates (viewport-culled)
  for (const cr of sim.crates) {
    if (cr.x < vx0 || cr.x > vx1 || cr.y < vy0 || cr.y > vy1) continue;
    this.drawCrateVisual(c, cr.x, cr.y, cr.floating, Boolean(cr.dockedPlateId), cr.bobPhase, sim.worldTime, theme);
  }

  // 7. Enemies (viewport-culled! Only render enemies on or near screen)
  // On the stage they come after the light, with Nova (theatre/stage.ts).
  if (this.look === 'affiche') drawCreatures('affiche', c, sim, { x: camX, y: camY, w: viewW, h: viewH });
  if (!own) for (const e of sim.enemies) {
    if (!e.alive && e.koTimer <= 0) continue;
    const far = reachOf(e);
    if (e.x < vx0 - far || e.x > vx1 + far || e.y < vy0 - far || e.y > vy1 + far) continue;
    const alpha = e.alive ? 1 : clamp(e.koTimer / (e.kind === 'boss' ? 0.85 : 0.36), 0, 1);
    c.save();
    c.globalAlpha = alpha;
    neonTells(c, e, sim.worldTime);
    this.drawEnemyEntity(c, e, sim.worldTime, false, alpha);
    if (e.alive && !sim.players.some((pl) => pl.hackedEnemyId === e.id)) {
      // Cryo Frost crystal rim on units inside a freeze circle (they are slowed and hackable)
      if (e.frozenLeft > 0) {
        c.strokeStyle = '#7ff0ff';
        c.globalAlpha = 0.55;
        c.lineWidth = 1.8;
        c.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3 + sim.worldTime * 0.8;
          const rOut = e.radius + 7;
          const px = e.x + Math.cos(a) * rOut;
          const py = e.y + Math.sin(a) * rOut;
          if (k === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        }
        c.closePath();
        c.stroke();
      }
      // Slow-Time violet chrono dilation halo
      if (maxSlow > 0) {
        c.strokeStyle = '#a78bfa';
        c.globalAlpha = 0.62;
        c.lineWidth = 2;
        c.setLineDash([6, 5]);
        c.beginPath();
        c.arc(e.x, e.y, e.radius + 11, -sim.worldTime * 2.2, -sim.worldTime * 2.2 + Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
      }
      // Alerted optic ping burst when spotting Nova or alerted by A-10
      if (e.alertFlashTimer > 0) {
        const af = clamp(e.alertFlashTimer / 0.42, 0, 1);
        c.strokeStyle = '#ff2a78';
        c.globalAlpha = af * 0.85;
        c.lineWidth = 2.4;
        c.beginPath();
        c.arc(e.x, e.y, e.radius + 8 + (1 - af) * 28, 0, Math.PI * 2);
        c.stroke();
      }
    }
    c.restore();
  }

  // 7b. Live Tactical Telemetry Overlays: Alarm A-10 Radar Relay Beams, Alerted Unit Reticles & Magnet M-11 Pull Arcs
  if (!own) for (const e of sim.enemies) {
    if (!e.alive) continue;
    if (e.x < vx0 - 260 || e.x > vx1 + 260 || e.y < vy0 - 260 || e.y > vy1 + 260) continue;

    // Unit A-10 Alarm -> Crimson radar broadcast beams to alerted allies
    if (e.kind === 'alarm' && e.alarmRelayTargets.length > 0) {
      c.save();
      const a = clamp(e.shellOpen, 0.35, 1);
      for (const rt of e.alarmRelayTargets) {
        c.strokeStyle = '#ff2a78';
        c.globalAlpha = 0.58 * a;
        c.lineWidth = 2.2;
        c.setLineDash([8, 6]);
        c.lineDashOffset = -sim.worldTime * 95;
        c.beginPath();
        c.moveTo(e.x, e.y);
        c.lineTo(rt.x, rt.y);
        c.stroke();

        // Traveling radar packet pip along relay link
        const prog = (sim.worldTime * 1.8) % 1;
        const px = e.x + (rt.x - e.x) * prog;
        const py = e.y + (rt.y - e.y) * prog;
        c.setLineDash([]);
        c.fillStyle = '#ffffff';
        c.globalAlpha = 0.9 * a;
        c.beginPath();
        c.arc(px, py, 3.2, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    // Alerted unit badge (! crimson diamond) when receiving A-10 position broadcast
    if (e.alertedTimer > 0 && e.kind !== 'alarm') {
      const fade = clamp(e.alertedTimer / 0.8, 0, 1);
      const pulse = 1 + Math.sin(sim.worldTime * 14) * 0.14;
      const bx = e.x;
      const by = e.y - (e.kind === 'boss' ? 92 : e.kind === 'horizon' ? 58 : 42);
      c.save();
      c.translate(bx, by);
      c.scale(pulse, pulse);
      c.globalAlpha = 0.92 * fade;
      c.fillStyle = '#1b0714';
      c.strokeStyle = '#ff2a78';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, -11);
      c.lineTo(10, 0);
      c.lineTo(0, 11);
      c.lineTo(-10, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#ffffff';
      c.font = 'bold 12px "JetBrains Mono", monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('!', 0, 0.5);
      c.restore();
    }

    // Unit M-11 Magnet -> Live curved magenta tractor arcs pulling living players & metal crates (520px vortex!)
    if (e.kind === 'magnet' && e.state === 'attract') {
      for (const pl of sim.livingPlayers()) {
        const pdx = pl.x - e.x;
        const pdy = pl.y - e.y;
        const pdist = Math.hypot(pdx, pdy);
        if (pdist > 20 && pdist < 520) {
          const strength = clamp(1 - pdist / 520, 0.3, 1);
          const nx = -pdy / pdist;
          const ny = pdx / pdist;
          const mx = (e.x + pl.x) * 0.5;
          const my = (e.y + pl.y) * 0.5;
          c.save();
          c.lineCap = 'round';
          for (let strand = -1; strand <= 1; strand += 2) {
            const bend = strand * (26 + Math.sin(sim.worldTime * 15 + strand) * 12);
            c.strokeStyle = '#ff2a85';
            c.globalAlpha = 0.5 + strength * 0.42;
            c.lineWidth = 2.8 + strength * 1.8;
            c.setLineDash([12, 7]);
            c.lineDashOffset = sim.worldTime * 230;
            c.beginPath();
            c.moveTo(pl.x, pl.y);
            c.quadraticCurveTo(mx + nx * bend, my + ny * bend, e.x, e.y);
            c.stroke();
          }
          c.setLineDash([]);
          c.strokeStyle = '#ffd1e8';
          c.globalAlpha = 0.65 * strength;
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(pl.x, pl.y);
          c.lineTo(e.x, e.y);
          c.stroke();
          c.restore();
        }
      }
      for (const cr of sim.crates) {
        const cdx = cr.x - e.x;
        const cdy = cr.y - e.y;
        const cdist = Math.hypot(cdx, cdy);
        if (cdist > 28 && cdist < 480) {
          c.save();
          c.strokeStyle = '#f472b6';
          c.globalAlpha = 0.5 * (1 - cdist / 480);
          c.lineWidth = 2.2;
          c.setLineDash([7, 6]);
          c.lineDashOffset = sim.worldTime * 170;
          c.beginPath();
          c.moveTo(cr.x, cr.y);
          c.lineTo(e.x, e.y);
          c.stroke();
          c.restore();
        }
      }
    }
  }

  // Hyper-Fronde Balistique Bézier Ribbon (when launched through Z-22 Slingshot Gate)
  if (!own) for (const pl of sim.players) {
    if (pl.slingshotTrail.length >= 2) {
      const pts = pl.slingshotTrail;
      c.save();
      c.lineCap = 'round';
      for (let i = 0; i < pts.length - 1; i++) {
        const frac = 1 - i / (pts.length - 1);
        c.strokeStyle = sim.players.length > 1 ? tintOf(pl) : '#38f9d7';
        c.globalAlpha = 0.72 * frac;
        c.lineWidth = Math.max(1.5, 13 * frac);
        c.beginPath();
        c.moveTo(pts[i].x, pts[i].y);
        c.lineTo(pts[i + 1].x, pts[i + 1].y);
        c.stroke();
        c.strokeStyle = '#ffffff';
        c.globalAlpha = 0.88 * frac;
        c.lineWidth = Math.max(0.8, 4.5 * frac);
        c.stroke();
      }
      c.restore();
    }
  }

  // 8. Projectiles, Friendly Hack Bolts & Enemy Acoustic / Magnetic / Boss Gravity Waves
  if (!own) for (const pr of sim.projectiles) {
    const spd = Math.hypot(pr.vx, pr.vy);
    if (spd > 20) {
      const nx = pr.vx / spd;
      const ny = pr.vy / spd;
      const tailLen = Math.min(28, spd * 0.055);
      c.save();
      const tg = c.createLinearGradient(pr.x, pr.y, pr.x - nx * tailLen, pr.y - ny * tailLen);
      tg.addColorStop(0, theme.danger);
      tg.addColorStop(1, 'rgba(255, 62, 127, 0)');
      c.strokeStyle = tg;
      c.lineWidth = pr.radius * 1.45;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(pr.x, pr.y);
      c.lineTo(pr.x - nx * tailLen, pr.y - ny * tailLen);
      c.stroke();
      c.restore();
    }
    c.fillStyle = theme.danger;
    c.beginPath();
    c.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(pr.x, pr.y, pr.radius * 0.45, 0, Math.PI * 2);
    c.fill();
  }

  if (!own) for (const hb of sim.hackBolts) {
    c.save();
    if (hb.trail.length >= 2) {
      c.lineCap = 'round';
      for (let i = 0; i < hb.trail.length - 1; i++) {
        const frac = 1 - i / (hb.trail.length - 1);
        c.strokeStyle = '#38f9d7';
        c.globalAlpha = 0.72 * frac;
        c.lineWidth = Math.max(1.5, 9 * frac);
        c.beginPath();
        c.moveTo(hb.trail[i].x, hb.trail[i].y);
        c.lineTo(hb.trail[i + 1].x, hb.trail[i + 1].y);
        c.stroke();
      }
    }
    const ang = Math.atan2(hb.vy, hb.vx);
    c.translate(hb.x, hb.y);
    c.rotate(ang);
    c.globalAlpha = 1;
    c.fillStyle = '#38f9d7';
    c.beginPath();
    c.ellipse(0, 0, 14, 5.2, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.ellipse(2, 0, 8.5, 2.5, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  if (!own) for (const w of sim.enemyWaves) {
    c.save();
    c.globalAlpha = clamp(w.alpha, 0, 1);
    if (w.floorOnly) {
      const dir = w.dirX ?? 1;
      // 1:1 synced with simulation hitbox at w.x (w.x already advances by dir * speed * dt!)
      const wx = w.x;
      const wy = w.y;
      c.strokeStyle = w.color;
      c.lineWidth = 4.2;
      c.beginPath();
      c.moveTo(wx - dir * 24, wy);
      c.quadraticCurveTo(wx - dir * 6, wy - 40, wx + dir * 10, wy);
      c.stroke();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(wx - dir * 16, wy - 2);
      c.quadraticCurveTo(wx - dir * 3, wy - 30, wx + dir * 6, wy - 2);
      c.stroke();
    } else {
      c.strokeStyle = w.color;
      c.lineWidth = 2.8;
      c.beginPath();
      c.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      c.stroke();
      if (w.r > 18) {
        c.globalAlpha = clamp(w.alpha * 0.45, 0, 1);
        c.lineWidth = 1.4;
        c.setLineDash([8, 6]);
        c.beginPath();
        c.arc(w.x, w.y, w.r - 10, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
      }
    }
    c.restore();
  }

  // 9. Checkpoints (BotW Sheikah Fast-Travel Balises), Collectibles & Exit Portal (viewport-culled)
  for (const cp of sim.checkpoints) {
    if (cp.x < vx0 || cp.x > vx1 || cp.y < vy0 || cp.y > vy1) continue;
    const cpDeploy = sim.checkpointDeployMap.get(cp.id) ?? (cp.active ? 1 : 0);
    this.drawCheckpointVisual(c, cp.x, cp.y, cp.active, sim.worldTime, theme, cpDeploy);
    const isAct = cp.active;
    if (isAct && sim.worldMode && sim.players.some((pl) => !pl.bubbleRespawn && Math.hypot(pl.x - cp.x, pl.y - (cp.y - 30)) < 85)) {
      if (this.look === 'affiche') {
        drawWarpKey(c, cp.x, cp.y - 118);
        continue;
      }
      if (this.look === 'theatre') {
        stageRopes.drawWarpTag(c, cp.x, cp.y);
        continue;
      }
      c.save();
      c.fillStyle = 'rgba(7, 16, 32, 0.92)';
      c.strokeStyle = '#38f9d7';
      c.lineWidth = 1.3;
      c.beginPath();
      c.roundRect(cp.x - 42, cp.y - 88, 84, 17, 5);
      c.fill();
      c.stroke();
      c.fillStyle = '#e6fffb';
      c.font = 'bold 9.5px "JetBrains Mono", monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('[TAB] WARP', cp.x, cp.y - 79.5);
      c.restore();
    }
  }

  if (own) threadPowers(own, c, sim);
  for (const col of sim.collectibles) {
    if (col.collected) continue;
    if (col.x < vx0 || col.x > vx1 || col.y < vy0 || col.y > vy1) continue;
    const isCarried = col.carriedByEnemyId !== null;
    const isDelivering = col.deliveringToPlayer;
    const sy =
      isCarried || isDelivering
        ? col.y
        : col.y + Math.sin(sim.worldTime * 3.8 + col.phase) * 5;

    // Choice B: Glowing cyan transport tether & delivery arc
    if (own) {
      // its thread is already there
    } else if (isCarried) {
      const carrier = sim.enemies.find((en) => en.id === col.carriedByEnemyId && en.alive);
      if (carrier) {
        c.save();
        c.strokeStyle = '#38f9d7';
        c.globalAlpha = 0.45;
        c.lineWidth = 1.6;
        c.setLineDash([4, 4]);
        c.lineDashOffset = -sim.worldTime * 42;
        c.beginPath();
        c.moveTo(carrier.x, carrier.y);
        c.lineTo(col.x, sy);
        c.stroke();
        c.setLineDash([]);
        c.globalAlpha = 0.7;
        c.lineWidth = 1.4;
        c.beginPath();
        c.arc(col.x, sy, 15 + Math.sin(sim.worldTime * 7 + col.phase) * 1.5, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
    } else if (isDelivering) {
      const delPl = sim.nearestLivingPlayer(col.x, sy);
      c.save();
      c.strokeStyle = '#57d2ff';
      c.globalAlpha = 0.78;
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(col.x, sy);
      c.lineTo(delPl.x, delPl.y);
      c.stroke();
      c.fillStyle = 'rgba(56, 249, 215, 0.35)';
      c.beginPath();
      c.arc(col.x, sy, 17, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    this.drawShardOrKeyVisual(c, col.x, sy, col.kind, sim.worldTime, col.phase, theme);
  }

  // Metroidvania Room Doors & Ability Capsules
  for (const door of sim.roomDoors) {
    const minDist = sim.players.reduce((m, pl) => Math.min(m, Math.hypot(pl.x - door.x, pl.y - door.y)), Infinity);
    const prox = clamp(1 - minDist / 145, 0, 1);
    this.drawRoomDoorPortal(c, door.x, door.y, door.rotation, Boolean(door.targetRoomId), sim.worldTime, undefined, prox);
  }

  for (const ap of sim.abilityPickups) {
    if (ap.abilityKey === 'envers' && this.look === 'theatre') {
      drawBackDoor(c, ap.x, (Math.floor(ap.y / TILE_SIZE) + 1) * TILE_SIZE, sim.worldTime, ap.collected ? sim.worldTime - (ap.takenAt ?? -99) : -1);
      continue;
    }
    if (ap.collected) continue;
    const bobY = ap.y + Math.sin(sim.worldTime * 3.2 + ap.phase) * 5;
    this.drawAbilityCapsule(c, ap.x, bobY, ap.abilityKey, sim.worldTime);
  }

  // Exit Portal (only drawn if this level/room explicitly has an Exit Portal!)
  if (sim.hasExit) {
    this.drawExitPortal(c, sim.exitPoint.x, sim.exitPoint.y, sim.worldTime, theme, true);
  }

  // 9b. Continuous Interaction FX: 3-Phase Key Unlock (Fly -> Insert into Keyhole -> Turn Lock) + Pickup Swoops
  if (own) keyPowers(own, c, sim, () => this.drawShardOrKeyVisual(c, 0, 0, 'key', sim.worldTime * 2, 0, theme));
  else for (const kf of sim.keyFlights) {
    const u = clamp(kf.t / kf.dur, 0, 1);
    c.save();
    if (u < 0.38) {
      const uFly = u / 0.38;
      const destX = kf.targetX;
      const destY = kf.targetY - 14;
      c.strokeStyle = `rgba(255, 209, 102, ${(0.55 * (1 - uFly * 0.45)).toFixed(3)})`;
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(kf.startX, kf.startY);
      c.quadraticCurveTo((kf.startX + destX) * 0.5, Math.min(kf.startY, destY) - 48, kf.curX, kf.curY);
      c.stroke();

      // Faint keyhole target beacon while flying toward it
      c.strokeStyle = `rgba(255, 209, 102, ${(0.22 + uFly * 0.35).toFixed(3)})`;
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(kf.targetX, kf.targetY, 15 - uFly * 3, 0, Math.PI * 2);
      c.stroke();

      c.translate(kf.curX, kf.curY);
      const targetAlignRot = Math.PI * 0.5;
      const flySpin = uFly < 0.72 ? uFly * Math.PI * 2.2 : targetAlignRot;
      const rotNow = uFly < 0.72 ? flySpin : flySpin + (targetAlignRot - flySpin) * ((uFly - 0.72) / 0.28);
      c.rotate(uFly < 0.72 ? uFly * Math.PI * 2.2 : rotNow);
      const sc = 1.15 - uFly * 0.14;
      c.scale(sc, sc);
      c.fillStyle = 'rgba(255, 209, 102, 0.26)';
      c.beginPath();
      c.arc(0, 0, 17, 0, Math.PI * 2);
      c.fill();
      this.drawShardOrKeyVisual(c, 0, 0, 'key', sim.worldTime * 2, 0, theme);
    } else if (u < 0.58) {
      const uIns = (u - 0.38) / 0.2;
      const ease = uIns * uIns * (3 - 2 * uIns);
      // Keyhole alignment halo narrowing onto lock
      c.strokeStyle = `rgba(255, 224, 128, ${(0.45 + ease * 0.45).toFixed(3)})`;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(kf.targetX, kf.targetY, 15 - ease * 3, 0, Math.PI * 2);
      c.stroke();

      c.translate(kf.curX, kf.curY);
      c.rotate(Math.PI * 0.5); // Key teeth aligned downward into keyhole
      const sinkScale = 1 - ease * 0.15;
      c.scale(sinkScale, sinkScale);
      c.fillStyle = 'rgba(255, 209, 102, 0.32)';
      c.beginPath();
      c.arc(0, 0, 14, 0, Math.PI * 2);
      c.fill();
      this.drawShardOrKeyVisual(c, 0, 0, 'key', sim.worldTime * 2, 0, theme);
    } else {
      const uTurn = (u - 0.58) / 0.42;
      // Smooth lock turn with subtle tumbler click pause around mid-turn
      const turnEase = 0.5 - 0.5 * Math.cos(clamp(uTurn / 0.86, 0, 1) * Math.PI);
      const ringAlpha = uTurn < 0.85 ? 0.55 + turnEase * 0.4 : 1 - (uTurn - 0.85) / 0.15;

      c.strokeStyle = `rgba(255, 232, 140, ${clamp(ringAlpha, 0, 1).toFixed(3)})`;
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(kf.targetX, kf.targetY, 12 + turnEase * 11, 0, Math.PI * 2);
      c.stroke();

      c.translate(kf.targetX, kf.targetY);
      // Visibly rotate key inside lock + perspective squeeze as bow turns sideways
      const twistAngle = Math.PI * 0.5 + turnEase * Math.PI;
      const bowForeshorten = 0.48 + 0.52 * Math.abs(Math.cos(turnEase * Math.PI));
      c.rotate(twistAngle);
      c.scale(0.86, 0.86 * bowForeshorten);
      c.fillStyle = `rgba(255, 224, 128, ${(0.25 + turnEase * 0.4).toFixed(3)})`;
      c.beginPath();
      c.arc(0, 0, 16, 0, Math.PI * 2);
      c.fill();
      this.drawShardOrKeyVisual(c, 0, 0, 'key', sim.worldTime * 2, 0, theme);
    }
    c.restore();
  }

  if (this.look !== 'affiche') for (const pb of sim.pickupBurstAnims) {
    const u = clamp(pb.t / pb.dur, 0, 1);
    const fade = 1 - Math.pow(u, 1.5);
    c.save();
    c.globalAlpha = fade;
    if (this.look === 'theatre') {
      // a thread, cut: the thing it held comes with her
      c.strokeStyle = 'rgba(250,242,222,0.8)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(pb.startX, pb.startY - 20 - u * 160);
      c.quadraticCurveTo(pb.startX + 20 * Math.sin(u * 20), pb.startY - 90 - u * 160, pb.startX, pb.startY - 200 - u * 200);
      c.stroke();
      c.restore();
      continue;
    }
    c.strokeStyle = pb.color;
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(pb.startX, pb.startY, 10 + u * 26, 0, Math.PI * 2);
    c.stroke();

    c.translate(pb.x, pb.y);
    const sc = Math.max(0.25, 1.1 - u * 0.78);
    c.scale(sc, sc);
    c.rotate(u * Math.PI * 2.2);
    c.fillStyle = pb.color;
    c.beginPath();
    if (pb.kind === 'key') {
      c.arc(0, -5, 6, 0, Math.PI * 2);
      c.fillRect(-2, 0, 4, 12);
    } else {
      c.moveTo(0, -14);
      c.lineTo(10, 0);
      c.lineTo(0, 14);
      c.lineTo(-10, 0);
      c.closePath();
    }
    c.fill();
    c.restore();
  }

  // 10a. Cryo Freeze [E]: the frozen circle flashes right after each press; the thaw warning over the head at the end
  for (const p of sim.players) {
    if (p.bubbleRespawn || p.freezeTimer <= 0) continue;
    if (this.look === 'affiche') {
      drawCold(c, p.freezeX, p.freezeY, FREEZE_RADIUS, p.freezeTimer);
      continue;
    }
    if (own) continue;
    drawFreezeField(c, p.freezeX, p.freezeY, p.freezeFlash, sim.worldTime);
    drawThawBadge(c, p.x, p.y, p.gravDir === 1 ? -1 : 1, p.freezeTimer);
  }

  // 10. Player Grounding Shadow / Zero-G Ring + Per-Player Aura FX + Carried Tubes
  const isMp = sim.players.length > 1;
  for (const p of sim.players) {
    if (p.bubbleRespawn) continue;
    if (this.look !== 'affiche' && p.shadowBlend > 0.05) {
      const sh = this.castShadow(sim, p.x, p.y, p.h * 0.5, p.gravDir);
      if (sh) {
        const f = clamp(1 - sh.dist / 200, 0.15, 1) * p.shadowBlend;
        c.fillStyle = this.look === 'theatre' ? `rgba(10, 8, 14, ${0.5 * f})` : `rgba(6, 9, 22, ${0.62 * f})`;
        c.beginPath();
        c.ellipse(p.x, sh.y - p.gravDir * 2, 21 * f, 5 * f, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
    if (this.look === 'neon' && p.shadowBlend < 0.95) {
      const ringA = (1 - p.shadowBlend) * 0.6;
      c.save();
      c.translate(p.x, p.y + 18);
      c.strokeStyle = isMp ? tintOf(p) : theme.accent;
      c.globalAlpha = ringA;
      c.lineWidth = 1.8;
      c.beginPath();
      c.ellipse(0, 0, 22 + Math.sin(sim.worldTime * 6) * 2, 6, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
    if (this.look === 'neon' && p.inZeroG) {
      c.save();
      c.strokeStyle = '#8affc8';
      c.globalAlpha = 0.25 + 0.12 * Math.sin(sim.worldTime * 5);
      c.lineWidth = 1.4;
      c.setLineDash([4, 6]);
      c.beginPath();
      c.arc(p.x, p.y, 28, sim.worldTime * 1.4, sim.worldTime * 1.4 + Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }
    if (!own && p.slowTimer > 0) {
      c.save();
      c.strokeStyle = '#a78bfa';
      c.globalAlpha = 0.52;
      c.lineWidth = 2;
      c.setLineDash([8, 5]);
      c.beginPath();
      c.arc(p.x, p.y, 38 + Math.sin(sim.worldTime * 10) * 2, sim.worldTime * 2, sim.worldTime * 2 + Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }
    // Live Grapple Magnetic Tether Beam
    if (p.grappleActive && sim.level.precision) ropes.drawRope(c, p, p.grappleActive);
    else if (!own && p.grappleActive) {
      const gx = p.grappleActive.x;
      const gy = p.grappleActive.y;
      c.save();
      c.strokeStyle = 'rgba(56, 249, 215, 0.34)';
      c.lineWidth = 10;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(gx, gy);
      c.stroke();

      c.strokeStyle = '#ffd166';
      c.lineWidth = 3;
      c.setLineDash([12, 6]);
      c.lineDashOffset = -sim.worldTime * 220;
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(gx, gy);
      c.stroke();
      c.setLineDash([]);

      c.strokeStyle = '#ffffff';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(gx, gy);
      c.stroke();
      c.restore();
    }
    // Live Chrono-Snap Holographic Anchor & Tether [T]
    if (!own && p.chronoAnchor) {
      const ca = p.chronoAnchor;
      const frac = clamp(ca.timer / Math.max(0.1, ca.maxTimer), 0, 1);
      c.save();
      c.strokeStyle = 'rgba(192, 132, 252, 0.42)';
      c.lineWidth = 2;
      c.setLineDash([7, 7]);
      c.lineDashOffset = sim.worldTime * 90;
      c.beginPath();
      c.moveTo(ca.x, ca.y);
      c.lineTo(p.x, p.y);
      c.stroke();
      c.setLineDash([]);

      c.translate(ca.x, ca.y);
      const aura = c.createRadialGradient(0, 0, 4, 0, 0, 34);
      aura.addColorStop(0, 'rgba(192, 132, 252, 0.55)');
      aura.addColorStop(1, 'rgba(192, 132, 252, 0)');
      c.fillStyle = aura;
      c.beginPath();
      c.arc(0, 0, 34, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = 'rgba(216, 180, 254, 0.48)';
      c.strokeStyle = '#e879f9';
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(-12, -18, 24, 36, 9);
      c.fill();
      c.stroke();
      c.fillStyle = '#ffffff';
      c.fillRect(ca.facing > 0 ? 1 : -9, -11, 8, 5);

      c.strokeStyle = '#e879f9';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, 28, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
      c.stroke();
      c.restore();
    }
    // Cryo Laser Grind frost spark arc beneath Nova's boots
    if (!own && p.laserGrindTimer > 0) {
      c.save();
      c.strokeStyle = '#7dd3fc';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(p.x, p.y + 18, 22, Math.PI * 0.12, Math.PI * 0.88);
      c.stroke();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(p.x, p.y + 18, 17, Math.PI * 0.18, Math.PI * 0.82);
      c.stroke();
      c.restore();
    }
    // Pogo downward crescent blade arc
    if (!own && p.pogoAnimTimer > 0) {
      const prog = clamp(1 - p.pogoAnimTimer / 0.22, 0, 1);
      const alpha = 1 - prog;
      c.save();
      c.translate(p.x, p.y + p.gravDir * (p.h * 0.55 + prog * 8));
      if (p.gravDir === -1) c.scale(1, -1);
      c.strokeStyle = isMp ? tintOf(p) : '#38f9d7';
      c.globalAlpha = alpha * 0.92;
      c.lineWidth = 6 * (1 - prog * 0.5);
      c.lineCap = 'round';
      c.beginPath();
      c.arc(0, -14, 30 + prog * 8, Math.PI * 0.18, Math.PI * 0.82);
      c.stroke();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 2.4 * (1 - prog * 0.4);
      c.beginPath();
      c.arc(0, -14, 30 + prog * 8, Math.PI * 0.25, Math.PI * 0.75);
      c.stroke();
      c.restore();
    }
    // Plongée / Slam high-energy downward impact cone
    if (!own && p.slamming) {
      c.save();
      c.translate(p.x, p.y + p.gravDir * 10);
      if (p.gravDir === -1) c.scale(1, -1);
      const sg = c.createLinearGradient(0, -16, 0, 34);
      sg.addColorStop(0, 'rgba(255, 183, 3, 0)');
      sg.addColorStop(0.6, 'rgba(255, 183, 3, 0.55)');
      sg.addColorStop(1, 'rgba(255, 255, 255, 0.92)');
      c.fillStyle = sg;
      c.beginPath();
      c.moveTo(-24, -14);
      c.lineTo(24, -14);
      c.lineTo(0, 34);
      c.closePath();
      c.fill();
      c.restore();
    }
    // Wall-Slide contact friction glow
    if (!own && p.wallSlideDir !== 0) {
      c.save();
      const wx = p.x + p.wallSlideDir * (p.w * 0.5 + 1);
      c.strokeStyle = isMp ? tintOf(p) : '#8affc8';
      c.globalAlpha = 0.72;
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(wx, p.y - 16);
      c.lineTo(wx, p.y + 16);
      c.stroke();
      c.restore();
    }
    if (!own && p.magnetMode !== 'off') {
      const attract = p.magnetMode === 'attract';
      const magCol = attract ? '#57d2ff' : '#f472b6';
      c.save();
      if (p.magnetTarget) {
        const tx = p.magnetTarget.x;
        const ty = p.magnetTarget.y;
        const ang = Math.atan2(ty - p.y, tx - p.x);
        const dist = Math.hypot(tx - p.x, ty - p.y);

        c.strokeStyle = magCol;
        c.globalAlpha = 0.25;
        c.lineWidth = 14;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(p.x, p.y);
        c.lineTo(tx, ty);
        c.stroke();

        c.globalAlpha = 0.85;
        c.lineWidth = 2.4;
        c.setLineDash([10, 6]);
        c.lineDashOffset = (attract ? 1 : -1) * sim.worldTime * 95;
        c.beginPath();
        c.moveTo(p.x, p.y);
        c.lineTo(tx, ty);
        c.stroke();
        c.setLineDash([]);

        for (let i = 0; i < 4; i++) {
          const phase = ((sim.worldTime * 1.9 + i * 0.25) % 1);
          const frac = attract ? 1 - phase : phase;
          const rx = p.x + (tx - p.x) * frac;
          const ry = p.y + (ty - p.y) * frac;
          c.save();
          c.translate(rx, ry);
          c.rotate(ang);
          c.globalAlpha = 0.8 * Math.sin(frac * Math.PI);
          c.strokeStyle = '#ffffff';
          c.lineWidth = 1.8;
          c.beginPath();
          c.ellipse(0, 0, 4, 8 + frac * 7, 0, 0, Math.PI * 2);
          c.stroke();
          c.restore();
        }
        if (dist > 10) {
          c.globalAlpha = 0.55;
          c.strokeStyle = magCol;
          c.lineWidth = 2;
          c.beginPath();
          c.arc(tx, ty, 30 + Math.sin(sim.worldTime * 12) * 3, 0, Math.PI * 2);
          c.stroke();
        }
      } else {
        const r = attract
          ? 44 - ((sim.worldTime * 48) % 24)
          : 22 + ((sim.worldTime * 48) % 24);
        c.strokeStyle = magCol;
        c.globalAlpha = 0.45;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(p.x, p.y, r, 0, Math.PI * 2);
        c.stroke();
      }
      c.restore();
    }
    if (p.carriedTube) {
      this.drawCarriedTubeAndGhost(c, sim, theme, p);
    }
  }

  // 10b. Live in-world micro-lightning arcs (Tesla nodes, energized sources/capacitors, electro-walls, plasma)
  if (this.look !== 'affiche') drawWorldAmbientLightning(c, sim, theme, camX, camY, viewW, viewH, false);

  if (!this.deferPlayer) this.drawPlayerLayer(c, sim, theme);

  // BotW Fast-Travel Arrival Cyan/Gold Sheikah Pillar
  if (!own && sim.botwWarpTimer > 0) {
    const p = sim.player;
    const wf = clamp(sim.botwWarpTimer / 0.65, 0, 1);
    c.save();
    const wg = c.createLinearGradient(0, p.y - 180, 0, p.y + 32);
    wg.addColorStop(0, 'rgba(56, 249, 215, 0)');
    wg.addColorStop(0.6, `rgba(56, 249, 215, ${(0.35 * wf).toFixed(3)})`);
    wg.addColorStop(1, `rgba(255, 224, 130, ${(0.45 * wf).toFixed(3)})`);
    c.fillStyle = wg;
    c.fillRect(p.x - 24 * wf, p.y - 180, 48 * wf, 212);
    c.strokeStyle = '#38f9d7';
    c.globalAlpha = wf * 0.8;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(p.x, p.y + 18 - (1 - wf) * 60, 26, 7, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  // 10c. Neural Hack [H] World Overlays (Cyan Windows, [H] HACK Target Lock, Tether, Battery Arc, Stun Sparks)
  this.drawNeuralHackWorldFX(c, sim);

  if (own) worldAnswers(own, c, sim);

  // The printed look has its own chips and words, and no rings.
  if (this.look === 'affiche') {
    drawChips(c, sim);
    drawWords(c, sim);
    return;
  }

  // 11. Shockwaves, Water Splashes, Switch Link Pulses, Portal Warp, Tumbling Debris, Multi-Shape Particles & Floating Text
  for (const sw of sim.shockwaves) {
    if (this.look === 'theatre' || sw.r <= 0 || sw.alpha <= 0) continue;
    c.save();
    c.globalAlpha = sw.alpha;
    c.strokeStyle = sw.color;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(sw.x, sw.y, Math.max(0.5, sw.r), 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }
  for (const ws of sim.waterSplashes) {
    if (own || ws.r <= 0 || ws.alpha <= 0) continue;
    const rx = Math.max(0.5, ws.r);
    c.save();
    c.globalAlpha = ws.alpha;
    c.strokeStyle = ws.color;
    c.lineWidth = 2.4;
    c.beginPath();
    c.ellipse(ws.x, ws.y, rx, rx * 0.34, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }
  if (!own) for (const lp of sim.switchLinkPulses) {
    const u = clamp(lp.t / Math.max(0.01, lp.dur), 0, 1);
    const fade = 1 - u;
    const lx = lp.x0 + (lp.x1 - lp.x0) * u;
    const ly = lp.y0 + (lp.y1 - lp.y0) * u;
    c.save();
    c.strokeStyle = lp.color;
    c.globalAlpha = 0.55 * fade;
    c.lineWidth = 2;
    c.setLineDash([7, 5]);
    c.beginPath();
    c.moveTo(lp.x0, lp.y0);
    c.lineTo(lp.x1, lp.y1);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#ffffff';
    c.globalAlpha = 0.95 * fade;
    c.beginPath();
    c.arc(lx, ly, 4.5, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  if (!own && sim.portalWarpAnim) {
    const pw = sim.portalWarpAnim;
    const u = clamp(pw.timer / Math.max(0.01, pw.dur), 0, 1);
    const rad = pw.kind === 'in' ? 34 * (1 - u) : 8 + u * 34;
    c.save();
    c.strokeStyle = pw.color;
    c.globalAlpha = 1 - u * 0.85;
    c.lineWidth = 3.2;
    c.beginPath();
    c.arc(pw.x, pw.y, rad, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(pw.x, pw.y, Math.max(2, rad * 0.62), 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }
  for (const db of sim.enemyDebris) {
    const alpha = clamp(db.life / Math.max(0.01, db.maxLife), 0, 1);
    c.save();
    c.globalAlpha = alpha;
    c.translate(db.x, db.y);
    c.rotate(db.rot);
    c.fillStyle = this.look === 'theatre' ? '#6d4c22' : db.color;
    c.strokeStyle = '#090e1c';
    c.lineWidth = 1.1;
    c.fillRect(-db.w * 0.5, -db.h * 0.5, db.w, db.h);
    c.strokeRect(-db.w * 0.5, -db.h * 0.5, db.w, db.h);
    c.restore();
  }
  for (let i = 0; i < MAX_PARTICLES && this.look !== 'theatre'; i++) {
    const pt = sim.particles[i];
    if (!pt.active) continue;
    const ratio = clamp(pt.life / pt.maxLife, 0, 1);
    c.save();
    c.globalAlpha = ratio;
    if (pt.kind === 'spark') {
      const ang = Math.atan2(pt.vy, pt.vx);
      const len = Math.max(pt.size * 1.4, Math.min(20, Math.hypot(pt.vx, pt.vy) * 0.045));
      c.translate(pt.x, pt.y);
      c.rotate(ang);
      c.strokeStyle = pt.color;
      c.lineWidth = Math.max(1.2, pt.size * 0.65);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-len * 0.6, 0);
      c.lineTo(len * 0.6, 0);
      c.stroke();
      c.strokeStyle = '#ffffff';
      c.lineWidth = Math.max(0.7, pt.size * 0.25);
      c.stroke();
    } else if (pt.kind === 'circle') {
      c.fillStyle = pt.color;
      c.beginPath();
      c.arc(pt.x, pt.y, pt.size * (0.5 + 0.5 * ratio), 0, Math.PI * 2);
      c.fill();
    } else if (pt.kind === 'bubble') {
      const br = pt.size * (0.7 + 0.35 * (1 - ratio));
      c.strokeStyle = pt.color;
      c.lineWidth = 1.3;
      c.beginPath();
      c.arc(pt.x, pt.y, br, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(pt.x - br * 0.32, pt.y - br * 0.32, Math.max(0.7, br * 0.28), 0, Math.PI * 2);
      c.fill();
    } else if (pt.kind === 'smoke') {
      const sr = pt.size * (0.85 + 0.9 * (1 - ratio));
      c.globalAlpha = ratio * 0.55;
      c.fillStyle = pt.color;
      c.beginPath();
      c.arc(pt.x, pt.y, sr, 0, Math.PI * 2);
      c.fill();
    } else if (pt.kind === 'shard') {
      c.translate(pt.x, pt.y);
      c.rotate(pt.rot);
      c.fillStyle = pt.color;
      const s = pt.size * 0.85;
      c.beginPath();
      c.moveTo(0, -s);
      c.lineTo(s * 0.75, 0);
      c.lineTo(0, s);
      c.lineTo(-s * 0.75, 0);
      c.closePath();
      c.fill();
    } else if (pt.kind === 'droplet') {
      const ang = Math.atan2(pt.vy, pt.vx) - Math.PI * 0.5;
      c.translate(pt.x, pt.y);
      c.rotate(ang);
      c.fillStyle = pt.color;
      c.beginPath();
      c.ellipse(0, 0, pt.size * 0.48, pt.size * 0.95, 0, 0, Math.PI * 2);
      c.fill();
    } else {
      c.fillStyle = pt.color;
      c.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
    }
    c.restore();
  }
  for (const cb of sim.crackBreakAnims) {
    const alpha = clamp(cb.life / cb.maxLife, 0, 1);
    c.save();
    c.globalAlpha = alpha;
    c.translate(cb.x, cb.y);
    c.rotate(cb.rot);
    c.fillStyle = this.look === 'theatre' ? '#a98355' : cb.color;
    c.strokeStyle = '#18223d';
    c.lineWidth = 1.2;
    const hs = cb.size * 0.5;
    c.fillRect(-hs, -hs * 0.75, cb.size, cb.size * 0.75);
    c.strokeRect(-hs, -hs * 0.75, cb.size, cb.size * 0.75);
    c.restore();
  }
  for (const ft of sim.floatingTexts) {
    const ratio = clamp(ft.life / Math.max(0.01, ft.maxLife), 0, 1);
    const pop = ft.life > ft.maxLife * 0.78 ? 1 + (1 - (ft.maxLife - ft.life) / (ft.maxLife * 0.22)) * 0.24 : 1;
    c.save();
    c.globalAlpha = Math.min(1, ratio * 1.45);
    c.translate(ft.x, ft.y);
    c.scale(ft.scale * pop, ft.scale * pop);
    c.font = this.look === 'theatre' ? '24px "League Gothic", sans-serif' : '800 12.5px "JetBrains Mono", monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 3.2;
    c.strokeStyle = 'rgba(4, 7, 18, 0.92)';
    c.strokeText(ft.text, 0, 0);
    c.fillStyle = this.look === 'theatre' ? '#fff4d8' : ft.color;
    c.fillText(ft.text, 0, 0);
    c.restore();
  }
  c.globalAlpha = 1;
}

/** Nova(s), afterimages, solo time-trial ghost, exit ascension, respawn bubbles and death/respawn orbs. */
export function drawPlayerLayer(this: GravityRenderer, c: CanvasRenderingContext2D, sim: GameSimulation, theme: ZoneTheme): void {
  if (this.hidePlayer) return;
  const isMp = sim.players.length > 1;

  // Solo Time-Trial Ghost hologram (drawn underneath live Nova)
  if (!isMp && sim.ghostPose && this.look === 'theatre') {
    const gp = sim.ghostPose;
    handOfSim(sim).drawNova(c, sim, sim.player, gp.x, gp.y, gp.facing, gp.gravDir, 0, '#f6ecd4', 0.4, false, null);
  } else if (!isMp && sim.ghostPose) {
    const gp = sim.ghostPose;
    c.save();
    const tint = gp.dashing ? '#57d2ff' : '#a5f3fc';
    c.globalAlpha = 0.34;
    this.drawRobot7Parts(c, sim, theme, gp.x, gp.y, gp.facing, gp.gravDir, 0, true, 0.34, tint);
    c.strokeStyle = '#67e8f9';
    c.globalAlpha = 0.38;
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(gp.x, gp.y, 24 + Math.sin(sim.worldTime * 5) * 1.5, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  for (const ai of sim.afterimages) {
    if (this.look === 'theatre') {
      // cut-outs of her, left behind in the air
      const by = sim.players.find((q) => q.playerIndex === ai.player) ?? sim.player;
      handOfSim(sim).drawNova(c, sim, by, ai.x, ai.y, ai.facing, ai.flip, ai.tilt, markOf(by)?.ink ?? '#f6ecd4', ai.alpha * 0.75);
      continue;
    }
    this.drawRobot7Parts(c, sim, theme, ai.x, ai.y, ai.facing, ai.flip, ai.tilt, true, ai.alpha, ai.tint);
  }

  if (sim.celesteRespawn && this.look === 'theatre') {
    // Death: the strings are cut and the parts fall (see Stagehand). Return: a new one is let down.
    const cr = sim.celesteRespawn;
    const u = clamp(cr.timer / Math.max(0.01, cr.duration), 0, 1);
    if (cr.phase === 'reform') for (const pl of sim.players) handOfSim(sim).drawLowered(c, sim, isMp ? pl.x : cr.targetX, isMp ? pl.y : cr.targetY, pl.facing, cr.targetGravDir, u, pl);
    return;
  }
  if (sim.celesteRespawn) {
    const cr = sim.celesteRespawn;
    const p = sim.player;
    // Death freeze frame: for a few frames Nova is a white silhouette where she died.
    if (cr.phase === 'burst' && cr.timer < 0) {
      this.drawRobot7Parts(c, sim, theme, cr.deathX, cr.deathY, p.facing, p.visualFlip, p.tiltAngle, true, 1, '#ffffff', p);
      drawFxEventsWorld(c, sim);
      return;
    }
    // Signature Celeste 8-Orb Radial Scatter (burst) -> Implosion Reassembly (reform)
    const frac = clamp(cr.timer / Math.max(0.01, cr.duration), 0, 1);
    const easeOut = 1 - (1 - frac) * (1 - frac);
    const ox = cr.phase === 'burst' ? cr.deathX : cr.targetX;
    const oy = cr.phase === 'burst' ? cr.deathY : cr.targetY;
    const rad = cr.phase === 'burst' ? 6 + easeOut * 118 : 108 * (1 - easeOut);
    const orbColor = cr.phase === 'burst' ? '#ff5ca8' : '#38f9d7';

    c.save();
    if (cr.phase === 'reform' && frac > 0.55) {
      const a = (frac - 0.55) / 0.45;
      for (const pl of sim.players) {
        c.globalAlpha = a;
        this.drawRobot7Parts(c, sim, theme, pl.x, pl.y, pl.facing, cr.targetGravDir, 0, false, a, undefined, pl);
      }
    }
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 + (cr.phase === 'burst' ? frac * 1.15 : (1 - frac) * 1.85);
      const bx = ox + Math.cos(ang) * rad;
      const by = oy + Math.sin(ang) * rad;
      const sz = cr.phase === 'burst' ? 11 * (1 - frac * 0.45) : 5 + easeOut * 5.5;
      c.globalAlpha = cr.phase === 'burst' ? 0.92 * (1 - frac * 0.35) : 0.95;
      c.fillStyle = orbColor;
      c.beginPath();
      c.arc(bx, by, sz, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(bx, by, sz * 0.48, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    drawFxEventsWorld(c, sim);
    return;
  }

  for (const p of sim.players) {
    const mark = this.look === 'theatre' ? markOf(p) : null;
    if (this.look === 'theatre') {
      const hand = handOfSim(sim);
      if (p.bubbleRespawn) hand.drawWaiting(c, sim, p, mark);
      else if (p.teslaSurf && mark) drawSpark(c, 'theatre', p, mark, sim.worldTime);
      else if (p.teslaSurf) powersOf('theatre')!.current(c, p, sim.worldTime);
      else {
        // Out through the exit: she goes away to the back of the stage.
        const far = sim.victoryAscension ? 1 - 0.82 * clamp(sim.victoryAscension.timer / Math.max(0.01, sim.victoryAscension.dur), 0, 1) : 1;
        c.save();
        c.translate(p.x, p.y);
        c.scale(far, far);
        c.translate(-p.x, -p.y);
        hand.drawNova(c, sim, p, p.x, p.y, p.facing, p.visualFlip, p.tiltAngle, null, 1);
        c.restore();
        this.drawGravChargeCue(c, sim, p.x, p.y, p.visualFlip, p);
      }
      continue;
    }
    if (p.bubbleRespawn) {
      const b = p.bubbleRespawn;
      const bob = Math.sin(sim.worldTime * 5 + p.playerIndex) * 3;
      const bx = p.x;
      const by = p.y + bob;
      const pulse = 1 + Math.sin(sim.worldTime * 7) * 0.05;
      const col = tintOf(p) || '#38f9d7';

      // Curled miniature Nova suspended inside the rescue bubble
      c.save();
      c.translate(bx, by);
      c.scale(0.68, 0.68);
      c.translate(-bx, -by);
      this.drawRobot7Parts(c, sim, theme, bx, by, p.facing, 1, Math.sin(sim.worldTime * 3) * 0.08, false, 0.9, undefined, p);
      c.restore();

      // Translucent iridescent bubble shell
      c.save();
      const bg = c.createRadialGradient(bx - 8, by - 8, 3, bx, by, 26 * pulse);
      bg.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
      bg.addColorStop(0.7, `${col}26`);
      bg.addColorStop(1, `${col}88`);
      c.fillStyle = bg;
      c.beginPath();
      c.arc(bx, by, 26 * pulse, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = col;
      c.lineWidth = 2.4;
      c.stroke();

      // Specular crescent highlight
      c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      c.lineWidth = 2;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(bx, by, 19 * pulse, -Math.PI * 0.82, -Math.PI * 0.42);
      c.stroke();

      // Countdown progress ring (when timer > 0)
      if (!b.catchup && b.timer > 0) {
        const prog = clamp(b.timer / 2.2, 0, 1);
        c.strokeStyle = '#ffffff';
        c.globalAlpha = 0.72;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(bx, by, 31, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * (1 - prog));
        c.stroke();
      }
      c.restore();
    } else if (sim.victoryAscension) {
      const va = sim.victoryAscension;
      const u = clamp(va.timer / Math.max(0.01, va.dur), 0, 1);
      const px = sim.exitPoint.x;
      const py = sim.exitPoint.y - 52;
      c.save();
      c.strokeStyle = isMp ? tintOf(p) : theme.accent;
      c.globalAlpha = 0.85 * (1 - u * 0.4);
      c.lineWidth = 2.6;
      c.beginPath();
      c.arc(px, py, 36 * (1 - u * 0.7), u * 8, u * 8 + Math.PI * 1.5);
      c.stroke();
      c.translate(p.x, p.y);
      const sc = Math.max(0.15, 1 - u * 0.82);
      c.scale(sc, sc);
      c.rotate(u * Math.PI * 3.5);
      c.translate(-p.x, -p.y);
      this.drawRobot7Parts(c, sim, theme, p.x, p.y, p.facing, p.visualFlip, p.tiltAngle, false, 1 - u * 0.3, undefined, p);
      c.restore();
    } else {
      const tesla = updateTeslaForm(sim, p);
      if (p.teslaSurf) {
        drawTeslaCurrent(c, sim, tesla, p);
      } else {
        drawPlayerAura(c, p, theme, sim.worldTime, isMp, p.gravCharge > 0);
        const reform = teslaReformProgress(sim, tesla, p);
        if (reform < 1) {
          drawTeslaReform(c, sim, reform, (alpha, tint) =>
            this.drawRobot7Parts(c, sim, theme, p.x, p.y, p.facing, p.visualFlip, p.tiltAngle, tint !== undefined, alpha, tint, p),
            p
          );
        } else {
          const nova = (g: CanvasRenderingContext2D) => this.drawRobot7Parts(g, sim, theme, p.x, p.y, p.facing, p.visualFlip, p.tiltAngle, false, 1, undefined, p);
          if (SCENERY_ZONES.has(theme.id)) drawContour(c, p.x, p.y, '#0a1026', 2.2, nova);
          nova(c);
        }
      }
    }

    // Subtle P1..P4 identification tag above head in multiplayer
    if (isMp && !sim.victoryAscension) {
      const tagY = p.y - 44;
      const tag = `P${p.playerIndex + 1}`;
      const col = tintOf(p) || '#38f9d7';
      c.save();
      c.font = '800 10px "JetBrains Mono", monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = 'rgba(6, 10, 22, 0.86)';
      c.strokeStyle = col;
      c.lineWidth = 1.4;
      c.beginPath();
      c.roundRect(p.x - 13, tagY - 8, 26, 15, 4);
      c.fill();
      c.stroke();
      c.fillStyle = col;
      c.fillText(tag, p.x, tagY);
      c.restore();
    }
  }

  // Render live remote online multiplayer peers (WebSocket interpolated snapshots)
  if (this.remotePeers && this.remotePeers.length > 0) {
    for (const peer of this.remotePeers) {
      if (this.look === 'theatre') {
        const g = guestOf(sim, peer);
        if (peer.inBubble) handOfSim(sim).drawWaiting(c, sim, g, markOf(g));
        else handOfSim(sim).drawNova(c, sim, g, g.x, g.y, g.facing, g.visualFlip, g.tiltAngle, null, 1);
        continue;
      }
      const col = peer.colorHex || '#57d2ff';
      c.save();
      if (peer.inBubble) {
        c.fillStyle = `${col}33`;
        c.strokeStyle = col;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(peer.x, peer.y, 26, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      } else {
        const g = c.createRadialGradient(peer.x, peer.y, 4, peer.x, peer.y, 42);
        g.addColorStop(0, `${col}55`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(peer.x, peer.y, 42, 0, Math.PI * 2);
        c.fill();
      }
      c.translate(peer.x, peer.y);
      c.scale(peer.sx || 1, peer.sy || 1);
      c.translate(-peer.x, -peer.y);
      this.drawRobot7Parts(
        c,
        sim,
        theme,
        peer.x,
        peer.y,
        peer.facing,
        peer.visualFlip || 1,
        peer.tiltAngle || 0,
        peer.dashActive,
        peer.inBubble ? 0.8 : 0.94,
        col
      );
      c.restore();

      // Floating name tag above peer
      const tagY = peer.y - 44;
      const label = (peer.name || `P${peer.slotIndex + 1}`).slice(0, 14);
      c.save();
      c.font = '700 10px "JetBrains Mono", monospace';
      const tw = Math.max(28, c.measureText(label).width + 12);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = 'rgba(6, 10, 22, 0.88)';
      c.strokeStyle = col;
      c.lineWidth = 1.4;
      c.beginPath();
      c.roundRect(peer.x - tw * 0.5, tagY - 8, tw, 16, 4);
      c.fill();
      c.stroke();
      c.fillStyle = col;
      c.fillText(label, peer.x, tagY);

      if (peer.emote) {
        c.font = '700 14px sans-serif';
        c.fillStyle = '#ffffff';
        c.fillText(peer.emote, peer.x, tagY - 22);
      }
      c.restore();
    }
  }

  if (this.look !== 'theatre') drawFxEventsWorld(c, sim);
}
