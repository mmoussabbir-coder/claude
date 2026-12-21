import { useCallback, useEffect, useRef, useState } from 'react';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { GameHUD } from './components/GameHUD';
import { LevelEditor } from './components/LevelEditor';
import { SectorBrowserModal } from './components/SectorBrowserModal';
import { TitleScreen } from './components/TitleScreen';
import { drawLiveMinimap, WorldMapModal } from './components/WorldMapModal';
import { audioEngine } from './game/audio';
import { musicCueFor } from './game/audio/musicCues';
import {
  KeyboardLayout,
  loadKeyboardLayout,
  mergeControlInputs,
  pollBrowserGamepad,
  resolveKeyboardAction,
  rumbleForHaptics,
  saveKeyboardLayout,
  type GamepadScheme,
  type PadFamily,
} from './game/controls';
import { PadMenuNavigator } from './game/padMenu';
import { CAMPAIGN_LEVELS, cloneLevel, createEmptyLevel } from './game/levelSchema';
import { GravityRenderer } from './game/renderer';
import { GameSimulation, InputState } from './game/simulation';
import {
  clearMetroidvaniaSave,
  deleteCustomLevel,
  getActiveWorldForPlay,
  LevelRecord,
  loadBestScores,
  loadCustomLevels,
  loadMetroidvaniaSave,
  loadWorlds,
  recordLevelClear,
  saveCustomLevel,
  saveMetroidvaniaSave,
  saveWorld,
  deleteWorld,
} from './game/storage';
import {
  AppMode,
  CutsceneSequence,
  EdgeDirection,
  HudSnapshot,
  LevelData,
  MetroidvaniaSaveState,
  RenderPipelineFlags,
  WorldData,
} from './game/types';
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
import { createProtocolWorld, loadCampaignWorld, PROTOCOL_WORLD_ID, protocolRoomLabel, relabelProtocolWorld } from './game/worlds/protocolWorld';
import { discardRoomEdit, editedRoomIds, storeRoomEdits } from './game/roomEdits';
import { draftFromTemplate, summarizeDraft, type StudioWorldChoice } from './game/studioWorlds';
import { t, useLang, zoneLabel } from './game/i18n';
import { isDevMode } from './game/devMode';
import { getViewScale, setViewScale, viewScaleFor } from './game/viewScale';
import {
  accumulateRoomStats,
  buildChapterClear,
  ChapterClearInfo,
  chapterOfRoom,
  chapterRoomSet,
  chaptersOf,
  exportRoomStatsCsv,
  loadChapterRecords,
  recordChapterClear,
  roomSpawnPoint,
  withEntranceSpawn,
  shardTotal,
  summarizeChapters,
} from './game/chapterStats';
import { ChapterClearedPill, ChapterSelect } from './components/ChapterScreens';
import { MultiplayerLobby, type LobbyStart } from './components/MultiplayerLobby';
import { MultiplayerHud, type MultiHudInfo } from './components/MultiplayerHud';
import { MultiplayerSession, PLAYER_COLORS } from './game/multiplayer/session';
import { DeviceReader, KeyboardTracker, isPad, padIndexOf, type DeviceId } from './game/multiplayer/devices';
import { playerOnlyAudio } from './game/multiplayer/quietAudio';

const oppositeEdge = (edge: EdgeDirection): EdgeDirection => {
  if (edge === 'left') return 'right';
  if (edge === 'right') return 'left';
  if (edge === 'top') return 'bottom';
  return 'top';
};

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

/** The world's starting powers plus every power picked up in the rooms that come before `roomId`. */
function abilitiesBeforeRoom(world: WorldData, roomId: string) {
  const abilities = cloneAbilities(world.startAbilities);
  for (const room of world.rooms) {
    if (room.level.id === roomId) break;
    for (const e of room.level.entities) {
      if (e.kind === 'ability_pickup' && e.abilityKey && e.abilityKey in abilities) abilities[e.abilityKey] = true;
    }
  }
  return abilities;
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
    unlockedAbilities: abilitiesBeforeRoom(world, roomId),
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

export default function App() {
  const [customLevels, setCustomLevels] = useState<LevelData[]>(() => loadCustomLevels());
  const [bestScores, setBestScores] = useState<Record<string, LevelRecord>>(() => loadBestScores());
  const [savedWorlds, setSavedWorlds] = useState<WorldData[]>(() => loadWorlds());
  // Players get the Protocol campaign; developer mode (?dev=1) keeps the editable world library.
  const [devMode] = useState<boolean>(() => isDevMode());
  const [activeWorld, setActiveWorld] = useState<WorldData>(() =>
    devMode ? getActiveWorldForPlay(loadWorlds()) : loadCampaignWorld()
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
  const [chapterClear, setChapterClear] = useState<ChapterClearInfo | null>(null);
  const [chapterSelectOpen, setChapterSelectOpen] = useState(false);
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
  const [musicVolume, setMusicVolume] = useState(() => audioEngine.musicVolume);
  const [sfxVolume, setSfxVolume] = useState(() => audioEngine.sfxVolume);
  const [keyboardLayout, setKeyboardLayout] = useState<KeyboardLayout>(() => loadKeyboardLayout());
  const [gamepadName, setGamepadName] = useState<string | null>(null);
  // The controller in use: set when the player last touched it (not merely plugged in), cleared on a
  // key press. The HUD shows its buttons instead of the keyboard's while set.
  const [padInfo, setPadInfo] = useState<{ family: PadFamily; scheme: GamepadScheme } | null>(null);

  const [pipeline, setPipeline] = useState<RenderPipelineFlags>({
    parallax: true,
    autoTile: true,
    lightmap: true,
    emissive: true,
    foreground: true,
    grayscale: false,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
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
    if (world.id !== PROTOCOL_WORLD_ID) return;
    relabelProtocolWorld(world);
    const sim = simRef.current;
    if (sim) {
      sim.relabelRegions((id) => protocolRoomLabel(id, lang));
      setHud(sim.getHudSnapshot());
    }
    setActiveLevel((lvl) => {
      const label = protocolRoomLabel(lvl.id, lang);
      return label ? { ...lvl, name: label.name, hint: label.hint } : lvl;
    });
  }, [lang]);
  const worldMapOpenRef = useRef(worldMapOpen);
  const keyboardLayoutRef = useRef(keyboardLayout);
  const gamepadNameRef = useRef<string | null>(gamepadName);
  const padButtonsRef = useRef<boolean[]>([]);
  const padInfoRef = useRef(padInfo);
  const padMenuRef = useRef<PadMenuNavigator | null>(null);
  const inputRef = useRef<InputState>({ ...IDLE_INPUT });
  const recordedOutcomeRef = useRef<string | null>(null);
  // Multiplayer on one screen: the lobby (who joins, which mode, from where) and the running session.
  const [lobby, setLobby] = useState<{ world: WorldData; roomId: string | null } | null>(null);
  const lobbyOpenRef = useRef(false);
  lobbyOpenRef.current = lobby !== null;
  const multiRef = useRef<{ session: MultiplayerSession; devices: DeviceId[]; reader: DeviceReader; keyboard: KeyboardTracker } | null>(null);
  const [multiHud, setMultiHud] = useState<MultiHudInfo | null>(null);
  /** What launchWorldSession loaded, so the other players' simulations can load the same. */
  const worldLoadRef = useRef<{ compiled: ReturnType<typeof compileWorldToContinuousPlayfield>; opts: Parameters<GameSimulation['loadLevel']>[2] } | null>(null);

  useEffect(() => { playKindRef.current = playKind; }, [playKind]);
  useEffect(() => { activeWorldRef.current = activeWorld; }, [activeWorld]);
  useEffect(() => { worldSaveRef.current = worldSave; }, [worldSave]);
  useEffect(() => { activeCutsceneRef.current = activeCutscene; }, [activeCutscene]);
  useEffect(() => { worldMapOpenRef.current = worldMapOpen; }, [worldMapOpen]);
  useEffect(() => { keyboardLayoutRef.current = keyboardLayout; }, [keyboardLayout]);
  useEffect(() => { gamepadNameRef.current = gamepadName; }, [gamepadName]);

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const tmp = new GameSimulation(CAMPAIGN_LEVELS[0]);
    return tmp.getHudSnapshot();
  });
  const [toast, setToast] = useState<string | null>(null);

  // Keep body data-state mirrored to state machine + reset music mode cleanly on Title / GameOver
  useEffect(() => {
    modeRef.current = mode;
    document.body.dataset.state = mode;
    audioEngine.setMusicPaused(mode === 'paused' || mode === 'editor' || mode === 'gameover');
    if (mode !== 'playing') audioEngine.silenceWorld();
    if (mode === 'paused') {
      flushCampaignSave();
    } else if (mode === 'title') {
      audioEngine.setGameplayState(false, false, false);
      audioEngine.setZone(0);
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
    // Dev server only: lets the browser console inspect and move the running simulation.
    if (import.meta.env.DEV) (window as unknown as { __gpSim?: GameSimulation }).__gpSim = simRef.current;

    // viewW / viewH are the visible area in world px: the screen divided by the camera's zoom-out.
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const cssW = window.innerWidth;
      const cssH = window.innerHeight;
      const scale = viewScaleFor(cssH);
      setViewScale(scale);
      viewW = cssW / scale;
      viewH = cssH / scale;
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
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
    let hudTick = 0;
    let lastHudKey = '';
    let lastToast: string | null = null;

    let lastStaticKey = '';
    let lastMultiKey = '';

    const hudKeyOf = (s: HudSnapshot) =>
      `${s.hp}|${s.maxHp}|${s.score}|${s.shardsCollected}/${s.shardsTotal}|${s.keys}|${s.dashReady ? 1 : s.dashCooldown.toFixed(1)}|${s.inZeroG ? 1 : 0}|${s.gravDir}|${s.freezeActive > 0 ? s.freezeActive.toFixed(1) : s.freezeReady ? 'R' : s.freezeCooldown.toFixed(1)}|${s.slowActive > 0 ? s.slowActive.toFixed(1) : s.slowReady ? 'R' : s.slowCooldown.toFixed(1)}|${s.magnetMode}|${s.airJumpReady ? 1 : 0}|${s.carryingTube ?? 0}|${s.hackingActive ? `H:${s.hackingUnitName}:${s.hackingBattery.toFixed(1)}:${s.hackingBodyInDanger ? 1 : 0}` : s.hackingReady ? 'HR' : s.hackingCooldown.toFixed(1)}|${s.boss ? `${s.boss.hp}/${s.boss.overdrive ? 1 : 0}/${s.boss.vulnerable ? 1 : 0}` : 'none'}|${s.levelName}|${s.outcome}`;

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

    const frame = (now: number) => {
      if (disposed) return;
      const rawDt = (now - lastNow) / 1000;
      lastNow = now;
      const curMode = modeRef.current;
      const sim = simRef.current!;

      if (curMode === 'editor') {
        lastStaticKey = '';
        scheduleNext(140);
        return;
      }

      // Poll W3C Gamepad API smoothly (supports Xbox / PlayStation / Switch / 8BitDo controllers).
      // The campaign (precision rules) has its own layout: A jump, X dash, B gravity.
      const scheme: GamepadScheme = sim.level.precision ? 'precision' : 'classic';
      const pad = pollBrowserGamepad(padButtonsRef.current, scheme);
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

      // Menus (title, pause, end screens): the D-pad / stick moves a highlight, A presses, B goes back.
      const padMenu = (padMenuRef.current ??= new PadMenuNavigator());
      const menuInput = {
        up: pad.held.up,
        down: pad.held.down,
        left: pad.held.left,
        right: pad.held.right,
        confirm: pad.edges.confirm,
        back: pad.edges.back,
      };
      if (curMode === 'paused') {
        if (pad.edges.pause || (pad.edges.back && !document.querySelector('[role="dialog"] [role="dialog"]'))) {
          padMenu.reset();
          setMode('playing');
          scheduleNext(0);
          return;
        }
        padMenu.update({ ...menuInput, back: false }, now);
      } else if (curMode === 'title' && lobbyOpenRef.current) {
        // The multiplayer lobby reads every controller itself.
        padMenu.reset();
      } else if (curMode === 'title') {
        if (pad.edges.confirm || pad.edges.pause) audioEngine.init();
        if (pad.edges.pause) {
          const btn = document.querySelector<HTMLButtonElement>('[data-start="true"]');
          if (btn) btn.click();
        } else if (pad.connectedName) {
          padMenu.update(menuInput, now);
        }
      } else if (curMode === 'gameover') {
        if (pad.connectedName) padMenu.update(menuInput, now);
      } else {
        padMenu.reset();
      }

      if (curMode === 'paused' || curMode === 'gameover') {
        // Keys pressed in the pause menu are not moves for when the game goes on.
        multiRef.current?.keyboard.endFrame();
        const pf = pipelineRef.current;
        const staticKey = `${curMode}|${viewW}x${viewH}|${pf.parallax}|${pf.autoTile}|${pf.lightmap}|${pf.emissive}|${pf.foreground}|${pf.grayscale}`;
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
        } else if (multiRef.current) {
          // Several players: each reads their own controller or half of the keyboard.
          const m = multiRef.current;
          const frames = m.reader.read(m.devices, scheme);
          if (frames.some((f) => f.pause)) {
            setMode('paused');
          } else {
            if (frames.some((f) => f.jump || f.dash || f.flip)) audioEngine.init();
            m.session.step(rawDt, frames);
            m.session.players.forEach((p, i) => {
              const s = p.sim;
              if (s !== sim) {
                s.camera.w = sim.camera.w;
                s.camera.h = sim.camera.h;
                // Saving and story scenes follow the first player only.
                s.pendingAbilityUnlock = null;
                s.lastCheckpointSaved = null;
                s.pendingRoomChange = null;
                s.pendingCutsceneTrigger = null;
                s.pendingTransition = null;
              }
              const dev = m.devices[i];
              if (s.haptics.length > 0) {
                if (dev && isPad(dev)) rumbleForHaptics(s.haptics, padIndexOf(dev));
                s.haptics.length = 0;
              }
            });
          }
        } else {
          if (pad.edges.map && (playKindRef.current === 'world' || playKindRef.current === 'world_playtest')) {
            setWorldMapOpen(true);
          } else if (pad.edges.pause) {
            setMode('paused');
          } else {
            const merged = mergeControlInputs(inputRef.current, pad.held);
            if (pad.edges.jump) {
              audioEngine.init();
              sim.triggerJump(merged);
            }
            if (pad.edges.flip) {
              audioEngine.init();
              sim.triggerFlip();
            }
            if (pad.edges.dash) {
              audioEngine.init();
              sim.triggerDash(merged);
            }
            if (pad.edges.hack) {
              audioEngine.init();
              sim.triggerHack(merged);
            }
            if (pad.edges.interact) {
              audioEngine.init();
              sim.triggerInteract();
            }
            if (pad.edges.tube) {
              audioEngine.init();
              sim.triggerGrabOrPlaceTube();
            }
            if (pad.edges.freeze) {
              audioEngine.init();
              sim.triggerFreeze();
            }
            if (pad.edges.slowTime) {
              audioEngine.init();
              sim.triggerSlowTime();
            }
            if (pad.edges.chronoSnap) {
              audioEngine.init();
              sim.triggerChronoSnap();
            }
            if (pad.edges.respawn) {
              audioEngine.init();
              sim.smartRespawn();
            }
            sim.step(rawDt, merged, false);
          }
        }

        // Rumble: the game queues cues (dash, landing, bounce, death…); play them while on the controller.
        if (sim.haptics.length > 0) {
          if (padInfoRef.current && pad.connectedName) rumbleForHaptics(sim.haptics);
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
            playedCutscenes: [...worldSaveRef.current.playedCutscenes],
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
            if (fromCh && toCh && toCh.index === fromCh.index + 1 && curPlayKind === 'world' && fromCh.zone !== toCh.zone) {
              setChapterClear(buildChapterClear(curWorld, fromCh, nextSave, sim.elapsedTime, sim.deaths, sim.exportContinuousWorldDeltas(nextSave.roomDeltas)));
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
            if (!nextSave.playedCutscenes.includes(csId)) {
              nextSave.playedCutscenes.push(csId);
              saveDirty = true;
              reactSaveNeedsSync = true;
            }
            const seq = curWorld.cutscenes.find((c) => c.id === csId);
            if (seq) {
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
                if (worldSaveRef.current) saveMetroidvaniaSave(worldSaveRef.current);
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
            // Reaching an exit inside a timed chapter run closes and records that run.
            const runSave = worldSaveRef.current;
            if (playKindRef.current === 'world' && runSave) {
              const ch = chapterOfRoom(chaptersOf(activeWorldRef.current), sim.currentRegionId ?? runSave.currentRoomId);
              if (ch && runSave.chapterRun?.index === ch.index) {
                recordChapterClear(ch.index, sim.elapsedTime - runSave.chapterRun.startTime, sim.deaths - runSave.chapterRun.startDeaths);
                const st = accumulateRoomStats(runSave, sim.elapsedTime, sim.deaths, ch.roomIds[ch.roomIds.length - 1]);
                worldSaveRef.current = { ...runSave, ...st, chapterRun: undefined };
                saveMetroidvaniaSave(worldSaveRef.current);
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
          }
          setMode('gameover');
        }
      }

      rendererRef.current!.renderSimulation(ctx, sim, viewW, viewH, pipelineRef.current);

      // Audio: recorded-music cue (campaign and title), intensity layer while moving, world ambience.
      {
        const live = curMode === 'playing' && !activeCutsceneRef.current && !worldMapOpenRef.current;
        if (curMode === 'title' || curMode === 'playing' || curMode === 'paused') {
          const campaign = playKindRef.current === 'world' || curMode === 'title';
          audioEngine.setMusicCue(campaign ? musicCueFor(curMode === 'title' ? 'title' : 'play', sim.level.zone, sim.currentRegionId) : null);
          if (Math.abs(sim.player.vx) > 40 || !sim.player.grounded) lastMovedAt = now;
          audioEngine.setMusicIntensity(now - lastMovedAt < 2500 ? 1 : 0.3);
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
          sim.worldRow + sim.player.y / 64
        );
      }

      // Sync React HUD only when displayed values actually change (zero idle React churn)
      hudTick += rawDt;
      if (hudTick >= 0.1 && curMode === 'playing') {
        hudTick = 0;
        const m = multiRef.current;
        if (m) {
          const { session } = m;
          const win = session.lastWin && session.time - session.lastWin.at < 2.5 ? session.lastWin.player : null;
          const key = `${session.players.map((p) => `${p.points}/${p.deaths}`).join(',')}|${win}`;
          if (key !== lastMultiKey) {
            lastMultiKey = key;
            setMultiHud({
              mode: session.mode,
              players: session.players.map((p) => ({ color: p.color, points: p.points, deaths: p.deaths })),
              winner: win,
            });
          }
        }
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
          audioEngine.setGameplayState(
            snap.slowActive > 0,
            Boolean(snap.boss),
            Boolean(snap.boss?.overdrive)
          );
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

  /** Ends a multiplayer game (the first player's simulation goes on alone). */
  const stopMultiplayer = useCallback(() => {
    const m = multiRef.current;
    if (!m) return;
    multiRef.current = null;
    m.session.dispose();
    m.keyboard.detach();
    if (rendererRef.current) rendererRef.current.multiPlayers = null;
    setMultiHud(null);
  }, []);

  const loadIntoSimulation = useCallback((lvl: LevelData, nextMode: AppMode) => {
    stopMultiplayer();
    setActiveLevel(cloneLevel(lvl));
    activeLevelRef.current = lvl;
    recordedOutcomeRef.current = null;
    setActiveCutscene(null);
    setWorldMapOpen(false);
    if (simRef.current) {
      simRef.current.loadLevel(lvl, true);
      setHud(simRef.current.getHudSnapshot());
      setToast(null);
    }
    setMode(nextMode);
  }, [stopMultiplayer]);

  const launchWorldSession = useCallback(
    (world: WorldData, saveState: MetroidvaniaSaveState, kind: 'world' | 'world_playtest') => {
      stopMultiplayer();
      audioEngine.init();
      const room = world.rooms.find((r) => r.level.id === saveState.currentRoomId) ?? world.rooms[0];
      if (!room) return;
      setChapterClear(null);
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
      if (simRef.current) {
        const compiled = compileWorldToContinuousPlayfield(
          world,
          saveState,
          kind === 'world_playtest' ? room.level.id : undefined
        );
        // Prewarm distinct biome backdrops once so crossing between biomes never stutters
        const seenZones = new Set<number>();
        for (const wr of world.rooms) {
          if (!seenZones.has(wr.level.zone)) {
            seenZones.add(wr.level.zone);
            rendererRef.current?.prewarmZoneBackdrop(wr.level.zone);
          }
        }
        const loadOpts = {
          worldMode: true,
          continuousWorld: compiled,
          unlockedAbilities: saveState.unlockedAbilities,
          playedCutscenes: saveState.playedCutscenes,
          activatedCheckpoints: saveState.activatedCheckpoints,
          carryOver: {
            hp: saveState.hp,
            maxHp: saveState.maxHp,
            keysHeld: saveState.keysHeld,
            score: saveState.score,
            elapsedTime: saveState.elapsedTime,
            deaths: saveState.deaths ?? 0,
          },
        };
        simRef.current.loadLevel(compiled.level, true, loadOpts);
        worldLoadRef.current = { compiled, opts: loadOpts };
        setHud(simRef.current.getHudSnapshot());
        setToast(null);
      }
      setMode('playing');
    },
    [stopMultiplayer]
  );

  const handleSelectChapter = useCallback((chapter: 'world' | 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5') => {
    const nextWorld =
      chapter === 'world'
        ? loadCampaignWorld()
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
    const saveToUse = existing ?? makeFreshWorldSave(activeWorld);
    if (!existing) saveMetroidvaniaSave(saveToUse);
    launchWorldSession(activeWorld, saveToUse, 'world');
  }, [activeWorld, launchWorldSession]);

  const handleStartNewWorld = useCallback(() => {
    clearMetroidvaniaSave(activeWorld.id);
    const fresh = makeFreshWorldSave(activeWorld);
    saveMetroidvaniaSave(fresh);
    launchWorldSession(activeWorld, fresh, 'world');
  }, [activeWorld, launchWorldSession]);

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
        currentRoomId: chapter.firstRoomId,
        saveRoomId: chapter.firstRoomId,
        saveSpawnX: spawn.x,
        saveSpawnY: spawn.y,
        visitedRoomIds: base.visitedRoomIds.includes(chapter.firstRoomId) ? base.visitedRoomIds : [...base.visitedRoomIds, chapter.firstRoomId],
        roomEnter: { roomId: chapter.firstRoomId, time: base.elapsedTime, deaths },
        chapterRun: { index, startTime: base.elapsedTime, startDeaths: deaths },
        updatedAt: Date.now(),
      };
      saveMetroidvaniaSave(next);
      setChapterSelectOpen(false);
      launchWorldSession(activeWorld, next, 'world');
    },
    [activeWorld, launchWorldSession]
  );

  /** Downloads deaths and time per room as a CSV file (playtest feedback). */
  const handleExportChapterStats = useCallback(() => {
    const save = loadMetroidvaniaSave(activeWorld.id);
    if (!save) return;
    const blob = new Blob([exportRoomStatsCsv(activeWorld, save)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `gravity-protocol-test-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, [activeWorld]);

  const flushCampaignSave = useCallback(() => {
    if (playKindRef.current !== 'world') return;
    const sim = simRef.current;
    const curSave = worldSaveRef.current;
    const curWorld = activeWorldRef.current;
    if (!sim || !curSave) return;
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
      roomDeltas: sim.exportContinuousWorldDeltas(curSave.roomDeltas),
      updatedAt: Date.now(),
    };
    Object.assign(nextSave, accumulateRoomStats(nextSave, sim.elapsedTime, sim.deaths, curRoomId));
    if (regRoom) activeLevelRef.current = regRoom.level;
    worldSaveRef.current = nextSave;
    setWorldSave(nextSave);
    saveMetroidvaniaSave(nextSave);
  }, []);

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
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const curMode = modeRef.current;
      if (curMode === 'editor' || lobbyOpenRef.current) return;
      // A real key press: back to keyboard symbols (the pad's own synthetic Space / Escape do not count).
      if (e.isTrusted && padInfoRef.current) {
        padInfoRef.current = null;
        setPadInfo(null);
        padMenuRef.current?.reset();
      }

      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) {
        e.preventDefault();
      }

      if (curMode === 'title' && !sectorModalOpen) {
        if (e.code === 'Enter' || e.code === 'Space') {
          handleStartOrContinueWorld();
        }
        return;
      }

      if (curMode === 'paused') {
        if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) {
          setMode('playing');
        }
        return;
      }

      if (curMode !== 'playing') return;
      if (activeCutsceneRef.current) return;

      if (!e.repeat && e.code === 'Tab' && (playKindRef.current === 'world' || playKindRef.current === 'world_playtest')) {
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

      const action = resolveKeyboardAction(e.code, e.key, keyboardLayoutRef.current);
      if (!action) return;

      // Several players: the moves are read per player each frame (see the game loop); only pause and mute here.
      if (multiRef.current) {
        if (e.repeat) return;
        if (action === 'pause') setMode('paused');
        else if (action === 'mute') {
          setMuted((m) => {
            audioEngine.setMuted(!m);
            return !m;
          });
        }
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
      const action = resolveKeyboardAction(e.code, e.key, keyboardLayoutRef.current);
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

    const onVisibility = () => {
      if (document.hidden) clearHeld();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('gamepadconnected', onGamepadChange);
    window.addEventListener('gamepaddisconnected', onGamepadChange);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('gamepadconnected', onGamepadChange);
      window.removeEventListener('gamepaddisconnected', onGamepadChange);
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [sectorModalOpen, startPlay, handleStartOrContinueWorld]);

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

  const handleSaveWorldData = useCallback((w: WorldData): WorldData => {
    if (w.id === PROTOCOL_WORLD_ID) {
      // The campaign itself: keep the edited rooms as your edits of the campaign, not as a new world.
      storeRoomEdits(createProtocolWorld(), w);
      const campaign = loadCampaignWorld();
      setActiveWorld(cloneWorld(campaign));
      return campaign;
    }
    const nextList = saveWorld(w);
    setSavedWorlds(nextList);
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
    if (w.id === PROTOCOL_WORLD_ID) {
      const stored = storeRoomEdits(createProtocolWorld(), w);
      return { ok: stored >= 0, editedRoomIds: editedRoomIds(PROTOCOL_WORLD_ID) };
    }
    const list = saveWorld(w);
    setSavedWorlds(list);
    return { ok: loadWorlds().some((x) => x.id === w.id), editedRoomIds: [] };
  }, []);

  /** Opens another world in the studio: the game's world, a saved draft, or a new draft from a template. */
  const handleOpenStudioWorld = useCallback((choice: StudioWorldChoice) => {
    let next: WorldData | null = null;
    if (choice.kind === 'game') next = loadCampaignWorld();
    else if (choice.kind === 'draft') next = loadWorlds().find((x) => x.id === choice.id) ?? null;
    else {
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
      if (id === PROTOCOL_WORLD_ID) return;
      setSavedWorlds(deleteWorld(id));
      if (activeWorldRef.current.id === id) handleOpenStudioWorld({ kind: 'game' });
    },
    [handleOpenStudioWorld]
  );

  const handleReturnTitle = useCallback(() => {
    stopMultiplayer();
    flushCampaignSave();
    setIsPlaytest(false);
    setPlayKind('standalone');
    setWorldMapOpen(false);
    setActiveCutscene(null);
    // As in the demo: the studio's last world in dev mode, otherwise the campaign.
    const latestWorld = devMode ? getActiveWorldForPlay(loadWorlds()) : loadCampaignWorld();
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
  }, [devMode, flushCampaignSave, loadIntoSimulation, stopMultiplayer]);

  const handlePlayWorldFromRoom = useCallback(
    (w: WorldData, roomId: string) => {
      const cloned = cloneWorld(w);
      setActiveWorld(cloned);
      const room = cloned.rooms.find((r) => r.level.id === roomId) ?? cloned.rooms[0];
      if (room) setEditorLevel(cloneLevel(room.level));
      setEditorWorldMode(true);
      setEditorInitialTab('room');
      const testSave = makeFreshWorldSave(cloned, roomId);
      launchWorldSession(cloned, testSave, 'world_playtest');
    },
    [launchWorldSession]
  );

  /**
   * Starts a game for several players on this screen: from a chapter of the campaign, or from the
   * editor's room. Nothing is saved (a game together is not anyone's progress) and the story scenes are
   * skipped. Each player gets a simulation of their own, loaded with the same world.
   */
  const startMultiplayer = useCallback(
    (cfg: LobbyStart) => {
      const ctx = lobby;
      if (!ctx || !simRef.current) return;
      stopMultiplayer();
      const world = ctx.world;
      let roomId = ctx.roomId;
      if (!roomId) {
        const chapters = chaptersOf(world);
        roomId = (chapters.find((c) => c.index === cfg.chapterIndex) ?? chapters[0])?.firstRoomId ?? world.startRoomId;
      }
      const fresh = makeFreshWorldSave(world, roomId);
      const save: MetroidvaniaSaveState = { ...fresh, playedCutscenes: world.cutscenes.map((c) => c.id) };
      setLobby(null);
      if (ctx.roomId) {
        // From the editor: the pause menu goes back to this room.
        const room = world.rooms.find((r) => r.level.id === ctx.roomId);
        if (room) setEditorLevel(cloneLevel(room.level));
        setEditorWorldMode(true);
        setEditorInitialTab('room');
      }
      launchWorldSession(world, save, 'world_playtest');
      // Back to the editor from the pause menu only when the game was started from the editor.
      setIsPlaytest(ctx.roomId !== null);
      const host = simRef.current;
      const loaded = worldLoadRef.current;
      if (!loaded) return;
      const sims = [host];
      for (let i = 1; i < cfg.devices.length; i++) {
        const sim = new GameSimulation(CAMPAIGN_LEVELS[0], playerOnlyAudio(audioEngine));
        sim.loadLevel(loaded.compiled.level, true, loaded.opts);
        sim.camera.w = host.camera.w;
        sim.camera.h = host.camera.h;
        sims.push(sim);
      }
      const session = new MultiplayerSession(cfg.mode, sims);
      const keyboard = new KeyboardTracker();
      keyboard.attach();
      inputRef.current = { ...IDLE_INPUT };
      multiRef.current = { session, devices: cfg.devices, reader: new DeviceReader(keyboard), keyboard };
      if (rendererRef.current) {
        rendererRef.current.multiPlayers = session.players.map((p) => ({
          sim: p.sim,
          color: p.color,
          label: t('mp.player', { n: p.index + 1 }),
        }));
      }
      setMultiHud({ mode: cfg.mode, players: session.players.map((p) => ({ color: p.color, points: 0, deaths: 0 })), winner: null });
    },
    [lobby, launchWorldSession, stopMultiplayer]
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
    (lvl: LevelData) => {
      audioEngine.init();
      setEditorLevel(cloneLevel(lvl));
      setPlayKind('standalone');
      setIsPlaytest(true);
      loadIntoSimulation(withEntranceSpawn(lvl), 'playing');
    },
    [loadIntoSimulation]
  );

  const handleReturnEditor = () => {
    stopMultiplayer();
    setWorldMapOpen(false);
    setActiveCutscene(null);
    if (playKind === 'world' || playKind === 'world_playtest') {
      const curId = simRef.current?.currentRegionId;
      const curRoom = activeWorld.rooms.find((r) => r.level.id === curId);
      if (curRoom) setEditorLevel(cloneLevel(curRoom.level));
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
      if (playKindRef.current === 'world') saveMetroidvaniaSave(nextSave);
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
    if (multiRef.current && simRef.current?.outcome === 'none') {
      // Together: the room starts again for everyone.
      multiRef.current.session.restartRoom();
      setMode('playing');
    } else if (mode === 'playing' && simRef.current && simRef.current.outcome === 'none') {
      simRef.current.smartRespawn();
      setHud(simRef.current.getHudSnapshot());
    } else if ((playKind === 'world' || playKind === 'world_playtest') && worldSave) {
      const respawnSave: MetroidvaniaSaveState = {
        ...worldSave,
        currentRoomId: worldSave.saveRoomId,
        hp: worldSave.maxHp,
      };
      launchWorldSession(activeWorld, respawnSave, playKind);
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

      {/* TITLE SCREEN OVERLAY */}
      {mode === 'title' && (() => {
        const persistedSave = loadMetroidvaniaSave(activeWorld.id);
        const savedRoom = persistedSave
          ? activeWorld.rooms.find((r) => r.level.id === persistedSave.currentRoomId)
          : null;
        return (
          <TitleScreen
            activeLevelName={savedRoom ? savedRoom.level.name : activeLevel.name}
            activeWorldName={activeWorld.name}
            activeWorldId={activeWorld.id}
            hasWorldSave={Boolean(persistedSave)}
            customCount={customLevels.length}
            keyboardLayout={keyboardLayout}
            gamepadName={gamepadName}
            onChangeKeyboardLayout={handleToggleKeyboardLayout}
            devMode={devMode}
            onSelectChapter={handleSelectChapter}
            onStartWorld={handleStartOrContinueWorld}
            onNewWorld={handleStartNewWorld}
            onOpenWorldStudio={handleOpenWorldStudio}
            onOpenSectors={() => setSectorModalOpen(true)}
            onOpenChapters={!devMode && persistedSave ? () => setChapterSelectOpen(true) : undefined}
            onOpenMultiplayer={() => setLobby({ world: activeWorld, roomId: null })}
          />
        );
      })()}

      {mode === 'title' && chapterSelectOpen && (() => {
        const save = loadMetroidvaniaSave(activeWorld.id);
        const current = save ? chapterOfRoom(chaptersOf(activeWorld), save.currentRoomId) : null;
        return (
          <ChapterSelect
            chapters={summarizeChapters(activeWorld, save, loadChapterRecords())}
            currentIndex={current?.index ?? null}
            onPick={handlePickChapter}
            onClose={() => setChapterSelectOpen(false)}
            onExport={save?.roomStats ? handleExportChapterStats : undefined}
          />
        );
      })()}

      {lobby && (() => {
        const save = lobby.roomId ? null : loadMetroidvaniaSave(lobby.world.id);
        const chapters = lobby.roomId
          ? null
          : summarizeChapters(lobby.world, save, loadChapterRecords()).map((c) => ({
              index: c.chapter.index,
              title: c.chapter.title || zoneLabel(c.chapter.zone),
              unlocked: c.unlocked || devMode,
            }));
        const current = save ? chapterOfRoom(chaptersOf(lobby.world), save.currentRoomId) : null;
        const room = lobby.roomId ? lobby.world.rooms.find((r) => r.level.id === lobby.roomId) : null;
        return (
          <MultiplayerLobby
            chapters={chapters}
            initialChapter={current?.index ?? null}
            roomLabel={room ? protocolRoomLabel(room.level.id)?.name ?? room.level.name : undefined}
            onStart={startMultiplayer}
            onClose={() => setLobby(null)}
          />
        );
      })()}

      {mode === 'playing' && multiHud && (
        <MultiplayerHud info={multiHud} onRestartRoom={() => multiRef.current?.session.restartRoom()} />
      )}

      {mode === 'playing' && chapterClear && <ChapterClearedPill info={chapterClear} onDone={() => setChapterClear(null)} />}

      {/* GAMEPLAY HUD + PAUSE / VICTORY / DEFEAT MODALS */}
      {(mode === 'playing' || mode === 'paused' || mode === 'gameover') && (
        <GameHUD
          mode={mode}
          hud={hud}
          toast={toast}
          muted={muted}
          isPlaytest={isPlaytest}
          hasNextLevel={playKind === 'standalone' && playlistIndex + 1 < activePlaylist.length}
          pipeline={pipeline}
          cutsceneActive={Boolean(activeCutscene)}
          keyboardLayout={keyboardLayout}
          gamepadName={gamepadName}
          padInfo={padInfo}
          onChangeKeyboardLayout={handleToggleKeyboardLayout}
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
          onToggleMute={handleToggleMute}
          onRestart={handleRestart}
          onPause={() => {
            flushCampaignSave();
            setMode('paused');
          }}
          onResume={() => setMode('playing')}
          onReturnTitle={handleReturnTitle}
          onReturnEditor={handleReturnEditor}
          onEditSector={() => {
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
          onTeleportCheckpoint={handleFastTravelCheckpoint}
          onClose={() => setWorldMapOpen(false)}
        />
      )}

      {/* IN-ENGINE CUTSCENE OVERLAY */}
      {activeCutscene && mode === 'playing' && (
        <CutsceneOverlay
          sequence={activeCutscene}
          sim={simRef.current}
          muted={muted}
          onToggleMute={handleToggleMute}
          onComplete={() => setActiveCutscene(null)}
        />
      )}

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
          onPlayWorldMultiFromRoom={(w, roomId) => setLobby({ world: cloneWorld(w), roomId })}
          campaignMode={editorWorldMode && activeWorld.id === PROTOCOL_WORLD_ID}
          onRestoreRoom={(roomId) => {
            discardRoomEdit(PROTOCOL_WORLD_ID, roomId);
            const campaign = loadCampaignWorld();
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
            setEditorLevel(createEmptyLevel('Custom Sector', 4, 34, 14));
            setMode('editor');
          }}
          onDeleteCustomLevel={handleDeleteCustomLevel}
        />
      )}
    </main>
  );
}
