import { Postcard } from './components/Postcard';
import { CARDS, DEMO_LAST_SCENE, LAST_SCENES } from './game/doublure/cards';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { GameHUD } from './components/GameHUD';
import { LevelEditor } from './components/LevelEditor';
import { SectorBrowserModal } from './components/SectorBrowserModal';
import { TitleScreen } from './components/TitleScreen';
import { drawLiveMinimap, WorldMapModal, type MapPlayers } from './components/WorldMapModal';
import { audioEngine } from './game/audio';
import { musicCueFor } from './game/audio/musicCues';
import { folkAway } from './game/renderer/folk';
import { densityFor, FINENESS, Fluidity, rememberedLevel, rememberLevel } from './game/fluidity';
import { Glass } from './game/renderer/glass';
import { doing, noteFrame, watchStops } from './game/hitches';
import { drawsWithoutCard, findCard, machine, screenPace } from './game/machine';
import {
  KeyboardLayout,
  assignPlayerInputDevice,
  loadKeyboardLayout,
  mergeControlInputs,
  pollAllBrowserGamepads,
  pollBrowserGamepad,
  resolveKeyboardAction,
  shoulderLabel,
  faceButtonLabel,
  resolveSplitKeyboardAction,
  rumbleForHaptics,
  saveKeyboardLayout,
  swapPlayerInputDevices,
  type GamepadScheme,
  type InputDeviceChoice,
  type PadFamily,
  type SoloInputMode,
} from './game/controls';
import { PadMenuNavigator } from './game/padMenu';
import { installGlobalButtonEffects } from './game/uiEffects';
import { CAMPAIGN_LEVELS, cloneLevel, createEmptyLevel } from './game/levelSchema';
import { GravityRenderer } from './game/renderer';
import { Passage } from './game/renderer/passage';
import { setCards } from './game/renderer/affiche';
import { setPageColours } from './game/renderer/encre';
import { PAGES } from './game/renderer/encre/ink';
import { renderTitle } from './game/renderer/encre/title';
import { campaignStyle, styleOfRoom, type GameStyle } from './game/style';
import { useStyle, wearStyle } from './components/styles/look';
import { TicketMark } from './components/styles/theatre/parts';
import { GameSimulation, InputState } from './game/simulation';
import {
  createSaveSlot,
  deleteCustomLevel,
  deleteSaveSlot,
  getActiveSaveSlot,
  getActiveWorldForPlay,
  LevelRecord,
  listSaveSlots,
  loadBestScores,
  loadCustomLevels,
  loadMetroidvaniaSave,
  loadWorlds,
  recordLevelClear,
  renameSaveSlot,
  saveCustomLevel,
  saveMetroidvaniaSave,
  saveWorld,
  selectSaveSlot,
  deleteWorld,
} from './game/storage';
import { SaveSlotsModal } from './components/SaveSlotsModal';
import {
  AppMode,
  CutsceneSequence,
  EdgeDirection,
  HudSnapshot,
  LevelData,
  MetroidvaniaSaveState,
  MultiplayerMode,
  PlayerSlotConfig,
  RenderPipelineFlags,
  WorldData,
} from './game/types';
import {
  MP_COLOR_PALETTE,
  MultiplayerJoinModal,
  type HerePlace,
  type MultiplayerLaunchConfig,
} from './components/MultiplayerJoinModal';
import { RaceSummaryModal } from './components/RaceSummaryModal';
import { OnlineLobbyModal } from './components/OnlineLobbyModal';
import { OnlineChip } from './components/OnlineChip';
import { ShareLevelModal } from './components/ShareLevelModal';
import { onlineClient, playsByPage } from './game/onlineClient';
import { isValidRoomCode, normalizeRoomCode, type OnlineRoomSnapshot } from './game/onlineProtocol';
import { recordChapterRaceWin } from './game/raceRecords';
import {
  GhostRecorder,
  interpolateGhostPose,
  loadGhostRuns,
  nearestGhostTimeDiff,
  saveBestGhostRun,
  type ChapterGhostRun,
} from './game/ghosts';
import {
  cloneAbilities,
  cloneWorld,
  compileWorldToContinuousPlayfield,
  createChapterFiveWorld,
  createChapterFourWorld,
  createChapterThreeWorld,
  createChapterTwoWorld,
  createGrandWorld,
  getRoomEdgeNeighbors,
} from './game/worldSchema';
import { CAMPAIGN_ID, createCampaign, loadCampaign, relabelCampaign, roomLabel } from './game/doublure/campaign';
import { Asides } from './components/Asides';
import { discardRoomEdit, editedRoomIds, storeRoomEdits } from './game/roomEdits';
import { createBlankWorld, draftFromTemplate, nextBlankWorldName, summarizeDraft, type StudioWorldChoice } from './game/studioWorlds';
import { useLang, t } from './game/i18n';
import { isDevMode } from './game/devMode';
import { getViewScale, setViewScale, viewScaleFor } from './game/viewScale';
import {
  accumulateRoomStats,
  abilitiesBefore,
  buildChapterClear,
  ChapterClearInfo,
  chapterOfRoom,
  chapterRoomSet,
  chaptersOf,
  exportRoomStatsCsv,
  loadChapterRecords,
  powersAt,
  powersToTry,
  recordChapterClear,
  roomSpawnPoint,
  withEntranceSpawn,
  shardTotal,
  summarizeChapters,
  countCards,
  countShards,
  everyChapterOpen,
  openEveryChapter,
} from './game/chapterStats';
import { ChapterClearedPill, ChapterSelect } from './components/ChapterScreens';
import { DressingRoom, TrunkNotice } from './components/DressingRoom';
import { Notebook } from './components/Notebook';
import { GOALS } from './game/doublure/story';
import { encoreLevel, ENCORES, type Encore } from './game/doublure/encores';
import { COSTUMES, fillTrunk, type CostumeId } from './game/doublure/wardrobe';
import { STATS_ARE_COPIED } from './components/ExportStatsButton';
import { EndingCreditsModal } from './components/EndingCreditsModal';
import { DemoEndModal } from './components/DemoEndModal';
import { FULL_GAME_CHAPTERS, GAME_ONLY, IS_DEMO, IS_FRIENDS } from './game/demo';
import { KeyboardNeeded } from './components/KeyboardNeeded';
import { FeedbackModal, type PlayedSoFar } from './components/FeedbackModal';
import { OptionsModal } from './components/OptionsModal';
import { FirstLaunchModal } from './components/FirstLaunchModal';
import {
  AchievementDef,
  AchievementId,
  DisplaySettings,
  loadDisplaySettings,
  onAchievementUnlocked,
  saveDisplaySettings,
  subscribeWindowBlur,
  unlockAchievement,
} from './game/platform';
import {
  DEFAULT_USER_SETTINGS,
  isAssistActive,
  isOnboarded,
  loadUserSettings,
  markOnboarded,
  saveUserSettings,
  UserSettings,
} from './game/settings';

const oppositeEdge = (edge: EdgeDirection): EdgeDirection => {
  if (edge === 'left') return 'right';
  if (edge === 'right') return 'left';
  if (edge === 'top') return 'bottom';
  return 'top';
};

/** A build made to be measured (GP_PROBE=1): the running simulation can be reached from outside. */
declare const __GP_PROBE__: boolean;

const IDLE_INPUT: InputState = {
  left: false,
  right: false,
  up: false,
  down: false,
  jumpHeld: false,
  dashHeld: false,
  magnetAttract: false,
  magnetRepel: false,
};

interface WorldMultiplayer {
  mode: 'coop' | 'race';
  slots: PlayerSlotConfig[];
  solidPlayers: boolean;
  chainedPlayers?: boolean;
}

/** Who is who online: this screen's player and all the others, seen or not. */
const rosterOf = (room: OnlineRoomSnapshot, selfId: string | null) => ({
  self: room.players.find((p) => p.id === selfId)?.slotIndex ?? 0,
  players: room.players.map((p) => ({ slot: p.slotIndex, colorHex: p.colorHex })),
});

/** Everybody's place on the map; nothing when she plays alone. */
function mapPlayersOf(sim: GameSimulation, rd: GravityRenderer): MapPlayers | undefined {
  const at = (x: number, y: number) => ({ col: sim.worldCol + x / 64, row: sim.worldRow + y / 64 });
  if (sim.players.length > 1) return sim.players.map((p) => ({ ...at(p.x, p.y), slot: p.playerIndex, colorHex: p.colorHex }));
  if (!rd.roster || rd.remotePeers.length === 0) return undefined;
  return [{ ...at(sim.player.x, sim.player.y), slot: rd.roster.self, colorHex: sim.player.colorHex }, ...rd.remotePeers.map((p) => ({ ...at(p.x, p.y), slot: p.slotIndex, colorHex: p.colorHex }))];
}

function makeFreshWorldSave(world: WorldData, overrideRoomId?: string): MetroidvaniaSaveState {
  const roomId = overrideRoomId && world.rooms.some((r) => r.level.id === overrideRoomId) ? overrideRoomId : world.startRoomId;
  const room = world.rooms.find((r) => r.level.id === roomId) ?? world.rooms[0];
  // The room's spawn marker, else its real entrance (most campaign rooms have no marker: a fixed
  // fallback put Nova inside the walls when testing the world from such a room).
  const spawn = room ? roomSpawnPoint(room.level) : { x: 2.5 * 64, y: 11 * 64 };
  return {
    worldId: world.id,
    currentRoomId: roomId,
    saveRoomId: roomId,
    saveSpawnX: spawn.x,
    saveSpawnY: spawn.y,
    // Testing from a later room: Nova has the powers picked up in the rooms before it.
    unlockedAbilities: powersAt(world, roomId),
    hp: 5,
    maxHp: 5,
    keysHeld: 0,
    score: 0,
    elapsedTime: 0,
    deaths: 0,
    visitedRoomIds: [roomId],
    activatedCheckpoints: [],
    playedCutscenes: [],
    roomDeltas: {},
    updatedAt: Date.now(),
  };
}

/** What the title says before the room to go back to: the name given to the save, or else its chapter. */
function savePlace(name: string, ch: { index: number } | null | undefined): string | null {
  if (name && !/^\d+$/.test(name)) return name;
  return ch ? t('title.chapterShort', { n: ch.index }) : null;
}

export default function App() {
  const [customLevels, setCustomLevels] = useState<LevelData[]>(() => loadCustomLevels());
  const [bestScores, setBestScores] = useState<Record<string, LevelRecord>>(() => loadBestScores());
  const [savedWorlds, setSavedWorlds] = useState<WorldData[]>(() => loadWorlds());
  // Players get the Protocol campaign; developer mode (?dev=1) keeps the editable world library.
  const [devMode] = useState<boolean>(() => isDevMode());
  const [activeWorld, setActiveWorld] = useState<WorldData>(() =>
    devMode ? getActiveWorldForPlay(loadWorlds()) : loadCampaign()
  );
  const [worldSave, setWorldSave] = useState<MetroidvaniaSaveState | null>(() => loadMetroidvaniaSave(activeWorld.id));

  const [mode, setMode] = useState<AppMode>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1') {
      return 'playing';
    }
    return 'title';
  });

  const [playKind, setPlayKind] = useState<'standalone' | 'world' | 'world_playtest'>('standalone');
  const [worldMapOpen, setWorldMapOpen] = useState(false);
  const [activeCutscene, setActiveCutscene] = useState<CutsceneSequence | null>(null);
  /** Scenes to be said while one plays on: see components/Asides.tsx. */
  const asidesRef = useRef<CutsceneSequence[]>([]);
  const [cardShown, setCardShown] = useState<number | null>(null);
  const [chapterClear, setChapterClear] = useState<ChapterClearInfo | null>(null);
  const [chapterSelectOpen, setChapterSelectOpen] = useState(false);
  const [dressingOpen, setDressingOpen] = useState(false);
  const [notebookOpen, setNotebookOpen] = useState(false);
  /** What the last ticket has just opened, told one after the other. */
  const [bought, setBought] = useState<Array<{ costume?: CostumeId; encore?: number }>>([]);
  const [campaignEndingOpen, setCampaignEndingOpen] = useState(false);
  const [mpLobbyOpen, setMpLobbyOpen] = useState(false);
  const [feedback, setFeedback] = useState<PlayedSoFar | null>(null);
  // Somebody sent the address of their room (?salon=AB23).
  const [invitedTo] = useState(() => (IS_DEMO || playsByPage() || typeof window === 'undefined' ? '' : normalizeRoomCode(new URLSearchParams(window.location.search).get('salon') ?? '')));
  const [onlineLobbyOpen, setOnlineLobbyOpen] = useState(isValidRoomCode(invitedTo));
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [saveSlotsMode, setSaveSlotsMode] = useState<'list' | 'create' | null>(null);
  const [saveSlotsVersion, setSaveSlotsVersion] = useState(0);
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoomSnapshot | null>(onlineClient.room);
  const [onlineSelfId, setOnlineSelfId] = useState<string | null>(onlineClient.selfId);
  const [mpConfig, setMpConfig] = useState<MultiplayerLaunchConfig>(() => ({
    mode: 'coop',
    slots: [
      { index: 0, colorHex: MP_COLOR_PALETTE[0].hex, inputKind: 'kbd_p1' },
      { index: 1, colorHex: MP_COLOR_PALETTE[1].hex, inputKind: 'kbd_p2' },
    ],
    solidPlayers: false,
    chainedPlayers: false,
    chapterIndex: 1,
  }));
  const [soloInputMode, setSoloInputMode] = useState<SoloInputMode>({ kind: 'auto' });
  const [connectedPadIndices, setConnectedPadIndices] = useState<number[]>([]);
  const [liveMpSlots, setLiveMpSlots] = useState<PlayerSlotConfig[]>([]);
  const [raceSummary, setRaceSummary] = useState<{
    chapterIndex: number;
    elapsedTime: number;
    players: HudSnapshot['playersHud'];
    bestTime: number | null;
    newBest: boolean;
  } | null>(null);
  const [editorWorldMode, setEditorWorldMode] = useState(false);
  const [editorInitialTab, setEditorInitialTab] = useState<'room' | 'atlas'>('room');
  // Bumped to open another world in the studio (the editor starts over on it).
  const [editorKey, setEditorKey] = useState(0);

  const [activePlaylist, setActivePlaylist] = useState<LevelData[]>(CAMPAIGN_LEVELS);
  const [playlistIndex, setPlaylistIndex] = useState(0);
  const [activeLevel, setActiveLevel] = useState<LevelData>(() => cloneLevel(CAMPAIGN_LEVELS[0]));
  const [editorLevel, setEditorLevel] = useState<LevelData>(() => cloneLevel(CAMPAIGN_LEVELS[0]));
  const [isPlaytest, setIsPlaytest] = useState(false);
  const [sectorModalOpen, setSectorModalOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [masterVolume, setMasterVolume] = useState(() => audioEngine.masterVolume);
  const [musicVolume, setMusicVolume] = useState(() => audioEngine.musicVolume);
  const [sfxVolume, setSfxVolume] = useState(() => audioEngine.sfxVolume);
  const [voiceVolume, setVoiceVolume] = useState(() => audioEngine.voiceVolume);
  const [userSettings, setUserSettings] = useState<UserSettings>(() => loadUserSettings());
  const [displaySettings, setDisplaySettings] = useState<DisplaySettings>(() => loadDisplaySettings());
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [firstLaunchOpen, setFirstLaunchOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1') {
      return false;
    }
    return !devMode && !isOnboarded() && !loadMetroidvaniaSave(CAMPAIGN_ID);
  });
  const [keyboardLayout, setKeyboardLayout] = useState<KeyboardLayout>(() => loadKeyboardLayout());
  const [gamepadName, setGamepadName] = useState<string | null>(null);
  // The controller in use: set when the player last touched it (not merely plugged in), cleared on a
  // key press. The HUD shows its buttons instead of the keyboard's while set.
  const [padInfo, setPadInfo] = useState<{ family: PadFamily; scheme: GamepadScheme } | null>(null);

  const [pipeline, setPipeline] = useState<RenderPipelineFlags>(() => ({
    parallax: true,
    autoTile: true,
    lightmap: true,
    emissive: true,
    foreground: true,
    grayscale: false,
    screenShake: loadUserSettings().screenShake,
  }));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const glassRef = useRef<HTMLCanvasElement | null>(null);
  const paceRef = useRef<HTMLDivElement | null>(null);
  /** The browser draws without the graphics card: said on the title, it is the first cause of a game that stutters. */
  const [noCard, setNoCard] = useState(false);
  useEffect(() => {
    const later = window.setTimeout(() => setNoCard(drawsWithoutCard(findCard())), 800);
    return () => window.clearTimeout(later);
  }, []);
  const simRef = useRef<GameSimulation | null>(null);
  const rendererRef = useRef<GravityRenderer | null>(null);
  const activeLevelRef = useRef<LevelData>(activeLevel);
  const deferredSaveTimerRef = useRef<number>(0);

  const modeRef = useRef<AppMode>(mode);
  const pipelineRef = useRef<RenderPipelineFlags>(pipeline);
  const playKindRef = useRef(playKind);
  const activeWorldRef = useRef(activeWorld);
  const worldSaveRef = useRef(worldSave);
  const activeCutsceneRef = useRef(activeCutscene);

  // Language change: rename the campaign rooms (world, running playfield, HUD) and rebuild its cutscenes.
  const lang = useLang();
  const prevLangRef = useRef(lang);
  useEffect(() => {
    if (prevLangRef.current === lang) return;
    prevLangRef.current = lang;
    const world = activeWorldRef.current;
    if (world.id !== CAMPAIGN_ID) return;
    relabelCampaign(world);
    const sim = simRef.current;
    if (sim) {
      sim.relabelRegions((id) => roomLabel(id, lang));
      setHud(sim.getHudSnapshot());
    }
    setActiveLevel((lvl) => {
      const label = roomLabel(lvl.id, lang);
      return label ? { ...lvl, name: label.name, hint: label.hint } : lvl;
    });
  }, [lang]);
  const worldMapOpenRef = useRef(worldMapOpen);
  const optionsOpenRef = useRef(optionsOpen);
  const chapterSelectOpenRef = useRef(chapterSelectOpen);
  const dressingOpenRef = useRef(dressingOpen);
  const notebookOpenRef = useRef(notebookOpen);
  const mpLobbyOpenRef = useRef(mpLobbyOpen);
  const onlineLobbyOpenRef = useRef(onlineLobbyOpen);
  const shareModalOpenRef = useRef(shareModalOpen);
  const saveSlotsOpenRef = useRef(saveSlotsMode !== null);
  const onlineRoomRef = useRef<OnlineRoomSnapshot | null>(onlineRoom);
  const onlineSelfIdRef = useRef<string | null>(onlineSelfId);
  const lastSentDeathsRef = useRef(0);
  const lastSentOutcomeRef = useRef<'none' | 'victory' | 'defeat'>('none');
  const lastSentRoomRef = useRef<string>('');
  const mpConfigRef = useRef(mpConfig);
  /** Whether what happens in this game goes into the player's save: not in a race, nor in a chapter picked to play with friends. */
  const keepsSaveRef = useRef(true);
  /** Tries the room of the editor with several players; set further down, where the editor's tests are. */
  const playTestTogetherRef = useRef<(cfg: MultiplayerLaunchConfig) => void>(() => {});
  /** How the last game with several players on this screen began, to play it again from the same place. */
  const mpStartRef = useRef<{ world: WorldData; save: MetroidvaniaSaveState; kind: 'world' | 'world_playtest'; mp: WorldMultiplayer } | null>(null);
  const soloInputModeRef = useRef<SoloInputMode>(soloInputMode);
  const connectedPadIndicesRef = useRef<number[]>([]);
  const lastMpTestRef = useRef<(Omit<WorldMultiplayer, 'slots'> & { count?: number; slots?: PlayerSlotConfig[] }) | null>(null);
  const raceSummaryOpenRef = useRef(Boolean(raceSummary));
  const firstLaunchOpenRef = useRef(firstLaunchOpen);
  const sectorModalOpenRef = useRef(sectorModalOpen);
  const userSettingsRef = useRef(userSettings);
  const keyboardLayoutRef = useRef(keyboardLayout);
  const gamepadNameRef = useRef<string | null>(gamepadName);
  const padButtonsRef = useRef<boolean[]>([]);
  const multiPadButtonsRef = useRef<Record<number, boolean[]>>({});
  const padInfoRef = useRef(padInfo);
  const padMenuRef = useRef<PadMenuNavigator | null>(null);
  const inputRef = useRef<InputState>({ ...IDLE_INPUT });
  const splitInputsRef = useRef<[InputState, InputState]>([{ ...IDLE_INPUT }, { ...IDLE_INPUT }]);
  const ghostRecorderRef = useRef<GhostRecorder | null>(null);
  const ghostRunsRef = useRef<Record<number, ChapterGhostRun>>(loadGhostRuns());
  const ghostChapterIdxRef = useRef<number | null>(null);
  const ghostChapterStartRef = useRef<number>(0);
  const recordedOutcomeRef = useRef<string | null>(null);

  useEffect(() => { playKindRef.current = playKind; }, [playKind]);
  useEffect(() => { activeWorldRef.current = activeWorld; }, [activeWorld]);
  useEffect(() => { worldSaveRef.current = worldSave; }, [worldSave]);
  useEffect(() => { activeCutsceneRef.current = activeCutscene; }, [activeCutscene]);
  const style = useStyle();
  /** One part of the story is giving way to the next: the game waits, nothing is laid over the picture. */
  const [passing, setPassing] = useState(false);
  useEffect(() => { worldMapOpenRef.current = worldMapOpen; }, [worldMapOpen]);
  useEffect(() => { optionsOpenRef.current = optionsOpen; }, [optionsOpen]);
  useEffect(() => { chapterSelectOpenRef.current = chapterSelectOpen; }, [chapterSelectOpen]);
  useEffect(() => { dressingOpenRef.current = dressingOpen; }, [dressingOpen]);
  useEffect(() => { notebookOpenRef.current = notebookOpen; }, [notebookOpen]);
  useEffect(() => { mpLobbyOpenRef.current = mpLobbyOpen; }, [mpLobbyOpen]);
  useEffect(() => { onlineLobbyOpenRef.current = onlineLobbyOpen; }, [onlineLobbyOpen]);
  const feedbackOpenRef = useRef(false);
  useEffect(() => { feedbackOpenRef.current = feedback !== null; }, [feedback]);
  useEffect(() => { shareModalOpenRef.current = shareModalOpen; }, [shareModalOpen]);
  useEffect(() => { saveSlotsOpenRef.current = saveSlotsMode !== null; }, [saveSlotsMode]);
  useEffect(() => { onlineRoomRef.current = onlineRoom; }, [onlineRoom]);
  useEffect(() => { onlineSelfIdRef.current = onlineSelfId; }, [onlineSelfId]);
  useEffect(() => { mpConfigRef.current = mpConfig; }, [mpConfig]);
  useEffect(() => { soloInputModeRef.current = soloInputMode; }, [soloInputMode]);
  useEffect(() => { raceSummaryOpenRef.current = Boolean(raceSummary); }, [raceSummary]);
  useEffect(() => { firstLaunchOpenRef.current = firstLaunchOpen; }, [firstLaunchOpen]);
  useEffect(() => { sectorModalOpenRef.current = sectorModalOpen; }, [sectorModalOpen]);
  useEffect(() => {
    userSettingsRef.current = userSettings;
    if (simRef.current) {
      simRef.current.assist.infiniteDash = userSettings.assist.enabled && userSettings.assist.infiniteDash;
      simRef.current.assist.infiniteFlip = userSettings.assist.enabled && userSettings.assist.infiniteFlip;
      simRef.current.assist.invincible = userSettings.assist.enabled && userSettings.assist.invincible;
    }
    setPipeline((p) => (p.screenShake === userSettings.screenShake ? p : { ...p, screenShake: userSettings.screenShake }));
  }, [userSettings]);
  useEffect(() => { keyboardLayoutRef.current = keyboardLayout; }, [keyboardLayout]);
  useEffect(() => { gamepadNameRef.current = gamepadName; }, [gamepadName]);

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const tmp = new GameSimulation(CAMPAIGN_LEVELS[0]);
    return tmp.getHudSnapshot();
  });
  const [toast, setToast] = useState<string | null>(null);
  const [unlockedAchievement, setUnlockedAchievement] = useState<AchievementDef | null>(null);

  useEffect(() => {
    let hideTimer = 0;
    const unsub = onAchievementUnlocked((def) => {
      setUnlockedAchievement(def);
      if (hideTimer) window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => setUnlockedAchievement(null), 4200);
    });
    return () => {
      unsub();
      if (hideTimer) window.clearTimeout(hideTimer);
    };
  }, []);

  useEffect(() => installGlobalButtonEffects(), []);

  const campaignEndingOpenRef = useRef(campaignEndingOpen);
  useEffect(() => { campaignEndingOpenRef.current = campaignEndingOpen; }, [campaignEndingOpen]);

  // Keep body data-state mirrored to state machine + reset music mode cleanly on Title / GameOver
  useEffect(() => {
    modeRef.current = mode;
    document.body.dataset.state = mode;
    audioEngine.setMusicPaused(mode === 'paused' || mode === 'editor' || (mode === 'gameover' && !campaignEndingOpenRef.current));
    if (mode !== 'playing') audioEngine.silenceWorld();
    if (mode === 'paused') {
      flushCampaignSave();
    } else if (mode === 'title') {
      setCampaignEndingOpen(false);
      audioEngine.setGameplayState(false, false, false);
      audioEngine.setMusicScene('title');
      audioEngine.setMusicCue('menu');
    } else if (mode === 'gameover') {
      audioEngine.setGameplayState(false, false, false);
    }
    if (mode === 'playing') {
      inputRef.current = {
        left: false,
        right: false,
        up: false,
        down: false,
        jumpHeld: false,
        dashHeld: false,
        magnetAttract: false,
        magnetRepel: false,
      };
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    }
  }, [mode]);

  useEffect(() => {
    pipelineRef.current = pipeline;
  }, [pipeline]);

  // Mount Canvas2D 6-pass simulation loop ONCE (decoupled from React reconciliation!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    if (!simRef.current) simRef.current = new GameSimulation(activeLevel, audioEngine);
    if (!rendererRef.current) rendererRef.current = new GravityRenderer();
    const glassCanvas = glassRef.current;
    if (glassCanvas && !rendererRef.current.glass) rendererRef.current.glass = Glass.on(glassCanvas, new URLSearchParams(window.location.search).has('glass'));
    /** The canvas that shows the picture now: the card's own when it lays the pictures itself. */
    const shown = (): HTMLCanvasElement => (rendererRef.current?.glass?.used && glassCanvas ? glassCanvas : canvas);
    const uncover = (): void => {
      if (glassCanvas) glassCanvas.style.visibility = shown() === glassCanvas ? 'visible' : 'hidden';
    };
    // Dev server only: lets the browser console inspect and move the running simulation.
    if (import.meta.env.DEV || __GP_PROBE__) (window as unknown as { __gpSim?: GameSimulation }).__gpSim = simRef.current;

    // viewW / viewH are the visible area in world px: the screen divided by the camera's zoom-out.
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    let dpr = 1;
    const fluidity = new Fluidity(rememberedLevel());
    let quality = userSettingsRef.current.imageQuality;
    /** Where the page itself lays the pictures, another fineness has every room painted again: it waits until something hides the stage. */
    let toLevel: number | null = null;
    /** Time the last image took to draw, and whether the game was running then. */
    let spent = 0;
    let sinceLive = 0;
    let ran = false;
    /** Images of the last second in play, and how long they took. */
    let counted = 0;
    let counting = 0;
    /** Time spent drawing the images of that second, in ms. */
    let drawing = 0;

    let onCard = false;
    /** It is the processor that cannot keep up: only smaller pictures relieve it. */
    let heavy = false;
    const resize = () => {
      onCard = rendererRef.current?.glass?.works === true;
      // The card shows the same pictures with fewer pixels, and nothing is painted again.
      const byCard = onCard && !heavy;
      dpr = densityFor(quality, byCard ? 0 : fluidity.level, window.innerHeight, window.devicePixelRatio);
      if (onCard) rendererRef.current!.glass!.fineness = byCard && quality === 'auto' ? FINENESS[fluidity.level] : 1;
      const cssW = window.innerWidth;
      const cssH = window.innerHeight;
      const scale = viewScaleFor(cssH);
      setViewScale(scale);
      viewW = cssW / scale;
      viewH = cssH / scale;
      const [w, h] = [Math.floor(cssW * dpr), Math.floor(cssH * dpr)];
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
      if (simRef.current) {
        simRef.current.camera.w = viewW;
        simRef.current.camera.h = viewH;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    let timer = 0;
    let disposed = false;
    let lastNow = performance.now();
    let lastMovedAt = 0;
    let shardsSeen = 0;
    let hudTick = 0;
    let lastHudKey = '';
    let lastToast: string | null = null;

    let lastStaticKey = '';

    // The style worn follows the room: see game/style.ts. The title wears the one of the saved room.
    const passage = new Passage();
    const drawPassage = (c: CanvasRenderingContext2D): void => {
      const glass = rendererRef.current?.glass;
      passage.draw(c, glass?.used && c === glass.pen ? glass : null);
    };
    let wornIn: GameSimulation | null = null;
    let wornRoom = '';
    let titleStyle: GameStyle = 'theatre';
    let titleStyleAt = -Infinity;
    const styleNow = (curMode: AppMode, sim: GameSimulation, now: number): GameStyle => {
      if (curMode === 'title') {
        if (now - titleStyleAt > 400) {
          titleStyleAt = now;
          const world = activeWorldRef.current;
          const saved = getActiveSaveSlot(world.id)?.save.currentRoomId;
          const worn = styleOfRoom(world.rooms.find((r) => r.level.id === saved)?.level);
          titleStyle = worn === 'neon' ? 'theatre' : worn;
        }
        return titleStyle;
      }
      const region = sim.currentRegionId;
      return styleOfRoom((region && activeWorldRef.current.rooms.find((r) => r.level.id === region)?.level) || sim.level);
    };

    const hudKeyOf = (s: HudSnapshot) => {
      const speedrunOn = userSettingsRef.current.speedrunTimer !== 'off';
      const timeKey = Math.floor(s.elapsedTime * (speedrunOn ? 10 : 1));
      return `${s.hp}|${s.maxHp}|${s.score}|${s.deaths}|${timeKey}|${s.shardsCollected}/${s.shardsTotal}|${s.keys}|${s.dashReady ? 1 : s.dashCooldown.toFixed(1)}|${s.inZeroG ? 1 : 0}|${s.gravDir}|${s.freezeActive > 0 ? s.freezeActive.toFixed(1) : s.freezeReady ? 'R' : s.freezeCooldown.toFixed(1)}|${s.slowActive > 0 ? s.slowActive.toFixed(1) : s.slowReady ? 'R' : s.slowCooldown.toFixed(1)}|${s.magnetMode}|${s.airJumpReady ? 1 : 0}|${s.carryingTube ?? 0}|${s.hackingActive ? `H:${s.hackingUnitName}:${s.hackingBattery.toFixed(1)}:${s.hackingBodyInDanger ? 1 : 0}` : s.hackingReady ? 'HR' : s.hackingCooldown.toFixed(1)}|${s.boss ? `${s.boss.hp}/${s.boss.overdrive ? 1 : 0}/${s.boss.vulnerable ? 1 : 0}` : 'none'}|${s.levelName}|${s.outcome}|${s.playerCount}|${s.mpMode}|${s.raceRoomNumber}|${s.ghostTimeDiff !== null ? s.ghostTimeDiff.toFixed(1) : ''}|${s.playersHud.map((pl) => `${pl.hp}/${pl.maxHp}:${pl.gravCharge}:${pl.dashReady ? 1 : 0}:${pl.inBubble ? 1 : 0}:${pl.isHacked ? 1 : 0}:${pl.raceRoomWins}:${pl.deaths ?? 0}`).join(',')}`;
    };

    const scheduleNext = (delayMs: number) => {
      if (disposed) return;
      if (delayMs > 0) {
        timer = window.setTimeout(() => {
          if (disposed) return;
          raf = requestAnimationFrame(frame);
        }, delayMs);
      } else {
        raf = requestAnimationFrame(frame);
      }
    };

    watchStops();
    const frame = (now: number) => {
      if (disposed) return;
      const rawDt = Number.isFinite(now) ? Math.max(0, Math.min(0.1, (now - lastNow) / 1000)) : 0;
      const interval = now - lastNow;
      const began = performance.now();
      lastNow = now;
      const curMode = modeRef.current;
      const sim = simRef.current!;

      if (userSettingsRef.current.imageQuality !== quality) {
        quality = userSettingsRef.current.imageQuality;
        toLevel = null;
        resize();
      }
      // The card has been taken away: the page does everything again.
      if (onCard && !rendererRef.current!.glass!.works) resize();
      const live = curMode === 'playing' && !activeCutsceneRef.current && !worldMapOpenRef.current && !passage.holds;
      // The first images after an arrival, a pause or a scene paint what was not ready: written down as such.
      if (!live) sinceLive = 0;
      else if (++sinceLive < 20) doing('arrivee');
      noteFrame(interval, spent, sim.currentRegionId ?? sim.level.id, live && ran && !document.hidden, now);
      ran = live;
      if (curMode === 'playing' || curMode === 'title') screenPace.note(interval);
      if (live && interval < 1000) {
        counted++;
        counting += interval;
        drawing += spent;
        if (counting >= 1000) {
          machine.fps = Math.round((counted * 1000) / counting);
          machine.size = `${canvas.width} × ${canvas.height}`;
          machine.ms = drawing / counted;
          const glass = rendererRef.current?.glass;
          machine.draws = glass?.used ? 'GL' : '2D';
          counted = counting = drawing = 0;
          if (paceRef.current) paceRef.current.textContent = `${machine.fps} / ${screenPace.hz} · ${machine.ms.toFixed(1)} ms${glass?.used ? ' ◆' : ''}`;
        }
      }
      if (quality === 'auto') {
        if (live && toLevel === null) toLevel = fluidity.note(interval, screenPace.period);
        const pj = sim.portalJump;
        const hidden = curMode === 'paused' || curMode === 'title' || worldMapOpenRef.current || (pj !== null && Math.abs(pj.t - pj.half) < 0.05);
        const slow = onCard && (heavy || rendererRef.current!.glass!.cost > 9);
        if (toLevel !== null && (hidden || (onCard && !slow))) {
          heavy = slow;
          fluidity.moved(toLevel);
          rememberLevel(toLevel);
          toLevel = null;
          resize();
        }
      }

      if (curMode === 'editor') {
        lastStaticKey = '';
        // The editor keeps its own dark workshop, whatever the room wears.
        wearStyle('neon');
        passage.stop();
        wornIn = null;
        scheduleNext(140);
        return;
      }

      // Poll W3C Gamepad API smoothly (supports 1..4 Xbox / PlayStation / Switch / 8BitDo controllers).
      const us = userSettingsRef.current;
      const scheme: GamepadScheme =
        us.gamepadScheme === 'precision'
          ? 'precision'
          : us.gamepadScheme === 'classic'
          ? 'classic'
          : sim.level.precision
          ? 'precision'
          : 'classic';
      const multiPads = pollAllBrowserGamepads(multiPadButtonsRef.current, scheme, us.padOverrides);
      const nextPadMap: Record<number, boolean[]> = {};
      const padIdxList: number[] = [];
      for (const mp of multiPads) {
        nextPadMap[mp.padIndex] = mp.nextButtons;
        padIdxList.push(mp.padIndex);
      }
      multiPadButtonsRef.current = nextPadMap;
      const prevPadList = connectedPadIndicesRef.current;
      if (
        padIdxList.length !== prevPadList.length ||
        padIdxList.some((v, idx) => v !== prevPadList[idx])
      ) {
        connectedPadIndicesRef.current = padIdxList;
        setConnectedPadIndices(padIdxList);
      }

      const pad = pollBrowserGamepad(padButtonsRef.current, scheme, us.padOverrides);
      padButtonsRef.current = pad.nextButtons;
      if (pad.connectedName !== gamepadNameRef.current) {
        gamepadNameRef.current = pad.connectedName;
        setGamepadName(pad.connectedName);
        if (!pad.connectedName && padInfoRef.current) {
          padInfoRef.current = null;
          setPadInfo(null);
        }
      }
      if (pad.active && (padInfoRef.current?.family !== pad.family || padInfoRef.current?.scheme !== scheme)) {
        padInfoRef.current = { family: pad.family, scheme };
        setPadInfo(padInfoRef.current);
      }

      // Menus (title, pause, options, chapter select, multiplayer lobby, first launch, map, end screens): full gamepad navigation.
      const padMenu = (padMenuRef.current ??= new PadMenuNavigator());
      const menuInput = {
        up: pad.held.up,
        down: pad.held.down,
        left: pad.held.left,
        right: pad.held.right,
        confirm: pad.edges.confirm,
        back: pad.edges.back,
      };
      const hasSubModal =
        optionsOpenRef.current ||
        chapterSelectOpenRef.current ||
        dressingOpenRef.current ||
        mpLobbyOpenRef.current ||
        onlineLobbyOpenRef.current ||
        feedbackOpenRef.current ||
        shareModalOpenRef.current ||
        raceSummaryOpenRef.current ||
        firstLaunchOpenRef.current ||
        sectorModalOpenRef.current ||
        saveSlotsOpenRef.current ||
        worldMapOpenRef.current;

      if (curMode === 'paused') {
        if (optionsOpenRef.current || notebookOpenRef.current || mpLobbyOpenRef.current || onlineLobbyOpenRef.current || feedbackOpenRef.current) {
          if (pad.connectedName) padMenu.update(menuInput, now);
        } else if (pad.edges.pause || pad.edges.back) {
          padMenu.reset();
          setMode('playing');
          scheduleNext(0);
          return;
        } else if (pad.connectedName) {
          padMenu.update({ ...menuInput, back: false }, now);
        }
      } else if (curMode === 'title') {
        if (pad.edges.confirm || pad.edges.pause) audioEngine.init();
        if (pad.edges.pause && !hasSubModal) {
          const btn = document.querySelector<HTMLButtonElement>('[data-start="true"]');
          if (btn) btn.click();
        } else if (pad.connectedName) {
          padMenu.update(menuInput, now);
        }
      } else if (curMode === 'gameover') {
        if (pad.connectedName) padMenu.update(menuInput, now);
      } else if (worldMapOpenRef.current) {
        if (pad.connectedName) padMenu.update(menuInput, now);
      } else {
        padMenu.reset();
      }

      if (curMode === 'paused' || curMode === 'gameover') {
        const pf = pipelineRef.current;
        const staticKey = `${curMode}|${viewW}x${viewH}|${canvas.width}|${pf.parallax}|${pf.autoTile}|${pf.lightmap}|${pf.emissive}|${pf.foreground}|${pf.grayscale}|${pf.screenShake !== false}`;
        if (staticKey !== lastStaticKey) {
          lastStaticKey = staticKey;
          rendererRef.current!.renderSimulation(ctx, sim, viewW, viewH, pf);
        }
        scheduleNext(pad.connectedName ? 16 : 160);
        return;
      }
      lastStaticKey = '';

      if (curMode === 'title') {
        sim.step(rawDt, inputRef.current, true);
        sim.haptics.length = 0;
      } else if (curMode === 'playing' && passage.holds) {
        sim.haptics.length = 0;
      } else if (curMode === 'playing') {
        if (activeCutsceneRef.current) {
          if (pad.edges.jump) {
            window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
          } else if (pad.edges.pause) {
            window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
          }
          sim.step(rawDt, IDLE_INPUT, false);
        } else if (worldMapOpenRef.current) {
          if (pad.edges.map || pad.edges.pause || pad.edges.back) {
            setWorldMapOpen(false);
          }
        } else if (sim.players.length > 1) {
          const anyPause = pad.edges.pause || multiPads.some((mp) => mp.edges.pause);
          const anyMap = pad.edges.map || multiPads.some((mp) => mp.edges.map);
          if (anyMap && sim.mpMode !== 'race' && (playKindRef.current === 'world' || playKindRef.current === 'world_playtest')) {
            setWorldMapOpen(true);
          } else if (anyPause) {
            setLiveMpSlots(sim.playerSlots.map((s) => ({ ...s })));
            setMode('paused');
          } else {
            const merged0 = mergeControlInputs(inputRef.current, pad.held);
            const inputs: InputState[] = [];
            const slots = sim.playerSlots;
            for (let si = 0; si < sim.players.length; si++) {
              const slot = slots[si];
              if (!slot) {
                inputs.push(si === 0 ? merged0 : IDLE_INPUT);
                continue;
              }
              if (slot.inputKind === 'kbd_p1') {
                inputs.push(splitInputsRef.current[0]);
              } else if (slot.inputKind === 'kbd_p2') {
                inputs.push(splitInputsRef.current[1]);
              } else if (slot.inputKind === 'pad') {
                const mp = multiPads.find((m) => m.padIndex === slot.padIndex);
                const inp = mp ? mp.held : IDLE_INPUT;
                inputs.push(inp);
                if (mp) {
                  if (mp.edges.jump) { audioEngine.init(); sim.triggerJump(inp, si); }
                  if (mp.edges.flip) { audioEngine.init(); sim.triggerFlip(si); }
                  if (mp.edges.dash) { audioEngine.init(); sim.triggerDash(inp, si); }
                  if (mp.edges.hack) { audioEngine.init(); sim.triggerHack(inp, si); }
                  if (mp.edges.interact) { audioEngine.init(); sim.triggerInteract(si); }
                  if (mp.edges.tube) { audioEngine.init(); sim.triggerGrabOrPlaceTube(); }
                  if (mp.edges.freeze) { audioEngine.init(); sim.triggerFreeze(si); }
                  if (mp.edges.slowTime) { audioEngine.init(); sim.triggerSlowTime(si); }
                  if (mp.edges.chronoSnap) { audioEngine.init(); sim.triggerChronoSnap(si); }
                  if (mp.edges.respawn) { audioEngine.init(); sim.smartRespawn(); }
                }
              } else {
                inputs.push(merged0);
              }
            }
            const speedScale = us.assist.enabled ? us.assist.gameSpeedPct / 100 : 1;
            sim.stepMulti(rawDt * speedScale, inputs, false);
          }
        } else {
          const soloMode = soloInputModeRef.current;
          const activeSoloPad =
            soloMode.kind === 'pad'
              ? multiPads.find((m) => m.padIndex === soloMode.padIndex) ?? null
              : soloMode.kind === 'auto'
                ? pad
                : null;
          if (pad.edges.map && (playKindRef.current === 'world' || playKindRef.current === 'world_playtest')) {
            setWorldMapOpen(true);
          } else if (pad.edges.pause || activeSoloPad?.edges.pause) {
            setLiveMpSlots([]);
            setMode('paused');
          } else {
            const kbdPart = soloMode.kind === 'pad' ? IDLE_INPUT : inputRef.current;
            const padPart = activeSoloPad ? activeSoloPad.held : IDLE_INPUT;
            const merged = mergeControlInputs(kbdPart, padPart);
            if (activeSoloPad?.edges.jump) {
              audioEngine.init();
              sim.triggerJump(merged);
            }
            if (activeSoloPad?.edges.flip) {
              audioEngine.init();
              sim.triggerFlip();
            }
            if (activeSoloPad?.edges.dash) {
              audioEngine.init();
              sim.triggerDash(merged);
            }
            if (activeSoloPad?.edges.hack) {
              audioEngine.init();
              sim.triggerHack(merged);
            }
            if (activeSoloPad?.edges.interact) {
              audioEngine.init();
              sim.triggerInteract();
            }
            if (activeSoloPad?.edges.tube) {
              audioEngine.init();
              sim.triggerGrabOrPlaceTube();
            }
            if (activeSoloPad?.edges.freeze) {
              audioEngine.init();
              sim.triggerFreeze();
            }
            if (activeSoloPad?.edges.slowTime) {
              audioEngine.init();
              sim.triggerSlowTime();
            }
            if (activeSoloPad?.edges.chronoSnap) {
              audioEngine.init();
              sim.triggerChronoSnap();
            }
            if (activeSoloPad?.edges.respawn) {
              audioEngine.init();
              sim.smartRespawn();
            }
            const speedScale = us.assist.enabled ? us.assist.gameSpeedPct / 100 : 1;
            sim.step(rawDt * speedScale, merged, false);

            // Solo chapter ghost recording & best-run playback
            if (playKindRef.current === 'world' && sim.outcome === 'none' && sim.currentRegionId) {
              const curCh = chapterOfRoom(chaptersOf(activeWorldRef.current), sim.currentRegionId);
              if (curCh) {
                if (ghostChapterIdxRef.current !== curCh.index) {
                  ghostChapterIdxRef.current = curCh.index;
                  ghostChapterStartRef.current = sim.elapsedTime;
                  ghostRecorderRef.current = new GhostRecorder(curCh.index);
                }
                const chTime = Math.max(0, sim.elapsedTime - ghostChapterStartRef.current);
                ghostRecorderRef.current?.record(
                  chTime,
                  sim.player.x,
                  sim.player.y,
                  sim.player.facing,
                  sim.player.gravDir,
                  sim.player.dashTimer > 0
                );
                if (us.showGhost) {
                  const best = ghostRunsRef.current[curCh.index];
                  sim.ghostPose = interpolateGhostPose(best, chTime);
                  sim.ghostTimeDiff = nearestGhostTimeDiff(best, chTime, sim.player.x, sim.player.y);
                } else {
                  sim.ghostPose = null;
                  sim.ghostTimeDiff = null;
                }
              }
            } else {
              sim.ghostPose = null;
              sim.ghostTimeDiff = null;
            }
          }
        }

        // Rumble: the game queues cues (dash, landing, bounce, death…); play them while on the controller.
        if (sim.haptics.length > 0) {
          if (us.vibration && padInfoRef.current && pad.connectedName) rumbleForHaptics(sim.haptics);
          sim.haptics.length = 0;
        }

        // Sync Metroidvania events ONLY when an event occurred (zero allocations on steady frames!)
        const curPlayKind = playKindRef.current;
        if (
          (curPlayKind === 'world' || curPlayKind === 'world_playtest') &&
          worldSaveRef.current &&
          (sim.pendingAbilityUnlock ||
            sim.lastCheckpointSaved ||
            sim.pendingRoomChange ||
            sim.pendingCutsceneTrigger ||
            sim.pendingTransition)
        ) {
          const curWorld = activeWorldRef.current;
          let saveDirty = false;
          let reactSaveNeedsSync = false;
          const nextSave: MetroidvaniaSaveState = {
            ...worldSaveRef.current,
            unlockedAbilities: { ...worldSaveRef.current.unlockedAbilities },
            visitedRoomIds: [...worldSaveRef.current.visitedRoomIds],
            activatedCheckpoints: [...(worldSaveRef.current.activatedCheckpoints ?? [])],
            playedCutscenes: Array.from(new Set([...worldSaveRef.current.playedCutscenes, ...sim.playedCutsceneIds])),
            fallen: sim.fallen.map((f) => ({ ...f })),
            roomDeltas: { ...worldSaveRef.current.roomDeltas },
          };

          if (sim.pendingAbilityUnlock) {
            nextSave.unlockedAbilities[sim.pendingAbilityUnlock] = true;
            nextSave.roomDeltas = sim.exportContinuousWorldDeltas(nextSave.roomDeltas);
            sim.pendingAbilityUnlock = null;
            saveDirty = true;
            reactSaveNeedsSync = true;
          }

          if (sim.lastCheckpointSaved) {
            const cpRoomId = sim.currentRegionId ?? nextSave.currentRoomId;
            const cpRoom = curWorld.rooms.find((r) => r.level.id === cpRoomId);
            const cpId = sim.lastCheckpointSaved.id;
            if (!nextSave.activatedCheckpoints!.includes(cpId)) {
              nextSave.activatedCheckpoints!.push(cpId);
            }
            nextSave.saveRoomId = cpRoomId;
            nextSave.saveSpawnX = sim.lastCheckpointSaved.x - (cpRoom ? (cpRoom.worldCol - sim.worldCol) * 64 : 0);
            nextSave.saveSpawnY = sim.lastCheckpointSaved.y - (cpRoom ? (cpRoom.worldRow - sim.worldRow) * 64 : 0);
            nextSave.hp = sim.player.hp;
            nextSave.keysHeld = sim.keysHeld;
            nextSave.score = sim.score;
            nextSave.elapsedTime = sim.elapsedTime;
            nextSave.deaths = sim.deaths;
            nextSave.roomDeltas = sim.exportContinuousWorldDeltas(nextSave.roomDeltas);
            sim.lastCheckpointSaved = null;
            saveDirty = true;
            reactSaveNeedsSync = true;
          }

          if (sim.pendingRoomChange) {
            const newRoomId = sim.pendingRoomChange;
            sim.pendingRoomChange = null;
            const prevRoomId = nextSave.currentRoomId;
            Object.assign(nextSave, accumulateRoomStats(nextSave, sim.elapsedTime, sim.deaths, newRoomId));
            // Leaving a chapter for the next one: show its numbers (and record a timed run).
            const chapters = chaptersOf(curWorld);
            const fromCh = chapterOfRoom(chapters, prevRoomId);
            const toCh = chapterOfRoom(chapters, newRoomId);
            if (sim.mpMode === 'race' && toCh && toCh.index > mpConfigRef.current.chapterIndex) {
              const winIdx = sim.raceLastWinner ?? 0;
              if (sim.players[winIdx]) {
                sim.players[winIdx].raceFinishTime = sim.elapsedTime;
              }
              sim.outcome = 'victory';
            }
            if (
              sim.players.length <= 1 &&
              fromCh &&
              toCh &&
              toCh.index === fromCh.index + 1 &&
              ghostRecorderRef.current &&
              ghostChapterIdxRef.current === fromCh.index
            ) {
              const elapsedGhost = Math.max(0, sim.elapsedTime - ghostChapterStartRef.current);
              if (saveBestGhostRun(fromCh.index, elapsedGhost, ghostRecorderRef.current.samples)) {
                ghostRunsRef.current = loadGhostRuns();
              }
              ghostChapterIdxRef.current = toCh.index;
              ghostChapterStartRef.current = sim.elapsedTime;
              ghostRecorderRef.current = new GhostRecorder(toCh.index);
            }
            if (fromCh && toCh && toCh.index === fromCh.index + 1 && curPlayKind === 'world' && sim.mpMode !== 'race' && fromCh.zone !== toCh.zone) {
              setChapterClear(buildChapterClear(curWorld, fromCh, nextSave, sim.elapsedTime, sim.deaths, sim.exportContinuousWorldDeltas(nextSave.roomDeltas)));
              const achMap: Record<number, AchievementId> = {
                1: 'ACH_CH1_CLEAR',
                2: 'ACH_CH2_CLEAR',
                3: 'ACH_CH3_CLEAR',
                4: 'ACH_CH4_CLEAR',
                5: 'ACH_CH5_CLEAR',
                6: 'ACH_CH6_CLEAR',
                7: 'ACH_CH7_CLEAR',
                8: 'ACH_CH8_CLEAR',
                9: 'ACH_CH9_CLEAR',
                10: 'ACH_CH10_CLEAR',
                11: 'ACH_CH11_CLEAR',
              };
              const chAch = achMap[fromCh.index];
              if (chAch) unlockAchievement(chAch);
            }
            if (toCh && nextSave.chapterRun?.index !== toCh.index) {
              nextSave.chapterRun = { index: toCh.index, startTime: sim.elapsedTime, startDeaths: sim.deaths };
            }
            nextSave.currentRoomId = newRoomId;
            if (!nextSave.visitedRoomIds.includes(newRoomId)) {
              nextSave.visitedRoomIds.push(newRoomId);
            }
            nextSave.roomDeltas = sim.exportContinuousWorldDeltas(nextSave.roomDeltas);
            nextSave.hp = sim.player.hp;
            nextSave.maxHp = sim.player.maxHp;
            nextSave.keysHeld = sim.keysHeld;
            nextSave.score = sim.score;
            nextSave.elapsedTime = sim.elapsedTime;
            nextSave.deaths = sim.deaths;
            const regRoom = curWorld.rooms.find((r) => r.level.id === newRoomId);
            if (regRoom) activeLevelRef.current = regRoom.level;
            saveDirty = true;
            reactSaveNeedsSync = true;
          }

          if (sim.pendingCutsceneTrigger) {
            const csId = sim.pendingCutsceneTrigger;
            sim.pendingCutsceneTrigger = null;
            if (!nextSave.playedCutscenes.includes(csId)) nextSave.playedCutscenes.push(csId);
            saveDirty = true;
            reactSaveNeedsSync = true;
            const seq = curWorld.cutscenes.find((c) => c.id === csId);
            if (seq?.aside) asidesRef.current.push(seq);
            else if (seq) {
              inputRef.current = { ...IDLE_INPUT };
              setActiveCutscene(seq);
            }
          }

          if (sim.pendingTransition) {
            const tr = sim.pendingTransition;
            sim.pendingTransition = null;
            nextSave.roomDeltas[tr.fromRoomId] = sim.exportRoomDelta();
            nextSave.currentRoomId = tr.targetRoomId;
            if (!nextSave.visitedRoomIds.includes(tr.targetRoomId)) {
              nextSave.visitedRoomIds.push(tr.targetRoomId);
            }
            nextSave.hp = sim.player.hp;
            nextSave.maxHp = sim.player.maxHp;
            nextSave.keysHeld = sim.keysHeld;
            nextSave.score = sim.score;
            nextSave.elapsedTime = sim.elapsedTime;
            saveDirty = true;
            reactSaveNeedsSync = true;

            const nextRoom = curWorld.rooms.find((r) => r.level.id === tr.targetRoomId);
            if (nextRoom) {
              activeLevelRef.current = nextRoom.level;
              const nextNeighbors = getRoomEdgeNeighbors(curWorld, nextRoom.level.id);
              sim.loadLevel(nextRoom.level, false, {
                worldMode: true,
                worldCol: nextRoom.worldCol,
                worldRow: nextRoom.worldRow,
                edgeNeighbors: nextNeighbors,
                unlockedAbilities: nextSave.unlockedAbilities,
                roomDelta: nextSave.roomDeltas[nextRoom.level.id],
                neighborDeltas: nextSave.roomDeltas,
                playedCutscenes: nextSave.playedCutscenes,
                entryEdge: oppositeEdge(tr.exitEdge),
                entryGlobalX: tr.globalX,
                entryGlobalY: tr.globalY,
                entryCameraGlobalX: tr.cameraGlobalX,
                entryCameraGlobalY: tr.cameraGlobalY,
                entryCameraZoom: sim.cameraZoom,
                prevZone: tr.zoneBlendFrom,
                carryOver: {
                  hp: nextSave.hp,
                  maxHp: nextSave.maxHp,
                  keysHeld: nextSave.keysHeld,
                  score: nextSave.score,
                  elapsedTime: nextSave.elapsedTime,
                  vx: tr.enterVx,
                  vy: tr.enterVy,
                  gravDir: tr.enterGravDir,
                  facing: tr.enterFacing,
                  visualFlip: sim.player.visualFlip,
                  tiltAngle: sim.player.tiltAngle,
                },
              });
              lastHudKey = '';
              lastToast = null;

              // Pre-warm next room's further neighbors asynchronously off the hot transition frame
              window.setTimeout(() => {
                if (disposed || !rendererRef.current) return;
                for (const nb of nextNeighbors) {
                  const full = curWorld.rooms.find((r) => r.level.id === nb.roomId);
                  if (full) rendererRef.current.prewarmWorldRoom(full.level.id, full.level, pipelineRef.current.autoTile);
                }
              }, 35);
            }
          }

          if (saveDirty) {
            nextSave.updatedAt = Date.now();
            worldSaveRef.current = nextSave;
            if (reactSaveNeedsSync) setWorldSave(nextSave);
            if (curPlayKind === 'world') {
              if (deferredSaveTimerRef.current) window.clearTimeout(deferredSaveTimerRef.current);
              deferredSaveTimerRef.current = window.setTimeout(() => {
                doing('sauvegarde');
                if (worldSaveRef.current && keepsSaveRef.current) saveMetroidvaniaSave(worldSaveRef.current);
              }, 90);
            }
          }
        }

        if (sim.outcome !== 'none' && recordedOutcomeRef.current !== sim.outcome) {
          recordedOutcomeRef.current = sim.outcome;
          const snap = sim.getHudSnapshot();
          lastHudKey = hudKeyOf(snap);
          setHud(snap);
          if (sim.outcome === 'victory') {
            if (sim.mpMode === 'race') {
              const sorted = [...snap.playersHud].sort((a, b) => {
                const aFin = a.raceFinishTime ?? Infinity;
                const bFin = b.raceFinishTime ?? Infinity;
                if (aFin !== bFin) return aFin - bFin;
                if (b.raceRoomWins !== a.raceRoomWins) return b.raceRoomWins - a.raceRoomWins;
                return (a.deaths ?? 0) - (b.deaths ?? 0);
              });
              const winSlot = sorted[0]?.index ?? 0;
              const raceChIdx = mpConfigRef.current.chapterIndex;
              const rec = recordChapterRaceWin(raceChIdx, snap.elapsedTime, winSlot);
              setRaceSummary({
                chapterIndex: raceChIdx,
                elapsedTime: snap.elapsedTime,
                players: snap.playersHud,
                bestTime: rec.records[raceChIdx]?.bestTime ?? snap.elapsedTime,
                newBest: rec.newBest,
              });
              raceSummaryOpenRef.current = true;
            } else {
              // Reaching an exit inside a timed chapter run closes and records that run.
              const runSave = worldSaveRef.current;
              let isCampaignEnding = false;
              if (playKindRef.current === 'world' && runSave) {
                const allCh = chaptersOf(activeWorldRef.current);
                const curRegId = sim.currentRegionId ?? runSave.currentRoomId;
                const ch = chapterOfRoom(allCh, curRegId);
                if (ch) {
                  if (sim.players.length <= 1 && ghostRecorderRef.current && ghostChapterIdxRef.current === ch.index) {
                    const chGhostTime = Math.max(0, sim.elapsedTime - ghostChapterStartRef.current);
                    if (saveBestGhostRun(ch.index, chGhostTime, ghostRecorderRef.current.samples)) {
                      ghostRunsRef.current = loadGhostRuns();
                    }
                  }
                  const elapsedCh = runSave.chapterRun?.index === ch.index ? sim.elapsedTime - runSave.chapterRun.startTime : (runSave.roomStats ? Object.values(runSave.roomStats).reduce((a, s) => a + s.time, 0) : sim.elapsedTime);
                  const deathsCh = runSave.chapterRun?.index === ch.index ? sim.deaths - runSave.chapterRun.startDeaths : 0;
                  recordChapterClear(ch.index, elapsedCh, deathsCh);
                  const st = accumulateRoomStats(runSave, sim.elapsedTime, sim.deaths, ch.roomIds[ch.roomIds.length - 1]);
                  const nextEndSave = {
                    ...runSave,
                    ...st,
                    elapsedTime: sim.elapsedTime,
                    deaths: sim.deaths,
                    roomDeltas: sim.exportContinuousWorldDeltas(runSave.roomDeltas),
                    chapterRun: undefined,
                    updatedAt: Date.now(),
                  };
                  worldSaveRef.current = nextEndSave;
                  setWorldSave(nextEndSave);
                  if (keepsSaveRef.current) saveMetroidvaniaSave(nextEndSave);
                  if (activeWorldRef.current.id === CAMPAIGN_ID && ch.index === allCh.length) {
                    isCampaignEnding = true;
                    if (IS_DEMO) {
                      unlockAchievement('ACH_CH4_CLEAR');
                    } else {
                      unlockAchievement('ACH_FINALE_CLEAR');
                    }
                  }
                }
              }
              setBestScores(
                recordLevelClear(
                  sim.level.id,
                  snap.score,
                  snap.elapsedTime,
                  snap.shardsCollected,
                  snap.shardsTotal
                )
              );
              if (isCampaignEnding) {
                setCampaignEndingOpen(true);
                campaignEndingOpenRef.current = true;
                audioEngine.setMusicScene('ending');
                audioEngine.setMusicCue(musicCueFor('ending', sim.level.zone, sim.currentRegionId));
              }
            }
          }
          setMode('gameover');
        }
      }

      const curOnline = onlineRoomRef.current;
      if (curMode === 'playing' && curOnline && curOnline.status === 'playing') {
        const localRoomId = sim.currentRegionId || sim.level.id;
        const pl = sim.player;
        onlineClient.sendLocalState({
          x: pl.x,
          y: pl.y,
          vx: pl.vx,
          vy: pl.vy,
          facing: pl.facing,
          gravDir: pl.gravDir,
          visualFlip: pl.visualFlip,
          tiltAngle: pl.tiltAngle,
          sx: pl.sx,
          sy: pl.sy,
          state: pl.state,
          runCycle: pl.runCycle,
          dashActive: pl.dashTimer > 0,
          inBubble: pl.bubbleRespawn !== null,
          hp: pl.hp,
          maxHp: pl.maxHp,
          gravCharge: pl.gravCharge,
          roomId: localRoomId,
          raceRoomWins: pl.raceRoomWins,
          deaths: sim.deaths,
        });
        if (sim.deaths > lastSentDeathsRef.current) {
          lastSentDeathsRef.current = sim.deaths;
          onlineClient.sendGameEvent({ kind: 'death', roomId: localRoomId });
        }
        if (lastSentRoomRef.current && localRoomId && localRoomId !== lastSentRoomRef.current && curOnline.mode === 'race') {
          onlineClient.sendGameEvent({ kind: 'room_win', roomId: lastSentRoomRef.current, elapsedTime: sim.elapsedTime });
        }
        lastSentRoomRef.current = localRoomId;
        if (sim.outcome === 'victory' && lastSentOutcomeRef.current !== 'victory') {
          lastSentOutcomeRef.current = 'victory';
          onlineClient.sendGameEvent({ kind: 'exit', roomId: localRoomId, elapsedTime: sim.elapsedTime });
        } else if (sim.outcome === 'none') {
          lastSentOutcomeRef.current = 'none';
        }
        rendererRef.current!.setRemotePeers(onlineClient.getInterpolatedPeers(localRoomId));
        rendererRef.current!.roster = rosterOf(curOnline, onlineClient.selfId);
      } else {
        rendererRef.current!.setRemotePeers([]);
        rendererRef.current!.roster = null;
      }

      const padNow = padInfoRef.current;
      rendererRef.current!.grappleKey = !padNow ? 'C' : padNow.scheme === 'precision' ? shoulderLabel(padNow.family, 'rb') : faceButtonLabel(padNow.family, 'right');
      {
        const rd = rendererRef.current!;
        const next = styleNow(curMode, sim, now);
        if (next !== rd.look) {
          if (curMode === 'playing' && wornIn === sim) {
            const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            passage.start(rd.look, next, campaignStyle(wornRoom) === rd.look && campaignStyle(sim.currentRegionId ?? '') === next, shown(), canvas.width, canvas.height, calm);
            sim.snapCamera();
          } else passage.stop();
          rd.wear(next);
        }
        // Through the airlock from one part of the story to the next.
        const beyond = curMode === 'playing' && sim.portalJump && !sim.portalJump.swapped ? campaignStyle(sim.portalJump.to.regionId) : null;
        if (beyond && beyond !== rd.look && campaignStyle(sim.currentRegionId ?? '') === rd.look) passage.arm(shown(), canvas.width, canvas.height);
        wornIn = curMode === 'title' ? null : sim;
        wornRoom = sim.currentRegionId ?? '';
        wearStyle(next);
        audioEngine.setStyle(next, passage.moment);
        setPassing(passage.holds);
        // A poster is laid over each chapter it opens, once the way is clear.
        setCards(curMode !== 'title' && !passage.holds);
        // The title of each style is a picture of its own; only the notebook's is drawn here.
        rd.glassOn = curMode !== 'title';
        rd.last = passage.still ? null : drawPassage;
        if (rd.glass && !rd.glassOn) rd.glass.used = false;
        folkAway(true);
        if (curMode !== 'title') rd.renderSimulation(ctx, sim, viewW, viewH, pipelineRef.current);
        else if (next === 'encre') {
          setPageColours(PAGES[3].paper, PAGES[3].ink);
          renderTitle(ctx, viewW, viewH, now / 1000);
        }
        folkAway(false);
        if (curMode === 'title') passage.draw(ctx);
        uncover();
        spent = performance.now() - began;
        if (curMode === 'playing' && rd.nextLook) audioEngine.expectStyle(rd.nextLook);
      }

      // Audio: recorded-music cue (campaign and title), intensity layer while moving, world ambience.
      {
        const live = curMode === 'playing' && !activeCutsceneRef.current && !worldMapOpenRef.current;
        if (curMode === 'title' || curMode === 'playing' || curMode === 'paused') {
          const campaign = playKindRef.current === 'world' || curMode === 'title';
          const encore = ENCORES.some((e) => e.id === sim.level.id);
          const cue = campaign || encore ? musicCueFor(curMode === 'title' ? 'title' : 'play', sim.level.zone, encore ? sim.level.id : sim.currentRegionId) : null;
          audioEngine.setMusicCue(cue);
          if (Math.abs(sim.player.vx) > 40 || !sim.player.grounded) lastMovedAt = now;
          audioEngine.setMusicIntensity(now - lastMovedAt < 2500 ? 1 : 0.3);
          // The last crossing has a music of its own.
          const danger = curMode === 'title' || cue === 'finale' ? 0 : sim.tension();
          const boss = curMode === 'title' ? null : sim.bossAround();
          audioEngine.setGameplayState(sim.player.slowTimer > 0 && curMode !== 'title', danger > 0 || Boolean(boss), danger === 2 || Boolean(boss?.overdrive));
        }
        audioEngine.updateWorld(rawDt, sim.level.zone, live ? rendererRef.current!.collectAudioFrame(sim) : null, live);
      }

      // Update live carved Minimap directly at 60 FPS (zero React re-renders, zero GC!)
      if (
        curMode === 'playing' &&
        (playKindRef.current === 'world' || playKindRef.current === 'world_playtest') &&
        minimapCanvasRef.current &&
        worldSaveRef.current &&
        !activeCutsceneRef.current &&
        !worldMapOpenRef.current
      ) {
        drawLiveMinimap(
          minimapCanvasRef.current,
          activeWorldRef.current,
          worldSaveRef.current,
          sim.worldCol + sim.player.x / 64,
          sim.worldRow + sim.player.y / 64,
          mapPlayersOf(sim, rendererRef.current!)
        );
      }

      // Sync React HUD only when displayed values actually change (zero idle React churn)
      hudTick += rawDt;
      if (hudTick >= 0.1 && curMode === 'playing') {
        hudTick = 0;
        const snap = sim.getHudSnapshot();
        // Precision worlds count shards per chapter.
        if ((playKindRef.current === 'world' || playKindRef.current === 'world_playtest') && sim.currentRegionId && sim.level.precision) {
          const w = activeWorldRef.current;
          const ch = chapterOfRoom(chaptersOf(w), sim.currentRegionId);
          if (ch) {
            const total = shardTotal(w, ch);
            snap.shardsCollected = Math.max(0, total - sim.shardsRemainingIn(chapterRoomSet(ch)));
            snap.shardsTotal = total;
          }
        }
        const key = hudKeyOf(snap);
        if (key !== lastHudKey) {
          lastHudKey = key;
          setHud(snap);
          if (sim.sideTurns > 0) unlockAchievement('ACH_FIRST_FLIP');
          if (snap.shardsCollected > 0) unlockAchievement('ACH_FIRST_SHARD');
          if (snap.shardsCollected > shardsSeen && playKindRef.current === 'world' && activeWorldRef.current.id === CAMPAIGN_ID && worldSaveRef.current) {
            const w = activeWorldRef.current;
            const deltas = sim.exportContinuousWorldDeltas(worldSaveRef.current.roomDeltas);
            const news = fillTrunk(chaptersOf(w).map((ch) => ({ index: ch.index, ...countShards(w, deltas, ch.roomIds) })));
            if (news.costumes.length || news.encores.length) setBought((l) => [...l, ...news.costumes.map((costume) => ({ costume })), ...news.encores.map((encore) => ({ encore }))]);
          }
          shardsSeen = snap.shardsCollected;
        }
        if (sim.toastMessage !== lastToast) {
          lastToast = sim.toastMessage;
          setToast(sim.toastMessage);
        }
      }

      scheduleNext(0);
    };
    scheduleNext(0);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      if (deferredSaveTimerRef.current) window.clearTimeout(deferredSaveTimerRef.current);
      window.removeEventListener('resize', resize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadIntoSimulation = useCallback((lvl: LevelData, nextMode: AppMode) => {
    setActiveLevel(cloneLevel(lvl));
    activeLevelRef.current = lvl;
    recordedOutcomeRef.current = null;
    setActiveCutscene(null);
    setWorldMapOpen(false);
    setRaceSummary(null);
    audioEngine.setPlayerCountHint(1);
    ghostRecorderRef.current = null;
    ghostChapterIdxRef.current = null;
    if (simRef.current) {
      simRef.current.ghostPose = null;
      simRef.current.ghostTimeDiff = null;
      simRef.current.loadLevel(lvl, true, {});
      const a = userSettingsRef.current.assist;
      simRef.current.assist.infiniteDash = a.enabled && a.infiniteDash;
      simRef.current.assist.infiniteFlip = a.enabled && a.infiniteFlip;
      simRef.current.assist.invincible = a.enabled && a.invincible;
      setHud(simRef.current.getHudSnapshot());
      setToast(null);
    }
    setMode(nextMode);
  }, []);

  const launchWorldSession = useCallback(
    (
      world: WorldData,
      saveState: MetroidvaniaSaveState,
      kind: 'world' | 'world_playtest',
      multiplayerOpt?: WorldMultiplayer,
      keepsSave = !multiplayerOpt
    ) => {
      audioEngine.init();
      const room = world.rooms.find((r) => r.level.id === saveState.currentRoomId) ?? world.rooms[0];
      if (!room) return;
      keepsSaveRef.current = keepsSave;
      if (kind === 'world') lastMpTestRef.current = null;
      if (world.id === CAMPAIGN_ID) {
        // A save made before a power could be lost: the story gives them all on the way here.
        saveState = { ...saveState, unlockedAbilities: { ...saveState.unlockedAbilities, ...abilitiesBefore(world, room.level.id) } };
      }
      mpStartRef.current = multiplayerOpt ? { world: cloneWorld(world), save: structuredClone(saveState), kind, mp: multiplayerOpt } : null;
      setChapterClear(null);
      setCampaignEndingOpen(false);
      setRaceSummary(null);
      setActiveWorld(cloneWorld(world));
      setWorldSave(saveState);
      worldSaveRef.current = saveState;
      setPlayKind(kind);
      setIsPlaytest(kind === 'world_playtest');
      setSectorModalOpen(false);
      setWorldMapOpen(false);
      setActiveCutscene(null);
      recordedOutcomeRef.current = null;
      setActiveLevel(cloneLevel(room.level));
      activeLevelRef.current = room.level;
      rendererRef.current?.invalidateWorldCaches();
      const playerCount = multiplayerOpt && multiplayerOpt.slots.length >= 2 ? multiplayerOpt.slots.length : 1;
      audioEngine.setPlayerCountHint(playerCount);
      if (playerCount <= 1 && kind === 'world') {
        const ch = chapterOfRoom(chaptersOf(world), room.level.id);
        ghostChapterIdxRef.current = ch ? ch.index : null;
        ghostChapterStartRef.current = saveState.elapsedTime;
        ghostRecorderRef.current = ch ? new GhostRecorder(ch.index) : null;
      } else {
        ghostChapterIdxRef.current = null;
        ghostRecorderRef.current = null;
      }
      if (simRef.current) {
        simRef.current.ghostPose = null;
        simRef.current.ghostTimeDiff = null;
        const compiled = compileWorldToContinuousPlayfield(
          world,
          saveState,
          kind === 'world_playtest' ? room.level.id : undefined
        );
        // Prewarm distinct biome backdrops once so crossing between biomes never stutters
        const seenZones = new Set<number>();
        for (const wr of world.rooms) {
          if (styleOfRoom(wr.level) === 'neon' && !seenZones.has(wr.level.zone)) {
            seenZones.add(wr.level.zone);
            rendererRef.current?.prewarmZoneBackdrop(wr.level.zone);
          }
        }
        simRef.current.loadLevel(compiled.level, true, {
          worldMode: true,
          continuousWorld: compiled,
          unlockedAbilities: saveState.unlockedAbilities,
          playedCutscenes: saveState.playedCutscenes,
          activatedCheckpoints: saveState.activatedCheckpoints,
          multiplayer: multiplayerOpt,
          carryOver: {
            hp: saveState.hp,
            maxHp: saveState.maxHp,
            keysHeld: saveState.keysHeld,
            score: saveState.score,
            elapsedTime: saveState.elapsedTime,
            deaths: saveState.deaths ?? 0,
            fallen: saveState.fallen ?? [],
          },
        });
        setHud(simRef.current.getHudSnapshot());
        const a = userSettingsRef.current.assist;
        simRef.current.assist.infiniteDash = a.enabled && a.infiniteDash;
        simRef.current.assist.infiniteFlip = a.enabled && a.infiniteFlip;
        simRef.current.assist.invincible = a.enabled && a.invincible;
        setToast(null);
      }
      setMode('playing');
    },
    []
  );

  /** The game in the world as it stands right now, ready to be saved or taken up by several players. */
  const takeStock = useCallback((): MetroidvaniaSaveState | null => {
    if (playKindRef.current === 'standalone') return null;
    const sim = simRef.current;
    const curSave = worldSaveRef.current;
    const curWorld = activeWorldRef.current;
    if (!sim || !curSave) return null;
    const curRoomId = sim.currentRegionId ?? curSave.currentRoomId;
    const regRoom = curWorld.rooms.find((r) => r.level.id === curRoomId);
    const safePt = sim.safeRespawnPoint ?? { x: sim.player.x, y: sim.player.y };
    const localSaveX = regRoom ? safePt.x - (regRoom.worldCol - sim.worldCol) * 64 : curSave.saveSpawnX;
    const localSaveY = regRoom ? safePt.y - (regRoom.worldRow - sim.worldRow) * 64 : curSave.saveSpawnY;
    const visited = curSave.visitedRoomIds.includes(curRoomId)
      ? [...curSave.visitedRoomIds]
      : [...curSave.visitedRoomIds, curRoomId];
    const nextSave: MetroidvaniaSaveState = {
      ...curSave,
      currentRoomId: curRoomId,
      saveRoomId: curRoomId,
      saveSpawnX: Number.isFinite(localSaveX) ? localSaveX : curSave.saveSpawnX,
      saveSpawnY: Number.isFinite(localSaveY) ? localSaveY : curSave.saveSpawnY,
      visitedRoomIds: visited,
      activatedCheckpoints: Array.from(
        new Set([...(curSave.activatedCheckpoints ?? []), ...sim.activatedCheckpointIds])
      ),
      playedCutscenes: Array.from(
        new Set([...(curSave.playedCutscenes ?? []), ...sim.playedCutsceneIds])
      ),
      unlockedAbilities: {
        ...curSave.unlockedAbilities,
        ...sim.level.abilities,
      },
      hp: Math.max(1, sim.player.hp),
      maxHp: sim.player.maxHp,
      keysHeld: sim.keysHeld,
      score: sim.score,
      elapsedTime: sim.elapsedTime,
      deaths: sim.deaths,
      fallen: sim.fallen.map((f) => ({ ...f })),
      roomDeltas: sim.exportContinuousWorldDeltas(curSave.roomDeltas),
      updatedAt: Date.now(),
    };
    Object.assign(nextSave, accumulateRoomStats(nextSave, sim.elapsedTime, sim.deaths, curRoomId));
    if (regRoom) activeLevelRef.current = regRoom.level;
    worldSaveRef.current = nextSave;
    setWorldSave(nextSave);
    return nextSave;
  }, []);

  const launchMultiplayerSession = useCallback(
    (cfg: MultiplayerLaunchConfig) => {
      setMpConfig(cfg);
      mpConfigRef.current = cfg;
      setMpLobbyOpen(false);
      const mp: WorldMultiplayer = { mode: cfg.mode, slots: cfg.slots, solidPlayers: cfg.solidPlayers, chainedPlayers: Boolean(cfg.chainedPlayers) };
      const chapters = chaptersOf(activeWorld);
      if (cfg.here) {
        // The game goes on where it is, with everything done so far; what they do together stays in the save.
        const paused = modeRef.current === 'paused';
        if (paused && playKindRef.current === 'standalone') {
          playTestTogetherRef.current(cfg);
          return;
        }
        const now = paused ? takeStock() : loadMetroidvaniaSave(activeWorld.id);
        if (now) {
          const kind = paused && playKindRef.current === 'world_playtest' ? 'world_playtest' : 'world';
          const race = cfg.mode === 'race';
          const keeps = kind === 'world' && !race && (!paused || keepsSaveRef.current);
          if (kind === 'world' && (!paused || keepsSaveRef.current)) saveMetroidvaniaSave(now);
          const here = { ...cfg, chapterIndex: chapterOfRoom(chapters, now.currentRoomId)?.index ?? 1 };
          setMpConfig(here);
          mpConfigRef.current = here;
          if (kind === 'world_playtest') lastMpTestRef.current = mp;
          const save = { ...now, hp: now.maxHp, playedCutscenes: race ? activeWorld.cutscenes.map((c) => c.id) : now.playedCutscenes };
          launchWorldSession(activeWorld, save, kind, mp, keeps);
          return;
        }
      }
      const ch = chapters.find((c) => c.index === cfg.chapterIndex) ?? chapters[0];
      const startId = ch?.firstRoomId ?? activeWorld.startRoomId;
      const freshSave = makeFreshWorldSave(activeWorld, startId);
      // Race mode skips already-triggered story cutscenes in the chapter so players run uninterrupted
      if (cfg.mode === 'race') {
        freshSave.playedCutscenes = activeWorld.cutscenes.map((c) => c.id);
      }
      launchWorldSession(activeWorld, freshSave, 'world', mp);
    },
    [activeWorld, launchWorldSession, takeStock]
  );

  /** The same race again, from the same place. */
  const handleRematch = useCallback(() => {
    const from = mpStartRef.current;
    if (from) launchWorldSession(from.world, from.save, from.kind, { ...from.mp, slots: mpConfigRef.current.slots });
    else if (lastMpTestRef.current) playTestTogetherRef.current(mpConfigRef.current);
    else launchMultiplayerSession(mpConfigRef.current);
  }, [launchMultiplayerSession, launchWorldSession]);

  const handleSelectChapter = useCallback((chapter: 'world' | 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5') => {
    const nextWorld =
      chapter === 'world'
        ? loadCampaign()
        : chapter === 'ch5'
        ? createChapterFiveWorld()
        : chapter === 'ch4'
          ? createChapterFourWorld()
          : chapter === 'ch3'
            ? createChapterThreeWorld()
            : chapter === 'ch2'
              ? createChapterTwoWorld()
              : createGrandWorld();
    setActiveWorld(nextWorld);
    const existing = loadMetroidvaniaSave(nextWorld.id);
    setWorldSave(existing);
    const startRoom = nextWorld.rooms.find((r) => r.level.id === nextWorld.startRoomId) ?? nextWorld.rooms[0];
    if (startRoom) {
      setActiveLevel(cloneLevel(startRoom.level));
    }
  }, []);

  const handleStartOrContinueWorld = useCallback(() => {
    const existing = loadMetroidvaniaSave(activeWorld.id);
    if (!existing) {
      const fresh = makeFreshWorldSave(activeWorld);
      createSaveSlot(activeWorld.id, lang === 'fr' ? 'Partie 1' : 'Run 1', fresh);
      setSaveSlotsVersion((v) => v + 1);
      launchWorldSession(activeWorld, fresh, 'world');
      return;
    }
    launchWorldSession(activeWorld, existing, 'world');
  }, [activeWorld, lang, launchWorldSession]);

  const handleStartNewWorld = useCallback(() => {
    setSaveSlotsMode('create');
  }, []);

  const handleCreateNamedSave = useCallback(
    (name: string) => {
      const fresh = makeFreshWorldSave(activeWorld);
      const created = createSaveSlot(activeWorld.id, name, fresh);
      setSaveSlotsVersion((v) => v + 1);
      setSaveSlotsMode(null);
      const toLaunch = created?.save ?? fresh;
      setWorldSave(toLaunch);
      launchWorldSession(activeWorld, toLaunch, 'world');
    },
    [activeWorld, launchWorldSession]
  );

  const handleLoadNamedSave = useCallback(
    (slotId: string) => {
      const slot = selectSaveSlot(activeWorld.id, slotId);
      if (!slot) return;
      setSaveSlotsVersion((v) => v + 1);
      setSaveSlotsMode(null);
      setWorldSave(slot.save);
      launchWorldSession(activeWorld, slot.save, 'world');
    },
    [activeWorld, launchWorldSession]
  );

  /** Replays a chapter already reached: progress and shards are kept, a new timed run starts. */
  const handlePickChapter = useCallback(
    (index: number) => {
      const chapter = chaptersOf(activeWorld).find((c) => c.index === index);
      const room = chapter && activeWorld.rooms.find((r) => r.level.id === chapter.firstRoomId);
      if (!chapter || !room) return;
      const base = loadMetroidvaniaSave(activeWorld.id) ?? makeFreshWorldSave(activeWorld);
      const spawn = roomSpawnPoint(room.level);
      const deaths = base.deaths ?? 0;
      const next: MetroidvaniaSaveState = {
        ...base,
        unlockedAbilities: { ...base.unlockedAbilities, ...abilitiesBefore(activeWorld, chapter.firstRoomId) },
        currentRoomId: chapter.firstRoomId,
        saveRoomId: chapter.firstRoomId,
        saveSpawnX: spawn.x,
        saveSpawnY: spawn.y,
        visitedRoomIds: base.visitedRoomIds.includes(chapter.firstRoomId) ? base.visitedRoomIds : [...base.visitedRoomIds, chapter.firstRoomId],
        roomEnter: { roomId: chapter.firstRoomId, time: base.elapsedTime, deaths },
        chapterRun: { index, startTime: base.elapsedTime, startDeaths: deaths },
        // Whoever was beaten there is to be faced again.
        playedCutscenes: base.playedCutscenes.filter((id) => !activeWorld.rooms.some((r) => chapter.roomIds.includes(r.level.id) && r.level.entities.some((e) => e.kind === 'duel' && id === `duel_${e.duel}`))),
        updatedAt: Date.now(),
      };
      saveMetroidvaniaSave(next);
      setChapterSelectOpen(false);
      launchWorldSession(activeWorld, next, 'world');
    },
    [activeWorld, launchWorldSession]
  );

  /**
   * Deaths and time per room (playtest feedback): a CSV file, or the same text copied when the game runs inside
   * another page, where a browser blocks downloads. Returns whether it was done.
   */
  const handleExportChapterStats = useCallback(async (): Promise<boolean> => {
    const save = loadMetroidvaniaSave(activeWorld.id);
    if (!save) return false;
    const csv = exportRoomStatsCsv(activeWorld, save);
    if (STATS_ARE_COPIED) {
      try {
        await navigator.clipboard.writeText(csv);
        return true;
      } catch {
        return false;
      }
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `gravity-protocol-test-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return true;
  }, [activeWorld]);

  const flushCampaignSave = useCallback(() => {
    if (playKindRef.current !== 'world') return;
    const now = takeStock();
    if (now && keepsSaveRef.current) saveMetroidvaniaSave(now);
  }, [takeStock]);

  const handleOpenWorldStudio = useCallback(() => {
    flushCampaignSave();
    const firstRoom = activeWorld.rooms.find((r) => r.level.id === activeWorld.startRoomId) ?? activeWorld.rooms[0];
    if (firstRoom) setEditorLevel(cloneLevel(firstRoom.level));
    setEditorWorldMode(true);
    setEditorInitialTab('atlas');
    setMode('editor');
  }, [activeWorld, flushCampaignSave]);

  const startPlay = useCallback(() => {
    setPlayKind('standalone');
    audioEngine.init();
    setIsPlaytest(false);
    setSectorModalOpen(false);
    loadIntoSimulation(activeLevel, 'playing');
  }, [activeLevel, loadIntoSimulation]);

  // Unified keyboard listener & focus-loss input hygiene
  useEffect(() => {
    const clearHeld = () => {
      inputRef.current = { ...IDLE_INPUT };
      splitInputsRef.current = [{ ...IDLE_INPUT }, { ...IDLE_INPUT }];
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const curMode = modeRef.current;
      if (curMode === 'editor') return;
      // A real key press: back to keyboard symbols (the pad's own synthetic Space / Escape do not count).
      if (e.isTrusted && padInfoRef.current) {
        padInfoRef.current = null;
        setPadInfo(null);
        padMenuRef.current?.reset();
      }

      const targetTag = (e.target as HTMLElement | null)?.tagName;
      const isTextInput = targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT';

      if (!isTextInput && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) {
        e.preventDefault();
      }

      if (curMode === 'title') {
        const modalOpen =
          sectorModalOpenRef.current ||
          optionsOpenRef.current ||
          chapterSelectOpenRef.current ||
          dressingOpenRef.current ||
          mpLobbyOpenRef.current ||
          onlineLobbyOpenRef.current ||
          feedbackOpenRef.current ||
          shareModalOpenRef.current ||
          saveSlotsOpenRef.current ||
          firstLaunchOpenRef.current;
        if (!modalOpen && !isTextInput && (e.code === 'Enter' || e.code === 'Space')) {
          handleStartOrContinueWorld();
        }
        return;
      }

      if (curMode === 'paused') {
        if (optionsOpenRef.current || notebookOpenRef.current || mpLobbyOpenRef.current || onlineLobbyOpenRef.current || feedbackOpenRef.current) return;
        if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) {
          setMode('playing');
        }
        return;
      }

      if (curMode !== 'playing') return;
      if (activeCutsceneRef.current) return;

      if (!e.repeat && e.code === 'Tab' && simRef.current?.mpMode !== 'race' && (playKindRef.current === 'world' || playKindRef.current === 'world_playtest')) {
        clearHeld();
        setWorldMapOpen((v) => !v);
        return;
      }
      if (worldMapOpenRef.current) {
        if (!e.repeat && e.code === 'Escape') setWorldMapOpen(false);
        return;
      }

      audioEngine.init();
      const sim = simRef.current;
      if (!sim) return;

      // Split keyboard for local multiplayer (2-8 players)
      if (sim.players.length > 1) {
        const sp = resolveSplitKeyboardAction(e.code, e.key, keyboardLayoutRef.current);
        if (!sp) return;
        const targetKind = sp.playerIndex === 0 ? 'kbd_p1' : 'kbd_p2';
        const slotIdx = sim.playerSlots.findIndex((s) => s.inputKind === targetKind);
        if (!e.repeat && sp.action === 'pause') {
          clearHeld();
          setLiveMpSlots(sim.playerSlots.map((s) => ({ ...s })));
          setMode('paused');
          return;
        }
        if (slotIdx < 0) return;
        const kbdState = splitInputsRef.current[sp.playerIndex];
        if (sp.action === 'left') kbdState.left = true;
        else if (sp.action === 'right') kbdState.right = true;
        else if (sp.action === 'up') kbdState.up = true;
        else if (sp.action === 'down') kbdState.down = true;
        else if (sp.action === 'jump') kbdState.jumpHeld = true;
        else if (sp.action === 'dash') kbdState.dashHeld = true;

        if (!e.repeat && slotIdx < sim.players.length) {
          if (sp.action === 'jump') sim.triggerJump(kbdState, slotIdx);
          else if (sp.action === 'flip') sim.triggerFlip(slotIdx);
          else if (sp.action === 'dash') sim.triggerDash(kbdState, slotIdx);
          else if (sp.action === 'freeze') sim.triggerFreeze(slotIdx);
          else if (sp.action === 'slowTime') sim.triggerSlowTime(slotIdx);
          else if (sp.action === 'interact') sim.triggerInteract(slotIdx);
          else if (sp.action === 'hack') sim.triggerHack(kbdState, slotIdx);
          else if (sp.action === 'respawn') sim.smartRespawn();
        }
        return;
      }

      const action = resolveKeyboardAction(e.code, e.key, keyboardLayoutRef.current, userSettingsRef.current.keyOverrides);
      if (!action) return;

      // When solo player locks input strictly to a gamepad, ignore gameplay keys (keep pause/mute)
      if (soloInputModeRef.current.kind === 'pad' && action !== 'pause' && action !== 'mute') {
        return;
      }

      if (action === 'left') inputRef.current.left = true;
      else if (action === 'right') inputRef.current.right = true;
      else if (action === 'up') inputRef.current.up = true;
      else if (action === 'down') inputRef.current.down = true;
      else if (action === 'magnetAttract') inputRef.current.magnetAttract = true;
      else if (action === 'magnetRepel') inputRef.current.magnetRepel = true;

      if (!e.repeat) {
        // Only Space jumps: Up (W / Z / ↑) is a direction (aim a dash, read a terminal), never a jump.
        if (action === 'jump') {
          inputRef.current.jumpHeld = true;
          sim.triggerJump(inputRef.current);
        } else if (action === 'flip') {
          sim.triggerFlip();
        } else if (action === 'dash') {
          inputRef.current.dashHeld = true;
          sim.triggerDash(inputRef.current);
        } else if (action === 'hack') {
          sim.triggerHack(inputRef.current);
        } else if (action === 'interact') {
          sim.triggerInteract();
        } else if (action === 'tube') {
          sim.triggerGrabOrPlaceTube();
        } else if (action === 'freeze') {
          sim.triggerFreeze();
        } else if (action === 'slowTime') {
          sim.triggerSlowTime();
        } else if (action === 'chronoSnap') {
          sim.triggerChronoSnap();
        } else if (action === 'respawn') {
          sim.smartRespawn();
        } else if (action === 'mute') {
          setMuted((m) => {
            audioEngine.setMuted(!m);
            return !m;
          });
        } else if (action === 'pause') {
          clearHeld();
          setMode('paused');
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if ((simRef.current?.players.length ?? 1) > 1) {
        const sp = resolveSplitKeyboardAction(e.code, e.key, keyboardLayoutRef.current);
        if (sp) {
          const kbdState = splitInputsRef.current[sp.playerIndex];
          if (sp.action === 'left') kbdState.left = false;
          else if (sp.action === 'right') kbdState.right = false;
          else if (sp.action === 'up') kbdState.up = false;
          else if (sp.action === 'down') kbdState.down = false;
          else if (sp.action === 'jump') kbdState.jumpHeld = false;
          else if (sp.action === 'dash') kbdState.dashHeld = false;
        }
      }
      const action = resolveKeyboardAction(e.code, e.key, keyboardLayoutRef.current, userSettingsRef.current.keyOverrides);
      if (action === 'left') inputRef.current.left = false;
      else if (action === 'right') inputRef.current.right = false;
      else if (action === 'up') inputRef.current.up = false;
      else if (action === 'down') inputRef.current.down = false;
      else if (action === 'magnetAttract') inputRef.current.magnetAttract = false;
      else if (action === 'magnetRepel') inputRef.current.magnetRepel = false;
      else if (action === 'jump') inputRef.current.jumpHeld = false;
      else if (action === 'dash') inputRef.current.dashHeld = false;
    };

    const onGamepadChange = () => {
      const pad = pollBrowserGamepad(padButtonsRef.current);
      if (pad.connectedName !== gamepadNameRef.current) {
        gamepadNameRef.current = pad.connectedName;
        setGamepadName(pad.connectedName);
      }
    };

    const onFocusLost = () => {
      clearHeld();
      if (modeRef.current === 'playing' && !activeCutsceneRef.current && loadDisplaySettings().pauseOnBlur) {
        flushCampaignSave();
        setMode('paused');
      }
    };

    const onVisibility = () => {
      if (document.hidden) onFocusLost();
    };

    const unsubPlatformBlur = subscribeWindowBlur(onFocusLost);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('gamepadconnected', onGamepadChange);
    window.addEventListener('gamepaddisconnected', onGamepadChange);
    window.addEventListener('blur', onFocusLost);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      unsubPlatformBlur();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('gamepadconnected', onGamepadChange);
      window.removeEventListener('gamepaddisconnected', onGamepadChange);
      window.removeEventListener('blur', onFocusLost);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [sectorModalOpen, startPlay, handleStartOrContinueWorld, flushCampaignSave]);

  const handleSelectPlayLevel = (lvl: LevelData, customDescent = false) => {
    setPlayKind('standalone');
    audioEngine.init();
    setSectorModalOpen(false);
    setIsPlaytest(false);
    if (customDescent) {
      setActivePlaylist(customLevels);
      setPlaylistIndex(0);
    } else {
      const idx = CAMPAIGN_LEVELS.findIndex((c) => c.id === lvl.id);
      if (idx >= 0) {
        setActivePlaylist(CAMPAIGN_LEVELS);
        setPlaylistIndex(idx);
      } else {
        setActivePlaylist([lvl]);
        setPlaylistIndex(0);
      }
    }
    loadIntoSimulation(lvl, 'playing');
  };

  const handlePlayEncore = (e: Encore) => {
    setDressingOpen(false);
    handleSelectPlayLevel(encoreLevel(e));
  };

  const handleOpenEditorWith = (lvl: LevelData) => {
    setSectorModalOpen(false);
    setEditorWorldMode(false);
    setEditorInitialTab('room');
    const copy = cloneLevel(lvl);
    if (copy.isBuiltIn) {
      copy.id = `custom_${Date.now().toString(36)}`;
      copy.name = `${copy.name.split('—')[1]?.trim() || copy.name} Remix`;
      copy.isBuiltIn = false;
    }
    setEditorLevel(copy);
    setMode('editor');
  };

  const hideCard = useCallback(() => setCardShown(null), []);

  /** The last scene of the story ends the game; with the twelve cards, there is one more. */
  const endCutscene = useCallback((id: string) => {
    const sim = simRef.current;
    const last = LAST_SCENES.has(id) || (IS_DEMO && id === DEMO_LAST_SCENE);
    if (!sim || !last || activeWorldRef.current.id !== CAMPAIGN_ID) return setActiveCutscene(null);
    if (id === 'fin_eteint') unlockAchievement('ACH_LIGHTS_OUT');
    if (id === 'fin_reste') unlockAchievement('ACH_STAY_LIT');
    const cards = countCards(activeWorldRef.current, sim.exportContinuousWorldDeltas(worldSaveRef.current?.roomDeltas ?? {}));
    const more = id !== 'fin_trieste' && cards >= CARDS.length ? activeWorldRef.current.cutscenes.find((c) => c.id === 'fin_trieste') : undefined;
    setActiveCutscene(more ?? null);
    if (more) return;
    if (id === 'fin_trieste') unlockAchievement('ACH_CARDS');
    sim.outcome = 'victory';
  }, []);

  const chapterIndexOf = useCallback((roomId: string): number => chapterOfRoom(chaptersOf(activeWorldRef.current), roomId)?.index ?? 1, []);

  const handleSaveWorldData = useCallback((w: WorldData): WorldData => {
    if (w.id === CAMPAIGN_ID) {
      // The campaign itself: keep the edited rooms as your edits of the campaign, not as a new world.
      storeRoomEdits(createCampaign(), w);
      const campaign = loadCampaign();
      setActiveWorld(cloneWorld(campaign));
      return campaign;
    }
    const nextList = saveWorld(w);
    setSavedWorlds(nextList);
    unlockAchievement('ACH_WORLD_ARCHITECT');
    const saved = nextList.find((x) => x.name === w.name && x.rooms.length === w.rooms.length) ?? nextList[0] ?? w;
    setActiveWorld(cloneWorld(saved));
    return saved;
  }, []);

  /**
   * Saves the studio's world as you edit (no Save click needed). The game's world keeps your edits
   * laid over the campaign; a draft is written to the library. Returns whether it was stored, and
   * which game rooms now carry your edits.
   */
  const handleAutosaveWorld = useCallback((w: WorldData): { ok: boolean; editedRoomIds: string[] } => {
    if (w.id === CAMPAIGN_ID) {
      const stored = storeRoomEdits(createCampaign(), w);
      return { ok: stored >= 0, editedRoomIds: editedRoomIds(CAMPAIGN_ID) };
    }
    const list = saveWorld(w);
    setSavedWorlds(list);
    return { ok: loadWorlds().some((x) => x.id === w.id), editedRoomIds: [] };
  }, []);

  /** Opens another world in the studio: the game's world, a saved draft, or a new draft from a template. */
  const handleOpenStudioWorld = useCallback((choice: StudioWorldChoice) => {
    let next: WorldData | null = null;
    if (choice.kind === 'game') next = loadCampaign();
    else if (choice.kind === 'draft') next = loadWorlds().find((x) => x.id === choice.id) ?? null;
    else if (choice.kind === 'new') {
      const blank = createBlankWorld(nextBlankWorldName(loadWorlds().map((x) => x.name)));
      const list = saveWorld(blank);
      setSavedWorlds(list);
      next = list.find((x) => x.id === blank.id) ?? blank;
    } else {
      const draft = draftFromTemplate(choice.template);
      if (draft) {
        const list = saveWorld(draft);
        setSavedWorlds(list);
        next = list.find((x) => x.id === draft.id) ?? draft;
      }
    }
    if (!next) return;
    const opened = cloneWorld(next);
    setActiveWorld(opened);
    const first = opened.rooms.find((r) => r.level.id === opened.startRoomId) ?? opened.rooms[0];
    if (first) setEditorLevel(cloneLevel(first.level));
    setEditorWorldMode(true);
    setEditorInitialTab('atlas');
    setEditorKey((k) => k + 1);
  }, []);

  /** Deletes a draft from the library (never the game's world); if it was open, the game's world opens. */
  const handleDeleteDraft = useCallback(
    (id: string) => {
      if (id === CAMPAIGN_ID) return;
      setSavedWorlds(deleteWorld(id));
      if (activeWorldRef.current.id === id) handleOpenStudioWorld({ kind: 'game' });
    },
    [handleOpenStudioWorld]
  );

  const handleReturnTitle = useCallback(() => {
    flushCampaignSave();
    setIsPlaytest(false);
    setPlayKind('standalone');
    setWorldMapOpen(false);
    setActiveCutscene(null);
    rendererRef.current?.setRemotePeers([]);
    // As in the demo: the studio's last world in dev mode, otherwise the campaign.
    const latestWorld = devMode ? getActiveWorldForPlay(loadWorlds()) : loadCampaign();
    setActiveWorld(latestWorld);
    const savedMv = loadMetroidvaniaSave(latestWorld.id);
    setWorldSave(savedMv);
    worldSaveRef.current = savedMv;
    const resumeRoom =
      (savedMv && latestWorld.rooms.find((r) => r.level.id === savedMv.currentRoomId)) ||
      latestWorld.rooms.find((r) => r.level.id === latestWorld.startRoomId) ||
      latestWorld.rooms[0];
    const titleLvl = resumeRoom ? cloneLevel(resumeRoom.level) : activeLevelRef.current;
    loadIntoSimulation(titleLvl, 'title');
  }, [devMode, flushCampaignSave, loadIntoSimulation]);

  // Subscribe to real-time online multiplayer room events
  useEffect(() => {
    let toastTimer = 0;
    const showTransientToast = (msg: string) => {
      setToast(msg);
      if (toastTimer) window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
    };

    const unsub = onlineClient.subscribe((ev) => {
      if (ev.type === 'room') {
        setOnlineRoom(ev.room);
        setOnlineSelfId(ev.selfId);
        return;
      }
      if (ev.type === 'started') {
        setOnlineLobbyOpen(false);
        setFirstLaunchOpen(false);
        setFeedback(null);
        setMpLobbyOpen(false);
        setShareModalOpen(false);
        lastSentDeathsRef.current = 0;
        lastSentOutcomeRef.current = 'none';
        lastSentRoomRef.current = '';
        const myInfo = ev.room.players.find((p) => p.id === onlineClient.selfId);
        const myColor = myInfo?.colorHex;

        if (ev.room.customLevel) {
          setPlayKind('standalone');
          setActivePlaylist([ev.room.customLevel]);
          setPlaylistIndex(0);
          loadIntoSimulation(ev.room.customLevel, 'playing');
          if (simRef.current) {
            if (myColor) simRef.current.player.colorHex = myColor;
            const slotNum = (myInfo?.slotIndex ?? 0) + 1;
            const pad = simRef.current.mpSpawnPoints[slotNum];
            if (pad) {
              simRef.current.player.x = pad.x;
              simRef.current.player.y = pad.y;
              simRef.current.player.prevX = pad.x;
              simRef.current.player.prevY = pad.y;
              simRef.current.snapCamera();
            }
          }
        } else {
          const curWorld = activeWorldRef.current;
          const chapters = chaptersOf(curWorld);
          const ch = chapters.find((c) => c.index === ev.room.chapterIndex) ?? chapters[0];
          const here = ev.room.startRoomId && curWorld.rooms.some((r) => r.level.id === ev.room.startRoomId) ? ev.room.startRoomId : null;
          const mine = here && myInfo?.isHost ? loadMetroidvaniaSave(curWorld.id) : null;
          if (mine && ev.room.mode === 'coop' && mine.currentRoomId === here) {
            // The host goes on with the game as it is, and keeps what is done together.
            launchWorldSession(curWorld, mine, 'world');
            if (simRef.current && myColor) simRef.current.player.colorHex = myColor;
            return;
          }
          const startId = here ?? ch?.firstRoomId ?? curWorld.startRoomId;
          const freshSave = makeFreshWorldSave(curWorld, startId);
          if (ev.room.mode === 'race') {
            freshSave.playedCutscenes = curWorld.cutscenes.map((c) => c.id);
          }
          launchWorldSession(curWorld, freshSave, 'world', undefined, false);
          if (simRef.current && myColor) simRef.current.player.colorHex = myColor;
        }
        return;
      }
      if (ev.type === 'returned') {
        handleReturnTitle();
        setOnlineLobbyOpen(true);
        return;
      }
      if (ev.type === 'peer_event') {
        const peer = onlineRoomRef.current?.players.find((p) => p.id === ev.peerId);
        const peerName = peer?.name ?? 'Pilote';
        if (ev.kind === 'emote' && ev.emote) {
          showTransientToast(`${peerName} : ${ev.emote}`);
        } else if (ev.kind === 'exit') {
          const t = typeof ev.elapsedTime === 'number' ? ` (${ev.elapsedTime.toFixed(1)}s)` : '';
          showTransientToast(lang === 'fr' ? `${peerName} a terminé le niveau${t} !` : `${peerName} finished the level${t}!`);
        } else if (ev.kind === 'room_win') {
          showTransientToast(lang === 'fr' ? `${peerName} a remporté la salle !` : `${peerName} won the room!`);
        }
      }
    });

    return () => {
      unsub();
      if (toastTimer) window.clearTimeout(toastTimer);
    };
  }, [handleReturnTitle, lang, launchWorldSession, loadIntoSimulation]);

  const handleFeedback = () => {
    flushCampaignSave();
    // The game under way (a friend playing online has no save of their own), or the save.
    const sim = mode === 'paused' && playKind === 'world' ? simRef.current : null;
    const save = loadMetroidvaniaSave(activeWorld.id);
    const roomId = sim?.currentRegionId || save?.currentRoomId;
    const room = activeWorld.rooms.find((r) => r.level.id === roomId);
    setFeedback({
      chapter: room ? chapterOfRoom(chaptersOf(activeWorld), room.level.id)?.index ?? null : null,
      room: room ? room.level.name.split('—').at(-1)!.trim() : null,
      deaths: sim?.deaths ?? save?.deaths ?? 0,
      time: sim?.elapsedTime ?? save?.elapsedTime ?? 0,
    });
  };

  const buildMpTestSlots = (count: number): PlayerSlotConfig[] => {
    const clampedCount = Math.max(2, Math.min(8, Math.round(count)));
    return Array.from({ length: clampedCount }, (_, idx) => ({
      index: idx,
      colorHex: MP_COLOR_PALETTE[idx % MP_COLOR_PALETTE.length].hex,
      inputKind: idx === 0 ? 'kbd_p1' : idx === 1 ? 'kbd_p2' : 'pad',
      ...(idx >= 2 ? { padIndex: idx - 2 } : {}),
    }));
  };

  const resetSplitInputs = () => {
    splitInputsRef.current = [
      { left: false, right: false, up: false, down: false, jumpHeld: false, dashHeld: false },
      { left: false, right: false, up: false, down: false, jumpHeld: false, dashHeld: false },
    ];
  };

  const handlePlayWorldFromRoom = useCallback(
    (
      w: WorldData,
      roomId: string,
      mpTest?: { mode: 'coop' | 'race'; count?: number; slots?: PlayerSlotConfig[]; solidPlayers: boolean; chainedPlayers?: boolean }
    ) => {
      const cloned = cloneWorld(w);
      setActiveWorld(cloned);
      const room = cloned.rooms.find((r) => r.level.id === roomId) ?? cloned.rooms[0];
      if (room) setEditorLevel(cloneLevel(room.level));
      setEditorWorldMode(true);
      setEditorInitialTab('room');
      resetSplitInputs();
      const testSave = makeFreshWorldSave(cloned, roomId);
      const slots =
        mpTest?.slots && mpTest.slots.length >= 2
          ? mpTest.slots.map((s, idx) => ({ ...s, index: idx }))
          : mpTest?.count && mpTest.count >= 2
            ? buildMpTestSlots(mpTest.count)
            : null;
      if (mpTest && slots) {
        const nextMp: MultiplayerLaunchConfig = {
          mode: mpTest.mode,
          slots,
          solidPlayers: mpTest.solidPlayers,
          chainedPlayers: Boolean(mpTest.chainedPlayers),
          chapterIndex: chapterOfRoom(chaptersOf(cloned), roomId)?.index ?? 1,
        };
        lastMpTestRef.current = {
          mode: mpTest.mode,
          slots,
          solidPlayers: mpTest.solidPlayers,
          chainedPlayers: Boolean(mpTest.chainedPlayers),
        };
        setMpConfig(nextMp);
        mpConfigRef.current = nextMp;
        if (mpTest.mode === 'race') {
          testSave.playedCutscenes = cloned.cutscenes.map((c) => c.id);
        }
        launchWorldSession(cloned, testSave, 'world_playtest', {
          mode: mpTest.mode,
          slots,
          solidPlayers: mpTest.solidPlayers,
          chainedPlayers: Boolean(mpTest.chainedPlayers),
        });
      } else {
        lastMpTestRef.current = null;
        launchWorldSession(cloned, testSave, 'world_playtest');
      }
    },
    [launchWorldSession]
  );

  const handlePlaySharedWorld = useCallback(
    (w: WorldData) => {
      const cloned = cloneWorld(w);
      setActiveWorld(cloned);
      setEditorWorldMode(true);
      lastMpTestRef.current = null;
      resetSplitInputs();
      const freshSave = makeFreshWorldSave(cloned, cloned.startRoomId);
      launchWorldSession(cloned, freshSave, 'world');
    },
    [launchWorldSession]
  );

  const handleImportWorldToEditor = useCallback(
    (w: WorldData) => {
      const cloned = cloneWorld(w);
      cloned.id = `draft_${Date.now().toString(36)}`;
      cloned.isBuiltIn = false;
      cloned.updatedAt = Date.now();
      const saved = handleSaveWorldData(cloned);
      setActiveWorld(cloneWorld(saved));
      const startRoom = saved.rooms.find((r) => r.level.id === saved.startRoomId) ?? saved.rooms[0];
      if (startRoom) setEditorLevel(cloneLevel(startRoom.level));
      setEditorWorldMode(true);
      setEditorInitialTab('atlas');
      setEditorKey((k) => k + 1);
      setMode('editor');
    },
    [handleSaveWorldData]
  );

  const handleSaveCustomLevel = useCallback((lvl: LevelData): LevelData => {
    const nextList = saveCustomLevel(lvl);
    setCustomLevels(nextList);
    const saved = nextList.find((x) => x.name === lvl.name && x.cols === lvl.cols) ?? nextList[0] ?? lvl;
    return saved;
  }, []);

  const handleDeleteCustomLevel = (id: string) => {
    setCustomLevels(deleteCustomLevel(id));
  };

  const handlePlayTestFromEditor = useCallback(
    (
      lvl: LevelData,
      mpTest?: { mode: 'coop' | 'race'; count?: number; slots?: PlayerSlotConfig[]; solidPlayers: boolean; chainedPlayers?: boolean },
      from?: { col: number; row: number }
    ) => {
      audioEngine.init();
      setEditorLevel(cloneLevel(lvl));
      setPlayKind('standalone');
      setIsPlaytest(true);
      recordedOutcomeRef.current = null;
      setRaceSummary(null);
      setActiveCutscene(null);
      setWorldMapOpen(false);
      resetSplitInputs();
      rendererRef.current?.invalidateWorldCaches();
      // "Play from here": the player starts on that cell, in this try only.
      const abilities = powersToTry(lvl, editorWorldMode ? activeWorldRef.current : null);
      const prepared = from
        ? { ...lvl, abilities, entities: [...lvl.entities.filter((e) => e.kind !== 'spawn'), { id: 'try_from_here', kind: 'spawn' as const, ...from }] }
        : withEntranceSpawn({ ...lvl, abilities });
      const slots =
        mpTest?.slots && mpTest.slots.length >= 2
          ? mpTest.slots.map((s, idx) => ({ ...s, index: idx }))
          : mpTest?.count && mpTest.count >= 2
            ? buildMpTestSlots(mpTest.count)
            : null;
      if (mpTest && slots) {
        const nextMp: MultiplayerLaunchConfig = {
          mode: mpTest.mode,
          slots,
          solidPlayers: mpTest.solidPlayers,
          chainedPlayers: Boolean(mpTest.chainedPlayers),
          chapterIndex: 1,
        };
        lastMpTestRef.current = {
          mode: mpTest.mode,
          slots,
          solidPlayers: mpTest.solidPlayers,
          chainedPlayers: Boolean(mpTest.chainedPlayers),
        };
        setMpConfig(nextMp);
        mpConfigRef.current = nextMp;
        audioEngine.setPlayerCountHint(slots.length);
        setActiveLevel(prepared);
        activeLevelRef.current = prepared;
        setMode('playing');
        if (simRef.current) {
          simRef.current.ghostPose = null;
          simRef.current.ghostTimeDiff = null;
          simRef.current.loadLevel(prepared, true, {
            multiplayer: {
              mode: mpTest.mode,
              slots,
              solidPlayers: mpTest.solidPlayers,
              chainedPlayers: Boolean(mpTest.chainedPlayers),
            },
          });
          const a = userSettingsRef.current.assist;
          simRef.current.assist.infiniteDash = a.enabled && a.infiniteDash;
          simRef.current.assist.infiniteFlip = a.enabled && a.infiniteFlip;
          simRef.current.assist.invincible = a.enabled && a.invincible;
          setHud(simRef.current.getHudSnapshot());
        }
        setToast(null);
      } else {
        lastMpTestRef.current = null;
        loadIntoSimulation(prepared, 'playing');
      }
    },
    [editorWorldMode, loadIntoSimulation]
  );
  playTestTogetherRef.current = (cfg) => handlePlayTestFromEditor(activeLevelRef.current, cfg);

  const handleReturnEditor = () => {
    setWorldMapOpen(false);
    setActiveCutscene(null);
    setEditorInitialTab('room');
    if (playKind === 'world' || playKind === 'world_playtest') {
      setEditorWorldMode(true);
      const curId = simRef.current?.currentRegionId;
      const curRoom = activeWorld.rooms.find((r) => r.level.id === curId) ?? activeWorld.rooms[0];
      setEditorLevel(cloneLevel(curRoom ? curRoom.level : activeLevelRef.current));
    }
    setMode('editor');
  };

  const handleFastTravelCheckpoint = useCallback(
    (cp: { id: string; roomId: string; globalCol: number; globalRow: number; label: string }) => {
      const sim = simRef.current;
      if (!sim || !worldSaveRef.current) return;
      audioEngine.init();
      const localX = (cp.globalCol - sim.worldCol + 0.5) * 64;
      const localY = (cp.globalRow - sim.worldRow + 1) * 64 - 25;
      sim.fastTravelToPoint(localX, localY, cp.label);
      const nextSave: MetroidvaniaSaveState = {
        ...worldSaveRef.current,
        currentRoomId: cp.roomId,
        visitedRoomIds: worldSaveRef.current.visitedRoomIds.includes(cp.roomId)
          ? [...worldSaveRef.current.visitedRoomIds]
          : [...worldSaveRef.current.visitedRoomIds, cp.roomId],
        activatedCheckpoints: [...(worldSaveRef.current.activatedCheckpoints ?? [])],
        hp: sim.player.hp,
        maxHp: sim.player.maxHp,
        keysHeld: sim.keysHeld,
        score: sim.score,
        elapsedTime: sim.elapsedTime,
        roomDeltas: sim.exportContinuousWorldDeltas(worldSaveRef.current.roomDeltas),
        updatedAt: Date.now(),
      };
      worldSaveRef.current = nextSave;
      setWorldSave(nextSave);
      if (playKindRef.current === 'world' && keepsSaveRef.current) saveMetroidvaniaSave(nextSave);
      setHud(sim.getHudSnapshot());
      setWorldMapOpen(false);
    },
    []
  );

  const handleNextLevel = () => {
    const nextIdx = playlistIndex + 1;
    if (nextIdx < activePlaylist.length) {
      setPlaylistIndex(nextIdx);
      loadIntoSimulation(activePlaylist[nextIdx], 'playing');
    }
  };

  const handleRestart = () => {
    if (mode === 'playing' && simRef.current && simRef.current.outcome === 'none') {
      simRef.current.smartRespawn();
      setHud(simRef.current.getHudSnapshot());
    } else if ((playKind === 'world' || playKind === 'world_playtest') && worldSave) {
      const respawnSave: MetroidvaniaSaveState = {
        ...worldSave,
        currentRoomId: worldSave.saveRoomId,
        hp: worldSave.maxHp,
      };
      const mpTest: typeof lastMpTestRef.current = lastMpTestRef.current ?? mpStartRef.current?.mp ?? null;
      const slots =
        mpTest?.slots && mpTest.slots.length >= 2
          ? mpTest.slots
          : mpTest?.count && mpTest.count >= 2
            ? buildMpTestSlots(mpTest.count)
            : null;
      if (mpTest && slots) {
        launchWorldSession(activeWorld, respawnSave, playKind, {
          mode: mpTest.mode,
          slots,
          solidPlayers: mpTest.solidPlayers,
          chainedPlayers: Boolean(mpTest.chainedPlayers),
        }, keepsSaveRef.current);
      } else {
        launchWorldSession(activeWorld, respawnSave, playKind, undefined, keepsSaveRef.current);
      }
    } else if (isPlaytest && lastMpTestRef.current && ((lastMpTestRef.current.slots?.length ?? 0) >= 2 || (lastMpTestRef.current.count ?? 0) >= 2)) {
      handlePlayTestFromEditor(activeLevel, lastMpTestRef.current);
    } else {
      loadIntoSimulation(activeLevel, 'playing');
    }
  };

  const handleToggleKeyboardLayout = (layout?: KeyboardLayout) => {
    setKeyboardLayout((prev) => {
      const next = layout ?? (prev === 'azerty' ? 'qwerty' : 'azerty');
      saveKeyboardLayout(next);
      return next;
    });
  };

  const handleChangeMasterVolume = (v: number) => {
    audioEngine.init();
    audioEngine.setMasterVolume(v);
    setMasterVolume(audioEngine.masterVolume);
  };

  const handleChangeMusicVolume = (v: number) => {
    audioEngine.init();
    audioEngine.setMusicVolume(v);
    setMusicVolume(audioEngine.musicVolume);
  };

  const handleChangeSfxVolume = (v: number) => {
    audioEngine.init();
    audioEngine.setSfxVolume(v);
    setSfxVolume(audioEngine.sfxVolume);
  };

  const handleChangeVoiceVolume = (v: number) => {
    audioEngine.init();
    audioEngine.setVoiceVolume(v);
    setVoiceVolume(audioEngine.voiceVolume);
  };

  const handleUpdateUserSettings = useCallback((patch: Partial<UserSettings>) => {
    setUserSettings((prev) => saveUserSettings({ ...prev, ...patch }));
  }, []);

  const handleUpdateDisplaySettings = useCallback((patch: Partial<DisplaySettings>) => {
    setDisplaySettings((prev) => {
      const next = { ...prev, ...patch };
      void saveDisplaySettings(next);
      return next;
    });
  }, []);

  const handleResetControls = useCallback(() => {
    setUserSettings((prev) =>
      saveUserSettings({
        ...prev,
        keyOverrides: { ...DEFAULT_USER_SETTINGS.keyOverrides },
        padOverrides: { ...DEFAULT_USER_SETTINGS.padOverrides },
      })
    );
  }, []);

  const handleToggleMute = () => {
    audioEngine.init();
    setMuted((m) => {
      audioEngine.setMuted(!m);
      return !m;
    });
  };

  const handleTogglePipeline = (key: keyof RenderPipelineFlags) => {
    setPipeline((p) => {
      const next = { ...p, [key]: !p[key] };
      if (key === 'autoTile' && simRef.current) simRef.current.autoTileDirty = true;
      return next;
    });
  };

  const handleUpdateWorkingLevel = useCallback((lvl: LevelData) => {
    setEditorLevel(lvl);
  }, []);

  // Where friends would join in: the room she is in, or the one the title would go back to.
  const herePlace: HerePlace | null = (() => {
    if (!mpLobbyOpen && !onlineLobbyOpen) return null;
    const id = mode === 'title' ? worldSave?.currentRoomId : playKind === 'standalone' ? null : simRef.current?.currentRegionId;
    const level = mode === 'paused' && playKind === 'standalone' ? activeLevel : activeWorld.rooms.find((r) => r.level.id === id)?.level;
    return level ? { roomId: level.id, look: styleOfRoom(level), name: level.name } : null;
  })();

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#090c1c]">
      {/* Isolated full-bleed Canvas 2D surface */}
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        className={`block w-full h-full ${pipeline.grayscale ? 'grayscale contrast-105' : ''}`}
        onPointerDown={(e) => {
          if (modeRef.current !== 'playing' || !simRef.current) return;
          if (e.button !== 0) return;
          audioEngine.init();
          const rect = e.currentTarget.getBoundingClientRect();
          const cell = simRef.current.screenToCell((e.clientX - rect.left) / getViewScale(), (e.clientY - rect.top) / getViewScale());
          if (simRef.current.startMouseTubeDrag(cell.col, cell.row)) {
            e.currentTarget.setPointerCapture(e.pointerId);
          }
        }}
        onPointerMove={(e) => {
          if (modeRef.current !== 'playing' || !simRef.current) return;
          if (!simRef.current.player.carriedTube?.viaMouse) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const cell = simRef.current.screenToCell((e.clientX - rect.left) / getViewScale(), (e.clientY - rect.top) / getViewScale());
          simRef.current.updateMouseTubeDrag(cell.col, cell.row);
        }}
        onPointerUp={(e) => {
          if (modeRef.current !== 'playing' || !simRef.current) return;
          if (!simRef.current.player.carriedTube?.viaMouse) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const cell = simRef.current.screenToCell((e.clientX - rect.left) / getViewScale(), (e.clientY - rect.top) / getViewScale());
          simRef.current.endMouseTubeDrag(cell.col, cell.row);
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        onContextMenu={(e) => {
          if (modeRef.current !== 'playing' || !simRef.current) return;
          e.preventDefault();
          audioEngine.init();
          const rect = e.currentTarget.getBoundingClientRect();
          const cell = simRef.current.screenToCell((e.clientX - rect.left) / getViewScale(), (e.clientY - rect.top) / getViewScale());
          simRef.current.rotateTubeAtWorldCell(cell.col, cell.row);
        }}
      />

      {/* Over it, the same picture laid by the graphics card (renderer/glass.ts), when there is one. Turned by nothing one can see:
          Chrome leaves out of a straight one what an opaque panel hides, but takes it from the wrong end, and a black box shows. */}
      <canvas ref={glassRef} aria-hidden className={`absolute inset-0 w-full h-full pointer-events-none ${pipeline.grayscale ? 'grayscale contrast-105' : ''}`} style={{ visibility: 'hidden', transform: 'rotate(0.0001deg)' }} />

      {userSettings.showPace && mode === 'playing' && (
        <div ref={paceRef} className="fixed bottom-3 right-3 z-30 px-2 py-1 rounded-ui bg-ui-card border border-ui-line text-ui-ink text-xs font-mono-tabular pointer-events-none" />
      )}
      {noCard && mode === 'title' && (
        <div role="status" className="fixed top-3 left-1/2 -translate-x-1/2 z-40 max-w-xl px-4 py-2 rounded-ui bg-ui-card border border-ui-accent text-ui-ink text-xs flex items-center gap-3">
          <span>{t('options.machine.none')}</span>
          <button type="button" onClick={() => setNoCard(false)} className="shrink-0 px-2 py-1 rounded-ui border border-ui-line hover:border-ui-accent cursor-pointer font-bold">
            {t('options.machine.ok')}
          </button>
        </div>
      )}

      {/* TITLE SCREEN OVERLAY */}
      {mode === 'title' && (() => {
        void saveSlotsVersion;
        const allSlots = listSaveSlots(activeWorld.id);
        const activeSlot = getActiveSaveSlot(activeWorld.id);
        const persistedSave = activeSlot?.save ?? null;
        const savedRoom = persistedSave
          ? activeWorld.rooms.find((r) => r.level.id === persistedSave.currentRoomId)
          : null;
        return (
          <TitleScreen
            activeLevelName={savedRoom ? savedRoom.level.name : activeLevel.name}
            activeWorldName={activeWorld.name}
            activeWorldId={activeWorld.id}
            hasWorldSave={Boolean(persistedSave)}
            copy={(persistedSave?.deaths ?? 0) + 1}
            activeSaveName={savePlace(activeSlot?.name ?? '', savedRoom ? chapterOfRoom(chaptersOf(activeWorld), savedRoom.level.id) : null)}
            saveCount={allSlots.length}
            customCount={customLevels.length}
            keyboardLayout={keyboardLayout}
            gamepadName={gamepadName}
            onChangeKeyboardLayout={handleToggleKeyboardLayout}
            devMode={devMode}
            onSelectChapter={handleSelectChapter}
            onStartWorld={handleStartOrContinueWorld}
            onNewWorld={handleStartNewWorld}
            onOpenWorldStudio={GAME_ONLY ? undefined : handleOpenWorldStudio}
            onOpenSectors={() => setSectorModalOpen(true)}
            onOpenOptions={() => setOptionsOpen(true)}
            onOpenCouchPlay={() => setMpLobbyOpen(true)}
            onOpenOnlinePlay={IS_DEMO ? undefined : () => setOnlineLobbyOpen(true)}
            onOpenShareCodes={GAME_ONLY ? undefined : () => setShareModalOpen(true)}
            onFeedback={IS_FRIENDS ? handleFeedback : undefined}
            onOpenChapters={() => setChapterSelectOpen(true)}
            onOpenDressing={activeWorld.id === CAMPAIGN_ID ? () => setDressingOpen(true) : undefined}
            onOpenSaveSlots={() => setSaveSlotsMode('list')}
          />
        );
      })()}

      {mode === 'title' && saveSlotsMode && (() => {
        void saveSlotsVersion;
        const slots = listSaveSlots(activeWorld.id);
        const activeSlot = getActiveSaveSlot(activeWorld.id);
        return (
          <SaveSlotsModal
            world={activeWorld}
            slots={slots}
            activeSlotId={activeSlot?.id ?? null}
            initialMode={saveSlotsMode}
            onLoadSlot={handleLoadNamedSave}
            onCreateSlot={handleCreateNamedSave}
            onRenameSlot={(slotId, nextName) => {
              renameSaveSlot(activeWorld.id, slotId, nextName);
              setSaveSlotsVersion((v) => v + 1);
            }}
            onDeleteSlot={(slotId) => {
              deleteSaveSlot(activeWorld.id, slotId);
              const nextActive = getActiveSaveSlot(activeWorld.id);
              setWorldSave(nextActive?.save ?? null);
              setSaveSlotsVersion((v) => v + 1);
            }}
            onClose={() => setSaveSlotsMode(null)}
          />
        );
      })()}

      {mode === 'title' && shareModalOpen && (
        <ShareLevelModal
          initialTab="load"
          onPlayLevel={(lvl) => {
            setShareModalOpen(false);
            handleSelectPlayLevel(lvl, true);
          }}
          onPlayWorld={(world) => {
            setShareModalOpen(false);
            handlePlaySharedWorld(world);
          }}
          onImportWorldToEditor={(world) => {
            setShareModalOpen(false);
            handleImportWorldToEditor(world);
          }}
          onClose={() => setShareModalOpen(false)}
        />
      )}

      {mode === 'title' && firstLaunchOpen && (
        <FirstLaunchModal
          keyboardLayout={keyboardLayout}
          gamepadName={gamepadName}
          onChangeKeyboardLayout={handleToggleKeyboardLayout}
          onStartPlay={() => {
            markOnboarded(true);
            setFirstLaunchOpen(false);
            handleStartOrContinueWorld();
          }}
          onOpenTitle={() => {
            markOnboarded(true);
            setFirstLaunchOpen(false);
          }}
        />
      )}

      {mode === 'title' && chapterSelectOpen && (() => {
        const save = loadMetroidvaniaSave(activeWorld.id);
        const current = save ? chapterOfRoom(chaptersOf(activeWorld), save.currentRoomId) : null;
        return (
          <ChapterSelect
            chapters={summarizeChapters(activeWorld, save, loadChapterRecords())}
            currentIndex={current?.index ?? null}
            runTotals={save ? { deaths: save.deaths ?? 0, time: save.elapsedTime ?? 0 } : null}
            onPick={handlePickChapter}
            onClose={() => setChapterSelectOpen(false)}
            onExport={save?.roomStats ? handleExportChapterStats : undefined}
            moreChapters={IS_DEMO ? FULL_GAME_CHAPTERS.length : undefined}
            onOpenAll={IS_FRIENDS ? () => { openEveryChapter(); setSaveSlotsVersion((v) => v + 1); } : undefined}
          />
        );
      })()}

      {mode === 'title' && dressingOpen && (() => {
        const chapters = summarizeChapters(activeWorld, loadMetroidvaniaSave(activeWorld.id), loadChapterRecords());
        const { trunk: t } = fillTrunk(chapters.map((c) => ({ index: c.chapter.index, got: c.shards, total: c.shardsTotal })));
        return (
          <DressingRoom
            tickets={t.tickets}
            ticketsTotal={chapters.reduce((n, c) => n + c.shardsTotal, 0)}
            chapters={chapters}
            records={bestScores}
            complete={new Set(everyChapterOpen() ? chapters.map((c) => c.chapter.index) : t.chapters)}
            allOpen={everyChapterOpen()}
            onPlay={handlePlayEncore}
            onClose={() => setDressingOpen(false)}
          />
        );
      })()}

      {mode === 'paused' && notebookOpen && (
        <Notebook
          played={new Set([...(worldSave?.playedCutscenes ?? []), ...(simRef.current?.playedCutsceneIds ?? [])])}
          chapter={chapterOfRoom(chaptersOf(activeWorld), simRef.current?.currentRegionId ?? worldSave?.currentRoomId ?? '')?.index ?? 1}
          onClose={() => setNotebookOpen(false)}
        />
      )}

      {mode === 'playing' && !activeCutscene && bought.length > 0 && (
        <TrunkNotice
          key={bought[0].costume ?? `r${bought[0].encore}`}
          costume={COSTUMES.find((c) => c.id === bought[0].costume)}
          encore={ENCORES.find((e) => e.chapter === bought[0].encore)}
          onDone={() => setBought((l) => l.slice(1))}
        />
      )}

      {mode === 'playing' && chapterClear && !activeCutscene && <ChapterClearedPill info={chapterClear} onDone={() => setChapterClear(null)} />}

      {/* GAMEPLAY HUD + PAUSE / VICTORY / DEFEAT MODALS */}
      {((mode === 'playing' || mode === 'paused') || (mode === 'gameover' && !campaignEndingOpen && !raceSummary)) && (() => {
        const curRegionId = simRef.current?.currentRegionId ?? worldSave?.currentRoomId ?? null;
        const curChapter = curRegionId ? chapterOfRoom(chaptersOf(activeWorld), curRegionId) : null;
        const chRun = worldSave?.chapterRun;
        const chapterTime =
          curChapter && chRun?.index === curChapter.index
            ? Math.max(0, hud.elapsedTime - chRun.startTime)
            : hud.elapsedTime;
        return (
          <GameHUD
            mode={mode}
            hud={hud}
            toast={toast}
            muted={muted}
            isPlaytest={isPlaytest}
            hasNextLevel={playKind === 'standalone' && playlistIndex + 1 < activePlaylist.length}
            pipeline={pipeline}
            cutsceneActive={passing || Boolean(activeCutscene)}
            keyboardLayout={keyboardLayout}
            gamepadName={gamepadName}
            padInfo={padInfo}
            onChangeKeyboardLayout={handleToggleKeyboardLayout}
            soloInputMode={soloInputMode}
            onChangeSoloInputMode={(next) => {
              inputRef.current = { ...IDLE_INPUT };
              splitInputsRef.current = [{ ...IDLE_INPUT }, { ...IDLE_INPUT }];
              soloInputModeRef.current = next;
              setSoloInputMode(next);
            }}
            connectedPadIndices={connectedPadIndices}
            roster={onlineRoom?.status === 'playing' ? rosterOf(onlineRoom, onlineSelfId) : null}
            mpSlots={
              simRef.current && simRef.current.players.length > 1
                ? liveMpSlots.length > 1
                  ? liveMpSlots
                  : simRef.current.playerSlots
                : []
            }
            onInvite={
              onlineRoom?.status === 'playing' || (playKind === 'standalone' && !isPlaytest)
                ? undefined
                : () => {
                    flushCampaignSave();
                    setLiveMpSlots(simRef.current ? simRef.current.playerSlots.map((s) => ({ ...s })) : []);
                    setMpLobbyOpen(true);
                  }
            }
            onAssignPlayerDevice={(slotIdx, target: InputDeviceChoice) => {
              const sim = simRef.current;
              if (!sim || sim.playerSlots.length <= 1) return;
              const nextSlots = assignPlayerInputDevice(sim.playerSlots, slotIdx, target);
              sim.playerSlots = nextSlots;
              splitInputsRef.current = [{ ...IDLE_INPUT }, { ...IDLE_INPUT }];
              inputRef.current = { ...IDLE_INPUT };
              setLiveMpSlots(nextSlots);
              const nextCfg = { ...mpConfigRef.current, slots: nextSlots };
              mpConfigRef.current = nextCfg;
              setMpConfig(nextCfg);
            }}
            onSwapPlayerDevices={(idxA, idxB) => {
              const sim = simRef.current;
              if (!sim || sim.playerSlots.length <= 1) return;
              const nextSlots = swapPlayerInputDevices(sim.playerSlots, idxA, idxB);
              sim.playerSlots = nextSlots;
              splitInputsRef.current = [{ ...IDLE_INPUT }, { ...IDLE_INPUT }];
              inputRef.current = { ...IDLE_INPUT };
              setLiveMpSlots(nextSlots);
              const nextCfg = { ...mpConfigRef.current, slots: nextSlots };
              mpConfigRef.current = nextCfg;
              setMpConfig(nextCfg);
            }}
            musicVolume={musicVolume}
            sfxVolume={sfxVolume}
            onChangeMusicVolume={handleChangeMusicVolume}
            onChangeSfxVolume={handleChangeSfxVolume}
            onTestSfx={() => {
              audioEngine.init();
              audioEngine.shard(true);
            }}
            worldMapContext={
              (playKind === 'world' || playKind === 'world_playtest') && worldSave
                ? { world: activeWorld, save: worldSave, minimapCanvasRef, onOpenMap: () => setWorldMapOpen(true) }
                : null
            }
            showMinimap={userSettings.minimap}
            assistActive={isAssistActive(userSettings.assist)}
            speedrunTimer={{
              mode: userSettings.speedrunTimer,
              chapterTime,
              chapterIndex: curChapter?.index ?? null,
            }}
            onToggleMute={handleToggleMute}
            onRestart={handleRestart}
            onPause={() => {
              flushCampaignSave();
              setLiveMpSlots(simRef.current ? simRef.current.playerSlots.map((s) => ({ ...s })) : []);
              setMode('paused');
            }}
            onResume={() => setMode('playing')}
            onOpenOptions={() => setOptionsOpen(true)}
            onOpenNotebook={activeWorld.id === CAMPAIGN_ID && playKind === 'world' ? () => setNotebookOpen(true) : undefined}
            goal={activeWorld.id === CAMPAIGN_ID && playKind === 'world' && curChapter ? GOALS[curChapter.index - 1] : undefined}
            encore={playKind === 'standalone' ? ENCORES.find((e) => e.id === activeLevel.id) : undefined}
            onReturnTitle={() => {
              if (ENCORES.some((e) => e.id === activeLevel.id) && playKind === 'standalone') setDressingOpen(true);
              handleReturnTitle();
            }}
            onReturnEditor={handleReturnEditor}
            onFeedback={IS_FRIENDS ? handleFeedback : undefined}
            onEditSector={GAME_ONLY || (playKind === 'standalone' && ENCORES.some((e) => e.id === activeLevel.id)) ? undefined : () => {
              flushCampaignSave();
              if (playKind === 'world' || playKind === 'world_playtest') {
                const curId = simRef.current?.currentRegionId;
                const curRoom = activeWorld.rooms.find((r) => r.level.id === curId) ?? activeWorld.rooms[0];
                setEditorWorldMode(true);
                setEditorInitialTab('room');
                setEditorLevel(cloneLevel(curRoom ? curRoom.level : activeLevelRef.current));
                setMode('editor');
              } else {
                const latest = simRef.current?.level ?? activeLevelRef.current;
                handleOpenEditorWith(latest);
              }
            }}
            onNextLevel={handleNextLevel}
            onTogglePipeline={handleTogglePipeline}
          />
        );
      })()}

      {/* After the pause menu in the page: a controller moves about in the last window opened. */}
      {(mode === 'title' || mode === 'paused') && mpLobbyOpen && (
        <MultiplayerJoinModal
          chapters={mode === 'title' ? chaptersOf(activeWorld) : []}
          here={herePlace}
          initialConfig={mode === 'paused' && liveMpSlots.length > 1 ? { ...mpConfig, slots: liveMpSlots } : mpConfig}
          onOnline={mode === 'paused' && playKind === 'world' && herePlace ? () => { setMpLobbyOpen(false); setOnlineLobbyOpen(true); } : undefined}
          keyboardLayout={keyboardLayout}
          onStart={launchMultiplayerSession}
          onClose={() => setMpLobbyOpen(false)}
        />
      )}

      {(mode === 'title' || mode === 'paused') && onlineLobbyOpen && (
        <OnlineLobbyModal
          chapters={chaptersOf(activeWorld)}
          here={herePlace}
          invitedTo={invitedTo}
          onClose={() => setOnlineLobbyOpen(false)}
        />
      )}

      <KeyboardNeeded />
      {feedback && <FeedbackModal played={feedback} onClose={() => setFeedback(null)} />}

      {mode === 'gameover' && raceSummary && (
        <RaceSummaryModal
          chapterIndex={raceSummary.chapterIndex}
          elapsedTime={raceSummary.elapsedTime}
          players={raceSummary.players}
          bestTime={raceSummary.bestTime}
          newBest={raceSummary.newBest}
          onRematch={handleRematch}
          onChangePlayers={() => {
            setRaceSummary(null);
            setMode('title');
            setMpLobbyOpen(true);
          }}
          onReturnTitle={() => {
            setRaceSummary(null);
            handleReturnTitle();
          }}
        />
      )}

      {mode === 'gameover' && campaignEndingOpen && (() => {
        const save = worldSave ?? loadMetroidvaniaSave(activeWorld.id);
        const chapterList = summarizeChapters(activeWorld, save, loadChapterRecords());
        const totalShards = chapterList.reduce((acc, c) => acc + c.shards, 0);
        const totalShardsMax = shardTotal(activeWorld, null);
        const finalIndex = chapterList.length;
        if (IS_DEMO) {
          return (
            <DemoEndModal
              totalTime={save?.elapsedTime ?? hud.elapsedTime}
              totalDeaths={save?.deaths ?? hud.deaths}
              totalShards={totalShards}
              totalShardsMax={totalShardsMax}
              lastChapter={finalIndex}
              onReplayChapter={() => {
                setCampaignEndingOpen(false);
                handlePickChapter(finalIndex);
              }}
              onExport={save?.roomStats ? handleExportChapterStats : undefined}
              onReturnTitle={handleReturnTitle}
            />
          );
        }
        return (
          <EndingCreditsModal
            totalTime={save?.elapsedTime ?? hud.elapsedTime}
            totalDeaths={save?.deaths ?? hud.deaths}
            totalShards={totalShards}
            totalShardsMax={totalShardsMax}
            assistUsed={isAssistActive(userSettings.assist)}
            cards={countCards(activeWorld, save?.roomDeltas ?? {})}
            chapters={chapterList}
            onReplayFinale={() => {
              setCampaignEndingOpen(false);
              handlePickChapter(finalIndex);
            }}
            onOpenChapters={() => {
              setCampaignEndingOpen(false);
              setMode('title');
              setChapterSelectOpen(true);
            }}
            onReturnTitle={handleReturnTitle}
          />
        );
      })()}

      {optionsOpen && (
        <OptionsModal
          settings={userSettings}
          displaySettings={displaySettings}
          pipeline={pipeline}
          keyboardLayout={keyboardLayout}
          gamepadName={gamepadName}
          padFamily={padInfo?.family ?? 'xbox'}
          masterVolume={masterVolume}
          musicVolume={musicVolume}
          sfxVolume={sfxVolume}
          voiceVolume={voiceVolume}
          muted={muted}
          onUpdateSettings={handleUpdateUserSettings}
          onUpdateDisplay={handleUpdateDisplaySettings}
          onTogglePipeline={handleTogglePipeline}
          onChangeKeyboardLayout={handleToggleKeyboardLayout}
          onChangeMasterVolume={handleChangeMasterVolume}
          onChangeMusicVolume={handleChangeMusicVolume}
          onChangeSfxVolume={handleChangeSfxVolume}
          onChangeVoiceVolume={handleChangeVoiceVolume}
          onToggleMute={handleToggleMute}
          onTestSfx={() => {
            audioEngine.init();
            audioEngine.shard(true);
          }}
          onResetControls={handleResetControls}
          onClose={() => setOptionsOpen(false)}
        />
      )}

      {/* METROIDVANIA FULL WORLD MAP MODAL [Tab] */}
      {worldMapOpen && (playKind === 'world' || playKind === 'world_playtest') && worldSave && (
        <WorldMapModal
          world={activeWorld}
          save={worldSave}
          playerPos={
            simRef.current
              ? {
                  globalCol: simRef.current.worldCol + simRef.current.player.x / 64,
                  globalRow: simRef.current.worldRow + simRef.current.player.y / 64,
                }
              : undefined
          }
          players={simRef.current && rendererRef.current ? mapPlayersOf(simRef.current, rendererRef.current) : undefined}
          onTeleportCheckpoint={handleFastTravelCheckpoint}
          onClose={() => setWorldMapOpen(false)}
        />
      )}

      {/* IN-ENGINE CUTSCENE OVERLAY */}
      {activeCutscene && mode === 'playing' && !passing && (
        <CutsceneOverlay
          sequence={activeCutscene}
          sim={simRef.current}
          muted={muted}
          onToggleMute={handleToggleMute}
          onComplete={() => endCutscene(activeCutscene.id)}
        />
      )}

      {cardShown !== null && mode === 'playing' && <Postcard key={cardShown} chapter={cardShown} onGone={hideCard} />}

      <Asides
        simRef={simRef}
        queue={asidesRef}
        held={mode !== 'playing' || passing || Boolean(activeCutscene) || worldMapOpen || optionsOpen}
        chapterOf={chapterIndexOf}
        remarks={playKind === 'world' && activeWorld.id === CAMPAIGN_ID}
        onCard={setCardShown}
      />

      {/* FULL INTERACTIVE LEVEL & METROIDVANIA WORLD STUDIO */}
      {mode === 'editor' && (
        <LevelEditor
          key={editorKey}
          initialLevel={editorLevel}
          customLevels={customLevels}
          onSaveLevel={handleSaveCustomLevel}
          onPlayTest={handlePlayTestFromEditor}
          onExitEditor={handleReturnTitle}
          onUpdateWorkingLevel={handleUpdateWorkingLevel}
          initialWorld={editorWorldMode ? activeWorld : undefined}
          initialStudioTab={editorInitialTab}
          onSaveWorld={handleSaveWorldData}
          onUpdateWorkingWorld={(w) => setActiveWorld(w)}
          onPlayWorldFromRoom={handlePlayWorldFromRoom}
          onPlaySharedWorld={handlePlaySharedWorld}
          onImportSharedWorld={handleImportWorldToEditor}
          keyboardLayout={keyboardLayout}
          initialMpConfig={mpConfig}
          campaignMode={editorWorldMode && activeWorld.id === CAMPAIGN_ID}
          onRestoreRoom={(roomId) => {
            discardRoomEdit(CAMPAIGN_ID, roomId);
            const campaign = loadCampaign();
            return campaign.rooms.some((r) => r.level.id === roomId) ? campaign : null;
          }}
          onAutosaveWorld={editorWorldMode ? handleAutosaveWorld : undefined}
          drafts={savedWorlds.map(summarizeDraft)}
          onOpenStudioWorld={handleOpenStudioWorld}
          onDeleteDraft={handleDeleteDraft}
        />
      )}

      {/* SECTOR & CUSTOM DESCENT BROWSER MODAL */}
      {sectorModalOpen && (
        <SectorBrowserModal
          campaignLevels={CAMPAIGN_LEVELS}
          customLevels={customLevels}
          bestScores={bestScores}
          onClose={() => setSectorModalOpen(false)}
          onPlayLevel={handleSelectPlayLevel}
          onEditLevel={handleOpenEditorWith}
          onCreateNewLevel={() => {
            setSectorModalOpen(false);
            setEditorLevel({ ...createEmptyLevel('Custom Sector', 4, 34, 14), style: 'theatre' });
            setMode('editor');
          }}
          onDeleteCustomLevel={handleDeleteCustomLevel}
        />
      )}
      {mode === 'playing' && onlineRoom?.status === 'playing' && !passing && !activeCutscene && (
        <OnlineChip
          room={onlineRoom}
          selfId={onlineSelfId}
          onEmote={(emote) => onlineClient.sendGameEvent({ kind: 'emote', emote })}
          onLobby={() => onlineClient.returnToLobby()}
          onLeave={() => {
            onlineClient.leaveRoom();
            handleReturnTitle();
          }}
        />
      )}
      {unlockedAchievement && (
        <div
          role="status"
          aria-live="polite"
          data-testid="achievement-toast"
          className={`ui-achievement fixed right-5 bottom-5 z-[60] flex items-center gap-3 px-4 py-3 rounded-ui bg-ui-sheet text-ui-ink pointer-events-none ${style === 'neon' ? 'animate-gp-toast-in' : 'animate-gp-card-in'}`}
        >
          <TicketMark className="w-9 h-9 shrink-0 text-ui-accent" />
          <div className="text-left">
            <div className="text-[11px]">{lang === 'fr' ? 'Succès débloqué' : 'Achievement unlocked'}</div>
            <div className="text-sm font-display font-bold">{unlockedAchievement.title[lang]}</div>
            <div className="text-[11px] text-ui-dim">{unlockedAchievement.description[lang]}</div>
          </div>
        </div>
      )}
    </main>
  );
}
