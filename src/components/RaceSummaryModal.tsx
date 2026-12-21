import React from 'react';
import { Award, Play, RotateCcw, Trophy, Users } from 'lucide-react';
import { formatDuration } from '../game/chapterStats';
import { t, useLang } from '../game/i18n';
import type { HudPlayerBadge } from '../game/types';

interface RaceSummaryModalProps {
  chapterIndex: number;
  elapsedTime: number;
  players: HudPlayerBadge[];
  bestTime: number | null;
  newBest: boolean;
  onRematch: () => void;
  onChangePlayers: () => void;
  onReturnTitle: () => void;
}

export const RaceSummaryModal: React.FC<RaceSummaryModalProps> = ({
  chapterIndex,
  elapsedTime,
  players,
  bestTime,
  newBest,
  onRematch,
  onChangePlayers,
  onReturnTitle,
}) => {
  useLang();

  const ranked = [...players].sort((a, b) => {
    const aFin = a.raceFinishTime ?? Infinity;
    const bFin = b.raceFinishTime ?? Infinity;
    if (aFin !== bFin) return aFin - bFin;
    if (b.raceRoomWins !== a.raceRoomWins) return b.raceRoomWins - a.raceRoomWins;
    return (a.deaths ?? 0) - (b.deaths ?? 0);
  });
  const winner = ranked[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050814]/90 p-4 pointer-events-auto animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('race.title')}
        className="w-full max-w-lg rounded-xl bg-[#0e142d] border-2 border-[#facc15] p-6 shadow-[0_24px_72px_rgba(2,4,14,0.92)] animate-gp-modal-in"
      >
        <div className="text-center mb-5">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#facc15]/15 border border-[#facc15]/70 text-[#facc15] mb-2">
            <Trophy className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-bold text-white tracking-wide">{t('race.title')}</h2>
          <p className="text-xs font-mono-tabular text-[#9eb1dc] mt-0.5">
            {t('race.subtitle', { n: chapterIndex, time: formatDuration(elapsedTime) })}
          </p>
          {winner && (
            <div
              className="inline-flex items-center gap-2 mt-3 px-4 py-1.5 rounded-full font-display font-bold text-sm text-[#07131e]"
              style={{ backgroundColor: winner.colorHex }}
            >
              <Award className="w-4 h-4" />
              {t('race.winnerBanner', { n: winner.index + 1 })}
            </div>
          )}
        </div>

        {/* Standings Table */}
        <div className="rounded-lg bg-[#090d1f] border border-[#25305c] overflow-hidden mb-4">
          <div className="grid grid-cols-4 px-3.5 py-2 text-[10px] font-mono-tabular uppercase tracking-wider text-[#7f90bd] border-b border-[#1d274d]">
            <span>{t('race.rank')}</span>
            <span>{t('race.player')}</span>
            <span className="text-right">{t('race.roomsWon')}</span>
            <span className="text-right">{t('race.deaths')}</span>
          </div>
          <div className="max-h-[42vh] overflow-y-auto gp-scroll">
            {ranked.map((pl, rankIdx) => (
              <div
                key={pl.index}
                className="grid grid-cols-4 items-center px-3.5 py-2 text-sm font-mono-tabular border-b last:border-b-0 border-[#182143]"
              >
                <span className="font-bold text-[#facc15]">#{rankIdx + 1}</span>
                <span className="inline-flex items-center gap-2 font-bold text-white">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: pl.colorHex }} />
                  P{pl.index + 1}
                </span>
                <span className="text-right font-bold text-[#8affc8]">{pl.raceRoomWins}</span>
                <span className="text-right text-[#c2d2f4]">{pl.deaths ?? 0}</span>
              </div>
            ))}
          </div>
        </div>

        {bestTime !== null && (
          <div className="flex items-center justify-between px-3.5 py-2 rounded-lg bg-[#090d1f] border border-[#25305c] text-xs font-mono-tabular mb-5">
            <span className="text-[#9eb1dc]">{t('race.bestTime')}</span>
            <span className="inline-flex items-center gap-2 font-bold text-white">
              {formatDuration(bestTime)}
              {newBest && (
                <span className="px-2 py-0.5 rounded bg-[#facc15] text-[#07131e] text-[10px] uppercase">
                  {t('race.newBest')}
                </span>
              )}
            </span>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            data-start="true"
            onClick={onRematch}
            className="w-full py-2.5 rounded-lg bg-[#8affc8] text-[#07131e] font-display font-bold text-sm uppercase tracking-wider hover:bg-[#a6ffd6] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            {t('race.rematch')}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onChangePlayers}
              className="py-2 rounded-lg bg-[#141e40] border border-[#4b59a5] text-white text-xs font-display font-semibold uppercase tracking-wider hover:border-[#8affc8] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              {t('race.lobby')}
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="py-2 rounded-lg bg-[#111730] border border-[#2c3769] text-[#c2d2f4] text-xs font-display font-semibold uppercase tracking-wider hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {t('race.titleMenu')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
