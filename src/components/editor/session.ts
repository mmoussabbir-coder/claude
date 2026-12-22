// What the editor remembers while a room is being tried: the screen closes to play, and one comes back to the same
// room, the same view, the same block in hand, and with everything still there to undo.

import type { EditorHistory } from '../../game/editorLogic';
import type { Clip } from '../../game/editorSelection';
import { serializeLevelJson } from '../../game/levelSchema';
import type { EditorTool, LevelData, PaletteCategory } from '../../game/types';

export interface EditorSession {
  roomId: string;
  history: EditorHistory;
  cam: { x: number; y: number };
  zoom: number;
  tool: EditorTool;
  category: PaletteCategory;
  selectedId: string;
  recentIds: string[];
  settingsOpen: boolean;
}

let last: EditorSession | null = null;
export const keepSession = (session: EditorSession): void => void (last = session);
export const lastSession = (): EditorSession | null => last;

/** The history to go on with: the kept one when the room is as it was left. */
export function historyFor(level: LevelData): EditorHistory | null {
  if (!last || last.roomId !== level.id) return null;
  return serializeLevelJson(last.history.present) === serializeLevelJson(level) ? last.history : null;
}

/** What was copied stays in hand from one room to the next. */
let copied: Clip | null = null;
export const setCopied = (clip: Clip): void => void (copied = clip);
export const getCopied = (): Clip | null => copied;
