import type { GravityDir } from './types';

export const GHOSTS_STORAGE_KEY = 'gravity_protocol_ghosts_v1';
export const GHOST_SAMPLE_HZ = 20;
const SAMPLE_INTERVAL = 1 / GHOST_SAMPLE_HZ;

export interface GhostSample {
  /** Time in seconds since run start. */
  t: number;
  x: number;
  y: number;
  facing: 1 | -1;
  gravDir: GravityDir;
  dashing: boolean;
}

export interface ChapterGhostRun {
  chapterIndex: number;
  totalTime: number;
  samples: GhostSample[];
  updatedAt: number;
}

export interface GhostPose {
  x: number;
  y: number;
  facing: 1 | -1;
  gravDir: GravityDir;
  dashing: boolean;
  totalTime: number;
}

export class GhostRecorder {
  public readonly chapterIndex: number;
  public samples: GhostSample[] = [];
  private nextSampleAt = 0;

  constructor(chapterIndex: number) {
    this.chapterIndex = chapterIndex;
  }

  public reset(): void {
    this.samples = [];
    this.nextSampleAt = 0;
  }

  public record(t: number, x: number, y: number, facing: 1 | -1, gravDir: GravityDir, dashing: boolean): void {
    if (t < this.nextSampleAt && this.samples.length > 0) return;
    this.nextSampleAt = t + SAMPLE_INTERVAL;
    // Cap samples at ~15 minutes at 20Hz (18,000 samples) to keep storage compact.
    if (this.samples.length >= 18000) return;
    this.samples.push({
      t: Math.round(t * 1000) / 1000,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      facing,
      gravDir,
      dashing,
    });
  }
}

export function interpolateGhostPose(run: ChapterGhostRun | null | undefined, t: number): GhostPose | null {
  if (!run || !Array.isArray(run.samples) || run.samples.length === 0) return null;
  const s = run.samples;
  if (t <= s[0].t) {
    return {
      x: s[0].x,
      y: s[0].y,
      facing: s[0].facing,
      gravDir: s[0].gravDir,
      dashing: s[0].dashing,
      totalTime: run.totalTime,
    };
  }
  const last = s[s.length - 1];
  if (t >= last.t) {
    return {
      x: last.x,
      y: last.y,
      facing: last.facing,
      gravDir: last.gravDir,
      dashing: false,
      totalTime: run.totalTime,
    };
  }

  // Binary search for segment [lo, lo+1] surrounding t
  let lo = 0;
  let hi = s.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (s[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const a = s[lo];
  const b = s[hi];
  const span = b.t - a.t;
  const u = span > 1e-4 ? Math.max(0, Math.min(1, (t - a.t) / span)) : 0;
  return {
    x: a.x + (b.x - a.x) * u,
    y: a.y + (b.y - a.y) * u,
    facing: u < 0.5 ? a.facing : b.facing,
    gravDir: u < 0.5 ? a.gravDir : b.gravDir,
    dashing: a.dashing || b.dashing,
    totalTime: run.totalTime,
  };
}

/** Finds the closest ghost sample near (px, py) and returns (curTime - ghostTimeAtLocation). */
export function nearestGhostTimeDiff(
  run: ChapterGhostRun | null | undefined,
  curTime: number,
  px: number,
  py: number
): number | null {
  if (!run || !Array.isArray(run.samples) || run.samples.length === 0) return null;
  let bestDistSq = 220 * 220;
  let bestT: number | null = null;
  for (let i = 0; i < run.samples.length; i++) {
    const s = run.samples[i];
    const dx = s.x - px;
    const dy = s.y - py;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestT = s.t;
    }
  }
  return bestT === null ? null : curTime - bestT;
}

export function loadGhostRuns(): Record<number, ChapterGhostRun> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(GHOSTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, ChapterGhostRun>;
    const out: Record<number, ChapterGhostRun> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const idx = Number(k);
      if (Number.isInteger(idx) && v && Array.isArray(v.samples) && typeof v.totalTime === 'number') {
        out[idx] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveBestGhostRun(chapterIndex: number, totalTime: number, samples: GhostSample[]): boolean {
  if (samples.length < 2 || totalTime <= 0) return false;
  try {
    if (typeof localStorage === 'undefined') return false;
    const all = loadGhostRuns();
    const existing = all[chapterIndex];
    if (existing && existing.totalTime <= totalTime) return false;
    all[chapterIndex] = {
      chapterIndex,
      totalTime,
      samples,
      updatedAt: Date.now(),
    };
    localStorage.setItem(GHOSTS_STORAGE_KEY, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}
