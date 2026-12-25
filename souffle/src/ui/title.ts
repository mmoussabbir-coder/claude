// The title: the letters are pulled out of the fire one after the other, and cool down while she watches.
import type { Frame } from '../render/index.ts';
import { write } from './letters.ts';

export function drawTitle(f: Frame, lang: 'fr' | 'en', x: number, y: number, t: number): void {
  const [small, big] = lang === 'fr' ? ['LE DERNIER', 'SOUFFLE'] : ['THE LAST', 'BREATH'].map((s) => (s === 'THE LAST' ? 'LAST' : s));
  const rows = [[small, y - 2.95, 1.0, 0, 0xf0d2a0], [big, y, 2.3, 0.9, 0xa8e0dc]] as const;
  for (const [text, yy, size, wait, tint] of rows) {
    const go = (i: number) => t - wait - i * 0.16;
    write(f.glass, text, x, yy, 0.1, size, tint, (i) => { const g = go(i); const ember = 0.40 + 0.045 * Math.sin(t * 0.8 + i * 0.9) + 0.02 * Math.sin(t * 2.3 + i * 2.1); return ember + Math.max(0, 1 - Math.max(0, g - 0.5) / 3.4) * (0.86 - ember); }, (i) => Math.max(0, Math.min(1, go(i) / 0.7)));
  }
}
/** When everything has been written. */
export const TITLE_DONE = 3.2;
