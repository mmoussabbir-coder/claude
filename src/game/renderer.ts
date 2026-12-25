import { drawChases } from './renderer/chase';
import { drawCritters } from './renderer/critters';
import { drawDuels } from './renderer/duels';
import { GameSimulation } from './simulation';
import {
  type ContinuousRoomRegion,
  EdgeNeighborRoom,
  EditorTool,
  LevelData,
  PaletteItem,
  RenderPipelineFlags,
  Rotation,
  TILE_SIZE,
  ZONES,
  ZoneId,
} from './types';
import { clamp } from './renderer/helpers';
import { AudioFrameCollector } from './audio/audioFrame';
import type { Glass } from './renderer/glass';
import type { EditorHands } from './renderer/studio/selection';
import type { AudioFrame } from './audio/worldAmbience';
import type { RenderableOnlinePeer } from './onlineClient';
import { drawLandmarks } from './renderer/landmarks';
import { SCENERY_ZONES } from './renderer/scenery';
import { A, applyArtALights, artA, drawArtABackdrop, drawArtAChunks, drawArtAForeground } from './renderer/artA';
import { attachMethods, type MethodsOf } from './mixin';
import * as backdropMethods from './renderer/backdrop';
import * as lightingMethods from './renderer/lighting';
import * as tileCacheMethods from './renderer/tileCache';
import * as tilesMethods from './renderer/tiles';
import * as entitiesMethods from './renderer/entities';
import * as worldPassMethods from './renderer/worldPass';
import * as hackFxMethods from './renderer/hackFx';
import * as wiringMethods from './renderer/wiring';
import * as editorMethods from './renderer/editor';
import * as previewMethods from './renderer/preview';
import * as precisionFxMethods from './renderer/precisionFx';
import { drawAirlockSeams, drawFxEventsScreen, drawPortalJump } from './renderer/precisionOverlays';
import { drawPortalGuides } from './renderer/portalGuides';
import { campaignStyle, styleOfRoom, type GameStyle } from './style';
import { getPortalSeams } from './portalSeams';
import { facesNow, topSide } from './renderer/faces';
import { prepareCard } from './renderer/affiche/cards';
import { printAhead } from './renderer/affiche/sheets';
import { drawAhead } from './renderer/encre';
import { POSTER_METHODS, renderPoster } from './renderer/affiche';
import { paintAhead, renderStage } from './renderer/theatre/stage';
import * as stageProps from './renderer/theatre/props';
import * as stageProps2 from './renderer/theatre/props2';
import { dye, SHARED_DRAWINGS } from './renderer/dye';
import { setCast, type Roster } from './renderer/players';
import { renderNotebook } from './renderer/encre';

type Methods = Record<string, unknown>;
/** The drawing methods a look brings: they stand in front of the renderer's own while the look is worn. */
const LOOK_METHODS: Record<GameStyle, Methods> = { neon: {}, encre: {}, affiche: POSTER_METHODS, theatre: { ...stageProps, ...stageProps2 } };

export interface LightPoint {
  x: number;
  y: number;
  radius: number;
  color: string;
  intensity: number;
}

export interface EditorRenderOverlay {
  level: LevelData;
  cacheKey: string;
  camX: number;
  camY: number;
  zoom: number;
  showGrid: boolean;
  showWiring: boolean;
  showLighting: boolean;
  showMpPreview?: boolean;
  hoverCol: number;
  hoverRow: number;
  selectedItem: PaletteItem | null;
  brushRotation: Rotation;
  activeTool: EditorTool;
  rectDrag: { c0: number; r0: number; c1: number; r1: number } | null;
  /** The chosen cells and the room's handles. */
  hands?: EditorHands;
  allowBorderEdit?: boolean;
  worldCol?: number;
  worldRow?: number;
  edgeNeighbors?: EdgeNeighborRoom[];
  /** World portals of the room: "col,row" → the room they lead to ('' = nowhere). */
  portalTargets?: Map<string, string>;
  /** The rooms around, whole, for their pictures (looks other than the first). */
  neighborLevels?: Map<string, LevelData>;
  /** Place of the room in its world, from 1. */
  roomNumber?: number;
  /** The room in plain blocks, whatever its look. */
  plain?: boolean;
  /** True when the tile cursor is actively driven by a gamepad (draws crisp pulsing reticle). */
  padCursorActive?: boolean;
}

export interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  glyph: string;
  size: number;
  alpha: number;
  phase: number;
}

/** Computes a fast structural content signature for caching Atlas room previews without re-rendering on pan/drag/rename */
export function computeRoomPreviewSignature(level: LevelData): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  const mix = (n: number) => {
    h1 = Math.imul(h1 ^ n, 0x01000193) >>> 0;
    h2 = Math.imul(h2 + (n ^ (h1 >>> 16)), 0x85ebca6b) >>> 0;
  };
  for (let r = 0; r < level.rows; r++) {
    const rowT = level.tiles[r];
    const rowW = level.wires[r];
    const rowR = level.rotations?.[r];
    for (let c = 0; c < level.cols; c++) {
      const t = rowT?.[c] ?? 0;
      const w = rowW?.[c] ?? 0;
      const rot = rowR?.[c] ?? 0;
      if (t !== 0 || w !== 0 || rot !== 0) {
        mix((r << 12) | (c << 4) | (rot & 3));
        mix((t << 8) | w);
      }
    }
  }
  for (let i = 0; i < level.entities.length; i++) {
    const e = level.entities[i];
    mix((e.col << 16) ^ (e.row << 4) ^ ((e.rotation ?? 0) & 3));
    const k = e.kind;
    for (let j = 0; j < k.length; j++) mix(k.charCodeAt(j));
    if (e.abilityKey) {
      for (let j = 0; j < e.abilityKey.length; j++) mix(e.abilityKey.charCodeAt(j) + 257);
    }
    if (e.targetRoomId) {
      for (let j = 0; j < e.targetRoomId.length; j++) mix(e.targetRoomId.charCodeAt(j) + 521);
    }
  }
  const look = styleOfRoom(level);
  // A poster is printed with the name of its room.
  return `${level.id}|${look}${look === 'affiche' ? level.name : ''}|${level.zone}|${level.cols}x${level.rows}|${level.entities.length}|${h1.toString(36)}-${h2.toString(36)}`;
}

export class GravityRenderer {
  /** Enemy calls and hums for the world ambience (needs the camera, so it lives here). */
  readonly audioFrames = new AudioFrameCollector();
  /** What the key cap on the anchor in reach says (App sets it: C, or the controller's button). */
  grappleKey = 'C';
  /** The look worn now; change it with wear(). */
  look: GameStyle = 'neon';
  zoneBuilt: ZoneId | null = null;
  zoneBackdrops = new Map<ZoneId, { far: HTMLCanvasElement; mid: HTMLCanvasElement; near: HTMLCanvasElement }>();
  farCanvas = document.createElement('canvas');
  midCanvas = document.createElement('canvas');
  nearCanvas = document.createElement('canvas');
  vignetteCanvas = document.createElement('canvas');
  vigW = 0;
  vigH = 0;
  brushedPattern: CanvasPattern | null = null;

  tileCache = document.createElement('canvas');
  tileCacheCtx: CanvasRenderingContext2D;
  tileCacheKey = '';
  previewCache = new Map<string, { canvas: HTMLCanvasElement; sig: string; tilePx: number }>();
  roomTileCaches = new Map<string, { canvas: HTMLCanvasElement; key: string }>();
  worldChunkCaches = new Map<string, { canvas: HTMLCanvasElement; key: string }>();

  lightCanvas = document.createElement('canvas');
  lightCtx: CanvasRenderingContext2D;
  lightSprites = new Map<string, HTMLCanvasElement>();

  // Dual-downscale bilinear Selective Emissive Bloom (zero ctx.filter!)
  bloomQuarter = document.createElement('canvas');
  bloomQuarterCtx: CanvasRenderingContext2D;
  bloomEighth = document.createElement('canvas');
  bloomEighthCtx: CanvasRenderingContext2D;

  // Reusable light array (zero GC pressure)
  lightPool: LightPoint[] = [];
  lightCount = 0;

  bgParticles: AmbientParticle[] = [];
  fgParticles: AmbientParticle[] = [];

  // Reusable editor preview buffer
  editorWireBuf = new Uint8Array(0);
  editorWireKey = '';
  editorCapsCache = new Map<number, number>();
  editorSwitchCache = new Set<number>();
  tileSnap = new Uint8Array(0);
  tileSnapCols = 0;
  tileSnapRows = 0;
  tileSnapMeta = '';
  editorTilePopMap = new Map<number, number>();
  prevEditorSnap = new Uint8Array(0);
  prevEditorSnapMeta = '';
  /** True while the room on the editor's table still has a sheet to finish: draw the next frame soon. */
  editorBusy = false;

  /** Darkening laid over the backdrop in precision worlds so the playfield reads first. */
  backdropRecess = 0.14;
  /** Set while the world pass runs with lighting on: Nova is then drawn after the lightmap. */
  deferPlayer = false;
  /** The graphics card, for the looks that let it lay their large pictures (glass.ts), and whether it may now. */
  glass: Glass | null = null;
  glassOn = false;
  /** Drawn over everything else, at the very end of the frame. */
  last: ((ctx: CanvasRenderingContext2D) => void) | null = null;
  /** Interpolated remote online multiplayer peers drawn seamlessly inside the playfield. */
  remotePeers: RenderableOnlinePeer[] = [];

  setRemotePeers(peers: RenderableOnlinePeer[]): void {
    this.remotePeers = peers;
  }
  /** Everybody in the online room (null when not online): who is who must not depend on who is in view. */
  roster: Roster | null = null;
  hidePlayer = false;
  /** Current distant storm lightning flash intensity (0..1) for lightmap ambient pulse. */
  stormFlashAlpha = 0;

  /** Renderer-only visual state for subtle gravity-flip refraction rings (zero sim mutation). */
  prevGravDirByPlayer = new Map<number, number>();
  prevGravWorldTime = -1;
  gravFlipRings: Array<{ x: number; y: number; t0: number; dir: number; color: string }> = [];

  constructor() {
    this.tileCacheCtx = this.tileCache.getContext('2d')!;
    this.lightCtx = this.lightCanvas.getContext('2d')!;
    this.bloomQuarterCtx = this.bloomQuarter.getContext('2d')!;
    this.bloomEighthCtx = this.bloomEighth.getContext('2d')!;

    for (let i = 0; i < 120; i++) {
      this.lightPool.push({ x: 0, y: 0, radius: 100, color: '#8affc8', intensity: 0 });
    }

    this.brushedPattern = this.buildBrushedMetal();
    this.initAmbientParticles();
  }

  /** Builds this frame's world-ambience input (stereo is relative to what the camera shows). */
  public collectAudioFrame(sim: GameSimulation): AudioFrame {
    return this.audioFrames.collect(sim);
  }

  /** Changes the look of the game. The former look's methods go away with it. */
  public wear(look: GameStyle): void {
    if (look === this.look) return;
    const own = this as unknown as Methods;
    const base = GravityRenderer.prototype as unknown as Methods;
    for (const name of [...Object.keys(LOOK_METHODS[this.look]), ...SHARED_DRAWINGS]) if (name in base) delete own[name];
    if (look !== 'neon') for (const name of SHARED_DRAWINGS) own[name] = dye(base[name] as (...a: unknown[]) => unknown, look);
    for (const [name, fn] of Object.entries(LOOK_METHODS[look])) if (typeof fn === 'function' && name in GravityRenderer.prototype) own[name] = fn;
    this.look = look;
    this.invalidateWorldCaches();
  }

  /** What the camera shows, in world pixels, shake included; also tells the ambience where the ears are. */
  private frameView(sim: GameSimulation, viewW: number, viewH: number, flags: RenderPipelineFlags, density: number): { x: number; y: number; w: number; h: number; z: number } {
    const amp = flags.screenShake === false ? 0 : sim.trauma * sim.trauma * 10;
    const shake = () => (amp > 0.1 ? (Math.random() - 0.5) * 2 * amp : 0);
    const z = clamp(sim.cameraZoom || 1, 0.65, 2.0);
    const w = viewW / z;
    const h = viewH / z;
    // On whole pixels of the screen, not of the world: on a sharp screen a slow camera would move in steps.
    const snap = (v: number) => Math.round(v * density) / density;
    const x = snap(sim.camera.x + shake()) + (viewW - w) * 0.5;
    const y = snap(sim.camera.y + shake()) + (viewH - h) * 0.5;
    this.audioFrames.camCX = x + w * 0.5;
    this.audioFrames.halfW = Math.max(200, w * 0.5);
    return { x, y, w, h, z };
  }

  /* =========================================================================
     GAMEPLAY RENDER ENTRYPOINT (ALL 6 PASSES)
     ========================================================================= */
  /** One frame of the game, in the look of the room. Each look calls drawActors once Nova is there, before its curtains. */
  public renderSimulation(ctx: CanvasRenderingContext2D, sim: GameSimulation, viewW: number, viewH: number, flags: RenderPipelineFlags): void {
    this.renderLook(ctx, sim, viewW, viewH, flags);
    this.prepareBeyond(ctx, sim, viewW, viewH);
    if (this.look !== 'neon') return;
    const z = clamp(sim.cameraZoom || 1, 0.65, 2.0);
    const w = viewW / z;
    const h = viewH / z;
    const x = sim.camera.x + (viewW - w) * 0.5;
    const y = sim.camera.y + (viewH - h) * 0.5;
    ctx.save();
    ctx.scale(z, z);
    ctx.translate(-x, -y);
    this.drawActors(ctx, sim, x, y, w, h);
    ctx.restore();
    this.last?.(ctx);
  }

  /** Rooms on the other side of the airlocks of the room she is in: she is carried there at once. */
  private beyond: { room: string | null; tiles: unknown; rooms: ContinuousRoomRegion[] } = { room: null, tiles: null, rooms: [] };
  private odd = false;
  /** The look she will find there, if it is another: told to the music too (see App). */
  public nextLook: GameStyle | null = null;
  /**
   * A chapter opens on a room that is not next door, in another look at the end of two of the parts: it is drawn a
   * little at a time while she plays the last room, instead of all at once behind the curtain.
   */
  private prepareBeyond(ctx: CanvasRenderingContext2D, sim: GameSimulation, viewW: number, viewH: number): void {
    if (this.beyond.room !== sim.currentRegionId || this.beyond.tiles !== sim.tiles) {
      const rooms: ContinuousRoomRegion[] = [];
      const all = sim.continuousRegions;
      if (all.length > 0 && sim.level.precision) {
        for (const pair of getPortalSeams(sim)) {
          for (const [from, to] of [[pair.a, pair.b], [pair.b, pair.a]]) {
            if (from.regionId !== sim.currentRegionId) continue;
            const i = all.findIndex((r) => r.id === to.regionId);
            if (i < 0) continue;
            // The room itself, then the one after it, that may show from the start.
            const after = all[i + (to === pair.b ? 1 : -1)];
            rooms.push(all[i]);
            if (after && after.localCol0 < all[i].localCol0 + all[i].cols + 24 && all[i].localCol0 < after.localCol0 + after.cols + 24) rooms.push(after);
          }
        }
      }
      this.beyond = { room: sim.currentRegionId, tiles: sim.tiles, rooms };
      const here = all.findIndex((r) => r.id === sim.currentRegionId);
      const look = rooms.filter((r) => all.indexOf(r) > here).map((r) => campaignStyle(r.id)).find((l) => l && l !== this.look);
      this.nextLook = campaignStyle(sim.currentRegionId ?? '') === this.look ? look ?? null : null;
    }
    // One frame out of two, once the room she is in has had time to finish its own.
    this.odd = !this.odd;
    if (this.odd || this.beyond.rooms.length === 0) return;
    const a = ctx.getTransform().a || 1;
    const faces = facesNow(sim);
    const side = faces ? topSide(faces) : 0;
    if (!prepareCard(this.beyond.rooms[0].id, viewW, viewH, a)) return;
    for (const r of this.beyond.rooms) {
      const own = campaignStyle(sim.currentRegionId ?? '') === this.look;
      const look = (own ? campaignStyle(r.id) : null) ?? this.look;
      const ready = look === 'theatre' ? paintAhead(sim, r, a, viewW, viewH, side) : look === 'affiche' ? printAhead(sim, r, a) : look === 'encre' ? drawAhead(sim, r, a, faces ? side : null) : true;
      if (!ready) return;
    }
  }

  /** The creatures, the duels and what runs after her, in the world's coordinates. */
  public drawActors(ctx: CanvasRenderingContext2D, sim: GameSimulation, x: number, y: number, w: number, h: number): void {
    drawCritters(this.look, ctx, sim, x, y, w, h);
    drawDuels(this.look, ctx, sim);
    drawChases(this.look, ctx, sim, x, y, w, h);
  }

  private drawnLook: GameStyle | null = null;
  private renderLook(
    ctx: CanvasRenderingContext2D,
    sim: GameSimulation,
    viewW: number,
    viewH: number,
    flags: RenderPipelineFlags
  ): void {
    setCast(this.look, sim.players, this.roster);
    // Another look has its own copy of the set to make.
    if (this.drawnLook !== this.look) sim.autoTileDirty = true;
    this.drawnLook = this.look;
    if (this.look === 'affiche') return renderPoster(this, ctx, sim, viewW, viewH, flags);
    if (this.look === 'theatre') return renderStage(this, ctx, sim, viewW, viewH, flags);
    if (this.look === 'encre') return renderNotebook(this, ctx, sim, this.frameView(sim, viewW, viewH, flags, ctx.getTransform().a || 1), viewW, viewH);
    const theme = ZONES[sim.level.zone];
    const shakeAmp = flags.screenShake === false ? 0 : sim.trauma * sim.trauma * 10;
    const sx = shakeAmp > 0.1 ? (Math.random() - 0.5) * 2 * shakeAmp : 0;
    const sy = shakeAmp > 0.1 ? (Math.random() - 0.5) * 2 * shakeAmp : 0;
    const rawCamX = Math.round(sim.camera.x + sx);
    const rawCamY = Math.round(sim.camera.y + sy);
    const z = clamp(sim.cameraZoom || 1, 0.65, 2.0);
    const effViewW = viewW / z;
    const effViewH = viewH / z;
    const camX = z === 1 ? rawCamX : rawCamX + (viewW - effViewW) * 0.5;
    const camY = z === 1 ? rawCamY : rawCamY + (viewH - effViewH) * 0.5;
    this.audioFrames.camCX = camX + effViewW * 0.5;
    this.audioFrames.halfW = Math.max(200, effViewW * 0.5);
    const bgCamX = sim.worldMode ? sim.worldCol * TILE_SIZE + camX : camX;
    const bgCamY = sim.worldMode ? sim.worldRow * TILE_SIZE + camY : camY;
    const worldW = sim.level.cols * TILE_SIZE;
    const worldH = sim.level.rows * TILE_SIZE;

    const livingAmbient = sim.livingPlayers();
    const domGravDir = livingAmbient.length > 0 ? livingAmbient[0].gravDir : sim.player.gravDir;
    const anyZeroG = livingAmbient.some((pl) => pl.inZeroG);

    // Track purely visual gravity-flip transitions per player without mutating sim
    if (sim.worldTime < this.prevGravWorldTime - 0.05) {
      this.prevGravDirByPlayer.clear();
      this.gravFlipRings.length = 0;
    }
    this.prevGravWorldTime = sim.worldTime;
    const isMpView = sim.players.length > 1;
    for (const pl of sim.players) {
      const prevDir = this.prevGravDirByPlayer.get(pl.playerIndex);
      if (prevDir !== undefined && prevDir !== pl.gravDir && !pl.bubbleRespawn && !sim.celesteRespawn) {
        this.gravFlipRings.push({
          x: pl.x,
          y: pl.y,
          t0: sim.worldTime,
          dir: pl.gravDir,
          color: isMpView ? pl.colorHex : theme.accent,
        });
        if (this.gravFlipRings.length > 16) this.gravFlipRings.shift();
      }
      this.prevGravDirByPlayer.set(pl.playerIndex, pl.gravDir);
    }

    // Pass 1: Continuous World-Space Parallax + Fog + Background Ambient Particles
    if (artA.enabled) {
      drawArtABackdrop(this, ctx, sim, camX, camY, bgCamX, bgCamY, viewW, viewH, sim.worldTime);
    } else {
      this.renderPass1Backdrop(ctx, bgCamX, bgCamY, viewW, viewH, theme, sim.worldTime, flags.parallax, domGravDir, anyZeroG);
    }

    // Smooth zone-theme color transition across biome boundaries
    if (sim.zoneBlendTimer > 0 && sim.zoneBlendFrom !== null && sim.zoneBlendFrom !== sim.level.zone) {
      const prevTheme = ZONES[sim.zoneBlendFrom];
      ctx.save();
      ctx.globalAlpha = clamp(sim.zoneBlendTimer / 0.55, 0, 1) * 0.28;
      ctx.fillStyle = prevTheme.tint;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }

    if (sim.level.precision && this.backdropRecess > 0 && !SCENERY_ZONES.has(theme.id)) {
      ctx.save();
      ctx.fillStyle = `rgba(3, 5, 14, ${this.backdropRecess})`;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }

    ctx.save();
    if (z !== 1) {
      ctx.scale(z, z);
    }

    if (flags.parallax && !artA.enabled) drawLandmarks(ctx, sim, camX, camY, effViewW, effViewH);

    // Pass 2: Terrain (Chunked Multi-Biome Streaming for Continuous Open Worlds!)
    if (artA.enabled) {
      drawArtAChunks(ctx, sim, camX, camY, effViewW, effViewH);
      sim.autoTileDirty = false;
    } else if (sim.continuousRegions.length > 0) {
      this.drawContinuousWorldChunks(ctx, sim, camX, camY, effViewW, effViewH, flags.autoTile);
      sim.autoTileDirty = false;
    } else {
      if (sim.worldMode && sim.edgeNeighbors.length > 0) {
        this.drawNeighborRoomsLive(ctx, sim, camX, camY, effViewW, effViewH, flags.autoTile);
      }

      let activeTileCanvas: HTMLCanvasElement;
      if (sim.worldMode) {
        activeTileCanvas = this.getOrBuildRoomTileCanvas(
          sim.level.id,
          sim.tiles,
          sim.level.cols,
          sim.level.rows,
          theme,
          flags.autoTile,
          sim.rotations
        );
        sim.autoTileDirty = false;
      } else {
        if (sim.autoTileDirty || this.tileCacheKey !== `${theme.id}_${sim.level.cols}x${sim.level.rows}_${flags.autoTile ? 1 : 0}`) {
          this.rebuildTileCache(sim.tiles, sim.level.cols, sim.level.rows, theme, flags.autoTile, undefined, sim.rotations);
          sim.autoTileDirty = false;
        }
        activeTileCanvas = this.tileCache;
      }
      const csx = Math.max(0, Math.floor(camX));
      const csy = Math.max(0, Math.floor(camY));
      const csw = Math.min(worldW - csx, Math.ceil(effViewW) + 2);
      const csh = Math.min(worldH - csy, Math.ceil(effViewH) + 2);
      if (csw > 0 && csh > 0) {
        ctx.drawImage(activeTileCanvas, csx, csy, csw, csh, csx - camX, csy - camY, csw, csh);
      }
    }

    // Pass 3: World Entities, Wiring, Hazards, Enemies, 7-Part Robot & Particles
    ctx.save();
    ctx.translate(-camX, -camY);
    this.deferPlayer = flags.lightmap;
    this.drawWorldPass3(ctx, sim, theme, camX, effViewW, camY, effViewH);
    this.deferPlayer = false;
    ctx.restore();
    ctx.restore();

    // Pass 4: 2D Lightmap (1/4 res multiply, viewport-culled across continuous worlds!)
    if (flags.lightmap) {
      this.collectSimLights(sim, theme, camX, effViewW, camY, effViewH);
      if (artA.enabled) applyArtALights(this, sim);
      ctx.save();
      if (z !== 1) ctx.scale(z, z);
      this.renderPass4Lightmap(ctx, camX, camY, effViewW, effViewH, artA.enabled ? A.ambient : theme.ambientLight, 1);
      ctx.restore();

      // Zero-G fields and wind streams stay readable above the lightmap.
      ctx.save();
      if (z !== 1) ctx.scale(z, z);
      ctx.translate(-camX, -camY);
      if (!artA.enabled) this.drawReadabilityPass(ctx, sim, theme, camX, camY, effViewW, effViewH);
      this.drawZeroGFieldsUnlit(ctx, sim, camX, camY, effViewW, effViewH);
      ctx.restore();
    }

    // Chapter airlocks (precision worlds)
    if (sim.continuousRegions.length > 0) {
      ctx.save();
      if (z !== 1) ctx.scale(z, z);
      ctx.translate(-camX, -camY);
      drawAirlockSeams(ctx, sim, camX, camY, effViewW, effViewH);
      ctx.restore();
    }
    // Portal guides: where a portal leads and whether it is a one-way trip (above the lightmap).
    ctx.save();
    if (z !== 1) ctx.scale(z, z);
    ctx.translate(-camX, -camY);
    drawPortalGuides(ctx, sim, camX, camY, effViewW, effViewH);
    ctx.restore();

    // Nova after the lightmap, so she is never lost in a dark room.
    if (flags.lightmap) {
      ctx.save();
      if (z !== 1) ctx.scale(z, z);
      ctx.translate(-camX, -camY);
      this.drawPlayerLayer(ctx, sim, theme);
      ctx.restore();
    }

    // Subtle gravity-flip refraction ellipses around players
    if (this.gravFlipRings.length > 0) {
      ctx.save();
      if (z !== 1) ctx.scale(z, z);
      ctx.translate(-camX, -camY);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = this.gravFlipRings.length - 1; i >= 0; i--) {
        const ring = this.gravFlipRings[i];
        const age = sim.worldTime - ring.t0;
        if (age < 0 || age >= 0.36) {
          this.gravFlipRings.splice(i, 1);
          continue;
        }
        const k = age / 0.36;
        const ease = 1 - (1 - k) * (1 - k);
        const rx = 14 + ease * 36;
        const ry = 7 + ease * 15;
        ctx.globalAlpha = (1 - k) * 0.72;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 2.2 * (1 - k * 0.6);
        ctx.beginPath();
        ctx.ellipse(ring.x, ring.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = (1 - k) * 0.52;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(ring.x, ring.y + ring.dir * ease * 10, rx * 0.66, ry * 0.66, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Pass 5: Selective Emissive Bloom (viewport-culled!)
    if (flags.emissive) {
      ctx.save();
      if (z !== 1) ctx.scale(z, z);
      this.renderPass5Bloom(ctx, camX, camY, effViewW, effViewH, (ec) =>
        this.drawSimEmissive(ec, sim, theme, camX, effViewW, camY, effViewH)
      );
      ctx.restore();
    }

    // Pass 6: Foreground FX, Zone Overlay, Vignette, Low-HP & Chrono Pulse
    const living = sim.livingPlayers();
    const minHp = living.length > 0 ? Math.min(...living.map((pl) => pl.hp)) : sim.player.hp;
    const lowHpRatio = minHp <= 2 ? (3 - minHp) / 2 : 0;
    const maxSlow = sim.players.reduce((acc, pl) => Math.max(acc, pl.slowTimer), 0);
    const slowRatio = maxSlow > 0 ? Math.min(1, maxSlow / 0.8) : 0;
    if (artA.enabled) {
      drawArtAForeground(this, ctx, bgCamX, bgCamY, viewW, viewH, sim.worldTime, lowHpRatio);
    } else {
      this.renderPass6Foreground(ctx, bgCamX, bgCamY, viewW, viewH, theme, sim.worldTime, flags.foreground, lowHpRatio, slowRatio, domGravDir, anyZeroG);
    }

    // Pass 6b: Screen-space Neural Hack Link Framing & Off-Screen Body Alert Arrow
    if (sim.players.some((pl) => pl.hackedEnemyId !== null) && sim.outcome === 'none') {
      this.drawNeuralHackScreenHUD(ctx, sim, camX, camY, effViewW, effViewH);
    }

    // Pass 6c: Directional Crimson Damage Vignette, RGB Chromatic Impact Flash & Slow-End Snap
    if (sim.damageVignetteAlpha > 0.01) {
      const a = clamp(sim.damageVignetteAlpha, 0, 1);
      const cx = viewW * (0.5 - clamp(sim.damageVignetteDirX, -1, 1) * 0.2);
      const cy = viewH * (0.5 - clamp(sim.damageVignetteDirY, -1, 1) * 0.2);
      ctx.save();
      const vg = ctx.createRadialGradient(cx, cy, Math.min(viewW, viewH) * 0.24, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.72);
      vg.addColorStop(0, 'rgba(255, 30, 80, 0)');
      vg.addColorStop(0.68, `rgba(255, 30, 80, ${(0.22 * a).toFixed(3)})`);
      vg.addColorStop(1, `rgba(255, 20, 68, ${(0.58 * a).toFixed(3)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }

    if (sim.chromaticFlash > 0.01) {
      const ca = clamp(sim.chromaticFlash, 0, 1);
      const split = 6 + ca * 14;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 42, 133, ${(0.14 * ca).toFixed(3)})`;
      ctx.fillRect(0, 0, split, viewH);
      ctx.fillStyle = `rgba(56, 249, 215, ${(0.14 * ca).toFixed(3)})`;
      ctx.fillRect(viewW - split, 0, split, viewH);
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.18 * ca).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, viewW - 4, viewH - 4);
      ctx.restore();
    }

    drawFxEventsScreen(ctx, sim, camX, camY, z, viewW, viewH);

    if (sim.slowEndFlash > 0.01) {
      const sf = clamp(sim.slowEndFlash / 0.55, 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(196, 181, 253, ${(0.55 * sf).toFixed(3)})`;
      ctx.lineWidth = 4 + sf * 6;
      ctx.strokeRect(4, 4, viewW - 8, viewH - 8);
      ctx.restore();
    }

    // Pass 6d: Metroidvania Region Entry Slide-In Title Banner
    if (sim.sectorBanner) {
      const sb = sim.sectorBanner;
      const elapsed = sb.maxTimer - sb.timer;
      const enter = clamp(elapsed / 0.35, 0, 1);
      const exit = clamp(sb.timer / 0.45, 0, 1);
      const alpha = Math.min(enter, exit);
      const slideY = (1 - (1 - Math.pow(1 - enter, 3))) * -18;
      if (alpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(viewW * 0.5, 96 + slideY);
        ctx.fillStyle = 'rgba(7, 11, 26, 0.84)';
        ctx.beginPath();
        ctx.roundRect(-190, -24, 380, 52, 8);
        ctx.fill();
        ctx.strokeStyle = sb.color;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = sb.color;
        ctx.fillRect(-130 * enter, 25, 260 * enter, 2.5);

        ctx.fillStyle = '#ffffff';
        ctx.font = '700 17px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sb.title.toUpperCase(), 0, -5);

        ctx.fillStyle = '#9db4e2';
        ctx.font = '600 10.5px "JetBrains Mono", monospace';
        ctx.fillText(sb.subtitle, 0, 13);
        ctx.restore();
      }
    }

    // Airlock iris
    if (sim.portalJump) drawPortalJump(ctx, sim, camX, camY, z, viewW, viewH);

    // Pass 7: Celeste-style snappy diagonal screen wipe during hazard/death reassembly
    if (sim.celesteRespawn) {
      const cr = sim.celesteRespawn;
      const frac = clamp(cr.timer / Math.max(0.01, cr.duration), 0, 1);
      // Cover sweeps cleanly in at end of burst (0.35 -> 1.0) and sweeps away at start of reform (0.0 -> 0.85)
      const cov =
        cr.phase === 'burst'
          ? clamp((frac - 0.35) / 0.65, 0, 1)
          : clamp(1 - frac / 0.85, 0, 1);
      if (cov > 0.01) {
        const skew = viewH * 0.22 * cr.wipeDir;
        const wCov = (viewW + Math.abs(skew) + 40) * cov;
        ctx.save();
        ctx.fillStyle = '#04060f';
        ctx.beginPath();
        if (cr.phase === 'burst') {
          const xStart = cr.wipeDir > 0 ? -Math.abs(skew) - 20 : viewW + Math.abs(skew) + 20;
          const xEdge = xStart + cr.wipeDir * wCov;
          ctx.moveTo(xStart, 0);
          ctx.lineTo(xEdge, 0);
          ctx.lineTo(xEdge - skew, viewH);
          ctx.lineTo(xStart - skew, viewH);
        } else {
          const xEnd = cr.wipeDir > 0 ? viewW + Math.abs(skew) + 20 : -Math.abs(skew) - 20;
          const xEdge = xEnd - cr.wipeDir * wCov;
          ctx.moveTo(xEdge, 0);
          ctx.lineTo(xEnd, 0);
          ctx.lineTo(xEnd + skew, viewH);
          ctx.lineTo(xEdge + skew, viewH);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

}

// The methods below live in ./renderer/ and are attached to the prototype here.
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export interface GravityRenderer
  extends MethodsOf<typeof backdropMethods>,
    MethodsOf<typeof lightingMethods>,
    MethodsOf<typeof tileCacheMethods>,
    MethodsOf<typeof tilesMethods>,
    MethodsOf<typeof entitiesMethods>,
    MethodsOf<typeof worldPassMethods>,
    MethodsOf<typeof hackFxMethods>,
    MethodsOf<typeof wiringMethods>,
    MethodsOf<typeof editorMethods>,
    MethodsOf<typeof previewMethods>,
    MethodsOf<typeof precisionFxMethods> {}
attachMethods(GravityRenderer, [backdropMethods, lightingMethods, tileCacheMethods, tilesMethods, entitiesMethods, worldPassMethods, hackFxMethods, wiringMethods, editorMethods, previewMethods, precisionFxMethods]);
