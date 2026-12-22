// The looks of the game, and which one a room wears.
// The campaign changes look with its story: a puppet that obeys (chapters 1 to 4), a copy that learns it is one
// of a series (5 to 8), a drawing in N-0's own notebook (9 to 12).

export type GameStyle = 'theatre' | 'affiche' | 'encre' | 'neon';

/** In the order the editor offers them. `neon` is the first look of the game, kept for the worlds made with it. */
export const GAME_STYLES: readonly GameStyle[] = ['theatre', 'affiche', 'encre', 'neon'];

export const isGameStyle = (v: unknown): v is GameStyle => GAME_STYLES.includes(v as GameStyle);

/** Campaign rooms are named pw_<letter><number>: one letter per chapter, in order. */
const CHAPTER_LETTERS = 'cdefghijklmn';

export function campaignStyle(roomId: string): GameStyle | null {
  const m = /^pw_([a-z])\d/.exec(roomId);
  const chapter = m ? CHAPTER_LETTERS.indexOf(m[1]) : -1;
  if (chapter < 0) return null;
  return chapter < 4 ? 'theatre' : chapter < 8 ? 'affiche' : 'encre';
}

/** The look of a room: its own choice, else its place in the story, else the first look of the game. */
export function styleOfRoom(room: { id: string; style?: GameStyle } | null | undefined): GameStyle {
  if (!room) return 'theatre';
  return room.style ?? campaignStyle(room.id) ?? 'neon';
}

/** The same room in another look. A room that goes back to the look it would have anyway keeps no mark of it. */
export function withStyle<T extends { id: string; style?: GameStyle }>(room: T, style: GameStyle): T {
  const { style: _was, ...bare } = room;
  return (styleOfRoom(bare) === style ? bare : { ...bare, style }) as T;
}
