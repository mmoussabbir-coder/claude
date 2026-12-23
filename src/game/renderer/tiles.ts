// Animated and special tile drawing (bounce pads, portals, switches, gates, liquids, conveyors...).
// Methods of GravityRenderer, attached to its prototype in ../renderer.ts.

import { LevelData, Rotation, TILE_SIZE, TileType, ZoneTheme } from '../types';
import { conveyorSpeed } from '../conveyors';
import { DREAM_BOTTOM, DREAM_LEFT, DREAM_RIGHT, DREAM_TOP, dreamEdgeMask, type DreamWell } from './dreamEdges';
import type { GravityRenderer } from '../renderer';
import { clamp, coordHash } from './helpers';
import { ORBIT_RADIUS, type OrbitState } from '../simulation/orbit';
import { artA, drawArtAOneWay } from './artA';
import { PORTAL_CHANNELS, readPortal } from '../portals';
import { tracePortalSymbol } from './portalSymbols';
import { tileReach } from '../reach';
import { freezeThawBlink, freezeThawWarning } from './freezeField';

/* =========================================================================
   HIGH-CRAFT PROCEDURAL TILE RENDERERS (Shared by Playtest & Level Editor)
   ========================================================================= */

/** Minimalist Stylish Grav-Repulsor Bounce Pad (neon blue energy bar + animated shock-ring recoil) */
export function drawBouncePadTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rot: Rotation,
  time: number,
  animTimer: number
): void {
  const tNorm = animTimer > 0 ? clamp(animTimer / 0.36, 0, 1) : 0;
  // Snappy squash then high launch rebound when triggered
  const recoilLift = tNorm > 0.72 ? -3 * Math.sin(((1 - tNorm) / 0.28) * Math.PI) : Math.sin(tNorm * Math.PI) * 10;
  const idleFloat = Math.sin(time * 4.8) * 1.1;
  const barY = 50 - recoilLift + idleFloat;

  c.save();
  c.translate(x + TILE_SIZE * 0.5, y + TILE_SIZE * 0.5);
  c.rotate(rot * Math.PI * 0.5);
  c.translate(-TILE_SIZE * 0.5, -TILE_SIZE * 0.5);

  // 1. Slim Low-Profile Base Housing sitting flush on the floor (44x6px)
  c.fillStyle = '#0d1930';
  c.strokeStyle = '#2d74b8';
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(10, TILE_SIZE);
  c.lineTo(14, TILE_SIZE - 6.5);
  c.lineTo(TILE_SIZE - 14, TILE_SIZE - 6.5);
  c.lineTo(TILE_SIZE - 10, TILE_SIZE);
  c.closePath();
  c.fill();
  c.stroke();

  // Twin sleek corner micro-LEDs
  c.fillStyle = tNorm > 0 ? '#ffffff' : '#00d9ff';
  c.fillRect(16, TILE_SIZE - 4, 5, 2);
  c.fillRect(TILE_SIZE - 21, TILE_SIZE - 4, 5, 2);

  // 2. Soft Magnetic Levitation Energy Glow Cushion between base & floating bar
  const gapTop = barY + 4.5;
  const gapBot = TILE_SIZE - 6.5;
  if (gapBot > gapTop) {
    const cushionG = c.createLinearGradient(0, gapTop, 0, gapBot);
    cushionG.addColorStop(0, tNorm > 0 ? 'rgba(180, 246, 255, 0.92)' : 'rgba(0, 212, 255, 0.52)');
    cushionG.addColorStop(1, 'rgba(30, 144, 255, 0.16)');
    c.fillStyle = cushionG;
    c.fillRect(19, gapTop, TILE_SIZE - 38, gapBot - gapTop);
  }

  // Subtle crisp neon-blue outer aura hug around launch bar
  c.save();
  c.strokeStyle = tNorm > 0.2 ? 'rgba(160, 245, 255, 0.75)' : 'rgba(0, 212, 255, 0.45)';
  c.lineWidth = 3.2;
  c.beginPath();
  c.moveTo(14.5, barY + 2.2);
  c.lineTo(TILE_SIZE - 14.5, barY + 2.2);
  c.stroke();
  c.restore();

  // 3. Clean Flat Chamfered Neon-Blue Energy Launch Bar (38x4.5px)
  c.beginPath();
  c.moveTo(14, barY + 4.5);
  c.lineTo(13, barY + 1.5);
  c.lineTo(15.5, barY);
  c.lineTo(TILE_SIZE - 15.5, barY);
  c.lineTo(TILE_SIZE - 13, barY + 1.5);
  c.lineTo(TILE_SIZE - 14, barY + 4.5);
  c.closePath();
  c.fillStyle = tNorm > 0.25 ? '#e6fbff' : '#00d4ff';
  c.fill();
  c.strokeStyle = '#9ef0ff';
  c.lineWidth = 1.1;
  c.stroke();

  // Razor bright highlight strip on top face
  c.fillStyle = '#ffffff';
  c.fillRect(19, barY + 0.6, TILE_SIZE - 38, 1.5);

  // 4. Clean Rising Energy Wave + Active Expanding Launch Shock Ring
  const wavePhase = (time * 1.9) % 1;
  const waveY = barY - 3 - wavePhase * 12;
  const waveW = 14 - wavePhase * 4;
  c.strokeStyle = `rgba(92, 232, 255, ${((1 - wavePhase) * 0.78).toFixed(3)})`;
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(32 - waveW, waveY);
  c.lineTo(32, waveY - 3);
  c.lineTo(32 + waveW, waveY);
  c.stroke();

  if (tNorm > 0) {
    const ringProgress = 1 - tNorm;
    const rx = 14 + ringProgress * 15;
    const ry = 2.5 + ringProgress * 3;
    const ryPos = barY - 4 - ringProgress * 18;
    c.strokeStyle = `rgba(186, 248, 255, ${(tNorm * 0.94).toFixed(3)})`;
    c.lineWidth = 2.2;
    c.beginPath();
    c.ellipse(32, ryPos, rx, ry, 0, 0, Math.PI * 2);
    c.stroke();
  }

  c.restore();
}

/** Helper: renders crisp Voronoi faceted basalt shards with animated magma/amber crack veins */
export function drawVoronoiShards(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  shards: Array<Array<[number, number]>>,
  fractureColor: string,
  veinCoreColor: string,
  glowAlpha: number,
  shardFillBase = '#1d2337',
  shardFillLight = '#28314d',
  shardFillDark = '#131726',
  jitterOffset?: (i: number) => [number, number]
): void {
  for (let i = 0; i < shards.length; i++) {
    const poly = shards[i];
    const [ox, oy] = jitterOffset ? jitterOffset(i) : [0, 0];
    c.save();
    if (ox !== 0 || oy !== 0) c.translate(ox, oy);

    c.beginPath();
    c.moveTo(poly[0][0], poly[0][1]);
    for (let k = 1; k < poly.length; k++) c.lineTo(poly[k][0], poly[k][1]);
    c.closePath();

    c.fillStyle = i % 3 === 0 ? shardFillLight : i % 3 === 1 ? shardFillBase : shardFillDark;
    c.fill();

    // Subtle inner facet rim tint
    c.strokeStyle = 'rgba(130, 148, 196, 0.16)';
    c.lineWidth = 0.8;
    c.stroke();

    // Glowing amber-copper crystalline fracture outline
    c.strokeStyle = fractureColor;
    c.globalAlpha = glowAlpha;
    c.lineWidth = 1.45;
    c.stroke();

    // Razor inner incandescent glint along the crack
    c.strokeStyle = veinCoreColor;
    c.globalAlpha = glowAlpha * 0.45;
    c.lineWidth = 0.7;
    c.stroke();
    c.restore();
  }
}

/** Reworked Voronoi Crystalline Fractured Rock Pillar (smaller than full block, autotiled, animated magma veins) */
export function drawCrackedWallTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: number,
  row: number,
  tiles: number[][],
  _theme: ZoneTheme,
  time: number
): void {
  const h = coordHash(col, row);
  const pulse = 0.72 + 0.28 * Math.sin(time * 4.2 + row * 0.9 + col * 0.7);
  const hasN = row > 0 && tiles[row - 1]?.[col] === TileType.CRACK;
  const hasS = row < tiles.length - 1 && tiles[row + 1]?.[col] === TileType.CRACK;
  const hasW = col > 0 && tiles[row]?.[col - 1] === TileType.CRACK;
  const hasE = col < (tiles[0]?.length ?? 0) - 1 && tiles[row]?.[col + 1] === TileType.CRACK;

  const L = hasW ? 0 : 8;
  const R = hasE ? 64 : 56;
  const T = hasN ? 0 : 6;
  const B = hasS ? 64 : 58;
  const mX = 32 + ((h & 3) - 1.5) * 2;
  const mY = 32 + (((h >> 2) & 3) - 1.5) * 2;

  c.save();
  c.translate(x, y);

  // Build tight interlocking Voronoi polygon mesh inside the autotiled rock bounds
  const shards: Array<Array<[number, number]>> = [
    [[L + (hasW ? 0 : 2), T + (hasN ? 0 : 2)], [30, T], [mX, 20], [L, 26]],
    [[30, T], [R - (hasE ? 0 : 1), T + (hasN ? 0 : 3)], [R, 24], [mX, 20]],
    [[L, 26], [mX, 20], [24, mY + 4], [L + (hasW ? 0 : 1), 43]],
    [[mX, 20], [R, 24], [R - (hasE ? 0 : 2), 41], [40, mY + 2], [24, mY + 4]],
    [[L + (hasW ? 0 : 1), 43], [24, mY + 4], [31, B], [L + (hasW ? 0 : 3), B - (hasS ? 0 : 1)]],
    [[24, mY + 4], [40, mY + 2], [44, B], [31, B]],
    [[40, mY + 2], [R - (hasE ? 0 : 2), 41], [R - (hasE ? 0 : 1), B - (hasS ? 0 : 2)], [44, B]],
  ];

  this.drawVoronoiShards(
    c,
    shards,
    '#e29362',
    '#ffd8b4',
    pulse,
    '#1d2336',
    '#283049',
    '#141826',
    (i) => [Math.sin(time * 3 + i) * 0.15, Math.cos(time * 2.5 + i) * 0.15]
  );

  // Subtle animated ember shimmer sweeping cleanly across fracture nodes
  const flare = Math.max(0, Math.sin(time * 3.1 - (col + row) * 0.8));
  if (flare > 0.25) {
    c.fillStyle = `rgba(255, 212, 160, ${(flare * 0.45).toFixed(3)})`;
    c.beginPath();
    c.arc(mX, 20, 2.2, 0, Math.PI * 2);
    c.arc(24, mY + 4, 2.0, 0, Math.PI * 2);
    c.fill();
  }

  c.restore();
}

/** 4-Way Directional One-Way Barrier (rot 0=Up, 1=Right, 2=Down, 3=Left) */
export function drawOneWayTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rot: Rotation,
  theme: ZoneTheme,
  time: number
): void {
  if (artA.enabled) {
    drawArtAOneWay(c, x, y, rot);
    return;
  }
  c.save();
  c.translate(x + TILE_SIZE * 0.5, y + TILE_SIZE * 0.5);
  c.rotate(rot * Math.PI * 0.5);
  c.translate(-TILE_SIZE * 0.5, -TILE_SIZE * 0.5);

  // 1. Animated translucent pass-through chevron wave pointing in the allowed direction (local UP)
  const drift = (time * 22) % 14;
  c.strokeStyle = 'rgba(87, 210, 255, 0.34)';
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    const cx = 14 + i * 18;
    const cy = 28 - drift * 0.65;
    const a = 0.2 + 0.45 * (1 - drift / 14);
    c.strokeStyle = `rgba(87, 210, 255, ${a.toFixed(3)})`;
    c.beginPath();
    c.moveTo(cx - 5, cy + 4);
    c.lineTo(cx, cy - 2);
    c.lineTo(cx + 5, cy + 4);
    c.stroke();
  }

  // 2. Slim titanium-carbon directional barrier deck aligned strictly to blocking edge (y=0)
  c.fillStyle = '#0e162e';
  c.fillRect(0, 3, TILE_SIZE, 11);

  // Diagonal truss ribbing inside the barrier deck
  c.strokeStyle = 'rgba(126, 152, 224, 0.38)';
  c.lineWidth = 1.4;
  for (let gx = 6; gx < TILE_SIZE - 4; gx += 11) {
    c.beginPath();
    c.moveTo(gx, 4);
    c.lineTo(gx + 6, 13);
    c.stroke();
  }

  // Solid metallic blocking rim & bright cyan hard-light lip
  c.fillStyle = theme.wallEdge;
  c.fillRect(0, 0, TILE_SIZE, 4.5);
  c.fillStyle = '#57d2ff';
  c.fillRect(2, 0, TILE_SIZE - 4, 2.2);
  c.fillStyle = '#d8f6ff';
  c.fillRect(10, 0.4, TILE_SIZE - 20, 1);

  // Side anchor emitter caps
  c.fillStyle = '#243159';
  c.fillRect(0, 0, 7, 15);
  c.fillRect(TILE_SIZE - 7, 0, 7, 15);
  c.fillStyle = '#57d2ff';
  c.fillRect(2, 6, 3, 5);
  c.fillRect(TILE_SIZE - 5, 6, 3, 5);

  c.restore();
}

/** 4-Edge Orientable 18px Armored Thin Solid Beam (rot 0=Top, 1=Right, 2=Bottom, 3=Left) */
export function drawThinSolidTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: number,
  row: number,
  tiles: number[][],
  rotations: number[][] | undefined,
  rot: Rotation,
  theme: ZoneTheme,
  alpha = 1
): void {
  const rNorm = (rot & 3) as Rotation;
  const isSameThin = (cc: number, rr: number): boolean => {
    if (rr < 0 || rr >= tiles.length || cc < 0 || cc >= (tiles[0]?.length ?? 0)) return false;
    if (tiles[rr][cc] !== TileType.THIN_SOLID) return false;
    const nr = ((rotations?.[rr]?.[cc] ?? 0) & 3) as Rotation;
    return nr === rNorm;
  };
  const prevLink = rNorm % 2 === 0 ? isSameThin(col - 1, row) : isSameThin(col, row - 1);
  const nextLink = rNorm % 2 === 0 ? isSameThin(col + 1, row) : isSameThin(col, row + 1);
  const padL = prevLink ? 0 : 2;
  const padR = nextLink ? 0 : 2;
  const spanW = TILE_SIZE - padL - padR;

  c.save();
  if (alpha < 1) c.globalAlpha *= alpha;
  c.translate(x + TILE_SIZE * 0.5, y + TILE_SIZE * 0.5);
  c.rotate(rNorm * Math.PI * 0.5);
  c.translate(-TILE_SIZE * 0.5, -TILE_SIZE * 0.5);

  // 1. Sleek 18px Armored Structural Beam Slab along local top (y = 0..18)
  const bg = c.createLinearGradient(0, 0, 0, 18);
  bg.addColorStop(0, '#364675');
  bg.addColorStop(0.32, theme.wall);
  bg.addColorStop(1, '#10162c');
  c.fillStyle = bg;
  c.beginPath();
  c.roundRect(padL, 0, spanW, 18, [prevLink ? 0 : 3, nextLink ? 0 : 3, nextLink ? 0 : 3, prevLink ? 0 : 3]);
  c.fill();

  // Recessed inner girder panel & subtle diagonal ribbing
  c.fillStyle = theme.wallCore;
  c.fillRect(padL + (prevLink ? 0 : 4), 4, spanW - (prevLink ? 0 : 4) - (nextLink ? 0 : 4), 10);
  c.strokeStyle = 'rgba(121, 140, 224, 0.28)';
  c.lineWidth = 1.2;
  for (let gx = 10; gx < TILE_SIZE - 8; gx += 14) {
    c.beginPath();
    c.moveTo(gx, 4.5);
    c.lineTo(gx + 5, 13.5);
    c.stroke();
  }

  // Crisp outer armor borders & alloy highlight lip
  c.fillStyle = theme.wallEdge;
  c.fillRect(padL, 0, spanW, 3);
  c.fillStyle = '#798ce0';
  c.fillRect(padL + (prevLink ? 0 : 2), 1, spanW - (prevLink ? 0 : 2) - (nextLink ? 0 : 2), 1.4);
  c.fillStyle = 'rgba(20, 28, 52, 0.9)';
  c.fillRect(padL, 15.5, spanW, 2.5);
  c.fillStyle = 'rgba(121, 140, 224, 0.5)';
  c.fillRect(padL, 15.5, spanW, 1);

  // Corner clamp brackets & titanium rivets on open ends
  if (!prevLink) {
    c.fillStyle = '#26345c';
    c.fillRect(padL, 1, 6, 16);
    c.fillStyle = '#c5d6ff';
    c.fillRect(padL + 2, 7.5, 2.2, 3);
  }
  if (!nextLink) {
    c.fillStyle = '#26345c';
    c.fillRect(TILE_SIZE - padR - 6, 1, 6, 16);
    c.fillStyle = '#c5d6ff';
    c.fillRect(TILE_SIZE - padR - 4.2, 7.5, 2.2, 3);
  }

  c.restore();
}

/** Industrial Sci-Fi Suspension Bridge Deck (auto-connecting catwalk with live physics sag) */
export function drawBridgeDeckTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: number,
  row: number,
  rot: Rotation,
  tiles: number[][],
  theme: ZoneTheme,
  sag: number,
  time: number
): void {
  const inverted = rot === 2;
  const leftSame = col > 0 && tiles[row]?.[col - 1] === TileType.BRIDGE_DECK;
  const rightSame = col < (tiles[0]?.length ?? 0) - 1 && tiles[row]?.[col + 1] === TileType.BRIDGE_DECK;

  c.save();
  if (inverted) {
    c.translate(x, y + TILE_SIZE);
    c.scale(1, -1);
  } else {
    c.translate(x, y);
  }

  const deckY = Math.min(5, sag);

  // 1. Subtle suspension cables draping underneath / alongside the catwalk
  c.strokeStyle = 'rgba(116, 152, 224, 0.55)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(0, 13 + deckY * 0.5);
  c.quadraticCurveTo(TILE_SIZE * 0.5, 22 + deckY * 1.15, TILE_SIZE, 13 + deckY * 0.5);
  c.stroke();

  // Vertical suspension hanger rods
  c.strokeStyle = 'rgba(138, 255, 200, 0.32)';
  c.lineWidth = 1.2;
  for (const hx of [16, 32, 48]) {
    c.beginPath();
    c.moveTo(hx, 11 + deckY);
    c.lineTo(hx, 17 + deckY * 0.9);
    c.stroke();
  }

  // 2. Segmented titanium deck planks (3 interlocked slats per tile)
  const plankW = (TILE_SIZE - 6) / 3;
  for (let i = 0; i < 3; i++) {
    const px = 1 + i * (plankW + 2);
    const localSag = i === 1 ? deckY : deckY * 0.65;
    const pg = c.createLinearGradient(px, localSag, px, 13 + localSag);
    pg.addColorStop(0, '#3a4c7a');
    pg.addColorStop(0.5, '#1d2745');
    pg.addColorStop(1, '#101629');
    c.fillStyle = pg;
    c.fillRect(px, localSag, plankW, 12);

    // Luminous cyan-mint catwalk edge strip
    c.fillStyle = '#38f9d7';
    c.fillRect(px + 1, localSag, plankW - 2, 2.2);
    c.fillStyle = 'rgba(220, 255, 246, 0.8)';
    c.fillRect(px + 4, localSag + 0.4, plankW - 8, 1);

    // Bolt heads
    c.fillStyle = theme.wallLip;
    c.fillRect(px + 3, 6 + localSag, 2, 2);
    c.fillRect(px + plankW - 5, 6 + localSag, 2, 2);
  }

  // 3. Heavy anchor pylons on unlinked outer bridge ends
  const ledPulse = 0.55 + 0.45 * Math.sin(time * 4.2 + col);
  if (!leftSame) {
    c.fillStyle = '#28365e';
    c.fillRect(0, -4, 7, 22);
    c.fillStyle = `rgba(56, 249, 215, ${ledPulse.toFixed(3)})`;
    c.fillRect(2, -2, 3, 4);
  }
  if (!rightSame) {
    c.fillStyle = '#28365e';
    c.fillRect(TILE_SIZE - 7, -4, 7, 22);
    c.fillStyle = `rgba(56, 249, 215, ${ledPulse.toFixed(3)})`;
    c.fillRect(TILE_SIZE - 5, -2, 3, 4);
  }

  c.restore();
}

/**
 * Linked warp portal: colour and centre symbol of its channel, exit direction from its rotation (see
 * portals.ts). An exit-only portal has a hollow symbol and still rings; a world portal has an outer
 * orbit of four sparks.
 */
export function drawPortalTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  tile: number,
  /** The cell's rotation value (exit direction + portal settings). */
  value: number | undefined,
  time: number,
  flashTimer: number,
  /** Share of Nova's portal cooldown still to run (1 → 0): the portal is dimmed and a ring refills. */
  recharge = 0
): void {
  const portal = readPortal(tile, value);
  const style = PORTAL_CHANNELS[portal.channel];
  const rot = portal.rot;
  const isCyan = portal.channel % 2 === 0;
  // An exit-only portal's rings stand still: nothing is drawn in.
  const spin = portal.exitOnly ? 0 : time;
  const { primary, secondary, deep } = style;
  const flash = flashTimer > 0 ? Math.min(1, flashTimer / 0.44) : 0;

  c.save();
  c.translate(x + TILE_SIZE * 0.5, y + TILE_SIZE * 0.5);

  // 1. Directional anchor housing & exit arrow (rotated to match exit normal)
  c.save();
  c.rotate(rot * Math.PI * 0.5);
  // Emitter base clamp on the opposite side of exit normal
  c.fillStyle = '#141c33';
  c.strokeStyle = '#3c4e82';
  c.lineWidth = 1.6;
  c.beginPath();
  c.roundRect(-22, 18, 44, 10, 3);
  c.fill();
  c.stroke();
  c.fillStyle = primary;
  c.fillRect(-12, 21, 24, 3);

  // Directional exit indicator chevron (shows exact launch direction when rotated!)
  const exitPulse = 0.55 + 0.45 * Math.sin(time * 6.5);
  c.strokeStyle = primary;
  c.globalAlpha = 0.45 + 0.45 * exitPulse;
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-6, -24);
  c.lineTo(0, -30);
  c.lineTo(6, -24);
  c.stroke();
  c.restore();

  // 2. Swirling Quantum Event Horizon Vortex (dimmed while recharging)
  if (recharge > 0) c.globalAlpha = 0.38;
  const outerR = 23 + flash * 4;
  const vg = c.createRadialGradient(0, 0, 2, 0, 0, outerR);
  vg.addColorStop(0, flash > 0.2 ? '#ffffff' : '#e8ffff');
  vg.addColorStop(0.28, primary);
  vg.addColorStop(0.68, deep);
  vg.addColorStop(1, 'rgba(6, 10, 24, 0)');
  c.fillStyle = vg;
  c.beginPath();
  c.arc(0, 0, outerR, 0, Math.PI * 2);
  c.fill();

  // Counter-rotating segmented containment rings
  c.save();
  c.rotate(spin * (isCyan ? 2.4 : -2.4));
  c.strokeStyle = primary;
  c.lineWidth = 2.6;
  for (let i = 0; i < 3; i++) {
    const a0 = (i * Math.PI * 2) / 3;
    c.beginPath();
    c.arc(0, 0, 20, a0, a0 + 1.35);
    c.stroke();
  }
  c.restore();

  c.save();
  c.rotate(-spin * (isCyan ? 3.8 : -3.8));
  c.strokeStyle = secondary;
  c.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    const a0 = (i * Math.PI) / 2;
    c.beginPath();
    c.arc(0, 0, 13.5, a0, a0 + 0.9);
    c.stroke();
  }
  c.restore();

  // Core with the channel's symbol (hollow on an exit-only portal: it can't be entered)
  c.fillStyle = '#070c1a';
  c.beginPath();
  c.arc(0, 0, 9.5, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = primary;
  c.lineWidth = 1.4;
  c.stroke();
  tracePortalSymbol(c, style.symbol, 6.2);
  if (portal.exitOnly) {
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.5;
    c.lineJoin = 'round';
    c.stroke();
  } else {
    c.fillStyle = '#ffffff';
    c.fill();
  }

  // Orbiting motes
  for (let i = 0; i < 3; i++) {
    const a = time * 4.2 + i * 2.1;
    const mx = Math.cos(a) * 16.5;
    const my = Math.sin(a) * 16.5;
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(mx, my, 1.7, 0, Math.PI * 2);
    c.fill();
  }

  // World portal: four sparks on a slow outer orbit (it leads to another room).
  if (portal.world) {
    c.save();
    c.globalAlpha = 0.85;
    c.strokeStyle = secondary;
    c.lineWidth = 1;
    c.setLineDash([2, 5]);
    c.beginPath();
    c.arc(0, 0, 30, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = secondary;
    for (let i = 0; i < 4; i++) {
      const a = time * 0.9 + (i * Math.PI) / 2;
      c.save();
      c.translate(Math.cos(a) * 30, Math.sin(a) * 30);
      c.rotate(a);
      c.beginPath();
      c.moveTo(0, -3);
      c.lineTo(2.2, 0);
      c.lineTo(0, 3);
      c.lineTo(-2.2, 0);
      c.closePath();
      c.fill();
      c.restore();
    }
    c.restore();
  }

  // Recharge ring: fills clockwise from the top as the cooldown runs out.
  if (recharge > 0) {
    c.globalAlpha = 0.35;
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 27, 0, Math.PI * 2);
    c.stroke();
    c.globalAlpha = 1;
    c.strokeStyle = primary;
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, 0, 27, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - recharge));
    c.stroke();
  }

  c.restore();
}

/** ON/OFF Switch Trigger Block (toggles Switch Blocks A <-> B on contact) */
export function drawSwitchTriggerTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  isOn: boolean,
  time: number,
  flashTimer: number
): void {
  const col = isOn ? '#38f9d7' : '#e040fb';
  const dim = isOn ? '#0d2e33' : '#2e0d36';
  const flash = flashTimer > 0 ? Math.min(1, flashTimer / 0.42) : 0;
  const pulse = 0.72 + 0.28 * Math.sin(time * 5.0);

  c.save();
  c.translate(x, y);

  // Armored dark breaker chassis
  const bg = c.createLinearGradient(0, 0, TILE_SIZE, TILE_SIZE);
  bg.addColorStop(0, '#263357');
  bg.addColorStop(0.5, '#151d36');
  bg.addColorStop(1, '#0c1122');
  c.fillStyle = bg;
  c.beginPath();
  c.roundRect(2, 2, TILE_SIZE - 4, TILE_SIZE - 4, 6);
  c.fill();

  // Luminous bumper rails on all 4 sides (invites player to bump/hit from any side!)
  c.strokeStyle = flash > 0.15 ? '#ffffff' : col;
  c.lineWidth = 2.6;
  c.stroke();

  // Corner armored rivets
  c.fillStyle = '#8fa4d9';
  for (const [rx, ry] of [[9, 9], [55, 9], [9, 55], [55, 55]]) {
    c.beginPath();
    c.arc(rx, ry, 2.2, 0, Math.PI * 2);
    c.fill();
  }

  // Recessed screen bezel
  c.fillStyle = dim;
  c.beginPath();
  c.roundRect(10, 12, TILE_SIZE - 20, TILE_SIZE - 24, 4);
  c.fill();
  c.strokeStyle = `rgba(255,255,255,${(0.2 + flash * 0.5).toFixed(2)})`;
  c.lineWidth = 1;
  c.stroke();

  // Crisp ON / OFF status readout
  c.fillStyle = flash > 0.25 ? '#ffffff' : col;
  c.globalAlpha = Math.min(1, pulse + flash * 0.5);
  c.font = '800 14px ui-monospace, SFMono-Regular, Menlo, monospace';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(isOn ? 'ON' : 'OFF', TILE_SIZE * 0.5, TILE_SIZE * 0.5 - 3);

  // Dual indicator pill bar beneath text
  c.globalAlpha = 1;
  c.fillStyle = isOn ? '#38f9d7' : 'rgba(56, 249, 215, 0.22)';
  c.fillRect(16, 42, 14, 4);
  c.fillStyle = !isOn ? '#e040fb' : 'rgba(224, 64, 251, 0.22)';
  c.fillRect(34, 42, 14, 4);

  c.restore();
}

/** Switch Block A (Cyan, solid when ON) & Switch Block B (Magenta, solid when OFF) */
export function drawSwitchBlockTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  isA: boolean,
  solid: boolean,
  ghostOverlap: boolean,
  time: number,
  flashTimer = 0,
  morphProg = 1
): void {
  const col = isA ? '#38f9d7' : '#e040fb';
  const fillTop = isA ? '#14444f' : '#421450';
  const fillBot = isA ? '#091f28' : '#1f0928';
  const glyph = isA ? 'A' : 'B';
  const flash = flashTimer > 0 ? clamp(flashTimer / 0.42, 0, 1) : 0;
  const scalePulse = flash > 0 ? 1 + Math.sin(flash * Math.PI) * (solid ? 0.065 : -0.04) : 1;

  c.save();
  c.translate(x + TILE_SIZE * 0.5, y + TILE_SIZE * 0.5);
  if (scalePulse !== 1) c.scale(scalePulse, scalePulse);
  c.translate(-TILE_SIZE * 0.5, -TILE_SIZE * 0.5);

  if (solid && !ghostOverlap) {
    // Solid materialized hard-light alloy block
    const bg = c.createLinearGradient(0, 0, TILE_SIZE, TILE_SIZE);
    bg.addColorStop(0, fillTop);
    bg.addColorStop(1, fillBot);
    c.fillStyle = bg;
    c.fillRect(2, 2, TILE_SIZE - 4, TILE_SIZE - 4);

    // Diagonal recessed armor cross-bracing
    c.strokeStyle = isA ? 'rgba(56, 249, 215, 0.22)' : 'rgba(224, 64, 251, 0.22)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(8, 8);
    c.lineTo(TILE_SIZE - 8, TILE_SIZE - 8);
    c.moveTo(TILE_SIZE - 8, 8);
    c.lineTo(8, TILE_SIZE - 8);
    c.stroke();

    // Inner structural square frame
    c.strokeStyle = col;
    c.lineWidth = 2.4;
    c.strokeRect(2.5, 2.5, TILE_SIZE - 5, TILE_SIZE - 5);

    // Bright top specular lip
    c.fillStyle = '#ffffff';
    c.globalAlpha = 0.65;
    c.fillRect(5, 3, TILE_SIZE - 10, 1.8);
    c.globalAlpha = 1;

    // Central geometric diamond badge with A / B channel marker
    c.fillStyle = '#090e1c';
    c.beginPath();
    c.moveTo(32, 16);
    c.lineTo(48, 32);
    c.lineTo(32, 48);
    c.lineTo(16, 32);
    c.closePath();
    c.fill();
    c.strokeStyle = col;
    c.lineWidth = 1.6;
    c.stroke();

    c.fillStyle = '#ffffff';
    c.font = '800 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(glyph, 32, 32.5);
  } else {
    // Intangible holographic ghost blueprint (or anti-crush ghosted until player steps clear)
    const shimmer = 0.35 + 0.15 * Math.sin(time * 4.5);
    c.fillStyle = isA ? 'rgba(56, 249, 215, 0.08)' : 'rgba(224, 64, 251, 0.08)';
    c.fillRect(4, 4, TILE_SIZE - 8, TILE_SIZE - 8);

    // Dashed holographic perimeter
    c.strokeStyle = col;
    c.globalAlpha = ghostOverlap ? 0.72 : shimmer;
    c.lineWidth = 1.8;
    c.setLineDash([7, 5]);
    c.strokeRect(4, 4, TILE_SIZE - 8, TILE_SIZE - 8);
    c.setLineDash([]);

    // Crisp corner brackets
    c.globalAlpha = ghostOverlap ? 0.9 : 0.62;
    c.lineWidth = 2.2;
    const b = 10;
    c.beginPath();
    c.moveTo(4, 4 + b); c.lineTo(4, 4); c.lineTo(4 + b, 4);
    c.moveTo(TILE_SIZE - 4 - b, 4); c.lineTo(TILE_SIZE - 4, 4); c.lineTo(TILE_SIZE - 4, 4 + b);
    c.moveTo(4, TILE_SIZE - 4 - b); c.lineTo(4, TILE_SIZE - 4); c.lineTo(4 + b, TILE_SIZE - 4);
    c.moveTo(TILE_SIZE - 4 - b, TILE_SIZE - 4); c.lineTo(TILE_SIZE - 4, TILE_SIZE - 4); c.lineTo(TILE_SIZE - 4, TILE_SIZE - 4 - b);
    c.stroke();

    // Subtle center channel letter
    c.globalAlpha = 0.45;
    c.fillStyle = col;
    c.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(glyph, 32, 32.5);
  }

  // Crisp horizontal scanline morph sweep during A <-> B transition
  if (morphProg < 0.99) {
    const scanY = 4 + clamp(morphProg, 0, 1) * (TILE_SIZE - 8);
    c.globalAlpha = (1 - morphProg) * 0.9;
    c.fillStyle = '#ffffff';
    c.fillRect(3, scanY - 2, TILE_SIZE - 6, 4);
    c.fillStyle = col;
    c.fillRect(2, scanY - 5, TILE_SIZE - 4, 10);
  }

  c.restore();
}

/**
 * One cell of a dream block, drawn as a "phase field": a patch of spacetime the dash can fly through.
 * Neighbouring cells join into one block (edges: see dreamEdgeMask), so only the block's outer edge
 * gets a rim. Inside, a cyan grid in world space ripples gently; motes drift up (the field ignores
 * gravity). `well` is Nova: the grid sinks toward her, strongly while she flies through.
 */
export function drawDreamBlockTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  edges = DREAM_TOP | DREAM_RIGHT | DREAM_BOTTOM | DREAM_LEFT,
  well: DreamWell | null = null
): void {
  const T = TILE_SIZE;
  const top = (edges & DREAM_TOP) !== 0;
  const right = (edges & DREAM_RIGHT) !== 0;
  const bottom = (edges & DREAM_BOTTOM) !== 0;
  const left = (edges & DREAM_LEFT) !== 0;
  const x0 = x + (left ? 2 : 0);
  const y0 = y + (top ? 2 : 0);
  const x1 = x + (right ? T - 2 : T);
  const y1 = y + (bottom ? T - 2 : T);
  // The well only matters near Nova.
  const w =
    well && well.strength > 0 && Math.abs(well.x - (x + T / 2)) < 200 && Math.abs(well.y - (y + T / 2)) < 200 ? well : null;

  c.save();
  c.beginPath();
  c.rect(x0, y0, x1 - x0, y1 - y0);
  c.clip();

  // 1. Deep field.
  c.fillStyle = '#071226';
  c.fillRect(x0, y0, x1 - x0, y1 - y0);

  // 2. Lens glow around Nova (world-space gradient, so it runs on across cells).
  if (w) {
    const g = c.createRadialGradient(w.x, w.y, 0, w.x, w.y, 90);
    g.addColorStop(0, `rgba(165, 243, 252, ${0.32 * w.strength})`);
    g.addColorStop(1, 'rgba(165, 243, 252, 0)');
    c.fillStyle = g;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
  }

  // 3. A slow bright wave rising through the field (world space: it runs on across cells).
  const WAVE = 448;
  const waveBase = ((time * 70) % WAVE + WAVE) % WAVE;
  for (let k = Math.floor((y + waveBase) / WAVE); k <= Math.floor((y + T + waveBase + 60) / WAVE); k++) {
    const wy = k * WAVE - waveBase;
    if (wy + 40 < y || wy - 40 > y + T) continue;
    const g = c.createLinearGradient(0, wy - 40, 0, wy + 40);
    g.addColorStop(0, 'rgba(94, 234, 212, 0)');
    g.addColorStop(0.5, 'rgba(94, 234, 212, 0.11)');
    g.addColorStop(1, 'rgba(94, 234, 212, 0)');
    c.fillStyle = g;
    c.fillRect(x0, Math.max(y0, wy - 40), x1 - x0, 80);
  }

  // 4. Spacetime grid: lines every 32 px, set off the tile edges so no tile seam shows.
  const disp = (px: number, py: number): [number, number] => {
    let dx = 2.2 * Math.sin(py * 0.037 + time * 1.2);
    let dy = 2.2 * Math.sin(px * 0.041 - time * 1.0);
    if (w) {
      const vx = w.x - px;
      const vy = w.y - py;
      const d = Math.hypot(vx, vy) + 0.001;
      // Smooth at the centre (no knot): the pull fades to nothing right under Nova.
      const pull = Math.min(d * 0.5, 30 * w.strength * Math.exp(-(d * d) / (2 * 58 * 58)) * (d / (d + 26)));
      dx += (vx / d) * pull;
      dy += (vy / d) * pull;
    }
    return [px + dx, py + dy];
  };
  const SEG = 6;
  c.lineWidth = 1.4;
  c.strokeStyle = 'rgba(45, 212, 191, 0.34)';
  c.beginPath();
  for (let k = 0; k < 2; k++) {
    const gy = y + 16 + k * 32;
    const gx = x + 16 + k * 32;
    for (let i = 0; i <= SEG; i++) {
      const [px, py] = disp(x - 2 + ((T + 4) * i) / SEG, gy);
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    for (let i = 0; i <= SEG; i++) {
      const [px, py] = disp(gx, y - 2 + ((T + 4) * i) / SEG);
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
  }
  c.stroke();
  // A small node where the lines cross.
  c.fillStyle = 'rgba(94, 234, 212, 0.55)';
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      const [px, py] = disp(x + 16 + i * 32, y + 16 + j * 32);
      c.fillRect(px - 1.2, py - 1.2, 2.4, 2.4);
    }
  }
  // Nova's lens lights up the grid around her (drawn over it, fading smoothly: no cell seams).
  if (w) {
    const g = c.createRadialGradient(w.x, w.y, 0, w.x, w.y, 70);
    g.addColorStop(0, `rgba(207, 250, 254, ${0.22 * w.strength})`);
    g.addColorStop(1, 'rgba(207, 250, 254, 0)');
    c.fillStyle = g;
    c.globalCompositeOperation = 'lighter';
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.globalCompositeOperation = 'source-over';
  }

  // 5. Motes drifting up, in lanes fixed per world column so they run on through stacked cells.
  const col = Math.round(x / T);
  const PERIOD = 288;
  for (let lane = 0; lane < 3; lane++) {
    const h = Math.imul(col * 3 + lane + 977, 2654435761) >>> 0;
    const lx = x + 9 + lane * 21 + (h % 7);
    const speed = 16 + ((h >>> 5) % 18);
    const base = ((((h >>> 11) % PERIOD) - time * speed) % PERIOD + PERIOD) % PERIOD;
    const m0 = Math.floor((y - base) / PERIOD);
    for (let m = m0; m <= m0 + 1; m++) {
      const my = base + m * PERIOD;
      if (my < y - 6 || my > y + T + 6) continue;
      const tw = 0.5 + 0.5 * Math.sin(time * 3 + lane * 2.1 + col);
      c.globalAlpha = 0.35 + 0.45 * tw;
      c.fillStyle = (h >>> 3) % 3 === 0 ? '#f0abfc' : '#a5f3fc';
      c.fillRect(lx - 0.75, my - 3, 1.5, 6);
    }
  }
  c.globalAlpha = 1;

  // 6. Containment edge: an inner glow, a crisp line and a dashed field line circulating clockwise.
  const band = 18;
  const glowA = 0.28;
  const edgeGlow = (gx0: number, gy0: number, gx1: number, gy1: number, rx: number, ry: number, rw: number, rh: number) => {
    const g = c.createLinearGradient(gx0, gy0, gx1, gy1);
    g.addColorStop(0, `rgba(45, 212, 191, ${glowA})`);
    g.addColorStop(1, 'rgba(45, 212, 191, 0)');
    c.fillStyle = g;
    c.fillRect(rx, ry, rw, rh);
  };
  if (top) edgeGlow(0, y0, 0, y0 + band, x0, y0, x1 - x0, band);
  if (bottom) edgeGlow(0, y1, 0, y1 - band, x0, y1 - band, x1 - x0, band);
  if (left) edgeGlow(x0, 0, x0 + band, 0, x0, y0, band, y1 - y0);
  if (right) edgeGlow(x1, 0, x1 - band, 0, x1 - band, y0, band, y1 - y0);
  c.restore();

  c.save();
  c.lineCap = 'butt';
  c.strokeStyle = '#5eead4';
  c.lineWidth = 2.4;
  c.beginPath();
  if (top) { c.moveTo(x0, y + 2); c.lineTo(x1, y + 2); }
  if (bottom) { c.moveTo(x0, y + T - 2); c.lineTo(x1, y + T - 2); }
  if (left) { c.moveTo(x + 2, y0); c.lineTo(x + 2, y1); }
  if (right) { c.moveTo(x + T - 2, y0); c.lineTo(x + T - 2, y1); }
  c.stroke();
  // Dashes 4 on / 4 off: 64 px is a whole number of periods, so they meet up across cells.
  c.setLineDash([4, 4]);
  c.lineWidth = 1.2;
  c.globalAlpha = 0.75;
  const flow = (time * 16) % 8;
  const dashLine = (ax: number, ay: number, bx: number, by: number, offset: number) => {
    c.lineDashOffset = offset;
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx, by);
    c.stroke();
  };
  const inset = 6;
  if (top) dashLine(x, y + inset, x + T, y + inset, -flow);
  if (bottom) dashLine(x + T, y + T - inset, x, y + T - inset, -flow);
  if (right) dashLine(x + T - inset, y, x + T - inset, y + T, -flow);
  if (left) dashLine(x + inset, y + T, x + inset, y, -flow);
  c.setLineDash([]);

  // Magenta brackets on the block's outer corners.
  c.globalAlpha = 1;
  c.strokeStyle = '#f0abfc';
  c.lineWidth = 3;
  const cl = 14;
  c.beginPath();
  if (top && left) { c.moveTo(x + 2, y + 2 + cl); c.lineTo(x + 2, y + 2); c.lineTo(x + 2 + cl, y + 2); }
  if (top && right) { c.moveTo(x + T - 2 - cl, y + 2); c.lineTo(x + T - 2, y + 2); c.lineTo(x + T - 2, y + 2 + cl); }
  if (bottom && left) { c.moveTo(x + 2, y + T - 2 - cl); c.lineTo(x + 2, y + T - 2); c.lineTo(x + 2 + cl, y + T - 2); }
  if (bottom && right) { c.moveTo(x + T - 2 - cl, y + T - 2); c.lineTo(x + T - 2, y + T - 2); c.lineTo(x + T - 2, y + T - 2 - cl); }
  c.stroke();
  c.restore();
}
export function drawWindTurbineTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rot: Rotation,
  time: number,
  frozen: boolean,
  streamTiles = 4
): void {
  const cx = x + TILE_SIZE * 0.5;
  const cy = y + TILE_SIZE * 0.5;
  const dirX = rot === 1 ? 1 : rot === 3 ? -1 : 0;
  const dirY = rot === 0 ? -1 : rot === 2 ? 1 : 0;

  // 1. Directional airflow haze over the cells the wind really reaches (`streamTiles`: its reach, cut
  //    by the first blocking block), when active (not frozen). Nothing is drawn past a blocker.
  if (!frozen && streamTiles > 0) {
    c.save();
    const streamLen = TILE_SIZE * streamTiles - 4;
    const perpX = -dirY;
    const perpY = dirX;
    // Soft translucent wind tunnel haze
    const gx1 = cx + dirX * (TILE_SIZE * 0.45);
    const gy1 = cy + dirY * (TILE_SIZE * 0.45);
    const gx2 = cx + dirX * (TILE_SIZE * 0.5 + streamLen);
    const gy2 = cy + dirY * (TILE_SIZE * 0.5 + streamLen);
    const wg = c.createLinearGradient(gx1, gy1, gx2, gy2);
    wg.addColorStop(0, 'rgba(125, 249, 255, 0.22)');
    wg.addColorStop(0.65, 'rgba(125, 249, 255, 0.08)');
    wg.addColorStop(1, 'rgba(125, 249, 255, 0)');
    c.fillStyle = wg;
    c.beginPath();
    c.moveTo(gx1 - perpX * 26, gy1 - perpY * 26);
    c.lineTo(gx1 + perpX * 26, gy1 + perpY * 26);
    c.lineTo(gx2 + perpX * 30, gy2 + perpY * 30);
    c.lineTo(gx2 - perpX * 30, gy2 - perpY * 30);
    c.closePath();
    c.fill();

    // Animated wind streak filaments
    c.strokeStyle = '#9ff7ff';
    c.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const lane = ((i % 3) - 1) * 16 + Math.sin(time * 3 + i) * 3;
      const prog = ((time * 1.9 + i * 0.17) % 1);
      const startDist = TILE_SIZE * 0.45 + prog * Math.max(0, streamLen - 34);
      const segLen = 24 + (i % 2) * 14;
      const alpha = Math.sin(prog * Math.PI) * 0.62;
      c.globalAlpha = alpha;
      c.lineWidth = i % 2 === 0 ? 2 : 1.4;
      c.beginPath();
      c.moveTo(cx + dirX * startDist + perpX * lane, cy + dirY * startDist + perpY * lane);
      c.lineTo(
        cx + dirX * (startDist + segLen) + perpX * lane,
        cy + dirY * (startDist + segLen) + perpY * lane
      );
      c.stroke();
    }
    c.restore();
  }

  // 2. Turbine Housing & Rotor Blades
  c.save();
  c.translate(cx, cy);
  c.rotate(rot * Math.PI * 0.5);

  c.fillStyle = frozen ? '#142d47' : '#131b36';
  c.strokeStyle = frozen ? '#7ff0ff' : '#57d2ff';
  c.lineWidth = 2.2;
  c.beginPath();
  c.roundRect(-28, -28, 56, 56, 8);
  c.fill();
  c.stroke();

  // Exhaust grille lip on top edge (rot=0 blows UP)
  c.fillStyle = frozen ? '#9ff7ff' : '#38f9d7';
  c.fillRect(-20, -29, 40, 4);

  // Spinning rotor blades
  c.save();
  const spin = frozen ? 0.4 : time * 11;
  c.rotate(spin);
  for (let b = 0; b < 4; b++) {
    c.rotate(Math.PI * 0.5);
    c.fillStyle = frozen ? '#b6f6ff' : '#74e8ff';
    c.beginPath();
    c.moveTo(0, -3);
    c.lineTo(18, -7);
    c.lineTo(20, 2);
    c.lineTo(0, 3);
    c.closePath();
    c.fill();
  }
  c.restore();

  // Central turbine hub
  c.fillStyle = '#0a1024';
  c.strokeStyle = frozen ? '#e0faff' : '#38f9d7';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, 7, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Direction chevron hint on grille
  c.fillStyle = frozen ? '#c8f8ff' : '#ffffff';
  c.beginPath();
  c.moveTo(0, -24);
  c.lineTo(6, -16);
  c.lineTo(-6, -16);
  c.closePath();
  c.fill();

  // Cryo Frost crystal overlay when frozen
  if (frozen) {
    c.strokeStyle = '#d9fcff';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-22, -16); c.lineTo(20, 18);
    c.moveTo(22, -14); c.lineTo(-18, 20);
    c.stroke();
  }
  c.restore();
}

export function drawBeatBlockTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  isA: boolean,
  solid: boolean,
  ghostOverlap: boolean,
  time: number,
  beatTimer: number,
  beatPeriod: number
): void {
  const col = isA ? '#38f9d7' : '#ffb703';
  const darkBg = isA ? '#0c2633' : '#2e1d08';
  const num = isA ? '1' : '2';
  const timeToFlip = Math.max(0, beatPeriod - beatTimer);
  const telegraph = timeToFlip < 0.36 ? 1 - timeToFlip / 0.36 : 0;

  c.save();
  c.translate(x, y);
  if (solid && !ghostOverlap) {
    c.fillStyle = darkBg;
    c.beginPath();
    c.roundRect(2, 2, TILE_SIZE - 4, TILE_SIZE - 4, 7);
    c.fill();

    c.strokeStyle = telegraph > 0 && Math.floor(time * 22) % 2 === 0 ? '#ffffff' : col;
    c.lineWidth = 2.6 + telegraph * 1.4;
    c.beginPath();
    c.roundRect(3, 3, TILE_SIZE - 6, TILE_SIZE - 6, 6);
    c.stroke();

    // Top highlight bar
    c.fillStyle = col;
    c.globalAlpha = 0.25 + telegraph * 0.35;
    c.fillRect(6, 6, TILE_SIZE - 12, 10);
    c.globalAlpha = 1;

    // Center beat indicator circle + number
    c.fillStyle = '#090e1c';
    c.beginPath();
    c.arc(32, 33, 13, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = col;
    c.lineWidth = 1.8;
    c.stroke();

    c.fillStyle = '#ffffff';
    c.font = '800 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(num, 32, 33.5);
  } else {
    c.fillStyle = isA ? 'rgba(56, 249, 215, 0.06)' : 'rgba(255, 183, 3, 0.06)';
    c.fillRect(4, 4, TILE_SIZE - 8, TILE_SIZE - 8);
    c.strokeStyle = col;
    c.globalAlpha = ghostOverlap ? 0.78 : 0.34 + telegraph * 0.5;
    c.lineWidth = 1.8 + telegraph * 1.2;
    c.setLineDash([6, 5]);
    c.strokeRect(4, 4, TILE_SIZE - 8, TILE_SIZE - 8);
    c.setLineDash([]);
    c.globalAlpha = 0.48 + telegraph * 0.4;
    c.fillStyle = col;
    c.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(num, 32, 33);
  }
  c.restore();
}

export function drawTurboBumperTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rot: Rotation,
  time: number,
  flashAmt: number
): void {
  const cx = x + TILE_SIZE * 0.5;
  const cy = y + TILE_SIZE * 0.5;
  // rot: 0 = ↗ (-45°), 1 = ↘ (+45°), 2 = ↙ (+135°), 3 = ↖ (-135°)
  const diagAngles = [-Math.PI * 0.25, Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.75];
  const ang = diagAngles[rot & 3];
  const pulse = 1 + Math.sin(time * 8) * 0.04 + flashAmt * 0.18;

  c.save();
  c.translate(cx, cy);
  c.scale(pulse, pulse);

  // Trigger flash shockwave ring
  if (flashAmt > 0.02) {
    c.strokeStyle = '#ffd166';
    c.globalAlpha = flashAmt * 0.85;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 26 + (1 - flashAmt) * 20, 0, Math.PI * 2);
    c.stroke();
    c.globalAlpha = 1;
  }

  // Octagonal armored casing
  c.fillStyle = flashAmt > 0.2 ? '#432508' : '#181429';
  c.strokeStyle = flashAmt > 0.2 ? '#ffffff' : '#ffb703';
  c.lineWidth = 2.4;
  const r = 24;
  const cut = 9;
  c.beginPath();
  c.moveTo(-r + cut, -r); c.lineTo(r - cut, -r); c.lineTo(r, -r + cut); c.lineTo(r, r - cut);
  c.lineTo(r - cut, r); c.lineTo(-r + cut, r); c.lineTo(-r, r - cut); c.lineTo(-r, -r + cut);
  c.closePath();
  c.fill();
  c.stroke();

  // Animated diagonal double chevrons pointing in launch direction
  c.rotate(ang);
  const shift = ((time * 28) % 10) - 5;
  for (let k = -1; k <= 0; k++) {
    const ox = k * 10 + shift * 0.55;
    c.strokeStyle = k === 0 ? '#ffffff' : '#ffb703';
    c.lineWidth = 3.2;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(ox - 5, -9);
    c.lineTo(ox + 6, 0);
    c.lineTo(ox - 5, 9);
    c.stroke();
  }
  c.restore();
}

export function drawCryoGlassTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  state: 'solid' | 'cracking' | 'shattered',
  crackProg: number,
  frozen: boolean,
  time: number
): void {
  c.save();
  const jitterX = state === 'cracking' ? Math.sin(time * 95) * 2.2 : 0;
  const jitterY = state === 'cracking' ? Math.cos(time * 88) * 1.4 : 0;
  c.translate(x + jitterX, y + jitterY);

  if (state === 'shattered') {
    c.strokeStyle = 'rgba(147, 234, 255, 0.34)';
    c.lineWidth = 1.4;
    c.setLineDash([4, 5]);
    c.strokeRect(4, 4, TILE_SIZE - 8, TILE_SIZE - 8);
    c.setLineDash([]);
    c.restore();
    return;
  }

  // Translucent crystal ice-glass fill
  const g = c.createLinearGradient(0, 0, TILE_SIZE, TILE_SIZE);
  g.addColorStop(0, frozen ? 'rgba(180, 248, 255, 0.78)' : 'rgba(128, 232, 255, 0.36)');
  g.addColorStop(0.5, frozen ? 'rgba(92, 225, 255, 0.62)' : 'rgba(186, 242, 255, 0.24)');
  g.addColorStop(1, frozen ? 'rgba(56, 189, 248, 0.72)' : 'rgba(56, 189, 248, 0.42)');
  c.fillStyle = g;
  c.beginPath();
  c.roundRect(2, 2, TILE_SIZE - 4, TILE_SIZE - 4, 4);
  c.fill();

  // Diagonal specular glass sheen
  c.fillStyle = 'rgba(255, 255, 255, 0.34)';
  c.beginPath();
  c.moveTo(8, 3); c.lineTo(24, 3); c.lineTo(3, 24); c.lineTo(3, 8);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(36, 3); c.lineTo(44, 3); c.lineTo(3, 44); c.lineTo(3, 36);
  c.closePath();
  c.fill();

  // Border (thick frosted shield if Cryo Freeze active!)
  c.strokeStyle = state === 'cracking' ? '#ffd166' : frozen ? '#ffffff' : '#9beeff';
  c.lineWidth = frozen ? 2.8 : 2;
  c.strokeRect(2.5, 2.5, TILE_SIZE - 5, TILE_SIZE - 5);

  // Spiderweb fracture lines while cracking
  if (state === 'cracking') {
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(32, 32); c.lineTo(8, 12);
    c.moveTo(32, 32); c.lineTo(56, 16);
    c.moveTo(32, 32); c.lineTo(52, 54);
    c.moveTo(32, 32); c.lineTo(14, 52);
    if (crackProg > 0.4) {
      c.moveTo(20, 22); c.lineTo(42, 20);
      c.moveTo(42, 42); c.lineTo(22, 46);
    }
    c.stroke();
  }
  c.restore();
}

export function drawElectroWallTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: number,
  r: number,
  tiles: TileType[][],
  time: number
): void {
  c.save();
  c.translate(x, y);
  // Dark insulated armored chassis
  c.fillStyle = '#181024';
  c.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

  // Hazard diagonal stripes inside
  c.fillStyle = 'rgba(255, 62, 127, 0.14)';
  for (let i = -1; i < 4; i++) {
    c.beginPath();
    c.moveTo(i * 22, TILE_SIZE);
    c.lineTo(i * 22 + 10, TILE_SIZE);
    c.lineTo(i * 22 + 28, 0);
    c.lineTo(i * 22 + 18, 0);
    c.closePath();
    c.fill();
  }

  // Inner bolt / insulator core
  c.strokeStyle = '#3b1e48';
  c.lineWidth = 1.5;
  c.strokeRect(6, 6, TILE_SIZE - 12, TILE_SIZE - 12);

  // Crackling rose-amber voltage rails along every exposed side
  const isSame = (dc: number, dr: number) => tiles[r + dr]?.[col + dc] === TileType.ELECTRO_WALL;
  const pulse = 0.78 + 0.22 * Math.sin(time * 5);
  const drawEdgeArc = (x1: number, y1: number, x2: number, y2: number, _seed: number) => {
    c.save();
    c.globalAlpha = pulse;
    c.strokeStyle = '#ff3e7f';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();

    c.strokeStyle = '#ffd166';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
    c.restore();
  };

  if (!isSame(0, -1)) drawEdgeArc(2, 2, TILE_SIZE - 2, 2, col * 3 + r);
  if (!isSame(0, 1)) drawEdgeArc(2, TILE_SIZE - 2, TILE_SIZE - 2, TILE_SIZE - 2, col * 5 + r);
  if (!isSame(-1, 0)) drawEdgeArc(2, 2, 2, TILE_SIZE - 2, col * 7 + r);
  if (!isSame(1, 0)) drawEdgeArc(TILE_SIZE - 2, 2, TILE_SIZE - 2, TILE_SIZE - 2, col * 11 + r);

  c.restore();
}

/** Conducteur Tesla: dual copper-cyan plasma coil ring that converts Dash into wire surfing */
export function drawTeslaNodeTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  energized: boolean
): void {
  const cx = x + 32;
  const cy = y + 32;
  const pulse = 0.65 + 0.35 * Math.sin(time * 9);
  c.save();
  c.translate(cx, cy);

  // Subtle electric aura
  const g = c.createRadialGradient(0, 0, 4, 0, 0, 30);
  g.addColorStop(0, energized ? 'rgba(56, 249, 215, 0.58)' : 'rgba(56, 249, 215, 0.28)');
  g.addColorStop(1, 'rgba(56, 249, 215, 0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, 30, 0, Math.PI * 2);
  c.fill();

  // 4 cardinal conduit lugs
  c.fillStyle = '#d97706';
  c.strokeStyle = '#fef08a';
  c.lineWidth = 1.2;
  for (let i = 0; i < 4; i++) {
    c.save();
    c.rotate(i * Math.PI * 0.5);
    c.fillRect(-5, -28, 10, 8);
    c.strokeRect(-5, -28, 10, 8);
    c.restore();
  }

  // Outer metallic Tesla coil ring
  c.fillStyle = '#0c1b2e';
  c.strokeStyle = energized ? '#ffffff' : '#38f9d7';
  c.lineWidth = 2.6;
  c.beginPath();
  c.arc(0, 0, 21, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Rotating dashed copper-cyan inductor ring
  c.save();
  c.rotate(time * (energized ? 8 : 2.6));
  c.strokeStyle = '#fbbf24';
  c.lineWidth = 2.2;
  c.setLineDash([7, 5]);
  c.beginPath();
  c.arc(0, 0, 14, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([]);
  c.restore();

  // Crackling lightning bolt core
  c.fillStyle = '#ffffff';
  c.strokeStyle = '#38f9d7';
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(2, -10);
  c.lineTo(-6, 1);
  c.lineTo(0, 1);
  c.lineTo(-3, 10);
  c.lineTo(6, -1);
  c.lineTo(0, -1);
  c.closePath();
  c.fill();
  c.stroke();

  // Mini spark dots
  c.fillStyle = `rgba(186, 230, 253, ${(0.55 + 0.45 * pulse).toFixed(2)})`;
  for (let i = 0; i < 3; i++) {
    const a = time * 5.2 + i * (Math.PI * 2) / 3;
    c.beginPath();
    c.arc(Math.cos(a) * 18, Math.sin(a) * 18, 2, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/**
 * Piston Cryo-Dilatant: solid emitter housing + crystalline ice shaft when Cryo Freeze [E] is active.
 * `reach` = ice blocks it pushes out (one dot each); in the studio `previewCells` outlines where the
 * ice will go (the reach, cut short by a wall).
 */
export function drawCryoPistonTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rot: Rotation,
  extProg: number,
  reach: number,
  time: number,
  editorPreview = false,
  previewCells = reach
): void {
  const cx = x + 32;
  const cy = y + 32;
  c.save();
  c.translate(cx, cy);
  c.rotate((rot & 3) * Math.PI * 0.5);

  // Editor expansion preview outline
  if (editorPreview && previewCells > 0) {
    c.strokeStyle = 'rgba(125, 211, 252, 0.45)';
    c.fillStyle = 'rgba(56, 189, 248, 0.08)';
    c.lineWidth = 1.6;
    c.setLineDash([6, 5]);
    c.beginPath();
    c.roundRect(-24, -32 - previewCells * TILE_SIZE + 4, 48, previewCells * TILE_SIZE - 6, 8);
    c.fill();
    c.stroke();
    c.setLineDash([]);
  }

  // Armored base housing (1x1)
  c.fillStyle = '#0e1e36';
  c.strokeStyle = extProg > 0.05 ? '#7dd3fc' : '#38bdf8';
  c.lineWidth = 2.4;
  c.beginPath();
  c.roundRect(-29, -29, 58, 58, 7);
  c.fill();
  c.stroke();

  // Cryo nozzle lip on top face (rot=0 expands UP)
  c.fillStyle = extProg > 0.05 ? '#e0faff' : '#38bdf8';
  c.fillRect(-22, -30, 44, 6);

  // Snowflake / Cryo core emblem
  const glow = 0.6 + 0.4 * Math.sin(time * 6);
  c.strokeStyle = extProg > 0.05 ? '#ffffff' : `rgba(125, 211, 252, ${glow.toFixed(2)})`;
  c.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    c.beginPath();
    c.moveTo(Math.cos(a) * -13, Math.sin(a) * -13 + 3);
    c.lineTo(Math.cos(a) * 13, Math.sin(a) * 13 + 3);
    c.stroke();
  }

  // Upward expansion chevron
  c.fillStyle = '#bae6fd';
  c.beginPath();
  c.moveTo(0, -22);
  c.lineTo(8, -12);
  c.lineTo(-8, -12);
  c.closePath();
  c.fill();

  // One indicator dot per ice block of reach, at the bottom
  const dots = Math.max(1, Math.round(reach));
  const gap = dots > 1 ? Math.min(11, 40 / (dots - 1)) : 0;
  const dotR = dots > 5 ? 2.2 : 3;
  for (let i = 0; i < dots; i++) {
    c.fillStyle = extProg > 0.05 ? '#7dd3fc' : '#1e3a5f';
    c.beginPath();
    c.arc((i - (dots - 1) / 2) * gap, 21, dotR, 0, Math.PI * 2);
    c.fill();
  }

  c.restore();
}

/** Draws the extended solid crystal-ice shaft of an active Cryo-Dilating Piston cleanly on top of air tiles */
export function drawCryoPistonShaft(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  col: number,
  row: number,
  rot: Rotation,
  extProg: number,
  maxCells: number,
  time: number
): void {
  if (extProg <= 0.02 || maxCells <= 0) return;
  const len = extProg * maxCells * TILE_SIZE;
  const cx = (col + 0.5) * TILE_SIZE;
  const cy = (row + 0.5) * TILE_SIZE;
  c.save();
  c.translate(cx, cy);
  c.rotate((rot & 3) * Math.PI * 0.5);

  const topY = -32 - len;
  const grad = c.createLinearGradient(-28, 0, 28, 0);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.28, '#7dd3fc');
  grad.addColorStop(0.55, '#e0faff');
  grad.addColorStop(0.82, '#38bdf8');
  grad.addColorStop(1, '#0369a1');

  c.fillStyle = grad;
  c.strokeStyle = '#ffffff';
  c.lineWidth = 2.2;
  c.beginPath();
  c.roundRect(-27, topY, 54, len + 2, 7);
  c.fill();
  c.stroke();

  // Faceted ice crystal ribs every 32px
  c.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  c.lineWidth = 1.6;
  for (let y = -38; y > topY + 12; y -= 32) {
    c.beginPath();
    c.moveTo(-22, y);
    c.lineTo(0, y - 9);
    c.lineTo(22, y);
    c.stroke();
  }

  // Frost shimmer tip cap
  const shimmer = 0.7 + 0.3 * Math.sin(time * 12);
  c.fillStyle = `rgba(255, 255, 255, ${shimmer.toFixed(2)})`;
  c.fillRect(-21, topY + 3, 42, 5);
  c.restore();
}

/**
 * A star and the ring it holds Nova on (the ring is where it catches her, so it is always drawn). `lit` is 1, or
 * how far a dark dying star is from lighting up again.
 */
export function drawStarTile(this: GravityRenderer,
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  dying: boolean,
  lit: number,
  held: OrbitState | null
): void {
  const main = dying ? '#fb923c' : '#c4b5fd';
  const pale = dying ? '#fed7aa' : '#f5f0ff';
  const on = lit >= 1;
  const left = held ? clamp(1 - held.time / held.hold, 0, 1) : 1;
  // A star about to let go flickers.
  const flicker = held && left < 0.3 ? 0.65 + 0.35 * Math.sin(time * 42) : 1;
  c.save();
  c.translate(x + TILE_SIZE / 2, y + TILE_SIZE / 2);

  // The ring: dots that drift along it; bright and turning her way while it holds her.
  c.save();
  c.rotate(held ? held.spin * time * 2.4 : time * 0.25);
  c.strokeStyle = main;
  c.globalAlpha = on ? (held ? 0.95 * flicker : 0.55) : 0.16;
  c.lineWidth = held ? 3 : 2;
  c.lineCap = 'round';
  c.setLineDash(dying ? [2, 14] : [10, 11.78]);
  c.beginPath();
  c.arc(0, 0, ORBIT_RADIUS, 0, Math.PI * 2);
  c.stroke();
  c.restore();
  if (!on) {
    // How long before it lights up again.
    c.globalAlpha = 0.5;
    c.strokeStyle = main;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * lit);
    c.stroke();
  }
  if (held) {
    c.globalAlpha = 0.9;
    c.strokeStyle = '#99f6e4';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 27, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
    c.stroke();
  }

  // The star itself: a halo, eight rays and a core. It shrinks as it tires.
  const size = on ? (0.72 + 0.28 * left) * (1 + 0.05 * Math.sin(time * 3)) : 0.45;
  c.globalAlpha = on ? 1 : 0.4;
  if (on) {
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 46 * size);
    g.addColorStop(0, dying ? 'rgba(251, 146, 60, 0.6)' : 'rgba(196, 181, 253, 0.6)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 46 * size, 0, Math.PI * 2);
    c.fill();
  }
  c.rotate(time * (dying ? 0.9 : 0.35));
  c.fillStyle = main;
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = (i % 2 ? 9 : i % 4 ? 16 : 24) * size;
    const a = (i * Math.PI) / 8;
    if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else c.moveTo(r, 0);
  }
  c.closePath();
  c.fill();
  c.fillStyle = on ? pale : '#4b4360';
  c.beginPath();
  c.arc(0, 0, 9 * size, 0, Math.PI * 2);
  c.fill();
  c.restore();

  if (held) {
    // Where she would leave if she let go now.
    const a = Math.atan2(held.ty - held.cy, held.tx - held.cx);
    c.save();
    c.translate(held.tx, held.ty);
    c.rotate(a + (held.spin * Math.PI) / 2);
    c.fillStyle = '#99f6e4';
    for (let i = 0; i < 4; i++) {
      c.globalAlpha = 0.85 - i * 0.18;
      c.beginPath();
      c.arc(34 + i * 17, 0, 3.6 - i * 0.5, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 0.9;
    c.beginPath();
    c.moveTo(112, 0);
    c.lineTo(98, -8);
    c.lineTo(98, 8);
    c.closePath();
    c.fill();
    c.restore();
  }
}

/** Bloc Mémoire Cinétique: hexagonal kinetic capacitor that records and replays Nova's velocity vector */
export function drawKineticMemTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  wave: { vx: number; vy: number; timer: number; maxTimer: number } | null
): void {
  const cx = x + 32;
  const cy = y + 32;
  const charged = wave !== null;
  const accent = charged ? '#38f9d7' : '#fbbf24';
  const pulse = 0.65 + 0.35 * Math.sin(time * (charged ? 10 : 4.5));

  c.save();
  c.translate(cx, cy);

  // Outer translucent hex field
  c.fillStyle = charged ? 'rgba(12, 46, 54, 0.72)' : 'rgba(40, 28, 10, 0.55)';
  c.strokeStyle = accent;
  c.lineWidth = charged ? 2.6 : 1.8;
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 6;
    const hx = Math.cos(a) * 26;
    const hy = Math.sin(a) * 26;
    if (i === 0) c.moveTo(hx, hy);
    else c.lineTo(hx, hy);
  }
  c.closePath();
  c.fill();
  c.stroke();

  if (charged && wave) {
    // Countdown progress ring
    const frac = clamp(wave.timer / Math.max(0.1, wave.maxTimer), 0, 1);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(0, 0, 20, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
    c.stroke();

    // Recorded velocity vector arrow!
    const ang = Math.atan2(wave.vy, wave.vx);
    c.save();
    c.rotate(ang);
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#38f9d7';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(15, 0);
    c.lineTo(-2, -10);
    c.lineTo(-2, -4);
    c.lineTo(-14, -4);
    c.lineTo(-14, 4);
    c.lineTo(-2, 4);
    c.lineTo(-2, 10);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  } else {
    // Hollow REC reticle waiting for Nova's velocity vector
    c.strokeStyle = `rgba(251, 191, 36, ${pulse.toFixed(2)})`;
    c.lineWidth = 1.8;
    c.setLineDash([5, 4]);
    c.beginPath();
    c.arc(0, 0, 14, time * 1.4, time * 1.4 + Math.PI * 2);
    c.stroke();
    c.setLineDash([]);

    c.fillStyle = '#fbbf24';
    c.beginPath();
    c.arc(0, 0, 4.5, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/** Slim Autotiled Belt Track Conveyor (20px sleek belt profile, seamless horizontal linking, no giant empty box) */
export function drawConveyorTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: number,
  row: number,
  tiles: number[][],
  dir: 1 | -1,
  timeSec: number,
  /** Belt speed multiplier (studio setting): the belt and its rollers move that much faster. */
  speed = 1
): void {
  const t = tiles[row]?.[col];
  const leftSame = col > 0 && tiles[row]?.[col - 1] === t;
  const rightSame = col < (tiles[0]?.length ?? 0) - 1 && tiles[row]?.[col + 1] === t;
  const belowSolid = this.isStructuralSolid(tiles, tiles[0]?.length ?? 0, tiles.length, col, row + 1);

  c.save();
  c.translate(x, y);

  // Subtle mounting brackets ONLY if resting on a solid floor beneath
  if (belowSolid) {
    c.fillStyle = '#182038';
    c.fillRect(10, 19, 8, 6);
    c.fillRect(TILE_SIZE - 18, 19, 8, 6);
  }

  // 1. Slim Vulcanized Drive Belt Shell (0..20px), flat flush on connected sides, rounded 8px at outer ends
  const padL = leftSame ? 0 : 1;
  const padR = rightSame ? 0 : 1;
  const radL = leftSame ? 0 : 8;
  const radR = rightSame ? 0 : 8;
  const beltW = TILE_SIZE - padL - padR;

  const beltG = c.createLinearGradient(0, 0, 0, 20);
  beltG.addColorStop(0, '#161b2d');
  beltG.addColorStop(0.55, '#0c0f1b');
  beltG.addColorStop(1, '#1a2238');
  c.fillStyle = beltG;
  c.beginPath();
  c.roundRect(padL, 0, beltW, 20, [radL, radR, radR, radL]);
  c.fill();

  // Top/Bottom glowing amber drive trim rails (no internal vertical seams between linked tiles!)
  c.fillStyle = '#ff9f43';
  c.fillRect(padL + (leftSame ? 0 : 6), 0, beltW - (leftSame ? 0 : 6) - (rightSame ? 0 : 6), 2);
  c.fillRect(padL + (leftSame ? 0 : 6), 18, beltW - (leftSame ? 0 : 6) - (rightSame ? 0 : 6), 1.8);
  if (!leftSame) {
    c.strokeStyle = '#ff9f43';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(10, 10, 9.2, Math.PI * 0.5, Math.PI * 1.5);
    c.stroke();
  }
  if (!rightSame) {
    c.strokeStyle = '#ff9f43';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(TILE_SIZE - 10, 10, 9.2, -Math.PI * 0.5, Math.PI * 0.5);
    c.stroke();
  }

  // 2. Seamlessly scrolling energy chevrons synced to world X phase
  c.save();
  c.beginPath();
  c.roundRect(padL + (leftSame ? 0 : 4), 2.5, beltW - (leftSame ? 0 : 4) - (rightSame ? 0 : 4), 15, 5);
  c.clip();
  const off = ((timeSec * 84 * speed * dir) % 16 + 16) % 16;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let cx = -16 + off; cx < TILE_SIZE + 16; cx += 16) {
    c.strokeStyle = '#ff9f43';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(cx, 5);
    c.lineTo(cx + dir * 5.5, 10);
    c.lineTo(cx, 15);
    c.stroke();

    c.strokeStyle = 'rgba(255, 240, 210, 0.65)';
    c.lineWidth = 1;
    c.stroke();
  }
  c.restore();

  // 3. Spinning Rotor Roller Drums ONLY at outer terminal ends (or tiny idler pin mid-belt)
  const spinAng = timeSec * 7.5 * speed * dir;
  const drawRoller = (rx: number, radius: number) => {
    c.fillStyle = '#252f4d';
    c.beginPath();
    c.arc(rx, 10, radius, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#9bb2e6';
    c.lineWidth = 1.2;
    c.stroke();

    c.strokeStyle = '#ffd166';
    c.lineWidth = 1.4;
    for (let s = 0; s < 2; s++) {
      const a = spinAng + s * (Math.PI * 0.5);
      c.beginPath();
      c.moveTo(rx - Math.cos(a) * (radius * 0.65), 10 - Math.sin(a) * (radius * 0.65));
      c.lineTo(rx + Math.cos(a) * (radius * 0.65), 10 + Math.sin(a) * (radius * 0.65));
      c.stroke();
    }
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(rx, 10, 1.4, 0, Math.PI * 2);
    c.fill();
  };
  if (!leftSame) drawRoller(9.5, 6.2);
  if (!rightSame) drawRoller(TILE_SIZE - 9.5, 6.2);
  if (leftSame && rightSame) drawRoller(TILE_SIZE * 0.5, 3.2);

  c.restore();
}

/** Reworked Voronoi Crystalline Crumble Bridge (jagged faceted basalt deck + animated tremor/shatter) */
export function drawFallTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  alpha = 1,
  shaking = false,
  ghostOnly = false,
  timeSec = 0,
  col = 0
): void {
  // Industrial catwalk panel: a grated steel deck (y 0..14) on a hazard-striped rail (y 14..18),
  // hung from a light truss (to y 26). Bolted in 64 px sections, so a row of them reads as one
  // walkway. The amber stripe and the slow LED say "temporary": it shakes, loses its bolts and drops.
  const T = TILE_SIZE;
  c.save();
  c.translate(x, y);

  if (ghostOnly) {
    // Where a fallen panel will come back: its outline.
    c.globalAlpha = 0.28;
    c.strokeStyle = '#f2b134';
    c.lineWidth = 1.2;
    c.setLineDash([4, 4]);
    c.strokeRect(1, 0.5, T - 2, 17);
    c.beginPath();
    c.moveTo(8, 18);
    c.lineTo(T / 2, 26);
    c.lineTo(T - 8, 18);
    c.stroke();
    c.setLineDash([]);
    c.restore();
    return;
  }

  const falling = alpha < 0.99;
  const drop = 1 - alpha;
  c.globalAlpha = alpha;
  if (shaking) {
    // Rattling on loosening bolts.
    c.translate(Math.sin(timeSec * 46 + col) * 1.2, 0.8 + Math.abs(Math.cos(timeSec * 39 + col)) * 1.1);
  } else if (falling) {
    // Tips over one end as it drops (alternating ends along the walkway).
    const dir = col % 2 === 0 ? 1 : -1;
    c.translate(T / 2, drop * 10);
    c.rotate(dir * drop * 0.32);
    c.translate(-T / 2, 0);
  }

  // Truss underneath: two diagonals to a centre bolt, and a lower chord.
  c.strokeStyle = '#2b3550';
  c.lineWidth = 2.4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(6, 17);
  c.lineTo(T / 2, 25);
  c.lineTo(T - 6, 17);
  c.moveTo(14, 21);
  c.lineTo(T - 14, 21);
  c.stroke();
  c.fillStyle = '#4a5878';
  c.beginPath();
  c.arc(T / 2, 25, 2.2, 0, Math.PI * 2);
  c.fill();

  // Deck plate.
  const deck = c.createLinearGradient(0, 0, 0, 14);
  deck.addColorStop(0, '#6f7f9c');
  deck.addColorStop(0.35, '#4c5a77');
  deck.addColorStop(1, '#2f3a52');
  c.fillStyle = deck;
  c.fillRect(0, 0, T, 14);

  // Grating: dark slots through the plate.
  c.fillStyle = '#141a2a';
  for (let gx = 9; gx <= T - 12; gx += 6) c.fillRect(gx, 4.5, 2.6, 7);
  // Top edge highlight (what Nova stands on) and the section seams.
  c.fillStyle = shaking ? '#ffe3a1' : '#a9b8d4';
  c.fillRect(0, 0, T, 1.6);
  c.fillStyle = '#1b2235';
  c.fillRect(0, 0, 1, 14);
  c.fillRect(T - 1, 0, 1, 14);

  // Hazard-striped rail.
  c.save();
  c.beginPath();
  c.rect(0, 14, T, 4);
  c.clip();
  c.fillStyle = '#1c2232';
  c.fillRect(0, 14, T, 4);
  c.fillStyle = shaking ? '#ffc94d' : '#d99a2b';
  for (let sx = -8; sx < T + 8; sx += 8) {
    c.beginPath();
    c.moveTo(sx, 18);
    c.lineTo(sx + 4, 14);
    c.lineTo(sx + 8, 14);
    c.lineTo(sx + 4, 18);
    c.closePath();
    c.fill();
  }
  c.restore();

  // Bolts at both ends: steel at rest, glowing hot and backing out while it shakes.
  const boltOut = shaking ? 1.2 + Math.abs(Math.sin(timeSec * 30 + col)) * 1.4 : 0;
  for (const bx of [4.5, T - 4.5]) {
    c.fillStyle = shaking ? '#ff9f43' : '#8796b4';
    c.beginPath();
    c.arc(bx, 7.5 - boltOut, 2.1, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = shaking ? '#fff2c2' : '#c6d2ea';
    c.beginPath();
    c.arc(bx - 0.6, 6.9 - boltOut, 0.8, 0, Math.PI * 2);
    c.fill();
  }

  // Status LED in the middle of the rail: a slow amber breath, a fast red blink once it gives way.
  const led = shaking ? (Math.sin(timeSec * 26) > 0 ? 1 : 0.25) : 0.45 + 0.35 * Math.sin(timeSec * 2.6 + col * 0.9);
  c.fillStyle = '#1c2232';
  c.fillRect(T / 2 - 3.5, 13.5, 7, 5);
  c.globalAlpha = alpha * led;
  c.fillStyle = shaking ? '#ff4d4d' : '#ffb347';
  c.beginPath();
  c.arc(T / 2, 16, 1.7, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

export function drawSpikeTile(this: GravityRenderer, c: CanvasRenderingContext2D, x: number, y: number, rot: Rotation, theme: ZoneTheme, timeSec = 0): void {
  const glintPhase = (timeSec * 0.65 + (x + y) * 0.004) % 2.4;
  c.save();
  c.translate(x + TILE_SIZE * 0.5, y + TILE_SIZE * 0.5);
  c.rotate(rot * Math.PI * 0.5);
  c.translate(-TILE_SIZE * 0.5, -TILE_SIZE * 0.5);
  c.fillStyle = '#1b0e1f';
  c.fillRect(0, TILE_SIZE - 9, TILE_SIZE, 9);
  c.fillStyle = theme.danger;
  c.fillRect(2, TILE_SIZE - 9, TILE_SIZE - 4, 2);
  for (let i = 0; i < 4; i++) {
    const sx = i * 16;
    c.beginPath();
    c.moveTo(sx + 1, TILE_SIZE - 8);
    c.lineTo(sx + 8, 22);
    c.lineTo(sx + 15, TILE_SIZE - 8);
    c.closePath();
    c.strokeStyle = '#120714';
    c.lineWidth = 2.4;
    c.lineJoin = 'round';
    c.stroke();
    c.fillStyle = theme.danger;
    c.fill();
    c.fillStyle = '#ffe1ec';
    c.beginPath();
    c.moveTo(sx + 6, TILE_SIZE - 8);
    c.lineTo(sx + 8, 24);
    c.lineTo(sx + 10, TILE_SIZE - 8);
    c.closePath();
    c.fill();
    if (glintPhase < 0.6) {
      const gAlpha = Math.sin((glintPhase / 0.6) * Math.PI) * 0.9;
      c.fillStyle = `rgba(255, 255, 255, ${gAlpha.toFixed(2)})`;
      c.beginPath();
      c.arc(sx + 8, 24.5, 2.3, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}

export function drawLiquidTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  tiles: number[][],
  col: number,
  r: number,
  isPlasma: boolean,
  waterFrozen: boolean,
  timeSec: number,
  freezeWave = 0,
  freezeTimer = 0
): void {
  const kind = isPlasma ? TileType.PLASMA : TileType.WATER;
  const isTop = r === 0 || tiles[r - 1]?.[col] !== kind;
  if (!isPlasma && waterFrozen) {
    // Same pulse as the freeze circle around the player, so the ice and the ring warn together.
    const thawing = freezeThawWarning(freezeTimer) > 0;
    const thawWarn = freezeThawBlink(freezeTimer);
    const wg = c.createLinearGradient(x, y, x + TILE_SIZE, y + TILE_SIZE);
    wg.addColorStop(0, thawing ? 'rgba(182, 248, 255, 0.72)' : 'rgba(182, 248, 255, 0.92)');
    wg.addColorStop(0.5, 'rgba(92, 208, 245, 0.88)');
    wg.addColorStop(1, 'rgba(42, 134, 182, 0.92)');
    c.fillStyle = wg;
    c.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    c.fillStyle = 'rgba(255, 255, 255, 0.22)';
    c.beginPath();
    c.moveTo(x + 2, y + 2);
    c.lineTo(x + 38, y + 2);
    c.lineTo(x + 14, y + 40);
    c.closePath();
    c.fill();
    c.strokeStyle = `rgba(240, 253, 255, ${(0.82 * thawWarn).toFixed(2)})`;
    c.lineWidth = 2;
    c.strokeRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    c.strokeStyle = thawing ? `rgba(255, 255, 255, ${(0.95 * thawWarn).toFixed(2)})` : 'rgba(255, 255, 255, 0.72)';
    c.lineWidth = thawing ? 2.2 : 1.6;
    c.beginPath();
    c.moveTo(x + 12, y + 20);
    c.lineTo(x + 30, y + 9);
    c.moveTo(x + 30, y + 48);
    c.lineTo(x + 54, y + 26);
    if (thawing) {
      c.moveTo(x + 18, y + 42);
      c.lineTo(x + 42, y + 16);
    }
    c.stroke();
    if (freezeWave > 0.02) {
      c.fillStyle = `rgba(224, 252, 255, ${(freezeWave * 0.52).toFixed(2)})`;
      c.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    }
    if (thawing) {
      // About to melt: the deep water shows through the ice on every dim beat of the warning pulse,
      // and a crack runs right across the block.
      const warn = freezeThawWarning(freezeTimer);
      c.fillStyle = `rgba(12, 74, 110, ${((0.35 + 0.45 * warn) * (1 - thawWarn)).toFixed(3)})`;
      c.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      c.strokeStyle = `rgba(255, 255, 255, ${(0.55 + 0.45 * thawWarn).toFixed(2)})`;
      c.lineWidth = 1.4 + warn;
      c.beginPath();
      c.moveTo(x, y + 30);
      c.lineTo(x + 18, y + 26);
      c.lineTo(x + 30, y + 38);
      c.lineTo(x + 46, y + 30);
      c.lineTo(x + TILE_SIZE, y + 36);
      c.stroke();
    }
    return;
  }
  const grad = c.createLinearGradient(x, y, x, y + TILE_SIZE);
  if (isPlasma) {
    grad.addColorStop(0, 'rgba(255, 52, 118, 0.96)');
    grad.addColorStop(1, 'rgba(72, 10, 38, 1)');
  } else {
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.76)');
    grad.addColorStop(1, 'rgba(12, 74, 110, 0.94)');
  }
  c.fillStyle = grad;
  c.fillRect(x, isTop ? y + 8 : y, TILE_SIZE, isTop ? TILE_SIZE - 8 : TILE_SIZE);
  if (isTop) {
    c.beginPath();
    const speed = isPlasma ? 8 : 5;
    const freq = isPlasma ? 0.08 : 0.09;
    for (let px = 0; px <= TILE_SIZE; px += 8) {
      const wave = Math.sin(timeSec * speed + (x + px) * freq) * 3;
      if (px === 0) c.moveTo(x + px, y + 10 + wave);
      else c.lineTo(x + px, y + 10 + wave);
    }
    if (isPlasma) {
      c.strokeStyle = 'rgba(24, 4, 14, 0.75)';
      c.lineWidth = 5.5;
      c.stroke();
    }
    c.strokeStyle = isPlasma ? '#ffe2ee' : '#bae6fd';
    c.lineWidth = isPlasma ? 3 : 2.5;
    c.stroke();
    if (isPlasma) {
      const rPhase = (timeSec * 1.4 + col * 0.37) % 1;
      c.fillStyle = `rgba(255, 224, 178, ${(0.55 * Math.sin(rPhase * Math.PI)).toFixed(2)})`;
      c.beginPath();
      c.arc(x + 16 + ((col * 19) % 32), y + 12 - rPhase * 5, 2.2, 0, Math.PI * 2);
      c.fill();
    }
  }
}

/** Autotiled Laser Gate: emitter pylons only on outer caps + seamless streaming plasma beam across stack */
export function drawLaserGateTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: number,
  row: number,
  tiles: number[][],
  rot: Rotation,
  active: boolean,
  theme: ZoneTheme,
  timeSec = 0,
  intensity = active ? 1 : 0,
  cryoFrozen = false
): void {
  const { hasTop, hasBot, runIndex } = this.getAxisRunInfo(tiles, col, row, TileType.LASER_GATE, rot);
  const yStart = hasTop ? 0 : 5;
  const yEnd = hasBot ? TILE_SIZE : TILE_SIZE - 5;
  const beamH = yEnd - yStart;

  c.save();
  c.translate(x + TILE_SIZE * 0.5, y + TILE_SIZE * 0.5);
  if (rot % 2 === 1) c.rotate(Math.PI * 0.5);
  c.translate(-TILE_SIZE * 0.5, -TILE_SIZE * 0.5);
  const lx = 32;
  const beamAlpha = clamp(intensity, 0, 1);

  if (beamAlpha > 0.02) {
    const pulse = 0.78 + 0.22 * Math.sin(timeSec * 15);
    // Outer glow sheath: crystalline ice-cyan grind rail when Cryo Freeze [E] is active, red plasma otherwise!
    c.fillStyle = cryoFrozen
      ? `rgba(56, 189, 248, ${(0.42 * pulse * beamAlpha).toFixed(3)})`
      : `rgba(255, 42, 120, ${(0.28 * pulse * beamAlpha).toFixed(3)})`;
    c.fillRect(lx - (cryoFrozen ? 13 : 11) * beamAlpha, yStart, (cryoFrozen ? 26 : 22) * beamAlpha, beamH);
    c.globalAlpha *= beamAlpha;
    c.fillStyle = cryoFrozen ? '#38bdf8' : theme.danger;
    c.fillRect(lx - (cryoFrozen ? 5.5 : 4), yStart, cryoFrozen ? 11 : 8, beamH);
    c.fillStyle = cryoFrozen ? '#e0faff' : '#fff0f6';
    c.fillRect(lx - (cryoFrozen ? 2.4 : 1.5), yStart, cryoFrozen ? 4.8 : 3, beamH);

    // Photonic interference beads racing seamlessly across adjacent stacked laser tiles
    const streamOffset = runIndex * TILE_SIZE;
    const spacing = 44;
    const travel = (timeSec * (cryoFrozen ? 185 : 135)) % spacing;
    for (let py = yStart - 16; py < yEnd + 16; py += spacing) {
      const localPy = py + ((travel - (streamOffset % spacing) + spacing) % spacing);
      if (localPy >= yStart + 2 && localPy <= yEnd - 2) {
        c.fillStyle = cryoFrozen ? '#ffffff' : '#ffffff';
        c.beginPath();
        if (cryoFrozen) {
          c.moveTo(lx, localPy - 5);
          c.lineTo(lx + 5, localPy);
          c.lineTo(lx, localPy + 5);
          c.lineTo(lx - 5, localPy);
          c.closePath();
        } else {
          c.ellipse(lx, localPy, 4.2, 2.2, 0, 0, Math.PI * 2);
        }
        c.fill();
      }
    }
    c.globalAlpha = 1;
  } else {
    // Safe disarmed alignment trace
    c.strokeStyle = 'rgba(56, 249, 215, 0.32)';
    c.lineWidth = 1.4;
    c.setLineDash([4, 5]);
    c.beginPath();
    c.moveTo(lx, hasTop ? 0 : 7);
    c.lineTo(lx, hasBot ? TILE_SIZE : TILE_SIZE - 7);
    c.stroke();
    c.setLineDash([]);
  }

  // Precision emitter pylons ONLY on outer open ends!
  if (!hasTop) {
    c.fillStyle = '#141c33';
    c.strokeStyle = theme.wallEdge;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(lx - 16, 0);
    c.lineTo(lx + 16, 0);
    c.lineTo(lx + 10, 8);
    c.lineTo(lx - 10, 8);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = active ? '#ff2a78' : '#38f9d7';
    c.fillRect(lx - 6, 4, 12, 3.2);
  }
  if (!hasBot) {
    c.save();
    c.translate(0, TILE_SIZE);
    c.scale(1, -1);
    c.fillStyle = '#141c33';
    c.strokeStyle = theme.wallEdge;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(lx - 16, 0);
    c.lineTo(lx + 16, 0);
    c.lineTo(lx + 10, 8);
    c.lineTo(lx - 10, 8);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = active ? '#ff2a78' : '#38f9d7';
    c.fillRect(lx - 6, 4, 12, 3.2);
    c.restore();
  }
  c.restore();
}

/** Autotiled Electric Conduit Gate: twin vertical frame rails, glowing animated circuit veins, inward chevrons & smooth retraction */
export function drawEGateTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: number,
  row: number,
  tiles: number[][],
  rot: Rotation,
  open: number,
  powered: boolean,
  theme: ZoneTheme,
  timeSec = 0
): void {
  const { hasTop, hasBot, runIndex, runLen } = this.getAxisRunInfo(tiles, col, row, TileType.E_GATE, rot);
  const pulse = 0.65 + 0.35 * Math.sin(timeSec * 5.2);
  const closedFrac = 1 - clamp(open, 0, 1);

  c.save();
  c.translate(x + TILE_SIZE * 0.5, y + TILE_SIZE * 0.5);
  if (rot % 2 === 1) c.rotate(Math.PI * 0.5);
  c.translate(-TILE_SIZE * 0.5, -TILE_SIZE * 0.5);

  // 1. Sleek Top & Bottom Emitter Caps ONLY at outer ends
  if (!hasTop) {
    c.fillStyle = '#18213d';
    c.strokeStyle = theme.wallEdge;
    c.lineWidth = 1.3;
    c.beginPath();
    c.roundRect(14, 0, 36, 7, 2);
    c.fill();
    c.stroke();
    c.fillStyle = powered ? theme.accent : '#ff3e7f';
    c.fillRect(19, 3, 26, 2);
  }
  if (!hasBot) {
    c.fillStyle = '#18213d';
    c.strokeStyle = theme.wallEdge;
    c.lineWidth = 1.3;
    c.beginPath();
    c.roundRect(14, TILE_SIZE - 7, 36, 7, 2);
    c.fill();
    c.stroke();
    c.fillStyle = powered ? theme.accent : '#ff3e7f';
    c.fillRect(19, TILE_SIZE - 5, 26, 2);
  }

  // 2. Twin Vertical Guide Rails & Conduit Barrier Core (retracting smoothly when opened)
  const yStart = hasTop ? 0 : 7;
  const yEnd = (hasBot ? TILE_SIZE : TILE_SIZE - 7);
  const span = yEnd - yStart;
  const h = span * closedFrac;
  if (h > 3) {
    // Dark metallic twin side rails with inner channel
    c.fillStyle = '#0c1122';
    c.fillRect(19, yStart, 26, h);
    c.fillStyle = '#1f2947';
    c.fillRect(19, yStart, 4, h);
    c.fillRect(41, yStart, 4, h);

    // Subtle horizontal micro-lattice rungs inside barrier channel
    c.fillStyle = 'rgba(130, 154, 214, 0.2)';
    for (let ry = yStart + 6; ry < yStart + h - 4; ry += 10) {
      c.fillRect(24, ry, 16, 1.5);
    }

    // Glowing outer neon conduit veins along left/right pillars
    const veinColor = powered ? theme.accent : '#ff2e7a';
    c.strokeStyle = veinColor;
    c.globalAlpha = pulse;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(19, yStart);
    c.lineTo(19, yStart + h);
    c.moveTo(45, yStart);
    c.lineTo(45, yStart + h);
    c.stroke();

    // Traveling energy spark gliding along conduit rails
    const sparkPos = yStart + (((timeSec * 65 + runIndex * 18) % Math.max(8, h)) + Math.max(8, h)) % Math.max(8, h);
    c.fillStyle = '#ffffff';
    c.fillRect(18, sparkPos, 2.2, 4);
    c.fillRect(44, yStart + h - (sparkPos - yStart), 2.2, 4);

    // Centered Lock Chevrons (< >) at middle tile when closed
    c.globalAlpha = 1;
    const isMid = runIndex === Math.floor(runLen * 0.5);
    if (isMid && h > 24) {
      const my = yStart + h * 0.5;
      c.strokeStyle = veinColor;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(27, my - 5);
      c.lineTo(23, my);
      c.lineTo(27, my + 5);
      c.moveTo(37, my - 5);
      c.lineTo(41, my);
      c.lineTo(37, my + 5);
      c.stroke();
    }
  }
  c.restore();
}

/** Autotiled Holographic Hard-Light Energy Bridge (crisp cyan top beam + V-truss lattice + traveling photon pulse) */
export function drawBridgeBeamTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: number,
  row: number,
  tiles: number[][],
  charge: number,
  theme: ZoneTheme,
  timeSec = 0
): void {
  const leftSame = col > 0 && tiles[row]?.[col - 1] === TileType.BRIDGE;
  const rightSame = col < (tiles[0]?.length ?? 0) - 1 && tiles[row]?.[col + 1] === TileType.BRIDGE;
  const padL = leftSame ? 0 : 7;
  const padR = rightSame ? 0 : 7;
  const spanW = TILE_SIZE - padL - padR;

  c.save();
  c.translate(x, y);

  if (charge > 0.05) {
    const shimmer = 0.78 + 0.22 * Math.sin(timeSec * 6.5 + col * 0.9);
    c.globalAlpha = charge;

    // Soft downward cyan hard-light hologram aura
    const auraG = c.createLinearGradient(0, 0, 0, 20);
    auraG.addColorStop(0, 'rgba(138, 255, 224, 0.36)');
    auraG.addColorStop(1, 'rgba(56, 249, 215, 0)');
    c.fillStyle = auraG;
    c.fillRect(padL, 2, spanW, 18);

    // Razor crisp hard-light truss lattice (chevron V ribs underneath deck!)
    c.strokeStyle = `rgba(116, 245, 255, ${(0.72 * shimmer).toFixed(3)})`;
    c.lineWidth = 1.4;
    c.beginPath();
    const step = 16;
    for (let lx = padL; lx < TILE_SIZE - padR - 4; lx += step) {
      const wSeg = Math.min(step, TILE_SIZE - padR - lx);
      c.moveTo(lx, 3);
      c.lineTo(lx + wSeg * 0.5, 11);
      c.lineTo(lx + wSeg, 3);
    }
    c.stroke();

    // Solid top neon edge & crisp white core deck
    c.fillStyle = theme.accent;
    c.fillRect(padL, 0, spanW, 4);
    c.fillStyle = '#ffffff';
    c.fillRect(padL, 0.8, spanW, 1.8);

    // Animated traveling cyan light packet gliding seamlessly along the bridge
    const pulsePos = (((timeSec * 120 - col * TILE_SIZE) % (TILE_SIZE * 4)) + TILE_SIZE * 4) % (TILE_SIZE * 4);
    if (pulsePos >= padL && pulsePos <= TILE_SIZE - padR) {
      c.fillStyle = '#ffffff';
      c.fillRect(pulsePos - 6, 0, 12, 4.2);
    }
  } else {
    // Disarmed: faint guide laser line + subtle recessed brackets
    c.strokeStyle = 'rgba(116, 245, 255, 0.25)';
    c.lineWidth = 1.2;
    c.setLineDash([4, 5]);
    c.beginPath();
    c.moveTo(padL, 2);
    c.lineTo(TILE_SIZE - padR, 2);
    c.stroke();
    c.setLineDash([]);
  }

  // Outer Sleek Emitter End Caps ONLY at left/right tips
  c.globalAlpha = 1;
  if (!leftSame) {
    c.fillStyle = '#18233f';
    c.strokeStyle = '#74f5ff';
    c.lineWidth = 1.2;
    c.beginPath();
    c.roundRect(0, -1, 8, 13, 2);
    c.fill();
    c.stroke();
  }
  if (!rightSame) {
    c.fillStyle = '#18233f';
    c.strokeStyle = '#74f5ff';
    c.lineWidth = 1.2;
    c.beginPath();
    c.roundRect(TILE_SIZE - 8, -1, 8, 13, 2);
    c.fill();
    c.stroke();
  }

  c.restore();
}

/** Reworked Sleek Louvered Gold Vault Key Door (autotiled pillar + horizontal slats + sweeping lock shimmer + smooth retract opening) */
export function drawKeyDoorTile(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: number,
  row: number,
  tiles: number[][],
  rot: Rotation,
  unlockedDoors?: Set<number>,
  timeSec = 0,
  openProg = 0
): void {
  const { hasTop, hasBot, runIndex, runLen } = this.getAxisRunInfo(
    tiles,
    col,
    row,
    TileType.KEY_DOOR,
    rot,
    unlockedDoors
  );
  const yStart = hasTop ? 0 : 4;
  const yEnd = hasBot ? TILE_SIZE : TILE_SIZE - 4;
  const slabH = yEnd - yStart;
  const ease = clamp(1 - Math.pow(1 - clamp(openProg, 0, 1), 2), 0, 1);
  const pulse = 0.72 + 0.28 * Math.sin(timeSec * 3.8);

  c.save();
  c.translate(x + TILE_SIZE * 0.5, y + TILE_SIZE * 0.5);
  if (rot % 2 === 1) c.rotate(Math.PI * 0.5);
  c.translate(-TILE_SIZE * 0.5, -TILE_SIZE * 0.5);

  if (ease > 0.01) {
    // Glowing cyan/gold energy seam as the vault panels part open
    c.fillStyle = `rgba(255, 224, 128, ${((1 - ease) * 0.55).toFixed(3)})`;
    c.fillRect(28 - ease * 6, yStart, 8 + ease * 12, slabH);
  }

  const panelW = Math.max(0, 14 * (1 - ease));
  if (panelW > 0.4) {
    // 1. Sleek Narrow Bronze/Espresso Louvered Vault Pillar parting left & right from center seam
    const dg = c.createLinearGradient(18, 0, 46, 0);
    dg.addColorStop(0, '#1f1708');
    dg.addColorStop(0.5, '#3b2b10');
    dg.addColorStop(1, '#181105');
    c.fillStyle = dg;
    c.fillRect(18, yStart, panelW, slabH);
    c.fillRect(46 - panelW, yStart, panelW, slabH);

    // Repeating horizontal metallic louver slats
    c.fillStyle = 'rgba(0, 0, 0, 0.36)';
    for (let sy = yStart + 4; sy < yEnd - 2; sy += 8) {
      c.fillRect(19, sy, Math.max(0, panelW - 1), 2);
      c.fillRect(46 - panelW, sy, Math.max(0, panelW - 1), 2);
      c.fillStyle = 'rgba(255, 209, 102, 0.14)';
      c.fillRect(19, sy + 2, Math.max(0, panelW - 1), 1);
      c.fillRect(46 - panelW, sy + 2, Math.max(0, panelW - 1), 1);
      c.fillStyle = 'rgba(0, 0, 0, 0.36)';
    }

    // Crisp continuous golden outer trim rails
    c.strokeStyle = '#ffd166';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(18, yStart);
    c.lineTo(18, yEnd);
    c.moveTo(46, yStart);
    c.lineTo(46, yEnd);
    c.stroke();

    // Animated subtle vertical golden security scan shimmer gliding down the louvers
    if (ease < 0.15) {
      const scanPeriod = Math.max(1, runLen) * TILE_SIZE;
      const scanLocal = ((timeSec * 72) % scanPeriod) - runIndex * TILE_SIZE;
      if (scanLocal >= yStart - 10 && scanLocal <= yEnd + 10) {
        const sg = c.createLinearGradient(0, scanLocal - 10, 0, scanLocal + 10);
        sg.addColorStop(0, 'rgba(255, 224, 128, 0)');
        sg.addColorStop(0.5, 'rgba(255, 224, 128, 0.22)');
        sg.addColorStop(1, 'rgba(255, 224, 128, 0)');
        c.fillStyle = sg;
        c.fillRect(19, Math.max(yStart, scanLocal - 10), 26, 20);
      }
    }
  }

  // Top & Bottom flat armored pedestal end-caps ONLY on outer ends!
  const capAlpha = clamp(1 - ease * 0.85, 0.15, 1);
  c.globalAlpha *= capAlpha;
  if (!hasTop) {
    c.fillStyle = '#18213d';
    c.strokeStyle = '#ffd166';
    c.lineWidth = 1.4;
    c.beginPath();
    c.roundRect(13, 0, 38, 6, 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#ffd166';
    c.fillRect(19, 2, 26, 2);
  }
  if (!hasBot) {
    c.fillStyle = '#18213d';
    c.strokeStyle = '#ffd166';
    c.lineWidth = 1.4;
    c.beginPath();
    c.roundRect(13, TILE_SIZE - 6, 38, 6, 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#ffd166';
    c.fillRect(19, TILE_SIZE - 4, 26, 2);
  }

  // 2. Centered Octagonal Gold Biometric Keyhole Medallion (once per door stack!)
  const drawMedallionAtY = runLen % 2 === 1 ? (runIndex === (runLen - 1) >> 1 ? 32 : null) : runIndex === runLen >> 1 ? 0 : null;
  const medAlpha = clamp(1 - ease * 2.2, 0, 1);
  if (drawMedallionAtY !== null && medAlpha > 0.02) {
    c.globalAlpha = medAlpha;
    // Soft pulsing lock aura
    c.fillStyle = `rgba(255, 209, 102, ${(0.22 * pulse).toFixed(3)})`;
    c.beginPath();
    c.arc(32, drawMedallionAtY, 15 + ease * 10, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#1a1206';
    c.strokeStyle = '#ffd166';
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const ox = 32 + Math.cos(a) * 11.5 * (1 + ease * 0.3);
      const oy = drawMedallionAtY + Math.sin(a) * 11.5 * (1 + ease * 0.3);
      if (i === 0) c.moveTo(ox, oy);
      else c.lineTo(ox, oy);
    }
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = '#ffe599';
    c.beginPath();
    c.arc(32, drawMedallionAtY - 2.2, 3.6, 0, Math.PI * 2);
    c.fill();
    c.fillRect(30.2, drawMedallionAtY - 0.8, 3.6, 6.2);
  }

  c.restore();
}

export function drawSpecialTilesRange(this: GravityRenderer, 
  ctx: CanvasRenderingContext2D,
  level: LevelData,
  theme: ZoneTheme,
  timeSec: number,
  visC0: number,
  visC1: number,
  visR0: number,
  visR1: number
): void {
  const startR = Math.max(0, visR0);
  const endR = Math.min(level.rows - 1, visR1);
  const startC = Math.max(0, visC0);
  const endC = Math.min(level.cols - 1, visC1);

  for (let r = startR; r <= endR; r++) {
    for (let col = startC; col <= endC; col++) {
      const t = level.tiles[r][col];
      const rot = ((level.rotations?.[r]?.[col] ?? 0) & 3) as Rotation;
      const x = col * TILE_SIZE;
      const y = r * TILE_SIZE;
      if (t === TileType.ANTIGRAV) {
        ctx.fillStyle = 'rgba(138, 255, 200, 0.11)';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = 'rgba(138, 255, 200, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y + 20);
        ctx.lineTo(x + TILE_SIZE, y + 20);
        ctx.moveTo(x, y + 46);
        ctx.lineTo(x + TILE_SIZE, y + 46);
        ctx.stroke();
        ctx.fillStyle = 'rgba(138, 255, 200, 0.48)';
        const topT = level.tiles[r - 1]?.[col];
        const botT = level.tiles[r + 1]?.[col];
        const leftT = level.tiles[r]?.[col - 1];
        const rightT = level.tiles[r]?.[col + 1];
        if (topT !== TileType.ANTIGRAV && topT !== TileType.SOLID) ctx.fillRect(x, y, TILE_SIZE, 2.5);
        if (botT !== TileType.ANTIGRAV && botT !== TileType.SOLID) ctx.fillRect(x, y + TILE_SIZE - 2.5, TILE_SIZE, 2.5);
        if (leftT !== TileType.ANTIGRAV && leftT !== TileType.SOLID) ctx.fillRect(x, y, 2.5, TILE_SIZE);
        if (rightT !== TileType.ANTIGRAV && rightT !== TileType.SOLID) ctx.fillRect(x + TILE_SIZE - 2.5, y, 2.5, TILE_SIZE);
      } else if (t === TileType.ONEWAY) {
        this.drawOneWayTile(ctx, x, y, rot, theme, timeSec);
      } else if (t === TileType.THIN_SOLID) {
        this.drawThinSolidTile(ctx, x, y, col, r, level.tiles, level.rotations, rot, theme);
      } else if (t === TileType.BRIDGE_DECK) {
        this.drawBridgeDeckTile(ctx, x, y, col, r, rot, level.tiles, theme, 0, timeSec);
      } else if (t === TileType.BOUNCE) {
        this.drawBouncePadTile(ctx, x, y, rot, timeSec, 0);
      } else if (t === TileType.CONVEY_L || t === TileType.CONVEY_R) {
        this.drawConveyorTile(ctx, x, y, col, r, level.tiles, t === TileType.CONVEY_R ? 1 : -1, timeSec, conveyorSpeed(level.rotations?.[r]?.[col]));
      } else if (t === TileType.CRACK) {
        this.drawCrackedWallTile(ctx, x, y, col, r, level.tiles, theme, timeSec);
      } else if (t === TileType.PORTAL_A || t === TileType.PORTAL_B) {
        this.drawPortalTile(ctx, x, y, t, level.rotations?.[r]?.[col], timeSec, 0);
      } else if (t === TileType.SWITCH_TRIG) {
        this.drawSwitchTriggerTile(ctx, x, y, true, timeSec, 0);
      } else if (t === TileType.SWITCH_A || t === TileType.SWITCH_B) {
        const isA = t === TileType.SWITCH_A;
        this.drawSwitchBlockTile(ctx, x, y, isA, isA, false, timeSec);
      } else if (t === TileType.FALL) {
        this.drawFallTile(ctx, x, y, 1, false, false, timeSec, col);
      } else if (t === TileType.SPIKE) {
        this.drawSpikeTile(ctx, x, y, rot, theme);
      } else if (t === TileType.PLASMA) {
        this.drawLiquidTile(ctx, x, y, level.tiles, col, r, true, false, timeSec);
      } else if (t === TileType.WATER) {
        this.drawLiquidTile(ctx, x, y, level.tiles, col, r, false, false, timeSec);
      } else if (t === TileType.LASER_GATE) {
        this.drawLaserGateTile(ctx, x, y, col, r, level.tiles, rot, true, theme, timeSec);
      } else if (t === TileType.E_GATE) {
        this.drawEGateTile(ctx, x, y, col, r, level.tiles, rot, 0, true, theme, timeSec);
      } else if (t === TileType.BRIDGE) {
        this.drawBridgeBeamTile(ctx, x, y, col, r, level.tiles, 1, theme, timeSec);
      } else if (t === TileType.KEY_DOOR) {
        this.drawKeyDoorTile(ctx, x, y, col, r, level.tiles, rot, undefined, timeSec);
      } else if (t === TileType.DREAM) {
        this.drawDreamBlockTile(ctx, x, y, timeSec, dreamEdgeMask(level.tiles, col, r));
      } else if (t === TileType.WIND) {
        const windReach = tileReach(t, level.rotations?.[r]?.[col]);
        const windCells = studioReachCells(level.tiles, col, r, rot, windReach, WIND_STOPS);
        this.drawWindTurbineTile(ctx, x, y, rot, timeSec, false, windCells);
        drawStudioReachPreview(ctx, col, r, rot, windCells, windReach, '186, 230, 253');
      } else if (t === TileType.BEAT_A || t === TileType.BEAT_B) {
        const isA = t === TileType.BEAT_A;
        this.drawBeatBlockTile(ctx, x, y, isA, isA, false, timeSec, 0, 1.6);
      } else if (t === TileType.BUMPER) {
        this.drawTurboBumperTile(ctx, x, y, rot, timeSec, 0);
      } else if (t === TileType.GLASS) {
        this.drawCryoGlassTile(ctx, x, y, 'solid', 0, false, timeSec);
      } else if (t === TileType.ELECTRO_WALL) {
        this.drawElectroWallTile(ctx, x, y, col, r, level.tiles, timeSec);
      } else if (t === TileType.TESLA_NODE) {
        this.drawTeslaNodeTile(ctx, x, y, timeSec, false);
      } else if (t === TileType.CRYO_PISTON) {
        const pistonReach = tileReach(t, level.rotations?.[r]?.[col]);
        this.drawCryoPistonTile(ctx, x, y, rot, 0, pistonReach, timeSec, true, studioReachCells(level.tiles, col, r, rot, pistonReach, PISTON_STOPS));
      } else if (t === TileType.KINETIC_MEM) {
        this.drawKineticMemTile(ctx, x, y, timeSec, null);
      } else if (t === TileType.STAR) {
        this.drawStarTile(ctx, x, y, timeSec, rot === 1, 1, null);
      } else if (t === TileType.SPIKE_FRONT || t === TileType.SPIKE_BACK) {
        ctx.globalAlpha = t === TileType.SPIKE_BACK ? 0.5 : 1;
        this.drawSpikeTile(ctx, x, y, rot, theme);
        ctx.globalAlpha = 1;
      } else if (t === TileType.FACE_FRONT || t === TileType.FACE_BACK) {
        this.drawSwitchBlockTile(ctx, x, y, t === TileType.FACE_FRONT, t === TileType.FACE_FRONT, false, timeSec);
      } else if (t === TileType.CURTAIN) {
        ctx.fillStyle = 'rgba(179,90,157,0.5)';
        ctx.fillRect(x + 18, y, 28, TILE_SIZE);
      }
    }
  }
}

/** What ends a wind stream when the room starts (blocks solid at that moment), and a piston's ice. */
export const WIND_STOPS: ReadonlySet<number> = new Set([
  TileType.SOLID,
  TileType.ICE,
  TileType.WIND,
  TileType.CRACK,
  TileType.SWITCH_TRIG,
  TileType.ELECTRO_WALL,
  TileType.CRYO_PISTON,
  TileType.GLASS,
  TileType.KEY_DOOR,
  TileType.E_GATE,
  TileType.SWITCH_A,
]);
export const PISTON_STOPS: ReadonlySet<number> = new Set([
  TileType.SOLID,
  TileType.ICE,
  TileType.CRACK,
  TileType.SWITCH_TRIG,
  TileType.ELECTRO_WALL,
  TileType.CRYO_PISTON,
  TileType.STICKY,
]);

/** Cells a turbine or piston at (col, row) really covers in the studio: its reach, cut by a wall. */
export function studioReachCells(tiles: number[][], col: number, row: number, rot: Rotation, reach: number, stops: ReadonlySet<number>): number {
  const [dx, dy] = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const)[rot & 3];
  let n = 0;
  for (let s = 1; s <= reach; s++) {
    const t = tiles[row + dy * s]?.[col + dx * s];
    if (t === undefined || stops.has(t)) break;
    n = s;
  }
  return n;
}

/**
 * Studio outline of a turbine's stream: a dashed lane over the cells it reaches, with the count at
 * its end ("4", or "2/4" when a wall cuts it short).
 */
export function drawStudioReachPreview(
  ctx: CanvasRenderingContext2D,
  col: number,
  row: number,
  rot: Rotation,
  cells: number,
  reach: number,
  rgb: string,
  /** On a paper that is not dark: the lane is drawn on a dark line. */
  onPaper = false
): void {
  const [dx, dy] = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const)[rot & 3];
  const T = TILE_SIZE;
  ctx.save();
  if (cells > 0) {
    const x = dx === 0 ? col * T : dx > 0 ? (col + 1) * T : (col - cells) * T;
    const y = dy === 0 ? row * T : dy > 0 ? (row + 1) * T : (row - cells) * T;
    const w = dx === 0 ? T : cells * T;
    const h = dy === 0 ? T : cells * T;
    ctx.fillStyle = `rgba(${rgb}, 0.06)`;
    ctx.strokeStyle = `rgba(${rgb}, 0.5)`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.roundRect(x + 6, y + 6, w - 12, h - 12, 8);
    ctx.fill();
    if (onPaper) {
      ctx.save();
      ctx.strokeStyle = 'rgba(12, 14, 24, 0.8)';
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = `rgb(${rgb})`;
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // The count, at the far end of the lane.
  const ex = (col + 0.5 + dx * (cells + (cells > 0 ? 0 : 0.62))) * T;
  const ey = (row + 0.5 + dy * (cells + (cells > 0 ? 0 : 0.62))) * T;
  const label = cells < reach ? `${cells}/${reach}` : `${reach}`;
  ctx.font = 'bold 13px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(label).width + 10;
  ctx.fillStyle = 'rgba(7, 19, 30, 0.82)';
  ctx.beginPath();
  ctx.roundRect(ex - tw / 2, ey - 10, tw, 20, 6);
  ctx.fill();
  ctx.fillStyle = cells < reach ? '#fbbf24' : `rgb(${rgb})`;
  ctx.fillText(label, ex, ey + 0.5);
  ctx.restore();
}

/** Cells a turbine's stream covers when the room starts (static: no switch or gate states). */
export function staticWindCells(tiles: number[][], rotations: number[][] | undefined, col: number, row: number): number {
  const value = rotations?.[row]?.[col];
  return studioReachCells(tiles, col, row, ((value ?? 0) & 3) as Rotation, tileReach(TileType.WIND, value), WIND_STOPS);
}
