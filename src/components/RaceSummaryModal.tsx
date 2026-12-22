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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ui-veil p-4 pointer-events-auto animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('race.title')}
        className="w-full max-w-lg rounded-ui bg-ui-panel border-2 border-ui-line p-6 animate-gp-modal-in"
      >
        <div className="text-center mb-5">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-ui-solid/15 border border-ui-line text-ui-ink mb-2">
            <Trophy className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-bold text-ui-ink tracking-normal">{t('race.title')}</h2>
          <p className="text-xs font-mono-tabular text-ui-dim mt-0.5">
            {t('race.subtitle', { n: chapterIndex, time: formatDuration(elapsedTime) })}
          </p>
          {winner && (
            <div
              className="inline-flex items-center gap-2 mt-3 px-4 py-1.5 rounded-full font-display font-bold text-sm text-ui-on"
              style={{ backgroundColor: winner.colorHex }}
            >
              <Award className="w-4 h-4" />
              {t('race.winnerBanner', { n: winner.index + 1 })}
            </div>
          )}
        </div>

        {/* Standings Table */}
        <div className="rounded-ui bg-ui-card border border-ui-line overflow-hidden mb-4">
          <div className="grid grid-cols-4 px-3.5 py-2 text-[10px] font-mono-tabular uppercase tracking-normal text-ui-dim border-b border-ui-line">
            <span>{t('race.rank')}</span>
            <span>{t('race.player')}</span>
            <span className="text-right">{t('race.roomsWon')}</span>
            <span className="text-right">{t('race.deaths')}</span>
          </div>
          <div className="max-h-[42vh] overflow-y-auto gp-scroll">
            {ranked.map((pl, rankIdx) => (
              <div
                key={pl.index}
                className="grid grid-cols-4 items-center px-3.5 py-2 text-sm font-mono-tabular border-b last:border-b-0 border-ui-line"
              >
                <span className="font-bold text-ui-ink">#{rankIdx + 1}</span>
                <span className="inline-flex items-center gap-2 font-bold text-ui-ink">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: pl.colorHex }} />
                  P{pl.index + 1}
                </span>
                <span className="text-right font-bold text-ui-accent">{pl.raceRoomWins}</span>
                <span className="text-right text-ui-ink">{pl.deaths ?? 0}</span>
              </div>
            ))}
          </div>
        </div>

        {bestTime !== null && (
          <div className="flex items-center justify-between px-3.5 py-2 rounded-ui bg-ui-card border border-ui-line text-xs font-mono-tabular mb-5">
            <span className="text-ui-dim">{t('race.bestTime')}</span>
            <span className="inline-flex items-center gap-2 font-bold text-ui-ink">
              {formatDuration(bestTime)}
              {newBest && (
                <span className="px-2 py-0.5 rounded-ui bg-ui-solid text-ui-on text-[10px] uppercase">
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
            className="w-full py-2.5 rounded-ui bg-ui-accent text-ui-on font-display font-bold text-sm uppercase tracking-normal hover:bg-ui-accent inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            {t('race.rematch')}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onChangePlayers}
              className="py-2 rounded-ui bg-ui-panel border border-ui-line text-ui-ink text-xs font-display font-semibold uppercase tracking-normal hover:border-ui-accent inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              {t('race.lobby')}
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="py-2 rounded-ui bg-ui-panel border border-ui-line text-ui-ink text-xs font-display font-semibold uppercase tracking-normal hover:text-ui-accent inline-flex items-center justify-center gap-1.5 cursor-pointer"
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
