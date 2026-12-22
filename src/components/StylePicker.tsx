import React, { useEffect, useRef } from 'react';
import { GravityRenderer } from '../game/renderer';
import { GameSimulation } from '../game/simulation';
import { cloneLevel } from '../game/levelSchema';
import { audioEngine } from '../game/audio';
import { GAME_STYLES, styleOfRoom, withStyle, type GameStyle } from '../game/style';
import type { LevelData } from '../game/types';

export const STYLE_NAMES: Record<GameStyle, { name: string; about: string }> = {
  theatre: { name: 'Théâtre', about: 'Nova est une marionnette' },
  affiche: { name: 'Affiche', about: 'Papier découpé, grandes lettres' },
  encre: { name: 'Encre', about: 'Dessiné à la plume' },
  neon: { name: 'Néon', about: 'Le premier style du jeu' },
};

const VIEW_W = 1280;
const VIEW_H = 720;
const FLAGS = { parallax: true, autoTile: true, lightmap: true, emissive: true, foreground: true, grayscale: false, screenShake: false };

/** Draws the room, as it is now, in each look: one picture at a time so that the editor never stops. */
function useRoomPictures(level: LevelData) {
  const canvases = useRef<Partial<Record<GameStyle, HTMLCanvasElement | null>>>({});
  useEffect(() => {
    let timer = 0;
    let sim: GameSimulation | null = null;
    const rd = new GravityRenderer();
    const sheet = document.createElement('canvas');
    sheet.width = VIEW_W;
    sheet.height = VIEW_H;
    const todo = [...GAME_STYLES];
    const step = () => {
      const style = todo.shift();
      const small = style && canvases.current[style]?.getContext('2d');
      const ctx = sheet.getContext('2d', { alpha: false });
      if (!style || !small || !ctx) return;
      try {
        if (!sim) {
          sim = new GameSimulation(cloneLevel(level));
          sim.camera.w = VIEW_W;
          sim.camera.h = VIEW_H;
          sim.snapCamera();
        }
        rd.wear(style);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        rd.renderSimulation(ctx, sim, VIEW_W, VIEW_H, FLAGS);
        small.imageSmoothingQuality = 'high';
        small.drawImage(sheet, 0, 0, small.canvas.width, small.canvas.height);
      } catch {
        // A half-built room may not run yet: its buttons keep their names.
      }
      timer = window.setTimeout(step, 30);
    };
    timer = window.setTimeout(step, 250);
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
      <p className="mt-2 text-[10.5px] leading-snug text-[#8d9ec9]">Le style se voit quand tu joues la salle. L’éditeur garde ses couleurs pour que tu voies bien les blocs.</p>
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
