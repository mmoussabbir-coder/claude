// Small pieces of the model theatre's interface.

import React from 'react';
import { Languages } from 'lucide-react';
import { LANGUAGES, setLang, t, useLang } from '../../../game/i18n';
import { formatDuration, type ChapterClearInfo } from '../../../game/chapterStats';

/** The tin star of N-0's sky, small. */
export const StarMark: React.FC<{ className?: string }> = ({ className = 'w-[0.8em] h-[0.8em]' }) => (
  <svg viewBox="-20 -20 40 40" className={className} aria-hidden="true">
    <path d="M0-19 3-6 11-11 6-3 16 0 6 3 11 11 3 6 0 19-3 6-11 11-6 3-16 0-6-3-11-11-3-6Z" fill="currentColor" />
  </svg>
);

export const LanguageSwitch: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const lang = useLang();
  return (
    <div
      className="flex items-center gap-1"
      role="group"
      aria-label={t('common.language')}
      title={t('common.language')}
    >
      <Languages className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} mr-0.5`} />
      {LANGUAGES.map((l) => (
        <button
          key={l.id}
          type="button"
          onClick={() => setLang(l.id)}
          aria-pressed={lang === l.id}
          className={`px-1.5 cursor-pointer ${
            lang === l.id ? 'underline underline-offset-4' : 'opacity-60 hover:opacity-100'
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
};

/** A chapter is over: a tag comes down from the flies. */
export const StageCleared: React.FC<{ info: ChapterClearInfo }> = ({ info }) => {
  const allShards = info.shardsTotal > 0 && info.shards === info.shardsTotal;
  return (
    <div className="fixed inset-x-0 top-[150px] z-[45] flex justify-center pointer-events-none select-none" aria-live="polite">
      <div className="th-hung th-lowered" style={{ animationDelay: '2700ms' }}>
        <div className="th-tag flex items-baseline gap-5 !px-6 !pb-2 text-[22px]">
          <span className="text-[30px]">{t('chapter.cleared', { n: info.index })}</span>
          <span aria-label={t('hud.deathsAria', { n: info.deaths })}>{t('look.who')} {t('look.numero')} {info.deaths + 1}</span>
          <span>{formatDuration(info.time)}</span>
          <span className="inline-flex items-baseline gap-1.5" style={{ color: allShards ? '#a8691a' : undefined }}>
            <StarMark />
            {info.shards}/{info.shardsTotal}
          </span>
          {info.bestTime !== null && (
            <span className="th-pencil text-[24px] text-[#3b4a78]">{info.newBest ? t('chapter.newBest') : `< ${formatDuration(info.bestTime)}`}</span>
          )}
        </div>
      </div>
    </div>
  );
};

/** A chapter's name, lowered on two strings. */
export const StageCard: React.FC<{ kicker?: string; title: string; subtitle?: string }> = ({ kicker, title, subtitle }) => (
  <div className="fixed inset-0 pointer-events-none flex flex-col items-center justify-center px-6">
    <div className="th-hung th-lowered">
      <div className="th-tag text-center !px-14 !pt-7 !pb-5">
        <h2 className="text-[84px] md:text-[128px] leading-[0.95]">{title}</h2>
        {kicker && <div className="text-[26px] opacity-70">{kicker}</div>}
        {subtitle && <p className="th-pencil text-[30px] text-[#2f4580] -rotate-1 mt-1">{subtitle}</p>}
      </div>
    </div>
  </div>
);
