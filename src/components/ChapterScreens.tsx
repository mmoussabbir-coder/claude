// Chapter UI: the chapter select dialog (title screen), the "chapter cleared" pill shown in play,
// and the FR / EN language switch.

import React, { useEffect, useRef } from 'react';
import { CircleCheck, Clock, Languages, Lock, Skull, Ticket, Trophy, X } from 'lucide-react';
import { InkCleared } from './styles/encre/parts';
import { StageCleared } from './styles/theatre/parts';
import { pageOf } from '../game/renderer/encre/ink';
import { useStyle } from './styles/look';
import { ExportStatsButton } from './ExportStatsButton';
import { ZONES } from '../game/types';
import { LANGUAGES, setLang, t, useLang, zoneLabel } from '../game/i18n';
import { ChapterClearInfo, ChapterSummary, formatDuration } from '../game/chapterStats';

/** How long the "chapter cleared" pill stays on screen. */
const CLEAR_PILL_SECONDS = 7;

export const LanguageSwitch: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const lang = useLang();
  return (
    <div
      className="flex items-center gap-1 bg-ui-card p-0.5 rounded-ui border border-ui-line"
      role="group"
      aria-label={t('common.language')}
      title={t('common.language')}
    >
      <Languages className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-ui-accent ml-1.5 mr-0.5`} />
      {LANGUAGES.map((l) => (
        <button
          key={l.id}
          type="button"
          onClick={() => setLang(l.id)}
          aria-pressed={lang === l.id}
          className={`px-2 py-0.5 rounded-ui text-[11px] font-bold cursor-pointer transition-colors ${
            lang === l.id ? 'bg-ui-accent text-ui-on' : 'text-ui-dim hover:text-ui-accent'
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
};

export const ChapterClearedPill: React.FC<{ info: ChapterClearInfo; onDone: () => void }> = ({ info, onDone }) => {
  useLang();
  const accent = 'var(--ui-ink)';
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    const id = window.setTimeout(() => doneRef.current(), CLEAR_PILL_SECONDS * 1000);
    // What is said at the top of the picture goes under it (styles.css).
    document.documentElement.setAttribute('data-cleared', '');
    return () => {
      window.clearTimeout(id);
      document.documentElement.removeAttribute('data-cleared');
    };
  }, [info]);
  const style = useStyle();
  if (style === 'theatre') return <StageCleared info={info} />;
  if (style === 'encre') return <InkCleared info={info} />;
  const allShards = info.shardsTotal > 0 && info.shards === info.shardsTotal;
  return (
    <div className="fixed inset-x-0 top-0 z-[45] flex justify-center pointer-events-none select-none" aria-live="polite">
      <div
        className="flex items-center gap-5 px-5 h-11 bg-ui-sheet animate-gp-card-in"
        style={{ animationDelay: '2900ms' }}
      >
        <span className="gp-head text-[15px]" style={{ color: accent }}>
          {t('chapter.cleared', { n: info.index })}
        </span>
        <span className="inline-flex items-center gap-1.5 text-sm font-mono-tabular text-ui-ink">
          <Skull className="w-3.5 h-3.5 text-ui-dim" />
          {info.deaths}
        </span>
        <span className="inline-flex items-center gap-1.5 text-sm font-mono-tabular text-ui-ink">
          <Clock className="w-3.5 h-3.5 text-ui-dim" />
          {formatDuration(info.time)}
        </span>
        <span className="inline-flex items-center gap-1.5 text-sm font-mono-tabular" style={{ color: allShards ? 'var(--ui-accent)' : 'var(--ui-ink)' }}>
          <Ticket className="w-3.5 h-3.5 text-ui-dim" />
          {info.shards}/{info.shardsTotal}
        </span>
        {info.bestTime !== null && (
          <span className="inline-flex items-center gap-1 text-xs font-mono-tabular" style={{ color: info.newBest ? 'var(--ui-accent)' : 'var(--ui-dim)' }}>
            <Trophy className="w-3.5 h-3.5 text-ui-ink" />
            {info.newBest ? t('chapter.newBest') : formatDuration(info.bestTime)}
          </span>
        )}
      </div>
    </div>
  );
};

const Stat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex flex-col">
    <span className="text-[10px] font-mono-tabular uppercase tracking-normal text-ui-dim">{label}</span>
    <span className="text-sm font-mono-tabular font-bold text-ui-ink">{value}</span>
  </div>
);

interface ChapterSelectProps {
  chapters: ChapterSummary[];
  /** Chapter the save is currently in, or null. */
  currentIndex: number | null;
  runTotals?: { deaths: number; time: number } | null;
  onPick: (index: number) => void;
  onClose: () => void;
  /** Present when there are room stats to export. */
  onExport?: () => Promise<boolean>;
  /** Demo: how many chapters only the full game has. */
  moreChapters?: number;
  /** The version for friends: go anywhere at once. */
  onOpenAll?: () => void;
}

export const ChapterSelect: React.FC<ChapterSelectProps> = ({ chapters, currentIndex, runTotals, onPick, onClose, onExport, moreChapters, onOpenAll }) => {
  useLang();
  const style = useStyle();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const totalDeaths = runTotals ? runTotals.deaths : chapters.reduce((acc, c) => acc + c.deaths, 0);
  const totalTime = runTotals ? runTotals.time : chapters.reduce((acc, c) => acc + c.time, 0);
  const totalShardsGot = chapters.reduce((acc, c) => acc + c.shards, 0);
  const totalShardsMax = chapters.reduce((acc, c) => acc + c.shardsTotal, 0);
  const clearedCount = chapters.filter((c) => c.cleared).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ui-veil p-4 pointer-events-auto animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('chapter.selectTitle')}
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto gp-scroll rounded-ui bg-ui-panel border border-ui-line animate-gp-modal-in"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-ui-line">
          <div>
            <h2 className="font-display text-xl font-bold tracking-normal text-ui-ink">{t('chapter.selectTitle')}</h2>
            <p className="text-xs text-ui-dim">{t('chapter.selectHelp')}</p>
          </div>
          {onOpenAll && chapters.some((c) => !c.unlocked) && (
            <button type="button" onClick={onOpenAll} className="ml-auto mr-2 h-9 px-3 rounded-ui border border-ui-line text-ui-ink hover:border-ui-accent hover:text-ui-accent cursor-pointer text-xs">
              {t('chapter.openAll')}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-ui border border-ui-line text-ui-ink hover:border-ui-accent hover:text-ui-accent cursor-pointer text-xs uppercase tracking-normal"
          >
            <X className="w-4 h-4" /> {t('settings.close')}
          </button>
        </div>

        {/* Run Totals Summary Bar */}
        <div className="mx-5 mt-4 px-4 py-3 rounded-ui bg-ui-card border border-ui-line flex flex-wrap items-center justify-between gap-4">
          <span className="text-[11px] font-mono-tabular uppercase tracking-normal text-ui-accent font-bold">
            {t('chapter.runSummary')}
          </span>
          <div className="grid grid-cols-4 gap-5 text-center">
            <Stat label={t('chapter.runDeaths')} value={String(totalDeaths)} />
            <Stat label={t('chapter.runTime')} value={formatDuration(totalTime)} />
            <Stat label={t('chapter.runShards')} value={`${totalShardsGot}/${totalShardsMax}`} />
            <Stat label={t('chapter.runCleared')} value={`${clearedCount}/${chapters.length}`} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-5">
          {chapters.map((c, i) => {
            // Neon colours every chapter differently; the notebook gives each card its own paper.
            const accent = style === 'neon' ? ZONES[c.chapter.zone]?.accent ?? 'var(--ui-accent)' : 'var(--ui-accent)';
            const paper = style === 'encre' && c.unlocked ? pageOf(c.chapter.firstRoomId, c.chapter.zone).paper : undefined;
            const isCurrent = currentIndex === c.chapter.index;
            // An odd last card takes the whole row instead of sitting alone on the left.
            const wide = chapters.length % 2 === 1 && i === chapters.length - 1;
            return (
              <button
                key={c.chapter.index}
                type="button"
                disabled={!c.unlocked}
                autoFocus={isCurrent}
                onClick={() => c.unlocked && onPick(c.chapter.index)}
                className={`text-left rounded-ui border p-4 transition-all ${wide ? 'sm:col-span-2' : ''} ${
                  c.unlocked ? 'bg-ui-card cursor-pointer hover:-translate-y-0.5 hover:bg-ui-panel' : 'bg-ui-card opacity-55 cursor-not-allowed'
                }`}
                style={{ borderColor: !c.unlocked ? 'var(--ui-off)' : isCurrent || style === 'neon' ? accent : 'var(--ui-line)', borderWidth: isCurrent ? 3 : undefined, background: paper }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-mono-tabular uppercase tracking-normal" style={{ color: c.unlocked ? accent : 'var(--ui-dim)' }}>
                    {t('chapter.number', { n: c.chapter.index })}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono-tabular uppercase tracking-normal">
                    {!c.unlocked ? (
                      <span className="inline-flex items-center gap-1 text-ui-dim">
                        <Lock className="w-3.5 h-3.5" /> {t('chapter.locked')}
                      </span>
                    ) : c.cleared ? (
                      <span className="inline-flex items-center gap-1 text-ui-accent">
                        <CircleCheck className="w-3.5 h-3.5" /> {t('chapter.done')}
                      </span>
                    ) : isCurrent || c.roomsSeen > 0 ? (
                      <span className="text-ui-ink">{t(isCurrent ? 'chapter.inProgress' : 'chapter.started')}</span>
                    ) : null}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold tracking-normal text-ui-ink mb-3">
                  {c.unlocked ? c.chapter.title || zoneLabel(c.chapter.zone) : '? ? ?'}
                </h3>
                {c.unlocked && (
                  <>
                    <div className="grid grid-cols-4 gap-2 text-center">
                      <Stat label={t('hud.deaths')} value={String(c.deaths)} />
                      <Stat label={t('hud.time')} value={formatDuration(c.time)} />
                      <Stat label={t('hud.shards')} value={`${c.shards}/${c.shardsTotal}`} />
                      <Stat label={t('chapter.record')} value={c.record ? formatDuration(c.record.bestTime) : '—'} />
                    </div>
                    <p className="mt-2 text-[11px] font-mono-tabular text-ui-dim">
                      {t('chapter.screens', { seen: c.roomsSeen, total: c.chapter.roomIds.length })}
                    </p>
                  </>
                )}
              </button>
            );
          })}
        </div>

        {moreChapters ? (
          <p className="mx-5 mb-5 -mt-1 px-4 py-3 rounded-ui border border-dashed border-ui-line text-center text-xs font-display font-semibold uppercase tracking-normal text-ui-dim">
            <Lock className="inline w-3.5 h-3.5 mr-2 -mt-0.5" />
            {t('demo.moreChapters', { n: moreChapters })}
          </p>
        ) : null}

        {onExport && (
          <div className="flex items-center justify-between gap-3 px-6 py-3 border-t border-ui-line">
            <span className="text-[11px] text-ui-dim">{t('chapter.exportHelp')}</span>
            <ExportStatsButton onExport={onExport} className="h-8 px-3 rounded-ui border border-ui-line text-ui-dim hover:text-ui-accent hover:border-ui-accent text-xs font-bold cursor-pointer whitespace-nowrap" />
          </div>
        )}
      </div>
    </div>
  );
};
