import { GravityAudioEngine } from './audio';
import { cloneLevel, ensureRotationsGrid } from './levelSchema';
import { CONVEYOR_BASE_SPEED, CONVEYOR_CRATE_FACTOR } from './conveyors';
import {
  AbilityKey,
  CompiledContinuousWorld,
  ContinuousRoomRegion,
  EdgeDirection,
  EdgeNeighborRoom,
  Feeling,
  FootstepMaterial,
  GravityDir,
  HudPlayerBadge,
  HudSnapshot,
  LevelAbilities,
  FREEZE_RADIUS,
  LevelData,
  MultiplayerMode,
  PlayerSlotConfig,
  RoomDeltaState,
  RoomTransitionRequest,
  Rotation,
  StoryProp,
  TILE_SIZE,
  TileType,
  WireType,
  ZoneId,
  ZONES,
} from './types';
import type { GhostPose } from './ghosts';
import { findSeamlessTargetAtEdge } from './worldSchema';
import { isCarryableWire } from './wiring';
import {
  HorizonTideBladeState,
  LatticeRelayJumpState,
  LatticeShardState,
  LatticeTetherLink,
  TetherNodeState,
  TetherRibbonState,
  TetherWhipState,
} from './enemyRendererNew';
import {
  DredgeCrossBlastState,
  DredgeMineState,
  DredgeSplashState,
  GlaiveBoomerangState,
  GlaiveDartState,
  PendulumShockwaveState,
  PendulumSteamWisp,
  PendulumVeilPoint,
  ShooterBoltState,
  ShooterMistState,
  ShooterRingState,
} from './enemyRendererWave2';
import { clamp } from './simulation/helpers';
import { cadence, runAmount, stepStride, WALK_SPEED } from './simulation/stride';
import { sectorLabel, t } from './i18n';
import { attachMethods, type MethodsOf } from './mixin';
import * as levelLoadingMethods from './simulation/levelLoading';
import * as effectsMethods from './simulation/effects';
import * as playerActionsMethods from './simulation/playerActions';
import * as hackMethods from './simulation/hack';
import * as tubesMethods from './simulation/tubes';
import * as worldMechanicsMethods from './simulation/worldMechanics';
import * as orbitMethods from './simulation/orbit';
import type { OrbitState } from './simulation/orbit';
import * as grappleMethods from './simulation/grapple';
import type { GrappleState } from './simulation/grapple';
import * as collisionMethods from './simulation/collision';
import * as enemiesMethods from './simulation/enemies';
import * as precisionMethods from './simulation/precision';
import * as sidesMethods from './simulation/sides';
import * as fallenMethods from './simulation/fallen';
import type { Fallen } from './simulation/fallen';
import * as chaseMethods from './simulation/chase';
import type { Chase } from './simulation/chase';
import * as critterMethods from './simulation/critters';
import type { Critter } from './simulation/critters';
import * as duelMethods from './simulation/duels';
import type { Duel } from './simulation/duels';
import type { WorldSide } from './simulation/sides';
import * as multiplayerMethods from './simulation/multiplayer';
import {
  evaluateSyncPlates,
  stepSoloEchoTwin,
  type CoopEchoTwin,
} from './simulation/coopMechanics';

export const MAX_PARTICLES = 400;

/** Seconds left on Cryo / Slow Time at which a warning tick plays (the last two are urgent). */
const WARN_TICK_MARKS = [1.55, 1.05, 0.6, 0.25];

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpHeld: boolean;
  dashHeld?: boolean;
  magnetAttract?: boolean;
  magnetRepel?: boolean;
}

export type ParticleKind = 'square' | 'spark' | 'circle' | 'smoke' | 'shard' | 'bubble' | 'droplet';

export interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  grav: number;
  kind: ParticleKind;
  drag: number;
  rot: number;
  vrot: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface WaterSplash {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

export interface EnemyDebris {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  w: number;
  h: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface SwitchLinkPulse {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
  t: number;
  dur: number;
}

export interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  speed: number;
  alpha: number;
}

export interface Afterimage {
  x: number;
  y: number;
  facing: number;
  flip: number;
  tilt: number;
  alpha: number;
  tint?: string;
  /** Whose it is, for the drawing. */
  player?: number;
}

export interface VerletNode {
  x: number;
  y: number;
  ox: number;
  oy: number;
}

export interface CarriedTubeState {
  wireType: WireType;
  rotation: Rotation;
  originCol: number;
  originRow: number;
  originRot: Rotation;
  viaMouse?: boolean;
  charge?: number;
}

export interface TubeGhostState {
  col: number;
  row: number;
  valid: boolean;
  alignedMask: number;
  wouldEnergize: boolean;
}

export interface EnemyShockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  speed: number;
  alpha: number;
  pushForce: number;
  lethal?: boolean;
  floorOnly?: boolean;
  dirX?: number;
}

export interface DashCrystalEntity {
  id: string;
  x: number;
  y: number;
  active: boolean;
  respawnTimer: number;
  phase: number;
  /** 'dash' refills the air dash; 'gravity' (violet) grants one gravity-flip charge in precision mode. */
  kind: 'dash' | 'gravity';
}

/** One side of an airlock between two chapters (regions of different zones) in a precision world. */
export interface PortalSeamSide {
  x: number;
  y0: number;
  y1: number;
  side: 'left' | 'right';
  zone: ZoneId;
  regionId: string;
}

export interface PortalSeamPair {
  a: PortalSeamSide;
  b: PortalSeamSide;
}

/** Short-lived gameplay event for screen-space juice (flip, crystal, death) and controller rumble. */
export type FxEventKind = 'flip' | 'turn' | 'crystal' | 'death';
export interface FxEvent {
  kind: FxEventKind;
  x: number;
  y: number;
  t0: number;
  dir: number;
  color: string;
}

export type HapticKind = FxEventKind | 'dash' | 'bounce' | 'land' | 'dashDenied';

export interface AssistSettings {
  infiniteDash: boolean;
  infiniteFlip: boolean;
  invincible: boolean;
}

export interface ZipTrackEntity {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  w: number;
  h: number;
  rotation: Rotation;
  state: 'idle' | 'zip' | 'pause' | 'return';
  progress: number;
  pauseTimer: number;
  /** A boat rather than a block on a rail: px per second. It rocks, and comes back for whoever stayed ashore. */
  sail?: number;
  craft?: 'balloon';
  /** For how long nobody has been aboard. */
  empty?: number;
}

export interface GrappleNodeEntity {
  id: string;
  x: number;
  y: number;
  activeFlash: number;
  phase: number;
  /** 0 = hook, 1 = swing anchor; +2 = starts from the other end of its rail (simulation/grapple.ts). */
  rotation: Rotation;
  /** On a rail: centre, half its length in pixels (0 = fixed), and speed. */
  baseX: number;
  amp: number;
  speed: number;
}

export interface GlassBlock {
  col: number;
  row: number;
  state: 'solid' | 'cracking' | 'shattered';
  timer: number;
}

export interface CryoPistonState {
  col: number;
  row: number;
  rot: Rotation;
  maxCells: number;
  extProg: number;
}

export interface TeslaSurfState {
  curCol: number;
  curRow: number;
  prevCol: number;
  prevRow: number;
  targetCol: number;
  targetRow: number;
  dirX: number;
  dirY: number;
  trail: Array<{ x: number; y: number }>;
}

export interface ChronoAnchorState {
  x: number;
  y: number;
  facing: 1 | -1;
  gravDir: GravityDir;
  timer: number;
  maxTimer: number;
}

export interface KineticWaveState {
  vx: number;
  vy: number;
  timer: number;
  maxTimer: number;
  sourceIdx: number;
  cooldown: number;
}

export interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  gravDir: GravityDir;
  visualFlip: number;
  inZeroG: boolean;
  thrusterOn: boolean;
  thrustX: number;
  thrustY: number;
  tiltAngle: number;
  shadowBlend: number;
  grounded: boolean;
  wasGrounded: boolean;
  onSurface: 'normal' | 'ice' | 'sticky';
  coyote: number;
  jumpBuf: number;
  dropThroughTimer: number;
  dashTimer: number;
  dashCd: number;
  dashBuf: number;
  /** Celeste-style: one air dash until grounded, a crystal, a bumper or a pogo refills it. */
  airDashUsed: boolean;
  /** Outside precision mode: one gravity flip per airtime. */
  airFlipUsed: boolean;
  /** Precision mode: gravity flips are borrowed from violet crystals (0 or 1). */
  gravCharge: number;
  flipDeniedTimer: number;
  gravPickupLock: number;
  dashDirX: number;
  dashDirY: number;
  flipCd: number;
  freezeCd: number;
  freezeTimer: number;
  /** Tiles frozen by this player's presses of E during her freeze; they stay frozen until it ends (keys: frozenCellKey). */
  frozenCells: Set<number>;
  /** Where she stood at each press during the current freeze: centres of the circles that were frozen. */
  freezeCenters: Array<{ x: number; y: number }>;
  /** Centre of the latest press, and the seconds left of its circle flashing on screen. */
  freezeX: number;
  freezeY: number;
  freezeFlash: number;
  slowCd: number;
  slowTimer: number;
  airJumpsLeft: number;
  magnetMode: 'off' | 'attract' | 'repel';
  magnetTarget: { x: number; y: number } | null;
  hp: number;
  maxHp: number;
  invuln: number;
  hitFlash: number;
  runCycle: number;
  /** The speed her legs have worked up to on the ground, and the way she was going. */
  stride: number;
  strideDir: number;
  state: 'idle' | 'run' | 'jump' | 'fall' | 'dash' | 'zerog';
  sx: number;
  sy: number;
  svx: number;
  svy: number;
  antenna: VerletNode[];
  nearSwitchIdx: number | null;
  nearTubeIdx: number | null;
  carriedTube: CarriedTubeState | null;
  tubeGhost: TubeGhostState | null;
  mouseDragCell: { col: number; row: number } | null;
  // Previous frame position (tunneling-proof cord cut) + Z-22 Horizon Slingshot & Zero-G
  prevX: number;
  prevY: number;
  slingshotTimer: number;
  slingshotTargetId: string | null;
  slingshotTrail: Array<{ x: number; y: number }>;
  inHorizonZeroG: boolean;
  horizonInverted: boolean;
  bounceLockTimer: number;
  airMomentumTimer: number;
  /** Her speed above a run comes from a belt or a moving platform: it eases back to a run at landing. */
  beltCarry: boolean;
  /** Her speed above a run comes from a wind stream: kept once she leaves it, easing back on the ground. */
  windCarry: boolean;
  wallSlideDir: -1 | 0 | 1;
  wallCoyoteTimer: number;
  wallCoyoteDir: -1 | 0 | 1;
  wallJumpLockTimer: number;
  /** Side of the last wall jump; the same wall can't be jumped from again until grounded. */
  lastWallJumpDir: -1 | 0 | 1;
  inDreamBlock: boolean;
  slamming: boolean;
  pogoAnimTimer: number;
  pogoGraceTimer: number;
  bunnyHopTimer: number;
  bunnyHopVx: number;
  bumperCd: number;
  ridingPlatVx: number;
  ridingPlatVy: number;
  portalCd: number;
  /** Per portal loop (see portalGroupKey): the world time until which it does not take her again. */
  portalBusy?: Record<string, number>;
  underfootMaterial: FootstepMaterial;
  jumpAnimTimer: number;
  doubleJumpAnimTimer: number;
  pushingCrate: boolean;
  skidding: boolean;
  inWater: boolean;
  chronoSnapCd: number;
  laserGrindTimer: number;
  laserGrindAxis: 'h' | 'v' | null;
  // Multiplayer & per-player scoped runtime state
  playerIndex: number;
  colorHex: string;
  deaths: number;
  raceRoomWins: number;
  raceFinishTime: number | null;
  bubbleRespawn: {
    timer: number;
    grace: number;
    targetX: number;
    targetY: number;
    restoreFullHp: boolean;
    catchup?: boolean;
  } | null;
  switchContact: boolean;
  inCurtain: boolean;
  lastDashBreakTime: number;
  teslaSurf: TeslaSurfState | null;
  teslaExitCd: number;
  /** Jumped from Mag-Grip: no run-up in the air until she lands. */
  glueJump: boolean;
  /** Last stood on Mag-Grip (kept in the air, for a jump right off its edge). */
  glueGround: boolean;
  grappleActive: GrappleState | null;
  /** Anchors used since she last stood on the ground, and seconds C pressed too early is still remembered. */
  grappleSpent: string[];
  grappleBuf: number;
  /** X was held at the last step (X fires the grapple once per press). */
  grappleKeyHeld: boolean;
  chronoAnchor: ChronoAnchorState | null;
  kineticWave: KineticWaveState | null;
  /** Circling a star; orbitCd and lastStar: the one she has just left does not catch her at once. */
  orbit: OrbitState | null;
  orbitCd: number;
  lastStar: number;
  safeRespawnPoint: { x: number; y: number; gravDir: GravityDir };
  precisionAnchorPending: boolean;
  anchorGravCharge: number;
  anchorSwitchOn: boolean;
  anchorSide: WorldSide;
  readableStoryId: string | null;
  readUpHeld: boolean;
  windGustCd: number;
  windStreamPrev: boolean;
  fallPeakVy: number;
  lowHpSmokeCd: number;
  prevSlowActive: boolean;
  prevFreezeActive: boolean;
  laserGrindSfxCd: number;
  hackedEnemyId: string | null;
  hackBattery: number;
  hackCooldown: number;
  hackActionCd: number;
  hackLinkVisualTimer: number;
  hackBodyDanger: boolean;
  hackCandidateId: string | null;
}

export interface CrateEntity {
  id: string;
  floating: boolean;
  startX: number;
  startY: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  dockedPlateId: string | null;
  bobPhase: number;
  portalCd: number;
  /** Per portal loop (see portalGroupKey): the world time until which it does not take her again. */
  portalBusy?: Record<string, number>;
}

export interface PlateEntity {
  id: string;
  col: number;
  row: number;
  rotation: Rotation;
  pressed: boolean;
  latchedByCrate: boolean;
  /** Configured hold duration in solo mode (seconds). Ignored in 2+ player co-op. */
  soloHoldSec?: number;
  /** Remaining solo holographic echo hold timer (seconds). */
  echoTimer: number;
  /** Group identifier for synchronized multi-player plates. */
  syncGroup?: string;
}

export interface MovingPlatform {
  id: string;
  axis: 'h' | 'v' | 'arc';
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  w: number;
  h: number;
  baseX: number;
  baseY: number;
  ampX: number;
  ampY: number;
  speed: number;
  phase: number;
  arcRadiusPx?: number;
  trapeze?: boolean;
  arcHalfRad?: number;
  arcCenterAngle?: number;
  arcFullCircle?: boolean;
}

export interface CrumbleBlock {
  col: number;
  row: number;
  state: 'solid' | 'shaking' | 'fallen';
  timer: number;
  offsetY: number;
}

export interface EnemyEntity {
  id: string;
  kind:
    | 'sentinel'
    | 'drone'
    | 'turret'
    | 'jumper'
    | 'shield'
    | 'blinker'
    | 'shooter'
    | 'parasite'
    | 'alarm'
    | 'magnet'
    | 'manta'
    | 'cutter'
    | 'lens'
    | 'coil'
    | 'tether'
    | 'lattice'
    | 'horizon'
    | 'pendulum'
    | 'glaive'
    | 'dredge'
    | 'boss';
  alive: boolean;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  koTimer: number; // 0.36s KO dissolve / knockback arc
  hitFlash: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseX: number;
  baseY: number;
  floorY: number;
  radius: number;
  facing: 1 | -1;
  state:
    | 'active'
    | 'idle'
    | 'telegraph'
    | 'cooldown'
    | 'charge'
    | 'air'
    | 'land'
    | 'guard'
    | 'lock'
    | 'burst'
    | 'alarm'
    | 'attract'
    | 'repulse'
    | 'swim'
    | 'breach'
    | 'cooling'
    | 'beam_tele'
    | 'beam'
    | 'slam_rise'
    | 'slam'
    | 'overheat'
    | 'arm'
    | 'slash'
    | 'align'
    | 'fire'
    | 'coil'
    | 'strike'
    | 'anchored'
    | 'tired'
    | 'rest'
    | 'turn'
    | 'swing'
    | 'pylon_tele'
    | 'pylon_barrage'
    | 'ready'
    | 'windup'
    | 'guiding';
  timer: number;
  /** Seconds of cold left on it: it does nothing, hurts nobody and breaks at the first dash. */
  frozenLeft: number;
  fireCooldown: number;
  chargeAmt: number;
  scaleX: number;
  scaleY: number;
  turnDelayTimer: number;
  aegisPower: number;
  blockRipple: number;
  blockFlash: number;
  shieldBulwarkTimer: number;
  shieldParryTimer: number;
  vulnTimer: number;
  recoil: number;
  launchRibbonAlpha: number;
  anchors: Array<{ x: number; y: number }>;
  anchorIdx: number;
  nextAnchorIdx: number;
  aimAngle: number;
  rotation: Rotation;
  // Extended state for A-10 Alarm, M-11 Magnet, H-12 Manta, Ω-01 Sentinel Prime
  shellOpen: number;
  wingSpread: number;
  rotorAngle: number;
  ringAngle2: number;
  waveTimer: number;
  spine: Array<{ x: number; y: number }>;
  breachTarget: { x: number; y: number; startX: number; startY: number } | null;
  homeMinX: number;
  homeMaxX: number;
  waterSurfaceY: number;
  beamAngle: number;
  beamSweepDir: number;
  beamActive: boolean;
  beamTelegraph: boolean;
  pylonSpread: number;
  overdrive: boolean;
  attackToggle: number;
  bossComboLeft: number;
  bossPylonTargets: Array<{ x: number; y: number; aimAngle: number; locked: boolean }>;
  bossBeamBounce: boolean;
  bossAnchorX: number;
  // Extended state for C-13 Cutter, L-14 Lens, W-15 Coil
  surface: 1 | -1;
  bladeAngle: number;
  bladeSpeed: number;
  bladeSpread: number;
  ribbon: Array<{ x: number; y: number }>;
  slashTarget: { x: number; y: number; surf: 1 | -1 } | null;
  mirrors: Array<{ x: number; y: number; tx: number; ty: number; rot: number; glow: number; locked: boolean }>;
  beamSegments: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  patternIndex: number;
  coilSegs: Array<{ x: number; y: number; ang: number }>;
  anchorPoint: { x: number; y: number; nx: number; ny: number } | null;
  strikeAngle: number;
  strikeTarget: { x: number; y: number } | null;
  aimLocked: boolean;
  // Extended state for X-16 Tether, F-21 Lattice, Z-22 Horizon
  tetherNodes: TetherNodeState[];
  tetherCordActive: boolean;
  tetherTension: number;
  tetherCutDur: number;
  tetherWhips: TetherWhipState[];
  tetherSweepRibbon: TetherRibbonState | null;
  tetherCutStartA: { x: number; y: number } | null;
  tetherCutStartB: { x: number; y: number } | null;
  tetherCutEndA: { x: number; y: number } | null;
  tetherCutEndB: { x: number; y: number } | null;
  tetherWaveProg: number;
  tetherWaveFrom: number;
  latticeShards: LatticeShardState[];
  latticeRelayIdx: number;
  latticeRelayTimer: number;
  latticeJump: LatticeRelayJumpState | null;
  latticeFormation: 'DIAMOND' | 'WALL' | 'PINCER' | 'APEX';
  latticePhase: 'orbit' | 'telegraph' | 'strike';
  latticeStrikeDur: number;
  latticeTethers: LatticeTetherLink[];
  horizonFieldR: number;
  horizonGateAngle: number;
  horizonGateHalfSpan: number;
  horizonOuterRot: number;
  horizonInnerRot: number;
  horizonRingExpand: number;
  horizonInvertedTimer: number;
  horizonTelegraphProg: number;
  horizonSlingshotFlash: number;
  horizonGateLockedTimer: number;
  horizonGateDir: 1 | -1;
  horizonTargetX: number;
  horizonTargetY: number;
  horizonBlades: HorizonTideBladeState[];
  // Tactical alert broadcast (Unit A-10 Alarm -> nearby units)
  alertedTimer: number;
  alertFlashTimer: number;
  alertTargetX: number;
  alertTargetY: number;
  alarmRelayTargets: Array<{ x: number; y: number }>;
  // Extended state for V-18 Pendulum, R-29 Glaive, D-30 Dredge
  pendCeilY: number;
  pendPivotY: number;
  pendRailMinX: number;
  pendRailMaxX: number;
  pendBaseArmLen: number;
  pendTargetArmLen: number;
  pendArmStretch: number;
  pendArmStretchVel: number;
  pendTheta: number;
  pendOmega: number;
  pendTorsionBend: number;
  pendSweepDir: 1 | -1;
  pendZenithDur: number;
  pendNadirTriggered: boolean;
  pendCowlLift: number;
  pendCowlVel: number;
  pendClutchDrop: number;
  pendClutchVel: number;
  pendCoreExposure: number;
  pendOpticTrack: number;
  pendOpticTight: number;
  pendPivotOx: number;
  pendPivotOy: number;
  pendPivotOvx: number;
  pendPivotOvy: number;
  pendPivotRipple: number;
  pendBobRipple: number;
  pendBobVib: number;
  pendPerturbTimer: number;
  pendChromaticTimer: number;
  pendShiver: number;
  pendSteamCd: number;
  pendAttackCd: number;
  pendSweepVeil: PendulumVeilPoint[];
  pendShockwaves: PendulumShockwaveState[];
  pendSteamWisps: PendulumSteamWisp[];
  glaiveArmed: boolean;
  glaiveCradleSpread: number;
  glaiveCradleVel: number;
  glaiveLean: number;
  glaiveLeanVel: number;
  glaiveLookY: number;
  glaiveCharge: number;
  glaiveCritFlash: number;
  glaiveRepositionDone: boolean;
  glaiveDartTimer: number;
  glaiveBoomerangs: GlaiveBoomerangState[];
  glaiveDarts: GlaiveDartState[];
  dredgeAngle: number;
  dredgeFlipY: 1 | -1;
  dredgeSurfaceY: number;
  dredgeOppSurfaceY: number | null;
  dredgeTailWag: number;
  dredgeTailVel: number;
  dredgeFinFlare: number;
  dredgeFinVel: number;
  dredgeBreachChainLeft: number;
  dredgeTelegraphX: number;
  dredgeTelegraphMax: number;
  dredgeFreezeTimer: number;
  dredgeFreezeMax: number;
  dredgeSlamDirY: 1 | -1;
  dredgeMineTimer: number;
  dredgeCritFlash: number;
  dredgeTrail: Array<{ x: number; y: number }>;
  dredgeMines: DredgeMineState[];
  dredgeSplashWaves: DredgeSplashState[];
  dredgeCrossBlasts: DredgeCrossBlastState[];
  shooterHoverY: number;
  shooterHoverVel: number;
  shooterBodyPitch: number;
  shooterBodyPitchVel: number;
  shooterAimPitch: number;
  shooterAimPitchTarget: number;
  shooterKnockVx: number;
  shooterShellSplit: number;
  shooterShellSplitVel: number;
  shooterRailRecoil: [number, number, number];
  shooterRailRecoilVel: [number, number, number];
  shooterRailSpread: number;
  shooterRailSpreadVel: number;
  shooterRailEnergy: number;
  shooterRailFlash: [number, number, number];
  shooterBurstStep: number;
  shooterBurstTimer: number;
  shooterCoolingTimer: number;
  shooterCoolingMix: number;
  shooterGazeX: number;
  shooterGazeY: number;
  shooterSlitNarrow: number;
  shooterEyeFlare: number;
  shooterBlinkTimer: number;
  shooterNextBlink: number;
  shooterIdleScanTimer: number;
  shooterIdleGoalY: number;
  shooterChromaticTimer: number;
  shooterCushionMagenta: number;
  shooterFloorSparkCd: number;
  shooterMistCd: number;
  shooterLaserStart: { x: number; y: number } | null;
  shooterLaserEnd: { x: number; y: number } | null;
  shooterBolts: ShooterBoltState[];
  shooterRings: ShooterRingState[];
  shooterMist: ShooterMistState[];
  // Neural Hack [H] state
  hackStunTimer: number;
  hackCyanWindowTimer: number;
  hackScanCooldown: number;
  returnGraceTimer: number;
}

export interface FriendlyHackBolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  sourceId: string;
  label?: string;
  trail: Array<{ x: number; y: number }>;
}

export interface FriendlyHackBeam {
  segments: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  life: number;
  maxLife: number;
}

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  radius: number;
}

export interface Collectible {
  id: string;
  kind: 'shard' | 'mega_shard' | 'key';
  x: number;
  y: number;
  originX: number;
  originY: number;
  collected: boolean;
  phase: number;
  carriedByEnemyId: string | null;
  deliveringToPlayer: boolean;
}

export interface Checkpoint {
  id: string;
  x: number;
  y: number;
  active: boolean;
}

export interface RoomDoorRuntime {
  id: string;
  col: number;
  row: number;
  x: number;
  y: number;
  rotation: Rotation;
  targetRoomId?: string;
  targetDoorId?: string;
  doorLabel?: string;
}

export interface AbilityPickupRuntime {
  id: string;
  abilityKey: AbilityKey;
  x: number;
  y: number;
  collected: boolean;
  phase: number;
  /** worldTime at which it was taken (undefined: owned before coming in). */
  takenAt?: number;
}

export interface StoryTriggerRuntime {
  id: string;
  col: number;
  row: number;
  x: number;
  y: number;
  cutsceneId?: string;
  triggered: boolean;
  after?: string;
  /** Set once she has been well away from a scene that waits for another: she must come back to it on purpose. */
  armed?: boolean;
  aside?: boolean;
  prop?: StoryProp;
  /** Read on demand (Up at the prop) instead of firing when Nova walks past. */
  optional?: boolean;
}

export interface WorldLoadOptions {
  worldMode?: boolean;
  worldCol?: number;
  worldRow?: number;
  edgeNeighbors?: EdgeNeighborRoom[];
  unlockedAbilities?: LevelAbilities;
  roomDelta?: RoomDeltaState;
  neighborDeltas?: Record<string, RoomDeltaState>;
  continuousWorld?: CompiledContinuousWorld;
  playedCutscenes?: string[];
  activatedCheckpoints?: string[];
  entryEdge?: EdgeDirection;
  entryGlobalX?: number;
  entryGlobalY?: number;
  entryCameraGlobalX?: number;
  entryCameraGlobalY?: number;
  entryCameraZoom?: number;
  prevZone?: ZoneId;
  carryOver?: {
    hp?: number;
    maxHp?: number;
    keysHeld?: number;
    score?: number;
    elapsedTime?: number;
    deaths?: number;
    fallen?: Fallen[];
    vx?: number;
    vy?: number;
    gravDir?: GravityDir;
    facing?: 1 | -1;
    visualFlip?: number;
    tiltAngle?: number;
  };
  multiplayer?: {
    mode: MultiplayerMode;
    slots: PlayerSlotConfig[];
    solidPlayers: boolean;
    chainedPlayers?: boolean;
  };
}

export const ABILITY_LABELS: Record<AbilityKey, { title: string; subtitle: string; color: string }> = {
  gravityFlip: { title: 'GRAVITY FLIP [F]', subtitle: 'Inverse la gravité locale à tout moment', color: '#8affc8' },
  dash: { title: 'PHASE DASH [SHIFT]', subtitle: 'Propulsion horizontale — brise les murs fissurés et pare les noyaux cyan', color: '#8affc8' },
  doubleJump: { title: 'DOUBLE SAUT [ESPACE]', subtitle: 'Propulseur secondaire en plein vol', color: '#57d2ff' },
  magnet: { title: 'MAGNET BEAM [X / V]', subtitle: 'Attire et repousse caisses lourdes et projectiles ennemis', color: '#57d2ff' },
  freeze: { title: 'CRYO FREEZE [E]', subtitle: 'Gèle l’eau profonde et fige les ennemis au contact', color: '#7ff0ff' },
  slowTime: { title: 'SLOW TIME [A/Q]', subtitle: 'Ralentit les dangers et ennemis à 35 % de vitesse', color: '#a78bfa' },
  envers: { title: 'L’ENVERS DU DÉCOR [F]', subtitle: 'Passe derrière le décor, et reviens', color: '#ffe2a0' },
  hacking: { title: 'NEURAL HACK [H]', subtitle: 'Prend le contrôle des unités en fenêtre cyan à distance', color: '#38f9d7' },
};

/** The back door is a whole door: one opens it by walking into it, whatever the height. */
export function touchesPickup(p: { x: number; y: number }, ap: AbilityPickupRuntime): boolean {
  return Math.abs(p.x - ap.x) < 40 && (ap.abilityKey === 'envers' ? Math.abs(p.y - ap.y) < 170 : Math.hypot(p.x - ap.x, p.y - ap.y) < 40);
}

/** Momentum from a belt or a moving platform lasts the whole jump (the timer stops at landing anyway). */
const INHERITED_MOMENTUM_TIME = 2.5;
/** Share of belt / platform speed above a run that is left one second after landing (it eases away). */
const BELT_CARRY_EASE = 0.002;
/** Same for speed from a wind stream, gentler: about a quarter is left half a second after it starts easing. */
const WIND_CARRY_EASE = 0.06;
/** Conducteur Tesla: how fast Nova rides a wire as electricity (px/s). */
const TESLA_SURF_SPEED = 1250;
/** Mag-Grip: the glue holds Nova to a slow walk, grabs her speed as she lands, and shortens her jump. */
const STICKY_SPEED = 140;
const STICKY_JUMP_VY = 560;

export class GameSimulation {
  public level: LevelData;
  public tiles: number[][];
  public wires: number[][];
  public rotations: number[][];
  public powered: Uint8Array;
  public activeSwitches = new Set<number>();
  public capacitorCharges = new Map<number, number>();
  public gateOpenMap = new Map<number, number>();
  public bridgeChargeMap = new Map<number, number>();
  public unlockedKeyDoors = new Set<number>();
  public switchBlockOn = true;
  public switchToggleCd = 0;
  /** Nova was against a selector after the last move: it fires again only once she has left it. */
  public get switchContact(): boolean {
    return this.player.switchContact;
  }
  public set switchContact(v: boolean) {
    this.player.switchContact = v;
  }
  /** worldTime of the last block a dash broke (one impact freeze per dash). */
  public get lastDashBreakTime(): number {
    return this.player.lastDashBreakTime;
  }
  public set lastDashBreakTime(v: number) {
    this.player.lastDashBreakTime = v;
  }
  public switchFlashTimer = 0;
  /** The side of the set the world shows, when it last turned, how many times, and a refusal still being shown. */
  public worldSide: WorldSide = 0;
  public sideT0 = -9;
  public sideTurns = 0;
  public sideDenied = 0;
  /** Those who fell, behind the set, and when they last clapped. */
  public fallen: Fallen[] = [];
  public clapT0 = -9;
  public chases: Chase[] = [];
  public duels: Duel[] = [];
  public critters: Critter[] = [];
  /** Falls counted by the creatures: at the next one they all go home. */
  public critterWipes = 0;
  /** Falls that left nobody standing: alone, every fall; with friends, only when the last one falls. */
  public wipes = 0;
  public switchGhostSet = new Set<number>();
  public bounceAnimMap = new Map<number, number>();
  public bridgeSagMap = new Map<number, number>();
  public portalFlashMap = new Map<number, number>();
  public keyFlights: Array<{
    id: string;
    startX: number;
    startY: number;
    curX: number;
    curY: number;
    targetX: number;
    targetY: number;
    targetCol: number;
    targetRow: number;
    t: number;
    dur: number;
    lockTurnPlayed?: boolean;
  }> = [];
  public keyDoorAnimMap = new Map<number, number>();
  public pickupBurstAnims: Array<{
    x: number;
    y: number;
    startX: number;
    startY: number;
    kind: 'shard' | 'mega_shard' | 'key' | 'ability';
    color: string;
    abilityKey?: AbilityKey;
    t: number;
    dur: number;
  }> = [];
  public checkpointDeployMap = new Map<string, number>();
  public plateDepressMap = new Map<string, number>();
  public crackBreakAnims: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    rot: number;
    vrot: number;
    size: number;
    color: string;
    life: number;
    maxLife: number;
  }> = [];
  public floatingTexts: FloatingText[] = [];
  public waterSplashes: WaterSplash[] = [];
  public enemyDebris: EnemyDebris[] = [];
  public switchLinkPulses: SwitchLinkPulse[] = [];
  public leverAnimMap = new Map<number, number>();
  public tubeRotateAnimMap = new Map<number, number>();
  public laserAnimMap = new Map<number, number>();
  public crumbleRespawnMap = new Map<number, number>();
  public switchMorphProg = 1;
  public waterFreezeWave = 0;
  public damageVignetteAlpha = 0;
  public damageVignetteDirX = 0;
  public damageVignetteDirY = 0;
  public chromaticFlash = 0;
  public slowEndFlash = 0;
  public freezeEndFlash = 0;
  public sectorBanner: { title: string; subtitle: string; color: string; timer: number; maxTimer: number } | null = null;
  public victoryAscension: { timer: number; dur: number; startX: number; startY: number } | null = null;
  public portalWarpAnim: { x: number; y: number; color: string; timer: number; dur: number; kind: 'in' | 'out' } | null = null;
  public unlockBannerKey: AbilityKey | null = null;
  public unlockBannerTimer = 0;
  public coopEchoTwin: CoopEchoTwin | null = null;
  public coopSyncLatched = new Set<string>();
  public coopBoostCds = new Map<number, number>();
  public coopRelayCd = 0;
  public lastInputUp = false;
  get fallPeakVy(): number {
    return this.player.fallPeakVy;
  }
  set fallPeakVy(v: number) {
    this.player.fallPeakVy = v;
  }
  get lowHpSmokeCd(): number {
    return this.player.lowHpSmokeCd;
  }
  set lowHpSmokeCd(v: number) {
    this.player.lowHpSmokeCd = v;
  }
  get prevSlowActive(): boolean {
    return this.player.prevSlowActive;
  }
  set prevSlowActive(v: boolean) {
    this.player.prevSlowActive = v;
  }
  get prevFreezeActive(): boolean {
    return this.player.prevFreezeActive;
  }
  set prevFreezeActive(v: boolean) {
    this.player.prevFreezeActive = v;
  }
  shardComboCount = 0;
  shardComboTimer = 0;
  gateSfxCd = 0;
  bridgeSfxCd = 0;
  bulletBlockSfxCd = 0;

  public players: PlayerState[] = [];
  public _activePlayerIdx = 0;
  public get player(): PlayerState {
    return this.players[this._activePlayerIdx] ?? this.players[0];
  }
  public set player(v: PlayerState) {
    this.players[this._activePlayerIdx] = v;
  }
  public mpMode: MultiplayerMode = 'none';
  public playerSlots: PlayerSlotConfig[] = [];
  public solidPlayers = false;
  public chainedPlayers = false;
  public raceLastWinner: number | null = null;
  public raceRoomNumber = 1;
  public raceAwardedRegions = new Set<string>();
  public ghostPose: GhostPose | null = null;
  public ghostTimeDiff: number | null = null;

  public spawnPoint: { x: number; y: number };
  public mpSpawnPoints: Record<number, { x: number; y: number }> = {};
  public get safeRespawnPoint(): { x: number; y: number; gravDir: GravityDir } {
    return this.player.safeRespawnPoint;
  }
  public set safeRespawnPoint(v: { x: number; y: number; gravDir: GravityDir }) {
    this.player.safeRespawnPoint = v;
  }
  /** Precision mode: after entering a new room the next safe floor becomes the respawn anchor. */
  get precisionAnchorPending(): boolean {
    return this.player.precisionAnchorPending;
  }
  set precisionAnchorPending(v: boolean) {
    this.player.precisionAnchorPending = v;
  }
  /** Gravity charge the player had when the current respawn anchor was taken. */
  get anchorGravCharge(): number {
    return this.player.anchorGravCharge;
  }
  set anchorGravCharge(v: number) {
    this.player.anchorGravCharge = v;
  }
  /** Precision rules: switch blocks as they were when the room's anchor was taken. */
  get anchorSwitchOn(): boolean {
    return this.player.anchorSwitchOn;
  }
  set anchorSwitchOn(v: boolean) {
    this.player.anchorSwitchOn = v;
  }
  /** Cracked walls broken since the room's anchor: precision rules rebuild them when Nova respawns. */
  cracksSinceAnchor: number[] = [];
  /** Airlock jump between two chapters of a precision world (see checkPortalEntry). */
  public portalJump: { t: number; half: number; from: PortalSeamSide; to: PortalSeamSide; swapped: boolean } | null = null;
  public portalCd = 0;
  // Wind ambience (see updateWindSound).
  public get windGustCd(): number {
    return this.player.windGustCd;
  }
  public set windGustCd(v: number) {
    this.player.windGustCd = v;
  }
  public get windStreamPrev(): boolean {
    return this.player.windStreamPrev;
  }
  public set windStreamPrev(v: boolean) {
    this.player.windStreamPrev = v;
  }
  public windTileCache: { rev: number; cells: Array<[number, number]> } | null = null;
  public fxEvents: FxEvent[] = [];
  public haptics: HapticKind[] = [];
  public assist: AssistSettings = { infiniteDash: false, infiniteFlip: false, invincible: false };
  public celesteRespawn: {
    phase: 'burst' | 'reform';
    timer: number;
    duration: number;
    deathX: number;
    deathY: number;
    targetX: number;
    targetY: number;
    targetGravDir: GravityDir;
    restoreFullHp: boolean;
    returnToCheckpoint: boolean;
    wipeDir: 1 | -1;
    expectPx: number;
    expectPy: number;
    color: string;
  } | null = null;
  public lastCheckpointAnchor: { x: number; y: number } | null = null;
  public botwWarpTimer = 0;
  public activatedCheckpointIds = new Set<string>();
  public exitPoint: { x: number; y: number };
  public hasExit = true;

  public crates: CrateEntity[] = [];
  public plates: PlateEntity[] = [];
  public platforms: MovingPlatform[] = [];
  public crumbles: CrumbleBlock[] = [];
  public glassBlocks: GlassBlock[] = [];
  public dashCrystals: DashCrystalEntity[] = [];
  public zipTracks: ZipTrackEntity[] = [];
  public grappleNodes: GrappleNodeEntity[] = [];
  public get grappleActive(): GrappleState | null {
    return this.player.grappleActive;
  }
  public set grappleActive(v: GrappleState | null) {
    this.player.grappleActive = v;
  }
  public beatPhaseOn = true;
  public beatTimer = 0;
  public readonly beatPeriod = 1.6;
  public beatGhostSet = new Set<number>();
  public hasBeatBlocks = false;
  /** Whether the level has stars, and for each dying star used, the world time when it lights up again. */
  public hasStars = false;
  public starDark = new Map<number, number>();
  public bumperAnimMap = new Map<number, number>();
  public cryoPistons: CryoPistonState[] = [];
  public cryoPistonSolidSet = new Set<number>();
  public get teslaSurf(): TeslaSurfState | null {
    return this.player.teslaSurf;
  }
  public set teslaSurf(v: TeslaSurfState | null) {
    this.player.teslaSurf = v;
  }
  get teslaExitCd(): number {
    return this.player.teslaExitCd;
  }
  set teslaExitCd(v: number) {
    this.player.teslaExitCd = v;
  }
  public get chronoAnchor(): ChronoAnchorState | null {
    return this.player.chronoAnchor;
  }
  public set chronoAnchor(v: ChronoAnchorState | null) {
    this.player.chronoAnchor = v;
  }
  public get kineticWave(): KineticWaveState | null {
    return this.player.kineticWave;
  }
  public set kineticWave(v: KineticWaveState | null) {
    this.player.kineticWave = v;
  }
  get laserGrindSfxCd(): number {
    return this.player.laserGrindSfxCd;
  }
  set laserGrindSfxCd(v: number) {
    this.player.laserGrindSfxCd = v;
  }
  /** Nova's jump left from Mag-Grip: no run-up in the air either, until she lands (or a wire, a wall takes her). */
  get glueJump(): boolean {
    return this.player.glueJump;
  }
  set glueJump(v: boolean) {
    this.player.glueJump = v;
  }
  /** Nova last stood on Mag-Grip (kept in the air, for a jump right off its edge). */
  get glueGround(): boolean {
    return this.player.glueGround;
  }
  set glueGround(v: boolean) {
    this.player.glueGround = v;
  }
  cryoPistonSfxCd = 0;
  public enemies: EnemyEntity[] = [];
  /** As the room placed them: what a new try gives back. */
  public enemyStarts: EnemyEntity[] = [];
  conveyorCarriedEnemies = new Set<string>();
  public projectiles: Projectile[] = [];
  public collectibles: Collectible[] = [];
  public checkpoints: Checkpoint[] = [];

  // Metroidvania World & Cutscenes runtime state
  public worldMode = false;
  public worldCol = 0;
  public worldRow = 0;
  public edgeNeighbors: EdgeNeighborRoom[] = [];
  public neighborDeltas: Record<string, RoomDeltaState> = {};
  public continuousRegions: ContinuousRoomRegion[] = [];
  public roomIndexGrid: Int16Array | null = null;
  public entityOriginRoom: Record<string, string> = {};
  public currentRegionId: string | null = null;
  public visitedRegionIds = new Set<string>();
  public pendingRoomChange: string | null = null;
  public tilesRevision = 0;
  wireSourceCells: Array<{ col: number; row: number }> = [];
  capacitorCells: Array<{ col: number; row: number; idx: number }> = [];
  capacitorLoadSet = new Set<number>();
  wireQueueBuf = new Int32Array(0);
  wiringDirty = true;
  lastWiringSig = '';
  cachedFedCaps: number[] = [];
  smoothCamBounds: { minX: number; maxX: number; minY: number; maxY: number } | null = null;
  public roomDoors: RoomDoorRuntime[] = [];
  public abilityPickups: AbilityPickupRuntime[] = [];
  /**
   * Whether she has come to a scene. In the campaign it is not a spot to step on: jumping over it must not lose a piece of
   * the story, so it plays as soon as she lands a little further.
   */
  reachesScene(st: StoryTriggerRuntime, p: { x: number; y: number }): boolean {
    const dx = p.x - st.x;
    if (st.aside) return Math.abs(dx) < 40 && Math.abs(p.y - st.y) < TILE_SIZE * 9;
    if (this.level.precision && !st.after) return dx > -46 && dx < TILE_SIZE * 4 && Math.abs(p.y - st.y) < TILE_SIZE * 2.4;
    return Math.hypot(dx, p.y - st.y) < 46;
  }

  /** A scene that comes after another: that one has been played, and she has walked back here since. */
  waitedFor(st: StoryTriggerRuntime, x: number): boolean {
    if (!this.playedCutsceneIds.has(st.after!)) return false;
    if (Math.abs(x - st.x) > TILE_SIZE * 5) st.armed = true;
    return Boolean(st.armed);
  }

  public storyTriggers: StoryTriggerRuntime[] = [];
  /** Who is speaking now, among the people standing in the rooms. */
  public talking: string | null = null;
  /** And what their face says meanwhile. Read by the picture only. */
  public talkingFeel: Feeling | null = null;
  /** Where they are, when they can be seen. */
  public voiceAt: { x: number; y: number } | null = null;
  public brokenCrackCells = new Set<number>();
  collectedEntityIds = new Set<string>();
  public playedCutsceneIds = new Set<string>();
  public pendingTransition: RoomTransitionRequest | null = null;
  public pendingAbilityUnlock: AbilityKey | null = null;
  public pendingCutsceneTrigger: string | null = null;
  /** Optional story trigger Nova is standing at (the renderer shows the Read prompt). */
  public get readableStoryId(): string | null {
    return this.player.readableStoryId;
  }
  public set readableStoryId(v: string | null) {
    this.player.readableStoryId = v;
  }
  get readUpHeld(): boolean {
    return this.player.readUpHeld;
  }
  set readUpHeld(v: boolean) {
    this.player.readUpHeld = v;
  }
  public lastCheckpointSaved: { id: string; x: number; y: number } | null = null;
  public doorTransitionCd = 0;
  entryEdgeSuppress: EdgeDirection | null = null;
  public zoneBlendTimer = 0;
  public zoneBlendFrom: ZoneId | null = null;
  public cutsceneActive = false;
  public cutsceneCameraTarget: { x: number; y: number } | null = null;
  public cutsceneTargetZoom = 1;
  public cameraZoom = 1;
  public cutsceneActorCmd: {
    action: 'walk' | 'run' | 'dash' | 'flip_gravity' | 'pose';
    targetX?: number;
    facing?: 1 | -1;
    remaining: number;
  } | null = null;

  public particles: ParticleSlot[] = [];
  particleCursor = 0;
  public shockwaves: Shockwave[] = [];
  public enemyWaves: EnemyShockwave[] = [];
  public afterimages: Afterimage[] = [];

  public keysHeld = 0;
  public score = 0;
  public deaths = 0;
  public elapsedTime = 0;
  public worldTime = 0;
  public outcome: 'none' | 'victory' | 'defeat' = 'none';
  public defeatBeatTimer = 0;
  public hitstop = 0;
  public trauma = 0;
  public laserActive = true;
  public anyPlateActive = false;
  public toastMessage: string | null = null;
  public toastTimer = 0;

  public camera = { x: 0, y: 0, w: 1280, h: 720 };
  public autoTileDirty = true;
  cameraFocusX = 0;
  cameraFocusY = 0;
  cameraLookX = 0;
  cameraLookY = 0;
  cameraLookHoldTimer = 0;
  lockedDoorToastCd = 0;
  magnetSfxCd = 0;

  // Neural Hack [H] state
  public get hackedEnemyId(): string | null {
    return this.player.hackedEnemyId;
  }
  public set hackedEnemyId(v: string | null) {
    this.player.hackedEnemyId = v;
  }
  public get hackBattery(): number {
    return this.player.hackBattery;
  }
  public set hackBattery(v: number) {
    this.player.hackBattery = v;
  }
  public readonly hackMaxBattery = 22.0;
  public get hackCooldown(): number {
    return this.player.hackCooldown;
  }
  public set hackCooldown(v: number) {
    this.player.hackCooldown = v;
  }
  public get hackActionCd(): number {
    return this.player.hackActionCd;
  }
  public set hackActionCd(v: number) {
    this.player.hackActionCd = v;
  }
  public get hackLinkVisualTimer(): number {
    return this.player.hackLinkVisualTimer;
  }
  public set hackLinkVisualTimer(v: number) {
    this.player.hackLinkVisualTimer = v;
  }
  public get hackBodyDanger(): boolean {
    return this.player.hackBodyDanger;
  }
  public set hackBodyDanger(v: boolean) {
    this.player.hackBodyDanger = v;
  }
  public get hackCandidateId(): string | null {
    return this.player.hackCandidateId;
  }
  public set hackCandidateId(v: string | null) {
    this.player.hackCandidateId = v;
  }
  public hackBolts: FriendlyHackBolt[] = [];
  public hackBeams: FriendlyHackBeam[] = [];
  public hackPowerNodes = new Map<number, number>();
  lensBeamHitSwitches = new Set<number>();
  lensBeamHitEnemies = new Set<string>();
  hackAlertSfxCd = 0;

  audio?: GravityAudioEngine;

  constructor(level: LevelData, audio?: GravityAudioEngine, worldOpts?: WorldLoadOptions) {
    this.audio = audio;
    this.level = cloneLevel(level);
    this.tiles = this.level.tiles.map((r) => r.slice());
    this.wires = this.level.wires.map((r) => r.slice());
    this.rotations = ensureRotationsGrid(this.level).map((r) => r.slice());
    this.powered = new Uint8Array(this.level.cols * this.level.rows);

    // Pre-allocate zero-GC particle ring buffer
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        color: '#8affc8',
        size: 3,
        grav: 0,
        kind: 'square',
        drag: 1,
        rot: 0,
        vrot: 0,
      });
    }

    this.spawnPoint = { x: 2.5 * TILE_SIZE, y: (this.level.rows - 3) * TILE_SIZE };
    this.exitPoint = { x: (this.level.cols - 3) * TILE_SIZE, y: (this.level.rows - 3) * TILE_SIZE };
    this._activePlayerIdx = 0;
    this.players = [this.createInitialPlayer(0, '#8affc8')];
    this.loadLevel(level, true, worldOpts);
  }

  public withPlayer<T>(p: PlayerState, fn: () => T): T {
    const prevIdx = this._activePlayerIdx;
    const idx = this.players.indexOf(p);
    this._activePlayerIdx = idx >= 0 ? idx : 0;
    try {
      return fn();
    } finally {
      this._activePlayerIdx = prevIdx;
    }
  }

  public livingPlayers(): PlayerState[] {
    return this.players.filter((pl) => !pl.bubbleRespawn);
  }

  public nearestLivingPlayer(x: number, y: number): PlayerState {
    let best: PlayerState | null = null;
    let bestD = Infinity;
    for (let i = 0; i < this.players.length; i++) {
      const pl = this.players[i];
      if (pl.bubbleRespawn) continue;
      const d = (pl.x - x) * (pl.x - x) + (pl.y - y) * (pl.y - y);
      if (d < bestD) {
        bestD = d;
        best = pl;
      }
    }
    return best ?? this.players[0];
  }

  public setCutsceneMode(
    active: boolean,
    focusOrOpts?:
      | {
          col?: number;
          row?: number;
          zoom?: number;
          actorCmd?: {
            action: 'walk' | 'run' | 'dash' | 'flip_gravity' | 'pose';
            targetCol?: number;
            facing?: 1 | -1;
            durationSec: number;
          } | null;
        }
      | null
  ): void {
    this.cutsceneActive = active;
    if (!active) {
      this.cutsceneCameraTarget = null;
      this.cutsceneTargetZoom = 1;
      this.cutsceneActorCmd = null;
      return;
    }
    this.player.vx = 0;
    this.player.dashTimer = 0;
    this.audio?.setThrusterHum(false);
    this.audio?.setWindAmbience(0, false);
    if (focusOrOpts?.zoom !== undefined) {
      this.cutsceneTargetZoom = clamp(focusOrOpts.zoom, 0.65, 2.0);
    }
    if (focusOrOpts?.actorCmd) {
      const cmd = focusOrOpts.actorCmd;
      this.cutsceneActorCmd = {
        action: cmd.action,
        targetX: cmd.targetCol !== undefined ? (cmd.targetCol + 0.5) * TILE_SIZE : undefined,
        facing: cmd.facing,
        remaining: Math.max(0.05, cmd.durationSec),
      };
      if (cmd.facing) this.player.facing = cmd.facing;
      if (cmd.action === 'flip_gravity') {
        this.player.gravDir = (this.player.gravDir === 1 ? -1 : 1) as GravityDir;
        this.audio?.flip(this.player.gravDir < 0);
        this.spawnParticles(this.player.x, this.player.y, 14, ZONES[this.level.zone].accent, 140, 0.4, 3, 20);
      } else if (cmd.action === 'dash') {
        this.player.dashTimer = 0.22;
        this.player.dashDirX = cmd.facing ?? this.player.facing;
        this.player.dashDirY = 0;
        this.audio?.dash();
        this.haptic('dash');
      }
    } else if (focusOrOpts !== undefined) {
      this.cutsceneActorCmd = null;
    }
    if (focusOrOpts && focusOrOpts.col !== undefined && focusOrOpts.row !== undefined) {
      const worldW = this.level.cols * TILE_SIZE;
      const worldH = this.level.rows * TILE_SIZE;
      const z = this.cutsceneTargetZoom || 1;
      this.cutsceneCameraTarget = {
        x: clamp((focusOrOpts.col + 0.5) * TILE_SIZE - this.camera.w * 0.5, -this.camera.w * 0.15, Math.max(0, worldW - this.camera.w / z + this.camera.w * 0.15)),
        y: clamp((focusOrOpts.row + 0.5) * TILE_SIZE - this.camera.h * 0.5, -this.camera.h * 0.15, Math.max(0, worldH - this.camera.h / z + this.camera.h * 0.15)),
      };
    } else if (focusOrOpts === null) {
      this.cutsceneCameraTarget = null;
    }
  }

  public snapCamera(): void {
    const worldW = this.level.cols * TILE_SIZE;
    const worldH = this.level.rows * TILE_SIZE;
    let minX = 0;
    let maxX = Math.max(0, worldW - this.camera.w);
    let minY = 0;
    let maxY = Math.max(0, worldH - this.camera.h);
    const reg = this.getRegionAtPixel(this.player.x, this.player.y);
    if (reg) {
      minX = reg.localCol0 * TILE_SIZE;
      maxX = Math.max(minX, (reg.localCol0 + reg.cols) * TILE_SIZE - this.camera.w);
      minY = reg.localRow0 * TILE_SIZE;
      maxY = Math.max(minY, (reg.localRow0 + reg.rows) * TILE_SIZE - this.camera.h);
      this.smoothCamBounds = { minX, maxX, minY, maxY };
    }
    this.cameraFocusX = this.player.x;
    this.cameraFocusY = this.player.y;
    this.cameraLookX = 0;
    this.cameraLookY = 0;
    this.cameraLookHoldTimer = 0;
    this.camera.x = clamp(this.player.x - this.camera.w * 0.5, minX, maxX);
    this.camera.y = clamp(this.player.y - this.camera.h * 0.52, minY, maxY);
  }

  /* =========================================================================
     MAIN 60 FPS SIMULATION STEP (1P + MULTIPLAYER DISPATCH)
     ========================================================================= */
  public stepMulti(rawDt: number, inputs: InputState[], titleDemoMode = false): void {
    if (this.players.length <= 1 && inputs.length <= 1) {
      this.step(rawDt, inputs[0] ?? { left: false, right: false, up: false, down: false, jumpHeld: false }, titleDemoMode);
      return;
    }
    this.runStepMulti(rawDt, inputs, titleDemoMode);
  }

  public step(rawDt: number, input: InputState, titleDemoMode = false): void {
    const dt = Math.min(rawDt || 0.016, 0.05);
    const p = this.player;
    if (this.assist.infiniteDash) p.airDashUsed = false;
    const isSlowed = !titleDemoMode && this.outcome === 'none' && p.slowTimer > 0;
    const worldDt = isSlowed ? dt * 0.35 : dt;
    const playerDt = isSlowed ? dt * 0.88 : dt;

    this.worldTime += worldDt;
    this.trauma = Math.max(0, this.trauma - dt * 2.1);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastMessage = null;
    }
    if (this.botwWarpTimer > 0) {
      this.botwWarpTimer = Math.max(0, this.botwWarpTimer - dt);
    }

    // Celeste Death Burst -> Glitch Wipe -> 8-Orb Reassembly right on the last safe platform
    if (this.celesteRespawn) {
      const cr = this.celesteRespawn;
      if (Math.hypot(p.x - cr.expectPx, p.y - cr.expectPy) > 6 || p.invuln <= 0) {
        // External script/test repositioned player: abort visual transition cleanly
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
            const stagger = this.players.length > 1 ? (pi - (this.players.length - 1) * 0.5) * 16 : 0;
            pl.x = cr.targetX + stagger;
            pl.y = cr.targetY;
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
            // A wall broken in a wrong try stands again: a choice that can't be undone stays a choice, not a dead end.
            this.restoreCracksSinceAnchor();
            this.resetEnemies();
            // Respawning onto a selector does not fire it: step off first.
            this.switchContact = true;
            for (const dc of this.dashCrystals) {
              dc.active = true;
              dc.respawnTimer = 0;
            }
          }
          if (cr.restoreFullHp) {
            this.showToast(
              cr.returnToCheckpoint
                ? 'Coque détruite — Retour à la dernière Balise (5/5)'
                : `Reconstitution complète — Coque restaurée (${p.hp}/${p.maxHp})`
            );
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
              const reg = this.getRegionAtPixel(p.x, p.y);
              if (reg) {
                this.currentRegionId = reg.id;
                this.level.name = reg.name;
                this.level.hint = reg.hint;
                this.level.zone = reg.zone;
                this.audio?.setZone(reg.zone);
              }
            }
            this.smoothCamBounds = null;
            this.safeRespawnPoint = { x: p.x, y: p.y, gravDir: 1 };
            this.snapCamera();
          } else {
            this.cameraFocusX = p.x;
            this.cameraFocusY = p.y;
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
          cr.expectPx = p.x;
          cr.expectPy = p.y;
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

    // Handle defeat final beat before showing Game Over modal
    if (this.defeatBeatTimer > 0) {
      this.defeatBeatTimer -= dt;
      this.updateVisualFX(dt);
      if (this.defeatBeatTimer <= 0) {
        this.outcome = 'defeat';
      }
      return;
    }

    // Handle Exit Portal victory ascension suction before showing Victory modal
    if (this.victoryAscension) {
      this.victoryAscension.timer += dt;
      const u = clamp(this.victoryAscension.timer / this.victoryAscension.dur, 0, 1);
      const ease = u * u * (3 - 2 * u);
      const portalY = this.exitPoint.y - 52;
      p.x = this.victoryAscension.startX + (this.exitPoint.x - this.victoryAscension.startX) * ease;
      p.y = this.victoryAscension.startY + (portalY - this.victoryAscension.startY) * ease - Math.sin(u * Math.PI) * 16;
      p.vx = 0;
      p.vy = 0;
      p.sx = Math.max(0.08, 1 - ease * 0.9);
      p.sy = Math.max(0.08, 1 + ease * 0.45);
      p.tiltAngle = ease * Math.PI * 3.5;
      if (Math.random() < 0.75) {
        this.spawnParticles(p.x, p.y, 2, ZONES[this.level.zone].accent, 140, 0.35, 3.0, -40, 'spark');
      }
      this.updateVisualFX(dt);
      if (this.victoryAscension.timer >= this.victoryAscension.dur) {
        this.victoryAscension = null;
        this.outcome = 'victory';
      }
      return;
    }

    // Title screen live world parallax pan
    if (titleDemoMode) {
      const worldW = this.level.cols * TILE_SIZE;
      const worldH = this.level.rows * TILE_SIZE;
      const maxX = Math.max(0, worldW - this.camera.w);
      this.camera.x = maxX * (0.5 - 0.5 * Math.cos(this.worldTime * 0.14));
      this.camera.y = Math.max(0, (worldH - this.camera.h) * 0.5);
      this.updatePlatforms(dt);
      this.updateVerletAntenna(dt);
      return;
    }

    if (this.zoneBlendTimer > 0) {
      this.zoneBlendTimer = Math.max(0, this.zoneBlendTimer - dt);
      if (this.zoneBlendTimer === 0) this.zoneBlendFrom = null;
    }

    // Airlock jump between chapters: the vortex swallows Nova, then spits her out on the far side.
    if (this.portalJump && !titleDemoMode) {
      const pj = this.portalJump;
      pj.t += dt;
      if (!pj.swapped && pj.t >= pj.half) {
        pj.swapped = true;
        const dir = pj.to.side === 'left' ? 1 : -1;
        p.x = pj.to.x + dir * (TILE_SIZE * 1.1 + p.w / 2);
        p.y += pj.to.y0 - pj.from.y0;
        p.vy = 0;
        p.vx = dir * Math.max(Math.abs(p.vx), 160);
        p.facing = dir;
        this.portalCd = 0.5;
        this.snapCamera();
      }
      if (pj.t >= pj.half * 2) {
        this.portalJump = null;
      } else {
        this.updateVisualFX(dt);
        this.updateVerletAntenna(dt);
        return;
      }
    }
    if (this.portalCd > 0) {
      this.portalCd -= dt;
    } else if (!titleDemoMode && this.level.precision && this.outcome === 'none' && !this.cutsceneActive) {
      this.checkPortalEntry();
      this.checkCurtains();
      this.updateChases(dt);
      this.updateDuels(dt);
      this.updateCritters(dt);
      this.sideDenied = Math.max(0, this.sideDenied - dt);
    }

    // In-Engine Cutscene playback: animate Nova choreography, camera pan + cinematic zoom & lighting FX
    if (this.cutsceneActive) {
      this.updateVisualFX(dt);
      const cp = this.player;
      cp.visualFlip += (cp.gravDir - cp.visualFlip) * Math.min(1, dt * 14);
      cp.svx += ((1 - cp.sx) * 230 - cp.svx * 16) * dt;
      cp.svy += ((1 - cp.sy) * 230 - cp.svy * 16) * dt;
      cp.sx += cp.svx * dt;
      cp.sy += cp.svy * dt;

      if (this.cutsceneActorCmd && this.cutsceneActorCmd.remaining > 0) {
        const cmd = this.cutsceneActorCmd;
        cmd.remaining -= dt;
        const speed = cmd.action === 'dash' ? 680 : cmd.action === 'run' ? 275 : cmd.action === 'walk' ? 145 : 0;
        if (speed > 0 && cmd.targetX !== undefined) {
          const dxToTarget = cmd.targetX - cp.x;
          if (Math.abs(dxToTarget) > 6) {
            const dir: 1 | -1 = dxToTarget > 0 ? 1 : -1;
            cp.facing = dir;
            cp.vx = dir * speed;
            cp.vy = clamp(cp.vy + 1800 * cp.gravDir * dt, -900, 900);
            this.resolveGridCollisions(cp, dt, true);
            cp.state = cmd.action === 'dash' ? 'dash' : 'run';
            cp.runCycle += dt * cadence(cp.vx);
            if (cmd.action === 'dash') {
              this.afterimages.push({ x: cp.x, y: cp.y, alpha: 0.7, flip: cp.visualFlip, facing: cp.facing, tilt: cp.tiltAngle, player: cp.playerIndex });
            }
          } else {
            cp.vx = 0;
            cp.state = 'idle';
          }
        } else {
          cp.vx = 0;
          cp.vy = clamp(cp.vy + 1800 * cp.gravDir * dt, -900, 900);
          this.resolveGridCollisions(cp, dt, true);
          cp.state = 'idle';
        }
        if (cmd.remaining <= 0) {
          cp.vx = 0;
          cp.state = 'idle';
          this.cutsceneActorCmd = null;
        }
      }

      this.updateVerletAntenna(dt);
      this.cameraZoom += (this.cutsceneTargetZoom - this.cameraZoom) * Math.min(1, dt * 4.5);
      if (this.cutsceneCameraTarget) {
        this.camera.x += (this.cutsceneCameraTarget.x - this.camera.x) * Math.min(1, dt * 4.2);
        this.camera.y += (this.cutsceneCameraTarget.y - this.camera.y) * Math.min(1, dt * 4.2);
      } else {
        const worldW = this.level.cols * TILE_SIZE;
        const worldH = this.level.rows * TILE_SIZE;
        const tx = clamp(cp.x + cp.facing * 50 - this.camera.w * 0.5, 0, Math.max(0, worldW - this.camera.w));
        const ty = clamp(cp.y - this.camera.h * 0.52, 0, Math.max(0, worldH - this.camera.h));
        this.camera.x += (tx - this.camera.x) * Math.min(1, dt * 4.5);
        this.camera.y += (ty - this.camera.y) * Math.min(1, dt * 4.5);
      }
      return;
    }

    this.cameraZoom += (1 - this.cameraZoom) * Math.min(1, dt * 6);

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

    // 1. Update moving platforms & crumble blocks (scaled by Slow Time)
    this.updatePlatforms(worldDt);
    for (const cr of this.crumbles) {
      const crIdx = cr.row * this.level.cols + cr.col;
      if (cr.state === 'shaking') {
        cr.timer -= worldDt;
        if (Math.random() < 0.35) {
          this.spawnParticles(
            (cr.col + 0.2 + Math.random() * 0.6) * TILE_SIZE,
            (cr.row + 0.3) * TILE_SIZE,
            1,
            // Metal catwalk losing its bolts: amber sparks, not stone dust.
            '#ffb347',
            70,
            0.3,
            2.2,
            240,
            'spark'
          );
        }
        if (cr.timer <= 0) {
          cr.state = 'fallen';
          cr.timer = 4.2;
          this.audio?.crumbleFall();
          this.spawnParticles(
            (cr.col + 0.5) * TILE_SIZE,
            (cr.row + 0.5) * TILE_SIZE,
            14,
            theme.wallEdge,
            140,
            0.5,
            4.2,
            280,
            'shard'
          );
        }
      } else if (cr.state === 'fallen') {
        cr.offsetY += 320 * worldDt;
        cr.timer -= worldDt;
        if (cr.timer <= 0) {
          cr.state = 'solid';
          cr.offsetY = 0;
          this.crumbleRespawnMap.set(crIdx, 0.01);
          if (Math.hypot(this.player.x - (cr.col + 0.5) * TILE_SIZE, this.player.y - (cr.row + 0.5) * TILE_SIZE) < TILE_SIZE * 9) {
            this.audio?.crumbleReform();
          }
          this.spawnParticles(
            (cr.col + 0.5) * TILE_SIZE,
            (cr.row + 0.5) * TILE_SIZE,
            8,
            '#38f9d7',
            90,
            0.35,
            2.6,
            0,
            'spark'
          );
        }
      }
    }

    // 2. Detect Zero-G field (Anti-Grav tiles + Z-22 Horizon Null-Zone bubbles)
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
    if (p.inZeroG && Math.random() < 0.25) {
      this.spawnParticles(
        p.x + (Math.random() - 0.5) * 26,
        p.y + (Math.random() - 0.5) * 32,
        1,
        '#7ff0ff',
        32,
        0.55,
        2.6,
        -35,
        'bubble',
        0.96
      );
    }

    // 3. Timers & Player movement
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.dashBuf = Math.max(0, p.dashBuf - dt);
    if (
      p.dashBuf > 0 &&
      p.dashCd <= 0 &&
      p.dashTimer <= 0 &&
      (!p.airDashUsed || p.grounded || p.inZeroG) &&
      this.outcome === 'none' &&
      this.hackedEnemyId === null
    ) {
      this.triggerDash(input);
    }
    p.flipCd = Math.max(0, p.flipCd - dt);
    p.freezeCd = Math.max(0, p.freezeCd - dt);
    p.freezeFlash = Math.max(0, p.freezeFlash - dt);
    // Warning ticks in the last 1.5 s of Cryo and Slow Time, then an "end" cue and flash.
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
    if (this.prevFreezeActive && p.freezeTimer <= 0) {
      this.freezeEndFlash = 0.55;
      this.audio?.freezeEnd();
      this.shatterFreezeField(p);
    }
    this.prevFreezeActive = p.freezeTimer > 0;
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
    if (this.prevSlowActive && p.slowTimer <= 0) {
      this.slowEndFlash = 0.55;
      this.audio?.slowTimeEnd();
      this.addShockwave(p.x, p.y, 160, '#a78bfa', 440);
    }
    this.prevSlowActive = p.slowTimer > 0;
    p.flipDeniedTimer = Math.max(0, p.flipDeniedTimer - dt);
    p.gravPickupLock = Math.max(0, p.gravPickupLock - dt);
    if (p.freezeTimer > 0 && Math.random() < 0.3) {
      // Frost drifting inside the freeze circle, where the cold is.
      const fa = Math.random() * Math.PI * 2;
      const fr = Math.sqrt(Math.random()) * FREEZE_RADIUS;
      this.spawnParticles(
        p.freezeX + Math.cos(fa) * fr,
        p.freezeY + Math.sin(fa) * fr,
        1,
        '#7ff0ff',
        40,
        0.45,
        2.6,
        -25,
        'shard'
      );
    }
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
    this.teslaExitCd = Math.max(0, this.teslaExitCd - dt);
    this.laserGrindSfxCd = Math.max(0, this.laserGrindSfxCd - dt);
    this.cryoPistonSfxCd = Math.max(0, this.cryoPistonSfxCd - dt);
    if (this.chronoAnchor) {
      this.chronoAnchor.timer -= dt;
      if (this.chronoAnchor.timer <= 0) {
        this.chronoAnchor = null;
      }
    }
    p.portalCd = Math.max(0, p.portalCd - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.jumpAnimTimer = Math.max(0, p.jumpAnimTimer - dt);
    p.doubleJumpAnimTimer = Math.max(0, p.doubleJumpAnimTimer - dt);
    this.lockedDoorToastCd = Math.max(0, this.lockedDoorToastCd - dt);
    this.magnetSfxCd = Math.max(0, this.magnetSfxCd - dt);
    this.switchToggleCd = Math.max(0, this.switchToggleCd - dt);
    this.switchFlashTimer = Math.max(0, this.switchFlashTimer - dt);

    // Decay per-tile visual micro-animations (Bounce spring, Bridge sag, Portal flash, Bumper flash)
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
    // Clear anti-crush ghosted Switch & Beat Blocks once player fully steps outside them
    if (this.switchGhostSet.size > 0 || this.beatGhostSet.size > 0) {
      const hw = p.w * 0.5;
      const hh = p.h * 0.5;
      for (const ghostSet of [this.switchGhostSet, this.beatGhostSet]) {
        for (const idx of Array.from(ghostSet)) {
          const gc = idx % this.level.cols;
          const gr = (idx - gc) / this.level.cols;
          const rx0 = gc * TILE_SIZE;
          const ry0 = gr * TILE_SIZE;
          if (p.x + hw <= rx0 || p.x - hw >= rx0 + TILE_SIZE || p.y + hh <= ry0 || p.y - hh >= ry0 + TILE_SIZE) {
            ghostSet.delete(idx);
          }
        }
      }
    }

    // Update Beat Blocks, Glass Blocks, Dash Crystals, Zip-Tracks, Grapple Nodes, Wind Turbines, Dream Blocks & Turbo Bumpers
    this.updateNewPlatformingBlocks(dt, worldDt, playerDt, input);

    if (p.grounded) p.lastWallJumpDir = 0;
    p.wasGrounded = p.grounded;
    if (p.grounded || p.inZeroG) {
      p.airFlipUsed = false;
      p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
      if (p.inZeroG || (p.dashTimer <= 0 && p.dashCd <= 0)) p.airDashUsed = false;
    }

    this.hackCooldown = Math.max(0, this.hackCooldown - dt);
    this.hackActionCd = Math.max(0, this.hackActionCd - dt);
    this.hackAlertSfxCd = Math.max(0, this.hackAlertSfxCd - dt);

    const isHacking = this.hackedEnemyId !== null && this.outcome === 'none';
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
      if (Math.random() < 0.85) {
        this.spawnParticles(p.x, p.y, 1, '#38f9d7', 80, 0.24, 3.2, 0);
      }
      if (p.slingshotTimer <= 0) {
        p.slingshotTargetId = null;
      }
    } else {
      if (p.slingshotTrail.length > 0) p.slingshotTrail.pop();
    }

    if (p.slingshotTimer <= 0 && p.dashTimer <= 0 && p.slowTimer > 0 && Math.hypot(p.vx, p.vy) > 130 && Math.random() < 0.35) {
      this.afterimages.push({
        x: p.x,
        player: p.playerIndex,
        y: p.y,
        facing: p.facing,
        flip: p.visualFlip,
        tilt: p.tiltAngle,
        alpha: 0.42,
        tint: '#a78bfa',
      });
    }

    if (p.slingshotTimer > 0) {
      // Ballistic Hyper-Fronde velocity already applied above — bypass walk clamp & gravity
    } else if (this.teslaSurf) {
      this.glueJump = false;
      // Conducteur Tesla — high-speed plasma wire surfing along connected circuits!
      const ts = this.teslaSurf;
      if (p.jumpBuf > 0 && this.outcome === 'none') {
        // Early manual Jump eject from the wire with full momentum + Dash refill!
        const ejectVx = ts.dirX !== 0 ? ts.dirX * 680 : ix * 440;
        const ejectVy = ts.dirY < 0 ? -740 * p.gravDir : -620 * p.gravDir;
        p.vx = ejectVx;
        p.vy = ejectVy;
        if (Math.abs(ejectVx) > 20) p.facing = ejectVx >= 0 ? 1 : -1;
        p.jumpBuf = 0;
        this.refillDash(true);
        p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
        p.airMomentumTimer = 0.65;
        p.bounceLockTimer = 0.25;
        p.grounded = false;
        this.teslaSurf = null;
        this.teslaExitCd = 0.22;
        this.audio?.teslaExit();
        this.addShockwave(p.x, p.y, 88, '#38f9d7', 460);
        this.spawnParticles(p.x, p.y, 18, '#38f9d7', 240, 0.36, 3.4, 0, 'spark');
      } else {
        let remDist = TESLA_SURF_SPEED * playerDt;
        let safety = 0;
        while (remDist > 0 && this.teslaSurf && safety++ < 8) {
          const curTs = this.teslaSurf;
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
            // Toggle any Wire Switch passed along the circuit!
            if (this.wires[curTs.targetRow]?.[curTs.targetCol] === WireType.SWITCH) {
              const sIdx = curTs.targetRow * this.level.cols + curTs.targetCol;
              const nextOn = !this.activeSwitches.has(sIdx);
              if (nextOn) this.activeSwitches.add(sIdx);
              else this.activeSwitches.delete(sIdx);
              this.recomputeWiring();
              this.audio?.powerSwitch(nextOn);
              this.addShockwave(tx, ty, 110, '#38f9d7', 420);
            }
            // Pick next conductive cell (avoid immediately reversing into prev cell)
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
              // Terminal end of wire — erupt at high speed with Dash & Double Jump restored!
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
              this.refillDash(true);
              p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
              p.airMomentumTimer = 0.65;
              p.bounceLockTimer = 0.28;
              p.grounded = false;
              this.teslaSurf = null;
              this.teslaExitCd = 0.22;
              this.audio?.teslaExit();
              this.addShockwave(p.x, p.y, 96, '#38f9d7', 480);
              this.spawnParticles(p.x, p.y, 22, '#38f9d7', 260, 0.38, 3.6, 0, 'spark');
              break;
            }
          }
        }
        if (this.teslaSurf) {
          p.vx = this.teslaSurf.dirX * TESLA_SURF_SPEED;
          p.vy = this.teslaSurf.dirY * TESLA_SURF_SPEED;
          if (this.teslaSurf.dirX !== 0) p.facing = this.teslaSurf.dirX > 0 ? 1 : -1;
          p.grounded = false;
          p.invuln = Math.max(p.invuln, 0.12);
          this.teslaSurf.trail.unshift({ x: p.x, y: p.y });
          if (this.teslaSurf.trail.length > 18) this.teslaSurf.trail.pop();
          if (Math.random() < 0.75) {
            this.spawnParticles(p.x, p.y, 1, '#7dd3fc', 120, 0.22, 2.8, 0, 'spark');
          }
        }
      }
    } else if (this.stepOrbit(p, playerDt)) {
      // Circling a star, or just let go: orbit.ts set her speed.
    } else if (this.stepGrapple(p, playerDt, ix)) {
      // On the rope, or just thrown: grapple.ts set her speed.
    } else if (this.grappleActive) {
      const g = this.grappleActive;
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
        // Release slingshot boost past anchor!
        p.vx = g.dirX * 520;
        p.vy = Math.min(-340 * p.gravDir, g.dirY * 520 - 160 * p.gravDir);
        p.airMomentumTimer = 0.55;
        p.bounceLockTimer = 0.22;
        this.grappleActive = null;
      }
      if (Math.random() < 0.7) {
        this.spawnParticles(p.x, p.y, 1, '#f59e0b', 95, 0.22, 2.8, 0, 'spark');
      }
    } else if (p.slamming) {
      p.vx = 0;
      p.vy = 1040 * p.gravDir;
      if (Math.random() < 0.85) {
        this.afterimages.push({
          x: p.x,
          player: p.playerIndex,
          y: p.y,
          facing: p.facing,
          flip: p.visualFlip,
          tilt: p.tiltAngle,
          alpha: 0.55,
          tint: '#ff8a5c',
        });
      }
    } else if (p.dashTimer > 0) {
      // Wavedash / Hyperdash: pressing Jump on ground/coyote during horizontal or down-diag Dash launches a high-speed hyper-arc!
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
        if (isTrueWavedash) this.refillDash(true);
        else p.dashCd = Math.min(p.dashCd, 0.18);
        p.vx = dirSign * 560;
        p.vy = -515 * p.gravDir;
        p.grounded = false;
        p.coyote = 0;
        p.jumpBuf = 0;
        p.airMomentumTimer = 0.65;
        p.jumpAnimTimer = 0.34;
        p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
        if (this.glueGround) {
          // Off Mag-Grip there is no run-up, not even this one: a hop at a sticky walk.
          p.vx = dirSign * STICKY_SPEED;
          p.airMomentumTimer = 0;
          this.glueJump = true;
        }
        this.applySquash(1.36, 0.72);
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
            tint: p.inDreamBlock ? '#5eead4' : undefined,
          });
        }
        if (p.dashTimer <= 0 && !p.inDreamBlock) {
          // Smooth exit momentum into controllable run/air speed on the final dash tick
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
        if (Math.random() < 0.8) {
          this.spawnParticles(
            p.x - nx * 16,
            p.y - ny * 16,
            1,
            Math.random() < 0.35 ? '#ffffff' : theme.accent,
            90,
            0.22,
            3.5,
            0
          );
        }
      }
      if (p.horizonInverted) {
        p.vy -= 760 * dt;
      }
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
          me.id !== this.hackedEnemyId &&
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

      const maxSpd = p.onSurface === 'sticky' || (this.glueJump && !p.grounded) ? STICKY_SPEED : p.onSurface === 'ice' ? 390 : 325;
      const baseAcc = p.grounded
        ? p.onSurface === 'ice'
          ? 780
          : p.onSurface === 'sticky'
          ? 3400
          : 2600
        : 1850;
      // Fighting against an active M-11 Magnet tractor beam reduces opposing foot traction slightly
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
          // Preserve crisp Wall-Jump kick away from wall during brief lock window
          p.vx += ix * acc * 0.25 * dt;
        } else if ((p.bounceLockTimer > 0 || p.airMomentumTimer > 0) && Math.abs(p.vx) > maxSpd && Math.sign(ix) === Math.sign(p.vx)) {
          // Preserve horizontal bounce / platform jump / bunny-hop momentum when steering with the launch
        } else if ((p.bounceLockTimer > 0 || p.airMomentumTimer > 0) && Math.abs(p.vx) > maxSpd) {
          p.vx += ix * acc * (p.airMomentumTimer > 0 ? 0.72 : 0.42) * dt;
        } else if (
          (p.beltCarry || (p.windCarry && !this.windStreamPrev)) &&
          Math.abs(p.vx) > maxSpd &&
          Math.sign(ix) === Math.sign(p.vx)
        ) {
          // Speed from a belt, a moving platform or a wind stream, once its timer has run out (at
          // landing): ease back to a run instead of being cut to it in one frame. Inside a stream the
          // wind keeps its usual push.
          const excess = Math.abs(p.vx) - maxSpd;
          p.vx = Math.sign(p.vx) * (maxSpd + excess * Math.pow(p.beltCarry ? BELT_CARRY_EASE : WIND_CARRY_EASE, dt));
        } else {
          p.vx = clamp(p.vx + ix * acc * dt, -top, top);
        }
      } else if (underMagnetPull) {
        // Magnetic tractor beam overcomes static floor friction with smooth slide damping
        p.vx *= Math.pow(0.16, dt);
      } else if (p.bounceLockTimer > 0 && Math.abs(p.vx) > maxSpd) {
        // Low air drag during Bounce Pad horizontal arc
        p.vx *= Math.pow(0.45, dt);
      } else if (p.airMomentumTimer > 0 && !p.grounded) {
        // Gentle aerodynamic drag so jumping off a moving Hover platform / Zip-Track / Wavedash preserves inertia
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

      // Wall-Slide fall damping when actively pressing into a climbable wall
      if (p.wallSlideDir !== 0 && !p.grounded && p.vy * p.gravDir > 155) {
        p.vy = 155 * p.gravDir;
        if (Math.random() < 0.45) {
          this.spawnParticles(p.x + p.wallSlideDir * 16, p.y, 1, theme.accent, 60, 0.22, 2.2, 60, 'spark');
        }
      }

      if (p.grounded) p.coyote = 0.11;
      else p.coyote = Math.max(0, p.coyote - dt);

      if (p.jumpBuf > 0 && this.outcome === 'none') {
        if (p.laserGrindTimer > 0) {
          // Cryo Laser Grind boosted jump off the crystallized beam!
          const gDir = ix !== 0 ? ix : p.facing;
          p.vx = gDir * Math.max(Math.abs(p.vx), 460);
          p.vy = -660 * p.gravDir;
          p.facing = gDir >= 0 ? 1 : -1;
          p.laserGrindTimer = 0;
          p.laserGrindAxis = null;
          this.refillDash(true);
          p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
          p.airMomentumTimer = 0.62;
          p.grounded = false;
          p.jumpBuf = 0;
          p.jumpAnimTimer = 0.3;
          this.applySquash(0.78, 1.28);
          this.audio?.jump();
          this.addShockwave(p.x, p.y, 58, '#7dd3fc', 360);
          this.spawnParticles(p.x, p.y, 14, '#7dd3fc', 210, 0.32, 3.2, 60, 'spark');
        } else if (p.coyote > 0) {
          const inheritedVx = p.ridingPlatVx;
          const inheritedVy =
            p.ridingPlatVy * p.gravDir < 0
              ? p.ridingPlatVy * 0.72
              : clamp(p.ridingPlatVy * p.gravDir, 0, 180) * p.gravDir * 0.35;
          p.beltCarry = false;
          if (Math.abs(inheritedVx) > 12) {
            // Speed taken from a belt or a moving platform stays with her for the whole jump.
            p.vx = clamp(p.vx + inheritedVx, -820, 820);
            p.airMomentumTimer = INHERITED_MOMENTUM_TIME;
            p.beltCarry = true;
          } else if (p.bunnyHopTimer > 0 && Math.abs(p.bunnyHopVx) > 335 && (ix === 0 || Math.sign(ix) === Math.sign(p.bunnyHopVx))) {
            // Momentum Conservation (Bunny-Hop): chaining jumps preserves 92% of high horizontal speed!
            p.vx = clamp(p.bunnyHopVx * 0.92, -780, 780);
            p.airMomentumTimer = 0.56;
            this.spawnParticles(p.x, p.y + p.gravDir * 20, 8, '#38f9d7', 140, 0.26, 2.6, 40, 'spark');
          } else if (p.onSurface === 'ice' && Math.abs(p.vx) > 330) {
            p.airMomentumTimer = 0.52;
          } else if (p.windCarry && Math.abs(p.vx) > maxSpd) {
            // Jumping with speed a wind stream gave her: it stays for the whole jump.
            p.airMomentumTimer = INHERITED_MOMENTUM_TIME;
          }
          // Mag-Grip glue holds her back: a shorter jump (about three quarters of the height), and no run-up
          // in the air either (a jump off the glue can't pick up speed before it lands).
          this.glueJump = p.onSurface === 'sticky' || this.glueGround;
          if (this.glueJump) {
            // Leaving the glue, even right off its edge in the middle of a dash, keeps no speed above a sticky walk.
            p.vx = clamp(p.vx, -STICKY_SPEED, STICKY_SPEED);
            p.airMomentumTimer = 0;
            p.beltCarry = false;
          }
          p.vy = (p.onSurface === 'sticky' ? -STICKY_JUMP_VY : -650) * p.gravDir + inheritedVy;
          p.ridingPlatVx = 0;
          p.ridingPlatVy = 0;
          p.grounded = false;
          p.coyote = 0;
          p.bunnyHopTimer = 0;
          p.jumpBuf = 0;
          p.jumpAnimTimer = 0.30;
          p.doubleJumpAnimTimer = 0;
          this.applySquash(0.82, 1.22);
          this.audio?.jump();
          this.addShockwave(p.x, p.y + p.gravDir * 20, 34, theme.accent, 210);
          this.spawnParticles(p.x, p.y + p.gravDir * 22, 10, theme.accent, 125, 0.32, 3, 140);
        } else if (input.down && this.tryPogoStrike()) {
          // Down + Jump Pogo bounce off spikes/enemies handled in tryPogoStrike()
        } else if (p.wallCoyoteTimer > 0 && p.wallCoyoteDir !== 0 && p.wallCoyoteDir !== p.lastWallJumpDir) {
          // Crisp Wall-Jump away from climbable wall (preserves Double Jump!).
          // The same wall can't be jumped from twice in a row: climbing needs two walls.
          const kickDir = (-p.wallCoyoteDir) as 1 | -1;
          p.vx = kickDir * 395;
          p.vy = -615 * p.gravDir;
          p.facing = kickDir;
          p.wallJumpLockTimer = 0.13;
          this.glueJump = false;
          p.lastWallJumpDir = p.wallCoyoteDir;
          p.wallCoyoteTimer = 0;
          p.wallSlideDir = 0;
          p.jumpBuf = 0;
          p.jumpAnimTimer = 0.3;
          this.applySquash(0.8, 1.24);
          this.audio?.wallJump();
          this.addShockwave(p.x - kickDir * 14, p.y, 44, theme.accent, 280);
          this.spawnParticles(p.x - kickDir * 14, p.y, 12, theme.accent, 160, 0.3, 3, 80, 'spark');
        } else if (p.airJumpsLeft > 0 && this.level.abilities.doubleJump) {
          p.vy = -595 * p.gravDir;
          p.airJumpsLeft -= 1;
          p.jumpBuf = 0;
          p.jumpAnimTimer = 0;
          p.doubleJumpAnimTimer = 0.44;
          this.applySquash(0.84, 1.2);
          this.audio?.airJump();
          this.addShockwave(p.x, p.y + p.gravDir * 20, 62, '#57d2ff', 330);
          this.addShockwave(p.x, p.y, 44, '#8affc8', 250);
          this.spawnParticles(p.x, p.y + p.gravDir * 20, 14, '#57d2ff', 165, 0.34, 3.4, 40);
        }
      }
      // Bypass variable jump cut during Bounce Pad / Portal launches so zero Jump timing is ever required!
      if (!input.jumpHeld && p.bounceLockTimer <= 0 && p.vy * p.gravDir < -220) {
        // Frame-rate-independent variable jump cut (~0.88 per 60Hz frame)
        p.vy *= Math.pow(0.0005, playerDt);
      }
    }

    // Unit M-11 · THE MAGNET: balanced magnetic tractor pull (grounded, airborne & Zero-G)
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
            // Overhead / elevated magnet gently lifts player off the deck
            p.vy = clamp(p.vy + ny * pullV * dt, -380, 380);
            if (p.vy * p.gravDir < -55) p.grounded = false;
          }
          if (Math.random() < 0.45) {
            this.spawnParticles(
              p.x + nx * 12,
              p.y + ny * 12,
              1,
              '#ff2a85',
              115,
              0.24,
              2.8,
              0
            );
          }
        }
      }
    }

    this.audio?.setThrusterHum(p.thrusterOn && this.outcome === 'none');

    const prevPlayerY = p.y;
    const hitInfo = this.teslaSurf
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

    // 4-way rotated Bounce Pad instant auto-launches (no jump timing required!)
    if (hitInfo.bounceLaunchX !== 0) {
      p.vx = hitInfo.bounceLaunchX;
      p.vy = -310 * p.gravDir;
      p.grounded = false;
      p.dashTimer = 0;
      p.bounceLockTimer = 0.28;
      // A spring gives the dash back, like landing does.
      this.refillDash(true);
      p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
      if (hitInfo.bounceCol >= 0 && hitInfo.bounceRow >= 0) {
        this.bounceAnimMap.set(hitInfo.bounceRow * this.level.cols + hitInfo.bounceCol, 0.36);
      }
      this.applySquash(1.32, 0.74);
      this.audio?.bounce();
      this.haptic('bounce');
      this.addShockwave(p.x, p.y, 72, '#00d4ff', 420);
      this.spawnParticles(p.x, p.y, 16, '#00d4ff', 210, 0.38, 3.6, 80);
    }
    if (hitInfo.bounceLaunchY !== 0) {
      const wasSlam = p.slamming;
      p.slamming = false;
      p.vy = hitInfo.bounceLaunchY;
      p.grounded = false;
      p.dashTimer = 0;
      p.bounceLockTimer = wasSlam ? 0.48 : 0.38;
      // A spring gives the dash back, like landing does.
      this.refillDash(true);
      p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
      if (hitInfo.bounceCol >= 0 && hitInfo.bounceRow >= 0) {
        this.bounceAnimMap.set(hitInfo.bounceRow * this.level.cols + hitInfo.bounceCol, 0.36);
      }
      this.applySquash(0.72, 1.36);
      if (wasSlam) {
        this.audio?.slamImpact();
        this.addFloatingText(p.x, p.y - 26, t('fx.bounce'), '#38f9d7', 1.05);
      }
      this.audio?.bounce();
      this.haptic('bounce');
      const sy = p.y + Math.sign(-hitInfo.bounceLaunchY) * 22;
      this.addShockwave(p.x, sy, wasSlam ? 112 : 76, '#00d4ff', 440);
      this.spawnParticles(p.x, sy, wasSlam ? 24 : 16, '#00d4ff', 220, 0.4, 3.8, 120);
    }

    // Linked Warp Portals (A <-> B or same-color pairs)
    if (this.outcome === 'none') {
      this.tryPortalTeleport(p, true);
    }
    this.settleOrbit(p, hitInfo.bounceLaunchX !== 0 || hitInfo.bounceLaunchY !== 0);
    this.settleGrapple(p, hitInfo.bounceLaunchX !== 0 || hitInfo.bounceLaunchY !== 0);
    this.tryStarCatch(p, playerDt);

    // Wall-Slide & Wall-Coyote detection (climbable solid walls excluding ELECTRO_WALL / hazards)
    p.wallSlideDir = 0;
    if (!p.grounded && !p.inZeroG && p.dashTimer <= 0 && !p.slamming && !this.grappleActive && p.wallJumpLockTimer <= 0) {
      // Probe 5 px out at three heights (head, middle, feet) so a wall edge still counts.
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

    // Surface special behaviors (Ice, Sticky, Conveyor, Crumble, Cryo Glass, Slam Impact, Bunny-Hop capture)
    p.onSurface = 'normal';
    let onConveyorVx = 0;
    if (p.grounded) {
      this.glueJump = false;
      this.glueGround = false;
      if (!p.wasGrounded && Math.abs(p.vx) > 335) {
        p.bunnyHopTimer = 0.13;
        p.bunnyHopVx = p.vx;
      }
      // Landing gives the air dash back (once the current dash has finished).
      if (!p.wasGrounded && p.dashTimer <= 0) this.refillDash(true);
      else if (p.dashTimer <= 0 && p.dashCd <= 0) p.airDashUsed = false;
      p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
      p.airMomentumTimer = 0;
      if (p.slamming) {
        p.slamming = false;
        this.audio?.slamImpact();
        this.trauma = Math.min(1, this.trauma + 0.42);
        this.addShockwave(p.x, p.y + p.gravDir * 20, 128, '#ff8a5c', 480);
        this.spawnParticles(p.x, p.y + p.gravDir * 20, 22, '#ff8a5c', 240, 0.45, 4.2, 160, 'spark');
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
        this.glueGround = true;
        // The glue grabs her: any speed above a sticky walk is gone (belt or wind carry included).
        p.vx = clamp(p.vx, -STICKY_SPEED, STICKY_SPEED);
        p.beltCarry = false;
        p.windCarry = false;
      } else if (hitInfo.touchedFloorTile === TileType.CONVEY_L || hitInfo.touchedFloorTile === TileType.CONVEY_R) {
        // Belt speed is set per belt in the studio (1 = normal).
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
        // Cryo Glass shatters if Nova slows down/stops, unless Dash or Cryo Freeze [E] reinforces it!
        if (!this.isCellFrozen(hitInfo.floorCol, hitInfo.floorRow) && p.dashTimer <= 0 && Math.abs(p.vx) < 250) {
          const gb = this.glassBlocks.find((b) => b.col === hitInfo.floorCol && b.row === hitInfo.floorRow);
          if (gb && gb.state === 'solid') {
            gb.state = 'cracking';
            gb.timer = 0.14;
          }
        }
      }
    }

    // Moving platforms rider support (both normal and inverted gravity, wall-clamped, supports H / V / Arc)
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

    // Zip-Track kinetic rail block rider & touch-trigger support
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
          zt.empty = 0;
          if (zt.state === 'idle') {
            zt.state = 'zip';
            if (!zt.sail) {
              this.audio?.zipLaunch();
              this.addShockwave(zt.x, zt.y, 64, '#38f9d7', 380);
            }
          }
        }
      }
      // Side touch / wall-cling also activates Zip-Track!
      if (
        zt.state === 'idle' &&
        !zt.sail &&
        Math.abs(p.x - zt.x) <= halfW + p.w * 0.5 + 6 &&
        Math.abs(p.y - zt.y) <= halfH + p.h * 0.5
      ) {
        zt.state = 'zip';
        this.audio?.zipLaunch();
        this.addShockwave(zt.x, zt.y, 64, '#38f9d7', 380);
      }
    }

    if (standingOnDynamic) {
      p.ridingPlatVx = carriedPlatVx;
      p.ridingPlatVy = carriedPlatVy;
      if (p.dashTimer <= 0 && !p.wasGrounded) this.refillDash(true);
      else if (p.dashTimer <= 0 && p.dashCd <= 0) p.airDashUsed = false;
    } else if (onConveyorVx !== 0) {
      p.ridingPlatVx = onConveyorVx;
      p.ridingPlatVy = 0;
    } else if (p.grounded || p.coyote <= 0) {
      p.ridingPlatVx = 0;
      p.ridingPlatVy = 0;
    }

    // 3b. Magnet Tractor Beam ([X] Attract / [V] Repel)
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
        const fx = (dx / dist) * dir * 920;
        const fy = (dy / dist) * dir * (bestCrate.floating ? 920 : 480);
        bestCrate.vx = clamp(bestCrate.vx + fx * dt, -300, 300);
        bestCrate.vy = clamp(bestCrate.vy + fy * dt, -340, 420);
        if (Math.random() < 0.35) {
          this.spawnParticles(
            bestCrate.x,
            bestCrate.y,
            1,
            attract ? '#57d2ff' : '#f472b6',
            90,
            0.24,
            2.8,
            0
          );
        }
      }
      // Repel also deflects incoming enemy plasma projectiles within 190px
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

    // 4. Crates & Pressure Plates (supports Nova, actively piloted hacked unit, AND deployed Shield SH-05 Bulwarks!)
    const hackedEntForPlates =
      this.hackedEnemyId !== null ? this.enemies.find((en) => en.id === this.hackedEnemyId && en.alive) ?? null : null;
    for (const pl of this.plates) {
      pl.pressed = pl.latchedByCrate;
      const plX = (pl.col + 0.5) * TILE_SIZE;
      const plY = pl.rotation === 2 ? pl.row * TILE_SIZE : (pl.row + 1) * TILE_SIZE;
      const pRefY = pl.rotation === 2 ? p.y - p.h * 0.5 : p.y + p.h * 0.5;
      if (Math.abs(p.x - plX) < 32 && Math.abs(pRefY - plY) < 20) {
        pl.pressed = true;
      }
      if (hackedEntForPlates) {
        const hRefY = pl.rotation === 2 ? hackedEntForPlates.y - 22 : hackedEntForPlates.y + 22;
        if (Math.abs(hackedEntForPlates.x - plX) < 34 && Math.abs(hRefY - plY) < 24) {
          pl.pressed = true;
        }
      }
      if (!pl.pressed) {
        for (const s of this.enemies) {
          if (!s.alive || s.kind !== 'shield' || s.shieldBulwarkTimer <= 0) continue;
          const sRefY = pl.rotation === 2 ? s.y - 22 : s.y + 22;
          if (Math.abs(s.x - plX) < 34 && Math.abs(sRefY - plY) < 24) {
            pl.pressed = true;
            break;
          }
        }
      }
      if (!pl.pressed && this.coopEchoTwin) {
        const twin = this.coopEchoTwin;
        const tRefY = pl.rotation === 2 ? twin.y - 20 : twin.y + 20;
        if (Math.abs(twin.x - plX) < 34 && Math.abs(tRefY - plY) < 24) {
          pl.pressed = true;
        }
      }
      // Adaptive Solo Relay: in 1-player mode, stepping on a co-op plate leaves an Echo hold timer.
      if (this.players.length === 1 && !pl.latchedByCrate && (pl.soloHoldSec ?? 0) > 0) {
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
    this.lastInputUp = input.up;
    evaluateSyncPlates(this);
    stepSoloEchoTwin(this, dt);

    let standingOnCrate = false;
    p.pushingCrate = false;
    for (const c of this.crates) {
      c.bobPhase += dt * 2.4;
      if (c.dockedPlateId) {
        const pl = this.plates.find((x) => x.id === c.dockedPlateId);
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
        // Allow player to stand cleanly on top of a docked crate
        const ddx = c.x - p.x;
        const ddy = c.y - p.y;
        const dox = (p.w + c.w) * 0.5 - Math.abs(ddx);
        const doy = (p.h + c.h) * 0.5 - Math.abs(ddy);
        if (dox > 4 && doy > 0 && doy <= dox && ddy > 0 && p.gravDir === 1 && !p.inZeroG && p.vy >= -15) {
          p.y = c.y - (c.h + p.h) * 0.5 - 0.01;
          p.vy = 0;
          p.grounded = true;
          standingOnDynamic = true;
          standingOnCrate = true;
        }
        continue;
      }

      const cCol = clamp(Math.floor(c.x / TILE_SIZE), 0, this.level.cols - 1);
      const cRow = clamp(Math.floor(c.y / TILE_SIZE), 0, this.level.rows - 1);
      const inAntigrav = c.floating || this.tiles[cRow][cCol] === TileType.ANTIGRAV;
      if (inAntigrav && Math.random() < 0.22) {
        this.spawnParticles(c.x + (Math.random() - 0.5) * 26, c.y + 18, 1, '#57d2ff', 35, 0.45, 2.2, -30, 'bubble');
      }

      // Player <-> Crate interaction (stand on top, or smooth side push)
      const dx = c.x - p.x;
      const dy = c.y - p.y;
      const ox = (p.w + c.w) * 0.5 - Math.abs(dx);
      const oy = (p.h + c.h) * 0.5 - Math.abs(dy);
      if (ox > 0 && oy > 0) {
        if (oy <= ox && !p.inZeroG && ((dy > 0 && p.gravDir === 1 && p.vy >= -15) || (dy < 0 && p.gravDir === -1 && p.vy <= 15))) {
          // Player riding on top (or inverted bottom) of crate
          const dir = dy > 0 ? -1 : 1;
          p.y = c.y + dir * ((c.h + p.h) * 0.5 + 0.01);
          p.vy = 0;
          p.grounded = true;
          standingOnDynamic = true;
          standingOnCrate = true;
          this.moveEntityClamped(p, c.vx * dt, 0, true);
        } else if (ox < oy) {
          const s = Math.sign(dx) || 1;
          p.pushingCrate = true;
          this.moveEntityClamped(c, s * ox * 0.65, 0, false);
          this.moveEntityClamped(p, -s * ox * 0.35, 0, true);
          c.vx = clamp(p.vx * 0.85 + s * 45, -195, 195);
          if (Math.abs(c.vx) > 28 && Math.random() < 0.45) {
            this.spawnParticles(c.x - s * 16, c.y + c.h * 0.5 - 2, 1, '#f59e0b', 75, 0.24, 2.2, 180, 'spark');
          }
        } else {
          const s = Math.sign(dy) || 1;
          this.moveEntityClamped(c, 0, s * oy * 0.6, false);
          this.moveEntityClamped(p, 0, -s * oy * 0.4, true);
          if (inAntigrav) {
            c.vy = clamp(c.vy + s * 80 + p.vy * 0.4, -220, 220);
          } else {
            p.vy = 0;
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
      const cHit = this.resolveGridCollisions(c, dt, false);
      if (prevCrateVy > 180 && c.vy === 0 && !inAntigrav) {
        this.spawnParticles(c.x, c.y + c.h * 0.5, 8, '#b8c4d9', 95, 0.28, 3.0, 90, 'smoke');
      }
      if (cHit.touchedFloorTile === TileType.CONVEY_L || cHit.touchedFloorTile === TileType.CONVEY_R) {
        const belt = this.conveyorSpeedAt(cHit.floorCol, cHit.floorRow);
        const beltDir = cHit.touchedFloorTile === TileType.CONVEY_R ? 1 : -1;
        this.moveEntityClamped(c, beltDir * CONVEYOR_BASE_SPEED * CONVEYOR_CRATE_FACTOR * belt * dt, 0, false);
        const minVx = 125 * belt;
        c.vx = beltDir > 0 ? Math.max(c.vx, minVx) : Math.min(c.vx, -minVx);
      }
      if (cHit.bounceLaunchX !== 0) {
        c.vx = Math.sign(cHit.bounceLaunchX) * 520;
        c.vy = -220;
        if (cHit.bounceCol >= 0 && cHit.bounceRow >= 0) {
          this.bounceAnimMap.set(cHit.bounceRow * this.level.cols + cHit.bounceCol, 0.36);
        }
        this.audio?.bounce();
      } else if (cHit.bounceLaunchY !== 0 && !inAntigrav) {
        c.vy = Math.sign(cHit.bounceLaunchY) * 580;
        if (cHit.bounceCol >= 0 && cHit.bounceRow >= 0) {
          this.bounceAnimMap.set(cHit.bounceRow * this.level.cols + cHit.bounceCol, 0.36);
        }
        this.audio?.bounce();
      }
      this.tryPortalTeleport(c, false);

      // Let non-floating crates ride moving platforms
      if (!inAntigrav) {
        for (const mp of this.platforms) {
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
              this.moveEntityClamped(c, mp.x - mp.prevX, 0, false);
            }
          }
        }
      }

      // Check plate magnetic latch
      for (const pl of this.plates) {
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
          this.score += 200;
          this.audio?.plateDock();
          this.addShockwave(plX, plY, 130, theme.accent, 420);
          this.addFloatingText(plX, plY - 26, '+200', '#38f9d7', 1.1);
          this.showToast('Crate docked on Pressure Plate! (+200)');
          break;
        }
      }
    }

    // Crate-to-crate separation so two crates never overlap
    for (let i = 0; i < this.crates.length; i++) {
      const a = this.crates[i];
      if (a.dockedPlateId) continue;
      for (let j = i + 1; j < this.crates.length; j++) {
        const b = this.crates[j];
        if (b.dockedPlateId) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const ox = (a.w + b.w) * 0.5 - Math.abs(dx);
        const oy = (a.h + b.h) * 0.5 - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          if (ox < oy) {
            const s = Math.sign(dx) || 1;
            this.moveEntityClamped(a, -s * ox * 0.5, 0, false);
            this.moveEntityClamped(b, s * ox * 0.5, 0, false);
          } else {
            const s = Math.sign(dy) || 1;
            this.moveEntityClamped(a, 0, -s * oy * 0.5, false);
            this.moveEntityClamped(b, 0, s * oy * 0.5, false);
          }
        }
      }
    }

    // Deployed SH-05 Shield Bulwark Armored Platform riding (Nova stands safely on its spike-proof armored back!)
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

    // Determine surface material underfoot for dynamic footsteps & landing audio/particles
    if (standingOnHover) p.underfootMaterial = 'hover';
    else if (standingOnCrate) p.underfootMaterial = 'crate';
    else if (hitInfo.touchedFloorTile === TileType.ICE) p.underfootMaterial = 'ice';
    else if (hitInfo.touchedFloorTile === TileType.WATER && this.isCellFrozen(hitInfo.floorCol, hitInfo.floorRow)) p.underfootMaterial = 'water_ice';
    else if (hitInfo.touchedFloorTile === TileType.STICKY) p.underfootMaterial = 'sticky';
    else if (hitInfo.touchedFloorTile === TileType.CONVEY_L || hitInfo.touchedFloorTile === TileType.CONVEY_R) p.underfootMaterial = 'conveyor';
    else if (hitInfo.touchedFloorTile === TileType.BRIDGE || hitInfo.touchedFloorTile === TileType.BRIDGE_DECK) p.underfootMaterial = 'bridge';
    else if (hitInfo.touchedFloorTile === TileType.FALL) p.underfootMaterial = 'crumble';
    else p.underfootMaterial = 'metal';

    if (!p.grounded && !p.inZeroG) {
      this.fallPeakVy = Math.max(this.fallPeakVy, Math.abs(p.vy));
    }

    // Landing impact juice (covers terrain, moving platforms, crate tops, and deployed SH-05 decks)
    if (p.grounded && !p.wasGrounded && !p.inZeroG) {
      const impact = this.fallPeakVy;
      const heavyFall = impact > 620;
      this.applySquash(heavyFall ? 1.38 : 1.22, heavyFall ? 0.68 : 0.8);
      this.audio?.land(p.underfootMaterial);
      if (heavyFall) this.haptic('land');
      const landDustCol =
        p.underfootMaterial === 'ice' || p.underfootMaterial === 'water_ice'
          ? '#a8e6ff'
          : p.underfootMaterial === 'sticky'
          ? '#5ce6b8'
          : p.underfootMaterial === 'crumble'
          ? '#f59e0b'
          : p.underfootMaterial === 'hover' || p.underfootMaterial === 'bridge'
          ? '#38f9d7'
          : p.underfootMaterial === 'crate' || p.underfootMaterial === 'conveyor'
          ? '#b8c4d9'
          : theme.wallLip;
      const footY = p.y + p.gravDir * 22;
      this.spawnParticles(p.x, footY, heavyFall ? 16 : 7, landDustCol, heavyFall ? 165 : 85, heavyFall ? 0.42 : 0.25, heavyFall ? 3.8 : 2.6, 120, 'smoke');
      if (heavyFall) {
        this.addShockwave(p.x, footY, 72, landDustCol, 340);
        this.spawnParticles(p.x, footY, 10, '#ffffff', 180, 0.3, 2.4, 180, 'spark');
        this.trauma = Math.min(1, this.trauma + 0.22);
      }
      this.fallPeakVy = 0;
    } else if (p.grounded) {
      this.fallPeakVy = 0;
    }

    this.anyPlateActive = this.plates.some((pl) => pl.pressed || pl.latchedByCrate);
    const nextLaserActive = !this.anyPlateActive;
    if (nextLaserActive !== this.laserActive) {
      const startVal = this.laserActive ? 1 : 0;
      for (let r = 0; r < this.level.rows; r++) {
        for (let c = 0; c < this.level.cols; c++) {
          if (this.tiles[r][c] === TileType.LASER_GATE) {
            this.laserAnimMap.set(r * this.level.cols + c, startVal);
          }
        }
      }
      this.laserActive = nextLaserActive;
    }

    // 5. Hazards check — forgiving inner player hurtbox vs exact rendered hazard AABBs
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
    if (!this.teslaSurf) {
      for (let r = rMin; r <= rMax && !hazardHit; r++) {
        for (let c = cMin; c <= cMax && !hazardHit; c++) {
          const t = this.tiles[r][c];
          const rot = (this.rotations[r]?.[c] ?? 0) & 3;
          const tx = c * TILE_SIZE;
          const ty = r * TILE_SIZE;
          if (this.spikeUp(t) && p.pogoGraceTimer <= 0) {
            if (rot === 0) {
              if (!standingOnShield && px0 < tx + 58 && px1 > tx + 6 && py0 < ty + 64 && py1 > ty + 24) hazardHit = true;
            } else if (rot === 1) {
              if (px0 < tx + 40 && px1 > tx && py0 < ty + 58 && py1 > ty + 6) hazardHit = true;
            } else if (rot === 2) {
              if (px0 < tx + 58 && px1 > tx + 6 && py0 < ty + 40 && py1 > ty) hazardHit = true;
            } else {
              if (px0 < tx + 64 && px1 > tx + 24 && py0 < ty + 58 && py1 > ty + 6) hazardHit = true;
            }
          } else if (t === TileType.PLASMA) {
            if (!standingOnShield && px0 < tx + 62 && px1 > tx + 2 && py0 < ty + 64 && py1 > ty + 12) hazardHit = true;
          } else if (t === TileType.WATER && !this.isCellFrozen(c, r)) {
            if (px0 < tx + 62 && px1 > tx + 2 && py0 < ty + 64 && py1 > ty + 10) {
              hazardHit = true;
              hitWaterY = ty + 12;
            }
          } else if (t === TileType.LASER_GATE && this.laserActive) {
            // Piloted or deployed Shield SH-05 parked inside a Laser Gate physically blocks the gate beam!
            const gateBlockedByShield = this.enemies.some(
              (s) =>
                s.alive &&
                s.kind === 'shield' &&
                (s.id === this.hackedEnemyId || s.shieldBulwarkTimer > 0) &&
                Math.hypot(s.x - (tx + 32), s.y - (ty + 32)) < 46
            );
            if (!gateBlockedByShield) {
              const isHoriz = rot % 2 === 1;
              const overlapsBeam = isHoriz
                ? px0 < tx + 64 && px1 > tx && py0 < ty + 44 && py1 > ty + 20
                : px0 < tx + 44 && px1 > tx + 20 && py0 < ty + 64 && py1 > ty;
              if (overlapsBeam) {
                if (this.isCellFrozen(c, r)) {
                  // Cryo Laser Grind: frozen laser crystallizes into a high-speed safe grind rail!
                  if (isHoriz) {
                    if (p.vy * p.gravDir >= -200) {
                      p.laserGrindTimer = 0.14;
                      p.laserGrindAxis = 'h';
                      this.refillDash(true);
                      p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
                      p.grounded = false;
                      const gDir = ix !== 0 ? ix : Math.abs(p.vx) > 40 ? Math.sign(p.vx) : p.facing;
                      p.vx = gDir * 540;
                      p.vy = 0;
                      p.y += (ty + 22 - p.y) * Math.min(1, dt * 18);
                      p.facing = gDir >= 0 ? 1 : -1;
                      p.airMomentumTimer = 0.55;
                    }
                  } else {
                    p.laserGrindTimer = 0.14;
                    p.laserGrindAxis = 'v';
                    this.refillDash(true);
                    p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
                    p.grounded = false;
                    p.vy = -460 * p.gravDir;
                    p.vx *= 0.85;
                    p.x += (tx + 32 - p.x) * Math.min(1, dt * 16);
                  }
                  if (this.laserGrindSfxCd <= 0) {
                    this.laserGrindSfxCd = 0.12;
                    this.audio?.laserGrindTick();
                  }
                  if (Math.random() < 0.65) {
                    this.spawnParticles(p.x, p.y + 14, 1, '#7dd3fc', 130, 0.24, 2.6, 40, 'spark');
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
    // Falling out of the world (a pit with no floor, either gravity) also kills — or returns safely if Assist Invincible is on.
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
        this.smartRespawn();
        return;
      }
      this.damagePlayer(true);
    } else if (
      this.outcome === 'none' &&
      !this.celesteRespawn &&
      // Precision worlds take one anchor per room: the first safe floor after entering it.
      (!this.level.precision || this.precisionAnchorPending) &&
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
      const footRow = clamp(Math.floor((p.y + p.gravDir * (p.h * 0.5 + 8)) / TILE_SIZE), 0, this.level.rows - 1);
      const bodyRow = clamp(Math.floor(p.y / TILE_SIZE), 0, this.level.rows - 1);
      const leftCol = clamp(Math.floor((p.x - 10) / TILE_SIZE), 0, this.level.cols - 1);
      const rightCol = clamp(Math.floor((p.x + 10) / TILE_SIZE), 0, this.level.cols - 1);
      const isPermanentSafeSupport = (col: number, row: number): boolean => {
        const ft = this.tiles[row]?.[col] ?? TileType.AIR;
        return (
          ft === TileType.SOLID ||
          ft === TileType.THIN_SOLID ||
          ft === TileType.ONEWAY ||
          ft === TileType.BRIDGE_DECK ||
          ft === TileType.ICE ||
          ft === TileType.STICKY ||
          (ft === TileType.BRIDGE && this.isTileSolid(col, row, true))
        );
      };
      const isHazardCell = (col: number, row: number): boolean => {
        const bt = this.tiles[row]?.[col] ?? TileType.AIR;
        return (
          bt === TileType.SPIKE ||
          bt === TileType.SPIKE_FRONT ||
          bt === TileType.SPIKE_BACK ||
          bt === TileType.PLASMA ||
          bt === TileType.WATER ||
          bt === TileType.LASER_GATE ||
          bt === TileType.FALL
        );
      };
      const midCol = clamp(Math.floor(p.x / TILE_SIZE), 0, this.level.cols - 1);
      if (
        isPermanentSafeSupport(leftCol, footRow) &&
        isPermanentSafeSupport(midCol, footRow) &&
        isPermanentSafeSupport(rightCol, footRow) &&
        !isHazardCell(leftCol, bodyRow) &&
        !isHazardCell(midCol, bodyRow) &&
        !isHazardCell(rightCol, bodyRow) &&
        !isHazardCell(midCol, footRow)
      ) {
        this.safeRespawnPoint = { x: p.x, y: p.y, gravDir: p.gravDir };
        if (this.precisionAnchorPending) {
          this.anchorGravCharge = p.gravCharge;
          this.anchorSwitchOn = this.switchBlockOn;
          p.anchorSide = this.worldSide;
          this.cracksSinceAnchor = [];
        }
        this.precisionAnchorPending = false;
      }
    }

    // 6. Neural Hack Update + Enemies & Projectiles (scaled by Slow Time)
    if (this.hackedEnemyId !== null && this.outcome === 'none') {
      const controlled = this.enemies.find((en) => en.id === this.hackedEnemyId && en.alive);
      if (!controlled) {
        this.ejectHack('lost');
      } else {
        this.hackLinkVisualTimer = Math.max(0, this.hackLinkVisualTimer - dt);
        this.hackBattery = Math.max(0, this.hackBattery - dt);
        this.updateHackedEnemy(controlled, dt, input);
        if (this.hackBattery <= 0) {
          this.ejectHack('battery');
        }
      }
    }
    this.updateHackBolts(dt);
    this.updateEnemies(worldDt);
    this.updateProjectiles(worldDt);

    // Neural Hack Candidate Lock & Body Danger Detection
    if (this.hackedEnemyId !== null && this.outcome === 'none') {
      this.hackCandidateId = null;
      let danger = false;
      for (const other of this.enemies) {
        if (!other.alive || other.id === this.hackedEnemyId || other.hackStunTimer > 0) continue;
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
      if (danger && !this.hackBodyDanger && this.hackAlertSfxCd <= 0) {
        this.audio?.hackAlert();
        this.hackAlertSfxCd = 1.6;
      }
      this.hackBodyDanger = danger;
    } else {
      this.hackBodyDanger = false;
      let cand: string | null = null;
      if (this.level.abilities.hacking && this.hackCooldown <= 0 && this.outcome === 'none') {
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
      this.hackCandidateId = cand;
    }

    // 7. Wiring BFS (dirty-gated so idle frames skip 19k-cell BFS!), Capacitor Charge, E-Gates & Energy Bridges
    const prevHackNodesSize = this.hackPowerNodes.size;
    for (const [idx, rem] of this.hackPowerNodes.entries()) {
      if (rem - dt <= 0) this.hackPowerNodes.delete(idx);
      else this.hackPowerNodes.set(idx, rem - dt);
    }
    if (this.hackPowerNodes.size !== prevHackNodesSize) {
      this.wiringDirty = true;
    }

    let plateSig = 0;
    for (let i = 0; i < this.plates.length; i++) {
      if (this.plates[i].pressed || this.plates[i].latchedByCrate) {
        plateSig ^= (i + 1) * 7919;
      }
    }
    let paraSig = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      const en = this.enemies[i];
      if (en.kind === 'parasite' && en.alive && en.id !== this.hackedEnemyId && en.hackStunTimer <= 0) {
        const pc = Math.floor(en.x / TILE_SIZE);
        const pr = Math.floor(en.y / TILE_SIZE);
        paraSig = (paraSig * 31 + pc * 257 + pr * 65537 + 1) | 0;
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
      const fedCaps = this.cachedFedCaps;
      const fedSet = fedCaps.length > 0 ? new Set(fedCaps) : null;
      let capCrossed = false;
      for (const cap of this.capacitorCells) {
        const prev = this.capacitorCharges.get(cap.idx) ?? 0;
        const isFed = fedSet !== null && fedSet.has(cap.idx);
        if (!isFed && prev === 0) continue;
        if (isFed && prev === 1) continue;
        // Charged Capacitor holds 100% of its electricity indefinitely until plugged into an active load (E_GATE / BRIDGE)!
        const connectedToLoad = this.capacitorLoadSet.has(cap.idx);
        if (!isFed && !connectedToLoad) continue;
        const next = isFed
          ? Math.min(1, prev + dt * 1.65)
          : Math.max(0, prev - dt * 0.18);
        this.capacitorCharges.set(cap.idx, next);
        if (
          (prev < 0.15 && next >= 0.15) ||
          (prev >= 0.15 && next < 0.15) ||
          (prev > 0.01 && next <= 0.01)
        ) {
          capCrossed = true;
        }
        if (prev < 0.15 && next >= 0.15) {
          this.addShockwave((cap.col + 0.5) * TILE_SIZE, (cap.row + 0.5) * TILE_SIZE, 220, theme.accent, 500);
        }
      }
      if (capCrossed) {
        this.recomputeWiring();
      }
    }

    for (const [idx, open] of this.gateOpenMap.entries()) {
      const target = this.powered[idx] ? 1 : 0;
      const next = open + (target - open) * Math.min(1, dt * 6);
      this.gateOpenMap.set(idx, next);
      if (this.gateSfxCd <= 0) {
        if (open < 0.25 && next >= 0.25) {
          this.gateSfxCd = 0.16;
          this.audio?.gateOpen(true);
        } else if (open >= 0.75 && next < 0.75) {
          this.gateSfxCd = 0.16;
          this.audio?.gateOpen(false);
        }
      }
    }
    for (const [idx, charge] of this.bridgeChargeMap.entries()) {
      const target = this.powered[idx] ? 1 : 0;
      const next = charge + (target - charge) * Math.min(1, dt * 5.5);
      this.bridgeChargeMap.set(idx, next);
      if (this.bridgeSfxCd <= 0 && charge < 0.25 && next >= 0.25) {
        this.bridgeSfxCd = 0.16;
        this.audio?.bridgeDeploy();
      }
    }

    // Nearest Power Switch & nearest rotatable/movable Electric Tube check around active actor (O(25) local window!)
    const activeActor = this.getActiveActor();
    const canCarryTubeNow = !activeActor.enemy || this.canEnemyCarryTube(activeActor.enemy.kind);
    p.nearSwitchIdx = null;
    p.nearTubeIdx = null;
    let bestSwDist = 78;
    let bestTubeDist = 96;
    const acCol = Math.floor(activeActor.x / TILE_SIZE);
    const acRow = Math.floor(activeActor.y / TILE_SIZE);
    const swRMin = Math.max(0, acRow - 2);
    const swRMax = Math.min(this.level.rows - 1, acRow + 2);
    const swCMin = Math.max(0, acCol - 2);
    const swCMax = Math.min(this.level.cols - 1, acCol + 2);
    for (let r = swRMin; r <= swRMax; r++) {
      for (let c = swCMin; c <= swCMax; c++) {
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

    // 7b. Proximity Key Flight -> Launch golden key gracefully from Nova toward nearby locked KEY_DOOR!
    if (this.keysHeld > 0 && this.outcome === 'none' && !this.celesteRespawn) {
      const kdC0 = Math.max(0, Math.floor(p.x / TILE_SIZE) - 2);
      const kdC1 = Math.min(this.level.cols - 1, Math.floor(p.x / TILE_SIZE) + 2);
      const kdR0 = Math.max(1, Math.floor(p.y / TILE_SIZE) - 2);
      const kdR1 = Math.min(this.level.rows - 2, Math.floor(p.y / TILE_SIZE) + 2);
      let launchedFlight = false;
      for (let c = kdC0; c <= kdC1 && !launchedFlight; c++) {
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
              this.spawnParticles(p.x, p.y - 16, 8, '#ffd166', 140, 0.34, 3.0, -20);
              launchedFlight = true;
              break;
            }
          }
        }
      }
    }

    // 8. Collectibles (Choice B: hacked units carry items in cyan orbit chain -> auto-deliver when passing near Nova!), Checkpoints & Exit Portal
    const collectItemForNova = (col: Collectible) => {
      col.collected = true;
      col.carriedByEnemyId = null;
      col.deliveringToPlayer = false;
      this.collectedEntityIds.add(col.id);
      if (col.kind === 'key') {
        this.keysHeld++;
        this.score += 150;
        this.audio?.keyPickup();
        this.pickupBurstAnims.push({
          x: col.x,
          y: col.y,
          startX: col.x,
          startY: col.y,
          kind: 'key',
          color: '#ffd166',
          t: 0,
          dur: 0.34,
        });
        this.spawnParticles(col.x, col.y, 18, '#ffd166', 180, 0.45, 3.5, 20, 'spark');
        this.addFloatingText(col.x, col.y - 20, this.level.precision ? '🔑' : '+150 🔑', '#ffd166', 1.1);
        this.showToast(t('toast.key'));
      } else {
        const isMega = col.kind === 'mega_shard';
        this.shardComboCount = this.shardComboTimer > 0 ? this.shardComboCount + 1 : 0;
        this.shardComboTimer = 1.35;
        const addPts = isMega ? 500 : 100;
        this.score += addPts;
        this.audio?.shard(isMega, this.shardComboCount);
        const burstCol = isMega ? '#fff275' : theme.accent;
        this.pickupBurstAnims.push({
          x: col.x,
          y: col.y,
          startX: col.x,
          startY: col.y,
          kind: isMega ? 'mega_shard' : 'shard',
          color: burstCol,
          t: 0,
          dur: isMega ? 0.42 : 0.28,
        });
        this.spawnParticles(
          col.x,
          col.y,
          isMega ? 26 : 14,
          burstCol,
          200,
          0.5,
          isMega ? 4.4 : 3.2,
          20,
          'shard'
        );
        if (!this.level.precision) this.addFloatingText(col.x, col.y - 18, `+${addPts}`, burstCol, isMega ? 1.25 : 0.95);
        if (isMega) {
          this.addShockwave(col.x, col.y, 140, '#fff275', 420);
          this.showToast(t('toast.megaShard'));
        }
      }
    };

    // Pass 1: Hacked unit picks up nearby collectibles into its orbiting cyan trail
    const activeHacked = activeActor.enemy;
    if (activeHacked) {
      let newlyGrabbed = 0;
      for (const col of this.collectibles) {
        if (col.collected || col.carriedByEnemyId !== null || col.deliveringToPlayer) continue;
        const rad = col.kind === 'mega_shard' ? 44 : 38;
        if (Math.hypot(activeHacked.x - col.x, activeHacked.y - col.y) < rad) {
          col.carriedByEnemyId = activeHacked.id;
          newlyGrabbed++;
          this.audio?.tubeGrab();
          this.spawnParticles(col.x, col.y, 10, '#38f9d7', 150, 0.3, 3.0, 0);
        }
      }
      if (newlyGrabbed > 0) {
        const totalCarried = this.collectibles.filter(
          (c) => !c.collected && c.carriedByEnemyId === activeHacked.id
        ).length;
        this.showToast(
          `Transport : ${totalCarried} item${totalCarried > 1 ? 's' : ''} — Passe près de Nova pour livrer (ou [H] pour déposer)`
        );
      }
    }

    // Pass 2: Update orbiting carried items, auto-delivery arcs, anti-loss carrier check, & direct Nova pickups
    const carriedByActive = activeHacked
      ? this.collectibles.filter((c) => !c.collected && c.carriedByEnemyId === activeHacked.id)
      : [];
    const nearNovaForDelivery = activeHacked !== null && Math.hypot(activeHacked.x - p.x, activeHacked.y - p.y) <= 94;

    for (const col of this.collectibles) {
      if (col.collected) continue;

      if (col.carriedByEnemyId !== null) {
        const carrier = this.enemies.find((en) => en.id === col.carriedByEnemyId && en.alive);
        if (!carrier) {
          // Anti-loss safety: carrier died -> return item cleanly to its origin!
          col.carriedByEnemyId = null;
          col.deliveringToPlayer = false;
          col.x = col.originX;
          col.y = col.originY;
          this.spawnParticles(col.x, col.y, 12, '#38f9d7', 150, 0.35, 3.0, 0);
          continue;
        }
        if (activeHacked && carrier.id === activeHacked.id && nearNovaForDelivery) {
          // Auto-deliver smoothly into Nova's body!
          col.carriedByEnemyId = null;
          col.deliveringToPlayer = true;
          this.spawnParticles(col.x, col.y, 8, '#38f9d7', 140, 0.25, 2.8, 0);
        } else {
          // Smooth cyan trailing orbit behind the carrier
          const idx = Math.max(0, carriedByActive.indexOf(col));
          const orbitAng = this.worldTime * 3.4 + idx * ((Math.PI * 2) / Math.max(3, carriedByActive.length));
          const trailX = carrier.x - carrier.facing * (24 + idx * 14) + Math.cos(orbitAng) * 10;
          const trailY = carrier.y - 10 + Math.sin(orbitAng) * 12;
          col.x += (trailX - col.x) * Math.min(1, dt * 13);
          col.y += (trailY - col.y) * Math.min(1, dt * 13);
        }
        continue;
      }

      if (col.deliveringToPlayer) {
        const dx = p.x - col.x;
        const dy = p.y - col.y;
        const d = Math.hypot(dx, dy);
        if (d < 26) {
          collectItemForNova(col);
        } else {
          const step = Math.min(d, 720 * dt);
          col.x += (dx / d) * step;
          col.y += (dy / d) * step;
        }
        continue;
      }

      // Standard direct collection by Nova's body (works for both untouched & dropped relay items!)
      const rad = col.kind === 'mega_shard' ? 38 : 32;
      if (Math.hypot(p.x - col.x, p.y - col.y) < rad) {
        collectItemForNova(col);
      }
    }

    for (const cp of this.checkpoints) {
      if (Math.hypot(p.x - cp.x, p.y - (cp.y - 32)) < 48 && (!cp.active || (this.worldMode && p.hp < p.maxHp))) {
        const newlySynced = !cp.active;
        cp.active = true;
        this.activatedCheckpointIds.add(cp.id);
        p.hp = p.maxHp;
        this.lastCheckpointAnchor = { x: cp.x, y: cp.y - 25 };
        this.lastCheckpointSaved = { id: cp.id, x: cp.x, y: cp.y - 25 };
        this.audio?.checkpoint();
        this.addShockwave(cp.x, cp.y - 36, 105, '#38f9d7', 360);
        this.spawnParticles(cp.x, cp.y - 36, 18, '#38f9d7', 160, 0.48, 3.4, -20, 'spark');
        this.addFloatingText(cp.x, cp.y - 54, this.level.precision ? t('fx.saved') : t('fx.heal'), '#38f9d7', 1.12);
        this.showToast(
          this.worldMode && newlySynced
            ? t('toast.beaconSynced')
            : this.level.precision
            ? t('toast.checkpoint')
            : t('toast.beaconActive')
        );
      }
    }

    // Metroidvania Ability Capsules
    for (const ap of this.abilityPickups) {
      if (ap.collected) continue;
      if (touchesPickup(p, ap)) {
        ap.collected = true;
        ap.takenAt = this.worldTime;
        this.collectedEntityIds.add(ap.id);
        this.level.abilities[ap.abilityKey] = true;
        if (ap.abilityKey === 'doubleJump') {
          p.airJumpsLeft = Math.max(p.airJumpsLeft, 1);
        }
        this.pendingAbilityUnlock = ap.abilityKey;
        this.unlockBannerKey = ap.abilityKey;
        this.unlockBannerTimer = 5;
        const meta = ABILITY_LABELS[ap.abilityKey];
        this.score += 500;
        this.audio?.powerUp();
        this.pickupBurstAnims.push({
          x: ap.x,
          y: ap.y,
          startX: ap.x,
          startY: ap.y,
          kind: 'ability',
          color: meta.color,
          abilityKey: ap.abilityKey,
          t: 0,
          dur: 0.44,
        });
        this.addShockwave(ap.x, ap.y, 150, meta.color, 420);
        this.spawnParticles(ap.x, ap.y, 28, meta.color, 230, 0.58, 4.2, 10, 'shard');
        // The card at the top of the screen says what it is.
        if (!this.level.precision) this.addFloatingText(ap.x, ap.y - 30, '+500', meta.color, 1.25);
      }
    }

    // In-Engine Story Triggers (defer if Nova is plummeting fast down a vertical shaft so cutscenes don't freeze mid-drop)
    // Optional ones (terminals, carcasses) wait for Up while Nova stands at the prop.
    this.readableStoryId = null;
    const upPressed = input.up && !this.readUpHeld;
    this.readUpHeld = input.up;
    for (const st of this.storyTriggers) {
      if (!st.cutsceneId) continue;
      if (st.optional) {
        if (this.outcome !== 'none' || !p.grounded) continue;
        if (Math.abs(p.x - (st.x + 56)) > 60 || Math.abs(p.y - st.y) > 70) continue;
        this.readableStoryId = st.id;
        if (upPressed) {
          st.triggered = true;
          this.playedCutsceneIds.add(st.cutsceneId);
          this.pendingCutsceneTrigger = st.cutsceneId;
        }
        continue;
      }
      if (st.triggered || (st.after && !this.waitedFor(st, p.x))) continue;
      if (this.reachesScene(st, p)) {
        if (!st.aside && !p.grounded && !p.inZeroG && Math.abs(p.vy) > 220) continue;
        st.triggered = true;
        if (!this.playedCutsceneIds.has(st.cutsceneId)) {
          this.playedCutsceneIds.add(st.cutsceneId);
          this.pendingCutsceneTrigger = st.cutsceneId;
        }
      }
    }

    // Hollow Knight / Super Metroid Seamless Edge Crossing along open room borders
    if (this.entryEdgeSuppress) {
      const clearLeft = this.entryEdgeSuppress === 'left' && p.x > 16;
      const clearRight = this.entryEdgeSuppress === 'right' && p.x < this.level.cols * TILE_SIZE - 16;
      const clearTop = this.entryEdgeSuppress === 'top' && p.y > 16;
      const clearBot = this.entryEdgeSuppress === 'bottom' && p.y < this.level.rows * TILE_SIZE - 16;
      if (clearLeft || clearRight || clearTop || clearBot) {
        this.entryEdgeSuppress = null;
      }
    }

    const camGlobalX = this.worldCol * TILE_SIZE + this.camera.x;
    const camGlobalY = this.worldRow * TILE_SIZE + this.camera.y;

    if (this.outcome === 'none' && !this.pendingTransition && this.doorTransitionCd <= 0 && this.edgeNeighbors.length > 0) {
      const worldW = this.level.cols * TILE_SIZE;
      const worldH = this.level.rows * TILE_SIZE;
      const gX = this.worldCol * TILE_SIZE + p.x;
      const gY = this.worldRow * TILE_SIZE + p.y;
      const rowCell = clamp(Math.floor(p.y / TILE_SIZE), 0, this.level.rows - 1);
      const colCell = clamp(Math.floor(p.x / TILE_SIZE), 0, this.level.cols - 1);

      let exitEdge: EdgeDirection | null = null;
      let target: EdgeNeighborRoom | null = null;
      const passGX = gX;
      const passGY = gY;

      if (this.entryEdgeSuppress !== 'right' && p.x >= worldW + 2 && (input.right || p.vx > 8 || p.dashTimer > 0) && !this.isTileSolid(this.level.cols - 1, rowCell, false)) {
        target = findSeamlessTargetAtEdge(this.edgeNeighbors, 'right', (this.worldCol + this.level.cols) * TILE_SIZE, gY);
        if (target) exitEdge = 'right';
      } else if (this.entryEdgeSuppress !== 'left' && p.x <= -2 && (input.left || p.vx < -8 || p.dashTimer > 0) && !this.isTileSolid(0, rowCell, false)) {
        target = findSeamlessTargetAtEdge(this.edgeNeighbors, 'left', this.worldCol * TILE_SIZE, gY);
        if (target) exitEdge = 'left';
      } else if (this.entryEdgeSuppress !== 'bottom' && p.y >= worldH + 2 && (p.vy > 8 || input.down) && !this.isTileSolid(colCell, this.level.rows - 1, false)) {
        target = findSeamlessTargetAtEdge(this.edgeNeighbors, 'bottom', gX, (this.worldRow + this.level.rows) * TILE_SIZE);
        if (target) exitEdge = 'bottom';
      } else if (this.entryEdgeSuppress !== 'top' && p.y <= -2 && (p.vy < -8 || input.up) && !this.isTileSolid(colCell, 0, false)) {
        target = findSeamlessTargetAtEdge(this.edgeNeighbors, 'top', gX, this.worldRow * TILE_SIZE);
        if (target) exitEdge = 'top';
      }

      if (exitEdge && target) {
        if (this.hackedEnemyId !== null) this.ejectHack('manual');
        if (p.carriedTube) this.returnCarriedTubeToOrigin();
        this.pendingTransition = {
          fromRoomId: this.level.id,
          exitEdge,
          targetRoomId: target.roomId,
          globalX: passGX,
          globalY: passGY,
          enterVx: p.vx,
          enterVy: p.vy,
          enterGravDir: p.gravDir,
          enterFacing: p.facing,
          cameraGlobalX: camGlobalX,
          cameraGlobalY: camGlobalY,
          zoneBlendFrom: this.level.zone !== target.zone ? this.level.zone : undefined,
        };
      }
    }

    if (this.hasExit && this.outcome === 'none' && !this.victoryAscension && Math.hypot(p.x - this.exitPoint.x, p.y - (this.exitPoint.y - 52)) < 46) {
      this.victoryAscension = { timer: 0, dur: 0.78, startX: p.x, startY: p.y };
      this.score += 1000;
      this.audio?.setThrusterHum(false);
      this.audio?.victory();
      this.addShockwave(this.exitPoint.x, this.exitPoint.y - 52, 220, theme.accent, 520);
      this.spawnParticles(this.exitPoint.x, this.exitPoint.y - 52, 46, theme.accent, 280, 0.9, 4.5, 20, 'spark');
      this.addFloatingText(this.exitPoint.x, this.exitPoint.y - 84, this.level.precision ? t('fx.exit') : t('fx.exitScore'), theme.accent, 1.3);
    }

    // 9. Animation springs, antenna & continuous multi-room camera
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
      p.grounded &&
        !p.inZeroG &&
        p.dashTimer <= 0 &&
        Math.abs(p.vx) > 135 &&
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
        const stepDustCol =
          p.underfootMaterial === 'ice' || p.underfootMaterial === 'water_ice'
            ? '#a8e6ff'
            : p.underfootMaterial === 'sticky'
            ? '#5ce6b8'
            : p.underfootMaterial === 'crumble'
            ? '#f59e0b'
            : p.underfootMaterial === 'hover' || p.underfootMaterial === 'bridge'
            ? '#38f9d7'
            : '#94a3b8';
        this.spawnParticles(
          p.x - p.facing * 4,
          p.y + p.gravDir * (p.h * 0.5 - 1),
          p.onSurface === 'sticky' ? 3 : 2,
          stepDustCol,
          45,
          0.22,
          2.2,
          90,
          p.onSurface === 'sticky' ? 'droplet' : 'smoke'
        );
      }
      if (p.skidding && Math.random() < 0.45) {
        this.spawnParticles(
          p.x + Math.sign(p.vx) * 6,
          p.y + p.gravDir * (p.h * 0.5 - 1),
          1,
          p.onSurface === 'ice' ? '#a8e6ff' : '#cbd5e1',
          75,
          0.24,
          2.4,
          60,
          p.onSurface === 'ice' ? 'shard' : 'smoke'
        );
      }
    } else p.state = 'idle';

    // Low-HP warning wisps when Nova is down to 1 HP
    if (this.outcome === 'none' && !this.celesteRespawn && p.hp === 1) {
      this.lowHpSmokeCd -= dt;
      if (this.lowHpSmokeCd <= 0) {
        this.lowHpSmokeCd = 0.22;
        this.spawnParticles(p.x - p.facing * 4, p.y - 4, 1, '#94a3b8', 35, 0.52, 4.2, -55, 'smoke');
        if (Math.random() < 0.45) {
          this.spawnParticles(p.x, p.y, 1, '#ff2a78', 95, 0.28, 2.2, 160, 'spark');
        }
      }
    }

    this.updateVerletAntenna(dt);
    this.updateVisualFX(dt);

    if (this.continuousRegions.length > 0) {
      const reg = this.getRegionAtPixel(p.x, p.y);
      if (reg && reg.id !== this.currentRegionId) {
        const prevZone = this.level.zone;
        if (this.level.precision) {
          this.precisionAnchorPending = true;
          // Each room starts with its switch blocks in their initial state.
          this.setSwitchStateQuiet(true);
          this.switchContact = true;
        }
        this.currentRegionId = reg.id;
        this.visitedRegionIds.add(reg.id);
        this.level.name = reg.name;
        this.level.hint = reg.hint;
        this.level.zone = reg.zone;
        this.pendingRoomChange = reg.id;
        this.applaud();
        this.sectorBanner = {
          title: reg.name,
          subtitle: sectorLabel(reg.name, reg.zone) || ZONES[reg.zone].name,
          color: ZONES[reg.zone].accent,
          timer: 2.6,
          maxTimer: 2.6,
        };
        if (reg.zone !== prevZone) {
          this.zoneBlendFrom = prevZone;
          this.zoneBlendTimer = 0.55;
          this.audio?.setZone(reg.zone);
          this.startZoneShutter(prevZone, reg.zone);
        }
      }
    }

    const worldW = this.level.cols * TILE_SIZE;
    const worldH = this.level.rows * TILE_SIZE;
    const camFocus =
      this.hackedEnemyId !== null ? this.enemies.find((en) => en.id === this.hackedEnemyId && en.alive) ?? null : null;
    const focusX = camFocus ? camFocus.x : p.x;
    const focusY = camFocus ? camFocus.y : p.y;
    const focusVx = camFocus ? camFocus.vx : p.vx;
    const focusVy = camFocus ? camFocus.vy : p.vy;
    const focusFacing = camFocus ? camFocus.facing : p.facing;

    // Hollow Knight-style Camera:
    // 1) Horizontal & vertical deadzones prevent camera snapping when turning in place or micro-hopping
    if (this.cameraFocusX === 0 && this.cameraFocusY === 0) {
      this.cameraFocusX = focusX;
      this.cameraFocusY = focusY;
    }
    const deadzoneX = 48;
    if (focusX > this.cameraFocusX + deadzoneX) {
      this.cameraFocusX = focusX - deadzoneX;
    } else if (focusX < this.cameraFocusX - deadzoneX) {
      this.cameraFocusX = focusX + deadzoneX;
    }

    const deadzoneYUp = 52;
    const deadzoneYDown = 34;
    if (focusY < this.cameraFocusY - deadzoneYUp) {
      this.cameraFocusY = focusY + deadzoneYUp;
    } else if (focusY > this.cameraFocusY + deadzoneYDown) {
      this.cameraFocusY = focusY - deadzoneYDown;
    } else if (!camFocus && p.grounded && !p.inZeroG) {
      // Gently recenter vertical anchor once settled on solid ground
      this.cameraFocusY += (focusY - this.cameraFocusY) * Math.min(1, dt * 4.2);
    }

    // 2) Slow, progressive forward look-ahead ONLY when actively moving (never whips on quick turns!)
    const isMovingActively =
      Math.abs(focusVx) > 58 || (!camFocus && (input.left || input.right || p.dashTimer > 0));
    if (isMovingActively) {
      const targetLookX = focusFacing * (camFocus ? 52 : 64);
      this.cameraLookX += (targetLookX - this.cameraLookX) * Math.min(1, dt * 2.2);
    }

    // 3) Hollow Knight look-down after brief ~0.35s hold while standing still
    const wantsLookDown = !camFocus && p.grounded && !p.inZeroG && Math.abs(p.vx) < 25 && input.down;
    if (wantsLookDown) {
      this.cameraLookHoldTimer += dt;
    } else {
      this.cameraLookHoldTimer = 0;
    }
    const targetLookY = wantsLookDown && this.cameraLookHoldTimer >= 0.35 ? 92 * p.gravDir : 0;
    this.cameraLookY += (targetLookY - this.cameraLookY) * Math.min(1, dt * 4.5);

    let minCamX = 0;
    let maxCamX = Math.max(0, worldW - this.camera.w);
    let minCamY = 0;
    let maxCamY = Math.max(0, worldH - this.camera.h);
    if (this.continuousRegions.length > 0 && !camFocus) {
      const activeReg =
        this.continuousRegions.find((r) => r.id === this.currentRegionId) ??
        this.getRegionAtPixel(p.x, p.y);
      if (activeReg) {
        const rLeft = activeReg.localCol0 * TILE_SIZE;
        const rRight = (activeReg.localCol0 + activeReg.cols) * TILE_SIZE;
        const rTop = activeReg.localRow0 * TILE_SIZE;
        const rBot = (activeReg.localRow0 + activeReg.rows) * TILE_SIZE;
        const hasOpenNeighbor = (side: 'left' | 'right' | 'top' | 'bottom') =>
          this.continuousRegions.some((other) => {
            // In precision worlds the camera never looks across into another chapter.
            if (other.id === activeReg.id || (this.level.precision && other.zone !== activeReg.zone)) return false;
            const oLeft = other.localCol0 * TILE_SIZE;
            const oRight = (other.localCol0 + other.cols) * TILE_SIZE;
            const oTop = other.localRow0 * TILE_SIZE;
            const oBot = (other.localRow0 + other.rows) * TILE_SIZE;
            if (side === 'right') return oLeft === rRight && oTop < rBot && oBot > rTop;
            if (side === 'left') return oRight === rLeft && oTop < rBot && oBot > rTop;
            if (side === 'bottom') return oTop === rBot && oLeft < rRight && oRight > rLeft;
            return oBot === rTop && oLeft < rRight && oRight > rLeft;
          });

        const goalMinX = hasOpenNeighbor('left') ? 0 : rLeft;
        const goalMaxX = hasOpenNeighbor('right') ? Math.max(0, worldW - this.camera.w) : Math.max(goalMinX, rRight - this.camera.w);
        const goalMinY = hasOpenNeighbor('top') ? 0 : rTop;
        const goalMaxY = hasOpenNeighbor('bottom') ? Math.max(0, worldH - this.camera.h) : Math.max(goalMinY, rBot - this.camera.h);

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
    } else if (this.worldMode && this.edgeNeighbors.length > 0 && !camFocus) {
      for (const nb of this.edgeNeighbors) {
        if (nb.worldCol === this.worldCol + this.level.cols) {
          maxCamX = Math.max(maxCamX, worldW - this.camera.w * 0.42);
        } else if (nb.worldCol + nb.cols === this.worldCol) {
          minCamX = Math.min(minCamX, -this.camera.w * 0.58);
        }
        if (nb.worldRow === this.worldRow + this.level.rows) {
          maxCamY = Math.max(maxCamY, worldH - this.camera.h * 0.42);
        } else if (nb.worldRow + nb.rows === this.worldRow) {
          minCamY = Math.min(minCamY, -this.camera.h * 0.58);
        }
      }
    }

    const targetX = clamp(this.cameraFocusX + this.cameraLookX - this.camera.w * 0.5, minCamX, maxCamX);
    const targetY = clamp(this.cameraFocusY + this.cameraLookY - this.camera.h * 0.52, minCamY, maxCamY);
    const yFollowRate = Math.abs(focusVy) > 420 ? 9.5 : 5.8;
    this.camera.x += (targetX - this.camera.x) * Math.min(1, dt * 5.6);
    this.camera.y += (targetY - this.camera.y) * Math.min(1, dt * yFollowRate);
  }

  /** The mechanical boss of an old room, when she is in there with it. */
  public bossAround() {
    return this.enemies.find(
      (e) =>
        e.kind === 'boss' &&
        e.alive &&
        (this.continuousRegions.length === 0 ||
          this.entityOriginRoom[e.id] === this.currentRegionId ||
          Math.hypot(e.x - this.player.x, e.y - this.player.y) < 1200)
    );
  }

  public getHudSnapshot(): HudSnapshot {
    let shardsTotal = 0;
    let shardsCollected = 0;
    for (let i = 0; i < this.collectibles.length; i++) {
      const col = this.collectibles[i];
      if (col.kind === 'shard' || col.kind === 'mega_shard') {
        shardsTotal++;
        if (col.collected) shardsCollected++;
      }
    }
    const bossEnt = this.bossAround();

    return {
      score: Math.round(this.score),
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      shardsCollected,
      shardsTotal,
      keys: this.keysHeld,
      dashReady: this.player.dashCd <= 0 && (!this.player.airDashUsed || this.player.grounded || this.player.inZeroG),
      dashCooldown: this.player.dashCd,
      // While a freeze runs, E freezes again around her, so the button is ready then too.
      freezeReady: this.player.freezeCd <= 0 || this.player.freezeTimer > 0,
      freezeCooldown: this.player.freezeCd,
      freezeActive: this.player.freezeTimer,
      slowReady: this.player.slowCd <= 0,
      slowCooldown: this.player.slowCd,
      slowActive: this.player.slowTimer,
      magnetMode: this.player.magnetMode,
      airJumpReady: this.player.airJumpsLeft > 0,
      gravDir: this.player.gravDir,
      inZeroG: this.player.inZeroG,
      elapsedTime: this.elapsedTime,
      deaths: this.deaths,
      precision: !!this.level.precision,
      gravCharge: this.player.gravCharge,
      levelName: this.level.name,
      zoneName: sectorLabel(this.level.name, this.level.zone) || ZONES[this.level.zone].name,
      hint: this.level.hint,
      abilities: { ...this.level.abilities },
      carryingTube: this.player.carriedTube ? this.player.carriedTube.wireType : null,
      carryingTubeCharge:
        this.player.carriedTube?.wireType === WireType.CAPACITOR
          ? (this.player.carriedTube.charge ?? 0)
          : null,
      hackingActive: this.hackedEnemyId !== null,
      hackingReady: Boolean(this.level.abilities.hacking && this.hackCooldown <= 0 && this.hackCandidateId !== null),
      hackingCooldown: this.hackCooldown,
      hackingBattery: this.hackBattery,
      hackingMaxBattery: this.hackMaxBattery,
      hackingUnitName:
        this.hackedEnemyId !== null
          ? (() => {
              const he = this.enemies.find((en) => en.id === this.hackedEnemyId);
              return he ? this.getHackedUnitMeta(he.kind).name : null;
            })()
          : null,
      hackingUnitHint:
        this.hackedEnemyId !== null
          ? (() => {
              const he = this.enemies.find((en) => en.id === this.hackedEnemyId);
              return he ? this.getHackedUnitMeta(he.kind).hint : null;
            })()
          : null,
      hackingBodyInDanger: this.hackBodyDanger,
      boss: bossEnt
        ? {
            name: 'SENTINEL PRIME · UNIT Ω-01',
            hp: bossEnt.hp,
            maxHp: bossEnt.maxHp,
            overdrive: bossEnt.overdrive,
            vulnerable: bossEnt.state === 'overheat',
          }
        : null,
      unlockBannerKey: this.unlockBannerKey,
      outcome: this.outcome,
      playerCount: this.players.length,
      mpMode: this.mpMode,
      playersHud: this.players.map((pl): HudPlayerBadge => ({
        index: pl.playerIndex,
        colorHex: pl.colorHex,
        hp: pl.hp,
        maxHp: pl.maxHp,
        dashReady: pl.dashCd <= 0 && (!pl.airDashUsed || pl.grounded || pl.inZeroG),
        gravCharge: pl.gravCharge,
        deaths: pl.deaths,
        inBubble: pl.bubbleRespawn !== null,
        raceRoomWins: pl.raceRoomWins,
        raceFinishTime: pl.raceFinishTime,
        isHacked: pl.hackedEnemyId !== null,
      })),
      raceLastWinner: this.raceLastWinner,
      raceRoomNumber: this.raceRoomNumber,
      ghostTimeDiff: this.ghostTimeDiff,
    };
  }
}

// The methods below live in ./simulation/ and are attached to the prototype here.
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export interface GameSimulation
  extends MethodsOf<typeof levelLoadingMethods>,
    MethodsOf<typeof effectsMethods>,
    MethodsOf<typeof playerActionsMethods>,
    MethodsOf<typeof hackMethods>,
    MethodsOf<typeof tubesMethods>,
    MethodsOf<typeof worldMechanicsMethods>,
    MethodsOf<typeof orbitMethods>,
    MethodsOf<typeof sidesMethods>,
    MethodsOf<typeof fallenMethods>,
    MethodsOf<typeof chaseMethods>,
    MethodsOf<Pick<typeof critterMethods, 'addCritter' | 'updateCritters' | 'resetCritters'>>,
    MethodsOf<Pick<typeof duelMethods, 'addDuel' | 'updateDuels'>>,
    MethodsOf<typeof grappleMethods>,
    MethodsOf<typeof collisionMethods>,
    MethodsOf<typeof enemiesMethods>,
    MethodsOf<typeof precisionMethods>,
    MethodsOf<typeof multiplayerMethods> {}
attachMethods(GameSimulation, [levelLoadingMethods, effectsMethods, playerActionsMethods, hackMethods, tubesMethods, worldMechanicsMethods, orbitMethods, grappleMethods, collisionMethods, enemiesMethods, precisionMethods, sidesMethods, fallenMethods, critterMethods, chaseMethods, { addDuel: duelMethods.addDuel, updateDuels: duelMethods.updateDuels }, multiplayerMethods]);
