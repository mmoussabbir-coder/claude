import React, { useEffect, useRef } from 'react';
import { ROOM_SHAPES, type RoomShape, type RoomShapeId } from './atlasModel';
import { DIM, Popover } from './ui';

let lastShape: RoomShapeId | null = null;

/** Asks for the shape of a new room, drawn to scale. The last shape used is ready: Enter is enough. */
export const ShapeChooser: React.FC<{
  fits: readonly RoomShape[];
  preferred: RoomShapeId;
  style: React.CSSProperties;
  onAim: (shape: RoomShape) => void;
  onChoose: (shape: RoomShape) => void;
  onClose: () => void;
}> = ({ fits, preferred, style, onAim, onChoose, onClose }) => {
  const first = fits.find((s) => s.id === lastShape) ?? fits.find((s) => s.id === preferred) ?? fits[0];
  const firstRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => firstRef.current?.focus({ preventScroll: true }), []);
  return (
    <Popover label="Nouvelle salle" onClose={onClose} style={style} className="absolute w-[264px]">
      <div className={`px-2.5 pt-1.5 pb-1 text-[12px] ${DIM}`}>Quelle forme pour la nouvelle salle ?</div>
      <div className="grid grid-cols-2 gap-1">
        {ROOM_SHAPES.map((s) => {
          const ok = fits.includes(s);
          return (
            <button
              key={s.id}
              ref={s === first ? firstRef : undefined}
              type="button"
              disabled={!ok}
              data-start={s === first ? 'true' : undefined}
              title={ok ? `${s.cols} × ${s.rows} cases` : 'Pas assez de place ici'}
              onPointerEnter={() => ok && onAim(s)}
              onFocus={() => onAim(s)}
              onClick={() => {
                lastShape = s.id;
                onChoose(s);
              }}
              className="group h-[84px] rounded-lg flex flex-col items-center justify-end gap-2 pb-2.5 text-[12px] cursor-pointer enabled:hover:bg-[#22305f] focus:outline-none focus:bg-[#22305f] disabled:opacity-30 disabled:cursor-default"
            >
              <span
                className="rounded-[3px] border-2 border-[#9dadd6] group-focus:border-[#8affc8] group-enabled:group-hover:border-[#8affc8]"
                style={{ width: s.cols * 1.5, height: s.rows * 1.5 }}
              />
              {s.label}
            </button>
          );
        })}
      </div>
    </Popover>
  );
};
