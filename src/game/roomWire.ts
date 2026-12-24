// Playing online without a server: on claude.ai the page lends a "room", elsewhere the players' computers talk to each
// other (peerLobby.ts). Either way everyone keeps one small object that all the others can read. There is no referee, so the host's object carries the
// settings, the order of the players and the score; if the host leaves, whoever has been there longest takes over.
//
// It speaks the same messages as server.ts, so OnlineMultiplayerClient and the screens do not know the difference.

import {
  asRoomId,
  isAllowedColorHex,
  isValidRoomCode,
  MAX_ONLINE_CHAPTER,
  MAX_ONLINE_PLAYERS,
  normalizeRoomCode,
  ONLINE_COLOR_HEXES,
  ROOM_CODE_ALPHABET,
  sanitizeDisplayName,
  sanitizeMotionState,
  type ClientWsMessage,
  type OnlineRoomSnapshot,
  type ServerWsMessage,
} from './onlineProtocol';

type Bag = Record<string, unknown>;

/** The part of the page's room used here. */
export interface PagePeer {
  peer: string;
  kind: string;
  sameTab: boolean;
  presence: Readonly<Bag>;
}
export interface PageRoom {
  presence(patch: Bag): Promise<void>;
  peers(): readonly PagePeer[];
  onPeers(fn: () => void, onError?: (e: { code: string }) => void): () => void;
  leave?(): Promise<void>;
  /** Why the others may not be reachable, when that is known. */
  trouble?(): string | null;
}
export interface PageLobby extends PageRoom {
  /** How long the others may take to show up. */
  findMs?: number;
  join(name: string): Promise<PageRoom>;
}

export interface OpenRoom {
  code: string;
  host: string;
  players: number;
  playing: boolean;
}

type EventKind = 'exit' | 'death' | 'room_win' | 'emote';
interface Said {
  n: number;
  g: number;
  k: EventKind;
  r?: string;
  t?: number;
  m?: string;
}
/** What a player says of herself. */
interface Self {
  n: string;
  c: string;
  r: boolean;
  /** When she came in, on her own clock. */
  j: number;
  /** The game these count for. */
  g: number;
  d: number;
  f: number | null;
}
/** What the host says for everybody. */
interface Table {
  /** Goes up each time somebody else takes over: the highest one is the host. */
  t: number;
  g: number;
  st: 0 | 1;
  m: 'coop' | 'race';
  c: number;
  r: string | null;
  so: boolean;
  /** The players in order, by peer. */
  sl: string[];
  w: Record<string, number>;
  /** Rooms already won in this race. */
  a: string[];
}

const KEPT_EVENTS = 5;
const KEPT_ROOMS = 40;
const FIND_MS = 5000;
/** The host may only be reconnecting. */
const TAKE_OVER_MS = 3500;

const obj = (v: unknown): Bag | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Bag) : null);
const int = (v: unknown, min: number, max: number, or = min): number => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : or;
};
const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const r2 = (v: number, k = 100): number => Math.round(v * k) / k;

function readSelf(raw: unknown): Self | null {
  const s = obj(raw);
  if (!s) return null;
  const color = typeof s.c === 'string' && isAllowedColorHex(s.c) ? s.c.toLowerCase() : ONLINE_COLOR_HEXES[0];
  return {
    n: sanitizeDisplayName(typeof s.n === 'string' ? s.n : ''),
    c: color,
    r: s.r === true,
    j: Number.isFinite(Number(s.j)) ? Number(s.j) : Infinity,
    g: int(s.g, 0, 1e6),
    d: int(s.d, 0, 9999),
    f: typeof s.f === 'number' && s.f >= 0 ? Math.min(36000, s.f) : null,
  };
}

function readTable(raw: unknown): Table | null {
  const h = obj(raw);
  if (!h) return null;
  const wins: Record<string, number> = {};
  for (const [k, v] of Object.entries(obj(h.w) ?? {}).slice(0, 16)) wins[k] = int(v, 0, 999);
  return {
    t: int(h.t, 1, 1e6),
    g: int(h.g, 0, 1e6),
    st: h.st === 1 ? 1 : 0,
    m: h.m === 'race' ? 'race' : 'coop',
    c: int(h.c, 1, MAX_ONLINE_CHAPTER),
    r: asRoomId(h.r),
    so: h.so === true,
    sl: (Array.isArray(h.sl) ? h.sl : []).filter((x): x is string => typeof x === 'string').slice(0, MAX_ONLINE_PLAYERS),
    w: wins,
    a: (Array.isArray(h.a) ? h.a : []).filter((x): x is string => typeof x === 'string').slice(-KEPT_ROOMS),
  };
}

function readSaid(raw: unknown): Said[] {
  if (!Array.isArray(raw)) return [];
  const out: Said[] = [];
  for (const x of raw.slice(-KEPT_EVENTS)) {
    const e = obj(x);
    if (!e || (e.k !== 'exit' && e.k !== 'death' && e.k !== 'room_win' && e.k !== 'emote')) continue;
    out.push({
      n: int(e.n, 0, 1e9),
      g: int(e.g, 0, 1e6),
      k: e.k,
      r: asRoomId(e.r) ?? undefined,
      t: typeof e.t === 'number' && e.t >= 0 ? Math.min(36000, e.t) : undefined,
      m: typeof e.m === 'string' ? e.m.slice(0, 12) : undefined,
    });
  }
  return out;
}

interface Member {
  id: string;
  self: Self;
  table: Table | null;
  raw: Readonly<Bag>;
}

export class RoomWire {
  private room: PageRoom | null = null;
  private stopPeers: (() => void) | null = null;
  private code = '';
  private me = '';
  private self: Self | null = null;
  private table: Table | null = null;
  /** The last table heard: what a new host starts from. */
  private lastTable: Table | null = null;
  private hostLostAt = 0;
  private admitted = false;
  private game = 0;
  private playing = false;
  private startedAt: number | null = null;
  private lastSnapshot = '';
  private said: Said[] = [];
  private saidCount = 0;
  /** The last event told, and the last one counted by the host, by player. */
  private heard = new Map<string, number>();
  private awarded = new Map<string, number>();
  private seen = new Map<string, number>();
  private turn = 0;
  private ticker: ReturnType<typeof setInterval>;
  private stopLobby: () => void;
  private lastOpen = '';

  constructor(
    private lobby: PageLobby,
    private say: (msg: ServerWsMessage) => void,
    private onOpenRooms: (rooms: OpenRoom[]) => void,
    private onLost: () => void
  ) {
    this.stopLobby = lobby.onPeers(() => this.tellOpenRooms(), () => this.lost());
    this.ticker = setInterval(() => this.update(), 500);
  }

  public close(): void {
    this.leave();
    clearInterval(this.ticker);
    this.stopLobby();
  }

  private lost(): void {
    this.leave();
    this.onLost();
  }

  public send(msg: ClientWsMessage): void {
    switch (msg.type) {
      case 'room:create':
        void this.create(msg).catch(() => this.failed());
        break;
      case 'room:join':
        void this.join(msg).catch(() => this.failed());
        break;
      case 'room:leave':
        this.leave();
        break;
      case 'room:update_player':
        if (!this.self) break;
        if (msg.name !== undefined) this.self.n = sanitizeDisplayName(msg.name, this.self.n);
        if (msg.colorHex && isAllowedColorHex(msg.colorHex)) this.self.c = msg.colorHex.toLowerCase();
        if (msg.ready !== undefined) this.self.r = msg.ready;
        this.publish();
        break;
      case 'room:update_settings':
        if (!this.table) break;
        if (msg.mode === 'coop' || msg.mode === 'race') this.table.m = msg.mode;
        if (typeof msg.chapterIndex === 'number') {
          this.table.c = int(msg.chapterIndex, 1, MAX_ONLINE_CHAPTER);
          this.table.r = null;
        }
        if (typeof msg.solidPlayers === 'boolean') this.table.so = msg.solidPlayers;
        this.publish();
        break;
      case 'room:start':
        if (!this.table || this.table.st === 1) break;
        this.table = { ...this.table, st: 1, g: this.table.g + 1, w: {}, a: [] };
        this.publish();
        break;
      case 'room:return_lobby':
        if (!this.table) break;
        this.table.st = 0;
        this.publish();
        break;
      case 'game:state':
        if (!this.room || !this.playing) break;
        void this.room
          .presence({
            s: {
              ...msg.state,
              x: r2(msg.state.x, 10),
              y: r2(msg.state.y, 10),
              vx: Math.round(msg.state.vx),
              vy: Math.round(msg.state.vy),
              visualFlip: r2(msg.state.visualFlip),
              tiltAngle: r2(msg.state.tiltAngle, 1000),
              sx: r2(msg.state.sx),
              sy: r2(msg.state.sy),
              runCycle: r2(msg.state.runCycle),
              gravCharge: Math.round(msg.state.gravCharge),
              g: this.game,
            },
          })
          .catch(() => {});
        break;
      case 'game:event':
        this.tell(msg.kind, msg.roomId, msg.elapsedTime, msg.emote);
        break;
      case 'ping':
        break;
    }
  }

  private failed(): void {
    this.leave();
    this.say({ type: 'room:error', code: 'UNAVAILABLE', message: 'Online play is not available here.' });
  }

  private refuse(code: string, message: string): void {
    this.leave();
    this.say({ type: 'room:error', code, message });
  }

  private async enter(code: string): Promise<boolean> {
    this.leave();
    const turn = ++this.turn;
    const room = await this.lobby.join(`doublure-${code.toLowerCase()}`);
    if (turn !== this.turn) {
      void room.leave?.().catch(() => {});
      return false;
    }
    this.room = room;
    this.code = code;
    this.stopPeers = room.onPeers(() => this.update(), () => this.failed());
    for (const t0 = Date.now(); Date.now() - t0 < FIND_MS; await wait(50)) {
      if (turn !== this.turn) return false;
      this.me = room.peers().find((p) => p.sameTab)?.peer ?? '';
      if (this.me) return true;
    }
    throw new Error('no answer');
  }

  private async create(msg: Extract<ClientWsMessage, { type: 'room:create' }>): Promise<void> {
    let code = '';
    for (const b of crypto.getRandomValues(new Uint8Array(4))) code += ROOM_CODE_ALPHABET[b % ROOM_CODE_ALPHABET.length];
    if (!(await this.enter(code))) return;
    this.self = {
      n: sanitizeDisplayName(msg.name || 'Hôte'),
      c: isAllowedColorHex(msg.colorHex || '') ? msg.colorHex.toLowerCase() : ONLINE_COLOR_HEXES[0],
      r: true,
      j: Date.now(),
      g: 0,
      d: 0,
      f: null,
    };
    this.table = {
      t: 1,
      g: 0,
      st: 0,
      m: msg.mode === 'race' ? 'race' : 'coop',
      c: int(msg.chapterIndex, 1, MAX_ONLINE_CHAPTER),
      r: asRoomId(msg.startRoomId),
      so: Boolean(msg.solidPlayers),
      sl: [this.me],
      w: {},
      a: [],
    };
    this.publish();
  }

  private async join(msg: Extract<ClientWsMessage, { type: 'room:join' }>): Promise<void> {
    const code = normalizeRoomCode(msg.code || '');
    if (!isValidRoomCode(code)) {
      this.refuse('INVALID_CODE', 'Invalid room code format.');
      return;
    }
    if (!(await this.enter(code))) return;
    const turn = this.turn;
    const findMs = this.lobby.findMs ?? FIND_MS;
    for (const t0 = Date.now(); Date.now() - t0 < findMs && !this.members().some((m) => m.table); await wait(60)) if (turn !== this.turn) return;
    if (turn !== this.turn) return;
    const there = this.members();
    const host = this.hostOf(there);
    if (!host) {
      this.refuse(this.room?.trouble?.() ?? 'NOT_FOUND', 'Room not found or expired.');
      return;
    }
    if (there.length >= MAX_ONLINE_PLAYERS) {
      this.refuse('ROOM_FULL', 'Room is full (8/8 players).');
      return;
    }
    const used = new Set(there.map((m) => m.self.c));
    const wanted = (msg.colorHex || '').toLowerCase();
    this.self = {
      n: sanitizeDisplayName(msg.name || `P${there.length + 1}`),
      c: isAllowedColorHex(wanted) && !used.has(wanted) ? wanted : ONLINE_COLOR_HEXES.find((c) => !used.has(c)) ?? ONLINE_COLOR_HEXES[0],
      r: false,
      j: Date.now(),
      g: host.table!.g,
      d: 0,
      f: null,
    };
    this.publish();
    await wait(FIND_MS);
    if (turn === this.turn && !this.admitted) this.refuse('ROOM_FULL', 'Room is full (8/8 players).');
  }

  private leave(): void {
    this.turn++;
    this.stopPeers?.();
    this.stopPeers = null;
    if (this.room) {
      void this.room.leave?.().catch(() => {});
      void this.lobby.presence({ salon: null }).catch(() => {});
    }
    this.room = null;
    this.self = null;
    this.table = null;
    this.lastTable = null;
    this.hostLostAt = 0;
    this.admitted = false;
    this.playing = false;
    this.startedAt = null;
    this.game = 0;
    this.lastSnapshot = '';
    this.said = [];
    this.saidCount = 0;
    this.heard.clear();
    this.awarded.clear();
    this.seen.clear();
    this.lastOpen = '';
  }

  /** Everybody in the room, me from what I hold rather than from the echo. */
  private members(): Member[] {
    if (!this.room) return [];
    const out: Member[] = [];
    for (const p of this.room.peers()) {
      if (p.kind !== 'viewer') continue;
      if (p.peer === this.me) {
        if (this.self) out.push({ id: this.me, self: this.self, table: this.table, raw: { e: this.said } });
        continue;
      }
      const self = readSelf(p.presence.p);
      if (self) out.push({ id: p.peer, self, table: readTable(p.presence.h), raw: p.presence });
    }
    return out;
  }

  private hostOf(members: Member[]): Member | null {
    let host: Member | null = null;
    for (const m of members)
      if (m.table && (!host || m.table.t > host.table!.t || (m.table.t === host.table!.t && m.id < host.id))) host = m;
    return host;
  }

  /** Puts what I am, and the table if I am the host, where the others read it. */
  private publish(): void {
    if (!this.room || !this.self) return;
    void this.room.presence({ p: { ...this.self }, h: this.table ? { ...this.table } : null, e: this.said.slice() }).catch(() => {});
    this.update();
  }

  private tell(k: EventKind, roomId?: string, elapsed?: number, emote?: string): void {
    if (!this.self || !this.playing) return;
    if (k === 'death') this.self.d++;
    if (k === 'exit') {
      if (this.self.f !== null) return;
      this.self.f = r2(elapsed !== undefined && elapsed >= 0 ? Math.min(36000, elapsed) : (Date.now() - (this.startedAt ?? Date.now())) / 1000);
    }
    this.said = [
      ...this.said,
      { n: ++this.saidCount, g: this.game, k, r: roomId?.slice(0, 64), t: k === 'exit' ? this.self.f ?? undefined : elapsed && r2(elapsed), m: emote?.slice(0, 12) },
    ].slice(-KEPT_EVENTS);
    this.publish();
  }

  private updating = false;
  /** Reads the room again: who is there, who leads, what changed. */
  private update(): void {
    if (this.updating || !this.room || !this.self) return;
    this.updating = true;
    try {
      this.read();
    } finally {
      this.updating = false;
    }
  }

  private read(): void {
    const members = this.members();
    let host = this.hostOf(members);
    let mine = false;

    if (!host) {
      // Nobody leads: whoever came first takes over, once it is clear the host is not coming back.
      this.hostLostAt ||= Date.now();
      const eldest = [...members].sort((a, b) => a.self.j - b.self.j || (a.id < b.id ? -1 : 1))[0];
      if (!this.lastTable || Date.now() - this.hostLostAt < TAKE_OVER_MS || eldest?.id !== this.me) return;
      this.table = { ...this.lastTable, t: this.lastTable.t + 1 };
      host = members.find((m) => m.id === this.me)!;
      host.table = this.table;
      mine = true;
    }
    this.hostLostAt = 0;
    if (host.id !== this.me && this.table) {
      this.table = null;
      mine = true;
      void this.lobby.presence({ salon: null }).catch(() => {});
    }

    const table = host.table!;
    if (host.id === this.me) mine = this.lead(table, members) || mine;
    this.lastTable = table;

    if (!table.sl.includes(this.me)) {
      if (mine) this.push();
      return;
    }

    // A new game: everybody counts from nothing.
    const started = table.st === 1 && (table.g !== this.game || !this.playing);
    const returned = table.st === 0 && this.playing;
    const self = this.self!;
    if (table.g !== self.g) {
      self.g = table.g;
      self.d = 0;
      self.f = null;
      mine = true;
    }
    if (returned) {
      self.r = host.id === this.me;
      self.f = null;
      mine = true;
    }
    this.game = table.g;
    this.playing = table.st === 1;
    if (started) {
      this.startedAt = Date.now();
      this.seen.clear();
    } else if (!this.playing) this.startedAt = null;
    if (mine) this.push();

    const snapshot = this.snapshot(table, host.id, members);
    const key = JSON.stringify(snapshot);
    if (!this.admitted) {
      this.admitted = true;
      this.lastSnapshot = key;
      // What was said before I came is not for me.
      for (const m of members) this.heard.set(m.id, Math.max(0, ...readSaid(m.raw.e).map((e) => e.n)));
      this.say({ type: 'room:joined', selfId: this.me, reconnectToken: '', room: snapshot });
      return;
    }
    if (started) this.say({ type: 'room:started', room: snapshot, startedAt: this.startedAt! });
    else if (returned) this.say({ type: 'room:returned', room: snapshot });
    else if (key !== this.lastSnapshot) this.say({ type: 'room:snapshot', room: snapshot });
    this.lastSnapshot = key;

    for (const m of members) if (m.id !== this.me && table.sl.includes(m.id)) this.follow(m);
  }

  private push(): void {
    if (this.room && this.self) void this.room.presence({ p: { ...this.self }, h: this.table ? { ...this.table } : null }).catch(() => {});
  }

  /** The host's work: the order of the players and the score. True when the table changed. */
  private lead(table: Table, members: Member[]): boolean {
    let changed = false;
    const here = new Set(members.map((m) => m.id));
    const kept = table.sl.filter((id) => here.has(id));
    const coming = members.filter((m) => !kept.includes(m.id)).sort((a, b) => a.self.j - b.self.j || (a.id < b.id ? -1 : 1));
    const order = [...kept, ...coming.map((m) => m.id)].slice(0, MAX_ONLINE_PLAYERS);
    if (order.join() !== table.sl.join()) {
      table.sl = order;
      changed = true;
    }
    for (const m of members) {
      const from = this.awarded.get(m.id) ?? 0;
      for (const e of readSaid(m.raw.e)) {
        if (e.n <= from) continue;
        this.awarded.set(m.id, e.n);
        if (table.m !== 'race' || table.st !== 1 || e.g !== table.g) continue;
        const prize = e.k === 'exit' ? `exit-${m.id}` : e.k === 'room_win' ? e.r : undefined;
        if (!prize || table.a.includes(prize)) continue;
        table.a = [...table.a, prize].slice(-KEPT_ROOMS);
        table.w = { ...table.w, [m.id]: (table.w[m.id] ?? 0) + 1 };
        changed = true;
      }
    }
    const open = { code: this.code, n: this.self!.n, k: table.sl.length, s: table.st };
    if (JSON.stringify(open) !== this.lastOpen) {
      this.lastOpen = JSON.stringify(open);
      void this.lobby.presence({ salon: open }).catch(() => {});
    }
    return changed;
  }
  private follow(m: Member): void {
    const s = obj(m.raw.s);
    if (s && this.playing && s.g === this.game) {
      const state = sanitizeMotionState(s);
      if (state && state.seq > (this.seen.get(m.id) ?? -1)) {
        this.seen.set(m.id, state.seq);
        this.say({ type: 'game:peer_state', peerId: m.id, state });
      }
    }
    const said = readSaid(m.raw.e);
    if (!said.length) return;
    const from = this.heard.get(m.id) ?? 0;
    for (const e of said) {
      if (e.n <= from) continue;
      this.heard.set(m.id, e.n);
      if (this.playing && e.g === this.game)
        this.say({ type: 'game:peer_event', peerId: m.id, kind: e.k, roomId: e.r, elapsedTime: e.t, emote: e.m, serverTime: Date.now() });
    }
  }

  private snapshot(table: Table, hostId: string, members: Member[]): OnlineRoomSnapshot {
    const byId = new Map(members.map((m) => [m.id, m]));
    return {
      code: this.code,
      hostId,
      status: table.st === 1 ? 'playing' : 'lobby',
      mode: table.m,
      chapterIndex: table.c,
      startRoomId: table.r,
      customCode: null,
      customLevelName: null,
      customLevel: null,
      solidPlayers: table.so,
      startedAt: this.startedAt,
      players: table.sl.flatMap((id, slotIndex) => {
        const m = byId.get(id);
        if (!m) return [];
        const now = m.self.g === table.g;
        return {
          id,
          slotIndex,
          name: m.self.n,
          colorHex: m.self.c,
          ready: m.self.r,
          isHost: id === hostId,
          connected: true,
          raceRoomWins: table.w[id] ?? 0,
          deaths: now ? m.self.d : 0,
          finishTime: now ? m.self.f : null,
        };
      }),
    };
  }

  private tellOpenRooms(): void {
    const out: OpenRoom[] = [];
    for (const p of this.lobby.peers()) {
      const s = obj(p.presence.salon);
      if (p.kind !== 'viewer' || p.sameTab || !s || typeof s.code !== 'string' || !isValidRoomCode(s.code)) continue;
      out.push({ code: s.code, host: sanitizeDisplayName(typeof s.n === 'string' ? s.n : ''), players: int(s.k, 1, MAX_ONLINE_PLAYERS), playing: s.s === 1 });
    }
    this.onOpenRooms(out);
  }
}
