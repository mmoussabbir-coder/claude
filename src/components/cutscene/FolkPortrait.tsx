// The head of one of the people of the theatre, cut in card and lit from behind, in the colours of the look being worn.
// It breathes, nods, and its jaw moves when it talks: a profile needs no painted face.

import React, { useEffect, useRef } from 'react';
import type { Card } from '../../game/renderer/scenes/cut';
import { head, type Who } from '../../game/renderer/scenes/figures';
import type { Feeling } from '../../game/types';
import type { GameStyle } from '../../game/style';

const SIDE = 192;
interface Medal { ground: readonly [string, string]; card: Card }
const LOOKS: Record<GameStyle, Medal> = {
  theatre: { ground: ['#ffe2a0', '#c8683c'], card: { col: '#1c0e1a', edge: '#ffc878', dx: 0.6, dy: -0.8 } },
  affiche: { ground: ['#e9b93c', '#e9b93c'], card: { col: '#15100f', edge: '#e9b93c', dx: 0, dy: -0.7 } },
  encre: { ground: ['#fffdf3', '#fffdf3'], card: { col: '#17161c', edge: '#fffdf3', dx: 0, dy: -0.7 } },
  neon: { ground: ['#5fa8d8', '#141c3a'], card: { col: '#060a18', edge: '#9fe0ff', dx: 0.6, dy: -0.8 } },
};
/** Where each neck stands in the frame, and how close one is. */
const FRAME: Record<Who, readonly [number, number, number]> = {
  anselme: [88, 186, 1.62], pelagie: [92, 190, 1.36], falot: [78, 172, 1.36], miette: [92, 178, 1.72], colleur: [96, 184, 1.5], suzanne: [98, 184, 1.72],
};
const NOD: Partial<Record<Feeling, number>> = { worry: 0.12, sad: 0.2, joy: -0.12, anger: 0.05 } as Partial<Record<Feeling, number>>;

export const FolkPortrait: React.FC<{ who: Who; look: GameStyle; talking?: boolean; feel?: Feeling; className?: string }> = ({ who, look, talking = false, feel, className = '' }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const talk = useRef(talking);
  talk.current = talking;
  const mood = useRef(feel);
  mood.current = feel;
  useEffect(() => {
    const c = ref.current?.getContext('2d');
    if (!c) return;
    const { ground, card } = LOOKS[look];
    const [x, y, s] = FRAME[who];
    const g = c.createRadialGradient(118, 84, 8, 104, 92, 140);
    g.addColorStop(0, ground[0]);
    g.addColorStop(1, ground[1]);
    let raf = 0;
    let nod = 0;
    const draw = (ms: number): void => {
      const t = ms / 1000;
      const want = (mood.current && NOD[mood.current]) ?? 0;
      nod += (want - nod) * 0.08;
      c.fillStyle = g;
      c.fillRect(0, 0, SIDE, SIDE);
      const speaking = talk.current ? 1 : 0;
      // Angry people come closer.
      const near = mood.current === 'anger' ? 1.05 : 1;
      head(c, who, x, y + Math.sin(t * 1.5) * 1.4, s * near, card, { t, talk: talk.current, nod: nod + Math.sin(t * 0.9 + who.length) * 0.02 + speaking * Math.sin(t * 5.3) * 0.022 });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [who, look]);
  return <canvas ref={ref} width={SIDE} height={SIDE} className={`shrink-0 ${className}`} aria-hidden="true" />;
};
