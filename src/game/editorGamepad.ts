import { faceButtonLabel, padFamilyOf, shoulderLabel, type GamepadLike, type PadFamily } from './controls';
import type { EditorTool } from './types';

export const EDITOR_TOOL_ORDER: ReadonlyArray<EditorTool> = [
  'brush',
  'erase',
  'rect',
  'fill',
  'select',
  'rotate',
  'eyedropper',
];

export type EditorPadMode = 'canvas' | 'hub' | 'menu';

export type EditorHubTab = 'blocks' | 'tools' | 'worlds' | 'settings';

export const EDITOR_HUB_TABS: ReadonlyArray<EditorHubTab> = [
  'blocks',
  'tools',
  'worlds',
  'settings',
];

export interface EditorPadInput {
  connected: boolean;
  name: string | null;
  family: PadFamily;
  /** Left stick normalized axes (-1..1). */
  lx: number;
  ly: number;
  /** Right stick normalized axes (-1..1). */
  rx: number;
  ry: number;
  dpadUp: boolean;
  dpadDown: boolean;
  dpadLeft: boolean;
  dpadRight: boolean;
  paintHeld: boolean;
  paintEdge: boolean;
  eraseHeld: boolean;
  eraseEdge: boolean;
  rotateEdge: boolean;
  toolCycleEdge: boolean;
  prevItemEdge: boolean;
  nextItemEdge: boolean;
  undoEdge: boolean;
  redoEdge: boolean;
  zoomCycleEdge: boolean;
  eyedropEdge: boolean;
  toggleModeEdge: boolean;
  playtestEdge: boolean;
  /** True when any button or stick crossed its threshold this frame. */
  active: boolean;
  nextButtons: boolean[];
}

export interface EditorPadHintLabels {
  paint: string;
  erase: string;
  rotate: string;
  palette: string;
  prevTool: string;
  nextTool: string;
  undo: string;
  redo: string;
  hub: string;
  play: string;
}

const STICK_DEADZONE = 0.22;
const DPAD_FIRST_REPEAT_MS = 230;
const DPAD_REPEAT_MS = 68;
const CURSOR_SPEED_TILES_PER_SEC = 16;
const PAN_SPEED_PX_PER_SEC = 680;

const EMPTY_INPUT: EditorPadInput = {
  connected: false,
  name: null,
  family: 'xbox',
  lx: 0,
  ly: 0,
  rx: 0,
  ry: 0,
  dpadUp: false,
  dpadDown: false,
  dpadLeft: false,
  dpadRight: false,
  paintHeld: false,
  paintEdge: false,
  eraseHeld: false,
  eraseEdge: false,
  rotateEdge: false,
  toolCycleEdge: false,
  prevItemEdge: false,
  nextItemEdge: false,
  undoEdge: false,
  redoEdge: false,
  zoomCycleEdge: false,
  eyedropEdge: false,
  toggleModeEdge: false,
  playtestEdge: false,
  active: false,
  nextButtons: [],
};

function applyDeadzone(v: number, dz = STICK_DEADZONE): number {
  const abs = Math.abs(v);
  if (abs <= dz) return 0;
  const scaled = (abs - dz) / (1 - dz);
  return Math.sign(v) * Math.min(1, scaled * scaled * 0.55 + scaled * 0.45);
}

/** Pure W3C Gamepad snapshot decoder tailored for the Level Editor. */
export function evaluateEditorGamepadSnapshot(
  pad: GamepadLike | null | undefined,
  prevButtons: ReadonlyArray<boolean>
): EditorPadInput {
  if (!pad || !pad.connected) return EMPTY_INPUT;

  const isDown = (idx: number, threshold = 0.45): boolean => {
    const b = pad.buttons[idx];
    if (!b) return false;
    return Boolean(b.pressed || b.value > threshold);
  };

  const nextButtons: boolean[] = [];
  for (let i = 0; i < 16; i++) {
    nextButtons.push(isDown(i, i === 6 || i === 7 ? 0.35 : 0.45));
  }
  const edge = (idx: number): boolean => Boolean(nextButtons[idx] && !prevButtons[idx]);

  const lx = applyDeadzone(pad.axes[0] ?? 0);
  const ly = applyDeadzone(pad.axes[1] ?? 0);
  const rx = applyDeadzone(pad.axes[2] ?? 0);
  const ry = applyDeadzone(pad.axes[3] ?? 0);

  let anyBtn = false;
  for (let i = 0; i < nextButtons.length; i++) {
    if (nextButtons[i]) {
      anyBtn = true;
      break;
    }
  }

  return {
    connected: true,
    name: pad.id || 'Controller',
    family: padFamilyOf(pad.id || ''),
    lx,
    ly,
    rx,
    ry,
    dpadUp: nextButtons[12],
    dpadDown: nextButtons[13],
    dpadLeft: nextButtons[14],
    dpadRight: nextButtons[15],
    paintHeld: nextButtons[0],
    paintEdge: edge(0),
    eraseHeld: nextButtons[1],
    eraseEdge: edge(1),
    rotateEdge: edge(2),
    toolCycleEdge: edge(3),
    prevItemEdge: edge(4),
    nextItemEdge: edge(5),
    undoEdge: edge(6),
    redoEdge: edge(7),
    toggleModeEdge: edge(8),
    playtestEdge: edge(9),
    zoomCycleEdge: edge(10),
    eyedropEdge: edge(11),
    active: anyBtn || lx !== 0 || ly !== 0 || rx !== 0 || ry !== 0,
    nextButtons,
  };
}

export function pollBrowserEditorGamepad(prevButtons: ReadonlyArray<boolean>): EditorPadInput {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return EMPTY_INPUT;
  try {
    const pads = navigator.getGamepads() ?? [];
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (p && p.connected) return evaluateEditorGamepadSnapshot(p, prevButtons);
    }
  } catch {
    // Ignore restricted environments
  }
  return EMPTY_INPUT;
}

export function cycleEditorTool(current: EditorTool, step = 1): EditorTool {
  const idx = EDITOR_TOOL_ORDER.indexOf(current);
  const start = idx >= 0 ? idx : 0;
  return EDITOR_TOOL_ORDER[(start + step + EDITOR_TOOL_ORDER.length) % EDITOR_TOOL_ORDER.length];
}

export function cyclePaletteIndex(currentIdx: number, length: number, step: number): number {
  if (length <= 0) return 0;
  const start = currentIdx >= 0 ? currentIdx : 0;
  return ((start + step) % length + length) % length;
}

export function cycleHubTab(current: EditorHubTab, step = 1): EditorHubTab {
  const idx = EDITOR_HUB_TABS.indexOf(current);
  const start = idx >= 0 ? idx : 0;
  return EDITOR_HUB_TABS[(start + step + EDITOR_HUB_TABS.length) % EDITOR_HUB_TABS.length];
}

export function nextEditorZoom(currentZoom: number, fitZoom: number): number {
  const clampedFit = Math.max(0.45, Math.min(1.5, Number(fitZoom.toFixed(2))));
  const stops = [clampedFit, 0.95, 1.3];
  const next = stops.find((z) => z > currentZoom + 0.08);
  return next ?? clampedFit;
}

export function editorPadHintLabels(family: PadFamily): EditorPadHintLabels {
  return {
    paint: faceButtonLabel(family, 'bottom'),
    erase: faceButtonLabel(family, 'right'),
    rotate: faceButtonLabel(family, 'left'),
    palette: faceButtonLabel(family, 'top'),
    prevTool: shoulderLabel(family, 'lb'),
    nextTool: shoulderLabel(family, 'rb'),
    undo: shoulderLabel(family, 'lt'),
    redo: shoulderLabel(family, 'rt'),
    hub: family === 'playstation' ? 'Share' : family === 'nintendo' ? '−' : 'View',
    play: family === 'playstation' ? 'Options' : family === 'nintendo' ? '+' : 'Menu',
  };
}

/** Ensures the tile cursor stays comfortably inside the visible viewport with a margin. */
export function computeAutoPan(
  cursorCol: number,
  cursorRow: number,
  tileSize: number,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  zoom: number
): { camX: number; camY: number } {
  if (viewW <= 0 || viewH <= 0 || zoom <= 0) return { camX, camY };
  const visW = viewW / zoom;
  const visH = viewH / zoom;
  const marginX = Math.min(tileSize * 2.2, visW * 0.22);
  const marginY = Math.min(tileSize * 2.2, visH * 0.22);
  const cx = (cursorCol + 0.5) * tileSize;
  const cy = (cursorRow + 0.5) * tileSize;

  let nextX = camX;
  let nextY = camY;
  if (cx < nextX + marginX) nextX = cx - marginX;
  else if (cx > nextX + visW - marginX) nextX = cx - (visW - marginX);

  if (cy < nextY + marginY) nextY = cy - marginY;
  else if (cy > nextY + visH - marginY) nextY = cy - (visH - marginY);

  return { camX: nextX, camY: nextY };
}

/**
 * Stateful cursor & repeat-step controller for editing tiles with a gamepad.
 * Keeps float coordinates for silky Left Stick sweeping and exact integer cell snapping.
 */
export class EditorPadCursor {
  fx = 2;
  fy = 2;
  private heldDpadKey = '';
  private nextRepeatAt = 0;

  syncCell(col: number, row: number): void {
    this.fx = col;
    this.fy = row;
  }

  getCell(cols: number, rows: number): { col: number; row: number } {
    return {
      col: Math.max(0, Math.min(Math.max(0, cols - 1), Math.round(this.fx))),
      row: Math.max(0, Math.min(Math.max(0, rows - 1), Math.round(this.fy))),
    };
  }

  /** Advances cursor and returns integer cell + whether it moved or right-stick camera pan delta. */
  step(
    input: EditorPadInput,
    dtSec: number,
    nowMs: number,
    cols: number,
    rows: number,
    zoom: number
  ): { col: number; row: number; moved: boolean; panDx: number; panDy: number } {
    const prev = this.getCell(cols, rows);
    let moved = false;

    const dxDpad = (input.dpadRight ? 1 : 0) - (input.dpadLeft ? 1 : 0);
    const dyDpad = (input.dpadDown ? 1 : 0) - (input.dpadUp ? 1 : 0);
    const key = `${dxDpad},${dyDpad}`;

    if (dxDpad !== 0 || dyDpad !== 0) {
      let fire = false;
      if (key !== this.heldDpadKey) {
        this.heldDpadKey = key;
        fire = true;
        this.nextRepeatAt = nowMs + DPAD_FIRST_REPEAT_MS;
      } else if (nowMs >= this.nextRepeatAt) {
        fire = true;
        this.nextRepeatAt = nowMs + DPAD_REPEAT_MS;
      }
      if (fire) {
        this.fx = Math.max(0, Math.min(cols - 1, Math.round(this.fx) + dxDpad));
        this.fy = Math.max(0, Math.min(rows - 1, Math.round(this.fy) + dyDpad));
      }
    } else {
      this.heldDpadKey = '';
    }

    if (input.lx !== 0 || input.ly !== 0) {
      const clampedDt = Math.max(0, Math.min(0.1, dtSec));
      this.fx = Math.max(0, Math.min(cols - 1, this.fx + input.lx * CURSOR_SPEED_TILES_PER_SEC * clampedDt));
      this.fy = Math.max(0, Math.min(rows - 1, this.fy + input.ly * CURSOR_SPEED_TILES_PER_SEC * clampedDt));
    }

    const next = this.getCell(cols, rows);
    if (next.col !== prev.col || next.row !== prev.row) {
      moved = true;
    }

    const safeZoom = Math.max(0.4, zoom);
    const panDt = Math.max(0, Math.min(0.1, dtSec));
    const panDx = input.rx * (PAN_SPEED_PX_PER_SEC / safeZoom) * panDt;
    const panDy = input.ry * (PAN_SPEED_PX_PER_SEC / safeZoom) * panDt;

    return { col: next.col, row: next.row, moved, panDx, panDy };
  }
}
