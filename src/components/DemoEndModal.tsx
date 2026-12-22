// The end of the demo: what the player did, and what waits in the full game.
import React, { useEffect } from 'react';
import { Clock, Heart, RotateCcw, Skull, Sparkles } from 'lucide-react';
import { formatDuration } from '../game/chapterStats';
import { FULL_GAME_CHAPTERS, STEAM_PAGE_URL } from '../game/demo';
import { pick, t, useLang } from '../game/i18n';
import { ZONES } from '../game/types';
import { ExportStatsButton } from './ExportStatsButton';

interface DemoEndModalProps {
  totalTime: number;
  totalDeaths: number;
  totalShards: number;
  totalShardsMax: number;
  lastChapter: number;
  onReplayChapter: () => void;
  onExport?: () => Promise<boolean>;
  onReturnTitle: () => void;
}

export const DemoEndModal: React.FC<DemoEndModalProps> = ({
  totalTime,
  totalDeaths,
  totalShards,
  totalShardsMax,
  lastChapter,
  onReplayChapter,
  onExport,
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

  const moreRooms = FULL_GAME_CHAPTERS.reduce((n, c) => n + c.rooms, 0);
  const totals = [
    { icon: <Clock className="w-4 h-4 text-[#57d2ff]" />, label: t('ending.totalTime'), value: formatDuration(totalTime) },
    { icon: <Skull className="w-4 h-4 text-[#ff6b8b]" />, label: t('ending.totalDeaths'), value: String(totalDeaths) },
    { icon: <Sparkles className="w-4 h-4 text-[#8affc8]" />, label: t('ending.totalShards'), value: `${totalShards}/${totalShardsMax}` },
  ];
  const quiet =
    'h-10 px-4 inline-flex items-center gap-2 rounded-lg border border-[#323e73] text-[#d5e1fc] hover:border-[#57d2ff] hover:text-white text-xs font-bold uppercase tracking-wider cursor-pointer';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040713]/92 p-4 pointer-events-auto animate-gp-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-label={t('demo.endTitle')}
      data-testid="demo-end-modal"
    >
      <div className="w-full max-w-5xl max-h-[94vh] overflow-y-auto gp-scroll rounded-2xl bg-[#0a1026] border border-[#2c386e] shadow-[0_28px_80px_rgba(2,5,18,0.95)] p-5 sm:p-7 animate-gp-modal-in">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-white">{t('demo.endTitle')}</h1>
            <p className="mt-2 text-sm text-[#c4d4f7] leading-relaxed">{t('demo.endText')}</p>
          </div>
          <dl className="flex gap-7">
            {totals.map((s) => (
              <div key={s.label}>
                <dt className="flex items-center gap-1.5 text-xs text-[#8fa2d4]">
                  {s.icon}
                  {s.label}
                </dt>
                <dd className="mt-0.5 font-display text-2xl font-bold text-white font-mono-tabular">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-5 pt-4 border-t border-[#24315e] flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 className="font-display text-lg font-bold text-white">{t('demo.next')}</h2>
          <p className="flex items-baseline gap-2 text-sm text-[#c4d4f7]">
            <span className="font-display text-3xl font-bold leading-none text-[#8affc8]">+{moreRooms}</span>
            {t('demo.nextCount', { chapters: FULL_GAME_CHAPTERS.length })}
          </p>
        </div>

        <ul className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {FULL_GAME_CHAPTERS.map((c) => (
            <li key={c.index} className="overflow-hidden rounded-lg bg-[#070b1c] border border-[#222e5a]">
              <img
                src={`./art/demo/ch${c.index}.jpg`}
                alt=""
                width={480}
                height={270}
                className="block w-full aspect-[2/1] object-cover border-b-2"
                style={{ borderColor: ZONES[c.zone].accent }}
              />
              <div className="px-3 py-2.5">
                <h3 className="font-display text-sm font-bold text-white leading-tight">
                  <span className="mr-1.5" style={{ color: ZONES[c.zone].accent }}>{c.index}</span>
                  {pick(c.title)}
                </h3>
                <p className="mt-1 text-xs text-[#a8b8df] leading-snug">{t(`demo.ch${c.index}`)}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            autoFocus
            onClick={onReturnTitle}
            className="h-10 px-5 inline-flex items-center gap-2 rounded-lg bg-[#8affc8] text-[#06121d] hover:bg-[#a9ffd6] text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            {t('ending.titleScreen')}
          </button>
          {STEAM_PAGE_URL && (
            <a href={STEAM_PAGE_URL} target="_blank" rel="noreferrer" className={quiet}>
              <Heart className="w-3.5 h-3.5 text-[#ff6b8b]" />
              {t('demo.wishlist')}
            </a>
          )}
          <button type="button" onClick={onReplayChapter} className={quiet}>
            <RotateCcw className="w-3.5 h-3.5" />
            {t('demo.replay', { n: lastChapter })}
          </button>
          {onExport && (
            <div className="ml-auto flex items-center gap-3 max-w-md">
              <span className="text-xs text-right text-[#8395c4] leading-snug">{t('demo.feedback')}</span>
              <ExportStatsButton onExport={onExport} className={`${quiet} shrink-0`} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
