// The three confrontations of the story: Fire Officer Falot and his hose, the Bill Poster and his bills, the Strikeout.
// Nobody is hit: she has to reach the marks, one after the other, while the room itself is being taken from her.
// What strikes stands on one side of the set only; the other side is a shelter, with its own trouble.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { TILE_SIZE as T, type PlacedEntity } from '../types';
import type { GameSimulation } from '../simulation';

export type DuelKind = 'falot' | 'colleur' | 'rature';
export const DUELS: readonly DuelKind[] = ['falot', 'colleur', 'rature'];

/** `side`: 0 in front, 1 behind, 2 on both sides. It warns until `at`, strikes until `end`. */
export type Strike =
  | { type: 'jet'; side: 0 | 1 | 2; at: number; end: number; t0: number; x: number; y: number; angle: number; turn: number; width: number }
  | { type: 'bill'; side: 0 | 1 | 2; at: number; end: number; t0: number; x: number; y: number; w: number; h: number; n: number }
  | { type: 'line'; side: 0 | 1 | 2; at: number; end: number; t0: number; x: number; y: number; angle: number; width: number }
  | { type: 'bucket'; side: 0 | 1 | 2; at: number; end: number; t0: number; x: number; y: number; vy: number };

export interface Mark { x: number; y: number; side: 0 | 1 | 2 }

export interface Duel {
  id: string;
  kind: DuelKind;
  left: number;
  right: number;
  top: number;
  bottom: number;
  marks: Mark[];
  /** Marks reached. Halfway through, a fall no longer takes everything back. */
  hits: number;
  kept: number;
  on: boolean;
  beaten: boolean;
  t0: number;
  /** When the last mark was reached. */
  hitT0: number;
  next: number;
  strikes: Strike[];
  /** Where the opponent is. */
  x: number;
  y: number;
  count: number;
  deaths: number;
}

const BODY = 17;

export function addDuel(this: GameSimulation, e: PlacedEntity): void {
  const reg = this.continuousRegions.find((r) => e.col >= r.localCol0 && e.col < r.localCol0 + r.cols && e.row >= r.localRow0 && e.row < r.localRow0 + r.rows);
  const left = (reg?.localCol0 ?? 0) * T;
  const top = (reg?.localRow0 ?? 0) * T;
  const right = left + (reg?.cols ?? this.level.cols) * T;
  const kind = DUELS.find((k) => k === e.duel) ?? 'falot';
  this.duels.push({
    id: e.id,
    kind,
    left,
    right,
    top,
    bottom: top + (reg?.rows ?? this.level.rows) * T,
    marks: (e.marks ?? []).map(([dc, dr, side]) => ({ x: (e.col + dc + 0.5) * T, y: (e.row + dr + 0.5) * T, side })),
    hits: 0,
    kept: 0,
    on: false,
    beaten: this.playedCutsceneIds.has(`duel_${kind}`),
    t0: 0,
    hitT0: -9,
    next: 0,
    strikes: [],
    x: (left + right) / 2,
    y: top + 3 * T,
    count: 0,
    deaths: 0,
  });
}

/** The mark to reach now. */
export const markOf = (d: Duel): Mark | null => (d.on && !d.beaten ? d.marks[d.hits] ?? null : null);

export function updateDuels(this: GameSimulation, dt: number): void {
  const now = this.worldTime;
  for (const d of this.duels) {
    if (d.beaten) continue;
    const inside = this.livingPlayers().filter((p) => p.x > d.left + T * 2.4 && p.x < d.right && p.y > d.top && p.y < d.bottom);
    if (d.on && (this.deaths !== d.deaths || !inside.length)) {
      d.on = false;
      d.strikes = [];
      d.hits = d.kept;
    }
    if (!inside.length || this.celesteRespawn) continue;
    if (!d.on) {
      d.on = true;
      d.t0 = now;
      d.deaths = this.deaths;
      d.next = now + 1.1;
      d.count = 0;
      this.audio?.alarmPing();
    }
    // Nobody leaves before the end.
    for (const p of inside)
      if (p.x > d.right - T * 1.6) {
        p.x = d.right - T * 1.6;
        p.vx = Math.min(0, p.vx);
      }
    const p = inside[Math.floor(now) % inside.length];
    move(d, p.x, p.y, now, dt);
    if (now >= d.next) attack(this, d, p, now);
    d.strikes = d.strikes.filter((s) => s.end > now);
    for (const s of d.strikes) {
      if (s.type === 'jet') {
        s.x = d.x;
        s.y = d.y;
        if (now > s.at) s.angle += s.turn * dt;
      }
      if (s.type === 'bucket' && now > s.at) {
        s.vy += 2300 * dt;
        s.y += s.vy * dt;
      }
      if (now - dt < s.at && now >= s.at) {
        this.trauma = Math.min(1, this.trauma + (s.type === 'bill' ? 0.42 : 0.24));
        if (s.type === 'jet') this.audio?.bossBeam();
        else this.audio?.bossSlam();
      }
      if (now < s.at) continue;
      for (const q of inside) if ((s.side === 2 || s.side === this.worldSide) && touches(s, q.x, q.y, now)) this.damagePlayer(true, q);
    }
    if (this.deaths !== d.deaths) continue;
    const m = markOf(d);
    if (m && inside.some((q) => Math.hypot(q.x - m.x, q.y - m.y) < 46) && (m.side === 2 || m.side === this.worldSide)) {
      d.hits++;
      d.hitT0 = now;
      if (d.hits * 2 >= d.marks.length) d.kept = Math.max(d.kept, Math.floor(d.marks.length / 2));
      // It staggers: time to breathe and look for the next one.
      d.strikes = [];
      d.next = now + 0.9;
      this.audio?.bossHit();
      this.addShockwave(m.x, m.y, 170, '#ffd23a', 480);
      this.spawnParticles(m.x, m.y, 26, '#ffd23a', 260, 0.6, 4, 0);
      this.trauma = Math.min(1, this.trauma + 0.5);
      for (const q of inside) q.airDashUsed = false;
      if (d.hits >= d.marks.length) {
        d.beaten = true;
        this.playedCutsceneIds.add(`duel_${d.kind}`);
        this.pendingCutsceneTrigger = `duel_${d.kind}`;
      }
    }
  }
}

/** The opponent keeps to the far side of the room from her. */
function move(d: Duel, px: number, py: number, now: number, dt: number): void {
  const mid = (d.left + d.right) / 2;
  const span = (d.right - d.left) / 2 - T * 5;
  let tx = mid;
  let ty = d.top + T * 3.2;
  if (d.kind === 'falot') tx = mid + (px < mid ? 1 : -1) * span * 0.8 + Math.sin(now * 0.9) * T;
  else if (d.kind === 'colleur') {
    tx = px < mid ? d.right - T * 4.2 : d.left + T * 4.2;
    ty = d.bottom - T * 3;
  } else {
    tx = px + Math.cos(now * 1.7) * T * 5;
    ty = py - T * 3 + Math.sin(now * 2.3) * T * 2;
  }
  const k = 1 - Math.exp(-dt * (d.kind === 'falot' ? 1.3 : 2.2));
  d.x += (tx - d.x) * k;
  d.y += (ty - d.y) * k;
}

function attack(sim: GameSimulation, d: Duel, p: { x: number; y: number; vx: number; vy: number }, now: number): void {
  const heat = d.hits / Math.max(1, d.marks.length - 1); // 0 at the start, 1 at the last mark
  const n = d.count++;
  // First it stands in front, then it learns to come from both sides.
  const side: 0 | 1 = heat < 0.34 ? 0 : (n % 2) as 0 | 1;
  const warn = 0.85 - heat * 0.25;
  if (d.kind === 'falot') {
    const angle = Math.atan2(p.y - d.y, p.x - d.x);
    const turn = (p.vx * (p.y - d.y) < 0 ? 1 : -1) * (p.y > d.y ? 1 : -1) * (0.16 + heat * 0.2);
    d.strikes.push({ type: 'jet', side, t0: now, at: now + warn, end: now + warn + 0.85, x: d.x, y: d.y, angle, turn, width: 26 });
    if (heat > 0.3) for (const k of [-1, 1]) d.strikes.push({ type: 'bucket', side: side ? 0 : 1, t0: now, at: now + 0.7, end: now + 2.2, x: p.x + k * T * (1.2 + (n % 3)), y: d.top + T * 2, vy: 0 });
    d.next = now + 2.5 - heat * 0.6;
  } else if (d.kind === 'colleur') {
    const wide = n % 3 === 2;
    const w = wide ? d.right - d.left - T * 2 : T * 5;
    const h = wide ? T * 2.6 : T * 6;
    const x = wide ? d.left + T : Math.max(d.left + T, Math.min(d.right - T - w, p.x - w / 2 + Math.sign(p.vx) * T * 1.2));
    const y = Math.max(d.top + T, Math.min(d.bottom - T * 2 - h, p.y - h / 2));
    d.strikes.push({ type: 'bill', side, t0: now, at: now + warn + 0.1, end: now + warn + 0.45, x, y, w, h, n });
    if (heat > 0.55 && !wide) d.strikes.push({ type: 'bill', side: side ? 0 : 1, t0: now, at: now + warn + 0.5, end: now + warn + 0.85, x: Math.max(d.left + T, Math.min(d.right - T - w, x + (n % 2 ? 1 : -1) * T * 4)), y, w, h, n: n + 1 });
    d.next = now + 2.1 - heat * 0.55;
  } else {
    // Struck out: a line through her, then another, across.
    const a0 = [0.12, -0.5, 1.45, 0.7, -0.15, -1.1][n % 6];
    const lines = heat < 0.3 ? 1 : heat < 0.75 ? 2 : 3;
    for (let i = 0; i < lines; i++) d.strikes.push({ type: 'line', side: i === 0 ? side : (i % 2 ? side : side ? 0 : 1) as 0 | 1, t0: now + i * 0.22, at: now + warn + i * 0.22, end: now + warn + i * 0.22 + 0.42, x: p.x + p.vx * 0.12 * i, y: p.y + i * 12, angle: a0 + i * 1.15, width: 24 });
    d.next = now + 1.95 - heat * 0.45;
  }
  void sim;
}

/** How far a jet or a line reaches: across any room. */
export const REACH = 34 * T;

function touches(s: Strike, x: number, y: number, now: number): boolean {
  if (s.type === 'bill') return now < s.at + 0.16 && x > s.x - BODY + 6 && x < s.x + s.w + BODY - 6 && y > s.y - BODY && y < s.y + s.h + BODY;
  if (s.type === 'bucket') return Math.abs(x - s.x) < 34 && Math.abs(y - s.y) < 34;
  const dx = x - s.x;
  const dy = y - s.y;
  const c = Math.cos(s.angle);
  const n = Math.sin(s.angle);
  const along = dx * c + dy * n;
  if (s.type === 'jet' && (along < 0 || along > REACH * Math.min(1, (now - s.at) / 0.16))) return false;
  return Math.abs(-dx * n + dy * c) < s.width / 2 + BODY - 5;
}
