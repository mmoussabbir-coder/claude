// Enemy creation, AI and projectiles.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { TILE_SIZE, TileType, WireType, ZONES } from '../types';
import { getTetherAnchors } from '../enemyRendererNew';
import { getShooterPivot, getShooterRailMuzzle } from '../enemyRendererWave2';
import type { GameSimulation, Shockwave, EnemyEntity } from '../simulation';
import { clamp } from './helpers';

export function damageHostileEnemy(this: GameSimulation, target: EnemyEntity, dmg: number, dirX: number, label: string): void {
  if (!target.alive || target.invulnTimer > 0) return;
  target.hp -= dmg;
  target.hitFlash = 0.22;
  target.invulnTimer = 0.28;
  if (target.hp > 0) {
    target.vx = dirX * 220;
    target.recoil = 1;
    this.audio?.hurt();
    this.addShockwave(target.x, target.y, 76, '#38f9d7', 380);
    this.spawnParticles(target.x, target.y, 14, '#38f9d7', 210, 0.36, 3.4, 80, 'shard');
    this.addFloatingText(target.x, target.y - 24, `-${dmg}`, '#38f9d7', 1.0);
    return;
  }
  target.alive = false;
  target.koTimer = target.kind === 'boss' ? 0.85 : 0.36;
  target.vx = dirX * 260;
  target.vy = -180;
  const pts = target.kind === 'boss' ? 1200 : 250;
  this.score += pts;
  this.audio?.destroy();
  this.addShockwave(target.x, target.y, 108, '#38f9d7', 440);
  this.spawnEnemyExplosion(target.x, target.y, '#38f9d7', '#e879f9', target.kind === 'boss');
  this.addFloatingText(target.x, target.y - 28, `+${pts}`, '#38f9d7', 1.15);
  this.trauma = Math.min(1, this.trauma + 0.35);
  this.showToast(`${label} — Hostile unit neutralized! (+250)`);
}

export function makeEnemy(this: GameSimulation, 
  partial: Partial<EnemyEntity> & Pick<EnemyEntity, 'id' | 'kind' | 'x' | 'y' | 'baseX' | 'baseY' | 'floorY' | 'radius'>
): EnemyEntity {
  return {
    alive: true,
    hp: 1,
    maxHp: 1,
    invulnTimer: 0,
    koTimer: 0,
    hitFlash: 0,
    alertFlashTimer: 0,
    vx: 0,
    vy: 0,
    facing: 1,
    state: 'active',
    timer: 0,
    fireCooldown: 0,
    chargeAmt: 0,
    scaleX: 1,
    scaleY: 1,
    turnDelayTimer: 0,
    aegisPower: 0,
    blockRipple: 0,
    blockFlash: 0,
    shieldBulwarkTimer: 0,
    shieldParryTimer: 0,
    vulnTimer: 0,
    recoil: 0,
    launchRibbonAlpha: 0,
    anchors: [],
    anchorIdx: 0,
    nextAnchorIdx: 0,
    aimAngle: 0,
    rotation: 0,
    shellOpen: 0,
    wingSpread: 0,
    rotorAngle: 0,
    ringAngle2: 0,
    waveTimer: 0,
    spine: [],
    breachTarget: null,
    homeMinX: partial.baseX - 120,
    homeMaxX: partial.baseX + 120,
    waterSurfaceY: partial.baseY - 12,
    beamAngle: Math.PI * 0.5,
    beamSweepDir: 1,
    beamActive: false,
    beamTelegraph: false,
    pylonSpread: 0,
    overdrive: false,
    attackToggle: 0,
    bossComboLeft: 2,
    bossPylonTargets: [],
    bossBeamBounce: false,
    bossAnchorX: partial.baseX,
    surface: 1,
    bladeAngle: 0,
    bladeSpeed: 4.5,
    bladeSpread: 0,
    ribbon: [],
    slashTarget: null,
    mirrors: [],
    beamSegments: [],
    patternIndex: 0,
    coilSegs: [],
    anchorPoint: null,
    strikeAngle: 0,
    strikeTarget: null,
    aimLocked: false,
    tetherNodes: [],
    tetherCordActive: false,
    tetherTension: 0,
    tetherCutDur: 0.56,
    tetherWhips: [],
    tetherSweepRibbon: null,
    tetherCutStartA: null,
    tetherCutStartB: null,
    tetherCutEndA: null,
    tetherCutEndB: null,
    tetherWaveProg: 0,
    tetherWaveFrom: 0,
    latticeShards: [],
    latticeRelayIdx: 0,
    latticeRelayTimer: 1.4,
    latticeJump: null,
    latticeFormation: 'DIAMOND',
    latticePhase: 'orbit',
    latticeStrikeDur: 0.84,
    latticeTethers: [],
    horizonFieldR: 122,
    horizonGateAngle: -Math.PI * 0.78,
    horizonGateHalfSpan: 0.33,
    horizonOuterRot: 0,
    horizonInnerRot: 0,
    horizonRingExpand: 0,
    horizonInvertedTimer: 0,
    horizonTelegraphProg: 0,
    horizonSlingshotFlash: 0,
    horizonGateLockedTimer: 0,
    horizonGateDir: 1,
    horizonTargetX: partial.baseX,
    horizonTargetY: partial.baseY,
    horizonBlades: [],
    alertedTimer: 0,
    alertTargetX: partial.baseX,
    alertTargetY: partial.baseY,
    alarmRelayTargets: [],
    pendCeilY: partial.baseY - 8,
    pendPivotY: partial.baseY,
    pendRailMinX: partial.baseX - 110,
    pendRailMaxX: partial.baseX + 110,
    pendBaseArmLen: 138,
    pendTargetArmLen: 138,
    pendArmStretch: 0,
    pendArmStretchVel: 0,
    pendTheta: 0.48,
    pendOmega: 0,
    pendTorsionBend: 0,
    pendSweepDir: 1,
    pendZenithDur: 0.68,
    pendNadirTriggered: false,
    pendCowlLift: 0,
    pendCowlVel: 0,
    pendClutchDrop: 0,
    pendClutchVel: 0,
    pendCoreExposure: 0,
    pendOpticTrack: 0,
    pendOpticTight: 0,
    pendPivotOx: 0,
    pendPivotOy: 0,
    pendPivotOvx: 0,
    pendPivotOvy: 0,
    pendPivotRipple: 0,
    pendBobRipple: 0,
    pendBobVib: 0,
    pendPerturbTimer: 0,
    pendChromaticTimer: 0,
    pendShiver: 0,
    pendSteamCd: 0,
    pendAttackCd: 1.0,
    pendSweepVeil: [],
    pendShockwaves: [],
    pendSteamWisps: [],
    glaiveArmed: true,
    glaiveCradleSpread: 0,
    glaiveCradleVel: 0,
    glaiveLean: 0,
    glaiveLeanVel: 0,
    glaiveLookY: 0,
    glaiveCharge: 0,
    glaiveCritFlash: 0,
    glaiveRepositionDone: false,
    glaiveDartTimer: 1.0,
    glaiveBoomerangs: [],
    glaiveDarts: [],
    dredgeAngle: Math.PI,
    dredgeFlipY: -1,
    dredgeSurfaceY: partial.floorY,
    dredgeOppSurfaceY: null,
    dredgeTailWag: 0,
    dredgeTailVel: 0,
    dredgeFinFlare: 0,
    dredgeFinVel: 0,
    dredgeBreachChainLeft: 1,
    dredgeTelegraphX: partial.baseX,
    dredgeTelegraphMax: 0.56,
    dredgeFreezeTimer: 0,
    dredgeFreezeMax: 2.6,
    dredgeSlamDirY: 1,
    dredgeMineTimer: 1.8,
    dredgeCritFlash: 0,
    dredgeTrail: [],
    dredgeMines: [],
    dredgeSplashWaves: [],
    dredgeCrossBlasts: [],
    shooterHoverY: 8.0,
    shooterHoverVel: 0,
    shooterBodyPitch: 0,
    shooterBodyPitchVel: 0,
    shooterAimPitch: 0,
    shooterAimPitchTarget: 0,
    shooterKnockVx: 0,
    returnGraceTimer: 0,
    shooterShellSplit: 0,
    shooterShellSplitVel: 0,
    shooterRailRecoil: [0, 0, 0],
    shooterRailRecoilVel: [0, 0, 0],
    shooterRailSpread: 0,
    shooterRailSpreadVel: 0,
    shooterRailEnergy: 0,
    shooterRailFlash: [0, 0, 0],
    shooterBurstStep: 0,
    shooterBurstTimer: 0,
    shooterCoolingTimer: 0,
    shooterCoolingMix: 0,
    shooterGazeX: 0.45,
    shooterGazeY: 0,
    shooterSlitNarrow: 0,
    shooterEyeFlare: 0,
    shooterBlinkTimer: 0,
    shooterNextBlink: 2.6 + Math.random() * 2.4,
    shooterIdleScanTimer: 1.9,
    shooterIdleGoalY: 0,
    shooterChromaticTimer: 0,
    shooterCushionMagenta: 0,
    shooterFloorSparkCd: 0,
    shooterMistCd: 0,
    shooterLaserStart: null,
    shooterLaserEnd: null,
    shooterBolts: [],
    shooterRings: [],
    shooterMist: [],
    hackStunTimer: 0,
    hackCyanWindowTimer: 0,
    hackScanCooldown: 1.4 + Math.random() * 1.1,
    ...partial,
  };
}

/** Moves grounded enemies (hostile or hacked) riding on top of Conveyor belts cleanly with wall/edge gravity support. */
export function applyConveyorToEnemy(this: GameSimulation, e: EnemyEntity, dt: number): void {
  if (
    e.kind === 'drone' ||
    e.kind === 'turret' ||
    e.kind === 'blinker' ||
    e.kind === 'alarm' ||
    e.kind === 'manta' ||
    e.kind === 'lens' ||
    e.kind === 'coil' ||
    e.kind === 'tether' ||
    e.kind === 'lattice' ||
    e.kind === 'horizon' ||
    e.kind === 'pendulum' ||
    e.kind === 'dredge'
  ) {
    return;
  }
  if ((e.kind === 'cutter' || e.kind === 'glaive') && e.surface < 0) return;
  if (e.kind === 'cutter' && e.state === 'slash') return;

  const halfH = e.kind === 'boss' ? 30 : e.kind === 'shooter' ? 24 : 22;
  const footRow = clamp(Math.floor((e.y + halfH + 5) / TILE_SIZE), 0, this.level.rows - 1);
  const midCol = clamp(Math.floor(e.x / TILE_SIZE), 0, this.level.cols - 1);
  const floorTile = this.tiles[footRow]?.[midCol];
  const onConveyor =
    (floorTile === TileType.CONVEY_L || floorTile === TileType.CONVEY_R) &&
    Math.abs(e.y + halfH - footRow * TILE_SIZE) <= 8;

  if (onConveyor) {
    this.conveyorCarriedEnemies.add(e.id);
    const dir = floorTile === TileType.CONVEY_R ? 1 : -1;
    const stepX = dir * 155 * dt;
    const rad = Math.max(16, e.radius || 20);
    const sideCol = Math.floor((e.x + stepX + dir * rad) / TILE_SIZE);
    const bodyRow = clamp(Math.floor(e.y / TILE_SIZE), 0, this.level.rows - 1);
    if (!this.isTileSolid(sideCol, bodyRow, false)) {
      const minX = TILE_SIZE + rad;
      const maxX = (this.level.cols - 1) * TILE_SIZE - rad;
      e.x = clamp(e.x + stepX, minX, maxX);
      if (e.x < e.homeMinX) e.homeMinX = e.x;
      if (e.x > e.homeMaxX) e.homeMaxX = e.x;
    }
    return;
  }

  // Gravity catch ONLY when a grounded unit that rode a conveyor gets carried off the belt edge
  if (
    this.conveyorCarriedEnemies.has(e.id) &&
    (e.kind === 'sentinel' || e.kind === 'shield' || e.kind === 'magnet' || e.kind === 'shooter')
  ) {
    const hasFloorSupport =
      this.isTileSolid(midCol, footRow, true) ||
      this.tiles[footRow]?.[midCol] === TileType.ONEWAY ||
      this.tiles[footRow]?.[midCol] === TileType.BRIDGE_DECK ||
      this.tiles[footRow]?.[midCol] === TileType.FALL;
    if (!hasFloorSupport || e.y + halfH < footRow * TILE_SIZE - 4) {
      e.vy = clamp(e.vy + 1150 * dt, -500, 620);
      const ny = e.y + e.vy * dt;
      const nextFootRow = clamp(Math.floor((ny + halfH) / TILE_SIZE), 0, this.level.rows - 1);
      const nextTile = this.tiles[nextFootRow]?.[midCol];
      const landSupport =
        this.isTileSolid(midCol, nextFootRow, true) ||
        nextTile === TileType.ONEWAY ||
        nextTile === TileType.BRIDGE_DECK ||
        nextTile === TileType.FALL;
      if (e.vy >= 0 && landSupport && e.y + halfH <= nextFootRow * TILE_SIZE + 14) {
        e.y = nextFootRow * TILE_SIZE - halfH;
        e.floorY = nextFootRow * TILE_SIZE;
        e.vy = 0;
        this.conveyorCarriedEnemies.delete(e.id);
      } else {
        e.y = clamp(ny, TILE_SIZE + halfH, (this.level.rows - 1) * TILE_SIZE - halfH);
      }
    } else {
      this.conveyorCarriedEnemies.delete(e.id);
    }
  }
}

export function updateEnemies(this: GameSimulation, dt: number): void {
  const p = this.player;
  const edt = dt;
  const camCenterX = this.camera.x + this.camera.w * 0.5;
  const camCenterY = this.camera.y + this.camera.h * 0.5;
  const activeHalfW = this.camera.w * 0.5 + 880;
  const activeHalfH = this.camera.h * 0.5 + 720;

  for (const e of this.enemies) {
    if (!e.alive) {
      if (e.koTimer > 0) {
        e.koTimer = Math.max(0, e.koTimer - dt);
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.vy += 520 * dt;
        if (Math.random() < 0.55) {
          this.spawnParticles(e.x, e.y, 1, '#94a3b8', 65, 0.35, 3.8, -30, 'smoke');
          this.spawnParticles(e.x, e.y, 1, '#ffd166', 120, 0.22, 2.2, 120, 'spark');
        }
      }
      continue;
    }

    // Open-world streaming bubble: simulate visible & adjacent rooms live in real time, sleep distant off-screen wings
    if (
      this.continuousRegions.length > 0 &&
      e.kind !== 'boss' &&
      e.id !== this.hackedEnemyId &&
      e.alertedTimer <= 0 &&
      (Math.abs(e.x - camCenterX) > activeHalfW || Math.abs(e.y - camCenterY) > activeHalfH)
    ) {
      continue;
    }

    e.hitFlash = Math.max(0, e.hitFlash - dt);
    e.alertFlashTimer = Math.max(0, e.alertFlashTimer - dt);
    e.invulnTimer = Math.max(0, e.invulnTimer - dt);
    e.vulnTimer = Math.max(0, e.vulnTimer - dt);
    e.recoil = Math.max(0, e.recoil - dt * 5.2);
    e.blockFlash = Math.max(0, e.blockFlash - dt);
    e.blockRipple = Math.max(0, e.blockRipple - dt * 2.4);
    e.launchRibbonAlpha = Math.max(0, e.launchRibbonAlpha - dt * 2.8);
    const wasAlerted = e.alertedTimer > 0;
    e.alertedTimer = Math.max(0, e.alertedTimer - dt);
    e.returnGraceTimer = Math.max(0, e.returnGraceTimer - dt);
    const isAlerted = e.alertedTimer > 0;
    if (isAlerted && !wasAlerted) {
      e.alertFlashTimer = 0.42;
    }

    // Skip hostile AI & contact damage for the actively hacked unit
    if (e.id === this.hackedEnemyId) {
      continue;
    }

    // Deployed Friendly Shield SH-05 Aegis Bulwark (14s persistent cover + mirror barrier + anti-spike platform!)
    if (e.kind === 'shield' && e.shieldBulwarkTimer > 0) {
      e.shieldBulwarkTimer = Math.max(0, e.shieldBulwarkTimer - dt);
      e.aegisPower = 1;
      e.vx *= Math.exp(-dt * 12);
      e.vy = clamp(e.vy + 1150 * dt, -500, 620);
      const ny = e.y + e.vy * dt;
      const footRow = Math.floor((ny + 22) / TILE_SIZE);
      const midCol = Math.floor(e.x / TILE_SIZE);
      if (e.vy >= 0 && this.isTileSolid(midCol, footRow, false)) {
        e.y = footRow * TILE_SIZE - 22;
        e.floorY = footRow * TILE_SIZE;
        e.vy = 0;
      } else {
        e.y = ny;
      }
      if (e.shieldBulwarkTimer <= 0) {
        this.addShockwave(e.x, e.y, 72, '#ffd166', 320);
      }
      this.applyConveyorToEnemy(e, dt);
      continue;
    }

    // Metroidvania-friendly 2.5s overload stun after Neural Hack eject
    if (e.hackStunTimer > 0) {
      e.hackStunTimer = Math.max(0, e.hackStunTimer - dt);
      e.vx *= Math.exp(-dt * 8);
      if (
        e.kind !== 'drone' &&
        e.kind !== 'blinker' &&
        e.kind !== 'parasite' &&
        e.kind !== 'alarm' &&
        e.kind !== 'manta' &&
        e.kind !== 'dredge' &&
        e.kind !== 'turret' &&
        e.kind !== 'magnet' &&
        e.kind !== 'lens' &&
        e.kind !== 'cutter' &&
        e.kind !== 'glaive' &&
        e.kind !== 'coil' &&
        e.kind !== 'horizon'
      ) {
        e.vy = clamp(e.vy + 1100 * dt, -500, 620);
        const ny = e.y + e.vy * dt;
        const footRow = Math.floor((ny + 22) / TILE_SIZE);
        const midCol = Math.floor(e.x / TILE_SIZE);
        if (e.vy >= 0 && this.isTileSolid(midCol, footRow, true)) {
          e.y = footRow * TILE_SIZE - 22;
          e.floorY = footRow * TILE_SIZE;
          e.vy = 0;
        } else {
          e.y = ny;
        }
      }
      this.applyConveyorToEnemy(e, dt);
      continue;
    }

    // Periodic cyan telemetry/sync window on hackable patrol/exploration units
    if (
      e.kind === 'drone' ||
      e.kind === 'sentinel' ||
      e.kind === 'jumper' ||
      e.kind === 'parasite' ||
      e.kind === 'alarm' ||
      e.kind === 'manta' ||
      e.kind === 'dredge' ||
      e.kind === 'turret' ||
      e.kind === 'magnet' ||
      e.kind === 'lens' ||
      e.kind === 'cutter' ||
      e.kind === 'glaive' ||
      e.kind === 'coil' ||
      e.kind === 'horizon'
    ) {
      if (e.hackCyanWindowTimer > 0) {
        e.hackCyanWindowTimer = Math.max(0, e.hackCyanWindowTimer - dt);
      } else {
        e.hackScanCooldown -= dt;
        if (e.hackScanCooldown <= 0) {
          e.hackCyanWindowTimer = 1.35;
          e.hackScanCooldown = 2.6;
        }
      }
    }

    if (e.kind === 'sentinel') {
      // Unit S-04: Hovering magnetic glider — sprints straight to Alarm-announced position!
      const baseSpd = Math.abs(e.vx) || 85;
      if (isAlerted && Math.abs(e.alertTargetX - e.x) > 18) {
        const wantDir = e.alertTargetX >= e.x ? 1 : -1;
        e.vx = wantDir * baseSpd;
        e.facing = wantDir;
      }
      const moveMul = isAlerted ? 1.85 : 1;
      const nextX = e.x + e.vx * moveMul * dt;
      const aheadCol = Math.floor((nextX + Math.sign(e.vx) * 22) / TILE_SIZE);
      const curRow = Math.floor(e.y / TILE_SIZE);
      const aheadTile = this.tiles[curRow]?.[aheadCol] ?? TileType.SOLID;
      const hazardAhead =
        aheadTile === TileType.SPIKE ||
        aheadTile === TileType.PLASMA ||
        aheadTile === TileType.WATER ||
        aheadTile === TileType.LASER_GATE;
      const floorBelow = this.isTileSolid(aheadCol, curRow + 1, true);
      const wallAhead = this.isTileSolid(aheadCol, curRow, false);
      if (wallAhead || hazardAhead || !floorBelow) {
        if (!isAlerted) {
          e.vx *= -1;
          e.facing = e.vx > 0 ? 1 : -1;
        }
      } else {
        e.x = nextX;
      }
    } else if (e.kind === 'drone') {
      // Unit D-02: Orbital probe — flies directly to Alarm-announced coordinates when alerted!
      e.timer += dt * (isAlerted ? 1.35 : 1);
      if (isAlerted) {
        const wantX = e.alertTargetX;
        const wantY = Math.max(TILE_SIZE * 1.6, e.alertTargetY - 82);
        const toX = wantX - e.x;
        const toY = wantY - e.y;
        const toDist = Math.hypot(toX, toY);
        if (toDist > 26) {
          const stepSpd = 205;
          const nx = e.x + (toX / toDist) * Math.min(toDist, stepSpd * dt);
          const ny = e.y + (toY / toDist) * Math.min(toDist, stepSpd * dt);
          this.movePosSlide(e, nx, ny, 15);
        }
        e.facing = p.x >= e.x ? 1 : -1;
      } else {
        const wantX = e.baseX + Math.sin(e.timer * 1.45) * 105;
        const wantY = e.baseY + Math.sin(e.timer * 2.9) * 26;
        const [dxR, dyR] = this.moveTowards2D(e.x, e.y, wantX, wantY, 4.2, 185, dt);
        this.movePosSlide(e, dxR, dyR, 15);
        e.facing = Math.cos(e.timer * 1.45) >= 0 ? 1 : -1;
      }
      e.fireCooldown = Math.max(0, e.fireCooldown - dt);

      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const inCone =
        (isAlerted ? Math.hypot(dx, dy) < 520 : dy > 16 && dy < 280 && Math.abs(dx) < 165) &&
        this.hasLineOfSight(e.x, e.y, p.x, p.y);
      if (inCone && e.fireCooldown <= 0) {
        e.fireCooldown = isAlerted ? 1.35 : 2.35;
        const ang = Math.atan2(dy, dx);
        e.aimAngle = ang;
        this.projectiles.push({
          x: e.x + Math.cos(ang) * 18,
          y: e.y + Math.sin(ang) * 18,
          vx: Math.cos(ang) * (isAlerted ? 345 : 285),
          vy: Math.sin(ang) * (isAlerted ? 345 : 285),
          life: 2.2,
          radius: 5.5,
        });
        this.audio?.turretFire();
        this.spawnParticles(e.x, e.y + 12, 5, '#e879f9', 100, 0.22, 2.8, 0);
      }
    } else if (e.kind === 'turret') {
      // Unit T-03: 2-HP Rotatable Wall/Ceiling/Floor Turret (Damaged 1-HP or Alerted fires faster & wider!)
      const damaged = e.hp === 1;
      if (damaged && Math.random() < 0.14) {
        this.spawnParticles(e.x - 10, e.y + 6, 1, '#ff2266', 110, 0.25, 2.4, 240);
      }
      const baseAim =
        e.rotation === 0
          ? Math.PI * 0.5
          : e.rotation === 1
          ? 0
          : e.rotation === 2
          ? -Math.PI * 0.5
          : Math.PI;
      const dist = Math.hypot(p.x - e.x, p.y - e.y);
      const rawAng = Math.atan2(p.y - e.y, p.x - e.x);
      const angDiff = Math.atan2(Math.sin(rawAng - baseAim), Math.cos(rawAng - baseAim));
      const maxRange = isAlerted ? 660 : 480;
      const maxArc = isAlerted ? Math.PI * 0.62 : Math.PI * 0.46;
      if (dist < maxRange && Math.abs(angDiff) <= maxArc && this.hasLineOfSight(e.x, e.y, p.x, p.y)) {
        e.aimAngle = baseAim + clamp(angDiff, -maxArc, maxArc);
        e.timer -= dt * (isAlerted ? 1.45 : 1);
        if (e.state === 'cooldown' && e.timer <= 0) {
          e.state = 'telegraph';
          e.timer = damaged ? 0.42 : 0.56;
          e.chargeAmt = 0;
          this.audio?.blinkerPing();
        } else if (e.state === 'telegraph') {
          e.chargeAmt = clamp(1 - e.timer / (damaged ? 0.42 : 0.56), 0, 1);
          if (e.timer <= 0) {
            e.state = 'cooldown';
            e.timer = damaged ? 1.2 : 1.85;
            e.chargeAmt = 0;
            e.recoil = 1;
            const spd = damaged || isAlerted ? 405 : 340;
            this.projectiles.push({
              x: e.x + Math.cos(e.aimAngle) * 24,
              y: e.y + Math.sin(e.aimAngle) * 24,
              vx: Math.cos(e.aimAngle) * spd,
              vy: Math.sin(e.aimAngle) * spd,
              life: 2.2,
              radius: 6,
            });
            this.audio?.turretFire();
            this.spawnParticles(
              e.x + Math.cos(e.aimAngle) * 22,
              e.y + Math.sin(e.aimAngle) * 22,
              6,
              damaged ? '#ff2266' : '#e879f9',
              130,
              0.24,
              3,
              0
            );
          }
        }
      } else {
        e.state = 'cooldown';
        e.chargeAmt = 0;
        e.timer = Math.max(e.timer, 0.7);
      }
    } else if (e.kind === 'jumper') {
      // Unit J-04: Kinetic charging parabolic leaper — leaps aggressively toward Alarm-announced position!
      const tgtX = isAlerted ? e.alertTargetX : p.x;
      const tgtY = isAlerted ? e.alertTargetY : p.y;
      if (e.state === 'active') {
        e.scaleX += (1 - e.scaleX) * Math.min(1, dt * 11);
        e.scaleY += (1 - e.scaleY) * Math.min(1, dt * 11);
        e.chargeAmt = 0;
        e.timer -= dt * (isAlerted ? 1.45 : 1);
        const dx = tgtX - e.x;
        const canSee = isAlerted || this.hasLineOfSight(e.x, e.y, p.x, p.y);
        if (canSee && Math.abs(dx) > 12) e.facing = dx >= 0 ? 1 : -1;
        if (canSee && e.timer <= 0 && Math.hypot(dx, tgtY - e.y) < (isAlerted ? 920 : 580)) {
          e.state = 'charge';
          e.timer = isAlerted ? 0.42 : 0.55;
          e.chargeAmt = 0;
        }
      } else if (e.state === 'charge') {
        const chargeDur = isAlerted ? 0.42 : 0.55;
        e.timer -= dt;
        e.chargeAmt = clamp(1 - e.timer / chargeDur, 0, 1);
        e.scaleX = 1 + e.chargeAmt * 0.18;
        e.scaleY = 1 - e.chargeAmt * 0.18;
        if (e.timer <= 0) {
          e.state = 'air';
          const dx = tgtX - e.x;
          const dir = Math.abs(dx) > 12 ? (dx >= 0 ? 1 : -1) : e.facing;
          e.facing = dir;
          const desiredSpd = clamp(Math.abs(dx) * 1.25, 145, isAlerted ? 360 : 260);
          e.vx = dir * desiredSpd;
          e.vy = -560;
          e.scaleX = 0.8;
          e.scaleY = 1.24;
          e.chargeAmt = 0;
          e.launchRibbonAlpha = 1;
          this.addShockwave(e.x, e.y + 20, 56, '#e879f9', 260);
          this.spawnParticles(e.x, e.y + 18, 10, '#e879f9', 150, 0.3, 3.2, 60);
          if (Math.abs(e.x - p.x) < 620) this.audio?.jump();
        }
      } else if (e.state === 'air') {
        e.vy = clamp(e.vy + 1280 * dt, -700, 740);
        e.scaleX += (0.86 - e.scaleX) * Math.min(1, dt * 8);
        e.scaleY += (1.16 - e.scaleY) * Math.min(1, dt * 8);

        const nextX = e.x + e.vx * dt;
        const wallCol = Math.floor((nextX + Math.sign(e.vx) * 20) / TILE_SIZE);
        const curRow = Math.floor(e.y / TILE_SIZE);
        if (this.isTileSolid(wallCol, curRow, false)) {
          e.vx *= -0.5;
        } else {
          e.x = nextX;
        }

        const nextY = e.y + e.vy * dt;
        const headRow = Math.floor((nextY - 22) / TILE_SIZE);
        const footRow = Math.floor((nextY + 22) / TILE_SIZE);
        const midCol = Math.floor(e.x / TILE_SIZE);

        if (e.vy < 0 && this.isTileSolid(midCol, headRow, false)) {
          e.vy = 20;
        } else if (e.vy > 0 && this.isTileSolid(midCol, footRow, false)) {
          e.y = footRow * TILE_SIZE - 22;
          e.floorY = footRow * TILE_SIZE;
          e.vx = 0;
          e.vy = 0;
          e.state = 'land';
          e.timer = 0.28;
          e.hackCyanWindowTimer = 1.35; // Landing recovery opens cyan Neural Hack window!
          e.scaleX = 1.26;
          e.scaleY = 0.76;
          this.addShockwave(e.x, e.floorY, 50, '#4ef2d2', 240);
          this.spawnParticles(e.x, e.floorY - 2, 8, '#4ef2d2', 110, 0.26, 2.8, 120);
        } else {
          e.y = nextY;
        }
      } else if (e.state === 'land') {
        e.timer -= dt;
        e.scaleX += (1 - e.scaleX) * Math.min(1, dt * 12);
        e.scaleY += (1 - e.scaleY) * Math.min(1, dt * 12);
        if (e.timer <= 0) {
          e.state = 'active';
          e.timer = isAlerted ? 0.55 : 0.95;
        }
      }
    } else if (e.kind === 'shield') {
      // Unit SH-05: Heavy Obsidian Monolith — pursues detected player steadily, damages AND shoves on impact!
      const tgtX = isAlerted ? e.alertTargetX : p.x;
      const tgtY = isAlerted ? e.alertTargetY : p.y;
      const dx = tgtX - e.x;
      const dy = tgtY - e.y;
      const dist = Math.hypot(dx, dy);
      const curRow = Math.floor(e.y / TILE_SIZE);

      if (isAlerted || (dist < 480 && this.hasLineOfSight(e.x, e.y, p.x, p.y))) {
        e.state = 'guard';
        e.aegisPower = Math.min(1, e.aegisPower + dt * 4);
        const desiredDir: 1 | -1 = dx >= 0 ? 1 : -1;
        if (desiredDir !== e.facing) {
          // Player flanked behind SH-05: 0.58s turn delay preserves rear-core Dash punish window!
          e.turnDelayTimer += dt * (isAlerted ? 1.35 : 1);
          if (e.turnDelayTimer >= 0.58) {
            e.facing = desiredDir;
            e.turnDelayTimer = 0;
          }
        } else {
          e.turnDelayTimer = 0;
          // March actively toward target to close distance and bash Nova back!
          if (Math.abs(dx) > 10) {
            const marchSpd = isAlerted ? 125 : 96;
            const stepX = e.x + e.facing * Math.min(Math.abs(dx), marchSpd * dt);
            const aheadCol = Math.floor((stepX + e.facing * 24) / TILE_SIZE);
            const aheadTile = this.tiles[curRow]?.[aheadCol] ?? TileType.SOLID;
            const hazardAhead =
              aheadTile === TileType.SPIKE ||
              aheadTile === TileType.PLASMA ||
              aheadTile === TileType.WATER ||
              aheadTile === TileType.LASER_GATE;
            if (!this.isTileSolid(aheadCol, curRow, false) && !hazardAhead && this.isTileSolid(aheadCol, curRow + 1, true)) {
              e.x = stepX;
            }
          }
        }
      } else {
        // Calm slow hover patrol
        e.state = 'active';
        e.turnDelayTimer = 0;
        e.aegisPower = Math.max(0.7, e.aegisPower - dt * 1.2);
        const spd = Math.abs(e.vx) || 44;
        const nextX = e.x + e.facing * spd * dt;
        const aheadCol = Math.floor((nextX + e.facing * 24) / TILE_SIZE);
        const aheadTile = this.tiles[curRow]?.[aheadCol] ?? TileType.SOLID;
        const hazardAhead =
          aheadTile === TileType.SPIKE ||
          aheadTile === TileType.PLASMA ||
          aheadTile === TileType.WATER ||
          aheadTile === TileType.LASER_GATE;
        const floorBelow = this.isTileSolid(aheadCol, curRow + 1, true);
        const wallAhead = this.isTileSolid(aheadCol, curRow, false);
        if (wallAhead || hazardAhead || !floorBelow) {
          e.facing = e.facing === 1 ? -1 : 1;
        } else {
          e.x = nextX;
        }
      }
    } else if (e.kind === 'blinker') {
      // Unit B-07: Split-shell phase warper — warps toward Alarm-announced position when alerted!
      e.timer -= dt * (isAlerted ? 1.4 : 1);
      const curA = e.anchors[e.anchorIdx];
      if (e.state === 'active') {
        if (!isAlerted) {
          e.x = curA.x + Math.cos(this.worldTime * 2.2 + e.anchorIdx) * 10;
          e.y = curA.y + Math.sin(this.worldTime * 3.1 + e.anchorIdx) * 8;
        }
        if (e.timer <= 0 && (e.anchors.length > 1 || isAlerted)) {
          e.state = 'telegraph';
          e.timer = isAlerted ? 0.72 : 1.05;
          e.nextAnchorIdx = (e.anchorIdx + 1) % e.anchors.length;
          if (Math.abs(e.x - p.x) < 680) this.audio?.blinkerPing();
        }
      } else {
        e.x += (Math.random() - 0.5) * 3;
        e.y += (Math.random() - 0.5) * 3;
        if (e.timer <= 0) {
          this.spawnParticles(e.x, e.y, 12, '#e879f9', 160, 0.34, 3.2, 0);
          this.addShockwave(e.x, e.y, 60, '#e879f9', 320);
          if (isAlerted) {
            const warpX = clamp(e.alertTargetX + (e.x < e.alertTargetX ? -78 : 78), TILE_SIZE * 1.5, (this.level.cols - 1.5) * TILE_SIZE);
            const warpY = clamp(e.alertTargetY - 36, TILE_SIZE * 1.5, (this.level.rows - 2.2) * TILE_SIZE);
            if (this.isCircleFree(warpX, warpY, 14)) {
              e.x = warpX;
              e.y = warpY;
            } else {
              e.anchorIdx = e.nextAnchorIdx;
              e.x = e.anchors[e.anchorIdx].x;
              e.y = e.anchors[e.anchorIdx].y;
            }
          } else {
            e.anchorIdx = e.nextAnchorIdx;
            e.x = e.anchors[e.anchorIdx].x;
            e.y = e.anchors[e.anchorIdx].y;
          }
          e.state = 'active';
          e.timer = isAlerted ? 1.45 : 2.0;
          e.vulnTimer = 0.7; // Cyan post-blink stabilization window!
          this.spawnParticles(e.x, e.y, 14, '#4ef2d2', 180, 0.36, 3.5, 0);
          this.addShockwave(e.x, e.y, 72, '#4ef2d2', 360);
          if (Math.abs(e.x - p.x) < 680) this.audio?.blinkerWarp();
        }
      }
    } else if (e.kind === 'shooter') {
      // Unit R-08 · THE SHOOTER (Artilleur Tri-Rail):
      // Patrols floor -> Lock (0.65s dashed laser) -> 3-shot staggered Tri-Rail Burst (140ms) -> 0.85s Mint-Cyan Cooling CRIT window!
      const edt = dt * (p.freezeTimer > 0 ? 0.35 : 1);
      const piv = getShooterPivot(e.x, e.floorY, e.shooterHoverY);
      const dxP = p.x - piv.x;
      const dyP = p.y - piv.y;
      const distP = Math.hypot(dxP, dyP);
      const detectRange = isAlerted ? 640 : 470;
      const maxRad = (28 * Math.PI) / 180;

      // Decay flashes & timers
      e.shooterChromaticTimer = Math.max(0, e.shooterChromaticTimer - dt);
      e.shooterEyeFlare = Math.max(0, e.shooterEyeFlare - edt * 5.2);
      e.shooterCushionMagenta = Math.max(0, e.shooterCushionMagenta - edt * 2.6);
      for (let ri = 0; ri < 3; ri++) {
        e.shooterRailFlash[ri] = Math.max(0, e.shooterRailFlash[ri] - edt * 8.5);
      }

      // Knockback motion decay (clamped safely against walls & ledges)
      if (Math.abs(e.shooterKnockVx) > 2) {
        const knX = e.x + e.shooterKnockVx * edt;
        const knSideCol = Math.floor((knX + Math.sign(e.shooterKnockVx) * 20) / TILE_SIZE);
        const knRow = Math.floor((e.floorY - 22) / TILE_SIZE);
        const knFloorRow = Math.floor((e.floorY + 6) / TILE_SIZE);
        if (!this.isTileSolid(knSideCol, knRow, false) && this.isTileSolid(knSideCol, knFloorRow, true)) {
          e.x = knX;
        }
        e.shooterKnockVx *= Math.exp(-edt * 8.5);
      } else {
        e.shooterKnockVx = 0;
      }

      // Post-Salvo 0.85s Mint-Cyan Cooling Window + Rising Thermal Mist Wisps
      if (e.shooterCoolingTimer > 0) {
        e.shooterCoolingTimer = Math.max(0, e.shooterCoolingTimer - edt);
        e.shooterMistCd -= edt;
        if (e.shooterMistCd <= 0) {
          e.shooterMistCd = 0.065;
          const mMid = getShooterRailMuzzle(
            e.x,
            e.floorY,
            e.shooterHoverY,
            e.facing,
            e.shooterAimPitch,
            e.shooterBodyPitch,
            e.shooterRailSpread,
            e.shooterRailRecoil,
            1
          );
          const tM = Math.random() * 0.72;
          const mx = piv.x + e.facing * 14 + (mMid.x - (piv.x + e.facing * 14)) * tM;
          const my = piv.y + (mMid.y - piv.y) * tM + (Math.random() - 0.5) * 8;
          e.shooterMist.push({
            x: mx,
            y: my,
            vx: (Math.random() - 0.5) * 14 - e.facing * 8,
            vy: -(16 + Math.random() * 20),
            r: 1.8 + Math.random() * 2.2,
            grow: 7.5,
            life: 0.48 + Math.random() * 0.32,
            maxLife: 0.8,
          });
        }
      }
      e.shooterCoolingMix += ((e.shooterCoolingTimer > 0 ? 1 : 0) - e.shooterCoolingMix) * Math.min(1, edt * 12);

      // State targets
      let tgtHover = 8.0 + Math.sin(this.worldTime * 2.4) * 1.4;
      let tgtBodyPitch = 0;
      let tgtSpread = 0;
      let tgtRailEnergy = 0;
      let tgtSlit = 0;
      let desiredVx = 0;
      let trackPlayer = false;

      if (e.state === 'idle') {
        desiredVx = e.facing * 58;
        tgtBodyPitch = 0.045;
        e.shooterIdleScanTimer -= edt;
        if (e.shooterIdleScanTimer <= 0) {
          e.shooterIdleScanTimer = 1.9 + Math.random() * 2.2;
          e.shooterIdleGoalY = (Math.random() - 0.5) * 0.22;
        }
        // Detect player inside corridor range with clear line of sight & engage VISÉE (lock)
        if (distP < detectRange && Math.abs(dyP) < 250 && this.hasLineOfSight(piv.x, piv.y, p.x, p.y)) {
          if (Math.abs(dxP) > 10) e.facing = dxP >= 0 ? 1 : -1;
          e.state = 'lock';
          e.timer = 0.65;
          e.shooterCoolingTimer = 0;
          e.shooterRailSpreadVel += 12;
          if (distP < 680) this.audio?.shooterLock();
        }
      } else if (e.state === 'lock') {
        trackPlayer = true;
        if (Math.abs(dxP) > 16) e.facing = dxP >= 0 ? 1 : -1;
        tgtSpread = 1.0;
        tgtRailEnergy = 0.82;
        tgtSlit = 0.86;
        tgtHover = 7.4 + Math.sin(this.worldTime * 5.2) * 0.7;
        e.timer -= edt;
        if (distP > detectRange + 150 || !this.hasLineOfSight(piv.x, piv.y, p.x, p.y)) {
          e.state = 'idle';
        } else if (e.timer <= 0) {
          e.state = 'burst';
          e.shooterBurstStep = 0;
          e.shooterBurstTimer = 0.04;
          e.shooterRailSpreadVel += 14;
        }
      } else if (e.state === 'burst') {
        if (e.shooterCoolingTimer > 0) {
          // 0.85s Mint-Cyan Thermal Cooling Window (CRIT opening!)
          tgtSpread = 0.62;
          tgtRailEnergy = 0;
          tgtSlit = 0.14;
          tgtHover = 8.4 + Math.sin(this.worldTime * 3.0) * 0.9;
          if (e.shooterCoolingTimer <= 0.01) {
            if (distP < detectRange + 60 && Math.abs(dyP) < 270 && this.hasLineOfSight(piv.x, piv.y, p.x, p.y)) {
              if (Math.abs(dxP) > 14) e.facing = dxP >= 0 ? 1 : -1;
              e.state = 'lock';
              e.timer = 0.65;
              e.shooterRailSpreadVel += 12;
              if (distP < 680) this.audio?.shooterLock();
            } else {
              e.state = 'idle';
            }
          }
        } else {
          trackPlayer = true;
          tgtSpread = 1.0;
          tgtRailEnergy = 1.0;
          tgtSlit = 0.95;
          tgtHover = 7.0;
          e.shooterBurstTimer -= edt;
          if (e.shooterBurstTimer <= 0) {
            const railIdx = (e.shooterBurstStep % 3) as 0 | 1 | 2;
            const m = getShooterRailMuzzle(
              e.x,
              e.floorY,
              e.shooterHoverY,
              e.facing,
              e.shooterAimPitch,
              e.shooterBodyPitch,
              e.shooterRailSpread,
              e.shooterRailRecoil,
              railIdx
            );
            const boltSpeed = 415;
            e.shooterBolts.push({
              x: m.x,
              y: m.y,
              vx: Math.cos(m.ang) * boltSpeed,
              vy: Math.sin(m.ang) * boltSpeed,
              ang: m.ang,
              life: 1.5,
              trail: [{ x: m.x, y: m.y }],
            });
            // Independent damped spring kickback on the fired rail + body counter-recoil
            e.shooterRailRecoil[railIdx] = 6.4;
            e.shooterRailRecoilVel[railIdx] = 42;
            e.shooterRailFlash[railIdx] = 1.0;
            e.shooterEyeFlare = 1.0;
            e.shooterCushionMagenta = 1.0;
            e.shooterBodyPitchVel -= 2.4;
            e.shooterHoverVel -= 18;
            e.shooterRings.push({
              x: m.x,
              y: m.y,
              ang: m.ang,
              r: 2.2,
              maxR: 13.5,
              alpha: 0.95,
            });
            this.spawnParticles(e.x - e.facing * 4, e.floorY - 1.5, 3, '#f0abfc', 85, 0.24, 1.8, 95);
            if (distP < 720) this.audio?.shooterShot(railIdx);

            e.shooterBurstStep++;
            if (e.shooterBurstStep >= 3) {
              e.shooterCoolingTimer = 0.85;
              e.shooterBurstStep = 0;
              e.shooterBurstTimer = 0.42;
              if (distP < 720) this.audio?.shooterCool();
            } else {
              e.shooterBurstTimer = 0.14; // Exact 140ms stagger Top -> Mid -> Bot
            }
          }
        }
      } else if (e.state === 'hit') {
        e.timer -= edt;
        const decay = Math.exp(-Math.max(0, 0.52 - e.timer) * 3.0);
        tgtSpread = 1.15 * decay;
        tgtHover = 9.0;
        if (e.timer <= 0) {
          e.state = distP < detectRange ? 'lock' : 'idle';
          e.timer = 0.65;
          e.shooterBurstStep = 0;
        }
      }

      // Floor patrol with wall + ledge bounds check
      e.vx += (desiredVx - e.vx) * Math.min(1, edt * 8);
      if (Math.abs(e.vx) > 1.5) {
        const nextX = e.x + e.vx * edt;
        const dirMove = Math.sign(e.vx);
        const aheadCol = Math.floor((nextX + dirMove * 24) / TILE_SIZE);
        const bodyRow = Math.floor((e.floorY - 22) / TILE_SIZE);
        const floorRow = Math.floor((e.floorY + 6) / TILE_SIZE);
        const wallAhead = this.isTileSolid(aheadCol, bodyRow, false);
        const floorBelow = this.isTileSolid(aheadCol, floorRow, true);
        if (wallAhead || !floorBelow) {
          e.facing = e.facing === 1 ? -1 : 1;
          e.vx = 0;
        } else {
          e.x = nextX;
          if (Math.abs(e.vx) > 28) {
            e.shooterFloorSparkCd -= edt;
            if (e.shooterFloorSparkCd <= 0) {
              e.shooterFloorSparkCd = 0.16;
              this.spawnParticles(e.x - e.facing * 5, e.floorY - 1.2, 1, '#38f6d2', 52, 0.22, 1.6, 95);
            }
          }
        }
      }

      // Smooth elevation pitch aiming (±28°)
      if (trackPlayer) {
        const fwd = dxP * e.facing;
        if (fwd > -18) {
          e.shooterAimPitchTarget = clamp(Math.atan2(dyP, Math.max(24, fwd)), -maxRad, maxRad);
        }
      } else if (e.state === 'idle') {
        e.shooterAimPitchTarget = e.shooterIdleGoalY;
      }
      e.shooterAimPitch += (e.shooterAimPitchTarget - e.shooterAimPitch) * Math.min(1, edt * 11);

      // Damped springs for hover, counter-recoil, cowl split & all 3 rails
      e.shooterHoverVel += ((tgtHover - e.shooterHoverY) * 160 - e.shooterHoverVel * 13) * edt;
      e.shooterHoverY = clamp(e.shooterHoverY + e.shooterHoverVel * edt, 2.0, 16.0);

      e.shooterBodyPitchVel += ((tgtBodyPitch - e.shooterBodyPitch) * 135 - e.shooterBodyPitchVel * 11.5) * edt;
      e.shooterBodyPitch = clamp(e.shooterBodyPitch + e.shooterBodyPitchVel * edt, -0.26, 0.24);

      e.shooterShellSplitVel += ((0 - e.shooterShellSplit) * 185 - e.shooterShellSplitVel * 11.5) * edt;
      e.shooterShellSplit = clamp(e.shooterShellSplit + e.shooterShellSplitVel * edt, 0, 9.0);

      e.shooterRailSpreadVel += ((tgtSpread - e.shooterRailSpread) * 165 - e.shooterRailSpreadVel * 12) * edt;
      e.shooterRailSpread = clamp(e.shooterRailSpread + e.shooterRailSpreadVel * edt, -0.1, 1.8);

      for (let ri = 0; ri < 3; ri++) {
        e.shooterRailRecoilVel[ri] += ((0 - e.shooterRailRecoil[ri]) * 210 - e.shooterRailRecoilVel[ri] * 13) * edt;
        e.shooterRailRecoil[ri] = clamp(e.shooterRailRecoil[ri] + e.shooterRailRecoilVel[ri] * edt, -2.5, 13.5);
      }

      e.shooterRailEnergy += (tgtRailEnergy - e.shooterRailEnergy) * Math.min(1, edt * 13);
      e.shooterSlitNarrow += (tgtSlit - e.shooterSlitNarrow) * Math.min(1, edt * 13);

      // Gaze tracking & natural blink in idle
      e.shooterGazeX += (0.55 - e.shooterGazeX) * Math.min(1, edt * 12);
      const tgtGazeY = clamp(e.shooterAimPitch / maxRad, -0.9, 0.9);
      e.shooterGazeY += (tgtGazeY - e.shooterGazeY) * Math.min(1, edt * 12);

      if (e.state === 'idle') {
        if (e.shooterBlinkTimer > 0) e.shooterBlinkTimer = Math.max(0, e.shooterBlinkTimer - edt);
        else {
          e.shooterNextBlink -= edt;
          if (e.shooterNextBlink <= 0) {
            e.shooterBlinkTimer = 0.12;
            e.shooterNextBlink = 2.6 + Math.random() * 3.0;
          }
        }
      } else {
        e.shooterBlinkTimer = 0;
      }

      // Sync world Y to hovering cowl pivot
      e.y = e.floorY - e.shooterHoverY - 22;

      // Compute raycast-clipped targeting laser sight during lock & active burst
      if (e.state === 'lock' || (e.state === 'burst' && e.shooterCoolingTimer <= 0)) {
        const m = getShooterRailMuzzle(
          e.x,
          e.floorY,
          e.shooterHoverY,
          e.facing,
          e.shooterAimPitch,
          e.shooterBodyPitch,
          e.shooterRailSpread,
          e.shooterRailRecoil,
          1
        );
        const solidHit = this.raycastSolid(m.x, m.y, m.ang, 460);
        let endX = solidHit.x;
        let endY = solidHit.y;
        // Also clip laser cleanly against player AABB if closer than wall
        const cos = Math.cos(m.ang);
        const sin = Math.sin(m.ang);
        const bestSolidT = Math.hypot(endX - m.x, endY - m.y);
        const tx1 = (p.x - 14 - m.x) / (Math.abs(cos) > 1e-5 ? cos : 1e-5);
        const tx2 = (p.x + 14 - m.x) / (Math.abs(cos) > 1e-5 ? cos : 1e-5);
        const ty1 = (p.y - 20 - m.y) / (Math.abs(sin) > 1e-5 ? sin : 1e-5);
        const ty2 = (p.y + 20 - m.y) / (Math.abs(sin) > 1e-5 ? sin : 1e-5);
        const tMin = Math.max(Math.min(tx1, tx2), Math.min(ty1, ty2));
        const tMax = Math.min(Math.max(tx1, tx2), Math.max(ty1, ty2));
        if (tMax >= 0 && tMin <= tMax && tMin > 0 && tMin < bestSolidT) {
          endX = m.x + cos * tMin;
          endY = m.y + sin * tMin;
        }
        e.shooterLaserStart = { x: m.x, y: m.y };
        e.shooterLaserEnd = { x: endX, y: endY };
      } else {
        e.shooterLaserStart = null;
        e.shooterLaserEnd = null;
      }

      // Update Plasma Bolts (solid wall/floor/ceiling splash + player hit check)
      for (let bi = e.shooterBolts.length - 1; bi >= 0; bi--) {
        const b = e.shooterBolts[bi];
        b.x += b.vx * edt;
        b.y += b.vy * edt;
        b.trail.unshift({ x: b.x, y: b.y });
        if (b.trail.length > 10) b.trail.pop();
        b.life -= edt;

        const bc = Math.floor(b.x / TILE_SIZE);
        const br = Math.floor(b.y / TILE_SIZE);
        const dynBoltHit = this.checkDynamicOrThinPointHit(b.x, b.y, 4);
        if (this.isTileSolid(bc, br, false) || dynBoltHit.hit) {
          this.spawnParticles(b.x, b.y, 7, dynBoltHit.hit ? (dynBoltHit.color ?? '#38f9d7') : '#f0abfc', 135, 0.28, 2.2, 220);
          this.spawnParticles(b.x, b.y, 4, '#38f6d2', 95, 0.24, 1.8, 180);
          if (dynBoltHit.hit) this.emitBlockSparks(b.x, b.y, dynBoltHit.color);
          e.shooterBolts.splice(bi, 1);
          continue;
        }
        // Piloted or Deployed Shield SH-05 intercepts & reflects Shooter R-08 Tri-Rail Bolts!
        let blockedByShield = false;
        for (const s of this.enemies) {
          if (!s.alive || s.kind !== 'shield') continue;
          if (s.id !== this.hackedEnemyId && s.shieldBulwarkTimer <= 0) continue;
          if (Math.hypot(b.x - (s.x + s.facing * 14), b.y - s.y) < 38) {
            if (s.shieldBulwarkTimer > 0 || s.shieldParryTimer > 0) {
              this.reflectProjectileFromShield(s, b.x, b.y, b.vx, b.vy);
            } else {
              s.blockFlash = 0.28;
              s.blockRipple = 1.0;
              this.audio?.armoredParry();
              this.spawnParticles(b.x, b.y, 10, '#38f9d7', 160, 0.25, 2.8, 0);
            }
            e.shooterBolts.splice(bi, 1);
            blockedByShield = true;
            break;
          }
        }
        if (blockedByShield) continue;
        // Player collision (dodgeable by jump, dash, or gravity flip)
        if (Math.abs(b.x - p.x) < 16 && Math.abs(b.y - p.y) < 21) {
          this.spawnParticles(b.x, b.y, 10, '#f0abfc', 165, 0.3, 2.6, 120);
          e.shooterBolts.splice(bi, 1);
          if (p.dashTimer <= 0) {
            this.damagePlayer(false);
          }
          continue;
        }
        if (b.life <= 0) e.shooterBolts.splice(bi, 1);
      }

      // Update Muzzle Shockwave Rings
      for (let ri = e.shooterRings.length - 1; ri >= 0; ri--) {
        const mr = e.shooterRings[ri];
        mr.r += (mr.maxR - mr.r) * Math.min(1, edt * 15);
        mr.alpha -= edt * 5.2;
        if (mr.alpha <= 0.01) e.shooterRings.splice(ri, 1);
      }

      // Update Cooling Mist Wisps
      for (let mi = e.shooterMist.length - 1; mi >= 0; mi--) {
        const ms = e.shooterMist[mi];
        ms.x += ms.vx * edt;
        ms.y += ms.vy * edt;
        ms.r += ms.grow * edt;
        ms.life -= edt;
        if (ms.life <= 0) e.shooterMist.splice(mi, 1);
      }
    } else if (e.kind === 'parasite') {
      // Unit P-06: Conduit siphon limpet
      if (this.activeSwitches.size > 0 && Math.random() < 0.25) {
        this.spawnParticles(e.x - 14, e.y, 1, Math.random() < 0.5 ? '#e879f9' : '#4ef2d2', 95, 0.28, 3, 20);
      }
    } else if (e.kind === 'alarm') {
      // Unit A-10: Bi-Rotor Acoustic Beacon — detects player and dispatches ALL nearby enemies to player's exact position!
      e.rotorAngle += dt * (e.state === 'alarm' ? 14 : 7.5);
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy);

      const broadcastAlert = (showNotice: boolean) => {
        const targets: Array<{ x: number; y: number }> = [];
        for (const ally of this.enemies) {
          if (!ally.alive || ally.id === e.id || ally.kind === 'parasite') continue;
          const dAlly = Math.hypot(ally.x - e.x, ally.y - e.y);
          if (dAlly <= 960) {
            ally.alertedTimer = Math.max(ally.alertedTimer, 7.5);
            ally.alertTargetX = p.x;
            ally.alertTargetY = p.y;
            targets.push({ x: ally.x, y: ally.y });
            // Immediately rouse idle allies to converge on the player's announced coordinates!
            if (ally.kind === 'drone') {
              ally.fireCooldown = Math.min(ally.fireCooldown, 0.32);
            } else if (ally.kind === 'turret' && ally.state === 'cooldown') {
              ally.timer = Math.min(ally.timer, 0.22);
            } else if (ally.kind === 'jumper' && ally.state === 'active') {
              ally.timer = Math.min(ally.timer, 0.12);
            } else if (
              (ally.kind === 'cutter' ||
                ally.kind === 'lens' ||
                ally.kind === 'coil' ||
                ally.kind === 'magnet' ||
                ally.kind === 'horizon' ||
                ally.kind === 'manta') &&
              (ally.state === 'active' || ally.state === 'swim')
            ) {
              ally.timer = Math.min(ally.timer, 0.12);
            } else if (ally.kind === 'tether' && ally.state === 'sweep') {
              ally.timer = Math.min(ally.timer, 0.14);
            } else if (ally.kind === 'lattice' && ally.latticePhase === 'orbit') {
              ally.timer = Math.min(ally.timer, 0.18);
            } else if (ally.kind === 'pendulum' && ally.state === 'oscillate') {
              ally.pendAttackCd = Math.min(ally.pendAttackCd, 0.22);
            } else if (ally.kind === 'glaive' && ally.state === 'ready') {
              ally.timer = Math.min(ally.timer, 0.18);
            } else if (ally.kind === 'dredge' && ally.state === 'swim') {
              ally.timer = Math.min(ally.timer, 0.22);
            }
          }
        }
        e.alarmRelayTargets = targets;
        if (showNotice && targets.length > 0) {
          this.showToast(`ALERTE A-10 ! ${targets.length} unité${targets.length > 1 ? 's' : ''} convergent sur votre position !`);
        }
      };

      if (e.state === 'active') {
        e.shellOpen += (0 - e.shellOpen) * Math.min(1, dt * 8);
        e.alarmRelayTargets = [];
        e.timer += dt;
        const wantX = e.baseX + Math.sin(e.timer * 0.95) * 110;
        const wantY = e.baseY + Math.sin(e.timer * 1.9) * 18;
        this.movePosSlide(e, wantX, wantY, 16);
        e.aimAngle = Math.PI * 0.5 + Math.sin(e.timer * 1.25) * 0.46;
        e.facing = Math.cos(e.timer * 0.95) >= 0 ? 1 : -1;

        const angToP = Math.atan2(dy, dx);
        const angDiff = Math.abs(Math.atan2(Math.sin(angToP - e.aimAngle), Math.cos(angToP - e.aimAngle)));
        if (((dist < 360 && angDiff < 0.56 && dy > -18) || dist < 135) && this.hasLineOfSight(e.x, e.y, p.x, p.y)) {
          e.state = 'lock';
          e.timer = 0.42;
          e.aimAngle = angToP;
          if (dist < 620) this.audio?.alarmPing();
        }
      } else if (e.state === 'lock') {
        e.shellOpen += (2.5 - e.shellOpen) * Math.min(1, dt * 8);
        e.aimAngle = Math.atan2(dy, dx);
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'alarm';
          e.timer = 2.15;
          e.waveTimer = 0.04;
          broadcastAlert(true);
          if (dist < 680) this.audio?.alarmWave();
        }
      } else if (e.state === 'alarm') {
        e.shellOpen += (10 - e.shellOpen) * Math.min(1, dt * 9);
        e.aimAngle = Math.atan2(dy, dx);
        e.timer -= dt;
        e.waveTimer -= dt;
        if (e.waveTimer <= 0) {
          e.waveTimer = 0.48;
          broadcastAlert(false);
          this.enemyWaves.push({
            x: e.x,
            y: e.y,
            r: 16,
            maxR: 280,
            color: '#ff2a78',
            speed: 350,
            alpha: 0.92,
            pushForce: 340,
          });
          if (dist < 680) this.audio?.alarmWave();
        }
        if (e.timer <= 0) {
          e.state = 'active';
          e.timer = 0;
          e.alarmRelayTargets = [];
        }
      }
    } else if (e.kind === 'magnet') {
      // Unit M-11: Dipole Magnet — Balanced 440px Pull -> Repulse Blast -> Generous 1.25s Cyan Counter Window
      e.rotorAngle += dt * (e.state === 'attract' ? 8.0 : e.state === 'repulse' ? 1.5 : 2.6);
      e.ringAngle2 -= dt * (e.state === 'attract' ? 6.4 : 2.0);
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy);
      const detectRange = isAlerted ? 540 : 440;

      if (e.state === 'active') {
        e.shellOpen += (0 - e.shellOpen) * Math.min(1, dt * 7);
        if (isAlerted) {
          const tx = e.alertTargetX;
          const ty = Math.max(TILE_SIZE * 1.8, e.alertTargetY - 46);
          const tdx = tx - e.x;
          const tdy = ty - e.y;
          const td = Math.hypot(tdx, tdy);
          if (td > 40) {
            const nx = e.x + (tdx / td) * Math.min(td, 130 * dt);
            const ny = e.y + (tdy / td) * Math.min(td, 130 * dt);
            this.movePosSlide(e, nx, ny, 16);
          }
        } else {
          const [mx, my] = this.moveTowards2D(
            e.x,
            e.y,
            e.x,
            e.baseY + Math.sin(this.worldTime * 2.4 + e.baseX * 0.01) * 12,
            5,
            150,
            dt
          );
          this.movePosSlide(e, mx, my, 16);
        }
        e.timer -= dt;
        if (e.timer <= 0 && dist < detectRange && (isAlerted || this.hasLineOfSight(e.x, e.y, p.x, p.y))) {
          e.state = 'attract';
          e.timer = 1.75;
          if (dist < 680) this.audio?.magnetPull();
        }
      } else if (e.state === 'attract') {
        e.shellOpen += (-5 - e.shellOpen) * Math.min(1, dt * 10);
        e.timer -= dt;
        // Emit inward magnetic spark stream toward dipole core (only with LOS!)
        const hasLosMag = this.hasLineOfSight(e.x, e.y, p.x, p.y);
        if (dist < 440 && hasLosMag && Math.random() < 0.55) {
          this.spawnParticles(p.x, p.y, 1, '#ff2a85', 145, 0.25, 3.0, 0);
        }
        // Pull nearby undocked crates smoothly toward M-11
        for (const cr of this.crates) {
          if (cr.dockedPlateId) continue;
          const cdx = cr.x - e.x;
          const cdy = cr.y - e.y;
          const cd = Math.hypot(cdx, cdy);
          if (cd > 36 && cd < 420 && this.hasLineOfSight(e.x, e.y, cr.x, cr.y)) {
            const cRatio = clamp(1 - cd / 440, 0.3, 1);
            cr.vx -= (cdx / cd) * 1050 * cRatio * dt;
            cr.vy -= (cdy / cd) * (cr.floating ? 920 : 720) * cRatio * dt;
          }
        }
        if (e.timer <= 0) {
          if (dist < 480 && (isAlerted || hasLosMag)) {
            e.state = 'repulse';
            e.timer = 1.25; // Fair cyan counter-Dash window!
            // Moderate radial magnetic repulse blast pushes player back without excessive knockback
            if (dist < 290 && hasLosMag && p.dashTimer <= 0 && p.slingshotTimer <= 0) {
              const dSafe = Math.max(1, dist);
              const blast = clamp(1.12 - dist / 340, 0.48, 1.0);
              p.vx = (dx / dSafe) * 490 * blast;
              p.vy = (dy / dSafe) * 280 * blast - 210 * p.gravDir;
              p.grounded = false;
              this.trauma = Math.min(1, this.trauma + 0.32);
            }
            for (const cr of this.crates) {
              if (cr.dockedPlateId) continue;
              const cdx = cr.x - e.x;
              const cdy = cr.y - e.y;
              const cd = Math.hypot(cdx, cdy);
              if (cd > 1 && cd < 300) {
                cr.vx += (cdx / cd) * 440;
                cr.vy += (cdy / cd) * 240 - 150;
              }
            }
            this.enemyWaves.push({
              x: e.x,
              y: e.y,
              r: 18,
              maxR: 260,
              color: '#38f9d7',
              speed: 440,
              alpha: 0.92,
              pushForce: 460,
            });
            this.spawnParticles(e.x, e.y, 20, '#38f9d7', 230, 0.42, 3.4, 0);
            if (dist < 680) this.audio?.magnetRepulse();
          } else {
            // Player stayed outside engagement range -> reset armored cleanly
            e.state = 'active';
            e.timer = 1.55;
          }
        }
      } else if (e.state === 'repulse') {
        // Depolarized open cyan dipole core! Counter-Dash punish window!
        e.shellOpen += (12 - e.shellOpen) * Math.min(1, dt * 13);
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'active';
          e.timer = 1.75;
        }
      }
    } else if (e.kind === 'manta') {
      // Unit H-12: Basin Hunter — Swim -> Lock (dashed parabola) -> Breach -> Cooling (open cyan core!)
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const frozenWater = this.isWaterFrozen();

      if (e.state === 'swim') {
        e.wingSpread += (0 - e.wingSpread) * Math.min(1, dt * 8);
        e.breachTarget = null;
        e.timer = Math.max(0, e.timer - dt);
        if (!frozenWater) {
          e.x += e.vx * dt;
          if (e.x <= e.homeMinX) {
            e.x = e.homeMinX;
            e.vx = Math.abs(e.vx) || 105;
          } else if (e.x >= e.homeMaxX) {
            e.x = e.homeMaxX;
            e.vx = -(Math.abs(e.vx) || 105);
          }
          e.facing = e.vx >= 0 ? 1 : -1;
          e.y = e.baseY + Math.sin(this.worldTime * 3.4) * 5;
          if (e.timer <= 0 && Math.abs(dx) < 240 && dy < 45 && dy > -260 && this.hasLineOfSight(e.x, e.waterSurfaceY - 20, p.x, p.y)) {
            e.state = 'lock';
            e.timer = 0.55;
            const targetX = clamp(p.x, e.homeMinX - 80, e.homeMaxX + 80);
            const targetY = Math.min(e.waterSurfaceY - 90, p.y - 24);
            e.breachTarget = { startX: e.x, startY: e.y, x: targetX, y: targetY };
            e.facing = targetX >= e.x ? 1 : -1;
            this.audio?.blinkerPing();
          }
        }
      } else if (e.state === 'lock') {
        e.wingSpread += (-4 - e.wingSpread) * Math.min(1, dt * 10);
        e.y = e.baseY + 8;
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'breach';
          const tx = e.breachTarget ? e.breachTarget.x : p.x;
          e.vx = clamp((tx - e.x) * 1.45, -240, 240);
          e.vy = -590;
          e.facing = e.vx >= 0 ? 1 : -1;
          this.spawnParticles(e.x, e.waterSurfaceY, 14, '#7ff0ff', 190, 0.42, 3.4, 260);
          this.addShockwave(e.x, e.waterSurfaceY, 72, '#38f9d7', 340);
          if (Math.abs(dx) < 620) this.audio?.mantaBreach();
        }
      } else if (e.state === 'breach') {
        e.wingSpread += (2 - e.wingSpread) * Math.min(1, dt * 8);
        e.breachTarget = null;
        e.vy = clamp(e.vy + 1180 * dt, -680, 680);
        const nextX = e.x + e.vx * dt;
        const wallC = Math.floor((nextX + Math.sign(e.vx) * 20) / TILE_SIZE);
        const curR = Math.floor(e.y / TILE_SIZE);
        if (!this.isTileSolid(wallC, curR, false)) e.x = nextX;
        else e.vx *= -0.4;
        e.y += e.vy * dt;
        if (e.vy > 0 && e.y >= e.baseY) {
          e.y = e.baseY;
          e.vx = 0;
          e.vy = 0;
          e.state = 'cooling';
          e.timer = 1.3;
          this.spawnParticles(e.x, e.waterSurfaceY, 12, '#38f9d7', 160, 0.36, 3.2, 220);
        }
      } else if (e.state === 'cooling') {
        e.wingSpread += (11 - e.wingSpread) * Math.min(1, dt * 10);
        // Buoyant cooling posture right at the water meniscus so players can Dash-strike cleanly above water
        e.y = e.waterSurfaceY - 14 + Math.sin(this.worldTime * 4) * 2.5;
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'swim';
          e.vx = e.facing * 105;
          e.timer = 1.25;
        }
      }

      // Update 10-point trailing fluid ribbon spine
      if (e.spine.length === 10) {
        e.spine[0].x = e.x;
        e.spine[0].y = e.y;
        const segLen = 5.2;
        for (let i = 1; i < 10; i++) {
          const prev = e.spine[i - 1];
          const curr = e.spine[i];
          const sdx = curr.x - prev.x;
          const sdy = curr.y - prev.y;
          const d = Math.hypot(sdx, sdy) || 0.001;
          curr.x = prev.x + (sdx / d) * segLen;
          curr.y = prev.y + (sdy / d) * segLen + (e.state === 'swim' ? Math.sin(this.worldTime * 9 - i * 0.65) * 0.45 : 0);
        }
      }
    } else if (e.kind === 'cutter') {
      // Unit C-13: Surface Reaper — Aggressive Patrol -> Fast Arm -> High-Speed Slash (780 px/s!) -> Overheat (Cyan Vulnerable!)
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy);
      const detectRange = isAlerted ? 620 : 490;
      const patrolSpd = isAlerted ? 215 : 165;
      e.bladeAngle += dt * e.bladeSpeed;

      if (e.state === 'active') {
        e.bladeSpeed += (6.4 - e.bladeSpeed) * Math.min(1, dt * 7);
        e.bladeSpread += (0 - e.bladeSpread) * Math.min(1, dt * 8);
        e.shellOpen += (0 - e.shellOpen) * Math.min(1, dt * 8);
        e.slashTarget = null;
        if (e.ribbon.length > 0) e.ribbon.pop();

        if (e.x < e.homeMinX) {
          e.vx = Math.min(patrolSpd, 160);
        } else if (e.x > e.homeMaxX) {
          e.vx = -Math.min(patrolSpd, 160);
        } else if (isAlerted && Math.abs(e.alertTargetX - e.x) > 20) {
          e.vx = (e.alertTargetX >= e.x ? 1 : -1) * 215;
        } else {
          e.vx = (e.vx >= 0 ? 1 : -1) * patrolSpd;
        }
        e.x += e.vx * dt;
        if (!isAlerted) {
          if (e.x <= e.homeMinX && e.vx < 0 && e.x >= e.homeMinX - 8) {
            e.x = e.homeMinX;
            e.vx = patrolSpd;
          } else if (e.x >= e.homeMaxX && e.vx > 0 && e.x <= e.homeMaxX + 8) {
            e.x = e.homeMaxX;
            e.vx = -patrolSpd;
          }
        }
        e.facing = e.vx >= 0 ? 1 : -1;
        e.timer = Math.max(0, e.timer - dt);
        const [, gy] = this.moveTowards2D(e.x, e.y, e.x, e.baseY, 4.2, 160, dt);
        e.y = gy;

        if (e.timer <= 0 && e.returnGraceTimer <= 0 && dist < detectRange && (isAlerted || this.hasLineOfSight(e.x, e.y, p.x, p.y))) {
          e.state = 'arm';
          e.timer = 0.36;
          e.facing = dx >= 0 ? 1 : -1;
          const aimAng = Math.atan2(dy, dx);
          const ray = this.raycastSolid(e.x, e.y, Math.abs(dy) < 56 ? (dx >= 0 ? 0 : Math.PI) : aimAng, 390);
          const tx = clamp(ray.x, Math.min(e.homeMinX, TILE_SIZE + 26), Math.max(e.homeMaxX, (this.level.cols - 1) * TILE_SIZE - 26));
          const ty = clamp(ray.y, TILE_SIZE + 26, (this.level.rows - 1) * TILE_SIZE - 26);
          e.slashTarget = { x: tx, y: ty, surf: e.surface };
          if (dist < 680) this.audio?.cutterArm();
        }
      } else if (e.state === 'arm') {
        e.bladeSpeed += (30 - e.bladeSpeed) * Math.min(1, dt * 12);
        e.bladeSpread += (-2.5 - e.bladeSpread) * Math.min(1, dt * 10);
        e.shellOpen += (0 - e.shellOpen) * Math.min(1, dt * 8);
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'slash';
          e.timer = 0.44;
          e.ribbon = [{ x: e.x, y: e.y }];
          const tgt = e.slashTarget ?? { x: e.x + e.facing * 260, y: e.y, surf: e.surface };
          const sdx = tgt.x - e.x;
          const sdy = tgt.y - e.y;
          const sLen = Math.hypot(sdx, sdy) || 1;
          e.vx = (sdx / sLen) * 780;
          e.vy = (sdy / sLen) * 780;
          if (dist < 680) this.audio?.cutterSlash();
        }
      } else if (e.state === 'slash') {
        e.bladeSpeed = 34;
        e.bladeSpread += (-2 - e.bladeSpread) * Math.min(1, dt * 10);
        const nextX = e.x + e.vx * dt;
        const nextY = e.y + e.vy * dt;
        let hitStop = false;
        if (this.isCircleFree(nextX, nextY, 13)) {
          e.x = nextX;
          e.y = nextY;
        } else {
          hitStop = true;
        }
        e.ribbon.unshift({ x: e.x, y: e.y });
        if (e.ribbon.length > 16) e.ribbon.pop();

        e.timer -= dt;
        const tgt = e.slashTarget;
        const reached = tgt ? Math.hypot(tgt.x - e.x, tgt.y - e.y) < 22 : false;
        if (hitStop || reached || e.timer <= 0) {
          e.state = 'overheat';
          e.timer = 1.15;
          e.vx = 0;
          e.vy = 0;
          e.slashTarget = null;
          this.addShockwave(e.x, e.y, 76, '#38f9d7', 340);
          this.spawnParticles(e.x, e.y, 12, '#38f9d7', 160, 0.35, 3, 20);
        }
      } else if (e.state === 'overheat') {
        e.bladeSpeed += (2.2 - e.bladeSpeed) * Math.min(1, dt * 8);
        e.bladeSpread += (11 - e.bladeSpread) * Math.min(1, dt * 9);
        e.shellOpen += (8 - e.shellOpen) * Math.min(1, dt * 9);
        if (e.ribbon.length > 0) e.ribbon.pop();
        // Smoothly capped glide back to surface height while venting cyan cooling core
        const [, gy] = this.moveTowards2D(e.x, e.y, e.x, e.baseY, 3.8, 155, dt);
        e.y = gy;
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'active';
          e.returnGraceTimer = 0.5;
          e.vx = (e.baseX >= e.x ? 1 : -1) * Math.min(patrolSpd, 160);
          e.timer = 0.85;
        }
      }
    } else if (e.kind === 'lens') {
      // Unit L-14: Refracting Prism — Idle Orbit -> Align (0.40s track + 0.28s HARD LOCK!) -> Fire (Fast 480px 0.72 rad/s sweep) -> Overheat
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy);
      e.rotorAngle += dt * 1.45;
      this.movePosSlide(e, e.x, e.baseY + Math.sin(this.worldTime * 2.2 + e.baseX * 0.01) * 8, 16);

      const buildBeam = (baseExitAng: number, sweepOffset: number) => {
        if (e.mirrors.length < 2) return;
        const m0 = e.mirrors[0];
        const m1 = e.mirrors[1];
        const exitAng = baseExitAng + sweepOffset;
        const endRaw = this.raycastSolid(m1.x, m1.y, exitAng, 480);
        const endPt = this.clipRayAgainstShieldBulwarks(m1.x, m1.y, endRaw.x, endRaw.y);
        e.beamSegments = [
          { x1: e.x, y1: e.y, x2: m0.x, y2: m0.y },
          { x1: m0.x, y1: m0.y, x2: m1.x, y2: m1.y },
          { x1: m1.x, y1: m1.y, x2: endPt.x, y2: endPt.y },
        ];
        // Orient mirror normals to bisect incoming/outgoing rays
        const in0 = Math.atan2(e.y - m0.y, e.x - m0.x);
        const out0 = Math.atan2(m1.y - m0.y, m1.x - m0.x);
        m0.rot = (in0 + out0) * 0.5 + Math.PI * 0.5;
        const in1 = Math.atan2(m0.y - m1.y, m0.x - m1.x);
        m1.rot = (in1 + exitAng) * 0.5 + Math.PI * 0.5;
      };

      if (e.state === 'active') {
        e.shellOpen += (0 - e.shellOpen) * Math.min(1, dt * 8);
        e.beamSegments = [];
        e.aimLocked = false;
        if (isAlerted) {
          const tx = e.alertTargetX;
          const ty = Math.max(TILE_SIZE * 1.8, e.alertTargetY - 78);
          const tdx = tx - e.x;
          const tdy = ty - e.y;
          const td = Math.hypot(tdx, tdy);
          if (td > 65) {
            const nx = e.x + (tdx / td) * Math.min(td, 155 * dt);
            const ny = e.y + (tdy / td) * Math.min(td, 155 * dt);
            const prevY = e.y;
            this.movePosSlide(e, nx, ny, 16);
            if (e.y !== prevY) e.baseY = e.y;
          }
        }
        for (let i = 0; i < e.mirrors.length; i++) {
          const a = e.rotorAngle + i * Math.PI;
          const rawTx = e.x + Math.cos(a) * 66;
          const rawTy = e.y + Math.sin(a) * 44;
          const mRay = this.raycastSolid(e.x, e.y, Math.atan2(rawTy - e.y, rawTx - e.x), Math.hypot(rawTx - e.x, rawTy - e.y));
          e.mirrors[i].x += (mRay.x - e.mirrors[i].x) * Math.min(1, dt * 7);
          e.mirrors[i].y += (mRay.y - e.mirrors[i].y) * Math.min(1, dt * 7);
          e.mirrors[i].rot = a + Math.PI * 0.5;
          e.mirrors[i].locked = false;
        }
        e.timer -= dt;
        if (e.timer <= 0 && dist < (isAlerted ? 580 : 440) && (isAlerted || this.hasLineOfSight(e.x, e.y, p.x, p.y))) {
          e.state = 'align';
          e.timer = 0.68; // Snappy 0.40s mirror alignment -> 0.28s HARD LOCK before firing!
          e.aimLocked = false;
          e.patternIndex = (e.patternIndex + 1) % 2;
          const dir = dx >= 0 ? 1 : -1;
          const sign = e.patternIndex === 0 ? 1 : -1;
          const r0 = this.raycastSolid(e.x, e.y, Math.atan2(sign * -76, dir * 88), 115);
          const r1 = this.raycastSolid(e.x, e.y, Math.atan2(sign * 68, dir * 104), 135);
          if (e.mirrors.length >= 2) {
            e.mirrors[0].tx = r0.x;
            e.mirrors[0].ty = r0.y;
            e.mirrors[1].tx = r1.x;
            e.mirrors[1].ty = r1.y;
            e.strikeAngle = Math.atan2(p.y - r1.y, p.x - r1.x) - 0.22;
          }
          if (dist < 650) this.audio?.lensAlign();
        }
      } else if (e.state === 'align') {
        e.shellOpen += (2 - e.shellOpen) * Math.min(1, dt * 8);
        for (const m of e.mirrors) {
          const [mx, my] = this.moveTowards2D(m.x, m.y, m.tx, m.ty, 13, 380, dt);
          m.x = mx;
          m.y = my;
          m.locked = true;
        }
        // Track player close offset during first 0.40s, then HARD LOCK exit angle for final 0.28s!
        if (e.timer > 0.28) {
          if (e.mirrors.length >= 2) {
            const m1 = e.mirrors[1];
            e.strikeAngle = Math.atan2(p.y - m1.y, p.x - m1.x) - 0.22;
          }
        } else if (!e.aimLocked) {
          e.aimLocked = true;
          if (dist < 650) this.audio?.blinkerPing();
        }
        buildBeam(e.strikeAngle, 0);
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'fire';
          e.timer = 0.96;
          e.aimAngle = 0; // Starts right on the locked preview line & sweeps rapidly across player's axis!
          if (dist < 650) this.audio?.lensFire();
        }
      } else if (e.state === 'fire') {
        e.shellOpen += (4 - e.shellOpen) * Math.min(1, dt * 8);
        e.aimAngle += dt * 0.72;
        buildBeam(e.strikeAngle, e.aimAngle);
        // Point-to-segment lethal check against non-dashing player
        if (p.dashTimer <= 0 && p.invuln <= 0) {
          for (const seg of e.beamSegments) {
            if (this.distPointToSegment(p.x, p.y, seg.x1, seg.y1, seg.x2, seg.y2) < 16) {
              this.damagePlayer(false);
              break;
            }
          }
        }
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'overheat';
          e.timer = 1.12;
          e.aimLocked = false;
          e.beamSegments = [];
          for (const m of e.mirrors) m.locked = false;
          this.addShockwave(e.x, e.y, 82, '#38f9d7', 350);
        }
      } else if (e.state === 'overheat') {
        e.shellOpen += (11 - e.shellOpen) * Math.min(1, dt * 9);
        for (let i = 0; i < e.mirrors.length; i++) {
          const a = e.rotorAngle * 0.5 + i * Math.PI;
          e.mirrors[i].x += (e.x + Math.cos(a) * 86 - e.mirrors[i].x) * Math.min(1, dt * 5);
          e.mirrors[i].y += (e.y + Math.sin(a) * 58 - e.mirrors[i].y) * Math.min(1, dt * 5);
        }
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'active';
          e.timer = 1.15;
        }
      }
    } else if (e.kind === 'coil') {
      // Unit W-15: Serpentine Harpoon — 2x Detection (700px) · 0.40s Track + 0.36s HARD LOCK · 1160px/s Wall-Only Strike!
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy);
      const worldW = this.level.cols * TILE_SIZE;
      const worldH = this.level.rows * TILE_SIZE;

      if (e.coilSegs.length !== 5) {
        e.coilSegs = [];
        for (let i = 0; i < 5; i++) e.coilSegs.push({ x: e.x - i * 21, y: e.y, ang: 0 });
      }

      const solveChain = (spacing: number, whipAmp = 0) => {
        e.coilSegs[0].x = e.x;
        e.coilSegs[0].y = e.y;
        for (let i = 1; i < e.coilSegs.length; i++) {
          const prev = e.coilSegs[i - 1];
          const curr = e.coilSegs[i];
          const sdx = curr.x - prev.x;
          const sdy = curr.y - prev.y;
          const d = Math.hypot(sdx, sdy) || 0.001;
          let nx = prev.x + (sdx / d) * spacing;
          let ny = prev.y + (sdy / d) * spacing;
          if (whipAmp > 0) {
            const perpX = -sdy / d;
            const perpY = sdx / d;
            const w = Math.sin(this.worldTime * 14 - i * 1.15) * whipAmp * i;
            nx += perpX * w;
            ny += perpY * w;
          }
          curr.x = nx;
          curr.y = ny;
          curr.ang = Math.atan2(prev.y - curr.y, prev.x - curr.x);
        }
      };

      if (e.state === 'active') {
        e.strikeTarget = null;
        e.aimLocked = false;
        if (e.ribbon.length > 0) e.ribbon.pop();
        const tMove = this.worldTime * 2.5 + e.baseX * 0.01;
        const targetX = isAlerted ? e.alertTargetX : e.baseX + Math.sin(tMove) * 140;
        const targetY = isAlerted ? e.alertTargetY : e.baseY + Math.sin(tMove * 2.1) * 40;
        const returnCap = e.returnGraceTimer > 0 ? 170 : isAlerted ? 220 : 185;
        const [nextX, nextY] = this.moveTowards2D(e.x, e.y, targetX, targetY, 3.8, returnCap, dt);
        const prevX = e.x;
        const prevY = e.y;
        if (this.movePosSlide(e, nextX, nextY, 14)) {
          if (Math.hypot(e.x - prevX, e.y - prevY) > 0.1) {
            e.coilSegs[0].ang = Math.atan2(e.y - prevY, e.x - prevX);
          }
        }
        solveChain(21, 0.32);

        e.timer -= dt;
        if (e.timer <= 0 && e.returnGraceTimer <= 0 && dist < (isAlerted ? 860 : 700) && (isAlerted || this.hasLineOfSight(e.x, e.y, p.x, p.y))) {
          e.state = 'coil';
          e.timer = 0.76; // 0.40s aim tracking -> 0.36s HARD LOCK before 1160px/s harpoon launch!
          e.aimLocked = false;
          e.strikeAngle = Math.atan2(dy, dx);
          const ray = this.raycastSolid(e.x, e.y, e.strikeAngle, 1400);
          e.strikeTarget = { x: ray.x, y: ray.y };
          e.coilSegs[0].ang = e.strikeAngle;
          if (dist < 820) this.audio?.coilTension();
        }
      } else if (e.state === 'coil') {
        // Track player only while timer > 0.36; freeze strikeAngle & strikeTarget for final 0.36s!
        if (e.timer > 0.36) {
          e.strikeAngle = Math.atan2(dy, dx);
          const ray = this.raycastSolid(e.x, e.y, e.strikeAngle, 1400);
          e.strikeTarget = { x: ray.x, y: ray.y };
        } else if (!e.aimLocked) {
          e.aimLocked = true;
          if (dist < 820) this.audio?.blinkerPing();
        }
        e.coilSegs[0].ang = e.strikeAngle;
        // Compress body into a taut S-spring behind prow (vibrates rapidly when hard-locked!)
        const bx = -Math.cos(e.strikeAngle);
        const by = -Math.sin(e.strikeAngle);
        const px = -by;
        const py = bx;
        const springFreq = e.aimLocked ? 34 : 18;
        const springAmp = e.aimLocked ? 7.5 : 12;
        for (let i = 1; i < 5; i++) {
          const sOff = Math.sin(i * 1.7 + this.worldTime * springFreq) * springAmp;
          const tx = e.x + bx * (i * 13) + px * sOff;
          const ty = e.y + by * (i * 13) + py * sOff;
          const [sx, sy] = this.moveTowards2D(e.coilSegs[i].x, e.coilSegs[i].y, tx, ty, 12, 360, dt);
          e.coilSegs[i].x = sx;
          e.coilSegs[i].y = sy;
          e.coilSegs[i].ang = Math.atan2(e.coilSegs[i - 1].y - e.coilSegs[i].y, e.coilSegs[i - 1].x - e.coilSegs[i].x);
        }
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'strike';
          e.aimLocked = false;
          e.timer = 4.0; // Safety ceiling only — strike continues until SOLID wall/floor impact!
          e.vx = Math.cos(e.strikeAngle) * 1160;
          e.vy = Math.sin(e.strikeAngle) * 1160;
          e.ribbon = [{ x: e.x, y: e.y }];
          if (dist < 820) this.audio?.coilStrike();
        }
      } else if (e.state === 'strike') {
        // Sub-step high-speed 1160px/s harpoon so it never tunnels through solid tiles or the player
        const moveDx = e.vx * dt;
        const moveDy = e.vy * dt;
        const moveLen = Math.hypot(moveDx, moveDy);
        const subSteps = Math.max(1, Math.ceil(moveLen / 10));
        let hitWall = false;
        let struckPlayerNonDash = false;
        for (let st = 0; st < subSteps; st++) {
          const nextX = e.x + moveDx / subSteps;
          const nextY = e.y + moveDy / subSteps;
          const outOfBounds =
            nextX < TILE_SIZE + 8 ||
            nextX > worldW - TILE_SIZE - 8 ||
            nextY < TILE_SIZE + 8 ||
            nextY > worldH - TILE_SIZE - 8;
          const solidAhead = !this.isCircleFree(nextX, nextY, 9);
          if (outOfBounds || solidAhead) {
            hitWall = true;
            break;
          }
          e.x = nextX;
          e.y = nextY;
          if (p.dashTimer <= 0 && Math.hypot(p.x - e.x, p.y - e.y) < 32) {
            struckPlayerNonDash = true;
            break;
          }
        }
        e.coilSegs[0].ang = e.strikeAngle;
        solveChain(21, 0);
        e.ribbon.unshift({ x: e.x, y: e.y });
        if (e.ribbon.length > 16) e.ribbon.pop();

        if (struckPlayerNonDash) {
          // Coil caught the player! Deal damage and glide back to active cleanly
          this.damagePlayer(false);
          p.vx += Math.cos(e.strikeAngle) * 320;
          p.vy = -210 * p.gravDir;
          e.state = 'active';
          e.timer = 1.05;
          e.returnGraceTimer = 0.65;
          e.vx = 0;
          e.vy = 0;
          e.strikeTarget = null;
          e.anchorPoint = null;
          this.addShockwave(e.x, e.y, 72, '#ff2a85', 360);
          this.spawnParticles(e.x, e.y, 14, '#ff2a85', 220, 0.35, 3.2, 40);
        } else if (hitWall) {
          // Dodged into a solid surface -> embed harpoon and grant cyan anchored punish window!
          e.state = 'anchored';
          e.timer = 1.45;
          e.vx = 0;
          e.vy = 0;
          e.anchorPoint = { x: e.x, y: e.y, nx: -Math.cos(e.strikeAngle), ny: -Math.sin(e.strikeAngle) };
          this.addShockwave(e.x, e.y, 92, '#38f9d7', 380);
          this.spawnParticles(e.x, e.y, 16, '#38f9d7', 200, 0.38, 3.4, 40);
          if (dist < 760) this.audio?.coilAnchor();
        }
      } else if (e.state === 'anchored') {
        if (e.ribbon.length > 0) e.ribbon.pop();
        // Prow pinned in slab while trailing 4 segments wave elastically and glow cyan!
        const bx = -Math.cos(e.strikeAngle);
        const by = -Math.sin(e.strikeAngle);
        const px = -by;
        const py = bx;
        for (let i = 1; i < 5; i++) {
          const wave = Math.sin(this.worldTime * 11 - i * 0.95) * (4 + i * 2.6);
          const tx = e.x + bx * (i * 21) + px * wave;
          const ty = e.y + by * (i * 21) + py * wave;
          e.coilSegs[i].x += (tx - e.coilSegs[i].x) * Math.min(1, dt * 12);
          e.coilSegs[i].y += (ty - e.coilSegs[i].y) * Math.min(1, dt * 12);
          e.coilSegs[i].ang = Math.atan2(e.coilSegs[i - 1].y - e.coilSegs[i].y, e.coilSegs[i - 1].x - e.coilSegs[i].x);
        }
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'active';
          e.timer = 1.15;
          e.returnGraceTimer = 0.65;
          e.anchorPoint = null;
        }
      }
    } else if (e.kind === 'boss') {
      // BOSS FINAL: SENTINEL PRIME (Unit Ω-01 · 6 HP · Phase 2 Overdrive at ≤ 3 HP)
      // 3 Attacks: Aimed 820px Sovereign Laser (Bounce in P2) · Twin Pylon Cross-Fire Barrage · Shockwave Slam
      // Multi-attack combos (2 in P1, 3 in P2) before earned Overheat window + Crit Repositioning!
      e.overdrive = e.hp <= 3;
      e.rotorAngle += dt * (e.overdrive ? 4.4 : 2.3);
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy);
      e.beamActive = false;
      e.beamTelegraph = false;
      const finishBossAttack = () => {
        e.bossComboLeft -= 1;
        e.bossPylonTargets = [];
        if (e.bossComboLeft <= 0) {
          e.state = 'overheat';
          e.timer = e.overdrive ? 1.05 : 1.30;
          e.bossComboLeft = e.overdrive ? 3 : 2;
          this.addShockwave(e.x, e.y, 145, '#38f9d7', 420);
        } else {
          e.state = 'active';
          e.returnGraceTimer = 0.5;
          e.timer = e.overdrive ? 0.52 : 0.72;
        }
      };

      if (e.state === 'active') {
        e.shellOpen += (0 - e.shellOpen) * Math.min(1, dt * 7);
        e.pylonSpread += (0 - e.pylonSpread) * Math.min(1, dt * 6);
        const hoverX = e.bossAnchorX + Math.sin(this.worldTime * (e.overdrive ? 1.65 : 1.05)) * 115;
        const hoverY = e.baseY + Math.sin(this.worldTime * (e.overdrive ? 2.6 : 1.7)) * 18;
        const maxSpd = e.returnGraceTimer > 0 ? 190 : e.overdrive ? 320 : 255;
        const [bx, by] = this.moveTowards2D(e.x, e.y, hoverX, hoverY, 4.5, maxSpd, dt);
        e.x = bx;
        e.y = by;
        e.facing = dx >= 0 ? 1 : -1;

        // Phase 2 Overdrive: twin floating pylons fire pressure plasma darts while hovering
        const bossHasLos = this.hasLineOfSight(e.x, e.y, p.x, p.y);
        if (e.overdrive && dist < 860 && bossHasLos) {
          e.fireCooldown -= dt;
          if (e.fireCooldown <= 0) {
            e.fireCooldown = 1.35;
            for (const side of [-1, 1]) {
              const px = e.x + side * 66;
              const py = e.y - 26;
              const a = Math.atan2(p.y - py, p.x - px);
              this.projectiles.push({
                x: px,
                y: py,
                vx: Math.cos(a) * 390,
                vy: Math.sin(a) * 390,
                life: 2.3,
                radius: 6,
              });
            }
            this.audio?.turretFire();
          }
        }

        if (dist < 860 && bossHasLos) {
          e.timer -= dt;
          if (e.timer <= 0) {
            e.attackToggle = (e.attackToggle + 1) % 3;
            if (e.attackToggle === 1) {
              // Attack 1: Real Aimed 820px Sovereign Laser (sweeps directly THROUGH player's true angle!)
              e.state = 'beam_tele';
              e.timer = e.overdrive ? 0.45 : 0.56;
              e.bossBeamBounce = false;
              const playerAng = Math.atan2(p.y - (e.y + 8), p.x - e.x);
              e.beamSweepDir = e.patternIndex % 2 === 0 ? 1 : -1;
              e.patternIndex++;
              e.beamAngle = playerAng - e.beamSweepDir * 0.44;
              this.audio?.alarmPing();
            } else if (e.attackToggle === 2) {
              // Attack 2: Twin Pylon Cross-Fire Barrage (detached flanking pylons with lock-on sightlines!)
              e.state = 'pylon_tele';
              e.timer = e.overdrive ? 0.58 : 0.68;
              e.aimLocked = false;
              const worldW = this.level.cols * TILE_SIZE;
              const clampArenaX = (v: number) => clamp(v, TILE_SIZE + 54, worldW - TILE_SIZE - 54);
              const pyY = Math.max(TILE_SIZE + 68, e.baseY - 46);
              const lx = clampArenaX(e.x - 175);
              const rx = clampArenaX(e.x + 175);
              e.bossPylonTargets = [
                { x: lx, y: pyY, aimAngle: Math.atan2(p.y - pyY, p.x - lx), locked: false },
                { x: rx, y: pyY, aimAngle: Math.atan2(p.y - pyY, p.x - rx), locked: false },
              ];
              this.audio?.lensAlign();
            } else {
              // Attack 3: Ground-Shattering Sovereign Slam + Twin Floor Shockwaves
              e.state = 'slam_rise';
              e.timer = e.overdrive ? 0.44 : 0.54;
              this.audio?.magnetPull();
            }
          }
        }
      } else if (e.state === 'beam_tele') {
        e.shellOpen += (5 - e.shellOpen) * Math.min(1, dt * 8);
        e.pylonSpread += (1 - e.pylonSpread) * Math.min(1, dt * 8);
        e.beamTelegraph = true;
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'beam';
          e.timer = e.overdrive ? 1.28 : 0.88;
          e.bossBeamBounce = false;
          this.audio?.bossBeam();
        }
      } else if (e.state === 'beam') {
        e.shellOpen += (7 - e.shellOpen) * Math.min(1, dt * 8);
        e.pylonSpread += (1 - e.pylonSpread) * Math.min(1, dt * 8);
        e.beamActive = true;
        // Phase 2 Overdrive: lethal mid-sweep bounce reversal!
        if (e.overdrive && !e.bossBeamBounce && e.timer <= 0.64) {
          e.bossBeamBounce = true;
          e.beamSweepDir *= -1;
          this.audio?.blinkerPing();
        }
        const sweepSpeed = e.overdrive ? 1.52 : 1.32;
        e.beamAngle += e.beamSweepDir * sweepSpeed * dt;
        e.timer -= dt;

        // Full 820px ray-to-player intersection (clipped by BOTH solid walls AND Shield SH-05 Aegis Bulwarks!)
        if (p.dashTimer <= 0 && p.invuln <= 0) {
          const bx = Math.cos(e.beamAngle);
          const by = Math.sin(e.beamAngle);
          const wallHit = this.raycastSolid(e.x, e.y + 8, e.beamAngle, 820);
          const clipped = this.clipRayAgainstShieldBulwarks(e.x, e.y + 8, wallHit.x, wallHit.y);
          const maxReach = Math.hypot(clipped.x - e.x, clipped.y - (e.y + 8));
          const relX = p.x - e.x;
          const relY = p.y - (e.y + 8);
          const proj = relX * bx + relY * by;
          if (proj > 24 && proj < maxReach) {
            const perp = Math.abs(relX * -by + relY * bx);
            if (perp < 22) {
              this.damagePlayer(false);
            }
          }
        }

        if (e.timer <= 0) {
          finishBossAttack();
        }
      } else if (e.state === 'pylon_tele') {
        e.shellOpen += (4 - e.shellOpen) * Math.min(1, dt * 8);
        e.pylonSpread += (1 - e.pylonSpread) * Math.min(1, dt * 8);
        // Track player briefly then HARD LOCK cross-fire aim for final 0.35s!
        if (e.timer > 0.35) {
          for (const pt of e.bossPylonTargets) {
            pt.aimAngle = Math.atan2(p.y - pt.y, p.x - pt.x);
            pt.locked = false;
          }
        } else if (!e.aimLocked) {
          e.aimLocked = true;
          for (const pt of e.bossPylonTargets) pt.locked = true;
          this.audio?.blinkerPing();
        }
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'pylon_barrage';
          e.timer = e.overdrive ? 0.86 : 0.68;
          e.fireCooldown = 0;
        }
      } else if (e.state === 'pylon_barrage') {
        e.shellOpen += (6 - e.shellOpen) * Math.min(1, dt * 8);
        e.pylonSpread += (1 - e.pylonSpread) * Math.min(1, dt * 8);
        e.fireCooldown -= dt;
        if (e.fireCooldown <= 0) {
          e.fireCooldown = e.overdrive ? 0.21 : 0.23;
          const spd = e.overdrive ? 540 : 460;
          const spread = e.overdrive ? [-0.14, 0, 0.14] : [-0.1, 0.1];
          for (const pt of e.bossPylonTargets) {
            for (const off of spread) {
              const a = pt.aimAngle + off;
              this.projectiles.push({
                x: pt.x,
                y: pt.y,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                life: 2.2,
                radius: 6.5,
              });
            }
          }
          this.audio?.turretFire();
        }
        e.timer -= dt;
        if (e.timer <= 0) {
          finishBossAttack();
        }
      } else if (e.state === 'slam_rise') {
        e.pylonSpread += (0.85 - e.pylonSpread) * Math.min(1, dt * 8);
        e.y += (e.baseY - 46 - e.y) * Math.min(1, dt * 8);
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'slam';
          e.timer = 0.24;
        }
      } else if (e.state === 'slam') {
        e.y += (e.floorY - 64 - e.y) * Math.min(1, dt * 18);
        e.timer -= dt;
        if (e.timer <= 0) {
          this.trauma = Math.min(1, this.trauma + 0.72);
          this.audio?.bossSlam();
          this.addShockwave(e.x, e.floorY - 6, 180, e.overdrive ? '#ff2a78' : '#e879f9', 540);
          this.spawnParticles(e.x, e.floorY - 8, 22, e.overdrive ? '#ff2a78' : '#e879f9', 240, 0.48, 4, 240);
          // Emit twin left & right ground shockwaves along the arena floor
          for (const dirX of [-1, 1]) {
            this.enemyWaves.push({
              x: e.x + dirX * 42,
              y: e.floorY - 12,
              r: 18,
              maxR: 460,
              color: e.overdrive ? '#ff2a78' : '#e879f9',
              speed: e.overdrive ? 440 : 340,
              alpha: 0.95,
              pushForce: 280,
              lethal: true,
              floorOnly: true,
              dirX,
            });
          }
          // Phase 2 Slam bonus: twin angled aerial plasma darts so jumping requires timing/direction!
          if (e.overdrive) {
            for (const side of [-1, 1]) {
              const px = e.x + side * 68;
              const py = e.y - 34;
              const a = Math.atan2(p.y - py, p.x - px);
              this.projectiles.push({
                x: px,
                y: py,
                vx: Math.cos(a) * 420,
                vy: Math.sin(a) * 420,
                life: 2.2,
                radius: 6,
              });
            }
          }
          finishBossAttack();
        }
      } else if (e.state === 'overheat') {
        // Vulnerable Overheat Window — All 4 monolith pauldrons split wide open exposing the radiant mint-cyan Singularity Core!
        e.shellOpen += (18 - e.shellOpen) * Math.min(1, dt * 9);
        e.pylonSpread += (0.25 - e.pylonSpread) * Math.min(1, dt * 6);
        e.y += (e.baseY + 26 - e.y) * Math.min(1, dt * 5);
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'active';
          e.timer = e.overdrive ? 0.65 : 0.95;
        }
      }
    } else if (e.kind === 'tether') {
      // UNIT X-16 · THE TETHER (Dyade de Coupure — 3 HP · Standoff patrol, crisp 2-pattern attacks, responsive COUPURE!)
      const tetherDt = dt * (p.freezeTimer > 0 ? 0.5 : 1);
      const worldW = this.level.cols * TILE_SIZE;
      const worldH = this.level.rows * TILE_SIZE;
      const clampX = (v: number) => clamp(v, TILE_SIZE + 32, worldW - TILE_SIZE - 32);
      const clampY = (v: number) => clamp(v, TILE_SIZE + 32, worldH - TILE_SIZE - 32);
      const clampMidX = (v: number) => clamp(v, TILE_SIZE + 96, worldW - TILE_SIZE - 96);
      const clampMidY = (v: number) => clamp(v, TILE_SIZE + 96, worldH - TILE_SIZE - 96);
      const [nA, nB] = e.tetherNodes;
      if (nA && nB) {
        // Decay sweep ribbon, traveling BLINDÉ wave & retracting whips
        if (e.tetherSweepRibbon) {
          e.tetherSweepRibbon.life -= tetherDt;
          if (e.tetherSweepRibbon.life <= 0) e.tetherSweepRibbon = null;
        }
        if (e.tetherWaveProg > 0) {
          e.tetherWaveProg += tetherDt * 3.4;
          if (e.tetherWaveProg >= 1) e.tetherWaveProg = 0;
        }
        for (let wi = e.tetherWhips.length - 1; wi >= 0; wi--) {
          const w = e.tetherWhips[wi];
          const anchorNode = wi === 0 ? nA : nB;
          w.ax = anchorNode.x;
          w.ay = anchorNode.y;
          w.tipX += (w.ax - w.tipX) * Math.min(1, tetherDt * 8.5) + w.vx * tetherDt;
          w.tipY += (w.ay - w.tipY) * Math.min(1, tetherDt * 8.5) + w.vy * tetherDt;
          w.vx *= Math.pow(0.12, tetherDt);
          w.vy *= Math.pow(0.12, tetherDt);
          w.life -= tetherDt;
          if (w.life <= 0) e.tetherWhips.splice(wi, 1);
        }

        if (e.state === 'sweep') {
          e.tetherCordActive = true;
          e.tetherTension += (0.15 - e.tetherTension) * Math.min(1, tetherDt * 5);
          // Hold a readable 165px standoff beside Nova instead of drifting onto the player!
          const tetherLos = this.hasLineOfSight(e.x, e.y, p.x, p.y);
          const leashX = isAlerted ? 520 : 280;
          const leashY = isAlerted ? 420 : 250;
          const rawAimX = isAlerted ? e.alertTargetX : tetherLos ? p.x : e.baseX;
          const rawAimY = isAlerted ? e.alertTargetY : tetherLos ? p.y : e.baseY;
          const standoffSide = e.x <= rawAimX ? -1 : 1;
          const desiredCx = tetherLos || isAlerted
            ? clamp(rawAimX + standoffSide * 165, e.baseX - leashX, e.baseX + leashX)
            : e.baseX;
          const desiredCy = clamp(rawAimY, e.baseY - leashY, e.baseY + leashY);
          const swayX = Math.sin(this.worldTime * 1.55) * 20;
          const swayY = Math.cos(this.worldTime * 2.0) * 12;
          const midX = clampMidX(desiredCx + swayX);
          const midY = clampMidY(desiredCy + swayY);
          // Rigid 128px vertical span around shared clamped center (prevents node collapse against floors/ceilings)
          nA.tx = midX;
          nA.ty = clampY(midY - 64);
          nB.tx = midX;
          nB.ty = clampY(midY + 64);
          e.timer -= tetherDt;
          if (e.timer <= 0 && e.returnGraceTimer <= 0 && tetherLos && Math.hypot(p.x - e.x, p.y - e.y) < (isAlerted ? 760 : 580)) {
            e.state = 'scissor';
            e.timer = 0.95; // Fair 0.95s scissor anticipation with visible dashed magenta corridor!
            const pat = e.patternIndex % 2;
            e.patternIndex++;
            const dirX = e.x <= p.x ? 1 : -1;
            const dirY = e.y <= p.y ? 1 : -1;
            const tgtX = clampMidX(p.x);
            const tgtY = clampMidY(p.y);
            if (pat === 0) {
              // Pattern 0: Horizontal Sweep across player elevation (vertical cord, 128px span)
              const startX = clampX(tgtX - dirX * 116);
              const endX = clampX(tgtX + dirX * 116);
              e.tetherCutStartA = { x: startX, y: clampY(tgtY - 64) };
              e.tetherCutStartB = { x: startX, y: clampY(tgtY + 64) };
              e.tetherCutEndA = { x: endX, y: clampY(tgtY - 64) };
              e.tetherCutEndB = { x: endX, y: clampY(tgtY + 64) };
            } else {
              // Pattern 1: Vertical Drop/Rise across player X (horizontal cord, 128px span)
              const startY = clampY(tgtY - dirY * 106);
              const endY = clampY(tgtY + dirY * 106);
              e.tetherCutStartA = { x: clampX(tgtX - 64), y: startY };
              e.tetherCutStartB = { x: clampX(tgtX + 64), y: startY };
              e.tetherCutEndA = { x: clampX(tgtX - 64), y: endY };
              e.tetherCutEndB = { x: clampX(tgtX + 64), y: endY };
            }
            this.audio?.tetherScissor();
          }
        } else if (e.state === 'scissor') {
          e.tetherCordActive = true;
          e.tetherTension = clamp(e.tetherTension + tetherDt * 1.35, 0, 1);
          if (e.tetherCutStartA && e.tetherCutStartB) {
            nA.tx = e.tetherCutStartA.x;
            nA.ty = e.tetherCutStartA.y;
            nB.tx = e.tetherCutStartB.x;
            nB.ty = e.tetherCutStartB.y;
          }
          e.timer -= tetherDt;
          if (e.timer <= 0) {
            e.state = 'guillotine';
            e.tetherCutDur = 0.78;
            e.timer = e.tetherCutDur;
            e.tetherCutStartA = { x: nA.x, y: nA.y };
            e.tetherCutStartB = { x: nB.x, y: nB.y };
            this.audio?.tetherSlice();
            if (e.tetherCutEndA && e.tetherCutEndB) {
              e.tetherSweepRibbon = {
                ax0: nA.x,
                ay0: nA.y,
                bx0: nB.x,
                by0: nB.y,
                ax1: nA.x,
                ay1: nA.y,
                bx1: nB.x,
                by1: nB.y,
                life: 0.78,
                maxLife: 0.78,
              };
            }
          }
        } else if (e.state === 'guillotine') {
          e.tetherCordActive = true;
          e.tetherTension = 1;
          e.timer -= tetherDt;
          if (e.tetherCutStartA && e.tetherCutStartB && e.tetherCutEndA && e.tetherCutEndB) {
            const dur = Math.max(0.1, e.tetherCutDur || 0.78);
            const prog = clamp(1 - Math.max(0, e.timer) / dur, 0, 1);
            const ease = prog < 0.5 ? 2 * prog * prog : 1 - Math.pow(-2 * prog + 2, 2) / 2;
            const sMidX = (e.tetherCutStartA.x + e.tetherCutStartB.x) * 0.5;
            const sMidY = (e.tetherCutStartA.y + e.tetherCutStartB.y) * 0.5;
            const eMidX = (e.tetherCutEndA.x + e.tetherCutEndB.x) * 0.5;
            const eMidY = (e.tetherCutEndA.y + e.tetherCutEndB.y) * 0.5;
            const hAx = (e.tetherCutStartA.x - e.tetherCutStartB.x) * 0.5;
            const hAy = (e.tetherCutStartA.y - e.tetherCutStartB.y) * 0.5;
            const curCenter = { x: (nA.x + nB.x) * 0.5, y: (nA.y + nB.y) * 0.5 };
            const wantCx = sMidX + (eMidX - sMidX) * ease;
            const wantCy = sMidY + (eMidY - sMidY) * ease;
            this.movePosSlide(curCenter, clampX(wantCx), clampY(wantCy), 12);
            nA.x = clampX(curCenter.x + hAx);
            nA.y = clampY(curCenter.y + hAy);
            nB.x = clampX(curCenter.x - hAx);
            nB.y = clampY(curCenter.y - hAy);
            nA.tx = nA.x;
            nA.ty = nA.y;
            nB.tx = nB.x;
            nB.ty = nB.y;
          }
          if (e.tetherSweepRibbon) {
            e.tetherSweepRibbon.ax1 = nA.x;
            e.tetherSweepRibbon.ay1 = nA.y;
            e.tetherSweepRibbon.bx1 = nB.x;
            e.tetherSweepRibbon.by1 = nB.y;
          }
          if (e.timer <= 0) {
            e.state = 'sweep';
            e.timer = 1.9;
            e.returnGraceTimer = 0.72;
            e.tetherCutStartA = null;
            e.tetherCutStartB = null;
            e.tetherCutEndA = null;
            e.tetherCutEndB = null;
          }
        } else if (e.state === 'rupture') {
          e.tetherCordActive = false;
          e.tetherTension = 0;
          // Anchor nodes neatly side-by-side around center during Rupture so chaining 3 hits is crystal clear!
          const rMidX = clampMidX((nA.x + nB.x) * 0.5);
          const rMidY = clampMidY((nA.y + nB.y) * 0.5);
          nA.tx = clampX(rMidX - 56);
          nA.ty = rMidY;
          nB.tx = clampX(rMidX + 56);
          nB.ty = rMidY;
          e.timer -= tetherDt;
          if (e.timer <= 0) {
            e.state = 'sweep';
            e.tetherCordActive = true;
            e.timer = 1.95;
            e.returnGraceTimer = 0.72;
          }
        }

        // Smooth CAPPED node physics & jaw spring (strictly <= 360px/s during scissor setup)
        const follow = e.state === 'scissor' ? 8.5 : e.returnGraceTimer > 0 ? 4.0 : e.state === 'rupture' ? 4.4 : 5.4;
        const maxNodeSpd = e.state === 'scissor' ? 360 : e.returnGraceTimer > 0 ? 185 : e.state === 'rupture' ? 210 : 250;
        const targetOpen = e.state === 'rupture' ? 6.0 : 0;
        for (const nd of e.tetherNodes) {
          if (e.state !== 'guillotine') {
            const [nx, ny] = this.moveTowards2D(nd.x, nd.y, nd.tx, nd.ty, follow, maxNodeSpd, tetherDt);
            this.movePosSlide(nd, nx, ny, 13);
          }
          // Damped harmonic spring on jaw opening
          const force = (targetOpen - nd.open) * 180 - nd.openVel * 16;
          nd.openVel += force * tetherDt;
          nd.open = clamp(nd.open + nd.openVel * tetherDt, 0, 7.5);
        }

        // Orient mirrored nodes along the tether normal
        const dxN = nB.x - nA.x;
        const dyN = nB.y - nA.y;
        const baseAng = Math.atan2(dyN, dxN) - Math.PI * 0.5;
        nA.ang = baseAng;
        nB.ang = baseAng;
        e.x = (nA.x + nB.x) * 0.5;
        e.y = (nA.y + nB.y) * 0.5;

        // 1. Plasma Cord interaction: Dash across the exposed cord -> COUPURE! (Non-lethal during 'scissor' staging or returnGrace!)
        let severedThisFrame = false;
        if (e.tetherCordActive) {
          const anc = getTetherAnchors(e.tetherNodes);
          if (anc) {
            const distCord = this.distPointToSegment(p.x, p.y, anc.ax, anc.ay, anc.bx, anc.by);
            const crossed = this.segmentsIntersect(p.prevX, p.prevY, p.x, p.y, anc.ax, anc.ay, anc.bx, anc.by);
            const nearNodeA = Math.hypot(p.x - nA.x, p.y - nA.y) < 22;
            const nearNodeB = Math.hypot(p.x - nB.x, p.y - nB.y) < 22;
            if (!nearNodeA && !nearNodeB && (distCord < 30 || crossed)) {
              if (p.dashTimer > 0) {
                // COUPURE! Sever plasma filament into 2 retracting whips, expose cyan capacitors, and reset Dash!
                severedThisFrame = true;
                e.tetherCordActive = false;
                e.state = 'rupture';
                e.timer = 3.5;
                e.returnGraceTimer = 0;
                e.invulnTimer = 0.12;
                p.dashCd = 0; // Immediate Dash follow-up into exposed cyan nodes!
                e.tetherCutStartA = null;
                e.tetherCutStartB = null;
                e.tetherCutEndA = null;
                e.tetherCutEndB = null;
                const midX = (anc.ax + anc.bx) * 0.5;
                const midY = (anc.ay + anc.by) * 0.5;
                e.tetherWhips = [
                  { ax: anc.ax, ay: anc.ay, tipX: midX, tipY: midY, vx: -anc.ny * 120, vy: anc.nx * 120, life: 0.42, maxLife: 0.42, phase: 0 },
                  { ax: anc.bx, ay: anc.by, tipX: midX, tipY: midY, vx: anc.ny * 120, vy: -anc.nx * 120, life: 0.42, maxLife: 0.42, phase: 2.3 },
                ];
                const rMidX = clampMidX(midX);
                const rMidY = clampMidY(midY);
                nA.tx = clampX(rMidX - 56);
                nA.ty = rMidY;
                nB.tx = clampX(rMidX + 56);
                nB.ty = rMidY;
                p.invuln = Math.max(p.invuln, 0.42);
                this.hitstop = 0.042;
                this.trauma = Math.min(1, this.trauma + 0.48);
                this.audio?.tetherCut();
                this.addShockwave(midX, midY, 130, '#38f9d7', 480);
                this.spawnParticles(midX, midY, 20, '#38f9d7', 250, 0.42, 3.6, 20, 'spark');
                this.spawnParticles(midX, midY, 14, '#e040fb', 210, 0.38, 3.2, 40, 'shard');
                this.addFloatingText(midX, midY - 22, 'COUPURE!', '#38f9d7', 1.15);
                this.showToast('COUPURE ! Cordon coupé + Dash rechargé — Frappez un cœur cyan !');
              } else if (e.state !== 'scissor' && e.returnGraceTimer <= 0 && this.hasLineOfSight((anc.ax + anc.bx) * 0.5, (anc.ay + anc.by) * 0.5, p.x, p.y)) {
                this.damagePlayer(false);
              }
            }
          }
        }

        // 2. Wing-Sled Node collision (Alpha or Beta — passive setup/rupture/return contact is non-lethal!)
        if (!severedThisFrame) for (let ni = 0; ni < 2; ni++) {
          const nd = e.tetherNodes[ni];
          const nodeHitRad = e.state === 'rupture' ? 44 : 34;
          if (Math.hypot(p.x - nd.x, p.y - nd.y) < nodeHitRad) {
            if (p.dashTimer > 0) {
              if (e.state !== 'rupture') {
                // BLINDÉ while plasma cord is intact — shockwave travels along cord to partner!
                const away = p.x >= nd.x ? 1 : -1;
                p.dashTimer = 0;
                p.vx = away * 320;
                p.vy = -210;
                p.invuln = Math.max(p.invuln, 0.42);
                e.tetherWaveProg = 0.01;
                e.tetherWaveFrom = ni;
                e.blockFlash = 0.34;
                this.hitstop = 0.045;
                this.trauma = Math.min(1, this.trauma + 0.35);
                this.audio?.armoredParry();
                this.addShockwave(nd.x, nd.y, 82, '#e040fb', 380);
                this.spawnParticles(nd.x, nd.y, 16, '#e040fb', 220, 0.35, 3.4, 40, 'spark');
                this.addFloatingText(nd.x, nd.y - 24, 'BLINDÉ', '#e040fb', 0.95);
                this.showToast('BLINDÉ — Dash across X-16 plasma cord to sever it first!');
                break;
              } else if (e.invulnTimer <= 0) {
                // CRITIQUE! Open mint-cyan capacitor struck!
                e.hp -= 1;
                e.hitFlash = 0.22;
                e.invulnTimer = 0.24;
                p.dashTimer = 0;
                p.vx = -(p.dashDirX || p.facing) * 145;
                p.vy = -110 * p.gravDir;
                p.invuln = Math.max(p.invuln, 0.48);
                this.hitstop = 0.058;
                this.trauma = Math.min(1, this.trauma + 0.58);
                if (e.hp > 0) {
                  p.dashCd = 0; // Smooth chain-dash follow-up while rupture stays open!
                  e.timer = Math.max(e.timer, 1.5);
                  this.audio?.bossHit();
                  this.addShockwave(nd.x, nd.y, 125, '#38f9d7', 460);
                  this.spawnParticles(nd.x, nd.y, 24, '#38f9d7', 260, 0.46, 3.8, 40, 'shard');
                  this.addFloatingText(nd.x, nd.y - 26, 'CRITIQUE!', '#38f9d7', 1.15);
                  this.showToast(`CRITIQUE ! Cœur X-16 touché (${e.hp}/${e.maxHp} PV) — Enchaînez !`);
                } else {
                  e.alive = false;
                  e.koTimer = 0.42;
                  this.score += 650;
                  this.audio?.destroy();
                  this.addShockwave(nA.x, nA.y, 145, '#38f9d7', 500);
                  this.addShockwave(nB.x, nB.y, 145, '#e040fb', 480);
                  this.spawnEnemyExplosion(nA.x, nA.y, '#38f9d7', '#e040fb', false);
                  this.spawnEnemyExplosion(nB.x, nB.y, '#e040fb', '#38f9d7', false);
                  this.addFloatingText(e.x, e.y - 30, '+650', '#38f9d7', 1.25);
                  this.showToast('Unit X-16 THE TETHER neutralized! (+650)');
                }
                break;
              }
            } else if (e.state !== 'scissor' && e.state !== 'rupture' && e.returnGraceTimer <= 0 && this.hasLineOfSight(nd.x, nd.y, p.x, p.y)) {
              this.damagePlayer(false);
              break;
            }
          }
        }
      }
      continue;
    } else if (e.kind === 'lattice') {
      // UNIT F-21 · LATTICE (Grappe Fractale — 4 Shards · Dash Cyan Relay Shard -> Shatter + Instant Dash Reset!)
      const worldW = this.level.cols * TILE_SIZE;
      const worldH = this.level.rows * TILE_SIZE;
      const clampX = (v: number) => clamp(v, TILE_SIZE + 26, worldW - TILE_SIZE - 26);
      const clampY = (v: number) => clamp(v, TILE_SIZE + 26, worldH - TILE_SIZE - 26);

      const aliveIndices: number[] = [];
      for (let i = 0; i < e.latticeShards.length; i++) {
        const s = e.latticeShards[i];
        if (s.alive) {
          aliveIndices.push(i);
          s.hitFlash = Math.max(0, s.hitFlash - dt);
        }
      }
      if (aliveIndices.length === 0) {
        e.alive = false;
        continue;
      }
      if (!e.latticeShards[e.latticeRelayIdx]?.alive) {
        e.latticeRelayIdx = aliveIndices[0];
      }

      // Advance curved cyan Relay Jump animation
      if (e.latticeJump) {
        e.latticeJump.t += dt;
        if (e.latticeJump.t >= e.latticeJump.dur) e.latticeJump = null;
      }

      // Periodic Relay Core hop between living shards
      if (aliveIndices.length > 1) {
        e.latticeRelayTimer -= dt;
        if (e.latticeRelayTimer <= 0) {
          const cur = e.latticeShards[e.latticeRelayIdx];
          const candidates = aliveIndices.filter((idx) => idx !== e.latticeRelayIdx);
          const nextIdx = candidates[Math.floor(Math.abs(Math.sin(this.worldTime * 11.7 + aliveIndices.length)) * candidates.length) % candidates.length];
          e.latticeJump = { fromX: cur.x, fromY: cur.y, toIdx: nextIdx, t: 0, dur: 0.28 };
          e.latticeRelayIdx = nextIdx;
          e.latticeRelayTimer = 1.3 + aliveIndices.length * 0.14;
          this.audio?.latticeRelayJump();
        }
      }

      // Compute formation targets (only track player with clear line of sight or Alarm alert!)
      const distPlayer = Math.hypot(p.x - e.baseX, p.y - e.baseY);
      const latticeHasLos = this.hasLineOfSight(e.x, e.y, p.x, p.y);
      const anchorX = isAlerted
        ? clampX(e.alertTargetX)
        : distPlayer < 460 && latticeHasLos
        ? clamp(p.x, e.baseX - 180, e.baseX + 180)
        : e.baseX;
      const anchorY = isAlerted
        ? clampY(e.alertTargetY - 36)
        : distPlayer < 460 && latticeHasLos
        ? clamp(p.y - 36, e.baseY - 110, e.baseY + 110)
        : e.baseY;

      if (aliveIndices.length === 1) {
        e.latticeFormation = 'APEX';
        e.latticePhase = 'strike';
        e.latticeTethers = [];
        const solo = e.latticeShards[aliveIndices[0]];
        const ang = this.worldTime * 2.8;
        solo.tx = clampX(anchorX + Math.cos(ang) * 78);
        solo.ty = clampY(anchorY + Math.sin(ang * 1.4) * 56);
      } else {
        e.timer -= dt;
        if (e.latticePhase === 'orbit') {
          e.latticeFormation = 'DIAMOND';
          const orbitR = 68;
          aliveIndices.forEach((idx, pos) => {
            const a = this.worldTime * 1.55 + (pos * Math.PI * 2) / aliveIndices.length;
            const s = e.latticeShards[idx];
            s.tx = clampX(anchorX + Math.cos(a) * orbitR);
            s.ty = clampY(anchorY + Math.sin(a) * orbitR);
          });
          // Subtle non-lethal geometric resonance links between armored shards
          const armored = aliveIndices.filter((idx) => idx !== e.latticeRelayIdx);
          e.latticeTethers = [];
          for (let k = 0; k < armored.length; k++) {
            if (armored.length >= 2) {
              e.latticeTethers.push({ a: armored[k], b: armored[(k + 1) % armored.length], lethal: false });
            }
          }
          if (e.timer <= 0 && distPlayer < 460 && (isAlerted || latticeHasLos)) {
            e.latticePhase = 'telegraph';
            e.latticeFormation = e.patternIndex % 2 === 0 ? 'WALL' : 'PINCER';
            e.patternIndex++;
            e.timer = 0.88; // Generous 0.88s telegraph: shards visibly form start wall/pincer + preview warning fence!
            this.audio?.latticeShift();

            // Build non-lethal warning fence links between armored shards immediately during telegraph!
            const armored = aliveIndices.filter((idx) => idx !== e.latticeRelayIdx);
            e.latticeTethers = [];
            for (let k = 0; k < armored.length - 1; k++) {
              e.latticeTethers.push({ a: armored[k], b: armored[k + 1], lethal: false });
            }

            if (e.latticeFormation === 'WALL') {
              // Smart WALL start side: form on Lattice's OWN side of the player so shards never sweep across player during setup!
              const startSide = e.x <= p.x ? -1 : 1;
              const wallX = clampX(p.x + startSide * 165);
              const sweepX = clampX(p.x - startSide * 155);
              aliveIndices.forEach((idx, k) => {
                const yOff = (k - (aliveIndices.length - 1) * 0.5) * 58;
                const s = e.latticeShards[idx];
                s.stageX = wallX;
                s.stageY = clampY(anchorY + yOff);
                s.tx = sweepX;
                s.ty = clampY(anchorY + yOff);
              });
            } else {
              // PINCER: stage wide around player during telegraph, then clamp inward smoothly on strike
              aliveIndices.forEach((idx, k) => {
                const s = e.latticeShards[idx];
                const top = k % 2 === 0;
                const side = (k >> 1) === 0 ? -1 : 1;
                s.stageX = clampX(p.x + side * 140);
                s.stageY = clampY(p.y + (top ? -82 : 82));
                s.tx = clampX(p.x + side * 42);
                s.ty = clampY(p.y + (top ? -32 : 32));
              });
            }
          }
        } else if (e.latticePhase === 'telegraph') {
          // Keep warning tethers synced if the Cyan Relay Shard hops mid-telegraph
          const armored = aliveIndices.filter((idx) => idx !== e.latticeRelayIdx);
          e.latticeTethers = [];
          for (let k = 0; k < armored.length - 1; k++) {
            e.latticeTethers.push({ a: armored[k], b: armored[k + 1], lethal: false });
          }
          if (e.timer <= 0) {
            e.latticePhase = 'strike';
            e.latticeStrikeDur = 0.84;
            e.timer = e.latticeStrikeDur;
            this.audio?.tetherSlice();
            // Start strike with 0.14s non-lethal ignition grace period before plasma tethers become lethal!
            e.latticeTethers = [];
            for (let k = 0; k < armored.length - 1; k++) {
              e.latticeTethers.push({ a: armored[k], b: armored[k + 1], lethal: false });
            }
          }
        } else if (e.latticePhase === 'strike') {
          // Ignite plasma tethers to lethal after 0.14s activation grace delay!
          const elapsed = (e.latticeStrikeDur || 0.84) - e.timer;
          const shouldBeLethal = elapsed >= 0.14;
          const armored = aliveIndices.filter((idx) => idx !== e.latticeRelayIdx);
          e.latticeTethers = [];
          for (let k = 0; k < armored.length - 1; k++) {
            e.latticeTethers.push({ a: armored[k], b: armored[k + 1], lethal: shouldBeLethal });
          }
          if (e.timer <= 0) {
            e.latticePhase = 'orbit';
            e.latticeFormation = 'DIAMOND';
            e.timer = 1.8;
            e.returnGraceTimer = 0.55;
          }
        }
      }

      // Integrate CAPPED shard kinematics (gentle post-strike return, no explosive setup snaps!)
      let sumX = 0;
      let sumY = 0;
      const speedK = e.latticePhase === 'strike' ? 7.2 : e.latticePhase === 'telegraph' ? 7.5 : e.returnGraceTimer > 0 ? 3.8 : 5.6;
      const maxShardSpd = e.latticePhase === 'strike' ? 520 : e.latticePhase === 'telegraph' ? 340 : e.returnGraceTimer > 0 ? 175 : 240;
      for (const idx of aliveIndices) {
        const s = e.latticeShards[idx];
        const prevX = s.x;
        const prevY = s.y;
        if (e.latticePhase === 'telegraph') {
          // Smoothly glide into starting WALL / PINCER staging formation at capped speed (wall-safe!)
          const gx = s.stageX ?? s.x;
          const gy = s.stageY ?? s.y;
          const [nx, ny] = this.moveTowards2D(s.x, s.y, gx, gy, speedK, maxShardSpd, dt);
          this.movePosSlide(s, nx, ny, 13);
        } else {
          const [nx, ny] = this.moveTowards2D(s.x, s.y, s.tx, s.ty, speedK, maxShardSpd, dt);
          this.movePosSlide(s, nx, ny, 13);
        }
        s.vx = (s.x - prevX) / Math.max(0.001, dt);
        s.vy = (s.y - prevY) / Math.max(0.001, dt);
        const spd = Math.hypot(s.vx, s.vy);
        const targetAng = spd > 18 ? Math.atan2(s.vy, s.vx) : Math.atan2(p.y - s.y, p.x - s.x);
        s.ang += this.angleDiff(targetAng, s.ang) * Math.min(1, dt * 10);
        // Independent damped spring rear counter-fin
        const targetFin = clamp(spd * 0.022, 0, 7.5);
        const fAcc = (targetFin - s.finOffset) * 160 - s.finVel * 14;
        s.finVel += fAcc * dt;
        s.finOffset = clamp(s.finOffset + s.finVel * dt, -4, 9);
        // Continuous trail buffer
        s.trail.unshift({ x: s.x, y: s.y });
        if (s.trail.length > 9) s.trail.pop();
        sumX += s.x;
        sumY += s.y;
      }
      e.x = sumX / aliveIndices.length;
      e.y = sumY / aliveIndices.length;

      // 1. Lethal Tether Contact during WALL / PINCER strike
      if (e.latticePhase === 'strike' && p.dashTimer <= 0 && p.slingshotTimer <= 0) {
        for (const link of e.latticeTethers) {
          if (!link.lethal) continue;
          const sa = e.latticeShards[link.a];
          const sb = e.latticeShards[link.b];
          if (sa?.alive && sb?.alive && this.distPointToSegment(p.x, p.y, sa.x, sa.y, sb.x, sb.y) < 12 && this.hasLineOfSight((sa.x + sb.x) * 0.5, (sa.y + sb.y) * 0.5, p.x, p.y)) {
            this.damagePlayer(false);
            break;
          }
        }
      }

      // 2. Shard Collision (Cyan Relay Shard = Shatter + Instant Dash Reset! Passive setup during 'telegraph' is non-lethal!)
      for (const idx of aliveIndices) {
        const s = e.latticeShards[idx];
        if (Math.hypot(p.x - s.x, p.y - s.y) < 34) {
          if (p.dashTimer > 0) {
            if (idx === e.latticeRelayIdx) {
              s.alive = false;
              const remaining = e.latticeShards.map((sh, k) => (sh.alive ? k : -1)).filter((k) => k >= 0);
              e.hp = remaining.length;
              p.dashCd = 0; // Signature reward: instant Dash Reset!
              p.dashTimer = 0;
              p.vx = -(p.dashDirX || p.facing) * 190;
              p.vy = -175;
              p.invuln = Math.max(p.invuln, 0.44);
              this.hitstop = 0.056;
              this.trauma = Math.min(1, this.trauma + 0.56);
              this.audio?.latticeShatter();
              this.addShockwave(s.x, s.y, 130, '#38f9d7', 490);
              this.spawnParticles(s.x, s.y, 26, '#38f9d7', 270, 0.48, 4.0, 30);
              this.spawnParticles(s.x, s.y, 14, '#ffffff', 220, 0.35, 3.0, 0);
              if (remaining.length > 0) {
                const nextIdx = remaining[0];
                e.latticeJump = { fromX: s.x, fromY: s.y, toIdx: nextIdx, t: 0, dur: 0.26 };
                e.latticeRelayIdx = nextIdx;
                e.latticeRelayTimer = 1.45;
                this.showToast(`CRITIQUE ! F-21 Relay Shattered · Dash Reset! (${remaining.length}/4 shards)`);
              } else {
                e.alive = false;
                e.koTimer = 0.4;
                this.score += 700;
                this.audio?.destroy();
                this.showToast('Unit F-21 LATTICE dismantled! (+700)');
              }
              break;
            } else {
              // Armored Magenta Shard -> BLINDÉ!
              const away = p.x >= s.x ? 1 : -1;
              p.dashTimer = 0;
              p.vx = away * 320;
              p.vy = -210;
              p.invuln = Math.max(p.invuln, 0.42);
              s.hitFlash = 0.24;
              this.hitstop = 0.045;
              this.trauma = Math.min(1, this.trauma + 0.35);
              this.audio?.armoredParry();
              this.addShockwave(s.x, s.y, 82, '#e040fb', 380);
              this.spawnParticles(s.x, s.y, 16, '#e040fb', 220, 0.35, 3.4, 40);
              this.showToast('BLINDÉ — Dash the glowing Cyan Relay Shard!');
              break;
            }
            } else if (e.latticePhase !== 'telegraph' && e.returnGraceTimer <= 0 && this.hasLineOfSight(s.x, s.y, p.x, p.y)) {
            this.damagePlayer(false);
            break;
          }
        }
      }
      continue;
    } else if (e.kind === 'horizon') {
      // UNIT Z-22 · HORIZON (Challenging Apex Zero-G Anomaly — 3 HP · Precision Rotating Gate + Tide Lockout + Repositioning!)
      const worldW = this.level.cols * TILE_SIZE;
      const worldH = this.level.rows * TILE_SIZE;
      const rage = 3 - e.hp;
      // Tactical hover & smooth repositioning (converges toward Alarm-announced coordinates when alerted!)
      if (isAlerted) {
        e.horizonTargetX = clamp(e.alertTargetX, TILE_SIZE + 120, worldW - TILE_SIZE - 120);
        e.horizonTargetY = clamp(e.alertTargetY - 32, TILE_SIZE + 95, worldH - TILE_SIZE - 110);
      }
      const bobY = Math.sin(this.worldTime * (2.3 + rage * 0.5) + e.baseX * 0.01) * (10 + rage * 3);
      const [hx, hy] = this.moveTowards2D(e.x, e.y, e.horizonTargetX, e.horizonTargetY + bobY, 3.4, 185, dt);
      this.movePosSlide(e, hx, hy, 20);

      e.horizonOuterRot += dt * (1.35 + rage * 0.55);
      e.horizonInnerRot -= dt * (2.05 + rage * 0.65);
      e.horizonGateAngle = (e.horizonGateAngle + dt * e.horizonGateDir * (0.78 + rage * 0.34)) % (Math.PI * 2);
      e.horizonRingExpand += (0 - e.horizonRingExpand) * Math.min(1, dt * 6);
      e.horizonSlingshotFlash = Math.max(0, e.horizonSlingshotFlash - dt * 2.5);
      e.horizonInvertedTimer = Math.max(0, e.horizonInvertedTimer - dt);
      e.horizonGateLockedTimer = Math.max(0, e.horizonGateLockedTimer - dt);
      const gateLocked = e.state === 'telegraph' || e.horizonGateLockedTimer > 0;

      // Escalating Spiral Tide Blade Attack Cycle + Phase 2/3 Polarity Inversion & Gravity Snap!
      const distPlayer = Math.hypot(p.x - e.x, p.y - e.y);
      const detectRange = isAlerted ? 640 : 520;
      if (e.state === 'active') {
        e.horizonTelegraphProg = 0;
        e.timer -= dt;
        if (e.timer <= 0 && distPlayer < detectRange && (isAlerted || this.hasLineOfSight(e.x, e.y, p.x, p.y))) {
          e.state = 'telegraph';
          e.timer = Math.max(0.42, 0.52 - rage * 0.04);
        }
      } else if (e.state === 'telegraph') {
        e.timer -= dt;
        const dur = Math.max(0.42, 0.52 - rage * 0.04);
        e.horizonTelegraphProg = clamp(1 - e.timer / dur, 0, 1);
        e.horizonRingExpand += (-3.5 - e.horizonRingExpand) * Math.min(1, dt * 9);
        if (e.timer <= 0) {
          e.state = 'active';
          e.timer = Math.max(0.95, 1.5 - rage * 0.25);
          e.horizonGateLockedTimer = 0.65 + rage * 0.12; // Gate stays sealed briefly during blade burst!
          e.horizonRingExpand = 10;
          e.horizonTelegraphProg = 0;
          const bladeCount = rage === 0 ? 3 : rage === 1 ? 5 : 6;
          const baseA = Math.atan2(p.y - e.y, p.x - e.x);
          for (let bi = 0; bi < bladeCount; bi++) {
            const a = baseA + (bi * Math.PI * 2) / bladeCount;
            e.horizonBlades.push({
              x: e.x + Math.cos(a) * 26,
              y: e.y + Math.sin(a) * 26,
              angle: a,
              dist: 26,
              speed: 195 + rage * 34,
              spin: (1.75 + rage * 0.25) * (bi % 2 === 0 ? 1 : -1),
              life: 2.0,
              maxLife: 2.0,
              trail: [],
            });
          }
          this.audio?.horizonTide();
          // Phase 2/3: frequent polarity inversion + radial Gravity Snap shockwave!
          e.attackToggle = (e.attackToggle + 1) % 2;
          if (e.hp <= 2 && (e.attackToggle === 1 || e.hp === 1)) {
            e.horizonInvertedTimer = 2.1;
            this.audio?.horizonInvert();
            this.enemyWaves.push({
              x: e.x,
              y: e.y,
              r: 22,
              maxR: e.horizonFieldR + 45,
              color: '#ff2a85',
              speed: 360,
              alpha: 0.92,
              pushForce: 320,
            });
          }
        }
      }

      // Update Spiral Tide Blades
      for (let bi = e.horizonBlades.length - 1; bi >= 0; bi--) {
        const b = e.horizonBlades[bi];
        b.life -= dt;
        b.dist += b.speed * dt;
        b.angle += b.spin * dt;
        b.x = e.x + Math.cos(b.angle) * b.dist;
        b.y = e.y + Math.sin(b.angle) * b.dist;
        b.trail.unshift({ x: b.x, y: b.y });
        if (b.trail.length > 8) b.trail.pop();
        const dynBladeHit = this.checkDynamicOrThinPointHit(b.x, b.y, 4);
        if (this.isTileSolid(Math.floor(b.x / TILE_SIZE), Math.floor(b.y / TILE_SIZE), false) || dynBladeHit.hit) {
          this.spawnParticles(b.x, b.y, 6, dynBladeHit.hit ? (dynBladeHit.color ?? '#38f9d7') : '#ff2a85', 110, 0.24, 2.6, 0);
          if (dynBladeHit.hit) this.emitBlockSparks(b.x, b.y, dynBladeHit.color);
          e.horizonBlades.splice(bi, 1);
          continue;
        }
        if (b.life <= 0) {
          e.horizonBlades.splice(bi, 1);
          continue;
        }
        if (p.dashTimer <= 0 && p.slingshotTimer <= 0 && Math.hypot(p.x - b.x, p.y - b.y) < 17 && this.hasLineOfSight(b.x, b.y, p.x, p.y)) {
          this.damagePlayer(false);
          e.horizonBlades.splice(bi, 1);
        }
      }

      // 1. Precision Cyan Slingshot Gate Arc Entry (must be OPEN and aimed INWARD!) -> Launch HYPER-FRONDE!
      if (p.dashTimer > 0 && p.slingshotTimer <= 0) {
        const prevDist = Math.hypot(p.prevX - e.x, p.prevY - e.y);
        const curDist = Math.hypot(p.x - e.x, p.y - e.y);
        const nearGateRing =
          (prevDist >= e.horizonFieldR - 22 && curDist <= e.horizonFieldR + 22) ||
          Math.abs(curDist - e.horizonFieldR) < 22;
        if (nearGateRing) {
          const pAng = Math.atan2(p.y - e.y, p.x - e.x);
          const diff = Math.abs(this.angleDiff(pAng, e.horizonGateAngle));
          const toCenterX = (e.x - p.x) / Math.max(1, curDist);
          const toCenterY = (e.y - p.y) / Math.max(1, curDist);
          const inwardDot = p.dashDirX * toCenterX + p.dashDirY * toCenterY;
          if (diff <= e.horizonGateHalfSpan + 0.1 && inwardDot > 0.15) {
            if (gateLocked) {
              // Sealed magenta gate during Tide Surge -> bounces player back!
              p.dashTimer = 0;
              p.vx = -toCenterX * 320;
              p.vy = -toCenterY * 260;
              p.invuln = Math.max(p.invuln, 0.35);
              this.hitstop = 0.035;
              this.audio?.armoredParry();
              this.addShockwave(p.x, p.y, 84, '#ff2a85', 380);
              this.showToast('VERROUILLÉ — Attends la fin de la vague (Portail Cyan) !');
            } else {
              p.slingshotTimer = 0.38;
              p.slingshotTargetId = e.id;
              p.slingshotTrail = [{ x: p.x, y: p.y }];
              p.dashTimer = 0;
              p.invuln = Math.max(p.invuln, 0.55);
              e.horizonSlingshotFlash = 1.0;
              this.hitstop = 0.032;
              this.trauma = Math.min(1, this.trauma + 0.28);
              this.audio?.horizonSlingshot();
              this.addShockwave(p.x, p.y, 110, '#38f9d7', 460);
              this.spawnParticles(p.x, p.y, 18, '#38f9d7', 220, 0.38, 3.4, 0);
              this.showToast('FRONDE ! Hyper-launch locked onto Z-22 Spire!');
            }
          }
        }
      }

      // 2. Spire Core Impact
      if (Math.hypot(p.x - e.x, p.y - e.y) < e.radius + 18) {
        if (p.slingshotTimer > 0 && p.slingshotTargetId === e.id && e.invulnTimer <= 0) {
          // HYPER-FRONDE CRITICAL STRIKE!
          e.hp -= 1;
          e.hitFlash = 0.24;
          e.invulnTimer = 0.45;
          e.horizonRingExpand = 13;
          e.horizonSlingshotFlash = 1.0;
          // Clear only inner blades near the Spire so outer spiral blades still require awareness!
          e.horizonBlades = e.horizonBlades.filter((bl) => Math.hypot(bl.x - e.x, bl.y - e.y) > 95);
          // Reverse gate spin, jump gate to opposite side & lock briefly while Horizon repositions!
          e.horizonGateDir = (e.horizonGateDir * -1) as 1 | -1;
          e.horizonGateAngle = (e.horizonGateAngle + Math.PI) % (Math.PI * 2);
          e.horizonGateLockedTimer = 0.75;
          const shiftSign = p.x >= e.baseX ? -1 : 1;
          e.horizonTargetX = clamp(e.baseX + shiftSign * 85, TILE_SIZE + 120, worldW - TILE_SIZE - 120);
          e.horizonTargetY = clamp(e.baseY + (e.hp === 1 ? -34 : 26), TILE_SIZE + 95, worldH - TILE_SIZE - 110);

          const dirLen = Math.max(1, Math.hypot(p.vx, p.vy));
          p.vx = (p.vx / dirLen) * 340;
          p.vy = (p.vy / dirLen) * 340;
          p.slingshotTimer = 0;
          p.slingshotTargetId = null;
          p.dashCd = 0; // Immediate Dash Reset!
          p.invuln = Math.max(p.invuln, 0.65);
          this.hitstop = 0.075;
          this.trauma = Math.min(1, this.trauma + 0.65);
          this.audio?.horizonCrit();
          this.addShockwave(e.x, e.y, 175, '#38f9d7', 520);
          this.spawnParticles(e.x, e.y, 30, '#38f9d7', 290, 0.52, 4.2, 10);
          this.spawnParticles(e.x, e.y, 16, '#ffffff', 240, 0.36, 3.2, 0);

          if (e.hp > 0) {
            // Counter-retaliation pulse on entering Phase 2 / Phase 3!
            e.horizonInvertedTimer = 1.9;
            this.showToast(`FRONDE CRITIQUE ! Z-22 Phase ${4 - e.hp} engagée ! (${e.hp}/${e.maxHp} HP)`);
          } else {
            e.alive = false;
            e.koTimer = 0.45;
            this.score += 750;
            this.audio?.destroy();
            this.addShockwave(e.x, e.y, 240, '#e040fb', 560);
            this.showToast('Unit Z-22 HORIZON collapsed! (+750)');
          }
        } else if (p.dashTimer > 0) {
          // Normal dash without Hyper-Fronde -> BLINDÉ!
          const away = p.x >= e.x ? 1 : -1;
          p.dashTimer = 0;
          p.vx = away * 320;
          p.vy = -210;
          p.invuln = Math.max(p.invuln, 0.42);
          e.blockFlash = 0.34;
          this.hitstop = 0.045;
          this.trauma = Math.min(1, this.trauma + 0.35);
          this.audio?.armoredParry();
          this.addShockwave(e.x, e.y, 88, '#e040fb', 380);
          this.spawnParticles(e.x, e.y, 16, '#e040fb', 220, 0.35, 3.4, 40);
          this.showToast('BLINDÉ — Dash through the Cyan Slingshot Gate Arc to launch FRONDE!');
        } else if (p.slingshotTimer <= 0 && this.hasLineOfSight(e.x, e.y, p.x, p.y)) {
          this.damagePlayer(false);
        }
      }
      continue;
    } else if (e.kind === 'pendulum') {
      // UNIT V-18 · THE PENDULUM (Adaptive Ceiling-Rail Gravitational Scythe-Bob)
      const alerted = e.alertedTimer > 0;
      const trackX = alerted ? e.alertTargetX : p.x;
      const trackY = alerted ? e.alertTargetY : p.y;
      const dxP = trackX - e.x;
      const dyP = trackY - e.pendPivotY;
      const distP = Math.hypot(dxP, dyP);

      e.pendChromaticTimer = Math.max(0, e.pendChromaticTimer - edt);
      e.pendPerturbTimer = Math.max(0, e.pendPerturbTimer - edt);
      e.pendPivotRipple = Math.max(0, e.pendPivotRipple - edt * 4.4);
      e.pendBobRipple = Math.max(0, e.pendBobRipple - edt * 4.4);
      e.pendBobVib = Math.max(0, e.pendBobVib - edt * 5.0);
      e.pendAttackCd = Math.max(0, e.pendAttackCd - edt);

      // Situation-Aware Adaptive Attack Radius:
      // Probe straight down & flanking sweep angles from current pivot to prevent wall/floor clipping
      // AND dynamically adjust reach to match player's actual elevation/radial distance!
      const downHit = this.raycastSolid(e.x, e.pendPivotY + 6, Math.PI * 0.5, 580);
      const localFloorY = downHit.hit
        ? Math.floor((downHit.y + 12) / TILE_SIZE) * TILE_SIZE
        : e.floorY;
      e.floorY = localFloorY;
      const flankL = this.raycastSolid(e.x, e.pendPivotY + 6, Math.PI * 0.5 + 0.62, 540);
      const flankR = this.raycastSolid(e.x, e.pendPivotY + 6, Math.PI * 0.5 - 0.62, 540);
      const clearDown = localFloorY - e.pendPivotY - 24;
      const clearFlank = Math.min(
        Math.hypot(flankL.x - e.x, flankL.y - e.pendPivotY),
        Math.hypot(flankR.x - e.x, flankR.y - e.pendPivotY)
      ) - 18;
      const safeMaxArm = clamp(Math.min(clearDown, Math.max(92, clearFlank)), 76, 460);

      if (e.state === 'oscillate' || e.state === 'zenith') {
        const desiredArm =
          distP < 640 || alerted
            ? clamp(distP, 80, safeMaxArm)
            : clamp(safeMaxArm * 0.82, 80, safeMaxArm);
        e.pendTargetArmLen = desiredArm;
        const adaptRate = e.state === 'zenith' ? 5.6 : 3.8;
        e.pendBaseArmLen += (e.pendTargetArmLen - e.pendBaseArmLen) * Math.min(1, edt * adaptRate);
      } else {
        // Still enforce strict floor safety clamp
        e.pendBaseArmLen = Math.min(e.pendBaseArmLen, safeMaxArm + 6);
      }

      let tgtCowlLift = 0;
      let tgtClutchDrop = 0;
      let tgtArmStretch = 0;
      let tgtOpticTight = 0;
      let tgtShiver = 0;

      if (e.state === 'oscillate') {
        // Smooth capped rail glide tracking player X along ceiling rail (anti-snap!)
        const clampedGoal = clamp(trackX, e.pendRailMinX + 34, e.pendRailMaxX - 34);
        const desiredVx = distP < 640 || alerted ? clamp((clampedGoal - e.x) * 2.0, -96, 96) : clamp((e.baseX - e.x) * 1.4, -56, 56);
        e.vx += (desiredVx - e.vx) * Math.min(1, edt * 5.2);
        e.x = clamp(e.x + e.vx * edt, e.pendRailMinX + 26, e.pendRailMaxX - 26);

        // Natural self-sustaining pendulum oscillation (~±36°)
        const desiredAmp = 0.63;
        const gravTerm = -16.5 * Math.sin(e.pendTheta);
        const energy = 0.5 * e.pendOmega * e.pendOmega + 16.5 * (1 - Math.cos(e.pendTheta));
        const targetEnergy = 16.5 * (1 - Math.cos(desiredAmp));
        const pump = clamp((targetEnergy - energy) * 0.42, -2.6, 2.2) * Math.sign(e.pendOmega || 1);
        const railCoupling = -e.vx * 0.011 * Math.cos(e.pendTheta);
        e.pendOmega += (gravTerm + pump + railCoupling - 0.55 * e.pendOmega) * edt;
        e.pendTheta = clamp(e.pendTheta + e.pendOmega * edt, -1.48, 1.48);

        // Trigger ZÉNITH hoist when player is within sweep reach and clear line of sight
        if (e.pendAttackCd <= 0 && (distP < Math.max(360, e.pendBaseArmLen + 165) || (alerted && distP < 640)) && (alerted || this.hasLineOfSight(e.x, e.pendPivotY + 20, p.x, p.y))) {
          e.state = 'zenith';
          e.pendZenithDur = 0.68;
          e.timer = e.pendZenithDur;
          e.pendSweepDir = Math.abs(dxP) > 12 ? (dxP >= 0 ? 1 : -1) : e.pendTheta >= 0 ? -1 : 1;
          e.pendSweepVeil = [];
          this.audio?.pendulumZenith();
        }
      } else if (e.state === 'zenith') {
        e.vx *= Math.exp(-edt * 10);
        const targetTheta = -e.pendSweepDir * 1.257; // ±72°
        const prog = clamp(1 - e.timer / Math.max(0.01, e.pendZenithDur), 0, 1);
        const angAcc = (targetTheta - e.pendTheta) * 58 - e.pendOmega * 10.5;
        e.pendOmega += angAcc * edt;
        e.pendTheta = clamp(e.pendTheta + e.pendOmega * edt, -1.48, 1.48);
        tgtOpticTight = 0.92;
        tgtShiver = 0.35 + prog * 0.85;
        tgtArmStretch = -4.0 * prog;

        e.timer -= edt;
        if (e.timer <= 0) {
          e.state = 'sweep';
          e.timer = 0;
          e.pendNadirTriggered = false;
          e.pendSweepVeil = [];
          e.pendOmega = e.pendSweepDir * 6.5;
          e.pendArmStretchVel += 88;
          this.audio?.pendulumWhip();
        }
      } else if (e.state === 'sweep') {
        e.vx *= Math.exp(-edt * 12);
        const prevTheta = e.pendTheta;
        const drive = e.pendSweepDir * (e.pendPerturbTimer > 0 ? 8.5 : 26.5) * Math.cos(e.pendTheta * 0.55);
        const grav = -21.5 * Math.sin(e.pendTheta);
        e.pendOmega += (drive + grav - 0.35 * e.pendOmega) * edt;
        const minSpd = e.pendPerturbTimer > 0 ? 4.0 : 6.1;
        if (Math.sign(e.pendOmega) === e.pendSweepDir && Math.abs(e.pendOmega) < minSpd) {
          e.pendOmega = e.pendSweepDir * minSpd;
        }
        e.pendTheta += e.pendOmega * edt;

        tgtOpticTight = 1.0;
        tgtArmStretch = 9.5 * Math.pow(Math.cos(e.pendTheta), 2);
        tgtShiver = 0.35;

        const armL = e.pendBaseArmLen + e.pendArmStretch;
        const pivX = e.x + e.pendPivotOx;
        const pivY = e.pendPivotY + e.pendPivotOy;
        e.pendSweepVeil.unshift({
          ox: pivX + Math.sin(e.pendTheta) * (armL + 12.5),
          oy: pivY + Math.cos(e.pendTheta) * (armL + 12.5),
          ix: pivX + Math.sin(e.pendTheta) * (armL - 11.0),
          iy: pivY + Math.cos(e.pendTheta) * (armL - 11.0),
          life: 0.28,
          maxLife: 0.28,
        });
        if (e.pendSweepVeil.length > 18) e.pendSweepVeil.pop();

        // Nadir crossing -> spawn floor-skimming shockwaves if blade passes close to floor!
        if (!e.pendNadirTriggered && prevTheta * e.pendTheta <= 0) {
          e.pendNadirTriggered = true;
          const nadirY = pivY + armL + 12;
          if (nadirY >= e.floorY - 46) {
            for (const dir of [-1, 1] as const) {
              e.pendShockwaves.push({
                x: e.x + dir * 16,
                y: e.floorY,
                startX: e.x,
                dir,
                speed: dir === e.pendSweepDir ? 285 : 210,
                maxDist: dir === e.pendSweepDir ? 265 : 190,
                alpha: 1.0,
                hitPlayer: false,
              });
            }
            this.spawnParticles(e.x, e.floorY - 3, 14, '#ff3cac', 210, 0.36, 3.2, 160);
            this.trauma = Math.min(1, this.trauma + 0.32);
            this.audio?.pendulumNadir();
          }
        }

        if (e.pendTheta * e.pendSweepDir >= 1.275) {
          e.pendTheta = e.pendSweepDir * 1.275;
          e.state = 'stall';
          e.timer = 1.6;
          e.pendOmega *= 0.14;
          e.pendCowlVel -= 48;
          e.pendClutchVel += 88;
          this.audio?.pendulumClutch();
        }
      } else if (e.state === 'stall') {
        e.vx *= Math.exp(-edt * 10);
        const stallAngle = e.pendSweepDir * 1.22 + Math.sin(this.worldTime * 4.8) * 0.045;
        e.pendOmega += ((stallAngle - e.pendTheta) * 45 - e.pendOmega * 9.5) * edt;
        e.pendTheta = clamp(e.pendTheta + e.pendOmega * edt, -1.48, 1.48);
        tgtCowlLift = 3.5;
        tgtClutchDrop = 9.5;
        tgtOpticTight = 0.14;

        e.pendSteamCd -= edt;
        if (e.pendSteamCd <= 0) {
          e.pendSteamCd = 0.07;
          e.pendSteamWisps.push({
            x: e.x + e.pendPivotOx + (Math.random() - 0.5) * 14,
            y: e.pendPivotY + e.pendPivotOy + 5.5 + e.pendClutchDrop,
            vx: (Math.random() - 0.5) * 16,
            vy: 14 + Math.random() * 20,
            r: 1.9 + Math.random() * 2.1,
            grow: 7.5,
            life: 0.5 + Math.random() * 0.28,
            maxLife: 0.78,
          });
        }

        e.timer -= edt;
        if (e.timer <= 0) {
          e.state = 'oscillate';
          e.pendAttackCd = Math.max(0.85, 1.45 - (4 - e.hp) * 0.16);
          e.pendOmega = -e.pendSweepDir * 2.2;
        }
      } else if (e.state === 'hit') {
        e.timer -= edt;
        const decay = clamp(e.timer / 0.82, 0, 1);
        tgtCowlLift = 3.6 * decay;
        tgtClutchDrop = 9.5 * decay;
        tgtShiver = 1.1 * decay;
        const gravAcc = -20.0 * Math.sin(e.pendTheta) - 1.3 * e.pendOmega;
        e.pendOmega += gravAcc * edt;
        e.pendTheta = clamp(e.pendTheta + e.pendOmega * edt, -1.52, 1.52);
        if (e.timer <= 0) {
          e.state = 'oscillate';
          e.pendAttackCd = 0.95;
        }
      }

      // Damped spring integration
      e.pendCowlVel += ((tgtCowlLift - e.pendCowlLift) * 180 - e.pendCowlVel * 11.5) * edt;
      e.pendCowlLift = clamp(e.pendCowlLift + e.pendCowlVel * edt, -2, 10);
      e.pendClutchVel += ((tgtClutchDrop - e.pendClutchDrop) * 175 - e.pendClutchVel * 11.2) * edt;
      e.pendClutchDrop = clamp(e.pendClutchDrop + e.pendClutchVel * edt, -2, 16);
      e.pendPivotOvx += (-e.pendPivotOx * 175 - e.pendPivotOvx * 11.0) * edt;
      e.pendPivotOvy += (-e.pendPivotOy * 175 - e.pendPivotOvy * 11.0) * edt;
      e.pendPivotOx = clamp(e.pendPivotOx + e.pendPivotOvx * edt, -26, 26);
      e.pendPivotOy = clamp(e.pendPivotOy + e.pendPivotOvy * edt, -14, 14);
      e.pendArmStretchVel += ((tgtArmStretch - e.pendArmStretch) * 165 - e.pendArmStretchVel * 11.5) * edt;
      e.pendArmStretch = clamp(e.pendArmStretch + e.pendArmStretchVel * edt, -10, 20);

      const tgtBend = clamp(-e.pendOmega * 3.8, -26, 26);
      e.pendTorsionBend += (tgtBend - e.pendTorsionBend) * Math.min(1, edt * 14);
      const physExp = clamp((e.pendClutchDrop - 1.5) / 7.5, 0, 1);
      e.pendCoreExposure +=
        ((e.state === 'stall' ? Math.max(0.75, physExp) : physExp) - e.pendCoreExposure) * Math.min(1, edt * 15);
      const tgtTrack = clamp((trackX - e.x) / 110, -1, 1);
      e.pendOpticTrack += (tgtTrack - e.pendOpticTrack) * Math.min(1, edt * 13);
      e.pendOpticTight += (tgtOpticTight - e.pendOpticTight) * Math.min(1, edt * 14);
      e.pendShiver += (tgtShiver - e.pendShiver) * Math.min(1, edt * 14);

      // Update Sweep Veil, Shockwaves, and Steam Wisps
      for (let i = e.pendSweepVeil.length - 1; i >= 0; i--) {
        e.pendSweepVeil[i].life -= edt;
        if (e.pendSweepVeil[i].life <= 0) e.pendSweepVeil.splice(i, 1);
      }
      for (let i = e.pendSteamWisps.length - 1; i >= 0; i--) {
        const w = e.pendSteamWisps[i];
        w.x += w.vx * edt;
        w.y += w.vy * edt;
        w.r += w.grow * edt;
        w.life -= edt;
        if (w.life <= 0) e.pendSteamWisps.splice(i, 1);
      }
      for (let i = e.pendShockwaves.length - 1; i >= 0; i--) {
        const w = e.pendShockwaves[i];
        w.x += w.dir * w.speed * edt;
        const traveled = Math.abs(w.x - w.startX);
        w.alpha = clamp(1 - Math.pow(traveled / w.maxDist, 1.45), 0, 1);
        const colW = Math.floor(w.x / TILE_SIZE);
        const rowW = Math.floor((w.y - 6) / TILE_SIZE);
        if (!w.hitPlayer && Math.abs(p.x - w.x) < 18 && Math.abs(p.y + p.h * 0.5 - w.y) < 22 && p.dashTimer <= 0 && this.hasLineOfSight(w.x, w.y - 12, p.x, p.y)) {
          w.hitPlayer = true;
          this.damagePlayer(false);
        }
        if (traveled >= w.maxDist || this.isTileSolid(colW, rowW, false) || this.checkDynamicOrThinPointHit(w.x, w.y - 12, 2).hit) {
          e.pendShockwaves.splice(i, 1);
        }
      }

      // Compute live pivot, clutch core, and crescent bob world positions
      const pivX = e.x + e.pendPivotOx;
      const pivY = e.pendPivotY + e.pendPivotOy;
      const coreX = pivX;
      const coreY = pivY + 5.5 + e.pendClutchDrop;
      const armL = e.pendBaseArmLen + e.pendArmStretch;
      const bobX = pivX + Math.sin(e.pendTheta) * armL;
      const bobY = pivY + Math.cos(e.pendTheta) * armL;
      e.y = pivY;

      // Player collision with Pivot / Exposed Cyan Clutch Core
      const distCore = Math.hypot(p.x - coreX, p.y - coreY);
      const vulnerableCore = e.state === 'stall' || e.pendCoreExposure > 0.45;
      if (distCore < 32) {
        if (p.dashTimer > 0 && vulnerableCore && e.invulnTimer <= 0) {
          const pushDir = p.dashDirX !== 0 ? Math.sign(p.dashDirX) : p.x < coreX ? 1 : -1;
          e.hp -= 1;
          e.hitFlash = 0.24;
          e.invulnTimer = 0.42;
          e.pendChromaticTimer = 0.17;
          e.pendSweepVeil = [];
          e.pendPivotOvx += pushDir * 135;
          e.pendPivotOvy -= 44;
          e.pendCowlVel -= 95;
          e.pendClutchVel += 125;
          e.pendOmega = clamp(-pushDir * 9.0, -10.2, 10.2);
          e.pendArmStretchVel += 80;
          e.state = 'hit';
          e.timer = 0.82;

          p.dashTimer = 0;
          p.dashCd = 0;
          p.vx = -pushDir * 240;
          p.vy = p.gravDir * 120;
          p.invuln = Math.max(p.invuln, 0.55);
          this.hitstop = 0.075;
          this.trauma = Math.min(1, this.trauma + 0.6);
          this.audio?.pendulumCrit();
          this.addShockwave(coreX, coreY, 130, '#38f9d7', 460);
          this.spawnParticles(coreX, coreY, 26, '#38f9d7', 260, 0.48, 4.0, 10);
          this.spawnParticles(coreX, coreY, 12, '#ff3cac', 210, 0.36, 3.2, 0);

          if (e.hp <= 0) {
            e.alive = false;
            e.koTimer = 0.45;
            this.score += 700;
            this.audio?.destroy();
            this.addShockwave(coreX, coreY, 210, '#38f9d7', 520);
            this.showToast('Unit V-18 PENDULUM neutralized! (+700)');
          } else {
            this.showToast(`CRITIQUE ! Embrayage V-18 fracturé (${e.hp}/${e.maxHp} HP)`);
          }
        } else if (p.dashTimer > 0) {
          const pushDir = p.dashDirX !== 0 ? Math.sign(p.dashDirX) : p.x < pivX ? 1 : -1;
          e.pendPivotRipple = 1.0;
          e.pendPivotOvx += pushDir * 44;
          e.pendOmega = clamp(e.pendOmega - pushDir * 2.0, -8.5, 8.5);
          p.dashTimer = 0;
          p.vx = -pushDir * 280;
          p.vy = p.gravDir * 140;
          p.invuln = Math.max(p.invuln, 0.4);
          this.hitstop = 0.04;
          this.audio?.armoredParry();
          this.spawnParticles(pivX, pivY, 14, '#e8f8ff', 200, 0.32, 3.2, 30);
          this.showToast('BLINDÉ — Attendez DÉCROCHAGE (noyau cyan) pour frapper le pivot !');
        }
      }

      // Player collision with Crescent Scythe-Bob (armored on dash -> imparts real angular torque impulse!)
      const distBob = Math.hypot((p.x - bobX) * 0.85, p.y - bobY);
      if (distBob < 30 && e.alive) {
        if (p.dashTimer > 0) {
          const pushDir = p.dashDirX !== 0 ? Math.sign(p.dashDirX) : p.x < bobX ? 1 : -1;
          e.pendBobRipple = 1.0;
          e.pendBobVib = 1.0;
          e.pendOmega = clamp(e.pendOmega + pushDir * 4.6, -8.5, 8.5);
          e.pendArmStretchVel += 38;
          p.dashTimer = 0;
          p.vx = -pushDir * 300;
          p.vy = -170 * p.gravDir;
          p.invuln = Math.max(p.invuln, 0.42);
          this.hitstop = 0.045;
          this.trauma = Math.min(1, this.trauma + 0.3);
          this.audio?.armoredParry();
          this.spawnParticles(bobX, bobY, 16, '#f0abfc', 210, 0.34, 3.4, 30);
          this.showToast('BLINDÉ — Balancier repoussé ! Visez le noyau cyan au plafond !');
        } else if (this.hasLineOfSight(bobX, bobY, p.x, p.y)) {
          this.damagePlayer(false);
        }
      }
      continue;
    } else if (e.kind === 'glaive') {
      // UNIT R-29 · GLAIVE (Oblique Falcon-Chassis + Dynamic Boomerang-Glaive)
      const alerted = e.alertedTimer > 0;
      const trackX = alerted ? e.alertTargetX : p.x;
      const trackY = alerted ? e.alertTargetY : p.y;
      const dxP = trackX - e.x;
      const dyP = trackY - e.y;
      const distP = Math.hypot(dxP, dyP);
      const phase = Math.max(0, 4 - e.hp);

      const glaiveLos = this.hasLineOfSight(e.x, e.y, p.x, p.y);
      e.glaiveCritFlash = Math.max(0, e.glaiveCritFlash - edt * 1.8);
      if (glaiveLos || alerted) e.facing = dxP >= 0 ? 1 : -1;
      const tgtLookY = glaiveLos || alerted ? clamp((dyP * e.surface) / 180, -1, 1) : 0;
      e.glaiveLookY += (tgtLookY - e.glaiveLookY) * Math.min(1, edt * 9);

      // Helper: flip R-29 between floor & ceiling if valid opposite solid exists
      const tryFlipGlaiveSurface = () => {
        const colNow = clamp(Math.floor(e.x / TILE_SIZE), 1, this.level.cols - 2);
        const curRow = clamp(Math.floor(e.y / TILE_SIZE), 1, this.level.rows - 2);
        let foundSurfY: number | null = null;
        if (e.surface > 0) {
          for (let r = curRow - 1; r >= 0; r--) {
            if (this.tiles[r]?.[colNow] === TileType.SOLID) {
              foundSurfY = (r + 1) * TILE_SIZE;
              break;
            }
          }
        } else {
          for (let r = curRow + 1; r < this.level.rows; r++) {
            if (this.tiles[r]?.[colNow] === TileType.SOLID) {
              foundSurfY = r * TILE_SIZE;
              break;
            }
          }
        }
        if (foundSurfY !== null && Math.abs(foundSurfY - e.floorY) >= TILE_SIZE * 2) {
          const newSurf: 1 | -1 = e.surface > 0 ? -1 : 1;
          const sRow = newSurf > 0 ? Math.floor(foundSurfY / TILE_SIZE) : Math.max(0, Math.floor(foundSurfY / TILE_SIZE) - 1);
          const aRow = newSurf > 0 ? Math.max(0, sRow - 1) : Math.min(this.level.rows - 1, sRow + 1);
          if (this.tiles[aRow]?.[colNow] !== TileType.SOLID) {
            e.surface = newSurf;
            e.floorY = foundSurfY;
            let minC = colNow;
            let maxC = colNow;
            while (minC > 1 && this.tiles[sRow]?.[minC - 1] === TileType.SOLID && this.tiles[aRow]?.[minC - 1] !== TileType.SOLID) minC--;
            while (maxC < this.level.cols - 2 && this.tiles[sRow]?.[maxC + 1] === TileType.SOLID && this.tiles[aRow]?.[maxC + 1] !== TileType.SOLID) maxC++;
            e.homeMinX = minC * TILE_SIZE + 28;
            e.homeMaxX = (maxC + 1) * TILE_SIZE - 28;
            this.spawnParticles(e.x, e.y, 12, '#e040fb', 150, 0.3, 3.0, 0);
          }
        }
      };

      // Smooth capped surface y anchoring (anti-snap glide during floor<->ceiling flips)
      const desiredY = e.surface > 0 ? e.floorY - 20 : e.floorY + 20;
      const [, gy] = this.moveTowards2D(e.x, e.y, e.x, desiredY, 7.5, 220, edt);
      e.y = gy;

      let tgtCradle = e.glaiveArmed ? 0 : 4.2;
      let tgtLean = tgtLookY * 0.12;

      if (e.state === 'ready') {
        e.glaiveArmed = true;
        e.glaiveCharge = Math.max(0, e.glaiveCharge - edt * 4);
        // Maintain tactical spacing along host surface (capped anti-snap speed)
        const idealDist = 235;
        let desiredX = e.baseX;
        if (distP < 560 && (alerted || glaiveLos)) {
          const awaySide = dxP > 0 ? -1 : 1;
          desiredX = clamp(trackX + awaySide * idealDist, e.homeMinX, e.homeMaxX);
        }
        const stepVx = clamp((desiredX - e.x) * 2.4, -145, 145);
        e.vx += (stepVx - e.vx) * Math.min(1, edt * 6);
        e.x = clamp(e.x + e.vx * edt, e.homeMinX, e.homeMaxX);

        e.timer -= edt;
        if (e.timer <= 0 && ((distP < 560 && glaiveLos) || alerted)) {
          e.state = 'windup';
          e.timer = Math.max(0.38, 0.48 - phase * 0.03);
          e.glaiveLeanVel -= 2.8;
        }
      } else if (e.state === 'windup') {
        e.vx *= Math.exp(-edt * 10);
        e.glaiveCharge = clamp(1 - e.timer / 0.48, 0, 1);
        tgtLean = -0.24;
        tgtCradle = 1.8;
        e.timer -= edt;
        if (e.timer <= 0) {
          // Launch Boomerang Volley!
          e.state = 'guiding';
          e.glaiveArmed = false;
          e.glaiveCharge = 0;
          e.glaiveRepositionDone = false;
          e.glaiveDartTimer = 0.72;
          e.glaiveCradleVel += 220;
          e.glaiveLeanVel -= 3.6;

          const spawnBoomerang = (curveSign: 1 | -1, reachMult: number, extraScale: number, delay: number) => {
            const dirX = trackX >= e.x ? 1 : -1;
            const rawReach = clamp(Math.abs(trackX - e.x) + (75 + phase * 18) * reachMult, 175, 420);
            const worldW = this.level.cols * TILE_SIZE;
            const worldH = this.level.rows * TILE_SIZE;
            const apexX = clamp(e.x + dirX * rawReach, TILE_SIZE + 36, worldW - TILE_SIZE - 36);
            const apexY = clamp(trackY + curveSign * 24, TILE_SIZE + 36, worldH - TILE_SIZE - 36);
            const ctrlX = (e.x + apexX) * 0.52;
            const ctrlY = clamp((e.y + apexY) * 0.5 + curveSign * 115, TILE_SIZE + 30, worldH - TILE_SIZE - 30);

            e.glaiveBoomerangs.push({
              x: e.x,
              y: e.y,
              startX: e.x,
              startY: e.y,
              ctrlX,
              ctrlY,
              apexX,
              apexY,
              vx: 0,
              vy: 0,
              curveSign,
              scale: extraScale,
              spin: 0,
              state: delay > 0 ? 'DELAY' : 'OUTBOUND',
              delayTimer: delay,
              t: 0,
              outDur: Math.max(0.58, 0.78 - phase * 0.05),
              apexTimer: Math.max(0.32, 0.44 - phase * 0.03),
              apexNotified: false,
              retDur: Math.max(0.64, 0.86 - phase * 0.05),
              retCtrlOffset: -curveSign * 118,
              isCyan: false,
              freezeTimer: 0,
              freezeMax: 2.8,
              life: 3.5,
              trail: [],
            });
          };

          const defaultCurve: 1 | -1 = e.surface > 0 ? -1 : 1;
          if (phase === 0) {
            spawnBoomerang(defaultCurve, 1.0, 1.0, 0);
          } else if (phase === 1) {
            spawnBoomerang(defaultCurve, 1.05, 1.04, 0);
          } else if (phase === 2) {
            spawnBoomerang(-1, 1.05, 1.02, 0);
            spawnBoomerang(1, 0.96, 1.02, 0.26);
          } else {
            spawnBoomerang(-1, 1.12, 1.16, 0);
            spawnBoomerang(1, 1.04, 1.16, 0.22);
          }
          this.audio?.glaiveThrow(phase >= 2);
        }
      } else if (e.state === 'guiding') {
        e.vx *= Math.exp(-edt * 6);
        // Phase 2+: Flip surface once mid-flight to bend return curve + fire a feather dart
        if (phase >= 1 && !e.glaiveRepositionDone && e.glaiveBoomerangs.some((b) => b.state === 'APEX' || b.state === 'RETURN')) {
          e.glaiveRepositionDone = true;
          tryFlipGlaiveSurface();
        }
        if (phase >= 1 && e.glaiveBoomerangs.length > 0) {
          e.glaiveDartTimer -= edt;
          if (e.glaiveDartTimer <= 0 && distP < 540) {
            e.glaiveDartTimer = 1.45;
            const dLen = Math.hypot(dxP, dyP) || 1;
            e.glaiveDarts.push({
              x: e.x + e.facing * 16,
              y: e.y - e.surface * 6,
              vx: (dxP / dLen) * 340,
              vy: (dyP / dLen) * 340,
              life: 1.9,
              trail: [],
            });
            this.audio?.glaiveDart();
          }
        }
        if (e.glaiveBoomerangs.length === 0) {
          e.glaiveArmed = true;
          e.state = 'ready';
          e.timer = Math.max(0.58, 0.96 - phase * 0.1);
        }
      } else if (e.state === 'stun') {
        tgtLean = 0.25;
        tgtCradle = 6.0;
        e.timer -= edt;
        if (e.timer <= 0) {
          e.glaiveArmed = e.glaiveBoomerangs.length === 0;
          e.state = e.glaiveArmed ? 'ready' : 'guiding';
          e.timer = 0.65;
        }
      }

      // Update damped springs for cradle & lean
      e.glaiveCradleVel += ((tgtCradle - e.glaiveCradleSpread) * 210 - e.glaiveCradleVel * 12) * edt;
      e.glaiveCradleSpread = clamp(e.glaiveCradleSpread + e.glaiveCradleVel * edt, -2, 11);
      e.glaiveLeanVel += ((tgtLean - e.glaiveLean) * 160 - e.glaiveLeanVel * 12) * edt;
      e.glaiveLean = clamp(e.glaiveLean + e.glaiveLeanVel * edt, -0.5, 0.5);

      // Update Feather Darts
      for (let i = e.glaiveDarts.length - 1; i >= 0; i--) {
        const dart = e.glaiveDarts[i];
        dart.x += dart.vx * edt;
        dart.y += dart.vy * edt;
        dart.life -= edt;
        dart.trail.unshift({ x: dart.x, y: dart.y });
        if (dart.trail.length > 7) dart.trail.pop();
        const dc = Math.floor(dart.x / TILE_SIZE);
        const dr = Math.floor(dart.y / TILE_SIZE);
        if (Math.hypot(p.x - dart.x, p.y - dart.y) < 17 && p.dashTimer <= 0) {
          this.damagePlayer(false);
          e.glaiveDarts.splice(i, 1);
          continue;
        }
        const dynDartHit = this.checkDynamicOrThinPointHit(dart.x, dart.y, 3);
        if (dart.life <= 0 || this.isTileSolid(dc, dr, false) || dynDartHit.hit) {
          if (dynDartHit.hit) this.emitBlockSparks(dart.x, dart.y, dynDartHit.color);
          e.glaiveDarts.splice(i, 1);
        }
      }

      // Update Boomerangs
      for (let i = e.glaiveBoomerangs.length - 1; i >= 0; i--) {
        const bm = e.glaiveBoomerangs[i];
        if (bm.state === 'DELAY') {
          bm.delayTimer -= edt;
          bm.x = e.x;
          bm.y = e.y;
          bm.startX = e.x;
          bm.startY = e.y;
          if (bm.delayTimer <= 0) {
            bm.state = 'OUTBOUND';
            this.audio?.glaiveThrow(true);
          }
          continue;
        }

        if (bm.state === 'OUTBOUND') {
          bm.t += edt / bm.outDur;
          const u = clamp(bm.t, 0, 1);
          const ease = 1 - Math.pow(1 - u, 1.55);
          const inv = 1 - ease;
          const nxB = inv * inv * bm.startX + 2 * inv * ease * bm.ctrlX + ease * ease * bm.apexX;
          const nyB = inv * inv * bm.startY + 2 * inv * ease * bm.ctrlY + ease * ease * bm.apexY;
          const dynBmHit = this.checkDynamicOrThinPointHit(nxB, nyB, 6);
          if (this.isTileSolid(Math.floor(nxB / TILE_SIZE), Math.floor(nyB / TILE_SIZE), false) || dynBmHit.hit) {
            bm.state = 'APEX';
            bm.isCyan = true;
            bm.apexTimer = Math.min(bm.apexTimer, 0.25);
            if (dynBmHit.hit) this.emitBlockSparks(bm.x, bm.y, dynBmHit.color);
            this.spawnParticles(bm.x, bm.y, 6, '#38f9d7', 110, 0.22, 2.6, 0);
          } else {
            bm.x = nxB;
            bm.y = nyB;
          }
          bm.spin -= edt * 22;
          bm.isCyan = u > 0.84;
          bm.trail.unshift({ x: bm.x, y: bm.y });
          if (bm.trail.length > 12) bm.trail.pop();
          if (bm.t >= 1) {
            bm.state = 'APEX';
            bm.isCyan = true;
            if (!bm.apexNotified) {
              bm.apexNotified = true;
              this.audio?.glaiveApex();
              this.addShockwave(bm.x, bm.y, 44, '#38f9d7', 260);
            }
          }
        } else if (bm.state === 'APEX') {
          bm.isCyan = true;
          bm.spin -= edt * 11;
          bm.apexTimer -= edt;
          bm.trail.unshift({ x: bm.x, y: bm.y });
          if (bm.trail.length > 8) bm.trail.pop();
          if (bm.apexTimer <= 0) {
            bm.state = 'RETURN';
            bm.t = 0;
            bm.startX = bm.x;
            bm.startY = bm.y;
          }
        } else if (bm.state === 'RETURN') {
          bm.t += edt / bm.retDur;
          const u = clamp(bm.t, 0, 1);
          const ease = Math.pow(u, 1.25);
          const inv = 1 - ease;
          const rcX = (bm.startX + e.x) * 0.5;
          const rcY = (bm.startY + e.y) * 0.5 + bm.retCtrlOffset;
          bm.x = inv * inv * bm.startX + 2 * inv * ease * rcX + ease * ease * e.x;
          bm.y = inv * inv * bm.startY + 2 * inv * ease * rcY + ease * ease * e.y;
          bm.spin -= edt * 20;
          bm.isCyan = u < 0.45;
          bm.trail.unshift({ x: bm.x, y: bm.y });
          if (bm.trail.length > 12) bm.trail.pop();
          if (u >= 0.96 || Math.hypot(bm.x - e.x, bm.y - e.y) < 22) {
            this.audio?.glaiveCatch();
            e.glaiveCradleVel -= 140;
            e.glaiveBoomerangs.splice(i, 1);
            continue;
          }
        } else if (bm.state === 'FROZEN') {
          bm.isCyan = true;
          bm.freezeTimer -= edt;
          if (bm.freezeTimer <= 0) {
            bm.state = 'RETURN';
            bm.t = 0;
            bm.startX = bm.x;
            bm.startY = bm.y;
          }
        } else if (bm.state === 'DEFLECTED') {
          bm.isCyan = true;
          // Mild homing onto R-29 so deflected blade always feels super crisp!
          const hdx = e.x - bm.x;
          const hdy = e.y - bm.y;
          const hlen = Math.hypot(hdx, hdy) || 1;
          const spd = Math.hypot(bm.vx, bm.vy) || 1180;
          bm.vx = (hdx / hlen) * spd;
          bm.vy = (hdy / hlen) * spd;
          bm.x += bm.vx * edt;
          bm.y += bm.vy * edt;
          bm.spin -= edt * 32;
          bm.life -= edt;
          bm.trail.unshift({ x: bm.x, y: bm.y });
          if (bm.trail.length > 14) bm.trail.pop();

          if (Math.hypot(bm.x - e.x, bm.y - e.y) < 30 && e.invulnTimer <= 0) {
            // RETOUR CRITIQUE! R-29 sliced by its own boomerang!
            e.hp -= 1;
            e.hitFlash = 0.24;
            e.glaiveCritFlash = 1.0;
            e.invulnTimer = 0.35;
            e.state = 'stun';
            e.timer = 0.62;
            e.glaiveCradleVel += 340;
            e.glaiveLeanVel += 4.6;
            e.glaiveBoomerangs.splice(i, 1);
            e.glaiveDarts = [];

            this.hitstop = 0.075;
            this.trauma = Math.min(1, this.trauma + 0.65);
            this.audio?.glaiveCrit();
            this.addShockwave(e.x, e.y, 145, '#38f9d7', 480);
            this.spawnParticles(e.x, e.y, 28, '#38f9d7', 270, 0.5, 4.0, 0);
            this.spawnParticles(e.x, e.y, 14, '#ff3cac', 210, 0.38, 3.2, 0);

            if (e.hp <= 0) {
              e.alive = false;
              e.koTimer = 0.45;
              this.score += 750;
              this.audio?.destroy();
              this.addShockwave(e.x, e.y, 220, '#38f9d7', 540);
              this.showToast('Unit R-29 GLAIVE neutralized! (+750)');
            } else {
              tryFlipGlaiveSurface();
              this.showToast(`RETOUR CRITIQUE ! R-29 tranché (${e.hp}/${e.maxHp} HP)`);
            }
            continue;
          }
          if (bm.life <= 0) {
            e.glaiveBoomerangs.splice(i, 1);
            continue;
          }
        }

        // Player interaction with flying Boomerang
        if (bm.state !== 'DEFLECTED' && e.alive) {
          const distB = Math.hypot(p.x - bm.x, p.y - bm.y);
          if (distB < 28 * bm.scale) {
            const deflectable = bm.isCyan || bm.state === 'APEX' || bm.state === 'FROZEN';
            if (p.dashTimer > 0 && deflectable) {
              const bdx = e.x - bm.x;
              const bdy = e.y - bm.y;
              const blen = Math.hypot(bdx, bdy) || 1;
              bm.state = 'DEFLECTED';
              bm.isCyan = true;
              bm.vx = (bdx / blen) * 1180;
              bm.vy = (bdy / blen) * 1180;
              bm.life = 1.05;
              bm.trail = [{ x: bm.x, y: bm.y }];
              p.dashCd = 0;
              p.invuln = Math.max(p.invuln, 0.46);
              this.hitstop = 0.055;
              this.trauma = Math.min(1, this.trauma + 0.38);
              this.audio?.glaiveDeflect();
              this.addShockwave(bm.x, bm.y, 64, '#38f9d7', 400);
              this.spawnParticles(bm.x, bm.y, 18, '#38f9d7', 240, 0.38, 3.4, 0);
              this.showToast('RETOUR CYAN !');
            } else if (bm.state !== 'FROZEN' && p.dashTimer <= 0 && this.hasLineOfSight(bm.x, bm.y, p.x, p.y)) {
              this.damagePlayer(false);
            }
          }
        }
      }

      // Player body collision with R-29 GLAIVE (armored chassis -> BLINDÉ!)
      if (e.alive && Math.hypot(p.x - e.x, p.y - e.y) < e.radius + 15) {
        if (p.dashTimer > 0) {
          const away = p.x >= e.x ? 1 : -1;
          p.dashTimer = 0;
          p.vx = away * 310;
          p.vy = -170 * p.gravDir;
          p.invuln = Math.max(p.invuln, 0.42);
          e.glaiveCradleVel -= 180;
          e.glaiveLeanVel += away * 3.2;
          this.hitstop = 0.045;
          this.audio?.armoredParry();
          this.spawnParticles(e.x, e.y, 14, '#95addb', 200, 0.32, 3.2, 30);
          this.showToast('BLINDÉ — Renvoyez son Boomerang CYAN (Dash [Shift] ou Magnet [X/V]) !');
        } else if (this.hasLineOfSight(e.x, e.y, p.x, p.y)) {
          this.damagePlayer(false);
        }
      }
      continue;
    } else if (e.kind === 'dredge') {
      // UNIT D-30 · DREDGE (Sub-Surface Hydrodynamic Shark + Ballistic Breaches + Depth Mines)
      const alerted = e.alertedTimer > 0;
      const trackX = alerted ? e.alertTargetX : p.x;
      const trackY = alerted ? e.alertTargetY : p.y;
      const dxP = trackX - e.x;
      const dyP = trackY - e.y;
      const distP = Math.hypot(dxP, dyP);
      const phase = Math.max(0, 4 - e.hp);

      const dredgeLos = this.hasLineOfSight(e.x, e.dredgeSurfaceY - e.surface * 18, p.x, p.y);
      e.dredgeCritFlash = Math.max(0, e.dredgeCritFlash - edt * 1.8);

      const spawnDredgeSplash = (cx: number, surfY: number, surfDir: 1 | -1) => {
        const spd = 310 + phase * 36;
        e.dredgeSplashWaves.push(
          { x: cx - 16, y: surfY - surfDir * 8, vx: -spd, gDir: surfDir, life: 1.05, maxLife: 1.05, pts: [] },
          { x: cx + 16, y: surfY - surfDir * 8, vx: spd, gDir: surfDir, life: 1.05, maxLife: 1.05, pts: [] }
        );
      };

      const scoreDredgeCrit = (viaSlam: boolean) => {
        e.hp -= 1;
        e.hitFlash = 0.24;
        e.dredgeCritFlash = 1.0;
        e.invulnTimer = 0.42;
        e.state = 'stun_recover';
        e.timer = 0.72;
        e.vx = 0;
        e.vy = 0;
        e.dredgeFinVel += 380;
        e.dredgeTailVel += 260;
        e.dredgeSplashWaves = [];
        e.dredgeCrossBlasts = [];

        this.hitstop = 0.08;
        this.trauma = Math.min(1, this.trauma + 0.68);
        this.audio?.dredgeCrit();
        this.addShockwave(e.x, e.y, 155, '#38f9d7', 480);
        this.spawnParticles(e.x, e.y, 30, '#38f9d7', 270, 0.5, 4.0, 0);
        this.spawnParticles(e.x, e.y, 14, '#ff3cac', 220, 0.38, 3.2, 0);

        if (e.hp <= 0) {
          e.alive = false;
          e.koTimer = 0.45;
          this.score += 800;
          this.audio?.destroy();
          this.addShockwave(e.x, e.y, 230, '#38f9d7', 540);
          this.showToast('Unit D-30 DREDGE neutralized! (+800)');
        } else {
          this.showToast(
            viaSlam
              ? `ÉCRASEMENT CRITIQUE ! D-30 fracassé (${e.hp}/${e.maxHp} HP)`
              : `INTERCEPTION CRITIQUE ! Quille D-30 tranchée (${e.hp}/${e.maxHp} HP)`
          );
        }
      };

      const tgtTail = e.state === 'frozen_air' ? 0 : Math.sin(this.worldTime * (e.state === 'breach' ? 14 : 7.5)) * 5.2;
      const tgtFin = e.state === 'frozen_air' ? 4.8 : e.state === 'stun_recover' ? 6.5 : 0;
      e.dredgeTailVel += ((tgtTail - e.dredgeTailWag) * 180 - e.dredgeTailVel * 10) * edt;
      e.dredgeTailWag = clamp(e.dredgeTailWag + e.dredgeTailVel * edt, -10, 10);
      e.dredgeFinVel += ((tgtFin - e.dredgeFinFlare) * 210 - e.dredgeFinVel * 12) * edt;
      e.dredgeFinFlare = clamp(e.dredgeFinFlare + e.dredgeFinVel * edt, -4, 12);

      if (e.state === 'swim') {
        const swimSpd = 195 + phase * 26;
        if (Math.abs(e.vx) < 40) e.vx = e.facing * swimSpd;
        else e.vx = Math.sign(e.vx) * swimSpd;
        e.x += e.vx * edt;
        if (e.x <= e.homeMinX) {
          e.x = e.homeMinX;
          e.vx = Math.abs(swimSpd);
        } else if (e.x >= e.homeMaxX) {
          e.x = e.homeMaxX;
          e.vx = -Math.abs(swimSpd);
        }
        e.facing = e.vx >= 0 ? 1 : -1;
        e.y = e.dredgeSurfaceY + e.surface * 8;
        e.dredgeAngle = e.vx >= 0 ? 0 : Math.PI;
        e.dredgeFlipY = e.surface > 0 ? (e.vx >= 0 ? 1 : -1) : e.vx >= 0 ? -1 : 1;

        e.dredgeTrail.unshift({ x: e.x, y: e.dredgeSurfaceY - e.surface * 3 });
        if (e.dredgeTrail.length > 10) e.dredgeTrail.pop();

        // Drop Depth Mines periodically while patrolling near player (with LOS or alerted)
        if ((distP < 540 && dredgeLos) || alerted) {
          e.dredgeMineTimer -= edt;
          if (e.dredgeMineTimer <= 0 && e.dredgeMines.length < 2) {
            e.dredgeMineTimer = Math.max(1.7, 2.5 - phase * 0.2);
            const mStartY = e.dredgeSurfaceY - e.surface * 22;
            const targetX = clamp((e.x + trackX) * 0.5, e.homeMinX + 24, e.homeMaxX - 24);
            const targetY =
              e.dredgeOppSurfaceY !== null
                ? (e.dredgeSurfaceY + e.dredgeOppSurfaceY) * 0.5 + (Math.random() - 0.5) * 44
                : e.dredgeSurfaceY - e.surface * 105;
            e.dredgeMines.push({
              x: e.x,
              y: mStartY,
              vx: (targetX - e.x) * 1.35,
              vy: (targetY - mStartY) * 1.35,
              rot: 0,
              state: 'HOSTILE',
              timer: 3.1,
              maxTimer: 3.1,
              freezeTimer: 0,
              freezeMax: 2.9,
              life: 3.1,
              trail: [],
            });
          }
        }

        e.timer -= edt;
        if (e.timer <= 0 && ((distP < 500 && dredgeLos) || alerted)) {
          e.state = 'telegraph';
          e.dredgeTelegraphMax = Math.max(0.42, 0.56 - phase * 0.04);
          e.timer = e.dredgeTelegraphMax;
          e.dredgeTelegraphX = clamp(trackX, e.homeMinX + 24, e.homeMaxX - 24);
          e.dredgeBreachChainLeft = phase === 0 ? 1 : phase <= 2 ? 2 : 3;
          this.audio?.dredgeSonar();
        }
      } else if (e.state === 'telegraph') {
        e.x += clamp((e.dredgeTelegraphX - e.x) * 6.5, -240, 240) * edt;
        e.y = e.dredgeSurfaceY + e.surface * 9;
        e.timer -= edt;
        if (e.timer <= 0) {
          e.state = 'breach';
          const breachSpd = 540 + phase * 48;
          const leadX = clamp(trackX - e.x, -180, 180);
          e.vx = leadX * 1.35;
          e.vy = -e.surface * breachSpd;
          e.dredgeFinVel += 180;
          e.dredgeTrail = [{ x: e.x, y: e.y }];
          spawnDredgeSplash(e.x, e.dredgeSurfaceY, e.surface);
          this.spawnParticles(e.x, e.dredgeSurfaceY, 16, '#ff3cac', 200, 0.34, 3.2, 160);
          this.audio?.dredgeBreach(phase >= 2);
        }
      } else if (e.state === 'breach') {
        // Mild ballistic gravity pulling back toward host surface if no ceiling above
        const gravPull = e.dredgeOppSurfaceY === null ? 720 * e.surface : 210 * e.surface;
        e.vy += gravPull * edt;
        e.x += e.vx * edt;
        e.y += e.vy * edt;
        const colB = Math.floor(e.x / TILE_SIZE);
        const rowB = Math.floor(e.y / TILE_SIZE);
        if (this.isTileSolid(colB, rowB, false)) {
          // Re-check whether we plunged into a ceiling/floor surface
          e.vx *= -0.5;
        }
        e.dredgeAngle = Math.atan2(e.vy, e.vx || 1);
        e.dredgeFlipY = Math.cos(e.dredgeAngle) < 0 ? -1 : 1;
        e.dredgeTrail.unshift({ x: e.x, y: e.y });
        if (e.dredgeTrail.length > 13) e.dredgeTrail.pop();

        // Detect plunge into opposite solid surface OR dive back into origin surface
        const reachedOpp =
          e.dredgeOppSurfaceY !== null &&
          ((e.surface > 0 && e.vy < 0 && e.y <= e.dredgeOppSurfaceY + 10) ||
            (e.surface < 0 && e.vy > 0 && e.y >= e.dredgeOppSurfaceY - 10));
        const returnedHome =
          (e.surface > 0 && e.vy > 0 && e.y >= e.dredgeSurfaceY - 6) ||
          (e.surface < 0 && e.vy < 0 && e.y <= e.dredgeSurfaceY + 6);

        if (reachedOpp || returnedHome) {
          if (reachedOpp && e.dredgeOppSurfaceY !== null) {
            const oldSurfY = e.dredgeSurfaceY;
            e.dredgeSurfaceY = e.dredgeOppSurfaceY;
            e.dredgeOppSurfaceY = oldSurfY;
            e.surface = (e.surface * -1) as 1 | -1;
          }
          e.y = e.dredgeSurfaceY + e.surface * 8;
          e.floorY = e.dredgeSurfaceY;
          e.x = clamp(e.x, e.homeMinX, e.homeMaxX);
          e.vy = 0;
          spawnDredgeSplash(e.x, e.dredgeSurfaceY, e.surface);
          this.audio?.dredgeDive();
          e.dredgeBreachChainLeft -= 1;
          if (e.dredgeBreachChainLeft > 0) {
            e.state = 'telegraph';
            e.dredgeTelegraphMax = Math.max(0.36, 0.48 - phase * 0.03);
            e.timer = e.dredgeTelegraphMax;
            e.dredgeTelegraphX = clamp(trackX, e.homeMinX + 24, e.homeMaxX - 24);
            this.audio?.dredgeSonar();
          } else {
            e.state = 'swim';
            e.returnGraceTimer = 0.45;
            e.timer = Math.max(0.9, 1.45 - phase * 0.14);
            e.vx = (dxP >= 0 ? 1 : -1) * (195 + phase * 26);
          }
        }
      } else if (e.state === 'frozen_air') {
        e.vx = 0;
        e.vy = 0;
        e.dredgeFreezeTimer -= edt;
        if (e.dredgeFreezeTimer <= 0) {
          // Thaw and dive back into host surface
          e.state = 'breach';
          e.dredgeBreachChainLeft = 1;
          e.vy = e.surface * 420;
          e.vx = (dxP >= 0 ? 1 : -1) * 90;
        }
      } else if (e.state === 'magnet_slam') {
        e.y += e.vy * edt;
        e.dredgeTrail.unshift({ x: e.x, y: e.y });
        if (e.dredgeTrail.length > 14) e.dredgeTrail.pop();
        const hitOwn =
          (e.dredgeSlamDirY > 0 && e.surface === 1 && e.y >= e.dredgeSurfaceY - 12) ||
          (e.dredgeSlamDirY < 0 && e.surface === -1 && e.y <= e.dredgeSurfaceY + 12);
        const hitOpp =
          e.dredgeOppSurfaceY !== null &&
          ((e.dredgeSlamDirY < 0 && e.surface === 1 && e.y <= e.dredgeOppSurfaceY + 12) ||
            (e.dredgeSlamDirY > 0 && e.surface === -1 && e.y >= e.dredgeOppSurfaceY - 12));
        const colS = Math.floor(e.x / TILE_SIZE);
        const rowS = Math.floor((e.y + e.dredgeSlamDirY * 16) / TILE_SIZE);
        if (hitOwn || hitOpp || this.isTileSolid(colS, rowS, false)) {
          if (hitOpp && e.dredgeOppSurfaceY !== null && !hitOwn) {
            const oldY = e.dredgeSurfaceY;
            e.dredgeSurfaceY = e.dredgeOppSurfaceY;
            e.dredgeOppSurfaceY = oldY;
            e.surface = (e.surface * -1) as 1 | -1;
          }
          e.y = e.dredgeSurfaceY - e.surface * 10;
          scoreDredgeCrit(true);
        }
      } else if (e.state === 'stun_recover') {
        e.timer -= edt;
        const [, ry] = this.moveTowards2D(e.x, e.y, e.x, e.dredgeSurfaceY + e.surface * 8, 4.8, 175, edt);
        e.y = ry;
        if (e.timer <= 0) {
          e.state = 'swim';
          e.returnGraceTimer = 0.45;
          e.timer = Math.max(0.85, 1.3 - phase * 0.12);
          e.vx = (dxP >= 0 ? 1 : -1) * (195 + phase * 26);
        }
      }

      // Update Cross Blasts
      for (let i = e.dredgeCrossBlasts.length - 1; i >= 0; i--) {
        const cb = e.dredgeCrossBlasts[i];
        cb.life -= edt;
        if (
          !cb.isCyan &&
          cb.life > cb.maxLife * 0.45 &&
          p.dashTimer <= 0 &&
          this.hasLineOfSight(cb.x, cb.y, p.x, p.y) &&
          ((Math.abs(p.x - cb.x) < 74 && Math.abs(p.y - cb.y) < 18) ||
            (Math.abs(p.y - cb.y) < 74 && Math.abs(p.x - cb.x) < 18))
        ) {
          this.damagePlayer(false);
        }
        if (cb.life <= 0) e.dredgeCrossBlasts.splice(i, 1);
      }

      // Update Surface Splash Waves
      for (let i = e.dredgeSplashWaves.length - 1; i >= 0; i--) {
        const sw = e.dredgeSplashWaves[i];
        sw.x += sw.vx * edt;
        sw.life -= edt;
        sw.pts.unshift({ x: sw.x, y: sw.y });
        if (sw.pts.length > 8) sw.pts.pop();
        const sc = Math.floor(sw.x / TILE_SIZE);
        const sr = Math.floor(sw.y / TILE_SIZE);
        if (Math.hypot(p.x - sw.x, p.y - sw.y) < 20 && p.dashTimer <= 0) {
          this.damagePlayer(false);
          e.dredgeSplashWaves.splice(i, 1);
          continue;
        }
        const dynSplashHit = this.checkDynamicOrThinPointHit(sw.x, sw.y, 4);
        if (sw.life <= 0 || this.isTileSolid(sc, sr, false) || dynSplashHit.hit) {
          if (dynSplashHit.hit) this.emitBlockSparks(sw.x, sw.y, dynSplashHit.color);
          e.dredgeSplashWaves.splice(i, 1);
        }
      }

      // Update Depth Mines
      for (let i = e.dredgeMines.length - 1; i >= 0; i--) {
        const m = e.dredgeMines[i];
        m.rot += edt * (m.state === 'FROZEN' ? 0.5 : 2.6);
        if (m.state === 'HOSTILE') {
          m.x += m.vx * edt;
          m.y += m.vy * edt;
          m.vx *= Math.exp(-edt * 2.2);
          m.vy *= Math.exp(-edt * 2.2);
          m.timer -= edt;
          if (m.timer <= 0 || Math.hypot(p.x - m.x, p.y - m.y) < 24) {
            e.dredgeCrossBlasts.push({ x: m.x, y: m.y, life: 0.34, maxLife: 0.34, isCyan: false });
            this.audio?.dredgeMineBlast(false);
            this.spawnParticles(m.x, m.y, 16, '#ff3cac', 220, 0.38, 3.4, 0);
            e.dredgeMines.splice(i, 1);
          }
        } else if (m.state === 'FROZEN') {
          m.freezeTimer -= edt;
          if (m.freezeTimer <= 0) {
            m.state = 'HOSTILE';
            m.timer = 1.6;
          }
        } else if (m.state === 'MAGNETIZED') {
          // Homing cyan torpedo straight into D-30 Dredge!
          const hdx = e.x - m.x;
          const hdy = e.y - m.y;
          const hlen = Math.hypot(hdx, hdy) || 1;
          m.vx = (hdx / hlen) * 1140;
          m.vy = (hdy / hlen) * 1140;
          m.x += m.vx * edt;
          m.y += m.vy * edt;
          m.life -= edt;
          m.trail.unshift({ x: m.x, y: m.y });
          if (m.trail.length > 10) m.trail.pop();

          if (Math.hypot(m.x - e.x, m.y - e.y) < 34) {
            e.dredgeCrossBlasts.push({ x: m.x, y: m.y, life: 0.38, maxLife: 0.38, isCyan: true });
            this.audio?.dredgeMineBlast(true);
            this.spawnParticles(e.x, e.y, 24, '#38f9d7', 240, 0.44, 3.8, 0);
            e.dredgeMines.splice(i, 1);
            if (e.state === 'swim' || e.state === 'telegraph') {
              // Blast submerged D-30 straight out into mid-air frozen stasis!
              e.state = 'frozen_air';
              e.y = e.dredgeSurfaceY - e.surface * 96;
              e.vx = 0;
              e.vy = 0;
              e.dredgeAngle = -0.3 * e.surface;
              e.dredgeFreezeTimer = 2.6;
              e.dredgeFreezeMax = 2.6;
              e.dredgeFinVel += 280;
              this.trauma = Math.min(1, this.trauma + 0.45);
              this.addShockwave(e.x, e.y, 110, '#38f9d7', 420);
              this.showToast('EXPULSÉ EN VOL ! Utilisez Magnet [X/V] ou Dash [Shift] sur D-30 !');
            } else if (e.invulnTimer <= 0) {
              scoreDredgeCrit(false);
            }
            continue;
          }
          if (m.life <= 0) e.dredgeMines.splice(i, 1);
        }
      }

      // Player collision with D-30 DREDGE body / fin
      if (e.alive && Math.hypot(p.x - e.x, p.y - e.y) < 30) {
        const exposedBelly = e.state === 'breach' || e.state === 'frozen_air';
        if (p.dashTimer > 0 && exposedBelly && e.invulnTimer <= 0) {
          p.dashCd = 0;
          p.invuln = Math.max(p.invuln, 0.55);
          p.vx = -p.dashDirX * 220;
          p.vy = -160 * p.gravDir;
          p.dashTimer = 0;
          scoreDredgeCrit(false);
        } else if (p.dashTimer > 0) {
          const away = p.x >= e.x ? 1 : -1;
          p.dashTimer = 0;
          p.vx = away * 310;
          p.vy = -175 * p.gravDir;
          p.invuln = Math.max(p.invuln, 0.42);
          e.dredgeFinVel -= 180;
          this.hitstop = 0.045;
          this.audio?.armoredParry();
          this.spawnParticles(e.x, e.dredgeSurfaceY - e.surface * 10, 14, '#95addb', 200, 0.32, 3.2, 30);
          this.showToast('BLINDÉ — Attendez la Percée (ventre cyan) ou Freeze [E] !');
        } else if (e.state !== 'frozen_air' && e.state !== 'stun_recover' && this.hasLineOfSight(e.x, e.y, p.x, p.y)) {
          this.damagePlayer(false);
        }
      }
      continue;
    }

    // Apply belt carry to any grounded hostile enemy standing on a Conveyor
    this.applyConveyorToEnemy(e, edt);

    // Player collision with enemy (including multi-segment hit check for W-15 Coil)
    let hitEnemy = Math.hypot(p.x - e.x, p.y - e.y) < e.radius + 17;
    let coilHitSegIdx = 0;
    if (e.kind === 'coil' && e.coilSegs.length === 5) {
      hitEnemy = false;
      let bestDist = Infinity;
      for (let i = 0; i < e.coilSegs.length; i++) {
        const segR = i === 0 ? 18 : i === 4 ? 14 : 15;
        const d = Math.hypot(p.x - e.coilSegs[i].x, p.y - e.coilSegs[i].y);
        if (d < segR + 16 && d < bestDist) {
          bestDist = d;
          hitEnemy = true;
          coilHitSegIdx = i;
        }
      }
    }

    if (hitEnemy) {
      if (p.dashTimer > 0) {
        // 1. Armored Deflection Checks
        const deflectDash = (fxX: number, fxColor: string, toastMsg: string) => {
          const away = p.x >= e.x ? 1 : -1;
          p.dashTimer = 0;
          p.vx = away * 320;
          p.vy = -210;
          p.invuln = Math.max(p.invuln, 0.42);
          e.blockFlash = 0.34;
          e.blockRipple = 1.0;
          this.hitstop = 0.045;
          this.trauma = Math.min(1, this.trauma + 0.35);
          this.audio?.armoredParry();
          this.addShockwave(fxX, e.y, 82, fxColor, 380);
          this.spawnParticles(fxX, e.y, 16, fxColor, 220, 0.35, 3.4, 40);
          this.showToast(toastMsg);
        };

        if (e.kind === 'shield') {
          const frontHit = (p.x - e.x) * e.facing > -6 && e.aegisPower > 0.35;
          if (frontHit) {
            deflectDash(e.x + e.facing * 20, '#e879f9', 'Blocked by SH-05 Aegis! Flank from behind to shatter');
            continue;
          }
        } else if (e.kind === 'magnet' && e.state !== 'repulse') {
          deflectDash(e.x, '#f472b6', 'BLINDÉ — Dash M-11 Magnet when its cyan dipole opens!');
          continue;
        } else if (e.kind === 'manta' && e.state !== 'breach' && e.state !== 'cooling') {
          deflectDash(e.x, '#e879f9', 'BLINDÉ — Strike H-12 Manta mid-breach or during cyan cooling!');
          continue;
        } else if (e.kind === 'cutter' && e.state !== 'overheat') {
          deflectDash(e.x, '#ff2e97', 'BLINDÉ — Dash C-13 Cutter when its blades splay open (cyan overheat)!');
          continue;
        } else if (e.kind === 'lens' && e.state !== 'overheat') {
          deflectDash(e.x, '#67f2e8', 'BLINDÉ — Strike L-14 Lens when its cyan prism core opens!');
          continue;
        } else if (e.kind === 'coil' && e.state !== 'anchored' && coilHitSegIdx < 3) {
          deflectDash(e.x, '#c06cff', 'BLINDÉ — Hit W-15 Coil cyan tail or strike while anchored!');
          continue;
        } else if (e.kind === 'boss' && e.state !== 'overheat') {
          deflectDash(e.x, '#ff2a78', 'BLINDÉ — Strike Sentinel Prime Ω-01 when its cyan Core opens!');
          continue;
        }

        // 2. Multi-HP Damage Handling (Turret T-03 2-HP, Shooter R-08 2-HP w/ Cooling CRIT, & Boss Ω-01 6-HP)
        if (e.invulnTimer > 0) continue;
        const isShooterCoolCrit = e.kind === 'shooter' && e.shooterCoolingTimer > 0.05;
        e.hp -= isShooterCoolCrit ? 2 : 1;
        if (e.hp > 0) {
          e.hitFlash = e.kind === 'shooter' ? 1.0 : 0.18;
          e.invulnTimer = e.kind === 'boss' ? 0.55 : 0.32;
          e.recoil = 1;
          p.dashTimer = 0;
          const away = p.x >= e.x ? 1 : -1;
          p.vx = e.kind === 'boss' ? away * 290 : -(p.dashDirX || p.facing) * 190;
          p.vy = -200;
          p.invuln = Math.max(p.invuln, e.kind === 'boss' ? 0.65 : 0.45);
          this.hitstop = e.kind === 'boss' ? 0.09 : e.kind === 'shooter' ? 0.045 : 0.06;
          this.trauma = Math.min(1, this.trauma + (e.kind === 'boss' ? 0.68 : 0.45));
          if (e.kind === 'boss') {
            const enteringOverdrive = !e.overdrive && e.hp <= 3;
            e.overdrive = e.hp <= 3;
            e.timer = Math.min(e.timer, 0.22); // Wrap overheat window cleanly after critical strike
            e.bossComboLeft = e.overdrive ? 3 : 2;
            // Reposition Boss anchor to the opposite side of the arena + emit radial knockback wave to break camping!
            const shiftSide = p.x >= e.baseX ? -1 : 1;
            e.bossAnchorX = clamp(
              e.baseX + shiftSide * 145,
              TILE_SIZE * 2.5,
              this.level.cols * TILE_SIZE - TILE_SIZE * 2.5
            );
            this.enemyWaves.push({
              x: e.x,
              y: e.y,
              r: 28,
              maxR: 220,
              color: enteringOverdrive ? '#ff2a78' : '#38f9d7',
              speed: 440,
              alpha: 0.9,
              pushForce: 340,
              lethal: false,
            });
            this.audio?.bossHit();
            this.addShockwave(e.x, e.y, 170, enteringOverdrive ? '#ff2a78' : '#38f9d7', 480);
            this.spawnParticles(e.x, e.y, 28, '#38f9d7', 260, 0.5, 4.2, 60);
            this.spawnParticles(e.x, e.y, 16, '#ff2a78', 220, 0.45, 3.6, 80);
            this.showToast(
              enteringOverdrive
                ? 'SENTINEL PRIME Ω-01 — PHASE 2 OVERDRIVE ENGAGED! (3/6 HP)'
                : `SENTINEL PRIME Core Strike! (${e.hp}/${e.maxHp} HP)`
            );
          } else if (e.kind === 'shooter') {
            const pushDir = p.dashDirX !== 0 ? Math.sign(p.dashDirX) : -e.facing;
            e.state = 'hit';
            e.timer = 0.52;
            e.shooterCoolingTimer = 0;
            e.shooterChromaticTimer = 0.16;
            e.shooterKnockVx = pushDir * 155;
            e.shooterBodyPitchVel -= 4.8 * e.facing * pushDir;
            e.shooterHoverVel -= 34;
            e.shooterShellSplitVel += 88;
            e.shooterRailSpreadVel += 26;
            for (let ri = 0; ri < 3; ri++) {
              e.shooterRailRecoilVel[ri] += 75 + ri * 16;
            }
            this.audio?.shooterHit(false);
            this.addShockwave(e.x, e.y, 92, '#e879f9', 380);
            this.spawnParticles(e.x, e.y, 12, '#38f6d2', 180, 0.36, 3.0, 180);
            this.spawnParticles(e.x, e.y, 12, '#f054ff', 195, 0.38, 3.2, 180);
            this.showToast('R-08 Shooter damaged (1/2 HP) — Dash during cyan cool for CRIT!');
          } else {
            this.audio?.hurt();
            this.addShockwave(e.x, e.y, 88, '#ff2266', 380);
            this.spawnParticles(e.x, e.y, 18, '#ff2266', 230, 0.42, 3.6, 120);
            this.showToast('T-03 Turret damaged (1 HP left) — Dash again to destroy!');
          }
          continue;
        }

        // 3. Enemy / Boss Neutralized!
        e.alive = false;
        e.koTimer = e.kind === 'boss' ? 0.85 : 0.36;
        e.hitFlash = 0.16;
        if (e.kind === 'shooter') {
          e.shooterChromaticTimer = 0.16;
          e.shooterShellSplitVel += 95;
          e.shooterRailSpreadVel += 28;
          e.shooterLaserStart = null;
          e.shooterLaserEnd = null;
          if (isShooterCoolCrit) {
            p.dashCd = 0;
          }
        }
        e.vx = p.dashDirX * (e.kind === 'boss' ? 120 : 280);
        e.vy = e.kind === 'boss' ? -90 : -190;
        const isGuardBreak = e.kind === 'shield';
        const isBlinkerCrit = e.kind === 'blinker' && e.vulnTimer > 0;
        const isAlarmCrit = e.kind === 'alarm' && e.state === 'alarm';
        const isCoilTailCrit = e.kind === 'coil' && e.state !== 'anchored' && coilHitSegIdx >= 3;
        const isBossKO = e.kind === 'boss';
        this.hitstop = isBossKO
          ? 0.14
          : e.kind === 'parasite' || isGuardBreak || isCoilTailCrit || isShooterCoolCrit
          ? 0.085
          : 0.055;
        this.trauma = Math.min(1, this.trauma + (isBossKO ? 1.0 : isGuardBreak || isShooterCoolCrit ? 0.78 : 0.62));
        const pts = isBossKO
          ? 2000
          : e.kind === 'parasite' || isAlarmCrit || isCoilTailCrit
          ? 500
          : isBlinkerCrit ||
            isShooterCoolCrit ||
            e.kind === 'magnet' ||
            e.kind === 'manta' ||
            e.kind === 'cutter' ||
            e.kind === 'lens' ||
            e.kind === 'coil'
          ? 450
          : isGuardBreak
          ? 400
          : e.kind === 'turret' || e.kind === 'alarm' || e.kind === 'shooter'
          ? 350
          : e.kind === 'blinker'
          ? 300
          : e.kind === 'jumper' || e.kind === 'drone'
          ? 250
          : 200;
        this.score += pts;
        if (e.kind === 'shooter') {
          this.audio?.shooterHit(isShooterCoolCrit);
        }
        this.audio?.destroy();
        if (e.kind === 'parasite' || isBossKO) this.audio?.powerUp();

        // Defeating Sentinel Prime Ω-01 automatically unlocks/energizes all Exit Switches in the arena!
        if (isBossKO) {
          for (let r = 0; r < this.level.rows; r++) {
            for (let c = 0; c < this.level.cols; c++) {
              if (this.wires[r][c] === WireType.SWITCH) {
                this.activeSwitches.add(r * this.level.cols + c);
              }
            }
          }
          this.recomputeWiring();
          this.enemyWaves = [];
          this.projectiles = [];
          this.chromaticFlash = 0.9;
          this.addShockwave(e.x, e.y, 340, '#38f9d7', 620);
          this.addShockwave(e.x, e.y, 260, '#ff2a78', 480);
          this.spawnEnemyExplosion(e.x, e.y, '#38f9d7', '#ff2a78', true);
          this.addFloatingText(e.x, e.y - 44, '+2000!', '#38f9d7', 1.45);
          this.showToast('SENTINEL PRIME Ω-01 DEFEATED! Exit Gate Energized! (+2000)');
        } else {
          this.chromaticFlash = Math.max(this.chromaticFlash, 0.25);
          this.addShockwave(
            e.x,
            e.y,
            e.kind === 'parasite' ? 240 : isGuardBreak || isShooterCoolCrit ? 165 : 120,
            isGuardBreak ||
              isBlinkerCrit ||
              isShooterCoolCrit ||
              isAlarmCrit ||
              e.kind === 'magnet' ||
              e.kind === 'manta' ||
              e.kind === 'cutter' ||
              e.kind === 'lens' ||
              e.kind === 'coil'
              ? '#4ef2d2'
              : '#e879f9',
            480
          );
          this.spawnEnemyExplosion(e.x, e.y, '#e879f9', '#4ef2d2', false);
          this.addFloatingText(e.x, e.y - 26, `+${pts}`, '#4ef2d2', 1.15);
          this.showToast(
            e.kind === 'parasite'
              ? 'P-06 Wire Parasite cleared — BFS power restored! (+500)'
              : isGuardBreak
              ? 'SH-05 Aegis shattered — Rear Core KO! (+400)'
              : isBlinkerCrit
              ? 'B-07 Phase Window Critical KO! (+450)'
              : isShooterCoolCrit
              ? 'R-08 Cooling Window CRIT KO! Dash Reset (+450)'
              : e.kind === 'shooter'
              ? 'R-08 Tri-Rail Shooter Neutralized! (+350)'
              : isAlarmCrit
              ? 'A-10 Acoustic Core Silenced! Critical KO (+500)'
              : isCoilTailCrit
              ? 'W-15 Coil Tail Critical KO! (+500)'
              : e.kind === 'cutter'
              ? 'C-13 Cutter Core Shattered! (+450)'
              : e.kind === 'lens'
              ? 'L-14 Lens Prism Shattered! (+450)'
              : e.kind === 'coil'
              ? 'W-15 Coil Harpoon Neutralized! (+450)'
              : e.kind === 'magnet'
              ? 'M-11 Dipole Shattered! (+450)'
              : e.kind === 'manta'
              ? 'H-12 Manta Neutralized! (+450)'
              : `${e.kind.toUpperCase()} neutralized! (+${pts})`
          );
        }
      } else {
        // Do not deal unfair passive setup/retreat damage during Coil coiling, post-attack return grace, NOR through solid walls!
        if ((e.kind === 'coil' && e.state === 'coil') || e.returnGraceTimer > 0) {
          continue;
        }
        const hitSrcX = e.kind === 'coil' && e.coilSegs.length === 5 ? e.coilSegs[coilHitSegIdx].x : e.x;
        const hitSrcY = e.kind === 'coil' && e.coilSegs.length === 5 ? e.coilSegs[coilHitSegIdx].y : e.y;
        if (!this.hasLineOfSight(hitSrcX, hitSrcY, p.x, p.y)) {
          continue;
        }
        const hpBefore = p.hp;
        this.damagePlayer(false);
        if (e.kind === 'shield' && !this.celesteRespawn && this.outcome === 'none') {
          // SH-05 Shield Bash: damages AND forcefully pushes Nova backward & slightly upward!
          const pushDir = Math.abs(p.x - e.x) > 4 ? (p.x >= e.x ? 1 : -1) : e.facing;
          p.vx = pushDir * 440;
          p.vy = -245 * p.gravDir;
          p.grounded = false;
          p.bounceLockTimer = Math.max(p.bounceLockTimer, 0.22);
          if (p.hp < hpBefore || e.recoil <= 0) {
            e.recoil = 0.65;
            e.blockFlash = 0.26;
            e.blockRipple = 1.0;
            this.audio?.armoredParry();
            this.addShockwave(e.x + e.facing * 18, e.y, 76, '#e879f9', 360);
            this.spawnParticles(e.x + e.facing * 18, e.y, 12, '#e879f9', 190, 0.34, 3.2, 40);
          }
        } else if (e.kind === 'magnet' && e.state === 'attract') {
          // Player got sucked into Magnet M-11 -> push away & reset armored
          const away = p.x >= e.x ? 1 : -1;
          p.vx = away * 360;
          p.vy = -220 * p.gravDir;
          p.grounded = false;
          e.state = 'active';
          e.timer = 1.45;
          this.addShockwave(e.x, e.y, 88, '#ff2a85', 380);
        } else if (e.kind === 'coil' && e.state === 'strike') {
          // Coil caught the player mid-strike -> smoothly return to active with return grace!
          e.state = 'active';
          e.timer = 1.05;
          e.returnGraceTimer = 0.65;
          e.vx = 0;
          e.vy = 0;
          e.strikeTarget = null;
          e.anchorPoint = null;
        }
      }
    }
  }
}

export function updateProjectiles(this: GameSimulation, dt: number): void {
  const theme = ZONES[this.level.zone];
  const p = this.player;
  for (let i = this.projectiles.length - 1; i >= 0; i--) {
    const pr = this.projectiles[i];
    pr.life -= dt;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    const col = Math.floor(pr.x / TILE_SIZE);
    const row = Math.floor(pr.y / TILE_SIZE);
    const dynProjHit = this.checkDynamicOrThinPointHit(pr.x, pr.y, pr.radius * 0.5);
    if (pr.life <= 0 || this.isTileSolid(col, row, false) || dynProjHit.hit) {
      if (dynProjHit.hit) {
        this.emitBlockSparks(pr.x, pr.y, dynProjHit.color);
      } else {
        this.spawnParticles(pr.x, pr.y, 6, theme.danger, 110, 0.25, 2.8, 0);
      }
      this.projectiles.splice(i, 1);
      continue;
    }
    // Piloted or Deployed Shield SH-05 intercepts & reflects hostile projectiles BEFORE hitting Nova!
    let shieldBlocked = false;
    for (const s of this.enemies) {
      if (!s.alive || s.kind !== 'shield') continue;
      if (s.id !== this.hackedEnemyId && s.shieldBulwarkTimer <= 0) continue;
      if (Math.hypot(pr.x - (s.x + s.facing * 14), pr.y - s.y) < pr.radius + 34) {
        if (s.shieldBulwarkTimer > 0 || s.shieldParryTimer > 0) {
          this.reflectProjectileFromShield(s, pr.x, pr.y, pr.vx, pr.vy);
        } else {
          s.blockFlash = 0.28;
          s.blockRipple = 1.0;
          this.audio?.armoredParry();
          this.spawnParticles(pr.x, pr.y, 10, '#38f9d7', 160, 0.25, 2.8, 0);
        }
        this.projectiles.splice(i, 1);
        shieldBlocked = true;
        break;
      }
    }
    if (shieldBlocked) continue;
    if (Math.hypot(p.x - pr.x, p.y - pr.y) < pr.radius + 16) {
      this.projectiles.splice(i, 1);
      if (p.dashTimer <= 0) {
        this.damagePlayer(false);
      }
    }
  }

  // Update enemy acoustic / magnetic / floor shockwaves (1:1 synced with renderer at w.x, w.y!)
  for (let i = this.enemyWaves.length - 1; i >= 0; i--) {
    const w = this.enemyWaves[i];
    w.r += w.speed * dt;
    if (w.floorOnly && w.dirX) {
      w.x += w.dirX * w.speed * dt;
      w.alpha = Math.max(0, 1 - w.r / w.maxR);
      // Break cleanly when floor wave impacts a solid wall, thin beam, hover platform, or crate
      const dynWaveHit = this.checkDynamicOrThinPointHit(w.x, w.y - 12, 2);
      if (this.isTileSolid(Math.floor(w.x / TILE_SIZE), Math.floor((w.y - 12) / TILE_SIZE), false) || dynWaveHit.hit) {
        this.spawnParticles(w.x, w.y - 10, 8, dynWaveHit.hit ? (dynWaveHit.color ?? w.color) : w.color, 130, 0.25, 2.8, 120);
        this.enemyWaves.splice(i, 1);
        continue;
      }
      // Tight AABB synced 1:1 with drawn wave crest at (w.x, w.y): crest spans [w.x - 24*dir, w.x + 12*dir], height [w.y - 34, w.y]
      const relAlong = (p.x - w.x) * w.dirX;
      const pBottom = p.y + p.h * 0.5;
      const pTop = p.y - p.h * 0.5;
      if (relAlong > -26 && relAlong < 14 && pBottom > w.y - 30 && pTop < w.y + 4 && this.hasLineOfSight(w.x, w.y - 12, p.x, p.y)) {
        if (p.dashTimer <= 0) {
          if (w.lethal) this.damagePlayer(false);
          p.vx += w.dirX * w.pushForce;
          p.vy = -210 * p.gravDir;
        }
      }
    } else {
      w.alpha = Math.max(0, 1 - w.r / w.maxR);
      const dist = Math.hypot(p.x - w.x, p.y - w.y);
      if (Math.abs(dist - w.r) < 18 && p.dashTimer <= 0 && dist > 1 && this.hasLineOfSight(w.x, w.y, p.x, p.y)) {
        p.vx += ((p.x - w.x) / dist) * w.pushForce * dt * 8;
        p.vy += ((p.y - w.y) / dist) * w.pushForce * dt * 4;
      }
    }
    if (w.r >= w.maxR) {
      this.enemyWaves.splice(i, 1);
    }
  }
}
