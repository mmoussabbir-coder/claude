import { isCritter } from '../game/simulation/critters';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import { ShareLevelModal } from './ShareLevelModal';
import { EditorQuickHub } from './EditorQuickHub';
import { STYLE_NAMES, StylePicker } from './StylePicker';
import { BlockIcon } from './BlockIcon';
import { styleOfRoom, withStyle, type GameStyle } from '../game/style';
import { MultiplayerJoinModal, MP_COLOR_PALETTE, type MultiplayerLaunchConfig } from './MultiplayerJoinModal';
import type { KeyboardLayout, PadFamily } from '../game/controls';
import {
  EditorPadCursor,
  computeAutoPan,
  cycleEditorTool,
  cycleHubTab,
  cyclePaletteIndex,
  editorPadHintLabels,
  nextEditorZoom,
  pollBrowserEditorGamepad,
  type EditorHubTab,
  type EditorPadMode,
} from '../game/editorGamepad';
import { PadMenuNavigator } from '../game/padMenu';
import { staleRoomEditsOf, worldContentPrint } from '../game/roomEdits';
import {
  buildPortalNetwork,
  collectPortals,
  isPortalTile,
  levelPortalNetwork,
  numberNewPortals,
  packPortal,
  PORTAL_CHANNEL_COUNT,
  PORTAL_CHANNELS,
  readPortal,
  type PortalNetwork,
} from '../game/portals';
import { conveyorSpeedCode, withConveyorSpeed } from '../game/conveyors';
import { PISTON_REACH, WIND_REACH, tileReach, withReach } from '../game/reach';
import { portalLoopSummary, type PortalBrushSettings } from './PortalSettings';
import type { DraftSummary, StudioWorldChoice } from '../game/studioWorlds';
import { WorldAtlasPanel } from './WorldAtlasPanel';
import { shortRoomName } from './atlas/atlasModel';
import { DIM, INK } from './atlas/ui';
import { CATEGORIES, itemById, shortName } from './editor/blockGroups';
import { BlockPanel } from './editor/BlockPanel';
import { CodeDialog, KeysDialog, StartFromDialog } from './editor/dialogs';
import { EditorTopBar } from './editor/EditorTopBar';
import { cellHasSettings, Inspector, thingsAt } from './editor/Inspector';
import { RoomSettings } from './editor/RoomSettings';
import { SelectionBar } from './editor/SelectionBar';
import { getCopied, historyFor, keepSession, lastSession, setCopied } from './editor/session';
import { StatusBar } from './editor/StatusBar';
import { hasSettings, MOVES, ThingSettings, type ThingValues } from './editor/ThingSettings';
import { toolLabel, ToolRail } from './editor/ToolRail';
import {
  areaBetween,
  cellsBetween,
  clearArea,
  clipArea,
  copyArea,
  entityAt,
  inArea,
  isEmptyCell,
  isEmptyClip,
  isOneCell,
  mirrorArea,
  mirrorClip,
  moveArea,
  pasteClip,
  placeClip,
  type CellArea,
  type Clip,
  type Pasted,
} from '../game/editorSelection';
import { fitOrientation, orientationsOf, turned } from '../game/orientation';
import { edgeHandles, type EditorHands, type RoomSide } from '../game/renderer/studio/selection';
import { audioEngine } from '../game/audio';
import {
  applyBrushAt,
  applyBrushInPlace,
  applyFloodFill,
  applyRectFill,
  createHistory,
  type EditorHistory,
  eraseCellAt,
  eraseCellInPlace,
  keepPlaces,
  pickPaletteIdAt,
  placesOf,
  pushHistory,
  redoHistory,
  rotateCellAt,
  undoHistory,
  type RoomPlaces,
} from '../game/editorLogic';
import {
  cloneLevel,
  createEmptyLevel,
  MAX_COLS,
  MAX_ROWS,
  MIN_COLS,
  MIN_ROWS,
  resizeLevel,
  validateLevel,
  type ResizeSides,
} from '../game/levelSchema';
import { GravityRenderer } from '../game/renderer';
import {
  autoAlignNeighborBorders,
  getRoomEdgeNeighbors,
  roomNavigation,
  resizeWorldRoom,
  syncCellAcrossTouchingBorder,
} from '../game/worldSchema';
import {
  type EdgeNeighborRoom,
  type EditorTool,
  type LevelData,
  PALETTE_ITEMS,
  type PaletteCategory,
  type PaletteItem,
  type PlacedEntity,
  type Rotation,
  TILE_SIZE,
  TileType,
  type WorldData,
} from '../game/types';

interface LevelEditorProps {
  initialLevel: LevelData;
  customLevels: LevelData[];
  onSaveLevel: (level: LevelData) => LevelData;
  onPlayTest: (
    level: LevelData,
    mpTest?: { mode: 'coop' | 'race'; count?: number; slots?: MultiplayerLaunchConfig['slots']; solidPlayers: boolean; chainedPlayers?: boolean },
    /** The cell the player starts from, instead of the room's own start. */
    from?: { col: number; row: number }
  ) => void;
  onExitEditor: () => void;
  onUpdateWorkingLevel: (level: LevelData) => void;
  initialWorld?: WorldData;
  initialStudioTab?: 'room' | 'atlas';
  onSaveWorld?: (world: WorldData) => WorldData;
  onUpdateWorkingWorld?: (world: WorldData) => void;
  onPlayWorldFromRoom?: (
    world: WorldData,
    roomId: string,
    mpTest?: { mode: 'coop' | 'race'; count?: number; slots?: MultiplayerLaunchConfig['slots']; solidPlayers: boolean; chainedPlayers?: boolean }
  ) => void;
  onPlaySharedWorld?: (world: WorldData) => void;
  onImportSharedWorld?: (world: WorldData) => void;
  keyboardLayout?: KeyboardLayout;
  initialMpConfig?: MultiplayerLaunchConfig;
  /** Editing the campaign itself: saving keeps your room edits, and a room can go back to the game's version. */
  campaignMode?: boolean;
  /** Campaign mode: forgets your edits of a room and returns the campaign as the game builds it. */
  onRestoreRoom?: (roomId: string) => WorldData | null;
  /** Saves the world as you edit it (debounced, and at once when leaving or switching world). */
  onAutosaveWorld?: (world: WorldData) => { ok: boolean; editedRoomIds: string[] };
  /** Drafts in the library, for the atlas's world picker. */
  drafts?: DraftSummary[];
  onOpenStudioWorld?: (choice: StudioWorldChoice) => void;
  onDeleteDraft?: (id: string) => void;
}

const worldPrint = worldContentPrint;
/** Quiet time after the last change before the world is saved. */
const AUTOSAVE_DELAY_MS = 700;
const PLAIN_VIEW_KEY = 'gp_editor_plain_view';
const readPlainView = (): boolean => {
  try {
    return localStorage.getItem(PLAIN_VIEW_KEY) === '1';
  } catch {
    return false;
  }
};

const MIN_ZOOM = 0.14;
const MAX_ZOOM = 2.5;
/** Blank kept around the room when it is framed, in pixels: the handles stand there. */
const FRAME = 34;
const RECENTS = 6;
const FIRST_RECENTS = ['tile_solid', 'tile_thin_solid', 'tile_oneway', 'tile_bounce', 'tile_portal', 'tile_spike'];
const START_ZOOM = 0.8;

const oneCell = (col: number, row: number): CellArea => ({ c0: col, r0: row, c1: col, r1: row });
const placesIn = (world: WorldData): RoomPlaces => new Map(world.rooms.map((r) => [r.level.id, { worldCol: r.worldCol, worldRow: r.worldRow }]));
const isBelt = (item: PaletteItem) => item.tileType === TileType.CONVEY_L || item.tileType === TileType.CONVEY_R;

/** Letters typed in a field are not shortcuts. Sliders and switches are not fields. */
const isTyping = (el: Element | null): boolean =>
  el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el instanceof HTMLInputElement && !['range', 'checkbox', 'radio', 'button'].includes(el.type));

type Drag =
  | { mode: 'paint' | 'erase'; from: { col: number; row: number } }
  | { mode: 'rect'; erases: boolean }
  | { mode: 'pan'; x: number; y: number; camX: number; camY: number }
  | { mode: 'area'; from: { col: number; row: number } }
  | { mode: 'move'; from: { col: number; row: number }; base: LevelData; area: CellArea; objectOnly: boolean; copy: Clip | null; result: Pasted | null }
  | { mode: 'resize'; side: RoomSide; x: number; y: number };

export const LevelEditor: React.FC<LevelEditorProps> = ({
  initialLevel,
  customLevels,
  onSaveLevel,
  onPlayTest,
  onExitEditor,
  onUpdateWorkingLevel,
  initialWorld,
  initialStudioTab = 'room',
  onSaveWorld,
  onUpdateWorkingWorld,
  onPlayWorldFromRoom,
  onPlaySharedWorld,
  onImportSharedWorld,
  keyboardLayout = 'azerty',
  initialMpConfig,
  campaignMode = false,
  onRestoreRoom,
  onAutosaveWorld,
  drafts = [],
  onOpenStudioWorld,
  onDeleteDraft,
}) => {
  // Back from trying the room: everything is as it was left (see session.ts).
  const [kept] = useState(lastSession);
  const [history, setHistory] = useState<EditorHistory>(() => historyFor(initialLevel) ?? createHistory(initialLevel));
  const historyRef = useRef(history);
  historyRef.current = history;
  const level = history.present;
  const [workingWorld, setWorkingWorld] = useState<WorldData | null>(() => initialWorld ?? null);
  // The world as last saved (campaign mode), to warn before leaving with unsaved changes.
  const savedPrintRef = useRef<string | null>(initialWorld ? worldPrint(initialWorld) : null);
  const [studioView, setStudioView] = useState<'room' | 'atlas'>(() => (initialWorld ? initialStudioTab : 'room'));
  const workingWorldRef = useRef<WorldData | null>(workingWorld);
  const worldNeighborsRef = useRef<EdgeNeighborRoom[]>([]);
  const worldOriginRef = useRef<{ worldCol: number; worldRow: number } | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(kept?.settingsOpen ?? false);
  const [dialog, setDialog] = useState<'code' | 'from' | 'keys' | null>(null);
  const [category, setCategory] = useState<PaletteCategory>(kept?.category ?? 'terrain');
  const [selectedId, setSelectedId] = useState<string>(kept?.selectedId ?? 'tile_solid');
  const [tool, setToolState] = useState<EditorTool>(kept?.tool ?? 'brush');
  const [brushRotation, setBrushRotation] = useState<Rotation>(0);
  // Settings the Portail brush gives the portals it places (see portals.ts).
  const [portalBrush, setPortalBrush] = useState<PortalBrushSettings>({ channel: 0, exitOnly: false, world: false });
  // Speed code the conveyor brush gives the belts it places (see conveyors.ts; 0 = normal).
  const [conveyorBrushSpeed, setConveyorBrushSpeed] = useState(0);
  // Reach of the wind turbine / cryo piston brush (blocks pushed by the wind, ice blocks pushed out).
  const [windBrushReach, setWindBrushReach] = useState(WIND_REACH.def);
  const [pistonBrushReach, setPistonBrushReach] = useState(PISTON_REACH.def);
  // Where each world portal of this room leads ("col,row" → room name, '' = nowhere), for the map overlay.
  const portalTargetsRef = useRef<Map<string, string>>(new Map());
  const [showGrid, setShowGrid] = useState(true);
  // "Vue simple": the room in plain blocks, whatever its look. Remembered from one visit to the next.
  const [plainView, setPlainView] = useState(readPlainView);
  const [showWiring, setShowWiring] = useState(true);
  const [showLighting, setShowLighting] = useState(false);
  const [showMpPreview, setShowMpPreview] = useState(false);
  const [mpTestMode, setMpTestMode] = useState<'coop' | 'race'>(initialMpConfig?.mode ?? 'coop');
  const [mpTestSolid, setMpTestSolid] = useState(initialMpConfig?.solidPlayers ?? false);
  const [mpTestChained, setMpTestChained] = useState(Boolean(initialMpConfig?.chainedPlayers));
  const [mpLobbyOpen, setMpLobbyOpen] = useState(false);
  const [mpLobbyScope, setMpLobbyScope] = useState<'room' | 'world'>('room');
  const [mpLobbyRoomId, setMpLobbyRoomId] = useState<string>(initialLevel.id);
  const [mpDraftConfig, setMpDraftConfig] = useState<MultiplayerLaunchConfig>(() =>
    initialMpConfig && initialMpConfig.slots.length >= 2
      ? initialMpConfig
      : {
          mode: 'coop',
          solidPlayers: false,
          chainedPlayers: false,
          chapterIndex: 1,
          slots: [
            { index: 0, colorHex: MP_COLOR_PALETTE[0].hex, inputKind: 'kbd_p1' },
            { index: 1, colorHex: MP_COLOR_PALETTE[1].hex, inputKind: 'kbd_p2' },
          ],
        }
  );
  const [zoom, setZoom] = useState(kept?.zoom ?? START_ZOOM);

  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareDefaultTarget, setShareDefaultTarget] = useState<'level' | 'world'>('level');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<GravityRenderer | null>(null);

  const camRef = useRef({ x: 0, y: 0 });
  const zoomRef = useRef(zoom);
  const levelRef = useRef(level);
  const cacheVersionRef = useRef(1);
  const hoverRef = useRef<{ col: number; row: number }>({ col: -1, row: -1 });
  const hoverCoordElRef = useRef<HTMLSpanElement | null>(null);
  const showGridRef = useRef(showGrid);
  const plainViewRef = useRef(plainView);
  const neighborLevelsRef = useRef<Map<string, LevelData>>(new Map());
  const roomNumberRef = useRef(1);
  const showWiringRef = useRef(showWiring);
  const showLightingRef = useRef(showLighting);
  const showMpPreviewRef = useRef(showMpPreview);
  const selectedItemRef = useRef<PaletteItem | null>(null);
  // What is chosen in the room: one cell or a whole part of it.
  const [area, setAreaState] = useState<CellArea | null>(null);
  const areaRef = useRef<CellArea | null>(null);
  const selectedCellRef = useRef<{ col: number; row: number } | null>(null);
  /** The settings of the chosen cell stand on the other side of it. */
  const [panelSide, setPanelSide] = useState<'left' | 'right'>('right');
  const [dragging, setDragging] = useState(false);
  /** A copy held by the mouse, waiting to be put down. */
  const [floating, setFloating] = useState<Clip | null>(null);
  const floatingRef = useRef<{ clip: Clip; result: Pasted | null } | null>(null);
  const handsRef = useRef<{ side: RoomSide | null; pull: number }>({ side: null, pull: 0 });
  const barRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  /** The neighbour under the mouse, if any. */
  const [overRoom, setOverRoom] = useState<string | null>(null);
  const [brushMoveDist, setBrushMoveDist] = useState(1.3);
  const [brushMoveSpeed, setBrushMoveSpeed] = useState(1.15);
  const [brushArcDeg, setBrushArcDeg] = useState(150);
  const [brushArcRadius, setBrushArcRadius] = useState(2.2);
  const [brushFace, setBrushFace] = useState<0 | 1 | 2>(0);
  const brushParamsRef = useRef({
    moveDist: 1.3,
    moveSpeed: 1.15,
    arcDeg: 150,
    arcRadius: 2.2,
    face: 0 as 0 | 1 | 2,
  });
  const sliderStartLevelRef = useRef<LevelData | null>(null);
  const studioViewRef = useRef<'room' | 'atlas'>(studioView);
  const brushRotationRef = useRef<Rotation>(brushRotation);
  const toolRef = useRef<EditorTool>(tool);
  const rectDragRef = useRef<{ c0: number; r0: number; c1: number; r1: number } | null>(null);
  const [padConnected, setPadConnected] = useState(false);
  const [padFamily, setPadFamily] = useState<PadFamily>('xbox');
  const [padMode, setPadMode] = useState<EditorPadMode>('canvas');
  const [hubTab, setHubTab] = useState<EditorHubTab>('blocks');
  const [recentItemIds, setRecentItemIds] = useState<string[]>(kept?.recentIds ?? FIRST_RECENTS);
  const padModeRef = useRef<EditorPadMode>('canvas');
  const hubTabRef = useRef<EditorHubTab>('blocks');
  const categoryRef = useRef<PaletteCategory>(category);
  const padCursorActiveRef = useRef(false);
  const padCursorRef = useRef(new EditorPadCursor());
  const padMenuRef = useRef<PadMenuNavigator | null>(null);
  const padButtonsRef = useRef<boolean[]>([]);
  const padDragRef = useRef<'none' | 'paint' | 'erase'>('none');
  const padDragBtnRef = useRef<'paint' | 'erase' | null>(null);
  const padWorkingLevelRef = useRef<LevelData | null>(null);
  const padModalOpenRef = useRef(false);
  padModalOpenRef.current = dialog !== null || shareModalOpen || mpLobbyOpen;
  useEffect(() => { padModeRef.current = padMode; }, [padMode]);
  useEffect(() => { hubTabRef.current = hubTab; }, [hubTab]);
  useEffect(() => { categoryRef.current = category; }, [category]);

  /** The stroke under way; `workingLevel` is the room as it will be if the hand lets go now. */
  const dragStateRef = useRef<{ active: boolean; drag: Drag | null; last: { col: number; row: number }; workingLevel: LevelData | null }>({ active: false, drag: null, last: { col: -1, row: -1 }, workingLevel: null });

  const spaceHeldRef = useRef(false);

  const selectedItem = useMemo(
    () => itemById(selectedId) ?? PALETTE_ITEMS[0],
    [selectedId]
  );
  const isPortalBrush = selectedItem.layer === 'tile' && selectedItem.tileType === TileType.PORTAL_A;
  // What the brush writes in a cell's rotation: the rotation, or for a portal its packed settings.
  const isConveyorBrush =
    selectedItem.layer === 'tile' && (selectedItem.tileType === TileType.CONVEY_L || selectedItem.tileType === TileType.CONVEY_R);
  const brushTile = selectedItem.layer === 'tile' ? selectedItem.tileType : undefined;
  const brushValue = isPortalBrush
    ? packPortal({ rot: brushRotation, ...portalBrush })
    : isConveyorBrush
      ? withConveyorSpeed(brushRotation, conveyorBrushSpeed)
      : brushTile === TileType.WIND
        ? withReach(brushTile, brushRotation, windBrushReach)
        : brushTile === TileType.CRYO_PISTON
          ? withReach(brushTile, brushRotation, pistonBrushReach)
          : brushRotation;

  // World portals link across rooms: read every room of the world (this one as it is being edited).
  const worldPortalNet = useMemo<PortalNetwork | null>(() => {
    if (!workingWorld) return null;
    const nodes = workingWorld.rooms.flatMap((room, index) => {
      const lv = room.level.id === level.id ? level : room.level;
      return collectPortals(lv.tiles, lv.rotations, {
        id: room.level.id,
        index,
        col0: 0,
        row0: 0,
        cols: lv.cols,
        rows: lv.rows,
        offCol: room.worldCol,
        offRow: room.worldRow,
      });
    });
    return buildPortalNetwork(nodes);
  }, [workingWorld, level]);
  const roomShortName = (id: string | null): string => {
    const name = workingWorld?.rooms.find((r) => r.level.id === id)?.level.name ?? id ?? '';
    return name.includes('—') ? name.split('—').slice(1).join('—').trim() : name;
  };
  useEffect(() => {
    const targets = new Map<string, string>();
    const room = workingWorld?.rooms.find((r) => r.level.id === level.id);
    if (worldPortalNet && room) {
      for (const n of worldPortalNet.nodes) {
        if (n.area !== level.id || !n.settings.world) continue;
        const d = worldPortalNet.destinationOf(n);
        targets.set(`${n.col - room.worldCol},${n.row - room.worldRow}`, d ? (d.area === level.id ? 'cette salle' : roomShortName(d.area)) : '');
      }
    }
    portalTargetsRef.current = targets;
  }, [worldPortalNet, workingWorld, level.id]);
  // A room of a world is entered from its neighbours: it needs no spawn marker of its own.
  const inWorld = workingWorld !== null;
  const validationIssues = useMemo(() => validateLevel(level, { inWorld }), [level, inWorld]);
  const hasErrors = validationIssues.some((i) => i.severity === 'error');

  // Keep refs synced for 60 FPS canvas loop without restarting loop
  useEffect(() => {
    levelRef.current = level;
    cacheVersionRef.current += 1;
    onUpdateWorkingLevel(level);
    setWorkingWorld((prev) => {
      if (!prev) return prev;
      const idx = prev.rooms.findIndex((r) => r.level.id === level.id);
      if (idx < 0) return prev;
      return {
        ...prev,
        rooms: prev.rooms.map((r, i) => (i === idx ? { ...r, level: cloneLevel(level) } : r)),
        updatedAt: Date.now(),
      };
    });
  }, [level, onUpdateWorkingLevel]);

  // The workshop sounds like the room being built.
  const wornStyle = styleOfRoom(level);
  useEffect(() => audioEngine.setStyle(wornStyle), [wornStyle]);

  useEffect(() => {
    workingWorldRef.current = workingWorld;
    if (workingWorld) {
      const curRoom = workingWorld.rooms.find((r) => r.level.id === level.id);
      worldOriginRef.current = curRoom ? { worldCol: curRoom.worldCol, worldRow: curRoom.worldRow } : null;
      worldNeighborsRef.current = getRoomEdgeNeighbors(workingWorld, level.id);
      const touching = new Set(worldNeighborsRef.current.map((n) => n.roomId));
      neighborLevelsRef.current = new Map(workingWorld.rooms.filter((r) => touching.has(r.level.id)).map((r) => [r.level.id, r.level]));
      roomNumberRef.current = Math.max(0, workingWorld.rooms.findIndex((r) => r.level.id === level.id)) + 1;
      onUpdateWorkingWorld?.(workingWorld);
    } else {
      worldOriginRef.current = null;
      worldNeighborsRef.current = [];
      neighborLevelsRef.current = new Map();
      roomNumberRef.current = 1;
    }
  }, [workingWorld, level.id, onUpdateWorkingWorld]);

  // Autosave: every change to the world is stored shortly after you stop, and at once when you
  // leave the editor or open another world. Nothing to click, nothing lost.
  const [autosaveState, setAutosaveState] = useState<'idle' | 'pending' | 'saved' | 'error'>('idle');
  const [editedIds, setEditedIds] = useState<string[]>([]);
  const autosaveTimerRef = useRef<number | null>(null);
  const saveWorldNow = (updateUi: boolean) => {
    if (autosaveTimerRef.current !== null) {
      window.clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
    const w = workingWorldRef.current;
    if (!w || !onAutosaveWorld) return;
    const res = onAutosaveWorld(w);
    savedPrintRef.current = worldPrint(w);
    if (updateUi) {
      setAutosaveState(res.ok ? 'saved' : 'error');
      setEditedIds(res.editedRoomIds);
    }
  };
  const saveWorldNowRef = useRef(saveWorldNow);
  saveWorldNowRef.current = saveWorldNow;
  useEffect(() => {
    if (!workingWorld || !onAutosaveWorld) return;
    setAutosaveState((s) => (s === 'idle' ? s : 'pending'));
    if (autosaveTimerRef.current !== null) window.clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = window.setTimeout(() => saveWorldNowRef.current(true), AUTOSAVE_DELAY_MS);
  }, [workingWorld, onAutosaveWorld]);
  useEffect(
    () => () => {
      if (autosaveTimerRef.current !== null) saveWorldNowRef.current(false);
    },
    []
  );

  const loadRoomIntoEditor = (worldSnap: WorldData, roomId: string, openRoom = true) => {
    const room = worldSnap.rooms.find((r) => r.level.id === roomId);
    if (!room) return;
    dropFloating();
    setHistory(createHistory(room.level));
    setArea(null);
    setOverRoom(null);
    if (openRoom) {
      setStudioView('room');
      window.setTimeout(() => fitView(), 20);
    }
  };

  const handleApplyWorldChange = (nextWorld: WorldData) => {
    setWorkingWorld(nextWorld);
    const updatedRoom = nextWorld.rooms.find((r) => r.level.id === levelRef.current.id);
    if (updatedRoom) {
      setHistory((h) => ({ ...h, present: cloneLevel(updatedRoom.level) }));
    }
  };

  const styleEveryRoom = (style: GameStyle) => {
    if (!workingWorldRef.current) return;
    const now = Date.now();
    handleApplyWorldChange({
      ...workingWorldRef.current,
      rooms: workingWorldRef.current.rooms.map((r) => ({ ...r, level: { ...withStyle(r.level, style), updatedAt: now } })),
      updatedAt: now,
    });
    flashNotice(`Toutes les salles sont en style ${STYLE_NAMES[style].name}`);
  };

  const syncCommittedBorderCells = (prevLvl: LevelData, nextLvl: LevelData) => {
    if (!workingWorldRef.current) return;
    let w: WorldData = {
      ...workingWorldRef.current,
      rooms: workingWorldRef.current.rooms.map((r) =>
        r.level.id === nextLvl.id ? { ...r, level: cloneLevel(nextLvl) } : r
      ),
    };
    let synced = false;
    for (let r = 0; r < nextLvl.rows; r++) {
      for (let c = 0; c < nextLvl.cols; c++) {
        if (c > 0 && c < nextLvl.cols - 1 && r > 0 && r < nextLvl.rows - 1) continue;
        if (prevLvl.tiles[r]?.[c] !== nextLvl.tiles[r]?.[c]) {
          w = syncCellAcrossTouchingBorder(w, nextLvl.id, c, r);
          synced = true;
        }
      }
    }
    if (synced) {
      setWorkingWorld(w);
    }
  };

  const updateHoverCell = (cell: { col: number; row: number }) => {
    if (cell.col === hoverRef.current.col && cell.row === hoverRef.current.row) return;
    hoverRef.current = cell;
    if (hoverCoordElRef.current) {
      const { cols, rows } = levelRef.current;
      hoverCoordElRef.current.textContent = cell.col >= 0 && cell.row >= 0 && cell.col < cols && cell.row < rows ? `Case ${cell.col}, ${cell.row}` : '';
    }
  };

  useEffect(() => { zoomRef.current = zoom; }, [zoom]);
  useEffect(() => { showGridRef.current = showGrid; }, [showGrid]);
  useEffect(() => {
    plainViewRef.current = plainView;
    try {
      localStorage.setItem(PLAIN_VIEW_KEY, plainView ? '1' : '0');
    } catch {
      // Storage closed: the choice lasts until the editor is left.
    }
  }, [plainView]);
  useEffect(() => { showWiringRef.current = showWiring; }, [showWiring]);
  useEffect(() => { showLightingRef.current = showLighting; }, [showLighting]);
  useEffect(() => { showMpPreviewRef.current = showMpPreview; }, [showMpPreview]);
  useEffect(() => { selectedItemRef.current = selectedItem; }, [selectedItem]);
  useEffect(() => { studioViewRef.current = studioView; }, [studioView]);
  useEffect(() => { brushRotationRef.current = brushRotation; }, [brushRotation]);
  useEffect(() => { toolRef.current = tool; }, [tool]);
  useEffect(() => {
    brushParamsRef.current = {
      moveDist: brushMoveDist,
      moveSpeed: brushMoveSpeed,
      arcDeg: brushArcDeg,
      arcRadius: brushArcRadius,
      face: brushFace,
    };
  }, [brushMoveDist, brushMoveSpeed, brushArcDeg, brushArcRadius, brushFace]);

  const setArea = (next: CellArea | null) => {
    areaRef.current = next;
    selectedCellRef.current = next && isOneCell(next) ? { col: next.c0, row: next.r0 } : null;
    setAreaState(next);
    const width = viewportRef.current?.clientWidth ?? 0;
    if (next && width) setPanelSide(((next.c1 + 1) * TILE_SIZE - camRef.current.x) * zoomRef.current > width - 320 ? 'left' : 'right');
  };
  const setSelectedCell = (cell: { col: number; row: number } | null) => setArea(cell && oneCell(cell.col, cell.row));
  const setTool = (next: EditorTool) => {
    dropFloating();
    if (next !== 'select') setArea(null);
    setToolState(next);
  };

  const getBrushEntityOverrides = (item: PaletteItem): Partial<PlacedEntity> | undefined => {
    const bp = brushParamsRef.current;
    if (item.entityKind === 'plat_h' || item.entityKind === 'plat_v') {
      return { moveDist: bp.moveDist, moveSpeed: bp.moveSpeed };
    }
    if (item.entityKind === 'grapple_node' && bp.moveDist > 0) {
      return { moveDist: bp.moveDist, moveSpeed: bp.moveSpeed };
    }
    if (item.entityKind && isCritter(item.entityKind)) return { face: bp.face };
    if (item.entityKind === 'zip_track') {
      return { moveDist: Math.max(1, Math.round(bp.moveDist)) };
    }
    if (item.entityKind === 'plat_arc') {
      return { arcDeg: bp.arcDeg, arcRadius: bp.arcRadius, moveSpeed: bp.moveSpeed };
    }
    return undefined;
  };

  const selectPaletteItem = (item: PaletteItem) => {
    setSelectedId(item.id);
    setRecentItemIds((prev) => (prev.includes(item.id) ? prev : [item.id, ...prev].slice(0, RECENTS)));
    setBrushRotation((r) => fitOrientation(item, r));
    const move = item.entityKind ? MOVES[item.entityKind] : undefined;
    if (move) {
      setBrushMoveDist(move.dist?.def ?? 1.3);
      setBrushMoveSpeed(move.speed?.def ?? 1.15);
      setBrushArcDeg(150);
      setBrushArcRadius(2.2);
    }
    setTool(tool === 'rect' || tool === 'fill' ? tool : 'brush');
  };

  const flashNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  // Saved copies of game rooms that no longer fitted the game's plan were set aside at load (they
  // overlapped other rooms): say which, once, so a room that "changed by itself" is explained.
  const staleWorldIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!workingWorld || staleWorldIdRef.current === workingWorld.id) return;
    staleWorldIdRef.current = workingWorld.id;
    const stale = staleRoomEditsOf(workingWorld.id);
    if (stale.length === 0) return;
    const names = stale.map((id) => workingWorld.rooms.find((r) => r.level.id === id)?.level.name ?? id);
    const msg =
      stale.length === 1
        ? `Ta copie enregistrée de « ${names[0]} » chevauchait une autre salle (ancien plan du jeu) : elle est remise comme dans le jeu.`
        : `${stale.length} copies enregistrées chevauchaient d’autres salles (ancien plan du jeu) : remises comme dans le jeu — ${names.join(', ')}.`;
    setStatusNotice(msg);
    window.setTimeout(() => setStatusNotice((prev) => (prev === msg ? null : prev)), 9000);
  }, [workingWorld]);
  const commitLevel = (input: LevelData) => {
    // A newly placed portal joins the end of its loop (see numberNewPortals).
    let next = input;
    if (next.rotations && next.tiles.some((row) => row.some(isPortalTile))) {
      const numbered = { ...next, rotations: next.rotations.map((row) => [...row]) };
      if (numberNewPortals(numbered)) next = numbered;
    }
    const prev = levelRef.current;
    setHistory((h) => pushHistory(h, next));
    syncCommittedBorderCells(prev, next);
  };

  const beginSliderEdit = () => {
    if (!sliderStartLevelRef.current) {
      sliderStartLevelRef.current = cloneLevel(levelRef.current);
    }
  };

  /** A slider being moved: the room follows, and the whole move is one step to undo. */
  const previewLevel = (next: LevelData) => {
    beginSliderEdit();
    setHistory((h) => ({ ...h, present: next }));
  };

  const commitSliderEdit = () => {
    const startSnap = sliderStartLevelRef.current;
    sliderStartLevelRef.current = null;
    if (!startSnap) return;
    setHistory((h) => {
      const nextPast = [...h.past, startSnap];
      if (nextPast.length > h.maxDepth) nextPast.shift();
      return {
        ...h,
        past: nextPast,
        future: [],
      };
    });
  };

  /** The whole room is shown, and stays so when the space around it changes. */
  const fittedRef = useRef(false);
  /** Zoom and place of the view, at once (the loop reads the refs) and in the screen. */
  const setView = (z: number, x: number, y: number) => {
    const vp = viewportRef.current;
    const nextZ = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
    // The room never leaves the screen altogether.
    const keep = 90 / nextZ;
    const clampAxis = (v: number, size: number, room: number) => (size ? Math.max(keep - size / nextZ, Math.min(room * TILE_SIZE - keep, v)) : v);
    fittedRef.current = false;
    zoomRef.current = nextZ;
    camRef.current = { x: clampAxis(x, vp?.clientWidth ?? 0, levelRef.current.cols), y: clampAxis(y, vp?.clientHeight ?? 0, levelRef.current.rows) };
    setZoom(nextZ);
  };
  /** Zooms around a point of the view (its middle when none is given): what is under the mouse stays there. */
  const zoomAt = (factor: number, px?: number, py?: number) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const [sx, sy] = [px ?? vp.clientWidth / 2, py ?? vp.clientHeight / 2];
    const z0 = zoomRef.current;
    const z1 = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z0 * factor));
    setView(z1, camRef.current.x + sx / z0 - sx / z1, camRef.current.y + sy / z0 - sy / z1);
  };
  const zoomAtRef = useRef(zoomAt);
  zoomAtRef.current = zoomAt;
  const panBy = (dx: number, dy: number) => setView(zoomRef.current, camRef.current.x + dx, camRef.current.y + dy);
  /** What the room's settings cover on the right. */
  const coveredWidth = () => (settingsOpen && (viewportRef.current?.clientWidth ?? 0) > 900 ? 336 : 0);
  const fitZoom = (): number => {
    const vp = viewportRef.current;
    if (!vp?.clientWidth) return START_ZOOM;
    const { cols, rows } = levelRef.current;
    return Math.max(MIN_ZOOM, Math.min(1.15, (vp.clientWidth - coveredWidth() - FRAME * 2) / (cols * TILE_SIZE), (vp.clientHeight - FRAME * 2) / (rows * TILE_SIZE)));
  };
  const fitView = () => {
    const vp = viewportRef.current;
    if (!vp?.clientWidth) return;
    const z = fitZoom();
    const { cols, rows } = levelRef.current;
    setView(z, (cols * TILE_SIZE - (vp.clientWidth - coveredWidth()) / z) / 2, (rows * TILE_SIZE - vp.clientHeight / z) / 2);
    fittedRef.current = true;
  };
  const refitRef = useRef(() => {});
  refitRef.current = () => {
    if (fittedRef.current) fitView();
  };
  useEffect(() => refitRef.current(), [settingsOpen]);
  useEffect(() => {
    const onResize = () => refitRef.current();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const showCell = (col: number, row: number) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const z = zoomRef.current;
    setView(z, (col + 0.5) * TILE_SIZE - vp.clientWidth / z / 2, (row + 0.5) * TILE_SIZE - vp.clientHeight / z / 2);
  };

  // Leaving the screen (to play, most of the time): remember where the work was.
  const sessionRef = useRef<() => void>(() => {});
  sessionRef.current = () =>
    keepSession({ roomId: level.id, history: historyRef.current, cam: { ...camRef.current }, zoom: zoomRef.current, tool, category, selectedId, recentIds: recentItemIds, settingsOpen });
  useEffect(() => () => sessionRef.current(), []);

  // Mount live 6-pass editor render loop once
  useEffect(() => {
    const canvas = canvasRef.current;
    const vp = viewportRef.current;
    if (!canvas || !vp) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    if (!rendererRef.current) rendererRef.current = new GravityRenderer();

    let viewW = vp.clientWidth;
    let viewH = vp.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Opened on the Atlas, the room has no size yet: it is framed the first time it shows.
    let framed = viewW > 0;
    const handleResize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewW = Math.max(1, vp.clientWidth);
      viewH = Math.max(1, vp.clientHeight);
      canvas.width = Math.floor(viewW * dpr);
      canvas.height = Math.floor(viewH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!framed && vp.clientWidth > 0) {
        framed = true;
        fitView();
      }
    };
    handleResize();
    const ro = new ResizeObserver(handleResize);
    ro.observe(vp);

    // Back from trying this room: the same view. Otherwise the whole room.
    if (kept && kept.roomId === levelRef.current.id) setView(kept.zoom, kept.cam.x, kept.cam.y);
    else if (framed) fitView();

    let raf = 0;
    let timer = 0;
    let disposed = false;
    let queuedAt = performance.now();
    let emaCost = 16;
    let seen = '';
    let awakeUntil = 0;

    const scheduleNext = (delayMs: number) => {
      if (disposed) return;
      if (delayMs > 0) {
        timer = window.setTimeout(() => {
          if (disposed) return;
          queuedAt = performance.now();
          raf = requestAnimationFrame(loop);
        }, delayMs);
      } else {
        queuedAt = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    const handsNow = (shown: LevelData): EditorHands => {
      const { drag } = dragStateRef.current;
      const rect = rectDragRef.current;
      const erases = drag?.mode === 'rect' && drag.erases;
      return {
        area: floatingRef.current ? floatingRef.current.result?.area ?? null : areaRef.current,
        drawn: rect ? clipArea(shown, areaBetween({ col: rect.c0, row: rect.r0 }, { col: rect.c1, row: rect.r1 }), true) : drag?.mode === 'area' ? areaRef.current : null,
        erases,
        ...handsRef.current,
      };
    };
    /** The buttons of the chosen cells stand above them, or under them near the top, always in view. */
    const placeBar = () => {
      const bar = barRef.current;
      if (!bar) return;
      const a = areaRef.current;
      const show = a && !dragStateRef.current.active && !floatingRef.current;
      bar.style.visibility = show ? 'visible' : 'hidden';
      if (!show) return;
      const z = zoomRef.current;
      const at = (cell: number, cam: number) => (cell * TILE_SIZE - cam) * z;
      const [w, h] = [bar.offsetWidth, bar.offsetHeight];
      const top = at(a.r0, camRef.current.y) - h - 12;
      const x = (at(a.c0, camRef.current.x) + at(a.c1 + 1, camRef.current.x)) / 2 - w / 2;
      const y = top >= 8 ? top : at(a.r1 + 1, camRef.current.y) + 12;
      bar.style.transform = `translate(${Math.round(Math.max(8, Math.min(viewW - w - 8, x)))}px, ${Math.round(Math.max(8, Math.min(viewH - h - 8, y)))}px)`;
    };

    const loop = (now: number) => {
      if (disposed) return;
      if (studioViewRef.current === 'atlas') {
        // The Atlas covers the room.
        scheduleNext(80);
        return;
      }
      const compositorWait = performance.now() - queuedAt;
      const t0 = performance.now();
      const renderLevel = dragStateRef.current.workingLevel ?? levelRef.current;
      rendererRef.current!.renderEditor(
        ctx,
        {
          level: renderLevel,
          cacheKey: `${renderLevel.id}_${renderLevel.zone}_${renderLevel.cols}x${renderLevel.rows}_${cacheVersionRef.current}`,
          camX: camRef.current.x,
          camY: camRef.current.y,
          zoom: zoomRef.current,
          showGrid: showGridRef.current,
          showWiring: showWiringRef.current,
          showLighting: showLightingRef.current,
          showMpPreview: showMpPreviewRef.current,
          hoverCol: hoverRef.current.col,
          hoverRow: hoverRef.current.row,
          selectedItem: selectedItemRef.current,
          brushRotation: brushRotationRef.current,
          activeTool: floatingRef.current ? 'select' : toolRef.current,
          rectDrag: rectDragRef.current,
          hands: handsNow(renderLevel),
          allowBorderEdit: Boolean(workingWorldRef.current),
          worldCol: worldOriginRef.current?.worldCol,
          worldRow: worldOriginRef.current?.worldRow,
          edgeNeighbors: worldNeighborsRef.current,
          portalTargets: portalTargetsRef.current,
          neighborLevels: neighborLevelsRef.current,
          roomNumber: roomNumberRef.current,
          plain: plainViewRef.current,
          padCursorActive: padCursorActiveRef.current && padModeRef.current === 'canvas' && studioViewRef.current === 'room',
        },
        viewW,
        viewH,
        now / 1000
      );
      placeBar();
      const jsElapsed = performance.now() - t0;
      emaCost = emaCost * 0.7 + jsElapsed * 0.3;
      const slowSoftware = emaCost > 10 || compositorWait > 26;
      // While something moves or a sheet is still being drawn, frames follow each other without a pause.
      const sight = `${camRef.current.x}|${camRef.current.y}|${zoomRef.current}|${hoverRef.current.col}|${hoverRef.current.row}|${cacheVersionRef.current}`;
      if (sight !== seen) awakeUntil = performance.now() + 250;
      seen = sight;
      const awake = rendererRef.current!.editorBusy || performance.now() < awakeUntil;
      const delay = dragStateRef.current.active || awake ? (slowSoftware && !rendererRef.current!.editorBusy ? 32 : 0) : slowSoftware ? 110 : 32;
      scheduleNext(delay);
    };
    scheduleNext(0);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      ro.disconnect();
    };
  }, []);

  // Keyboard. The handler is made anew at each render (keysRef) and listened to once.
  const keysRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => keysRef.current(e);
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      spaceHeldRef.current = false;
      if (!dragStateRef.current.active) setCursor('');
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);
  keysRef.current = (e) => {
    if (studioViewRef.current === 'atlas' || padModalOpenRef.current || isTyping(document.activeElement)) return;
    // An open menu has the keyboard.
    if (document.querySelector('[data-atlas-layer]')) return;
    const k = e.key.toLowerCase();
    const onSlider = document.activeElement instanceof HTMLInputElement;
    const chosen = toolRef.current === 'select' ? areaRef.current : null;
    const did = () => {
      e.preventDefault();
      return true;
    };

    if (e.ctrlKey || e.metaKey) {
      if (k === 'z') return void (did() && (e.shiftKey ? redo() : undo()));
      if (k === 'y') return void (did() && redo());
      if (k === 's') return void (did() && handleSaveRef.current());
      if (k === 'f') return void (did() && searchRef.current?.focus());
      if (k === 'a') return void (did() && chooseAll());
      if (k === 'c' && chosen) return void (did() && copyChosen());
      if (k === 'x' && chosen) return void (did() && copyChosen() && eraseChosen());
      if (k === 'v') return void (did() && pasteCopied());
      if (k === 'd') return void (did() && duplicateChosen());
      return;
    }
    if (e.altKey) return;
    if (e.code === 'Space') {
      did();
      spaceHeldRef.current = true;
      if (!dragStateRef.current.active) setCursor('grab');
      return;
    }
    if (e.key === 'Escape') return letGo();
    if (e.key === 'Delete' || e.key === 'Backspace') return void (did() && eraseChosen());
    if (e.key.startsWith('Arrow') && !onSlider) {
      did();
      const [dc, dr] = [e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0];
      if (chosen) nudgeChosen(dc, dr);
      else panBy((dc * 160) / zoomRef.current, (dr * 160) / zoomRef.current);
      return;
    }
    if (e.key === '?') return setDialog('keys');
    if (e.code === 'Digit0' || e.code === 'Numpad0') return fitView();
    const digit = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
    if (digit) {
      const item = itemById(recentItemIds[Number(digit[1]) - 1] ?? '');
      if (item) selectPaletteItem(item);
      return;
    }
    if (k === 'p') return e.shiftKey ? playFrom(hoverRef.current) : handlePlayTestClick();
    if (k === 'h' || k === 'v') return mirrorChosen(k);
    if (k === 'r') return turnInHand();
    if (k === 'g' && chosen && !isOneCell(chosen)) return fillChosen();
    if (k === 'c' && isPortalBrush) {
      audioEngine.init();
      audioEngine.tubeRotate();
      return setPortalBrush((b) => ({ ...b, channel: (b.channel + 1) % PORTAL_CHANNEL_COUNT }));
    }
    const picked = ({ s: 'select', b: 'brush', x: 'erase', u: 'rect', g: 'fill', i: 'eyedropper', t: 'rotate' } as Record<string, EditorTool>)[k];
    if (picked) setTool(picked);
  };

  const setCursor = (cursor: string) => {
    if (canvasRef.current) canvasRef.current.style.cursor = cursor;
  };
  const viewPoint = (clientX: number, clientY: number): { x: number; y: number } => {
    const rect = canvasRef.current?.getBoundingClientRect();
    return { x: (clientX - (rect?.left ?? 0)) / zoomRef.current + camRef.current.x, y: (clientY - (rect?.top ?? 0)) / zoomRef.current + camRef.current.y };
  };
  const screenToTile = (clientX: number, clientY: number): { col: number; row: number } => {
    if (!canvasRef.current) return { col: -1, row: -1 };
    const { x, y } = viewPoint(clientX, clientY);
    return { col: Math.floor(x / TILE_SIZE), row: Math.floor(y / TILE_SIZE) };
  };
  const inRoom = (cell: { col: number; row: number }) => cell.col >= 0 && cell.row >= 0 && cell.col < levelRef.current.cols && cell.row < levelRef.current.rows;
  /** The handle of the room under the mouse, with a little room to miss it. */
  const handleUnder = (clientX: number, clientY: number): RoomSide | null => {
    const vp = viewportRef.current;
    if (!vp) return null;
    const z = zoomRef.current;
    const { x, y } = viewPoint(clientX, clientY);
    const slack = 6 / z;
    const view = { ...camRef.current, w: vp.clientWidth / z, h: vp.clientHeight / z };
    return edgeHandles(levelRef.current, view, z).find((h) => x >= h.x - slack && x <= h.x + h.w + slack && y >= h.y - slack && y <= h.y + h.h + slack)?.side ?? null;
  };
  const neighbourUnder = (cell: { col: number; row: number }): EdgeNeighborRoom | undefined => {
    const at = worldOriginRef.current;
    if (!at || inRoom(cell)) return undefined;
    const [c, r] = [cell.col + at.worldCol, cell.row + at.worldRow];
    return worldNeighborsRef.current.find((n) => c >= n.worldCol && r >= n.worldRow && c < n.worldCol + n.cols && r < n.worldRow + n.rows);
  };
  const borders = workingWorld !== null;

  /* ---------------------------------------------------- history */

  const stepHistory = (next: EditorHistory) => {
    const now = historyRef.current;
    if (next === now) return;
    dropFloating();
    const [from, to] = [now.present, next.present];
    historyRef.current = next;
    setHistory(next);
    if (from.cols === to.cols && from.rows === to.rows) {
      syncCommittedBorderCells(from, to);
      return;
    }
    setArea(null);
    if (fittedRef.current) window.setTimeout(() => fitView(), 30);
    flashNotice(`La salle fait de nouveau ${to.cols} × ${to.rows}`);
    // The size changes back: the other rooms go back to where they stood.
    const at = placesOf(to);
    if (at) setWorkingWorld((w) => w && { ...w, rooms: w.rooms.map((r) => ({ ...r, ...at.get(r.level.id), ...(r.level.id === to.id ? { level: cloneLevel(to) } : {}) })), updatedAt: Date.now() });
  };
  const undo = () => stepHistory(undoHistory(historyRef.current));
  const redo = () => stepHistory(redoHistory(historyRef.current));

  /** A change of the room that also moves other rooms: one step to undo. */
  const pushWorldStep = (nextWorld: WorldData) => {
    const room = nextWorld.rooms.find((r) => r.level.id === levelRef.current.id);
    if (!room || !workingWorldRef.current) return;
    keepPlaces(historyRef.current.present, placesIn(workingWorldRef.current));
    const next = cloneLevel(room.level);
    keepPlaces(next, placesIn(nextWorld));
    const stepped = pushHistory(historyRef.current, next);
    historyRef.current = stepped;
    setHistory(stepped);
    setWorkingWorld(nextWorld);
    setArea(null);
  };

  const applyResize = (cols: number, rows: number, sides: ResizeSides) => {
    const [dC, dR] = [cols - level.cols, rows - level.rows];
    const wasFitted = fittedRef.current;
    if (dC === 0 && dR === 0) return;
    if (workingWorld) pushWorldStep(resizeWorldRoom(workingWorld, level.id, cols, rows, sides));
    else commitLevel(resizeLevel(level, cols, rows, sides));
    setArea(null);
    if (wasFitted) window.setTimeout(() => fitView(), 30);
    // What is in the room does not move under the eye.
    else camRef.current = { x: camRef.current.x + (sides.x === 'left' ? dC * TILE_SIZE : 0), y: camRef.current.y + (sides.y === 'top' ? dR * TILE_SIZE : 0) };
    flashNotice(`La salle fait maintenant ${cols} × ${rows}`);
  };

  /**
   * Fills the open room with another one. In a world it stays the same room (name, place, passages in its walls);
   * alone, it becomes the other room.
   */
  const putContent = (source: LevelData, text = 'La salle a changé. « Annuler » fait revenir celle d’avant.') => {
    setDialog(null);
    if (!workingWorld) {
      commitLevel(source);
    } else {
      const sized = source.cols === level.cols && source.rows === level.rows ? workingWorld : resizeWorldRoom(workingWorld, level.id, source.cols, source.rows);
      const base = sized.rooms.find((r) => r.level.id === level.id)?.level ?? level;
      const next = { ...cloneLevel(source), id: level.id, name: level.name, isBuiltIn: level.isBuiltIn, updatedAt: Date.now() };
      const edge = (r: number, c: number) => r === 0 || c === 0 || r === base.rows - 1 || c === base.cols - 1;
      for (const grid of ['tiles', 'wires', 'rotations'] as const) next[grid] = next[grid]!.map((line, r) => line.map((v, c) => (edge(r, c) ? base[grid]?.[r]?.[c] ?? 0 : v)));
      // A room in the middle of a world has neither start nor end.
      const had = new Set(level.entities.map((e) => e.kind));
      next.entities = next.entities.filter((e) => (e.kind !== 'spawn' && e.kind !== 'exit') || had.has(e.kind));
      pushWorldStep({ ...sized, rooms: sized.rooms.map((r) => (r.level.id === level.id ? { ...r, level: next } : r)) });
    }
    setArea(null);
    flashNotice(text);
    window.setTimeout(() => fitView(), 30);
  };

  /* ---------------------------------------------------- what is chosen */

  const objectOnly = (a: CellArea) => isOneCell(a) && Boolean(entityAt(levelRef.current, a.c0, a.r0));
  const commitChosen = (done: Pasted) => {
    commitLevel(done.level);
    cacheVersionRef.current += 1;
    setArea(done.area);
  };
  const chooseAll = () => {
    setTool('select');
    setArea({ c0: 1, r0: 1, c1: level.cols - 2, r1: level.rows - 2 });
  };
  const copyChosen = (): boolean => {
    const a = areaRef.current;
    if (!a) return false;
    const clip = copyArea(levelRef.current, a, objectOnly(a));
    if (isEmptyClip(clip)) {
      flashNotice('Il n’y a rien ici à copier');
      return false;
    }
    setCopied(clip);
    flashNotice('Copié. Ctrl+V pour coller, ici ou dans une autre salle.');
    return true;
  };
  const eraseChosen = () => {
    const a = areaRef.current;
    if (!a || toolRef.current !== 'select') return;
    commitLevel(clearArea(levelRef.current, a, borders, objectOnly(a)));
    cacheVersionRef.current += 1;
    audioEngine.editorErase();
    if (isOneCell(a)) setArea(null);
  };
  const nudgeChosen = (dc: number, dr: number) => {
    const a = areaRef.current;
    if (!a) return;
    const done = moveArea(levelRef.current, a, dc, dr, borders, objectOnly(a));
    if (done.level !== levelRef.current) commitChosen(done);
  };
  const fillChosen = () => {
    const a = areaRef.current;
    if (!a) return;
    commitLevel(applyRectFill(levelRef.current, a.c0, a.r0, a.c1, a.r1, selectedItem, brushValue, borders, getBrushEntityOverrides(selectedItem)));
    cacheVersionRef.current += 1;
    audioEngine.editorPlace();
  };

  /** Keeps a copy under the mouse until a click puts it down. */
  const holdCopy = (clip: Clip) => {
    setToolState('select');
    setArea(null);
    floatingRef.current = { clip, result: null };
    setFloating(clip);
    const vp = viewportRef.current;
    const middle = vp ? { col: Math.floor((camRef.current.x + vp.clientWidth / zoomRef.current / 2) / TILE_SIZE), row: Math.floor((camRef.current.y + vp.clientHeight / zoomRef.current / 2) / TILE_SIZE) } : { col: 1, row: 1 };
    floatTo(inRoom(hoverRef.current) ? hoverRef.current : middle);
  };
  const floatTo = (cell: { col: number; row: number }) => {
    const held = floatingRef.current;
    if (!held) return;
    const at = placeClip(levelRef.current, held.clip, cell.col, cell.row);
    held.result = pasteClip(levelRef.current, held.clip, at.col, at.row, { borders });
    dragStateRef.current.workingLevel = held.result.level;
    cacheVersionRef.current += 1;
  };
  function dropFloating() {
    if (!floatingRef.current) return;
    floatingRef.current = null;
    dragStateRef.current.workingLevel = null;
    cacheVersionRef.current += 1;
    setFloating(null);
  }
  const putFloating = () => {
    const result = floatingRef.current?.result;
    dropFloating();
    if (!result) return;
    commitChosen(result);
    audioEngine.editorPlace();
    if (result.skipped > 0) flashNotice('Le départ, la sortie et le boss restent uniques : ils n’ont pas été copiés');
  };
  const pasteCopied = () => {
    const clip = getCopied();
    if (clip) holdCopy(clip);
    else flashNotice('Rien à coller : choisis quelque chose (S), puis Ctrl+C');
  };
  const duplicateChosen = () => {
    const a = areaRef.current;
    if (!a) return;
    const clip = copyArea(levelRef.current, a, objectOnly(a));
    if (isEmptyClip(clip)) return flashNotice('Il n’y a rien ici à doubler');
    holdCopy(clip);
  };
  const mirrorChosen = (key: 'h' | 'v') => {
    const held = floatingRef.current;
    if (held) {
      held.clip = mirrorClip(held.clip, key);
      return floatTo(hoverRef.current);
    }
    const a = areaRef.current;
    if (!a || toolRef.current !== 'select' || isOneCell(a)) return;
    commitChosen(mirrorArea(levelRef.current, a, key, borders));
    audioEngine.tubeRotate();
  };

  /** Escape lets go of one thing at a time: the copy in hand, the stroke, the choice, the settings, the tool. */
  const letGo = () => {
    if (floatingRef.current) return dropFloating();
    if (dragStateRef.current.active) return cancelDrag();
    if (areaRef.current) return setArea(null);
    if (settingsOpen) return setSettingsOpen(false);
    setTool('select');
  };

  const rotateAt = (col: number, row: number) => {
    const res = rotateCellAt(levelRef.current, col, row, borders);
    if (!res.rotated) return flashNotice('Rien à tourner ici');
    commitLevel(res.level);
    cacheVersionRef.current += 1;
    audioEngine.tubeRotate();
    if (res.label) flashNotice(res.label);
  };
  /** [R]: the chosen object if there is one, else the block in hand. */
  const turnInHand = () => {
    audioEngine.init();
    const cell = selectedCellRef.current;
    if (toolRef.current === 'select' && cell) return rotateAt(cell.col, cell.row);
    audioEngine.tubeRotate();
    if (isBelt(selectedItem)) return setSelectedId(selectedItem.tileType === TileType.CONVEY_L ? 'tile_convey_r' : 'tile_convey_l');
    setBrushRotation((r) => turned(selectedItem, r));
  };

  /** Takes in hand the block of a cell, with its settings. */
  const pickAt = (col: number, row: number): boolean => {
    const lvl = levelRef.current;
    const id = pickPaletteIdAt(lvl, col, row, PALETTE_ITEMS);
    const item = id ? itemById(id) : undefined;
    if (!item) return false;
    selectPaletteItem(item);
    setCategory(item.category);
    setTool('brush');
    const value = lvl.rotations?.[row]?.[col] ?? 0;
    const ent = item.layer === 'entity' ? entityAt(lvl, col, row) : undefined;
    if (ent) {
      setBrushRotation(fitOrientation(item, ent.rotation ?? 0));
      if (ent.moveDist !== undefined) setBrushMoveDist(ent.moveDist);
      if (ent.moveSpeed !== undefined) setBrushMoveSpeed(ent.moveSpeed);
      if (ent.arcDeg !== undefined) setBrushArcDeg(ent.arcDeg);
      if (ent.arcRadius !== undefined) setBrushArcRadius(ent.arcRadius);
      setBrushFace(ent.face ?? 0);
    } else {
      setBrushRotation(fitOrientation(item, value));
      const tile = lvl.tiles[row][col];
      if (item.layer === 'tile' && isPortalTile(tile)) {
        const s = readPortal(tile, value);
        setPortalBrush({ channel: s.channel, exitOnly: s.exitOnly, world: s.world });
      } else if (isBelt(item)) setConveyorBrushSpeed(conveyorSpeedCode(value));
      else if (item.tileType === TileType.WIND) setWindBrushReach(tileReach(tile, value));
      else if (item.tileType === TileType.CRYO_PISTON) setPistonBrushReach(tileReach(tile, value));
    }
    flashNotice(`${item.label}, en main`);
    return true;
  };

  /* ---------------------------------------------------- the mouse */

  const startDrag = (drag: Drag, cell: { col: number; row: number }, workingLevel: LevelData | null = null) => {
    dragStateRef.current = { active: true, drag, last: cell, workingLevel };
    setDragging(true);
  };
  const cancelDrag = () => {
    dragStateRef.current = { active: false, drag: null, last: { col: -1, row: -1 }, workingLevel: null };
    rectDragRef.current = null;
    handsRef.current = { side: null, pull: 0 };
    cacheVersionRef.current += 1;
    setDragging(false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    audioEngine.init();
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (dragStateRef.current.active) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const cell = screenToTile(e.clientX, e.clientY);
    updateHoverCell(cell);
    const pan = (): Drag => ({ mode: 'pan', x: e.clientX, y: e.clientY, camX: camRef.current.x, camY: camRef.current.y });

    if (e.button === 1 || (e.button === 0 && spaceHeldRef.current)) {
      e.preventDefault();
      setCursor('grabbing');
      return startDrag(pan(), cell, floatingRef.current?.result?.level ?? null);
    }
    if (floatingRef.current) {
      if (e.button === 2) dropFloating();
      else if (e.button === 0) {
        floatTo(cell);
        putFloating();
      }
      return;
    }
    if (e.button === 0) {
      const side = handleUnder(e.clientX, e.clientY);
      if (side) return startDrag({ mode: 'resize', side, x: e.clientX, y: e.clientY }, cell);
    }
    if (!inRoom(cell)) {
      if (e.button !== 0) return;
      if (tool === 'select') setArea(null);
      setCursor('grabbing');
      return startDrag(pan(), cell);
    }
    if (e.button === 2 || tool === 'erase') {
      if (tool === 'rect') {
        rectDragRef.current = { c0: cell.col, r0: cell.row, c1: cell.col, r1: cell.row };
        return startDrag({ mode: 'rect', erases: true }, cell);
      }
      cacheVersionRef.current += 1;
      audioEngine.editorErase();
      return startDrag({ mode: 'erase', from: cell }, cell, eraseCellAt(levelRef.current, cell.col, cell.row, borders));
    }
    if (tool === 'select') {
      const chosen = areaRef.current;
      const inside = chosen !== null && inArea(chosen, cell.col, cell.row);
      if (!e.shiftKey && (inside || entityAt(levelRef.current, cell.col, cell.row))) {
        const from = inside ? chosen : oneCell(cell.col, cell.row);
        setArea(from);
        return startDrag({ mode: 'move', from: cell, base: levelRef.current, area: from, objectOnly: objectOnly(from), copy: e.altKey ? copyArea(levelRef.current, from, objectOnly(from)) : null, result: null }, cell);
      }
      setArea(oneCell(cell.col, cell.row));
      return startDrag({ mode: 'area', from: cell }, cell);
    }
    if (tool === 'rotate') return rotateAt(cell.col, cell.row);
    if (tool === 'eyedropper' || e.altKey) {
      if (!pickAt(cell.col, cell.row)) flashNotice('Cette case est vide');
      return;
    }
    if (tool === 'fill') {
      commitLevel(applyFloodFill(levelRef.current, cell.col, cell.row, selectedItem, brushValue, borders));
      cacheVersionRef.current += 1;
      audioEngine.editorPlace();
      return;
    }
    if (tool === 'rect') {
      rectDragRef.current = { c0: cell.col, r0: cell.row, c1: cell.col, r1: cell.row };
      return startDrag({ mode: 'rect', erases: false }, cell);
    }
    cacheVersionRef.current += 1;
    audioEngine.editorPlace();
    startDrag({ mode: 'paint', from: cell }, cell, applyBrushAt(levelRef.current, cell.col, cell.row, selectedItem, brushValue, borders, getBrushEntityOverrides(selectedItem)));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    let cell = screenToTile(e.clientX, e.clientY);
    padCursorActiveRef.current = false;
    padCursorRef.current.syncCell(cell.col, cell.row);
    const { active, drag, last } = dragStateRef.current;

    if (!active || !drag) {
      const moved = cell.col !== hoverRef.current.col || cell.row !== hoverRef.current.row;
      updateHoverCell(cell);
      if (floatingRef.current) {
        if (moved) floatTo(cell);
        return setCursor('copy');
      }
      const side = handleUnder(e.clientX, e.clientY);
      handsRef.current = { side, pull: 0 };
      const next = side ? undefined : neighbourUnder(cell);
      setOverRoom(next?.roomId ?? null);
      if (side) return setCursor(side === 'left' || side === 'right' ? 'ew-resize' : 'ns-resize');
      if (spaceHeldRef.current) return setCursor('grab');
      const chosen = areaRef.current;
      const holds = tool === 'select' && inRoom(cell) && ((chosen && inArea(chosen, cell.col, cell.row)) || entityAt(levelRef.current, cell.col, cell.row));
      return setCursor(!inRoom(cell) ? 'grab' : tool === 'select' ? (holds ? 'move' : 'default') : 'crosshair');
    }

    if (drag.mode === 'pan') {
      setView(zoomRef.current, drag.camX - (e.clientX - drag.x) / zoomRef.current, drag.camY - (e.clientY - drag.y) / zoomRef.current);
      return;
    }
    if (drag.mode === 'resize') {
      const flat = drag.side === 'left' || drag.side === 'right';
      const px = (flat ? e.clientX - drag.x : e.clientY - drag.y) / (zoomRef.current * TILE_SIZE);
      const pull = Math.round(drag.side === 'left' || drag.side === 'top' ? -px : px);
      const [size, min, max] = flat ? [level.cols, MIN_COLS, MAX_COLS] : [level.rows, MIN_ROWS, MAX_ROWS];
      handsRef.current = { side: drag.side, pull: Math.max(min - size, Math.min(max - size, pull)) };
      return;
    }
    // Held Shift keeps a stroke on one line.
    if ((drag.mode === 'paint' || drag.mode === 'erase') && e.shiftKey) {
      cell = Math.abs(cell.col - drag.from.col) >= Math.abs(cell.row - drag.from.row) ? { col: cell.col, row: drag.from.row } : { col: drag.from.col, row: cell.row };
    }
    updateHoverCell(cell);
    if (cell.col === last.col && cell.row === last.row) return;
    dragStateRef.current.last = cell;

    if (drag.mode === 'rect') {
      if (rectDragRef.current) rectDragRef.current = { ...rectDragRef.current, c1: cell.col, r1: cell.row };
    } else if (drag.mode === 'area') {
      setArea(clipArea(levelRef.current, areaBetween(drag.from, cell), true));
    } else if (drag.mode === 'move') {
      const [dc, dr] = [cell.col - drag.from.col, cell.row - drag.from.row];
      const { area: at, base } = drag;
      drag.result = drag.copy
        ? pasteClip(base, drag.copy, Math.max(1, Math.min(base.cols - 1 - drag.copy.cols, at.c0 + dc)), Math.max(1, Math.min(base.rows - 1 - drag.copy.rows, at.r0 + dr)), { borders })
        : moveArea(base, at, dc, dr, borders, drag.objectOnly);
      dragStateRef.current.workingLevel = drag.result.level;
      setArea(drag.result.area);
      cacheVersionRef.current += 1;
    } else {
      const working = dragStateRef.current.workingLevel;
      if (!working) return;
      for (const c of cellsBetween(last, cell)) {
        if (drag.mode === 'paint') applyBrushInPlace(working, c.col, c.row, selectedItem, brushValue, borders, getBrushEntityOverrides(selectedItem));
        else eraseCellInPlace(working, c.col, c.row, borders);
      }
      cacheVersionRef.current += 1;
    }
  };

  const handlePointerUp = () => {
    const { active, drag, last, workingLevel } = dragStateRef.current;
    if (!active || !drag) return;
    const rect = rectDragRef.current;
    const { pull } = handsRef.current;
    if (drag.mode === 'pan') {
      dragStateRef.current = { ...dragStateRef.current, active: false, drag: null };
      setDragging(false);
      return setCursor(spaceHeldRef.current ? 'grab' : '');
    }
    cancelDrag();

    if (drag.mode === 'resize') {
      if (pull === 0) return;
      const flat = drag.side === 'left' || drag.side === 'right';
      return applyResize(level.cols + (flat ? pull : 0), level.rows + (flat ? 0 : pull), flat ? { x: drag.side as 'left' } : { y: drag.side as 'top' });
    }
    if (drag.mode === 'rect' && rect) {
      if (drag.erases) {
        const a = clipArea(levelRef.current, areaBetween({ col: rect.c0, row: rect.r0 }, { col: rect.c1, row: rect.r1 }), borders);
        if (a) commitLevel(clearArea(levelRef.current, a, borders));
        return audioEngine.editorErase();
      }
      commitLevel(applyRectFill(levelRef.current, rect.c0, rect.r0, rect.c1, rect.r1, selectedItem, brushValue, borders, getBrushEntityOverrides(selectedItem)));
      return audioEngine.editorPlace();
    }
    if (drag.mode === 'area') {
      const a = areaRef.current;
      if (!a) return;
      if (isOneCell(a)) return setArea(isEmptyCell(levelRef.current, a.c0, a.r0) ? null : a);
      return setArea(clipArea(levelRef.current, a, borders));
    }
    if (drag.mode === 'move') {
      // Nothing moved: a click inside a larger choice takes that one cell.
      if (!drag.result || drag.result.level === drag.base) return setArea(isEmptyCell(drag.base, drag.from.col, drag.from.row) ? null : oneCell(drag.from.col, drag.from.row));
      commitChosen(drag.result);
      return audioEngine.editorPlace();
    }
    if ((drag.mode === 'paint' || drag.mode === 'erase') && workingLevel) {
      commitLevel(workingLevel);
      // What moves, or plays a scene, is set right after it is placed.
      const placed = drag.mode === 'paint' && selectedItem.entityKind ? entityAt(workingLevel, last.col, last.row) : undefined;
      if (placed && placed.kind === selectedItem.entityKind && (MOVES[placed.kind] || placed.kind === 'story_trigger')) setArea(oneCell(last.col, last.row));
      else setArea(null);
    }
  };

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const onWheelNative = (e: WheelEvent) => {
      e.preventDefault();
      const rect = cv.getBoundingClientRect();
      // Lines (Firefox) or pixels; one notch is about 12 %.
      const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return setView(zoomRef.current, camRef.current.x + e.deltaX / zoomRef.current, camRef.current.y);
      zoomAtRef.current(Math.exp(-Math.max(-150, Math.min(150, dy)) * (e.ctrlKey ? 0.006 : 0.00115)), e.clientX - rect.left, e.clientY - rect.top);
    };
    cv.addEventListener('wheel', onWheelNative, { passive: false });
    return () => cv.removeEventListener('wheel', onWheelNative);
  }, []);

  /** A room outside a world is saved by hand: the state that was. */
  const [savedAlone, setSavedAlone] = useState<LevelData | null>(null);
  const handleSave = () => {
    if (workingWorld && onSaveWorld) {
      const savedW = onSaveWorld(workingWorld);
      setWorkingWorld(savedW);
      savedPrintRef.current = worldPrint(savedW);
      flashNotice('Enregistré');
      return;
    }
    const saved = onSaveLevel(level);
    const present = cloneLevel(saved);
    setHistory((h) => ({ ...h, present }));
    setSavedAlone(present);
    flashNotice(`« ${saved.name} » enregistrée dans tes salles`);
  };
  const handleSaveRef = useRef(handleSave);
  handleSaveRef.current = handleSave;

  /**
   * Campaign mode: puts the open room back as the game made it (your saved edits of it are dropped). From the room
   * itself it is one more step to undo; from the map, which has another history, it asks first.
   */
  const handleRestoreRoom = (canUndo: boolean) => {
    if (!onRestoreRoom || !workingWorld) return;
    if (!canUndo && !window.confirm('Remettre cette salle comme dans le jeu ? Tes modifications de cette salle seront perdues.')) return;
    const restored = onRestoreRoom(level.id);
    const original = restored?.rooms.find((r) => r.level.id === level.id);
    if (!restored || !original) {
      flashNotice("Cette salle n'existe pas dans le jeu d'origine");
      return;
    }
    // Only this room goes back; unsaved work in other rooms stays.
    const nextWorld = {
      ...workingWorld,
      rooms: workingWorld.rooms.map((r) => (r.level.id === level.id ? { ...original, level: cloneLevel(original.level) } : r)),
    };
    if (canUndo) pushWorldStep(nextWorld);
    else handleApplyWorldChange(nextWorld);
    const savedRooms = new Map(restored.rooms.map((r) => [r.level.id, r]));
    savedPrintRef.current = worldPrint({ ...workingWorld, rooms: workingWorld.rooms.map((r) => savedRooms.get(r.level.id) ?? r) });
    flashNotice(canUndo ? 'La salle est comme dans le jeu. « Annuler » fait revenir la tienne.' : 'La salle est comme dans le jeu');
  };

  /** Leaving the campaign editor with unsaved changes asks first. */
  const handleExitClick = () => {
    if (onAutosaveWorld && workingWorld) {
      // Autosaved world: store the last changes and go.
      saveWorldNow(false);
      onExitEditor();
      return;
    }
    const unsaved = campaignMode && workingWorld && savedPrintRef.current !== null && worldPrint(workingWorld) !== savedPrintRef.current;
    if (unsaved && !window.confirm('Quitter sans enregistrer ? Tes modifications non enregistrées seront perdues.')) return;
    onExitEditor();
  };

  const handlePlayTestClick = () => {
    if (hasErrors) {
      const firstErr = validationIssues.find((i) => i.severity === 'error');
      flashNotice(firstErr?.message ?? 'La salle n’est pas encore jouable');
      return;
    }
    onPlayTest(level);
  };

  /** Tries the room from a cell, to see one passage again without doing the whole room. */
  const playFrom = (cell: { col: number; row: number }) => {
    const { cols, rows, tiles } = levelRef.current;
    if (cell.col < 1 || cell.row < 1 || cell.col > cols - 2 || cell.row > rows - 2 || tiles[cell.row][cell.col] === TileType.SOLID) {
      flashNotice('Mets la souris sur une case libre de la salle, puis Maj+P');
      return;
    }
    const wrong = validationIssues.find((i) => i.severity === 'error' && !/départ/i.test(i.message) && !/sortie/i.test(i.message));
    if (wrong) return flashNotice(wrong.message);
    onPlayTest(levelRef.current, undefined, cell);
  };

  // Fresh callback bag so the gamepad polling loop always reads up-to-date editor state without re-mounting.
  const padActionsRef = useRef<{
    selectedItem: PaletteItem;
    brushValue: number;
    allowBorder: boolean;
    fitView: () => void;
    commitLevel: (next: LevelData) => void;
    flashNotice: (msg: string) => void;
    getBrushOverrides: (item: PaletteItem) => Partial<PlacedEntity> | undefined;
    playtest: () => void;
    applyEyedropper: (col: number, row: number) => void;
    applyRotateAt: (col: number, row: number) => void;
    cycleItem: (step: number) => void;
    cycleTool: () => void;
    rotateBrush: () => void;
    undo: () => void;
    redo: () => void;
    cycleZoom: () => void;
    closeInspector: () => void;
    openInspector: (col: number, row: number) => void;
    stepRoom: (dir: -1 | 1) => void;
  }>({
    selectedItem,
    brushValue,
    allowBorder: Boolean(workingWorld),
    fitView,
    commitLevel,
    flashNotice,
    getBrushOverrides: getBrushEntityOverrides,
    playtest: handlePlayTestClick,
    applyEyedropper: () => {},
    applyRotateAt: () => {},
    cycleItem: () => {},
    cycleTool: () => {},
    rotateBrush: () => {},
    undo: () => {},
    redo: () => {},
    cycleZoom: () => {},
    closeInspector: () => {},
    openInspector: () => {},
    stepRoom: () => {},
  });

  padActionsRef.current = {
    selectedItem,
    brushValue,
    allowBorder: Boolean(workingWorld),
    fitView,
    commitLevel,
    flashNotice,
    getBrushOverrides: getBrushEntityOverrides,
    playtest: handlePlayTestClick,
    applyEyedropper: (col, row) => {
      if (pickAt(col, row)) audioEngine.uiClick(true);
      else flashNotice('Rien à prélever sur cette case');
    },
    applyRotateAt: (col, row) => rotateAt(col, row),
    cycleItem: (step) => {
      const curIdx = PALETTE_ITEMS.findIndex((p) => p.id === selectedItemRef.current?.id);
      const nextItem = PALETTE_ITEMS[cyclePaletteIndex(curIdx, PALETTE_ITEMS.length, step)];
      if (!nextItem) return;
      selectPaletteItem(nextItem);
      setCategory(nextItem.category);
      audioEngine.uiHover();
      flashNotice(nextItem.label);
    },
    cycleTool: () => {
      const nextTool = cycleEditorTool(toolRef.current, 1);
      setTool(nextTool);
      audioEngine.uiClick(false);
      flashNotice(`Outil : ${toolLabel(nextTool)}`);
    },
    rotateBrush: () => turnInHand(),
    undo: () => {
      undo();
      audioEngine.editorErase();
      flashNotice('Annulé');
    },
    redo: () => {
      redo();
      audioEngine.editorPlace();
      flashNotice('Rétabli');
    },
    cycleZoom: () => {
      const nextZ = nextEditorZoom(zoomRef.current, fitZoom());
      zoomAt(nextZ / zoomRef.current);
      audioEngine.uiClick(false);
      flashNotice(`Zoom : ${Math.round(nextZ * 100)}%`);
    },
    closeInspector: () => setSelectedCell(null),
    openInspector: (col, row) => setSelectedCell({ col, row }),
    stepRoom: (dir) => {
      const w = workingWorldRef.current;
      if (!w) return;
      const nav = roomNavigation(w, levelRef.current.id);
      const target = dir < 0 ? nav.prev : nav.next;
      if (!target) {
        flashNotice(dir < 0 ? 'Première salle du monde' : 'Dernière salle du monde');
        return;
      }
      loadRoomIntoEditor(w, target.roomId, true);
      audioEngine.init();
      audioEngine.uiClick(false);
      flashNotice(`Salle : ${shortRoomName(target.name)}`);
    },
  };

  // Dedicated gamepad polling loop for the Level Editor (runs smoothly at 60Hz when a pad is connected).
  useEffect(() => {
    let raf = 0;
    let timer = 0;
    let disposed = false;
    let lastNow = performance.now();
    let prevConnected = false;
    let prevFamily: PadFamily = 'xbox';
    // Ignore any button still held from the screen that opened the editor (prevents accidental Back/Exit click!)
    let primed = false;

    const finishPadStroke = () => {
      if (padDragRef.current !== 'none' && padWorkingLevelRef.current) {
        const finished = padWorkingLevelRef.current;
        padWorkingLevelRef.current = null;
        padDragRef.current = 'none';
        padDragBtnRef.current = null;
        dragStateRef.current.workingLevel = null;
        padActionsRef.current.commitLevel(finished);
      } else {
        padDragRef.current = 'none';
        padDragBtnRef.current = null;
        padWorkingLevelRef.current = null;
      }
    };

    const schedule = (ms: number) => {
      if (disposed) return;
      if (ms > 0) {
        timer = window.setTimeout(() => {
          if (!disposed) raf = requestAnimationFrame(tick);
        }, ms);
      } else {
        raf = requestAnimationFrame(tick);
      }
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.max(0, Math.min(0.1, (now - lastNow) / 1000));
      lastNow = now;

      const pad = pollBrowserEditorGamepad(padButtonsRef.current);
      padButtonsRef.current = pad.nextButtons;

      if (pad.connected !== prevConnected) {
        prevConnected = pad.connected;
        setPadConnected(pad.connected);
        if (pad.connected) {
          padCursorActiveRef.current = true;
          const cur = levelRef.current;
          if (hoverRef.current.col < 0) {
            const startC = Math.max(1, Math.floor(cur.cols / 2));
            const startR = Math.max(1, Math.floor(cur.rows / 2));
            padCursorRef.current.syncCell(startC, startR);
            updateHoverCell({ col: startC, row: startR });
          }
        }
      }
      if (pad.connected && pad.family !== prevFamily) {
        prevFamily = pad.family;
        setPadFamily(pad.family);
      }

      if (!pad.connected) {
        primed = false;
        finishPadStroke();
        padMenuRef.current?.reset();
        schedule(220);
        return;
      }

      // First connected frame after entering the editor: absorb currently held buttons so no edge fires!
      if (!primed) {
        primed = true;
        schedule(0);
        return;
      }

      const acts = padActionsRef.current;
      const inHub = !padModalOpenRef.current && studioViewRef.current === 'room' && padModeRef.current === 'hub';
      const inMenu =
        padModalOpenRef.current ||
        studioViewRef.current === 'atlas' ||
        padModeRef.current === 'menu' ||
        inHub;

      // View / Share opens/closes the unified Quick Hub (directly on Salles & Mondes when a world is open!)
      if (pad.toggleModeEdge && !padModalOpenRef.current && studioViewRef.current === 'room') {
        finishPadStroke();
        const nextMode: EditorPadMode = padModeRef.current === 'canvas' ? 'hub' : 'canvas';
        if (nextMode === 'hub' && workingWorldRef.current) {
          hubTabRef.current = 'worlds';
          setHubTab('worlds');
        }
        padModeRef.current = nextMode;
        setPadMode(nextMode);
        audioEngine.init();
        audioEngine.uiClick(true);
        if (nextMode === 'canvas') {
          padMenuRef.current?.reset();
          padCursorActiveRef.current = true;
        }
        schedule(0);
        return;
      }

      if (inMenu) {
        finishPadStroke();
        const nav = (padMenuRef.current ??= new PadMenuNavigator());

        // Inside the Quick Hub: LB/RB switch tab, LT/RT switch block category (on Blocs) or step Prev/Next room (other tabs), B/View close back to canvas
        if (inHub) {
          if (pad.prevItemEdge || pad.nextItemEdge) {
            const nextTab = cycleHubTab(hubTabRef.current, pad.nextItemEdge ? 1 : -1);
            hubTabRef.current = nextTab;
            setHubTab(nextTab);
            nav.reset();
            schedule(0);
            return;
          }
          if (pad.undoEdge || pad.redoEdge) {
            if (hubTabRef.current === 'blocks') {
              const curCatIdx = CATEGORIES.findIndex((c) => c.id === categoryRef.current);
              const nextCat = CATEGORIES[cyclePaletteIndex(curCatIdx, CATEGORIES.length, pad.redoEdge ? 1 : -1)];
              if (nextCat) {
                categoryRef.current = nextCat.id;
                setCategory(nextCat.id);
                nav.reset();
              }
            } else if (workingWorldRef.current) {
              acts.stepRoom(pad.redoEdge ? 1 : -1);
              nav.reset();
            }
            schedule(0);
            return;
          }
          if (pad.eraseEdge) {
            padModeRef.current = 'canvas';
            setPadMode('canvas');
            padCursorActiveRef.current = true;
            nav.reset();
            audioEngine.uiClick(false);
            schedule(0);
            return;
          }
          if (pad.playtestEdge) {
            padModeRef.current = 'canvas';
            setPadMode('canvas');
            acts.playtest();
            schedule(0);
            return;
          }
        } else if (pad.eraseEdge && !padModalOpenRef.current && studioViewRef.current === 'room') {
          padModeRef.current = 'canvas';
          setPadMode('canvas');
          padCursorActiveRef.current = true;
          nav.reset();
          audioEngine.uiClick(false);
          acts.flashNotice('Manette : Mode Curseur');
          schedule(0);
          return;
        }
        // In Atlas view (no modal open): LB/RB or LT/RT directly jumps Previous / Next room!
        if (
          studioViewRef.current === 'atlas' &&
          !padModalOpenRef.current &&
          !document.querySelector('[data-atlas-layer]') &&
          (pad.prevItemEdge || pad.nextItemEdge || pad.undoEdge || pad.redoEdge)
        ) {
          const dir = pad.nextItemEdge || pad.redoEdge ? 'next' : 'prev';
          const btn = document.querySelector<HTMLButtonElement>(`[data-atlas-room-nav="${dir}"]`);
          if (btn && !btn.disabled) {
            btn.click();
            audioEngine.init();
            audioEngine.uiClick(false);
          }
          schedule(0);
          return;
        }
        if (pad.playtestEdge && !padModalOpenRef.current && studioViewRef.current === 'room') {
          acts.playtest();
          schedule(0);
          return;
        }
        // In Atlas view with no dialog open, do NOT let B accidentally exit back to Title screen!
        // (B still closes a menu or a window of the Atlas: those listen to Escape.)
        const atlasLayer = document.querySelector('[data-atlas-layer]') !== null;
        const safeBack = studioViewRef.current === 'atlas' && !padModalOpenRef.current ? pad.eraseEdge && atlasLayer : pad.eraseEdge;
        nav.update(
          {
            up: pad.dpadUp || pad.ly < -0.45,
            down: pad.dpadDown || pad.ly > 0.45,
            left: pad.dpadLeft || pad.lx < -0.45,
            right: pad.dpadRight || pad.lx > 0.45,
            confirm: pad.paintEdge,
            back: safeBack,
          },
          now
        );
        schedule(0);
        return;
      }

      // Canvas cursor mode
      padMenuRef.current?.reset();
      if (pad.active) padCursorActiveRef.current = true;

      const curLevel = levelRef.current;
      const step = padCursorRef.current.step(pad, dt, now, curLevel.cols, curLevel.rows, zoomRef.current);

      if (step.panDx !== 0 || step.panDy !== 0) {
        camRef.current.x += step.panDx;
        camRef.current.y += step.panDy;
      }

      if (step.moved) {
        updateHoverCell({ col: step.col, row: step.row });
        const vp = viewportRef.current;
        if (vp) {
          const p = computeAutoPan(
            step.col,
            step.row,
            TILE_SIZE,
            camRef.current.x,
            camRef.current.y,
            vp.clientWidth,
            vp.clientHeight,
            zoomRef.current
          );
          camRef.current.x = p.camX;
          camRef.current.y = p.camY;
        }
        if (rectDragRef.current) {
          rectDragRef.current = { ...rectDragRef.current, c1: step.col, r1: step.row };
        }
      }

      // Quick actions
      if (pad.playtestEdge) {
        finishPadStroke();
        acts.playtest();
        schedule(0);
        return;
      }
      if (pad.rotateEdge) acts.rotateBrush();
      // Y / △ opens the fast 2D Quick Palette Hub directly on the Blocs tab!
      if (pad.toolCycleEdge) {
        finishPadStroke();
        hubTabRef.current = 'blocks';
        setHubTab('blocks');
        padModeRef.current = 'hub';
        setPadMode('hub');
        audioEngine.init();
        audioEngine.uiClick(true);
        schedule(0);
        return;
      }
      // LB / RB quickly cycles the active drawing tool without leaving the canvas!
      if (pad.prevItemEdge || pad.nextItemEdge) {
        finishPadStroke();
        const nextTool = cycleEditorTool(toolRef.current, pad.nextItemEdge ? 1 : -1);
        setTool(nextTool);
        audioEngine.uiClick(false);
        acts.flashNotice(`Outil : ${toolLabel(nextTool)}`);
      }
      if (pad.undoEdge) {
        finishPadStroke();
        acts.undo();
      }
      if (pad.redoEdge) {
        finishPadStroke();
        acts.redo();
      }
      if (pad.zoomCycleEdge) acts.cycleZoom();
      if (pad.eyedropEdge) acts.applyEyedropper(step.col, step.row);

      // Erase button (B / ○): cancels rect/inspector first, else hold-to-erase single undoable stroke
      if (pad.eraseEdge) {
        if (rectDragRef.current) {
          rectDragRef.current = null;
          acts.flashNotice('Rectangle annulé');
        } else if (selectedCellRef.current) {
          acts.closeInspector();
        } else {
          audioEngine.init();
          const next = eraseCellAt(curLevel, step.col, step.row, acts.allowBorder);
          padWorkingLevelRef.current = next;
          dragStateRef.current.workingLevel = next;
          padDragRef.current = 'erase';
          padDragBtnRef.current = 'erase';
          cacheVersionRef.current += 1;
          audioEngine.editorErase();
        }
      } else if (pad.eraseHeld && padDragBtnRef.current === 'erase' && step.moved && padWorkingLevelRef.current) {
        eraseCellInPlace(padWorkingLevelRef.current, step.col, step.row, acts.allowBorder);
        cacheVersionRef.current += 1;
      } else if (!pad.eraseHeld && padDragBtnRef.current === 'erase') {
        finishPadStroke();
      }

      // Paint / Apply tool button (A / ✕)
      const activeTool = toolRef.current;
      if (pad.paintEdge) {
        audioEngine.init();
        if (activeTool === 'erase') {
          const next = eraseCellAt(curLevel, step.col, step.row, acts.allowBorder);
          padWorkingLevelRef.current = next;
          dragStateRef.current.workingLevel = next;
          padDragRef.current = 'erase';
          padDragBtnRef.current = 'paint';
          cacheVersionRef.current += 1;
          audioEngine.editorErase();
        } else if (activeTool === 'select') {
          acts.openInspector(step.col, step.row);
        } else if (activeTool === 'rotate') {
          acts.applyRotateAt(step.col, step.row);
        } else if (activeTool === 'eyedropper') {
          acts.applyEyedropper(step.col, step.row);
        } else if (activeTool === 'fill') {
          const filled = applyFloodFill(curLevel, step.col, step.row, acts.selectedItem, acts.brushValue, acts.allowBorder);
          acts.commitLevel(filled);
          audioEngine.editorPlace();
        } else if (activeTool === 'rect') {
          if (!rectDragRef.current) {
            rectDragRef.current = { c0: step.col, r0: step.row, c1: step.col, r1: step.row };
            acts.flashNotice('Rectangle : déplace puis rappuie pour remplir');
          } else {
            const { c0, r0 } = rectDragRef.current;
            rectDragRef.current = null;
            const next = applyRectFill(
              curLevel,
              c0,
              r0,
              step.col,
              step.row,
              acts.selectedItem,
              acts.brushValue,
              acts.allowBorder,
              acts.getBrushOverrides(acts.selectedItem)
            );
            acts.commitLevel(next);
            audioEngine.editorPlace();
          }
        } else {
          const next = applyBrushAt(
            curLevel,
            step.col,
            step.row,
            acts.selectedItem,
            acts.brushValue,
            acts.allowBorder,
            acts.getBrushOverrides(acts.selectedItem)
          );
          padWorkingLevelRef.current = next;
          dragStateRef.current.workingLevel = next;
          padDragRef.current = 'paint';
          padDragBtnRef.current = 'paint';
          cacheVersionRef.current += 1;
          audioEngine.editorPlace();
        }
      } else if (pad.paintHeld && padDragBtnRef.current === 'paint' && step.moved && padWorkingLevelRef.current) {
        if (padDragRef.current === 'paint') {
          applyBrushInPlace(
            padWorkingLevelRef.current,
            step.col,
            step.row,
            acts.selectedItem,
            acts.brushValue,
            acts.allowBorder,
            acts.getBrushOverrides(acts.selectedItem)
          );
          cacheVersionRef.current += 1;
        } else if (padDragRef.current === 'erase') {
          eraseCellInPlace(padWorkingLevelRef.current, step.col, step.row, acts.allowBorder);
          cacheVersionRef.current += 1;
        }
      } else if (!pad.paintHeld && padDragBtnRef.current === 'paint') {
        finishPadStroke();
      }

      schedule(0);
    };

    schedule(0);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      finishPadStroke();
    };
  }, []);

  const openMpLobby = (scope: 'room' | 'world', roomId?: string) => {
    setMpDraftConfig((prev) => ({
      ...prev,
      mode: mpTestMode,
      solidPlayers: mpTestSolid,
      chainedPlayers: mpTestChained,
    }));
    setMpLobbyScope(scope);
    setMpLobbyRoomId(roomId ?? level.id);
    setMpLobbyOpen(true);
  };

  const handleConfirmMpLobby = (cfg: MultiplayerLaunchConfig) => {
    setMpDraftConfig(cfg);
    setMpTestMode(cfg.mode);
    setMpTestSolid(cfg.solidPlayers);
    setMpTestChained(Boolean(cfg.chainedPlayers));
    setMpLobbyOpen(false);
    const payload = {
      mode: cfg.mode,
      slots: cfg.slots,
      solidPlayers: cfg.solidPlayers,
      chainedPlayers: Boolean(cfg.chainedPlayers),
    };
    if (mpLobbyScope === 'world' && workingWorld && onPlayWorldFromRoom) {
      saveWorldNow(true);
      onPlayWorldFromRoom(workingWorld, mpLobbyRoomId || workingWorld.startRoomId, payload);
      return;
    }
    const blockingErrors = validationIssues.filter(
      (i) => i.severity === 'error' && !(workingWorld && /départ/i.test(i.message))
    );
    if (blockingErrors.length > 0) {
      flashNotice(blockingErrors[0].message);
      return;
    }
    onPlayTest(level, payload);
  };

  const openShareFor = (target: 'level' | 'world') => {
    setShareDefaultTarget(target);
    setMpLobbyOpen(false);
    setShareModalOpen(true);
  };

  const nav = useMemo(() => (workingWorld ? roomNavigation(workingWorld, level.id) : { prev: null, next: null, others: [] }), [workingWorld, level.id]);
  const around = useMemo(() => [nav.prev, nav.next, ...nav.others].filter((r): r is NonNullable<typeof r> => Boolean(r?.dir)), [nav]);
  const goTo = (roomId: string) => workingWorldRef.current && loadRoomIntoEditor(workingWorldRef.current, roomId, true);

  const brushValues: ThingValues = {
    rotation: brushRotation,
    moveDist: brushMoveDist,
    moveSpeed: brushMoveSpeed,
    arcDeg: brushArcDeg,
    arcRadius: brushArcRadius,
    face: brushFace,
    reach: selectedItem.tileType === TileType.WIND ? windBrushReach : pistonBrushReach,
    belt: conveyorBrushSpeed,
    portal: portalBrush,
  };
  const setBrushValues = (v: Partial<ThingValues>) => {
    if (v.rotation !== undefined) setBrushRotation(v.rotation);
    if (v.moveDist !== undefined) setBrushMoveDist(v.moveDist);
    if (v.moveSpeed !== undefined) setBrushMoveSpeed(v.moveSpeed);
    if (v.arcDeg !== undefined) setBrushArcDeg(v.arcDeg);
    if (v.arcRadius !== undefined) setBrushArcRadius(v.arcRadius);
    if (v.face !== undefined) setBrushFace(v.face);
    if (v.belt !== undefined) setConveyorBrushSpeed(v.belt);
    if (v.portal) setPortalBrush(v.portal);
    if (v.reach !== undefined) (selectedItem.tileType === TileType.WIND ? setWindBrushReach : setPistonBrushReach)(v.reach);
  };
  const portalNote = (() => {
    if (!isPortalBrush) return null;
    // How the portals of this colour link, where the next one will go.
    const scope = portalBrush.world ? (worldPortalNet?.nodes ?? []).filter((n) => n.settings.world) : levelPortalNetwork(level).nodes.filter((n) => !n.settings.world);
    const same = scope.filter((n) => n.settings.channel === portalBrush.channel);
    return `${PORTAL_CHANNELS[portalBrush.channel].name}, ${portalBrush.world ? 'dans le monde' : 'dans cette salle'} : ${same.length}. ${portalLoopSummary(same.length, same.filter((n) => !n.settings.exitOnly).length)}`;
  })();

  const look = styleOfRoom(level);
  const canTurn = Boolean(orientationsOf(selectedItem)) || isBelt(selectedItem);
  const inHand = tool === 'brush' || tool === 'rect' || tool === 'fill';
  const single = area && isOneCell(area) ? { col: area.c0, row: area.r0 } : null;
  const chosenItem = single ? thingsAt(level, single.col, single.row).items[0] : undefined;
  const showInspector = Boolean(single && !floating && !dragging && cellHasSettings(level, single.col, single.row));
  const overName = overRoom ? roomShortName(overRoom) : null;
  const strong = (text: string) => <span className={INK}>{text}</span>;
  const hint: React.ReactNode = floating ? (
    <>{strong('Clique')} pour poser la copie. {strong('H, V')} : miroir. {strong('Échap')} : laisser tomber.</>
  ) : overName ? (
    <>{strong('Double-clic')} : ouvrir « {overName} ». {strong('Glisser')} : bouger la vue.</>
  ) : tool === 'select' ? (
    area ? (
      <>{chosenItem ? <>{strong(chosenItem.label)}. </> : null}{strong('Glisser')} : déplacer. {strong('Alt + glisser')} : déplacer une copie. {strong('Suppr')} : effacer.</>
    ) : (
      <>{strong('Clic')} : choisir. {strong('Glisser')} : encadrer une zone, ou déplacer un objet.</>
    )
  ) : tool === 'brush' ? (
    <>{strong('Clic ou glisser')} : poser « {shortName(selectedItem)} ». {canTurn && <>{strong('R')} : tourner. </>}{strong('Clic droit')} : effacer. {strong('Alt + clic')} : prendre un bloc.</>
  ) : tool === 'rect' ? (
    <>{strong('Glisser')} : un rectangle de « {shortName(selectedItem)} ». {strong('Clic droit et glisser')} : effacer un rectangle.</>
  ) : tool === 'fill' ? (
    <>{strong('Clic')} : remplir tout l’espace avec « {shortName(selectedItem)} ».</>
  ) : tool === 'erase' ? (
    <>{strong('Clic ou glisser')} : effacer.</>
  ) : tool === 'rotate' ? (
    <>{strong('Clic')} : tourner ce qui est sur la case.</>
  ) : (
    <>{strong('Clic')} : prendre en main le bloc de la case.</>
  );

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#080c1c] text-[#edf6ff] select-none">
      {studioView === 'room' && (
        <EditorTopBar
          name={level.name}
          onRename={(name) => setHistory((h) => ({ ...h, present: { ...h.present, name } }))}
          inWorld={workingWorld !== null}
          nav={nav}
          onGoTo={goTo}
          onMap={() => setStudioView('atlas')}
          onExit={handleExitClick}
          autosave={onAutosaveWorld && workingWorld ? autosaveState : savedAlone === level ? 'saved' : undefined}
          canUndo={history.past.length > 0}
          canRedo={history.future.length > 0}
          onUndo={undo}
          onRedo={redo}
          views={[
            { label: 'Grille', about: 'Les cases, et le bord de la salle', on: showGrid, onToggle: () => setShowGrid((v) => !v) },
            { label: 'Câbles et liens', about: 'Le courant, et quel bouton commande quoi', on: showWiring, onToggle: () => setShowWiring((v) => !v) },
            { label: 'Départs des joueurs', about: 'Où chacun commence, à plusieurs', on: showMpPreview, onToggle: () => setShowMpPreview((v) => !v) },
            look === 'neon'
              ? { label: 'Lumières', about: 'La salle éclairée comme dans le jeu', on: showLighting, onToggle: () => setShowLighting((v) => !v) }
              : { label: 'Vue simple', about: 'Des blocs unis, sans le décor', on: plainView, onToggle: () => setPlainView((v) => !v) },
          ]}
          settingsOpen={settingsOpen}
          onSettings={() => {
            setSettingsOpen((v) => !v);
            setArea(null);
          }}
          onSave={handleSave}
          onShare={() => openShareFor('level')}
          onCode={() => setDialog('code')}
          onStartFrom={() => setDialog('from')}
          onRestore={campaignMode && onRestoreRoom ? () => handleRestoreRoom(true) : undefined}
          onKeys={() => setDialog('keys')}
          blocked={validationIssues.find((i) => i.severity === 'error')?.message}
          onPlay={handlePlayTestClick}
          onPlayWorld={
            workingWorld && onPlayWorldFromRoom
              ? () => {
                  saveWorldNow(true);
                  onPlayWorldFromRoom(workingWorld, level.id);
                }
              : undefined
          }
          onPlayWorldTogether={workingWorld && onPlayWorldFromRoom ? () => openMpLobby('world', level.id) : undefined}
          onPlayTogether={() => openMpLobby('room', level.id)}
        />
      )}

      {/* WORLD ATLAS STUDIO VIEW */}
      {workingWorld && studioView === 'atlas' && (
        <WorldAtlasPanel
          world={workingWorld}
          currentRoomId={level.id}
          customLevels={customLevels}
          onChangeWorld={handleApplyWorldChange}
          onBack={handleExitClick}
          onSelectRoom={(roomId, openRoom, from) => loadRoomIntoEditor(from ?? workingWorld, roomId, Boolean(openRoom))}
          onSaveWorld={handleSave}
          onPlayWorldFrom={(roomId) => {
            saveWorldNow(true);
            onPlayWorldFromRoom?.(workingWorld, roomId);
          }}
          onPlayWorldMulti={onPlayWorldFromRoom ? (roomId) => openMpLobby('world', roomId) : undefined}
          onShareWorld={() => openShareFor('world')}
          isGameWorld={campaignMode}
          drafts={drafts}
          autosaveState={onAutosaveWorld ? autosaveState : undefined}
          editedRoomIds={campaignMode ? editedIds : undefined}
          onOpenWorld={
            onOpenStudioWorld
              ? (choice) => {
                  saveWorldNow(false);
                  onOpenStudioWorld(choice);
                }
              : undefined
          }
          onDeleteDraft={onDeleteDraft}
          onRestoreRoom={campaignMode && onRestoreRoom ? () => handleRestoreRoom(false) : undefined}
        />
      )}

      <div className={studioView === 'room' ? 'flex-1 flex min-h-0' : 'hidden'}>
        <ToolRail tool={tool} onTool={setTool} />
        <BlockPanel
          level={level}
          category={category}
          onCategory={setCategory}
          selected={selectedItem}
          inHand={inHand}
          recentIds={recentItemIds}
          searchRef={searchRef}
          onPick={(item) => {
            selectPaletteItem(item);
            setCategory(item.category);
          }}
          settings={
            hasSettings(selectedItem) && (
              <>
                <ThingSettings
                  item={selectedItem}
                  values={brushValues}
                  onPick={(v) => {
                    audioEngine.init();
                    audioEngine.tubeRotate();
                    setBrushValues(v);
                  }}
                  onSlide={setBrushValues}
                  onBelt={(t) => setSelectedId(t === TileType.CONVEY_L ? 'tile_convey_l' : 'tile_convey_r')}
                />
                {portalNote && <p className={`mt-3 text-[12px] leading-[17px] ${DIM}`}>{portalNote}</p>}
              </>
            )
          }
        />

        <div className="flex-1 min-w-0 flex flex-col">
          <div ref={viewportRef} className="relative flex-1 min-h-0 overflow-hidden bg-[#070a18]">
            <canvas
              ref={canvasRef}
              data-testid="editor-canvas"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={cancelDrag}
              onPointerLeave={() => {
                updateHoverCell({ col: -1, row: -1 });
                setOverRoom(null);
              }}
              onDoubleClick={(e) => {
                const next = neighbourUnder(screenToTile(e.clientX, e.clientY));
                if (next) goTo(next.roomId);
              }}
              onAuxClick={(e) => e.preventDefault()}
              onContextMenu={(e) => e.preventDefault()}
              className="block w-full h-full touch-none"
            />

            {statusNotice && (
              <div role="status" className="absolute top-3 left-1/2 -translate-x-1/2 z-30 max-w-[80%] px-4 py-2 rounded-lg bg-[#141d3e] ring-1 ring-[#94aae6]/25 shadow-[0_10px_30px_rgba(0,0,0,0.5)] text-[13px] leading-[18px] text-[#eaf1ff] pointer-events-none">
                {statusNotice}
              </div>
            )}

            {tool === 'select' && area && !floating && (
              <SelectionBar
                barRef={barRef}
                onRotate={single && chosenItem && (hasSettings(chosenItem) && (chosenItem.rotatable ?? false)) ? turnInHand : undefined}
                onCopy={copyChosen}
                onDuplicate={duplicateChosen}
                onMirror={single ? undefined : mirrorChosen}
                onFill={single ? undefined : fillChosen}
                fillName={shortName(selectedItem)}
                onPlayHere={single && level.tiles[single.row]?.[single.col] === TileType.AIR ? () => playFrom(single) : undefined}
                onDelete={eraseChosen}
              />
            )}

            {showInspector && single && (
              <Inspector
                level={level}
                col={single.col}
                row={single.row}
                side={panelSide}
                world={workingWorld}
                worldPortals={worldPortalNet}
                shortName={roomShortName}
                onCommit={commitLevel}
                onSlide={previewLevel}
                onSlideEnd={commitSliderEdit}
                onOpenMap={() => setStudioView('atlas')}
                onNotice={flashNotice}
                onClose={() => setArea(null)}
              />
            )}

            {settingsOpen && !showInspector && (
              <RoomSettings
                level={level}
                onCommit={commitLevel}
                onHint={(text) => setHistory((h) => ({ ...h, present: { ...h.present, hint: text } }))}
                onApplyStyleToAll={workingWorld && !campaignMode ? styleEveryRoom : undefined}
                onResize={applyResize}
                around={around}
                onGoTo={goTo}
                onOpenPassages={
                  workingWorld
                    ? () => {
                        handleApplyWorldChange(autoAlignNeighborBorders(workingWorld, level.id));
                        flashNotice('Les passages vers les salles voisines sont ouverts');
                      }
                    : undefined
                }
                onShowCell={(col, row) => {
                  setTool('select');
                  showCell(col, row);
                  setSelectedCell({ col, row });
                }}
                sceneTitle={(id) => workingWorld?.cutscenes.find((c) => c.id === id)?.title ?? 'Sans scène pour l’instant'}
                showPlaces={showMpPreview}
                onShowPlaces={() => setShowMpPreview((v) => !v)}
                onPlayTogether={() => openMpLobby(workingWorld && onPlayWorldFromRoom ? 'world' : 'room', level.id)}
                onClose={() => setSettingsOpen(false)}
              />
            )}
          </div>

          <StatusBar
            hint={
              padConnected ? (
                <PadHints
                  family={padFamily}
                  inWorld={workingWorld !== null}
                  onHub={(tab) => {
                    setHubTab(tab);
                    setPadMode('hub');
                  }}
                />
              ) : (
                hint
              )
            }
            coordRef={hoverCoordElRef}
            size={`${level.cols} × ${level.rows}`}
            issues={validationIssues}
            zoom={zoom}
            onZoom={zoomAt}
            onFit={fitView}
          />
        </div>
      </div>

      {dialog === 'code' && <CodeDialog level={level} onImport={putContent} onClose={() => setDialog(null)} />}
      {dialog === 'keys' && <KeysDialog onClose={() => setDialog(null)} />}
      {dialog === 'from' && (
        <StartFromDialog
          mine={customLevels}
          onEmpty={() => putContent({ ...withStyle(createEmptyLevel(level.name, level.zone, level.cols, level.rows), look), hint: '' }, 'Salle vidée. « Annuler » la fait revenir.')}
          onPick={(source) => putContent(source.isBuiltIn ? { ...cloneLevel(source), id: `custom_${Date.now().toString(36)}`, isBuiltIn: false } : cloneLevel(source))}
          onClose={() => setDialog(null)}
        />
      )}

      {mpLobbyOpen && (
        <MultiplayerJoinModal
          chapters={[]}
          initialConfig={{ ...mpDraftConfig, mode: mpTestMode, solidPlayers: mpTestSolid, chainedPlayers: mpTestChained }}
          keyboardLayout={keyboardLayout}
          hideChapterPick
          look={styleOfRoom(level)}
          targetLabel={mpLobbyScope === 'world' && workingWorld ? workingWorld.name : level.name}
          scopeToggle={
            workingWorld && onPlayWorldFromRoom
              ? {
                  value: mpLobbyScope,
                  onChange: setMpLobbyScope,
                  roomName: level.name,
                  worldName: workingWorld.rooms.find((r) => r.level.id === (mpLobbyRoomId || workingWorld.startRoomId))?.level.name ?? workingWorld.name,
                }
              : undefined
          }
          onStart={handleConfirmMpLobby}
          onClose={() => setMpLobbyOpen(false)}
        />
      )}

      {shareModalOpen && (
        <ShareLevelModal
          levelToPublish={level}
          worldToPublish={workingWorld ?? undefined}
          defaultPublishTarget={workingWorld ? shareDefaultTarget : 'level'}
          initialTab="publish"
          onPlayLevel={(shared) => onPlayTest(shared)}
          onImportToEditor={(shared, code) => {
            putContent(shared);
            flashNotice(`Code importé : ${code}`);
          }}
          onPlayWorld={onPlaySharedWorld}
          onImportWorldToEditor={onImportSharedWorld}
          onClose={() => setShareModalOpen(false)}
        />
      )}
      {studioView === 'room' && padMode === 'hub' && dialog === null && !shareModalOpen && !mpLobbyOpen && (
        <EditorQuickHub
          tab={hubTab}
          onChangeTab={setHubTab}
          family={padFamily}
          category={category}
          onChangeCategory={setCategory}
          selectedId={selectedId}
          recentIds={recentItemIds}
          renderPaletteIcon={(item) => <BlockIcon item={item} level={level} />}
          onPickItem={(item) => {
            selectPaletteItem(item);
            setCategory(item.category);
            if (tool === 'erase' || tool === 'select' || tool === 'rotate' || tool === 'eyedropper') {
              setTool('brush');
            }
            setPadMode('canvas');
            padCursorActiveRef.current = true;
            audioEngine.uiClick(true);
            flashNotice(item.label);
          }}
          tool={tool}
          onPickTool={(nextT) => {
            setTool(nextT);
            audioEngine.uiClick(false);
          }}
          brushRotation={brushRotation}
          onSetRotation={(r) => {
            setBrushRotation(r);
            audioEngine.tubeRotate();
          }}
          canUndo={history.past.length > 0}
          canRedo={history.future.length > 0}
          onUndo={undo}
          onRedo={redo}
          onFitView={fitView}
          onPlayRoom={handlePlayTestClick}
          onPlayWorld={
            workingWorld && onPlayWorldFromRoom
              ? () => {
                  saveWorldNow(true);
                  onPlayWorldFromRoom(workingWorld, level.id);
                }
              : undefined
          }
          onOpenMulti={() => openMpLobby(workingWorld && onPlayWorldFromRoom ? 'world' : 'room', level.id)}
          onSave={handleSave}
          onOpenShare={() => openShareFor('level')}
          onOpenJson={() => setDialog('code')}
          onOpenAtlas={() => setStudioView('atlas')}
          onOpenFullSettings={() => {
            setSettingsOpen(true);
            setArea(null);
            setPadMode('menu');
          }}
          onExit={handleExitClick}
          level={level}
          showGrid={showGrid}
          showWiring={showWiring}
          showLighting={showLighting}
          plainView={styleOfRoom(level) === 'neon' ? undefined : plainView}
          showMpPreview={showMpPreview}
          onToggleGrid={() => setShowGrid((v) => !v)}
          onToggleWiring={() => setShowWiring((v) => !v)}
          onToggleLighting={() => setShowLighting((v) => !v)}
          onTogglePlainView={() => setPlainView((v) => !v)}
          onToggleMpPreview={() => setShowMpPreview((v) => !v)}
          stylePicker={<StylePicker level={level} onChange={commitLevel} onApplyToAll={workingWorld && !campaignMode ? styleEveryRoom : undefined} />}
          onSetZone={(z) => commitLevel({ ...level, zone: z })}
          onToggleAbility={(key) =>
            commitLevel({
              ...level,
              abilities: { ...level.abilities, [key]: !level.abilities[key] },
            })
          }
          world={workingWorld}
          campaignMode={campaignMode}
          drafts={drafts}
          onSelectRoom={
            workingWorld ? (roomId) => loadRoomIntoEditor(workingWorld, roomId, true) : undefined
          }
          onOpenWorld={
            onOpenStudioWorld
              ? (choice) => {
                  saveWorldNow(false);
                  onOpenStudioWorld(choice);
                }
              : undefined
          }
          onClose={() => {
            setPadMode('canvas');
            padCursorActiveRef.current = true;
          }}
        />
      )}
    </div>
  );
};

/** With a gamepad in hand, the line under the room says what its buttons do. */
const PadHints: React.FC<{ family: PadFamily; inWorld: boolean; onHub: (tab: EditorHubTab) => void }> = ({ family, inWorld, onHub }) => {
  const h = editorPadHintLabels(family);
  const button = 'h-7 px-2 inline-flex items-center gap-1.5 rounded-md bg-[#1c2850] text-[#eaf1ff] cursor-pointer hover:bg-[#26356a]';
  return (
    <span className="flex items-center gap-2">
      <button type="button" data-editor-open-palette="true" onClick={() => onHub('blocks')} className={button}>
        <Gamepad2 className="w-4 h-4" />
        {h.palette} Blocs
      </button>
      <button type="button" data-editor-open-hub="true" onClick={() => onHub('worlds')} className={button}>
        {h.hub} {inWorld ? 'Salles' : 'Menu'}
      </button>
      <span className="truncate">{`${h.paint} poser, ${h.erase} effacer, ${h.rotate} tourner, ${h.prevTool}/${h.nextTool} outil, ${h.undo}/${h.redo} annuler, ${h.play} jouer`}</span>
    </span>
  );
};
