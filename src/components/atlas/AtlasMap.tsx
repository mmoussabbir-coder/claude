// The map: rooms at their real place, passages between them, and what you can do with the mouse.

import React, { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Flag, Maximize2, Minus, Plus, Rows3 } from 'lucide-react';
import type { EdgeDirection, WorldData, WorldRoom } from '../../game/types';
import { computeWorldConnections, type SeamlessConnectionSpan, type WorldOptimalPathResult } from '../../game/worldSchema';
import {
  boxOf,
  hasChapters,
  isFree,
  placeBeside,
  ROOM_SHAPES,
  shapesThatFit,
  shortRoomName,
  SIDES,
  snapRoom,
  spotNear,
  type RoomGroup,
  type RoomShape,
} from './atlasModel';
import { pictureSignature, RoomPicture, RoomPlan } from './roomPictures';
import { RouteLine } from './RouteLayer';
import { ShapeChooser } from './ShapeChooser';
import { IconButton, MenuItem, Popover } from './ui';
import { FULL_Z, useCamera } from './useCamera';

export interface MapView {
  names: boolean;
  passages: boolean;
  plan: boolean;
  route: boolean;
}

export interface AtlasMapHandle {
  /** Glides to a room, close enough to recognise it. */
  goToRoom: (roomId: string) => void;
  goToChapter: (group: RoomGroup, roomId?: string) => void;
  goToCell: (col: number, row: number) => void;
  showAll: () => void;
  zoomBy: (factor: number) => void;
  panBy: (dx: number, dy: number) => void;
  /** Asks for the shape of a room that touches nothing, near what is on screen. */
  askApart: () => void;
}

interface AtlasMapProps {
  world: WorldData;
  groups: RoomGroup[];
  selectedId: string | null;
  editedIds: ReadonlySet<string>;
  /** Room kept free at the top left, for the button that shows the list. */
  labelInset: number;
  view: MapView;
  onView: (view: MapView) => void;
  route: WorldOptimalPathResult | null;
  onSelect: (roomId: string | null) => void;
  onOpen: (roomId: string) => void;
  onMove: (roomId: string, col: number, row: number) => void;
  onAddBeside: (roomId: string, side: EdgeDirection, shape: RoomShape) => void;
  onAddApart: (col: number, row: number, shape: RoomShape) => void;
  onRoomMenu: (roomId: string, x: number, y: number) => void;
  onGroundMenu: (x: number, y: number, col: number, row: number, addHere: () => void) => void;
  ref?: React.Ref<AtlasMapHandle>;
}

/** Below this zoom a room is a few dots: the map shows chapters, and a press goes to them. */
const FAR_Z = 1.6;
const DRAG_PX = 4;

type Adding = { roomId: string; side: EdgeDirection } | { col: number; row: number };

/** What a press on the map may become. */
interface Press {
  x: number;
  y: number;
  camX: number;
  camY: number;
  room: WorldRoom | null;
  button: number;
  pan: boolean;
  moved: boolean;
}

const RoomTile = React.memo<{
  room: WorldRoom;
  col: number;
  row: number;
  z: number;
  selected: boolean;
  start: boolean;
  edited: boolean;
  names: boolean;
  plan: boolean;
  /** The chapter's colour, all that is left of a room seen from very far. */
  color: string;
  /** Being dragged: 'ok', or 'clash' over another room. */
  drag: 'ok' | 'clash' | null;
}>(({ room, col, row, z, selected, start, edited, names, plan, color, drag }) => {
  const { level } = room;
  const w = level.cols * z;
  const h = level.rows * z;
  const sig = pictureSignature(level);
  const far = z < FAR_Z;
  if (h < 12) {
    const tall = Math.max(h, 7);
    return (
      <div
        data-room={level.id}
        title={level.name}
        className="absolute cursor-pointer hover:brightness-150"
        style={{
          left: col * z,
          top: row * z - (tall - h) / 2,
          width: Math.max(1.5, w - 0.5),
          height: tall,
          background: selected ? '#8affc8' : color,
          opacity: selected ? 1 : 0.75,
          outline: selected ? '3px solid rgba(138,255,200,.35)' : undefined,
        }}
      />
    );
  }
  const named = !far && ((names && w >= 78) || selected);
  const ring =
    drag === 'clash'
      ? '0 0 0 2px #ff6a8f'
      : selected
        ? '0 0 0 2px #8affc8, 0 0 0 7px rgba(138,255,200,.16)'
        : far
          ? 'none'
          : '0 0 0 1px rgba(148,170,230,.22)';
  return (
    <div
      data-room={level.id}
      title={named && w >= 160 ? undefined : level.name}
      className={`group absolute ${drag ? 'cursor-grabbing z-20' : 'cursor-pointer'} ${selected ? 'z-10' : ''}`}
      style={{ left: col * z, top: row * z, width: w, height: h }}
    >
      <RoomPlan level={level} sig={sig} />
      {!far && !plan && <RoomPicture level={level} sig={sig} urgent={selected} />}
      <div className="absolute inset-0 rounded-[3px] group-hover:bg-white/[0.05]" style={{ boxShadow: ring }} />
      {named && (
        <div
          className={`absolute left-0 top-0 flex items-center gap-1.5 h-[22px] px-2 text-[12px] font-semibold whitespace-nowrap rounded-br-lg rounded-tl-[3px] ${
            selected ? 'bg-[#8affc8] text-[#07131e]' : 'bg-[#0a1024]/88 text-[#eaf1ff]'
          }`}
          style={{ maxWidth: selected ? Math.max(w, 180) : w }}
        >
          {start && <Flag className="w-3 h-3 shrink-0 fill-current" aria-label="Départ" />}
          <span className="truncate">{shortRoomName(level.name)}</span>
          {edited && <span title="Tu as modifié cette salle" className="w-2 h-2 rounded-full bg-[#ffd166] shrink-0 ring-1 ring-[#0a1024]" />}
        </div>
      )}
    </div>
  );
});

const Passages = React.memo<{ links: SeamlessConnectionSpan[]; z: number }>(({ links, z }) => (
  <svg className="absolute left-0 top-0 w-px h-px overflow-visible pointer-events-none z-10">
    {links.map((l) => {
      const shut = l.openCount === 0;
      const n = (shut ? l.oneSidedCount : l.openCount) * z;
      if (n <= 0) return null;
      const x = l.globalCol0 * z;
      const y = l.globalRow0 * z;
      const [x2, y2] = l.sideOnA === 'right' ? [x, y + n] : [x + n, y];
      return (
        <line key={l.key} x1={x} y1={y} x2={x2} y2={y2} stroke={shut ? '#ff6a8f' : '#8affc8'} strokeWidth={shut ? 3 : 4} strokeDasharray={shut ? '5 4' : undefined} />
      );
    })}
  </svg>
));

interface ChapterLabel {
  g: RoomGroup;
  text: string;
  x: number;
  y: number;
  /** Line from the name to its rooms, when they are apart. */
  stem: { y: number; h: number } | null;
}

let ruler: CanvasRenderingContext2D | null = null;
function textWidth(text: string): number {
  ruler ??= document.createElement('canvas').getContext('2d');
  if (!ruler) return text.length * 8;
  ruler.font = '600 14px "Plus Jakarta Sans", sans-serif';
  return ruler.measureText(text).width;
}

const SIDE_NAMES: Record<EdgeDirection, string> = { top: 'au-dessus', bottom: 'en dessous', left: 'à gauche', right: 'à droite' };

export const AtlasMap: React.FC<AtlasMapProps> = ({
  world,
  groups,
  selectedId,
  editedIds,
  labelInset,
  view,
  onView,
  route,
  onSelect,
  onOpen,
  onMove,
  onAddBeside,
  onAddApart,
  onRoomMenu,
  onGroundMenu,
  ref,
}) => {
  const viewport = useRef<HTMLDivElement | null>(null);
  const { cam, camera } = useCamera(viewport);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [drag, setDrag] = useState<{ id: string; col: number; row: number } | null>(null);
  const [adding, setAdding] = useState<Adding | null>(null);
  const [aim, setAim] = useState<RoomShape | null>(null);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [viewMenu, setViewMenu] = useState(false);

  const rooms = world.rooms;
  const far = cam.z < FAR_Z;
  const chapters = hasChapters(groups);
  const selected = selectedId ? rooms.find((r) => r.level.id === selectedId) ?? null : null;

  // Everything the window listeners below need, always fresh.
  const live = useRef({ world, groups, spaceHeld, drag, onSelect, onMove, onRoomMenu, onGroundMenu });
  live.current = { world, groups, spaceHeld, drag, onSelect, onMove, onRoomMenu, onGroundMenu };

  /* ---------------------------------------------------------- moving the view */

  const groupOf = (roomId: string) => live.current.groups.find((g) => g.rooms.some((r) => r.level.id === roomId));

  const goToChapter = useCallback(
    (group: RoomGroup, roomId?: string, smooth = true) => {
      const focus = group.rooms.find((r) => r.level.id === roomId) ?? group.rooms[0];
      if (focus) camera.frameChapter(boxOf(group.rooms), boxOf([focus]), smooth);
    },
    [camera]
  );

  const goToRoom = useCallback(
    (roomId: string) => {
      const room = live.current.world.rooms.find((r) => r.level.id === roomId);
      if (!room) return;
      const z = camera.goal.current.z < 3 ? camera.comfortable() : camera.goal.current.z;
      camera.lookAt(room.worldCol + room.level.cols / 2, room.worldRow + room.level.rows / 2, z);
    },
    [camera]
  );

  /** A little of open space near the middle of the screen. */
  const askApart = useCallback(() => {
    const { w, h } = camera.size();
    const z = Math.max(3, camera.goal.current.z);
    const c = camera.goal.current;
    const shape = ROOM_SHAPES[0];
    const at = spotNear(live.current.world.rooms, (w / 2 - c.x) / c.z - shape.cols / 2, (h / 2 - c.y) / c.z - shape.rows / 2, ROOM_SHAPES[3]);
    setAdding({ col: at.worldCol, row: at.worldRow });
    // Left of centre stands the choice of shapes.
    camera.lookAt(at.worldCol + shape.cols / 2 - 140 / z, at.worldRow + shape.rows / 2, z);
  }, [camera]);

  const showAll = useCallback(() => camera.frameAll(boxOf(live.current.world.rooms)), [camera]);

  useImperativeHandle(
    ref,
    () => ({
      goToRoom,
      goToChapter,
      goToCell: (col, row) => camera.lookAt(col, row, Math.max(3, camera.goal.current.z)),
      showAll,
      zoomBy: (f) => camera.zoomBy(f),
      panBy: camera.panBy,
      askApart,
    }),
    [askApart, camera, goToChapter, goToRoom, showAll]
  );

  // Opening the Atlas: the chapter you are in, at once.
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    setSize({ w: el.clientWidth, h: el.clientHeight });
    const id = selectedId ?? live.current.world.startRoomId;
    const group = groupOf(id);
    if (group) goToChapter(group, id, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A panel opening beside the map must not hide the room it is about.
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  useEffect(() => {
    const el = viewport.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      setSize({ w, h: el.clientHeight });
      const room = selectedRef.current;
      const g = camera.goal.current;
      if (!room || g.z < FAR_Z) return;
      const right = g.x + (room.worldCol + room.level.cols) * g.z;
      const width = room.level.cols * g.z;
      if (right > w - 40 && right - width < w + 400) camera.go({ ...g, x: g.x - Math.min(right - w + 60, right - width - 40) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [camera]);

  // A room just added or pasted, or brought back by undo, comes into view.
  useEffect(() => {
    const room = selectedRef.current;
    if (!room) return;
    const { w, h } = camera.size();
    const g = camera.goal.current;
    const x = g.x + (room.worldCol + room.level.cols / 2) * g.z;
    const y = g.y + (room.worldRow + room.level.rows / 2) * g.z;
    if (x < 60 || y < 60 || x > w - 60 || y > h - 60) goToRoom(room.level.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, rooms.length]);

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const unit = e.deltaMode === 1 ? 33 : 1;
      if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        camera.panBy(-(e.deltaX || e.deltaY) * unit, 0);
        return;
      }
      const factor = Math.exp(-Math.max(-240, Math.min(240, e.deltaY * unit)) * 0.0016);
      camera.zoomBy(factor, e.clientX - rect.left, e.clientY - rect.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [camera]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.type === 'keyup') setSpaceHeld(false);
      else if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && tag !== 'BUTTON') {
        e.preventDefault();
        setSpaceHeld(true);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
    };
  }, []);

  /* ------------------------------------------------------------- the mouse */

  const endPress = useRef<(() => void) | null>(null);
  useEffect(() => () => endPress.current?.(), []);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button > 2) return;
    endPress.current?.();
    (document.activeElement as HTMLElement | null)?.blur?.();
    const id = (e.target as Element).closest<HTMLElement>('[data-room]')?.dataset.room;
    const room = id ? live.current.world.rooms.find((r) => r.level.id === id) ?? null : null;
    const start = camera.now.current;
    camera.stop();
    const press: Press = {
      x: e.clientX,
      y: e.clientY,
      camX: start.x,
      camY: start.y,
      room,
      button: e.button,
      // From far away a room is too small to be moved on purpose.
      pan: e.button !== 0 || !room || spaceHeld || start.z < FAR_Z,
      moved: false,
    };

    const onMoveEvt = (ev: PointerEvent) => {
      const dx = ev.clientX - press.x;
      const dy = ev.clientY - press.y;
      if (!press.moved && Math.hypot(dx, dy) < DRAG_PX) return;
      const first = !press.moved;
      press.moved = true;
      if (press.pan) {
        const c = camera.now.current;
        camera.go({ ...c, x: press.camX + dx, y: press.camY + dy }, false);
        return;
      }
      const r = press.room;
      if (!r) return;
      if (first) live.current.onSelect(r.level.id);
      const z = camera.now.current.z;
      const at = snapRoom(live.current.world.rooms, r, r.worldCol + dx / z, r.worldRow + dy / z);
      setDrag((d) => (d && d.col === at.col && d.row === at.row ? d : { id: r.level.id, ...at }));
    };
    const finish = () => {
      window.removeEventListener('pointermove', onMoveEvt);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('keydown', onKey, true);
      endPress.current = null;
    };
    const cancel = () => {
      finish();
      setDrag(null);
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      ev.stopPropagation();
      cancel();
    };
    const onUp = (ev: PointerEvent) => {
      finish();
      const d = live.current.drag;
      setDrag(null);
      if (press.moved) {
        if (!press.pan && press.room && d && (d.col !== press.room.worldCol || d.row !== press.room.worldRow)) {
          live.current.onMove(press.room.level.id, d.col, d.row);
        }
        return;
      }
      if (press.button === 1 || spaceHeld) return;
      const roomId = press.room?.level.id;
      if (press.button === 2) {
        const rect = viewport.current?.getBoundingClientRect();
        const c = camera.now.current;
        const col = (ev.clientX - (rect?.left ?? 0) - c.x) / c.z;
        const row = (ev.clientY - (rect?.top ?? 0) - c.y) / c.z;
        if (roomId) live.current.onRoomMenu(roomId, ev.clientX, ev.clientY);
        else live.current.onGroundMenu(ev.clientX, ev.clientY, col, row, () => setAdding({ col: Math.round(col), row: Math.round(row) }));
        return;
      }
      live.current.onSelect(roomId ?? null);
      if (roomId && camera.now.current.z < FAR_Z) {
        const group = groupOf(roomId);
        if (group) goToChapter(group, roomId);
      }
    };
    window.addEventListener('pointermove', onMoveEvt);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', onKey, true);
    endPress.current = finish;
  };

  /* --------------------------------------------------------------- drawing */

  const shownWorld = useMemo(
    () => (drag ? { ...world, rooms: rooms.map((r) => (r.level.id === drag.id ? { ...r, worldCol: drag.col, worldRow: drag.row } : r)) } : world),
    [world, rooms, drag]
  );
  const links = useMemo(() => (view.passages ? computeWorldConnections(shownWorld) : []), [shownWorld, view.passages]);

  const { z } = cam;
  const visible = shownWorld.rooms.filter((r) => {
    const x = cam.x + r.worldCol * z;
    const y = cam.y + r.worldRow * z;
    return x < size.w + 200 && y < size.h + 200 && x + r.level.cols * z > -200 && y + r.level.rows * z > -200;
  });
  const clash = drag ? shownWorld.rooms.find((r) => r.level.id === drag.id) : null;
  const clashes = clash ? !isFree(rooms.filter((r) => r.level.id !== clash.level.id), clash, clash.level) : false;

  const colors = useMemo(() => new Map(groups.flatMap((g) => g.rooms.map((r) => [r.level.id, g.color] as const))), [groups]);

  // Chapter names, over or under their rooms.
  const labels = useMemo(() => {
    if (!chapters) return [];
    // Seen from far: above, below, then further above and below, wherever the name has room.
    const ends: number[] = [];
    return groups.flatMap((g): ChapterLabel[] => {
      const box = boxOf(g.rooms);
      const x0 = cam.x + box.col0 * z;
      const x1 = cam.x + box.col1 * z;
      if (x1 < 0 || x0 > size.w) return [];
      const text = `${g.index}. ${g.title}`;
      const w = textWidth(text) + 16;
      const top = cam.y + box.row0 * z;
      if (!far) {
        const x = Math.min(Math.max(x0 - 8, labelInset), Math.max(x0 - 8, x1 - w));
        // Only on free ground: a name lying on a room would seem to be that room's. The list has them all.
        const free = (y: number) =>
          y >= 8 &&
          !rooms.some((r) => {
            const rx = cam.x + r.worldCol * z;
            const ry = cam.y + r.worldRow * z;
            return rx < x + w && rx + r.level.cols * z > x && ry < y + 24 && ry + r.level.rows * z > y;
          });
        const y = [top - 52, top - 30, cam.y + box.row1 * z + 30].find(free);
        return y === undefined ? [] : [{ g, text, x, y, stem: null }];
      }
      const x = (x0 + x1 - w) / 2;
      let place = 0;
      while (ends[place] !== undefined && ends[place] > x - 6) place++;
      ends[place] = x + w;
      const away = 22 + Math.floor(place / 2) * 30;
      const bottom = cam.y + box.row1 * z;
      return place % 2 === 0
        ? [{ g, text, x, y: top - away - 22, stem: { y: 23, h: away - 7 } }]
        : [{ g, text, x, y: bottom + away, stem: { y: 7 - away, h: away - 8 } }];
    });
  }, [chapters, groups, rooms, cam, z, far, size.w, labelInset]);

  const canAdd = selected && !drag && !far && selected.level.cols * z >= 60;
  const plusSides = useMemo(
    () => (selected ? SIDES.filter((s) => shapesThatFit(rooms, selected, s).length > 0) : []),
    [rooms, selected]
  );
  const addingFrom = adding && 'side' in adding ? rooms.find((r) => r.level.id === adding.roomId) ?? null : null;
  const fits = !adding
    ? []
    : 'side' in adding
      ? addingFrom
        ? shapesThatFit(rooms, addingFrom, adding.side)
        : []
      : ROOM_SHAPES.filter((s) => isFree(rooms, { worldCol: adding.col, worldRow: adding.row }, s));
  const ghost =
    adding && aim && fits.includes(aim)
      ? 'side' in adding
        ? addingFrom && placeBeside(addingFrom, adding.side, aim)
        : { worldCol: adding.col, worldRow: adding.row }
      : null;

  /** Asks for the shape, after stepping back if needed so that the biggest one shows whole. */
  const startAdding = (src: WorldRoom, side: EdgeDirection) => {
    setAdding({ roomId: src.level.id, side });
    const all = boxOf([src, ...shapesThatFit(rooms, src, side).map((s) => ({ ...placeBeside(src, side, s), level: { ...src.level, cols: s.cols, rows: s.rows } }))]);
    const { w, h } = camera.size();
    const g = camera.goal.current;
    const inside = g.x + all.col0 * g.z > 8 && g.x + all.col1 * g.z < w - 8 && g.y + all.row0 * g.z > 8 && g.y + all.row1 * g.z < h - 8;
    if (!inside) camera.lookAt((all.col0 + all.col1) / 2, (all.row0 + all.row1) / 2, Math.min(g.z, (w - 60) / (all.col1 - all.col0), (h - 60) / (all.row1 - all.row0)));
  };

  const closeAdding = () => {
    setAdding(null);
    setAim(null);
  };

  /** Where the "+" of a side stands, on screen. */
  const plusAt = (r: WorldRoom, side: EdgeDirection) => {
    const x = cam.x + r.worldCol * z;
    const y = cam.y + r.worldRow * z;
    const w = r.level.cols * z;
    const h = r.level.rows * z;
    const gap = 26;
    if (side === 'top') return { x: x + w / 2, y: y - gap };
    if (side === 'bottom') return { x: x + w / 2, y: y + h + gap };
    if (side === 'left') return { x: x - gap, y: y + h / 2 };
    return { x: x + w + gap, y: y + h / 2 };
  };

  const chooserStyle = (): React.CSSProperties => {
    const at =
      adding && 'side' in adding && addingFrom
        ? plusAt(addingFrom, adding.side)
        : { x: cam.x + (adding as { col: number }).col * z, y: cam.y + (adding as { row: number }).row * z };
    const W = 264;
    const H = 212;
    // Beside the "+", on the side where the ghost of the new room stays visible.
    const side = adding && 'side' in adding ? adding.side : null;
    const left = side === null ? at.x - W - 16 : side === 'left' || side === 'right' ? at.x - W / 2 : at.x + 26;
    const top = side === null ? at.y : side === 'left' || side === 'right' ? at.y + 24 : at.y - H / 2;
    return { left: Math.min(Math.max(12, left), Math.max(12, size.w - W - 12)), top: Math.min(Math.max(12, top), Math.max(12, size.h - H - 12)) };
  };

  const toggle = (key: keyof MapView) => onView({ ...view, [key]: !view[key] });
  const homeGroup = selected ? groupOf(selected.level.id) : null;

  return (
    <div
      ref={viewport}
      data-atlas-map="true"
      onPointerDown={onPointerDown}
      onDoubleClick={(e) => {
        const id = (e.target as Element).closest<HTMLElement>('[data-room]')?.dataset.room;
        if (id) onOpen(id);
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative flex-1 min-w-0 min-h-0 overflow-hidden select-none touch-none bg-[#060a17] ${spaceHeld ? 'cursor-grab [&_*]:cursor-grab' : ''}`}
    >
      <div className="absolute left-0 top-0" style={{ transform: `translate(${cam.x}px, ${cam.y}px)` }}>
        {visible.map((r) => (
          <RoomTile
            key={r.level.id}
            room={r}
            col={r.worldCol}
            row={r.worldRow}
            z={z}
            selected={r.level.id === selectedId}
            start={r.level.id === world.startRoomId}
            edited={editedIds.has(r.level.id)}
            names={view.names}
            plan={view.plan}
            color={colors.get(r.level.id) ?? '#5a6da8'}
            drag={drag?.id === r.level.id ? (clashes ? 'clash' : 'ok') : null}
          />
        ))}
        {!far && <Passages links={links} z={z} />}
        {ghost && aim && (
          <div
            className="absolute rounded-[3px] border-2 border-dashed border-[#8affc8] bg-[#8affc8]/8 pointer-events-none"
            style={{ left: ghost.worldCol * z, top: ghost.worldRow * z, width: aim.cols * z, height: aim.rows * z }}
          />
        )}
        {view.route && route && <RouteLine path={route} z={z} />}
      </div>

      {labels.map(({ g, text, x, y, stem }) => (
        <button
          key={g.key}
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => {
            goToChapter(g);
            if (far) onSelect(g.rooms[0].level.id);
          }}
          className={`absolute h-[22px] px-2 rounded-md text-[14px] leading-[22px] font-semibold whitespace-nowrap cursor-pointer hover:bg-[#172144] ${far ? '' : 'bg-[#060a17]/80'}`}
          style={{ left: x, top: y, color: g.color }}
        >
          {text}
          {stem && <span aria-hidden="true" className="absolute left-1/2 w-px opacity-40" style={{ top: stem.y, height: stem.h, background: g.color }} />}
        </button>
      ))}

      {canAdd &&
        !adding &&
        plusSides.map((side) => {
          const at = plusAt(selected, side);
          return (
            <button
              key={side}
              type="button"
              data-atlas-add={side}
              aria-label={`Ajouter une salle ${SIDE_NAMES[side]}`}
              title={`Ajouter une salle ${SIDE_NAMES[side]}`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => startAdding(selected, side)}
              className="absolute w-8 h-8 -ml-4 -mt-4 grid place-items-center rounded-full bg-[#1c2850] text-[#8affc8] ring-1 ring-[#8affc8]/50 hover:bg-[#8affc8] hover:text-[#07131e] cursor-pointer z-20"
              style={{ left: at.x, top: at.y }}
            >
              <Plus className="w-4 h-4" />
            </button>
          );
        })}

      {adding && (
        <ShapeChooser
          key={JSON.stringify(adding)}
          fits={fits}
          preferred={'side' in adding && (adding.side === 'top' || adding.side === 'bottom') ? 'medium' : 'corridor'}
          style={chooserStyle()}
          onAim={setAim}
          onClose={closeAdding}
          onChoose={(shape) => {
            closeAdding();
            if ('side' in adding) onAddBeside(adding.roomId, adding.side, shape);
            else onAddApart(adding.col, adding.row, shape);
          }}
        />
      )}

      <div
        onPointerDown={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        className="absolute right-4 bottom-4 z-30 flex items-center p-1 rounded-xl bg-[#111936]/95 ring-1 ring-[#94aae6]/14"
      >
        <IconButton label="Voir de plus loin" hint="-" onClick={() => camera.zoomBy(1 / 1.35)}>
          <Minus className="w-4 h-4" />
        </IconButton>
        <button
          type="button"
          title="Revenir à une taille lisible"
          onClick={() => (homeGroup && selected ? goToChapter(homeGroup, selected.level.id) : camera.zoomBy(camera.comfortable() / camera.goal.current.z))}
          className="h-9 w-12 rounded-lg text-[12px] tabular-nums text-[#b9c8ee] hover:bg-[#172144] hover:text-white cursor-pointer"
        >
          {Math.max(1, Math.round((z / FULL_Z) * 100))} %
        </button>
        <IconButton label="Voir de plus près" hint="+" onClick={() => camera.zoomBy(1.35)}>
          <Plus className="w-4 h-4" />
        </IconButton>
        <IconButton label="Voir tout le monde" hint="0" onClick={showAll}>
          <Maximize2 className="w-4 h-4" />
        </IconButton>
        <span className="w-px h-5 mx-1 bg-[#94aae6]/18" />
        <IconButton label="Choisir ce que montre la carte" data-opener aria-expanded={viewMenu} on={viewMenu} onClick={() => setViewMenu((v) => !v)}>
          <Rows3 className="w-4 h-4" />
        </IconButton>
        {viewMenu && (
          <Popover label="Ce que montre la carte" onClose={() => setViewMenu(false)} className="absolute right-0 bottom-full mb-2 w-[272px]">
            <MenuItem checked={view.names} onClick={() => toggle('names')}>
              Noms des salles
            </MenuItem>
            <MenuItem checked={view.passages} onClick={() => toggle('passages')}>
              Passages entre les salles
            </MenuItem>
            <MenuItem checked={view.plan} onClick={() => toggle('plan')}>
              Plan simple, sans images
            </MenuItem>
            <MenuItem checked={view.route} onClick={() => toggle('route')}>
              Chemin du départ à la sortie
            </MenuItem>
          </Popover>
        )}
      </div>
    </div>
  );
};
