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
interface RopeState { pts: RopePt[]; time: number }
const NOVA_SCALE = 1.35;
const ROPE_N = 8;
const ROPE_SEG = 4.6;
/** one scarf rope per simulation (the game has one; test pages may have several) */
const ropes = new WeakMap<object, RopeState>();
let rope: RopePt[] = [];

function updateRope(owner: object, ax: number, ay: number, gDir: number, facing: number, time: number): void {
  let st = ropes.get(owner);
  if (!st) {
    st = { pts: [], time: -1 };
    ropes.set(owner, st);
  }
  rope = st.pts;
  const jumped = rope.length === ROPE_N && Math.hypot(rope[0].x - ax, rope[0].y - ay) > 80;
  if (rope.length !== ROPE_N || st.time < 0 || Math.abs(time - st.time) > 0.5 || jumped) {
    rope.length = 0;
    for (let i = 0; i < ROPE_N; i++) {
      const px = ax - facing * i * ROPE_SEG * 0.5;
      const py = ay + i * ROPE_SEG * 0.85 * gDir;
      rope.push({ x: px, y: py, px, py });
    }
    st.time = time;
    return;
  }
  const dt = clamp(time - st.time, 0, 1 / 30);
  st.time = time;
  if (dt <= 0) return;
  const dt2 = dt * dt;
  for (let i = 1; i < ROPE_N; i++) {
    const p = rope[i];
    const vx = (p.x - p.px) * 0.9;
    const vy = (p.y - p.py) * 0.9;
    p.px = p.x;
    p.py = p.y;
    // gravity + a light draft that keeps the scarf floating behind Nova
    const flutter = Math.sin(time * 4.2 - i * 0.9) * 380 * (i / ROPE_N);
    p.x += vx + (-facing * 470) * dt2;
    p.y += vy + (430 * gDir + flutter) * dt2;
  }
  rope[0].x = ax;
  rope[0].y = ay;
  // pull gently toward a flowing rest shape (back, down, tip curling up), like the
  // scarf on the model sheet; the Verlet motion above still adds lag and swing
  const pull = clamp(dt * 7, 0, 0.35);
  for (let i = 1; i < ROPE_N; i++) {
    const u = i / (ROPE_N - 1);
    const s = i * ROPE_SEG;
    const tx = ax - facing * s * 0.92;
    const ty = ay + gDir * (s * 0.42 - u * u * 9 + Math.sin(time * 3.4 - i * 0.85) * 2.2 * u);
    rope[i].x += (tx - rope[i].x) * pull;
    rope[i].y += (ty - rope[i].y) * pull;
  }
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

// ---------------------------------------------------------------------------
// Nova puppet: painted parts cut from the user's original Nova sheet
// (public/art/nova, made by explorations tooling). Coordinates below are in
// the source cut-out's pixels; the feet stand on SRC.ground.
// ---------------------------------------------------------------------------
const SRC = {
  head: { x: 104, y: 74, w: 160, h: 132 },
  body: { x: 128, y: 196, w: 104, h: 76 },
  boot: { x: 182, y: 280, w: 40, h: 32 },
  arm: { x: 140, y: 210, w: 40, h: 70 },
  shoulder: [169, 225],
  neck: [178, 203],
  antennaBase: [171, 82],
  lens: [236, 152],
  scarfRoot: [166, 214],
  hipBack: [170, 264],
  hipFront: [188, 264],
  ankle: [196, 292],
  originX: 190,
  ground: 308,
} as const;
/** world px per source px: Nova is ~62 px tall in the world */
const PUPPET_K = 0.27;
const LEG_LEN = 30;

const puppetImgs: Record<'head' | 'body' | 'boot' | 'arm', HTMLImageElement | null> = { head: null, body: null, boot: null, arm: null };
let puppetRequested = false;
function puppetReady(): boolean {
  if (!puppetRequested && typeof Image !== 'undefined') {
    puppetRequested = true;
    for (const k of ['head', 'body', 'boot', 'arm'] as const) {
      const img = new Image();
      img.onload = () => {
        puppetImgs[k] = img;
      };
      img.src = `/art/nova/${k}.png`;
    }
  }
  return !!(puppetImgs.head && puppetImgs.body && puppetImgs.boot && puppetImgs.arm);
}

/** last antenna bulb / lens position in world space, for the bloom pass */
const novaGlow = { bulbX: 0, bulbY: 0, lensX: 0, lensY: 0, valid: false };

function drawLeg(
  c: CanvasRenderingContext2D,
  boot: HTMLImageElement,
  hx: number,
  hy: number,
  thigh: number,
  bend: number,
  back: boolean,
): void {
  const half = LEG_LEN / 2;
  const kx = hx + Math.sin(thigh) * half;
  const ky = hy + Math.cos(thigh) * half;
  const ax = kx + Math.sin(thigh - bend) * half;
  const ay = ky + Math.cos(thigh - bend) * half;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const path = () => {
    c.beginPath();
    c.moveTo(hx, hy);
    c.lineTo(kx, ky);
    c.lineTo(ax, ay);
  };
  // ink outline like the painting, then the graphite fill, then a soft rim light
  c.strokeStyle = '#141211';
  c.lineWidth = 11.5;
  path();
  c.stroke();
  c.strokeStyle = back ? '#24211f' : '#3a3632';
  c.lineWidth = 8;
  path();
  c.stroke();
  c.strokeStyle = back ? '#34302d' : '#6a635b';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(hx + 2.5, hy + 1);
  c.lineTo(kx + 2.5, ky);
  c.lineTo(ax + 2, ay - 1);
  c.stroke();
  // knee plate (light grey on the near leg, like the model sheet)
  c.fillStyle = '#141211';
  c.beginPath();
  c.arc(kx + 1, ky, 4.6, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = back ? '#4a4540' : '#a2988a';
  c.beginPath();
  c.arc(kx + 1, ky, 3.3, 0, Math.PI * 2);
  c.fill();
  // boot, rotated a little with the shin
  c.save();
  c.translate(ax, ay);
  c.rotate(-(thigh - bend) * 0.5);
  if (back) c.filter = 'brightness(0.6)';
  c.drawImage(boot, SRC.boot.x - SRC.ankle[0], SRC.boot.y - SRC.ankle[1], SRC.boot.w, SRC.boot.h);
  c.restore();
}

/** Cloth ribbon along the scarf rope: tapered, turning (width breathes), frayed tip. */
function drawScarfRibbon(c: CanvasRenderingContext2D, t: number): void {
  const n = rope.length;
  if (n < 3) return;
  const left: { x: number; y: number }[] = [];
  const right: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const a = rope[Math.max(0, i - 1)];
    const b = rope[Math.min(n - 1, i + 1)];
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    const u = i / (n - 1);
    // the cloth turns while it flows: its visible width breathes along the length
    const turn = 0.55 + 0.45 * Math.abs(Math.cos(t * 3.1 - u * 3.2));
    const w = (2.9 - u * 1.1) * turn;
    left.push({ x: rope[i].x - dy * w, y: rope[i].y + dx * w });
    right.push({ x: rope[i].x + dy * w, y: rope[i].y - dx * w });
  }
  const e = rope[n - 1];
  const p = rope[n - 2];
  const ang = Math.atan2(e.y - p.y, e.x - p.x);

  c.save();
  // body of the ribbon (dark underside first, then the lit face slightly offset)
  for (let pass = 0; pass < 2; pass++) {
    c.fillStyle = pass === 0 ? '#8a2a12' : '#cf4d24';
    const off = pass === 0 ? 0 : -0.7;
    const shrink = pass === 0 ? 1 : 0.62;
    const side = (pts: { x: number; y: number }[]) =>
      pts.map((q, i) => {
        const mx = (left[i].x + right[i].x) / 2;
        const my = (left[i].y + right[i].y) / 2;
        return { x: mx + (q.x - mx) * shrink, y: my + (q.y - my) * shrink + off };
      });
    const L = side(left);
    const R = side(right).reverse();
    // smooth edges: quadratic curves through segment midpoints (no polyline corners)
    const smooth = (pts: { x: number; y: number }[], first: boolean) => {
      if (first) c.moveTo(pts[0].x, pts[0].y);
      else c.lineTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        c.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
      }
      c.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    };
    c.beginPath();
    smooth(L, true);
    // frayed end: three flame-like tongues
    for (const [sp, len] of [[-0.55, 4.5], [0.05, 6.5], [0.6, 4]] as const) {
      c.lineTo(e.x + Math.cos(ang + sp) * len * shrink, e.y + Math.sin(ang + sp) * len * shrink + off);
      c.lineTo(e.x + Math.cos(ang + sp + 0.3) * 1.5, e.y + Math.sin(ang + sp + 0.3) * 1.5 + off);
    }
    smooth(R, false);
    c.closePath();
    c.fill();
  }
  // a thin highlight running along the fold
  c.strokeStyle = 'rgba(255, 150, 100, 0.55)';
  c.lineWidth = 0.7;
  c.beginPath();
  for (let i = 0; i < n - 1; i++) {
    const x = (left[i].x * 0.7 + right[i].x * 0.3);
    const y = (left[i].y * 0.7 + right[i].y * 0.3) - 0.5;
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.stroke();
  c.restore();
}

function drawNovaPuppet(
  c: CanvasRenderingContext2D,
  sim: GameSimulation,
  x: number,
  y: number,
  facing: number,
  vFlip: number,
  tilt: number,
  isGhost: boolean,
  ghostAlpha: number,
): void {
  const p = sim.player;
  const t = sim.worldTime;
  const head = puppetImgs.head!;
  const body = puppetImgs.body!;
  const boot = puppetImgs.boot!;
  const arm = puppetImgs.arm!;
  const K = PUPPET_K;
  const live = !isGhost && x === p.x && y === p.y;
  const state = isGhost ? 'idle' : p.state;
  const running = state === 'run';
  const ph = running ? p.runCycle : 0;
  const air = state === 'jump' || state === 'fall';
  const floating = state === 'zerog';

  // ---- pose (source px / radians) ----
  let bob = 0;
  let lean = 0;
  let headTilt = 0;
  let headLag = 0;
  let thighF = 0, bendF = 0.15, thighB = 0, bendB = 0.15;
  // arms: 0 = hanging, positive swings back, negative forward / up
  let armF = 0.05, armB = -0.05;
  const speedK = clamp(Math.abs(p.vx) / 320, 0, 1.2);
  if (running) {
    // contact when the legs are spread (|sin| = 1, body lowest), passing at sin = 0 (highest)
    const s = Math.sin(ph);
    const cph = Math.cos(ph);
    const stride = 0.55 + 0.4 * speedK;
    thighF = s * stride;
    thighB = -s * stride;
    // the leg swinging forward folds its knee, the planted leg stays straighter
    bendF = 0.2 + Math.max(0, cph) * 1.1;
    bendB = 0.2 + Math.max(0, -cph) * 1.1;
    bob = -(1 - Math.abs(s)) * (4 + 3 * speedK);
    lean = 0.06 + 0.11 * speedK;
    armF = -s * (0.6 + 0.5 * speedK);
    armB = s * (0.6 + 0.5 * speedK);
    headLag = (1 - Math.abs(s)) * 2.4 - 1;
    headTilt = 0.03 + Math.sin(ph * 2 + 0.6) * 0.025;
  } else if (state === 'jump') {
    // tuck, both arms thrown up like the model sheet
    thighF = 0.75; bendF = 1.35; thighB = -0.1; bendB = 1.0;
    armF = -2.3 + Math.sin(t * 9) * 0.08;
    armB = -1.9 + Math.sin(t * 9 + 1) * 0.08;
    headTilt = -0.08;
    lean = -0.04;
  } else if (state === 'fall') {
    // legs reach for the ground, arms out for balance
    thighF = 0.25; bendF = 0.3; thighB = -0.25; bendB = 0.45;
    armF = -1.35 + Math.sin(t * 13) * 0.18;
    armB = -1.1 + Math.sin(t * 13 + 2) * 0.18;
    headTilt = 0.1;
    headLag = -3;
  } else if (floating) {
    const w = Math.sin(t * 1.6);
    thighF = 0.3 + w * 0.2; bendF = 0.7; thighB = -0.2 - w * 0.2; bendB = 0.8;
    armF = -0.9 + Math.sin(t * 1.4) * 0.3;
    armB = -0.6 + Math.sin(t * 1.4 + 1.2) * 0.3;
    bob = Math.sin(t * 2) * 4;
    headTilt = Math.sin(t * 1.3) * 0.06;
  } else {
    // idle: breathing + small curious head motion, arms sway with the breath
    bob = Math.sin(t * 2.4) * 1.6;
    headLag = Math.sin(t * 2.4 - 0.6) * 1.2;
    headTilt = Math.sin(t * 0.7) * 0.05 + (Math.sin(t * 0.23) > 0.85 ? 0.12 : 0);
    armF = 0.06 + Math.sin(t * 2.4 + 0.5) * 0.05;
    armB = -0.04 + Math.sin(t * 2.4 + 1.1) * 0.05;
  }
  if (!isGhost && state === 'dash') {
    lean = 0.28; thighF = -0.5; bendF = 0.6; thighB = -0.9; bendB = 0.4;
    armF = 1.1; armB = 1.3;
  }
  if (air) {
    // look where we are going
    headTilt += clamp(p.vy * vFlip * 0.00025, -0.12, 0.12);
  }

  const ox = SRC.originX;
  const oy = SRC.ground;
  const worldX = (sx: number) => x + facing * (sx - ox) * K;
  const worldY = (sy: number) => y + 23 * vFlip + vFlip * (sy - oy) * K;

  // ---- scarf tail: physics rope in world space, painted ribbon ----
  if (live) {
    const rx = worldX(SRC.scarfRoot[0]);
    const ry = worldY(SRC.scarfRoot[1] + bob);
    updateRope(sim, rx, ry, vFlip, facing, t);
    drawScarfRibbon(c, t);
  }

  c.save();
  c.translate(x, y + 23 * vFlip);
  c.scale(facing * K * (isGhost ? 1 : p.sx), vFlip * K * (isGhost ? 1 : p.sy));
  c.rotate(tilt);
  c.translate(-ox, -oy);
  if (isGhost) c.globalAlpha = ghostAlpha * 0.7;
  else if (p.invuln > 0 && Math.floor(t * 18) % 2 === 0) c.globalAlpha = 0.45;

  // body group leans around the hips
  const hipCx = (SRC.hipBack[0] + SRC.hipFront[0]) / 2;
  const hipCy = SRC.hipBack[1];

  const bodyFrame = () => {
    c.translate(hipCx, hipCy);
    c.rotate(lean);
    c.translate(-hipCx, -hipCy + bob);
  };
  const drawArm = (angle: number, back: boolean) => {
    const sx = SRC.shoulder[0] + (back ? 7 : 0);
    const sy = SRC.shoulder[1] - (back ? 2 : 0);
    c.save();
    c.translate(sx, sy);
    c.rotate(angle);
    c.translate(-SRC.shoulder[0], -SRC.shoulder[1]);
    if (back) c.filter = 'brightness(0.55)';
    c.drawImage(arm, SRC.arm.x, SRC.arm.y, SRC.arm.w, SRC.arm.h);
    c.restore();
  };

  drawLeg(c, boot, SRC.hipBack[0], SRC.hipBack[1] + bob * 0.9, thighB, bendB, true);

  c.save();
  bodyFrame();
  drawArm(armB, true);
  // dark core behind the chest plate (the art had the arm painted over it)
  c.fillStyle = '#262321';
  c.beginPath();
  c.ellipse(167, 243, 11, 19, 0, 0, Math.PI * 2);
  c.fill();
  c.drawImage(body, SRC.body.x, SRC.body.y, SRC.body.w, SRC.body.h);
  c.restore();

  drawLeg(c, boot, SRC.hipFront[0], SRC.hipFront[1] + bob * 0.9, thighF, bendF, false);

  c.save();
  bodyFrame();
  drawArm(armF, false);
  c.restore();

  // head on the neck, slightly delayed bob
  c.save();
  const nx = SRC.neck[0] + Math.sin(lean) * 50;
  const ny = SRC.neck[1] + bob + headLag;
  c.translate(nx, ny);
  c.rotate(headTilt + lean * 0.5);
  c.translate(-SRC.neck[0], -SRC.neck[1]);
  c.drawImage(head, SRC.head.x, SRC.head.y, SRC.head.w, SRC.head.h);

  if (!isGhost) {
    // blink: a metal lid sweeps over the lens
    const blinkPhase = (t % 4.3) / 4.3;
    if (blinkPhase > 0.965) {
      const k = Math.sin(((blinkPhase - 0.965) / 0.035) * Math.PI);
      c.fillStyle = '#8f877b';
      c.beginPath();
      c.ellipse(SRC.lens[0], SRC.lens[1] - 30 + 30 * k, 15, 31 * k, 0, 0, Math.PI * 2);
      c.fill();
    }
    // antenna: dark stalk that sways against motion, glowing bulb
    const sway = clamp(-p.vx * 0.05 * facing, -22, 22) + Math.sin(t * 2.2) * 3 + (air ? -p.vy * vFlip * 0.01 : 0);
    const bx = 120 + sway;
    const by = 24 + Math.abs(sway) * 0.25;
    c.strokeStyle = '#26221f';
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(SRC.antennaBase[0], SRC.antennaBase[1]);
    c.quadraticCurveTo(162 + sway * 0.3, 42, bx + 6, by + 6);
    c.stroke();
    c.fillStyle = '#7a4b12';
    c.beginPath();
    c.arc(bx, by, 11, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffc24f';
    c.beginPath();
    c.arc(bx, by, 9, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fff3c9';
    c.beginPath();
    c.arc(bx - 2, by - 2, 4, 0, Math.PI * 2);
    c.fill();
    if (live) {
      // head-local source px -> world (squash and body tilt ignored: only feeds the glow)
      const a = headTilt + lean * 0.5;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const toWorld = (sx: number, sy: number) => {
        const dx = sx - SRC.neck[0];
        const dy = sy - SRC.neck[1];
        return { x: worldX(nx + ca * dx - sa * dy), y: worldY(ny + sa * dx + ca * dy) };
      };
      const bw = toWorld(bx, by);
      const lw = toWorld(SRC.lens[0], SRC.lens[1]);
      novaGlow.bulbX = bw.x;
      novaGlow.bulbY = bw.y;
      novaGlow.lensX = lw.x;
      novaGlow.lensY = lw.y;
      novaGlow.valid = true;
    }
  }
  c.restore();

  if (!isGhost && p.hitFlash > 0) {
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = Math.min(1, p.hitFlash * 4) * 0.5;
    c.drawImage(head, SRC.head.x, SRC.head.y, SRC.head.w, SRC.head.h);
    c.drawImage(body, SRC.body.x, SRC.body.y, SRC.body.w, SRC.body.h);
  }
  c.restore();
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
  if (puppetReady()) {
    drawNovaPuppet(c, sim, x, y, facing, vFlip, tilt, isGhost, ghostAlpha);
    return;
  }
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
    updateRope(sim, neckX, neckY, vFlip, facing, t);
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
  if (novaGlow.valid && puppetReady()) {
    c.fillStyle = A.amber;
    c.beginPath();
    c.arc(novaGlow.lensX, novaGlow.lensY, 5, 0, Math.PI * 2);
    c.moveTo(novaGlow.bulbX + 2.6, novaGlow.bulbY);
    c.arc(novaGlow.bulbX, novaGlow.bulbY, 2.6, 0, Math.PI * 2);
    c.fill();
    return;
  }
  const hx = p.x + p.facing * 6 * NOVA_SCALE;
  const hy = p.y + (23 - (23 + 8) * NOVA_SCALE) * p.visualFlip;
  c.fillStyle = A.amber;
  c.beginPath();
  c.arc(hx, hy, 6, 0, Math.PI * 2);
  c.fill();
}
