import type {
  ClientWsMessage,
  OnlineGameMode,
  OnlinePeerMotionState,
  OnlineRoomSnapshot,
  ServerWsMessage,
} from './onlineProtocol';
import { RoomWire, type OpenRoom, type PageLobby } from './roomWire';
import type { LevelData } from './types';

export interface RenderableOnlinePeer {
  id: string;
  slotIndex: number;
  name: string;
  colorHex: string;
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
  state: OnlinePeerMotionState['state'];
  runCycle: number;
  dashActive: boolean;
  inBubble: boolean;
  roomId: string;
  raceRoomWins: number;
  deaths: number;
  emote?: string;
  emoteUntil?: number;
}

interface PeerSample {
  id: string;
  target: OnlinePeerMotionState;
  curX: number;
  curY: number;
  curFlip: number;
  curTilt: number;
  curSx: number;
  curSy: number;
  updatedAt: number;
  emote?: string;
  emoteUntil?: number;
}

type Listener = (event: OnlineClientEvent) => void;

export type OnlineClientEvent =
  | { type: 'status'; status: 'disconnected' | 'connecting' | 'connected' }
  | { type: 'room'; room: OnlineRoomSnapshot | null; selfId: string | null }
  | { type: 'started'; room: OnlineRoomSnapshot; startedAt: number }
  | { type: 'returned'; room: OnlineRoomSnapshot }
  | { type: 'peer_event'; peerId: string; kind: 'exit' | 'death' | 'room_win' | 'emote'; roomId?: string; elapsedTime?: number; emote?: string }
  | { type: 'open_rooms'; rooms: OpenRoom[] }
  | { type: 'error'; code: string; message: string };

function getWsUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

type PageRuntime = { use: (name: string) => Promise<unknown> };
const pageRuntime = (): PageRuntime | null => {
  const c = typeof window === 'undefined' ? null : (window as unknown as { claude?: PageRuntime }).claude;
  return c && typeof c.use === 'function' ? c : null;
};

declare const __GP_P2P__: boolean | undefined;
/** Built for a plain web page: the players' computers talk to each other (peerLobby.ts). */
const BY_PEERS = typeof __GP_P2P__ !== 'undefined' && __GP_P2P__ === true;

/** Opened as a page on claude.ai there is no server: everything goes through the page's own room (see roomWire.ts). */
export const playsByPage = (): boolean => pageRuntime() !== null;

export class OnlineMultiplayerClient {
  private ws: WebSocket | null = null;
  private wire: RoomWire | null = null;
  private lobby: Promise<PageLobby | null> | null = null;
  /** Rooms anybody on the page can walk into. */
  public openRooms: OpenRoom[] = [];
  private listeners = new Set<Listener>();
  private status: 'disconnected' | 'connecting' | 'connected' = 'disconnected';
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectToken: string | null = null;
  private lastRoomCode: string | null = null;
  private lastName = 'Pilote';
  private lastColor = '#2ee56e';
  private intentionalClose = false;
  private seq = 0;
  private lastSendAt = 0;

  public selfId: string | null = null;
  public room: OnlineRoomSnapshot | null = null;
  private peers = new Map<string, PeerSample>();

  public subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    fn({ type: 'status', status: this.status });
    fn({ type: 'room', room: this.room, selfId: this.selfId });
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(ev: OnlineClientEvent): void {
    for (const fn of this.listeners) fn(ev);
  }

  public getStatus(): 'disconnected' | 'connecting' | 'connected' {
    return this.status;
  }

  private setStatus(status: 'disconnected' | 'connecting' | 'connected'): void {
    if (this.status === status) return;
    this.status = status;
    this.emit({ type: 'status', status });
  }

  /** The page's room, asked for once. It may take a while to say no: the screens stay usable meanwhile. */
  private async connectByPage(): Promise<void> {
    if (this.wire) return;
    this.setStatus('connecting');
    this.lobby ??= (
      BY_PEERS && !playsByPage()
        ? import('./peerLobby').then((m) => m.openPeerLobby())
        : pageRuntime()!
            .use('room')
            .then((r) => (r as PageLobby | null) ?? null)
    ).catch(() => null);
    const lobby = await this.lobby;
    if (this.wire) return;
    if (!lobby) {
      if (BY_PEERS) this.lobby = null;
      this.setStatus('disconnected');
      throw new Error('No room on this page');
    }
    this.wire = new RoomWire(
      lobby,
      (msg) => this.handleServerMessage(msg),
      (rooms) => {
        this.openRooms = rooms;
        this.emit({ type: 'open_rooms', rooms });
      },
      () => {
        this.wire = null;
        this.lobby = Promise.resolve(null);
        this.openRooms = [];
        this.setStatus('disconnected');
        this.emit({ type: 'error', code: 'UNAVAILABLE', message: 'Online play is not available here.' });
      }
    );
    this.setStatus('connected');
  }

  public connect(): Promise<void> {
    if (playsByPage() || BY_PEERS) return this.connectByPage();
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
      return new Promise((resolve) => {
        const ws = this.ws!;
        const onOpen = () => {
          ws.removeEventListener('open', onOpen);
          resolve();
        };
        ws.addEventListener('open', onOpen);
      });
    }

    this.intentionalClose = false;
    this.status = 'connecting';
    this.emit({ type: 'status', status: 'connecting' });

    return new Promise((resolve, reject) => {
      let settled = false;
      const ws = new WebSocket(getWsUrl());
      this.ws = ws;

      ws.addEventListener('open', () => {
        this.status = 'connected';
        this.emit({ type: 'status', status: 'connected' });
        if (this.pingTimer) clearInterval(this.pingTimer);
        this.pingTimer = setInterval(() => {
          this.send({ type: 'ping' });
        }, 15_000);

        // Auto-rejoin previous room after transient disconnect
        if (this.lastRoomCode && this.reconnectToken) {
          this.send({
            type: 'room:join',
            code: this.lastRoomCode,
            name: this.lastName,
            colorHex: this.lastColor,
            reconnectToken: this.reconnectToken,
          });
        }
        if (!settled) {
          settled = true;
          resolve();
        }
      });

      ws.addEventListener('message', (ev) => {
        try {
          this.handleServerMessage(JSON.parse(String(ev.data)) as ServerWsMessage);
        } catch {
          // Not one of ours.
        }
      });

      ws.addEventListener('error', () => {
        if (!settled) {
          settled = true;
          reject(new Error('WebSocket connection failed'));
        }
      });

      ws.addEventListener('close', () => {
        if (this.pingTimer) {
          clearInterval(this.pingTimer);
          this.pingTimer = null;
        }
        if (this.ws === ws) this.ws = null;
        this.status = 'disconnected';
        this.emit({ type: 'status', status: 'disconnected' });

        if (!this.intentionalClose && this.lastRoomCode && this.reconnectToken) {
          if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
          this.reconnectTimer = setTimeout(() => {
            void this.connect().catch(() => {});
          }, 1500);
        }
      });
    });
  }

  public disconnect(): void {
    this.intentionalClose = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.wire?.close();
    this.wire = null;
    this.room = null;
    this.selfId = null;
    this.lastRoomCode = null;
    this.reconnectToken = null;
    this.peers.clear();
    this.status = 'disconnected';
    this.emit({ type: 'status', status: 'disconnected' });
    this.emit({ type: 'room', room: null, selfId: null });
  }

  private send(msg: ClientWsMessage): void {
    if (this.wire) {
      this.wire.send(msg);
      return;
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private handleServerMessage(msg: ServerWsMessage): void {
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'room:joined') {
      this.selfId = msg.selfId;
      this.reconnectToken = msg.reconnectToken;
      this.room = msg.room;
      this.lastRoomCode = msg.room.code;
      this.syncPeerMembership(msg.room);
      this.emit({ type: 'room', room: this.room, selfId: this.selfId });
      if (msg.room.status === 'playing' && msg.room.startedAt) {
        this.emit({ type: 'started', room: msg.room, startedAt: msg.room.startedAt });
      }
      return;
    }

    if (msg.type === 'room:snapshot') {
      const prevLevel = this.room?.customLevel;
      this.room = {
        ...msg.room,
        customLevel: msg.room.customLevel !== undefined ? msg.room.customLevel : prevLevel,
      };
      this.syncPeerMembership(this.room);
      this.emit({ type: 'room', room: this.room, selfId: this.selfId });
      return;
    }

    if (msg.type === 'room:started') {
      const prevLevel = this.room?.customLevel;
      this.room = {
        ...msg.room,
        customLevel: msg.room.customLevel !== undefined ? msg.room.customLevel : prevLevel,
      };
      this.peers.clear();
      this.seq = 0;
      this.emit({ type: 'started', room: this.room, startedAt: msg.startedAt });
      this.emit({ type: 'room', room: this.room, selfId: this.selfId });
      return;
    }

    if (msg.type === 'room:returned') {
      const prevLevel = this.room?.customLevel;
      this.room = {
        ...msg.room,
        customLevel: msg.room.customLevel !== undefined ? msg.room.customLevel : prevLevel,
      };
      this.peers.clear();
      this.emit({ type: 'returned', room: this.room });
      this.emit({ type: 'room', room: this.room, selfId: this.selfId });
      return;
    }

    if (msg.type === 'game:peer_state') {
      const now = performance.now();
      const existing = this.peers.get(msg.peerId);
      if (existing) {
        if (msg.state.seq <= existing.target.seq) return;
        // Snap immediately on room change or huge teleport so peers don't smear across map
        const jumpDist = Math.hypot(msg.state.x - existing.curX, msg.state.y - existing.curY);
        if (msg.state.roomId !== existing.target.roomId || jumpDist > 420) {
          existing.curX = msg.state.x;
          existing.curY = msg.state.y;
        }
        existing.target = msg.state;
        existing.updatedAt = now;
      } else {
        this.peers.set(msg.peerId, {
          id: msg.peerId,
          target: msg.state,
          curX: msg.state.x,
          curY: msg.state.y,
          curFlip: msg.state.visualFlip,
          curTilt: msg.state.tiltAngle,
          curSx: msg.state.sx,
          curSy: msg.state.sy,
          updatedAt: now,
        });
      }
      return;
    }

    if (msg.type === 'game:peer_event') {
      if (msg.kind === 'emote' && msg.emote) {
        const peer = this.peers.get(msg.peerId);
        if (peer) {
          peer.emote = msg.emote;
          peer.emoteUntil = performance.now() + 2600;
        }
      }
      this.emit({
        type: 'peer_event',
        peerId: msg.peerId,
        kind: msg.kind,
        roomId: msg.roomId,
        elapsedTime: msg.elapsedTime,
        emote: msg.emote,
      });
      return;
    }

    if (msg.type === 'room:error') {
      if (msg.code === 'NOT_FOUND') {
        this.lastRoomCode = null;
        this.reconnectToken = null;
      }
      this.emit({ type: 'error', code: msg.code, message: msg.message });
    }
  }

  private syncPeerMembership(room: OnlineRoomSnapshot): void {
    const validIds = new Set(room.players.map((p) => p.id));
    for (const pid of [...this.peers.keys()]) {
      if (!validIds.has(pid)) this.peers.delete(pid);
    }
  }

  public async createRoom(cfg: {
    name: string;
    colorHex: string;
    mode: OnlineGameMode;
    chapterIndex: number;
    startRoomId?: string | null;
    solidPlayers: boolean;
    customCode?: string | null;
    customLevel?: LevelData | null;
  }): Promise<void> {
    this.lastName = cfg.name;
    this.lastColor = cfg.colorHex;
    await this.connect();
    this.send({
      type: 'room:create',
      name: cfg.name,
      colorHex: cfg.colorHex,
      mode: cfg.mode,
      chapterIndex: cfg.chapterIndex,
      startRoomId: cfg.startRoomId ?? null,
      solidPlayers: cfg.solidPlayers,
      customCode: cfg.customCode ?? null,
      customLevel: cfg.customLevel ?? null,
    });
  }

  public async joinRoom(cfg: { code: string; name: string; colorHex: string }): Promise<void> {
    this.lastName = cfg.name;
    this.lastColor = cfg.colorHex;
    this.reconnectToken = null;
    await this.connect();
    this.send({
      type: 'room:join',
      code: cfg.code,
      name: cfg.name,
      colorHex: cfg.colorHex,
    });
  }

  public leaveRoom(): void {
    this.send({ type: 'room:leave' });
    this.room = null;
    this.selfId = null;
    this.lastRoomCode = null;
    this.reconnectToken = null;
    this.peers.clear();
    this.emit({ type: 'room', room: null, selfId: null });
  }

  public updatePlayer(patch: { name?: string; colorHex?: string; ready?: boolean }): void {
    if (patch.name !== undefined) this.lastName = patch.name;
    if (patch.colorHex !== undefined) this.lastColor = patch.colorHex;
    this.send({ type: 'room:update_player', ...patch });
  }

  public updateSettings(patch: {
    mode?: OnlineGameMode;
    chapterIndex?: number;
    solidPlayers?: boolean;
    customCode?: string | null;
    customLevel?: LevelData | null;
  }): void {
    this.send({ type: 'room:update_settings', ...patch });
  }

  public startMatch(): void {
    this.send({ type: 'room:start' });
  }

  public returnToLobby(): void {
    this.send({ type: 'room:return_lobby' });
  }

  public sendLocalState(state: Omit<OnlinePeerMotionState, 'seq'>): void {
    if (!this.room || this.room.status !== 'playing') return;
    if (!this.wire && this.ws?.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    // 25 Hz outbound updates keep motion crisp with minimal bandwidth
    if (now - this.lastSendAt < 40) return;
    this.lastSendAt = now;
    this.seq++;
    this.send({
      type: 'game:state',
      state: { ...state, seq: this.seq },
    });
  }

  public sendGameEvent(ev: { kind: 'exit' | 'death' | 'room_win' | 'emote'; roomId?: string; elapsedTime?: number; emote?: string }): void {
    if (!this.room || this.room.status !== 'playing') return;
    this.send({ type: 'game:event', ...ev });
  }

  public getInterpolatedPeers(localRoomId: string): RenderableOnlinePeer[] {
    if (!this.room) return [];
    const now = performance.now();
    const out: RenderableOnlinePeer[] = [];
    for (const info of this.room.players) {
      if (info.id === this.selfId || !info.connected) continue;
      const sample = this.peers.get(info.id);
      if (!sample) continue;
      if (localRoomId && sample.target.roomId && sample.target.roomId !== localRoomId) continue;

      const lerp = 0.28;
      sample.curX += (sample.target.x - sample.curX) * lerp;
      sample.curY += (sample.target.y - sample.curY) * lerp;
      sample.curFlip += (sample.target.visualFlip - sample.curFlip) * lerp;
      sample.curTilt += (sample.target.tiltAngle - sample.curTilt) * lerp;
      sample.curSx += (sample.target.sx - sample.curSx) * lerp;
      sample.curSy += (sample.target.sy - sample.curSy) * lerp;

      out.push({
        id: info.id,
        slotIndex: info.slotIndex,
        name: info.name,
        colorHex: info.colorHex,
        x: sample.curX,
        y: sample.curY,
        vx: sample.target.vx,
        vy: sample.target.vy,
        facing: sample.target.facing,
        gravDir: sample.target.gravDir,
        visualFlip: sample.curFlip,
        tiltAngle: sample.curTilt,
        sx: sample.curSx,
        sy: sample.curSy,
        state: sample.target.state,
        runCycle: sample.target.runCycle,
        dashActive: sample.target.dashActive,
        inBubble: sample.target.inBubble,
        roomId: sample.target.roomId,
        raceRoomWins: info.raceRoomWins,
        deaths: info.deaths,
        emote: sample.emoteUntil && now < sample.emoteUntil ? sample.emote : undefined,
        emoteUntil: sample.emoteUntil,
      });
    }
    return out;
  }
}

export const onlineClient = new OnlineMultiplayerClient();
