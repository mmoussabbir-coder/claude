import React from 'react';
import { Gamepad2, Keyboard, Play, ShieldCheck } from 'lucide-react';
import { t, useLang } from '../game/i18n';
import { KeyboardLayout } from '../game/controls';
import { LanguageSwitch } from './ChapterScreens';

interface FirstLaunchModalProps {
  keyboardLayout: KeyboardLayout;
  gamepadName: string | null;
  onChangeKeyboardLayout: (layout: KeyboardLayout) => void;
  onStartPlay: () => void;
  onOpenTitle: () => void;
}

export const FirstLaunchModal: React.FC<FirstLaunchModalProps> = ({
  keyboardLayout,
  gamepadName,
  onChangeKeyboardLayout,
  onStartPlay,
  onOpenTitle,
}) => {
  useLang();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040714]/92 p-4 pointer-events-auto animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('onboarding.title')}
        className="w-full max-w-2xl rounded-xl bg-[#0d132b] border border-[#8affc8]/65 p-6 md:p-7 shadow-[0_24px_76px_rgba(2,4,14,0.94)] animate-gp-modal-in space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono-tabular uppercase tracking-[0.25em] text-[#8affc8] mb-1">
              {t('onboarding.eyebrow')}
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-white tracking-wide">
              {t('onboarding.title')}
            </h2>
            <p className="text-sm text-[#9eb1dc] mt-1">{t('onboarding.subtitle')}</p>
          </div>
          <LanguageSwitch />
        </div>

        {/* Keyboard + Gamepad overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="p-4 rounded-lg bg-[#090d1f] border border-[#25305c] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono-tabular uppercase tracking-wider text-[#8affc8]">
                <Keyboard className="w-4 h-4" /> {t('onboarding.keyboardTitle')}
              </span>
              <div className="flex items-center gap-1 bg-[#101733] p-0.5 rounded border border-[#2c386e]">
                {(['azerty', 'qwerty'] as const).map((ly) => (
                  <button
                    key={ly}
                    type="button"
                    onClick={() => onChangeKeyboardLayout(ly)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono-tabular font-bold cursor-pointer ${
                      keyboardLayout === ly ? 'bg-[#8affc8] text-[#07131e]' : 'text-[#8ea1cf] hover:text-white'
                    }`}
                  >
                    {ly.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs font-mono-tabular text-[#c8d6f5] leading-relaxed">
              {t('title.controls', {
                move: t(keyboardLayout === 'azerty' ? 'title.moveAzerty' : 'title.moveQwerty'),
              })}
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#090d1f] border border-[#25305c] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono-tabular uppercase tracking-wider text-[#38f9d7]">
                <Gamepad2 className="w-4 h-4" /> {t('onboarding.gamepadTitle')}
              </span>
              {gamepadName && (
                <span className="text-[10px] font-mono-tabular font-bold text-[#38f9d7] uppercase">
                  {t('pause.gamepadOn')}
                </span>
              )}
            </div>
            <p className="text-xs font-mono-tabular text-[#c8d6f5] leading-relaxed">
              {t('onboarding.gamepadDesc')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 p-3 rounded-lg bg-[#0b122b] border border-[#2a3568] text-xs text-[#9eb1dc]">
          <ShieldCheck className="w-4 h-4 text-[#8affc8] shrink-0" />
          <span>{t('onboarding.accessNote')}</span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onOpenTitle}
            className="h-11 px-4 rounded-lg bg-[#111730] border border-[#323e73] text-[#c2d2f4] font-display font-semibold text-xs uppercase tracking-wider hover:border-[#8affc8] hover:text-white cursor-pointer"
          >
            {t('onboarding.menu')}
          </button>
          <button
            type="button"
            data-start="true"
            autoFocus
            onClick={onStartPlay}
            className="h-11 inline-flex items-center gap-2 px-6 rounded-lg bg-[#8affc8] text-[#07131e] font-display font-bold text-sm uppercase tracking-wider hover:bg-[#a6ffd6] cursor-pointer shadow-[0_8px_28px_rgba(138,255,200,0.3)]"
          >
            <Play className="w-4 h-4 fill-current" />
            {t('onboarding.play')}
          </button>
        </div>
      </div>
    </div>
  );
};
