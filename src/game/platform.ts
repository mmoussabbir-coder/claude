// Unified Platform Bridge: runs seamlessly in Browser (dev/web) and Electron + Steamworks (Steam release).
// Handles app-data / Steam Cloud save hydration & mirroring, display settings, focus-loss pause hooks,
// and Steam + local achievement unlocking without ever disturbing existing gravity_protocol_* localStorage keys.

export type DisplayResolution = 'native' | '1920x1080' | '1280x800' | '1280x720';

export interface DisplaySettings {
  fullscreen: boolean;
  resolution: DisplayResolution;
  vsync: boolean;
  pauseOnBlur: boolean;
}

export interface PlatformBridgeAPI {
  isElectron?: boolean;
  getPlatformInfo?: () => Promise<{
    isElectron: boolean;
    steam: { available: boolean; appId: number; steamId: string | null; personaName: string | null; isSteamDeck: boolean };
    userDataPath: string;
  }>;
  getDisplay?: () => Promise<DisplaySettings>;
  setDisplay?: (prefs: Partial<DisplaySettings>) => Promise<DisplaySettings>;
  readSave?: (key: string) => Promise<string | null>;
  writeSave?: (key: string, content: string) => Promise<boolean>;
  deleteSave?: (key: string) => Promise<boolean>;
  listSaves?: () => Promise<Record<string, string>>;
  unlockAchievement?: (id: string) => Promise<boolean>;
  openSteamOverlay?: (dialog?: string) => Promise<boolean>;
  quit?: () => Promise<void>;
  onWindowBlur?: (cb: () => void) => () => void;
}

export type AchievementId =
  | 'ACH_FIRST_FLIP'
  | 'ACH_FIRST_SHARD'
  | 'ACH_CH1_CLEAR'
  | 'ACH_CH2_CLEAR'
  | 'ACH_CH3_CLEAR'
  | 'ACH_CH4_CLEAR'
  | 'ACH_CH5_CLEAR'
  | 'ACH_CH6_CLEAR'
  | 'ACH_CH7_CLEAR'
  | 'ACH_CH8_CLEAR'
  | 'ACH_CH9_CLEAR'
  | 'ACH_CH10_CLEAR'
  | 'ACH_CH11_CLEAR'
  | 'ACH_FINALE_CLEAR'
  | 'ACH_LIGHTS_OUT'
  | 'ACH_STAY_LIT'
  | 'ACH_CARDS'
  | 'ACH_WORLD_ARCHITECT';

export interface AchievementDef {
  id: AchievementId;
  title: { fr: string; en: string };
  description: { fr: string; en: string };
}

export const ACHIEVEMENTS: Record<AchievementId, AchievementDef> = {
  ACH_FIRST_FLIP: {
    id: 'ACH_FIRST_FLIP',
    title: { fr: 'L’envers du décor', en: 'Behind the Set' },
    description: { fr: 'Passer derrière le décor pour la première fois.', en: 'Step behind the set for the first time.' },
  },
  ACH_FIRST_SHARD: {
    id: 'ACH_FIRST_SHARD',
    title: { fr: 'Un billet pour ce soir', en: 'A Ticket for Tonight' },
    description: { fr: 'Ramasser ton premier billet.', en: 'Pick up your first ticket.' },
  },
  ACH_CH1_CLEAR: {
    id: 'ACH_CH1_CLEAR',
    title: { fr: 'Juste pour ce soir', en: 'Only for Tonight' },
    description: { fr: 'Terminer la 29e représentation.', en: 'Finish the 29th performance.' },
  },
  ACH_CH2_CLEAR: {
    id: 'ACH_CH2_CLEAR',
    title: { fr: 'Deux doigts de trop', en: 'Two Fingers Too Long' },
    description: { fr: 'Terminer la 30e représentation.', en: 'Finish the 30th performance.' },
  },
  ACH_CH3_CLEAR: {
    id: 'ACH_CH3_CLEAR',
    title: { fr: 'Article 40', en: 'Article 40' },
    description: { fr: 'Terminer la 31e représentation.', en: 'Finish the 31st performance.' },
  },
  ACH_CH4_CLEAR: {
    id: 'ACH_CH4_CLEAR',
    title: { fr: 'Prendre l’air', en: 'Fresh Air' },
    description: { fr: 'Battre le brigadier Falot et sortir.', en: 'Beat Falot the fireman and get out.' },
  },
  ACH_CH5_CLEAR: {
    id: 'ACH_CH5_CLEAR',
    title: { fr: 'Fausse alerte', en: 'False Alarm' },
    description: { fr: 'Terminer la 33e représentation.', en: 'Finish the 33rd performance.' },
  },
  ACH_CH6_CLEAR: {
    id: 'ACH_CH6_CLEAR',
    title: { fr: 'L’ourlet', en: 'The Hem' },
    description: { fr: 'Terminer la 34e représentation.', en: 'Finish the 34th performance.' },
  },
  ACH_CH7_CLEAR: {
    id: 'ACH_CH7_CLEAR',
    title: { fr: '220 volts', en: '220 Volts' },
    description: { fr: 'Terminer la 35e représentation.', en: 'Finish the 35th performance.' },
  },
  ACH_CH8_CLEAR: {
    id: 'ACH_CH8_CLEAR',
    title: { fr: 'La servante', en: 'The Ghost Light' },
    description: { fr: 'Battre le Colleur.', en: 'Beat the Billposter.' },
  },
  ACH_CH9_CLEAR: {
    id: 'ACH_CH9_CLEAR',
    title: { fr: 'Lait, encre, chat', en: 'Milk, Ink, Cat' },
    description: { fr: 'Terminer la 37e représentation.', en: 'Finish the 37th performance.' },
  },
  ACH_CH10_CLEAR: {
    id: 'ACH_CH10_CLEAR',
    title: { fr: 'Le nom du chat', en: 'The Cat’s Name' },
    description: { fr: 'Terminer la 38e représentation.', en: 'Finish the 38th performance.' },
  },
  ACH_CH11_CLEAR: {
    id: 'ACH_CH11_CLEAR',
    title: { fr: 'Poser le stylo', en: 'Pen Down' },
    description: { fr: 'Battre la Rature.', en: 'Beat the Strikeout.' },
  },
  ACH_FINALE_CLEAR: {
    id: 'ACH_FINALE_CLEAR',
    title: { fr: 'Tenez la corde !', en: 'Hold the Rope!' },
    description: { fr: 'Terminer la 40e représentation.', en: 'Finish the 40th performance.' },
  },
  ACH_LIGHTS_OUT: {
    id: 'ACH_LIGHTS_OUT',
    title: { fr: 'La dernière personne éteint', en: 'Last One Out' },
    description: { fr: 'Prendre la porte de droite.', en: 'Take the door on the right.' },
  },
  ACH_STAY_LIT: {
    id: 'ACH_STAY_LIT',
    title: { fr: 'La 41e', en: 'The 41st' },
    description: { fr: 'Retourner sur scène.', en: 'Go back on stage.' },
  },
  ACH_CARDS: {
    id: 'ACH_CARDS',
    title: { fr: '23 h 10', en: '11:10 p.m.' },
    description: { fr: 'Trouver les douze cartes de S.', en: 'Find the twelve cards from S.' },
  },
  ACH_WORLD_ARCHITECT: {
    id: 'ACH_WORLD_ARCHITECT',
    title: { fr: 'Décorateur', en: 'Set Designer' },
    description: { fr: 'Sauvegarder un monde personnalisé dans l’Atelier.', en: 'Save a custom world in the Studio.' },
  },
};

const DISPLAY_SETTINGS_KEY = 'gravity_protocol_display_v1';
const ACHIEVEMENTS_KEY = 'gravity_protocol_achievements_v1';

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  fullscreen: false,
  resolution: 'native',
  vsync: true,
  pauseOnBlur: true,
};

function getBridge(): PlatformBridgeAPI | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { gravityPlatform?: PlatformBridgeAPI };
  return w.gravityPlatform ?? null;
}

export function isElectronEnv(): boolean {
  return Boolean(getBridge()?.isElectron);
}

export function isSteamDeckEnv(): boolean {
  if (typeof navigator !== 'undefined' && /SteamDeck|Valve/i.test(navigator.userAgent)) return true;
  if (typeof window !== 'undefined' && window.innerWidth === 1280 && window.innerHeight === 800 && isElectronEnv()) {
    return true;
  }
  return false;
}

export function loadDisplaySettings(): DisplaySettings {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(DISPLAY_SETTINGS_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<DisplaySettings>;
        return {
          fullscreen: typeof p.fullscreen === 'boolean' ? p.fullscreen : DEFAULT_DISPLAY_SETTINGS.fullscreen,
          resolution:
            p.resolution === '1920x1080' ||
            p.resolution === '1280x800' ||
            p.resolution === '1280x720' ||
            p.resolution === 'native'
              ? p.resolution
              : DEFAULT_DISPLAY_SETTINGS.resolution,
          vsync: typeof p.vsync === 'boolean' ? p.vsync : DEFAULT_DISPLAY_SETTINGS.vsync,
          pauseOnBlur: typeof p.pauseOnBlur === 'boolean' ? p.pauseOnBlur : DEFAULT_DISPLAY_SETTINGS.pauseOnBlur,
        };
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { ...DEFAULT_DISPLAY_SETTINGS };
}

/** Desktop program: the window decides (it starts in full screen, F11 changes it), and the options show it. */
export async function hydrateDisplaySettings(): Promise<void> {
  const bridge = getBridge();
  if (!bridge?.getDisplay || typeof localStorage === 'undefined') return;
  localStorage.setItem(DISPLAY_SETTINGS_KEY, JSON.stringify(await bridge.getDisplay()));
}

export async function saveDisplaySettings(next: DisplaySettings): Promise<DisplaySettings> {
  try {
    if (typeof localStorage !== 'undefined') {
      const json = JSON.stringify(next);
      localStorage.setItem(DISPLAY_SETTINGS_KEY, json);
      mirrorSaveToPlatform(DISPLAY_SETTINGS_KEY, json);
    }
  } catch {
    // Ignore
  }
  const bridge = getBridge();
  if (bridge?.setDisplay) {
    try {
      return await bridge.setDisplay(next);
    } catch {
      return next;
    }
  }
  // Browser fullscreen fallback when requested via user gesture
  if (typeof document !== 'undefined') {
    try {
      if (next.fullscreen && !document.fullscreenElement && document.documentElement?.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else if (!next.fullscreen && document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Headless or browser gesture restriction: keep preference saved cleanly
    }
  }
  return next;
}

export function mirrorSaveToPlatform(key: string, value: string): void {
  const bridge = getBridge();
  if (bridge?.writeSave) {
    void bridge.writeSave(key, value).catch(() => {});
  }
}

export function removePlatformSave(key: string): void {
  const bridge = getBridge();
  if (bridge?.deleteSave) {
    void bridge.deleteSave(key).catch(() => {});
  }
}

function extractUpdatedAt(raw: string | null): number {
  if (!raw) return 0;
  try {
    const parsed = JSON.parse(raw) as { updatedAt?: unknown };
    return typeof parsed?.updatedAt === 'number' ? parsed.updatedAt : 0;
  } catch {
    return 0;
  }
}

/**
 * Merges remote saves (Electron userData / Steam Cloud) into localStorage at startup.
 * Never deletes or overwrites a newer local save or non-empty gravity_protocol_room_edits_v1.
 */
export function mergePlatformSaves(
  remote: Record<string, string>,
  storage: Pick<Storage, 'getItem' | 'setItem'>
): number {
  let applied = 0;
  for (const [key, remoteVal] of Object.entries(remote)) {
    if (!key.startsWith('gravity_protocol_') || !remoteVal) continue;
    const localVal = storage.getItem(key);
    if (!localVal) {
      storage.setItem(key, remoteVal);
      applied++;
      continue;
    }
    const localTs = extractUpdatedAt(localVal);
    const remoteTs = extractUpdatedAt(remoteVal);
    if (remoteTs > localTs) {
      storage.setItem(key, remoteVal);
      applied++;
    }
  }
  return applied;
}

export async function hydratePlatformSaves(): Promise<number> {
  const bridge = getBridge();
  if (!bridge?.listSaves) return 0;
  try {
    if (typeof localStorage === 'undefined') return 0;
    const remote = await bridge.listSaves();
    return mergePlatformSaves(remote, localStorage);
  } catch {
    return 0;
  }
}

export function loadUnlockedAchievements(): Record<string, number> {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(ACHIEVEMENTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed as Record<string, number>;
      }
    }
  } catch {
    // Ignore
  }
  return {};
}

type AchievementListener = (def: AchievementDef) => void;
const listeners = new Set<AchievementListener>();

export function onAchievementUnlocked(cb: AchievementListener): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/**
 * Unlocks an achievement locally and forwards to Steamworks (when running under Electron/Steam).
 * Returns true only on the first unlock.
 */
export function unlockAchievement(
  id: AchievementId,
  storage?: Pick<Storage, 'getItem' | 'setItem'>
): boolean {
  let targetStorage = storage;
  if (!targetStorage) {
    try {
      targetStorage = typeof localStorage !== 'undefined' ? localStorage : undefined;
    } catch {
      targetStorage = undefined;
    }
  }
  let unlocked: Record<string, number> = {};
  try {
    const raw = targetStorage?.getItem(ACHIEVEMENTS_KEY);
    if (raw) unlocked = JSON.parse(raw) as Record<string, number>;
  } catch {
    unlocked = {};
  }
  if (unlocked[id]) return false;

  unlocked[id] = Date.now();
  const payload = JSON.stringify(unlocked);
  try {
    targetStorage?.setItem(ACHIEVEMENTS_KEY, payload);
  } catch {
    // Ignore quota or SecurityError
  }
  mirrorSaveToPlatform(ACHIEVEMENTS_KEY, payload);

  const bridge = getBridge();
  if (bridge?.unlockAchievement) {
    void bridge.unlockAchievement(id).catch(() => {});
  }

  const def = ACHIEVEMENTS[id];
  if (def) {
    for (const cb of listeners) cb(def);
  }
  return true;
}

export function openSteamOverlay(dialog = 'Friends'): void {
  const bridge = getBridge();
  if (bridge?.openSteamOverlay) void bridge.openSteamOverlay(dialog).catch(() => {});
}

export function quitDesktopApp(): void {
  const bridge = getBridge();
  if (bridge?.quit) void bridge.quit().catch(() => {});
}

export function subscribeWindowBlur(cb: () => void): () => void {
  const bridge = getBridge();
  if (bridge?.onWindowBlur) return bridge.onWindowBlur(cb);
  return () => {};
}
