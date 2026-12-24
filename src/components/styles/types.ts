import type { PlayerMark } from '../../game/renderer/players';
import type { HudSnapshot } from '../../game/types';
import type { GamepadScheme, KeyboardLayout, PadFamily } from '../../game/controls';

/** What the HUD of one player shows, in any style. The ratios are charges, 0 to 1. */
export interface SoloHudProps {
  hud: HudSnapshot;
  padInfo: { family: PadFamily; scheme: GamepadScheme } | null;
  dashRatio: number;
  freezeRatio: number;
  slowRatio: number;
  hackRatio: number;
  slowKey: string;
  score: number;
  time: string;
  scorePop: boolean;
  shardPop: boolean;
  keyPop: boolean;
  healedIdx: number | null;
  /** Online: who she is among the others. It takes the place of the number of her copy, which would be read as hers. */
  me: PlayerMark | null;
}

export interface TitleScreenProps {
  activeLevelName: string;
  activeWorldName: string;
  activeWorldId: string;
  hasWorldSave: boolean;
  /** Number of the Nova that will be printed next. */
  copy: number;
  activeSaveName?: string | null;
  saveCount?: number;
  customCount: number;
  keyboardLayout: KeyboardLayout;
  gamepadName: string | null;
  onChangeKeyboardLayout: (layout: KeyboardLayout) => void;
  /** Developer mode shows the legacy chapter switcher and the world library details. */
  devMode: boolean;
  onSelectChapter: (chapter: 'world' | 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5') => void;
  onStartWorld: () => void;
  onNewWorld: () => void;
  /** Absent in the demo. */
  onOpenWorldStudio?: () => void;
  onOpenSectors: () => void;
  onOpenOptions: () => void;
  onOpenCouchPlay?: () => void;
  onOpenOnlinePlay?: () => void;
  onOpenShareCodes?: () => void;
  /** The version for friends: say what one thinks of the game. */
  onFeedback?: () => void;
  /** Present when the player has a save to pick a chapter from. */
  onOpenChapters?: () => void;
  /** La loge: costumes and encores. */
  onOpenDressing?: () => void;
  onOpenSaveSlots?: () => void;
}
