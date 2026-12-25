// Which place each room is in.
import type { RoomSpec } from '../../core/types.ts';
import type { Place } from '../index';
import { meltingHall } from './melting';

export function placeFor(room: RoomSpec): Place {
  const rows = room.map.length, cols = Math.max(...room.map.map((r) => r.length));
  let seed = 7;
  for (const c of room.id) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  return meltingHall(cols, rows, seed);
}
