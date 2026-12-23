// The memory of the drawn looks' sounds: each one is computed once (dsp.ts), a little before a piece or an effect
// needs it, in a worker when the browser gives one, and forgotten when it has not served for long.

import { doing } from '../../hitches';
import type { Rand } from './dsp';
import type { SoundOrder } from './dspWorker';
import { computeSound, recipeOf, type SoundId } from './recipes';

/** A sound to compute: `f` in Hz and `sec` in seconds, for those that have a pitch or a length. */
export interface Recipe {
  make: (sr: number, f: number, sec: number, rnd: Rand) => Float32Array;
  /** 0.5: computed at half the sample rate (dark sounds: half the memory, half the time). */
  rate?: 0.5 | 1;
}

interface Kept { buffer: AudioBuffer; bytes: number; used: number }

const LIMIT = 48e6;
/** Orders given to the worker at once: few, so that a sound that becomes urgent does not wait behind many. */
const IN_FLIGHT = 4;

const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export class SoundBank {
  private kept = new Map<string, Kept>();
  /** The sounds wanted: the first list first. */
  private readonly queues: SoundOrder[][] = [[], [], []];
  private waiting = new Set<string>();
  private worker: Worker | null = null;
  private flying = 0;
  private bytes = 0;
  private turn = 0;

  constructor(private readonly ctx: BaseAudioContext) {
    this.hire();
  }

  private hire(): void {
    if (typeof window === 'undefined' || typeof window.Worker === 'undefined') return;
    // Inlined: the desktop build runs from files, where a worker cannot be loaded by address.
    import('./dspWorker?worker&inline')
      .then(({ default: DspWorker }) => {
        const w = new DspWorker({ name: 'sound' });
        w.onmessage = ({ data }: MessageEvent<{ key: string; data: Float32Array<ArrayBuffer> }>) => {
          this.flying--;
          this.waiting.delete(data.key);
          if (!this.kept.has(data.key)) this.keep(data.key, data.data, recipeOf(data.key.split('|')[0]).rate ?? 1);
          this.work(0);
        };
        // No worker here after all (content policy…): the page computes, a little at a time.
        w.onerror = () => {
          this.worker = null;
          this.waiting.clear();
        };
        this.worker = w;
        this.work(0);
      })
      .catch(() => {});
  }

  get size(): { sounds: number; megabytes: number; waiting: number; worker: boolean } {
    return { sounds: this.kept.size, megabytes: this.bytes / 1e6, waiting: this.waiting.size, worker: this.worker !== null };
  }

  /** The sound, computed now if it has to be. */
  get(id: SoundId, f = 0, sec = 0, take = 0): AudioBuffer {
    const key = keyOf(id, f, sec, take);
    const old = this.kept.get(key);
    if (old) {
      old.used = ++this.turn;
      return old.buffer;
    }
    doing('son');
    return this.keep(key, computeSound(id, this.ctx.sampleRate, f, sec, take), recipeOf(id).rate ?? 1);
  }

  /** Asks for a sound that will serve soon. `rank` 0: as soon as possible … 2: when there is nothing better to do. */
  want(rank: 0 | 1 | 2, id: SoundId, f = 0, sec = 0, take = 0): string {
    const key = keyOf(id, f, sec, take);
    if (!this.kept.has(key) && !this.waiting.has(key)) {
      this.waiting.add(key);
      this.queues[rank].push({ key, id, sampleRate: this.ctx.sampleRate, f, sec, take });
    }
    return key;
  }

  has(key: string): boolean {
    return this.kept.has(key);
  }

  /** Has the wanted sounds computed: by the worker, else here for about `ms` milliseconds. */
  work(ms: number): void {
    const end = clock() + ms;
    for (;;) {
      if (this.worker ? this.flying >= IN_FLIGHT : clock() >= end) return;
      const o = this.queues.find((q) => q.length)?.shift();
      if (!o) return;
      if (this.kept.has(o.key)) this.waiting.delete(o.key);
      else if (this.worker) {
        this.flying++;
        this.worker.postMessage(o);
      } else {
        this.waiting.delete(o.key);
        this.get(o.id as SoundId, o.f, o.sec, o.take);
      }
    }
  }

  private keep(key: string, data: Float32Array, rate: number): AudioBuffer {
    const buffer = this.ctx.createBuffer(1, data.length, this.ctx.sampleRate * rate);
    buffer.getChannelData(0).set(data);
    const bytes = data.length * 4;
    this.kept.set(key, { buffer, bytes, used: ++this.turn });
    this.bytes += bytes;
    if (this.bytes > LIMIT) {
      // The ones that have waited longest go first; the sounds being played keep their own reference.
      for (const [k, s] of [...this.kept].sort((a, b) => a[1].used - b[1].used)) {
        if (this.bytes < LIMIT * 0.75 || k === key) break;
        this.kept.delete(k);
        this.bytes -= s.bytes;
      }
    }
    return buffer;
  }
}

function keyOf(id: string, f: number, sec: number, take: number): string {
  return `${id}|${f.toFixed(1)}|${sec.toFixed(1)}|${take}`;
}
