import React, { useEffect, useState } from 'react';
import { Gamepad2, Keyboard, Monitor, ShieldAlert, Sliders, Volume2, RotateCcw, X } from 'lucide-react';
import { t, useLang } from '../game/i18n';
import {
  BINDABLE_ACTIONS,
  BindableGameAction,
  clampGameSpeedPct,
  SpeedrunTimerMode,
  UserSettings,
} from '../game/settings';
import {
  defaultKeyLabel,
  defaultPadButtonIndex,
  formatKeyCode,
  KeyboardLayout,
  padButtonIndexLabel,
  PadFamily,
  pollBrowserGamepad,
} from '../game/controls';
import { DisplayResolution, DisplaySettings } from '../game/platform';
import { RenderPipelineFlags } from '../game/types';
import { LanguageSwitch } from './ChapterScreens';

type OptionsTab = 'gameplay' | 'audio' | 'controls' | 'display';

interface OptionsModalProps {
  settings: UserSettings;
  displaySettings: DisplaySettings;
  pipeline: RenderPipelineFlags;
  keyboardLayout: KeyboardLayout;
  gamepadName: string | null;
  padFamily: PadFamily;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  muted: boolean;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onUpdateDisplay: (patch: Partial<DisplaySettings>) => void;
  onTogglePipeline: (key: keyof RenderPipelineFlags) => void;
  onChangeKeyboardLayout: (layout: KeyboardLayout) => void;
  onChangeMasterVolume: (v: number) => void;
  onChangeMusicVolume: (v: number) => void;
  onChangeSfxVolume: (v: number) => void;
  onChangeVoiceVolume: (v: number) => void;
  onToggleMute: () => void;
  onTestSfx: () => void;
  onResetControls: () => void;
  onClose: () => void;
}

const ACTION_LABEL_KEY: Record<BindableGameAction, Parameters<typeof t>[0]> = {
  left: 'action.left',
  right: 'action.right',
  up: 'action.up',
  down: 'action.down',
  jump: 'action.jump',
  dash: 'action.dash',
  flip: 'action.flip',
  interact: 'action.interact',
  respawn: 'action.respawn',
  map: 'action.map',
  pause: 'action.pause',
  mute: 'action.mute',
};

const RESOLUTION_PRESETS: Array<{ id: DisplayResolution; label: string }> = [
  { id: 'native', label: 'Native' },
  { id: '1280x720', label: '1280 × 720' },
  { id: '1280x800', label: '1280 × 800' },
  { id: '1920x1080', label: '1920 × 1080' },
];

export const OptionsModal: React.FC<OptionsModalProps> = ({
  settings,
  displaySettings,
  pipeline,
  keyboardLayout,
  gamepadName,
  padFamily,
  masterVolume,
  musicVolume,
  sfxVolume,
  voiceVolume,
  muted,
  onUpdateSettings,
  onUpdateDisplay,
  onTogglePipeline,
  onChangeKeyboardLayout,
  onChangeMasterVolume,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onChangeVoiceVolume,
  onToggleMute,
  onTestSfx,
  onResetControls,
  onClose,
}) => {
  useLang();
  const [tab, setTab] = useState<OptionsTab>('gameplay');
  const [capturingKey, setCapturingKey] = useState<BindableGameAction | null>(null);
  const [capturingPad, setCapturingPad] = useState<BindableGameAction | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (capturingKey) {
        e.preventDefault();
        e.stopPropagation();
        if (e.code === 'Escape') {
          setCapturingKey(null);
          return;
        }
        onUpdateSettings({
          keyOverrides: {
            ...settings.keyOverrides,
            [capturingKey]: e.code,
          },
        });
        setCapturingKey(null);
        return;
      }
      if (e.code === 'Escape') {
        e.stopPropagation();
        if (capturingPad) setCapturingPad(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [capturingKey, capturingPad, settings.keyOverrides, onUpdateSettings, onClose]);

  useEffect(() => {
    if (!capturingPad) return;
    let raf = 0;
    let prev = pollBrowserGamepad([]).nextButtons;
    const tick = () => {
      const snap = pollBrowserGamepad(prev);
      prev = snap.nextButtons;
      if (snap.justPressedIndices.length > 0) {
        const idx = snap.justPressedIndices[0];
        onUpdateSettings({
          padOverrides: {
            ...settings.padOverrides,
            [capturingPad]: idx,
          },
        });
        setCapturingPad(null);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [capturingPad, settings.padOverrides, onUpdateSettings]);

  const effectiveScheme = settings.gamepadScheme === 'classic' ? 'classic' : 'precision';

  const tabs: Array<{ id: OptionsTab; label: string; icon: React.ReactNode }> = [
    { id: 'gameplay', label: t('options.tab.gameplay'), icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'audio', label: t('options.tab.audio'), icon: <Volume2 className="w-3.5 h-3.5" /> },
    { id: 'controls', label: t('options.tab.controls'), icon: <Keyboard className="w-3.5 h-3.5" /> },
    { id: 'display', label: t('options.tab.display'), icon: <Monitor className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050814]/90 p-4 pointer-events-auto animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('settings.title')}
        data-pad-capture={capturingKey || capturingPad ? 'true' : undefined}
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl bg-[#0d132b] border border-[#4b59a5] shadow-[0_24px_72px_rgba(2,4,14,0.92)] animate-gp-modal-in overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#25305c] shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-xl font-bold tracking-wide text-white">{t('settings.title')}</h2>
            <LanguageSwitch compact />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-md border border-[#323e73] text-[#c2d2f4] hover:border-[#8affc8] hover:text-white cursor-pointer text-xs uppercase tracking-wider"
          >
            <X className="w-4 h-4" /> {t('settings.close')}
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex flex-wrap gap-1.5 px-6 py-2.5 bg-[#090d1f] border-b border-[#222c55] shrink-0" role="tablist">
          {tabs.map((tb) => {
            const active = tab === tb.id;
            return (
              <button
                key={tb.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-start={tb.id === 'gameplay' ? 'true' : undefined}
                onClick={() => {
                  setCapturingKey(null);
                  setCapturingPad(null);
                  setTab(tb.id);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-display font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#172840] border border-[#8affc8] text-[#8affc8]'
                    : 'bg-[#0e142d] border border-[#2a3463] text-[#9eb1dc] hover:text-white hover:border-[#5364a8]'
                }`}
              >
                {tb.icon}
                {tb.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto gp-scroll p-6 space-y-5">
          {tab === 'gameplay' && (
            <>
              {/* Speedrun timer & Minimap */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-lg bg-[#090d1f] border border-[#25305c] space-y-2">
                  <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#9db0dc]">
                    {t('options.speedrunTimer')}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['off', 'chapter', 'full'] as SpeedrunTimerMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onUpdateSettings({ speedrunTimer: m })}
                        className={`py-1.5 px-2 rounded text-[11px] font-mono-tabular font-bold border cursor-pointer ${
                          settings.speedrunTimer === m
                            ? 'bg-[#8affc8] border-[#8affc8] text-[#07131e]'
                            : 'bg-[#101733] border-[#2b3668] text-[#9db0dc] hover:text-white'
                        }`}
                      >
                        {t(`options.speedrun.${m}`)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[#090d1f] border border-[#25305c] space-y-2">
                  <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#9db0dc]">
                    {t('options.padScheme')}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['auto', 'precision', 'classic'] as const).map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => onUpdateSettings({ gamepadScheme: sc })}
                        className={`py-1.5 px-2 rounded text-[11px] font-mono-tabular font-bold border cursor-pointer ${
                          settings.gamepadScheme === sc
                            ? 'bg-[#38f9d7] border-[#38f9d7] text-[#07131e]'
                            : 'bg-[#101733] border-[#2b3668] text-[#9db0dc] hover:text-white'
                        }`}
                      >
                        {t(`options.padScheme.${sc}`)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <ToggleCard
                  label={t('settings.minimap')}
                  on={settings.minimap}
                  onToggle={() => onUpdateSettings({ minimap: !settings.minimap })}
                />
                <ToggleCard
                  label={t('options.showGhost')}
                  on={settings.showGhost}
                  onToggle={() => onUpdateSettings({ showGhost: !settings.showGhost })}
                />
                <ToggleCard
                  label={t('options.pauseOnBlur')}
                  on={displaySettings.pauseOnBlur}
                  onToggle={() => onUpdateDisplay({ pauseOnBlur: !displaySettings.pauseOnBlur })}
                />
              </div>

              {/* Assist Mode */}
              <div className="p-4 rounded-xl bg-[#090d1f] border border-[#4b59a5]/70 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-[#ffd166]" />
                    <span className="font-display text-sm font-bold tracking-wider uppercase text-white">
                      {t('settings.assist')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        assist: { ...settings.assist, enabled: !settings.assist.enabled },
                      })
                    }
                    className={`px-3.5 py-1.5 rounded-md text-xs font-mono-tabular font-bold uppercase cursor-pointer border ${
                      settings.assist.enabled
                        ? 'bg-[#ffd166] border-[#ffd166] text-[#1a1304]'
                        : 'bg-[#121938] border-[#323e73] text-[#9db0dc] hover:text-white'
                    }`}
                  >
                    {settings.assist.enabled ? t('settings.on') : t('settings.off')}
                  </button>
                </div>
                <p className="text-xs text-[#9cb0dc] leading-relaxed">{t('settings.assistIntro')}</p>

                <div className={`space-y-3 ${settings.assist.enabled ? '' : 'opacity-50 pointer-events-none'}`}>
                  <label className="block p-3 rounded-lg bg-[#0e1530] border border-[#242e57]">
                    <div className="flex items-center justify-between text-xs font-mono-tabular mb-1.5">
                      <span className="text-[#c8d6f5]">{t('settings.speed')}</span>
                      <span className="text-[#ffd166] font-bold">{settings.assist.gameSpeedPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={100}
                      step={5}
                      value={settings.assist.gameSpeedPct}
                      onChange={(e) =>
                        onUpdateSettings({
                          assist: { ...settings.assist, gameSpeedPct: clampGameSpeedPct(Number(e.target.value)) },
                        })
                      }
                      aria-label={t('settings.speed')}
                      className="w-full accent-[#ffd166] cursor-pointer"
                    />
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <ToggleCard
                      label={t('settings.infiniteDash')}
                      on={settings.assist.infiniteDash}
                      accent="#ffd166"
                      onToggle={() =>
                        onUpdateSettings({
                          assist: { ...settings.assist, infiniteDash: !settings.assist.infiniteDash },
                        })
                      }
                    />
                    <ToggleCard
                      label={t('settings.infiniteFlip')}
                      on={settings.assist.infiniteFlip}
                      accent="#ffd166"
                      onToggle={() =>
                        onUpdateSettings({
                          assist: { ...settings.assist, infiniteFlip: !settings.assist.infiniteFlip },
                        })
                      }
                    />
                    <ToggleCard
                      label={t('settings.invincible')}
                      on={settings.assist.invincible}
                      accent="#ffd166"
                      onToggle={() =>
                        onUpdateSettings({
                          assist: { ...settings.assist, invincible: !settings.assist.invincible },
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'audio' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3.5 rounded-lg bg-[#090d1f] border border-[#25305c]">
                <span className="text-xs font-mono-tabular uppercase tracking-wider text-[#c8d6f5]">
                  {t('options.muted')}
                </span>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`px-3.5 py-1 rounded text-xs font-mono-tabular font-bold border cursor-pointer ${
                    muted
                      ? 'bg-[#ff4b6e] border-[#ff4b6e] text-white'
                      : 'bg-[#121a38] border-[#34427a] text-[#8affc8]'
                  }`}
                >
                  {muted ? t('settings.on') : t('settings.off')}
                </button>
              </div>

              <VolumeRow
                label={t('options.master')}
                pct={Math.round(masterVolume * 100)}
                min={0}
                max={100}
                step={2}
                accent="#8affc8"
                onChange={(v) => onChangeMasterVolume(v / 100)}
              />
              <VolumeRow
                label={t('pause.music')}
                pct={Math.round(musicVolume * 100)}
                min={0}
                max={100}
                step={2}
                accent="#57d2ff"
                onChange={(v) => onChangeMusicVolume(v / 100)}
              />
              <VolumeRow
                label={t('pause.sfx')}
                pct={Math.round(sfxVolume * 100)}
                min={0}
                max={200}
                step={5}
                accent="#38f9d7"
                extra={
                  <button
                    type="button"
                    onClick={onTestSfx}
                    className="px-2.5 py-0.5 rounded bg-[#142a3a] border border-[#38f9d7]/70 text-[#38f9d7] text-[11px] font-bold hover:text-white cursor-pointer"
                  >
                    {t('pause.test')}
                  </button>
                }
                onChange={(v) => onChangeSfxVolume(v / 100)}
              />
              <VolumeRow
                label={t('settings.voice')}
                pct={Math.round(voiceVolume * 100)}
                min={0}
                max={100}
                step={2}
                accent="#c08bff"
                onChange={(v) => onChangeVoiceVolume(v / 100)}
              />
            </div>
          )}

          {tab === 'controls' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-[#090d1f] border border-[#25305c]">
                <div className="flex items-center gap-2">
                  <Keyboard className="w-4 h-4 text-[#8affc8]" />
                  <span className="text-xs font-mono-tabular text-[#c8d6f5]">{t('pause.keyboard')}</span>
                  <div className="flex items-center gap-1 bg-[#101733] p-0.5 rounded border border-[#2c386e] ml-2">
                    {(['azerty', 'qwerty'] as const).map((ly) => (
                      <button
                        key={ly}
                        type="button"
                        onClick={() => onChangeKeyboardLayout(ly)}
                        className={`px-2.5 py-0.5 rounded text-[11px] font-mono-tabular font-bold cursor-pointer ${
                          keyboardLayout === ly ? 'bg-[#8affc8] text-[#07131e]' : 'text-[#8ea1cf] hover:text-white'
                        }`}
                      >
                        {ly.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onResetControls}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#141b38] border border-[#3a4882] text-xs font-mono-tabular text-[#c8d6f5] hover:border-[#8affc8] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t('options.resetAll')}
                </button>
              </div>

              {(capturingKey || capturingPad) && (
                <div className="px-4 py-2.5 rounded-lg bg-[#162840] border border-[#38f9d7] text-xs font-mono-tabular text-[#e6fffb] text-center">
                  {capturingKey ? t('settings.press') : t('options.padPress')}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Keyboard bindings */}
                <div className="p-3 rounded-lg bg-[#090d1f] border border-[#25305c] space-y-1.5">
                  <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#8affc8] mb-2 flex items-center gap-1.5">
                    <Keyboard className="w-3.5 h-3.5" /> {t('settings.controls')}
                  </div>
                  {BINDABLE_ACTIONS.map((act) => {
                    const customCode = settings.keyOverrides[act];
                    const label = customCode
                      ? formatKeyCode(customCode, 'en')
                      : defaultKeyLabel(act, keyboardLayout, 'en');
                    const listening = capturingKey === act;
                    return (
                      <div key={act} className="flex items-center justify-between gap-2 py-1 border-b border-[#182044] last:border-b-0">
                        <span className="text-xs text-[#c8d6f5]">{t(ACTION_LABEL_KEY[act])}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setCapturingPad(null);
                            setCapturingKey(listening ? null : act);
                          }}
                          className={`min-w-[84px] px-2.5 py-1 rounded text-[11px] font-mono-tabular font-bold border cursor-pointer ${
                            listening
                              ? 'bg-[#38f9d7] border-[#38f9d7] text-[#07131e]'
                              : customCode
                              ? 'bg-[#172840] border-[#8affc8]/80 text-[#8affc8]'
                              : 'bg-[#101733] border-[#2e3b72] text-[#dfe8ff] hover:border-[#8affc8]'
                          }`}
                        >
                          {listening ? '...' : label}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Gamepad bindings */}
                <div className="p-3 rounded-lg bg-[#090d1f] border border-[#25305c] space-y-1.5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#38f9d7] flex items-center gap-1.5">
                      <Gamepad2 className="w-3.5 h-3.5" /> {t('options.padBindings')}
                    </span>
                    <span className="text-[10px] font-mono-tabular text-[#7f90bd]">
                      {gamepadName ? gamepadName.split('(')[0].trim() : t('pause.gamepadOff')}
                    </span>
                  </div>
                  {BINDABLE_ACTIONS.map((act) => {
                    const customIdx = settings.padOverrides[act];
                    const defIdx = defaultPadButtonIndex(act, effectiveScheme);
                    const effIdx = typeof customIdx === 'number' ? customIdx : defIdx;
                    const label = effIdx !== null ? padButtonIndexLabel(padFamily, effIdx) : t('settings.none');
                    const listening = capturingPad === act;
                    return (
                      <div key={act} className="flex items-center justify-between gap-2 py-1 border-b border-[#182044] last:border-b-0">
                        <span className="text-xs text-[#c8d6f5]">{t(ACTION_LABEL_KEY[act])}</span>
                        <button
                          type="button"
                          disabled={!gamepadName}
                          onClick={() => {
                            setCapturingKey(null);
                            setCapturingPad(listening ? null : act);
                          }}
                          className={`min-w-[84px] px-2.5 py-1 rounded text-[11px] font-mono-tabular font-bold border ${
                            !gamepadName
                              ? 'bg-[#0b1024] border-[#1f2852] text-[#60709e] cursor-not-allowed'
                              : listening
                              ? 'bg-[#38f9d7] border-[#38f9d7] text-[#07131e] cursor-pointer'
                              : typeof customIdx === 'number'
                              ? 'bg-[#122b38] border-[#38f9d7]/80 text-[#38f9d7] cursor-pointer'
                              : 'bg-[#101733] border-[#2e3b72] text-[#dfe8ff] hover:border-[#38f9d7] cursor-pointer'
                          }`}
                        >
                          {listening ? '...' : label}
                        </button>
                      </div>
                    );
                  })}
                  {!gamepadName && (
                    <p className="text-[11px] text-[#7f90bd] pt-1">{t('options.padConnectHint')}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'display' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <ToggleCard
                  label={t('settings.fullscreen')}
                  on={displaySettings.fullscreen}
                  onToggle={() => onUpdateDisplay({ fullscreen: !displaySettings.fullscreen })}
                />
                <ToggleCard
                  label={t('options.vsync')}
                  on={displaySettings.vsync}
                  onToggle={() => onUpdateDisplay({ vsync: !displaySettings.vsync })}
                />
                <ToggleCard
                  label={t('settings.shake')}
                  on={settings.screenShake}
                  onToggle={() => onUpdateSettings({ screenShake: !settings.screenShake })}
                />
                <ToggleCard
                  label={t('settings.reduceFlashes')}
                  on={settings.reduceFlashes}
                  onToggle={() => onUpdateSettings({ reduceFlashes: !settings.reduceFlashes })}
                />
                <ToggleCard
                  label={t('settings.vibration')}
                  on={settings.vibration}
                  onToggle={() => onUpdateSettings({ vibration: !settings.vibration })}
                />
              </div>

              <div className="p-3.5 rounded-lg bg-[#090d1f] border border-[#25305c] space-y-2">
                <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#9db0dc]">
                  {t('options.resolution')}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {RESOLUTION_PRESETS.map((res) => {
                    const active = displaySettings.resolution === res.id;
                    return (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => onUpdateDisplay({ resolution: res.id })}
                        className={`py-1.5 px-2 rounded text-xs font-mono-tabular font-bold border cursor-pointer ${
                          active
                            ? 'bg-[#8affc8] border-[#8affc8] text-[#07131e]'
                            : 'bg-[#101733] border-[#2b3668] text-[#c8d6f5] hover:border-[#8affc8]'
                        }`}
                      >
                        {res.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-[#090d1f] border border-[#25305c] space-y-2">
                <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#9db0dc]">
                  {t('options.graphics')}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(
                    [
                      ['parallax', t('settings.gfx.parallax')],
                      ['autoTile', t('settings.gfx.autoTile')],
                      ['lightmap', t('settings.gfx.lightmap')],
                      ['emissive', t('settings.gfx.emissive')],
                      ['foreground', t('settings.gfx.foreground')],
                      ['grayscale', t('settings.gfx.grayscale')],
                    ] as Array<[keyof RenderPipelineFlags, string]>
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => onTogglePipeline(k)}
                      className={`px-3 py-2 rounded-md text-xs font-mono-tabular text-left border cursor-pointer ${
                        pipeline[k]
                          ? 'bg-[#172840] border-[#8affc8]/70 text-[#effff8]'
                          : 'bg-[#11162e] border-[#2a3463] text-[#7c8eb8]'
                      }`}
                    >
                      {pipeline[k] ? 'ON' : 'OFF'} · {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ToggleCard: React.FC<{ label: string; on: boolean; onToggle: () => void; accent?: string }> = ({
  label,
  on,
  onToggle,
  accent = '#8affc8',
}) => (
  <button
    type="button"
    onClick={onToggle}
    aria-pressed={on}
    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#090d1f] border text-left cursor-pointer transition-colors hover:bg-[#101733]"
    style={{ borderColor: on ? `${accent}88` : '#25305c' }}
  >
    <span className="text-xs text-[#dce6ff]">{label}</span>
    <span
      className="px-2.5 py-0.5 rounded text-[11px] font-mono-tabular font-bold uppercase shrink-0"
      style={{
        backgroundColor: on ? accent : '#141c3c',
        color: on ? '#07131e' : '#7f90bd',
      }}
    >
      {on ? t('settings.on') : t('settings.off')}
    </span>
  </button>
);

const VolumeRow: React.FC<{
  label: string;
  pct: number;
  min: number;
  max: number;
  step: number;
  accent: string;
  extra?: React.ReactNode;
  onChange: (pct: number) => void;
}> = ({ label, pct, min, max, step, accent, extra, onChange }) => (
  <label className="block p-3.5 rounded-lg bg-[#090d1f] border border-[#25305c]">
    <div className="flex items-center justify-between text-xs font-mono-tabular mb-2">
      <span className="text-[#c8d6f5]">{label}</span>
      <div className="flex items-center gap-2.5">
        {extra}
        <span className="font-bold" style={{ color: accent }}>
          {pct}%
        </span>
      </div>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={pct}
      onChange={(e) => onChange(Number(e.target.value))}
      aria-label={label}
      className="w-full cursor-pointer"
      style={{ accentColor: accent }}
    />
  </label>
);
