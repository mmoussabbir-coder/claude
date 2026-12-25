// What happens to the page itself: it is turned over, inked over, titled.

import type { GameSimulation } from '../../simulation';
import type { GravityRenderer } from '../../renderer';
import { getLang } from '../../i18n';
import { arcPts, HAND, INK, noise1, pageOf, PRINT, Rng, stroke, strokePath, WHITE, write, type Ctx, type Page, type Pt } from './ink';
import { twoFaces } from '../faces';
import { worldAnswers } from '../powers';
import { ENCRE_POWERS } from './powers';
import type { View } from './index';

const easeOut = (v: number) => 1 - (1 - v) ** 3;

/* ---------------------------------------------------------- turning it over */

const FLIP_TIME = 0.36;
const flipReach = (k: number, v: View) => 40 + (k * 0.7 + k * k * 0.3) * Math.hypot(v.w, v.h) * 0.95;

export function flipWipe(sim: GameSimulation, view: View): { x: number; y: number; k: number; around: (x: number, y: number, s: number, grow: number) => number[]; path: (c: Ctx, x: number, y: number, s: number, outside: boolean) => void } | null {
  let e = null as (typeof sim.fxEvents)[number] | null;
  for (const q of sim.fxEvents) if (q.kind === 'flip' && sim.worldTime - q.t0 < FLIP_TIME && sim.worldTime >= q.t0) e = q;
  if (!e) return null;
  const k = (sim.worldTime - e.t0) / FLIP_TIME;
  const R = flipReach(k, view);
  const seed = Math.floor(e.t0 * 1000) % 9999;
  const around = (x: number, y: number, s: number, grow: number): number[] => {
    const out: number[] = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const d = R * s * (1 + noise1(i * 0.6, seed) * 0.09) + grow;
      out.push(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    return out;
  };
  return {
    x: e.x,
    y: e.y,
    k,
    around,
    path: (c, x, y, s, outside) => {
      c.beginPath();
      if (outside) c.rect(-10, -10, c.canvas.width + 20, c.canvas.height + 20);
      // The two halves overlap a little: no seam through the black.
      const p = around(x, y, s, outside ? -1 : 1);
      for (let i = 0; i < p.length; i += 2) {
        if (i) c.lineTo(p[i], p[i + 1]);
        else c.moveTo(p[i], p[i + 1]);
      }
      c.closePath();
    },
  };
}

/* ----------------------------------------------------------- small effects */

export function drawEffects(rd: GravityRenderer, c: Ctx, sim: GameSimulation, p: Page, v: View): void {
  const now = sim.worldTime;
  // Turning over: the stroke of the front, and an arrow the way she now falls.
  for (const e of sim.fxEvents) {
    const age = now - e.t0;
    if (age < 0) continue;
    if (e.kind === 'flip' && age < FLIP_TIME && !twoFaces()) {
      // The edge of the page being turned: ticks of the pen, all thrown toward the new ground.
      const k = age / FLIP_TIME;
      const r = new Rng(Math.floor(e.t0 * 100));
      c.fillStyle = p.ink;
      c.beginPath();
      const R = flipReach(k, v);
      const n = Math.min(64, Math.round(R / 13));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + r.range(-0.03, 0.03);
        const d = R * r.range(0.93, 1.05);
        const x = e.x + Math.cos(a) * d;
        const y = e.y + Math.sin(a) * d;
        if (x < v.x || x > v.x + v.w || y < v.y - 80 || y > v.y + v.h + 80) continue;
        strokePath(c, [[x, y], [x, y + e.dir * r.range(40, 92)]], r.range(4, 9), r, { taper: 0.03, taperEnd: 0.85, wob: 0.8 });
      }
      c.fill();
    } else if (e.kind === 'crystal' && age < 0.3) {
      const k = easeOut(age / 0.3);
      const r = new Rng(Math.floor(e.t0 * 100));
      for (const [col, w] of [[INK, 7], [WHITE, 3.4]] as const) {
        c.fillStyle = col;
        c.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * 6.283 + 0.1;
          const a0 = 18 + k * 44;
          strokePath(c, [[e.x + Math.cos(a) * a0, e.y + Math.sin(a) * a0], [e.x + Math.cos(a) * (a0 + 26 * (1 - k) + 4), e.y + Math.sin(a) * (a0 + 26 * (1 - k) + 4)]], w * (1 - k * 0.7), r, { taper: 0.1, wob: 0 });
        }
        c.fill();
      }
    }
  }
  // Dust and splinters: specks flicked off the nib. No glow, no colour, and few of them.
  const quiet = sim.celesteRespawn !== null;
  if (!quiet) {
    c.fillStyle = p.far;
    c.beginPath();
    for (let i = 0; i < sim.particles.length; i += 2) {
      const q = sim.particles[i];
      if (!q.active || q.x < v.x || q.x > v.x + v.w || q.y < v.y || q.y > v.y + v.h) continue;
      const s = Math.max(0.8, q.size * 0.62 * (q.life / q.maxLife));
      c.moveTo(q.x + s, q.y);
      c.ellipse(q.x, q.y, s * 1.4, s, Math.atan2(q.vy, q.vx), 0, 7);
    }
    c.fill();
    c.fillStyle = INK;
    // Pieces of walls and of creatures: chips of ink.
    for (const b of [...sim.crackBreakAnims, ...sim.enemyDebris.map((d) => ({ ...d, size: Math.max(d.w, d.h) }))]) {
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.rot);
      const s = (b.size * Math.min(1, (b.life / b.maxLife) * 2)) / 2;
      c.beginPath();
      c.moveTo(-s, -s * 0.6);
      c.lineTo(s * 0.7, -s);
      c.lineTo(s, s * 0.5);
      c.lineTo(-s * 0.4, s * 0.9);
      c.fill();
      c.restore();
    }
  }
  worldAnswers(ENCRE_POWERS, c, sim);
  for (const pl of sim.players) {
    if (pl.flipDeniedTimer > 0) {
      const r = new Rng(3);
      const k = pl.flipDeniedTimer / 0.35;
      c.fillStyle = INK;
      c.beginPath();
      const y = pl.y - 58 * pl.gravDir;
      strokePath(c, [[pl.x - 8, y - 8], [pl.x + 8, y + 8]], 4 * k, r);
      strokePath(c, [[pl.x + 8, y - 8], [pl.x - 8, y + 8]], 4 * k, r);
      c.fill();
    }
  }
  for (const ft of sim.floatingTexts) {
    const k = Math.min(1, (ft.life / Math.max(0.01, ft.maxLife)) * 1.6);
    c.save();
    c.globalAlpha = k;
    c.translate(ft.x, ft.y);
    c.font = `24px ${PRINT}`;
    c.textAlign = 'center';
    c.lineJoin = 'round';
    c.strokeStyle = p.paper;
    c.lineWidth = 7;
    c.strokeText(ft.text, 0, 0);
    c.fillStyle = INK;
    c.fillText(ft.text, 0, 0);
    c.restore();
  }
  void rd;
}

/* ------------------------------------------------------------------ titles */

let lastTitle = '';
/** Zone the page last showed, to know when a chapter opens. */
let chapterZone = -1;
let chapterFrom = '';
let chapterT = -1e9;

export function drawBanner(c: Ctx, sim: GameSimulation, W: number, H: number): void {
  const sb = sim.sectorBanner;
  if (!sb) return;
  const [chapter, room] = sb.title.includes('—') ? sb.title.split('—').map((s) => s.trim()) : ['', sb.title];
  if (sb.title !== lastTitle) {
    lastTitle = sb.title;
    if (chapter && chapter !== chapterFrom) {
      chapterFrom = chapter;
      chapterT = sim.worldTime;
      chapterZone = sim.level.zone;
    }
  }
  const el = sb.maxTimer - sb.timer;
  const a = Math.min(1, el / 0.3);
  const out = Math.min(1, sb.timer / 0.35);
  if (chapterZone === sim.level.zone && sim.worldTime - chapterT < 3) return;
  const p = pageOf(sim.currentRegionId ?? sim.level.id, sim.level.zone);
  c.save();
  c.globalAlpha = out;
  c.font = `40px ${PRINT}`;
  const w = c.measureText(room).width + 60;
  const y = 28;
  const r = new Rng(room);
  // One loaded stroke of the brush, and the name left in reserve in it.
  stroke(c, [[W / 2 - w / 2, y + 3], [W / 2 - w / 2 + w * easeOut(a), y]], 52, INK, r, { taper: 0.02, taperEnd: 0.06, wob: 3, vary: 0.18 });
  c.beginPath();
  c.rect(W / 2 - w / 2, 0, w * easeOut(a), 90);
  c.clip();
  write(c, room, W / 2, y + 14, 40, p.paper, { font: PRINT, align: 'center', weight: 0 });
  c.restore();
  void H;
  void HAND;
  void getLang;
  void arcPts;
}

/* --------------------------------------------------------------- the return */

/** Only when the new draft stands far from the old one: the brush covers the page while it moves. */
export function drawRespawnWipe(c: Ctx, sim: GameSimulation, W: number, H: number): void {
  const cr = sim.celesteRespawn;
  if (!cr || Math.hypot(cr.targetX - cr.deathX, cr.targetY - cr.deathY) < W * 0.62) return;
  const f = Math.max(0, Math.min(1, cr.timer / Math.max(0.01, cr.duration)));
  const n = 7;
  const h = H / n;
  c.fillStyle = pageOf(sim.currentRegionId ?? sim.level.id, sim.level.zone).ink;
  for (let i = 0; i < n; i++) {
    const lag = (i % 2 ? 0.12 : 0) + i * 0.02;
    const cov = cr.phase === 'burst' ? Math.max(0, Math.min(1, (f - 0.35 - lag * 0.5) / 0.45)) : 1 - Math.max(0, Math.min(1, (f - lag) / 0.6));
    if (cov <= 0.01) continue;
    const y = i * h - 3;
    const right = (cr.phase === 'burst') === (i % 2 === 0);
    // The brush runs dry at its end: hairs of every length.
    const r = new Rng(i * 13 + 5);
    const L = (W + 340) * cov;
    const X = (d: number) => (right ? d : W - d);
    // Up to there it is plain; only its end is drawn hair by hair.
    const plain = Math.max(0, L - 470);
    if (plain > 0) c.fillRect(Math.min(X(0), X(plain)), y, plain, h + 9);
    const back = Math.max(0, plain - 1);
    c.beginPath();
    c.moveTo(X(back), y);
    for (let q = 0; q < h + 6; ) {
      const t = 2 + r.next() * 7;
      const e = L - r.next() ** 2 * 230;
      c.lineTo(X(e), y + q + t * 0.4);
      c.lineTo(X(e - 40 - r.next() * 190), y + q + t);
      q += t;
    }
    c.lineTo(X(back), y + h + 6);
    c.fill();
  }
}
