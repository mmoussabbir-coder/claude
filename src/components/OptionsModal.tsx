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
import { hitches, hitchText } from '../game/hitches';
import { drawsWithoutCard, findCard, machine, machineText, screenPace } from '../game/machine';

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
  const [copied, setCopied] = useState(false);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ui-veil p-4 pointer-events-auto animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('settings.title')}
        data-pad-capture={capturingKey || capturingPad ? 'true' : undefined}
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-ui bg-ui-panel border border-ui-line animate-gp-modal-in overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-ui-line shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-xl font-bold tracking-normal text-ui-ink">{t('settings.title')}</h2>
            <LanguageSwitch compact />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-ui border border-ui-line text-ui-ink hover:border-ui-accent hover:text-ui-accent cursor-pointer text-xs uppercase tracking-normal"
          >
            <X className="w-4 h-4" /> {t('settings.close')}
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex flex-wrap gap-1.5 px-6 py-2.5 bg-ui-card border-b border-ui-line shrink-0" role="tablist">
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
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-ui text-xs font-display font-bold uppercase tracking-normal cursor-pointer transition-colors ${
                  active
                    ? 'bg-ui-panel border border-ui-accent text-ui-accent'
                    : 'bg-ui-panel border border-ui-line text-ui-dim hover:text-ui-accent hover:border-ui-line'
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
                <div className="p-3.5 rounded-ui bg-ui-card border border-ui-line space-y-2">
                  <div className="text-xs font-mono-tabular uppercase tracking-normal text-ui-dim">
                    {t('options.speedrunTimer')}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['off', 'chapter', 'full'] as SpeedrunTimerMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onUpdateSettings({ speedrunTimer: m })}
                        className={`py-1.5 px-2 rounded-ui text-[11px] font-mono-tabular font-bold border cursor-pointer ${
                          settings.speedrunTimer === m
                            ? 'bg-ui-accent border-ui-accent text-ui-on'
                            : 'bg-ui-panel border-ui-line text-ui-dim hover:text-ui-accent'
                        }`}
                      >
                        {t(`options.speedrun.${m}`)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-ui bg-ui-card border border-ui-line space-y-2">
                  <div className="text-xs font-mono-tabular uppercase tracking-normal text-ui-dim">
                    {t('options.padScheme')}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['auto', 'precision', 'classic'] as const).map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => onUpdateSettings({ gamepadScheme: sc })}
                        className={`py-1.5 px-2 rounded-ui text-[11px] font-mono-tabular font-bold border cursor-pointer ${
                          settings.gamepadScheme === sc
                            ? 'bg-ui-accent border-ui-accent text-ui-on'
                            : 'bg-ui-panel border-ui-line text-ui-dim hover:text-ui-accent'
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
              <div className="p-4 rounded-ui bg-ui-card border border-ui-line space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-ui-ink" />
                    <span className="font-display text-sm font-bold tracking-normal uppercase text-ui-ink">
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
                    className={`px-3.5 py-1.5 rounded-ui text-xs font-mono-tabular font-bold uppercase cursor-pointer border ${
                      settings.assist.enabled
                        ? 'bg-ui-solid border-ui-line text-ui-on'
                        : 'bg-ui-panel border-ui-line text-ui-dim hover:text-ui-accent'
                    }`}
                  >
                    {settings.assist.enabled ? t('settings.on') : t('settings.off')}
                  </button>
                </div>
                <p className="text-xs text-ui-dim leading-relaxed">{t('settings.assistIntro')}</p>

                <div className={`space-y-3 ${settings.assist.enabled ? '' : 'opacity-50 pointer-events-none'}`}>
                  <label className="block p-3 rounded-ui bg-ui-panel border border-ui-line">
                    <div className="flex items-center justify-between text-xs font-mono-tabular mb-1.5">
                      <span className="text-ui-ink">{t('settings.speed')}</span>
                      <span className="text-ui-ink font-bold">{settings.assist.gameSpeedPct}%</span>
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
                      className="w-full accent-ui-accent cursor-pointer"
                    />
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <ToggleCard
                      label={t('settings.infiniteDash')}
                      on={settings.assist.infiniteDash}
                      onToggle={() =>
                        onUpdateSettings({
                          assist: { ...settings.assist, infiniteDash: !settings.assist.infiniteDash },
                        })
                      }
                    />
                    <ToggleCard
                      label={t('settings.infiniteFlip')}
                      on={settings.assist.infiniteFlip}
                      onToggle={() =>
                        onUpdateSettings({
                          assist: { ...settings.assist, infiniteFlip: !settings.assist.infiniteFlip },
                        })
                      }
                    />
                    <ToggleCard
                      label={t('settings.invincible')}
                      on={settings.assist.invincible}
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
              <div className="flex items-center justify-between p-3.5 rounded-ui bg-ui-card border border-ui-line">
                <span className="text-xs font-mono-tabular uppercase tracking-normal text-ui-ink">
                  {t('options.muted')}
                </span>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`px-3.5 py-1 rounded-ui text-xs font-mono-tabular font-bold border cursor-pointer ${
                    muted
                      ? 'bg-ui-red border-ui-red text-ui-ink'
                      : 'bg-ui-panel border-ui-line text-ui-accent'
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
                onChange={(v) => onChangeMasterVolume(v / 100)}
              />
              <VolumeRow
                label={t('pause.music')}
                pct={Math.round(musicVolume * 100)}
                min={0}
                max={100}
                step={2}
                onChange={(v) => onChangeMusicVolume(v / 100)}
              />
              <VolumeRow
                label={t('pause.sfx')}
                pct={Math.round(sfxVolume * 100)}
                min={0}
                max={200}
                step={5}
                extra={
                  <button
                    type="button"
                    onClick={onTestSfx}
                    className="px-2.5 py-0.5 rounded-ui bg-ui-panel border border-ui-accent text-ui-accent text-[11px] font-bold hover:text-ui-accent cursor-pointer"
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
                onChange={(v) => onChangeVoiceVolume(v / 100)}
              />
            </div>
          )}

          {tab === 'controls' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-ui bg-ui-card border border-ui-line">
                <div className="flex items-center gap-2">
                  <Keyboard className="w-4 h-4 text-ui-accent" />
                  <span className="text-xs font-mono-tabular text-ui-ink">{t('pause.keyboard')}</span>
                  <div className="flex items-center gap-1 bg-ui-panel p-0.5 rounded-ui border border-ui-line ml-2">
                    {(['azerty', 'qwerty'] as const).map((ly) => (
                      <button
                        key={ly}
                        type="button"
                        onClick={() => onChangeKeyboardLayout(ly)}
                        className={`px-2.5 py-0.5 rounded-ui text-[11px] font-mono-tabular font-bold cursor-pointer ${
                          keyboardLayout === ly ? 'bg-ui-accent text-ui-on' : 'text-ui-dim hover:text-ui-accent'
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-ui bg-ui-panel border border-ui-line text-xs font-mono-tabular text-ui-ink hover:border-ui-accent hover:text-ui-accent cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t('options.resetAll')}
                </button>
              </div>

              {(capturingKey || capturingPad) && (
                <div className="px-4 py-2.5 rounded-ui bg-ui-panel border border-ui-accent text-xs font-mono-tabular text-ui-ink text-center">
                  {capturingKey ? t('settings.press') : t('options.padPress')}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Keyboard bindings */}
                <div className="p-3 rounded-ui bg-ui-card border border-ui-line space-y-1.5">
                  <div className="text-[11px] font-mono-tabular uppercase tracking-normal text-ui-accent mb-2 flex items-center gap-1.5">
                    <Keyboard className="w-3.5 h-3.5" /> {t('settings.controls')}
                  </div>
                  {BINDABLE_ACTIONS.map((act) => {
                    const customCode = settings.keyOverrides[act];
                    const label = customCode
                      ? formatKeyCode(customCode, 'en')
                      : defaultKeyLabel(act, keyboardLayout, 'en');
                    const listening = capturingKey === act;
                    return (
                      <div key={act} className="flex items-center justify-between gap-2 py-1 border-b border-ui-line last:border-b-0">
                        <span className="text-xs text-ui-ink">{t(ACTION_LABEL_KEY[act])}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setCapturingPad(null);
                            setCapturingKey(listening ? null : act);
                          }}
                          className={`min-w-[84px] px-2.5 py-1 rounded-ui text-[11px] font-mono-tabular font-bold border cursor-pointer ${
                            listening
                              ? 'bg-ui-accent border-ui-accent text-ui-on'
                              : customCode
                              ? 'bg-ui-panel border-ui-accent text-ui-accent'
                              : 'bg-ui-panel border-ui-line text-ui-ink hover:border-ui-accent'
                          }`}
                        >
                          {listening ? '...' : label}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Gamepad bindings */}
                <div className="p-3 rounded-ui bg-ui-card border border-ui-line space-y-1.5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono-tabular uppercase tracking-normal text-ui-accent flex items-center gap-1.5">
                      <Gamepad2 className="w-3.5 h-3.5" /> {t('options.padBindings')}
                    </span>
                    <span className="text-[10px] font-mono-tabular text-ui-dim">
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
                      <div key={act} className="flex items-center justify-between gap-2 py-1 border-b border-ui-line last:border-b-0">
                        <span className="text-xs text-ui-ink">{t(ACTION_LABEL_KEY[act])}</span>
                        <button
                          type="button"
                          disabled={!gamepadName}
                          onClick={() => {
                            setCapturingKey(null);
                            setCapturingPad(listening ? null : act);
                          }}
                          className={`min-w-[84px] px-2.5 py-1 rounded-ui text-[11px] font-mono-tabular font-bold border ${
                            !gamepadName
                              ? 'bg-ui-card border-ui-line text-ui-dim cursor-not-allowed'
                              : listening
                              ? 'bg-ui-accent border-ui-accent text-ui-on cursor-pointer'
                              : typeof customIdx === 'number'
                              ? 'bg-ui-panel border-ui-accent text-ui-accent cursor-pointer'
                              : 'bg-ui-panel border-ui-line text-ui-ink hover:border-ui-accent cursor-pointer'
                          }`}
                        >
                          {listening ? '...' : label}
                        </button>
                      </div>
                    );
                  })}
                  {!gamepadName && (
                    <p className="text-[11px] text-ui-dim pt-1">{t('options.padConnectHint')}</p>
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

              <div className="p-3.5 rounded-ui bg-ui-card border border-ui-line space-y-2">
                <div className="text-xs font-mono-tabular uppercase tracking-normal text-ui-dim">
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
                        className={`py-1.5 px-2 rounded-ui text-xs font-mono-tabular font-bold border cursor-pointer ${
                          active
                            ? 'bg-ui-accent border-ui-accent text-ui-on'
                            : 'bg-ui-panel border-ui-line text-ui-ink hover:border-ui-accent'
                        }`}
                      >
                        {res.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 rounded-ui bg-ui-card border border-ui-line space-y-2">
                <div className="text-xs font-mono-tabular uppercase tracking-normal text-ui-dim">
                  {t('options.fineness')}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['auto', 'fine', 'light'] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      aria-pressed={settings.imageQuality === q}
                      onClick={() => onUpdateSettings({ imageQuality: q })}
                      className={`py-1.5 px-2 rounded-ui text-xs font-mono-tabular font-bold border cursor-pointer ${
                        settings.imageQuality === q
                          ? 'bg-ui-accent border-ui-accent text-ui-on'
                          : 'bg-ui-panel border-ui-line text-ui-ink hover:border-ui-accent'
                      }`}
                    >
                      {t(`options.fineness.${q}`)}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-ui-dim">{t('options.fineness.hint')}</p>
              </div>

              <div className="p-3.5 rounded-ui bg-ui-card border border-ui-line space-y-2">
                <div className="flex items-center justify-between gap-3 text-xs font-mono-tabular uppercase tracking-normal text-ui-dim">
                  {t('options.machine')}
                  <button
                    type="button"
                    aria-pressed={settings.showPace}
                    onClick={() => onUpdateSettings({ showPace: !settings.showPace })}
                    className={`py-1 px-2 rounded-ui font-bold border cursor-pointer ${
                      settings.showPace ? 'bg-ui-accent border-ui-accent text-ui-on' : 'bg-ui-panel border-ui-line text-ui-ink hover:border-ui-accent'
                    }`}
                  >
                    {t('options.machine.show')}
                  </button>
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs text-ui-ink m-0">
                  {(
                    [
                      ['options.machine.card', findCard() ?? t('options.machine.unknown')],
                      ['options.machine.screen', t('options.machine.pace', { n: screenPace.hz })],
                      ['options.machine.game', machine.fps ? `${t('options.machine.pace', { n: machine.fps })} · ${machine.size}` : t('options.machine.later')],
                      ['options.machine.draws', machine.fps ? t(machine.draws === '2D' ? 'options.machine.byHand' : 'options.machine.byCard', { n: machine.ms.toFixed(1) }) : t('options.machine.later')],
                    ] as const
                  ).map(([k, v]) => (
                    <React.Fragment key={k}>
                      <dt className="text-ui-dim">{t(k)}</dt>
                      <dd className="m-0">{v}</dd>
                    </React.Fragment>
                  ))}
                </dl>
                {drawsWithoutCard(findCard()) && <p className="text-xs text-ui-accent m-0">{t('options.machine.none')}</p>}
              </div>

              <div className="p-3.5 rounded-ui bg-ui-card border border-ui-line space-y-2">
                <div className="flex items-center justify-between gap-3 text-xs font-mono-tabular uppercase tracking-normal text-ui-dim">
                  {t('options.hitches')}
                  <button
                    type="button"
                    onClick={() => void navigator.clipboard?.writeText(`${machineText()}\n${hitchText()}`).then(() => setCopied(true)).catch(() => {})}
                    className="py-1 px-2 rounded-ui font-bold border bg-ui-panel border-ui-line text-ui-ink hover:border-ui-accent cursor-pointer"
                  >
                    {t(copied ? 'options.hitches.copied' : 'options.hitches.copy')}
                  </button>
                </div>
                <pre className="text-[11px] text-ui-ink whitespace-pre-wrap select-text m-0">{hitchText() || t('options.hitches.none')}</pre>
              </div>

              <div className="p-3.5 rounded-ui bg-ui-card border border-ui-line space-y-2">
                <div className="text-xs font-mono-tabular uppercase tracking-normal text-ui-dim">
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
                      className={`px-3 py-2 rounded-ui text-xs font-mono-tabular text-left border cursor-pointer ${
                        pipeline[k]
                          ? 'bg-ui-panel border-ui-accent text-ui-ink'
                          : 'bg-ui-panel border-ui-line text-ui-dim'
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

const ToggleCard: React.FC<{ label: string; on: boolean; onToggle: () => void }> = ({
  label,
  on,
  onToggle,
}) => (
  <button
    type="button"
    onClick={onToggle}
    aria-pressed={on}
    className="flex items-center justify-between gap-3 p-3 rounded-ui bg-ui-card border text-left cursor-pointer transition-colors hover:bg-ui-panel"
    style={{ borderColor: on ? 'var(--ui-accent)' : 'var(--ui-off)' }}
  >
    <span className="text-xs text-ui-ink">{label}</span>
    <span
      className="px-2.5 py-0.5 rounded-ui text-[11px] font-mono-tabular font-bold uppercase shrink-0"
      style={{
        backgroundColor: on ? 'var(--ui-accent)' : 'var(--ui-panel)',
        color: on ? 'var(--ui-on)' : 'var(--ui-dim)',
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
  extra?: React.ReactNode;
  onChange: (pct: number) => void;
}> = ({ label, pct, min, max, step, extra, onChange }) => (
  <label className="block p-3.5 rounded-ui bg-ui-card border border-ui-line">
    <div className="flex items-center justify-between text-xs font-mono-tabular mb-2">
      <span className="text-ui-ink">{label}</span>
      <div className="flex items-center gap-2.5">
        {extra}
        <span className="font-bold text-ui-accent">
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
      style={{ accentColor: 'var(--ui-accent)' }}
    />
  </label>
);
