// Conducteur Tesla: while Nova rides a wire she IS the current. Her body is not drawn, only the
// electricity: a bright spark with crackling forks, and a crackling trail along the wire. She
// dissolves into it at the node where she enters, and reforms from it where she leaves.
// Plain helpers, called from drawPlayerLayer (worldPass.ts); not attached to the renderer.

import type { GameSimulation, PlayerState } from '../simulation';
import { tintOf } from './players';

/** How long Nova takes to reform after leaving a wire (s). */
export const TESLA_REFORM_TIME = 0.26;
/** How long the dissolve ring lasts at the entry node (s). */
const TESLA_DISSOLVE_TIME = 0.2;

const CORE = '#ffffff';
const GLOW = '56, 249, 215';
const ARC = '#a5f3fc';

interface FormState {
  surfing: boolean;
  enterT: number;
  enterX: number;
  enterY: number;
  exitT: number;
}

const states = new WeakMap<PlayerState, FormState>();

/** Follows a player going into and out of a wire (call once per frame, before drawing them). */
export function updateTeslaForm(sim: GameSimulation, p: PlayerState = sim.player): FormState {
  let s = states.get(p);
  if (!s) {
    s = { surfing: false, enterT: -1e9, enterX: 0, enterY: 0, exitT: -1e9 };
    states.set(p, s);
  }
  const now = sim.worldTime;
  // The clock restarts when a level loads: forget transitions "from the future".
  if (s.enterT > now) s.enterT = -1e9;
  if (s.exitT > now) s.exitT = -1e9;
  const ts = p.teslaSurf !== undefined ? p.teslaSurf : sim.teslaSurf;
  const surfing = ts !== null;
  if (surfing && !s.surfing) {
    s.enterT = now;
    s.enterX = p.x;
    s.enterY = p.y;
  } else if (!surfing && s.surfing) {
    s.exitT = now;
  }
  s.surfing = surfing;
  return s;
}

/** 0 → 1 while Nova reforms after a wire, 1 when she is whole. */
export function teslaReformProgress(sim: GameSimulation, s: FormState, p: PlayerState = sim.player): number {
  const ts = p.teslaSurf !== undefined ? p.teslaSurf : sim.teslaSurf;
  if (ts) return 0;
  const k = (sim.worldTime - s.exitT) / TESLA_REFORM_TIME;
  return k >= 1 || k < 0 ? 1 : k;
}

/** Small deterministic noise: arcs re-shape 30 times a second instead of every frame. */
function noise(seed: number): number {
  const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

/** A jagged bolt from (x0, y0) to (x1, y1). */
function bolt(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, seed: number, amp: number, steps = 5): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  c.moveTo(x0, y0);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const off = (noise(seed + i * 7.3) - 0.5) * 2 * amp * Math.sin(Math.PI * t);
    c.lineTo(x0 + dx * t + nx * off, y0 + dy * t + ny * off);
  }
  c.lineTo(x1, y1);
}

/** Nova as electricity, riding the wire. */
export function drawTeslaCurrent(c: CanvasRenderingContext2D, sim: GameSimulation, s: FormState, p: PlayerState = sim.player): void {
  const ts = p.teslaSurf !== undefined ? p.teslaSurf : sim.teslaSurf;
  if (!ts) return;
  const time = sim.worldTime;
  const tick = Math.floor(time * 30);
  const isMp = (sim.players?.length ?? 1) > 1;
  const mpTint = isMp ? tintOf(p) : ARC;

  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';

  // Dissolve ring closing on the entry node.
  const sinceEnter = time - s.enterT;
  if (sinceEnter >= 0 && sinceEnter < TESLA_DISSOLVE_TIME) {
    const k = sinceEnter / TESLA_DISSOLVE_TIME;
    c.globalAlpha = 1 - k;
    c.strokeStyle = mpTint;
    c.lineWidth = 3 * (1 - k) + 1;
    c.beginPath();
    c.arc(s.enterX, s.enterY, 46 * (1 - k) + 6, 0, Math.PI * 2);
    c.stroke();
  }

  c.globalCompositeOperation = 'lighter';

  // Trail along the wire: a soft glow, then two bright strands crackling around it.
  const trail = ts.trail;
  if (trail.length >= 2) {
    c.globalAlpha = sim.players.length > 1 ? 0.35 : 1;
    c.strokeStyle = sim.players.length > 1 ? tintOf(p) : `rgba(${GLOW}, 0.28)`;
    c.lineWidth = 14;
    c.beginPath();
    c.moveTo(trail[0].x, trail[0].y);
    for (let i = 1; i < trail.length; i++) c.lineTo(trail[i].x, trail[i].y);
    c.stroke();
    for (let strand = 0; strand < 2; strand++) {
      c.strokeStyle = strand === 0 ? CORE : mpTint;
      c.lineWidth = strand === 0 ? 2.4 : 1.6;
      c.beginPath();
      for (let i = 0; i < trail.length - 1; i++) {
        const a = trail[i];
        const b = trail[i + 1];
        const fade = 1 - i / trail.length;
        c.globalAlpha = 0.95 * fade;
        if (i === 0) c.moveTo(a.x, a.y);
        bolt(c, a.x, a.y, b.x, b.y, tick * 13 + i * 3.1 + strand * 50, 7 * fade, 3);
      }
      c.stroke();
    }
  }

  // The spark: a glow stretched along the wire, a white core, and forks crackling out of it.
  const dirAng = Math.atan2(ts.dirY, ts.dirX);
  c.globalAlpha = 1;
  c.save();
  c.translate(p.x, p.y);
  c.rotate(dirAng);
  c.scale(1.45, 0.85);
  const glow = c.createRadialGradient(0, 0, 1, 0, 0, 30);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  glow.addColorStop(0.35, sim.players.length > 1 ? tintOf(p) : `rgba(${GLOW}, 0.75)`);
  glow.addColorStop(1, 'rgba(56, 249, 215, 0)');
  c.fillStyle = glow;
  c.beginPath();
  c.arc(0, 0, 30, 0, Math.PI * 2);
  c.fill();
  c.restore();

  const pulse = 0.8 + 0.2 * Math.sin(time * 38);
  c.fillStyle = CORE;
  c.beginPath();
  c.arc(p.x, p.y, 5.5 * pulse, 0, Math.PI * 2);
  c.fill();

  c.strokeStyle = mpTint;
  c.lineWidth = 1.6;
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const ang = noise(tick * 3.7 + i * 11) * Math.PI * 2;
    const len = 14 + noise(tick * 5.1 + i * 17) * 16;
    bolt(c, p.x, p.y, p.x + Math.cos(ang) * len, p.y + Math.sin(ang) * len, tick * 9 + i * 23, 5, 4);
  }
  c.stroke();
  c.restore();
}

/**
 * Nova reforming from the current after a wire: arcs converge on her while her electric silhouette
 * fades into her body. `drawBody(alpha, tint)` draws her (tint = a flat silhouette colour).
 */
export function drawTeslaReform(
  c: CanvasRenderingContext2D,
  sim: GameSimulation,
  k: number,
  drawBody: (alpha: number, tint?: string) => void,
  p: PlayerState = sim.player
): void {
  const tick = Math.floor(sim.worldTime * 30);
  const ease = k * k * (3 - 2 * k);
  const arcCol = sim.players.length > 1 ? tintOf(p) : ARC;
  drawBody(ease);
  // The electric silhouette, flickering out.
  const flicker = tick % 2 === 0 ? 1 : 0.65;
  drawBody((1 - ease) * 0.95 * flicker, arcCol);

  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = arcCol;
  c.lineWidth = 1.8;
  c.globalAlpha = 1 - ease;
  const reach = 12 + 44 * (1 - ease);
  c.beginPath();
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2 + noise(tick + i) * 0.8;
    bolt(c, p.x + Math.cos(ang) * reach, p.y + Math.sin(ang) * reach, p.x, p.y, tick * 7 + i * 19, 6, 4);
  }
  c.stroke();
  c.restore();
}
