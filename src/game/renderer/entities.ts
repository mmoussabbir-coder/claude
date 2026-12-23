// Entity drawing: player robot, enemies, crates, plates, platforms, pickups, checkpoints, doors.
// Methods of GravityRenderer, attached to its prototype in ../renderer.ts.

import { runAmount } from '../simulation/stride';
import { drawCritterStill } from './critters';
import { isCritter } from '../simulation/critters';
import { drawLetter } from './letters';
import { drawAnchor, drawAnchorRail } from './grapple';
import { ABILITY_LABELS, EnemyEntity, GameSimulation, PlayerState } from '../simulation';
import { drawAlarmA10, drawBlinkerB07, drawCoilW15, drawCutterC13, drawDroneD02, drawJumperJ04, drawLensL14, drawMagnetM11, drawMantaH12, drawParasiteP06, drawSentinelPrimeBoss, drawSentinelS04, drawShieldSH05, drawTurretT03 } from '../enemyRenderer';
import { drawHorizonZ22, drawLatticeF21, drawTetherX16 } from '../enemyRendererNew';
import { drawDredgeD30, drawGlaiveR29, drawPendulumV18, drawShooterR08 } from '../enemyRendererWave2';
import { AbilityKey, LevelData, Rotation, TILE_SIZE, WireType, ZoneTheme } from '../types';
import { PORT_D, PORT_L, PORT_R, PORT_U } from '../wiring';
import type { GravityRenderer } from '../renderer';
import { handOfSim } from './theatre/stage';
import { clamp } from './helpers';
import { A, artA, drawNovaA } from './artA';
import { tintOf } from './players';

export function drawDashCrystalVisual(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  active: boolean,
  rechargeProg: number,
  time: number,
  kind: 'dash' | 'gravity' = 'dash'
): void {
  if (kind === 'gravity') {
    this.drawGravityCrystalVisual(c, cx, cy, active, rechargeProg, time);
    return;
  }
  const bob = active ? Math.sin(time * 4.5 + cx * 0.03) * 4.5 : 0;
  c.save();
  c.translate(cx, cy + bob);

  if (active) {
    // Soft emerald-cyan energy aura
    const g = c.createRadialGradient(0, 0, 2, 0, 0, 26);
    g.addColorStop(0, 'rgba(56, 249, 215, 0.55)');
    g.addColorStop(1, 'rgba(56, 249, 215, 0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 26, 0, Math.PI * 2);
    c.fill();

    // Faceted diamond gem
    c.fillStyle = '#38f9d7';
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, -17);
    c.lineTo(13, 0);
    c.lineTo(0, 17);
    c.lineTo(-13, 0);
    c.closePath();
    c.fill();
    c.stroke();

    // Inner crystal core glint
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(0, -8);
    c.lineTo(6, 0);
    c.lineTo(0, 8);
    c.lineTo(-6, 0);
    c.closePath();
    c.fill();

    // Orbiting energy pip
    const oa = time * 3.6;
    c.fillStyle = '#a7ffeb';
    c.beginPath();
    c.arc(Math.cos(oa) * 18, Math.sin(oa) * 9, 2.4, 0, Math.PI * 2);
    c.fill();
  } else {
    // Faint wireframe silhouette + circular recharge arc
    c.strokeStyle = 'rgba(56, 249, 215, 0.35)';
    c.lineWidth = 1.6;
    c.setLineDash([4, 3]);
    c.beginPath();
    c.moveTo(0, -15);
    c.lineTo(11, 0);
    c.lineTo(0, 15);
    c.lineTo(-11, 0);
    c.closePath();
    c.stroke();
    c.setLineDash([]);

    c.strokeStyle = '#38f9d7';
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(0, 0, 18, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * clamp(rechargeProg, 0, 1));
    c.stroke();
  }
  c.restore();
}

export function drawZipTrackVisual(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  curX: number,
  curY: number,
  w: number,
  h: number,
  rot: Rotation,
  state: 'idle' | 'zip' | 'pause' | 'return',
  time: number
): void {
  c.save();
  // 1. Industrial steel guide rail between start & end
  c.strokeStyle = 'rgba(138, 165, 224, 0.35)';
  c.lineWidth = 8;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(startX, startY);
  c.lineTo(endX, endY);
  c.stroke();

  c.strokeStyle = state === 'zip' ? '#ffd166' : '#57d2ff';
  c.lineWidth = 2.2;
  c.setLineDash([8, 6]);
  c.lineDashOffset = state === 'zip' ? -time * 180 : 0;
  c.beginPath();
  c.moveTo(startX, startY);
  c.lineTo(endX, endY);
  c.stroke();
  c.setLineDash([]);

  // End-stop anchor hubs
  for (const [ax, ay, isEnd] of [
    [startX, startY, false],
    [endX, endY, true],
  ] as const) {
    c.fillStyle = '#0d1428';
    c.strokeStyle = isEnd ? '#ffb703' : '#57d2ff';
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(ax, ay, isEnd ? 8 : 6, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  // 2. Motorized Zip-Block carriage
  c.translate(curX, curY);
  const activeCol = state === 'zip' ? '#ffd166' : state === 'pause' ? '#ff6b9d' : '#38f9d7';

  // Thruster flare behind carriage while zipping
  if (state === 'zip') {
    c.save();
    c.rotate(rot * Math.PI * 0.5);
    c.fillStyle = '#ffb703';
    c.beginPath();
    c.moveTo(-w * 0.5, -12);
    c.lineTo(-w * 0.5 - 24 - Math.sin(time * 60) * 6, 0);
    c.lineTo(-w * 0.5, 12);
    c.closePath();
    c.fill();
    c.restore();
  }

  c.fillStyle = '#141d38';
  c.strokeStyle = activeCol;
  c.lineWidth = 2.6;
  c.beginPath();
  c.roundRect(-w * 0.5, -h * 0.5, w, h, 8);
  c.fill();
  c.stroke();

  // Top traction grip strip
  c.fillStyle = activeCol;
  c.fillRect(-w * 0.5 + 8, -h * 0.5, w - 16, 4);

  // Directional chevron in center (0=►, 1=▼, 2=◄, 3=▲)
  c.save();
  c.rotate(rot * Math.PI * 0.5);
  c.strokeStyle = '#ffffff';
  c.lineWidth = 2.8;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-6, -8);
  c.lineTo(7, 0);
  c.lineTo(-6, 8);
  c.stroke();
  c.restore();

  c.restore();
}

export function drawGrappleNodeVisual(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
  active: boolean,
  inRange: boolean
): void {
  const col = active ? '#38f9d7' : inRange ? '#8affc8' : '#ffd166';
  c.save();
  c.translate(cx, cy);

  // Subtle range indicator halo when Nova is in tether reach
  if (inRange || active) {
    c.strokeStyle = col;
    c.globalAlpha = active ? 0.65 : 0.32 + Math.sin(time * 8) * 0.12;
    c.lineWidth = active ? 2.4 : 1.6;
    c.beginPath();
    c.arc(0, 0, 26 + Math.sin(time * 7) * 2.5, 0, Math.PI * 2);
    c.stroke();
    c.globalAlpha = 1;
  }

  // Counter-rotating magnetic lock brackets
  c.save();
  c.rotate(time * (active ? 4.5 : 1.6));
  c.strokeStyle = col;
  c.lineWidth = 2.4;
  for (let k = 0; k < 4; k++) {
    c.rotate(Math.PI * 0.5);
    c.beginPath();
    c.arc(0, 0, 17, -0.35, 0.35);
    c.stroke();
  }
  c.restore();

  // Inner magnetic anchor ring + core
  c.fillStyle = '#0e1630';
  c.strokeStyle = col;
  c.lineWidth = 2.2;
  c.beginPath();
  c.arc(0, 0, 11, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(0, 0, active ? 5 : 3.6, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

/* =========================================================================
   UNIFIED STUDIO ENEMY DISPATCHER (PASS 3 SOLID & PASS 5 EMISSIVE BLOOM)
   Delegates 1-to-1 to enemyRenderer.ts with exact emissiveOnly parity
   ========================================================================= */
export function drawEnemyEntity(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  e: EnemyEntity,
  worldTime: number,
  emissiveOnly: boolean,
  alpha = 1
): void {
  if (e.kind === 'blinker') {
    if (!emissiveOnly && e.alive && e.state === 'telegraph') {
      const nxt = e.anchors[e.nextAnchorIdx];
      c.save();
      c.strokeStyle = '#e879f9';
      c.globalAlpha = 0.65;
      c.lineWidth = 1.6;
      c.setLineDash([7, 6]);
      c.lineDashOffset = -worldTime * 64;
      c.beginPath();
      c.moveTo(e.x, e.y);
      c.lineTo(nxt.x, nxt.y);
      c.stroke();
      c.setLineDash([]);
      c.restore();
      drawBlinkerB07(c, nxt.x, nxt.y, worldTime, 0, 0.72, true, 0, false);
    }
    drawBlinkerB07(c, e.x, e.y, worldTime, e.vulnTimer, alpha, false, e.hitFlash, emissiveOnly);
  } else if (e.kind === 'shooter') {
    drawShooterR08(
      c,
      {
        x: e.x,
        floorY: e.floorY,
        facing: e.facing,
        alive: e.alive,
        state: e.state,
        hoverY: e.shooterHoverY,
        bodyPitch: e.shooterBodyPitch,
        aimPitch: e.shooterAimPitch,
        shellSplit: e.shooterShellSplit,
        railRecoil: e.shooterRailRecoil,
        railSpread: e.shooterRailSpread,
        railEnergy: e.shooterRailEnergy,
        railFlash: e.shooterRailFlash,
        coolingTimer: e.shooterCoolingTimer,
        coolingMix: e.shooterCoolingMix,
        gazeX: e.shooterGazeX,
        gazeY: e.shooterGazeY,
        slitNarrow: e.shooterSlitNarrow,
        eyeFlare: e.shooterEyeFlare,
        blinkTimer: e.shooterBlinkTimer,
        hitFlash: e.hitFlash,
        chromaticTimer: e.shooterChromaticTimer,
        cushionMagenta: e.shooterCushionMagenta,
        laserStart: e.shooterLaserStart,
        laserEnd: e.shooterLaserEnd,
        hp: e.hp,
        maxHp: e.maxHp,
        bolts: e.shooterBolts,
        muzzleRings: e.shooterRings,
        coolMist: e.shooterMist,
      },
      worldTime,
      emissiveOnly
    );
  } else if (e.kind === 'parasite') {
    drawParasiteP06(c, e.x, e.y, worldTime, e.hitFlash, e.alive, emissiveOnly);
  } else if (e.kind === 'sentinel') {
    drawSentinelS04(c, e.x, e.y, e.facing, worldTime, e.hitFlash, emissiveOnly);
  } else if (e.kind === 'drone') {
    drawDroneD02(c, e.x, e.y, e.facing, worldTime, e.hitFlash, e.alive, emissiveOnly);
  } else if (e.kind === 'turret') {
    drawTurretT03(
      c,
      e.x,
      e.y,
      e.aimAngle,
      worldTime,
      e.hp,
      e.alive && e.state === 'telegraph',
      e.chargeAmt,
      e.recoil,
      e.hitFlash,
      e.rotation,
      emissiveOnly
    );
  } else if (e.kind === 'jumper') {
    drawJumperJ04(
      c,
      e.x,
      e.y,
      e.facing,
      worldTime,
      e.scaleX,
      e.scaleY,
      e.chargeAmt,
      e.launchRibbonAlpha,
      e.hitFlash,
      emissiveOnly
    );
  } else if (e.kind === 'shield') {
    drawShieldSH05(
      c,
      e.x,
      e.y,
      e.facing,
      worldTime,
      e.aegisPower,
      e.blockRipple,
      e.blockFlash,
      e.hitFlash,
      emissiveOnly
    );
  } else if (e.kind === 'alarm') {
    drawAlarmA10(
      c,
      e.x,
      e.y,
      e.aimAngle,
      worldTime,
      e.shellOpen,
      e.rotorAngle,
      e.state,
      e.hitFlash,
      emissiveOnly
    );
  } else if (e.kind === 'magnet') {
    drawMagnetM11(
      c,
      e.x,
      e.y,
      worldTime,
      e.shellOpen,
      e.rotorAngle,
      e.ringAngle2,
      e.state,
      e.hitFlash,
      emissiveOnly
    );
  } else if (e.kind === 'manta') {
    drawMantaH12(
      c,
      e.x,
      e.y,
      e.facing,
      worldTime,
      e.wingSpread,
      e.state,
      e.spine,
      e.breachTarget,
      e.hitFlash,
      emissiveOnly
    );
  } else if (e.kind === 'cutter') {
    drawCutterC13(
      c,
      e.x,
      e.y,
      e.surface,
      worldTime,
      e.state,
      e.bladeAngle,
      e.bladeSpread,
      e.shellOpen,
      e.ribbon,
      e.slashTarget,
      e.hitFlash,
      emissiveOnly
    );
  } else if (e.kind === 'lens') {
    drawLensL14(
      c,
      e.x,
      e.y,
      worldTime,
      e.state,
      e.shellOpen,
      e.mirrors,
      e.beamSegments,
      e.hitFlash,
      emissiveOnly,
      e.aimLocked
    );
  } else if (e.kind === 'coil') {
    drawCoilW15(
      c,
      e.coilSegs,
      worldTime,
      e.state,
      e.ribbon,
      e.strikeTarget,
      e.hitFlash,
      emissiveOnly,
      e.aimLocked
    );
  } else if (e.kind === 'tether') {
    drawTetherX16(
      c,
      {
        nodes: e.tetherNodes,
        cordActive: e.tetherCordActive,
        tension: e.tetherTension,
        state: e.state,
        hp: e.hp,
        maxHp: e.maxHp,
        hitFlash: e.hitFlash,
        whips: e.tetherWhips,
        sweepRibbon: e.tetherSweepRibbon,
        cutStartA: e.tetherCutStartA,
        cutStartB: e.tetherCutStartB,
        cutEndA: e.tetherCutEndA,
        cutEndB: e.tetherCutEndB,
        waveProg: e.tetherWaveProg,
        waveFrom: e.tetherWaveFrom,
      },
      worldTime,
      emissiveOnly
    );
  } else if (e.kind === 'lattice') {
    drawLatticeF21(
      c,
      {
        shards: e.latticeShards,
        relayIdx: e.latticeRelayIdx,
        relayJump: e.latticeJump,
        formation: e.latticeFormation,
        phase: e.latticePhase,
        tethers: e.latticeTethers,
        hitFlash: e.hitFlash,
      },
      worldTime,
      emissiveOnly
    );
  } else if (e.kind === 'horizon') {
    drawHorizonZ22(
      c,
      {
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        state: e.state,
        fieldR: e.horizonFieldR,
        gateAngle: e.horizonGateAngle,
        gateHalfSpan: e.horizonGateHalfSpan,
        outerRot: e.horizonOuterRot,
        innerRot: e.horizonInnerRot,
        ringExpand: e.horizonRingExpand,
        invertedTimer: e.horizonInvertedTimer,
        telegraphProg: e.horizonTelegraphProg,
        slingshotFlash: e.horizonSlingshotFlash,
        gateLocked: e.state === 'telegraph' || e.horizonGateLockedTimer > 0,
        hitFlash: e.hitFlash,
        blades: e.horizonBlades,
      },
      worldTime,
      emissiveOnly
    );
  } else if (e.kind === 'pendulum') {
    drawPendulumV18(
      c,
      {
        x: e.x,
        pivotY: e.pendPivotY,
        ceilY: e.pendCeilY,
        floorY: e.floorY,
        railMinX: e.pendRailMinX,
        railMaxX: e.pendRailMaxX,
        baseArmLen: e.pendBaseArmLen,
        armStretch: e.pendArmStretch,
        theta: e.pendTheta,
        torsionBend: e.pendTorsionBend,
        sweepDir: e.pendSweepDir,
        state: e.state,
        zenithProgress: e.pendZenithDur > 0 ? clamp(1 - e.timer / e.pendZenithDur, 0, 1) : 0,
        cowlLift: e.pendCowlLift,
        clutchDrop: e.pendClutchDrop,
        coreExposure: e.pendCoreExposure,
        opticTrack: e.pendOpticTrack,
        opticTight: e.pendOpticTight,
        pivotOx: e.pendPivotOx,
        pivotOy: e.pendPivotOy,
        pivotRipple: e.pendPivotRipple,
        bobRipple: e.pendBobRipple,
        bobVib: e.pendBobVib,
        perturbTimer: e.pendPerturbTimer,
        chromaticTimer: e.pendChromaticTimer,
        shiver: e.pendShiver,
        hitFlash: e.hitFlash,
        hp: e.hp,
        maxHp: e.maxHp,
        sweepVeil: e.pendSweepVeil,
        shockwaves: e.pendShockwaves,
        steamWisps: e.pendSteamWisps,
      },
      worldTime,
      emissiveOnly
    );
  } else if (e.kind === 'glaive') {
    drawGlaiveR29(
      c,
      {
        x: e.x,
        y: e.y,
        facing: e.facing,
        gDir: e.surface,
        armed: e.glaiveArmed,
        cradleSpread: e.glaiveCradleSpread,
        lean: e.glaiveLean,
        lookY: e.glaiveLookY,
        charge: e.glaiveCharge,
        critFlash: e.glaiveCritFlash,
        hitFlash: e.hitFlash,
        hp: e.hp,
        maxHp: e.maxHp,
        boomerangs: e.glaiveBoomerangs,
        darts: e.glaiveDarts,
      },
      worldTime,
      emissiveOnly
    );
  } else if (e.kind === 'dredge') {
    drawDredgeD30(
      c,
      {
        x: e.x,
        y: e.y,
        angle: e.dredgeAngle,
        flipY: e.dredgeFlipY,
        surface: e.surface,
        surfaceY: e.dredgeSurfaceY,
        state: e.state,
        tailWag: e.dredgeTailWag,
        finFlare: e.dredgeFinFlare,
        telegraphX: e.dredgeTelegraphX,
        telegraphProgress: e.dredgeTelegraphMax > 0 ? clamp(1 - e.timer / e.dredgeTelegraphMax, 0, 1) : 0,
        freezeTimer: e.dredgeFreezeTimer,
        freezeMax: e.dredgeFreezeMax,
        critFlash: e.dredgeCritFlash,
        hitFlash: e.hitFlash,
        hp: e.hp,
        maxHp: e.maxHp,
        trailPts: e.dredgeTrail,
        mines: e.dredgeMines,
        splashWaves: e.dredgeSplashWaves,
        crossBlasts: e.dredgeCrossBlasts,
      },
      worldTime,
      emissiveOnly
    );
  } else if (e.kind === 'boss') {
    drawSentinelPrimeBoss(
      c,
      e.x,
      e.y,
      e.floorY,
      worldTime,
      e.shellOpen,
      e.rotorAngle,
      e.pylonSpread,
      e.overdrive,
      e.state,
      e.beamAngle,
      e.beamTelegraph,
      e.beamActive,
      e.hitFlash,
      emissiveOnly,
      e.bossPylonTargets
    );
  }
}

export function drawCarriedTubeAndGhost(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  sim: GameSimulation,
  theme: ZoneTheme,
  player: PlayerState = sim.player
): void {
  const p = player;
  const carried = p.carriedTube;
  if (!carried) return;
  const ghost = p.tubeGhost;

  const hackedActor =
    p.hackedEnemyId !== null
      ? sim.enemies.find((en) => en.id === p.hackedEnemyId && en.alive) ?? null
      : null;
  const anchorX = hackedActor ? hackedActor.x : p.x;
  const anchorY = hackedActor ? hackedActor.y : p.y;
  const anchorFacing = hackedActor ? hackedActor.facing || 1 : p.facing;
  const anchorFlip = hackedActor ? (hackedActor.surface === -1 ? -1 : 1) : p.visualFlip;

  // 1. Floating Magnetic Cradle beside Nova or the actively piloted hacked enemy
  const cradleX = anchorX + anchorFacing * 32;
  const cradleY = anchorY - 16 * anchorFlip + Math.sin(sim.worldTime * 6.5) * 3.5;

  c.save();
  // Subtle magnetic tether beam from active actor to cradle
  c.strokeStyle = '#57d2ff';
  c.globalAlpha = 0.52;
  c.lineWidth = 1.8;
  c.setLineDash([5, 4]);
  c.lineDashOffset = -sim.worldTime * 48;
  c.beginPath();
  c.moveTo(anchorX + anchorFacing * 8, anchorY - 2 * anchorFlip);
  c.lineTo(cradleX, cradleY);
  c.stroke();
  c.setLineDash([]);

  // Cradle magnetic halo
  c.globalAlpha = 0.72;
  c.strokeStyle = '#38f9d7';
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(cradleX, cradleY, 17 + Math.sin(sim.worldTime * 8) * 1.4, 0, Math.PI * 2);
  c.stroke();

  // Compact preview of carried tube or Capacitor inside the magnetic cradle
  c.save();
  c.translate(cradleX, cradleY);
  c.scale(0.42, 0.42);
  c.globalAlpha = 0.95;
  if (carried.wireType === WireType.CAPACITOR) {
    const ch = clamp(carried.charge ?? 0, 0, 1);
    c.fillStyle = theme.wallCore;
    c.strokeStyle = ch > 0.01 ? '#38f9d7' : theme.wallEdge;
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(-20, -22, 40, 44, 6);
    c.fill();
    c.stroke();
    const fh = 34 * ch;
    c.fillStyle = '#38f9d7';
    c.fillRect(-12, 17 - fh, 24, fh);
  } else {
    this.drawElectricTubeCell(
      c,
      0,
      0,
      carried.wireType,
      carried.rotation,
      true,
      sim.worldTime,
      theme,
      false
    );
  }
  c.restore();
  c.restore();

  // 2. Holographic Grid-Snap Ghost at target cell
  if (!ghost) return;
  const gx = ghost.col * TILE_SIZE;
  const gy = ghost.row * TILE_SIZE;
  const gcx = gx + TILE_SIZE * 0.5;
  const gcy = gy + TILE_SIZE * 0.5;
  const ghostCol = !ghost.valid ? '#ff3e7f' : ghost.wouldEnergize ? '#38f9d7' : '#57d2ff';

  c.save();
  // Tether from cradle to holographic target cell
  c.strokeStyle = ghostCol;
  c.globalAlpha = ghost.valid ? 0.34 : 0.22;
  c.lineWidth = 1.6;
  c.setLineDash([7, 5]);
  c.lineDashOffset = -sim.worldTime * 60;
  c.beginPath();
  c.moveTo(cradleX, cradleY);
  c.lineTo(gcx, gcy);
  c.stroke();
  c.setLineDash([]);

  // Translucent target tile fill
  c.fillStyle = !ghost.valid
    ? 'rgba(255, 62, 127, 0.14)'
    : ghost.wouldEnergize
    ? 'rgba(56, 249, 215, 0.16)'
    : 'rgba(87, 210, 255, 0.13)';
  c.fillRect(gx + 2, gy + 2, TILE_SIZE - 4, TILE_SIZE - 4);

  // Corner magnetic lock brackets
  const bLen = 12;
  const pad = 3;
  c.strokeStyle = ghostCol;
  c.globalAlpha = 0.92;
  c.lineWidth = 2.2;
  c.beginPath();
  // Top-left
  c.moveTo(gx + pad, gy + pad + bLen);
  c.lineTo(gx + pad, gy + pad);
  c.lineTo(gx + pad + bLen, gy + pad);
  // Top-right
  c.moveTo(gx + TILE_SIZE - pad - bLen, gy + pad);
  c.lineTo(gx + TILE_SIZE - pad, gy + pad);
  c.lineTo(gx + TILE_SIZE - pad, gy + pad + bLen);
  // Bottom-right
  c.moveTo(gx + TILE_SIZE - pad, gy + TILE_SIZE - pad - bLen);
  c.lineTo(gx + TILE_SIZE - pad, gy + TILE_SIZE - pad);
  c.lineTo(gx + TILE_SIZE - pad - bLen, gy + TILE_SIZE - pad);
  // Bottom-left
  c.moveTo(gx + pad + bLen, gy + TILE_SIZE - pad);
  c.lineTo(gx + pad, gy + TILE_SIZE - pad);
  c.lineTo(gx + pad, gy + TILE_SIZE - pad - bLen);
  c.stroke();

  // Holographic preview inside target cell
  c.save();
  c.globalAlpha = ghost.valid ? 0.8 : 0.4;
  if (carried.wireType === WireType.CAPACITOR) {
    const ch = clamp(carried.charge ?? 0, 0, 1);
    c.save();
    c.translate(gcx, gcy);
    c.fillStyle = theme.wallCore;
    c.strokeStyle = ch > 0.01 ? '#38f9d7' : theme.wallEdge;
    c.lineWidth = 2.6;
    c.beginPath();
    c.roundRect(-20, -22, 40, 44, 6);
    c.fill();
    c.stroke();
    const fh = 34 * ch;
    c.fillStyle = '#38f9d7';
    c.fillRect(-12, 17 - fh, 24, fh);
    c.restore();
  } else {
    this.drawElectricTubeCell(
      c,
      gcx,
      gcy,
      carried.wireType,
      carried.rotation,
      ghost.valid && ghost.wouldEnergize,
      sim.worldTime,
      theme,
      false
    );
  }
  c.restore();

  // Glowing port-alignment snap indicators on each aligned socket border
  if (ghost.valid && ghost.alignedMask) {
    const snapDirs: Array<[number, number, number]> = [
      [PORT_U, 0, -TILE_SIZE * 0.5],
      [PORT_R, TILE_SIZE * 0.5, 0],
      [PORT_D, 0, TILE_SIZE * 0.5],
      [PORT_L, -TILE_SIZE * 0.5, 0],
    ];
    for (const [bit, dx, dy] of snapDirs) {
      if ((ghost.alignedMask & bit) === 0) continue;
      const sx = gcx + dx;
      const sy = gcy + dy;
      c.fillStyle = ghost.wouldEnergize ? '#38f9d7' : '#80eaff';
      c.beginPath();
      c.arc(sx, sy, 5.2 + Math.sin(sim.worldTime * 11) * 1.1, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(sx, sy, 2.2, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Crisp action pill above the ghost cell
  const isCap = carried.wireType === WireType.CAPACITOR;
  const pct = Math.round((carried.charge ?? 0) * 100);
  const label = !ghost.valid
    ? 'BLOCKED'
    : isCap
    ? carried.viaMouse
      ? ghost.wouldEnergize
        ? `DROP · LINK (${pct}%)`
        : `DROP · ${pct}%`
      : ghost.wouldEnergize
      ? `[G] SNAP · ${pct}%`
      : `[G] PLACE · ${pct}%`
    : carried.viaMouse
    ? ghost.wouldEnergize
      ? 'DROP · LINK READY'
      : 'DROP · [R-CLICK] ROT'
    : ghost.wouldEnergize
    ? '[G] SNAP LINK · [C] ROT'
    : '[G] PLACE · [C] ROTATE';
  const pillW = Math.max(110, label.length * 6.8 + 18);
  const fy = gy - 14 + Math.sin(sim.worldTime * 6) * 2;
  c.fillStyle = 'rgba(8, 13, 30, 0.94)';
  c.strokeStyle = ghostCol;
  c.lineWidth = 1.5;
  c.beginPath();
  c.roundRect(gcx - pillW * 0.5, fy - 11, pillW, 21, 6);
  c.fill();
  c.stroke();
  c.fillStyle = ghost.valid ? '#eafffb' : '#ffd1e2';
  c.font = '700 10px monospace';
  c.textAlign = 'center';
  c.fillText(label, gcx, fy + 3);

  c.restore();
}

export function drawExitPortal(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  worldTime: number,
  theme: ZoneTheme,
  live: boolean
): void {
  c.save();
  c.translate(x, floorY - 52);
  c.fillStyle = theme.wallCore;
  c.strokeStyle = theme.wallLip;
  c.lineWidth = 2.5;
  c.beginPath();
  c.roundRect(-34, 40, 68, 12, 4);
  c.fill();
  c.stroke();

  c.save();
  c.rotate(worldTime * 1.4);
  c.strokeStyle = live ? theme.accent : '#434f8a';
  c.lineWidth = 6;
  c.setLineDash([18, 10]);
  c.beginPath();
  c.arc(0, 0, 35, 0, Math.PI * 2);
  c.stroke();
  c.restore();

  const vg = c.createRadialGradient(0, 0, 3, 0, 0, 28);
  vg.addColorStop(0, '#ffffff');
  vg.addColorStop(0.5, live ? theme.accent : 'rgba(75, 89, 165, 0.45)');
  vg.addColorStop(1, 'rgba(19, 24, 48, 0.1)');
  c.fillStyle = vg;
  c.beginPath();
  c.arc(0, 0, 27 + Math.sin(worldTime * 4) * 2, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

export function drawRobot7Parts(this: GravityRenderer,
  c: CanvasRenderingContext2D,
  sim: GameSimulation,
  theme: ZoneTheme,
  x: number,
  y: number,
  facing: number,
  vFlip: number,
  tilt: number,
  isGhost: boolean,
  ghostAlpha: number,
  tint?: string,
  player?: PlayerState
): void {
  const p = player ?? sim.player;
  if (this.look === 'theatre') {
    handOfSim(sim).drawNova(c, sim, p, x, y, facing, vFlip, tilt, isGhost ? (tint ?? '#f6ecd4') : null, isGhost ? ghostAlpha : 1);
    return;
  }
  drawRobotBody.call(this, c, sim, theme, x, y, facing, vFlip, tilt, isGhost, ghostAlpha, tint, p);
  // Precision worlds: show the held gravity charge next to Nova.
  if (!isGhost && sim.level.precision && sim.level.abilities.gravityFlip) this.drawGravChargeCue(c, sim, x, y, vFlip, p);
}

function drawRobotBody(this: GravityRenderer,
  c: CanvasRenderingContext2D,
  sim: GameSimulation,
  theme: ZoneTheme,
  x: number,
  y: number,
  facing: number,
  vFlip: number,
  tilt: number,
  isGhost: boolean,
  ghostAlpha: number,
  tint?: string,
  player?: PlayerState
): void {
  const p = player ?? sim.player;
  if (artA.enabled) {
    drawNovaA(this, c, sim, x, y, facing, vFlip, tilt, isGhost, ghostAlpha, tint, p);
    return;
  }
  const isJumpingAnim = !isGhost && p.jumpAnimTimer > 0 && p.dashTimer <= 0;
  const isDblJumpAnim = !isGhost && p.doubleJumpAnimTimer > 0 && p.dashTimer <= 0;
  const jumpProg = isJumpingAnim ? clamp(1 - p.jumpAnimTimer / 0.30, 0, 1) : 0;
  const dblProg = isDblJumpAnim ? clamp(1 - p.doubleJumpAnimTimer / 0.44, 0, 1) : 0;
  const dblEase = isDblJumpAnim ? 1 - Math.pow(1 - dblProg, 2.2) : 0;
  const extraRot = isDblJumpAnim
    ? dblEase * Math.PI * 2
    : isJumpingAnim
    ? -0.11 * (1 - jumpProg)
    : p.pushingCrate
    ? 0.14
    : p.skidding
    ? -0.16
    : p.state === 'jump'
    ? -0.05
    : p.state === 'fall'
    ? 0.04
    : 0;

  c.save();
  c.translate(x, y);
  c.scale(facing * (isGhost ? 1 : p.sx), vFlip * (isGhost ? 1 : p.sy));
  c.rotate(tilt + extraRot);

  if (isGhost) c.globalAlpha = ghostAlpha;
  else if (p.invuln > 0 && Math.floor(sim.worldTime * 18) % 2 === 0) c.globalAlpha = 0.45;

  // Double-Jump holographic boost halo & thruster arc behind Nova
  if (isDblJumpAnim) {
    const fade = 1 - dblProg;
    const haloR = 20 + dblProg * 15;
    c.save();
    c.globalAlpha = 0.78 * fade;
    c.strokeStyle = '#57d2ff';
    c.lineWidth = 2.6 * (0.4 + 0.6 * fade);
    c.beginPath();
    c.arc(0, 0, haloR, -0.4, Math.PI * 1.25);
    c.stroke();
    c.strokeStyle = '#8affc8';
    c.lineWidth = 1.6 * fade;
    c.beginPath();
    c.arc(0, 0, haloR - 4, Math.PI * 0.4, Math.PI * 1.85);
    c.stroke();
    c.restore();
  }

  const runSin = p.state === 'run' ? Math.sin(p.runCycle) : 0;
  const runCos = p.state === 'run' ? Math.cos(p.runCycle) : 0;
  const bob =
    p.state === 'idle'
      ? Math.sin(sim.worldTime * 3.8) * 1.4
      : p.state === 'zerog'
      ? Math.sin(sim.worldTime * 2.8) * 2.5
      : 0;

  const isMp = sim.players.length > 1;
  const hullCol = isGhost ? (tint ?? theme.accent) : p.hitFlash > 0 ? '#ffffff' : '#e6f2ff';
  const shadeCol = isGhost ? (tint ?? '#4be3b2') : '#899bc9';
  const darkCol = isGhost ? (tint ?? '#2a8f7a') : '#1d2448';
  const baseAccent = isMp ? tintOf(p) : theme.accent;
  const accent = isGhost && tint ? tint : p.freezeTimer > 0 ? '#7ff0ff' : p.slowTimer > 0 ? '#c4b5fd' : baseAccent;
  const bootFlame = isDblJumpAnim
    ? (1 - dblProg) * (11 + Math.sin(sim.worldTime * 55) * 3)
    : isJumpingAnim
    ? (1 - jumpProg) * (9.5 + Math.sin(sim.worldTime * 52) * 2.5)
    : 0;

  const drawLimb = (ox: number, oy: number, a1: number, a2: number, l1: number, l2: number, w: number, withFlame = false) => {
    c.save();
    c.translate(ox, oy);
    c.rotate(a1);
    c.fillStyle = darkCol;
    c.beginPath();
    c.roundRect(-w * 0.5, -2, w, l1 + 3, 3);
    c.fill();
    c.translate(0, l1);
    c.rotate(a2);
    c.fillStyle = shadeCol;
    c.beginPath();
    c.roundRect(-w * 0.5 - 0.5, -2, w + 1, l2 + 3, 3);
    c.fill();
    if (withFlame && bootFlame > 0.8) {
      c.fillStyle = isDblJumpAnim ? '#57d2ff' : accent;
      c.beginPath();
      c.moveTo(-2.8, l2 + 1);
      c.lineTo(2.8, l2 + 1);
      c.lineTo(0, l2 + 2 + bootFlame);
      c.closePath();
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(-1.3, l2 + 1);
      c.lineTo(1.3, l2 + 1);
      c.lineTo(0, l2 + 1.5 + bootFlame * 0.52);
      c.closePath();
      c.fill();
    }
    c.restore();
  };

  // Jetpack
  c.fillStyle = darkCol;
  c.beginPath();
  c.roundRect(-14, -5 + bob, 6, 14, 2);
  c.fill();
  if (!isGhost && (p.thrusterOn || isJumpingAnim || isDblJumpAnim)) {
    const fl = p.thrusterOn
      ? 9 + Math.sin(sim.worldTime * 42) * 4
      : isDblJumpAnim
      ? (1 - dblProg) * (13 + Math.sin(sim.worldTime * 60) * 3)
      : (1 - jumpProg) * (8 + Math.sin(sim.worldTime * 48) * 2.5);
    if (fl > 0.8) {
      c.fillStyle = isDblJumpAnim ? '#57d2ff' : accent;
      c.beginPath();
      c.moveTo(-14, 7 + bob);
      c.lineTo(-9, 7 + bob);
      c.lineTo(-11.5, 9 + fl + bob);
      c.closePath();
      c.fill();
    }
  }

  // Dynamic posture angles across idle, run, push, skid, jump, double-jump flip, fall, dash, zero-G
  const dblTuck = isDblJumpAnim ? Math.sin(dblProg * Math.PI) : 0;
  const jumpArc = isJumpingAnim ? Math.sin(jumpProg * Math.PI) : 0;
  const jumpRise = isJumpingAnim ? 1 - jumpProg : 0;

  let bArm = 0.14;
  let fArm = -0.1;
  let bLeg = 0.05;
  let bKnee = 0;
  let fLeg = -0.05;
  let fKnee = 0;

  if (p.state === 'zerog') {
    bArm = -0.45;
    fArm = 0.32;
    bLeg = 0.35;
    bKnee = 0.48;
    fLeg = -0.18;
    fKnee = 0.35;
  } else if (isDblJumpAnim) {
    bArm = -0.35 - dblTuck * 0.92;
    fArm = -0.25 - dblTuck * 0.85;
    bLeg = 0.25 + dblTuck * 0.55;
    bKnee = 0.45 + dblTuck * 0.85;
    fLeg = -0.15 + dblTuck * 0.50;
    fKnee = 0.45 + dblTuck * 0.85;
  } else if (isJumpingAnim) {
    bArm = 0.58 * (0.4 + 0.6 * jumpRise);
    fArm = -0.84 * (0.4 + 0.6 * jumpRise);
    bLeg = 0.22 + 0.42 * jumpRise;
    bKnee = 0.28 + jumpArc * 0.34;
    fLeg = -0.60 * (0.45 + 0.55 * jumpArc);
    fKnee = 0.92 * (0.5 + 0.5 * jumpArc);
  } else if (p.pushingCrate) {
    bArm = -1.25;
    fArm = -1.18;
    bLeg = runSin * 0.65 + 0.35;
    bKnee = 0.32;
    fLeg = -runSin * 0.65 - 0.15;
    fKnee = 0.42;
  } else if (p.skidding) {
    bArm = 0.52;
    fArm = -0.42;
    bLeg = -0.48;
    bKnee = 0.45;
    fLeg = 0.28;
    fKnee = 0.25;
  } else if (p.state === 'run') {
    const go = 0.5 + 0.5 * runAmount(p.vx);
    bArm = -runSin * 0.72 * go;
    fArm = runSin * 0.75 * go;
    bLeg = runSin * 0.85 * go;
    bKnee = Math.max(0, -runCos * 0.7 * go);
    fLeg = -runSin * 0.85 * go;
    fKnee = Math.max(0, runCos * 0.7 * go);
  } else if (p.state === 'dash') {
    bArm = 0.65;
    fArm = -1.1;
    bLeg = 0.52;
    bKnee = 0.25;
    fLeg = -0.35;
    fKnee = 0.55;
  } else if (p.state === 'jump') {
    bArm = 0.44;
    fArm = -0.62;
    bLeg = 0.26;
    bKnee = 0.36;
    fLeg = -0.38;
    fKnee = 0.72;
  } else if (p.state === 'fall') {
    bArm = -0.52;
    fArm = -0.45;
    bLeg = 0.18;
    bKnee = 0.22;
    fLeg = -0.18;
    fKnee = 0.28;
  }

  drawLimb(-5, -2 + bob, bArm, p.pushingCrate ? -0.15 : -0.35, 8, 8, 5);
  drawLimb(-4, 9 + bob * 0.5, bLeg, bKnee, 8, 8, 6, true);

  // Torso
  c.fillStyle = hullCol;
  c.beginPath();
  c.roundRect(-10, -6 + bob, 20, 17, 6);
  c.fill();
  c.fillStyle = darkCol;
  c.beginPath();
  c.roundRect(-6, -2 + bob, 13, 9, 3);
  c.fill();
  if (!isGhost) {
    c.fillStyle = isDblJumpAnim ? '#57d2ff' : accent;
    c.beginPath();
    c.arc(1, 2.5 + bob, isDblJumpAnim ? 3.1 : 2.7, 0, Math.PI * 2);
    c.fill();
  }

  drawLimb(4, 9 + bob * 0.5, fLeg, fKnee, 8, 8, 6, true);

  // Head + Crisp High-Contrast Smoked-Glass Visor (NEVER blown out by bloom!)
  c.save();
  c.translate(1, -15 + bob * 1.1);
  if (!isGhost) {
    const hg = c.createLinearGradient(-13, -11, 13, 9);
    hg.addColorStop(0, p.hitFlash > 0 ? '#ffffff' : '#eef5ff');
    hg.addColorStop(1, p.hitFlash > 0 ? '#ffffff' : '#b7c9e8');
    c.fillStyle = hg;
  } else {
    c.fillStyle = hullCol;
  }
  c.beginPath();
  c.roundRect(-13, -11, 26, 20, 9);
  c.fill();
  if (!isGhost) {
    c.strokeStyle = isMp ? tintOf(p) : '#28365e';
    c.lineWidth = isMp ? 1.8 : 1.2;
    c.stroke();
  }
  // Deep obsidian smoked-glass visor recess
  c.fillStyle = '#040710';
  c.beginPath();
  c.roundRect(-4.5, -7.5, 16.5, 12.5, 5);
  c.fill();
  if (!isGhost) {
    c.strokeStyle = '#1d2d52';
    c.lineWidth = 1;
    c.stroke();

    const isHurtFace = p.hitFlash > 0 || p.invuln > 0.72;
    const isDashFace = p.dashTimer > 0;
    if (isHurtFace) {
      // Wincing hurt > < visor eyes
      c.strokeStyle = '#ff5ca8';
      c.lineWidth = 1.8;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, -3.5); c.lineTo(3.5, -1.2); c.lineTo(0, 1.1);
      c.moveTo(9.8, -3.5); c.lineTo(6.3, -1.2); c.lineTo(9.8, 1.1);
      c.stroke();
    } else if (isDashFace) {
      // Focused slanted speed eyes
      c.fillStyle = '#38f9d7';
      c.beginPath();
      c.roundRect(-0.5, -2.5, 4.6, 2.8, 1.2);
      c.roundRect(6.2, -2.5, 4.6, 2.8, 1.2);
      c.fill();
    } else {
      const blink = Math.sin(sim.worldTime * 0.9) > 0.992;
      const eh = blink ? 1.2 : 5.4;
      const ey = -3.8 + (5.4 - eh) * 0.5;
      c.fillStyle = accent;
      c.beginPath();
      c.roundRect(-0.5, ey, 4.2, eh, 2);
      c.roundRect(6.2, ey, 4.2, eh, 2);
      c.fill();
      if (!blink) {
        c.fillStyle = '#ffffff';
        c.fillRect(0.6, ey + 0.9, 1.8, 1.8);
        c.fillRect(7.3, ey + 0.9, 1.8, 1.8);
      }
    }
  }
  // Ear-cup module
  c.fillStyle = darkCol;
  c.beginPath();
  c.arc(-8.5, -1, 4.2, 0, Math.PI * 2);
  c.fill();
  if (!isGhost) {
    c.fillStyle = '#4c5f94';
    c.beginPath();
    c.arc(-8.5, -1, 1.8, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();

  drawLimb(5, -2 + bob, fArm, p.pushingCrate ? -0.15 : -0.35, 8, 8, 5);
  c.restore();

  // Verlet Antenna
  if (!isGhost && p.antenna.length === 4) {
    c.save();
    c.strokeStyle = '#8ea3db';
    c.lineWidth = 2.2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(p.antenna[0].x, p.antenna[0].y);
    for (let i = 1; i < 4; i++) c.lineTo(p.antenna[i].x, p.antenna[i].y);
    c.stroke();
    const tip = p.antenna[3];
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(tip.x, tip.y, 3, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = accent;
    c.lineWidth = 1.6;
    c.stroke();
    c.restore();
  }
}

export function drawRoomDoorPortal(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rot: Rotation,
  linked: boolean,
  timeSec: number,
  label?: string,
  prox = 0
): void {
  const col = linked ? '#38f9d7' : '#ffd166';
  const pulse = 0.55 + Math.sin(timeSec * 4.2) * 0.2 + prox * 0.25;
  const expand = prox * 3.5;
  c.save();
  c.translate(cx, cy);
  c.fillStyle = linked ? `rgba(56, 249, 215, ${0.18 + pulse * 0.14})` : `rgba(255, 209, 102, ${0.16 + prox * 0.14})`;
  c.strokeStyle = col;
  c.lineWidth = 2.4 + prox * 0.8;
  c.beginPath();
  c.roundRect(-24 - expand * 0.4, -26 - expand * 0.4, 48 + expand * 0.8, 52 + expand * 0.8, 8);
  c.fill();
  c.stroke();

  c.strokeStyle = '#ffffff';
  c.globalAlpha = 0.65 + prox * 0.3;
  c.lineWidth = 1.5;
  c.beginPath();
  c.roundRect(-17 + expand * 0.5, -19 + expand * 0.5, 34 - expand, 38 - expand, 5);
  c.stroke();

  // Directional chevron matching rotation (0=Up, 1=Right, 2=Down, 3=Left)
  c.save();
  c.rotate((rot - 1) * (Math.PI * 0.5));
  c.translate(prox * 3 * Math.sin(timeSec * 6), 0);
  c.globalAlpha = 0.95;
  c.strokeStyle = col;
  c.lineWidth = 2.8;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-6, -8);
  c.lineTo(5, 0);
  c.lineTo(-6, 8);
  c.stroke();
  c.restore();

  if (label) {
    c.globalAlpha = 0.92;
    c.fillStyle = col;
    c.font = '700 9px monospace';
    c.textAlign = 'center';
    c.fillText(label.slice(0, 12), 0, -30);
  }
  c.restore();
}

/** Distinct bespoke sci-fi power module designs per ability so every pickup reads instantly */
export function drawAbilityCapsule(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  abilityKey: AbilityKey,
  timeSec: number
): void {
  const color = ABILITY_LABELS[abilityKey]?.color ?? '#8affc8';
  const pulse = 0.72 + 0.28 * Math.sin(timeSec * 5.0);
  c.save();
  c.translate(cx, cy);

  // Subtle soft ambient field aura behind module
  const auraG = c.createRadialGradient(0, 0, 2, 0, 0, 25);
  auraG.addColorStop(0, `${color}40`);
  auraG.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = auraG;
  c.beginPath();
  c.arc(0, 0, 25, 0, Math.PI * 2);
  c.fill();

  c.lineCap = 'round';
  c.lineJoin = 'round';

  if (abilityKey === 'dash') {
    // Phase Dash (#38f9d7): Sleek delta warp-thruster diamond with swept wing fins & triple speed chevrons
    c.rotate(Math.sin(timeSec * 2.4) * 0.05);
    // Orbit trail arcs
    c.strokeStyle = color;
    c.globalAlpha = 0.45 * pulse;
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(0, 0, 21, -0.7, 0.7);
    c.moveTo(-21, -7);
    c.lineTo(-14, -7);
    c.moveTo(-23, 0);
    c.lineTo(-15, 0);
    c.moveTo(-21, 7);
    c.lineTo(-14, 7);
    c.stroke();

    c.globalAlpha = 1;
    c.fillStyle = '#091b24';
    c.strokeStyle = color;
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(20, 0);
    c.lineTo(2, -14);
    c.lineTo(-16, -9);
    c.lineTo(-11, 0);
    c.lineTo(-16, 9);
    c.lineTo(2, 14);
    c.closePath();
    c.fill();
    c.stroke();

    // Triple bright propulsion chevrons inside
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2.1;
    for (const ox of [-5, 1, 7]) {
      c.beginPath();
      c.moveTo(ox - 3.5, -5);
      c.lineTo(ox + 2.5, 0);
      c.lineTo(ox - 3.5, 5);
      c.stroke();
    }
  } else if (abilityKey === 'gravityFlip') {
    // Gravity Flip (#ff4fd8): Dual counter-rotating gyroscopic rings + opposing up/down polarity spears
    c.save();
    c.rotate(timeSec * 1.4);
    c.strokeStyle = 'rgba(255, 79, 216, 0.55)';
    c.lineWidth = 1.5;
    c.setLineDash([7, 5]);
    c.beginPath();
    c.ellipse(0, 0, 21, 13, 0.35, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.restore();

    c.fillStyle = '#1b0c29';
    c.strokeStyle = color;
    c.lineWidth = 2.3;
    c.beginPath();
    c.arc(0, 0, 15.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Split up/down magnetic polarity arrows
    c.fillStyle = '#ff9ef0';
    c.beginPath();
    c.moveTo(0, -11);
    c.lineTo(5.5, -2.5);
    c.lineTo(-5.5, -2.5);
    c.closePath();
    c.fill();

    c.fillStyle = '#57d2ff';
    c.beginPath();
    c.moveTo(0, 11);
    c.lineTo(5.5, 2.5);
    c.lineTo(-5.5, 2.5);
    c.closePath();
    c.fill();

    c.fillStyle = '#ffffff';
    c.fillRect(-7, -0.8, 14, 1.6);
  } else if (abilityKey === 'doubleJump') {
    // Air Boost (#a8ff60): Winged vertical jump-jet core with twin thruster feathers & stacked uplift arrows
    const lift = Math.sin(timeSec * 4.5) * 2;
    c.translate(0, lift * 0.4);
    // Swept thruster wings on left & right
    c.fillStyle = '#152b11';
    c.strokeStyle = color;
    c.lineWidth = 1.8;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(s * 10, -2);
      c.lineTo(s * 22, -11);
      c.lineTo(s * 18, 2);
      c.lineTo(s * 11, 7);
      c.closePath();
      c.fill();
      c.stroke();
    }
    // Tall octagon jet chassis
    c.fillStyle = '#0e1d0b';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(0, -17);
    c.lineTo(12, -9);
    c.lineTo(12, 9);
    c.lineTo(0, 17);
    c.lineTo(-12, 9);
    c.lineTo(-12, -9);
    c.closePath();
    c.fill();
    c.stroke();

    // Double uplift chevrons
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2.2;
    for (const oy of [-3, 5]) {
      c.beginPath();
      c.moveTo(-5.5, oy + 2.5);
      c.lineTo(0, oy - 3);
      c.lineTo(5.5, oy + 2.5);
      c.stroke();
    }
  } else if (abilityKey === 'freeze') {
    // Cryo Freeze (#74e8ff): 6-pointed crystalline ice shard prism + precision snowflake star
    c.rotate(Math.sin(timeSec * 1.8) * 0.1);
    c.fillStyle = '#0a2236';
    c.strokeStyle = color;
    c.lineWidth = 2.1;
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      const rOut = i % 2 === 0 ? 19 : 16;
      const px = Math.cos(a) * rOut;
      const py = Math.sin(a) * rOut;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.fill();
    c.stroke();

    // Symmetric 6-branch crystalline snowflake lattice inside
    c.strokeStyle = '#e6fbff';
    c.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      const dx = Math.cos(a) * 10.5;
      const dy = Math.sin(a) * 10.5;
      c.beginPath();
      c.moveTo(-dx, -dy);
      c.lineTo(dx, dy);
      c.stroke();
    }
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(0, 0, 3, 0, Math.PI * 2);
    c.fill();
  } else if (abilityKey === 'slowTime') {
    // Slow Time (#b388ff): Chrono Astrolabe bezel with ticking dial markers + illuminated hourglass core
    c.strokeStyle = 'rgba(179, 136, 255, 0.55)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, 0, 21, 0, Math.PI * 2);
    c.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + timeSec * 0.4;
      c.beginPath();
      c.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
      c.lineTo(Math.cos(a) * 21.5, Math.sin(a) * 21.5);
      c.stroke();
    }

    c.fillStyle = '#140f2c';
    c.strokeStyle = color;
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(0, 0, 15, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Glowing Chrono Hourglass silhouette
    c.strokeStyle = '#ffffff';
    c.fillStyle = 'rgba(218, 198, 255, 0.45)';
    c.lineWidth = 1.7;
    c.beginPath();
    c.moveTo(-6, -8);
    c.lineTo(6, -8);
    c.lineTo(0, 0);
    c.lineTo(6, 8);
    c.lineTo(-6, 8);
    c.lineTo(0, 0);
    c.closePath();
    c.fill();
    c.stroke();
  } else if (abilityKey === 'magnet') {
    // Magnet Beam (#ffb703): Squared heavy inductor housing + dual-pole U-magnet with electric arc sparks
    c.rotate(Math.sin(timeSec * 2.2) * 0.06);
    c.fillStyle = '#241807';
    c.strokeStyle = color;
    c.lineWidth = 2.2;
    c.beginPath();
    c.roundRect(-15, -15, 30, 30, 7);
    c.fill();
    c.stroke();

    // Horseshoe U-magnet core
    c.strokeStyle = '#ffb703';
    c.lineWidth = 4.2;
    c.beginPath();
    c.arc(0, 1, 7.2, 0, Math.PI, false);
    c.moveTo(-7.2, 1);
    c.lineTo(-7.2, -6);
    c.moveTo(7.2, 1);
    c.lineTo(7.2, -6);
    c.stroke();

    // Red N / Cyan S pole tips
    c.fillStyle = '#ff4d6d';
    c.fillRect(-9.5, -8.5, 4.6, 4);
    c.fillStyle = '#38f9d7';
    c.fillRect(4.9, -8.5, 4.6, 4);
  } else {
    // Neural Hack (#50fa7b): Cyber diamond node with branching circuit traces & broadcast signal arcs
    c.fillStyle = '#082114';
    c.strokeStyle = color;
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(0, -18);
    c.lineTo(18, 0);
    c.lineTo(0, 18);
    c.lineTo(-18, 0);
    c.closePath();
    c.fill();
    c.stroke();

    // Neural circuit pins
    c.fillStyle = color;
    for (const [nx, ny] of [[-7, -4], [7, -4], [0, 7]]) {
      c.beginPath();
      c.arc(nx, ny, 2.3, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-7, -4);
    c.lineTo(0, 1);
    c.lineTo(7, -4);
    c.moveTo(0, 1);
    c.lineTo(0, 7);
    c.stroke();

    // Pulsing hack signal arc above
    c.strokeStyle = `rgba(80, 250, 123, ${(0.55 + 0.4 * Math.sin(timeSec * 7)).toFixed(3)})`;
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, -14, 7, Math.PI * 1.2, Math.PI * 1.8);
    c.stroke();
  }

  c.restore();
}

/** Energy Recharge & Save Station Pod (charging gantry arch, battery charge cells, energy pad) */
export function drawCheckpointVisual(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  cx: number,
  floorY: number,
  isAct: boolean,
  timeSec: number,
  theme: ZoneTheme,
  deployProg?: number
): void {
  const pulse = 0.7 + 0.3 * Math.sin(timeSec * 4.6);
  const dp = clamp(deployProg ?? (isAct ? 1 : 0), 0, 1);
  const showActive = isAct || dp > 0.04;
  c.save();

  // 1. Wide Stepped Alloy Charging Pad Base (54px wide on the floor)
  c.fillStyle = '#10172b';
  c.strokeStyle = showActive ? '#38f9d7' : theme.wallEdge;
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(cx - 27, floorY);
  c.lineTo(cx - 21, floorY - 9);
  c.lineTo(cx + 21, floorY - 9);
  c.lineTo(cx + 27, floorY);
  c.closePath();
  c.fill();
  c.stroke();

  // Glowing floor energy strip where player stands to recharge
  c.fillStyle = showActive ? '#38f9d7' : '#3d507d';
  c.fillRect(cx - 16, floorY - 8.5, 32, 3);

  // 2. Curved Rear Energy Gantry Arch & Overhead Inductor Canopy
  c.fillStyle = '#17223d';
  c.strokeStyle = showActive ? '#38f9d7' : '#53679e';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(cx - 21, floorY - 9);
  c.lineTo(cx - 22, floorY - 56);
  c.lineTo(cx - 10, floorY - 68);
  c.lineTo(cx + 18, floorY - 68);
  c.lineTo(cx + 22, floorY - 61);
  c.lineTo(cx + 11, floorY - 61);
  c.lineTo(cx - 13, floorY - 52);
  c.lineTo(cx - 13, floorY - 9);
  c.closePath();
  c.fill();
  c.stroke();

  // Twin overhead emitter prongs pointing onto charging pad
  c.fillStyle = '#24355e';
  c.fillRect(cx - 5, floorY - 61, 4, 6);
  c.fillRect(cx + 7, floorY - 61, 4, 6);
  c.fillStyle = showActive ? '#8affc8' : '#7a8fc7';
  c.fillRect(cx - 4.5, floorY - 55, 3, 2);
  c.fillRect(cx + 7.5, floorY - 55, 3, 2);

  // 3. 4-Segment Vertical Energy Battery Meter along the Left Gantry Spine
  const barCount = 4;
  for (let i = 0; i < barCount; i++) {
    const by = floorY - 19 - i * 8;
    const barLit = dp * barCount >= i + 0.3;
    c.fillStyle = barLit ? (i >= 2 ? '#8affc8' : '#38f9d7') : i === 0 ? `rgba(255, 195, 77, ${(0.5 + 0.35 * pulse).toFixed(2)})` : '#1d2846';
    c.fillRect(cx - 19.5, by, 4.5, 5);
    if (barLit || i === 0) {
      c.fillStyle = '#ffffff';
      c.globalAlpha = barLit ? 0.55 : 0.25;
      c.fillRect(cx - 19.5, by, 4.5, 1.5);
      c.globalAlpha = 1;
    }
  }

  // 4. Active Plasma Energy Charging Column & Rising Charge Motes (smoothly rises with deployProg)
  if (showActive) {
    const beamH = 47 * dp;
    const beamTop = floorY - 9 - beamH;
    const colG = c.createLinearGradient(0, beamTop, 0, floorY - 9);
    colG.addColorStop(0, `rgba(56, 249, 215, ${(0.34 * dp).toFixed(3)})`);
    colG.addColorStop(0.5, `rgba(138, 255, 200, ${(0.16 * dp).toFixed(3)})`);
    colG.addColorStop(1, `rgba(56, 249, 215, ${(0.42 * dp).toFixed(3)})`);
    c.fillStyle = colG;
    c.fillRect(cx - 12, beamTop, 28, beamH);

    // Ascending harmonic energy rings charging Nova inside bay
    for (let i = 0; i < 2; i++) {
      const p = (timeSec * 1.15 + i * 0.5) % 1;
      const ry = floorY - 12 - p * Math.max(8, 42 * dp);
      c.strokeStyle = `rgba(138, 255, 200, ${((1 - p) * 0.85 * dp).toFixed(3)})`;
      c.lineWidth = 1.6;
      c.beginPath();
      c.ellipse(cx + 2, ry, 12, 3.2, 0, 0, Math.PI * 2);
      c.stroke();
    }
  } else {
    // Soft standby charging pulse ring above floor pad
    c.strokeStyle = `rgba(116, 152, 224, ${(0.35 + 0.25 * pulse).toFixed(3)})`;
    c.lineWidth = 1.3;
    c.beginPath();
    c.ellipse(cx + 2, floorY - 14, 11, 3, 0, 0, Math.PI * 2);
    c.stroke();
  }

  // Overhead station status crystal indicator
  c.fillStyle = showActive ? '#38f9d7' : '#ffb703';
  c.beginPath();
  c.arc(cx + 3, floorY - 64.5, 2.8, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

/** High-Visibility Pressure Plate Button (side beacon pylons + spring-smoothed glowing trigger cap + holographic guide chevron) */
export function drawPlateVisual(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  px: number,
  py: number,
  rot: Rotation | undefined,
  depressedAmt: number | boolean,
  theme: ZoneTheme,
  timeSec = 0
): void {
  const amt = typeof depressedAmt === 'boolean' ? (depressedAmt ? 1 : 0) : clamp(depressedAmt, 0, 1);
  const depressed = amt > 0.45;
  const dep = amt * 4.5;
  const pulse = 0.68 + 0.32 * Math.sin(timeSec * 4.5);
  const capCol = depressed ? '#38f9d7' : '#ff3870';
  const rimCol = depressed ? '#c4fff4' : '#ffa6c1';
  c.save();
  c.translate(px, py);
  if (rot === 2) c.scale(1, -1);

  // 1. Soft Vertical Signal Beam Cone rising directly from the pad so plates read clearly in dark sectors
  const beamG = c.createLinearGradient(0, -34, 0, -4);
  beamG.addColorStop(0, depressed ? 'rgba(56, 249, 215, 0)' : 'rgba(255, 56, 112, 0)');
  beamG.addColorStop(1, depressed ? `rgba(56, 249, 215, ${(0.28 * pulse).toFixed(3)})` : `rgba(255, 56, 112, ${(0.28 * pulse).toFixed(3)})`);
  c.fillStyle = beamG;
  c.beginPath();
  c.moveTo(15, -6);
  c.lineTo(19, -34);
  c.lineTo(TILE_SIZE - 19, -34);
  c.lineTo(TILE_SIZE - 15, -6);
  c.closePath();
  c.fill();

  // 2. Wide High-Contrast Gunmetal Pedestal Housing (52px wide x 7px tall)
  c.fillStyle = '#1b2747';
  c.strokeStyle = depressed ? '#5ae8d2' : '#7b93cc';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(6, 0);
  c.lineTo(10, -7);
  c.lineTo(TILE_SIZE - 10, -7);
  c.lineTo(TILE_SIZE - 6, 0);
  c.closePath();
  c.fill();
  c.stroke();

  // 3. Twin Side Indicator Pylons with Bright Pulsing Beacons (make silhouette unmistakable)
  for (const bx of [8.5, TILE_SIZE - 13.5]) {
    c.fillStyle = '#24345c';
    c.strokeStyle = '#6f8ad1';
    c.lineWidth = 1;
    c.fillRect(bx, -11, 5, 11);
    c.strokeRect(bx, -11, 5, 11);
    c.fillStyle = capCol;
    c.globalAlpha = 0.72 + 0.28 * pulse;
    c.fillRect(bx + 0.8, -10.2, 3.4, 3.6);
    c.globalAlpha = 1;
  }

  // 4. Bold Beveled Trigger Cap (36px wide, smoothly depresses downward when active)
  c.fillStyle = capCol;
  c.strokeStyle = rimCol;
  c.lineWidth = 1.25;
  c.beginPath();
  c.moveTo(14, -7);
  c.lineTo(16.5, -13 + dep);
  c.lineTo(TILE_SIZE - 16.5, -13 + dep);
  c.lineTo(TILE_SIZE - 14, -7);
  c.closePath();
  c.fill();
  c.stroke();

  // Crisp bright top specular strip
  c.fillStyle = '#ffffff';
  c.globalAlpha = 0.9;
  c.fillRect(19, -12.3 + dep, TILE_SIZE - 38, 1.8);
  c.globalAlpha = 1;

  // 5. Floating Holographic Guide Indicator above plate (bobbing downward chevron when unpressed, steady glow line when active)
  if (!depressed) {
    const bob = Math.sin(timeSec * 3.8) * 2.2;
    const cy = -21 + bob;
    c.strokeStyle = `rgba(255, 130, 168, ${(0.72 + 0.28 * pulse).toFixed(3)})`;
    c.lineWidth = 2;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(26, cy - 3);
    c.lineTo(32, cy + 2.5);
    c.lineTo(38, cy - 3);
    c.stroke();
  } else {
    c.strokeStyle = 'rgba(130, 255, 232, 0.88)';
    c.lineWidth = 2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(24, -15);
    c.lineTo(40, -15);
    c.stroke();
  }

  c.restore();
}

export function drawPlatformVisual(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  timeSec: number,
  theme: ZoneTheme,
  dirHint?: string
): void {
  c.save();
  c.translate(x, y);

  // Thruster Plasma Plumes underneath with soft radial hover glow
  const flicker = 0.72 + 0.28 * Math.sin(timeSec * 24);
  const plumeH = 6 + Math.sin(timeSec * 18) * 2.4;
  for (const tx of [-w * 0.3, w * 0.3]) {
    const pg = c.createLinearGradient(0, h * 0.5, 0, h * 0.5 + plumeH + 6);
    pg.addColorStop(0, '#ffffff');
    pg.addColorStop(0.35, theme.accent);
    pg.addColorStop(1, 'rgba(56, 249, 215, 0)');
    c.fillStyle = pg;
    c.globalAlpha = flicker;
    c.beginPath();
    c.moveTo(tx - 10, h * 0.5);
    c.lineTo(tx + 10, h * 0.5);
    c.lineTo(tx + 5, h * 0.5 + plumeH + 5);
    c.lineTo(tx - 5, h * 0.5 + plumeH + 5);
    c.closePath();
    c.fill();
  }
  c.globalAlpha = 1;

  // Tapered Aero-Hover Skiff Chassis
  const deckG = c.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
  deckG.addColorStop(0, '#3a4b7d');
  deckG.addColorStop(0.45, theme.wall);
  deckG.addColorStop(1, '#10162b');
  c.fillStyle = deckG;
  c.strokeStyle = theme.accent;
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(-w * 0.5 + 8, -h * 0.5);
  c.lineTo(w * 0.5 - 8, -h * 0.5);
  c.lineTo(w * 0.5, 0);
  c.lineTo(w * 0.5 - 6, h * 0.5);
  c.lineTo(-w * 0.5 + 6, h * 0.5);
  c.lineTo(-w * 0.5, 0);
  c.closePath();
  c.fill();
  c.stroke();

  // Top luminous grip strip + wing status lights
  c.fillStyle = '#e8f9ff';
  c.globalAlpha = 0.72;
  c.fillRect(-w * 0.38, -h * 0.5 + 1.5, w * 0.76, 2);
  c.globalAlpha = 1;
  c.fillStyle = theme.accent;
  c.fillRect(-w * 0.44, -2, 6, 4);
  c.fillRect(w * 0.44 - 6, -2, 6, 4);

  if (dirHint) {
    c.fillStyle = '#ffffff';
    c.font = '700 10px monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(dirHint, 0, 1);
  }
  c.restore();
}

export function drawCrateVisual(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  floating: boolean,
  docked: boolean,
  bobPhase: number,
  timeSec: number,
  theme: ZoneTheme
): void {
  const bob = floating && !docked ? Math.sin(bobPhase) * 3 : 0;
  c.save();
  c.translate(x, y + bob);
  if (floating && !docked) {
    c.strokeStyle = '#57d2ff';
    c.globalAlpha = 0.55;
    c.lineWidth = 1.6;
    c.setLineDash([6, 4]);
    c.beginPath();
    c.arc(0, 0, 31, timeSec * 1.4, timeSec * 1.4 + Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.globalAlpha = 1;
  }

  // Armored Cargo Chassis
  const fg = c.createLinearGradient(-22, -22, 22, 22);
  if (floating) {
    fg.addColorStop(0, '#36567d');
    fg.addColorStop(0.5, '#1d304d');
    fg.addColorStop(1, '#101a2e');
  } else {
    fg.addColorStop(0, '#6e4d2d');
    fg.addColorStop(0.55, '#47301b');
    fg.addColorStop(1, '#26180d');
  }
  c.fillStyle = fg;
  c.beginPath();
  c.roundRect(-22, -22, 44, 44, 6);
  c.fill();
  c.strokeStyle = docked ? '#38f9d7' : floating ? '#57d2ff' : '#ffb03a';
  c.lineWidth = 2;
  c.stroke();

  // Recessed structural X-trusses
  c.strokeStyle = floating ? 'rgba(87, 210, 255, 0.3)' : 'rgba(255, 176, 58, 0.28)';
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-15, -15);
  c.lineTo(15, 15);
  c.moveTo(15, -15);
  c.lineTo(-15, 15);
  c.stroke();

  // Corner bumper guards / micro-thrusters
  c.fillStyle = docked ? '#38f9d7' : floating ? '#9ce7ff' : '#ffd166';
  for (const [bx, by] of [[-17, -17], [13, -17], [-17, 13], [13, 13]]) {
    c.fillRect(bx, by, 4, 4);
  }

  // Center Mass Core / Levitation Diamond
  c.fillStyle = '#090e1c';
  c.beginPath();
  c.arc(0, 0, 10, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = docked ? '#38f9d7' : floating ? '#57d2ff' : '#ffb03a';
  c.lineWidth = 1.6;
  c.stroke();

  c.fillStyle = docked ? '#38f9d7' : floating ? '#57d2ff' : '#ffd166';
  if (floating) {
    c.beginPath();
    c.moveTo(0, -6);
    c.lineTo(6, 0);
    c.lineTo(0, 6);
    c.lineTo(-6, 0);
    c.closePath();
    c.fill();
  } else {
    c.beginPath();
    c.arc(0, 0, 4.5, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

export function drawShardOrKeyVisual(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  kind: 'shard' | 'mega_shard' | 'key',
  timeSec: number,
  phase: number,
  theme: ZoneTheme
): void {
  if (kind === 'mega_shard') return drawLetter(c, cx, cy, timeSec);
  c.save();
  c.translate(cx, cy);
  if (kind === 'key') {
    c.strokeStyle = '#ffd166';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(-7, 0, 7, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(15, 0);
    c.moveTo(10, 0);
    c.lineTo(10, 6);
    c.moveTo(15, 0);
    c.lineTo(15, 6);
    c.stroke();
  } else {
    const sc = 1;
    c.scale(sc, sc);
    c.rotate(Math.sin(timeSec * 2.2 + phase) * 0.2);
    c.fillStyle = artA.enabled ? A.amber : theme.accent;
    c.beginPath();
    c.moveTo(0, -13);
    c.lineTo(9, 0);
    c.lineTo(0, 13);
    c.lineTo(-9, 0);
    c.closePath();
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(0, -7);
    c.lineTo(4, 0);
    c.lineTo(0, 7);
    c.lineTo(-4, 0);
    c.closePath();
    c.fill();
  }
  c.restore();
}

export function drawStaticEntitiesRange(this: GravityRenderer, 
  ctx: CanvasRenderingContext2D,
  level: LevelData,
  theme: ZoneTheme,
  timeSec: number,
  visC0: number,
  visC1: number,
  visR0: number,
  visR1: number
): void {
  for (const e of level.entities) {
    const cullPad =
      e.kind === 'plat_h' || e.kind === 'plat_v' || e.kind === 'plat_arc' || e.kind === 'zip_track' ? 15 : 2;
    if (
      e.col < visC0 - cullPad ||
      e.col > visC1 + cullPad ||
      e.row < visR0 - cullPad ||
      e.row > visR1 + cullPad
    ) {
      continue;
    }
    const cx = (e.col + 0.5) * TILE_SIZE;
    const cy = (e.row + 0.5) * TILE_SIZE;
    const floorY = (e.row + 1) * TILE_SIZE;
    const rot = ((e.rotation ?? 0) & 3) as Rotation;

    if (e.kind === 'spawn') {
      ctx.fillStyle = 'rgba(138, 255, 200, 0.16)';
      ctx.fillRect(e.col * TILE_SIZE + 4, e.row * TILE_SIZE + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(e.col * TILE_SIZE + 4, e.row * TILE_SIZE + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      ctx.fillStyle = '#e6f2ff';
      ctx.beginPath();
      ctx.roundRect(cx - 12, cy - 14, 24, 28, 7);
      ctx.fill();
      ctx.fillStyle = theme.accent;
      ctx.fillRect(cx - 4, cy - 9, 12, 6);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SPAWN', cx, e.row * TILE_SIZE + 14);
    } else if (e.kind === 'spawn_slot') {
      const slotColors = ['#ff4d5a', '#ff9429', '#ffe033', '#2ee56e', '#22e6f0', '#4f8cff', '#b366ff', '#ff66c4'];
      const slot = Math.max(2, Math.min(8, Math.round(Number(e.playerSlot) || 2)));
      const colHex = slotColors[slot - 1] ?? '#57d2ff';
      ctx.save();
      ctx.fillStyle = `${colHex}26`;
      ctx.fillRect(e.col * TILE_SIZE + 5, e.row * TILE_SIZE + 5, TILE_SIZE - 10, TILE_SIZE - 10);
      ctx.strokeStyle = colHex;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 3]);
      ctx.strokeRect(e.col * TILE_SIZE + 5, e.row * TILE_SIZE + 5, TILE_SIZE - 10, TILE_SIZE - 10);
      ctx.setLineDash([]);
      ctx.fillStyle = '#e6f2ff';
      ctx.beginPath();
      ctx.roundRect(cx - 10, cy - 10, 20, 24, 6);
      ctx.fill();
      ctx.fillStyle = colHex;
      ctx.fillRect(cx - 3, cy - 6, 10, 5);
      ctx.fillStyle = colHex;
      ctx.font = '700 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`P${slot}`, cx, e.row * TILE_SIZE + 15);
      ctx.restore();
    } else if (e.kind === 'exit') {
      this.drawExitPortal(ctx, cx, floorY, timeSec, theme, true);
    } else if (e.kind === 'room_door') {
      this.drawRoomDoorPortal(
        ctx,
        cx,
        cy,
        rot,
        Boolean(e.targetRoomId),
        timeSec,
        e.doorLabel || (e.targetRoomId ? 'LINKED' : 'UNLINKED')
      );
    } else if (e.kind === 'ability_pickup') {
      this.drawAbilityCapsule(ctx, cx, cy, e.abilityKey ?? 'dash', timeSec);
    } else if (e.kind === 'story_trigger') {
      ctx.save();
      ctx.strokeStyle = '#c08bff';
      ctx.fillStyle = 'rgba(192, 139, 255, 0.14)';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.8;
      ctx.fillRect(e.col * TILE_SIZE + 6, e.row * TILE_SIZE + 6, TILE_SIZE - 12, TILE_SIZE - 12);
      ctx.strokeRect(e.col * TILE_SIZE + 6, e.row * TILE_SIZE + 6, TILE_SIZE - 12, TILE_SIZE - 12);
      ctx.setLineDash([]);
      ctx.fillStyle = '#e7d1ff';
      ctx.font = '700 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('STORY', cx, cy + 3);
      ctx.restore();
    } else if (e.kind === 'checkpoint') {
      this.drawCheckpointVisual(ctx, cx, floorY, false, timeSec, theme);
    } else if (e.kind === 'plate') {
      const py = rot === 2 ? e.row * TILE_SIZE : floorY;
      this.drawPlateVisual(ctx, e.col * TILE_SIZE, py, rot, false, theme, timeSec);
    } else if (e.kind === 'crate' || e.kind === 'float_crate') {
      this.drawCrateVisual(ctx, cx, cy, e.kind === 'float_crate', false, timeSec * 2.4, timeSec, theme);
    } else if (e.kind === 'plat_h' || e.kind === 'plat_v') {
      const isH = e.kind === 'plat_h';
      const distPx = clamp(Number(e.moveDist ?? (isH ? 1.3 : 1.85)), 0.2, 12) * TILE_SIZE;
      const spd = clamp(Number(e.moveSpeed ?? (isH ? 1.15 : 1.05)), 0.1, 6);
      const phase = isH ? e.col * 0.4 : 1.2 + e.row * 0.4;
      const baseY = isH ? cy + 16 : cy;
      const offset = Math.sin(timeSec * spd + phase) * distPx;
      const px = isH ? cx + offset : cx;
      const py = isH ? baseY : baseY + offset;

      ctx.save();
      ctx.strokeStyle = 'rgba(121, 140, 224, 0.48)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      if (isH) {
        ctx.moveTo(cx - distPx, baseY);
        ctx.lineTo(cx + distPx, baseY);
      } else {
        ctx.moveTo(cx, baseY - distPx);
        ctx.lineTo(cx, baseY + distPx);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(121, 140, 224, 0.75)';
      if (isH) {
        ctx.beginPath();
        ctx.arc(cx - distPx, baseY, 3.5, 0, Math.PI * 2);
        ctx.arc(cx + distPx, baseY, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(cx, baseY - distPx, 3.5, 0, Math.PI * 2);
        ctx.arc(cx, baseY + distPx, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle anchor origin pip
      ctx.fillStyle = 'rgba(138, 255, 200, 0.72)';
      ctx.beginPath();
      ctx.arc(cx, baseY, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      this.drawPlatformVisual(ctx, px, py, isH ? 128 : 118, 18, timeSec, theme, isH ? '◄ ►' : '▲ ▼');
    } else if (e.kind === 'plat_arc') {
      const radiusPx = (e.arcRadius ?? 2.2) * TILE_SIZE;
      const deg = e.arcDeg ?? 150;
      const spd = e.moveSpeed ?? 1.2;
      const cAng = rot === 0 ? Math.PI * 0.5 : rot === 1 ? Math.PI : rot === 2 ? -Math.PI * 0.5 : 0;
      const fullCircle = deg >= 359.5;
      const halfRad = (deg * Math.PI) / 360;
      const previewAng = fullCircle
        ? cAng + timeSec * spd
        : cAng + Math.sin(timeSec * spd) * halfRad;
      const px = cx + Math.cos(previewAng) * radiusPx;
      const py = cy + Math.sin(previewAng) * radiusPx;
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 249, 215, 0.5)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      if (fullCircle) {
        ctx.arc(cx, cy, radiusPx, 0, Math.PI * 2);
      } else {
        ctx.arc(cx, cy, radiusPx, cAng - halfRad, cAng + halfRad);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(121, 140, 224, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.fillStyle = '#121b38';
      ctx.strokeStyle = '#38f9d7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      this.drawPlatformVisual(ctx, px, py, 108, 18, timeSec, theme, fullCircle ? '↻' : '◠');
    } else if (e.kind === 'shard' || e.kind === 'mega_shard') {
      this.drawShardOrKeyVisual(ctx, cx, cy, e.kind, timeSec, e.col * 0.5 + e.row, theme);
    } else if (e.kind === 'key') {
      this.drawShardOrKeyVisual(ctx, cx, cy, 'key', timeSec, 0, theme);
    } else if (e.kind === 'dash_crystal' || e.kind === 'gravity_crystal') {
      this.drawDashCrystalVisual(ctx, cx, cy, true, 1, timeSec, e.kind === 'gravity_crystal' ? 'gravity' : 'dash');
    } else if (isCritter(e.kind)) {
      drawCritterStill(this.look, ctx, e.kind, cx, cy, performance.now() / 1000, e.face ?? 0);
    } else if (e.kind === 'chase') {
      ctx.fillStyle = 'rgba(217,38,28,0.85)';
      ctx.fillRect(cx - 3, cy - 60, 6, 92);
      ctx.beginPath();
      for (const d of [8, 24]) {
        ctx.moveTo(cx + d, cy - 54);
        ctx.lineTo(cx + d + 14, cy - 42);
        ctx.lineTo(cx + d, cy - 30);
      }
      ctx.fill();
    } else if (e.kind === 'grapple_node') {
      if (level.precision) {
        const amp = Number(e.moveDist ?? 0) * TILE_SIZE;
        drawAnchorRail(ctx, cx, cy, amp, (rot & 1) === 1);
        drawAnchor(ctx, cx, cy, (rot & 1) === 1, 'ready', timeSec, amp > 0);
      } else this.drawGrappleNodeVisual(ctx, cx, cy, timeSec, false, false);
    } else if (e.kind === 'zip_track') {
      const distPx = clamp(Number(e.moveDist ?? 5), 1, 14) * TILE_SIZE;
      const dx = rot === 0 ? distPx : rot === 2 ? -distPx : 0;
      const dy = rot === 1 ? distPx : rot === 3 ? -distPx : 0;
      this.drawZipTrackVisual(ctx, cx, cy, cx + dx, cy + dy, cx, cy, 60, 40, rot, 'idle', timeSec);
    } else if (e.kind === 'blinker') {
      drawBlinkerB07(ctx, cx, cy, timeSec, 0, 1, false, 0, false);
    } else if (e.kind === 'shooter') {
      const sDir: 1 | -1 = rot % 2 === 1 ? -1 : 1;
      drawShooterR08(
        ctx,
        {
          x: cx,
          floorY,
          facing: sDir,
          alive: true,
          state: 'idle',
          hoverY: 8.0 + Math.sin(timeSec * 2.4) * 1.3,
          bodyPitch: 0,
          aimPitch: 0,
          shellSplit: 0,
          railRecoil: [0, 0, 0],
          railSpread: 0.25,
          railEnergy: 0.4,
          railFlash: [0, 0, 0],
          coolingTimer: 0,
          coolingMix: 0,
          gazeX: 0.5,
          gazeY: 0,
          slitNarrow: 0.2,
          eyeFlare: 0,
          blinkTimer: 0,
          hitFlash: 0,
          chromaticTimer: 0,
          cushionMagenta: 0.15,
          laserStart: null,
          laserEnd: null,
          hp: 2,
          maxHp: 2,
          bolts: [],
          muzzleRings: [],
          coolMist: [],
        },
        timeSec,
        false
      );
    } else if (e.kind === 'parasite') {
      drawParasiteP06(ctx, cx, cy, timeSec, 0, true, false);
    } else if (e.kind === 'sentinel') {
      drawSentinelS04(ctx, cx, floorY - 18, rot % 2 === 1 ? -1 : 1, timeSec, 0, false);
    } else if (e.kind === 'drone') {
      drawDroneD02(ctx, cx, cy, 1, timeSec, 0, false, false);
    } else if (e.kind === 'turret') {
      const tx = rot === 1 ? e.col * TILE_SIZE + 22 : rot === 3 ? (e.col + 1) * TILE_SIZE - 22 : cx;
      const ty = rot === 0 ? e.row * TILE_SIZE + 22 : rot === 2 ? (e.row + 1) * TILE_SIZE - 22 : cy;
      const aim = rot === 0 ? Math.PI * 0.5 : rot === 1 ? 0 : rot === 2 ? -Math.PI * 0.5 : Math.PI;
      drawTurretT03(ctx, tx, ty, aim, timeSec, 2, false, 0, 0, 0, rot, false);
    } else if (e.kind === 'jumper') {
      drawJumperJ04(ctx, cx, floorY - 22, 1, timeSec, 1, 1, 0, 0, 0, false);
    } else if (e.kind === 'shield') {
      drawShieldSH05(ctx, cx, floorY - 27, rot % 2 === 1 ? 1 : -1, timeSec, 1, 0, 0, 0, false);
    } else if (e.kind === 'alarm') {
      drawAlarmA10(ctx, cx, cy, Math.PI * 0.5, timeSec, 0.12, timeSec * 4, 'active', 0, false);
    } else if (e.kind === 'magnet') {
      drawMagnetM11(ctx, cx, cy, timeSec, 0.25, timeSec * 2.2, -timeSec * 3, 'active', 0, false);
    } else if (e.kind === 'manta') {
      const fakeSpine = [
        { x: cx, y: cy },
        { x: cx - 10, y: cy + 2 },
        { x: cx - 20, y: cy - 1 },
        { x: cx - 30, y: cy + 2 },
      ];
      drawMantaH12(ctx, cx, cy, 1, timeSec, 0.15, 'swim', fakeSpine, null, 0, false);
    } else if (e.kind === 'cutter') {
      const surf: 1 | -1 = rot === 2 || rot === 3 ? -1 : 1;
      const cySurf = surf === 1 ? floorY - 24 : e.row * TILE_SIZE + 24;
      drawCutterC13(ctx, cx, cySurf, surf, timeSec, 'active', timeSec * 4.2, 0, 0, [], null, 0, false);
    } else if (e.kind === 'lens') {
      const previewMirrors = [
        { x: cx - 38, y: cy - 16, tx: cx - 38, ty: cy - 16, rot: 0.45, glow: 0.6, locked: false },
        { x: cx + 38, y: cy + 16, tx: cx + 38, ty: cy + 16, rot: -0.45, glow: 0.6, locked: false },
      ];
      drawLensL14(ctx, cx, cy, timeSec, 'active', 0, previewMirrors, [], 0, false);
    } else if (e.kind === 'coil') {
      const previewSegs = [
        { x: cx + 18, y: cy, ang: 0 },
        { x: cx + 2, y: cy - 4, ang: 0.2 },
        { x: cx - 14, y: cy + 3, ang: -0.3 },
        { x: cx - 30, y: cy - 2, ang: 0.2 },
        { x: cx - 44, y: cy + 2, ang: -0.15 },
      ];
      drawCoilW15(ctx, previewSegs, timeSec, 'active', [], null, 0, false);
    } else if (e.kind === 'tether') {
      const previewNodes = [
        { x: cx, y: cy - 44, tx: cx, ty: cy - 44, vx: 0, vy: 0, mirror: 1 as const, ang: 0, open: 0, openVel: 0, recoil: 0 },
        { x: cx, y: cy + 44, tx: cx, ty: cy + 44, vx: 0, vy: 0, mirror: -1 as const, ang: 0, open: 0, openVel: 0, recoil: 0 },
      ];
      drawTetherX16(
        ctx,
        {
          nodes: previewNodes,
          cordActive: true,
          tension: 0.35,
          state: 'sweep',
          hp: 3,
          maxHp: 3,
          hitFlash: 0,
          whips: [],
          sweepRibbon: null,
          cutStartA: null,
          cutStartB: null,
          cutEndA: null,
          cutEndB: null,
          waveProg: 0,
          waveFrom: 0,
        },
        timeSec,
        false
      );
    } else if (e.kind === 'lattice') {
      const rPrev = 38;
      const previewShards = [0, 1, 2, 3].map((k) => {
        const a = timeSec * 1.1 + (k * Math.PI) / 2;
        return {
          x: cx + Math.cos(a) * rPrev,
          y: cy + Math.sin(a) * rPrev,
          vx: 0,
          vy: 0,
          tx: cx,
          ty: cy,
          ang: a + Math.PI * 0.5,
          finOffset: 2.2,
          finVel: 0,
          alive: true,
          hitFlash: 0,
          trail: [],
        };
      });
      drawLatticeF21(
        ctx,
        {
          shards: previewShards,
          relayIdx: 1,
          relayJump: null,
          formation: 'DIAMOND',
          phase: 'orbit',
          tethers: [
            { a: 0, b: 2, lethal: false },
            { a: 2, b: 3, lethal: false },
            { a: 3, b: 0, lethal: false },
          ],
          hitFlash: 0,
        },
        timeSec,
        false
      );
    } else if (e.kind === 'horizon') {
      drawHorizonZ22(
        ctx,
        {
          x: cx,
          y: cy,
          hp: 3,
          maxHp: 3,
          state: 'active',
          fieldR: 78,
          gateAngle: -Math.PI * 0.75 + timeSec * 0.45,
          gateHalfSpan: 0.44,
          outerRot: timeSec * 1.15,
          innerRot: -timeSec * 1.75,
          ringExpand: 0,
          invertedTimer: 0,
          telegraphProg: 0,
          slingshotFlash: 0,
          gateLocked: false,
          hitFlash: 0,
          blades: [],
        },
        timeSec,
        false
      );
    } else if (e.kind === 'pendulum') {
      const theta = Math.sin(timeSec * 2.2) * 0.52;
      const ceilY = e.row * TILE_SIZE;
      drawPendulumV18(
        ctx,
        {
          x: cx,
          pivotY: ceilY + 8,
          ceilY,
          floorY: ceilY + 148,
          railMinX: cx - 72,
          railMaxX: cx + 72,
          baseArmLen: 112,
          armStretch: 0,
          theta,
          torsionBend: -Math.cos(timeSec * 2.2) * 5,
          sweepDir: 1,
          state: 'oscillate',
          zenithProgress: 0,
          cowlLift: 0,
          clutchDrop: 0,
          coreExposure: 0,
          opticTrack: Math.sin(timeSec * 2.2) * 0.7,
          opticTight: 0.15,
          pivotOx: 0,
          pivotOy: 0,
          pivotRipple: 0,
          bobRipple: 0,
          bobVib: 0,
          perturbTimer: 0,
          chromaticTimer: 0,
          shiver: 0,
          hitFlash: 0,
          hp: 4,
          maxHp: 4,
          sweepVeil: [],
          shockwaves: [],
          steamWisps: [],
        },
        timeSec,
        false
      );
    } else if (e.kind === 'glaive') {
      const surf: 1 | -1 = e.rotation === 2 ? -1 : 1;
      drawGlaiveR29(
        ctx,
        {
          x: cx,
          y: surf > 0 ? floorY - 20 : e.row * TILE_SIZE + 20,
          facing: -1,
          gDir: surf,
          armed: true,
          cradleSpread: Math.sin(timeSec * 3) * 1.1,
          lean: 0,
          lookY: Math.sin(timeSec * 1.5) * 0.3,
          charge: 0.25,
          critFlash: 0,
          hitFlash: 0,
          hp: 4,
          maxHp: 4,
          boomerangs: [],
          darts: [],
        },
        timeSec,
        false
      );
    } else if (e.kind === 'dredge') {
      const surf: 1 | -1 = e.rotation === 2 ? -1 : 1;
      const sY = surf > 0 ? floorY : e.row * TILE_SIZE;
      drawDredgeD30(
        ctx,
        {
          x: cx,
          y: sY + surf * 8,
          angle: Math.PI,
          flipY: surf > 0 ? -1 : 1,
          surface: surf,
          surfaceY: sY,
          state: 'swim',
          tailWag: Math.sin(timeSec * 7) * 4,
          finFlare: 0,
          telegraphX: cx,
          telegraphProgress: 0.35,
          freezeTimer: 0,
          freezeMax: 2.6,
          critFlash: 0,
          hitFlash: 0,
          hp: 4,
          maxHp: 4,
          trailPts: [],
          mines: [],
          splashWaves: [],
          crossBlasts: [],
        },
        timeSec,
        false
      );
    } else if (e.kind === 'boss') {
      drawSentinelPrimeBoss(
        ctx,
        cx,
        cy - 18,
        floorY + 32,
        timeSec,
        0.1,
        timeSec * 1.4,
        0.2,
        false,
        'active',
        Math.PI * 0.5,
        false,
        false,
        0,
        false
      );
    }
  }
}
