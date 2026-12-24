import type { LevelData, MultiplayerMode } from './types';

export const MAX_ONLINE_PLAYERS = 8;
/** Highest chapter number a room may ask for (the game checks it exists; this only bounds the message). */
export const MAX_ONLINE_CHAPTER = 64;

// Keep in exact sync with the 10 distinct colors in MultiplayerJoinModal.
export const ONLINE_COLOR_HEXES: ReadonlyArray<string> = [
  '#ff4d5a',
  '#ff9429',
  '#ffe033',
  '#2ee56e',
  '#22e6f0',
  '#4f8cff',
  '#b366ff',
  '#ff66c4',
  '#c48a5a',
  '#f8fafc',
];

/** The id of a room of the world, or nothing when it does not look like one. */
export const asRoomId = (raw: unknown): string | null => (typeof raw === 'string' && /^[\w-]{1,64}$/.test(raw) ? raw : null);

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_REGEX = /^[A-HJ-NP-Z2-9]{4}$/;

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
}

export function isValidRoomCode(raw: string): boolean {
  return ROOM_CODE_REGEX.test(raw);
}

export function isAllowedColorHex(hex: string): boolean {
  return ONLINE_COLOR_HEXES.includes(hex.toLowerCase());
}

export function sanitizeDisplayName(raw: string, fallback = 'Pilote'): string {
  const clean = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 20);
  return clean || fallback;
}

export type OnlineGameMode = Exclude<MultiplayerMode, 'none'>;

export interface OnlinePlayerInfo {
  id: string;
  slotIndex: number;
  name: string;
  colorHex: string;
  ready: boolean;
  isHost: boolean;
  connected: boolean;
  raceRoomWins: number;
  deaths: number;
  finishTime: number | null;
}

export interface OnlineRoomSnapshot {
  code: string;
  hostId: string;
  status: 'lobby' | 'playing';
  mode: OnlineGameMode;
  chapterIndex: number;
  /** Where the host's game stood, when the friends join it there instead of at the start of the chapter. */
  startRoomId?: string | null;
  customCode: string | null;
  customLevelName: string | null;
  customLevel?: LevelData | null;
  solidPlayers: boolean;
  startedAt: number | null;
  players: OnlinePlayerInfo[];
}

export interface OnlinePeerMotionState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  gravDir: 1 | -1;
  visualFlip: number;
  tiltAngle: number;
  sx: number;
  sy: number;
  state: 'idle' | 'run' | 'jump' | 'fall' | 'dash' | 'zerog';
  runCycle: number;
  dashActive: boolean;
  inBubble: boolean;
  hp: number;
  maxHp: number;
  gravCharge: number;
  roomId: string;
  raceRoomWins: number;
  deaths: number;
  seq: number;
}

/** The movement of another player as received: every number bounded, every word known. */
export function sanitizeMotionState(raw: unknown): OnlinePeerMotionState | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Record<string, unknown>;
  const num = (v: unknown, min: number, max: number, fallback = 0): number => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  };
  const validStates = new Set(['idle', 'run', 'jump', 'fall', 'dash', 'zerog']);
  return {
    // The story is one world, some hundred thousand pixels wide: a tighter limit pins everybody to its start.
    x: num(s.x, -4000, 4e6),
    y: num(s.y, -4000, 4e6),
    vx: num(s.vx, -2000, 2000),
    vy: num(s.vy, -2000, 2000),
    facing: s.facing === -1 ? -1 : 1,
    gravDir: s.gravDir === -1 ? -1 : 1,
    visualFlip: num(s.visualFlip, -1.5, 1.5, 1),
    tiltAngle: num(s.tiltAngle, -1.2, 1.2, 0),
    sx: num(s.sx, 0.2, 2.5, 1),
    sy: num(s.sy, 0.2, 2.5, 1),
    state: validStates.has(String(s.state)) ? (s.state as OnlinePeerMotionState['state']) : 'idle',
    runCycle: num(s.runCycle, -1e6, 1e6, 0),
    dashActive: Boolean(s.dashActive),
    inBubble: Boolean(s.inBubble),
    hp: Math.round(num(s.hp, 0, 20, 3)),
    maxHp: Math.round(num(s.maxHp, 1, 20, 3)),
    gravCharge: Math.round(num(s.gravCharge, 0, 99, 0)),
    roomId: typeof s.roomId === 'string' ? s.roomId.slice(0, 64) : '',
    raceRoomWins: Math.round(num(s.raceRoomWins, 0, 999, 0)),
    deaths: Math.round(num(s.deaths, 0, 9999, 0)),
    seq: Math.round(num(s.seq, 0, 1e9, 0)),
  };
}

export type ClientWsMessage =
  | {
      type: 'room:create';
      name: string;
      colorHex: string;
      mode: OnlineGameMode;
      chapterIndex: number;
      startRoomId?: string | null;
      solidPlayers: boolean;
      customCode?: string | null;
      customLevel?: LevelData | null;
    }
  | {
      type: 'room:join';
      code: string;
      name: string;
      colorHex: string;
      reconnectToken?: string;
    }
  | { type: 'room:leave' }
  | { type: 'room:update_player'; name?: string; colorHex?: string; ready?: boolean }
  | {
      type: 'room:update_settings';
      mode?: OnlineGameMode;
      chapterIndex?: number;
      solidPlayers?: boolean;
      customCode?: string | null;
      customLevel?: LevelData | null;
    }
  | { type: 'room:start' }
  | { type: 'room:return_lobby' }
  | { type: 'game:state'; state: OnlinePeerMotionState }
  | {
      type: 'game:event';
      kind: 'exit' | 'death' | 'room_win' | 'emote';
      roomId?: string;
      elapsedTime?: number;
      emote?: string;
    }
  | { type: 'ping' };

export type ServerWsMessage =
  | { type: 'room:joined'; selfId: string; reconnectToken: string; room: OnlineRoomSnapshot }
  | { type: 'room:snapshot'; room: OnlineRoomSnapshot }
  | { type: 'room:started'; room: OnlineRoomSnapshot; startedAt: number }
  | { type: 'room:returned'; room: OnlineRoomSnapshot }
  | { type: 'game:peer_state'; peerId: string; state: OnlinePeerMotionState }
  | {
      type: 'game:peer_event';
      peerId: string;
      kind: 'exit' | 'death' | 'room_win' | 'emote';
      roomId?: string;
      elapsedTime?: number;
      emote?: string;
      serverTime: number;
    }
  | { type: 'room:error'; code: string; message: string }
  | { type: 'pong'; serverTime: number };
