import React, { useEffect, useRef, useState } from 'react';
import { askBlockPicture, suitOf } from '../game/renderer/studio/icons';
import type { LevelData, PaletteItem } from '../game/types';
import { PaletteIcon } from './editor/PaletteIcon';

const PX = 96;

/** The block as it looks in the room being edited. The first look, and things the play hides, keep a drawn sign. */
export const BlockIcon: React.FC<{ item: PaletteItem; level: LevelData; size?: number }> = ({ item, level, size = 36 }) => {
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
    <span className="shrink-0 inline-grid" style={{ width: size, height: size }} aria-hidden="true">
      <canvas ref={canvasRef} width={PX} height={PX} className={ready ? 'w-full h-full rounded-md' : 'hidden'} />
      {!ready && <PaletteIcon item={item} />}
    </span>
  );
};
