// What people say while one plays on: the lines of the story that stop nothing (`aside` scenes), and the remarks on
// what the player has just done (doublure/reactions.ts). One voice at a time; the story first.

import React, { useEffect, useRef, useState } from 'react';
import { audioEngine, computeDialogueCharAudio } from '../game/audio';
import { SPEAKERS } from '../game/doublure/people';
import { remarkOn, type Moment } from '../game/doublure/reactions';
import { getLang } from '../game/i18n';
import { getViewScale } from '../game/viewScale';
import { worldToScreen } from '../game/cutsceneAnchors';
import type { GameSimulation } from '../game/simulation';
import type { CutsceneMood, CutsceneSequence, CutsceneSpeakerId, Feeling } from '../game/types';
import { away, quietSpot, type Box, type Scene } from '../game/quietSpot';
import { TILE_SIZE } from '../game/types';
import { SpeechBubble } from './cutscene/DialogueParts';

interface Line { speaker: CutsceneSpeakerId; name: string; text: string; mood?: CutsceneMood; feel?: Feeling }

interface Props {
  simRef: React.RefObject<GameSimulation | null>;
  /** Story scenes to be said, filled by the game loop. */
  queue: React.RefObject<CutsceneSequence[]>;
  /** Nothing is said: a menu is open, or a scene is playing. */
  held: boolean;
  chapterOf: (roomId: string) => number;
  /** Remarks belong to the story: not in the worlds players make. */
  remarks: boolean;
  /** A card from S. has just been picked up. */
  onCard?: (chapter: number) => void;
}

/** What is on the screen, for the choice of a place. */
function sceneOf(sim: GameSimulation): Scene {
  const screenW = window.innerWidth;
  const screenH = window.innerHeight;
  const o = worldToScreen(sim, 0, 0, screenW, screenH, getViewScale());
  const scale = worldToScreen(sim, 1, 0, screenW, screenH, getViewScale()).x - o.x;
  const on = (x: number, y: number) => ({ x: x * scale + o.x, y: y * scale + o.y });
  const taken = [...document.querySelectorAll('.room-hint[data-on="true"], .postcard, .ui-toast')].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0);
  const cleared = document.documentElement.hasAttribute('data-cleared');
  return {
    tiles: sim.tiles,
    tileSize: TILE_SIZE,
    camX: -o.x / scale,
    camY: -o.y / scale,
    scale,
    screenW,
    screenH,
    players: sim.players.map((p) => ({ ...on(p.x, p.y), vx: p.vx, vy: p.vy })),
    busy: [
      ...sim.enemies.filter((e) => e.alive).map((e) => ({ ...on(e.x, e.y), r: 50 * scale })),
      ...sim.duels.map((d) => ({ ...on(d.x, d.y), r: 90 * scale })),
      ...sim.platforms.map((p) => ({ ...on(p.x, p.y), r: (p.w / 2) * scale })),
    ].filter((b) => b.x > -200 && b.y > -200 && b.x < screenW + 200 && b.y < screenH + 200),
    voice: sim.voiceAt && on(sim.voiceAt.x, sim.voiceAt.y),
    taken: [
      ...taken.map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height })),
      // The counters, the buttons and the plan; the sum of a chapter just finished.
      { x: 0, y: 0, w: 440, h: 84 },
      { x: screenW - 250, y: 0, w: 250, h: 180 },
      ...(cleared || sim.sectorBanner ? [{ x: 0, y: 0, w: screenW, h: cleared ? 150 : 104 }] : []),
    ],
  };
}

/** Seconds one stands still before somebody says something. */
const STILL = 22;

export const Asides: React.FC<Props> = ({ simRef, queue, held, chapterOf, remarks, onCard }) => {
  const [lines, setLines] = useState<Line[]>([]);
  const [typed, setTyped] = useState(0);
  /** When the next letter is due: a slow screen shows several at once rather than speak slowly. */
  const due = useRef(0);
  const box = useRef<HTMLDivElement | null>(null);
  const line = lines[0];

  // Watching the play.
  const eye = useRef({ sim: null as GameSimulation | null, deaths: 0, turns: 0, denied: 0, refusals: 0, room: '', roomDeaths: 0, clean: 0, still: 0, idles: 0, x: 0, shards: 0, megas: 0, next: 0, waiting: [] as Array<[Moment, number, number]>, rest: 0 });
  const busy = lines.length > 0;
  useEffect(() => {
    if (held) return;
    const id = window.setInterval(() => {
      const sim = simRef.current;
      if (!sim) return;
      const e = eye.current;
      const shards = sim.collectibles.filter((c) => c.collected && c.kind === 'shard').length;
      const megas = sim.collectibles.filter((c) => c.collected && c.kind === 'mega_shard').length;
      if (e.sim !== sim) Object.assign(e, { sim, deaths: sim.deaths, turns: sim.sideTurns, room: sim.currentRegionId ?? '', roomDeaths: 0, clean: 0, still: 0, shards, megas });
      const story = queue.current?.shift();
      const events: Array<[Moment, number]> = [];
      if (sim.deaths > e.deaths) {
        e.roomDeaths += sim.deaths - e.deaths;
        events.push(['fall', sim.deaths], ['room', e.roomDeaths]);
      }
      e.deaths = sim.deaths;
      const room = sim.currentRegionId ?? '';
      if (room !== e.room) {
        e.clean = e.roomDeaths ? 0 : e.clean + 1;
        e.room = room;
        e.roomDeaths = 0;
        events.push(['fast', e.clean]);
      }
      if (sim.sideTurns > e.turns) events.push(['turn', sim.sideTurns]);
      e.turns = sim.sideTurns;
      if (sim.sideDenied > e.denied) events.push(['refused', ++e.refusals]);
      e.denied = sim.sideDenied;
      if (shards > e.shards) events.push(['ticket', shards]);
      if (megas > e.megas) {
        events.push(['card', megas]);
        if (remarks) onCard?.(chapterOf(room));
      }
      e.shards = shards;
      e.megas = megas;
      if (Math.abs(sim.player.x - e.x) > 3) e.still = 0;
      else if ((e.still += 0.15) > STILL) {
        e.still = -30;
        events.push(['idle', ++e.idles]);
      }
      e.x = sim.player.x;

      if (story) {
        const said = story.steps.flatMap((s) => (s.type === 'dialogue' ? [{ speaker: s.speaker, name: s.name, text: s.text, mood: s.mood, feel: s.feel }] : []));
        setLines((was) => (was.length ? [was[0], ...said] : said));
        e.next = performance.now() + 9000;
        return;
      }
      // Nobody reads while running: what there is to say waits until she stands still on the ground, and is forgotten
      // if she does not stop.
      const now = performance.now();
      const p = sim.player;
      e.rest = p.grounded && Math.abs(p.vx) < 12 && !sim.celesteRespawn && !sim.duels.length ? e.rest + 1 : 0;
      e.waiting = [...e.waiting, ...events.map(([m, n]): [Moment, number, number] => [m, n, now + 9000])].filter((w) => w[2] > now);
      if (!remarks || busy || now < e.next || sim.players.length > 1 || e.rest < 5) return;
      for (const [moment, count] of e.waiting) {
        const r = remarkOn(moment, count, { chapter: chapterOf(room), said: sim.playedCutsceneIds });
        if (!r) continue;
        sim.playedCutsceneIds.add(`say_${r.id}`);
        const en = getLang() === 'en' ? 1 : 0;
        setLines(r.say.map((s) => ({ speaker: s.who, name: SPEAKERS[s.who][en], text: s.text[en] })));
        e.next = performance.now() + 14000;
        e.waiting = [];
        break;
      }
    }, 150);
    return () => window.clearInterval(id);
  }, [held, busy, remarks, simRef, queue, chapterOf, onCard]);

  useEffect(() => {
    setTyped(0);
    due.current = performance.now();
  }, [line]);

  // Whoever is in the room moves while the words come.
  const speaking = line && !held && typed < line.text.length;
  useEffect(() => {
    const sim = simRef.current;
    if (!sim || !line || held) return;
    sim.talking = speaking ? line.speaker : null;
    sim.talkingFeel = line.feel ?? null;
    return () => {
      sim.talking = null;
      sim.talkingFeel = null;
    };
  }, [speaking, line, held, simRef]);

  // Whatever is pinned to the screen (advice, plan, cards) turns nearly clear while she is behind it.
  useEffect(() => {
    if (held) return;
    const id = window.setInterval(() => {
      const sim = simRef.current;
      if (!sim) return;
      const at = sim.players.map((p) => worldToScreen(sim, p.x, p.y, window.innerWidth, window.innerHeight, getViewScale()));
      for (const el of document.querySelectorAll('.room-hint, .postcard, .ui-toast, .ui-achievement, .ui-minimap, .th-plan')) {
        const r = el.getBoundingClientRect();
        el.toggleAttribute('data-shy', at.some((p) => away({ x: r.x, y: r.y, w: r.width, h: r.height }, p.x, p.y) < 20));
      }
    }, 120);
    return () => window.clearInterval(id);
  }, [held, simRef]);

  // The words keep clear of her and of what she plays with, and go elsewhere when she comes near.
  useEffect(() => {
    if (!line || held) return;
    let at: Box | null = null;
    let next = 0;
    let coming = 0;
    const lay = (): void => {
      const el = box.current;
      const sim = simRef.current;
      if (!el || !sim || performance.now() < next) return;
      const spot = quietSpot(sceneOf(sim), el.offsetWidth, el.offsetHeight, at);
      if (spot === at) return;
      const place = (): void => {
        el.style.left = `${Math.round(spot.x)}px`;
        el.style.top = `${Math.round(spot.y)}px`;
        el.style.opacity = '1';
      };
      if (!at) place();
      else {
        el.style.opacity = '0';
        window.clearTimeout(coming);
        coming = window.setTimeout(place, 130);
        next = performance.now() + 700;
      }
      at = spot;
    };
    lay();
    const id = window.setInterval(lay, 90);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(coming);
    };
  }, [line, held, simRef]);

  useEffect(() => {
    if (!line || held) return;
    if (typed >= line.text.length) {
      // A sentence that stops on a dash was cut short by the next one.
      const cut = line.text.endsWith('—') && lines.length > 1;
      const id = window.setTimeout(() => setLines((l) => l.slice(1)), cut ? 90 : 1300 + line.text.length * 34);
      return () => window.clearTimeout(id);
    }
    const after = (i: number): number => {
      const c = line.text[i];
      return c === '…' ? 360 : Math.min(150, computeDialogueCharAudio(c, i, line.speaker, line.mood ?? 'calm').pauseMs + 8);
    };
    due.current = Math.max(due.current, performance.now() - 400) + after(typed);
    const id = window.setTimeout(() => {
      audioEngine.dialogueTypeTick(line.speaker, line.mood ?? 'calm', line.text[typed], typed);
      let n = typed + 1;
      while (n < line.text.length && due.current + after(n) < performance.now()) due.current += after(n++);
      setTyped(n);
    }, Math.max(0, due.current - performance.now()));
    return () => window.clearTimeout(id);
  }, [line, typed, held, lines.length]);

  if (!line || held) return null;
  return (
    <div ref={box} className="aside" aria-live="polite">
      {/* The whole line, unseen, gives the size: the words do not push the edges while they are typed. */}
      <div className="aside-size" aria-hidden="true">
        <SpeechBubble step={line} typedLen={line.text.length} />
      </div>
      <div className="aside-words">
        <SpeechBubble key={line.text} step={line} typedLen={typed} />
      </div>
    </div>
  );
};
