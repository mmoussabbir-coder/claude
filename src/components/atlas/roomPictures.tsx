// Pictures of the rooms: the real one as the game draws it, a plain plan of its walls, and a small
// one for lists. The real ones are drawn a few milliseconds per frame, so the map never stops.

import React, { useEffect, useRef } from 'react';
import { computeRoomPreviewSignature, GravityRenderer } from '../../game/renderer';
import { styleOfRoom } from '../../game/style';
import { TileType, ZONES, type LevelData } from '../../game/types';

const TILE_PX = 24;
const FRAME_BUDGET_MS = 9;

const signatures = new WeakMap<LevelData, string>();
/** Says when a room's picture must be drawn again (its look counts: it changes the picture). */
export function pictureSignature(level: LevelData): string {
  let sig = signatures.get(level);
  if (!sig) {
    sig = `${computeRoomPreviewSignature(level)}|${styleOfRoom(level)}`;
    signatures.set(level, sig);
  }
  return sig;
}

let shared: GravityRenderer | null = null;
const renderer = (): GravityRenderer => (shared ??= new GravityRenderer());

/* ------------------------------------------------------------- queue */

const queue: Array<() => void> = [];
let pumping = false;

function pump() {
  const until = performance.now() + FRAME_BUDGET_MS;
  while (queue.length && performance.now() < until) queue.shift()?.();
  if (queue.length) requestAnimationFrame(pump);
  else pumping = false;
}

/** Runs a drawing job soon, the urgent ones first; the returned function takes it off the list. */
function soon(job: () => void, urgent: boolean): () => void {
  if (urgent) queue.unshift(job);
  else queue.push(job);
  if (!pumping) {
    pumping = true;
    requestAnimationFrame(pump);
  }
  return () => {
    const i = queue.indexOf(job);
    if (i >= 0) queue.splice(i, 1);
  };
}

/* ----------------------------------------------------------- pictures */

const isRock = (t: number) => t === TileType.SOLID || t === TileType.ICE || t === TileType.STICKY;

const DANGERS = new Set<number>([TileType.PLASMA, TileType.SPIKE, TileType.LASER_GATE]);
const LEDGES = new Set<number>([TileType.ONEWAY, TileType.BRIDGE_DECK, TileType.THIN_SOLID]);

function drawPlan(cv: HTMLCanvasElement, level: LevelData) {
  cv.width = level.cols;
  cv.height = level.rows;
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const theme = ZONES[level.zone];
  ctx.fillStyle = theme.wall;
  ctx.fillRect(0, 0, level.cols, level.rows);
  for (let r = 0; r < level.rows; r++) {
    for (let c = 0; c < level.cols; c++) {
      const t = level.tiles[r]?.[c] ?? TileType.SOLID;
      if (isRock(t)) continue;
      ctx.fillStyle = DANGERS.has(t)
        ? '#ff3e7f'
        : t === TileType.WATER
          ? '#2f8fbf'
          : t === TileType.CRACK
            ? '#ff8a5c'
            : LEDGES.has(t)
              ? theme.accent
              : theme.voidDeep;
      ctx.fillRect(c, r, 1, 1);
    }
  }
}

/** The room's walls and dangers, one dot per cell: drawn at once, readable even very small. */
export const RoomPlan = React.memo<{ level: LevelData; sig: string }>(
  ({ level, sig }) => {
    const ref = useRef<HTMLCanvasElement | null>(null);
    useEffect(() => {
      if (ref.current) drawPlan(ref.current, level);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sig]);
    return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 w-full h-full" style={{ imageRendering: 'pixelated' }} />;
  },
  (a, b) => a.sig === b.sig
);

/** The room as the game draws it. The plan shows underneath until it is ready. */
export const RoomPicture = React.memo<{ level: LevelData; sig: string; urgent: boolean }>(
  ({ level, sig, urgent }) => {
    const ref = useRef<HTMLCanvasElement | null>(null);
    useEffect(() => {
      const draw = () => {
        if (ref.current) renderer().renderRoomPreviewToCanvas(ref.current, level, TILE_PX, sig);
      };
      if (renderer().hasCachedRoomPreview(level, sig, TILE_PX)) return draw();
      return soon(draw, urgent);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sig]);
    return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 w-full h-full" />;
  },
  (a, b) => a.sig === b.sig
);

/* ------------------------------------------------------ small pictures */

const THUMB_W = 112;
const THUMB_H = 68;
const thumbs = new Map<string, HTMLCanvasElement>();
let full: HTMLCanvasElement | null = null;

function makeThumb(level: LevelData, sig: string): HTMLCanvasElement {
  full ??= document.createElement('canvas');
  renderer().renderRoomPreviewToCanvas(full, level, TILE_PX, sig);
  const cv = document.createElement('canvas');
  cv.width = THUMB_W;
  cv.height = THUMB_H;
  const ctx = cv.getContext('2d');
  if (ctx) {
    // Fills the frame: a very tall or very long room shows its middle.
    const k = Math.max(THUMB_W / full.width, THUMB_H / full.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(full, (THUMB_W - full.width * k) / 2, (THUMB_H - full.height * k) / 2, full.width * k, full.height * k);
  }
  thumbs.set(sig, cv);
  if (thumbs.size > 260) thumbs.delete(thumbs.keys().next().value as string);
  return cv;
}

export const RoomThumb = React.memo<{ level: LevelData; className?: string }>(({ level, className = '' }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const sig = pictureSignature(level);
  useEffect(() => {
    const show = (pic: HTMLCanvasElement) => ref.current?.getContext('2d')?.drawImage(pic, 0, 0);
    const ready = thumbs.get(sig);
    if (ready) return show(ready);
    return soon(() => show(thumbs.get(sig) ?? makeThumb(level, sig)), false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  return <canvas ref={ref} width={THUMB_W} height={THUMB_H} aria-hidden="true" className={`block bg-[#0a1024] ${className}`} />;
});
