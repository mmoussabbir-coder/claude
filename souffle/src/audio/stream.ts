// Music as it is needed: the players render their notes a few seconds before they are heard, into pages of sound, one set of pages a layer.
// Each page overlaps the next by a few milliseconds and the two crossfade, so that not one join can be heard, whatever the browser rounds.
import { type Layer } from './score/notation.ts';
import { section } from './score/index.ts';
import { type Played, lengthOf, perform, place } from './perform.ts';
import { hash } from './dsp/core.ts';

/** Seconds in one page, and how much two pages overlap. */
export const PAGE = 1.5, OVER = 0.005;
/** Players may begin this much before the first beat of a section. */
export const LEAD = 0.4;

export interface Page { layer: Layer; /** Frame of the context where it starts. */ at: number; l: Float32Array; r: Float32Array }

export class Stream {
  private readonly notes: (Played & { at: number })[] = [];
  private readonly pages = new Map<string, { layer: Layer; k: number; l: Float32Array; r: Float32Array }>();
  private readonly size: number; private readonly over: number;
  private k = 0;
  /** No note that starts before this frame can still be added. */
  private known: number;
  until = 0;
  constructor(readonly sr: number, readonly origin: number) { this.size = Math.round(PAGE * sr); this.over = Math.round(OVER * sr); this.known = origin; }

  add(id: string, seed: number, turn: number, at: number): void {
    const s = section(id, seed, turn);
    for (const p of perform(s, seed ^ hash(id))) this.notes.push({ ...p, at: Math.max(this.origin + this.k * this.size, Math.round(at + p.start * this.sr)) });
    this.notes.sort((a, b) => a.at - b.at);
    this.known = Math.round(at + (lengthOf(s) - LEAD) * this.sr);
  }
  /** One note, or the pages of one moment. Null: nothing to do for now. */
  step(): Page[] | 'busy' | null {
    const end = this.origin + (this.k + 1) * this.size + this.over;
    if (end - this.size > this.until) return null;
    const n = this.notes[0];
    if (n && n.at < end) {
      this.notes.shift();
      const a = n.render(this.sr), from = n.at - this.origin;
      for (let k = Math.floor((from - this.over) / this.size); k * this.size < from + a.length + 40; k++) if (k >= this.k) { const p = this.page(n.layer, k); place(p.l, p.r, a, from - k * this.size, n.pan, n.gain, this.sr); }
      return 'busy';
    }
    if (end > this.known) return null;
    const out: Page[] = [];
    for (const [key, p] of this.pages) if (p.k === this.k) {
      this.pages.delete(key);
      const { l, r } = p, o = this.over, N = this.size;
      for (let i = 0; i < o; i++) { const u = (i + 0.5) / o; if (this.k > 0) { l[i]! *= u; r[i]! *= u; } l[N + i]! *= 1 - u; r[N + i]! *= 1 - u; }
      out.push({ layer: p.layer, at: this.origin + this.k * N, l, r });
    }
    this.k++;
    return out;
  }
  private page(layer: Layer, k: number): { l: Float32Array; r: Float32Array } {
    const key = layer + k; let p = this.pages.get(key);
    if (!p) { p = { layer, k, l: new Float32Array(this.size + this.over), r: new Float32Array(this.size + this.over) }; this.pages.set(key, p); }
    return p;
  }
}
