import type { RoomSpec } from '../core/types.ts';
import { CHAPTER1 } from './chapter1.ts';

export const ROOMS: RoomSpec[] = [...CHAPTER1];
export const FIRST_ROOM = 'c1-01';
export { NOTES, type Note } from './notes.ts';
