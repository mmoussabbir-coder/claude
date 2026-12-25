// Each chapter's own scenery: the digits 0 to 9 on its maps. Drawn once when the room opens; `glows` receives the lights that live: x, y, radius, colour, power.
import type { Pen } from '../pen.ts';
import type { Glow } from '../../play/show.ts';
import { decor as ch1 } from './ch1.ts';
import { decor as ch2 } from './ch2.ts';
import { decor as ch3 } from './ch3.ts';
import { decor as ch4 } from './ch4.ts';
import { decor as ch5 } from './ch5.ts';
import { decor as ch6 } from './ch6.ts';
import { decor as ch7 } from './ch7.ts';
import { decor as ch8 } from './ch8.ts';
export type Decor = (pen: Pen, kind: string, x: number, y: number, n: number, glows: Glow[]) => void;
export const DECOR: Decor[] = [ch1, ch2, ch3, ch4, ch5, ch6, ch7, ch8];
