import type { ImageQuality } from './fluidity';
import { mirrorSaveToPlatform } from './platform';

const SETTINGS_KEY = 'gravity_protocol_settings_v1';
const ONBOARDED_KEY = 'gravity_protocol_onboarded_v1';

export type SpeedrunTimerMode = 'off' | 'chapter' | 'full';

export type BindableGameAction =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'jump'
  | 'dash'
  | 'flip'
  | 'interact'
  | 'respawn'
  | 'map'
  | 'pause'
  | 'mute';

export const BINDABLE_ACTIONS: BindableGameAction[] = [
  'left',
  'right',
  'up',
  'down',
  'jump',
  'dash',
  'flip',
  'interact',
  'respawn',
  'map',
  'pause',
  'mute',
];

export interface AssistConfig {
  enabled: boolean;
  /** 50 to 100 (%). */
  gameSpeedPct: number;
  infiniteDash: boolean;
  infiniteFlip: boolean;
  invincible: boolean;
}

export interface UserSettings {
  screenShake: boolean;
  /** How fine the picture is: see fluidity.ts. */
  imageQuality: ImageQuality;
  /** Images a second, in the corner of the screen. */
  showPace: boolean;
  reduceFlashes: boolean;
  minimap: boolean;
  vibration: boolean;
  speedrunTimer: SpeedrunTimerMode;
  showGhost: boolean;
  gamepadScheme: 'auto' | 'precision' | 'classic';
  assist: AssistConfig;
  keyOverrides: Partial<Record<BindableGameAction, string>>;
  padOverrides: Partial<Record<BindableGameAction, number>>;
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  screenShake: true,
  imageQuality: 'auto',
  showPace: false,
  reduceFlashes: false,
  minimap: true,
  vibration: true,
  speedrunTimer: 'off',
  showGhost: true,
  gamepadScheme: 'auto',
  assist: {
    enabled: false,
    gameSpeedPct: 100,
    infiniteDash: false,
    infiniteFlip: false,
    invincible: false,
  },
  keyOverrides: {},
  padOverrides: {},
};

export function clampGameSpeedPct(pct: number): number {
  if (!Number.isFinite(pct)) return 100;
  const rounded = Math.round(pct / 5) * 5;
  return Math.max(50, Math.min(100, rounded));
}

export function sanitizeUserSettings(raw: Partial<UserSettings> | null | undefined): UserSettings {
  const src = raw ?? {};
  const assistSrc = src.assist ?? ({} as Partial<AssistConfig>);
  const keyOverrides: Partial<Record<BindableGameAction, string>> = {};
  if (src.keyOverrides && typeof src.keyOverrides === 'object') {
    for (const act of BINDABLE_ACTIONS) {
      const code = src.keyOverrides[act];
      if (typeof code === 'string' && code.length > 0 && code.length <= 32) {
        keyOverrides[act] = code;
      }
    }
  }
  const padOverrides: Partial<Record<BindableGameAction, number>> = {};
  if (src.padOverrides && typeof src.padOverrides === 'object') {
    for (const act of BINDABLE_ACTIONS) {
      const idx = src.padOverrides[act];
      if (typeof idx === 'number' && Number.isInteger(idx) && idx >= 0 && idx < 16) {
        padOverrides[act] = idx;
      }
    }
  }
  const speedrunTimer: SpeedrunTimerMode =
    src.speedrunTimer === 'chapter' || src.speedrunTimer === 'full' ? src.speedrunTimer : 'off';
  const gamepadScheme: UserSettings['gamepadScheme'] =
    src.gamepadScheme === 'precision' || src.gamepadScheme === 'classic' ? src.gamepadScheme : 'auto';

  return {
    screenShake: src.screenShake !== false,
    imageQuality: src.imageQuality === 'fine' || src.imageQuality === 'light' ? src.imageQuality : 'auto',
    showPace: Boolean(src.showPace),
    reduceFlashes: Boolean(src.reduceFlashes),
    minimap: src.minimap !== false,
    vibration: src.vibration !== false,
    speedrunTimer,
    showGhost: src.showGhost !== false,
    gamepadScheme,
    assist: {
      enabled: Boolean(assistSrc.enabled),
      gameSpeedPct: clampGameSpeedPct(typeof assistSrc.gameSpeedPct === 'number' ? assistSrc.gameSpeedPct : 100),
      infiniteDash: Boolean(assistSrc.infiniteDash),
      infiniteFlip: Boolean(assistSrc.infiniteFlip),
      invincible: Boolean(assistSrc.invincible),
    },
    keyOverrides,
    padOverrides,
  };
}

export function loadUserSettings(): UserSettings {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) return sanitizeUserSettings(JSON.parse(raw) as Partial<UserSettings>);
    }
  } catch {
    // Ignore storage read errors
  }
  return sanitizeUserSettings(DEFAULT_USER_SETTINGS);
}

export function saveUserSettings(settings: UserSettings): UserSettings {
  const clean = sanitizeUserSettings(settings);
  try {
    if (typeof localStorage !== 'undefined') {
      const json = JSON.stringify(clean);
      localStorage.setItem(SETTINGS_KEY, json);
      mirrorSaveToPlatform(SETTINGS_KEY, json);
    }
  } catch {
    // Ignore quota errors
  }
  return clean;
}

export function isAssistActive(assist: AssistConfig): boolean {
  return (
    assist.enabled &&
    (assist.gameSpeedPct < 100 || assist.infiniteDash || assist.infiniteFlip || assist.invincible)
  );
}

export function isOnboarded(): boolean {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(ONBOARDED_KEY) === '1';
    }
  } catch {
    // Ignore storage read errors
  }
  return true;
}

export function markOnboarded(value = true): void {
  try {
    if (typeof localStorage !== 'undefined') {
      const v = value ? '1' : '0';
      localStorage.setItem(ONBOARDED_KEY, v);
      mirrorSaveToPlatform(ONBOARDED_KEY, v);
    }
  } catch {
    // Ignore quota errors
  }
}
