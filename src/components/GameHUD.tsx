import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, RotateCcw, Pause, ArrowLeft, ArrowLeftRight, Play, Wrench, SkipForward, Keyboard, Gamepad2, SlidersHorizontal, Timer, Skull } from 'lucide-react';
import { WorldMinimap } from './WorldMapModal';
import {
  KeyboardLayout,
  deviceKey,
  listInputDeviceChoices,
  padKeyCap,
  type GamepadScheme,
  type InputDeviceChoice,
  type PadFamily,
  type SoloInputMode,
} from '../game/controls';
import { AppMode, HudSnapshot, MetroidvaniaSaveState, PlayerSlotConfig, RenderPipelineFlags, WireType, WorldData } from '../game/types';
import type { SpeedrunTimerMode } from '../game/settings';
import { t, useLang } from '../game/i18n';
import { abilityLabel } from '../game/abilityLabels';

/** Play time as m:ss, or h:mm:ss past an hour. */
function formatPlayTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`;
}

function formatSpeedrunTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const totalTenths = Math.floor(safe * 10);
  const tenths = totalTenths % 10;
  const totalSecs = Math.floor(totalTenths / 10);
  const h = Math.floor(totalSecs / 3600);
  const m = Math.floor((totalSecs % 3600) / 60);
  const s = totalSecs % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}.${tenths}`;
}

interface GameHUDProps {
  mode: AppMode;
  hud: HudSnapshot;
  toast: string | null;
  muted: boolean;
  isPlaytest: boolean;
  hasNextLevel: boolean;
  pipeline: RenderPipelineFlags;
  cutsceneActive?: boolean;
  keyboardLayout: KeyboardLayout;
  gamepadName: string | null;
  /** Set while the player is on a controller: key caps show its buttons. */
  padInfo?: { family: PadFamily; scheme: GamepadScheme } | null;
  onChangeKeyboardLayout: (layout: KeyboardLayout) => void;
  musicVolume: number;
  sfxVolume: number;
  onChangeMusicVolume: (v: number) => void;
  onChangeSfxVolume: (v: number) => void;
  onTestSfx: () => void;
  worldMapContext?: {
    world: WorldData;
    save: MetroidvaniaSaveState;
    minimapCanvasRef?: React.RefObject<HTMLCanvasElement | null>;
    onOpenMap: () => void;
  } | null;
  onToggleMute: () => void;
  onRestart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReturnTitle: () => void;
  onReturnEditor: () => void;
  /** Absent in the demo, which has no editor. */
  onEditSector?: () => void;
  onNextLevel: () => void;
  onTogglePipeline: (key: keyof RenderPipelineFlags) => void;
  onOpenOptions?: () => void;
  showMinimap?: boolean;
  assistActive?: boolean;
  speedrunTimer?: {
    mode: SpeedrunTimerMode;
    chapterTime: number;
    chapterIndex: number | null;
  };
  soloInputMode?: SoloInputMode;
  onChangeSoloInputMode?: (next: SoloInputMode) => void;
  connectedPadIndices?: number[];
  mpSlots?: PlayerSlotConfig[];
  onAssignPlayerDevice?: (slotIdx: number, target: InputDeviceChoice) => void;
  onSwapPlayerDevices?: (idxA: number, idxB: number) => void;
}

/** Code-authored inline SVG vitality socket with full & hollow states */
const VitalitySocket: React.FC<{ filled: boolean; dangerPulse?: boolean; healPop?: boolean }> = ({
  filled,
  dangerPulse = false,
  healPop = false,
}) => (
  <svg
    viewBox="0 0 24 24"
    className={`w-5 h-5 transition-transform duration-150 ${
      healPop ? 'animate-gp-heart-heal' : dangerPulse ? 'animate-gp-heart-danger' : ''
    }`}
    aria-hidden="true"
  >
    <polygon
      points="12,2 21,7 21,17 12,22 3,17 3,7"
      fill={filled ? '#ff3e7f' : '#12172f'}
      stroke={filled ? '#ffd1e2' : '#434f82'}
      strokeWidth="1.8"
    />
    {filled && <polygon points="12,5 17,8 17,12 12,15 7,12 7,8" fill="#ff8db5" opacity="0.55" />}
  </svg>
);

/** One power in the HUD: icon, key cap, and a fill that rises with the charge. */
const AbilityChip: React.FC<{
  label: string;
  keyCap: string;
  ready: boolean;
  active?: boolean;
  ratio: number;
  accent: string;
  icon: React.ReactNode;
}> = ({ label, keyCap, ready, active = false, ratio, accent, icon }) => {
  const fill = Math.max(0, Math.min(1, ratio));
  return (
    <div
      className="relative flex items-center justify-center w-9 h-9 rounded-lg transition-transform duration-150"
      title={label}
      aria-label={label}
      style={{
        backgroundColor: active ? '#16204a' : '#0b1024',
        border: `1.5px solid ${active ? accent : ready ? `${accent}aa` : '#2a3463'}`,
        boxShadow: active
          ? `0 0 14px ${accent}66, inset 0 0 8px ${accent}33`
          : ready
          ? '0 4px 12px rgba(3, 6, 18, 0.72)'
          : 'inset 0 2px 6px rgba(0, 0, 0, 0.55)',
      }}
    >
      <span className="absolute inset-[2px] rounded-md overflow-hidden pointer-events-none" aria-hidden="true">
        <span
          className="block w-full h-full origin-bottom transition-transform duration-75"
          style={{ transform: `scaleY(${fill})`, backgroundColor: active ? `${accent}44` : ready ? `${accent}1f` : `${accent}24` }}
        />
      </span>
      <span className="relative z-10 flex items-center justify-center" style={{ color: active ? '#ffffff' : ready ? accent : '#5a6894' }}>
        {icon}
      </span>
      <span
        className="absolute -bottom-1.5 -right-1 px-1 py-[1px] rounded text-[9px] font-mono-tabular font-bold leading-none border"
        style={{
          backgroundColor: '#090d1f',
          borderColor: ready || active ? '#8affc888' : '#2a3463',
          color: ready || active ? '#effff8' : '#6b78a3',
        }}
      >
        {keyCap}
      </span>
    </div>
  );
};
const MiniCooldownBar: React.FC<{ ratio: number; color: string }> = ({ ratio, color }) => (
  <span className="block w-full h-[2px] bg-[#162044] rounded-full overflow-hidden mt-0.5">
    <span
      className="block w-full h-full origin-left transition-transform duration-75"
      style={{
        transform: `scaleX(${Math.max(0, Math.min(1, ratio))})`,
        backgroundColor: color,
      }}
    />
  </span>
);

export const GameHUD: React.FC<GameHUDProps> = ({
  mode,
  hud,
  toast,
  muted,
  isPlaytest,
  hasNextLevel,
  pipeline,
  cutsceneActive = false,
  keyboardLayout,
  gamepadName,
  padInfo = null,
  onChangeKeyboardLayout,
  musicVolume,
  sfxVolume,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onTestSfx,
  worldMapContext,
  onToggleMute,
  onRestart,
  onPause,
  onResume,
  onReturnTitle,
  onReturnEditor,
  onEditSector,
  onNextLevel,
  onTogglePipeline,
  onOpenOptions,
  showMinimap = true,
  assistActive = false,
  speedrunTimer,
  soloInputMode = { kind: 'auto' },
  onChangeSoloInputMode,
  connectedPadIndices = [],
  mpSlots = [],
  onAssignPlayerDevice,
  onSwapPlayerDevices,
}) => {
  const lang = useLang();
  const isVictory = mode === 'gameover' && hud.outcome === 'victory';
  const isDefeat = mode === 'gameover' && hud.outcome === 'defeat';

  const [displayScore, setDisplayScore] = useState(hud.score);
  const displayScoreRef = useRef(hud.score);
  const [scorePop, setScorePop] = useState(false);
  const [shardPop, setShardPop] = useState(false);
  const [keyPop, setKeyPop] = useState(false);
  const [healedIdx, setHealedIdx] = useState<number | null>(null);
  const [bossTrailHp, setBossTrailHp] = useState<number>(hud.boss?.hp ?? 0);
  const [pauseTab, setPauseTab] = useState<'controls' | 'display'>('controls');

  const prevScoreRef = useRef(hud.score);
  const prevShardsRef = useRef(hud.shardsCollected);
  const prevKeysRef = useRef(hud.keys);
  const prevHpRef = useRef(hud.hp);
  const prevBossHpRef = useRef(hud.boss?.hp ?? 0);

  useEffect(() => {
    if (hud.score === 0 || hud.score < displayScoreRef.current) {
      displayScoreRef.current = hud.score;
      setDisplayScore(hud.score);
      return;
    }
    if (hud.score === displayScoreRef.current) return;
    let raf = 0;
    const startVal = displayScoreRef.current;
    const targetVal = hud.score;
    const startTs = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - startTs) / 240);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = Math.round(startVal + (targetVal - startVal) * eased);
      displayScoreRef.current = next;
      setDisplayScore(next);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [hud.score]);

  useEffect(() => {
    if (hud.score > prevScoreRef.current) {
      setScorePop(true);
      const t = window.setTimeout(() => setScorePop(false), 280);
      prevScoreRef.current = hud.score;
      return () => window.clearTimeout(t);
    }
    prevScoreRef.current = hud.score;
  }, [hud.score]);

  useEffect(() => {
    if (hud.shardsCollected > prevShardsRef.current) {
      setShardPop(true);
      const t = window.setTimeout(() => setShardPop(false), 280);
      prevShardsRef.current = hud.shardsCollected;
      return () => window.clearTimeout(t);
    }
    prevShardsRef.current = hud.shardsCollected;
  }, [hud.shardsCollected]);

  useEffect(() => {
    if (hud.keys > prevKeysRef.current) {
      setKeyPop(true);
      const t = window.setTimeout(() => setKeyPop(false), 280);
      prevKeysRef.current = hud.keys;
      return () => window.clearTimeout(t);
    }
    prevKeysRef.current = hud.keys;
  }, [hud.keys]);

  useEffect(() => {
    if (hud.hp > prevHpRef.current) {
      setHealedIdx(hud.hp - 1);
      const t = window.setTimeout(() => setHealedIdx(null), 400);
      prevHpRef.current = hud.hp;
      return () => window.clearTimeout(t);
    }
    prevHpRef.current = hud.hp;
  }, [hud.hp]);

  useEffect(() => {
    const curBossHp = hud.boss?.hp ?? 0;
    if (!hud.boss || curBossHp > prevBossHpRef.current) {
      setBossTrailHp(curBossHp);
    } else if (curBossHp < prevBossHpRef.current) {
      const t = window.setTimeout(() => setBossTrailHp(curBossHp), 280);
      prevBossHpRef.current = curBossHp;
      return () => window.clearTimeout(t);
    }
    prevBossHpRef.current = curBossHp;
  }, [hud.boss]);

  const unlockMeta = hud.unlockBannerKey ? abilityLabel(hud.unlockBannerKey) : null;
  // Chip fill: 1 when ready, otherwise how far the cooldown (or the active duration) has run.
  const dashRatio = hud.dashReady ? 1 : hud.dashCooldown > 0 ? Math.max(0, 1 - hud.dashCooldown / 0.45) : 0;
  const freezeRatio = hud.freezeActive > 0 ? hud.freezeActive / 6 : hud.freezeReady ? 1 : Math.max(0, 1 - hud.freezeCooldown / 7.5);
  const slowRatio = hud.slowActive > 0 ? hud.slowActive / 4.5 : hud.slowReady ? 1 : Math.max(0, 1 - hud.slowCooldown / 8);
  const slowKey = keyboardLayout === 'azerty' ? 'A' : 'Q';
  const hackBarRatio = hud.hackingActive
    ? hud.hackingBattery / Math.max(0.01, hud.hackingMaxBattery)
    : hud.hackingCooldown > 0
    ? Math.max(0, 1 - hud.hackingCooldown / 4.0)
    : 1;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none">
      {/* TOP-LEFT PERIMETER CLUSTER: Vitality, Score, Shards & Abilities */}
      {!cutsceneActive && (
      <div className="fixed top-4 left-4 flex flex-col items-start gap-2 pointer-events-none">
        {hud.playerCount === 1 ? (
          <>
            <div className="flex items-center gap-5 px-4 py-2.5 rounded-lg bg-[#0b1024]/92 border border-[#3a4780] shadow-[0_8px_24px_rgba(3,5,14,0.72)]">
              {hud.precision ? (
                <>
                  {/* Precision worlds: no hull and no score, only deaths and time */}
                  <div className="flex flex-col" aria-label={t('hud.deathsAria', { n: hud.deaths })}>
                    <span className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#8d9ec9]">{t('hud.deaths')}</span>
                    <span className="inline-block text-xl font-bold font-mono-tabular text-white leading-none hud-text-stroke">{hud.deaths}</span>
                  </div>
                  <div className="w-px h-8 bg-[#2a3463]" />
                  <div className="flex flex-col" aria-label={t('hud.timeAria')}>
                    <span className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#8d9ec9]">{t('hud.time')}</span>
                    <span className="inline-block text-xl font-bold font-mono-tabular text-white leading-none hud-text-stroke">{formatPlayTime(hud.elapsedTime)}</span>
                  </div>
                </>
              ) : (
                <>
                  {/* Vitality sockets */}
                  <div className="flex flex-col gap-0.5" aria-label={t('hud.hullAria', { hp: hud.hp, max: hud.maxHp })}>
                    <span className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#8d9ec9]">{t('hud.hull')}</span>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: hud.maxHp }).map((_, i) => (
                        <VitalitySocket
                          key={i}
                          filled={i < hud.hp}
                          dangerPulse={hud.hp === 1 && i === 0}
                          healPop={healedIdx === i}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="w-px h-8 bg-[#2a3463]" />

                  {/* Score hero numeral */}
                  <div className="flex flex-col">
                    <span className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#8d9ec9]">{t('hud.score')}</span>
                    <span
                      className={`inline-block text-xl font-bold font-mono-tabular text-white leading-none hud-text-stroke ${
                        scorePop ? 'animate-gp-pop-bump text-[#8affc8]' : ''
                      }`}
                    >
                      {String(displayScore).padStart(6, '0')}
                    </span>
                  </div>
                </>
              )}

              <div className="w-px h-8 bg-[#2a3463]" />

              {/* Shards & Keys */}
              <div className="flex items-center gap-4">
                <div className="flex flex-col">
                  <span className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#8d9ec9]">{t('hud.shards')}</span>
                  <span
                    className={`inline-block text-base font-bold font-mono-tabular text-[#8affc8] leading-none ${
                      shardPop ? 'animate-gp-pop-bump' : ''
                    }`}
                  >
                    {hud.shardsCollected}/{hud.shardsTotal}
                  </span>
                </div>
                {hud.keys > 0 && (
                  <div className="flex flex-col">
                    <span className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#ffd166]">{t('hud.keys')}</span>
                    <span
                      className={`inline-block text-base font-bold font-mono-tabular text-[#ffd166] leading-none ${
                        keyPop ? 'animate-gp-pop-bump' : ''
                      }`}
                    >
                      {hud.keys}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Active powers: one chip per ability, filled from the bottom by its charge */}
            <div className="flex items-center gap-2.5 pl-1" role="group" aria-label={t('hud.powersAria')}>
              <AbilityChip
                label={hud.inZeroG ? t('hud.zeroG') : t('hud.gravity', { dir: hud.gravDir === 1 ? t('hud.gravityDown') : t('hud.gravityUp') })}
                keyCap={padInfo ? padKeyCap(padInfo.family, padInfo.scheme, 'flip') : 'F'}
                ready={hud.abilities.gravityFlip || hud.inZeroG}
                active={hud.inZeroG || hud.gravDir === -1}
                ratio={1}
                accent={hud.inZeroG ? '#8affc8' : '#57d2ff'}
                icon={
                  <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                    {hud.inZeroG ? (
                      <>
                        <circle cx="10" cy="10" r="3.2" fill="currentColor" />
                        <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
                      </>
                    ) : hud.gravDir === 1 ? (
                      <path d="M10 3v12m0 0l-4-4m4 4l4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    ) : (
                      <path d="M10 17V5m0 0l-4 4m4-4l4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    )}
                  </svg>
                }
              />
              {hud.abilities.dash && (
                <AbilityChip
                  label={t('hud.dash', { state: hud.dashReady ? t('common.ready') : `${hud.dashCooldown.toFixed(1)}s` })}
                  keyCap={padInfo ? padKeyCap(padInfo.family, padInfo.scheme, 'dash') : 'SH'}
                  ready={hud.dashReady}
                  ratio={dashRatio}
                  accent="#38f9d7"
                  icon={
                    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                      <path d="M3 10h10m0 0l-3.5-3.5M13 10l-3.5 3.5M16 6v8" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  }
                />
              )}
              {hud.abilities.freeze && (
                <AbilityChip
                  label={`Cryo [E] ${hud.freezeActive > 0 ? `${hud.freezeActive.toFixed(1)}s` : hud.freezeReady ? t('common.ready') : `${hud.freezeCooldown.toFixed(1)}s`}`}
                  keyCap={padInfo ? padKeyCap(padInfo.family, padInfo.scheme, 'freeze') : 'E'}
                  ready={hud.freezeReady}
                  active={hud.freezeActive > 0}
                  ratio={freezeRatio}
                  accent="#8deaff"
                  icon={
                    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                      <path d="M10 2v16M3 6l14 8M17 6L3 14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    </svg>
                  }
                />
              )}
              {hud.abilities.slowTime && (
                <AbilityChip
                  label={`Slow [${slowKey}] ${hud.slowActive > 0 ? `${hud.slowActive.toFixed(1)}s` : hud.slowReady ? t('common.ready') : `${hud.slowCooldown.toFixed(1)}s`}`}
                  keyCap={padInfo ? padKeyCap(padInfo.family, padInfo.scheme, 'slowTime') : slowKey}
                  ready={hud.slowReady}
                  active={hud.slowActive > 0}
                  ratio={slowRatio}
                  accent="#d8b4fe"
                  icon={
                    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                      <path d="M5 3h10M5 17h10M6 3c0 4 4 5 4 7s-4 3-4 7M14 3c0 4-4 5-4 7s4 3 4 7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                  }
                />
              )}
              {hud.abilities.magnet && (
                <AbilityChip
                  label={`Magnet [X/V] ${hud.magnetMode === 'attract' ? '+' : hud.magnetMode === 'repel' ? '−' : t('common.ready')}`}
                  keyCap="X"
                  ready
                  active={hud.magnetMode !== 'off'}
                  ratio={1}
                  accent={hud.magnetMode === 'repel' ? '#f472b6' : '#8deaff'}
                  icon={
                    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                      <path d="M5 5v5a5 5 0 0 0 10 0V5M4 5h3M13 5h3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  }
                />
              )}
              {hud.abilities.doubleJump && (
                <AbilityChip
                  label={`2x ${hud.airJumpReady ? t('common.ready') : '—'}`}
                  keyCap="2x"
                  ready={hud.airJumpReady}
                  ratio={hud.airJumpReady ? 1 : 0.15}
                  accent="#a8f5d6"
                  icon={
                    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                      <path d="M5 14l5-5 5 5M5 9l5-5 5 5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  }
                />
              )}
              {hud.abilities.hacking && (
                <AbilityChip
                  label={`${t('hud.hack.link')} [H] ${hud.hackingActive ? `${hud.hackingBattery.toFixed(1)}s` : hud.hackingCooldown > 0 ? `${hud.hackingCooldown.toFixed(1)}s` : t('common.ready')}`}
                  keyCap={padInfo ? padKeyCap(padInfo.family, padInfo.scheme, 'hack') : 'H'}
                  ready={hud.hackingCooldown <= 0}
                  active={hud.hackingActive || hud.hackingReady}
                  ratio={hackBarRatio}
                  accent="#38f9d7"
                  icon={
                    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                      <path d="M2.5 10s3-5 7.5-5 7.5 5 7.5 5-3 5-7.5 5-7.5-5-7.5-5z" fill="none" stroke="currentColor" strokeWidth="1.6" />
                      <circle cx="10" cy="10" r="2.2" fill="currentColor" />
                    </svg>
                  }
                />
              )}
            </div>
          </>
        ) : (
          <>
            {/* Balanced Multiplayer Top Bar: shared room metrics only (never P1-biased) */}
            <div
              className="flex flex-wrap items-center gap-3.5 px-3.5 py-2 rounded-lg bg-[#0b1024]/92 border border-[#3a4780] shadow-[0_8px_24px_rgba(3,5,14,0.72)]"
              data-testid="mp-shared-bar"
            >
              {hud.mpMode === 'race' && (
                <span className="px-2 py-0.5 rounded bg-[#2a1a42] border border-[#facc15]/80 text-[10px] font-mono-tabular font-bold uppercase tracking-wider text-[#facc15]">
                  {t('mp.hudRoom', { n: hud.raceRoomNumber })}
                </span>
              )}
              {hud.precision ? (
                <div className="flex items-center gap-1.5" aria-label={t('hud.deathsAria', { n: hud.deaths })}>
                  <Skull className="w-3.5 h-3.5 text-[#ff8db5]/90" aria-hidden="true" />
                  <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#8d9ec9]">{t('hud.deaths')}</span>
                  <span className="text-sm font-bold font-mono-tabular text-white leading-none">{hud.deaths}</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#8d9ec9]">{t('hud.score')}</span>
                  <span
                    className={`text-sm font-bold font-mono-tabular text-white leading-none ${
                      scorePop ? 'animate-gp-pop-bump text-[#8affc8]' : ''
                    }`}
                  >
                    {String(displayScore).padStart(6, '0')}
                  </span>
                </div>
              )}
              <div className="w-px h-4 bg-[#2a3463]" />
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#8d9ec9]">{t('hud.shards')}</span>
                <span
                  className={`text-sm font-bold font-mono-tabular text-[#8affc8] leading-none ${
                    shardPop ? 'animate-gp-pop-bump' : ''
                  }`}
                >
                  {hud.shardsCollected}/{hud.shardsTotal}
                </span>
              </div>
              {hud.keys > 0 && (
                <>
                  <div className="w-px h-4 bg-[#2a3463]" />
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#ffd166]">{t('hud.keys')}</span>
                    <span className={`text-sm font-bold font-mono-tabular text-[#ffd166] leading-none ${keyPop ? 'animate-gp-pop-bump' : ''}`}>
                      {hud.keys}
                    </span>
                  </div>
                </>
              )}
              <div className="w-px h-4 bg-[#2a3463]" />
              <div className="flex items-center gap-1.5" aria-label={t('hud.timeAria')}>
                <Timer className="w-3.5 h-3.5 text-[#8ab4e8]" aria-hidden="true" />
                <span className="text-sm font-bold font-mono-tabular text-white leading-none">{formatPlayTime(hud.elapsedTime)}</span>
              </div>
            </div>

            {/* Equal-weight P1..P8 Player Cards Grid: identical size and info for every player */}
            <div
              data-testid="mp-hud-strip"
              className={`grid gap-1.5 max-w-[calc(100vw-240px)] ${
                hud.playerCount === 2
                  ? 'grid-cols-2'
                  : hud.playerCount === 3 || hud.playerCount === 5 || hud.playerCount === 6
                    ? 'grid-cols-3'
                    : 'grid-cols-4'
              }`}
            >
              {hud.playersHud.map((pl) => {
                const lowHp = !hud.precision && pl.hp <= 1 && !pl.inBubble;
                const safeMaxHp = Math.max(1, pl.maxHp || 1);
                return (
                  <div
                    key={pl.index}
                    data-testid={`mp-player-card-${pl.index}`}
                    className={`relative overflow-hidden flex flex-col gap-1 px-2.5 py-1.5 rounded-md bg-[#0b1024]/92 border min-w-[124px] shadow-[0_4px_14px_rgba(3,5,14,0.62)] ${
                      lowHp ? 'animate-pulse' : ''
                    }`}
                    style={{ borderColor: lowHp ? '#ff3e7f' : `${pl.colorHex}cc` }}
                  >
                    <div
                      className="absolute inset-x-0 top-0 h-[2px]"
                      style={{ backgroundColor: pl.colorHex }}
                      aria-hidden="true"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="px-1.5 py-[1px] rounded text-[10px] font-mono-tabular font-bold leading-tight text-[#07131e]"
                          style={{ backgroundColor: pl.colorHex }}
                        >
                          P{pl.index + 1}
                        </span>
                        {pl.inBubble ? (
                          <span className="text-[9px] font-mono-tabular font-bold uppercase text-[#a5f3fc]">
                            {t('mp.hudBubble')}
                          </span>
                        ) : pl.isHacked ? (
                          <span className="text-[9px] font-mono-tabular font-bold uppercase text-[#38f9d7]">
                            HACK
                          </span>
                        ) : hud.mpMode === 'race' ? (
                          <span className="text-[9px] font-mono-tabular font-bold text-[#facc15]">
                            {t('mp.hudWins', { n: pl.raceRoomWins })}
                          </span>
                        ) : null}
                      </div>
                      <span
                        className="inline-flex items-center gap-0.5 text-[10px] font-mono-tabular font-bold text-[#9fb2de]"
                        data-testid={`mp-player-deaths-${pl.index}`}
                        aria-label={`P${pl.index + 1} ${t('hud.deathsAria', { n: pl.deaths ?? 0 })}`}
                        title={t('hud.deathsAria', { n: pl.deaths ?? 0 })}
                      >
                        <Skull className="w-2.5 h-2.5 text-[#ff8db5]/85" aria-hidden="true" />
                        {pl.deaths ?? 0}
                      </span>
                    </div>

                    {/* Equal vitality / charge bar + dash readiness */}
                    <div className="flex items-center gap-2">
                      {hud.precision ? (
                        <span className="text-[10px] font-mono-tabular font-bold text-[#c7d6f7] flex-1">
                          {hud.abilities.gravityFlip ? `G${pl.gravCharge}` : '—'}
                        </span>
                      ) : (
                        <div
                          className="flex-1 flex items-center gap-[2px]"
                          aria-label={`P${pl.index + 1} ${t('hud.hullAria', { hp: pl.hp, max: pl.maxHp })}`}
                        >
                          {Array.from({ length: safeMaxHp }).map((_, seg) => (
                            <span
                              key={seg}
                              className="h-2 flex-1 rounded-[2px] transition-colors"
                              style={{
                                backgroundColor:
                                  seg < pl.hp
                                    ? lowHp
                                      ? '#ff3e7f'
                                      : pl.colorHex
                                    : 'rgba(148, 163, 184, 0.2)',
                              }}
                            />
                          ))}
                        </div>
                      )}
                      {hud.abilities.dash && (
                        <span
                          className={`w-2.5 h-2.5 rounded-full border shrink-0 transition-opacity ${
                            pl.dashReady ? 'opacity-100' : 'opacity-25'
                          }`}
                          style={{
                            backgroundColor: pl.dashReady ? '#38f9d7' : 'transparent',
                            borderColor: '#38f9d7',
                          }}
                          title="Dash"
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {(assistActive ||
          (speedrunTimer && speedrunTimer.mode !== 'off') ||
          (hud.playerCount === 1 && hud.ghostTimeDiff !== null)) && (
          <div className="flex flex-wrap items-center gap-2 pl-1">
            {assistActive && (
              <span className="px-2 py-0.5 rounded bg-[#2d2108]/95 border border-[#ffd166]/80 text-[10px] font-mono-tabular font-bold tracking-widest uppercase text-[#ffd166]">
                {t('hud.assist')}
              </span>
            )}
            {speedrunTimer && speedrunTimer.mode !== 'off' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#090f24]/92 border border-[#57d2ff]/60 text-xs font-mono-tabular font-bold text-[#e6f6ff]">
                <Timer className="w-3 h-3 text-[#57d2ff]" />
                <span className="text-[10px] text-[#8ab4e8] uppercase">
                  {speedrunTimer.mode === 'chapter' && speedrunTimer.chapterIndex
                    ? t('hud.speedrunChap', { n: speedrunTimer.chapterIndex })
                    : t('hud.speedrunFull')}
                </span>
                <span>
                  {formatSpeedrunTime(
                    speedrunTimer.mode === 'chapter' ? speedrunTimer.chapterTime : hud.elapsedTime
                  )}
                </span>
              </span>
            )}
            {hud.playerCount === 1 && hud.ghostTimeDiff !== null && (
              <span
                className={`px-2 py-0.5 rounded bg-[#090f24]/92 border text-[11px] font-mono-tabular font-bold ${
                  hud.ghostTimeDiff <= 0
                    ? 'border-[#8affc8]/70 text-[#8affc8]'
                    : 'border-[#ff8a5c]/70 text-[#ff8a5c]'
                }`}
              >
                {t(hud.ghostTimeDiff <= 0 ? 'ghost.ahead' : 'ghost.behind', {
                  sec: Math.abs(hud.ghostTimeDiff).toFixed(1),
                })}
              </span>
            )}
          </div>
        )}
      </div>
      )}
      {/* TOP-RIGHT COMPACT UTILITY ICON BUTTONS */}
      {!cutsceneActive && (
      <div className="fixed top-4 right-4 flex items-center gap-2 pointer-events-auto">
        {isPlaytest && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onReturnEditor();
            }}
            className="inline-flex items-center gap-2 px-3.5 h-10 rounded-lg bg-[#192347] border border-[#8affc8] text-[#8affc8] text-xs font-display font-bold tracking-wider uppercase hover:bg-[#223060] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('hud.backToEditor')}
          </button>
        )}

        <button
          type="button"
          tabIndex={-1}
          aria-label={muted ? t('hud.unmute') : t('hud.mute')}
          title={t('hud.muteTitle')}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          className="w-10 h-10 flex items-center justify-center rounded-lg bg-[#0b1024]/92 border border-[#3a4780] text-[#d6e4ff] hover:border-[#8affc8] hover:text-[#8affc8] transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label={t('hud.safeReset')}
          title={t('hud.safeResetTitle')}
          onClick={(e) => {
            e.currentTarget.blur();
            onRestart();
          }}
          className="w-10 h-10 flex items-center justify-center rounded-lg bg-[#0b1024]/92 border border-[#3a4780] text-[#d6e4ff] hover:border-[#8affc8] hover:text-[#8affc8] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label={t('hud.pauseAria')}
          title={t('hud.pauseTitle')}
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          className="w-10 h-10 flex items-center justify-center rounded-lg bg-[#0b1024]/92 border border-[#3a4780] text-[#d6e4ff] hover:border-[#8affc8] hover:text-[#8affc8] transition-colors cursor-pointer"
        >
          <Pause className="w-4 h-4" />
        </button>
      </div>
      )}

      {/* METROIDVANIA LIVE MINIMAP (top-right below utility buttons) */}
      {mode === 'playing' && !cutsceneActive && showMinimap && worldMapContext && (
        <div className="fixed top-16 right-4 pointer-events-none">
          <WorldMinimap
            world={worldMapContext.world}
            save={worldMapContext.save}
            canvasRef={worldMapContext.minimapCanvasRef}
            onOpenFullMap={worldMapContext.onOpenMap}
          />
        </div>
      )}

      {/* BOSS INTEGRITY BAR (top-center when Sentinel Prime Ω-01 is active) */}
      {mode === 'playing' && hud.boss && (
        <div
          data-testid="boss-hud-bar"
          className={`fixed top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#0b1024]/94 border shadow-[0_10px_28px_rgba(3,5,16,0.82)] min-w-[300px] ${
            hud.boss.overdrive ? 'animate-gp-boss-overdrive' : ''
          }`}
          style={{
            borderColor: hud.boss.vulnerable
              ? '#38f9d7'
              : hud.boss.overdrive
              ? '#ff2a78'
              : '#c084fc',
          }}
        >
          <div className="w-full flex items-center justify-between gap-4 font-mono-tabular">
            <span className="text-[11px] font-bold tracking-widest uppercase text-white">
              {hud.boss.name}
            </span>
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded"
              style={{
                color: hud.boss.vulnerable
                  ? '#051a17'
                  : hud.boss.overdrive
                  ? '#fff0f6'
                  : '#f5d0fe',
                backgroundColor: hud.boss.vulnerable
                  ? '#38f9d7'
                  : hud.boss.overdrive
                  ? 'rgba(255, 42, 120, 0.35)'
                  : 'rgba(192, 132, 252, 0.22)',
              }}
            >
              {hud.boss.vulnerable
                ? 'CORE VULNERABLE'
                : hud.boss.overdrive
                ? 'PHASE 2 OVERDRIVE'
                : 'ARMORED'}
            </span>
          </div>
          <div className="w-full grid grid-cols-6 gap-1.5">
            {Array.from({ length: hud.boss.maxHp }).map((_, i) => {
              const filled = i < hud.boss!.hp;
              const trailing = !filled && i < bossTrailHp;
              const segCol = hud.boss!.overdrive ? '#ff2a78' : '#e879f9';
              return (
                <div
                  key={i}
                  className="h-2.5 rounded-xs border transition-colors duration-200"
                  style={{
                    backgroundColor: filled ? segCol : trailing ? '#fff3d6' : '#131a33',
                    borderColor: filled ? '#ffffffaa' : trailing ? '#ffd166' : '#2f3b6e',
                    boxShadow: filled ? `0 0 8px ${segCol}88` : trailing ? '0 0 8px rgba(255, 224, 130, 0.7)' : 'none',
                  }}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* ABILITY UNLOCK BANNER (upper-center cinematic unlock card) */}
      {mode === 'playing' && !cutsceneActive && unlockMeta && (
        <div
          data-testid="ability-unlock-banner"
          className={`fixed ${
            hud.boss ? 'top-[92px]' : 'top-[76px]'
          } left-1/2 px-6 py-3 rounded-xl bg-[#091026]/96 border-2 shadow-[0_14px_40px_rgba(3,6,18,0.88)] max-w-md text-center animate-gp-unlock-slide`}
          style={{
            borderColor: unlockMeta.color,
            boxShadow: `0 12px 36px rgba(3, 6, 18, 0.88), 0 0 22px ${unlockMeta.color}33`,
          }}
        >
          <div
            className="text-[10px] font-mono-tabular uppercase tracking-[0.26em] font-bold mb-0.5"
            style={{ color: unlockMeta.color }}
          >
            {t('hud.moduleUnlocked')}
          </div>
          <div className="font-display text-lg font-bold text-white tracking-wide">
            {unlockMeta.title}
          </div>
          <div className="text-xs text-[#c7d6f7] mt-0.5">
            {unlockMeta.subtitle}
          </div>
        </div>
      )}

      {/* TRANSIENT EVENT TOAST (cleared during cutscenes & positioned below top HUD strip / unlock banner to avoid overlap) */}
      {toast && mode === 'playing' && !cutsceneActive && (
        <div
          key={toast}
          className={`fixed ${
            unlockMeta
              ? hud.boss
                ? 'top-[176px]'
                : 'top-[160px]'
              : hud.boss
              ? 'top-[92px]'
              : 'top-[76px]'
          } left-1/2 px-4 py-2 rounded-lg bg-[#0b1024]/95 border border-[#8affc8]/60 text-xs font-mono-tabular text-[#effff8] shadow-[0_6px_20px_rgba(4,7,18,0.75)] max-w-md text-center animate-gp-toast-in`}
        >
          {toast}
        </div>
      )}

      {/* COMPACT CONDUIT / CAPACITOR CARRY CHIP (bottom-center while carrying an Electric Tube or Portable Capacitor) */}
      {mode === 'playing' && hud.carryingTube !== null && !hud.hackingActive && (
        <div
          data-testid="tube-carry-chip"
          className="fixed bottom-4 left-1/2 px-4 py-1.5 rounded-lg bg-[#0b132b]/94 border border-[#38f9d7]/80 text-[11px] font-mono-tabular text-[#e6fffb] shadow-[0_6px_20px_rgba(3,7,18,0.78)] animate-gp-toast-in"
        >
          {hud.carryingTube === WireType.CAPACITOR ? (
            <>
              <span className="text-[#8affc8] font-bold">
                {t('hud.carry.capacitor', { pct: Math.round((hud.carryingTubeCharge ?? 0) * 100) })}
              </span>
              <span className="text-[#56699e] mx-2">·</span>
              <span>{t('hud.carry.place')}</span>
              <span className="text-[#56699e] mx-2">·</span>
              <span className="text-[#94b8e8]">{t('hud.carry.drag')}</span>
            </>
          ) : (
            <>
              <span className="text-[#38f9d7] font-bold">{t('hud.carry.conduit')}</span>
              <span className="text-[#56699e] mx-2">·</span>
              <span>{t('hud.carry.place')}</span>
              <span className="text-[#56699e] mx-2">·</span>
              <span>{t('hud.carry.rotate')}</span>
              <span className="text-[#56699e] mx-2">·</span>
              <span className="text-[#94b8e8]">{t('hud.carry.drag')}</span>
            </>
          )}
        </div>
      )}

      {/* NEURAL LINK ACTIVE BANNER (bottom-center while controlling a hacked enemy) */}
      {mode === 'playing' && hud.hackingActive && (
        <div
          data-testid="neural-hack-banner"
          className={`fixed bottom-4 left-1/2 flex flex-col gap-1.5 min-w-[340px] max-w-[92vw] px-4 py-2.5 rounded-lg bg-[#091229]/95 border shadow-[0_10px_28px_rgba(2,5,14,0.84)] animate-gp-toast-in ${
            hud.hackingBodyInDanger ? 'border-[#ff3e7f]' : 'border-[#38f9d7]/80'
          }`}
        >
          <div className="flex items-center justify-between gap-4 text-xs font-mono-tabular">
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="font-bold text-[#38f9d7]">{t('hud.hack.link')}</span>
              <span className="text-[#4a588f]" aria-hidden="true">·</span>
              <span className="font-bold text-white">{hud.hackingUnitName}</span>
            </div>
            <div className="flex items-center gap-2.5 whitespace-nowrap">
              {hud.hackingBodyInDanger && (
                <span className="font-bold text-[#ff3e7f]">{t('hud.hack.danger')}</span>
              )}
              <span
                className={`font-bold tabular-nums ${
                  hud.hackingBattery / Math.max(0.01, hud.hackingMaxBattery) < 0.2
                    ? 'text-[#ff3e7f]'
                    : hud.hackingBattery / Math.max(0.01, hud.hackingMaxBattery) < 0.35
                    ? 'text-[#ffb703]'
                    : 'text-[#8affc8]'
                }`}
              >
                {hud.hackingBattery.toFixed(1)}s
              </span>
              <span className="text-[#4a588f]" aria-hidden="true">·</span>
              <span className="text-[#c9d8ff]">{t('hud.hack.eject')}</span>
            </div>
          </div>

          <div className="w-full h-1.5 rounded-xs bg-[#121d3b] overflow-hidden">
            <div
              className="h-full transition-[width] duration-75"
              style={{
                width: `${Math.max(0, Math.min(100, (hud.hackingBattery / Math.max(0.01, hud.hackingMaxBattery)) * 100))}%`,
                backgroundColor:
                  hud.hackingBattery / Math.max(0.01, hud.hackingMaxBattery) < 0.2
                    ? '#ff3e7f'
                    : hud.hackingBattery / Math.max(0.01, hud.hackingMaxBattery) < 0.35
                    ? '#ffb703'
                    : '#38f9d7',
              }}
            />
          </div>

          {hud.hackingUnitHint && (
            <div className="text-[11px] font-mono-tabular text-[#9db4e2] truncate">
              {hud.hackingUnitHint}
            </div>
          )}
        </div>
      )}

      {/* QUIET BOTTOM-LEFT SECTOR LABEL (deduplicated zone prefix) */}
      {mode === 'playing' && !cutsceneActive && (
        <div className="fixed bottom-3 left-4 text-xs font-mono-tabular text-[#9db0de] hud-text-stroke">
          {(hud.levelName.includes('—') ? hud.levelName.split('—').slice(1).join('—').trim() : hud.levelName)} &nbsp;·&nbsp; {hud.zoneName}
        </div>
      )}

      {/* PAUSE MODAL — sleek compact tabbed dialog */}
      {mode === 'paused' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060916]/82 p-4 pointer-events-auto animate-gp-backdrop-in">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('pause.aria')}
            className="w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden rounded-xl bg-[#0c1228] border border-[#3e4f96]/85 shadow-[0_24px_64px_rgba(2,4,12,0.88)] animate-gp-modal-in"
          >
            {/* Header */}
            <div className="px-6 pt-5 pb-3 border-b border-[#1f2952]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10.5px] font-mono-tabular text-[#8affc8] uppercase tracking-[0.16em]">
                    {hud.zoneName}
                  </div>
                  <h2 className="font-display text-2xl font-bold text-white tracking-wide leading-tight">
                    {t('pause.title')}
                  </h2>
                </div>
                <div
                  className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#080c1d] border border-[#243060] shrink-0"
                  role="tablist"
                  aria-label={t('pause.aria')}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={pauseTab === 'controls'}
                    onClick={() => setPauseTab('controls')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                      pauseTab === 'controls'
                        ? 'bg-[#1a2854] text-[#8affc8]'
                        : 'text-[#7f93c4] hover:text-white'
                    }`}
                  >
                    {lang === 'fr' ? 'Contrôles' : 'Controls'}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={pauseTab === 'display'}
                    onClick={() => setPauseTab('display')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                      pauseTab === 'display'
                        ? 'bg-[#1a2854] text-[#8affc8]'
                        : 'text-[#7f93c4] hover:text-white'
                    }`}
                  >
                    Audio / FX
                  </button>
                </div>
              </div>
              {hud.hint && (
                <p className="text-[11px] text-[#8da3d4] mt-1.5 leading-snug line-clamp-2">{hud.hint}</p>
              )}
            </div>

            {/* Body */}
            <div className="px-6 py-4 overflow-y-auto gp-scroll space-y-3">
              {pauseTab === 'controls' ? (
                <>
                  {/* Compact Keyboard Layout + Gamepad status */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-[#8da3d4]">
                      <Gamepad2 className={`w-3.5 h-3.5 ${gamepadName ? 'text-[#38f9d7]' : 'text-[#5c6fa0]'}`} />
                      <span className={gamepadName ? 'text-[#38f9d7] font-semibold' : 'text-[#7588b8]'}>
                        {gamepadName ? gamepadName.split('(')[0].trim() : t('pause.gamepadOff')}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 bg-[#080c1d] p-0.5 rounded-md border border-[#243060]">
                      <button
                        type="button"
                        onClick={() => onChangeKeyboardLayout('azerty')}
                        className={`px-2 py-0.5 rounded text-[10.5px] font-mono-tabular font-bold cursor-pointer transition-colors ${
                          keyboardLayout === 'azerty'
                            ? 'bg-[#8affc8] text-[#07131e]'
                            : 'text-[#8ea1cf] hover:text-white'
                        }`}
                      >
                        AZERTY
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeKeyboardLayout('qwerty')}
                        className={`px-2 py-0.5 rounded text-[10.5px] font-mono-tabular font-bold cursor-pointer transition-colors ${
                          keyboardLayout === 'qwerty'
                            ? 'bg-[#8affc8] text-[#07131e]'
                            : 'text-[#8ea1cf] hover:text-white'
                        }`}
                      >
                        QWERTY
                      </button>
                    </div>
                  </div>

                  {/* Solo live input switcher */}
                  {mpSlots.length <= 1 && onChangeSoloInputMode && (
                    <div className="p-3 rounded-lg bg-[#080c1d] border border-[#1f2952] space-y-2">
                      <div className="text-[10.5px] font-mono-tabular uppercase tracking-wider text-[#8fa3d4]">
                        {t('pause.inputTitle')}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          data-solo-input="auto"
                          onClick={() => onChangeSoloInputMode({ kind: 'auto' })}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-mono-tabular font-bold border cursor-pointer transition-colors ${
                            soloInputMode.kind === 'auto'
                              ? 'bg-[#8affc8] border-[#8affc8] text-[#07131e]'
                              : 'bg-[#101733] border-[#263260] text-[#a9bbe3] hover:border-[#8affc8]'
                          }`}
                        >
                          Auto
                        </button>
                        <button
                          type="button"
                          data-solo-input="kbd"
                          onClick={() => onChangeSoloInputMode({ kind: 'kbd' })}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-mono-tabular font-bold border cursor-pointer inline-flex items-center gap-1 transition-colors ${
                            soloInputMode.kind === 'kbd'
                              ? 'bg-[#57d2ff] border-[#57d2ff] text-[#07131e]'
                              : 'bg-[#101733] border-[#263260] text-[#a9bbe3] hover:border-[#57d2ff]'
                          }`}
                        >
                          <Keyboard className="w-3 h-3" /> {t('pause.inputKbd')}
                        </button>
                        {(connectedPadIndices.length > 0 ? connectedPadIndices : [0]).map((padIdx) => {
                          const active = soloInputMode.kind === 'pad' && soloInputMode.padIndex === padIdx;
                          const connected = connectedPadIndices.includes(padIdx);
                          return (
                            <button
                              key={padIdx}
                              type="button"
                              data-solo-input={`pad:${padIdx}`}
                              disabled={!connected && !active}
                              onClick={() => onChangeSoloInputMode({ kind: 'pad', padIndex: padIdx })}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-mono-tabular font-bold border inline-flex items-center gap-1 transition-colors ${
                                active
                                  ? 'bg-[#38f9d7] border-[#38f9d7] text-[#07131e] cursor-pointer'
                                  : connected
                                    ? 'bg-[#101733] border-[#263260] text-[#a9bbe3] hover:border-[#38f9d7] cursor-pointer'
                                    : 'bg-[#0b1024] border-[#1a2242] text-[#4c5d8d] cursor-not-allowed'
                              }`}
                            >
                              <Gamepad2 className="w-3 h-3" /> Pad {padIdx + 1}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Multiplayer one-click player controllers + per-player deaths */}
                  {mpSlots.length > 1 && onAssignPlayerDevice && (
                    <div
                      data-mp-controls="true"
                      className="p-3 rounded-lg bg-[#080c1d] border border-[#243269] space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-mono-tabular uppercase tracking-wider text-[#8affc8] font-bold">
                          {t('pause.mpControlsTitle')}
                        </span>
                        {onSwapPlayerDevices && mpSlots.length === 2 && (
                          <button
                            type="button"
                            data-mp-swap="0-1"
                            onClick={() => onSwapPlayerDevices(0, 1)}
                            className="px-2 py-0.5 rounded bg-[#14224a] border border-[#4f6ac4] text-[10.5px] font-mono-tabular font-bold text-[#9be8ff] hover:border-[#8affc8] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ArrowLeftRight className="w-3 h-3" /> P1 ↔ P2
                          </button>
                        )}
                      </div>
                      <div className="space-y-2">
                        {(() => {
                          const choices = listInputDeviceChoices(mpSlots, connectedPadIndices);
                          const moveHint = keyboardLayout === 'azerty' ? 'ZQSD' : 'WASD';
                          const chipLabel = (c: InputDeviceChoice) =>
                            c.kind === 'kbd_p1'
                              ? moveHint
                              : c.kind === 'kbd_p2'
                                ? (lang === 'fr' ? 'Flèches' : 'Arrows')
                                : `Pad ${c.padIndex + 1}`;
                          return mpSlots.map((slot, idx) => {
                            const pDeaths = hud.playersHud.find((p) => p.index === idx)?.deaths ?? 0;
                            const activeKey = deviceKey(slot);
                            return (
                              <div key={idx} className="flex items-center gap-2">
                                <span
                                  className="w-8 py-0.5 text-center rounded text-[11px] font-mono-tabular font-bold text-[#07131e] shrink-0"
                                  style={{ backgroundColor: slot.colorHex }}
                                >
                                  P{idx + 1}
                                </span>
                                <div className="flex flex-wrap items-center gap-1 flex-1 min-w-0">
                                  {choices.map((c) => {
                                    const k = deviceKey(c);
                                    const selected = activeKey === k;
                                    const ownerIdx = mpSlots.findIndex((s) => deviceKey(s) === k);
                                    return (
                                      <button
                                        key={k}
                                        type="button"
                                        data-mp-slot={idx}
                                        data-mp-device={k}
                                        onClick={() => onAssignPlayerDevice(idx, c)}
                                        aria-pressed={selected}
                                        title={
                                          selected
                                            ? chipLabel(c)
                                            : ownerIdx >= 0
                                              ? `${chipLabel(c)} (P${ownerIdx + 1} ↔ P${idx + 1})`
                                              : chipLabel(c)
                                        }
                                        className={`px-2 py-1 rounded text-[10.5px] font-mono-tabular font-bold border inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                                          selected
                                            ? 'text-[#07131e] border-transparent'
                                            : 'bg-[#101733] border-[#263260] text-[#9cb0dc] hover:border-[#8affc8] hover:text-white'
                                        }`}
                                        style={selected ? { backgroundColor: slot.colorHex } : undefined}
                                      >
                                        {c.kind === 'pad' ? (
                                          <Gamepad2 className="w-3 h-3" />
                                        ) : (
                                          <Keyboard className="w-3 h-3" />
                                        )}
                                        {chipLabel(c)}
                                      </button>
                                    );
                                  })}
                                </div>
                                <span
                                  className="inline-flex items-center gap-0.5 text-[10.5px] font-mono-tabular text-[#9fb2de] shrink-0"
                                  title={t('hud.deathsAria', { n: pDeaths })}
                                >
                                  <Skull className="w-3 h-3 text-[#ff8db5]/80" aria-hidden="true" />
                                  {pDeaths}
                                </span>
                              </div>
                            );
                          });
                        })()}
                      </div>
                      {onSwapPlayerDevices && mpSlots.length > 2 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {mpSlots.slice(0, -1).map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              data-mp-swap={`${idx}-${idx + 1}`}
                              onClick={() => onSwapPlayerDevices(idx, idx + 1)}
                              className="px-2 py-0.5 rounded bg-[#14224a] border border-[#384d8f] text-[10px] font-mono-tabular font-bold text-[#a8c5ff] hover:border-[#8affc8] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                            >
                              <ArrowLeftRight className="w-2.5 h-2.5" /> P{idx + 1}↔P{idx + 2}
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="text-[10px] text-[#7588b8] leading-snug">{t('pause.mpSwappedHint')}</div>
                    </div>
                  )}

                  {gamepadName && (
                    <div className="text-[10.5px] font-mono-tabular text-[#7588b8] leading-snug">
                      {t(padInfo?.scheme === 'classic' ? 'pause.padMapClassic' : 'pause.padMap')}
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* Audio sliders */}
                  <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-[#080c1d] border border-[#1f2952] text-[10.5px] font-mono-tabular">
                    <label className="flex flex-col gap-1.5 text-[#9db0dc]">
                      <div className="flex items-center justify-between">
                        <span>{t('pause.music')}</span>
                        <span className="text-[#8affc8] font-bold">{Math.round(musicVolume * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(musicVolume * 100)}
                        onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                        aria-label={t('pause.musicAria')}
                        className="w-full accent-[#8affc8] cursor-pointer"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5 text-[#9db0dc]">
                      <div className="flex items-center justify-between">
                        <span>{t('pause.sfx')}</span>
                        <button
                          type="button"
                          onClick={onTestSfx}
                          className="text-[#38f9d7] hover:text-white underline cursor-pointer"
                          title={t('pause.testTitle')}
                        >
                          {Math.round(sfxVolume * 100)}% · {t('pause.test')}
                        </button>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={200}
                        step={5}
                        value={Math.round(sfxVolume * 100)}
                        onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
                        aria-label={t('pause.sfxAria')}
                        className="w-full accent-[#38f9d7] cursor-pointer"
                      />
                    </label>
                  </div>

                  {/* Visual quality toggles */}
                  <div>
                    <div className="text-[10.5px] font-mono-tabular uppercase tracking-wider text-[#8fa3d4] mb-2">
                      {t('pause.visualQuality')}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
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
                          className={`px-2.5 py-1.5 rounded-md text-[10.5px] font-mono-tabular text-left border transition-colors cursor-pointer whitespace-nowrap truncate ${
                            pipeline[k]
                              ? 'bg-[#13243b] border-[#8affc8]/65 text-[#effff8]'
                              : 'bg-[#0b1024] border-[#1f2952] text-[#6d80ad]'
                          }`}
                        >
                          {pipeline[k] ? 'ON' : 'OFF'} · {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Pinned footer actions */}
            <div className="px-6 py-4 bg-[#080c1d] border-t border-[#1f2952] space-y-2">
              <button
                type="button"
                data-start="true"
                onClick={onResume}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#8affc8] text-[#07131e] font-display font-bold text-sm uppercase tracking-wider hover:bg-[#a6ffd6] cursor-pointer transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                {t('pause.resume')}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#131b3a] border border-[#2d3b72] text-white text-xs font-display font-semibold uppercase tracking-wider hover:border-[#8affc8] cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t('pause.restart')}
                </button>
                <button
                  type="button"
                  onClick={isPlaytest ? onReturnEditor : onReturnTitle}
                  className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#101630] border border-[#263260] text-[#b8c9ee] text-xs font-display font-semibold uppercase tracking-wider hover:border-[#798ce0] hover:text-white cursor-pointer transition-colors"
                >
                  {isPlaytest ? <Wrench className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
                  {isPlaytest ? t('pause.editor') : t('pause.titleMenu')}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-display font-semibold uppercase tracking-wider">
                {onOpenOptions ? (
                  <button
                    type="button"
                    onClick={onOpenOptions}
                    className="inline-flex items-center gap-1.5 text-[#8ea1cf] hover:text-white cursor-pointer transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#8affc8]" />
                    {t('pause.options')}
                  </button>
                ) : (
                  <span />
                )}
                {!isPlaytest && onEditSector && (
                  <button
                    type="button"
                    onClick={onEditSector}
                    className="inline-flex items-center gap-1.5 text-[#8affc8]/85 hover:text-[#8affc8] cursor-pointer transition-colors"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    {t('pause.editSector')}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY / GAME OVER MODAL */}
      {(isVictory || isDefeat) && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060916]/84 p-4 pointer-events-auto animate-gp-backdrop-in">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isVictory ? t('end.victory') : t('end.defeat')}
            className="w-full max-w-md rounded-xl bg-[#0e142d] border p-7 shadow-[0_24px_64px_rgba(2,4,12,0.88)] text-center animate-gp-modal-in"
            style={{ borderColor: isVictory ? '#8affc8' : '#ff3e7f' }}
          >
            <div
              className="text-xs font-mono-tabular uppercase tracking-widest mb-1.5"
              style={{ color: isVictory ? '#8affc8' : '#ff3e7f' }}
            >
              {isVictory ? t('end.victory') : t('end.defeat')}
            </div>
            <h2 className="font-display text-3xl font-bold text-white tracking-wide mb-2">
              {isVictory ? hud.levelName : t('end.damaged')}
            </h2>
            <p className="text-xs text-[#9eb1dc] mb-6">
              {isVictory
                ? t('end.victoryText')
                : t('end.defeatText')}
            </p>

            {/* 3 Tabular Stat Tiles */}
            <div className="grid grid-cols-3 gap-2.5 mb-6 font-mono-tabular">
              <div className="p-3 rounded-lg bg-[#090d1f] border border-[#2a3463]">
                <div className="text-[10px] text-[#8d9ec9] uppercase">{t('hud.score')}</div>
                <div className="text-lg font-bold text-[#8affc8] mt-1">{hud.score}</div>
              </div>
              <div className="p-3 rounded-lg bg-[#090d1f] border border-[#2a3463]">
                <div className="text-[10px] text-[#8d9ec9] uppercase">{t('hud.shards')}</div>
                <div className="text-lg font-bold text-white mt-1">
                  {hud.shardsCollected}/{hud.shardsTotal}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#090d1f] border border-[#2a3463]">
                <div className="text-[10px] text-[#8d9ec9] uppercase">{t('hud.time')}</div>
                <div className="text-lg font-bold text-white mt-1">{Math.round(hud.elapsedTime)}s</div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {isVictory && hasNextLevel && !isPlaytest && (
                <button
                  type="button"
                  data-start="true"
                  onClick={onNextLevel}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-[#8affc8] text-[#07131e] font-display font-bold text-sm uppercase tracking-wider hover:bg-[#a6ffd6] cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                  {t('end.next')}
                </button>
              )}

              <button
                type="button"
                data-start={!isVictory || !hasNextLevel || isPlaytest ? 'true' : undefined}
                onClick={onRestart}
                className={`w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg font-display font-bold text-sm uppercase tracking-wider cursor-pointer ${
                  isVictory && hasNextLevel && !isPlaytest
                    ? 'bg-[#172044] border border-[#3e4c8a] text-white hover:border-[#8affc8]'
                    : 'bg-[#8affc8] text-[#07131e] hover:bg-[#a6ffd6]'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                {isVictory ? t('end.replay') : worldMapContext ? t('end.resumeBeacon') : t('end.retry')}
              </button>

              <button
                type="button"
                onClick={isPlaytest ? onReturnEditor : onReturnTitle}
                className="w-full py-2.5 rounded-lg bg-[#111730] border border-[#2c3769] text-[#c2d2f4] font-display font-semibold text-xs uppercase tracking-wider hover:text-white cursor-pointer"
              >
                {isPlaytest ? t('end.backToEditor') : t('end.titleMenu')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
