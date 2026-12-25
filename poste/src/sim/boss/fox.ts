// Rousse, the first time. Not written yet: it lets him through.
import { win } from './hit.ts';
import type { Rules } from './index.ts';

export const fox: Rules = { fresh: (p) => ({ state: 'wait', x: p.cols * 0.7, y: p.floor }), step(b, h) { if (b.t > 1.5) win(b, h); } };
