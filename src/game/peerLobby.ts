// Playing online from a plain web page with no server of its own: the players' computers talk to each other directly.
// Public relays are only used to find each other (by the code of the room); nothing of the game goes through them.
//
// It offers the same "room" as a page on claude.ai (see roomWire.ts): everyone keeps one small object the others read.

import { joinRoom, type JsonValue } from 'trystero';
import type { PageLobby, PagePeer, PageRoom } from './roomWire';

declare const __GP_RELAYS__: string[] | undefined;
const RELAYS = typeof __GP_RELAYS__ !== 'undefined' ? __GP_RELAYS__ : undefined;

type Bag = Record<string, unknown>;
/** Movement goes out 25 times a second: everything asked for in between leaves together. */
const SEND_MS = 30;
/** A sign of life when nothing changes, and how long a silent player is still counted in. */
const ALIVE_MS = 2000;
const SILENT_MS = 9000;

async function enter(name: string): Promise<PageRoom> {
  const room = joinRoom({ appId: 'la-doublure-theatre-du-contrepoids', identity: 'none', relayConfig: { ...(RELAYS ? { urls: RELAYS } : { redundancy: 8 }), warnOnRelayFailure: false } }, name);
  const wire = room.makeAction<JsonValue>('me');
  const others = new Map<string, Readonly<Bag>>();
  const lastHeard = new Map<string, number>();
  let sentAt = 0;
  const heard = new Set<() => void>();
  let mine: Bag = {};
  let trouble: string | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let left = false;
  let list: readonly PagePeer[] = [];

  const me = (await room.getSelf()).peerId;
  const refresh = (): void => {
    list = [
      { peer: me, kind: 'viewer', sameTab: true, presence: mine },
      ...[...others].map(([peer, presence]) => ({ peer, kind: 'viewer', sameTab: false, presence })),
    ];
    if (!left) heard.forEach((fn) => fn());
  };
  const send = (target?: string): void => {
    if (left) return;
    if (!target) sentAt = Date.now();
    void wire.send(mine as JsonValue, target ? { target } : undefined).catch(() => {});
  };

  room.onPeerJoin(({ peerId }) => {
    others.set(peerId, others.get(peerId) ?? {});
    lastHeard.set(peerId, Date.now());
    send(peerId);
    refresh();
  });
  room.onPeerLeave(({ peerId }) => {
    others.delete(peerId);
    refresh();
  });
  wire.onMessage((data, { peerId }) => {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    others.set(peerId, data as Bag);
    lastHeard.set(peerId, Date.now());
    refresh();
  });
  // A closed page or a cut connection says nothing: whoever has gone quiet is out, and back as soon as they are heard.
  const pulse = setInterval(() => {
    if (Date.now() - sentAt > ALIVE_MS) send();
    const gone = [...others.keys()].filter((id) => Date.now() - (lastHeard.get(id) ?? 0) > SILENT_MS);
    for (const id of gone) others.delete(id);
    if (gone.length) refresh();
  }, 1000);
  const goodbye = (): void => void room.leave().catch(() => {});
  window.addEventListener('pagehide', goodbye);
  // Found each other, but one of the two networks lets nobody in.
  room.onError((e) => {
    if (e.code === 'peer-connect-failed') trouble = 'BLOCKED';
    else if (e.code === 'relay-failed' && !others.size) trouble = 'UNAVAILABLE';
  });
  refresh();

  return {
    presence: async (patch) => {
      const next = { ...mine, ...patch };
      for (const k of Object.keys(next)) if (next[k] === null) delete next[k];
      mine = next;
      refresh();
      timer ??= setTimeout(() => {
        timer = null;
        send();
      }, SEND_MS);
    },
    peers: () => list,
    onPeers: (fn) => {
      heard.add(fn);
      queueMicrotask(fn);
      return () => heard.delete(fn);
    },
    leave: async () => {
      left = true;
      clearInterval(pulse);
      window.removeEventListener('pagehide', goodbye);
      if (timer) clearTimeout(timer);
      heard.clear();
      await room.leave();
    },
    trouble: () => trouble,
  };
}

/** Nobody is listed here: the rooms of strangers are none of our business, a code is needed. */
export function openPeerLobby(): PageLobby {
  return { join: enter, presence: async () => {}, peers: () => [], onPeers: () => () => {}, findMs: 18_000 };
}
