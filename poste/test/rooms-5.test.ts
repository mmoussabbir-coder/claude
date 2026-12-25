import { ROOMS } from '../src/rooms/index.ts';
import { prove } from './prove.ts';
prove(...ROOMS.filter((r) => r.id.startsWith('5-')).map((r) => r.id));
