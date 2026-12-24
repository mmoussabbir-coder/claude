// Level and world loading, room deltas, respawn and fast travel.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { t } from '../i18n';
import { cloneLevel, ensureRotationsGrid } from '../levelSchema';
import { ContinuousRoomRegion, GravityDir, LevelData, RoomDeltaState, Rotation, TILE_SIZE, TileType, WireType, ZoneId, ZONES } from '../types';
import { LatticeShardState, TetherNodeState } from '../enemyRendererNew';
import type { GameSimulation, PlayerState, Checkpoint, WorldLoadOptions } from '../simulation';
import { MAX_PARTICLES } from '../simulation';
import { clamp } from './helpers';
import { WALK_SPEED } from './stride';
import { tileReach } from '../reach';
import { ANCHOR_RAIL_SPEED } from './grapple';

export function createInitialPlayer(this: GameSimulation, playerIndex = 0, colorHex = '#8affc8'): PlayerState {
  return {
    x: this.spawnPoint.x,
    y: this.spawnPoint.y,
    w: 34,
    h: 46,
    vx: 0,
    vy: 0,
    facing: 1,
    gravDir: 1,
    visualFlip: 1,
    inZeroG: false,
    thrusterOn: false,
    thrustX: 0,
    thrustY: 0,
    tiltAngle: 0,
    shadowBlend: 1,
    grounded: false,
    wasGrounded: false,
    onSurface: 'normal',
    coyote: 0,
    jumpBuf: 0,
    dropThroughTimer: 0,
    dashTimer: 0,
    dashCd: 0,
    dashBuf: 0,
    airDashUsed: false,
    airFlipUsed: false,
    gravCharge: 0,
    flipDeniedTimer: 0,
    gravPickupLock: 0,
    dashDirX: 1,
    dashDirY: 0,
    flipCd: 0,
    freezeCd: 0,
    freezeTimer: 0,
    frozenCells: new Set<number>(),
    freezeCenters: [],
    freezeX: 0,
    freezeY: 0,
    freezeFlash: 0,
    slowCd: 0,
    slowTimer: 0,
    airJumpsLeft: this.level.abilities.doubleJump ? 1 : 0,
    magnetMode: 'off',
    magnetTarget: null,
    hp: 5,
    maxHp: 5,
    invuln: 0,
    hitFlash: 0,
    runCycle: 0,
    stride: WALK_SPEED,
    strideDir: 0,
    state: 'idle',
    sx: 1,
    sy: 1,
    svx: 0,
    svy: 0,
    antenna: [],
    nearSwitchIdx: null,
    nearTubeIdx: null,
    carriedTube: null,
    tubeGhost: null,
    mouseDragCell: null,
    prevX: this.spawnPoint.x,
    prevY: this.spawnPoint.y,
    slingshotTimer: 0,
    slingshotTargetId: null,
    slingshotTrail: [],
    inHorizonZeroG: false,
    horizonInverted: false,
    bounceLockTimer: 0,
    airMomentumTimer: 0,
    beltCarry: false,
    windCarry: false,
    wallSlideDir: 0,
    wallCoyoteTimer: 0,
    wallCoyoteDir: 0,
    wallJumpLockTimer: 0,
    lastWallJumpDir: 0,
    inDreamBlock: false,
    slamming: false,
    pogoAnimTimer: 0,
    pogoGraceTimer: 0,
    bunnyHopTimer: 0,
    bunnyHopVx: 0,
    bumperCd: 0,
    ridingPlatVx: 0,
    ridingPlatVy: 0,
    portalCd: 0,
    underfootMaterial: 'metal',
    jumpAnimTimer: 0,
    doubleJumpAnimTimer: 0,
    pushingCrate: false,
    skidding: false,
    inWater: false,
    chronoSnapCd: 0,
    laserGrindTimer: 0,
    laserGrindAxis: null,
    playerIndex,
    colorHex,
    deaths: 0,
    raceRoomWins: 0,
    raceFinishTime: null,
    bubbleRespawn: null,
    switchContact: false,
    inCurtain: false,
    lastDashBreakTime: -1,
    teslaSurf: null,
    teslaExitCd: 0,
    glueJump: false,
    glueGround: false,
    grappleActive: null,
    grappleSpent: [],
    grappleBuf: 0,
    grappleKeyHeld: false,
    chronoAnchor: null,
    kineticWave: null,
    orbit: null,
    orbitCd: 0,
    lastStar: -1,
    safeRespawnPoint: { x: this.spawnPoint.x, y: this.spawnPoint.y, gravDir: 1 },
    precisionAnchorPending: false,
    anchorGravCharge: 0,
    anchorSwitchOn: true,
    anchorSide: 0,
    readableStoryId: null,
    readUpHeld: true,
    windGustCd: 0,
    windStreamPrev: false,
    fallPeakVy: 0,
    lowHpSmokeCd: 0,
    prevSlowActive: false,
    prevFreezeActive: false,
    laserGrindSfxCd: 0,
    hackedEnemyId: null,
    hackBattery: 0,
    hackCooldown: 0,
    hackActionCd: 0,
    hackLinkVisualTimer: 0,
    hackBodyDanger: false,
    hackCandidateId: null,
  };
}

export function loadLevel(this: GameSimulation, level: LevelData, fullReset = true, worldOpts?: WorldLoadOptions): void {
  this.audio?.setDreamHum(false, true);
  this.audio?.setTeslaCurrent(false, true);
  this.level = cloneLevel(level);
  if (worldOpts?.unlockedAbilities) {
    this.level.abilities = { ...worldOpts.unlockedAbilities };
  }
  this.tiles = this.level.tiles.map((r) => r.slice());
  this.wires = this.level.wires.map((r) => r.slice());
  this.rotations = ensureRotationsGrid(this.level).map((r) => r.slice());
  this.powered = new Uint8Array(this.level.cols * this.level.rows);
  this.activeSwitches.clear();
  this.capacitorCharges.clear();
  this.gateOpenMap.clear();
  this.bridgeChargeMap.clear();
  this.unlockedKeyDoors.clear();
  this.switchBlockOn = true;
  this.worldSide = 0;
  this.sideT0 = -9;
  this.sideDenied = 0;
  this.switchToggleCd = 0;
  this.switchFlashTimer = 0;
  this.switchGhostSet.clear();
  this.bounceAnimMap.clear();
  this.bridgeSagMap.clear();
  this.portalFlashMap.clear();
  this.keyFlights = [];
  this.keyDoorAnimMap.clear();
  this.pickupBurstAnims = [];
  this.checkpointDeployMap.clear();
  this.plateDepressMap.clear();
  this.crackBreakAnims = [];
  this.floatingTexts = [];
  this.waterSplashes = [];
  this.enemyDebris = [];
  this.switchLinkPulses = [];
  this.leverAnimMap.clear();
  this.tubeRotateAnimMap.clear();
  this.laserAnimMap.clear();
  this.crumbleRespawnMap.clear();
  this.switchMorphProg = 1;
  this.waterFreezeWave = 0;
  this.damageVignetteAlpha = 0;
  this.damageVignetteDirX = 0;
  this.damageVignetteDirY = 0;
  this.chromaticFlash = 0;
  this.slowEndFlash = 0;
  this.freezeEndFlash = 0;
  this.sectorBanner = null;
  this.victoryAscension = null;
  this.portalWarpAnim = null;
  this.unlockBannerKey = null;
  this.unlockBannerTimer = 0;
  this.fallPeakVy = 0;
  this.lowHpSmokeCd = 0;
  this.prevSlowActive = false;
  this.shardComboCount = 0;
  this.shardComboTimer = 0;
  this.gateSfxCd = 0;
  this.bridgeSfxCd = 0;
  this.bulletBlockSfxCd = 0;

  const prevWCol = this.worldCol;
  const prevWRow = this.worldRow;
  const isSeamlessEntry = Boolean(worldOpts?.entryEdge && worldOpts.worldMode);
  const dxOff = isSeamlessEntry ? (prevWCol - (worldOpts?.worldCol ?? 0)) * TILE_SIZE : 0;
  const dyOff = isSeamlessEntry ? (prevWRow - (worldOpts?.worldRow ?? 0)) * TILE_SIZE : 0;
  const prevAntenna = isSeamlessEntry ? this.player?.antenna?.map((n) => ({ ...n })) : undefined;

  const cw = worldOpts?.continuousWorld;
  this.worldMode = Boolean(worldOpts?.worldMode || cw);
  this.worldCol = cw ? cw.minCol : (worldOpts?.worldCol ?? 0);
  this.worldRow = cw ? cw.minRow : (worldOpts?.worldRow ?? 0);
  this.edgeNeighbors = cw ? [] : (worldOpts?.edgeNeighbors ?? []);
  this.neighborDeltas = worldOpts?.neighborDeltas ?? {};
  this.continuousRegions = cw ? cw.regions : [];
  this.roomIndexGrid = cw ? cw.roomIndexGrid : null;
  this.entityOriginRoom = cw ? cw.entityOriginRoom : {};
  this.currentRegionId = cw ? cw.startRegionId : null;
  this.visitedRegionIds = new Set(cw ? [cw.startRegionId] : []);
  this.pendingRoomChange = null;
  this.smoothCamBounds = null;
  this.tilesRevision++;
  this.hasExit = false;
  this.roomDoors = [];
  this.abilityPickups = [];
  this.storyTriggers = [];
  this.brokenCrackCells.clear();
  this.collectedEntityIds = new Set(worldOpts?.roomDelta?.collectedEntityIds ?? []);
  this.playedCutsceneIds = new Set(cw?.playedCutscenes ?? worldOpts?.playedCutscenes ?? []);
  this.activatedCheckpointIds = new Set(worldOpts?.activatedCheckpoints ?? []);
  this.celesteRespawn = null;
  this.coopEchoTwin = null;
  this.coopSyncLatched.clear();
  this.coopBoostCds.clear();
  this.coopRelayCd = 0;
  this.botwWarpTimer = 0;
  this.pendingTransition = null;
  this.pendingAbilityUnlock = null;
  this.pendingCutsceneTrigger = null;
  this.portalJump = null;
  this.portalCd = 0.4;
  this.lastCheckpointSaved = null;
  this.doorTransitionCd = 0;
  this.entryEdgeSuppress = null;
  this.cutsceneActive = false;
  this.cutsceneCameraTarget = null;
  this.cutsceneActorCmd = null;
  this.cutsceneTargetZoom = worldOpts?.entryCameraZoom ?? 1;
  this.cameraZoom = worldOpts?.entryCameraZoom ?? 1;
  if (isSeamlessEntry && worldOpts?.prevZone !== undefined && worldOpts.prevZone !== this.level.zone) {
    this.zoneBlendFrom = worldOpts.prevZone;
    this.zoneBlendTimer = 0.55;
    this.startZoneShutter(worldOpts.prevZone, this.level.zone);
  } else {
    this.zoneBlendFrom = null;
    this.zoneBlendTimer = 0;
  }

  if (worldOpts?.roomDelta) {
    for (const idx of worldOpts.roomDelta.brokenCrackCells ?? []) {
      const col = idx % this.level.cols;
      const row = (idx - col) / this.level.cols;
      if (this.tiles[row]?.[col] === TileType.CRACK) {
        this.tiles[row][col] = TileType.AIR;
        this.brokenCrackCells.add(idx);
      }
    }
    for (const idx of worldOpts.roomDelta.unlockedKeyDoorCells ?? []) {
      this.unlockedKeyDoors.add(idx);
      this.keyDoorAnimMap.set(idx, 1);
    }
    for (const idx of worldOpts.roomDelta.activeSwitchCells ?? []) {
      this.activeSwitches.add(idx);
    }
    if (worldOpts.roomDelta.switchBlockOn !== undefined) {
      this.switchBlockOn = worldOpts.roomDelta.switchBlockOn;
    }
  }

  this.crates = [];
  this.plates = [];
  this.platforms = [];
  this.crumbles = [];
  this.glassBlocks = [];
  this.dashCrystals = [];
  this.zipTracks = [];
  this.grappleNodes = [];
  this.chases = [];
  this.duels = [];
  this.critters = [];
  this.critterWipes = this.wipes;
  this.grappleActive = null;
  this.beatPhaseOn = true;
  this.beatTimer = 0;
  this.beatGhostSet.clear();
  this.hasBeatBlocks = false;
  this.hasStars = false;
  this.starDark.clear();
  this.bumperAnimMap.clear();
  this.enemies = [];
  this.conveyorCarriedEnemies.clear();
  this.projectiles = [];
  this.collectibles = [];
  this.checkpoints = [];
  if (isSeamlessEntry) {
    for (const sw of this.shockwaves) {
      sw.x += dxOff;
      sw.y += dyOff;
    }
    for (const af of this.afterimages) {
      af.x += dxOff;
      af.y += dyOff;
    }
    for (let i = 0; i < MAX_PARTICLES; i++) {
      if (this.particles[i].active) {
        this.particles[i].x += dxOff;
        this.particles[i].y += dyOff;
      }
    }
  } else {
    this.shockwaves = [];
    this.afterimages = [];
    for (let i = 0; i < MAX_PARTICLES; i++) this.particles[i].active = false;
  }
  this.enemyWaves = [];
  this.hackedEnemyId = null;
  this.hackBattery = 0;
  this.hackCooldown = 0;
  this.hackActionCd = 0;
  this.hackLinkVisualTimer = 0;
  this.hackBodyDanger = false;
  this.hackCandidateId = null;
  this.hackBolts = [];
  this.hackBeams = [];
  this.hackPowerNodes.clear();
  this.lensBeamHitSwitches.clear();
  this.lensBeamHitEnemies.clear();
  this.hackAlertSfxCd = 0;

  // Default fallback spawn/exit
  this.spawnPoint = { x: 2.5 * TILE_SIZE, y: (this.level.rows - 3) * TILE_SIZE - 23 };
  this.mpSpawnPoints = {};
  this.exitPoint = { x: (this.level.cols - 2.5) * TILE_SIZE, y: (this.level.rows - 2) * TILE_SIZE };

  // Extract crumble blocks, wiring gate/bridge nodes & pre-index SOURCE/CAPACITOR cells once
  this.wireSourceCells = [];
  this.capacitorCells = [];
  this.cryoPistons = [];
  this.cryoPistonSolidSet.clear();
  this.teslaSurf = null;
  this.teslaExitCd = 0;
  this.chronoAnchor = null;
  this.kineticWave = null;
  this.laserGrindSfxCd = 0;
  this.cryoPistonSfxCd = 0;
  const totalCells = this.level.cols * this.level.rows;
  if (this.wireQueueBuf.length !== totalCells) {
    this.wireQueueBuf = new Int32Array(totalCells);
  }
  for (let r = 0; r < this.level.rows; r++) {
    for (let c = 0; c < this.level.cols; c++) {
      const t = this.tiles[r][c];
      const w = this.wires[r][c];
      const idx = r * this.level.cols + c;
      if (t === TileType.FALL) {
        this.crumbles.push({ col: c, row: r, state: 'solid', timer: 0, offsetY: 0 });
      } else if (t === TileType.GLASS) {
        this.glassBlocks.push({ col: c, row: r, state: 'solid', timer: 0 });
      } else if (t === TileType.CRYO_PISTON) {
        const rot = ((this.rotations[r]?.[c] ?? 0) & 3) as Rotation;
        this.cryoPistons.push({ col: c, row: r, rot, maxCells: tileReach(t, this.rotations[r]?.[c]), extProg: 0 });
      } else if (t === TileType.BEAT_A || t === TileType.BEAT_B) {
        this.hasBeatBlocks = true;
      } else if (t === TileType.STAR) {
        this.hasStars = true;
      } else if (t === TileType.E_GATE) {
        this.gateOpenMap.set(idx, 0);
      } else if (t === TileType.BRIDGE) {
        this.bridgeChargeMap.set(idx, 0);
      }
      if (w === WireType.SOURCE) {
        this.wireSourceCells.push({ col: c, row: r });
      } else if (w === WireType.CAPACITOR) {
        this.capacitorCells.push({ col: c, row: r, idx });
      }
    }
  }

  // Hydrate placed entities
  let blinkerSeq = 0;
  for (const e of this.level.entities) {
    const cx = (e.col + 0.5) * TILE_SIZE;
    const cy = (e.row + 0.5) * TILE_SIZE;
    const floorY = (e.row + 1) * TILE_SIZE;

    switch (e.kind) {
      case 'spawn':
        this.spawnPoint = { x: cx, y: floorY - 24 };
        break;
      case 'spawn_slot': {
        if (this.currentRegionId) {
          const originRoom = this.entityOriginRoom[e.id];
          if (originRoom && originRoom !== this.currentRegionId) break;
        }
        const slot = Math.max(2, Math.min(8, Math.round(Number(e.playerSlot) || 2)));
        this.mpSpawnPoints[slot] = { x: cx, y: floorY - 24 };
        break;
      }
      case 'exit':
        this.hasExit = true;
        this.exitPoint = { x: cx, y: floorY };
        break;
      case 'checkpoint': {
        const isActivated =
          this.activatedCheckpointIds.has(e.id) ||
          Array.from(this.activatedCheckpointIds).some(
            (aid) => e.id.endsWith(`__${aid}`) || aid.endsWith(`__${e.id}`)
          );
        this.checkpoints.push({ id: e.id, x: cx, y: floorY, active: isActivated });
        this.checkpointDeployMap.set(e.id, isActivated ? 1 : 0);
        break;
      }
      case 'room_door':
        this.roomDoors.push({
          id: e.id,
          col: e.col,
          row: e.row,
          x: cx,
          y: cy,
          rotation: ((e.rotation ?? 1) & 3) as Rotation,
          targetRoomId: e.targetRoomId,
          targetDoorId: e.targetDoorId,
          doorLabel: e.doorLabel,
        });
        break;
      case 'ability_pickup': {
        const abilityKey = e.abilityKey ?? 'dash';
        const alreadyOwned = this.worldMode && Boolean(this.level.abilities[abilityKey]);
        this.abilityPickups.push({
          id: e.id,
          abilityKey,
          x: cx,
          y: cy,
          collected: this.collectedEntityIds.has(e.id) || alreadyOwned,
          phase: (e.col + e.row) * 0.8,
        });
        break;
      }
      case 'story_trigger':
        this.storyTriggers.push({
          id: e.id,
          col: e.col,
          row: e.row,
          x: cx,
          y: cy,
          cutsceneId: e.cutsceneId,
          triggered: Boolean(e.cutsceneId && this.playedCutsceneIds.has(e.cutsceneId)),
          prop: e.prop,
          optional: e.optional,
          aside: e.aside,
          after: e.after,
        });
        break;
      case 'plate':
        this.plates.push({
          id: e.id,
          col: e.col,
          row: e.row,
          rotation: ((e.rotation ?? 0) & 3) as Rotation,
          pressed: false,
          latchedByCrate: false,
          soloHoldSec: e.soloHoldSec,
          echoTimer: 0,
          syncGroup: e.syncGroup,
        });
        this.plateDepressMap.set(e.id, 0);
        break;
      case 'crate':
      case 'float_crate':
        this.crates.push({
          id: e.id,
          floating: e.kind === 'float_crate',
          startX: cx,
          startY: cy,
          x: cx,
          y: cy,
          w: 44,
          h: 44,
          vx: 0,
          vy: 0,
          dockedPlateId: null,
          bobPhase: (e.col + e.row) * 0.7,
          portalCd: 0,
        });
        break;
      case 'plat_h': {
        const distTiles = clamp(Number(e.moveDist ?? 1.3), 0.2, 12);
        const spd = clamp(Number(e.moveSpeed ?? 1.15), 0.1, 6);
        this.platforms.push({
          id: e.id,
          axis: 'h',
          x: cx,
          y: cy + 16,
          prevX: cx,
          prevY: cy + 16,
          w: 128,
          h: 18,
          baseX: cx,
          baseY: cy + 16,
          ampX: distTiles * TILE_SIZE,
          ampY: 0,
          speed: spd,
          phase: e.col * 0.4,
        });
        break;
      }
      case 'plat_v': {
        const distTiles = clamp(Number(e.moveDist ?? 1.85), 0.2, 12);
        const spd = clamp(Number(e.moveSpeed ?? 1.05), 0.1, 6);
        this.platforms.push({
          id: e.id,
          axis: 'v',
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          w: 118,
          h: 18,
          baseX: cx,
          baseY: cy,
          ampX: 0,
          ampY: distTiles * TILE_SIZE,
          speed: spd,
          phase: 1.2 + e.row * 0.4,
        });
        break;
      }
      case 'plat_arc': {
        const rot = ((e.rotation ?? 0) & 3) as Rotation;
        const centerAngle = rot === 0 ? Math.PI * 0.5 : rot === 1 ? Math.PI : rot === 2 ? -Math.PI * 0.5 : 0;
        const radiusPx = clamp(Number(e.arcRadius ?? 2.2), 0.4, 10) * TILE_SIZE;
        const deg = clamp(Number(e.arcDeg ?? 150), 15, 360);
        const spd = clamp(Number(e.moveSpeed ?? 1.2), 0.1, 6);
        const fullCircle = deg >= 359.5;
        const halfRad = (deg * Math.PI) / 360;
        const sx = cx + Math.cos(centerAngle) * radiusPx;
        const sy = cy + Math.sin(centerAngle) * radiusPx;
        this.platforms.push({
          id: e.id,
          axis: 'arc',
          x: sx,
          y: sy,
          prevX: sx,
          prevY: sy,
          w: 118,
          h: 18,
          baseX: cx,
          baseY: cy,
          ampX: 0,
          ampY: 0,
          speed: spd,
          phase: e.phase ?? 0,
          ...(e.craft === 'trapeze' ? { trapeze: true } : {}),
          arcRadiusPx: radiusPx,
          arcHalfRad: halfRad,
          arcCenterAngle: centerAngle,
          arcFullCircle: fullCircle,
        });
        break;
      }
      case 'zip_track': {
        const rot = ((e.rotation ?? 0) & 3) as Rotation;
        const sail = e.moveSpeed ? e.moveSpeed * TILE_SIZE : undefined;
        const distPx = clamp(Number(e.moveDist ?? 5), 1, sail ? 80 : 12) * TILE_SIZE;
        const dx = rot === 0 ? distPx : rot === 2 ? -distPx : 0;
        const dy = rot === 1 ? distPx : rot === 3 ? -distPx : 0;
        this.zipTracks.push({
          id: e.id,
          startX: cx,
          startY: cy,
          endX: cx + dx,
          endY: cy + dy,
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          w: sail ? 168 : 64,
          h: 48,
          ...(sail ? { sail, empty: 0, craft: e.craft === 'balloon' ? e.craft : undefined } : {}),
          rotation: rot,
          state: 'idle',
          progress: 0,
          pauseTimer: 0,
        });
        break;
      }
      case 'dash_crystal':
      case 'gravity_crystal':
        this.dashCrystals.push({
          id: e.id,
          x: cx,
          y: cy,
          active: true,
          respawnTimer: 0,
          phase: (e.col + e.row) * 0.65,
          kind: e.kind === 'gravity_crystal' ? 'gravity' : 'dash',
        });
        break;
      case 'chase':
        this.addChase(e);
        break;
      case 'duel':
        this.addDuel(e);
        break;
      case 'mite':
      case 'sac':
      case 'ciseaux':
      case 'pate':
      case 'aiguille':
      case 'masque':
        this.addCritter(e);
        break;
      case 'grapple_node':
        this.grappleNodes.push({
          id: e.id,
          x: cx,
          y: cy,
          activeFlash: 0,
          phase: e.col * 0.7 + e.row * 0.5,
          rotation: ((e.rotation ?? 0) & 3) as Rotation,
          baseX: cx,
          amp: clamp(Number(e.moveDist ?? 0), 0, 12) * TILE_SIZE,
          speed: clamp(Number(e.moveSpeed ?? ANCHOR_RAIL_SPEED), 0.1, 6),
        });
        break;
      case 'shard':
      case 'mega_shard':
      case 'key':
        this.collectibles.push({
          id: e.id,
          kind: e.kind,
          x: cx,
          y: cy,
          originX: cx,
          originY: cy,
          collected: this.collectedEntityIds.has(e.id),
          phase: (e.col + e.row) * 0.9,
          carriedByEnemyId: null,
          deliveringToPlayer: false,
        });
        break;
      case 'sentinel': {
        const rot = ((e.rotation ?? 0) & 3) as Rotation;
        const dir: 1 | -1 = rot % 2 === 1 ? -1 : 1;
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'sentinel',
          x: cx,
          y: floorY - 18,
          vx: 95 * dir,
          facing: dir,
          baseX: cx,
          baseY: floorY - 18,
          floorY,
          radius: 18,
          rotation: rot,
        }));
        break;
      }
      case 'drone':
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'drone',
          x: cx,
          y: cy,
          baseX: cx,
          baseY: cy,
          floorY,
          radius: 18,
          timer: e.col * 0.6,
          fireCooldown: 1.6,
        }));
        break;
      case 'turret': {
        const rot = ((e.rotation ?? 0) & 3) as Rotation;
        const tx = rot === 1 ? e.col * TILE_SIZE + 22 : rot === 3 ? (e.col + 1) * TILE_SIZE - 22 : cx;
        const ty = rot === 0 ? e.row * TILE_SIZE + 22 : rot === 2 ? (e.row + 1) * TILE_SIZE - 22 : cy;
        const baseAim =
          rot === 0 ? Math.PI * 0.5 : rot === 1 ? 0 : rot === 2 ? -Math.PI * 0.5 : Math.PI;
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'turret',
          x: tx,
          y: ty,
          baseX: tx,
          baseY: ty,
          floorY,
          radius: 20,
          state: 'cooldown',
          timer: 1.5,
          aimAngle: baseAim,
          rotation: rot,
        }));
        break;
      }
      case 'jumper':
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'jumper',
          x: cx,
          y: floorY - 22,
          baseX: cx,
          baseY: floorY - 22,
          floorY,
          radius: 19,
          state: 'active',
          timer: 0.9,
        }));
        break;
      case 'shield': {
        const rot = ((e.rotation ?? 0) & 3) as Rotation;
        const dir: 1 | -1 = rot % 2 === 1 ? 1 : -1;
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'shield',
          x: cx,
          y: floorY - 27,
          vx: 48,
          baseX: cx,
          baseY: floorY - 27,
          floorY,
          radius: 22,
          facing: dir,
          state: 'active',
          aegisPower: 1,
          rotation: rot,
        }));
        break;
      }
      case 'blinker': {
        const anchors = this.computeSafeBlinkerAnchors(e.col, e.row);
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'blinker',
          x: anchors[0].x,
          y: anchors[0].y,
          baseX: anchors[0].x,
          baseY: anchors[0].y,
          floorY,
          radius: 19,
          state: 'active',
          timer: 1.4 + (blinkerSeq++ % 3) * 0.45,
          anchors,
          anchorIdx: 0,
          nextAnchorIdx: anchors.length > 1 ? 1 : 0,
        }));
        break;
      }
      case 'shooter': {
        const rot = ((e.rotation ?? 0) & 3) as Rotation;
        const dir: 1 | -1 = rot % 2 === 1 ? -1 : 1;
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'shooter',
          x: cx,
          y: floorY - 30,
          baseX: cx,
          baseY: floorY - 30,
          floorY,
          radius: 22,
          facing: dir,
          state: 'idle',
          rotation: rot,
        }));
        break;
      }
      case 'parasite':
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'parasite',
          x: cx,
          y: cy,
          baseX: cx,
          baseY: cy,
          floorY,
          radius: 22,
        }));
        break;
      case 'alarm':
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'alarm',
          x: cx,
          y: cy,
          baseX: cx,
          baseY: cy,
          floorY,
          radius: 21,
          state: 'active',
          aimAngle: Math.PI * 0.5,
          timer: e.col * 0.5,
        }));
        break;
      case 'magnet':
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'magnet',
          x: cx,
          y: cy,
          baseX: cx,
          baseY: cy,
          floorY,
          radius: 23,
          state: 'active',
          timer: 1.15,
        }));
        break;
      case 'manta': {
        // Scan horizontal basin/air corridor so H-12 patrols smoothly inside its basin
        let minC = e.col;
        let maxC = e.col;
        const homeTile = this.tiles[e.row]?.[e.col];
        const isWaterHome = homeTile === TileType.WATER;
        while (minC > 1 && (isWaterHome ? this.tiles[e.row][minC - 1] === TileType.WATER : !this.isTileSolid(minC - 1, e.row, false))) {
          minC--;
        }
        while (maxC < this.level.cols - 2 && (isWaterHome ? this.tiles[e.row][maxC + 1] === TileType.WATER : !this.isTileSolid(maxC + 1, e.row, false))) {
          maxC++;
        }
        const homeMinX = (minC + 0.55) * TILE_SIZE;
        const homeMaxX = Math.max(homeMinX + 48, (maxC + 0.45) * TILE_SIZE);
        const waterSurfaceY = e.row * TILE_SIZE + 10;
        const spine: Array<{ x: number; y: number }> = [];
        for (let i = 0; i < 10; i++) spine.push({ x: cx - i * 4.5, y: cy });
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'manta',
          x: cx,
          y: cy,
          vx: 105,
          facing: 1,
          baseX: cx,
          baseY: cy,
          floorY,
          radius: 21,
          state: 'swim',
          timer: 0.9,
          spine,
          homeMinX,
          homeMaxX,
          waterSurfaceY,
        }));
        break;
      }
      case 'cutter': {
        const rot = ((e.rotation ?? 0) & 3) as Rotation;
        const surface: 1 | -1 = rot === 2 || rot === 3 ? -1 : 1;
        const dir: 1 | -1 = rot === 1 || rot === 3 ? -1 : 1;
        const cySurf = surface === 1 ? floorY - 24 : e.row * TILE_SIZE + 24;
        let minC = e.col;
        let maxC = e.col;
        while (minC > 1 && !this.isTileSolid(minC - 1, e.row, false)) minC--;
        while (maxC < this.level.cols - 2 && !this.isTileSolid(maxC + 1, e.row, false)) maxC++;
        const homeMinX = Math.max(cx - 210, (minC + 0.55) * TILE_SIZE);
        const homeMaxX = Math.min(cx + 210, (maxC + 0.45) * TILE_SIZE);
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'cutter',
          x: cx,
          y: cySurf,
          vx: dir * 110,
          facing: dir,
          baseX: cx,
          baseY: cySurf,
          floorY,
          radius: 22,
          state: 'active',
          timer: 1.0,
          rotation: rot,
          surface,
          bladeSpeed: 4.5,
          homeMinX,
          homeMaxX: Math.max(homeMinX + 48, homeMaxX),
        }));
        break;
      }
      case 'lens': {
        const mirrors = [
          { x: cx - 72, y: cy - 28, tx: cx - 72, ty: cy - 28, rot: 0.4, glow: 0.4, locked: false },
          { x: cx + 72, y: cy + 28, tx: cx + 72, ty: cy + 28, rot: -0.4, glow: 0.4, locked: false },
        ];
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'lens',
          x: cx,
          y: cy,
          baseX: cx,
          baseY: cy,
          floorY,
          radius: 22,
          state: 'active',
          timer: 1.2,
          mirrors,
          patternIndex: 0,
        }));
        break;
      }
      case 'coil': {
        const coilSegs: Array<{ x: number; y: number; ang: number }> = [];
        for (let i = 0; i < 5; i++) {
          coilSegs.push({ x: cx - i * 21, y: cy, ang: 0 });
        }
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'coil',
          x: cx,
          y: cy,
          baseX: cx,
          baseY: cy,
          floorY,
          radius: 20,
          state: 'active',
          timer: 1.35,
          coilSegs,
        }));
        break;
      }
      case 'tether': {
        const halfSpan = 62;
        const tetherNodes: TetherNodeState[] = [
          { x: cx, y: cy - halfSpan, tx: cx, ty: cy - halfSpan, vx: 0, vy: 0, mirror: 1, ang: 0, open: 0, openVel: 0, recoil: 0 },
          { x: cx, y: cy + halfSpan, tx: cx, ty: cy + halfSpan, vx: 0, vy: 0, mirror: -1, ang: 0, open: 0, openVel: 0, recoil: 0 },
        ];
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'tether',
          x: cx,
          y: cy,
          baseX: cx,
          baseY: cy,
          floorY,
          radius: 26,
          state: 'rest',
          timer: 0,
          tetherNodes,
          tetherCordActive: true,
        }));
        break;
      }
      case 'lattice': {
        const rad = 64;
        const offsets: Array<[number, number]> = [
          [0, -rad],
          [rad, 0],
          [0, rad],
          [-rad, 0],
        ];
        const latticeShards: LatticeShardState[] = offsets.map(([ox, oy], idx) => ({
          x: cx + ox,
          y: cy + oy,
          vx: 0,
          vy: 0,
          tx: cx + ox,
          ty: cy + oy,
          ang: idx * Math.PI * 0.5,
          finOffset: 0,
          finVel: 0,
          alive: true,
          hitFlash: 0,
          trail: [],
        }));
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'lattice',
          x: cx,
          y: cy,
          baseX: cx,
          baseY: cy,
          floorY,
          radius: 20,
          state: 'active',
          timer: 1.7,
          latticeShards,
          latticeRelayIdx: 1,
          latticeRelayTimer: 1.45,
          latticeFormation: 'DIAMOND',
          latticePhase: 'orbit',
          latticeTethers: [
            { a: 0, b: 2, lethal: false },
            { a: 2, b: 3, lethal: false },
            { a: 3, b: 0, lethal: false },
          ],
        }));
        break;
      }
      case 'horizon': {
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'horizon',
          x: cx,
          y: cy,
          baseX: cx,
          baseY: cy,
          floorY,
          radius: 26,
          state: 'active',
          timer: 1.35,
          horizonFieldR: 122,
          horizonGateAngle: -Math.PI * 0.78,
          horizonGateHalfSpan: 0.33,
          horizonGateDir: 1,
          horizonTargetX: cx,
          horizonTargetY: cy,
        }));
        break;
      }
      case 'pendulum': {
        // Raycast UP to snap Pivot Sled cleanly onto real ceiling above
        let ceilRow = e.row - 1;
        for (let r = e.row - 1; r >= 0; r--) {
          if (this.tiles[r]?.[e.col] === TileType.SOLID) {
            ceilRow = r;
            break;
          }
        }
        const ceilY =
          this.tiles[ceilRow]?.[e.col] === TileType.SOLID
            ? (ceilRow + 1) * TILE_SIZE
            : e.row * TILE_SIZE;
        const pivotY = ceilY + 8;

        // Scan horizontal ceiling rail span (bounded by walls or ceiling gaps)
        const belowRow = Math.min(this.level.rows - 1, Math.floor(ceilY / TILE_SIZE));
        let minC = e.col;
        let maxC = e.col;
        if (this.tiles[ceilRow]?.[e.col] === TileType.SOLID) {
          while (
            minC > 1 &&
            this.tiles[ceilRow]?.[minC - 1] === TileType.SOLID &&
            this.tiles[belowRow]?.[minC - 1] !== TileType.SOLID
          ) {
            minC--;
          }
          while (
            maxC < this.level.cols - 2 &&
            this.tiles[ceilRow]?.[maxC + 1] === TileType.SOLID &&
            this.tiles[belowRow]?.[maxC + 1] !== TileType.SOLID
          ) {
            maxC++;
          }
        }
        const railMinX = Math.min(cx - 88, minC * TILE_SIZE + 12);
        const railMaxX = Math.max(cx + 88, (maxC + 1) * TILE_SIZE - 12);

        // Probe floor clearance below pivot for adaptive starting arm length
        let localFloorY = (this.level.rows - 1) * TILE_SIZE;
        for (let r = belowRow; r < this.level.rows; r++) {
          const t = this.tiles[r]?.[e.col];
          if (t === TileType.SOLID || t === TileType.ONEWAY || t === TileType.ICE || t === TileType.STICKY) {
            localFloorY = r * TILE_SIZE;
            break;
          }
        }
        const initArm = clamp(localFloorY - pivotY - 24, 80, 340);

        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'pendulum',
          x: cx,
          y: pivotY,
          baseX: cx,
          baseY: pivotY,
          floorY: localFloorY,
          radius: 26,
          state: 'swing',
          timer: 0,
          pendCeilY: ceilY,
          pendPivotY: pivotY,
          pendRailMinX: railMinX,
          pendRailMaxX: railMaxX,
          pendBaseArmLen: initArm,
          pendTargetArmLen: initArm,
          pendTheta: 0.48,
        }));
        break;
      }
      case 'glaive': {
        const rot = (e.rotation ?? 0) as Rotation;
        const surf: 1 | -1 = rot === 2 ? -1 : 1;
        let surfY = surf > 0 ? floorY : e.row * TILE_SIZE;
        if (surf < 0) {
          for (let r = e.row; r >= 0; r--) {
            if (this.tiles[r]?.[e.col] === TileType.SOLID) {
              surfY = (r + 1) * TILE_SIZE;
              break;
            }
          }
        }
        // Scan continuous solid surface bounds
        const surfRow = surf > 0 ? Math.floor(surfY / TILE_SIZE) : Math.max(0, Math.floor(surfY / TILE_SIZE) - 1);
        const airRow = surf > 0 ? Math.max(0, surfRow - 1) : Math.min(this.level.rows - 1, surfRow + 1);
        let minC = e.col;
        let maxC = e.col;
        while (
          minC > 1 &&
          this.tiles[surfRow]?.[minC - 1] === TileType.SOLID &&
          this.tiles[airRow]?.[minC - 1] !== TileType.SOLID
        ) {
          minC--;
        }
        while (
          maxC < this.level.cols - 2 &&
          this.tiles[surfRow]?.[maxC + 1] === TileType.SOLID &&
          this.tiles[airRow]?.[maxC + 1] !== TileType.SOLID
        ) {
          maxC++;
        }
        const spawnY = surf > 0 ? surfY - 20 : surfY + 20;
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'glaive',
          x: cx,
          y: spawnY,
          baseX: cx,
          baseY: spawnY,
          floorY: surfY,
          radius: 22,
          facing: -1,
          rotation: rot,
          surface: surf,
          homeMinX: minC * TILE_SIZE + 28,
          homeMaxX: (maxC + 1) * TILE_SIZE - 28,
          state: 'ready',
          timer: 0.9,
          glaiveArmed: true,
        }));
        break;
      }
      case 'dredge': {
        const rot = (e.rotation ?? 0) as Rotation;
        const surf: 1 | -1 = rot === 2 ? -1 : 1;
        let surfY = surf > 0 ? floorY : e.row * TILE_SIZE;
        if (surf < 0) {
          for (let r = e.row; r >= 0; r--) {
            if (this.tiles[r]?.[e.col] === TileType.SOLID) {
              surfY = (r + 1) * TILE_SIZE;
              break;
            }
          }
        }
        // Find opposite solid ceiling/floor for ballistic floor <-> ceiling breaches
        let oppSurfY: number | null = null;
        if (surf > 0) {
          for (let r = e.row - 1; r >= 0; r--) {
            if (this.tiles[r]?.[e.col] === TileType.SOLID) {
              oppSurfY = (r + 1) * TILE_SIZE;
              break;
            }
          }
        } else {
          for (let r = e.row + 1; r < this.level.rows; r++) {
            if (this.tiles[r]?.[e.col] === TileType.SOLID) {
              oppSurfY = r * TILE_SIZE;
              break;
            }
          }
        }
        const surfRow = surf > 0 ? Math.floor(surfY / TILE_SIZE) : Math.max(0, Math.floor(surfY / TILE_SIZE) - 1);
        const airRow = surf > 0 ? Math.max(0, surfRow - 1) : Math.min(this.level.rows - 1, surfRow + 1);
        let minC = e.col;
        let maxC = e.col;
        while (
          minC > 1 &&
          this.tiles[surfRow]?.[minC - 1] === TileType.SOLID &&
          this.tiles[airRow]?.[minC - 1] !== TileType.SOLID
        ) {
          minC--;
        }
        while (
          maxC < this.level.cols - 2 &&
          this.tiles[surfRow]?.[maxC + 1] === TileType.SOLID &&
          this.tiles[airRow]?.[maxC + 1] !== TileType.SOLID
        ) {
          maxC++;
        }
        const subY = surfY + surf * 8;
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'dredge',
          x: cx,
          y: subY,
          baseX: cx,
          baseY: subY,
          floorY: surfY,
          radius: 26,
          vx: -200,
          facing: -1,
          rotation: rot,
          surface: surf,
          homeMinX: Math.min(cx - 48, minC * TILE_SIZE + 34),
          homeMaxX: Math.max(cx + 48, (maxC + 1) * TILE_SIZE - 34),
          state: 'swim',
          timer: 1.25,
          dredgeAngle: Math.PI,
          dredgeFlipY: surf > 0 ? -1 : 1,
          dredgeSurfaceY: surfY,
          dredgeOppSurfaceY: oppSurfY,
          dredgeTelegraphX: cx,
          dredgeMineTimer: 1.8,
        }));
        break;
      }
      case 'boss': {
        // Find arena floor beneath Ω-01 Sentinel Prime
        let arenaFloorY = (this.level.rows - 2) * TILE_SIZE;
        for (let r = e.row; r < this.level.rows; r++) {
          if (this.tiles[r][e.col] === TileType.SOLID) {
            arenaFloorY = r * TILE_SIZE;
            break;
          }
        }
        this.enemies.push(this.makeEnemy({
          id: e.id,
          kind: 'boss',
          hp: 6,
          maxHp: 6,
          x: cx,
          y: cy,
          baseX: cx,
          baseY: cy,
          floorY: arenaFloorY,
          radius: 48,
          state: 'active',
          timer: 1.75,
          beamAngle: Math.PI * 0.5,
          beamSweepDir: 1,
        }));
        break;
      }
    }
  }

  this.enemyStarts = structuredClone(this.enemies);
  if (worldOpts?.roomDelta?.defeatedBoss) {
    this.enemies = this.enemies.filter((en) => en.kind !== 'boss');
  }

  if (worldOpts?.entryEdge && worldOpts.entryGlobalX !== undefined && worldOpts.entryGlobalY !== undefined) {
    const localX = worldOpts.entryGlobalX - this.worldCol * TILE_SIZE;
    const localY = worldOpts.entryGlobalY - this.worldRow * TILE_SIZE;
    let spawnX = clamp(localX, -14, this.level.cols * TILE_SIZE + 14);
    let spawnY = clamp(localY, -14, this.level.rows * TILE_SIZE + 14);

    // Safety nudge out of solid step ONLY if the exact landing cell inside the neighbor is solid
    const checkCol = clamp(Math.floor(spawnX / TILE_SIZE), 0, this.level.cols - 1);
    const checkRow = clamp(Math.floor(spawnY / TILE_SIZE), 0, this.level.rows - 1);
    if (this.isTileSolid(checkCol, checkRow, false)) {
      for (let d = 1; d <= 3; d++) {
        if (checkRow - d >= 1 && !this.isTileSolid(checkCol, checkRow - d, false)) {
          spawnY = (checkRow - d + 0.5) * TILE_SIZE;
          break;
        }
        if (checkRow + d < this.level.rows - 1 && !this.isTileSolid(checkCol, checkRow + d, false)) {
          spawnY = (checkRow + d + 0.5) * TILE_SIZE;
          break;
        }
      }
    }

    this.spawnPoint = { x: spawnX, y: spawnY };
    this.entryEdgeSuppress = worldOpts.entryEdge;
    this.doorTransitionCd = 0.08;
  }

  if (worldOpts?.multiplayer) {
    this.mpMode = worldOpts.multiplayer.mode;
    this.playerSlots = worldOpts.multiplayer.slots.map((s) => ({ ...s }));
    this.solidPlayers = worldOpts.multiplayer.solidPlayers;
    this.chainedPlayers = Boolean(worldOpts.multiplayer.chainedPlayers);
  } else if (fullReset && worldOpts !== undefined) {
    this.mpMode = 'none';
    this.playerSlots = [];
    this.solidPlayers = false;
    this.chainedPlayers = false;
  }
  this.raceLastWinner = null;
  this.raceRoomNumber = 1;
  this.raceAwardedRegions = new Set<string>(this.currentRegionId ? [this.currentRegionId] : []);

  const slots = this.playerSlots.length > 0 ? this.playerSlots : [];
  const pCount = slots.length >= 2 ? slots.length : 1;
  this._activePlayerIdx = 0;
  this.players = [];
  for (let pi = 0; pi < pCount; pi++) {
    const colHex =
      slots[pi]?.colorHex ??
      ['#ff4d5a', '#ff9429', '#ffe033', '#2ee56e', '#22e6f0', '#4f8cff', '#b366ff', '#ff66c4'][pi] ??
      '#2ee56e';
    const pl = this.createInitialPlayer(pi, colHex);
    const customPad = this.mpSpawnPoints[pi + 1];
    if (customPad) {
      pl.x = customPad.x;
      pl.y = customPad.y;
      pl.prevX = customPad.x;
      pl.prevY = customPad.y;
    } else if (pCount > 1) {
      const step = Math.min(18, 72 / (pCount - 1));
      const stagger = (pi - (pCount - 1) * 0.5) * step;
      const candX = this.spawnPoint.x + stagger;
      const candRow = clamp(Math.floor(this.spawnPoint.y / TILE_SIZE), 0, this.level.rows - 1);
      const leftCol = clamp(Math.floor((candX - pl.w * 0.4) / TILE_SIZE), 0, this.level.cols - 1);
      const rightCol = clamp(Math.floor((candX + pl.w * 0.4) / TILE_SIZE), 0, this.level.cols - 1);
      if (!this.isTileSolid(leftCol, candRow, false) && !this.isTileSolid(rightCol, candRow, false)) {
        pl.x = candX;
        pl.prevX = candX;
      }
    }
    this.players.push(pl);
  }

  this.keysHeld = worldOpts?.carryOver?.keysHeld ?? 0;
  this.laserActive = true;
  this.anyPlateActive = false;
  this.outcome = 'none';
  this.defeatBeatTimer = 0;
  this.hitstop = 0;
  this.trauma = 0;
  if (worldOpts?.carryOver) {
    const co = worldOpts.carryOver;
    for (const pl of this.players) {
      if (co.maxHp !== undefined) pl.maxHp = co.maxHp;
      if (co.hp !== undefined) pl.hp = Math.max(1, Math.min(pl.maxHp, co.hp));
      if (co.vx !== undefined) pl.vx = co.vx;
      if (co.vy !== undefined) pl.vy = co.vy;
      if (co.gravDir !== undefined) {
        pl.gravDir = co.gravDir;
        pl.visualFlip = co.visualFlip ?? co.gravDir;
      }
      if (co.tiltAngle !== undefined) pl.tiltAngle = co.tiltAngle;
      if (co.facing !== undefined) pl.facing = co.facing;
      pl.invuln = 0.12;
    }
    if (co.score !== undefined) this.score = co.score;
    if (co.elapsedTime !== undefined) this.elapsedTime = co.elapsedTime;
    if (co.deaths !== undefined) this.deaths = co.deaths;
    if (co.fallen) this.fallen = co.fallen.map((f) => ({ ...f }));
  } else if (fullReset) {
    this.score = 0;
    this.deaths = 0;
    this.fallen = [];
    this.elapsedTime = 0;
  }

  if (worldOpts?.continuousWorld?.saveSpawnPx) {
    this.spawnPoint = { ...worldOpts.continuousWorld.saveSpawnPx };
    for (let pi = 0; pi < this.players.length; pi++) {
      const customPad = this.mpSpawnPoints[pi + 1];
      if (customPad) continue;
      const pl = this.players[pi];
      const stagger = this.players.length > 1 ? (pi - (this.players.length - 1) * 0.5) * 18 : 0;
      pl.x = this.spawnPoint.x + stagger;
      pl.y = this.spawnPoint.y;
      pl.prevX = pl.x;
      pl.prevY = pl.y;
    }
  }
  if (fullReset) {
    const actCps = this.checkpoints.filter((cp) => cp.active);
    if (actCps.length > 0) {
      const chosen = actCps[actCps.length - 1];
      this.lastCheckpointAnchor = { x: chosen.x, y: chosen.y - 25 };
    } else {
      this.lastCheckpointAnchor = null;
    }
  }
  for (const pl of this.players) {
    pl.safeRespawnPoint = { x: pl.x, y: pl.y, gravDir: pl.gravDir };
    pl.precisionAnchorPending = false;
    if (isSeamlessEntry && prevAntenna && prevAntenna.length === 4 && pl === this.player) {
      pl.antenna = prevAntenna.map((node) => ({
        x: node.x + dxOff,
        y: node.y + dyOff,
        ox: node.ox + dxOff,
        oy: node.oy + dyOff,
      }));
    } else {
      this.resetAntenna(pl);
    }
  }
  this.recomputeWiring();
  this.autoTileDirty = true;
  this.audio?.setZone(this.level.zone);
  if (
    isSeamlessEntry &&
    worldOpts?.entryCameraGlobalX !== undefined &&
    worldOpts?.entryCameraGlobalY !== undefined
  ) {
    this.camera.x = worldOpts.entryCameraGlobalX - this.worldCol * TILE_SIZE;
    this.camera.y = worldOpts.entryCameraGlobalY - this.worldRow * TILE_SIZE;
  } else {
    this.snapCamera();
  }
}

export function getZoneAtCell(this: GameSimulation, c: number, r: number): ZoneId {
  if (this.roomIndexGrid && c >= 0 && c < this.level.cols && r >= 0 && r < this.level.rows) {
    const rIdx = this.roomIndexGrid[r * this.level.cols + c];
    if (rIdx >= 0 && rIdx < this.continuousRegions.length) {
      return this.continuousRegions[rIdx].zone;
    }
  }
  return this.level.zone;
}

export function getRegionAtPixel(this: GameSimulation, x: number, y: number): ContinuousRoomRegion | null {
  if (this.continuousRegions.length === 0) return null;
  const c = clamp(Math.floor(x / TILE_SIZE), 0, this.level.cols - 1);
  const r = clamp(Math.floor(y / TILE_SIZE), 0, this.level.rows - 1);
  if (this.roomIndexGrid) {
    const idx = this.roomIndexGrid[r * this.level.cols + c];
    if (idx >= 0 && idx < this.continuousRegions.length) return this.continuousRegions[idx];
  }
  for (const reg of this.continuousRegions) {
    if (c >= reg.localCol0 && c < reg.localCol0 + reg.cols && r >= reg.localRow0 && r < reg.localRow0 + reg.rows) {
      return reg;
    }
  }
  return null;
}

/** Exports per-room persistent deltas across the entire compiled continuous open world. */
export function exportContinuousWorldDeltas(this: GameSimulation, prevDeltas: Record<string, RoomDeltaState> = {}): Record<string, RoomDeltaState> {
  if (this.continuousRegions.length === 0) {
    return { ...prevDeltas, [this.level.id]: this.exportRoomDelta() };
  }
  const out: Record<string, RoomDeltaState> = {};
  for (const reg of this.continuousRegions) {
    const prev = prevDeltas[reg.id];
    out[reg.id] = {
      brokenCrackCells: prev ? [...prev.brokenCrackCells] : [],
      unlockedKeyDoorCells: prev ? [...prev.unlockedKeyDoorCells] : [],
      activeSwitchCells: prev ? [...prev.activeSwitchCells] : [],
      switchBlockOn: this.switchBlockOn,
      collectedEntityIds: prev ? [...prev.collectedEntityIds] : [],
      ...(prev?.defeatedBoss ? { defeatedBoss: true } : {}),
    };
  }

  const pushUnique = (arr: number[], val: number): void => {
    if (!arr.includes(val)) arr.push(val);
  };

  const toRoomLocal = (globalIdx: number): { roomId: string; localIdx: number } | null => {
    const gx = globalIdx % this.level.cols;
    const gy = (globalIdx - gx) / this.level.cols;
    const rIdx = this.roomIndexGrid?.[globalIdx] ?? -1;
    if (rIdx < 0 || rIdx >= this.continuousRegions.length) return null;
    const reg = this.continuousRegions[rIdx];
    const lc = gx - reg.localCol0;
    const lr = gy - reg.localRow0;
    return { roomId: reg.id, localIdx: lr * reg.cols + lc };
  };

  for (const idx of this.brokenCrackCells) {
    const m = toRoomLocal(idx);
    if (m && out[m.roomId]) pushUnique(out[m.roomId].brokenCrackCells, m.localIdx);
  }
  for (const idx of this.unlockedKeyDoors) {
    const m = toRoomLocal(idx);
    if (m && out[m.roomId]) pushUnique(out[m.roomId].unlockedKeyDoorCells, m.localIdx);
  }
  for (const idx of this.activeSwitches) {
    const m = toRoomLocal(idx);
    if (m && out[m.roomId]) pushUnique(out[m.roomId].activeSwitchCells, m.localIdx);
  }
  for (const eid of this.collectedEntityIds) {
    const originRoom = this.entityOriginRoom[eid] ?? this.currentRegionId;
    if (originRoom && out[originRoom]) {
      const cleanId = eid.startsWith(`${originRoom}__`) ? eid.slice(originRoom.length + 2) : eid;
      if (!out[originRoom].collectedEntityIds.includes(cleanId)) {
        out[originRoom].collectedEntityIds.push(cleanId);
      }
    }
  }
  for (const en of this.enemies) {
    if (en.kind === 'boss' && !en.alive) {
      const originRoom = this.entityOriginRoom[en.id];
      if (originRoom && out[originRoom]) out[originRoom].defeatedBoss = true;
    }
  }
  return out;
}

/** Captures persistent world state changes made inside this room (broken CRACK walls, doors, items, switches). */
export function exportRoomDelta(this: GameSimulation): RoomDeltaState {
  const hasBossPlaced = this.level.entities.some((e) => e.kind === 'boss');
  const bossStillAlive = this.enemies.some((e) => e.kind === 'boss' && e.alive);
  return {
    brokenCrackCells: Array.from(this.brokenCrackCells),
    unlockedKeyDoorCells: Array.from(this.unlockedKeyDoors),
    activeSwitchCells: Array.from(this.activeSwitches),
    switchBlockOn: this.switchBlockOn,
    collectedEntityIds: Array.from(this.collectedEntityIds),
    ...(hasBossPlaced && !bossStillAlive ? { defeatedBoss: true } : {}),
  };
}

export function computeSafeBlinkerAnchors(this: GameSimulation, col: number, row: number): Array<{ x: number; y: number }> {
  const candidates: Array<[number, number]> = [
    [col, row],
    [col + 1, row + 3],
    [col - 1, row + 2],
    [col + 2, row],
    [col - 2, row],
  ];
  const valid: Array<{ x: number; y: number }> = [];
  for (const [c, r] of candidates) {
    if (c >= 1 && c < this.level.cols - 1 && r >= 1 && r < this.level.rows - 1) {
      const t = this.tiles[r][c];
      if (t === TileType.AIR || t === TileType.ANTIGRAV) {
        valid.push({ x: (c + 0.5) * TILE_SIZE, y: (r + 0.5) * TILE_SIZE });
      }
    }
    if (valid.length === 3) break;
  }
  if (valid.length === 0) {
    valid.push({ x: (col + 0.5) * TILE_SIZE, y: (row + 0.5) * TILE_SIZE });
  }
  return valid;
}

/** Smart Respawn [R]: resets player to last safe Celeste foothold AND restores undocked crates + crumble blocks + carried tubes */
export function smartRespawn(this: GameSimulation): void {
  if (this.outcome !== 'none') return;
  this.celesteRespawn = null;
  this.hackBolts = [];
  this.hackBeams = [];
  this.hackPowerNodes.clear();
  this.lensBeamHitSwitches.clear();
  this.lensBeamHitEnemies.clear();
  this.audio?.setDreamHum(false, true);
  this.audio?.setTeslaCurrent(false, true);
  const anchor = this.safeRespawnPoint ?? { x: this.spawnPoint.x, y: this.spawnPoint.y, gravDir: 1 as GravityDir };
  for (let pi = 0; pi < this.players.length; pi++) {
    const pl = this.players[pi];
    this.withPlayer(pl, () => {
      this.returnCarriedTubeToOrigin();
      pl.hackedEnemyId = null;
      pl.hackBattery = 0;
      pl.hackLinkVisualTimer = 0;
      pl.hackBodyDanger = false;
      pl.hackCandidateId = null;
      pl.bubbleRespawn = null;
      const stagger = this.players.length > 1 ? (pi - (this.players.length - 1) * 0.5) * 16 : 0;
      pl.x = anchor.x + stagger;
      pl.y = anchor.y;
      pl.vx = 0;
      pl.stride = WALK_SPEED;
      pl.vy = 0;
      pl.gravDir = anchor.gravDir;
      pl.visualFlip = anchor.gravDir;
      pl.dashTimer = 0;
      pl.dashCd = 0;
      pl.dashBuf = 0;
      pl.slamming = false;
      pl.inDreamBlock = false;
      pl.wallSlideDir = 0;
      pl.wallCoyoteTimer = 0;
      pl.wallCoyoteDir = 0;
      pl.wallJumpLockTimer = 0;
      pl.lastWallJumpDir = 0;
      pl.airDashUsed = false;
      pl.pogoAnimTimer = 0;
      pl.pogoGraceTimer = 0;
      pl.bunnyHopTimer = 0;
      pl.bunnyHopVx = 0;
      pl.bumperCd = 0;
      pl.chronoSnapCd = 0;
      pl.laserGrindTimer = 0;
      pl.laserGrindAxis = null;
      pl.grappleActive = null;
      pl.teslaSurf = null;
      pl.teslaExitCd = 0;
      pl.chronoAnchor = null;
      pl.kineticWave = null;
      this.resetStars(pl);
      this.resetGrapple(pl);
      pl.slingshotTimer = 0;
      pl.slingshotTargetId = null;
      pl.slingshotTrail = [];
      pl.prevX = pl.x;
      pl.prevY = pl.y;
      pl.dropThroughTimer = 0;
      pl.inZeroG = false;
      pl.inHorizonZeroG = false;
      pl.horizonInverted = false;
      pl.invuln = 0.85;
      this.resetAntenna(pl);
    });
  }
  this.cameraFocusX = anchor.x;
  this.cameraFocusY = anchor.y;
  this.cameraLookX = 0;
  this.cameraLookY = 0;
  this.cameraLookHoldTimer = 0;

  for (const c of this.crates) {
    if (!c.dockedPlateId) {
      c.x = c.startX;
      c.y = c.startY;
      c.vx = 0;
      c.vy = 0;
    }
  }
  for (const cr of this.crumbles) {
    cr.state = 'solid';
    cr.timer = 0;
    cr.offsetY = 0;
  }
  for (const gb of this.glassBlocks) {
    gb.state = 'solid';
    gb.timer = 0;
  }
  for (const dc of this.dashCrystals) {
    dc.active = true;
    dc.respawnTimer = 0;
  }
  for (const zt of this.zipTracks) {
    zt.state = 'idle';
    zt.progress = 0;
    zt.pauseTimer = 0;
    zt.x = zt.startX;
    zt.y = zt.startY;
    zt.prevX = zt.startX;
    zt.prevY = zt.startY;
  }
  for (const col of this.collectibles) {
    if (!col.collected) {
      col.carriedByEnemyId = null;
      col.deliveringToPlayer = false;
      col.x = col.originX;
      col.y = col.originY;
    }
  }
  this.projectiles = [];
  this.enemyWaves = [];
  this.showToast('Position sûre réinitialisée (caisses & dalles restaurées)');
}

/** Breath of the Wild Fast-Travel Warp directly to an activated Checkpoint Balise */
export function fastTravelToPoint(this: GameSimulation, localX: number, localY: number, label?: string): void {
  if (this.outcome !== 'none') return;
  const theme = ZONES[this.level.zone];
  this.celesteRespawn = null;
  for (let pi = 0; pi < this.players.length; pi++) {
    const pl = this.players[pi];
    this.withPlayer(pl, () => {
      if (pl.hackedEnemyId !== null) this.ejectHack('manual');
      this.returnCarriedTubeToOrigin();
      const stagger = this.players.length > 1 ? (pi - (this.players.length - 1) * 0.5) * 16 : 0;
      pl.bubbleRespawn = null;
      pl.x = localX + stagger;
      pl.y = localY;
      pl.prevX = pl.x;
      pl.prevY = pl.y;
      pl.vx = 0;
      pl.stride = WALK_SPEED;
      pl.vy = 0;
      pl.gravDir = 1;
      pl.visualFlip = 1;
      pl.dashTimer = 0;
      pl.inZeroG = false;
      pl.inHorizonZeroG = false;
      pl.horizonInverted = false;
      pl.hp = pl.maxHp;
      pl.invuln = 1.0;
      pl.safeRespawnPoint = { x: pl.x, y: pl.y, gravDir: 1 };
      this.resetAntenna(pl);
    });
  }
  this.lastCheckpointAnchor = { x: localX, y: localY };
  this.projectiles = [];
  this.enemyWaves = [];

  if (this.continuousRegions.length > 0) {
    const reg = this.getRegionAtPixel(localX, localY);
    if (reg) {
      this.currentRegionId = reg.id;
      this.visitedRegionIds.add(reg.id);
      this.level.name = reg.name;
      this.level.hint = reg.hint;
      this.level.zone = reg.zone;
      this.audio?.setZone(reg.zone);
    }
  }
  this.smoothCamBounds = null;
  this.cameraFocusX = localX;
  this.cameraFocusY = localY;
  this.cameraLookX = 0;
  this.cameraLookY = 0;
  this.cameraLookHoldTimer = 0;
  this.camera.x = clamp(localX - this.camera.w * 0.5, 0, Math.max(0, this.level.cols * TILE_SIZE - this.camera.w));
  this.camera.y = clamp(localY - this.camera.h * 0.52, 0, Math.max(0, this.level.rows * TILE_SIZE - this.camera.h));

  this.botwWarpTimer = 0.65;
  this.addShockwave(localX, localY, 175, '#38f9d7', 460);
  this.spawnParticles(localX, localY, 32, '#38f9d7', 230, 0.58, 3.8, -120);
  this.spawnParticles(localX, localY, 16, theme.accent, 160, 0.45, 3.2, -90);
  this.audio?.fastTravelWarp();
  this.showToast(label ? t('toast.warpTo', { room: label }) : t('toast.warp'));
}

export function triggerCelesteRespawn(this: GameSimulation, restoreFullHp: boolean, returnToCheckpoint = false, targetPlayer?: PlayerState): void {
  const theme = ZONES[this.level.zone];
  const p = targetPlayer ?? this.player;
  this.withPlayer(p, () => {
    this.returnCarriedTubeToOrigin();
    this.deaths++;
    this.wipes++;
    p.deaths++;
    this.sitDown(p.x, p.y);
    p.vx = 0;
    p.stride = WALK_SPEED;
    p.vy = 0;
    p.dashTimer = 0;
    p.slingshotTimer = 0;
    p.slingshotTargetId = null;
    p.slingshotTrail = [];
    p.dropThroughTimer = 0;
    p.invuln = 0.95;
  });
  this.audio?.setThrusterHum(false);
  this.audio?.setDreamHum(false, true);
  this.audio?.setTeslaCurrent(false, true);
  this.audio?.celesteDeath();
  this.addShockwave(p.x, p.y, 135, theme.danger, 440);
  this.spawnParticles(p.x, p.y, 26, theme.danger, 260, 0.45, 3.8, 0);
  this.spawnParticles(p.x, p.y, 14, '#ffffff', 220, 0.35, 3.0, 0);
  this.spawnParticles(p.x, p.y, 10, '#dfeaff', 240, 0.6, 3.6, 520 * p.gravDir, 'shard');
  this.chromaticFlash = Math.max(this.chromaticFlash, 0.7);
  this.pushFx('death', p.x, p.y, p.gravDir, theme.danger);

  const anchor = returnToCheckpoint
    ? { ...(this.lastCheckpointAnchor ?? this.spawnPoint), gravDir: 1 as GravityDir }
    : (this.safeRespawnPoint ?? { x: this.spawnPoint.x, y: this.spawnPoint.y, gravDir: 1 as GravityDir });
  this.celesteRespawn = {
    phase: 'burst',
    // A 50 ms freeze frame (Nova drawn white at the point of death) before the burst starts.
    timer: -0.05,
    duration: returnToCheckpoint ? 0.36 : 0.22,
    deathX: p.x,
    deathY: p.y,
    targetX: anchor.x,
    targetY: anchor.y,
    targetGravDir: anchor.gravDir,
    restoreFullHp,
    returnToCheckpoint,
    wipeDir: p.facing >= 0 ? 1 : -1,
    expectPx: p.x,
    expectPy: p.y,
    color: returnToCheckpoint ? '#38f9d7' : theme.accent,
  };
}
