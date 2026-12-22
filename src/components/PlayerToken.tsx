// A player in the interface: the same drawing as in the game, so that nobody has to learn who she is twice.

import React, { useEffect, useRef } from 'react';
import type { GameStyle } from '../game/style';
import { useLang } from '../game/i18n';
import { PLAYER_COLOURS, PLAYER_INKS, type PlayerMark } from '../game/renderer/players';
import { drawPlayer, drawToken, whenNumbers } from '../game/renderer/playerFigures';

const Picture: React.FC<{ look: GameStyle; mark: PlayerMark; w: number; h: number; label?: string; className?: string; draw: (c: CanvasRenderingContext2D) => void }> = ({ look, mark, w, h, label, className = '', draw }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => whenNumbers(look, () => {
    const cv = ref.current;
    const c = cv?.getContext('2d');
    if (!cv || !c) return;
    const k = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(w * k);
    cv.height = Math.round(h * k);
    c.setTransform(k, 0, 0, k, 0, 0);
    draw(c);
    // `draw` only depends on what is listed here.
  }), [look, mark.slot, mark.ink, w, h]);
  return <canvas ref={ref} role="img" aria-label={label ?? `P${mark.n}`} data-player-mark={mark.n} className={`block shrink-0 ${className}`} style={{ width: w, height: h }} />;
};

/** Her head with her number. */
export const PlayerToken: React.FC<{ look: GameStyle; mark: PlayerMark; size: number; className?: string; label?: string }> = ({ size, ...p }) => (
  <Picture {...p} w={size} h={size} draw={(c) => drawToken(c, p.look, p.mark, size / 2, size / 2, size * 0.88)} />
);

/** Her whole, as she stands in the game. The first look has no figure of its own here: its token is enough. */
export const PlayerFigure: React.FC<{ look: GameStyle; mark: PlayerMark; w?: number; h?: number; className?: string }> = ({ w = 64, h = 92, ...p }) => (
  <Picture {...p} w={w} h={h} draw={(c) => (p.look === 'neon' ? drawToken(c, 'neon', p.mark, w / 2, h / 2, w * 0.7) : drawPlayer(c, p.look, p.mark, w / 2, h - 30 * (h / 92), { scale: h / 92 }))} />
);

/** The ten colours, in the inks of the look they will be printed in. `taken`: who already wears one. */
export const ColourPicker: React.FC<{ look: GameStyle; value: string; onPick: (hex: string) => void; taken?: ReadonlyMap<string, number>; small?: boolean; className?: string }> = ({ look, value, onPick, taken, small, className = '' }) => {
  const fr = useLang() === 'fr';
  return (
    <div className={`grid grid-cols-5 ${small ? 'gap-x-1 gap-y-2.5' : 'gap-2'} place-items-center ${className}`}>
      {PLAYER_COLOURS.map((c, i) => {
        const mine = c.hex === value.toLowerCase();
        const other = mine ? undefined : taken?.get(c.hex);
        const name = fr ? c.fr : c.label;
        return (
          <button
            key={c.hex}
            type="button"
            onClick={() => onPick(c.hex)}
            aria-label={name}
            aria-pressed={mine}
            title={other !== undefined ? `${name} · P${other + 1}` : name}
            className={`relative ${small ? 'w-5 h-5' : 'w-6 h-6'} rounded-full cursor-pointer border border-ui-ink/40 ${mine ? 'outline outline-2 outline-offset-2 outline-ui-ink' : 'hover:outline hover:outline-1 hover:outline-offset-2 hover:outline-ui-dim'}`}
            style={{ backgroundColor: PLAYER_INKS[look][i] }}
          >
            {other !== undefined && <span className="absolute -right-1.5 -bottom-1.5 w-[15px] h-[15px] rounded-full bg-ui-ink text-ui-panel font-bold font-mono-tabular flex items-center justify-center"><svg viewBox="0 0 15 15" className="w-full h-full" aria-hidden="true"><text x="7.5" y="11" textAnchor="middle" fontSize="10" fill="currentColor">{other + 1}</text></svg></span>}
          </button>
        );
      })}
    </div>
  );
};
