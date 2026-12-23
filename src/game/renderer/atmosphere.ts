// Living atmosphere, volumetric lightning arcs, distant storm flashes, and Nova's aura.
// Pure renderer-only effects (deterministic per-world-time & cell hash; zero simulation mutation).

import type { GameSimulation, PlayerState } from '../simulation';
import { TILE_SIZE, TileType, WireType, ZoneId, ZoneTheme } from '../types';
import { clamp } from './helpers';
import { tintOf } from './players';

function hash01(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Deterministic storm lightning flash state for a given biome and time.
 * Produces natural infrequent double-strike flashes with zero randomness/flicker bugs.
 */
export function getStormFlashState(zoneId: ZoneId, timeSec: number): {
  alpha: number;
  boltIndex: number;
  boltProgress: number;
} {
  // Each biome has its own storm cadence & intensity multiplier
  const period =
    zoneId === 5 ? 5.4 :
    zoneId === 10 ? 6.2 :
    zoneId === 3 ? 6.8 :
    zoneId === 8 ? 9.8 :
    zoneId === 11 ? 11.2 :
    zoneId === 1 ? 7.6 :
    zoneId === 4 ? 8.2 :
    zoneId === 2 ? 10.5 :
    zoneId === 9 ? 12.0 :
    9.2;
  const strength =
    zoneId === 5 ? 1.0 :
    zoneId === 3 ? 0.85 :
    zoneId === 10 ? 0.78 :
    zoneId === 1 ? 0.72 :
    zoneId === 4 ? 0.65 :
    zoneId === 8 ? 0.5 :
    zoneId === 11 ? 0.54 :
    zoneId === 2 ? 0.45 :
    zoneId === 9 ? 0.38 :
    0.58;

  const shifted = timeSec + zoneId * 1.93;
  const idx = Math.floor(shifted / period);
  const local = shifted - idx * period;
  const triggerAt = 0.6 + hash01(idx * 17.3 + zoneId * 3.1) * (period - 1.8);
  const age = local - triggerAt;
  if (age < 0 || age > 0.62) {
    return { alpha: 0, boltIndex: idx, boltProgress: 0 };
  }
  // Authentic double-pulse lightning envelope (sharp primary strike + quick secondary re-strike)
  let env = 0;
  if (age < 0.08) {
    env = age / 0.08;
  } else if (age < 0.22) {
    env = 1 - (age - 0.08) / 0.14 * 0.72;
  } else if (age < 0.30) {
    env = 0.28 + ((age - 0.22) / 0.08) * 0.58;
  } else {
    env = 0.86 * Math.pow(1 - (age - 0.30) / 0.32, 1.8);
  }
  return {
    alpha: clamp(env * strength, 0, 1),
    boltIndex: idx,
    boltProgress: clamp(age / 0.62, 0, 1),
  };
}

export function getLightningPalette(zoneId: ZoneId): { outer: string; core: string; sky: string } {
  switch (zoneId) {
    case 0: // The Fall — cold electric cyan-white storm
      return { outer: '#38bdf8', core: '#e0f7ff', sky: '#60a5fa' };
    case 1: // Gravity Lab — ultraviolet anomaly discharge
      return { outer: '#a855f7', core: '#f3e8ff', sky: '#818cf8' };
    case 2: // Frozen Sector — glacial ice-blue aurora crackle
      return { outer: '#67e8f9', core: '#ecfeff', sky: '#22d3ee' };
    case 3: // Magnetic Core — incandescent magenta-amber induction arc
      return { outer: '#fb7185', core: '#fff1f2', sky: '#f97316' };
    case 4: // Zero Point — orbital plasma mint-cyan discharge
      return { outer: '#2dd4bf', core: '#f0fdfa', sky: '#38bdf8' };
    case 5: // The Collapse — volcanic amber-crimson surge
      return { outer: '#f59e0b', core: '#fffbeb', sky: '#ef4444' };
    case 6: // La Centrale — amber hazard arc over the Tesla rails
      return { outer: '#ffc24a', core: '#fff7e0', sky: '#38f9d7' };
    case 7: // Les Archives — pale lamp-gold and ink-violet
      return { outer: '#e8d9a8', core: '#fffdf2', sky: '#a99fd0' };
    case 8: // Solar Glasshouse — gilded amber & honey sunbeam
      return { outer: '#fbbf24', core: '#fff8dc', sky: '#f59e0b' };
    case 9: // Bio-Abyss — bioluminescent turquoise & coral
      return { outer: '#2ef2d6', core: '#e6fffb', sky: '#ff4fa3' };
    case 10: // Neon Overpass — electric cyan & magenta reflections
      return { outer: '#38f9ff', core: '#f0ffff', sky: '#ff3b9a' };
    case 11: // Astral Ruins — pearlescent violet & jade eclipse glow
      return { outer: '#e9d5ff', core: '#ffffff', sky: '#99f6e4' };
  }
}

/**
 * Draws a crisp multi-layered jagged lightning bolt between (x0, y0) and (x1, y1).
 * Uses midpoint displacement seeded deterministically so bolts hold their silhouette during a strike.
 */
export function drawLightningArc(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  outerColor: string,
  coreColor: string,
  seed: number,
  segments = 7,
  jitter = 18,
  baseWidth = 2.2,
  alpha = 1,
  withFork = true
): void {
  if (alpha <= 0.01) return;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 6) return;
  const nx = -dy / len;
  const ny = dx / len;

  const ptsX: number[] = [x0];
  const ptsY: number[] = [y0];
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const envelope = Math.sin(t * Math.PI);
    const offset = (hash01(seed + i * 13.71) - 0.5) * 2 * jitter * envelope;
    ptsX.push(x0 + dx * t + nx * offset);
    ptsY.push(y0 + dy * t + ny * offset);
  }
  ptsX.push(x1);
  ptsY.push(y1);

  const traceMain = () => {
    ctx.beginPath();
    ctx.moveTo(ptsX[0], ptsY[0]);
    for (let i = 1; i < ptsX.length; i++) ctx.lineTo(ptsX[i], ptsY[i]);
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'lighter';

  // Wide colored aura glow
  ctx.globalAlpha = alpha * 0.28;
  ctx.strokeStyle = outerColor;
  ctx.lineWidth = baseWidth * 4.4;
  traceMain();
  ctx.stroke();

  // Mid electric plasma stroke
  ctx.globalAlpha = alpha * 0.72;
  ctx.strokeStyle = outerColor;
  ctx.lineWidth = baseWidth * 2.0;
  traceMain();
  ctx.stroke();

  // White-hot inner core
  ctx.globalAlpha = alpha * 0.96;
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = Math.max(0.9, baseWidth * 0.78);
  traceMain();
  ctx.stroke();

  // Optional single secondary branching fork
  if (withFork && segments >= 5) {
    const fi = Math.max(1, Math.min(segments - 2, Math.floor(hash01(seed + 91.3) * (segments - 2)) + 1));
    const fx0 = ptsX[fi];
    const fy0 = ptsY[fi];
    const side = hash01(seed + 53.9) > 0.5 ? 1 : -1;
    const fLen = len * (0.28 + hash01(seed + 29.1) * 0.22);
    const fAng = Math.atan2(dy, dx) + side * (0.42 + hash01(seed + 71.7) * 0.35);
    const fx1 = fx0 + Math.cos(fAng) * fLen;
    const fy1 = fy0 + Math.sin(fAng) * fLen;
    const fmx = (fx0 + fx1) * 0.5 + (hash01(seed + 19.4) - 0.5) * jitter * 0.7;
    const fmy = (fy0 + fy1) * 0.5 + (hash01(seed + 37.8) - 0.5) * jitter * 0.7;

    ctx.globalAlpha = alpha * 0.45;
    ctx.strokeStyle = outerColor;
    ctx.lineWidth = baseWidth * 1.4;
    ctx.beginPath();
    ctx.moveTo(fx0, fy0);
    ctx.lineTo(fmx, fmy);
    ctx.lineTo(fx1, fy1);
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.7;
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = Math.max(0.6, baseWidth * 0.45);
    ctx.beginPath();
    ctx.moveTo(fx0, fy0);
    ctx.lineTo(fmx, fmy);
    ctx.lineTo(fx1, fy1);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Renders distant atmospheric sheet-lightning & forked bolts across the far sky layer.
 */
export function drawStormLightningBackdrop(
  _ctx: CanvasRenderingContext2D,
  _viewW: number,
  _viewH: number,
  _theme: ZoneTheme,
  _timeSec: number,
  _camX: number
): number {
  return 0;
}



/**
 * Renders live micro-lightning arcs inside the playable world:
 * Tesla nodes crackle continuously, energized power sources/capacitors spark,
 * and electrified walls/plasma hazards emit living discharge tendrils.
 */
export function drawWorldAmbientLightning(
  _ctx: CanvasRenderingContext2D,
  _sim: GameSimulation,
  _theme: ZoneTheme,
  _camX: number,
  _camY: number,
  _viewW: number,
  _viewH: number,
  _emissiveOnly = false
): void {
  // World/hazard ambient lightning arcs disabled for cleaner visibility.
}

/**
 * Draws Nova's living layered aura behind her body so she radiates light into dark spaces
 * instead of sitting flat on top of the multiply lightmap.
 */
export function drawPlayerAura(
  ctx: CanvasRenderingContext2D,
  p: PlayerState,
  theme: ZoneTheme,
  timeSec: number,
  isMp: boolean,
  hasFlipCharge: boolean
): void {
  const baseCol =
    p.freezeTimer > 0
      ? '#7ff0ff'
      : p.dashTimer > 0
      ? '#38f9d7'
      : isMp
      ? tintOf(p) || theme.accent
      : p.gravDir === -1
      ? '#c08bff'
      : theme.accent;

  const speed = Math.hypot(p.vx, p.vy);
  const breath = 0.88 + 0.12 * Math.sin(timeSec * 3.8 + p.playerIndex * 1.3);
  const energyBoost = clamp(speed / 460, 0, 0.55) + (p.dashTimer > 0 ? 0.5 : 0) + (p.inZeroG ? 0.25 : 0);
  const outerR = (48 + energyBoost * 22) * breath;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // 1. Soft atmospheric energy halo
  const halo = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, outerR);
  halo.addColorStop(0, baseCol);
  halo.addColorStop(0.32, `${baseCol}66`);
  halo.addColorStop(0.68, `${baseCol}18`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = (0.28 + energyBoost * 0.22) * breath;
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(p.x, p.y, outerR, 0, Math.PI * 2);
  ctx.fill();

  // 2. Subtle crisp orbital aura ring when charged (flip charge or dash ready in motion)
  if (hasFlipCharge || p.inZeroG || p.dashTimer > 0) {
    const ringCol = hasFlipCharge ? '#c08bff' : baseCol;
    const rx = 25 + Math.sin(timeSec * 5 + p.playerIndex) * 2;
    const ry = 8 + Math.cos(timeSec * 5 + p.playerIndex) * 1.2;
    ctx.globalAlpha = (hasFlipCharge ? 0.34 : 0.22) * breath;
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + p.gravDir * 15, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 3. Living micro-motes drifting softly around Nova's aura
  const moteCount = p.dashTimer > 0 || p.inZeroG ? 5 : 3;
  for (let i = 0; i < moteCount; i++) {
    const ang = timeSec * (1.7 + i * 0.35) + i * ((Math.PI * 2) / moteCount) + p.playerIndex * 2.1;
    const rad = 21 + Math.sin(timeSec * 3.1 + i * 2.4) * 5;
    const mx = p.x + Math.cos(ang) * rad;
    const my = p.y + Math.sin(ang * 0.9) * (rad * 0.72) - p.gravDir * ((timeSec * 12 + i * 9) % 14 - 7);
    const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(timeSec * 4.5 + i * 1.9));
    ctx.globalAlpha = (0.38 + energyBoost * 0.25) * twinkle;
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : baseCol;
    ctx.beginPath();
    ctx.arc(mx, my, 1.3 + twinkle * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
