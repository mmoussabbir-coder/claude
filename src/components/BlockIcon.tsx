import React, { useEffect, useRef, useState } from 'react';
import { askBlockPicture, suitOf } from '../game/renderer/studio/icons';
import type { LevelData, PaletteItem } from '../game/types';

const PX = 72;

/** The block as it looks in the room being edited. `fallback` is shown in the first look, and for things the play hides. */
export const BlockIcon: React.FC<{ item: PaletteItem; level: LevelData; fallback: React.ReactNode }> = ({ item, level, fallback }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const suit = suitOf(level);
  const levelRef = useRef(level);
  levelRef.current = level;
  const [shown, setShown] = useState('');
  useEffect(() => {
    if (suit === 'neon') return;
    return askBlockPicture(levelRef.current, item, (pic) => {
      const g = canvasRef.current?.getContext('2d');
      if (!g || !pic) return;
      g.fillStyle = pic.paper;
      g.fillRect(0, 0, PX, PX);
      g.imageSmoothingQuality = 'high';
      const { x, y, s } = pic.box;
      g.drawImage(pic.cv, x, y, s, s, 0, 0, PX, PX);
      setShown(suit);
    });
  }, [suit, item]);
  const ready = suit !== 'neon' && shown !== '';
  return (
    <span className="shrink-0 inline-flex">
      <canvas ref={canvasRef} width={PX} height={PX} aria-hidden="true" className={ready ? 'w-9 h-9 rounded-md border border-black/40' : 'hidden'} />
      {!ready && (suit === 'neon' ? fallback : <span className="w-9 h-9 flex items-center justify-center">{fallback}</span>)}
    </span>
  );
};
