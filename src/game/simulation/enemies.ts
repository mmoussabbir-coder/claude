// Enemy creation, AI and projectiles.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { TILE_SIZE, TileType, WireType, ZONES } from '../types';
import { CONVEYOR_BASE_SPEED } from '../conveyors';
import type { GameSimulation, PlayerState, EnemyEntity } from '../simulation';
import { updateEnemyBehavior } from './enemyAI';
import { destroyEnemy, parryDash, restState } from './enemyAI/common';
import { zonesOf } from './enemyAI/zones';
import { clamp } from './helpers';

/** Hurt by something else than a dash: a landing, a bounce, an enemy she drives. */
export function damageHostileEnemy(this: GameSimulation, target: EnemyEntity, dmg: number, dirX: number, label: string): void {
  if (!target.alive || target.invulnTimer > 0) return;
  // From above, armour holds: she only bounces on it.
  if ((label === 'POGO' || label === 'SLAM') && target.frozenLeft <= 0 && zonesOf(target, this.player).every((z) => z.dash !== 'kill')) {
    target.blockFlash = 0.34;
    target.blockRipple = 1;
    this.audio?.armoredParry();
    return;
  }
  target.hp -= dmg;
  target.hitFlash = 0.22;
  target.invulnTimer = 0.28;
  if (target.hp > 0) {
    target.vx = dirX * 220;
    target.recoil = 1;
    this.audio?.hurt();
    this.addShockwave(target.x, target.y, 76, '#38f9d7', 380);
    this.spawnParticles(target.x, target.y, 14, '#38f9d7', 210, 0.36, 3.4, 80, 'shard');
    return;
  }
  target.alive = false;
  target.koTimer = target.kind === 'boss' ? 0.85 : 0.36;
  target.vx = dirX * 260;
  target.vy = -180;
  this.score += target.kind === 'boss' ? 2000 : 300;
  this.audio?.destroy();
  this.addShockwave(target.x, target.y, 108, '#38f9d7', 440);
  this.spawnEnemyExplosion(target.x, target.y, '#38f9d7', '#e879f9', target.kind === 'boss');
  this.trauma = Math.min(1, this.trauma + 0.35);
  if (target.kind === 'boss') openTheWay(this);
}

/** The guardian is down: every switch of the room turns on. */
function openTheWay(sim: GameSimulation): void {
  for (let r = 0; r < sim.level.rows; r++) for (let c = 0; c < sim.level.cols; c++) if (sim.wires[r][c] === WireType.SWITCH) sim.activeSwitches.add(r * sim.level.cols + c);
  sim.recomputeWiring();
  sim.showToast('Le gardien est vaincu : la sortie est ouverte.');
}

/** A new try in a room of precision: they are back where they were. A beaten guardian and a cleaned cable stay so. */
export function resetEnemies(this: GameSimulation): void {
  for (const start of this.enemyStarts) {
    const e = this.enemies.find((x) => x.id === start.id);
    if (!e || this.players.some((pl) => pl.hackedEnemyId === e.id)) continue;
    if (!e.alive && (e.kind === 'boss' || e.kind === 'parasite')) continue;
    Object.assign(e, structuredClone(start));
  }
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
    frozenLeft: 0,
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

    const isHackedByAny = this.players.some((pl) => pl.hackedEnemyId === e.id);
    // Open-world streaming bubble: simulate visible & adjacent rooms live in real time, sleep distant off-screen wings
    if (
      this.continuousRegions.length > 0 &&
      e.kind !== 'boss' &&
      !isHackedByAny &&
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
    e.frozenLeft = 0;
    if (isHackedByAny) {
      continue;
    }

    // The cold holds it: it does nothing, hurts nobody, and a dash breaks it. The guardian does not feel it.
    if (e.kind !== 'boss' && e.shieldBulwarkTimer <= 0) {
      e.frozenLeft = this.freezeLeftAt(e.x, e.y);
      for (const z of zonesOf(e, e)) e.frozenLeft = Math.max(e.frozenLeft, this.freezeLeftAt(z.x2 === undefined ? z.x : (z.x + z.x2) / 2, z.y2 === undefined ? z.y : (z.y + z.y2) / 2));
      if (e.frozenLeft > 0) {
        touchEnemy(this, e);
        continue;
      }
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
      if (e.hackStunTimer === 0) e.state = restState(e.kind);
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

    updateEnemyBehavior.call(this, e, dt, isAlerted);
    if (!e.alive) continue;
    // Apply belt carry to any grounded hostile enemy standing on a Conveyor
    this.applyConveyorToEnemy(e, dt);
    touchEnemy(this, e);
  }
}

/** Someone touches it: a dash destroys it or meets armour, anything else hurts her. */
function touchEnemy(sim: GameSimulation, e: EnemyEntity): void {
  const frozen = e.frozenLeft > 0;
  for (const p of sim.livingPlayers()) {
    const dashing = p.dashTimer > 0 || p.slamming;
    // A dash catches from a little further than a touch hurts: near misses are in her favour.
    const reach = dashing ? 18 : 13;
    let best: 'kill' | 'armour' | 'hurt' | null = null;
    let at = { x: e.x, y: e.y };
    for (const z of zonesOf(e, p)) {
      const d = z.x2 === undefined || z.y2 === undefined ? Math.hypot(p.x - z.x, p.y - z.y) : sim.distPointToSegment(p.x, p.y, z.x, z.y, z.x2, z.y2);
      if (d > z.r + reach) continue;
      const what = dashing ? (frozen && z.dash !== 'pass' ? 'kill' : z.dash) : z.hurts && !frozen ? 'hurt' : 'pass';
      if (what === 'pass' || best === 'kill') continue;
      if (what === 'kill' || best === null) {
        best = what;
        at = { x: z.x, y: z.y };
      }
    }
    if (best === null || e.invulnTimer > 0) continue;
    if (best === 'hurt') {
      if (e.returnGraceTimer <= 0 && sim.hasLineOfSight(at.x, at.y, p.x, p.y)) sim.damagePlayer(false, p);
      continue;
    }
    const slam = p.slamming;
    p.slamming = false;
    if (best === 'armour') parryDash(sim, e, p, at.x, at.y);
    else if (e.kind === 'boss' && e.hp > 1) wearDownBoss(sim, e, p);
    else {
      destroyEnemy(sim, e, p);
      if (e.kind === 'boss') openTheWay(sim);
      if (slam) p.vy = -420 * p.gravDir;
      return;
    }
    return;
  }
}

/** The guardian takes a blow: one life less, both are thrown apart. Down to half, it gets angry. */
function wearDownBoss(sim: GameSimulation, e: EnemyEntity, p: PlayerState): void {
  e.hp -= 1;
  e.hitFlash = 0.18;
  e.invulnTimer = 0.55;
  e.recoil = 1;
  p.dashTimer = 0;
  p.vx = (p.x >= e.x ? 1 : -1) * 290;
  p.vy = -200 * p.gravDir;
  p.invuln = Math.max(p.invuln, 0.65);
  sim.refillDash(true, p);
  p.dashCd = 0;
  sim.hitstop = 0.09;
  sim.trauma = Math.min(1, sim.trauma + 0.68);
  const angry = !e.overdrive && e.hp <= 3;
  e.overdrive = e.hp <= 3;
  e.timer = Math.min(e.timer, 0.22);
  e.bossComboLeft = e.overdrive ? 3 : 2;
  e.bossAnchorX = clamp(e.baseX + (p.x >= e.baseX ? -145 : 145), TILE_SIZE * 2.5, (sim.level.cols - 2.5) * TILE_SIZE);
  sim.enemyWaves.push({ x: e.x, y: e.y, r: 28, maxR: 220, color: angry ? '#ff2a78' : '#38f9d7', speed: 440, alpha: 0.9, pushForce: 340, lethal: false });
  sim.audio?.bossHit();
  sim.addShockwave(e.x, e.y, 170, angry ? '#ff2a78' : '#38f9d7', 480);
  sim.spawnParticles(e.x, e.y, 28, '#38f9d7', 260, 0.5, 4.2, 60);
  if (angry) sim.showToast('Le gardien se met en colère.');
}

export function updateProjectiles(this: GameSimulation, dt: number): void {
  const theme = ZONES[this.level.zone];
  const living = this.livingPlayers();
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
      if (!this.players.some((pl) => pl.hackedEnemyId === s.id) && s.shieldBulwarkTimer <= 0) continue;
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
    for (const pl of living) {
      if (Math.hypot(pl.x - pr.x, pl.y - pr.y) < pr.radius + 16) {
        this.projectiles.splice(i, 1);
        if (pl.dashTimer <= 0) {
          this.damagePlayer(false, pl);
        }
        break;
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
      const dynWaveHit = this.checkDynamicOrThinPointHit(w.x, w.y - 12, 2);
      if (this.isTileSolid(Math.floor(w.x / TILE_SIZE), Math.floor((w.y - 12) / TILE_SIZE), false) || dynWaveHit.hit) {
        this.spawnParticles(w.x, w.y - 10, 8, dynWaveHit.hit ? (dynWaveHit.color ?? w.color) : w.color, 130, 0.25, 2.8, 120);
        this.enemyWaves.splice(i, 1);
        continue;
      }
      for (const pl of living) {
        const relAlong = (pl.x - w.x) * w.dirX;
        const pBottom = pl.y + pl.h * 0.5;
        const pTop = pl.y - pl.h * 0.5;
        if (relAlong > -26 && relAlong < 14 && pBottom > w.y - 30 && pTop < w.y + 4 && this.hasLineOfSight(w.x, w.y - 12, pl.x, pl.y)) {
          if (pl.dashTimer <= 0) {
            if (w.lethal) this.damagePlayer(false, pl);
            pl.vx += w.dirX * w.pushForce;
            pl.vy = -210 * pl.gravDir;
          }
        }
      }
    } else {
      w.alpha = Math.max(0, 1 - w.r / w.maxR);
      for (const pl of living) {
        const dist = Math.hypot(pl.x - w.x, pl.y - w.y);
        if (Math.abs(dist - w.r) < 18 && pl.dashTimer <= 0 && dist > 1 && this.hasLineOfSight(w.x, w.y, pl.x, pl.y)) {
          pl.vx += ((pl.x - w.x) / dist) * w.pushForce * dt * 8;
          pl.vy += ((pl.y - w.y) / dist) * w.pushForce * dt * 4;
        }
      }
    }
    if (w.r >= w.maxR) {
      this.enemyWaves.splice(i, 1);
    }
  }
}
