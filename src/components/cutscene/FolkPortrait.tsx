// The head of one of the people of the theatre, alive: it breathes, blinks, and moves when it talks.

import React, { useEffect, useRef } from 'react';
import { drawFolkHead, type Folk } from '../../game/renderer/folk';
import type { Feeling } from '../../game/types';
import type { GameStyle } from '../../game/style';

const GROUND: Record<GameStyle, string> = { theatre: '#33485c', affiche: '#e9b93c', encre: '#fffdf3', neon: '#141c3a' };

export const FolkPortrait: React.FC<{ who: Folk; look: GameStyle; talking?: boolean; feel?: Feeling; className?: string }> = ({ who, look, talking = false, feel, className = '' }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const talk = useRef(talking);
  talk.current = talking;
  const face = useRef(feel);
  face.current = feel;
  useEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext('2d');
    if (!cv || !c) return;
    let raf = 0;
    const draw = (ms: number): void => {
      c.fillStyle = GROUND[look];
      c.fillRect(0, 0, cv.width, cv.height);
      drawFolkHead(c, who, look, cv.width, ms / 1000, { talk: talk.current, mood: face.current });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [who, look]);
  return <canvas ref={ref} width={192} height={192} className={`shrink-0 ${className}`} aria-hidden="true" />;
};
