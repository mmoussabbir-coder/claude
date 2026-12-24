import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ClientWsMessage, OnlinePeerMotionState, OnlineRoomSnapshot, ServerWsMessage } from './onlineProtocol';
import { RoomWire, type OpenRoom, type PageLobby, type PagePeer, type PageRoom } from './roomWire';

// A stand-in for the room lent by the page: what each one publishes reaches the others a little later, as plain JSON.
const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const LAG = 15;

function house(): { open: (peer: string) => { lobby: PageLobby; vanish: () => void; biggest: () => number } } {
  const rooms = new Map<string, Map<string, { presence: Record<string, unknown>; fns: Set<() => void> }>>();
  const spread = (name: string): void => {
    setTimeout(() => rooms.get(name)?.forEach((d) => d.fns.forEach((fn) => fn())), LAG);
  };
  return {
    open: (peer) => {
      let biggest = 0;
      const enter = (name: string): PageRoom => {
        if (!rooms.has(name)) rooms.set(name, new Map());
        const all = rooms.get(name)!;
        const me = { presence: {} as Record<string, unknown>, fns: new Set<() => void>() };
        // The others know of it later, me included.
        setTimeout(() => {
          all.set(peer, me);
          spread(name);
        }, LAG);
        return {
          presence: async (patch) => {
            const merged = { ...me.presence, ...(JSON.parse(JSON.stringify(patch)) as Record<string, unknown>) };
            for (const k of Object.keys(merged)) if (merged[k] === null) delete merged[k];
            const size = Buffer.byteLength(JSON.stringify(merged));
            assert.ok(size <= 4096, `presence too big: ${size}`);
            biggest = Math.max(biggest, size);
            setTimeout(() => {
              me.presence = merged;
              spread(name);
            }, LAG);
            me.presence = merged;
          },
          peers: () => [...all].map(([id, d]): PagePeer => ({ peer: id, kind: 'viewer', sameTab: id === peer, presence: d.presence })),
          onPeers: (fn) => {
            me.fns.add(fn);
            setTimeout(fn, 0);
            return () => me.fns.delete(fn);
          },
          leave: async () => {
            all.delete(peer);
            spread(name);
          },
        };
      };
      const lobby = enter('') as PageLobby;
      lobby.join = async (name) => enter(name);
      return {
        lobby,
        vanish: () => rooms.forEach((all, name) => all.delete(peer) && spread(name)),
        biggest: () => biggest,
      };
    },
  };
}

function player(h: ReturnType<typeof house>, id: string) {
  const door = h.open(id);
  const got: ServerWsMessage[] = [];
  let open: OpenRoom[] = [];
  const wire = new RoomWire(door.lobby, (m) => got.push(m), (r) => (open = r), () => {});
  const last = (): OnlineRoomSnapshot => [...got].reverse().flatMap((m) => ('room' in m ? [m.room] : []))[0];
  return {
    id,
    wire,
    got,
    last,
    open: () => open,
    vanish: () => {
      wire.close();
      door.vanish();
    },
    biggest: door.biggest,
    count: (type: ServerWsMessage['type']) => got.filter((m) => m.type === type).length,
    until: async (what: string, ok: () => boolean, ms = 7000) => {
      for (const t0 = Date.now(); Date.now() - t0 < ms; await wait(10)) if (ok()) return;
      assert.fail(`${id}: ${what}`);
    },
  };
}

const create: ClientWsMessage = { type: 'room:create', name: 'Ada', colorHex: '#2ee56e', mode: 'race', chapterIndex: 3, solidPlayers: false };
const at = (x: number, seq: number): OnlinePeerMotionState => ({
  x, y: 200, vx: 120, vy: 0, facing: 1, gravDir: 1, visualFlip: 1, tiltAngle: 0, sx: 1, sy: 1, state: 'run', runCycle: 3, dashActive: false, inBubble: false,
  hp: 5, maxHp: 5, gravCharge: 0, roomId: 'pw_c65_tempete', raceRoomWins: 0, deaths: 0, seq,
});

test('a room is opened, found by its code, played in and brought back to the lobby', async () => {
  const h = house();
  const a = player(h, 'aaa');
  const b = player(h, 'bbb');
  a.wire.send(create);
  await a.until('is in', () => a.count('room:joined') === 1);
  const code = a.last().code;
  assert.match(code, /^[A-Z2-9]{4}$/);
  assert.equal(a.last().chapterIndex, 3);
  await b.until('sees the open room', () => b.open().some((r) => r.code === code && r.host === 'Ada'));

  b.wire.send({ type: 'room:join', code, name: 'Bo', colorHex: '#2ee56e' });
  await b.until('is in', () => b.count('room:joined') === 1);
  await a.until('sees the other', () => a.last().players.length === 2);
  for (const p of [a, b]) {
    assert.deepEqual(p.last().players.map((x) => [x.name, x.slotIndex, x.isHost, x.ready]), [['Ada', 0, true, true], ['Bo', 1, false, false]]);
    assert.equal(p.last().hostId, 'aaa');
  }
  assert.notEqual(b.last().players[0].colorHex, b.last().players[1].colorHex, 'no two players of one colour');

  // Only the host starts.
  b.wire.send({ type: 'room:start' });
  b.wire.send({ type: 'room:update_player', ready: true });
  await a.until('sees the other ready', () => a.last().players[1].ready);
  assert.equal(a.count('room:started'), 0);
  a.wire.send({ type: 'room:start' });
  await b.until('starts', () => b.count('room:started') === 1);
  assert.equal(a.count('room:started'), 1);

  for (let i = 1; i <= 12; i++) {
    a.wire.send({ type: 'game:state', state: at(100 + i, i) });
    await wait(12);
  }
  await b.until('sees the movement', () => b.got.some((m) => m.type === 'game:peer_state' && m.state.seq === 12));
  const moves = b.got.flatMap((m) => (m.type === 'game:peer_state' ? [m] : []));
  assert.ok(moves.every((m, i) => m.peerId === 'aaa' && (i === 0 || m.state.seq > moves[i - 1].state.seq)));
  assert.equal(moves.at(-1)!.state.x, 112);

  // The first through a room wins it, once.
  b.wire.send({ type: 'game:event', kind: 'death', roomId: 'pw_x' });
  b.wire.send({ type: 'game:event', kind: 'room_win', roomId: 'pw_x' });
  await wait(LAG * 4);
  a.wire.send({ type: 'game:event', kind: 'room_win', roomId: 'pw_x' });
  a.wire.send({ type: 'game:event', kind: 'emote', emote: '👋' });
  await b.until('gets the greeting', () => b.got.some((m) => m.type === 'game:peer_event' && m.kind === 'emote' && m.emote === '👋'));
  await a.until('counts', () => a.last().players[1].raceRoomWins === 1 && a.last().players[1].deaths === 1);
  assert.equal(a.last().players[0].raceRoomWins, 0);
  assert.equal(a.got.filter((m) => m.type === 'game:peer_event' && m.kind === 'room_win').length, 1);

  a.wire.send({ type: 'room:return_lobby' });
  await b.until('is back', () => b.count('room:returned') === 1);
  assert.deepEqual(b.last().players.map((p) => p.ready), [true, false]);

  // A second game: the old movement is not taken for the new one, and everybody counts from nothing.
  const before = b.count('game:peer_state');
  a.wire.send({ type: 'room:start' });
  await b.until('starts again', () => b.count('room:started') === 2);
  await b.until('has nothing', () => b.last().players.every((p) => p.deaths === 0 && p.raceRoomWins === 0));
  await wait(LAG * 3);
  assert.equal(b.count('game:peer_state'), before);
  a.wire.send({ type: 'game:state', state: at(5, 1) });
  await b.until('moves again', () => b.count('game:peer_state') === before + 1);
  assert.equal(a.count('room:started'), 2);
  a.vanish();
  b.vanish();
});

test('somebody else leads when the host leaves; a wrong code says so; nine do not fit', async () => {
  const h = house();
  const all = Array.from({ length: 9 }, (_, i) => player(h, `p${i}`));
  const [a, ...others] = all;
  a.wire.send({ ...create, mode: 'coop' } as ClientWsMessage);
  await a.until('is in', () => a.count('room:joined') === 1);
  const code = a.last().code;
  for (const p of others.slice(0, 7)) {
    p.wire.send({ type: 'room:join', code, name: p.id, colorHex: '#ff4d5a' });
    await p.until('is in', () => p.count('room:joined') === 1);
  }
  await a.until('is full', () => a.last().players.length === 8);
  assert.equal(new Set(a.last().players.map((p) => p.colorHex)).size, 8);
  const late = others[7];
  late.wire.send({ type: 'room:join', code, name: 'late', colorHex: '#ff4d5a' });
  await late.until('is told', () => late.got.some((m) => m.type === 'room:error' && m.code === 'ROOM_FULL'));
  assert.equal(a.last().players.length, 8);

  a.wire.send({ type: 'room:start' });
  await others[6].until('starts', () => others[6].count('room:started') === 1);
  for (let i = 0; i < 60; i++) a.wire.send({ type: 'game:event', kind: 'room_win', roomId: `pw_a_long_room_name_${i}` });
  a.wire.send({ type: 'game:state', state: at(123456.789, 1e6) });
  await wait(LAG * 3);
  assert.ok(a.biggest() < 3600, `room left in the page's limit: ${a.biggest()}`);

  a.vanish();
  await others[3].until('has a new host', () => others[3].last().hostId === 'p1' && others[3].last().players.length === 7);
  assert.equal(others[3].last().status, 'playing');
  assert.equal(others[3].count('room:started'), 1, 'the game goes on');
  others[0].wire.send({ type: 'room:return_lobby' });
  await others[5].until('is back', () => others[5].count('room:returned') === 1);

  late.wire.send({ type: 'room:join', code: code === 'AAAA' ? 'BBBB' : 'AAAA', name: 'late', colorHex: '#ff4d5a' });
  await late.until('is told', () => late.got.some((m) => m.type === 'room:error' && m.code === 'NOT_FOUND'));
  for (const p of others) p.vanish();
});

test('what the others publish is never trusted', async () => {
  const h = house();
  const a = player(h, 'aaa');
  a.wire.send(create);
  await a.until('is in', () => a.count('room:joined') === 1);
  const door = h.open('zzz');
  const room = await door.lobby.join(`doublure-${a.last().code.toLowerCase()}`);
  await room.presence({ p: { n: '\u0000'.repeat(4) + 'x'.repeat(300), c: 'url(javascript:1)', j: 'never', r: 'yes', d: -4, f: 'NaN' }, e: [{ n: 'a', k: 'hack' }, 7, null], s: { x: 'far', seq: 1 } });
  await a.until('sees it', () => a.last().players.length === 2);
  const z = a.last().players[1];
  assert.equal(z.name.length, 20);
  assert.match(z.colorHex, /^#[0-9a-f]{6}$/);
  assert.equal(z.deaths, 0);
  a.vanish();
  door.vanish();
});
