import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Compass, Sparkles, Skull, Hammer, ZoomIn, ZoomOut, Maximize2, Zap } from 'lucide-react';
import { t } from '../game/i18n';
import { abilityLabel } from '../game/abilityLabels';
import { AbilityKey, MetroidvaniaSaveState, TileType, WorldData, ZONES } from '../game/types';
import { getRoomEdgeNeighbors } from '../game/worldSchema';
import { BLACK, BLUE, RED, WHITE, inksOf, letterOf } from '../game/renderer/affiche/ink';
import { mix, pageOf } from '../game/renderer/encre/ink';
import { NOVA_HEAD } from '../game/renderer/encre/nova';
import { castOf, noteFont, spreadLabels } from '../game/renderer/players';
import { useStyle, wornStyle } from './styles/look';
import type { GameStyle } from '../game/style';
import type { LevelData } from '../game/types';

/** The colours of the map in one style. */
interface MapInks {
  back: string;
  grid: string;
  /** A room seen but not entered, and its question marks. */
  hidden: string;
  hiddenText: string;
  room: (level: LevelData, current: boolean) => string;
  water: (level: LevelData) => string;
  field: (level: LevelData) => string;
  crack: (level: LevelData) => string;
  /** Doors and thin floors, drawn on the room. */
  line: string;
  danger: string;
  mark: string;
  markOff: string;
  name: string;
  nameNow: string;
  tip: string;
  tipText: string;
  nova: string;
  novaEdge: string;
  font: string;
}

function mapInks(style: GameStyle, here: LevelData | undefined): MapInks {
  if (style === 'theatre')
    return {
      back: '#e6dac0', grid: 'rgba(23, 21, 26, 0.07)', hidden: 'rgba(23, 21, 26, 0.09)', hiddenText: '#8d826f',
      room: (_l, now) => (now ? '#2a2830' : '#8d826f'), water: () => '#4f7f9a', field: () => '#5f6f9c', crack: () => '#b87412',
      line: '#e6dac0', danger: '#d8301f', mark: '#ffdc78', markOff: '#c9bda3', name: '#5e574b', nameNow: '#17151a',
      tip: '#faf3e2', tipText: '#17151a', nova: '#f4b62c', novaEdge: '#17151a', font: '"League Gothic", sans-serif',
    };
  if (style === 'encre') {
    const page = pageOf(here?.id, here?.zone ?? 0);
    const room = (l: LevelData, now: boolean) => (now ? WHITE : pageOf(l.id, l.zone).paper);
    return {
      back: page.ink, grid: 'rgba(255, 253, 243, 0.05)', hidden: 'rgba(255, 253, 243, 0.08)', hiddenText: 'rgba(255, 253, 243, 0.5)',
      room, water: (l) => pageOf(l.id, l.zone).far, field: (l) => pageOf(l.id, l.zone).far, crack: () => page.ink,
      line: page.ink, danger: '#d02d20', mark: page.ink, markOff: page.far, name: mix(page.paper, '#fffdf3', 0.3), nameNow: WHITE,
      tip: '#fffdf3', tipText: page.ink, nova: WHITE, novaEdge: page.ink, font: 'Mansalva, cursive',
    };
  }
  if (style === 'neon') {
    const theme = (l: LevelData) => ZONES[l.zone] ?? ZONES[0];
    return {
      back: '#060a18', grid: 'rgba(42, 56, 102, 0.22)', hidden: 'rgba(20, 29, 58, 0.6)', hiddenText: '#6d7fb5',
      room: (l, now) => (now ? theme(l).wall : theme(l).wallCore), water: () => 'rgba(56, 160, 255, 0.55)', field: () => 'rgba(138, 255, 200, 0.35)', crack: () => '#ffb454',
      line: '#8fa8e0', danger: '#ff3e7f', mark: '#38f9d7', markOff: '#556499', name: '#9eb2de', nameNow: '#ffffff',
      tip: '#060e1e', tipText: '#effff8', nova: '#fff275', novaEdge: '#060a18', font: '"Chakra Petch", sans-serif',
    };
  }
  const sheet = (l: LevelData) => inksOf(letterOf(l.id, l.zone));
  return {
    back: BLACK, grid: 'rgba(255, 253, 246, 0.05)', hidden: '#332b28', hiddenText: '#8c837c',
    room: (l, now) => (now ? WHITE : sheet(l).stock), water: (l) => sheet(l).b, field: (l) => sheet(l).b, crack: (l) => sheet(l).a,
    line: BLACK, danger: RED, mark: BLUE, markOff: BLACK, name: '#cfc6b2', nameNow: '#ffffff',
    tip: WHITE, tipText: BLACK, nova: BLUE, novaEdge: WHITE, font: 'B612, sans-serif',
  };
}
const roomNow = (world: WorldData, save: MetroidvaniaSaveState) => world.rooms.find((r) => r.level.id === save.currentRoomId)?.level;


export interface WorldCheckpointPin {
  id: string;
  roomId: string;
  globalCol: number;
  globalRow: number;
  label: string;
  activated: boolean;
}

function isCheckpointActivatedInSave(save: MetroidvaniaSaveState, roomId: string, cpId: string): boolean {
  const act = save.activatedCheckpoints ?? [];
  const composite = `${roomId}__${cpId}`;
  return act.some((id) => id === cpId || id === composite || id.endsWith(`__${cpId}`));
}

function computeVisibleRoomIds(world: WorldData, visitedIds: Set<string>): Set<string> {
  const visible = new Set(visitedIds);
  for (const r of world.rooms) {
    if (!visitedIds.has(r.level.id)) continue;
    for (const nb of getRoomEdgeNeighbors(world, r.level.id)) {
      visible.add(nb.roomId);
    }
  }
  return visible;
}

function isStructuralRock(t: TileType): boolean {
  return t === TileType.SOLID || t === TileType.ICE || t === TileType.STICKY;
}

interface BakedCartoCache {
  key: string;
  canvas: HTMLCanvasElement;
  minCol: number;
  minRow: number;
  maxCol: number;
  maxRow: number;
  tilePx: number;
  dpr: number;
}

const bakedCartoRegistry = new Map<string, BakedCartoCache>();

function buildSaveCartoKey(
  world: WorldData,
  save: MetroidvaniaSaveState,
  mode: 'minimap' | 'atlas',
  tilePx: number
): string {
  const deltaSig = world.rooms
    .map((r) => {
      const d = save.roomDeltas[r.level.id];
      return `${d?.brokenCrackCells?.length ?? 0}:${d?.collectedEntityIds?.length ?? 0}:${d?.defeatedBoss ? 1 : 0}`;
    })
    .join(';');
  return `${wornStyle()}|${mode}|${tilePx}|${world.id}|${world.updatedAt ?? 0}|${save.currentRoomId}|${save.visitedRoomIds.join(',')}|${(save.activatedCheckpoints ?? []).join(',')}|${deltaSig}`;
}

function getOrBakeCartography(
  world: WorldData,
  save: MetroidvaniaSaveState,
  tilePx: number,
  mode: 'minimap' | 'atlas'
): BakedCartoCache {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const key = buildSaveCartoKey(world, save, mode, tilePx);
  const cached = bakedCartoRegistry.get(mode);
  if (cached && cached.key === key && cached.dpr === dpr) {
    return cached;
  }

  const inks = mapInks(wornStyle(), roomNow(world, save));
  const visitedSet = new Set(save.visitedRoomIds);
  const visibleSet = computeVisibleRoomIds(world, visitedSet);
  const visibleRooms = world.rooms.filter((r) => visibleSet.has(r.level.id));
  const frameRooms = visibleRooms.length > 0 ? visibleRooms : world.rooms;
  const minCol = Math.min(...frameRooms.map((r) => r.worldCol)) - 2;
  const maxCol = Math.max(...frameRooms.map((r) => r.worldCol + r.level.cols)) + 2;
  const minRow = Math.min(...frameRooms.map((r) => r.worldRow)) - 3;
  const maxRow = Math.max(...frameRooms.map((r) => r.worldRow + r.level.rows)) + 2;

  const logicalW = Math.max(64, Math.ceil((maxCol - minCol) * tilePx));
  const logicalH = Math.max(64, Math.ceil((maxRow - minRow) * tilePx));
  const off = document.createElement('canvas');
  off.width = Math.round(logicalW * dpr);
  off.height = Math.round(logicalH * dpr);
  const ctx = off.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const grid = new Map<string, { tile: TileType }>();
  for (const r of visibleRooms) {
    const broken = new Set(save.roomDeltas[r.level.id]?.brokenCrackCells ?? []);
    for (let row = 0; row < r.level.rows; row++) {
      for (let col = 0; col < r.level.cols; col++) {
        let tile = (r.level.tiles[row]?.[col] ?? TileType.SOLID) as TileType;
        if (tile === TileType.CRACK && broken.has(row * r.level.cols + col)) tile = TileType.AIR;
        grid.set(`${r.worldCol + col},${r.worldRow + row}`, { tile });
      }
    }
  }

  // Faint outline hints for adjacent unvisited chambers
  for (const r of visibleRooms) {
    if (visitedSet.has(r.level.id)) continue;
    const rx = (r.worldCol - minCol) * tilePx;
    const ry = (r.worldRow - minRow) * tilePx;
    const rw = r.level.cols * tilePx;
    const rh = r.level.rows * tilePx;
    ctx.save();
    ctx.fillStyle = inks.hidden;
    ctx.fillRect(rx + tilePx, ry + tilePx, Math.max(0, rw - tilePx * 2), Math.max(0, rh - tilePx * 2));
    if (mode === 'atlas' && rw > 60) {
      ctx.fillStyle = inks.hiddenText;
      ctx.font = `600 11px ${inks.font}`;
      ctx.textAlign = 'center';
      ctx.fillText('???', rx + rw * 0.5, ry + rh * 0.5 + 3);
    }
    ctx.restore();
  }

  // Carved walkable interiors + contour walls only along solid boundaries
  for (const r of visibleRooms) {
    if (!visitedSet.has(r.level.id)) continue;
    const isCurrent = r.level.id === save.currentRoomId;
    const broken = new Set(save.roomDeltas[r.level.id]?.brokenCrackCells ?? []);

    for (let row = 0; row < r.level.rows; row++) {
      for (let col = 0; col < r.level.cols; col++) {
        let tile = (r.level.tiles[row]?.[col] ?? TileType.SOLID) as TileType;
        if (tile === TileType.CRACK && broken.has(row * r.level.cols + col)) tile = TileType.AIR;
        if (isStructuralRock(tile)) continue;

        const gx = (r.worldCol + col - minCol) * tilePx;
        const gy = (r.worldRow + row - minRow) * tilePx;

        ctx.fillStyle = inks.room(r.level, isCurrent);
        ctx.fillRect(gx - 0.4, gy - 0.4, tilePx + 0.8, tilePx + 0.8);

        if (tile === TileType.WATER) {
          ctx.fillStyle = inks.water(r.level);
          ctx.fillRect(gx, gy, tilePx + 0.25, tilePx + 0.25);
        } else if (tile === TileType.ANTIGRAV) {
          ctx.fillStyle = inks.field(r.level);
          ctx.fillRect(gx, gy, tilePx, tilePx);
        } else if (tile === TileType.PLASMA || tile === TileType.SPIKE || tile === TileType.LASER_GATE) {
          ctx.fillStyle = inks.danger;
          ctx.fillRect(gx, gy + tilePx * 0.45, tilePx, Math.max(1.5, tilePx * 0.55));
        } else if (tile === TileType.CRACK) {
          ctx.fillStyle = inks.crack(r.level);
          ctx.fillRect(gx + 0.5, gy + 0.5, tilePx - 1, tilePx - 1);
        } else if (tile === TileType.E_GATE || tile === TileType.KEY_DOOR) {
          ctx.fillStyle = inks.line;
          ctx.fillRect(gx + tilePx * 0.2, gy, Math.max(1.5, tilePx * 0.6), tilePx);
        } else if (tile === TileType.ONEWAY || tile === TileType.BRIDGE_DECK || tile === TileType.THIN_SOLID) {
          ctx.fillStyle = inks.line;
          const rot = (r.level.rotations?.[row]?.[col] ?? 0) & 3;
          if (tile === TileType.THIN_SOLID && rot === 1) {
            ctx.fillRect(gx + tilePx * 0.72, gy, Math.max(1.3, tilePx * 0.28), tilePx + 0.2);
          } else if (tile === TileType.THIN_SOLID && rot === 2) {
            ctx.fillRect(gx, gy + tilePx * 0.72, tilePx + 0.2, Math.max(1.3, tilePx * 0.28));
          } else if (tile === TileType.THIN_SOLID && rot === 3) {
            ctx.fillRect(gx, gy, Math.max(1.3, tilePx * 0.28), tilePx + 0.2);
          } else {
            ctx.fillRect(gx, tile === TileType.THIN_SOLID ? gy : gy + tilePx * 0.15, tilePx + 0.2, Math.max(1.3, tilePx * 0.26));
          }
        }
      }
    }

    const delta = save.roomDeltas[r.level.id];
    const collectedSet = new Set(delta?.collectedEntityIds ?? []);
    for (const ent of r.level.entities) {
      const ex = (r.worldCol + ent.col + 0.5 - minCol) * tilePx;
      const ey = (r.worldRow + ent.row + 0.5 - minRow) * tilePx;
      if (ent.kind === 'checkpoint') {
        const isAct = isCheckpointActivatedInSave(save, r.level.id, ent.id);
        // A proof stamp: a ring, inked once the sheet has been passed.
        ctx.fillStyle = isAct ? inks.mark : inks.markOff;
        ctx.beginPath();
        ctx.arc(ex, ey, mode === 'minimap' ? 3.4 : 5.2, 0, Math.PI * 2);
        ctx.arc(ex, ey, mode === 'minimap' ? 1.3 : 2, 0, Math.PI * 2, true);
        ctx.fill();
      } else if (
        ent.kind === 'ability_pickup' &&
        !collectedSet.has(ent.id) &&
        (!ent.abilityKey || !save.unlockedAbilities[ent.abilityKey])
      ) {
        ctx.fillStyle = inks.mark;
        ctx.beginPath();
        ctx.arc(ex, ey, mode === 'minimap' ? 2.5 : 4.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'boss' && !delta?.defeatedBoss) {
        ctx.fillStyle = inks.danger;
        ctx.beginPath();
        ctx.arc(ex, ey, mode === 'minimap' ? 2.8 : 4.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (mode === 'atlas') {
      const cx = (r.worldCol + r.level.cols * 0.5 - minCol) * tilePx;
      const rw = r.level.cols * tilePx;
      const topY = (r.worldRow - minRow) * tilePx - 6;
      const rawTitle = r.level.name.includes('—') ? r.level.name.split('—').slice(1).join('—').trim() : r.level.name;
      const maxChars = Math.max(8, Math.floor((rw + 18) / 6.3));
      const shortTitle = rawTitle.length > maxChars ? `${rawTitle.slice(0, maxChars - 1)}…` : rawTitle;
      ctx.fillStyle = isCurrent ? inks.nameNow : inks.name;
      ctx.font = `700 11px ${inks.font}`;
      ctx.textAlign = 'center';
      ctx.fillText(shortTitle, cx, Math.max(13, topY));
    }
  }

  const entry: BakedCartoCache = { key, canvas: off, minCol, minRow, maxCol, maxRow, tilePx, dpr };
  bakedCartoRegistry.set(mode, entry);
  return entry;
}

/** Everybody on the map, when several play: where she is, and who. */
export type MapPlayers = ReadonlyArray<{ col: number; row: number; slot: number; colorHex: string }>;

/** A dot in her ink with her number. Dots that would cover one another stand side by side. */
function drawMapPlayers(ctx: CanvasRenderingContext2D, players: MapPlayers, at: (col: number, row: number) => [number, number], r: number): void {
  const look = wornStyle();
  const cast = castOf(look, players);
  const where = players.map((p) => at(p.col, p.row));
  const spread = spreadLabels(where.map(([x, y]) => ({ x, y, w: r * 2, up: -1 })), 1, r * 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 1.5;
  ctx.font = noteFont(look, r * 1.35);
  players.forEach((p, i) => {
    const mark = cast.get(p.slot)!;
    const [x, y] = [spread[i].x, where[i][1]];
    ctx.fillStyle = mark.ink;
    ctx.strokeStyle = mark.on;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = mark.on;
    ctx.fillText(mark.n, x, y + r * 0.08);
  });
}

/** Smooth 60 FPS zero-allocation minimap blit centered on Nova's continuous global coordinate */
export function drawLiveMinimap(
  canvas: HTMLCanvasElement,
  world: WorldData,
  save: MetroidvaniaSaveState,
  globalCol: number,
  globalRow: number,
  players?: MapPlayers
): void {
  const widthPx = 176;
  const heightPx = 92;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pw = Math.round(widthPx * dpr);
  const ph = Math.round(heightPx * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const baked = getOrBakeCartography(world, save, 2.8, 'minimap');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const style = wornStyle();
  const inks = mapInks(style, roomNow(world, save));
  if (style === 'encre') {
    // The plan is painted on one ragged patch of ink.
    ctx.clearRect(0, 0, widthPx, heightPx);
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const q = (i / 60) * 4;
      const e = 3 + ((i * 7919) % 5);
      const f = q % 1;
      const [x, y] = q < 1 ? [f * widthPx, e * 0.6] : q < 2 ? [widthPx + 4, f * heightPx] : q < 3 ? [(1 - f) * widthPx, heightPx - e] : [e * 1.6, (1 - f) * heightPx];
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.save();
    ctx.clip();
  }
  ctx.fillStyle = inks.back;
  ctx.fillRect(0, 0, widthPx, heightPx);

  const playerOnBakedX = (globalCol - baked.minCol) * baked.tilePx;
  const playerOnBakedY = (globalRow - baked.minRow) * baked.tilePx;
  const dx = widthPx * 0.5 - playerOnBakedX;
  const dy = heightPx * 0.5 - playerOnBakedY;

  ctx.drawImage(
    baked.canvas,
    0,
    0,
    baked.canvas.width,
    baked.canvas.height,
    dx,
    dy,
    baked.canvas.width / baked.dpr,
    baked.canvas.height / baked.dpr
  );

  if (players && players.length > 1) {
    drawMapPlayers(ctx, players, (col, row) => [(col - baked.minCol) * baked.tilePx + dx, (row - baked.minRow) * baked.tilePx + dy], 6.5);
    if (style === 'encre') ctx.restore();
    return;
  }
  if (style === 'encre') {
    // Her head.
    const her = new Path2D(NOVA_HEAD);
    ctx.translate(widthPx * 0.5 - 14, heightPx * 0.5 - 12);
    ctx.scale(0.5, 0.5);
    ctx.fillStyle = inks.nova;
    ctx.strokeStyle = inks.novaEdge;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.stroke(her);
    ctx.fill(her);
    ctx.restore();
    return;
  }
  // Nova: one dot in the middle
  const cx = widthPx * 0.5;
  const cy = heightPx * 0.5;
  ctx.fillStyle = inks.nova;
  ctx.strokeStyle = inks.novaEdge;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

export const WorldMinimap: React.FC<{
  world: WorldData;
  save: MetroidvaniaSaveState;
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
  playerPos?: { globalCol: number; globalRow: number };
  onOpenFullMap: () => void;
}> = ({ world, save, canvasRef, playerPos, onOpenFullMap }) => {
  const style = useStyle();
  const internalRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = canvasRef ?? internalRef;
  const curRoom = world.rooms.find((r) => r.level.id === save.currentRoomId) ?? world.rooms[0];

  useEffect(() => {
    if (!activeRef.current || !curRoom) return;
    const gCol = playerPos?.globalCol ?? curRoom.worldCol + curRoom.level.cols * 0.5;
    const gRow = playerPos?.globalRow ?? curRoom.worldRow + curRoom.level.rows * 0.5;
    drawLiveMinimap(activeRef.current, world, save, gCol, gRow);
  }, [style, activeRef, world, save, curRoom, playerPos?.globalCol, playerPos?.globalRow]);

  if (!curRoom) return null;

  return (
    <button
      type="button"
      onClick={onOpenFullMap}
      title={t('map.open')}
      className="ui-minimap pointer-events-auto relative block cursor-pointer"
    >
      <canvas ref={activeRef} className="block w-[176px] h-[92px]" />
      <span className="absolute right-1.5 bottom-1 text-[9px] font-mono-tabular font-bold ui-minimap-key">TAB</span>
    </button>
  );
};

export const WorldMapModal: React.FC<{
  world: WorldData;
  save: MetroidvaniaSaveState;
  playerPos?: { globalCol: number; globalRow: number };
  players?: MapPlayers;
  onTeleportCheckpoint?: (cp: WorldCheckpointPin) => void;
  onClose: () => void;
}> = ({ world, save, playerPos, players, onTeleportCheckpoint, onClose }) => {
  const style = useStyle();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const visitedSet = new Set(save.visitedRoomIds);
  const explorationPct = Math.round((visitedSet.size / Math.max(1, world.rooms.length)) * 100);
  const curRoom = world.rooms.find((r) => r.level.id === save.currentRoomId);
  const resolvedPos = playerPos ?? {
    globalCol: (curRoom?.worldCol ?? 0) + (curRoom?.level.cols ?? 20) * 0.5,
    globalRow: (curRoom?.worldRow ?? 0) + (curRoom?.level.rows ?? 14) * 0.5,
  };
  const abilityOrder: AbilityKey[] = ['gravityFlip', 'dash', 'doubleJump', 'magnet', 'freeze', 'slowTime', 'hacking', 'envers'];

  const [mapZoomMul, setMapZoomMul] = useState(1.0);
  const [mapPan, setMapPan] = useState({ x: 0, y: 0 });
  const [hoveredPinId, setHoveredPinId] = useState<string | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);
  const screenPinsRef = useRef<Array<{ pin: WorldCheckpointPin; x: number; y: number }>>([]);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const onWheelNative = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      setMapZoomMul((z) => Number(Math.max(0.6, Math.min(3.5, z * factor)).toFixed(2)));
    };
    cv.addEventListener('wheel', onWheelNative, { passive: false });
    return () => cv.removeEventListener('wheel', onWheelNative);
  }, []);

  const checkpointPins = useMemo<WorldCheckpointPin[]>(() => {
    const out: WorldCheckpointPin[] = [];
    for (const r of world.rooms) {
      if (!save.visitedRoomIds.includes(r.level.id)) continue;
      for (const ent of r.level.entities) {
        if (ent.kind !== 'checkpoint') continue;
        const activated = isCheckpointActivatedInSave(save, r.level.id, ent.id);
        out.push({
          id: `${r.level.id}__${ent.id}`,
          roomId: r.level.id,
          globalCol: r.worldCol + ent.col,
          globalRow: r.worldRow + ent.row,
          label: r.level.name.includes('—') ? r.level.name.split('—')[1].trim() : r.level.name,
          activated,
        });
      }
    }
    return out;
  }, [world, save]);

  const activatedPins = checkpointPins.filter((p) => p.activated);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const widthPx = 860;
    const heightPx = 460;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(widthPx * dpr);
    const ph = Math.round(heightPx * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const baked = getOrBakeCartography(world, save, 6.2, 'atlas');
    const bakedW = baked.canvas.width / baked.dpr;
    const bakedH = baked.canvas.height / baked.dpr;

    // Auto-fit entire explored station inside the modal regardless of how wide/tall the world grows!
    const fitScale = Math.min(1.4, Math.min((widthPx - 36) / Math.max(1, bakedW), (heightPx - 32) / Math.max(1, bakedH)));
    const effScale = fitScale * mapZoomMul;
    const drawW = bakedW * effScale;
    const drawH = bakedH * effScale;
    const originX = (widthPx - drawW) * 0.5 + mapPan.x;
    const originY = (heightPx - drawH) * 0.5 + mapPan.y;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const inks = mapInks(style, curRoom?.level);
    ctx.fillStyle = inks.back;
    ctx.fillRect(0, 0, widthPx, heightPx);

    // Subtle cartography grid scaled with zoom
    ctx.strokeStyle = inks.grid;
    ctx.lineWidth = 1;
    const gridStep = Math.max(10, baked.tilePx * effScale * 4);
    for (let x = ((originX % gridStep) + gridStep) % gridStep; x < widthPx; x += gridStep) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, heightPx);
      ctx.stroke();
    }
    for (let y = ((originY % gridStep) + gridStep) % gridStep; y < heightPx; y += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(widthPx, y);
      ctx.stroke();
    }

    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(baked.canvas, 0, 0, baked.canvas.width, baked.canvas.height, originX, originY, drawW, drawH);

    // Track screen coordinates of BotW checkpoint beacons & highlight hoverable warp shrines
    const nextScreenPins: Array<{ pin: WorldCheckpointPin; x: number; y: number }> = [];
    for (const pin of checkpointPins) {
      const sx = originX + (pin.globalCol + 0.5 - baked.minCol) * baked.tilePx * effScale;
      const sy = originY + (pin.globalRow + 0.5 - baked.minRow) * baked.tilePx * effScale;
      if (pin.activated) {
        nextScreenPins.push({ pin, x: sx, y: sy });
        const isHov = hoveredPinId === pin.id;
        ctx.save();
        ctx.strokeStyle = isHov ? inks.nameNow : inks.mark;
        ctx.lineWidth = isHov ? 2.4 : 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, isHov ? 11.5 : 8.5, 0, Math.PI * 2);
        ctx.stroke();
        if (isHov) {
          const tip = `⚡ ${pin.label}`;
          const tw = Math.max(96, tip.length * 6.8 + 14);
          ctx.fillStyle = inks.tip;
          ctx.fillRect(sx - tw * 0.5, sy - 29, tw, 17);
          ctx.strokeStyle = inks.tipText;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(sx - tw * 0.5, sy - 29, tw, 17);
          ctx.fillStyle = inks.tipText;
          ctx.font = `bold 11px ${inks.font}`;
          ctx.textAlign = 'center';
          ctx.fillText(tip, sx, sy - 17);
        }
        ctx.restore();
      }
    }
    screenPinsRef.current = nextScreenPins;

    // Crisp player marker aligned cleanly at current zoom & pan
    if (players && players.length > 1) {
      drawMapPlayers(ctx, players, (col, row) => [originX + (col - baked.minCol) * baked.tilePx * effScale, originY + (row - baked.minRow) * baked.tilePx * effScale], 9);
      return;
    }
    const px = originX + (resolvedPos.globalCol - baked.minCol) * baked.tilePx * effScale;
    const py = originY + (resolvedPos.globalRow - baked.minRow) * baked.tilePx * effScale;
    ctx.fillStyle = inks.nova;
    ctx.strokeStyle = inks.novaEdge;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(px, py, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }, [style, world, save, players, resolvedPos.globalCol, resolvedPos.globalRow, mapZoomMul, mapPan.x, mapPan.y, checkpointPins, hoveredPinId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ui-veil p-4 pointer-events-auto animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('map.aria')}
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-ui bg-ui-panel border border-ui-line overflow-hidden animate-gp-modal-in"
      >
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-ui-line gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Compass className="w-5 h-5 text-ui-accent shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-ui-ink tracking-normal truncate">
                {t('map.title')}
              </h2>
              <p className="text-xs font-mono-tabular text-ui-dim truncate">
                {t('map.status', { room: curRoom?.level.name ?? save.currentRoomId, pct: explorationPct, seen: visitedSet.size, total: world.rooms.length })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-0.5 bg-ui-card p-0.5 rounded-ui border border-ui-line">
              <button
                type="button"
                aria-label={t('map.zoomOut')}
                title={t('map.zoomOut')}
                onClick={() => setMapZoomMul((z) => Number(Math.max(0.6, z / 1.25).toFixed(2)))}
                className="w-7 h-7 flex items-center justify-center rounded-ui text-ui-ink hover:bg-ui-panel hover:text-ui-accent cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 text-[10.5px] font-mono-tabular text-ui-dim min-w-[40px] text-center">
                {Math.round(mapZoomMul * 100)}%
              </span>
              <button
                type="button"
                aria-label={t('map.zoomIn')}
                title={t('map.zoomIn')}
                onClick={() => setMapZoomMul((z) => Number(Math.min(3.5, z * 1.25).toFixed(2)))}
                className="w-7 h-7 flex items-center justify-center rounded-ui text-ui-ink hover:bg-ui-panel hover:text-ui-accent cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label={t('map.reset')}
                title={t('map.reset')}
                onClick={() => {
                  setMapZoomMul(1.0);
                  setMapPan({ x: 0, y: 0 });
                }}
                className="w-7 h-7 flex items-center justify-center rounded-ui text-ui-accent hover:bg-ui-panel cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              aria-label={t('map.close')}
              title={t('map.close')}
              onClick={onClose}
              className="w-9 h-9 flex items-center justify-center rounded-ui bg-ui-panel border border-ui-line text-ui-ink hover:border-ui-accent hover:text-ui-accent cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden p-3 flex flex-col items-center justify-center bg-ui-card gap-1.5">
          <canvas
            ref={canvasRef}
            data-testid="station-atlas-canvas"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              dragRef.current = { startX: e.clientX, startY: e.clientY, origX: mapPan.x, origY: mapPan.y, moved: false };
            }}
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 860;
              const cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 460;
              if (dragRef.current) {
                const dx = e.clientX - dragRef.current.startX;
                const dy = e.clientY - dragRef.current.startY;
                if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true;
                setMapPan({
                  x: Math.round(dragRef.current.origX + dx),
                  y: Math.round(dragRef.current.origY + dy),
                });
                return;
              }
              const hit = screenPinsRef.current.find((p) => Math.hypot(p.x - cx, p.y - cy) <= 18);
              setHoveredPinId(hit ? hit.pin.id : null);
            }}
            onPointerUp={(e) => {
              const wasClick = dragRef.current && !dragRef.current.moved;
              dragRef.current = null;
              if (wasClick && onTeleportCheckpoint) {
                const rect = e.currentTarget.getBoundingClientRect();
                const cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 860;
                const cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 460;
                const hit = screenPinsRef.current.find((p) => Math.hypot(p.x - cx, p.y - cy) <= 18);
                if (hit) onTeleportCheckpoint(hit.pin);
              }
            }}
            className={`w-full max-w-[min(860px,calc((88vh-215px)*1.87))] h-auto rounded-ui border border-ui-line ${
              hoveredPinId ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
            }`}
          />
          <div className="w-full max-w-[860px] flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-tabular text-ui-dim">
            <span>{t('map.help')}</span>
            {onTeleportCheckpoint && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-ui-accent inline-flex items-center gap-1">
                  <Zap className="w-3 h-3" /> {t('map.beacons')}
                </span>
                {activatedPins.length === 0 ? (
                  <span className="text-ui-dim">{t('map.noBeacon')}</span>
                ) : (
                  activatedPins.map((pin) => (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => onTeleportCheckpoint(pin)}
                      className="px-2 py-0.5 rounded-ui bg-ui-panel border border-ui-accent text-ui-accent hover:bg-ui-panel hover:text-ui-accent cursor-pointer transition-colors"
                    >
                      ⚡ {pin.label}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3 border-t border-ui-line bg-ui-card flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono-tabular">
            {abilityOrder.map((key) => {
              const unlocked = Boolean(save.unlockedAbilities[key]);
              const meta = abilityLabel(key);
              return (
                <span
                  key={key}
                  className={`px-1.5 py-0.5 rounded-ui border whitespace-nowrap ${
                    unlocked
                      ? style === 'neon' ? 'bg-ui-panel' : 'bg-ui-solid border-ui-solid text-ui-on'
                      : 'bg-ui-card border-ui-line text-ui-dim'
                  }`}
                  style={unlocked && style === 'neon' ? { borderColor: meta.color, color: meta.color } : undefined}
                >
                  {meta.title}
                </span>
              );
            })}
          </div>
          <div className="flex items-center gap-3 text-[10px] font-mono-tabular text-ui-dim">
            <span className="inline-flex items-center gap-1"><Zap className="w-3 h-3 text-ui-accent" /> {t('map.legendBeacon')}</span>
            <span className="inline-flex items-center gap-1"><Sparkles className="w-3 h-3 text-ui-dim" /> {t('map.legendModule')}</span>
            <span className="inline-flex items-center gap-1"><Hammer className="w-3 h-3 text-ui-red" /> {t('map.legendCracked')}</span>
            <span className="inline-flex items-center gap-1"><Skull className="w-3 h-3 text-ui-red" /> {t('map.legendBoss')}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
