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

/**
 * Resolves a DOM KeyboardEvent (code + key) into a semantic game action for either AZERTY (ZQSD / A=Slow)
 * or QWERTY (WASD / Q=Slow). Supports physical AZERTY scan-codes AND logical printed letters seamlessly.
 */
export function resolveKeyboardAction(code: string, key: string, layout: KeyboardLayout): ControlAction | null {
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

/**
 * Evaluates a standard W3C Gamepad snapshot against previous frame button states
 * to emit clean held InputState + rising-edge action triggers.
 */
export function evaluateGamepadSnapshot(
  pad: GamepadLike | null | undefined,
  prevButtons: ReadonlyArray<boolean>,
  scheme: GamepadScheme = 'classic'
): GamepadPollResult {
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
    };
  }

  const isDown = (idx: number, analogThreshold = 0.45): boolean => {
    const b = pad.buttons[idx];
    if (!b) return false;
    return Boolean(b.pressed || b.value > analogThreshold);
  };

  const curButtons: boolean[] = [];
  for (let i = 0; i < 16; i++) {
    curButtons.push(isDown(i));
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
  const held: InputState = {
    left: sl || curButtons[14],
    right: sr || curButtons[15],
    up: su || curButtons[12],
    down: sd || curButtons[13],
    jumpHeld: curButtons[0],
    dashHeld: precision ? curButtons[2] || curButtons[7] : curButtons[7],
    magnetAttract: !precision && rx < -0.45,
    magnetRepel: !precision && rx > 0.45,
  };

  const edges: GamepadEdgeState = precision
    ? {
        ...EMPTY_EDGES,
        jump: justPressed(0), // A / ✕
        dash: justPressed(2) || justPressed(7), // X / □, RT / R2
        flip: justPressed(1) || justPressed(6), // B / ○, LT / L2
        interact: justPressed(3), // Y / △
        respawn: justPressed(10), // L3
        map: justPressed(8), // View / Select / Share
        pause: justPressed(9), // Menu / Start / Options
      }
    : {
        ...EMPTY_EDGES,
        jump: justPressed(0), // A / Cross
        interact: justPressed(1), // B / Circle
        flip: justPressed(2), // X / Square
        tube: justPressed(3), // Y / Triangle
        freeze: justPressed(4), // LB / L1
        slowTime: justPressed(5), // RB / R1
        hack: justPressed(6), // LT / L2
        dash: justPressed(7), // RT / R2
        map: justPressed(8), // View / Select / Share
        pause: justPressed(9), // Menu / Start / Options
        respawn: justPressed(10), // L3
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
  };
}

function firstConnectedPad(): (GamepadLike & { vibrationActuator?: unknown }) | null {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return null;
  const pads = navigator.getGamepads();
  for (let i = 0; i < pads.length; i++) {
    const p = pads[i];
    if (p && p.connected) return p;
  }
  return null;
}

export function pollBrowserGamepad(prevButtons: ReadonlyArray<boolean>, scheme: GamepadScheme = 'classic'): GamepadPollResult {
  return evaluateGamepadSnapshot(firstConnectedPad(), prevButtons, scheme);
}

/** Controller rumble for a game event (see GameSimulation.haptic). Strength 0..1 per motor. */
const RUMBLE: Record<string, { ms: number; weak: number; strong: number }> = {
  dash: { ms: 55, weak: 0.32, strong: 0.08 },
  bounce: { ms: 90, weak: 0.4, strong: 0.28 },
  land: { ms: 75, weak: 0.1, strong: 0.42 },
  flip: { ms: 70, weak: 0.3, strong: 0.14 },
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
  const pad =
    padIndex === undefined ? firstConnectedPad() : typeof navigator.getGamepads === 'function' ? navigator.getGamepads()[padIndex] : null;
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
