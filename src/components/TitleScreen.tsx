import React from 'react';
import { Play, Compass, Layers, Keyboard, Gamepad2, BookOpen, Power, SlidersHorizontal, Users, Globe, Share2 } from 'lucide-react';
import { KeyboardLayout } from '../game/controls';
import { CAMPAIGN_LEVELS } from '../game/levelSchema';
import { t, useLang } from '../game/i18n';
import { PROTOCOL_WORLD_ID } from '../game/worlds/protocolWorld';
import { LanguageSwitch } from './ChapterScreens';
import { isElectronEnv, quitDesktopApp } from '../game/platform';
import { DEMO_CHAPTERS, IS_DEMO } from '../game/demo';

interface TitleScreenProps {
  activeLevelName: string;
  activeWorldName: string;
  activeWorldId: string;
  hasWorldSave: boolean;
  activeSaveName?: string | null;
  saveCount?: number;
  customCount: number;
  keyboardLayout: KeyboardLayout;
  gamepadName: string | null;
  onChangeKeyboardLayout: (layout: KeyboardLayout) => void;
  /** Developer mode shows the legacy chapter switcher and the world library details. */
  devMode: boolean;
  onSelectChapter: (chapter: 'world' | 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5') => void;
  onStartWorld: () => void;
  onNewWorld: () => void;
  /** Absent in the demo. */
  onOpenWorldStudio?: () => void;
  onOpenSectors: () => void;
  onOpenOptions: () => void;
  onOpenCouchPlay?: () => void;
  onOpenOnlinePlay?: () => void;
  onOpenShareCodes?: () => void;
  /** Present when the player has a save to pick a chapter from. */
  onOpenChapters?: () => void;
  onOpenSaveSlots?: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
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
  onOpenChapters,
  onOpenSaveSlots,
}) => {
  const lang = useLang();
  const legacyCh1 =
    activeWorldId !== PROTOCOL_WORLD_ID &&
    activeWorldId !== 'world_starter_chapter2_obsidian' &&
    activeWorldId !== 'world_starter_chapter3_titanium' &&
    activeWorldId !== 'world_starter_chapter4_tesla' &&
    activeWorldId !== 'world_starter_chapter5_cryo';
  const resumeLabel = hasWorldSave
    ? (activeLevelName.includes('—') ? activeLevelName.split('—').slice(1).join('—').trim() : activeLevelName)
    : '';
  const navBtnClass =
    'gp-nav-btn group relative inline-flex items-center gap-2.5 py-1.5 text-left font-display text-[15px] font-semibold tracking-[0.12em] uppercase text-[#a8b8df] hover:text-white cursor-pointer whitespace-nowrap';
  const navIndicator =
    'absolute -left-3.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#8affc8] shadow-[0_0_8px_#8affc8] scale-50 opacity-0 group-hover:opacity-100 group-hover:scale-100 group-[.gp-pad-focus]:opacity-100 group-[.gp-pad-focus]:scale-100 transition-all duration-150';

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between px-8 py-7 md:px-14 md:py-10 pointer-events-none">
      {/* Smooth directional left scrim so menu floats cleanly over calm negative space */}
      <div
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background:
            'linear-gradient(96deg, rgba(5, 8, 20, 0.92) 0%, rgba(5, 8, 20, 0.68) 34%, rgba(5, 8, 20, 0.14) 68%, rgba(5, 8, 20, 0.04) 100%)',
        }}
      />

      {/* Minimal top strip */}
      <div className="flex items-center justify-between text-[11px] tracking-[0.14em] uppercase text-[#6e80ad] font-mono-tabular">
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
            <span />
            <span className="opacity-70">{IS_DEMO ? t('demo.edition', { n: DEMO_CHAPTERS }) : t('title.prototype')}</span>
          </>
        )}
      </div>

      {/* Left-anchored cinematic menu */}
      <div className="w-full max-w-md pointer-events-auto my-auto pl-2 md:pl-3">
        {/* Bespoke inline SVG Title Emblem */}
        <svg
          viewBox="0 0 460 112"
          className="w-full max-w-[380px] h-auto mb-3 overflow-visible animate-gp-title-reveal"
          role="img"
          aria-label="Gravity Protocol"
        >
          <g transform="translate(8, 12)">
            <g className="animate-gp-crest-pulse">
              <polygon
                points="36,0 72,20 72,62 36,82 0,62 0,20"
                fill="#101730"
                stroke="#8affc8"
                strokeWidth="2.5"
              />
              <polygon
                points="36,12 58,25 58,57 36,70 14,57 14,25"
                fill="none"
                stroke="#4b59a5"
                strokeWidth="1.5"
              />
              <path d="M24 34 L36 22 L48 34" fill="none" stroke="#8affc8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M24 48 L36 60 L48 48" fill="none" stroke="#57d2ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="36" cy="41" r="3.5" fill="#ffffff" />
            </g>
          </g>

          <text
            x="96"
            y="54"
            fill="#f2f8ff"
            fontFamily="Chakra Petch, sans-serif"
            fontWeight="700"
            fontSize="44"
            letterSpacing="4"
          >
            GRAVITY
          </text>
          <text
            x="98"
            y="90"
            fill="#8affc8"
            fontFamily="Chakra Petch, sans-serif"
            fontWeight="700"
            fontSize="31"
            letterSpacing="8"
          >
            PROTOCOL
          </text>
          <line x1="98" y1="102" x2="412" y2="102" stroke="#3c4b8f" strokeWidth="1.25" />
          <rect x="98" y="100" width="56" height="3.5" fill="#8affc8" />
        </svg>

        {IS_DEMO && (
          <span className="inline-block mb-3 px-2.5 py-1 rounded bg-[#8affc8] text-[#07131e] font-display text-xs font-bold uppercase tracking-[0.2em] animate-gp-title-reveal">
            {t('demo.badge')}
          </span>
        )}

        <p
          className="text-sm text-[#9bb0dc] mb-7 max-w-sm leading-relaxed animate-gp-title-reveal"
          style={{ animationDelay: '60ms' }}
        >
          {t(IS_DEMO ? 'demo.tagline' : 'title.tagline')}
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
                activeWorldId === PROTOCOL_WORLD_ID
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
        <div className="flex items-center gap-4 mb-6 animate-gp-title-reveal" style={{ animationDelay: '110ms' }}>
          <button
            type="button"
            data-start="true"
            onClick={onStartWorld}
            className="gp-btn-glow h-12 inline-flex items-center justify-center gap-2.5 px-7 rounded-lg bg-[#8affc8] text-[#07131e] font-display font-bold text-sm tracking-[0.14em] uppercase hover:bg-[#a6ffd6] hover:translate-x-0.5 active:scale-[0.98] transition-all duration-150 cursor-pointer shadow-[0_10px_30px_rgba(138,255,200,0.22)] whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            {t(hasWorldSave ? 'title.continue' : 'title.play')}
          </button>

          {hasWorldSave && (
            <div className="flex flex-col items-start min-w-0 gap-0.5">
              <span className="text-[11px] font-mono-tabular text-[#a9bce6] truncate max-w-[200px]">
                {activeSaveName ? `${activeSaveName} · ` : ''}{resumeLabel}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onNewWorld}
                  className="text-[11px] font-display font-semibold tracking-[0.12em] uppercase text-[#7f93c4] hover:text-[#8affc8] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {t('title.newGame')}
                </button>
                {onOpenSaveSlots && (
                  <button
                    type="button"
                    data-open-saves="true"
                    onClick={onOpenSaveSlots}
                    className="text-[11px] font-display font-semibold tracking-[0.12em] uppercase text-[#8affc8]/85 hover:text-[#8affc8] transition-colors cursor-pointer whitespace-nowrap"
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
          className="flex flex-col items-start gap-1 pt-4 border-t border-[#263262]/65 animate-gp-title-reveal"
          style={{ animationDelay: '160ms' }}
        >
          {onOpenChapters && (
            <button type="button" onClick={onOpenChapters} className={navBtnClass}>
              <span className={navIndicator} />
              <BookOpen className="w-4 h-4 text-[#8affc8]/80 group-hover:text-[#8affc8] transition-colors" />
              {t('chapter.openSelect')}
            </button>
          )}

          {(onOpenCouchPlay || onOpenOnlinePlay) && (
            <div className="flex items-center gap-5">
              {onOpenCouchPlay && (
                <button type="button" onClick={onOpenCouchPlay} className={navBtnClass}>
                  <span className={navIndicator} />
                  <Users className="w-4 h-4 text-[#57d2ff]/80 group-hover:text-[#57d2ff] transition-colors" />
                  {t('title.couchPlay')}
                </button>
              )}
              {onOpenOnlinePlay && (
                <button type="button" onClick={onOpenOnlinePlay} className={navBtnClass}>
                  <span className={navIndicator} />
                  <Globe className="w-4 h-4 text-[#8affc8]/80 group-hover:text-[#8affc8] transition-colors" />
                  {lang === 'fr' ? 'En ligne' : 'Online'}
                </button>
              )}
            </div>
          )}

          <div className="flex items-center gap-5 empty:hidden">
            {onOpenWorldStudio && (
              <button type="button" onClick={onOpenWorldStudio} className={navBtnClass}>
                <span className={navIndicator} />
                <Compass className="w-4 h-4 text-[#9cb0e6]/80 group-hover:text-[#38f9d7] transition-colors" />
                {t(devMode ? 'title.worldStudio' : 'title.createWorld')}
              </button>
            )}

            {onOpenShareCodes && (
              <button type="button" onClick={onOpenShareCodes} className={navBtnClass}>
                <span className={navIndicator} />
                <Share2 className="w-4 h-4 text-[#facc15]/80 group-hover:text-[#facc15] transition-colors" />
                Codes
              </button>
            )}
          </div>

          <div className="flex items-center gap-5">
            <button type="button" onClick={onOpenOptions} className={navBtnClass}>
              <span className={navIndicator} />
              <SlidersHorizontal className="w-4 h-4 text-[#9cb0e6]/80 group-hover:text-[#8affc8] transition-colors" />
              {t('title.options')}
            </button>

            {devMode && (
              <button type="button" onClick={onOpenSectors} className={navBtnClass}>
                <span className={navIndicator} />
                <Layers className="w-4 h-4 text-[#798ce0]" />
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
      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#7487b5] font-mono-tabular tracking-wide">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 leading-snug opacity-80">
          <span>{t('title.controls', { move: t(keyboardLayout === 'azerty' ? 'title.moveAzerty' : 'title.moveQwerty') })}</span>
          {devMode && <span>{t('title.devControls', { slow: keyboardLayout === 'azerty' ? 'A' : 'Q' })}</span>}
        </div>
        <div className="pointer-events-auto flex items-center gap-4 shrink-0">
          <LanguageSwitch />
          <div className="inline-flex items-center gap-1.5" role="group" aria-label="Keyboard layout">
            <Keyboard className="w-3.5 h-3.5 text-[#6e80ad]" />
            {(['azerty', 'qwerty'] as const).map((layout, i) => (
              <React.Fragment key={layout}>
                {i > 0 && <span className="text-[#3b4a7a]">/</span>}
                <button
                  type="button"
                  onClick={() => onChangeKeyboardLayout(layout)}
                  aria-pressed={keyboardLayout === layout}
                  className={`text-[11px] font-bold cursor-pointer transition-colors ${
                    keyboardLayout === layout ? 'text-[#8affc8]' : 'text-[#6f82b0] hover:text-white'
                  }`}
                >
                  {layout.toUpperCase()}
                </button>
              </React.Fragment>
            ))}
          </div>
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] ${
              gamepadName ? 'text-[#38f9d7]' : 'text-[#6e80ad]'
            }`}
            title={gamepadName ?? t('title.gamepadTip')}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${gamepadName ? 'bg-[#38f9d7]' : 'bg-[#46568a]'}`} />
            <Gamepad2 className="w-3.5 h-3.5" />
            {t(gamepadName ? 'title.gamepadOn' : 'title.gamepadOff')}
          </span>
        </div>
      </div>
    </div>
  );
};
