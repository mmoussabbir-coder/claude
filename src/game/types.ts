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
  // Biomes from the AI Studio version (8 is chapter 10, La Verrière; the others are free for worlds made in the editor).
  8: {
    id: 8,
    name: 'SOLAR GLASSHOUSE',
    subtitle: 'Golden Glass Hall',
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
  /** The two sides of the set (simulation/sides.ts): blocks and spikes that stand on one side only, and a curtain that turns the world. */
  FACE_FRONT = 36,
  FACE_BACK = 37,
  SPIKE_FRONT = 38,
  SPIKE_BACK = 39,
  CURTAIN = 40,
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
  | 'chase'
  | 'duel'
  | 'mite'
  | 'sac'
  | 'ciseaux'
  | 'pate'
  | 'aiguille'
  | 'masque'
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
/** What stands at a story trigger. The people are drawn by renderer/folk.ts. */
export type StoryProp = 'terminal' | 'nova_carcass' | 'anselme' | 'miette' | 'pelagie' | 'falot' | 'colleur' | 'suzanne' | 'store' | 'shoe' | 'door';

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
  /** Story trigger said while one plays on: it goes off as she passes its column, on foot or not. */
  aside?: boolean;
  /** Only once this other scene has been played. */
  after?: string;
  /** The side of the set a creature lives on: 0 in front (or nothing), 1 behind, 2 both. */
  face?: 0 | 1 | 2;
  /** A confrontation (simulation/duels.ts): with whom, and the marks to reach: columns and rows from here, and side. */
  duel?: string;
  marks?: Array<[number, number, 0 | 1 | 2]>;
  moveDist?: number;
  moveSpeed?: number;
  /** What a boat on its rail looks like, when it is not a boat; what a swinging platform is, when it is a trapeze. */
  craft?: 'balloon' | 'trapeze';
  /** Where in its swing it is when the evening starts, in radians. */
  phase?: number;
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
  /** Stands on one side of the set only (0 front, 1 back): on the other side it neither moves nor hurts. */
  side?: 0 | 1;
}

export interface LevelAbilities {
  /** F turns the world over: see simulation/sides.ts. Gravity crystals then act on touch. */
  envers?: boolean;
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
  { id: 'tile_solid', label: 'Mur', shortDesc: 'Murs et sol', category: 'terrain', layer: 'tile', tileType: TileType.SOLID, accentColor: '#4b59a5' },
  { id: 'tile_thin_solid', label: 'Poutre fine', shortDesc: 'Mur mince, dur des quatre côtés. [R] tourne', category: 'terrain', layer: 'tile', tileType: TileType.THIN_SOLID, rotatable: true, accentColor: '#798ce0' },
  { id: 'tile_oneway', label: 'Plancher à sens unique', shortDesc: 'On passe à travers par-dessous, on tient dessus. [R] tourne', category: 'terrain', layer: 'tile', tileType: TileType.ONEWAY, rotatable: true, accentColor: '#57d2ff' },
  { id: 'tile_bridge_deck', label: 'Pont', shortDesc: '[S] pour se laisser tomber au travers. [R] tourne', category: 'terrain', layer: 'tile', tileType: TileType.BRIDGE_DECK, rotatable: true, accentColor: '#38f9d7' },
  { id: 'tile_ice', label: 'Glace', shortDesc: 'Sol glissant', category: 'terrain', layer: 'tile', tileType: TileType.ICE, accentColor: '#7ff0ff' },
  { id: 'tile_sticky', label: 'Bloc collant', shortDesc: 'On s’y accroche', category: 'terrain', layer: 'tile', tileType: TileType.STICKY, accentColor: '#a8ff60' },
  { id: 'tile_bounce', label: 'Tremplin', shortDesc: 'Lance le joueur tout de suite. [R] tourne', category: 'terrain', layer: 'tile', tileType: TileType.BOUNCE, rotatable: true, accentColor: '#00d4ff' },
  { id: 'tile_convey_l', label: 'Tapis roulant gauche', shortDesc: 'Pousse le joueur et les caisses à gauche', category: 'terrain', layer: 'tile', tileType: TileType.CONVEY_L, rotatable: true, accentColor: '#ff9f43' },
  { id: 'tile_convey_r', label: 'Tapis roulant droite', shortDesc: 'Pousse le joueur et les caisses à droite', category: 'terrain', layer: 'tile', tileType: TileType.CONVEY_R, rotatable: true, accentColor: '#ff9f43' },
  { id: 'tile_crack', label: 'Mur fissuré', shortDesc: 'Se casse avec un dash [Maj]', category: 'terrain', layer: 'tile', tileType: TileType.CRACK, accentColor: '#ff8a5c' },
  { id: 'tile_fall', label: 'Pont fragile', shortDesc: 'Tremble puis tombe quand on marche dessus', category: 'terrain', layer: 'tile', tileType: TileType.FALL, accentColor: '#e08e6d' },
  { id: 'tile_antigrav', label: 'Zone sans gravité', shortDesc: 'On flotte et on se dirige dans tous les sens', category: 'terrain', layer: 'tile', tileType: TileType.ANTIGRAV, accentColor: '#8affc8' },
  { id: 'tile_portal', label: 'Portail', shortDesc: 'Relié aux portails de la même couleur. 2 = aller-retour, 3 ou plus = boucle. [C] couleur, [R] sortie', category: 'terrain', layer: 'tile', tileType: TileType.PORTAL_A, rotatable: true, accentColor: '#38f9d7' },
  { id: 'tile_switch_trig', label: 'Interrupteur A / B', shortDesc: 'Le toucher échange les blocs A et B', category: 'terrain', layer: 'tile', tileType: TileType.SWITCH_TRIG, accentColor: '#38f9d7' },
  { id: 'tile_switch_a', label: 'Bloc A', shortDesc: 'Dur quand l’interrupteur est sur A', category: 'terrain', layer: 'tile', tileType: TileType.SWITCH_A, accentColor: '#38f9d7' },
  { id: 'tile_switch_b', label: 'Bloc B', shortDesc: 'Dur quand l’interrupteur est sur B', category: 'terrain', layer: 'tile', tileType: TileType.SWITCH_B, accentColor: '#e040fb' },
  { id: 'tile_face_front', label: 'Bloc de devant', shortDesc: 'N’existe que devant le décor. [F] passe derrière', category: 'terrain', layer: 'tile', tileType: TileType.FACE_FRONT, accentColor: '#ffe2a0' },
  { id: 'tile_face_back', label: 'Bloc de derrière', shortDesc: 'N’existe que derrière le décor. [F] passe derrière', category: 'terrain', layer: 'tile', tileType: TileType.FACE_BACK, accentColor: '#c9a27a' },
  { id: 'tile_curtain', label: 'Rideau', shortDesc: 'Le traverser retourne le monde, même sans le pouvoir', category: 'terrain', layer: 'tile', tileType: TileType.CURTAIN, accentColor: '#b35a9d' },
  { id: 'tile_tesla_node', label: 'Câble Tesla', shortDesc: 'Dash [Maj] dedans pour filer le long du câble', category: 'terrain', layer: 'tile', tileType: TileType.TESLA_NODE, accentColor: '#38f9d7' },
  { id: 'tile_cryo_piston', label: 'Piston de glace', shortDesc: 'Le gel [E] le fait pousser (3 blocs, réglable). [R] tourne', category: 'terrain', layer: 'tile', tileType: TileType.CRYO_PISTON, rotatable: true, accentColor: '#7ff0ff' },
  { id: 'tile_kinetic_mem', label: 'Bloc mémoire', shortDesc: 'Retient ta vitesse et te la rend au passage suivant', category: 'terrain', layer: 'tile', tileType: TileType.KINETIC_MEM, accentColor: '#fbbf24' },
  { id: 'tile_star', label: 'Étoile', shortDesc: 'Fait tourner Nova en l’air. Saut = partir tout droit, dash = partir où tu veux. [R] = étoile qui s’éteint', category: 'terrain', layer: 'tile', tileType: TileType.STAR, rotatable: true, accentColor: '#e9d5ff' },
  { id: 'tile_wind', label: 'Ventilateur', shortDesc: 'Souffle dans 4 directions, portée réglable. Le gel [E] l’arrête. [R] tourne', category: 'terrain', layer: 'tile', tileType: TileType.WIND, rotatable: true, accentColor: '#7dd3fc' },
  { id: 'tile_beat_a', label: 'Bloc rythme 1', shortDesc: 'Apparaît et disparaît en rythme. Le ralenti [Q] le freine', category: 'terrain', layer: 'tile', tileType: TileType.BEAT_A, accentColor: '#22d3ee' },
  { id: 'tile_beat_b', label: 'Bloc rythme 2', shortDesc: 'Apparaît quand le rythme 1 disparaît', category: 'terrain', layer: 'tile', tileType: TileType.BEAT_B, accentColor: '#fbbf24' },
  { id: 'tile_bumper', label: 'Flèche turbo', shortDesc: 'Lance en diagonale et rend le dash. [R] tourne', category: 'terrain', layer: 'tile', tileType: TileType.BUMPER, rotatable: true, accentColor: '#facc15' },
  { id: 'tile_dream', label: 'Bloc à traverser', shortDesc: 'Dash [Maj] pour le traverser ; il rend le dash. Un mur à l’intérieur tue', category: 'terrain', layer: 'tile', tileType: TileType.DREAM, accentColor: '#5eead4' },
  { id: 'tile_glass', label: 'Verre', shortDesc: 'Casse si on s’arrête dessus. Traverse vite ou gèle-le [E]', category: 'terrain', layer: 'tile', tileType: TileType.GLASS, accentColor: '#bae6fd' },

  // Hazards
  { id: 'tile_spike', label: 'Pics', shortDesc: 'Mortels, au sol, au mur ou au plafond. [R] tourne', category: 'hazards', layer: 'tile', tileType: TileType.SPIKE, rotatable: true, accentColor: '#ff3e7f' },
  { id: 'tile_spike_front', label: 'Pics de devant', shortDesc: 'Ne piquent que devant le décor. [R] tourne', category: 'hazards', layer: 'tile', tileType: TileType.SPIKE_FRONT, rotatable: true, accentColor: '#ff8a70' },
  { id: 'tile_spike_back', label: 'Pics de derrière', shortDesc: 'Ne piquent que derrière le décor. [R] tourne', category: 'hazards', layer: 'tile', tileType: TileType.SPIKE_BACK, rotatable: true, accentColor: '#c0563f' },
  { id: 'tile_electro_wall', label: 'Mur électrique', shortDesc: 'On ne peut pas s’y accrocher ni sauter dessus', category: 'hazards', layer: 'tile', tileType: TileType.ELECTRO_WALL, accentColor: '#fb7185' },
  { id: 'tile_plasma', label: 'Plasma', shortDesc: 'Tue au contact', category: 'hazards', layer: 'tile', tileType: TileType.PLASMA, accentColor: '#ff3e7f' },
  { id: 'tile_water', label: 'Eau profonde', shortDesc: 'Mortelle, sauf si on la gèle [E]', category: 'hazards', layer: 'tile', tileType: TileType.WATER, accentColor: '#38bdf8' },
  { id: 'tile_laser', label: 'Laser', shortDesc: 'Mortel. Gelé [E], on glisse dessus. [R] tourne', category: 'hazards', layer: 'tile', tileType: TileType.LASER_GATE, rotatable: true, accentColor: '#ff3e7f' },

  // Wiring, Electric Tubes & Gates
  { id: 'wire_source', label: 'Source de courant', shortDesc: 'Donne le courant aux câbles', category: 'wiring', layer: 'wire', wireType: WireType.SOURCE, accentColor: '#8affc8' },
  { id: 'wire_switch', label: 'Interrupteur', shortDesc: '[C] pour couper ou mettre le courant', category: 'wiring', layer: 'wire', wireType: WireType.SWITCH, accentColor: '#ffd166' },
  { id: 'wire_conduit', label: 'Câble', shortDesc: 'Porte le courant, se relie tout seul', category: 'wiring', layer: 'wire', wireType: WireType.CONDUIT, accentColor: '#8affc8' },
  { id: 'wire_tube_straight', label: 'Tube droit', shortDesc: 'Le joueur le tourne [C] et le déplace [G]', category: 'wiring', layer: 'wire', wireType: WireType.TUBE_STRAIGHT, rotatable: true, accentColor: '#57d2ff' },
  { id: 'wire_tube_elbow', label: 'Tube coudé', shortDesc: 'Le joueur le tourne [C] et le déplace [G]', category: 'wiring', layer: 'wire', wireType: WireType.TUBE_ELBOW, rotatable: true, accentColor: '#57d2ff' },
  { id: 'wire_tube_tee', label: 'Tube en T', shortDesc: 'Le joueur le tourne [C] et le déplace [G]', category: 'wiring', layer: 'wire', wireType: WireType.TUBE_TEE, rotatable: true, accentColor: '#57d2ff' },
  { id: 'wire_capacitor', label: 'Batterie', shortDesc: 'Garde le courant et le redonne', category: 'wiring', layer: 'wire', wireType: WireType.CAPACITOR, accentColor: '#57d2ff' },
  { id: 'tile_egate', label: 'Porte électrique', shortDesc: 'S’ouvre avec le courant. [R] tourne', category: 'wiring', layer: 'tile', tileType: TileType.E_GATE, rotatable: true, accentColor: '#8affc8' },
  { id: 'tile_bridge', label: 'Pont électrique', shortDesc: 'Devient dur avec le courant', category: 'wiring', layer: 'tile', tileType: TileType.BRIDGE, accentColor: '#8affc8' },
  { id: 'tile_keydoor', label: 'Porte à clé', shortDesc: 'S’ouvre avec une clé. [R] tourne', category: 'wiring', layer: 'tile', tileType: TileType.KEY_DOOR, rotatable: true, accentColor: '#ffd166' },
  { id: 'ent_plate', label: 'Plaque au sol', shortDesc: 'S’active quand on marche ou pose une caisse dessus. [R] tourne', category: 'wiring', layer: 'entity', entityKind: 'plate', rotatable: true, accentColor: '#ff5c8a' },

  // Objects
  { id: 'ent_spawn', label: 'Départ du joueur', shortDesc: 'Là où la partie commence (un seul)', category: 'objects', layer: 'entity', entityKind: 'spawn', accentColor: '#8affc8' },
  { id: 'ent_spawn_slot', label: 'Départ joueurs 2 à 8', shortDesc: 'Une place de départ par joueur (co-op ou course)', category: 'objects', layer: 'entity', entityKind: 'spawn_slot', accentColor: '#57d2ff' },
  { id: 'ent_exit', label: 'Sortie', shortDesc: 'La fin du niveau (une seule)', category: 'objects', layer: 'entity', entityKind: 'exit', accentColor: '#57d2ff' },
  { id: 'ent_checkpoint', label: 'Point de sauvegarde', shortDesc: 'On repart d’ici, et la vie revient', category: 'objects', layer: 'entity', entityKind: 'checkpoint', accentColor: '#8affc8' },
  { id: 'ent_crate', label: 'Caisse', shortDesc: 'Se pousse et s’attire à l’aimant [X / V]', category: 'objects', layer: 'entity', entityKind: 'crate', accentColor: '#ffb03a' },
  { id: 'ent_float_crate', label: 'Caisse flottante', shortDesc: 'Ne tombe pas, s’attire à l’aimant [X / V]', category: 'objects', layer: 'entity', entityKind: 'float_crate', accentColor: '#8affc8' },
  { id: 'ent_plat_h', label: 'Plateforme mobile ↔', shortDesc: 'Va à gauche et à droite. Distance et vitesse réglables', category: 'objects', layer: 'entity', entityKind: 'plat_h', accentColor: '#798ce0' },
  { id: 'ent_plat_v', label: 'Plateforme mobile ↕', shortDesc: 'Monte et descend. Distance et vitesse réglables', category: 'objects', layer: 'entity', entityKind: 'plat_v', accentColor: '#798ce0' },
  { id: 'ent_plat_arc', label: 'Plateforme mobile en arc', shortDesc: 'Tourne autour d’un point. [R] tourne', category: 'objects', layer: 'entity', entityKind: 'plat_arc', rotatable: true, accentColor: '#38f9d7' },
  { id: 'ent_grapple_node', label: 'Crochet de grappin', shortDesc: '[C] lance la corde. Jaune : te tire. Bleu [R] : te balance, saut pour lâcher. Peut rouler sur un rail', category: 'objects', layer: 'entity', entityKind: 'grapple_node', rotatable: true, accentColor: '#f59e0b' },
  { id: 'ent_chase', label: 'Poursuite', shortDesc: 'Quand on passe ce repère, le bord gauche de la salle se met à avancer. Vitesse réglable', category: 'objects', layer: 'entity', entityKind: 'chase', accentColor: '#ff5a4f' },
  { id: 'ent_shard', label: 'Éclat', shortDesc: 'À ramasser (+100 points)', category: 'objects', layer: 'entity', entityKind: 'shard', accentColor: '#8affc8' },
  { id: 'ent_dash_crystal', label: 'Cristal de dash', shortDesc: 'Rend le dash en plein saut', category: 'objects', layer: 'entity', entityKind: 'dash_crystal', accentColor: '#38f9d7' },
  { id: 'ent_gravity_crystal', label: 'Cristal de gravité', shortDesc: 'Donne une inversion de gravité', category: 'objects', layer: 'entity', entityKind: 'gravity_crystal', accentColor: '#c084fc' },
  { id: 'ent_mega_shard', label: 'Grand éclat', shortDesc: 'Rare (+500 points)', category: 'objects', layer: 'entity', entityKind: 'mega_shard', accentColor: '#fff275' },
  { id: 'ent_key', label: 'Clé', shortDesc: 'Ouvre une porte à clé', category: 'objects', layer: 'entity', entityKind: 'key', accentColor: '#ffd166' },
  { id: 'ent_story_trigger', label: 'Scène d’histoire', shortDesc: 'Lance une scène quand on passe ici', category: 'objects', layer: 'entity', entityKind: 'story_trigger', accentColor: '#c08bff' },
  { id: 'ent_mod_gravity', label: 'Pouvoir : gravité', shortDesc: 'Donne l’inversion de gravité [F]', category: 'objects', layer: 'entity', entityKind: 'ability_pickup', abilityKey: 'gravityFlip', accentColor: '#8affc8' },
  { id: 'ent_mod_dash', label: 'Pouvoir : dash', shortDesc: 'Donne le dash [Maj], qui casse les murs fissurés', category: 'objects', layer: 'entity', entityKind: 'ability_pickup', abilityKey: 'dash', accentColor: '#8affc8' },
  { id: 'ent_mod_doublejump', label: 'Pouvoir : double saut', shortDesc: 'Donne le double saut [Espace]', category: 'objects', layer: 'entity', entityKind: 'ability_pickup', abilityKey: 'doubleJump', accentColor: '#57d2ff' },
  { id: 'ent_mod_magnet', label: 'Pouvoir : aimant', shortDesc: 'Donne l’aimant [X / V]', category: 'objects', layer: 'entity', entityKind: 'ability_pickup', abilityKey: 'magnet', accentColor: '#57d2ff' },
  { id: 'ent_mod_freeze', label: 'Pouvoir : gel', shortDesc: 'Donne le gel [E]', category: 'objects', layer: 'entity', entityKind: 'ability_pickup', abilityKey: 'freeze', accentColor: '#7ff0ff' },
  { id: 'ent_mod_slowtime', label: 'Pouvoir : ralenti', shortDesc: 'Donne le ralenti [Q]', category: 'objects', layer: 'entity', entityKind: 'ability_pickup', abilityKey: 'slowTime', accentColor: '#a78bfa' },
  { id: 'ent_mod_hacking', label: 'Pouvoir : piratage', shortDesc: 'Donne le piratage [H] : contrôler un ennemi', category: 'objects', layer: 'entity', entityKind: 'ability_pickup', abilityKey: 'hacking', accentColor: '#38f9d7' },

  // Enemies (21 Faction Units & Boss)
  { id: 'ent_mite', label: 'Mite', shortDesc: 'Vient vers la lumière du joueur. La ruée la brûle et se recharge aussitôt', category: 'enemies', layer: 'entity', entityKind: 'mite', accentColor: '#ffb43a' },
  { id: 'ent_sac', label: 'Sac', shortDesc: 'Tombe sur qui passe dessous, puis remonte. Tampon en affiche, encrier à l’encre', category: 'enemies', layer: 'entity', entityKind: 'sac', accentColor: '#c9a25a' },
  { id: 'ent_ciseaux', label: 'Ciseaux', shortDesc: 'Foncent sur leur ligne et se plantent dans le mur : un tremplin pendant une seconde et demie', category: 'enemies', layer: 'entity', entityKind: 'ciseaux', accentColor: '#ff5a4f' },
  { id: 'ent_pate', label: 'Pâté', shortDesc: 'Une tache d’encre qui saute quand le joueur saute', category: 'enemies', layer: 'entity', entityKind: 'pate', accentColor: '#8d7bff' },
  { id: 'ent_aiguille', label: 'Aiguille', shortDesc: 'Coud sa ligne à travers le décor : trois cases devant, trois cases derrière. Elle ne pique que de son côté', category: 'enemies', layer: 'entity', entityKind: 'aiguille', accentColor: '#d8e2ee' },
  { id: 'ent_masque', label: 'Masque', shortDesc: 'Un visage de chaque côté. Il se réveille si on reste devant, puis mord. Tourner le décor le rendort', category: 'enemies', layer: 'entity', entityKind: 'masque', accentColor: '#f1d9a6' },
  { id: 'ent_sentinel', label: 'Sentinelle', shortDesc: 'Patrouille, gratte le sol, puis fonce tout droit. [R] tourne', category: 'enemies', layer: 'entity', entityKind: 'sentinel', rotatable: true, accentColor: '#e879f9' },
  { id: 'ent_drone', label: 'Drone', shortDesc: 'Vole et tire là où sa ligne rouge s’arrête', category: 'enemies', layer: 'entity', entityKind: 'drone', accentColor: '#4ef2d2' },
  { id: 'ent_turret', label: 'Tourelle', shortDesc: 'Vise puis tire, au sol, au mur ou au plafond. [R] tourne', category: 'enemies', layer: 'entity', entityKind: 'turret', rotatable: true, accentColor: '#ff3e7f' },
  { id: 'ent_jumper', label: 'Sauteur', shortDesc: 'Bondit sur la marque qu’il pose au sol', category: 'enemies', layer: 'entity', entityKind: 'jumper', accentColor: '#f472b6' },
  { id: 'ent_shield', label: 'Bouclier', shortDesc: 'Protégé devant : attaque-le par derrière. [R] tourne', category: 'enemies', layer: 'entity', entityKind: 'shield', rotatable: true, accentColor: '#5eead4' },
  { id: 'ent_parasite', label: 'Parasite', shortDesc: 'Vole le courant et explose dans son cercle, en rythme', category: 'enemies', layer: 'entity', entityKind: 'parasite', accentColor: '#c06cff' },
  { id: 'ent_blinker', label: 'Téléporteur', shortDesc: 'Disparaît, et revient là où le cercle apparaît', category: 'enemies', layer: 'entity', entityKind: 'blinker', accentColor: '#d946ef' },
  { id: 'ent_shooter', label: 'Tireur', shortDesc: 'Trois tirs, puis une pause. [R] tourne', category: 'enemies', layer: 'entity', entityKind: 'shooter', rotatable: true, accentColor: '#e879f9' },
  { id: 'ent_alarm', label: 'Alarme', shortDesc: 'Si sa lampe te voit, tous les ennemis savent où tu es', category: 'enemies', layer: 'entity', entityKind: 'alarm', accentColor: '#ff2a78' },
  { id: 'ent_magnet', label: 'Aimant', shortDesc: 'Attire tout vers lui, puis repousse d’un coup', category: 'enemies', layer: 'entity', entityKind: 'magnet', accentColor: '#f472b6' },
  { id: 'ent_manta', label: 'Poisson', shortDesc: 'Nage dans l’eau et saute sur la marque', category: 'enemies', layer: 'entity', entityKind: 'manta', accentColor: '#38f9d7' },
  { id: 'ent_cutter', label: 'Scie', shortDesc: 'Scie au sol ou au plafond, fonce sur sa ligne. [R] tourne', category: 'enemies', layer: 'entity', entityKind: 'cutter', rotatable: true, accentColor: '#ff2e97' },
  { id: 'ent_lens', label: 'Miroir laser', shortDesc: 'Vise, puis brûle : son rayon rebondit sur les miroirs', category: 'enemies', layer: 'entity', entityKind: 'lens', accentColor: '#67f2e8' },
  { id: 'ent_coil', label: 'Serpent', shortDesc: 'S’enroule, puis se jette en ligne droite jusqu’au mur', category: 'enemies', layer: 'entity', entityKind: 'coil', accentColor: '#c06cff' },
  { id: 'ent_tether', label: 'Duo', shortDesc: 'Deux billes et un fil qui tue, tourne d’un quart de tour à la fois', category: 'enemies', layer: 'entity', entityKind: 'tether', accentColor: '#e040fb' },
  { id: 'ent_lattice', label: 'Fractale', shortDesc: 'Quatre lames autour d’un cœur : dash quand elles s’écartent', category: 'enemies', layer: 'entity', entityKind: 'lattice', accentColor: '#38f9d7' },
  { id: 'ent_horizon', label: 'Trou noir', shortDesc: 'Attire et annule la gravité : dash par l’ouverture de l’anneau', category: 'enemies', layer: 'entity', entityKind: 'horizon', accentColor: '#38f9d7' },
  { id: 'ent_pendulum', label: 'Pendule', shortDesc: 'Une hache au plafond : dash dans le crochet pour la casser', category: 'enemies', layer: 'entity', entityKind: 'pendulum', accentColor: '#e040fb' },
  { id: 'ent_glaive', label: 'Boomerang', shortDesc: 'Lance une lame qui revient : un dash la lui renvoie. [R] tourne', category: 'enemies', layer: 'entity', entityKind: 'glaive', rotatable: true, accentColor: '#38f9d7' },
  { id: 'ent_dredge', label: 'Requin du sol', shortDesc: 'Nage sous le sol et surgit là où la marque apparaît. [R] tourne', category: 'enemies', layer: 'entity', entityKind: 'dredge', rotatable: true, accentColor: '#ff3cac' },
  { id: 'ent_boss', label: 'Grande Sentinelle', shortDesc: 'Le dernier boss (6 points de vie) : dash quand son cœur est ouvert', category: 'enemies', layer: 'entity', entityKind: 'boss', accentColor: '#ff2a78' },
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
export type CutsceneSpeakerId = 'nova' | 'ai' | 'sentinel' | 'system' | 'perigee' | 'echo' | 'anselme' | 'miette' | 'pelagie' | 'falot' | 'colleur' | 'suzanne';

export type CutsceneMood = 'calm' | 'alert' | 'corrupted';
/** What the face says while the words are said. */
export type Feeling = 'worry' | 'anger' | 'joy' | 'sad';

export type CutsceneStep =
  /** A full picture (renderer/tableaux.ts), kept under the lines until the next one; without a picture, back to the play. */
  | { id: string; type: 'tableau'; picture?: string; durationSec?: number }
  | {
      id: string;
      type: 'dialogue';
      speaker: CutsceneSpeakerId;
      name: string;
      text: string;
      mood?: CutsceneMood;
      feel?: Feeling;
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
      effect: 'shake' | 'shockwave' | 'flash' | 'slowmo' | 'applause' | 'knock' | 'door';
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
      /** A performance opens: black, three knocks, then its name. `gap`: seconds between two knocks. */
      id: string;
      type: 'opening';
      number: string;
      title: string;
      subtitle?: string;
      gap: number;
      cane?: boolean;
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
  /** Said while one plays on (components/Asides.tsx). */
  aside?: boolean;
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
  /** Where each understudy fell (simulation/fallen.ts). */
  fallen?: Array<{ x: number; y: number; n: number; from?: number }>;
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
