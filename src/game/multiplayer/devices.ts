// The controls of several players on one machine: one controller each, and the keyboard for one player,
// or for two when it is split in halves (left: ZQSD / WASD, right: the arrows).

import type { InputState } from '../simulation';
import { evaluateGamepadSnapshot, type GamepadScheme, type PadFamily } from '../controls';
import { IDLE_FRAME_INPUT, type PlayerFrameInput } from './session';

/** kbd: the whole keyboard (one keyboard player); kbdL / kbdR: its halves; pad0…pad7: a controller. */
export type DeviceId = 'kbd' | 'kbdL' | 'kbdR' | `pad${number}`;

export interface DeviceFrame extends PlayerFrameInput {
  pause: boolean;
}

export const isPad = (d: DeviceId): d is `pad${number}` => d.startsWith('pad');
export const padIndexOf = (d: DeviceId): number => (isPad(d) ? Number(d.slice(3)) : -1);

interface KeyBinds {
  left: string[];
  right: string[];
  up: string[];
  down: string[];
  jump: string[];
  dash: string[];
  flip: string[];
  respawn: string[];
}

// Physical key codes (event.code): AZERTY and QWERTY press the same places. The code names the QWERTY
// place: on AZERTY, Z Q S D are KeyW KeyA KeyS KeyD.
const LEFT_HALF: KeyBinds = {
  left: ['KeyA'],
  right: ['KeyD'],
  up: ['KeyW'],
  down: ['KeyS'],
  jump: ['Space'],
  dash: ['ShiftLeft'],
  flip: ['KeyF'],
  respawn: ['KeyR'],
};

const RIGHT_HALF: KeyBinds = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  up: ['ArrowUp'],
  down: ['ArrowDown'],
  jump: ['KeyK', 'Numpad0', 'ControlRight'],
  dash: ['KeyL', 'NumpadDecimal', 'ShiftRight'],
  flip: ['KeyJ', 'Numpad1'],
  respawn: ['KeyO', 'Numpad3'],
};

const WHOLE: KeyBinds = {
  left: [...LEFT_HALF.left, ...RIGHT_HALF.left],
  right: [...LEFT_HALF.right, ...RIGHT_HALF.right],
  up: [...LEFT_HALF.up, ...RIGHT_HALF.up],
  down: [...LEFT_HALF.down, ...RIGHT_HALF.down],
  jump: ['Space'],
  dash: ['ShiftLeft', 'ShiftRight'],
  flip: ['KeyF'],
  respawn: ['KeyR'],
};

/** Short help for each keyboard half, shown in the lobby. */
export const KEYBOARD_HELP: Record<'kbd' | 'kbdL' | 'kbdR', { fr: string; en: string }> = {
  kbd: { fr: 'ZQSD / flèches · Espace saut · Maj dash · F gravité', en: 'WASD / arrows · Space jump · Shift dash · F gravity' },
  kbdL: { fr: 'ZQSD · Espace saut · Maj gauche dash · F gravité', en: 'WASD · Space jump · Left Shift dash · F gravity' },
  kbdR: { fr: 'Flèches · K saut · L dash · J gravité', en: 'Arrows · K jump · L dash · J gravity' },
};

/** Keys held, and keys pressed since the last frame (a tap shorter than a frame still counts). */
export class KeyboardTracker {
  readonly down = new Set<string>();
  private pressed = new Set<string>();
  private readonly onDown = (e: KeyboardEvent) => {
    if (!e.repeat) this.pressed.add(e.code);
    this.down.add(e.code);
  };
  private readonly onUp = (e: KeyboardEvent) => {
    this.down.delete(e.code);
  };
  private readonly onBlur = () => {
    this.down.clear();
  };

  attach(): void {
    window.addEventListener('keydown', this.onDown);
    window.addEventListener('keyup', this.onUp);
    window.addEventListener('blur', this.onBlur);
  }

  detach(): void {
    window.removeEventListener('keydown', this.onDown);
    window.removeEventListener('keyup', this.onUp);
    window.removeEventListener('blur', this.onBlur);
    this.down.clear();
    this.pressed.clear();
  }

  wasPressed(code: string): boolean {
    return this.pressed.has(code);
  }

  /** Call once per frame, after every device has been read. */
  endFrame(): void {
    this.pressed.clear();
  }

  read(binds: KeyBinds): DeviceFrame {
    const any = (codes: string[]) => codes.some((c) => this.down.has(c));
    const hit = (codes: string[]) => codes.some((c) => this.pressed.has(c));
    const held: InputState = {
      left: any(binds.left),
      right: any(binds.right),
      up: any(binds.up),
      down: any(binds.down),
      jumpHeld: any(binds.jump),
      dashHeld: any(binds.dash),
      magnetAttract: false,
      magnetRepel: false,
    };
    return { held, jump: hit(binds.jump), dash: hit(binds.dash), flip: hit(binds.flip), respawn: hit(binds.respawn), pause: false };
  }
}

/** Reads every player's device for this frame. Keeps each controller's buttons to see presses. */
export class DeviceReader {
  private readonly prevButtons = new Map<number, boolean[]>();
  readonly families = new Map<number, PadFamily>();

  constructor(readonly keyboard: KeyboardTracker) {}

  read(devices: ReadonlyArray<DeviceId>, scheme: GamepadScheme): DeviceFrame[] {
    const pads = typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [];
    const out = devices.map((d): DeviceFrame => {
      if (d === 'kbd') return this.keyboard.read(WHOLE);
      if (d === 'kbdL') return this.keyboard.read(LEFT_HALF);
      if (d === 'kbdR') return this.keyboard.read(RIGHT_HALF);
      const idx = padIndexOf(d);
      const res = evaluateGamepadSnapshot(pads[idx], this.prevButtons.get(idx) ?? [], scheme);
      this.prevButtons.set(idx, res.nextButtons);
      if (res.connectedName) this.families.set(idx, res.family);
      return { held: res.held, jump: res.edges.jump, dash: res.edges.dash, flip: res.edges.flip, respawn: res.edges.respawn, pause: res.edges.pause };
    });
    this.keyboard.endFrame();
    return out;
  }
}

export const IDLE_DEVICE_FRAME: DeviceFrame = { ...IDLE_FRAME_INPUT, pause: false };
