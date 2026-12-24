import React from 'react';
import type { TitleScreenProps } from '../types';
import { CAMPAIGN_LEVELS } from '../../../game/levelSchema';
import { LANGUAGES, setLang, t, useLang } from '../../../game/i18n';
import { TitlePoster } from './TitlePoster';
import { isElectronEnv, quitDesktopApp } from '../../../game/platform';
import { IS_DEMO } from '../../../game/demo';

export const PosterTitle: React.FC<TitleScreenProps> = ({
  activeLevelName,
  activeWorldName,
  hasWorldSave,
  copy,
  activeSaveName,
  saveCount = 0,
  customCount,
  keyboardLayout,
  gamepadName,
  onChangeKeyboardLayout,
  devMode,
  onSelectChapter,
  onStartWorld,
  onNewWorld,
  onOpenWorldStudio,
  onOpenSectors,
  onOpenOptions,
  onOpenCouchPlay,
  onOpenOnlinePlay,
  onOpenShareCodes,
  onFeedback,
  onOpenChapters,
  onOpenDressing,
  onOpenSaveSlots,
}) => {
  const lang = useLang();
  const resumeLabel = hasWorldSave
    ? (activeLevelName.includes('—') ? activeLevelName.split('—').slice(1).join('—').trim() : activeLevelName)
    : '';
  const item = 'gp-nav-btn block py-[3px] text-left font-display text-[17px] font-bold leading-tight text-[#15100f] hover:text-[#1b35ff] cursor-pointer whitespace-nowrap';
  const small = 'gp-nav-btn text-left font-display text-[13px] font-bold text-[#15100f] underline decoration-2 underline-offset-4 hover:text-[#1b35ff] cursor-pointer whitespace-nowrap';
  const foot = 'text-[11px] font-bold cursor-pointer hover:text-[#1b35ff]';

  return (
    <div className="fixed inset-0 z-30 text-[#15100f]">
      <TitlePoster copy={copy} />
      <h1 className="sr-only">La Doublure</h1>

      {/* The type is the level: the menu stands between the floor and the ceiling. */}
      <div className="absolute left-[4.2vw] top-[31vh] bottom-[31vh] flex flex-col justify-center">
        {IS_DEMO && <span className="self-start mb-2 px-2 py-1 bg-[#15100f] text-white text-xs font-bold">{t('demo.badge')}</span>}
        <button type="button" data-start="true" onClick={onStartWorld} className="gp-head text-left text-[clamp(30px,3.9vw,64px)] hover:text-[#1b35ff] cursor-pointer whitespace-nowrap">
          {t(hasWorldSave ? 'title.continue' : 'title.play')}
        </button>
        {hasWorldSave && (
          <div className="flex items-baseline gap-4 mt-1.5">
            <span className="text-[13px] truncate max-w-[220px]">{activeSaveName ? `${activeSaveName} · ` : ''}{resumeLabel}</span>
            <button type="button" onClick={onNewWorld} className={small}>{t('title.newGame')}</button>
            {onOpenSaveSlots && (
              <button type="button" data-open-saves="true" onClick={onOpenSaveSlots} className={small}>
                {lang === 'fr' ? `Sauvegardes (${saveCount})` : `Saves (${saveCount})`}
              </button>
            )}
          </div>
        )}
        <nav aria-label={t('title.options')} className="mt-4 grid grid-cols-[auto_auto] gap-x-8 justify-start">
          {onOpenChapters && <button type="button" onClick={onOpenChapters} className={item}>{t('chapter.openSelect')}</button>}
          {onOpenDressing && <button type="button" onClick={onOpenDressing} className={item}>{t('title.dressing')}</button>}
          {onOpenCouchPlay && <button type="button" onClick={onOpenCouchPlay} className={item}>{t('title.couchPlay')}</button>}
          {onOpenOnlinePlay && <button type="button" onClick={onOpenOnlinePlay} className={item}>{lang === 'fr' ? 'En ligne' : 'Online'}</button>}
          {onOpenWorldStudio && <button type="button" onClick={onOpenWorldStudio} className={item}>{t(devMode ? 'title.worldStudio' : 'title.createWorld')}</button>}
          {onOpenShareCodes && <button type="button" onClick={onOpenShareCodes} className={item}>Codes</button>}
          {onFeedback && <button type="button" onClick={onFeedback} className={item}>{t('title.feedback')}</button>}
          <button type="button" onClick={onOpenOptions} className={item}>{t('title.options')}</button>
          {devMode && <button type="button" onClick={onOpenSectors} className={item}>{t('title.sectors')} ({customCount || CAMPAIGN_LEVELS.length})</button>}
          {isElectronEnv() && <button type="button" onClick={quitDesktopApp} className={item}>{lang === 'fr' ? 'Quitter' : 'Quit'}</button>}
        </nav>
        {devMode && (
          <div className="flex gap-3 mt-3" role="group" aria-label={t('chapter.selectTitle')}>
            {(['world', 'ch1', 'ch2', 'ch3', 'ch4', 'ch5'] as const).map((id) => (
              <button key={id} type="button" onClick={() => onSelectChapter(id)} className={small}>{id === 'world' ? activeWorldName : id}</button>
            ))}
          </div>
        )}
      </div>

      {/* The margin of the sheet, up its right side: language, keyboard, controller. */}
      <div className="absolute right-[2.6vw] top-1/2 -translate-y-1/2 flex flex-col items-end gap-2 text-[11px]">
        {LANGUAGES.map((l) => (
          <button key={l.id} type="button" onClick={() => setLang(l.id)} aria-pressed={lang === l.id} className={`${foot} ${lang === l.id ? 'text-[#1b35ff]' : ''}`}>{l.label}</button>
        ))}
        <span className="h-2" />
        {(['azerty', 'qwerty'] as const).map((layout) => (
          <button key={layout} type="button" onClick={() => onChangeKeyboardLayout(layout)} aria-pressed={keyboardLayout === layout} className={`${foot} ${keyboardLayout === layout ? 'text-[#1b35ff]' : ''}`}>{layout.toUpperCase()}</button>
        ))}
        <span className="h-2" />
        <span title={gamepadName ?? t('title.gamepadTip')} className="max-w-[90px] text-right leading-tight">{t(gamepadName ? 'title.gamepadOn' : 'title.gamepadOff')}</span>
      </div>
    </div>
  );
};
