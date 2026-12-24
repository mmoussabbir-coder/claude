import React from 'react';
import { Keyboard, Gamepad2, Power } from 'lucide-react';
import type { TitleScreenProps } from '../types';
import { CAMPAIGN_LEVELS } from '../../../game/levelSchema';
import { t, useLang } from '../../../game/i18n';
import { CAMPAIGN_ID } from '../../../game/doublure/campaign';
import { LanguageSwitch } from './parts';
import { TitleStage } from './TitleStage';
import { isElectronEnv, quitDesktopApp } from '../../../game/platform';
import { DEMO_CHAPTERS, IS_DEMO } from '../../../game/demo';

export const StageTitle: React.FC<TitleScreenProps> = ({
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
  const navBtnClass = 'gp-nav-btn th-nav group relative inline-flex items-center text-left cursor-pointer whitespace-nowrap';
  const navIndicator = 'th-nav-key';

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between px-8 py-6 md:px-12 md:pt-8 md:pb-4 pointer-events-none">
      <TitleStage />

      {/* Minimal top strip */}
      <div className="flex items-center justify-between th-small text-[#e9e2d0]">
        {devMode ? (
          <>
            <span>{activeWorldName} · {activeLevelName}</span>
            <span>
              <span className="mr-2 px-1.5 py-0.5 rounded bg-[#3b1d0f] border border-[#ffbe6b]/70 text-[#ffbe6b]">{t('title.devMode')}</span>
              {customCount > 0 ? `${customCount} Secteur${customCount > 1 ? 's' : ''} Perso` : `${CAMPAIGN_LEVELS.length} Secteurs Campagne`}
            </span>
          </>
        ) : (
          <>
            <span className="opacity-50">{IS_DEMO ? t('demo.edition', { n: DEMO_CHAPTERS }) : t('title.prototype')}</span>
          </>
        )}
      </div>

      {/* Left-anchored cinematic menu */}
      <div className="w-full max-w-[330px] pointer-events-auto my-auto pb-10">
        <h1 className="sr-only">La Doublure</h1>

        {IS_DEMO && (
          <span className="th-small inline-block mb-3 px-2 bg-[#f4b62c] text-[#17151a] animate-gp-title-reveal">
            {t('demo.badge')}
          </span>
        )}

        <p
          className="th-pencil text-[27px] leading-[1.02] text-[#cdd9e2] mb-6 max-w-[290px] -rotate-2 animate-gp-title-reveal"
          style={{ animationDelay: '60ms' }}
        >
          {t(IS_DEMO ? 'demo.tagline' : 'look.tagline')}
        </p>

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

        {/* Primary Action Row */}
        <div className="flex flex-col items-start gap-2 mb-5 animate-gp-title-reveal" style={{ animationDelay: '110ms' }}>
          <button
            type="button"
            data-start="true"
            onClick={onStartWorld}
            className="th-start cursor-pointer whitespace-nowrap shrink-0"
          >
            {t(hasWorldSave ? 'title.continue' : 'title.play')}
          </button>

          {hasWorldSave && (
            <div className="flex flex-col items-start min-w-0 gap-0.5">
              <span className="th-small text-[#e9e2d0] truncate max-w-[290px]">
                {activeSaveName ? `${activeSaveName} · ` : ''}{resumeLabel}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onNewWorld}
                  className="th-small text-[#b9c6d2] hover:text-[#ffdc78] cursor-pointer whitespace-nowrap"
                >
                  {t('title.newGame')}
                </button>
                {onOpenSaveSlots && (
                  <button
                    type="button"
                    data-open-saves="true"
                    onClick={onOpenSaveSlots}
                    className="th-small text-[#b9c6d2] hover:text-[#ffdc78] cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'fr' ? `Sauvegardes (${saveCount})` : `Saves (${saveCount})`}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Clean borderless vertical navigation list */}
        <nav
          aria-label={t('title.options')}
          className="flex flex-col items-start gap-1 pt-4  animate-gp-title-reveal"
          style={{ animationDelay: '160ms' }}
        >
          {onOpenChapters && (
            <button type="button" onClick={onOpenChapters} className={navBtnClass}>
              <span className={navIndicator} />
              {t('chapter.openSelect')}
            </button>
          )}
          {onOpenDressing && (
            <button type="button" onClick={onOpenDressing} className={navBtnClass}>
              <span className={navIndicator} />
              {t('title.dressing')}
            </button>
          )}

          {(onOpenCouchPlay || onOpenOnlinePlay) && (
            <div className="flex items-center gap-5">
              {onOpenCouchPlay && (
                <button type="button" onClick={onOpenCouchPlay} className={navBtnClass}>
                  <span className={navIndicator} />
                  {t('title.couchPlay')}
                </button>
              )}
              {onOpenOnlinePlay && (
                <button type="button" onClick={onOpenOnlinePlay} className={navBtnClass}>
                  <span className={navIndicator} />
                  {lang === 'fr' ? 'En ligne' : 'Online'}
                </button>
              )}
            </div>
          )}

          <div className="flex items-center gap-5 empty:hidden">
            {onOpenWorldStudio && (
              <button type="button" onClick={onOpenWorldStudio} className={navBtnClass}>
                <span className={navIndicator} />
                {t(devMode ? 'title.worldStudio' : 'title.createWorld')}
              </button>
            )}

            {onOpenShareCodes && (
              <button type="button" onClick={onOpenShareCodes} className={navBtnClass}>
                <span className={navIndicator} />
                Codes
              </button>
            )}

            {onFeedback && (
              <button type="button" onClick={onFeedback} className={navBtnClass}>
                <span className={navIndicator} />
                {t('title.feedback')}
              </button>
            )}
          </div>

          <div className="flex items-center gap-5">
            <button type="button" onClick={onOpenOptions} className={navBtnClass}>
              <span className={navIndicator} />
              {t('title.options')}
            </button>

            {devMode && (
              <button type="button" onClick={onOpenSectors} className={navBtnClass}>
                <span className={navIndicator} />
                {t('title.sectors')}
              </button>
            )}

            {isElectronEnv() && (
              <button
                type="button"
                onClick={quitDesktopApp}
                className="group relative inline-flex items-center gap-2 py-1.5 font-display text-[15px] font-semibold tracking-[0.12em] uppercase text-[#c88c9e] hover:text-[#ff6b8b] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Power className="w-4 h-4" />
                {lang === 'fr' ? 'Quitter' : 'Quit'}
              </button>
            )}
          </div>
        </nav>
      </div>

      {/* Ultra-clean borderless bottom bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 th-small text-[#1a2533]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 leading-snug opacity-80">
          <span>{t('title.controls', { move: t(keyboardLayout === 'azerty' ? 'title.moveAzerty' : 'title.moveQwerty') })}</span>
          {devMode && <span>{t('title.devControls', { slow: keyboardLayout === 'azerty' ? 'A' : 'Q' })}</span>}
        </div>
        <div className="pointer-events-auto flex items-center gap-4 shrink-0">
          <LanguageSwitch />
          <div className="inline-flex items-center gap-1.5" role="group" aria-label="Keyboard layout">
            <Keyboard className="w-3.5 h-3.5 text-[#1a2533]" />
            {(['azerty', 'qwerty'] as const).map((layout, i) => (
              <React.Fragment key={layout}>
                {i > 0 && <span className="text-[#1a2533]/50">/</span>}
                <button
                  type="button"
                  onClick={() => onChangeKeyboardLayout(layout)}
                  aria-pressed={keyboardLayout === layout}
                  className={`cursor-pointer transition-colors ${
                    keyboardLayout === layout ? 'text-[#1a2533] underline underline-offset-4' : 'text-[#1a2533]/60 hover:text-[#1a2533]'
                  }`}
                >
                  {layout.toUpperCase()}
                </button>
              </React.Fragment>
            ))}
          </div>
          <span
            className={`inline-flex items-center gap-1.5 ${
              'text-[#1a2533]'
            }`}
            title={gamepadName ?? t('title.gamepadTip')}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${gamepadName ? 'bg-[#c8881a]' : 'bg-[#1a2533]/40'}`} />
            <Gamepad2 className="w-3.5 h-3.5" />
            {t(gamepadName ? 'title.gamepadOn' : 'title.gamepadOff')}
          </span>
        </div>
      </div>
    </div>
  );
};
