import React, { useEffect } from 'react';
import { Award, Clock, RotateCcw, Skull, Sparkles, Trophy } from 'lucide-react';
import { ChapterSummary, formatDuration } from '../game/chapterStats';
import { t, useLang, zoneLabel } from '../game/i18n';
import { ZONES } from '../game/types';

interface EndingCreditsModalProps {
  totalTime: number;
  totalDeaths: number;
  totalShards: number;
  totalShardsMax: number;
  assistUsed: boolean;
  chapters: ChapterSummary[];
  onReplayFinale: () => void;
  onOpenChapters: () => void;
  onReturnTitle: () => void;
}

export const EndingCreditsModal: React.FC<EndingCreditsModalProps> = ({
  totalTime,
  totalDeaths,
  totalShards,
  totalShardsMax,
  assistUsed,
  chapters,
  onReplayFinale,
  onOpenChapters,
  onReturnTitle,
}) => {
  useLang();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onReturnTitle();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onReturnTitle]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040713]/92 p-4 pointer-events-auto animate-gp-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-label={t('ending.title')}
      data-testid="ending-credits-modal"
    >
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto gp-scroll rounded-2xl bg-[#0a1026] border border-[#8affc8]/55 shadow-[0_28px_80px_rgba(2,5,18,0.95)] p-6 sm:p-8 animate-gp-modal-in">
        <div className="text-center border-b border-[#24315e] pb-6">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono-tabular uppercase tracking-[0.28em] text-[#8affc8] mb-2">
            <Trophy className="w-4 h-4" />
            <span>{t('ending.eyebrow')}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wider text-white">
            {t('ending.title')}
          </h1>
          <p className="mt-3 max-w-2xl mx-auto text-sm text-[#c4d4f7] leading-relaxed">
            {t('ending.epilogue')}
          </p>
          <div className="mt-3 inline-flex items-center gap-2 text-xs font-mono-tabular text-[#9fb3e0]">
            <Award className="w-3.5 h-3.5 text-[#ffd166]" />
            <span>{assistUsed ? t('ending.assistNote') : t('ending.pureNote')}</span>
          </div>
        </div>

        {/* Overall Run Totals */}
        <div className="grid grid-cols-3 gap-4 my-6">
          <div className="rounded-xl bg-[#070b1c] border border-[#253263] p-4 text-center">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider text-[#8fa2d4]">
              <Clock className="w-3.5 h-3.5 text-[#57d2ff]" />
              {t('ending.totalTime')}
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-white font-mono-tabular">
              {formatDuration(totalTime)}
            </div>
          </div>
          <div className="rounded-xl bg-[#070b1c] border border-[#253263] p-4 text-center">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider text-[#8fa2d4]">
              <Skull className="w-3.5 h-3.5 text-[#ff6b8b]" />
              {t('ending.totalDeaths')}
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-white font-mono-tabular">
              {totalDeaths}
            </div>
          </div>
          <div className="rounded-xl bg-[#070b1c] border border-[#253263] p-4 text-center">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider text-[#8fa2d4]">
              <Sparkles className="w-3.5 h-3.5 text-[#8affc8]" />
              {t('ending.totalShards')}
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-[#8affc8] font-mono-tabular">
              {totalShards}/{totalShardsMax}
            </div>
          </div>
        </div>

        {/* Chapter Breakdown */}
        <div className="mb-6">
          <h2 className="text-xs font-mono-tabular uppercase tracking-[0.22em] text-[#8fa2d4] mb-3">
            {t('ending.breakdownTitle')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {chapters.map((c) => {
              const accent = ZONES[c.chapter.zone]?.accent ?? '#8affc8';
              return (
                <div
                  key={c.chapter.index}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#080d20] border border-[#222e5a]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="text-[11px] font-mono-tabular font-bold uppercase tracking-wider shrink-0"
                      style={{ color: accent }}
                    >
                      CH.{c.chapter.index}
                    </span>
                    <span className="text-xs font-display font-bold text-white truncate">
                      {c.chapter.title || zoneLabel(c.chapter.zone)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-mono-tabular text-[#b9c8ee] shrink-0">
                    <span>{c.shards}/{c.shardsTotal}★</span>
                    <span>{c.deaths}☠</span>
                    <span>{formatDuration(c.record ? c.record.bestTime : c.time)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Credits Roll */}
        <div className="rounded-xl bg-[#070b1c] border border-[#222e5a] px-5 py-4 mb-6 text-center space-y-1.5">
          <div className="text-[10px] font-mono-tabular uppercase tracking-[0.24em] text-[#8affc8] mb-2">
            {t('ending.creditsTitle')}
          </div>
          <p className="text-xs text-[#dce5ff] font-medium">{t('ending.creditStudio')}</p>
          <p className="text-xs text-[#9fb3e0]">{t('ending.creditEngine')}</p>
          <p className="text-xs text-[#9fb3e0]">{t('ending.creditMusic')}</p>
          <p className="text-xs text-[#8affc8] pt-1 font-medium">{t('ending.creditThanks')}</p>
        </div>

        {/* Actions (Keyboard + Gamepad navigable) */}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onReplayFinale}
            className="h-10 px-4 inline-flex items-center gap-2 rounded-lg border border-[#323e73] text-[#d5e1fc] hover:border-[#57d2ff] hover:text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t('ending.replayFinale')}
          </button>
          <button
            type="button"
            onClick={onOpenChapters}
            className="h-10 px-4 inline-flex items-center gap-2 rounded-lg border border-[#323e73] text-[#d5e1fc] hover:border-[#8affc8] hover:text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            {t('ending.chapters')}
          </button>
          <button
            type="button"
            autoFocus
            onClick={onReturnTitle}
            className="h-10 px-5 inline-flex items-center gap-2 rounded-lg bg-[#8affc8] text-[#06121d] hover:bg-[#a9ffd6] text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            {t('ending.titleScreen')}
          </button>
        </div>
      </div>
    </div>
  );
};
