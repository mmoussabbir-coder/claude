// Art direction test "A" (painted, cold teal world, warm amber Nova).
// Enabled with ?art=a in the URL (remembered), disabled with ?art=off.
// Everything here is drawn instead of the default look; gameplay is untouched.

import type { GameSimulation } from '../simulation';
import type { GravityRenderer } from '../renderer';
import { TILE_SIZE, TileType } from '../types';
import { clamp } from './helpers';

function detectArtMode(): boolean {
  try {
    const q = new URLSearchParams(window.location.search).get('art');
    if (q) window.localStorage.setItem('gp_art', q);
    return (q ?? window.localStorage.getItem('gp_art')) === 'a';
  } catch {
    return false;
  }
}

export const artA = { enabled: typeof window !== 'undefined' && detectArtMode() };

/** Palette of direction A. One warm color only: Nova and what he lights. */
export const A = {
  voidTop: '#0a161b',
  voidBottom: '#1c353b',
  far: '#142a30',
  farEdge: '#1d3940',
  rock: '#091216',
  rockInner: '#0d191e',
  rim: '#77a39d',
  rimSoft: 'rgba(119, 163, 157, 0.22)',
  side: '#1b3036',
  fog: '#6f9690',
  amber: '#ffb347',
  amberHot: '#ffd99a',
  ambient: '#56777a',
  hull: '#59636d',
  hullLight: '#7b8692',
  hullDark: '#2a3036',
  cable: '#d9572b',
};

const hash = (c: number, r: number, s = 0) => {
  let h = (c * 374761393 + r * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// ---------------------------------------------------------------------------
// Painted room backdrops (public/art/a/rooms/<roomId>.jpg), loaded lazily
// ---------------------------------------------------------------------------
const paintings = new Map<string, HTMLImageElement | null>();
function getPainting(roomId: string): HTMLImageElement | null {
  if (!paintings.has(roomId)) {
    paintings.set(roomId, null);
    const img = new Image();
    img.onload = () => paintings.set(roomId, img);
    img.src = `/art/a/rooms/${roomId}.jpg`;
  }
  return paintings.get(roomId) ?? null;
}

let farLayer: HTMLCanvasElement | null = null;
function getFarLayer(): HTMLCanvasElement {
  if (farLayer) return farLayer;
  const w = 2048;
  const h = 1100;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d')!;
  // distant cathedral-like machine towers, tileable horizontally
  for (let i = 0; i < 14; i++) {
    const x = (i / 14) * w + hash(i, 1) * 60;
    const tw = 70 + hash(i, 2) * 110;
    const top = 160 + hash(i, 3) * 380;
    const shade = hash(i, 4) < 0.5 ? A.far : A.farEdge;
    g.fillStyle = shade;
    g.fillRect(x, top, tw, h - top);
    g.beginPath();
    g.ellipse(x + tw / 2, top, tw / 2 + 8, tw * 0.45, 0, Math.PI, 0);
    g.fill();
    // spires
    g.fillRect(x + tw / 2 - 3, top - tw * 0.45 - 60 - hash(i, 5) * 90, 6, 80 + hash(i, 5) * 90);
    // a few dead windows
    g.fillStyle = 'rgba(255, 179, 71, 0.10)';
    for (let k = 0; k < 3; k++) {
      if (hash(i, 10 + k) < 0.55) continue;
      g.fillRect(x + 12 + hash(i, 20 + k) * (tw - 30), top + 60 + k * 70, 6, 14);
    }
  }
  farLayer = cv;
  return cv;
}

export function drawArtABackdrop(
  r: GravityRenderer,
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  camX: number,
  camY: number,
  bgCamX: number,
  bgCamY: number,
  viewW: number,
  viewH: number,
  time: number,
): void {
  const g = ctx.createLinearGradient(0, 0, 0, viewH);
  g.addColorStop(0, A.voidTop);
  g.addColorStop(1, A.voidBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, viewW, viewH);

  // far parallax towers
  const far = getFarLayer();
  const px = -(((bgCamX * 0.25) % far.width) + far.width) % far.width;
  const py = clamp(-bgCamY * 0.12 - 120, -far.height + viewH, 0);
  ctx.save();
  ctx.globalAlpha = 0.9;
  for (let x = px; x < viewW; x += far.width) ctx.drawImage(far, x, py);
  ctx.restore();

  // slow light shafts
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const sx = ((i * 520 - bgCamX * 0.4) % (viewW + 600) + viewW + 600) % (viewW + 600) - 300;
    const a = 0.035 + 0.02 * Math.sin(time * 0.4 + i * 2);
    const sg = ctx.createLinearGradient(0, 0, 0, viewH);
    sg.addColorStop(0, `rgba(170, 210, 200, ${a})`);
    sg.addColorStop(1, 'rgba(170, 210, 200, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 110, 0);
    ctx.lineTo(sx + 330, viewH);
    ctx.lineTo(sx + 140, viewH);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // painted rooms, aligned 1:1 with their tiles
  const regions =
    sim.continuousRegions.length > 0
      ? sim.continuousRegions
      : [{ id: sim.level.id, localCol0: 0, localRow0: 0, cols: sim.level.cols, rows: sim.level.rows }];
  for (const reg of regions) {
    const x = reg.localCol0 * TILE_SIZE - camX;
    const y = reg.localRow0 * TILE_SIZE - camY;
    const w = reg.cols * TILE_SIZE;
    const h = reg.rows * TILE_SIZE;
    if (x > viewW || y > viewH || x + w < 0 || y + h < 0) continue;
    const img = getPainting(reg.id);
    if (img) ctx.drawImage(img, x, y, w, h);
  }

  // haze so the background stays behind the playable layer
  ctx.save();
  ctx.fillStyle = 'rgba(16, 34, 40, 0.28)';
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Terrain: dark silhouettes with a cold rim light on walkable edges
// ---------------------------------------------------------------------------
const chunkCache = new Map<string, { key: string; canvas: HTMLCanvasElement }>();
const CHUNK_TILES = 16;

function isRock(sim: GameSimulation, c: number, r: number): boolean {
  if (c < 0 || r < 0 || c >= sim.level.cols || r >= sim.level.rows) return true;
  const t = sim.tiles[r][c];
  return t === TileType.SOLID || t === TileType.ICE || t === TileType.STICKY;
}

function buildChunk(sim: GameSimulation, cc: number, cr: number): HTMLCanvasElement {
  const c0 = cc * CHUNK_TILES;
  const r0 = cr * CHUNK_TILES;
  const c1 = Math.min(sim.level.cols, c0 + CHUNK_TILES);
  const r1 = Math.min(sim.level.rows, r0 + CHUNK_TILES);
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, (c1 - c0) * TILE_SIZE);
  cv.height = Math.max(1, (r1 - r0) * TILE_SIZE);
  const g = cv.getContext('2d')!;
  const T = TILE_SIZE;

  for (let r = r0; r < r1; r++) {
    for (let c = c0; c < c1; c++) {
      if (!isRock(sim, c, r)) continue;
      const x = (c - c0) * T;
      const y = (r - r0) * T;
      const up = !isRock(sim, c, r - 1);
      const down = !isRock(sim, c, r + 1);
      const left = !isRock(sim, c - 1, r);
      const right = !isRock(sim, c + 1, r);

      g.fillStyle = A.rock;
      g.fillRect(x, y, T, T);

      // faint inner structure so big masses are not flat
      if (hash(c, r, 1) < 0.18) {
        g.fillStyle = A.rockInner;
        g.fillRect(x + 8 + hash(c, r, 2) * 30, y + 10 + hash(c, r, 3) * 30, 14 + hash(c, r, 4) * 18, 3);
      }
      if (hash(c, r, 5) < 0.08) {
        g.fillStyle = A.rockInner;
        g.beginPath();
        g.arc(x + 32, y + 32, 3, 0, Math.PI * 2);
        g.fill();
      }

      if (left) {
        g.fillStyle = A.side;
        g.fillRect(x, y, 2, T);
      }
      if (right) {
        g.fillStyle = A.side;
        g.fillRect(x + T - 2, y, 2, T);
      }
      if (down) {
        // ragged underside: hanging plates and drips
        g.fillStyle = A.rock;
        const n = 3;
        for (let k = 0; k < n; k++) {
          const hx = x + (k + 0.2 + hash(c, r, 10 + k) * 0.6) * (T / n);
          const hl = 4 + hash(c, r, 20 + k) * 12;
          g.fillRect(hx - 3, y + T, 6, hl);
        }
        g.fillStyle = A.side;
        g.fillRect(x, y + T - 2, T, 2);
      }
      if (up) {
        const t = sim.tiles[r][c];
        // soft cold light spilling over the edge, then a crisp rim
        const sg = g.createLinearGradient(0, y, 0, y + 18);
        sg.addColorStop(0, A.rimSoft);
        sg.addColorStop(1, 'rgba(119, 163, 157, 0)');
        g.fillStyle = sg;
        g.fillRect(x, y, T, 18);
        g.fillStyle = t === TileType.STICKY ? '#a8b86a' : t === TileType.ICE ? '#bfe3e0' : A.rim;
        g.fillRect(x, y, T, 3);
        // worn edge: tiny chips
        if (hash(c, r, 30) < 0.5) {
          g.fillStyle = A.rock;
          g.fillRect(x + hash(c, r, 31) * (T - 10), y, 6 + hash(c, r, 32) * 6, 2);
        }
      }
    }
  }
  return cv;
}

export function drawArtAChunks(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
): void {
  const CHUNK_PX = CHUNK_TILES * TILE_SIZE;
  const maxC = Math.max(0, Math.ceil(sim.level.cols / CHUNK_TILES) - 1);
  const maxR = Math.max(0, Math.ceil(sim.level.rows / CHUNK_TILES) - 1);
  const cc0 = Math.max(0, Math.floor(camX / CHUNK_PX));
  const cc1 = Math.min(maxC, Math.floor((camX + viewW) / CHUNK_PX));
  const cr0 = Math.max(0, Math.floor(camY / CHUNK_PX));
  const cr1 = Math.min(maxR, Math.floor((camY + viewH) / CHUNK_PX));
  const levelKey = `${sim.level.id}_${sim.level.updatedAt ?? 0}_${sim.autoTileDirty ? Math.random() : 0}`;
  for (let cr = cr0; cr <= cr1; cr++) {
    for (let cc = cc0; cc <= cc1; cc++) {
      const id = `${cc}_${cr}`;
      let entry = chunkCache.get(id);
      if (!entry || entry.key !== levelKey) {
        entry = { key: levelKey, canvas: buildChunk(sim, cc, cr) };
        chunkCache.set(id, entry);
      }
      ctx.drawImage(entry.canvas, cc * CHUNK_PX - camX, cr * CHUNK_PX - camY);
    }
  }
}

/** One-way catwalk: thin dark deck, cold rim, hanging cables. */
export function drawArtAOneWay(c: CanvasRenderingContext2D, x: number, y: number, rot: number): void {
  const T = TILE_SIZE;
  c.save();
  c.translate(x + T * 0.5, y + T * 0.5);
  c.rotate(rot * Math.PI * 0.5);
  c.translate(-T * 0.5, -T * 0.5);
  c.fillStyle = A.rock;
  c.fillRect(0, 0, T, 12);
  c.fillStyle = A.side;
  c.fillRect(0, 10, T, 2);
  c.fillStyle = A.rim;
  c.fillRect(0, 0, T, 2);
  // truss under the deck
  c.strokeStyle = A.rock;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(4, 12);
  c.lineTo(T * 0.5, 22);
  c.lineTo(T - 4, 12);
  c.stroke();
  const h = hash(Math.round(x), Math.round(y), 7);
  if (h < 0.35) {
    c.beginPath();
    c.moveTo(T * 0.3, 12);
    c.quadraticCurveTo(T * 0.36, 40, T * 0.42, 52);
    c.stroke();
  }
  c.restore();
}

// ---------------------------------------------------------------------------
// Lights and foreground
// ---------------------------------------------------------------------------
export function applyArtALights(r: GravityRenderer, sim: GameSimulation): void {
  const p = sim.player;
  if (r.lightCount > 0) {
    const nova = r.lightPool[0];
    nova.x = p.x;
    nova.y = p.y - 6 * p.visualFlip;
    nova.radius = 330;
    nova.color = A.amber;
    nova.intensity = 0.95;
  }
  for (let i = 1; i < r.lightCount; i++) {
    const lt = r.lightPool[i];
    if (lt.color === '#b5d4ff') {
      lt.color = '#8fbab2';
      lt.intensity = 0.32;
      lt.radius = 380;
    } else if (lt.color === '#57d2ff') {
      // the zone's cyan accent becomes warm: pickups and powered things glow like Nova
      lt.color = A.amber;
      lt.intensity *= 0.8;
    }
  }
}

export function drawArtAForeground(
  r: GravityRenderer,
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  time: number,
  lowHpRatio: number,
): void {
  // low drifting fog
  ctx.save();
  const fg = ctx.createLinearGradient(0, viewH * 0.55, 0, viewH);
  fg.addColorStop(0, 'rgba(111, 150, 144, 0)');
  fg.addColorStop(1, 'rgba(111, 150, 144, 0.16)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, viewH * 0.55, viewW, viewH * 0.45);
  ctx.restore();

  // dust motes catching light
  ctx.save();
  for (const d of r.fgParticles) {
    const px = (((d.x + time * d.vx * 0.4 - camX * 1.15) % (viewW + 100)) + (viewW + 100)) % (viewW + 100) - 50;
    const py = (((d.y + time * d.vy * 0.4 - camY * 1.05) % (viewH + 100)) + (viewH + 100)) % (viewH + 100) - 50;
    ctx.globalAlpha = d.alpha * 0.6;
    ctx.fillStyle = d.phase > Math.PI ? A.amberHot : '#cfe3de';
    ctx.beginPath();
    ctx.arc(px, py, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  r.ensureVignette(viewW, viewH);
  ctx.drawImage(r.vignetteCanvas, 0, 0, viewW, viewH);

  if (lowHpRatio > 0) {
    ctx.save();
    const g = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, viewW * 0.25, viewW * 0.5, viewH * 0.5, viewW * 0.65);
    g.addColorStop(0, 'rgba(220, 70, 50, 0)');
    g.addColorStop(1, `rgba(220, 70, 50, ${0.22 * lowHpRatio * (0.6 + 0.4 * Math.sin(time * 8))})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Nova: big round head, single amber lens, small body, cable scarf with physics
// ---------------------------------------------------------------------------
interface RopePt { x: number; y: number; px: number; py: number }
const NOVA_SCALE = 1.35;
const rope: RopePt[] = [];
let ropeTime = -1;
const ROPE_N = 8;
const ROPE_SEG = 6;

function updateRope(ax: number, ay: number, gDir: number, time: number): void {
  const jumped = rope.length === ROPE_N && Math.hypot(rope[0].x - ax, rope[0].y - ay) > 80;
  if (rope.length !== ROPE_N || ropeTime < 0 || Math.abs(time - ropeTime) > 0.5 || jumped) {
    rope.length = 0;
    for (let i = 0; i < ROPE_N; i++) rope.push({ x: ax, y: ay + i * ROPE_SEG * gDir, px: ax, py: ay + i * ROPE_SEG * gDir });
    ropeTime = time;
    return;
  }
  const dt = clamp(time - ropeTime, 0, 1 / 30);
  ropeTime = time;
  if (dt <= 0) return;
  const grav = 900 * gDir * dt * dt;
  for (let i = 1; i < ROPE_N; i++) {
    const p = rope[i];
    const vx = (p.x - p.px) * 0.9;
    const vy = (p.y - p.py) * 0.9;
    p.px = p.x;
    p.py = p.y;
    p.x += vx + Math.sin(time * 3 + i) * 0.04;
    p.y += vy + grav;
  }
  rope[0].x = ax;
  rope[0].y = ay;
  for (let k = 0; k < 4; k++) {
    for (let i = 1; i < ROPE_N; i++) {
      const a = rope[i - 1];
      const b = rope[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const diff = (d - ROPE_SEG) / d;
      if (i === 1) {
        b.x -= dx * diff;
        b.y -= dy * diff;
      } else {
        a.x += dx * diff * 0.5;
        a.y += dy * diff * 0.5;
        b.x -= dx * diff * 0.5;
        b.y -= dy * diff * 0.5;
      }
    }
  }
}

export function drawNovaA(
  r: GravityRenderer,
  c: CanvasRenderingContext2D,
  sim: GameSimulation,
  x: number,
  y: number,
  facing: number,
  vFlip: number,
  tilt: number,
  isGhost: boolean,
  ghostAlpha: number,
  tint?: string,
): void {
  const p = sim.player;
  const t = sim.worldTime;
  const running = !isGhost && p.state === 'run';
  const runPh = running ? p.runCycle : 0;
  const bob = isGhost ? 0 : p.state === 'idle' ? Math.sin(t * 3.2) * 1.2 : running ? Math.abs(Math.sin(runPh)) * -2 : 0;
  const hurt = !isGhost && p.hitFlash > 0;

  // cable scarf (world space, behind the body); only for the live player draw
  const S = NOVA_SCALE;
  if (!isGhost && x === p.x && y === p.y) {
    const neckX = x - facing * 5 * S;
    const neckY = y + (23 - (23 - 3) * S) * vFlip;
    updateRope(neckX, neckY, vFlip, t);
    c.save();
    c.strokeStyle = A.cable;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(rope[0].x, rope[0].y);
    for (let i = 1; i < rope.length; i++) c.lineTo(rope[i].x, rope[i].y);
    c.stroke();
    const end = rope[rope.length - 1];
    c.fillStyle = A.amber;
    c.beginPath();
    c.arc(end.x, end.y, 2.2, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  c.save();
  c.translate(x, y);
  c.scale(facing * (isGhost ? 1 : p.sx), vFlip * (isGhost ? 1 : p.sy));
  c.rotate(tilt + (running ? 0.08 : p.state === 'jump' ? -0.06 : 0));
  // scale around the feet so Nova reads clearly while staying planted on the hitbox floor
  c.translate(0, 23);
  c.scale(S, S);
  c.translate(0, -23);
  if (isGhost) c.globalAlpha = ghostAlpha;
  else if (p.invuln > 0 && Math.floor(t * 18) % 2 === 0) c.globalAlpha = 0.45;

  const hull = isGhost ? (tint ?? A.amber) : hurt ? '#ffffff' : A.hull;
  const hullLight = isGhost ? (tint ?? A.amber) : hurt ? '#ffffff' : A.hullLight;
  const dark = isGhost ? (tint ?? A.amber) : A.hullDark;

  // legs
  const legSwing = running ? Math.sin(runPh) * 6 : 0;
  const air = !isGhost && (p.state === 'jump' || p.state === 'fall');
  c.strokeStyle = dark;
  c.lineWidth = 3.2;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-4, 14 + bob);
  c.lineTo(-4 + legSwing, air ? 19 : 22);
  c.moveTo(4, 14 + bob);
  c.lineTo(4 - legSwing, air ? 17 : 22);
  c.stroke();
  c.fillStyle = dark;
  c.beginPath();
  c.ellipse(-4 + legSwing + 1.5, air ? 19.5 : 22.5, 4, 1.8, 0, 0, Math.PI * 2);
  c.ellipse(4 - legSwing + 1.5, air ? 17.5 : 22.5, 4, 1.8, 0, 0, Math.PI * 2);
  c.fill();

  // body
  c.fillStyle = hull;
  c.beginPath();
  c.roundRect(-9, 2 + bob, 18, 14, 6);
  c.fill();
  c.fillStyle = dark;
  c.beginPath();
  c.roundRect(-5, 6 + bob, 10, 6, 2.5);
  c.fill();
  if (!isGhost) {
    c.fillStyle = A.amber;
    c.beginPath();
    c.arc(0, 9 + bob, 1.8, 0, Math.PI * 2);
    c.fill();
  }

  // head
  const hy = -9 + bob * 1.15;
  c.fillStyle = hull;
  c.beginPath();
  c.arc(0, hy, 15, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = hullLight;
  c.beginPath();
  c.arc(0, hy, 15, Math.PI * 1.05, Math.PI * 1.95);
  c.closePath();
  c.fill();
  // rim light from Nova's own lens bouncing on the hull
  if (!isGhost) {
    c.strokeStyle = 'rgba(255, 179, 71, 0.35)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(0, hy, 14.3, -0.2, 1.1);
    c.stroke();
  }

  // lens (looks in the facing direction, a little toward the motion)
  const look = clamp(p.vy * 0.004 * vFlip, -2, 2);
  const lx = 6;
  const ly = hy + 1 + (isGhost ? 0 : look);
  c.fillStyle = '#15191d';
  c.beginPath();
  c.arc(lx, ly, 8.6, 0, Math.PI * 2);
  c.fill();
  if (!isGhost) {
    const blink = Math.sin(t * 0.9) > 0.993;
    const lensCol = hurt ? '#ff6b4a' : p.freezeTimer > 0 ? '#9fe7ff' : A.amber;
    c.fillStyle = lensCol;
    c.beginPath();
    if (blink) c.ellipse(lx, ly, 6, 1.2, 0, 0, Math.PI * 2);
    else c.arc(lx, ly, 6, 0, Math.PI * 2);
    c.fill();
    if (!blink) {
      c.fillStyle = A.amberHot;
      c.beginPath();
      c.arc(lx + 1, ly, 3, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fff6e6';
      c.beginPath();
      c.arc(lx - 1.6, ly - 2.4, 1.5, 0, Math.PI * 2);
      c.fill();
    }
  }

  // antenna (sways against motion)
  if (!isGhost) {
    const sway = clamp(-p.vx * 0.012 * facing, -6, 6) + Math.sin(t * 2.4) * 0.8;
    c.strokeStyle = dark;
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(-2, hy - 14);
    c.quadraticCurveTo(-2 + sway * 0.3, hy - 21, -2 + sway, hy - 26);
    c.stroke();
    c.fillStyle = A.amber;
    c.beginPath();
    c.arc(-2 + sway, hy - 27, 2.6, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/** Bloom sources for Nova in direction A: lens and antenna tip only. */
export function drawNovaAEmissive(c: CanvasRenderingContext2D, sim: GameSimulation): void {
  const p = sim.player;
  const hx = p.x + p.facing * 6 * NOVA_SCALE;
  const hy = p.y + (23 - (23 + 8) * NOVA_SCALE) * p.visualFlip;
  c.fillStyle = A.amber;
  c.beginPath();
  c.arc(hx, hy, 6, 0, Math.PI * 2);
  c.fill();
}
