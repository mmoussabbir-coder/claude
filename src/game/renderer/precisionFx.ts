// Drawing for the precision campaign: gravity crystals and charge cue, story props, the Heart of the
// Core, and zero-G / wind fields drawn above the lightmap.
// Methods of GravityRenderer, attached to its prototype in ../renderer.ts.

import { drawFolk, isFolk } from './folk';
import { drawResidents } from './residents';
import { drawStore, STORE_W } from './store';
import { INK, PAPER } from './encre/ink';
import type { GameSimulation } from '../simulation';
import { StoryProp, TILE_SIZE, TileType, ZONES, type Rotation, type ZoneTheme } from '../types';
import type { GravityRenderer } from '../renderer';
import { clamp } from './helpers';
import { t as tr } from '../i18n';
import { WIND_REACH, tileReach } from '../reach';

/* ------------------------------------------------------------ crystals */

/** Violet hexagonal crystal: one gravity charge. Inactive: dashed outline plus recharge arc. */
export function drawGravityCrystalVisual(
  this: GravityRenderer,
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  active: boolean,
  rechargeProg: number,
  time: number
): void {
  const bob = active ? Math.sin(time * 3.2 + cx * 0.03) * 4 : 0;
  c.save();
  c.translate(cx, cy + bob);
  const hex = (r: number) => {
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 6 + (i * Math.PI) / 3;
      if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
  };
  if (active) {
    const glow = c.createRadialGradient(0, 0, 2, 0, 0, 28);
    glow.addColorStop(0, 'rgba(192, 132, 252, 0.6)');
    glow.addColorStop(1, 'rgba(192, 132, 252, 0)');
    c.fillStyle = glow;
    c.beginPath();
    c.arc(0, 0, 28, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#a855f7';
    c.strokeStyle = '#f5e8ff';
    c.lineWidth = 2;
    hex(15);
    c.fill();
    c.stroke();
    // Double arrow (up and down): the flip this crystal pays for. Breathes slightly.
    c.scale(1, 1 + Math.sin(time * 5) * 0.06);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2.4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, -8);
    c.lineTo(0, 8);
    c.moveTo(-4.5, -3.5);
    c.lineTo(0, -8.5);
    c.lineTo(4.5, -3.5);
    c.moveTo(-4.5, 3.5);
    c.lineTo(0, 8.5);
    c.lineTo(4.5, 3.5);
    c.stroke();
  } else {
    c.strokeStyle = 'rgba(192, 132, 252, 0.35)';
    c.lineWidth = 1.6;
    c.setLineDash([4, 3]);
    hex(13);
    c.stroke();
    c.setLineDash([]);
    c.strokeStyle = '#c084fc';
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(0, 0, 18, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * clamp(rechargeProg, 0, 1));
    c.stroke();
  }
  c.restore();
}

/** Orb orbiting Nova while she holds a gravity charge; red ring when a flip was refused. */
export function drawGravChargeCue(this: GravityRenderer, c: CanvasRenderingContext2D, sim: GameSimulation, x: number, y: number, vFlip: number, player = sim.player): void {
  const p = player;
  const t = sim.worldTime;
  c.save();
  if (p.gravCharge > 0) {
    const a = t * 4.2;
    const ox = x + Math.cos(a) * 24;
    const oy = y + Math.sin(a) * 9 - 6 * vFlip;
    const g = c.createRadialGradient(ox, oy, 0, ox, oy, 12);
    g.addColorStop(0, 'rgba(216, 180, 254, 0.95)');
    g.addColorStop(0.45, 'rgba(168, 85, 247, 0.7)');
    g.addColorStop(1, 'rgba(168, 85, 247, 0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(ox, oy, 12, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#f5e8ff';
    c.beginPath();
    c.arc(ox, oy, 3, 0, Math.PI * 2);
    c.fill();
  }
  if (p.flipDeniedTimer > 0) {
    const k = p.flipDeniedTimer / 0.35;
    c.strokeStyle = `rgba(255, 90, 120, ${0.8 * k})`;
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(x, y, 30 + (1 - k) * 14, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}

/* --------------------------------------------------------- story props */

/**
 * Scenery at a story trigger. `x, y` is the floor point under the prop.
 * terminal: Helios' screen on a post (dims once read). nova_carcass: an earlier Nova unit lying on
 * its side, with a blinking pink status light until its log has been heard.
 */
export function drawStoryProp(
  this: GravityRenderer,
  c: CanvasRenderingContext2D,
  sim: GameSimulation,
  prop: StoryProp,
  x: number,
  y: number,
  read: boolean
): void {
  const t = sim.worldTime;
  c.save();
  if (prop === 'terminal') {
    c.fillStyle = '#121a33';
    c.fillRect(x - 5, y - 44, 10, 44);
    c.fillRect(x - 16, y - 6, 32, 6);
    c.save();
    c.translate(x, y - 50);
    c.rotate(-0.18);
    c.fillStyle = '#0b1124';
    c.strokeStyle = '#4b59a5';
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(-22, -16, 44, 28, 4);
    c.fill();
    c.stroke();
    const k = read ? 0.35 : 0.65 + 0.35 * Math.sin(t * 3);
    c.fillStyle = `rgba(138, 255, 200, ${0.25 * k})`;
    c.fillRect(-18, -12, 36, 20);
    c.fillStyle = `rgba(138, 255, 200, ${0.9 * k})`;
    for (let i = 0; i < 3; i++) c.fillRect(-14, -8 + i * 6, i === 2 ? 14 : 26, 2);
    c.strokeStyle = `rgba(87, 210, 255, ${k})`;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(12, -8);
    c.lineTo(16, -2);
    c.lineTo(12, 4);
    c.lineTo(8, -2);
    c.closePath();
    c.stroke();
    c.restore();
    if (!read) {
      const g = c.createRadialGradient(x, y - 50, 2, x, y - 50, 60);
      g.addColorStop(0, 'rgba(138,255,200,0.18)');
      g.addColorStop(1, 'rgba(138,255,200,0)');
      c.fillStyle = g;
      c.fillRect(x - 60, y - 110, 120, 120);
    }
  } else {
    c.translate(x, y - 12);
    c.rotate(-Math.PI / 2 + 0.12);
    c.scale(1.1, 1.1);
    this.drawRobot7Parts(c, sim, ZONES[sim.level.zone], 0, 0, 1, 1, 0, true, 0.95, '#7d88a6');
    c.restore();
    c.save();
    if (!read && Math.sin(t * 4) > 0) {
      c.fillStyle = '#ff5ca8';
      c.beginPath();
      c.arc(x + 10, y - 18, 2.6, 0, Math.PI * 2);
      c.fill();
      const g = c.createRadialGradient(x + 10, y - 18, 1, x + 10, y - 18, 22);
      g.addColorStop(0, 'rgba(255,92,168,0.4)');
      g.addColorStop(1, 'rgba(255,92,168,0)');
      c.fillStyle = g;
      c.fillRect(x - 12, y - 40, 44, 44);
    }
  }
  c.restore();
}

/** The red shoe and the stage door are the same in every look. Says whether it drew something. */
export function drawKeepsake(c: CanvasRenderingContext2D, prop: string, x: number, y: number, t: number): boolean {
  if (prop !== 'shoe' && prop !== 'door') return false;
  c.save();
  if (prop === 'door') drawStageDoor(c, x, y, t);
  else {
    // One red shoe, left where it fell, with the dust all round it.
    c.translate(x, y);
    c.scale(1.5, 1.5);
    const g = c.createRadialGradient(0, -8, 2, 0, -8, 46);
    g.addColorStop(0, 'rgba(255,226,160,0.32)');
    g.addColorStop(1, 'rgba(255,226,160,0)');
    c.fillStyle = g;
    c.fillRect(-46, -54, 92, 62);
    c.fillStyle = '#d9261c';
    c.strokeStyle = '#1b1216';
    c.lineWidth = 2;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-15, -17);
    c.quadraticCurveTo(-18, -5, -15, 0);
    c.lineTo(-10, 0);
    c.lineTo(-8, -6);
    c.quadraticCurveTo(2, -1, 6, 0);
    c.lineTo(19, 0);
    c.quadraticCurveTo(22, -7, 11, -9);
    c.quadraticCurveTo(2, -10, -3, -17);
    c.quadraticCurveTo(-9, -12, -15, -17);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = '#f4c95a';
    c.beginPath();
    c.moveTo(4, -10);
    c.lineTo(8, -14);
    c.lineTo(11, -9);
    c.stroke();
  }
  c.restore();
  return true;
}

/** The stage door, open on the street: the first real rain in forty years. */
function drawStageDoor(c: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  c.fillStyle = '#1b1216';
  c.fillRect(x - 86, y - 236, 172, 236);
  c.save();
  c.beginPath();
  c.rect(x - 74, y - 224, 148, 224);
  c.clip();
  const g = c.createLinearGradient(0, y - 224, 0, y);
  g.addColorStop(0, '#1b2a3e');
  g.addColorStop(1, '#86a2b4');
  c.fillStyle = g;
  c.fillRect(x - 74, y - 224, 148, 224);
  c.fillStyle = '#ffe9ac';
  c.beginPath();
  c.arc(x + 34, y - 168, 11, 0, 7);
  c.fill();
  c.fillRect(x + 32, y - 160, 4, 160);
  c.strokeStyle = 'rgba(230,242,250,0.7)';
  c.lineWidth = 2;
  c.beginPath();
  for (let i = 0; i < 26; i++) {
    const rx = x - 74 + ((i * 61) % 150);
    const ry = y - 240 + ((i * 97 + t * 620) % 260);
    c.moveTo(rx, ry);
    c.lineTo(rx - 3, ry + 18);
  }
  c.stroke();
  c.restore();
  c.fillStyle = '#2f5a45';
  c.strokeStyle = '#1b1216';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(x - 74, y - 224);
  c.lineTo(x - 108, y - 250);
  c.lineTo(x - 108, y + 22);
  c.lineTo(x - 74, y);
  c.closePath();
  c.fill();
  c.stroke();
}

/* ------------------------------------------------------------ the Heart */

/** The Heart of the Core: a double-beat sun (lub-dub every 1.4 s) inside three orbit rings. */
export function drawHeartCore(this: GravityRenderer, c: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  const ph = time % 1.4;
  const beat = Math.exp(-ph * 9) + (ph > 0.28 ? 0.6 * Math.exp(-Math.max(0, ph - 0.28) * 9) : 0);
  const r = 70 * (1 + beat * 0.08);
  c.save();
  c.globalCompositeOperation = 'lighter';
  const halo = c.createRadialGradient(x, y, r * 0.3, x, y, r * 4);
  halo.addColorStop(0, `rgba(255, 179, 107, ${0.35 + beat * 0.2})`);
  halo.addColorStop(0.4, 'rgba(255, 110, 70, 0.12)');
  halo.addColorStop(1, 'rgba(255, 80, 60, 0)');
  c.fillStyle = halo;
  c.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(x, y);
    c.rotate(time * (0.25 + i * 0.12) * (i % 2 ? -1 : 1) + i);
    c.strokeStyle = i === 1 ? 'rgba(192, 132, 252, 0.55)' : 'rgba(255, 179, 107, 0.5)';
    c.lineWidth = 4 - i;
    c.beginPath();
    c.ellipse(0, 0, r * (1.7 + i * 0.35), r * (0.45 + i * 0.12), 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }
  const core = c.createRadialGradient(x - r * 0.25, y - r * 0.25, 2, x, y, r);
  core.addColorStop(0, '#fff6e8');
  core.addColorStop(0.35, '#ffd29a');
  core.addColorStop(0.75, '#ff7a45');
  core.addColorStop(1, 'rgba(255, 90, 60, 0)');
  c.fillStyle = core;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  for (let i = 0; i < 10; i++) {
    const a = time * 0.8 + (i / 10) * Math.PI * 2;
    const d = r * (1.4 + 0.6 * Math.sin(time * 1.3 + i));
    c.fillStyle = 'rgba(255, 230, 200, 0.7)';
    c.beginPath();
    c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, 2.2, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/** Room holding the Heart and the Heart's cell inside it. */
const HEART_ROOM_ID = 'pw_e8_coeur';
const HEART_COL = 37.5;
const HEART_ROW = 7;

/** Story props and the Heart, drawn with the world entities (world coordinates). */
export function drawPrecisionScenery(this: GravityRenderer, c: CanvasRenderingContext2D, sim: GameSimulation, vx0: number, vx1: number, vy0: number, vy1: number): void {
  const heartRoom = sim.continuousRegions.find((r) => r.id === HEART_ROOM_ID);
  if (heartRoom) {
    const hx = (heartRoom.localCol0 + HEART_COL) * TILE_SIZE;
    const hy = (heartRoom.localRow0 + HEART_ROW) * TILE_SIZE;
    if (hx > vx0 - 400 && hx < vx1 + 400 && hy > vy0 - 400 && hy < vy1 + 400) this.drawHeartCore(c, hx, hy, sim.worldTime);
  }
  drawResidents(c, sim, this.look, vx0 - 200, vx1 + 200, vy0, vy1);
  for (const st of sim.storyTriggers) {
    if (!st.prop || (st.prop === 'store' ? st.x + STORE_W : st.x) < vx0 || st.x > vx1 || st.y < vy0 || st.y > vy1) continue;
    if (isFolk(st.prop)) {
      const x = st.x + 56;
      const inks = this.look === 'encre' ? { ink: INK, paper: PAPER } : undefined;
      drawFolk(c, st.prop, this.look, x, st.y + 32, sim.worldTime, { facing: sim.player.x < x ? -1 : 1, talk: sim.talking === st.prop, inks });
      if (st.id === sim.readableStoryId) this.drawReadPrompt(c, x, st.y + 32 - (st.prop === 'miette' ? 76 : 146), sim.worldTime);
      continue;
    }
    if (st.prop === 'store') {
      drawStore(c, sim, st.x, st.y + 32);
      continue;
    }
    if (!drawKeepsake(c, st.prop, st.x + 56, st.y + 32, sim.worldTime)) this.drawStoryProp(c, sim, st.prop, st.x + 56, st.y + 32, st.triggered);
    if (st.id === sim.readableStoryId) this.drawReadPrompt(c, st.x + 56, st.y + 32 - (st.prop === 'terminal' ? 104 : 62), sim.worldTime);
  }
}

/** "↑ READ" key cap above an optional story prop while Nova stands at it. */
export function drawReadPrompt(this: GravityRenderer, c: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  const label = tr('prompt.read');
  c.save();
  c.font = '700 13px "Rajdhani", "Segoe UI", sans-serif';
  const w = Math.ceil(c.measureText(label).width) + 40;
  const bob = Math.sin(time * 4) * 2;
  const left = x - w / 2;
  const top = y - 13 + bob;
  c.fillStyle = 'rgba(8, 12, 28, 0.86)';
  c.strokeStyle = 'rgba(138, 255, 200, 0.75)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.roundRect(left, top, w, 26, 7);
  c.fill();
  c.stroke();
  // Key cap with the Up arrow.
  c.fillStyle = 'rgba(138, 255, 200, 0.16)';
  c.beginPath();
  c.roundRect(left + 5, top + 4, 18, 18, 4);
  c.fill();
  c.fillStyle = '#8affc8';
  c.beginPath();
  c.moveTo(left + 14, top + 8);
  c.lineTo(left + 19, top + 15);
  c.lineTo(left + 9, top + 15);
  c.closePath();
  c.fill();
  c.fillRect(left + 12.5, top + 14, 3, 5);
  c.fillStyle = '#e9fff5';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(label, left + 29, top + 13.5);
  // Small tail toward the prop.
  c.fillStyle = 'rgba(8, 12, 28, 0.86)';
  c.beginPath();
  c.moveTo(x - 5, top + 26);
  c.lineTo(x + 5, top + 26);
  c.lineTo(x, top + 32);
  c.closePath();
  c.fill();
  c.restore();
}

/* -------------------------------------------- zero-G and wind (unlit) */

/**
 * What can hold you and what can kill you, drawn over the lightmap so a dark room never hides it: the outline
 * of the solid blocks, the spikes and the unstable stones. Precision worlds only.
 */
export function drawReadabilityPass(
  this: GravityRenderer,
  c: CanvasRenderingContext2D,
  sim: GameSimulation,
  theme: ZoneTheme,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number
): void {
  if (!sim.level.precision) return;
  const tiles = sim.tiles;
  const rows = tiles.length;
  const cols = tiles[0]?.length ?? 0;
  const c0 = Math.max(0, Math.floor(camX / TILE_SIZE));
  const c1 = Math.min(cols - 1, Math.floor((camX + viewW) / TILE_SIZE));
  const r0 = Math.max(0, Math.floor(camY / TILE_SIZE));
  const r1 = Math.min(rows - 1, Math.floor((camY + viewH) / TILE_SIZE));
  const isBlock = (v: number | undefined) => v === undefined || v === TileType.SOLID || v === TileType.ICE || v === TileType.STICKY;
  c.save();
  for (let r = r0; r <= r1; r++) {
    for (let col = c0; col <= c1; col++) {
      const tile = tiles[r][col];
      const x = col * TILE_SIZE;
      const y = r * TILE_SIZE;
      if (tile === TileType.SPIKE) {
        c.globalAlpha = 0.6;
        this.drawSpikeTile(c, x, y, ((sim.rotations[r]?.[col] ?? 0) & 3) as Rotation, theme, sim.worldTime);
      } else if (tile === TileType.FALL) {
        // Only while it stands still: a shaking or falling stone moves, and is drawn with its own light.
        const stone = sim.crumbles.find((b) => b.col === col && b.row === r);
        const idle = (!stone || stone.state === 'solid') && !sim.crumbleRespawnMap.has(r * cols + col);
        if (!idle) continue;
        c.globalAlpha = 0.8;
        this.drawFallTile(c, x, y, 1, false, false, sim.worldTime, col);
      } else if (tile === TileType.SOLID || tile === TileType.ICE || tile === TileType.STICKY) {
        c.fillStyle = tile === TileType.ICE ? '#9df5ff' : tile === TileType.STICKY ? '#a8ff60' : theme.wallLip;
        // The ground you stand on (or the ceiling, once gravity is flipped) is brighter than the sides.
        c.globalAlpha = 0.62;
        if (!isBlock(tiles[r - 1]?.[col])) c.fillRect(x, y, TILE_SIZE, 3);
        if (!isBlock(tiles[r + 1]?.[col])) c.fillRect(x, y + TILE_SIZE - 3, TILE_SIZE, 3);
        c.globalAlpha = 0.34;
        if (!isBlock(tiles[r][col - 1])) c.fillRect(x, y, 2, TILE_SIZE);
        if (!isBlock(tiles[r][col + 1])) c.fillRect(x + TILE_SIZE - 2, y, 2, TILE_SIZE);
      }
    }
  }
  c.restore();
}

/** Zero-G fields and wind streams drawn above the lightmap so they stay readable in dark rooms. */
export function drawZeroGFieldsUnlit(
  this: GravityRenderer,
  c: CanvasRenderingContext2D,
  sim: GameSimulation,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number
): void {
  const tiles = sim.tiles;
  const rows = tiles.length;
  const cols = tiles[0]?.length ?? 0;
  const c0 = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
  const c1 = Math.min(cols - 1, Math.ceil((camX + viewW) / TILE_SIZE) + 1);
  const r0 = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
  const r1 = Math.min(rows - 1, Math.ceil((camY + viewH) / TILE_SIZE) + 1);
  const t = sim.worldTime;
  const isEdge = (v: number | undefined) => v !== TileType.ANTIGRAV && v !== TileType.SOLID;
  // Turbines just off screen still blow into it: look as far out as the longest reach.
  const m = WIND_REACH.max;
  for (let r = Math.max(0, r0 - m); r <= Math.min(rows - 1, r1 + m); r++) {
    for (let col = Math.max(0, c0 - m); col <= Math.min(cols - 1, c1 + m); col++) {
      const tile = tiles[r][col];
      if (tile === TileType.WIND) {
        this.drawWindStream(c, sim, col, r, t);
        continue;
      }
      if (tile !== TileType.ANTIGRAV || r < r0 || r > r1 || col < c0 || col > c1) continue;
      const x = col * TILE_SIZE;
      const y = r * TILE_SIZE;
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + (col + r) * 0.35);
      c.fillStyle = `rgba(138, 255, 200, ${(0.07 + pulse * 0.04).toFixed(3)})`;
      c.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      // One rising bubble per cell, with a stable per-cell seed.
      const seed = (col * 73 + r * 151) % 97;
      const by = y + TILE_SIZE - ((t * (12 + (seed % 7)) + seed * 3) % TILE_SIZE);
      const bx = x + 10 + ((seed * 7) % 44) + Math.sin(t * 1.7 + seed) * 4;
      c.strokeStyle = 'rgba(210, 255, 235, 0.55)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(bx, by, 2 + (seed % 3), 0, Math.PI * 2);
      c.stroke();
      // Glowing outline on the field's outer edges only.
      c.save();
      c.shadowColor = '#8affc8';
      c.shadowBlur = 12;
      c.fillStyle = `rgba(150, 255, 210, ${(0.65 + pulse * 0.3).toFixed(3)})`;
      if (isEdge(tiles[r - 1]?.[col])) c.fillRect(x, y, TILE_SIZE, 3);
      if (isEdge(tiles[r + 1]?.[col])) c.fillRect(x, y + TILE_SIZE - 3, TILE_SIZE, 3);
      if (isEdge(tiles[r]?.[col - 1])) c.fillRect(x, y, 3, TILE_SIZE);
      if (isEdge(tiles[r]?.[col + 1])) c.fillRect(x + TILE_SIZE - 3, y, 3, TILE_SIZE);
      c.restore();
    }
  }
}

/** Air stream in front of a wind turbine: its reach, stopped by the first block that stops the wind in play. */
export function drawWindStream(this: GravityRenderer, c: CanvasRenderingContext2D, sim: GameSimulation, col: number, row: number, time: number): void {
  const [dx, dy] = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const)[(sim.rotations[row]?.[col] ?? 0) & 3];
  const len = windStreamCells(sim, col, row);
  if (!len) return;
  const T = TILE_SIZE;
  const x = dx === 0 ? col * T : dx > 0 ? (col + 1) * T : (col - len) * T;
  const y = dy === 0 ? row * T : dy > 0 ? (row + 1) * T : (row - len) * T;
  const w = dx === 0 ? T : len * T;
  const h = dy === 0 ? T : len * T;
  const g = c.createLinearGradient(
    dx === 0 ? 0 : dx > 0 ? x : x + w,
    dy === 0 ? 0 : dy > 0 ? y : y + h,
    dx === 0 ? 0 : dx > 0 ? x + w : x,
    dy === 0 ? 0 : dy > 0 ? y + h : y
  );
  g.addColorStop(0, 'rgba(186, 230, 253, 0.16)');
  g.addColorStop(1, 'rgba(186, 230, 253, 0)');
  c.fillStyle = g;
  c.fillRect(x + (dx === 0 ? 8 : 0), y + (dy === 0 ? 8 : 0), w - (dx === 0 ? 16 : 0), h - (dy === 0 ? 16 : 0));
  const reach = len * T;
  c.strokeStyle = 'rgba(214, 240, 255, 0.6)';
  c.lineWidth = 1.6;
  c.lineCap = 'round';
  const streaks = Math.max(5, Math.round(len * 1.25));
  for (let i = 0; i < streaks; i++) {
    const lane = 12 + ((i * 37) % 40);
    const d = (time * 260 + i * 53) % reach;
    c.globalAlpha = 0.25 + 0.6 * (1 - d / reach);
    let sx: number;
    let sy: number;
    if (dx === 0) {
      sx = col * T + lane;
      sy = dy < 0 ? row * T - d : (row + 1) * T + d;
    } else {
      sy = row * T + lane;
      sx = dx > 0 ? (col + 1) * T + d : col * T - d;
    }
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(sx - dx * 16, sy - dy * 16);
    c.stroke();
  }
  c.globalAlpha = 1;
}

/**
 * Cells of air a turbine's stream covers in play: its reach, stopped by the first block that stops
 * the wind in the physics (switch blocks, gates, doors, piston ice, another turbine…), so nothing is
 * drawn behind a blocker.
 */
export function windStreamCells(sim: GameSimulation, col: number, row: number): number {
  const [dx, dy] = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const)[(sim.rotations[row]?.[col] ?? 0) & 3];
  const reach = tileReach(TileType.WIND, sim.rotations[row]?.[col]);
  let len = 0;
  for (let i = 1; i <= reach; i++) {
    const c2 = col + dx * i;
    const r2 = row + dy * i;
    if (sim.tiles[r2]?.[c2] === undefined || sim.isTileSolid(c2, r2, false)) break;
    len = i;
  }
  return len;
}
