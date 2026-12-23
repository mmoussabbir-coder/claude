import type { InputState } from './simulation';

export type KeyboardLayout = 'azerty' | 'qwerty';

export type ControlAction =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'jump'
  | 'flip'
  | 'dash'
  | 'hack'
  | 'interact'
  | 'tube'
  | 'freeze'
  | 'slowTime'
  | 'chronoSnap'
  | 'magnetAttract'
  | 'magnetRepel'
  | 'respawn'
  | 'mute'
  | 'map'
  | 'pause';

const KBD_LAYOUT_STORAGE_KEY = 'gravity_protocol_kbd_layout_v1';

export function loadKeyboardLayout(): KeyboardLayout {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(KBD_LAYOUT_STORAGE_KEY);
      if (saved === 'azerty' || saved === 'qwerty') return saved;
    }
  } catch {
    // Ignore storage read errors in headless / restricted contexts
  }
  return 'azerty';
}

export function saveKeyboardLayout(layout: KeyboardLayout): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(KBD_LAYOUT_STORAGE_KEY, layout);
    }
  } catch {
    // Ignore storage quota errors
  }
}

import type { BindableGameAction } from './settings';
import type { Lang } from './i18n';

/**
 * Resolves a DOM KeyboardEvent (code + key) into a semantic game action for either AZERTY (ZQSD / A=Slow)
 * or QWERTY (WASD / Q=Slow), honoring any user-defined key remapping overrides.
 */
export function resolveKeyboardAction(
  code: string,
  key: string,
  layout: KeyboardLayout,
  keyOverrides?: Partial<Record<BindableGameAction, string>>
): ControlAction | null {
  if (keyOverrides) {
    for (const [act, boundCode] of Object.entries(keyOverrides) as Array<[BindableGameAction, string | undefined]>) {
      if (boundCode && boundCode === code) return act;
    }
  }

  const defaultAction = resolveDefaultKeyboardAction(code, key, layout);
  if (
    defaultAction &&
    keyOverrides &&
    (defaultAction as string) in keyOverrides &&
    keyOverrides[defaultAction as BindableGameAction] &&
    keyOverrides[defaultAction as BindableGameAction] !== code
  ) {
    // Always keep Escape as a safe emergency pause fallback so the user cannot lock themselves out of menus.
    if (code === 'Escape') return 'pause';
    return null;
  }
  return defaultAction;
}

function resolveDefaultKeyboardAction(code: string, key: string, layout: KeyboardLayout): ControlAction | null {
  const k = (key || '').toLowerCase();

  if (code === 'ArrowLeft') return 'left';
  if (code === 'ArrowRight') return 'right';
  if (code === 'ArrowUp') return 'up';
  if (code === 'ArrowDown') return 'down';
  if (code === 'Space') return 'jump';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'dash';
  if (code === 'Tab') return 'map';
  if (code === 'Escape' || code === 'KeyP') return 'pause';

  if (layout === 'azerty') {
    // AZERTY directional cluster: Z (up), Q (left), S (down), D (right), A (Slow Time)
    if (k === 'z' || code === 'KeyW') return 'up';
    if (k === 'q' || (code === 'KeyA' && k !== 'a')) return 'left';
    if (k === 's' || code === 'KeyS') return 'down';
    if (k === 'd' || code === 'KeyD') return 'right';
    if (k === 'a' || (code === 'KeyQ' && k !== 'q')) return 'slowTime';
  } else {
    if (code === 'KeyW') return 'up';
    if (code === 'KeyA') return 'left';
    if (code === 'KeyS') return 'down';
    if (code === 'KeyD') return 'right';
    if (code === 'KeyQ') return 'slowTime';
  }

  if (code === 'KeyF' || k === 'f') return 'flip';
  if (code === 'KeyH' || k === 'h') return 'hack';
  if (code === 'KeyC' || k === 'c') return 'interact';
  if (code === 'KeyG' || k === 'g') return 'tube';
  if (code === 'KeyE' || k === 'e') return 'freeze';
  if (code === 'KeyT' || k === 't') return 'chronoSnap';
  if (code === 'KeyX' || k === 'x') return 'magnetAttract';
  if (code === 'KeyV' || k === 'v') return 'magnetRepel';
  if (code === 'KeyR' || k === 'r') return 'respawn';
  if (code === 'KeyM' || k === 'm') return 'mute';

  return null;
}

export interface SplitKeyboardEvent {
  playerIndex: 0 | 1;
  action: ControlAction;
}

/**
 * Splits one physical keyboard cleanly between Player 1 (left side: ZQSD/WASD + Space/C/V + F + ShiftLeft + E + Q)
 * and Player 2 (right side: Arrow keys + K/Numpad0/RShift Jump + L/Slash/Enter/Numpad1 Dash + J/Period/Numpad2 Flip).
 */
export function resolveSplitKeyboardAction(
  code: string,
  key: string,
  layout: KeyboardLayout
): SplitKeyboardEvent | null {
  const k = (key || '').toLowerCase();

  // Global / P1 / P2 pause & map
  if (code === 'Escape') return { playerIndex: 0, action: 'pause' };
  if (code === 'KeyP') return { playerIndex: 1, action: 'pause' };

  // P2: Right side of keyboard (Arrows + K/L/J / Comma/Period/Slash / Right Shift/Ctrl / Numpad / Enter)
  if (code === 'ArrowLeft') return { playerIndex: 1, action: 'left' };
  if (code === 'ArrowRight') return { playerIndex: 1, action: 'right' };
  if (code === 'ArrowUp') return { playerIndex: 1, action: 'up' };
  if (code === 'ArrowDown') return { playerIndex: 1, action: 'down' };
  if (code === 'ShiftRight' || code === 'Numpad0' || code === 'KeyK' || code === 'Comma') {
    return { playerIndex: 1, action: 'jump' };
  }
  if (code === 'Slash' || code === 'ControlRight' || code === 'Numpad1' || code === 'NumpadEnter' || code === 'KeyL' || code === 'Enter') {
    return { playerIndex: 1, action: 'dash' };
  }
  if (code === 'Period' || code === 'Numpad2' || code === 'KeyJ' || code === 'Semicolon') {
    return { playerIndex: 1, action: 'flip' };
  }
  if (code === 'KeyI' || code === 'Numpad3') return { playerIndex: 1, action: 'interact' };
  if (code === 'KeyU' || code === 'Numpad4') return { playerIndex: 1, action: 'hack' };
  if (code === 'KeyO' || code === 'Numpad5') return { playerIndex: 1, action: 'respawn' };

  // P1: Left side of keyboard (ZQSD/WASD + Space/G + ShiftLeft/C/V + F + H)
  if (layout === 'azerty') {
    if (k === 'z' || code === 'KeyW') return { playerIndex: 0, action: 'up' };
    if (k === 'q' || (code === 'KeyA' && k !== 'a')) return { playerIndex: 0, action: 'left' };
    if (k === 's' || code === 'KeyS') return { playerIndex: 0, action: 'down' };
    if (k === 'd' || code === 'KeyD') return { playerIndex: 0, action: 'right' };
    if (k === 'a' || (code === 'KeyQ' && k !== 'q')) return { playerIndex: 0, action: 'slowTime' };
  } else {
    if (code === 'KeyW') return { playerIndex: 0, action: 'up' };
    if (code === 'KeyA') return { playerIndex: 0, action: 'left' };
    if (code === 'KeyS') return { playerIndex: 0, action: 'down' };
    if (code === 'KeyD') return { playerIndex: 0, action: 'right' };
    if (code === 'KeyQ') return { playerIndex: 0, action: 'slowTime' };
  }

  if (code === 'Space' || code === 'KeyG') return { playerIndex: 0, action: 'jump' };
  if (code === 'ShiftLeft' || code === 'KeyC' || code === 'KeyV') return { playerIndex: 0, action: 'dash' };
  if (code === 'KeyF' || k === 'f') return { playerIndex: 0, action: 'flip' };
  if (code === 'KeyH' || k === 'h') return { playerIndex: 0, action: 'hack' };
  if (code === 'KeyE' || k === 'e') return { playerIndex: 0, action: 'freeze' };
  if (code === 'KeyR' || k === 'r') return { playerIndex: 0, action: 'interact' };

  return null;
}

export function defaultKeyLabel(action: BindableGameAction, layout: KeyboardLayout, lang: Lang): string {
  const isFr = lang === 'fr';
  switch (action) {
    case 'left': return layout === 'azerty' ? 'Q / ←' : 'A / ←';
    case 'right': return 'D / →';
    case 'up': return layout === 'azerty' ? 'Z / ↑' : 'W / ↑';
    case 'down': return 'S / ↓';
    case 'jump': return isFr ? 'Espace' : 'Space';
    case 'dash': return isFr ? 'Maj' : 'Shift';
    case 'flip': return 'F';
    case 'interact': return 'C';
    case 'respawn': return 'R';
    case 'map': return 'Tab';
    case 'pause': return isFr ? 'Échap / P' : 'Esc / P';
    case 'mute': return 'M';
  }
}

export function formatKeyCode(code: string, lang: Lang): string {
  const isFr = lang === 'fr';
  if (code === 'Space') return isFr ? 'Espace' : 'Space';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return isFr ? 'Maj' : 'Shift';
  if (code === 'Escape') return isFr ? 'Échap' : 'Esc';
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code === 'ControlLeft' || code === 'ControlRight') return 'Ctrl';
  if (code === 'AltLeft' || code === 'AltRight') return 'Alt';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code;
}

export interface GamepadEdgeState {
  jump: boolean;
  dash: boolean;
  flip: boolean;
  hack: boolean;
  interact: boolean;
  tube: boolean;
  freeze: boolean;
  slowTime: boolean;
  chronoSnap: boolean;
  respawn: boolean;
  map: boolean;
  pause: boolean;
  /** Menus: the bottom face button (A / ✕ / Nintendo B) and the right one (B / ○ / Nintendo A). */
  confirm: boolean;
  back: boolean;
}

/**
 * Which button does what.
 * - precision (the campaign): A jump, X dash, B gravity; RT dash and LT gravity as well, so either
 *   thumb or the triggers can play. Y talks to things.
 * - classic (the older sandbox modes, with tubes, hacking, freeze…): the original layout.
 */
export type GamepadScheme = 'precision' | 'classic';

/** Face-button family, for showing the right symbols. */
export type PadFamily = 'xbox' | 'playstation' | 'nintendo';

export interface GamepadPollResult {
  connectedName: string | null;
  family: PadFamily;
  held: InputState;
  edges: GamepadEdgeState;
  nextButtons: boolean[];
  /** Any button or stick moved this frame (to know which device the player is using). */
  active: boolean;
}

export interface GamepadLike {
  connected: boolean;
  id: string;
  axes: ReadonlyArray<number>;
  buttons: ReadonlyArray<{ pressed: boolean; value: number }>;
}

const EMPTY_EDGES: GamepadEdgeState = {
  jump: false,
  dash: false,
  flip: false,
  hack: false,
  interact: false,
  tube: false,
  freeze: false,
  slowTime: false,
  chronoSnap: false,
  respawn: false,
  map: false,
  pause: false,
  confirm: false,
  back: false,
};

/** Guesses the controller family from its id (vendor ids 054c Sony, 057e Nintendo). */
export function padFamilyOf(id: string): PadFamily {
  const s = id.toLowerCase();
  if (/054c|playstation|dualsense|dualshock|ps4|ps5/.test(s)) return 'playstation';
  if (/057e|nintendo|switch|joy-con|pro controller/.test(s)) return 'nintendo';
  return 'xbox';
}

/** The symbol printed on a face button: bottom, right, left, top (standard mapping 0..3). */
export function faceButtonLabel(family: PadFamily, face: 'bottom' | 'right' | 'left' | 'top'): string {
  const i = { bottom: 0, right: 1, left: 2, top: 3 }[face];
  if (family === 'playstation') return ['✕', '○', '□', '△'][i];
  if (family === 'nintendo') return ['B', 'A', 'Y', 'X'][i];
  return ['A', 'B', 'X', 'Y'][i];
}

/** The symbol on a shoulder button or trigger, for the HUD. */
export function shoulderLabel(family: PadFamily, which: 'lb' | 'rb' | 'lt' | 'rt'): string {
  const i = { lb: 0, rb: 1, lt: 2, rt: 3 }[which];
  if (family === 'playstation') return ['L1', 'R1', 'L2', 'R2'][i];
  if (family === 'nintendo') return ['L', 'R', 'ZL', 'ZR'][i];
  return ['LB', 'RB', 'LT', 'RT'][i];
}

/** What the HUD prints on an ability's key cap when the player is on a controller. */
export function padKeyCap(
  family: PadFamily,
  scheme: GamepadScheme,
  action: 'flip' | 'dash' | 'freeze' | 'slowTime' | 'hack'
): string {
  if (scheme === 'precision') {
    if (action === 'flip') return faceButtonLabel(family, 'right');
    if (action === 'dash') return faceButtonLabel(family, 'left');
  }
  switch (action) {
    case 'flip':
      return faceButtonLabel(family, 'left');
    case 'dash':
      return shoulderLabel(family, 'rt');
    case 'freeze':
      return shoulderLabel(family, 'lb');
    case 'slowTime':
      return shoulderLabel(family, 'rb');
    default:
      return shoulderLabel(family, 'lt');
  }
}

/** A room's hint names keys (F, E, C): on a controller it names the buttons instead. */
export function hintForPad(hint: string, family: PadFamily, scheme: GamepadScheme): string {
  const cap: Record<string, string> = {
    F: padKeyCap(family, scheme, 'flip'),
    E: padKeyCap(family, scheme, 'freeze'),
    C: faceButtonLabel(family, scheme === 'precision' ? 'top' : 'right'),
  };
  return hint.replace(/(?<![\p{L}’'])[FEC](?![\p{L}’'])/gu, (k) => cap[k]);
}

export function padButtonIndexLabel(family: PadFamily, idx: number): string {
  switch (idx) {
    case 0: return faceButtonLabel(family, 'bottom');
    case 1: return faceButtonLabel(family, 'right');
    case 2: return faceButtonLabel(family, 'left');
    case 3: return faceButtonLabel(family, 'top');
    case 4: return shoulderLabel(family, 'lb');
    case 5: return shoulderLabel(family, 'rb');
    case 6: return shoulderLabel(family, 'lt');
    case 7: return shoulderLabel(family, 'rt');
    case 8: return 'View';
    case 9: return 'Menu';
    case 10: return 'L3';
    case 11: return 'R3';
    case 12: return 'D-Up';
    case 13: return 'D-Down';
    case 14: return 'D-Left';
    case 15: return 'D-Right';
    default: return `B${idx}`;
  }
}

export function defaultPadButtonIndex(action: BindableGameAction, scheme: GamepadScheme): number | null {
  const precision = scheme === 'precision';
  switch (action) {
    case 'left': return 14;
    case 'right': return 15;
    case 'up': return 12;
    case 'down': return 13;
    case 'jump': return 0;
    case 'dash': return precision ? 2 : 7;
    case 'flip': return precision ? 1 : 2;
    case 'interact': return precision ? 3 : 1;
    case 'respawn': return 10;
    case 'map': return 8;
    case 'pause': return 9;
    case 'mute': return null;
  }
}

/**
 * Evaluates a standard W3C Gamepad snapshot against previous frame button states
 * to emit clean held InputState + rising-edge action triggers, honoring custom button overrides.
 */
export function evaluateGamepadSnapshot(
  pad: GamepadLike | null | undefined,
  prevButtons: ReadonlyArray<boolean>,
  scheme: GamepadScheme = 'classic',
  padOverrides?: Partial<Record<BindableGameAction, number>>
): GamepadPollResult & { justPressedIndices: number[] } {
  if (!pad || !pad.connected) {
    return {
      connectedName: null,
      family: 'xbox',
      held: {
        left: false,
        right: false,
        up: false,
        down: false,
        jumpHeld: false,
        dashHeld: false,
        magnetAttract: false,
        magnetRepel: false,
      },
      edges: { ...EMPTY_EDGES },
      nextButtons: [],
      active: false,
      justPressedIndices: [],
    };
  }

  const isDown = (idx: number, analogThreshold = 0.45): boolean => {
    const b = pad.buttons[idx];
    if (!b) return false;
    return Boolean(b.pressed || b.value > analogThreshold);
  };

  const curButtons: boolean[] = [];
  const justPressedIndices: number[] = [];
  for (let i = 0; i < 16; i++) {
    const d = isDown(i);
    curButtons.push(d);
    if (d && !prevButtons[i]) justPressedIndices.push(i);
  }
  const justPressed = (idx: number): boolean => Boolean(curButtons[idx] && !prevButtons[idx]);

  const lx = pad.axes[0] ?? 0;
  const ly = pad.axes[1] ?? 0;
  const rx = pad.axes[2] ?? 0;
  // Stick: a radial dead zone, then 8 directions (diagonals open over a 45° wedge each), so a slightly
  // off-centre push does not read as a diagonal dash.
  const mag = Math.hypot(lx, ly);
  let sl = false;
  let sr = false;
  let su = false;
  let sd = false;
  if (mag > 0.3) {
    const ang = Math.atan2(ly, lx); // 0 = right, +π/2 = down
    const oct = Math.round(ang / (Math.PI / 4));
    sr = oct === 0 || oct === 1 || oct === -1;
    sd = oct === 1 || oct === 2 || oct === 3;
    sl = oct === 3 || oct === 4 || oct === -4 || oct === -3;
    su = oct === -1 || oct === -2 || oct === -3;
  }

  const precision = scheme === 'precision';
  const btnHeld = (act: BindableGameAction, fallback: boolean): boolean => {
    const idx = padOverrides?.[act];
    return typeof idx === 'number' && idx >= 0 && idx < 16 ? Boolean(curButtons[idx]) : fallback;
  };
  const btnEdge = (act: BindableGameAction, fallback: boolean): boolean => {
    const idx = padOverrides?.[act];
    return typeof idx === 'number' && idx >= 0 && idx < 16 ? justPressed(idx) : fallback;
  };

  const held: InputState = {
    left: sl || btnHeld('left', curButtons[14]),
    right: sr || btnHeld('right', curButtons[15]),
    up: su || btnHeld('up', curButtons[12]),
    down: sd || btnHeld('down', curButtons[13]),
    jumpHeld: btnHeld('jump', curButtons[0]),
    dashHeld: btnHeld('dash', precision ? curButtons[2] || curButtons[7] : curButtons[7]),
    magnetAttract: !precision && rx < -0.45,
    magnetRepel: !precision && rx > 0.45,
  };

  const edges: GamepadEdgeState = precision
    ? {
        ...EMPTY_EDGES,
        jump: btnEdge('jump', justPressed(0)), // A / ✕
        dash: btnEdge('dash', justPressed(2) || justPressed(7)), // X / □, RT / R2
        flip: btnEdge('flip', justPressed(1) || justPressed(6)), // B / ○, LT / L2
        interact: btnEdge('interact', justPressed(3) || justPressed(5)), // Y / △, RB / R1 (the grapple)
        freeze: justPressed(4), // LB / L1
        respawn: btnEdge('respawn', justPressed(10)), // L3
        map: btnEdge('map', justPressed(8)), // View / Select / Share
        pause: btnEdge('pause', justPressed(9)), // Menu / Start / Options
      }
    : {
        ...EMPTY_EDGES,
        jump: btnEdge('jump', justPressed(0)), // A / Cross
        interact: btnEdge('interact', justPressed(1)), // B / Circle
        flip: btnEdge('flip', justPressed(2)), // X / Square
        tube: justPressed(3), // Y / Triangle
        freeze: justPressed(4), // LB / L1
        slowTime: justPressed(5), // RB / R1
        hack: justPressed(6), // LT / L2
        dash: btnEdge('dash', justPressed(7)), // RT / R2
        map: btnEdge('map', justPressed(8)), // View / Select / Share
        pause: btnEdge('pause', justPressed(9)), // Menu / Start / Options
        respawn: btnEdge('respawn', justPressed(10)), // L3
        chronoSnap: justPressed(11), // R3
      };
  edges.confirm = justPressed(0);
  edges.back = justPressed(1);

  let active = mag > 0.3;
  for (let i = 0; i < curButtons.length && !active; i++) if (curButtons[i]) active = true;

  return {
    connectedName: pad.id || 'Manette Standard',
    family: padFamilyOf(pad.id || ''),
    held,
    edges,
    nextButtons: curButtons,
    active,
    justPressedIndices,
  };
}

function safeGetGamepads(): ReadonlyArray<GamepadLike | null | undefined> {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return [];
  try {
    return navigator.getGamepads() ?? [];
  } catch {
    return [];
  }
}

function firstConnectedPad(): (GamepadLike & { vibrationActuator?: unknown }) | null {
  const pads = safeGetGamepads();
  for (let i = 0; i < pads.length; i++) {
    const p = pads[i];
    if (p && p.connected) return p as GamepadLike & { vibrationActuator?: unknown };
  }
  return null;
}

export function pollBrowserGamepad(
  prevButtons: ReadonlyArray<boolean>,
  scheme: GamepadScheme = 'classic',
  padOverrides?: Partial<Record<BindableGameAction, number>>
): GamepadPollResult & { justPressedIndices: number[] } {
  return evaluateGamepadSnapshot(firstConnectedPad(), prevButtons, scheme, padOverrides);
}

export interface MultiGamepadPollResult {
  padIndex: number;
  connectedName: string;
  family: PadFamily;
  held: InputState;
  edges: GamepadEdgeState;
  nextButtons: boolean[];
  active: boolean;
  justPressedIndices: number[];
}

export function evaluateAllGamepads(
  pads: ReadonlyArray<GamepadLike | null | undefined>,
  prevButtonsByPad: Record<number, boolean[]>,
  scheme: GamepadScheme = 'classic',
  padOverrides?: Partial<Record<BindableGameAction, number>>
): MultiGamepadPollResult[] {
  const out: MultiGamepadPollResult[] = [];
  for (let i = 0; i < pads.length; i++) {
    const p = pads[i];
    if (!p || !p.connected) continue;
    const prev = prevButtonsByPad[i] ?? [];
    const res = evaluateGamepadSnapshot(p, prev, scheme, padOverrides);
    if (res.connectedName) {
      out.push({
        padIndex: i,
        connectedName: res.connectedName,
        family: res.family,
        held: res.held,
        edges: res.edges,
        nextButtons: res.nextButtons,
        active: res.active,
        justPressedIndices: res.justPressedIndices,
      });
    }
  }
  return out;
}

export function pollAllBrowserGamepads(
  prevButtonsByPad: Record<number, boolean[]>,
  scheme: GamepadScheme = 'classic',
  padOverrides?: Partial<Record<BindableGameAction, number>>
): MultiGamepadPollResult[] {
  return evaluateAllGamepads(safeGetGamepads(), prevButtonsByPad, scheme, padOverrides);
}

/** Controller rumble for a game event (see GameSimulation.haptic). Strength 0..1 per motor. */
const RUMBLE: Record<string, { ms: number; weak: number; strong: number }> = {
  dash: { ms: 55, weak: 0.32, strong: 0.08 },
  bounce: { ms: 90, weak: 0.4, strong: 0.28 },
  land: { ms: 75, weak: 0.1, strong: 0.42 },
  flip: { ms: 70, weak: 0.3, strong: 0.14 },
  turn: { ms: 60, weak: 0.32, strong: 0.2 },
  dashDenied: { ms: 40, weak: 0.16, strong: 0 },
  crystal: { ms: 45, weak: 0.28, strong: 0 },
  death: { ms: 240, weak: 0.55, strong: 0.85 },
};

/** Plays the strongest of this frame's rumble cues on the controller, if it can rumble. */
export function rumbleForHaptics(kinds: ReadonlyArray<string>, padIndex?: number): void {
  let best: { ms: number; weak: number; strong: number } | null = null;
  for (const k of kinds) {
    const r = RUMBLE[k];
    if (r && (!best || r.weak + r.strong > best.weak + best.strong)) best = r;
  }
  if (!best) return;
  let pad: (GamepadLike & { vibrationActuator?: unknown }) | null = null;
  if (padIndex !== undefined) {
    const pads = safeGetGamepads();
    const candidate = pads[padIndex];
    if (candidate && candidate.connected) pad = candidate as GamepadLike & { vibrationActuator?: unknown };
  }
  if (!pad) pad = firstConnectedPad();
  const act = pad?.vibrationActuator as
    | { playEffect?: (type: string, params: Record<string, number>) => Promise<unknown> }
    | undefined;
  if (!act?.playEffect) return;
  act
    .playEffect('dual-rumble', { startDelay: 0, duration: best.ms, weakMagnitude: best.weak, strongMagnitude: best.strong })
    .catch(() => {});
}
export function mergeControlInputs(kbd: InputState, pad: InputState): InputState {
  return {
    left: kbd.left || pad.left,
    right: kbd.right || pad.right,
    up: kbd.up || pad.up,
    down: kbd.down || pad.down,
    jumpHeld: Boolean(kbd.jumpHeld || pad.jumpHeld),
    dashHeld: Boolean(kbd.dashHeld || pad.dashHeld),
    magnetAttract: Boolean(kbd.magnetAttract || pad.magnetAttract),
    magnetRepel: Boolean(kbd.magnetRepel || pad.magnetRepel),
  };
}

export type InputDeviceChoice =
  | { kind: 'kbd_p1' }
  | { kind: 'kbd_p2' }
  | { kind: 'pad'; padIndex: number };

export type SoloInputMode =
  | { kind: 'auto' }
  | { kind: 'kbd' }
  | { kind: 'pad'; padIndex: number };

export function deviceKey(d: InputDeviceChoice | { inputKind: string; padIndex?: number }): string {
  if ('kind' in d) {
    return d.kind === 'pad' ? `pad:${d.padIndex}` : d.kind;
  }
  return d.inputKind === 'pad' ? `pad:${d.padIndex ?? 0}` : d.inputKind;
}

export function sameInputDevice(
  slot: { inputKind: string; padIndex?: number },
  device: InputDeviceChoice
): boolean {
  if (device.kind === 'pad') {
    return slot.inputKind === 'pad' && (slot.padIndex ?? 0) === device.padIndex;
  }
  return slot.inputKind === device.kind;
}

/**
 * Reassigns `slots[slotIdx]` to `target` device.
 * If another player already owns `target`, the two players automatically SWAP devices
 * so no controller is ever duplicated or lost mid-game!
 */
export function assignPlayerInputDevice<
  T extends { inputKind: 'kbd_solo' | 'kbd_p1' | 'kbd_p2' | 'pad'; padIndex?: number }
>(slots: readonly T[], slotIdx: number, target: InputDeviceChoice): T[] {
  if (slotIdx < 0 || slotIdx >= slots.length) return slots.map((s) => ({ ...s }));
  const next = slots.map((s) => ({ ...s }));
  const cur = next[slotIdx];
  const otherIdx = next.findIndex((s, i) => i !== slotIdx && sameInputDevice(s, target));
  const prevKind = cur.inputKind === 'kbd_solo' ? 'kbd_p1' : cur.inputKind;
  const prevPad = cur.padIndex;

  if (target.kind === 'pad') {
    cur.inputKind = 'pad';
    cur.padIndex = target.padIndex;
  } else {
    cur.inputKind = target.kind;
    delete cur.padIndex;
  }

  if (otherIdx >= 0) {
    const other = next[otherIdx];
    other.inputKind = prevKind;
    if (prevKind === 'pad') other.padIndex = prevPad ?? 0;
    else delete other.padIndex;
  }
  return next;
}

/** Swaps the input devices (keyboard / gamepad) between two player slots without moving characters or colors. */
export function swapPlayerInputDevices<
  T extends { inputKind: 'kbd_solo' | 'kbd_p1' | 'kbd_p2' | 'pad'; padIndex?: number }
>(slots: readonly T[], idxA: number, idxB: number): T[] {
  if (idxA === idxB || idxA < 0 || idxB < 0 || idxA >= slots.length || idxB >= slots.length) {
    return slots.map((s) => ({ ...s }));
  }
  const next = slots.map((s) => ({ ...s }));
  const aKind = next[idxA].inputKind;
  const aPad = next[idxA].padIndex;
  const bKind = next[idxB].inputKind;
  const bPad = next[idxB].padIndex;
  next[idxA].inputKind = bKind;
  if (bKind === 'pad') next[idxA].padIndex = bPad ?? 0;
  else delete next[idxA].padIndex;
  next[idxB].inputKind = aKind;
  if (aKind === 'pad') next[idxB].padIndex = aPad ?? 0;
  else delete next[idxB].padIndex;
  return next;
}

/** Builds the complete list of selectable input devices (left/right keyboard + all connected/assigned gamepads). */
export function listInputDeviceChoices(
  slots: ReadonlyArray<{ inputKind: string; padIndex?: number }>,
  connectedPadIndices: ReadonlyArray<number>
): InputDeviceChoice[] {
  const padSet = new Set<number>();
  for (const idx of connectedPadIndices) padSet.add(idx);
  for (const s of slots) {
    if (s.inputKind === 'pad' && typeof s.padIndex === 'number') padSet.add(s.padIndex);
  }
  const pads = [...padSet].sort((a, b) => a - b);
  return [
    { kind: 'kbd_p1' },
    { kind: 'kbd_p2' },
    ...pads.map((padIndex): InputDeviceChoice => ({ kind: 'pad', padIndex })),
  ];
}

