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
      <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#90a3d1] mb-2">Style de la salle</div>
      <div className="grid grid-cols-2 gap-2">
        {GAME_STYLES.map((style) => (
          <button
            key={style}
            type="button"
            aria-pressed={worn === style}
            onClick={() => {
              audioEngine.previewStyle(style);
              if (worn !== style) onChange({ ...withStyle(level, style), updatedAt: Date.now() });
            }}
            className={`rounded-lg border-2 overflow-hidden text-left cursor-pointer bg-[#0f1633] ${
              worn === style ? 'border-[#8affc8]' : 'border-[#26356b] hover:border-[#4b59a5]'
            }`}
          >
            <canvas
              ref={(el) => {
                pictures.current[style] = el;
              }}
              width={480}
              height={270}
              className="block w-full aspect-video bg-[#0a1024]"
            />
            <span className="block px-2 pt-1.5 text-xs font-display font-semibold text-white">{STYLE_NAMES[style].name}</span>
            <span className="block px-2 pb-1.5 text-[10px] leading-snug text-[#a9bce6]">{STYLE_NAMES[style].about}</span>
          </button>
        ))}
      </div>
      {onApplyToAll && (
        <button
          type="button"
          onClick={() => onApplyToAll(worn)}
          className="mt-2 h-8 w-full rounded-lg border border-[#26356b] bg-[#0f1633] text-xs font-display font-semibold text-[#cfe0ff] hover:border-[#8affc8] cursor-pointer"
        >
          Mettre « {STYLE_NAMES[worn].name} » dans toutes les salles
        </button>
      )}
    </div>
  );
};

/** A sign for each look, readable at the size of a button. */
const SIGNS: Record<GameStyle, React.ReactNode> = {
  theatre: (
    <>
      <rect width="24" height="18" fill="#3f6d86" />
      <circle cx="12" cy="9" r="6" fill="#a9cbd2" />
      <path d="M0 0H8Q6 9 0 14ZM24 0H16Q18 9 24 14Z" fill="#b8322c" />
      <rect y="14" width="24" height="4" fill="#d9d5c8" />
    </>
  ),
  affiche: (
    <>
      <rect width="24" height="18" fill="#bfe3d2" />
      <circle cx="16" cy="8" r="6" fill="#f3a3bb" />
      <path d="M0 13H10V9H15V13H24V18H0Z" fill="#103733" />
    </>
  ),
  encre: (
    <>
      <rect width="24" height="18" fill="#ded8c8" />
      <path d="M3 5L9 2M3 8L12 3M4 10L13 5" stroke="#1a1718" strokeWidth="1" />
      <path d="M0 13L7 12.4L9 9L15 9.6L17 13L24 12.5V18H0Z" fill="#15121a" />
    </>
  ),
  neon: (
    <>
      <rect width="24" height="18" fill="#0b1030" />
      <path d="M0 13H9V9H16V13H24" fill="none" stroke="#8affc8" strokeWidth="1.8" />
      <circle cx="18" cy="5" r="1.8" fill="#ff4fa0" />
    </>
  ),
};

/** The four looks in one row, for the bar above the room. */
export const StyleSwitch: React.FC<Pick<StylePickerProps, 'level' | 'onChange'>> = ({ level, onChange }) => {
  const worn = styleOfRoom(level);
  return (
    <div data-testid="style-switch" role="group" aria-label="Style" className="flex items-center gap-1.5 h-8 px-1.5 rounded-md bg-[#080c1d] border border-[#2a3463]">
      <span className="hidden xl:inline text-[11px] font-mono-tabular text-[#9bb0dc]">Style</span>
      {GAME_STYLES.map((style) => (
        <button
          key={style}
          type="button"
          aria-label={`Style ${STYLE_NAMES[style].name}`}
          title={`Style ${STYLE_NAMES[style].name} : ${STYLE_NAMES[style].about}`}
          aria-pressed={worn === style}
          onClick={() => {
            audioEngine.previewStyle(style);
            if (worn !== style) onChange({ ...withStyle(level, style), updatedAt: Date.now() });
          }}
          className={`rounded overflow-hidden cursor-pointer ring-2 ${worn === style ? 'ring-[#8affc8]' : 'ring-transparent opacity-60 hover:opacity-100'}`}
        >
          <svg viewBox="0 0 24 18" className="block w-6 h-[18px]" aria-hidden="true">
            {SIGNS[style]}
          </svg>
        </button>
      ))}
    </div>
  );
};
