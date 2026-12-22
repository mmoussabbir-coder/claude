import type { GameStyle } from '../../style';
/** The looks with a sound of their own; `neon` keeps the first sound of the game (audio.ts). */
export type DrawnStyle = Exclude<GameStyle, 'neon'>;
