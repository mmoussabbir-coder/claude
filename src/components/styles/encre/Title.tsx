import React from 'react';
import type { TitleScreenProps } from '../types';
import { CAMPAIGN_LEVELS } from '../../../game/levelSchema';
import { t, useLang } from '../../../game/i18n';
import { CAMPAIGN_ID } from '../../../game/doublure/campaign';
import { LanguageSwitch } from './parts';
import { isElectronEnv, quitDesktopApp } from '../../../game/platform';
import { DEMO_CHAPTERS, IS_DEMO } from '../../../game/demo';

export const InkTitle: React.FC<TitleScreenProps> = ({
  activeLevelName,
  activeWorldName,
  activeWorldId,
  hasWorldSave,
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
  const legacyCh1 =
    activeWorldId !== CAMPAIGN_ID &&
    activeWorldId !== 'world_starter_chapter2_obsidian' &&
    activeWorldId !== 'world_starter_chapter3_titanium' &&
    activeWorldId !== 'world_starter_chapter4_tesla' &&
    activeWorldId !== 'world_starter_chapter5_cryo';
  const resumeLabel = hasWorldSave
    ? (activeLevelName.includes('—') ? activeLevelName.split('—').slice(1).join('—').trim() : activeLevelName)
    : '';
  const navBtnClass = 'gp-ink-line block w-fit text-left cursor-pointer whitespace-nowrap leading-none';
  const nav: Array<[string, (() => void) | undefined]> = [
    [t('chapter.openSelect'), onOpenChapters],
    [t('title.dressing'), onOpenDressing],
    [t('title.couchPlay'), onOpenCouchPlay],
    [lang === 'fr' ? 'En ligne' : 'Online', onOpenOnlinePlay],
    [t(devMode ? 'title.worldStudio' : 'title.createWorld'), onOpenWorldStudio],
    ['Codes', onOpenShareCodes],
    [t('title.feedback'), onFeedback],
    [t('title.options'), onOpenOptions],
    [t('title.sectors'), devMode ? onOpenSectors : undefined],
    [lang === 'fr' ? 'Quitter' : 'Quit', isElectronEnv() ? quitDesktopApp : undefined],
  ];

  // The page itself (letters, drafts, Nova) is drawn on the canvas: look/title.ts. Only the words that can be
  // clicked are here, in the same unit.
  return (
    <div className="gp-title fixed inset-0 z-30 pointer-events-none">
      <h1 className="sr-only">La Doublure</h1>
      {devMode && (
        <div className="absolute right-4 top-1 text-[13px]">
          {activeWorldName} · {activeLevelName} · {t('title.devMode')} · {customCount > 0 ? customCount : CAMPAIGN_LEVELS.length}
        </div>
      )}

      {/* Left-anchored cinematic menu */}
      <div className="gp-title-menu pointer-events-auto">
        {IS_DEMO && <span className="block mb-1">{t('demo.badge')}</span>}
        {/* Chapter switcher (developer mode only) */}
        {devMode && (
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 mb-5 rounded-lg bg-[#0b1024]/90 border border-[#2c386e] animate-gp-title-reveal"
            style={{ animationDelay: '95ms' }}
            role="group"
            aria-label={t('chapter.selectTitle')}
          >
            <button
              type="button"
              onClick={() => onSelectChapter('world')}
              className={`h-7 px-2.5 rounded text-[11px] font-display font-bold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
                activeWorldId === CAMPAIGN_ID
                  ? 'bg-[#16204a] text-[#8affc8] border border-[#8affc8]/60'
                  : 'text-[#93a4d1] hover:text-white border border-transparent'
              }`}
            >
              Ch.1–7 (89)
            </button>
            <button
              type="button"
              onClick={() => onSelectChapter('ch1')}
              className={`h-7 px-2.5 rounded text-[11px] font-display font-bold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
                legacyCh1
                  ? 'bg-[#17304d] text-[#8affc8] border border-[#38f9d7]/60'
                  : 'text-[#93a4d1] hover:text-white border border-transparent'
              }`}
            >
              I
            </button>
            <button
              type="button"
              onClick={() => onSelectChapter('ch2')}
              className={`h-7 px-2.5 rounded text-[11px] font-display font-bold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
                activeWorldId === 'world_starter_chapter2_obsidian'
                  ? 'bg-[#2a1a42] text-[#e2c6ff] border border-[#c08bff]/70'
                  : 'text-[#93a4d1] hover:text-white border border-transparent'
              }`}
            >
              II
            </button>
            <button
              type="button"
              onClick={() => onSelectChapter('ch3')}
              className={`h-7 px-2.5 rounded text-[11px] font-display font-bold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
                activeWorldId === 'world_starter_chapter3_titanium'
                  ? 'bg-[#382112] text-[#ffd166] border border-[#ff9f43]/70'
                  : 'text-[#93a4d1] hover:text-white border border-transparent'
              }`}
            >
              III
            </button>
            <button
              type="button"
              onClick={() => onSelectChapter('ch4')}
              className={`h-7 px-2.5 rounded text-[11px] font-display font-bold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
                activeWorldId === 'world_starter_chapter4_tesla'
                  ? 'bg-[#0b2d3c] text-[#5cebff] border border-[#38f9d7]/80'
                  : 'text-[#93a4d1] hover:text-white border border-transparent'
              }`}
            >
              IV
            </button>
            <button
              type="button"
              onClick={() => onSelectChapter('ch5')}
              className={`h-7 px-2.5 rounded text-[11px] font-display font-bold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
                activeWorldId === 'world_starter_chapter5_cryo'
                  ? 'bg-[#102446] text-[#93c5fd] border border-[#60a5fa]/85'
                  : 'text-[#93a4d1] hover:text-white border border-transparent'
              }`}
            >
              V
            </button>
          </div>
        )}

        <button type="button" data-start="true" onClick={onStartWorld} className="gp-ink-line gp-title-play block w-fit text-left cursor-pointer leading-none whitespace-nowrap">
          {t(hasWorldSave ? 'title.continue' : 'title.play')}
        </button>
        {hasWorldSave && (
          <div className="gp-title-save">
            <span>
              {activeSaveName ? `${activeSaveName}, ` : ''}
              {resumeLabel}
            </span>
            <span className="flex gap-[1em]">
              <button type="button" onClick={onNewWorld} className="gp-ink-line cursor-pointer">
                {t('title.newGame')}
              </button>
              {onOpenSaveSlots && (
                <button type="button" data-open-saves="true" onClick={onOpenSaveSlots} className="gp-ink-line cursor-pointer">
                  {lang === 'fr' ? `Sauvegardes (${saveCount})` : `Saves (${saveCount})`}
                </button>
              )}
            </span>
          </div>
        )}
        <nav aria-label={t('title.options')} className="gp-title-nav">
          {nav.map(([label, go]) =>
            go ? (
              <button key={label} type="button" onClick={go} className={navBtnClass}>
                {label}
              </button>
            ) : null
          )}
        </nav>
      </div>

      {/* On the black of the floor */}
      <div className="gp-title-foot">
        <span>
          {t('title.controls', { move: t(keyboardLayout === 'azerty' ? 'title.moveAzerty' : 'title.moveQwerty') })}
          {devMode && ` ${t('title.devControls', { slow: keyboardLayout === 'azerty' ? 'A' : 'Q' })}`}
        </span>
        <div className="pointer-events-auto flex items-center gap-[1.6em] shrink-0">
          <LanguageSwitch />
          <span className="inline-flex gap-[0.7em]" role="group" aria-label="Keyboard layout">
            {(['azerty', 'qwerty'] as const).map((layout) => (
              <button key={layout} type="button" onClick={() => onChangeKeyboardLayout(layout)} aria-pressed={keyboardLayout === layout} className="gp-pick cursor-pointer">
                {layout}
              </button>
            ))}
          </span>
          <span title={gamepadName ?? t('title.gamepadTip')} className={gamepadName ? '' : 'opacity-60'}>
            {t(gamepadName ? 'title.gamepadOn' : 'title.gamepadOff')}
          </span>
          <span className="opacity-60">{IS_DEMO ? t('demo.edition', { n: DEMO_CHAPTERS }) : t('title.prototype')}</span>
        </div>
      </div>
    </div>
  );
};
