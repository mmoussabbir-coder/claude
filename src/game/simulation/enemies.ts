// Enemy creation, AI and projectiles.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { TILE_SIZE, TileType, WireType, ZONES } from '../types';
import { CONVEYOR_BASE_SPEED } from '../conveyors';
import type { GameSimulation, Shockwave, EnemyEntity } from '../simulation';
import { updateEnemyBehavior } from './enemyAI';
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
    const stepX = dir * CONVEYOR_BASE_SPEED * this.conveyorSpeedAt(midCol, footRow) * dt;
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

    if (updateEnemyBehavior.call(this, e, dt, isAlerted)) continue;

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
