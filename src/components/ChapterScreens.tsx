// Chapter UI: the chapter select dialog (title screen), the "chapter cleared" pill shown in play,
// and the FR / EN language switch.

import React, { useEffect, useRef } from 'react';
import { CircleCheck, Clock, Languages, Lock, Skull, Sparkles, Trophy, X } from 'lucide-react';
import { ZONES } from '../game/types';
import { LANGUAGES, setLang, t, useLang, zoneLabel } from '../game/i18n';
import { ChapterClearInfo, ChapterSummary, formatDuration } from '../game/chapterStats';

/** How long the "chapter cleared" pill stays on screen. */
const CLEAR_PILL_SECONDS = 4.5;

export const LanguageSwitch: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const lang = useLang();
  return (
    <div
      className="flex items-center gap-1 bg-[#0b1024]/92 p-0.5 rounded-md border border-[#323e73]"
      role="group"
      aria-label={t('common.language')}
      title={t('common.language')}
    >
      <Languages className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-[#8affc8] ml-1.5 mr-0.5`} />
      {LANGUAGES.map((l) => (
        <button
          key={l.id}
          type="button"
          onClick={() => setLang(l.id)}
          aria-pressed={lang === l.id}
          className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition-colors ${
            lang === l.id ? 'bg-[#8affc8] text-[#07131e]' : 'text-[#93a4d1] hover:text-white'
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
  const accent = ZONES[info.zone]?.accent ?? '#8affc8';
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    const id = window.setTimeout(() => doneRef.current(), CLEAR_PILL_SECONDS * 1000);
    return () => window.clearTimeout(id);
  }, [info]);
  const allShards = info.shardsTotal > 0 && info.shards === info.shardsTotal;
  return (
    <div className="fixed inset-x-0 top-[150px] z-[45] flex justify-center pointer-events-none select-none" aria-live="polite">
      <div
        className="flex items-center gap-4 pl-4 pr-5 py-2 rounded-full bg-[#060a18]/85 border backdrop-blur-sm animate-gp-card-in"
        style={{ borderColor: `${accent}77`, animationDelay: '900ms' }}
      >
        <span className="text-[10px] font-mono-tabular uppercase tracking-[0.25em]" style={{ color: accent }}>
          {t('chapter.cleared', { n: info.index })}
        </span>
        <span className="w-px h-4 bg-white/15" />
        <span className="inline-flex items-center gap-1.5 text-sm font-mono-tabular text-[#c8d6f5]">
          <Skull className="w-3.5 h-3.5 text-[#93a4d1]" />
          {info.deaths}
        </span>
        <span className="inline-flex items-center gap-1.5 text-sm font-mono-tabular text-[#c8d6f5]">
          <Clock className="w-3.5 h-3.5 text-[#93a4d1]" />
          {formatDuration(info.time)}
        </span>
        <span className="inline-flex items-center gap-1.5 text-sm font-mono-tabular" style={{ color: allShards ? '#8affc8' : '#c8d6f5' }}>
          <Sparkles className="w-3.5 h-3.5 text-[#93a4d1]" />
          {info.shards}/{info.shardsTotal}
        </span>
        {info.bestTime !== null && (
          <span className="inline-flex items-center gap-1 text-xs font-mono-tabular" style={{ color: info.newBest ? '#ffd166' : '#8d9ec9' }}>
            <Trophy className="w-3.5 h-3.5 text-[#ffd166]" />
            {info.newBest ? t('chapter.newBest') : formatDuration(info.bestTime)}
          </span>
        )}
      </div>
    </div>
  );
};

const Stat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex flex-col">
    <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#7f90bd]">{label}</span>
    <span className="text-sm font-mono-tabular font-bold text-[#e6eeff]">{value}</span>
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
  onExport?: () => void;
  /** Demo: how many chapters only the full game has. */
  moreChapters?: number;
}

export const ChapterSelect: React.FC<ChapterSelectProps> = ({ chapters, currentIndex, runTotals, onPick, onClose, onExport, moreChapters }) => {
  useLang();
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050814]/90 p-4 pointer-events-auto animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('chapter.selectTitle')}
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto gp-scroll rounded-xl bg-[#0d132b] border border-[#4b59a5] shadow-[0_24px_70px_rgba(2,4,14,0.92)] animate-gp-modal-in"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#25305c]">
          <div>
            <h2 className="font-display text-xl font-bold tracking-wide text-white">{t('chapter.selectTitle')}</h2>
            <p className="text-xs text-[#95a8d4]">{t('chapter.selectHelp')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-md border border-[#323e73] text-[#c2d2f4] hover:border-[#8affc8] hover:text-white cursor-pointer text-xs uppercase tracking-wider"
          >
            <X className="w-4 h-4" /> {t('settings.close')}
          </button>
        </div>

        {/* Run Totals Summary Bar */}
        <div className="mx-5 mt-4 px-4 py-3 rounded-lg bg-[#090d1f] border border-[#283466] flex flex-wrap items-center justify-between gap-4">
          <span className="text-[11px] font-mono-tabular uppercase tracking-[0.22em] text-[#8affc8] font-bold">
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
            const accent = ZONES[c.chapter.zone]?.accent ?? '#8affc8';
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
                className={`text-left rounded-lg border p-4 transition-all ${wide ? 'sm:col-span-2' : ''} ${
                  c.unlocked ? 'bg-[#0b1129] cursor-pointer hover:-translate-y-0.5 hover:bg-[#111a3a]' : 'bg-[#080c1c] opacity-55 cursor-not-allowed'
                }`}
                style={{ borderColor: c.unlocked ? `${accent}${isCurrent ? 'ff' : '77'}` : '#1e2853' }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-mono-tabular uppercase tracking-[0.25em]" style={{ color: c.unlocked ? accent : '#5a6896' }}>
                    {t('chapter.number', { n: c.chapter.index })}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono-tabular uppercase tracking-wider">
                    {!c.unlocked ? (
                      <span className="inline-flex items-center gap-1 text-[#5a6896]">
                        <Lock className="w-3.5 h-3.5" /> {t('chapter.locked')}
                      </span>
                    ) : c.cleared ? (
                      <span className="inline-flex items-center gap-1 text-[#8affc8]">
                        <CircleCheck className="w-3.5 h-3.5" /> {t('chapter.done')}
                      </span>
                    ) : (
                      <span className="text-[#ffd166]">{t(isCurrent ? 'chapter.inProgress' : 'chapter.started')}</span>
                    )}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold tracking-wider text-white mb-3">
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
                    <p className="mt-2 text-[11px] font-mono-tabular text-[#7f90bd]">
                      {t('chapter.screens', { seen: c.roomsSeen, total: c.chapter.roomIds.length })}
                    </p>
                  </>
                )}
              </button>
            );
          })}
        </div>

        {moreChapters ? (
          <p className="mx-5 mb-5 -mt-1 px-4 py-3 rounded-lg border border-dashed border-[#323e73] text-center text-xs font-display font-semibold uppercase tracking-[0.18em] text-[#95a8d4]">
            <Lock className="inline w-3.5 h-3.5 mr-2 -mt-0.5" />
            {t('demo.moreChapters', { n: moreChapters })}
          </p>
        ) : null}

        {onExport && (
          <div className="flex items-center justify-between gap-3 px-6 py-3 border-t border-[#25305c]">
            <span className="text-[11px] text-[#7f90bd]">{t('chapter.exportHelp')}</span>
            <button
              type="button"
              onClick={onExport}
              className="h-8 px-3 rounded-md border border-[#323e73] text-[#a9bbe3] hover:text-white hover:border-[#8affc8] text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              {t('chapter.export')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
