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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ui-veil p-4 pointer-events-auto animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('onboarding.title')}
        className="w-full max-w-2xl rounded-ui bg-ui-panel border border-ui-accent p-6 md:p-7 animate-gp-modal-in space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono-tabular uppercase tracking-normal text-ui-accent mb-1">
              {t('onboarding.eyebrow')}
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-ui-ink tracking-normal">
              {t('onboarding.title')}
            </h2>
            <p className="text-sm text-ui-dim mt-1">{t('onboarding.subtitle')}</p>
          </div>
          <LanguageSwitch />
        </div>

        {/* Keyboard + Gamepad overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="p-4 rounded-ui bg-ui-card border border-ui-line space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono-tabular uppercase tracking-normal text-ui-accent">
                <Keyboard className="w-4 h-4" /> {t('onboarding.keyboardTitle')}
              </span>
              <div className="flex items-center gap-1 bg-ui-panel p-0.5 rounded-ui border border-ui-line">
                {(['azerty', 'qwerty'] as const).map((ly) => (
                  <button
                    key={ly}
                    type="button"
                    onClick={() => onChangeKeyboardLayout(ly)}
                    className={`px-2 py-0.5 rounded-ui text-[11px] font-mono-tabular font-bold cursor-pointer ${
                      keyboardLayout === ly ? 'bg-ui-accent text-ui-on' : 'text-ui-dim hover:text-ui-accent'
                    }`}
                  >
                    {ly.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs font-mono-tabular text-ui-ink leading-relaxed">
              {t('title.controls', {
                move: t(keyboardLayout === 'azerty' ? 'title.moveAzerty' : 'title.moveQwerty'),
              })}
            </p>
          </div>

          <div className="p-4 rounded-ui bg-ui-card border border-ui-line space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono-tabular uppercase tracking-normal text-ui-accent">
                <Gamepad2 className="w-4 h-4" /> {t('onboarding.gamepadTitle')}
              </span>
              {gamepadName && (
                <span className="text-[10px] font-mono-tabular font-bold text-ui-accent uppercase">
                  {t('pause.gamepadOn')}
                </span>
              )}
            </div>
            <p className="text-xs font-mono-tabular text-ui-ink leading-relaxed">
              {t('onboarding.gamepadDesc')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 p-3 rounded-ui bg-ui-card border border-ui-line text-xs text-ui-dim">
          <ShieldCheck className="w-4 h-4 text-ui-accent shrink-0" />
          <span>{t('onboarding.accessNote')}</span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onOpenTitle}
            className="h-11 px-4 rounded-ui bg-ui-panel border border-ui-line text-ui-ink font-display font-semibold text-xs uppercase tracking-normal hover:border-ui-accent hover:text-ui-accent cursor-pointer"
          >
            {t('onboarding.menu')}
          </button>
          <button
            type="button"
            data-start="true"
            autoFocus
            onClick={onStartPlay}
            className="h-11 inline-flex items-center gap-2 px-6 rounded-ui bg-ui-accent text-ui-on font-display font-bold text-sm uppercase tracking-normal hover:bg-ui-accent cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            {t('onboarding.play')}
          </button>
        </div>
      </div>
    </div>
  );
};
