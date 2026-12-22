import type { GameStyle } from './style';

export const TILE_SIZE = 64;
/** Reach of Cryo Freeze [E]: what lies within this many pixels of the player is frozen (4.5 tiles, the Neural Hack reach). */
export const FREEZE_RADIUS = 288;
/** How long Cryo Freeze [E] lasts, and the last seconds of it during which the ice warns that it will thaw. */
export const FREEZE_DURATION = 6;
export const FREEZE_WARN_TIME = 1.5;
/** How long the frozen circle stays on screen after each press of E, fading out. */
export const FREEZE_FLASH_TIME = 0.7;

export type AppMode = 'title' | 'playing' | 'paused' | 'gameover' | 'editor';

export type GravityDir = 1 | -1;

export type ZoneId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export interface ZoneTheme {
  id: ZoneId;
  name: string;
  subtitle: string;
  tint: string;
  voidDeep: string;
  wall: string;
  wallCore: string;
  wallEdge: string;
  wallLip: string;
  accent: string;
  ambientLight: string;
  danger: string;
  blinker: string;
  fgDark: string;
  particleStyle: 'dust' | 'snow' | 'ember' | 'data' | 'ash' | 'goldMotes' | 'spores' | 'rain';
  overlayStyle: 'lampFlicker' | 'neonFanSign' | 'spaceStrobe' | 'cavernCrystal' | 'godRays' | 'bioPulse' | 'neonReflections' | 'eclipseHalo';
  midiRoot: number;
  bpmMs: number;
}

export const ZONES: Record<ZoneId, ZoneTheme> = {
  0: {
    id: 0,
    name: 'THE FALL',
    subtitle: 'Subterranean Entry Shaft',
    tint: '#122038',
    voidDeep: '#070d18',
    wall: '#2c4668',
    wallCore: '#17263b',
    wallEdge: '#5280ab',
    wallLip: '#88bee8',
    accent: '#57d2ff',
    ambientLight: '#a3b8d2',
    danger: '#ff4b6e',
    blinker: '#b478ff',
    fgDark: '#050a14',
    particleStyle: 'dust',
    overlayStyle: 'lampFlicker',
    midiRoot: 45,
    bpmMs: 280,
  },
  1: {
    id: 1,
    name: 'GRAVITY LAB',
    subtitle: 'Inversion Testing Wing',
    tint: '#1d183d',
    voidDeep: '#0b091c',
    wall: '#3c3373',
    wallCore: '#201a45',
    wallEdge: '#6657b5',
    wallLip: '#9d8feb',
    accent: '#c08bff',
    ambientLight: '#b0a4d6',
    danger: '#ff3e7f',
    blinker: '#5ce1ff',
    fgDark: '#080614',
    particleStyle: 'dust',
    overlayStyle: 'lampFlicker',
    midiRoot: 47,
    bpmMs: 266,
  },
  2: {
    id: 2,
    name: 'FROZEN SECTOR',
    subtitle: 'Cryogenic Conduit Vault',
    tint: '#0e2838',
    voidDeep: '#051119',
    wall: '#20526a',
    wallCore: '#112c3b',
    wallEdge: '#3ca0c4',
    wallLip: '#82daf2',
    accent: '#7ff0ff',
    ambientLight: '#4f86a0',
    danger: '#ff5268',
    blinker: '#c08bff',
    fgDark: '#040d14',
    particleStyle: 'snow',
    overlayStyle: 'neonFanSign',
    midiRoot: 43,
    bpmMs: 274,
  },
  3: {
    id: 3,
    name: 'MAGNETIC CORE',
    subtitle: 'Thermal Induction Ring',
    tint: '#241726',
    voidDeep: '#120a14',
    wall: '#45334a',
    wallCore: '#271c2b',
    wallEdge: '#805b73',
    wallLip: '#cf8e99',
    accent: '#ff8a5c',
    ambientLight: '#c8ab9c',
    danger: '#ff2e55',
    blinker: '#c77dff',
    fgDark: '#0d070e',
    particleStyle: 'ember',
    overlayStyle: 'neonFanSign',
    midiRoot: 41,
    bpmMs: 250,
  },
  4: {
    id: 4,
    name: 'ZERO POINT',
    subtitle: 'Orbital Dock',
    tint: '#141b36',
    voidDeep: '#080c1c',
    wall: '#2d3766',
    wallCore: '#181e3d',
    wallEdge: '#5262b3',
    wallLip: '#8aa0ed',
    accent: '#8affc8',
    ambientLight: '#a4b2d4',
    danger: '#ff3e7f',
    blinker: '#c06cff',
    fgDark: '#050814',
    particleStyle: 'dust',
    overlayStyle: 'spaceStrobe',
    midiRoot: 48,
    bpmMs: 258,
  },
  5: {
    id: 5,
    name: 'THE COLLAPSE',
    subtitle: 'Deep Core Spire',
    tint: '#1e1417',
    voidDeep: '#0e090b',
    wall: '#423034',
    wallCore: '#251a1d',
    wallEdge: '#7d5952',
    wallLip: '#db936a',
    accent: '#ffb03a',
    ambientLight: '#8a6458',
    danger: '#ff3344',
    blinker: '#d57bff',
    fgDark: '#0b0607',
    particleStyle: 'ash',
    overlayStyle: 'cavernCrystal',
    midiRoot: 40,
    bpmMs: 242,
  },
  // Chapter 7, La Centrale: gunmetal and amber hazard paint, so the cyan Tesla rails stand out.
  6: {
    id: 6,
    name: 'THE POWER PLANT',
    subtitle: 'Heart Feed Grid',
    tint: '#141a20',
    voidDeep: '#0a0e12',
    wall: '#36434f',
    wallCore: '#242e38',
    wallEdge: '#5d7182',
    wallLip: '#93a9bb',
    accent: '#ffc24a',
    ambientLight: '#6b7f92',
    danger: '#ff4d5e',
    blinker: '#b98cff',
    fgDark: '#06090c',
    particleStyle: 'ember',
    overlayStyle: 'lampFlicker',
    midiRoot: 43,
    bpmMs: 252,
  },
  // Chapter 8, Les Archives: ink-violet stacks and pale lamps, quiet rooms to think in.
  7: {
    id: 7,
    name: 'THE ARCHIVES',
    subtitle: 'Protocol Memory Vault',
    tint: '#15121f',
    voidDeep: '#0b0912',
    wall: '#3b3452',
    wallCore: '#28223a',
    wallEdge: '#625a80',
    wallLip: '#a99fd0',
    accent: '#e8d9a8',
    ambientLight: '#6c6290',
    danger: '#ff4d6d',
    blinker: '#7ff0ff',
    fgDark: '#07060b',
    particleStyle: 'dust',
    overlayStyle: 'cavernCrystal',
    midiRoot: 46,
    bpmMs: 300,
  },
  // Biomes from the AI Studio version (8 is chapter 10, La Cathédrale; the others are free for worlds made in the editor).
  8: {
    id: 8,
    name: 'SOLAR CATHEDRAL',
    subtitle: 'Golden Stained-Glass Sanctum',
    tint: '#241712',
    voidDeep: '#0d0712',
    wall: '#523c34',
    wallCore: '#281c1a',
    wallEdge: '#c89252',
    wallLip: '#f6c978',
    accent: '#ffd166',
    ambientLight: '#7c686c',
    danger: '#ff4d6d',
    blinker: '#f59e0b',
    fgDark: '#09040c',
    particleStyle: 'goldMotes',
    overlayStyle: 'godRays',
    midiRoot: 50, // D3 — heroic Dorian/Lydian cathedral brass
    bpmMs: 214,
  },
  9: {
    id: 9,
    name: 'BIO-ABYSS',
    subtitle: 'Bioluminescent Coral Trench',
    tint: '#06202a',
    voidDeep: '#020b12',
    wall: '#164652',
    wallCore: '#0b262e',
    wallEdge: '#27a39b',
    wallLip: '#62f2de',
    accent: '#2ef2d6',
    ambientLight: '#0c2632',
    danger: '#ff4fa3',
    blinker: '#a3ff6b',
    fgDark: '#02090e',
    particleStyle: 'spores',
    overlayStyle: 'bioPulse',
    midiRoot: 42, // F#2 — deep oceanic Dorian symphony
    bpmMs: 222,
  },
  10: {
    id: 10,
    name: 'NEON OVERPASS',
    subtitle: 'Cyber-Rain Skybridge',
    tint: '#18102e',
    voidDeep: '#070614',
    wall: '#2f2957',
    wallCore: '#171430',
    wallEdge: '#5b56ad',
    wallLip: '#90f1ff',
    accent: '#38f9ff',
    ambientLight: '#6d67a8',
    danger: '#ff3b9a',
    blinker: '#ffb84d',
    fgDark: '#05040d',
    particleStyle: 'rain',
    overlayStyle: 'neonReflections',
    midiRoot: 48, // C3 — soaring cyber synth-brass anthem
    bpmMs: 196,
  },
  11: {
    id: 11,
    name: 'ASTRAL RUINS',
    subtitle: 'Floating Eclipse Monoliths',
    tint: '#19142b',
    voidDeep: '#070511',
    wall: '#3f355c',
    wallCore: '#201a36',
    wallEdge: '#9b8ec9',
    wallLip: '#f2e8ff',
    accent: '#e9d5ff',
    ambientLight: '#5a5080',
    danger: '#fb7185',
    blinker: '#99f6e4',
    fgDark: '#05030b',
    particleStyle: 'goldMotes',
    overlayStyle: 'eclipseHalo',
    midiRoot: 52, // E3 — monumental Lydian-Phrygian eclipse hymn
    bpmMs: 210,
  },
};

export const ZONE_LIST: ZoneTheme[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((id) => ZONES[id as ZoneId]);

export type Rotation = 0 | 1 | 2 | 3;

export type FootstepMaterial =
  | 'metal'
  | 'ice'
  | 'water_ice'
  | 'sticky'
  | 'conveyor'
  | 'bridge'
  | 'crumble'
  | 'hover'
  | 'crate';

/** Tile IDs stored in the 2D level grid */
export enum TileType {
  AIR = 0,
  SOLID = 1,
  ONEWAY = 2,
  ICE = 3,
  STICKY = 4,
  BOUNCE = 5,
  CONVEY_L = 6,
  CONVEY_R = 7,
  CRACK = 8,
  FALL = 9,
  ANTIGRAV = 10,
  SPIKE = 11,
  PLASMA = 12,
  WATER = 13,
  LASER_GATE = 14,
  E_GATE = 15,
  BRIDGE = 16,
  KEY_DOOR = 17,
  PORTAL_A = 18,
  PORTAL_B = 19,
  BRIDGE_DECK = 20,
  SWITCH_TRIG = 21,
  SWITCH_A = 22,
  SWITCH_B = 23,
  THIN_SOLID = 24,
  DREAM = 25,
  WIND = 26,
  BEAT_A = 27,
  BEAT_B = 28,
  BUMPER = 29,
  GLASS = 30,
  ELECTRO_WALL = 31,
  TESLA_NODE = 32,
  CRYO_PISTON = 33,
  KINETIC_MEM = 34,
  /** A star Nova circles (rotation 1: a dying star). See simulation/orbit.ts. */
  STAR = 35,
}

/** Wiring layer IDs (separate overlay so conduits & tubes can run over AIR, ANTIGRAV, or SOLID!) */
export enum WireType {
  NONE = 0,
  SOURCE = 1,
  SWITCH = 2,
  CONDUIT = 3,
  CAPACITOR = 4,
  GATE_NODE = 5,
  BRIDGE_NODE = 6,
  TUBE_STRAIGHT = 7,
  TUBE_ELBOW = 8,
  TUBE_TEE = 9,
}

/** Placed entity types (objects, progression, enemies) */
export type EntityKind =
  | 'spawn'
  | 'spawn_slot'
  | 'exit'
  | 'checkpoint'
  | 'plate'
  | 'crate'
  | 'float_crate'
  | 'plat_h'
  | 'plat_v'
  | 'plat_arc'
  | 'zip_track'
  | 'dash_crystal'
  | 'gravity_crystal'
  | 'grapple_node'
  | 'shard'
  | 'mega_shard'
  | 'key'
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
  | 'boss'
  | 'room_door'
  | 'ability_pickup'
  | 'story_trigger';

export type AbilityKey = keyof LevelAbilities;

/** Scenery drawn next to a story trigger: Helios terminal, or the carcass of an earlier Nova unit. */
export type StoryProp = 'terminal' | 'nova_carcass';

export interface PlacedEntity {
  id: string;
  kind: EntityKind;
  col: number;
  row: number;
  rotation?: Rotation;
  targetRoomId?: string;
  targetDoorId?: string;
  doorLabel?: string;
  abilityKey?: AbilityKey;
  cutsceneId?: string;
  prop?: StoryProp;
  /** Story trigger read only on demand: Nova stands at its prop and presses Up. */
  optional?: boolean;
  moveDist?: number;
  moveSpeed?: number;
  arcDeg?: number;
  arcRadius?: number;
  /** Optional player slot (2–8) for dedicated multiplayer start pads ('spawn_slot'). */
  playerSlot?: number;
  /**
   * Optional solo echo hold duration (seconds) for co-op pressure plates ('plate').
   * In solo (1 player), stepping off leaves a holographic echo holding the plate for this duration;
   * in duo/multiplayer (2+ players), teammates must hold the plate live.
   */
  soloHoldSec?: number;
  /** Group identifier for synchronized multi-player plates (must be held together to latch open). */
  syncGroup?: string;
}

export interface LevelAbilities {
  gravityFlip: boolean;
  dash: boolean;
  freeze: boolean;
  slowTime?: boolean;
  magnet?: boolean;
  doubleJump?: boolean;
  hacking?: boolean;
}

export interface LevelData {
  id: string;
  name: string;
  zone: ZoneId;
  cols: number;
  rows: number;
  abilities: LevelAbilities;
  hint: string;
  tiles: number[][]; // TileType[rows][cols]
  wires: number[][]; // WireType[rows][cols]
  rotations?: number[][]; // Rotation[rows][cols] (0=Up/0°, 1=Right/90°, 2=Down/180°, 3=Left/270°)
  entities: PlacedEntity[];
  isBuiltIn?: boolean;
  updatedAt?: number;
  /**
   * Precision rules (the Protocol campaign): one hit = instant respawn on the last safe floor,
   * gravity flips need a violet crystal charge, ice can't be climbed, no pogo on spikes,
   * chapters are joined by airlocks.
   */
  precision?: boolean;
  /** The look the room wears in play. Absent: the look of its chapter, or the first look of the game. */
  style?: GameStyle;
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  message: string;
}

export type PaletteCategory = 'terrain' | 'hazards' | 'wiring' | 'objects' | 'enemies';

export interface PaletteItem {
  id: string;
  label: string;
  shortDesc: string;
  category: PaletteCategory;
  layer: 'tile' | 'wire' | 'entity';
  tileType?: TileType;
  wireType?: WireType;
  entityKind?: EntityKind;
  abilityKey?: AbilityKey;
  rotatable?: boolean;
  accentColor: string;
}

export const PALETTE_ITEMS: PaletteItem[] = [
  // Terrain
  { id: 'tile_solid', label: 'Solid Hull', shortDesc: 'Auto-tiled wall & floor', category: 'terrain', layer: 'tile', tileType: TileType.SOLID, accentColor: '#4b59a5' },
  { id: 'tile_thin_solid', label: 'Thin Beam', shortDesc: 'Rotatable [R] 18px 4-edge solid beam', category: 'terrain', layer: 'tile', tileType: TileType.THIN_SOLID, rotatable: true, accentColor: '#798ce0' },
  { id: 'tile_oneway', label: 'One-Way Deck', shortDesc: 'Rotatable [R] pass-up barrier (solid under feet)', category: 'terrain', layer: 'tile', tileType: TileType.ONEWAY, rotatable: true, accentColor: '#57d2ff' },
  { id: 'tile_bridge_deck', label: 'Bridge', shortDesc: 'Rotatable [R] suspension bridge ([S] drops through)', category: 'terrain', layer: 'tile', tileType: TileType.BRIDGE_DECK, rotatable: true, accentColor: '#38f9d7' },
  { id: 'tile_ice', label: 'Cryo Ice', shortDesc: 'Low-friction slippery floor', category: 'terrain', layer: 'tile', tileType: TileType.ICE, accentColor: '#7ff0ff' },
  { id: 'tile_sticky', label: 'Mag-Grip', shortDesc: 'High-friction bio-magnetic surface', category: 'terrain', layer: 'tile', tileType: TileType.STICKY, accentColor: '#a8ff60' },
  { id: 'tile_bounce', label: 'Bounce Pad', shortDesc: 'Rotatable [R] instant auto-launcher', category: 'terrain', layer: 'tile', tileType: TileType.BOUNCE, rotatable: true, accentColor: '#00d4ff' },
  { id: 'tile_convey_l', label: 'Conveyor Left', shortDesc: 'Pushes player & crates left', category: 'terrain', layer: 'tile', tileType: TileType.CONVEY_L, rotatable: true, accentColor: '#ff9f43' },
  { id: 'tile_convey_r', label: 'Conveyor Right', shortDesc: 'Pushes player & crates right', category: 'terrain', layer: 'tile', tileType: TileType.CONVEY_R, rotatable: true, accentColor: '#ff9f43' },
  { id: 'tile_crack', label: 'Cracked Wall', shortDesc: 'Dash [Shift] to shatter touched tile', category: 'terrain', layer: 'tile', tileType: TileType.CRACK, accentColor: '#ff8a5c' },
  { id: 'tile_fall', label: 'Crumble Bridge', shortDesc: 'Thin cracked deck — shakes & falls', category: 'terrain', layer: 'tile', tileType: TileType.FALL, accentColor: '#e08e6d' },
  { id: 'tile_antigrav', label: 'Zero-G Field', shortDesc: 'Activates 360° Thruster', category: 'terrain', layer: 'tile', tileType: TileType.ANTIGRAV, accentColor: '#8affc8' },
  { id: 'tile_portal', label: 'Portail', shortDesc: 'Relié aux portails du même canal (couleur + symbole) : 2 = aller-retour, 3+ = boucle. [C] canal, [R] sortie', category: 'terrain', layer: 'tile', tileType: TileType.PORTAL_A, rotatable: true, accentColor: '#38f9d7' },
  { id: 'tile_switch_trig', label: 'ON/OFF Switch', shortDesc: 'Touch/hit to flip Switch Blocks A ↔ B', category: 'terrain', layer: 'tile', tileType: TileType.SWITCH_TRIG, accentColor: '#38f9d7' },
  { id: 'tile_switch_a', label: 'Switch Block A', shortDesc: 'Cyan block — solid when ON', category: 'terrain', layer: 'tile', tileType: TileType.SWITCH_A, accentColor: '#38f9d7' },
  { id: 'tile_switch_b', label: 'Switch Block B', shortDesc: 'Magenta block — solid when OFF', category: 'terrain', layer: 'tile', tileType: TileType.SWITCH_B, accentColor: '#e040fb' },
  { id: 'tile_tesla_node', label: 'Conducteur Tesla', shortDesc: 'Dash [Shift] dedans pour surfer en arc électrique sur tout le câble !', category: 'terrain', layer: 'tile', tileType: TileType.TESLA_NODE, accentColor: '#38f9d7' },
  { id: 'tile_cryo_piston', label: 'Piston Cryo', shortDesc: 'Rotatable [R] — Cryo [E] le dilate en glace solide (3 blocs par défaut, réglable)', category: 'terrain', layer: 'tile', tileType: TileType.CRYO_PISTON, rotatable: true, accentColor: '#7ff0ff' },
  { id: 'tile_kinetic_mem', label: 'Mémoire Cinétique', shortDesc: 'Enregistre ton vecteur vitesse/direction et le rejoue au passage suivant', category: 'terrain', layer: 'tile', tileType: TileType.KINETIC_MEM, accentColor: '#fbbf24' },
  { id: 'tile_star', label: 'Étoile', shortDesc: 'Attrape Nova en l’air et la fait tourner : SAUT = partir tout droit, DASH = partir où tu veux. [R] = étoile mourante', category: 'terrain', layer: 'tile', tileType: TileType.STAR, rotatable: true, accentColor: '#e9d5ff' },
  { id: 'tile_wind', label: 'Turbine à Vent', shortDesc: 'Rotatable [R] 4 directions, portée réglable — Cryo [E] fige les pales', category: 'terrain', layer: 'tile', tileType: TileType.WIND, rotatable: true, accentColor: '#7dd3fc' },
  { id: 'tile_beat_a', label: 'Bloc Rythme 1', shortDesc: 'Alterne automatiquement — Slow Time [A/Q] ralentit le tempo', category: 'terrain', layer: 'tile', tileType: TileType.BEAT_A, accentColor: '#22d3ee' },
  { id: 'tile_beat_b', label: 'Bloc Rythme 2', shortDesc: 'Alterne en opposition au Rythme 1 — ralenti par Slow Time', category: 'terrain', layer: 'tile', tileType: TileType.BEAT_B, accentColor: '#fbbf24' },
  { id: 'tile_bumper', label: 'Flèche Turbo', shortDesc: 'Rotatable [R] 4 diagonales (↗↘↙↖) + recharge Dash', category: 'terrain', layer: 'tile', tileType: TileType.BUMPER, rotatable: true, accentColor: '#facc15' },
  { id: 'tile_dream', label: 'Champ de Phase', shortDesc: 'Dash [Shift] dedans pour le traverser — tu ressors avec ton Dash. Un mur à l’intérieur est mortel', category: 'terrain', layer: 'tile', tileType: TileType.DREAM, accentColor: '#5eead4' },
  { id: 'tile_glass', label: 'Verre Cryo', shortDesc: 'Se brise à l’arrêt — traverse en Dash ou fige avec Cryo [E]', category: 'terrain', layer: 'tile', tileType: TileType.GLASS, accentColor: '#bae6fd' },

  // Hazards
  { id: 'tile_spike', label: 'Spikes', shortDesc: 'Rotatable [R] floor/wall/ceiling (Pogo: Down+Jump)', category: 'hazards', layer: 'tile', tileType: TileType.SPIKE, rotatable: true, accentColor: '#ff3e7f' },
  { id: 'tile_electro_wall', label: 'Paroi Électrifiée', shortDesc: 'Mur anti-accroche — bloque Wall-Slide & Wall-Jump', category: 'hazards', layer: 'tile', tileType: TileType.ELECTRO_WALL, accentColor: '#fb7185' },
  { id: 'tile_plasma', label: 'Plasma Pit', shortDesc: 'Incinerates on contact', category: 'hazards', layer: 'tile', tileType: TileType.PLASMA, accentColor: '#ff3e7f' },
  { id: 'tile_water', label: 'Deep Water', shortDesc: 'Deadly until frozen [E]', category: 'hazards', layer: 'tile', tileType: TileType.WATER, accentColor: '#38bdf8' },
  { id: 'tile_laser', label: 'Laser Gate', shortDesc: 'Rotatable [R] V/H laser — Cryo [E] = Surf de Faisceau !', category: 'hazards', layer: 'tile', tileType: TileType.LASER_GATE, rotatable: true, accentColor: '#ff3e7f' },

  // Wiring, Electric Tubes & Gates
  { id: 'wire_source', label: 'Power Source', shortDesc: 'BFS energy generator', category: 'wiring', layer: 'wire', wireType: WireType.SOURCE, accentColor: '#8affc8' },
  { id: 'wire_switch', label: 'Power Switch', shortDesc: 'Toggle circuit with [C]', category: 'wiring', layer: 'wire', wireType: WireType.SWITCH, accentColor: '#ffd166' },
  { id: 'wire_conduit', label: 'Energy Wire', shortDesc: 'Auto-connects BFS power', category: 'wiring', layer: 'wire', wireType: WireType.CONDUIT, accentColor: '#8affc8' },
  { id: 'wire_tube_straight', label: 'Electric Tube (I)', shortDesc: 'Rotate [C] · Move [G] / Drag', category: 'wiring', layer: 'wire', wireType: WireType.TUBE_STRAIGHT, rotatable: true, accentColor: '#57d2ff' },
  { id: 'wire_tube_elbow', label: 'Electric Elbow (L)', shortDesc: 'Rotate [C] · Move [G] / Drag', category: 'wiring', layer: 'wire', wireType: WireType.TUBE_ELBOW, rotatable: true, accentColor: '#57d2ff' },
  { id: 'wire_tube_tee', label: 'Electric Tee (T)', shortDesc: 'Rotate [C] · Move [G] / Drag', category: 'wiring', layer: 'wire', wireType: WireType.TUBE_TEE, rotatable: true, accentColor: '#57d2ff' },
  { id: 'wire_capacitor', label: 'Capacitor', shortDesc: 'Stores & relays power', category: 'wiring', layer: 'wire', wireType: WireType.CAPACITOR, accentColor: '#57d2ff' },
  { id: 'tile_egate', label: 'Electric Gate', shortDesc: 'Rotatable [R] powered blast door', category: 'wiring', layer: 'tile', tileType: TileType.E_GATE, rotatable: true, accentColor: '#8affc8' },
  { id: 'tile_bridge', label: 'Energy Bridge', shortDesc: 'Solidifies when powered', category: 'wiring', layer: 'tile', tileType: TileType.BRIDGE, accentColor: '#8affc8' },
  { id: 'tile_keydoor', label: 'Key Door', shortDesc: 'Rotatable [R] locked security door', category: 'wiring', layer: 'tile', tileType: TileType.KEY_DOOR, rotatable: true, accentColor: '#ffd166' },
  { id: 'ent_plate', label: 'Pressure Plate', shortDesc: 'Rotatable [R] floor/ceiling plate', category: 'wiring', layer: 'entity', entityKind: 'plate', rotatable: true, accentColor: '#ff5c8a' },

  // Objects
  { id: 'ent_spawn', label: 'Player Spawn', shortDesc: 'Level start point (P1 / Solo, unique)', category: 'objects', layer: 'entity', entityKind: 'spawn', accentColor: '#8affc8' },
  { id: 'ent_spawn_slot', label: 'Spawn Multi (P2–P8)', shortDesc: 'Dedicated start pad for player P2–P8 (Co-op / Race)', category: 'objects', layer: 'entity', entityKind: 'spawn_slot', accentColor: '#57d2ff' },
  { id: 'ent_exit', label: 'Exit Portal', shortDesc: 'Level finish goal (unique)', category: 'objects', layer: 'entity', entityKind: 'exit', accentColor: '#57d2ff' },
  { id: 'ent_checkpoint', label: 'Checkpoint', shortDesc: 'Saves respawn & heals HP', category: 'objects', layer: 'entity', entityKind: 'checkpoint', accentColor: '#8affc8' },
  { id: 'ent_crate', label: 'Gravity Crate', shortDesc: 'Pushable & magnetic [X/V]', category: 'objects', layer: 'entity', entityKind: 'crate', accentColor: '#ffb03a' },
  { id: 'ent_float_crate', label: 'Float Crate', shortDesc: 'Zero-G & magnetic [X/V] crate', category: 'objects', layer: 'entity', entityKind: 'float_crate', accentColor: '#8affc8' },
  { id: 'ent_plat_h', label: 'Hover Plat (H)', shortDesc: 'Horizontal moving platform (dist & speed)', category: 'objects', layer: 'entity', entityKind: 'plat_h', accentColor: '#798ce0' },
  { id: 'ent_plat_v', label: 'Hover Plat (V)', shortDesc: 'Vertical moving platform (dist & speed)', category: 'objects', layer: 'entity', entityKind: 'plat_v', accentColor: '#798ce0' },
  { id: 'ent_plat_arc', label: 'Hover Plat (Arc)', shortDesc: 'Rotatable [R] arc / orbit platform', category: 'objects', layer: 'entity', entityKind: 'plat_arc', rotatable: true, accentColor: '#38f9d7' },
  { id: 'ent_grapple_node', label: 'Ancre Grappin', shortDesc: 'C = lancer la corde. Jaune : te tire et te lance. [R] bleue : te balance, SAUT pour lâcher. Peut rouler sur un rail', category: 'objects', layer: 'entity', entityKind: 'grapple_node', rotatable: true, accentColor: '#f59e0b' },
  { id: 'ent_shard', label: 'Data Shard', shortDesc: 'Collectible (+100 pts)', category: 'objects', layer: 'entity', entityKind: 'shard', accentColor: '#8affc8' },
  { id: 'ent_dash_crystal', label: 'Dash Crystal', shortDesc: 'Touch in mid-air to refill the dash', category: 'objects', layer: 'entity', entityKind: 'dash_crystal', accentColor: '#38f9d7' },
  { id: 'ent_gravity_crystal', label: 'Gravity Crystal', shortDesc: 'Gives one gravity flip charge (precision worlds)', category: 'objects', layer: 'entity', entityKind: 'gravity_crystal', accentColor: '#c084fc' },
  { id: 'ent_mega_shard', label: 'Mega Shard', shortDesc: 'Rare collectible (+500 pts)', category: 'objects', layer: 'entity', entityKind: 'mega_shard', accentColor: '#fff275' },
  { id: 'ent_key', label: 'Security Key', shortDesc: 'Unlocks Key Doors', category: 'objects', layer: 'entity', entityKind: 'key', accentColor: '#ffd166' },
  { id: 'ent_story_trigger', label: 'Story Trigger', shortDesc: 'Launches a cutscene on first entry', category: 'objects', layer: 'entity', entityKind: 'story_trigger', accentColor: '#c08bff' },
  { id: 'ent_mod_gravity', label: 'Mod: Gravity Flip', shortDesc: 'Unlocks Gravity Flip [F]', category: 'objects', layer: 'entity', entityKind: 'ability_pickup', abilityKey: 'gravityFlip', accentColor: '#8affc8' },
  { id: 'ent_mod_dash', label: 'Mod: Phase Dash', shortDesc: 'Unlocks Dash [Shift] (breaks CRACK)', category: 'objects', layer: 'entity', entityKind: 'ability_pickup', abilityKey: 'dash', accentColor: '#8affc8' },
  { id: 'ent_mod_doublejump', label: 'Mod: Air Boost', shortDesc: 'Unlocks Double Jump [Space]', category: 'objects', layer: 'entity', entityKind: 'ability_pickup', abilityKey: 'doubleJump', accentColor: '#57d2ff' },
  { id: 'ent_mod_magnet', label: 'Mod: Magnet Beam', shortDesc: 'Unlocks Magnet [X / V]', category: 'objects', layer: 'entity', entityKind: 'ability_pickup', abilityKey: 'magnet', accentColor: '#57d2ff' },
  { id: 'ent_mod_freeze', label: 'Mod: Cryo Freeze', shortDesc: 'Unlocks Cryo Freeze [E] (freezes Water)', category: 'objects', layer: 'entity', entityKind: 'ability_pickup', abilityKey: 'freeze', accentColor: '#7ff0ff' },
  { id: 'ent_mod_slowtime', label: 'Mod: Slow Time', shortDesc: 'Unlocks Slow Time [Q]', category: 'objects', layer: 'entity', entityKind: 'ability_pickup', abilityKey: 'slowTime', accentColor: '#a78bfa' },
  { id: 'ent_mod_hacking', label: 'Mod: Neural Hack', shortDesc: 'Unlocks Neural Hack [H] (enemy control)', category: 'objects', layer: 'entity', entityKind: 'ability_pickup', abilityKey: 'hacking', accentColor: '#38f9d7' },

  // Enemies (21 Faction Units & Boss)
  { id: 'ent_sentinel', label: 'Sentinel (S-04)', shortDesc: 'Rotatable [R] ground patroller', category: 'enemies', layer: 'entity', entityKind: 'sentinel', rotatable: true, accentColor: '#e879f9' },
  { id: 'ent_drone', label: 'Drone (D-02)', shortDesc: 'Orbital searchlight probe', category: 'enemies', layer: 'entity', entityKind: 'drone', accentColor: '#4ef2d2' },
  { id: 'ent_turret', label: 'Turret (T-03)', shortDesc: 'Rotatable [R] 4-wall 2-HP turret', category: 'enemies', layer: 'entity', entityKind: 'turret', rotatable: true, accentColor: '#ff3e7f' },
  { id: 'ent_jumper', label: 'Jumper (J-04)', shortDesc: 'Kinetic charging leaper', category: 'enemies', layer: 'entity', entityKind: 'jumper', accentColor: '#f472b6' },
  { id: 'ent_shield', label: 'Shield (SH-05)', shortDesc: 'Rotatable [R] Aegis — flank rear!', category: 'enemies', layer: 'entity', entityKind: 'shield', rotatable: true, accentColor: '#5eead4' },
  { id: 'ent_parasite', label: 'Parasite (P-06)', shortDesc: 'Siphons BFS conduits & tubes', category: 'enemies', layer: 'entity', entityKind: 'parasite', accentColor: '#c06cff' },
  { id: 'ent_blinker', label: 'Blinker (B-07)', shortDesc: 'Phase warper (Cyan KO bonus)', category: 'enemies', layer: 'entity', entityKind: 'blinker', accentColor: '#d946ef' },
  { id: 'ent_shooter', label: 'Shooter (R-08)', shortDesc: 'Rotatable [R] tri-rail artillery — crit during cyan cool!', category: 'enemies', layer: 'entity', entityKind: 'shooter', rotatable: true, accentColor: '#e879f9' },
  { id: 'ent_alarm', label: 'Alarm (A-10)', shortDesc: 'Bi-rotor acoustic beacon', category: 'enemies', layer: 'entity', entityKind: 'alarm', accentColor: '#ff2a78' },
  { id: 'ent_magnet', label: 'Magnet (M-11)', shortDesc: 'Dipole pull/repulse — hit cyan!', category: 'enemies', layer: 'entity', entityKind: 'magnet', accentColor: '#f472b6' },
  { id: 'ent_manta', label: 'Manta (H-12)', shortDesc: 'Basin hunter — breach & cool', category: 'enemies', layer: 'entity', entityKind: 'manta', accentColor: '#38f9d7' },
  { id: 'ent_cutter', label: 'Cutter (C-13)', shortDesc: 'Rotatable [R] floor/ceiling blade slasher', category: 'enemies', layer: 'entity', entityKind: 'cutter', rotatable: true, accentColor: '#ff2e97' },
  { id: 'ent_lens', label: 'Lens (L-14)', shortDesc: 'Mirror-shard bounce laser prism', category: 'enemies', layer: 'entity', entityKind: 'lens', accentColor: '#67f2e8' },
  { id: 'ent_coil', label: 'Coil (W-15)', shortDesc: 'Serpentine harpoon — hit tail or anchored!', category: 'enemies', layer: 'entity', entityKind: 'coil', accentColor: '#c06cff' },
  { id: 'ent_tether', label: 'Tether (X-16)', shortDesc: 'Dyade de Coupure — dash cord to sever!', category: 'enemies', layer: 'entity', entityKind: 'tether', accentColor: '#e040fb' },
  { id: 'ent_lattice', label: 'Lattice (F-21)', shortDesc: '4-Shard Fractal — dash cyan Relay Core!', category: 'enemies', layer: 'entity', entityKind: 'lattice', accentColor: '#38f9d7' },
  { id: 'ent_horizon', label: 'Horizon (Z-22)', shortDesc: 'Zero-G Anomaly — dash Cyan Slingshot Gate!', category: 'enemies', layer: 'entity', entityKind: 'horizon', accentColor: '#38f9d7' },
  { id: 'ent_pendulum', label: 'Pendulum (V-18)', shortDesc: 'Adaptive ceiling scythe — dash Cyan Clutch in Stall!', category: 'enemies', layer: 'entity', entityKind: 'pendulum', accentColor: '#e040fb' },
  { id: 'ent_glaive', label: 'Glaive (R-29)', shortDesc: 'Rotatable [R] boomerang falcon — deflect Cyan blade!', category: 'enemies', layer: 'entity', entityKind: 'glaive', rotatable: true, accentColor: '#38f9d7' },
  { id: 'ent_dredge', label: 'Dredge (D-30)', shortDesc: 'Rotatable [R] sub-surface shark — breach, Freeze [E] & Magnet [X/V]!', category: 'enemies', layer: 'entity', entityKind: 'dredge', rotatable: true, accentColor: '#ff3cac' },
  { id: 'ent_boss', label: 'Sentinel Prime (Ω-01)', shortDesc: 'Final Boss · 6 HP Sovereign', category: 'enemies', layer: 'entity', entityKind: 'boss', accentColor: '#ff2a78' },
];

export type EditorTool = 'select' | 'brush' | 'erase' | 'rect' | 'fill' | 'eyedropper' | 'rotate';

export interface RenderPipelineFlags {
  parallax: boolean;
  autoTile: boolean;
  lightmap: boolean;
  emissive: boolean;
  foreground: boolean;
  grayscale: boolean;
  screenShake?: boolean;
}

export type MultiplayerMode = 'none' | 'coop' | 'race';

export type PlayerInputKind = 'kbd_solo' | 'kbd_p1' | 'kbd_p2' | 'pad';

export interface PlayerSlotConfig {
  index: number;
  colorHex: string;
  inputKind: PlayerInputKind;
  padIndex?: number;
}

export interface HudPlayerBadge {
  index: number;
  colorHex: string;
  hp: number;
  maxHp: number;
  gravCharge: number;
  dashReady: boolean;
  inBubble: boolean;
  raceRoomWins: number;
  deaths?: number;
  raceFinishTime?: number | null;
  isHacked?: boolean;
}

export interface RaceChapterRecord {
  chapterIndex: number;
  bestTime: number;
  winnerSlot: number;
  updatedAt: number;
}

export interface HudSnapshot {
  score: number;
  hp: number;
  maxHp: number;
  shardsCollected: number;
  shardsTotal: number;
  keys: number;
  dashReady: boolean;
  dashCooldown: number;
  freezeReady: boolean;
  freezeCooldown: number;
  freezeActive: number;
  slowReady: boolean;
  slowCooldown: number;
  slowActive: number;
  magnetMode: 'off' | 'attract' | 'repel';
  airJumpReady: boolean;
  gravDir: GravityDir;
  inZeroG: boolean;
  elapsedTime: number;
  deaths: number;
  precision: boolean;
  gravCharge: number;
  levelName: string;
  zoneName: string;
  hint: string;
  abilities: LevelAbilities;
  carryingTube: WireType | null;
  carryingTubeCharge: number | null;
  hackingActive: boolean;
  hackingReady: boolean;
  hackingCooldown: number;
  hackingBattery: number;
  hackingMaxBattery: number;
  hackingUnitName: string | null;
  hackingUnitHint: string | null;
  hackingBodyInDanger: boolean;
  boss: {
    name: string;
    hp: number;
    maxHp: number;
    overdrive: boolean;
    vulnerable: boolean;
  } | null;
  unlockBannerKey?: AbilityKey | null;
  outcome: 'none' | 'victory' | 'defeat';
  playerCount: number;
  mpMode: MultiplayerMode;
  playersHud: HudPlayerBadge[];
  raceLastWinner: number | null;
  raceRoomNumber: number;
  ghostTimeDiff: number | null;
}

/** ai = Helios, perigee = the parasite voice, echo = an old recording (unit logs, Dr Varan). */
export type CutsceneSpeakerId = 'nova' | 'ai' | 'sentinel' | 'system' | 'perigee' | 'echo';

export type CutsceneMood = 'calm' | 'alert' | 'corrupted';

export type CutsceneStep =
  | {
      id: string;
      type: 'dialogue';
      speaker: CutsceneSpeakerId;
      name: string;
      text: string;
      mood?: CutsceneMood;
      accent?: string;
    }
  | {
      id: string;
      type: 'camera';
      col: number;
      row: number;
      zoom?: number;
      durationSec?: number;
      holdSec?: number;
    }
  | {
      id: string;
      type: 'wait';
      durationSec: number;
    }
  | {
      id: string;
      type: 'fx';
      effect: 'shake' | 'shockwave' | 'flash' | 'slowmo';
      col?: number;
      row?: number;
      color?: string;
      durationSec?: number;
    }
  | {
      id: string;
      type: 'actor';
      action?: 'walk' | 'run' | 'dash' | 'flip_gravity' | 'pose';
      targetCol?: number;
      facing?: 1 | -1;
      moveDx?: number;
      durationSec?: number;
    }
  | {
      id: string;
      type: 'title_card';
      kicker?: string;
      title: string;
      subtitle?: string;
      zone?: ZoneId;
      durationSec?: number;
    }
  | {
      id: string;
      type: 'cg_card';
      title: string;
      subtitle: string;
      zone?: ZoneId;
      durationSec?: number;
    }
  | {
      id: string;
      type: 'media_video';
      title?: string;
      mediaId?: string;
      url?: string;
      caption?: string;
      muted?: boolean;
    }
  | {
      id: string;
      type: 'media_image';
      title?: string;
      mediaId?: string;
      url?: string;
      audioMediaId?: string;
      durationSec?: number;
      caption?: string;
      pan?: 'none' | 'zoom_in' | 'zoom_out' | 'pan_right';
    };

export interface CutsceneSequence {
  id: string;
  title: string;
  steps: CutsceneStep[];
}

export interface WorldRoom {
  level: LevelData;
  worldCol: number;
  worldRow: number;
}

export type EdgeDirection = 'left' | 'right' | 'top' | 'bottom';

export interface EdgeNeighborRoom {
  roomId: string;
  roomName: string;
  zone: ZoneId;
  worldCol: number;
  worldRow: number;
  cols: number;
  rows: number;
  tiles: number[][];
  rotations?: number[][];
  entities?: PlacedEntity[];
}

export interface WorldData {
  id: string;
  name: string;
  startRoomId: string;
  startAbilities: LevelAbilities;
  rooms: WorldRoom[];
  cutscenes: CutsceneSequence[];
  isBuiltIn?: boolean;
  updatedAt?: number;
  /**
   * For the game's own world: fingerprints of the game's version of every room and cutscene when this
   * copy was built. Your edits are what differs from these, so a game update arriving while the studio
   * is open is never mistaken for an edit of yours (see roomEdits.ts).
   */
  codeBase?: WorldCodeBase;
}

export interface WorldCodeBase {
  rooms: Record<string, string>;
  cutscenes: Record<string, string>;
  startRoomId: string;
  /** Where the game placed each room ([col, row]), so a stored copy can follow when the game moves it. */
  pos?: Record<string, [number, number]>;
}

export interface RoomDeltaState {
  brokenCrackCells: number[];
  unlockedKeyDoorCells: number[];
  activeSwitchCells: number[];
  switchBlockOn?: boolean;
  collectedEntityIds: string[];
  defeatedBoss?: boolean;
}

export interface MetroidvaniaSaveState {
  worldId: string;
  currentRoomId: string;
  saveRoomId: string;
  saveSpawnX: number;
  saveSpawnY: number;
  unlockedAbilities: LevelAbilities;
  hp: number;
  maxHp: number;
  keysHeld: number;
  score: number;
  elapsedTime: number;
  /** Deaths so far in this run (shown by the precision HUD). */
  deaths?: number;
  /** Deaths and seconds spent in each room (closed when the player leaves the room). */
  roomStats?: Record<string, { deaths: number; time: number }>;
  /** Room the player is in now, with the clock and death count when they entered it. */
  roomEnter?: { roomId: string; time: number; deaths: number };
  /** Timed run of one chapter, started on entering it; recorded when the chapter is cleared. */
  chapterRun?: { index: number; startTime: number; startDeaths: number };
  visitedRoomIds: string[];
  activatedCheckpoints?: string[];
  playedCutscenes: string[];
  roomDeltas: Record<string, RoomDeltaState>;
  updatedAt: number;
}

export interface RoomTransitionRequest {
  fromRoomId: string;
  exitEdge: EdgeDirection;
  targetRoomId: string;
  globalX: number;
  globalY: number;
  enterVx: number;
  enterVy: number;
  enterGravDir: GravityDir;
  enterFacing: 1 | -1;
  cameraGlobalX: number;
  cameraGlobalY: number;
  zoneBlendFrom?: ZoneId;
}

export interface WorldValidationIssue {
  severity: 'error' | 'warning';
  roomId?: string;
  message: string;
}

export interface ContinuousRoomRegion {
  id: string;
  name: string;
  hint: string;
  zone: ZoneId;
  localCol0: number;
  localRow0: number;
  cols: number;
  rows: number;
}

export interface CompiledContinuousWorld {
  level: LevelData;
  minCol: number;
  minRow: number;
  regions: ContinuousRoomRegion[];
  roomIndexGrid: Int16Array;
  entityOriginRoom: Record<string, string>;
  startRegionId: string;
  playedCutscenes: string[];
  saveSpawnPx?: { x: number; y: number };
}
