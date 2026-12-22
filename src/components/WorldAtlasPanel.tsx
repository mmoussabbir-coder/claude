// The Atlas: the whole world on one map. This file holds what the screen does (worlds, rooms,
// scenes, undo); how each part looks is in ./atlas.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, PanelLeftOpen } from 'lucide-react';
import { cloneLevel, nextEntityId } from '../game/levelSchema';
import type { DraftSummary, StudioWorldChoice } from '../game/studioWorlds';
import { styleOfRoom, withStyle } from '../game/style';
import type { CutsceneSequence, EdgeDirection, LevelData, WorldData, WorldRoom } from '../game/types';
import {
  computeWorldConnections,
  computeWorldOptimalPath,
  createAdjacentConnectedRoom,
  createWorldRoomLevel,
  importLevelIntoWorld,
  roomNavigation,
  toggleSeamPassageBetweenRooms,
  validateWorld,
} from '../game/worldSchema';
import { ABILITY_NAMES, closeNewHoles, copyName, groupRooms, hasChapters, neighboursOf, newRoomName, repairPassages, shortRoomName, spotBeside, spotNear, type RoomShape } from './atlas/atlasModel';
import { AtlasMap, type AtlasMapHandle, type MapView } from './atlas/AtlasMap';
import { AtlasTopBar, type AutosaveState, type TopBarAction } from './atlas/AtlasTopBar';
import { FileDialog, ImportRoomDialog, KeysDialog } from './atlas/dialogs';
import { RoomList } from './atlas/RoomList';
import { GroundMenu, RoomMenu } from './atlas/RoomMenu';
import { RoomPanel, type RoomSection } from './atlas/RoomPanel';
import { RouteSteps } from './atlas/RouteLayer';
import { ScenesPanel } from './atlas/ScenesPanel';
import { DIM, IconButton, Popover } from './atlas/ui';
import { useWorldHistory } from './atlas/useWorldHistory';
import { IssueList, WorldPanel } from './atlas/WorldPanel';
import { CutsceneOverlay } from './CutsceneOverlay';

export type { AutosaveState } from './atlas/AtlasTopBar';

interface WorldAtlasPanelProps {
  world: WorldData;
  currentRoomId: string;
  customLevels: LevelData[];
  onBack: () => void;
  onChangeWorld: (next: WorldData) => void;
  /** `from`: the world to read the room in, when it was changed in the same breath. */
  onSelectRoom: (roomId: string, openRoomEditor?: boolean, from?: WorldData) => void;
  onSaveWorld: () => void;
  onPlayWorldFrom: (roomId: string) => void;
  onPlayWorldMulti?: (roomId: string) => void;
  onShareWorld?: () => void;
  /** The open world is the game's own (the campaign players get), not a draft. */
  isGameWorld?: boolean;
  /** Drafts in the library, listed in the world picker. */
  drafts?: DraftSummary[];
  /** Set when the world saves itself as you edit (then no Save button is needed). */
  autosaveState?: AutosaveState;
  /** Game world: rooms that carry your edits. */
  editedRoomIds?: string[];
  onOpenWorld?: (choice: StudioWorldChoice) => void;
  onDeleteDraft?: (id: string) => void;
  /** Game world: puts the selected room back as the game made it. */
  onRestoreRoom?: () => void;
}

/** Says whether the world is saved; everything is saved by itself, this only reassures. (Room editor.) */
export const AutosaveChip: React.FC<{ state: AutosaveState; isGameWorld: boolean }> = ({ state, isGameWorld }) => {
  const error = state === 'error';
  const label = error ? 'Non enregistré — stockage plein' : state === 'pending' ? 'Enregistrement…' : 'Enregistré';
  return (
    <span
      role="status"
      title={
        error
          ? 'Le navigateur refuse d’enregistrer (stockage plein). Exporte le monde en JSON pour ne rien perdre.'
          : isGameWorld
            ? 'Tes modifications du jeu sont enregistrées automatiquement dans ce navigateur, et restent après fermeture.'
            : 'Ce brouillon est enregistré automatiquement dans ta bibliothèque.'
      }
      className={`inline-flex items-center gap-1 h-7 px-2 rounded text-[10.5px] font-mono-tabular whitespace-nowrap shrink-0 border ${
        error ? 'bg-[#2a1222] border-[#ff4b6e]/70 text-[#ff8ab0]' : 'bg-[#0d2120] border-[#38f9d7]/40 text-[#8affc8]'
      }`}
    >
      {error ? <AlertTriangle className="w-3.5 h-3.5" /> : <CheckCircle2 className={`w-3.5 h-3.5 ${state === 'pending' ? 'opacity-50' : ''}`} />}
      {label}
    </span>
  );
};

// Kept while the page lives, so that coming back from a room finds the Atlas as it was left.
let lastView: MapView = { names: true, passages: true, plan: false, route: false };
let lastSections: ReadonlySet<RoomSection> = new Set();

const NARROW = '(max-width: 1099px)';
const isNarrow = () => typeof window.matchMedia === 'function' && window.matchMedia(NARROW).matches;

type Side = 'room' | 'world' | 'scenes';

type Menu = { kind: 'room'; x: number; y: number } | { kind: 'ground'; x: number; y: number; col: number; row: number; add: () => void };

const quoted = (name: string) => `« ${shortRoomName(name)} »`;

export const WorldAtlasPanel: React.FC<WorldAtlasPanelProps> = ({
  world,
  currentRoomId,
  customLevels,
  onBack,
  onChangeWorld,
  onSelectRoom,
  onSaveWorld,
  onPlayWorldFrom,
  onPlayWorldMulti,
  onShareWorld,
  isGameWorld = false,
  drafts = [],
  autosaveState,
  editedRoomIds,
  onOpenWorld,
  onDeleteDraft,
  onRestoreRoom,
}) => {
  const { commit, undo, redo, counts, worldRef } = useWorldHistory(world, onChangeWorld);
  const map = useRef<AtlasMapHandle | null>(null);

  const [chosen, setChosen] = useState(true);
  const [side, setSide] = useState<Side>('room');
  const [sceneId, setSceneId] = useState<string | null>(null);
  const [watching, setWatching] = useState<CutsceneSequence | null>(null);
  const [dialog, setDialog] = useState<'file' | 'import' | 'keys' | null>(null);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [issuesOpen, setIssuesOpen] = useState(false);
  const [listShown, setListShown] = useState(() => !isNarrow() && world.rooms.length > 3);
  const [view, setView] = useState(lastView);
  lastView = view;
  const [sections, setSections] = useState(lastSections);
  lastSections = sections;
  const [toast, setToast] = useState<{ text: string; canUndo: boolean } | null>(null);
  const [copied, setCopied] = useState<WorldRoom | null>(null);

  const edited = useMemo(() => new Set(editedRoomIds ?? []), [editedRoomIds]);
  const groups = useMemo(() => groupRooms(world), [world]);
  const issues = useMemo(() => validateWorld(world), [world]);
  const route = useMemo(() => (view.route ? computeWorldOptimalPath(world) : null), [view.route, world]);

  const room = chosen ? world.rooms.find((r) => r.level.id === currentRoomId) ?? world.rooms[0] ?? null : null;
  const roomId = room?.level.id ?? null;
  const neighbours = useMemo(
    () => (room && side === 'room' ? neighboursOf(world, room, computeWorldConnections(world)) : []),
    [world, room, side]
  );

  /* ------------------------------------------------------------ messages */

  const toastTimer = useRef(0);
  const say = useCallback((text: string, canUndo = false) => {
    window.clearTimeout(toastTimer.current);
    setToast({ text, canUndo });
    toastTimer.current = window.setTimeout(() => setToast(null), canUndo ? 6000 : 3200);
  }, []);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  /* ------------------------------------------------------- choosing rooms */

  const choose = (id: string | null) => {
    setMenu(null);
    if (id === null) {
      setChosen(false);
      return;
    }
    setChosen(true);
    setSide((s) => (s === 'world' ? 'room' : s));
    if (id !== currentRoomId) onSelectRoom(id, false, worldRef.current);
  };
  const goTo = (id: string) => {
    choose(id);
    map.current?.goToRoom(id);
    if (isNarrow()) setListShown(false);
  };
  const openRoom = (id: string) => onSelectRoom(id, true);

  /** After undo or redo the chosen room may no longer exist. */
  const keepChoice = (next: WorldData | null, text: string) => {
    if (!next) return;
    if (!next.rooms.some((r) => r.level.id === currentRoomId) && next.rooms[0]) {
      onSelectRoom((next.rooms.find((r) => r.level.id === next.startRoomId) ?? next.rooms[0]).level.id, false, next);
    }
    say(text);
  };
  const doUndo = () => keepChoice(undo(), 'Annulé');
  const doRedo = () => keepChoice(redo(), 'Rétabli');

  /* ------------------------------------------------------- changing rooms */

  const now = () => worldRef.current;
  const current = (): WorldRoom | null => (chosen ? now().rooms.find((r) => r.level.id === roomId) ?? null : null);

  const editRoom = (field: string | undefined, change: (level: LevelData) => LevelData) => {
    const at = Date.now();
    commit(
      { ...now(), rooms: now().rooms.map((r) => (r.level.id === roomId ? { ...r, level: { ...change(r.level), updatedAt: at } } : r)), updatedAt: at },
      field && `${field}:${roomId}`
    );
  };

  /** Puts a room on the map and takes it in hand. */
  const place = (level: LevelData, at: { worldCol: number; worldRow: number }, text: string) => {
    commit({ ...now(), rooms: [...now().rooms, { level, ...at }], updatedAt: Date.now() });
    choose(level.id);
    say(text, true);
  };

  const addBeside = (srcId: string, dir: EdgeDirection, shape: RoomShape) => {
    const src = now().rooms.find((r) => r.level.id === srcId) ?? null;
    const res = createAdjacentConnectedRoom(now(), srcId, dir, { cols: shape.cols, rows: shape.rows, name: newRoomName(now(), src) });
    if (!res.newRoomId) return;
    commit(res.world);
    choose(res.newRoomId);
    say('Salle ajoutée, le passage est ouvert', true);
  };

  const addApart = (col: number, row: number, shape: RoomShape) => {
    const beside = current();
    const level = withStyle(
      createWorldRoomLevel(nextEntityId('room'), newRoomName(now(), beside), beside?.level.zone ?? 0, shape.cols, shape.rows),
      beside ? styleOfRoom(beside.level) : 'theatre'
    );
    place(level, { worldCol: col, worldRow: row }, 'Salle ajoutée');
  };

  const moveRoom = (id: string, move: (r: WorldRoom) => WorldRoom, field?: string) => {
    const moved = closeNewHoles(now(), { ...now(), rooms: now().rooms.map((r) => (r.level.id === id ? move(r) : r)), updatedAt: Date.now() });
    commit(moved.world, field);
    if (moved.closed > 0) {
      say(moved.closed > 1 ? 'Salle déplacée ; les passages vers le vide sont refermés' : 'Salle déplacée ; le passage vers le vide est refermé', true);
    }
  };
  const nudge = (dx: number, dy: number) => {
    const sel = current();
    if (sel) moveRoom(sel.level.id, (r) => ({ ...r, worldCol: r.worldCol + dx, worldRow: r.worldRow + dy }), `nudge:${sel.level.id}`);
  };

  const copy = () => {
    const sel = current();
    if (!sel) return;
    setCopied({ ...sel, level: cloneLevel(sel.level) });
    say(`Salle ${quoted(sel.level.name)} copiée`);
  };
  const putCopy = (source: WorldRoom, at?: { col: number; row: number }) => {
    const level = cloneLevel(source.level);
    level.id = nextEntityId('room');
    level.name = copyName(now(), source.level.name);
    level.isBuiltIn = false;
    level.entities = level.entities.map((e) => ({ ...e, id: nextEntityId(e.kind) }));
    const spot = at ? spotNear(now().rooms, at.col, at.row, level) : spotBeside(now().rooms, current() ?? source, level);
    place(level, spot, `Copie de ${quoted(source.level.name)} posée`);
  };
  const paste = (at?: { col: number; row: number }) => {
    if (copied) putCopy(copied, at);
    else say('Copie d’abord une salle avec Ctrl+C');
  };
  const duplicate = () => {
    const sel = current();
    if (sel) putCopy(sel);
  };

  const remove = () => {
    const sel = current();
    if (!sel) return;
    const cur = now();
    if (cur.rooms.length <= 1) {
      say('Un monde garde au moins une salle');
      return;
    }
    const nav = roomNavigation(cur, sel.level.id);
    const rooms = cur.rooms.filter((r) => r !== sel);
    const startRoomId = cur.startRoomId === sel.level.id ? rooms[0].level.id : cur.startRoomId;
    commit(closeNewHoles(cur, { ...cur, startRoomId, rooms, updatedAt: Date.now() }).world);
    choose(nav.prev?.roomId ?? nav.next?.roomId ?? startRoomId);
    say(`Salle ${quoted(sel.level.name)} supprimée`, true);
  };

  const makeStart = () => {
    const sel = current();
    if (!sel) return;
    commit({ ...now(), startRoomId: sel.level.id, updatedAt: Date.now() });
    say(`Le monde commence dans ${quoted(sel.level.name)}`, true);
  };

  const importRoom = (level: LevelData) => {
    // Beside what is on screen rather than at the far end of the world.
    const near = current();
    const spot = near ? spotBeside(now().rooms, near, level) : undefined;
    const res = importLevelIntoWorld(now(), level, spot?.worldCol, spot?.worldRow);
    commit(res.world);
    setDialog(null);
    choose(res.roomId);
    say(`« ${level.name} » ajoutée : glisse-la contre une autre salle`, true);
  };

  /* ------------------------------------------------------------ passages */

  const setPassage = (otherId: string, open: boolean) => {
    if (!roomId) return;
    const res = toggleSeamPassageBetweenRooms(now(), roomId, otherId, open ? 'open' : 'close');
    if (res.changedCells > 0) commit(res.world);
    else say(open ? 'Impossible d’ouvrir un passage à cet endroit' : 'Rien à fermer ici');
  };

  /**
   * Refills openings onto nothing, lines up the two sides of each opening, and digs a passage between
   * touching rooms that have none.
   */
  const repair = (only?: string) => {
    const r = repairPassages(now(), only);
    if (!r.aligned && !r.carved && !r.closed) {
      say(r.touching === 0 ? 'Rien à ouvrir : aucune salle ne se touche' : 'Rien à changer : les passages sont bons');
      return;
    }
    commit(r.world);
    const parts = [
      r.carved > 0 && (r.carved > 1 ? `${r.carved} nouveaux ouverts` : 'un nouveau ouvert'),
      r.aligned > 0 && 'les deux côtés alignés',
      r.closed > 0 && 'trous vers le vide refermés',
    ].filter(Boolean);
    say(`Passages : ${parts.join(', ')}`, true);
  };

  /* -------------------------------------------------------------- scenes */

  const editScene = (scene: CutsceneSequence, field?: string) =>
    commit({ ...now(), cutscenes: now().cutscenes.map((c) => (c.id === scene.id ? scene : c)), updatedAt: Date.now() }, field);
  const showScene = (id: string | null) => {
    setSceneId(id);
    setSide('scenes');
  };

  /** Just past the room's entrance, so that the scene starts as Nova comes in. */
  const triggerSpot = (level: LevelData, share: number) => {
    const sp = level.entities.find((e) => e.kind === 'spawn');
    const within = (v: number, max: number) => Math.max(1, Math.min(max - 2, v));
    return { col: within(sp ? sp.col + 2 : Math.floor(level.cols * share), level.cols), row: within(sp ? sp.row : Math.floor(level.rows * 0.6), level.rows) };
  };
  const withTrigger = (level: LevelData, cutsceneId: string, share: number): LevelData => ({
    ...level,
    entities: [...level.entities, { id: nextEntityId('st'), kind: 'story_trigger', cutsceneId, ...triggerSpot(level, share) }],
    updatedAt: Date.now(),
  });

  const newSceneHere = () => {
    const sel = current();
    if (!sel) return;
    const { level } = sel;
    const id = `cs_${Date.now().toString(36)}`;
    const scene: CutsceneSequence = {
      id,
      title: `${shortRoomName(level.name).slice(0, 34)}, scène`,
      steps: [
        { id: nextEntityId('step'), type: 'title_card', kicker: '', title: shortRoomName(level.name), subtitle: '', zone: level.zone, durationSec: 1.9 },
        { id: nextEntityId('step'), type: 'camera', col: Math.round(level.cols * 0.5), row: Math.round(level.rows * 0.5), zoom: 1.25, durationSec: 0.9, holdSec: 0.25 },
        { id: nextEntityId('step'), type: 'dialogue', speaker: 'nova', name: 'NOVA-09', mood: 'calm', text: `${shortRoomName(level.name)}...` },
      ],
    };
    commit({
      ...now(),
      rooms: now().rooms.map((r) => (r === sel ? { ...r, level: withTrigger(level, id, 0.25) } : r)),
      cutscenes: [...now().cutscenes, scene],
      updatedAt: Date.now(),
    });
    showScene(id);
    say('Scène créée : elle se lance quand Nova entre dans la salle', true);
  };

  /* ------------------------------------------------------------ keyboard */

  const onKeyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  onKeyRef.current = (e) => {
    const el = e.target as HTMLElement;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(el?.tagName)) return;
    // Any open dialog (ours, sharing, multiplayer) has the keyboard for itself.
    if (watching || document.querySelector('[role="dialog"], [data-atlas-layer]')) return;
    const key = e.key.toLowerCase();
    const take = (fn: () => void) => {
      e.preventDefault();
      fn();
    };
    if (e.ctrlKey || e.metaKey) {
      if (key === 'z') take(e.shiftKey ? doRedo : doUndo);
      else if (key === 'y') take(doRedo);
      else if (key === 'c') take(copy);
      else if (key === 'v') take(() => paste());
      else if (key === 'd') take(duplicate);
      return;
    }
    const arrow = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (arrow) {
      const inList = Boolean(el?.closest?.('nav'));
      if (inList && roomId) {
        const nav = roomNavigation(now(), roomId);
        const link = arrow[0] + arrow[1] > 0 ? nav.next : nav.prev;
        take(() => link && goTo(link.roomId));
      } else if (roomId) take(() => nudge(arrow[0] * (e.shiftKey ? 4 : 1), arrow[1] * (e.shiftKey ? 4 : 1)));
      else take(() => map.current?.panBy(-arrow[0] * 90, -arrow[1] * 90));
    } else if (e.key === 'Delete' || e.key === 'Backspace') take(remove);
    else if (e.key === '+' || e.key === '=') take(() => map.current?.zoomBy(1.25));
    else if (e.key === '-' || e.key === '_') take(() => map.current?.zoomBy(1 / 1.25));
    else if (e.key === '0') take(() => map.current?.showAll());
    else if (e.key === 'Enter' && roomId && el?.tagName !== 'BUTTON') take(() => openRoom(roomId));
    else if (e.key === 'Escape') setChosen(false);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => onKeyRef.current(e);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ------------------------------------------------------------- drawing */

  const onAction = (action: TopBarAction) => {
    if (action === 'addApart') map.current?.askApart();
    else if (action === 'paste') paste();
    else if (action === 'importRoom') setDialog('import');
    else if (action === 'settings') setSide('world');
    else if (action === 'scenes') showScene(null);
    else if (action === 'file') setDialog('file');
    else if (action === 'keys') setDialog('keys');
    else {
      onSaveWorld();
      say('Monde enregistré');
    }
  };

  const canRestore = Boolean(isGameWorld && roomId && edited.has(roomId) && onRestoreRoom);
  const nav = roomId ? roomNavigation(world, roomId) : { prev: null, next: null };
  const errors = issues.filter((i) => i.severity === 'error').length;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#060a17] text-[#eaf1ff]">
      <AtlasTopBar
        world={world}
        isGameWorld={isGameWorld}
        drafts={drafts}
        autosaveState={autosaveState}
        canUndo={counts.past > 0}
        canRedo={counts.future > 0}
        canPaste={Boolean(copied)}
        onBack={onBack}
        onOpenWorld={onOpenWorld}
        onDeleteDraft={onDeleteDraft}
        onRename={(name) => commit({ ...now(), name }, 'world-name')}
        onUndo={doUndo}
        onRedo={doRedo}
        onAction={onAction}
        onShare={onShareWorld}
        onPlay={() => onPlayWorldFrom(world.startRoomId)}
        onPlayTogether={onPlayWorldMulti && (() => onPlayWorldMulti(world.startRoomId))}
      />

      <div className="relative flex-1 flex min-h-0">
        {listShown && (
          <div className="flex max-[1099px]:absolute max-[1099px]:inset-y-0 max-[1099px]:left-0 max-[1099px]:z-40 max-[1099px]:shadow-2xl">
            <RoomList
              rooms={world.rooms}
              groups={groups}
              selectedId={roomId}
              startId={world.startRoomId}
              editedIds={edited}
              onGoToRoom={goTo}
              onGoToChapter={(g) => {
                choose(g.rooms[0].level.id);
                map.current?.goToChapter(g);
              }}
              onOpen={openRoom}
              onHide={() => setListShown(false)}
            />
          </div>
        )}

        <div className="relative flex-1 min-w-0 flex flex-col">
          <AtlasMap
            ref={map}
            world={world}
            groups={groups}
            selectedId={roomId}
            editedIds={edited}
            labelInset={listShown ? 16 : 64}
            view={view}
            onView={setView}
            route={route}
            onSelect={choose}
            onOpen={openRoom}
            onMove={(id, col, row) => moveRoom(id, (r) => ({ ...r, worldCol: col, worldRow: row }))}
            onAddBeside={addBeside}
            onAddApart={addApart}
            onRoomMenu={(id, x, y) => {
              choose(id);
              setMenu({ kind: 'room', x, y });
            }}
            onGroundMenu={(x, y, col, row, add) => setMenu({ kind: 'ground', x, y, col, row, add })}
          />

          {!listShown && (
            <IconButton label="Voir la liste des salles" className="!absolute left-3 top-3 z-30 bg-[#111936]/95 ring-1 ring-[#94aae6]/14" onClick={() => setListShown(true)}>
              <PanelLeftOpen className="w-4 h-4" />
            </IconButton>
          )}

          <div className={`absolute left-4 z-30 ${view.route && route ? 'bottom-16' : 'bottom-4'}`}>
            {issues.length > 0 && (
              <button
                type="button"
                data-opener
                aria-expanded={issuesOpen}
                onClick={() => setIssuesOpen((v) => !v)}
                className="h-9 px-3 flex items-center gap-2 rounded-xl bg-[#111936]/95 ring-1 ring-[#94aae6]/14 text-[13px] text-[#c9d6f7] cursor-pointer hover:text-white hover:bg-[#172144]"
              >
                <AlertTriangle className={`w-4 h-4 ${errors ? 'text-[#ff8aa6]' : 'text-[#ffd98a]'}`} />
                {errors ? `${errors} problème${errors > 1 ? 's' : ''} à régler` : `${issues.length} remarque${issues.length > 1 ? 's' : ''}`}
              </button>
            )}
            {issuesOpen && issues.length > 0 && (
              <Popover label="À regarder dans ce monde" onClose={() => setIssuesOpen(false)} className="absolute left-0 bottom-full mb-2 w-[340px] max-h-[50vh] overflow-y-auto gp-scroll !px-4">
                <IssueList
                  world={world}
                  issues={issues}
                  onGoTo={(id) => {
                    setIssuesOpen(false);
                    goTo(id);
                  }}
                />
              </Popover>
            )}
          </div>

          {world.rooms.length === 1 && !toast && (
            <p className={`absolute top-6 inset-x-0 text-center text-[13px] pointer-events-none ${DIM}`}>Clique sur un « + » pour ajouter une salle à côté de celle-ci.</p>
          )}

          {toast && (
            <div role="status" className={`absolute left-1/2 -translate-x-1/2 z-40 h-10 pl-4 pr-2 flex items-center gap-2 rounded-xl bg-[#eaf1ff] text-[#0b1024] text-[13px] font-semibold shadow-xl whitespace-nowrap ${view.route && route ? 'bottom-28' : 'bottom-16'}`}>
              <span className="pr-2">{toast.text}</span>
              {toast.canUndo && counts.past > 0 && (
                <button type="button" onClick={doUndo} className="h-7 px-2.5 rounded-lg text-[#0a5c43] cursor-pointer hover:bg-[#c9d6f7]">
                  Annuler
                </button>
              )}
            </div>
          )}

          {view.route && route && (
            <RouteSteps
              path={route}
              selectedId={roomId}
              onClose={() => setView({ ...view, route: false })}
              onGoTo={(st) => {
                choose(st.roomId);
                map.current?.goToCell(st.globalCol, st.globalRow);
              }}
            />
          )}
        </div>

        {side === 'world' ? (
          <WorldPanel
            world={world}
            chapters={hasChapters(groups) ? groups.length : 1}
            onClose={() => setSide('room')}
            onGoTo={goTo}
            onPower={(key, on) => {
              commit({ ...now(), startAbilities: { ...now().startAbilities, [key]: on }, updatedAt: Date.now() });
              say(on ? `Nova commence avec « ${ABILITY_NAMES[key]} »` : `Nova commence sans « ${ABILITY_NAMES[key]} »`);
            }}
            onRepairAll={() => repair()}
          />
        ) : side === 'scenes' ? (
          <ScenesPanel
            world={world}
            room={room?.level ?? null}
            sceneId={sceneId}
            onScene={setSceneId}
            onAdd={(scene) => {
              commit({ ...now(), cutscenes: [...now().cutscenes, scene], updatedAt: Date.now() });
              setSceneId(scene.id);
            }}
            onEdit={editScene}
            onWatch={setWatching}
            onSay={say}
            onClose={() => setSide('room')}
          />
        ) : (
          room && (
            <RoomPanel
              level={room.level}
              col={room.worldCol}
              row={room.worldRow}
              isStart={world.startRoomId === roomId}
              edited={isGameWorld && edited.has(room.level.id)}
              neighbours={neighbours}
              nav={nav}
              cutscenes={world.cutscenes}
              openSections={sections}
              onToggleSection={(s) =>
                setSections((prev) => {
                  const next = new Set(prev);
                  if (!next.delete(s)) next.add(s);
                  return next;
                })
              }
              onClose={() => setChosen(false)}
              onOpen={() => openRoom(room.level.id)}
              onPlay={() => onPlayWorldFrom(room.level.id)}
              onPlayTogether={onPlayWorldMulti && (() => onPlayWorldMulti(room.level.id))}
              onMenu={(x, y) => setMenu({ kind: 'room', x, y })}
              onEdit={editRoom}
              onStyle={(style) => editRoom(undefined, (l) => withStyle(l, style))}
              onRestore={canRestore ? onRestoreRoom : undefined}
              onGoTo={goTo}
              onPassage={setPassage}
              onRepair={() => repair(room.level.id)}
              onNudge={nudge}
              onMakeStart={makeStart}
              onNewScene={newSceneHere}
              onLinkScene={(id) => {
                editRoom(undefined, (l) => withTrigger(l, id, 0.3));
                say('La scène se lancera dans cette salle', true);
              }}
              onEditScene={showScene}
              onWatchScene={setWatching}
              onUnlinkScene={(triggerId) => {
                editRoom(undefined, (l) => ({ ...l, entities: l.entities.filter((e) => e.id !== triggerId) }));
                say('La scène ne se lance plus dans cette salle', true);
              }}
            />
          )
        )}
      </div>

      {menu?.kind === 'room' && room && (
        <RoomMenu
          key={`${menu.x},${menu.y}`}
          name={room.level.name}
          x={menu.x}
          y={menu.y}
          isStart={world.startRoomId === roomId}
          canPaste={Boolean(copied)}
          canDelete={world.rooms.length > 1}
          onClose={() => setMenu(null)}
          onOpen={() => openRoom(room.level.id)}
          onPlay={() => onPlayWorldFrom(room.level.id)}
          onPlayTogether={onPlayWorldMulti && (() => onPlayWorldMulti(room.level.id))}
          onDuplicate={duplicate}
          onCopy={copy}
          onPaste={() => paste()}
          onMakeStart={makeStart}
          onRestore={canRestore ? onRestoreRoom : undefined}
          onDelete={remove}
        />
      )}
      {menu?.kind === 'ground' && (
        <GroundMenu
          key={`${menu.x},${menu.y}`}
          x={menu.x}
          y={menu.y}
          canPaste={Boolean(copied)}
          onClose={() => setMenu(null)}
          onAdd={menu.add}
          onPaste={() => paste({ col: menu.col, row: menu.row })}
        />
      )}

      {dialog === 'keys' && <KeysDialog onClose={() => setDialog(null)} />}
      {dialog === 'import' && <ImportRoomDialog customLevels={customLevels} onImport={importRoom} onClose={() => setDialog(null)} />}
      {dialog === 'file' && (
        <FileDialog
          world={world}
          onClose={() => setDialog(null)}
          onImport={(next) => {
            commit(next);
            onSelectRoom(next.startRoomId, false, next);
            setChosen(true);
            setDialog(null);
            say(`Monde « ${next.name} » ouvert à la place`, true);
          }}
        />
      )}
      {watching && (
        <div data-atlas-layer="true">
          <CutsceneOverlay sequence={watching} sim={null} onComplete={() => setWatching(null)} />
        </div>
      )}
    </div>
  );
};
