// The words of a cutscene, whatever style they are shown in.

/** Lines made only of dots, ellipses and spaces are shown at once (as "…" bubbles). */
export const isWordless = (text: string) => /^[\s.…]+$/.test(text);

const GLITCH_GLYPHS = '▓▒░#%&@$¤';
export const randomGlyph = () => GLITCH_GLYPHS[Math.floor(Math.random() * GLITCH_GLYPHS.length)];

/** Perigee's text while it types: the last three letters flicker as random glyphs. */
export function scrambleTail(text: string, typedLen: number, typing: boolean): string {
  const shown = text.slice(0, typedLen);
  if (!typing) return shown;
  const n = Math.min(3, shown.length);
  let tail = '';
  for (let i = 0; i < n; i++) tail += /\s/.test(shown[shown.length - n + i]) ? ' ' : randomGlyph();
  return shown.slice(0, shown.length - n) + tail;
}
