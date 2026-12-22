import React, { useEffect, useRef } from 'react';
import { GravityRenderer } from '../game/renderer';
import { audioEngine } from '../game/audio';
import { GAME_STYLES, styleOfRoom, withStyle, type GameStyle } from '../game/style';
import type { LevelData } from '../game/types';

export const STYLE_NAMES: Record<GameStyle, { name: string; about: string }> = {
  theatre: { name: 'Théâtre', about: 'Nova est une marionnette' },
  affiche: { name: 'Affiche', about: 'Papier découpé, grandes lettres' },
  encre: { name: 'Encre', about: 'Dessiné à la plume' },
  neon: { name: 'Néon', about: 'Le premier style du jeu' },
};

/** Part of the room shown in the pictures, in cells. */
const VIEW_COLS = 20;
const VIEW_ROWS = 11.25;
const TILE_PX = 24;

let painter: GravityRenderer | null = null;
const pictureRenderer = (): GravityRenderer => (painter ??= new GravityRenderer());

/** Draws the room, as it is now, in each look: one picture at a time, and only once the hand has stopped. */
export function useRoomPictures(level: LevelData) {
  const canvases = useRef<Partial<Record<GameStyle, HTMLCanvasElement | null>>>({});
  const fresh = useRef(true);
  useEffect(() => {
    const sheet = document.createElement('canvas');
    const todo = [...GAME_STYLES];
    let timer = 0;
    const step = () => {
      const style = todo.shift();
      const small = style && canvases.current[style]?.getContext('2d');
      if (!style || !small) return;
      pictureRenderer().renderRoomPreviewToCanvas(sheet, withStyle(level, style), TILE_PX);
      // Around the place where Nova starts.
      const px = sheet.width / level.cols;
      const cols = Math.min(VIEW_COLS, level.cols, (level.rows * VIEW_COLS) / VIEW_ROWS);
      const rows = (cols * VIEW_ROWS) / VIEW_COLS;
      const start = level.entities.find((e) => e.kind === 'spawn') ?? { col: level.cols / 2, row: level.rows / 2 };
      const at = (mid: number, size: number, all: number) => Math.max(0, Math.min(all - size, mid - size / 2));
      small.imageSmoothingQuality = 'high';
      small.drawImage(sheet, at(start.col, cols, level.cols) * px, at(start.row, rows, level.rows) * px, cols * px, rows * px, 0, 0, small.canvas.width, small.canvas.height);
      timer = window.setTimeout(step, 40);
    };
    timer = window.setTimeout(step, fresh.current ? 60 : 900);
    fresh.current = false;
    return () => window.clearTimeout(timer);
  }, [level]);
  return canvases;
}

interface StylePickerProps {
  level: LevelData;
  onChange: (level: LevelData) => void;
  /** Gives the look of this room to every room of the world (worlds of the player only). */
  onApplyToAll?: (style: GameStyle) => void;
}

export const StylePicker: React.FC<StylePickerProps> = ({ level, onChange, onApplyToAll }) => {
  const worn = styleOfRoom(level);
  const pictures = useRoomPictures(level);
  return (
    <div data-testid="style-picker">
      <div className="text-[12px] text-[#9dadd6] mb-1.5">Style</div>
      <div className="grid grid-cols-2 gap-2">
        {GAME_STYLES.map((style) => (
          <button
            key={style}
            type="button"
            aria-pressed={worn === style}
            title={STYLE_NAMES[style].about}
            onClick={() => {
              audioEngine.previewStyle(style);
              if (worn !== style) onChange({ ...withStyle(level, style), updatedAt: Date.now() });
            }}
            className={`rounded-lg text-[13px] text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8affc8] ${worn === style ? 'text-white font-semibold' : 'text-[#c0cdf0] hover:text-white'}`}
          >
            <canvas
              ref={(el) => {
                pictures.current[style] = el;
              }}
              width={480}
              height={270}
              className={`block w-full aspect-video rounded-lg mb-1 bg-[#0a1024] ${worn === style ? 'ring-2 ring-[#8affc8]' : 'ring-1 ring-[#94aae6]/20'}`}
            />
            {STYLE_NAMES[style].name}
          </button>
        ))}
      </div>
      {onApplyToAll && (
        <button type="button" onClick={() => onApplyToAll(worn)} className="mt-3 h-9 w-full rounded-lg bg-[#1c2850] text-[13px] font-semibold text-[#eaf1ff] hover:bg-[#26356a] cursor-pointer">
          Mettre « {STYLE_NAMES[worn].name} » dans toutes les salles
        </button>
      )}
    </div>
  );
};
