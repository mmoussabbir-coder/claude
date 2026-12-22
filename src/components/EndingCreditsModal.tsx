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
      className="fixed inset-0 z-50 flex items-center justify-center bg-ui-veil p-4 pointer-events-auto animate-gp-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-label={t('ending.title')}
      data-testid="ending-credits-modal"
    >
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto gp-scroll rounded-ui bg-ui-sheet border border-ui-accent p-6 sm:p-8 animate-gp-modal-in">
        <div className="text-center border-b border-ui-line pb-6">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono-tabular uppercase tracking-[0.28em] text-ui-accent mb-2">
            <Trophy className="w-4 h-4" />
            <span>{t('ending.eyebrow')}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wider text-ui-ink">
            {t('ending.title')}
          </h1>
          <p className="mt-3 max-w-2xl mx-auto text-sm text-ui-ink leading-relaxed">
            {t('ending.epilogue')}
          </p>
          <div className="mt-3 inline-flex items-center gap-2 text-xs font-mono-tabular text-ui-dim">
            <Award className="w-3.5 h-3.5 text-ui-accent" />
            <span>{assistUsed ? t('ending.assistNote') : t('ending.pureNote')}</span>
          </div>
        </div>

        {/* Overall Run Totals */}
        <div className="grid grid-cols-3 gap-4 my-6">
          <div className="rounded-ui bg-ui-card border border-ui-line p-4 text-center">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider text-ui-dim">
              <Clock className="w-3.5 h-3.5 text-ui-accent" />
              {t('ending.totalTime')}
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-ui-ink font-mono-tabular">
              {formatDuration(totalTime)}
            </div>
          </div>
          <div className="rounded-ui bg-ui-card border border-ui-line p-4 text-center">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider text-ui-dim">
              <Skull className="w-3.5 h-3.5 text-ui-red" />
              {t('ending.totalDeaths')}
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-ui-ink font-mono-tabular">
              {totalDeaths}
            </div>
          </div>
          <div className="rounded-ui bg-ui-card border border-ui-line p-4 text-center">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider text-ui-dim">
              <Sparkles className="w-3.5 h-3.5 text-ui-accent" />
              {t('ending.totalShards')}
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-ui-accent font-mono-tabular">
              {totalShards}/{totalShardsMax}
            </div>
          </div>
        </div>

        {/* Chapter Breakdown */}
        <div className="mb-6">
          <h2 className="text-xs font-mono-tabular uppercase tracking-[0.22em] text-ui-dim mb-3">
            {t('ending.breakdownTitle')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {chapters.map((c) => {
              return (
                <div
                  key={c.chapter.index}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-ui bg-ui-card border border-ui-line"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="text-[11px] font-mono-tabular font-bold uppercase tracking-wider shrink-0 text-ui-accent"
                    >
                      CH.{c.chapter.index}
                    </span>
                    <span className="text-xs font-display font-bold text-ui-ink truncate">
                      {c.chapter.title || zoneLabel(c.chapter.zone)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-mono-tabular text-ui-ink shrink-0">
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
        <div className="rounded-ui bg-ui-card border border-ui-line px-5 py-4 mb-6 text-center space-y-1.5">
          <div className="text-[10px] font-mono-tabular uppercase tracking-[0.24em] text-ui-accent mb-2">
            {t('ending.creditsTitle')}
          </div>
          <p className="text-xs text-ui-ink font-medium">{t('ending.creditStudio')}</p>
          <p className="text-xs text-ui-dim">{t('ending.creditEngine')}</p>
          <p className="text-xs text-ui-dim">{t('ending.creditMusic')}</p>
          <p className="text-xs text-ui-accent pt-1 font-medium">{t('ending.creditThanks')}</p>
        </div>

        {/* Actions (Keyboard + Gamepad navigable) */}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onReplayFinale}
            className="h-10 px-4 inline-flex items-center gap-2 rounded-ui border border-ui-line text-ui-ink hover:border-ui-accent hover:text-ui-accent text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t('ending.replayFinale')}
          </button>
          <button
            type="button"
            onClick={onOpenChapters}
            className="h-10 px-4 inline-flex items-center gap-2 rounded-ui border border-ui-line text-ui-ink hover:border-ui-accent hover:text-ui-accent text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            {t('ending.chapters')}
          </button>
          <button
            type="button"
            autoFocus
            onClick={onReturnTitle}
            className="h-10 px-5 inline-flex items-center gap-2 rounded-ui bg-ui-accent text-ui-on hover:opacity-85 text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            {t('ending.titleScreen')}
          </button>
        </div>
      </div>
    </div>
  );
};
