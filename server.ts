import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import {
  isAllowedColorHex,
  isValidRoomCode,
  MAX_ONLINE_CHAPTER,
  asRoomId,
  MAX_ONLINE_PLAYERS,
  normalizeRoomCode,
  ONLINE_COLOR_HEXES,
  ROOM_CODE_ALPHABET,
  sanitizeDisplayName,
  type ClientWsMessage,
  type OnlineGameMode,
  type OnlinePeerMotionState,
  type OnlinePlayerInfo,
  type OnlineRoomSnapshot,
  type ServerWsMessage,
} from './src/game/onlineProtocol.ts';
import type { LevelData } from './src/game/types.ts';

interface ServerPlayer extends OnlinePlayerInfo {
  ws: WebSocket | null;
  reconnectToken: string;
  disconnectTimer: ReturnType<typeof setTimeout> | null;
  lastStateAt: number;
  lastEventAt: number;
  lastSeq: number;
  awardedRooms: Set<string>;
}

interface ServerRoom {
  code: string;
  hostId: string;
  status: 'lobby' | 'playing';
  mode: OnlineGameMode;
  chapterIndex: number;
  startRoomId: string | null;
  customCode: string | null;
  customLevelName: string | null;
  customLevel: LevelData | null;
  solidPlayers: boolean;
  startedAt: number | null;
  players: Map<string, ServerPlayer>;
  cleanupTimer: ReturnType<typeof setTimeout> | null;
  createdAt: number;
  lastActiveAt: number;
  raceAwardedRooms: Set<string>;
}

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';
const DISCONNECT_GRACE_MS = 15_000;
const EMPTY_ROOM_TTL_MS = 60_000;

const rooms = new Map<string, ServerRoom>();
const socketMeta = new WeakMap<WebSocket, { roomCode: string; playerId: string }>();

function makeRoomCode(): string {
  for (let attempt = 0; attempt < 40; attempt++) {
    let code = '';
    const bytes = crypto.randomBytes(4);
    for (let i = 0; i < 4; i++) {
      code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(2).toString('hex').toUpperCase();
}

function firstFreeColor(room: ServerRoom, preferred?: string): string {
  if (preferred && isAllowedColorHex(preferred)) {
    const taken = [...room.players.values()].some((p) => p.colorHex.toLowerCase() === preferred.toLowerCase());
    if (!taken) return preferred.toLowerCase();
  }
  const used = new Set([...room.players.values()].map((p) => p.colorHex.toLowerCase()));
  return ONLINE_COLOR_HEXES.find((c) => !used.has(c)) ?? ONLINE_COLOR_HEXES[room.players.size % ONLINE_COLOR_HEXES.length];
}

function reindexSlots(room: ServerRoom): void {
  const ordered = [...room.players.values()].sort((a, b) => a.slotIndex - b.slotIndex);
  ordered.forEach((p, idx) => {
    p.slotIndex = idx;
    p.isHost = p.id === room.hostId;
  });
}

function toRoomSnapshot(room: ServerRoom, includeCustomLevel = true): OnlineRoomSnapshot {
  const players: OnlinePlayerInfo[] = [...room.players.values()]
    .sort((a, b) => a.slotIndex - b.slotIndex)
    .map((p) => ({
      id: p.id,
      slotIndex: p.slotIndex,
      name: p.name,
      colorHex: p.colorHex,
      ready: p.ready,
      isHost: p.id === room.hostId,
      connected: p.connected,
      raceRoomWins: p.raceRoomWins,
      deaths: p.deaths,
      finishTime: p.finishTime,
    }));

  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    mode: room.mode,
    chapterIndex: room.chapterIndex,
    startRoomId: room.startRoomId,
    customCode: room.customCode,
    customLevelName: room.customLevelName,
    customLevel: includeCustomLevel ? room.customLevel : undefined,
    solidPlayers: room.solidPlayers,
    startedAt: room.startedAt,
    players,
  };
}

function sendJson(ws: WebSocket | null, msg: ServerWsMessage): void {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcast(room: ServerRoom, msg: ServerWsMessage, excludePlayerId?: string): void {
  const payload = JSON.stringify(msg);
  for (const p of room.players.values()) {
    if (excludePlayerId && p.id === excludePlayerId) continue;
    if (p.ws && p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(payload);
    }
  }
}

function validateCustomLevelBasic(raw: unknown): LevelData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const cols = Number(obj.cols);
  const rows = Number(obj.rows);
  if (!Number.isInteger(cols) || cols < 12 || cols > 96) return null;
  if (!Number.isInteger(rows) || rows < 10 || rows > 36) return null;
  if (!Array.isArray(obj.tiles) || obj.tiles.length !== rows) return null;
  if (!Array.isArray(obj.wires) || obj.wires.length !== rows) return null;
  if (typeof obj.name !== 'string' || !obj.name.trim()) return null;
  return obj as unknown as LevelData;
}

function removePlayerFromRoom(room: ServerRoom, playerId: string): void {
  const p = room.players.get(playerId);
  if (!p) return;
  if (p.disconnectTimer) {
    clearTimeout(p.disconnectTimer);
    p.disconnectTimer = null;
  }
  if (p.ws) {
    socketMeta.delete(p.ws);
  }
  room.players.delete(playerId);

  if (room.players.size === 0) {
    if (room.cleanupTimer) clearTimeout(room.cleanupTimer);
    room.cleanupTimer = setTimeout(() => {
      if (room.players.size === 0) rooms.delete(room.code);
    }, EMPTY_ROOM_TTL_MS);
    return;
  }

  if (room.hostId === playerId) {
    const nextHost =
      [...room.players.values()].find((x) => x.connected) ?? [...room.players.values()][0];
    if (nextHost) room.hostId = nextHost.id;
  }
  reindexSlots(room);
  room.lastActiveAt = Date.now();
  broadcast(room, { type: 'room:snapshot', room: toRoomSnapshot(room, false) });
}

function detachSocket(ws: WebSocket, immediateLeave: boolean): void {
  const meta = socketMeta.get(ws);
  if (!meta) return;
  socketMeta.delete(ws);

  const room = rooms.get(meta.roomCode);
  if (!room) return;
  const player = room.players.get(meta.playerId);
  if (!player || player.ws !== ws) return;

  if (immediateLeave) {
    removePlayerFromRoom(room, player.id);
    return;
  }

  player.ws = null;
  player.connected = false;
  if (player.disconnectTimer) clearTimeout(player.disconnectTimer);
  player.disconnectTimer = setTimeout(() => {
    removePlayerFromRoom(room, player.id);
  }, DISCONNECT_GRACE_MS);

  if (room.hostId === player.id) {
    const nextConnected = [...room.players.values()].find((x) => x.connected && x.id !== player.id);
    if (nextConnected) {
      room.hostId = nextConnected.id;
    }
  }
  reindexSlots(room);
  room.lastActiveAt = Date.now();
  broadcast(room, { type: 'room:snapshot', room: toRoomSnapshot(room, false) });
}

function sanitizeMotionState(raw: unknown): OnlinePeerMotionState | null {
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

function handleWsMessage(ws: WebSocket, raw: string): void {
  let msg: ClientWsMessage;
  try {
    msg = JSON.parse(raw) as ClientWsMessage;
  } catch {
    sendJson(ws, { type: 'room:error', code: 'BAD_JSON', message: 'Invalid message payload.' });
    return;
  }

  if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;

  if (msg.type === 'ping') {
    sendJson(ws, { type: 'pong', serverTime: Date.now() });
    return;
  }

  if (msg.type === 'room:create') {
    detachSocket(ws, true);
    const code = makeRoomCode();
    const playerId = crypto.randomUUID();
    const reconnectToken = crypto.randomBytes(16).toString('hex');
    const customLevel = validateCustomLevelBasic(msg.customLevel);
    const room: ServerRoom = {
      code,
      hostId: playerId,
      status: 'lobby',
      mode: msg.mode === 'race' ? 'race' : 'coop',
      chapterIndex: Math.max(1, Math.min(MAX_ONLINE_CHAPTER, Math.round(Number(msg.chapterIndex) || 1))),
      startRoomId: asRoomId(msg.startRoomId),
      customCode: typeof msg.customCode === 'string' ? msg.customCode.slice(0, 12) : null,
      customLevelName: customLevel ? customLevel.name.slice(0, 42) : null,
      customLevel,
      solidPlayers: Boolean(msg.solidPlayers),
      startedAt: null,
      players: new Map(),
      cleanupTimer: null,
      createdAt: Date.now(),
      lastActiveAt: Date.now(),
      raceAwardedRooms: new Set(),
    };
    const hostColor = isAllowedColorHex(msg.colorHex || '') ? msg.colorHex.toLowerCase() : ONLINE_COLOR_HEXES[0];
    const hostPlayer: ServerPlayer = {
      id: playerId,
      slotIndex: 0,
      name: sanitizeDisplayName(msg.name || 'Hôte'),
      colorHex: hostColor,
      ready: true,
      isHost: true,
      connected: true,
      raceRoomWins: 0,
      deaths: 0,
      finishTime: null,
      ws,
      reconnectToken,
      disconnectTimer: null,
      lastStateAt: 0,
      lastEventAt: 0,
      lastSeq: -1,
      awardedRooms: new Set(),
    };
    room.players.set(playerId, hostPlayer);
    rooms.set(code, room);
    socketMeta.set(ws, { roomCode: code, playerId });
    sendJson(ws, { type: 'room:joined', selfId: playerId, reconnectToken, room: toRoomSnapshot(room, true) });
    return;
  }

  if (msg.type === 'room:join') {
    const code = normalizeRoomCode(msg.code || '');
    if (!isValidRoomCode(code)) {
      sendJson(ws, { type: 'room:error', code: 'INVALID_CODE', message: 'Invalid room code format.' });
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      sendJson(ws, { type: 'room:error', code: 'NOT_FOUND', message: 'Room not found or expired.' });
      return;
    }

    // Reconnect existing slot cleanly if token matches
    if (typeof msg.reconnectToken === 'string' && msg.reconnectToken) {
      const existing = [...room.players.values()].find((p) => p.reconnectToken === msg.reconnectToken);
      if (existing) {
        detachSocket(ws, true);
        if (existing.disconnectTimer) {
          clearTimeout(existing.disconnectTimer);
          existing.disconnectTimer = null;
        }
        existing.ws = ws;
        existing.connected = true;
        if (msg.name) existing.name = sanitizeDisplayName(msg.name, existing.name);
        socketMeta.set(ws, { roomCode: room.code, playerId: existing.id });
        room.lastActiveAt = Date.now();
        sendJson(ws, {
          type: 'room:joined',
          selfId: existing.id,
          reconnectToken: existing.reconnectToken,
          room: toRoomSnapshot(room, true),
        });
        broadcast(room, { type: 'room:snapshot', room: toRoomSnapshot(room, false) }, existing.id);
        return;
      }
    }

    if (room.players.size >= MAX_ONLINE_PLAYERS) {
      sendJson(ws, { type: 'room:error', code: 'ROOM_FULL', message: 'Room is full (8/8 players).' });
      return;
    }

    detachSocket(ws, true);
    if (room.cleanupTimer) {
      clearTimeout(room.cleanupTimer);
      room.cleanupTimer = null;
    }
    const playerId = crypto.randomUUID();
    const reconnectToken = crypto.randomBytes(16).toString('hex');
    const colorHex = firstFreeColor(room, msg.colorHex);
    const newPlayer: ServerPlayer = {
      id: playerId,
      slotIndex: room.players.size,
      name: sanitizeDisplayName(msg.name || `P${room.players.size + 1}`),
      colorHex,
      ready: false,
      isHost: false,
      connected: true,
      raceRoomWins: 0,
      deaths: 0,
      finishTime: null,
      ws,
      reconnectToken,
      disconnectTimer: null,
      lastStateAt: 0,
      lastEventAt: 0,
      lastSeq: -1,
      awardedRooms: new Set(),
    };
    room.players.set(playerId, newPlayer);
    reindexSlots(room);
    socketMeta.set(ws, { roomCode: room.code, playerId });
    room.lastActiveAt = Date.now();

    sendJson(ws, {
      type: 'room:joined',
      selfId: playerId,
      reconnectToken,
      room: toRoomSnapshot(room, true),
    });
    broadcast(room, { type: 'room:snapshot', room: toRoomSnapshot(room, false) }, playerId);
    return;
  }

  const meta = socketMeta.get(ws);
  if (!meta) return;
  const room = rooms.get(meta.roomCode);
  if (!room) return;
  const player = room.players.get(meta.playerId);
  if (!player) return;
  room.lastActiveAt = Date.now();

  if (msg.type === 'room:leave') {
    detachSocket(ws, true);
    return;
  }

  if (msg.type === 'room:update_player') {
    if (typeof msg.name === 'string') player.name = sanitizeDisplayName(msg.name, player.name);
    if (typeof msg.colorHex === 'string' && isAllowedColorHex(msg.colorHex)) {
      player.colorHex = msg.colorHex.toLowerCase();
    }
    if (typeof msg.ready === 'boolean') player.ready = msg.ready;
    broadcast(room, { type: 'room:snapshot', room: toRoomSnapshot(room, false) });
    return;
  }

  if (msg.type === 'room:update_settings') {
    if (room.hostId !== player.id) return;
    let levelChanged = false;
    if (msg.mode === 'coop' || msg.mode === 'race') room.mode = msg.mode;
    if (typeof msg.chapterIndex === 'number') {
      room.chapterIndex = Math.max(1, Math.min(MAX_ONLINE_CHAPTER, Math.round(msg.chapterIndex)));
      room.startRoomId = null;
    }
    if (typeof msg.solidPlayers === 'boolean') room.solidPlayers = msg.solidPlayers;
    if (msg.customLevel === null) {
      room.customLevel = null;
      room.customCode = null;
      room.customLevelName = null;
      levelChanged = true;
    } else if (msg.customLevel) {
      const valid = validateCustomLevelBasic(msg.customLevel);
      if (valid) {
        room.customLevel = valid;
        room.customCode = typeof msg.customCode === 'string' ? msg.customCode.slice(0, 12) : null;
        room.customLevelName = valid.name.slice(0, 42);
        levelChanged = true;
      }
    }
    broadcast(room, { type: 'room:snapshot', room: toRoomSnapshot(room, levelChanged) });
    return;
  }

  if (msg.type === 'room:start') {
    if (room.hostId !== player.id || room.status === 'playing') return;
    room.status = 'playing';
    room.startedAt = Date.now();
    room.raceAwardedRooms.clear();
    for (const p of room.players.values()) {
      p.raceRoomWins = 0;
      p.deaths = 0;
      p.finishTime = null;
      p.lastSeq = -1;
      p.awardedRooms.clear();
    }
    broadcast(room, { type: 'room:started', room: toRoomSnapshot(room, true), startedAt: room.startedAt });
    return;
  }

  if (msg.type === 'room:return_lobby') {
    if (room.hostId !== player.id) return;
    room.status = 'lobby';
    room.startedAt = null;
    for (const p of room.players.values()) {
      p.ready = p.id === room.hostId;
      p.finishTime = null;
    }
    broadcast(room, { type: 'room:returned', room: toRoomSnapshot(room, false) });
    return;
  }

  if (msg.type === 'game:state') {
    const now = Date.now();
    if (now - player.lastStateAt < 16) return; // cap at ~60Hz max
    const clean = sanitizeMotionState(msg.state);
    if (!clean) return;
    if (clean.seq <= player.lastSeq) return; // ignore out-of-order stale snapshots
    player.lastStateAt = now;
    player.lastSeq = clean.seq;
    broadcast(room, { type: 'game:peer_state', peerId: player.id, state: clean }, player.id);
    return;
  }

  if (msg.type === 'game:event') {
    const now = Date.now();
    if (now - player.lastEventAt < 80) return;
    player.lastEventAt = now;
    const validKind = msg.kind === 'exit' || msg.kind === 'death' || msg.kind === 'room_win' || msg.kind === 'emote';
    if (!validKind) return;

    if (msg.kind === 'death') {
      player.deaths++;
      broadcast(room, { type: 'room:snapshot', room: toRoomSnapshot(room, false) });
    } else if (msg.kind === 'room_win' && typeof msg.roomId === 'string') {
      const rid = msg.roomId.slice(0, 64);
      if (room.mode === 'race' && !room.raceAwardedRooms.has(rid)) {
        room.raceAwardedRooms.add(rid);
        player.raceRoomWins++;
        broadcast(room, { type: 'room:snapshot', room: toRoomSnapshot(room, false) });
      }
    } else if (msg.kind === 'exit') {
      if (player.finishTime === null) {
        const elapsed =
          typeof msg.elapsedTime === 'number' && Number.isFinite(msg.elapsedTime) && msg.elapsedTime >= 0
            ? Math.min(36000, msg.elapsedTime)
            : room.startedAt
            ? (now - room.startedAt) / 1000
            : 0;
        player.finishTime = elapsed;
        if (room.mode === 'race') player.raceRoomWins++;
        broadcast(room, { type: 'room:snapshot', room: toRoomSnapshot(room, false) });
      }
    }

    const safeEmote = typeof msg.emote === 'string' ? msg.emote.slice(0, 12) : undefined;
    broadcast(
      room,
      {
        type: 'game:peer_event',
        peerId: player.id,
        kind: msg.kind,
        roomId: typeof msg.roomId === 'string' ? msg.roomId.slice(0, 64) : undefined,
        elapsedTime: player.finishTime ?? undefined,
        emote: safeEmote,
        serverTime: now,
      },
      player.id
    );
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      rooms: rooms.size,
      players: [...rooms.values()].reduce((acc, r) => acc + r.players.size, 0),
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 256 * 1024 });

  wss.on('connection', (ws) => {
    ws.on('message', (data) => {
      handleWsMessage(ws, data.toString());
    });
    ws.on('close', () => {
      detachSocket(ws, false);
    });
    ws.on('error', () => {
      detachSocket(ws, false);
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Gravity Protocol server listening on http://0.0.0.0:${PORT} (ws:/ws)`);
  });
}

void startServer();
