// In play with several players: who is who (color and number), race points, and the room winner's banner.
import React from 'react';
import { RotateCcw, Skull, Trophy } from 'lucide-react';
import { t } from '../game/i18n';
import type { MultiMode } from '../game/multiplayer/session';

export interface MultiHudInfo {
  mode: MultiMode;
  players: Array<{ color: string; points: number; deaths: number }>;
  /** Index of the player who just won a room (race), shown for a few seconds. */
  winner: number | null;
}

export const MultiplayerHud: React.FC<{ info: MultiHudInfo; onRestartRoom: () => void }> = ({ info, onRestartRoom }) => (
  <>
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 pointer-events-auto">
      {info.players.map((p, i) => (
        <div
          key={i}
          className="h-8 px-2.5 rounded-lg flex items-center gap-1.5 bg-[#070c1c]/85 border font-mono-tabular text-xs font-bold"
          style={{ borderColor: p.color, color: p.color }}
        >
          {t('mp.player', { n: i + 1 })}
          {info.mode === 'race' ? (
            <span className="flex items-center gap-0.5 text-[#ffe9a8]">
              <Trophy className="w-3 h-3" />
              {p.points}
            </span>
          ) : (
            <span className="flex items-center gap-0.5 text-[#93a4d1]">
              <Skull className="w-3 h-3" />
              {p.deaths}
            </span>
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={onRestartRoom}
        title={t('mp.restartRoom')}
        className="h-8 w-8 rounded-lg flex items-center justify-center bg-[#070c1c]/85 border border-[#323e73] text-[#c2d2f4] hover:border-[#8affc8] cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>
    </div>
    {info.winner !== null && (
      <div
        className="fixed top-16 left-1/2 -translate-x-1/2 z-30 px-5 py-2 rounded-xl bg-[#070c1c]/90 border-2 font-display font-bold uppercase tracking-wider text-lg animate-gp-title-reveal"
        style={{ borderColor: info.players[info.winner]?.color, color: info.players[info.winner]?.color }}
      >
        {t('mp.roomWon', { player: t('mp.player', { n: info.winner + 1 }) })}
      </div>
    )}
  </>
);
