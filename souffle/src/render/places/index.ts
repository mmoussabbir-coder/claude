// Which place each room is in.
import type { RoomSpec } from '../../core/types.ts';
import type { Place } from '../index';
import { Ground } from './ground';
import { meltingHall } from './melting';

type Maker = (G: Ground) => Place;
const melting: Maker = (G) => meltingHall(G.cols, G.rows, G.seed, G.room.id === 'c1-14');

/** A room without a known place gets the melting hall. */
const PLACES: Record<string, Maker> = {
  'melting hall': melting,
};

export function placeFor(room: RoomSpec): Place {
  return (PLACES[room.place] ?? melting)(new Ground(room));
}
