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
import type { CutsceneMood, CutsceneSequence, CutsceneSpeakerId } from '../game/types';
import { DialogueBox } from './cutscene/DialogueParts';

interface Line { speaker: CutsceneSpeakerId; name: string; text: string; mood?: CutsceneMood }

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

/** Seconds one stands still before somebody says something. */
const STILL = 22;

export const Asides: React.FC<Props> = ({ simRef, queue, held, chapterOf, remarks, onCard }) => {
  const [lines, setLines] = useState<Line[]>([]);
  const [typed, setTyped] = useState(0);
  const [high, setHigh] = useState(false);
  const line = lines[0];

  // Watching the play.
  const eye = useRef({ sim: null as GameSimulation | null, deaths: 0, turns: 0, denied: 0, refusals: 0, room: '', roomDeaths: 0, clean: 0, still: 0, idles: 0, x: 0, shards: 0, megas: 0, next: 0 });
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
        const said = story.steps.flatMap((s) => (s.type === 'dialogue' ? [{ speaker: s.speaker, name: s.name, text: s.text, mood: s.mood }] : []));
        setLines((was) => (was.length ? [was[0], ...said] : said));
        e.next = performance.now() + 9000;
        return;
      }
      if (!remarks || busy || performance.now() < e.next || sim.players.length > 1) return;
      for (const [moment, count] of events) {
        const r = remarkOn(moment, count, { chapter: chapterOf(room), said: sim.playedCutsceneIds });
        if (!r) continue;
        sim.playedCutsceneIds.add(`say_${r.id}`);
        const en = getLang() === 'en' ? 1 : 0;
        setLines(r.say.map((s) => ({ speaker: s.who, name: SPEAKERS[s.who][en], text: s.text[en] })));
        e.next = performance.now() + 14000;
        break;
      }
    }, 150);
    return () => window.clearInterval(id);
  }, [held, busy, remarks, simRef, queue, chapterOf, onCard]);

  // Each line keeps clear of her: at the top when she is low on the screen.
  useEffect(() => {
    if (!line) return;
    setTyped(0);
    const sim = simRef.current;
    if (sim) setHigh(worldToScreen(sim, sim.player.x, sim.player.y, window.innerWidth, window.innerHeight, getViewScale()).y > window.innerHeight * 0.56);
  }, [line, simRef]);

  useEffect(() => {
    if (!line || held) return;
    if (typed >= line.text.length) {
      const id = window.setTimeout(() => setLines((l) => l.slice(1)), 1300 + line.text.length * 34);
      return () => window.clearTimeout(id);
    }
    const ch = line.text[typed];
    const { pauseMs } = computeDialogueCharAudio(ch, typed, line.speaker, line.mood ?? 'calm');
    const id = window.setTimeout(() => {
      audioEngine.dialogueTypeTick(line.speaker, line.mood ?? 'calm', ch, typed);
      setTyped((n) => Math.min(line.text.length, n + 1));
    }, ch === '…' ? 360 : Math.min(150, pauseMs + 8));
    return () => window.clearTimeout(id);
  }, [line, typed, held]);

  if (!line || held) return null;
  return (
    <div className="aside" data-high={high} aria-live="polite">
      <DialogueBox key={line.text} step={line} typedLen={typed} />
    </div>
  );
};
