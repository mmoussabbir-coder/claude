import type { Encore } from '../game/doublure/encores';
import { loadBestScores } from '../game/storage';
import { RoomHint } from './RoomHint';
import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, RotateCcw, Pause, ArrowLeft, ArrowLeftRight, Play, Wrench, SkipForward, Keyboard, Gamepad2, SlidersHorizontal, NotebookText, Timer, Skull, Users, MessageCircle } from 'lucide-react';
import { WorldMinimap } from './WorldMapModal';
import {
  KeyboardLayout,
  deviceKey,
  listInputDeviceChoices,
  hintForPad,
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
import { ControlStrip } from './styles/affiche/ControlStrip';
import { InkButtons, InkHud } from './styles/encre/parts';
import { NeonHud } from './styles/neon/Hud';
import { StageHud } from './styles/theatre/Hud';
import { CrewHud } from './styles/CrewHud';
import { useStyle } from './styles/look';
import { PlayerToken } from './PlayerToken';
import { castOf, type Roster } from '../game/renderer/players';
import type { GameStyle } from '../game/style';
import type { AbilityKey } from '../game/types';

/** What to press for a power just found: the pad action, then the key. */
const UNLOCK_KEYS: Partial<Record<AbilityKey, ['flip' | 'dash' | 'freeze', string]>> = { envers: ['flip', 'F'], dash: ['dash', 'SHIFT'], freeze: ['freeze', 'E'] };

const SOLO_HUD = { affiche: ControlStrip, encre: InkHud, neon: NeonHud, theatre: StageHud };
/** Where the HUD, the buttons and the map sit, and what a button is made of. */
const PLACE: Record<GameStyle, { left: string; right: string; map: string; button: string }> = {
  affiche: { left: 'top-0 left-0', right: 'top-0 right-0 items-stretch', map: 'top-10 right-0', button: 'w-10 h-10 flex items-center justify-center bg-ui-solid text-ui-on hover:bg-ui-accent cursor-pointer' },
  theatre: { left: 'top-0 left-5', right: 'top-0 right-5 items-start gap-2.5', map: 'top-[66px] right-5', button: 'th-btn' },
  encre: { left: 'top-4 left-4', right: 'top-4 right-4 items-center gap-2', map: 'top-[74px] right-0', button: '' },
  neon: { left: 'top-4 left-4', right: 'top-4 right-4 items-center gap-2', map: 'top-16 right-4', button: 'w-10 h-10 flex items-center justify-center rounded-lg bg-[#0b1024]/92 border border-[#3a4780] text-[#d6e4ff] hover:border-[#8affc8] hover:text-[#8affc8] transition-colors cursor-pointer' },
};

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
  /** The encore being played, when it is one (doublure/encores.ts). */
  encore?: Encore;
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
  /** The version for friends. */
  onFeedback?: () => void;
  onNextLevel: () => void;
  onTogglePipeline: (key: keyof RenderPipelineFlags) => void;
  onOpenOptions?: () => void;
  onOpenNotebook?: () => void;
  /** What the chapter is about [fr, en]. */
  goal?: readonly [string, string];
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
  /** Several players take up the game from here (or come and go, when they are several already). */
  onInvite?: () => void;
  /** The online room, when there is one: who plays in it and which of them is here. */
  roster?: Roster | null;
  onAssignPlayerDevice?: (slotIdx: number, target: InputDeviceChoice) => void;
  onSwapPlayerDevices?: (idxA: number, idxB: number) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  mode,
  hud,
  toast,
  muted,
  isPlaytest,
  hasNextLevel,
  encore,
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
  onFeedback,
  onNextLevel,
  onTogglePipeline,
  onOpenOptions,
  onOpenNotebook,
  goal,
  showMinimap = true,
  assistActive = false,
  speedrunTimer,
  soloInputMode = { kind: 'auto' },
  onChangeSoloInputMode,
  connectedPadIndices = [],
  mpSlots = [],
  onInvite,
  roster = null,
  onAssignPlayerDevice,
  onSwapPlayerDevices,
}) => {
  const lang = useLang();
  const style = useStyle();
  const me = roster && roster.players.length > 1 ? castOf(style, roster.players).get(roster.self) ?? null : null;
  const SoloHud = SOLO_HUD[style];
  const place = PLACE[style];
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
    <div className="gp-hud fixed inset-0 z-20 pointer-events-none">
      {/* TOP-LEFT PERIMETER CLUSTER: Vitality, Score, Shards & Abilities */}
      {!cutsceneActive && (
      <div className={`gp-hud-play fixed ${place.left} flex flex-col items-start gap-2 pointer-events-none`}>
        {hud.playerCount === 1 ? (
          <SoloHud hud={hud} padInfo={padInfo} dashRatio={dashRatio} freezeRatio={freezeRatio} slowRatio={slowRatio} hackRatio={hackBarRatio} slowKey={slowKey} score={displayScore} time={formatPlayTime(hud.elapsedTime)} scorePop={scorePop} shardPop={shardPop} keyPop={keyPop} healedIdx={healedIdx} me={me} />
        ) : style !== 'neon' ? (
          <CrewHud look={style} hud={hud} score={displayScore} time={formatPlayTime(hud.elapsedTime)} shardPop={shardPop} />
        ) : (
          <>
            {/* Balanced Multiplayer Top Bar: shared room metrics only (never P1-biased) */}
            <div
              className="flex flex-wrap items-center gap-3.5 px-3.5 py-2 rounded-ui bg-ui-card border border-ui-line"
              data-testid="mp-shared-bar"
            >
              {hud.mpMode === 'race' && (
                <span className="px-2 py-0.5 rounded-ui bg-ui-panel border border-ui-line text-[10px] font-mono-tabular font-bold uppercase tracking-normal text-ui-ink">
                  {t('mp.hudRoom', { n: hud.raceRoomNumber })}
                </span>
              )}
              {hud.precision ? (
                <div className="flex items-center gap-1.5" aria-label={t('hud.deathsAria', { n: hud.deaths })}>
                  <Skull className="w-3.5 h-3.5 text-ui-red" aria-hidden="true" />
                  <span className="text-[10px] font-mono-tabular uppercase tracking-normal text-ui-dim">{t('hud.deaths')}</span>
                  <span className="text-sm font-bold font-mono-tabular text-ui-ink leading-none">{hud.deaths}</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono-tabular uppercase tracking-normal text-ui-dim">{t('hud.score')}</span>
                  <span
                    className={`text-sm font-bold font-mono-tabular text-ui-ink leading-none ${
                      scorePop ? 'animate-gp-pop-bump text-ui-accent' : ''
                    }`}
                  >
                    {String(displayScore).padStart(6, '0')}
                  </span>
                </div>
              )}
              <div className="w-px h-4 bg-ui-panel" />
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono-tabular uppercase tracking-normal text-ui-dim">{t('hud.shards')}</span>
                <span
                  className={`text-sm font-bold font-mono-tabular text-ui-accent leading-none ${
                    shardPop ? 'animate-gp-pop-bump' : ''
                  }`}
                >
                  {hud.shardsCollected}/{hud.shardsTotal}
                </span>
              </div>
              {hud.keys > 0 && (
                <>
                  <div className="w-px h-4 bg-ui-panel" />
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono-tabular uppercase tracking-normal text-ui-ink">{t('hud.keys')}</span>
                    <span className={`text-sm font-bold font-mono-tabular text-ui-ink leading-none ${keyPop ? 'animate-gp-pop-bump' : ''}`}>
                      {hud.keys}
                    </span>
                  </div>
                </>
              )}
              <div className="w-px h-4 bg-ui-panel" />
              <div className="flex items-center gap-1.5" aria-label={t('hud.timeAria')}>
                <Timer className="w-3.5 h-3.5 text-ui-dim" aria-hidden="true" />
                <span className="text-sm font-bold font-mono-tabular text-ui-ink leading-none">{formatPlayTime(hud.elapsedTime)}</span>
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
                    className={`relative overflow-hidden flex flex-col gap-1 px-2.5 py-1.5 rounded-ui bg-ui-card border min-w-[124px] ${
                      lowHp ? 'animate-pulse' : ''
                    }`}
                    style={{ borderColor: lowHp ? 'var(--ui-red)' : `${pl.colorHex}cc` }}
                  >
                    <div
                      className="absolute inset-x-0 top-0 h-[2px]"
                      style={{ backgroundColor: pl.colorHex }}
                      aria-hidden="true"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="px-1.5 py-[1px] rounded-ui text-[10px] font-mono-tabular font-bold leading-tight text-ui-on"
                          style={{ backgroundColor: pl.colorHex }}
                        >
                          P{pl.index + 1}
                        </span>
                        {pl.inBubble ? (
                          <span className="text-[9px] font-mono-tabular font-bold uppercase text-ui-accent">
                            {t('mp.hudBubble')}
                          </span>
                        ) : pl.isHacked ? (
                          <span className="text-[9px] font-mono-tabular font-bold uppercase text-ui-accent">
                            HACK
                          </span>
                        ) : hud.mpMode === 'race' ? (
                          <span className="text-[9px] font-mono-tabular font-bold text-ui-ink">
                            {t('mp.hudWins', { n: pl.raceRoomWins })}
                          </span>
                        ) : null}
                      </div>
                      <span
                        className="inline-flex items-center gap-0.5 text-[10px] font-mono-tabular font-bold text-ui-dim"
                        data-testid={`mp-player-deaths-${pl.index}`}
                        aria-label={`P${pl.index + 1} ${t('hud.deathsAria', { n: pl.deaths ?? 0 })}`}
                        title={t('hud.deathsAria', { n: pl.deaths ?? 0 })}
                      >
                        <Skull className="w-2.5 h-2.5 text-ui-red" aria-hidden="true" />
                        {pl.deaths ?? 0}
                      </span>
                    </div>

                    {/* Equal vitality / charge bar + dash readiness */}
                    <div className="flex items-center gap-2">
                      {hud.precision ? (
                        <span className="text-[10px] font-mono-tabular font-bold text-ui-ink flex-1">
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
                                      ? 'var(--ui-red)'
                                      : pl.colorHex
                                    : 'var(--ui-off)',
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
                            backgroundColor: pl.dashReady ? 'var(--ui-accent)' : 'transparent',
                            borderColor: 'var(--ui-accent)',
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
              <span className="px-2 py-0.5 rounded-ui bg-ui-panel border border-ui-line text-[10px] font-mono-tabular font-bold tracking-normal uppercase text-ui-ink">
                {t('hud.assist')}
              </span>
            )}
            {speedrunTimer && speedrunTimer.mode !== 'off' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-ui bg-ui-card border border-ui-accent text-xs font-mono-tabular font-bold text-ui-ink">
                <Timer className="w-3 h-3 text-ui-dim" />
                <span className="text-[10px] text-ui-dim uppercase">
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
                className={`px-2 py-0.5 rounded-ui bg-ui-card border text-[11px] font-mono-tabular font-bold ${
                  hud.ghostTimeDiff <= 0
                    ? 'border-ui-accent text-ui-accent'
                    : 'border-ui-red text-ui-red'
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
      <div className={`gp-hud-play fixed ${place.right} flex pointer-events-auto`}>
        {isPlaytest && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onReturnEditor();
            }}
            className="inline-flex items-center gap-2 px-3.5 h-10 rounded-ui bg-ui-panel border border-ui-accent text-ui-accent text-xs font-display font-bold tracking-normal uppercase hover:bg-ui-panel transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('hud.backToEditor')}
          </button>
        )}

        {style === 'encre' ? (
          <InkButtons muted={muted} onToggleMute={onToggleMute} onRestart={onRestart} onPause={onPause} />
        ) : (
          <>
        <button
          type="button"
          tabIndex={-1}
          aria-label={muted ? t('hud.unmute') : t('hud.mute')}
          title={t('hud.muteTitle')}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          className={place.button}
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
          className={place.button}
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
          className={place.button}
        >
          <Pause className="w-4 h-4" />
        </button>
          </>
        )}
      </div>
      )}

      {/* METROIDVANIA LIVE MINIMAP (top-right below utility buttons) */}
      {mode === 'playing' && !cutsceneActive && showMinimap && worldMapContext && (
        <div className={`gp-hud-play fixed ${place.map} pointer-events-none`}>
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
          className={`fixed top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 px-5 py-2.5 rounded-ui bg-ui-card border min-w-[300px] ${
            hud.boss.overdrive ? 'animate-gp-boss-overdrive' : ''
          }`}
          style={{
            borderColor: hud.boss.vulnerable
              ? 'var(--ui-accent)'
              : hud.boss.overdrive
              ? 'var(--ui-red)'
              : 'var(--ui-ink)',
          }}
        >
          <div className="w-full flex items-center justify-between gap-4 font-mono-tabular">
            <span className="text-[11px] font-bold tracking-normal uppercase text-ui-ink">
              {hud.boss.name}
            </span>
            <span
              className="text-[10px] font-bold uppercase tracking-normal px-2 py-0.5 rounded-ui"
              style={{
                color: hud.boss.vulnerable
                  ? 'var(--ui-on)'
                  : hud.boss.overdrive
                  ? 'var(--ui-on)'
                  : 'var(--ui-ink)',
                backgroundColor: hud.boss.vulnerable
                  ? 'var(--ui-accent)'
                  : hud.boss.overdrive
                  ? 'var(--ui-red)'
                  : 'var(--ui-panel)',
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
              const segCol = hud.boss!.overdrive ? 'var(--ui-red)' : 'var(--ui-accent)';
              return (
                <div
                  key={i}
                  className="h-2.5 rounded-ui border transition-colors duration-200"
                  style={{
                    backgroundColor: filled ? segCol : trailing ? 'var(--ui-sheet)' : 'var(--ui-panel)',
                    borderColor: filled ? 'var(--ui-ink)' : trailing ? 'var(--ui-red)' : 'var(--ui-ink)',
                    boxShadow: filled ? 'none' : trailing ? 'none' : 'none',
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
          } left-1/2 px-6 py-3 rounded-ui bg-ui-card border-2 max-w-md text-center animate-gp-unlock-slide`}
          style={{
            borderColor: style === 'neon' ? unlockMeta.color : 'var(--color-ui-ink)',
          }}
        >
          <div
            className="text-[10px] font-mono-tabular uppercase tracking-normal font-bold mb-0.5"
            style={{ color: style === 'neon' ? unlockMeta.color : 'var(--color-ui-ink)' }}
          >
            {t('hud.moduleUnlocked')}
          </div>
          <div className="font-display text-[34px] leading-none font-bold text-ui-ink tracking-normal">
            {unlockMeta.title}
          </div>
          <div className="text-[17px] leading-snug text-ui-ink mt-1.5">
            {hud.unlockBannerKey && UNLOCK_KEYS[hud.unlockBannerKey] && (
              <kbd className="inline-grid place-items-center min-w-7 h-7 px-1.5 mr-2 align-middle rounded-[3px] border-2 border-ui-ink font-bold text-[15px] leading-none">
                {padInfo ? padKeyCap(padInfo.family, padInfo.scheme, UNLOCK_KEYS[hud.unlockBannerKey]![0]) : UNLOCK_KEYS[hud.unlockBannerKey]![1]}
              </kbd>
            )}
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
                ? 'top-[222px]'
                : 'top-[206px]'
              : hud.boss
              ? 'top-[92px]'
              : 'top-[76px]'
          } ui-toast left-1/2 px-4 py-2 rounded-ui bg-ui-card border border-ui-accent text-xs font-mono-tabular text-ui-ink max-w-md text-center animate-gp-toast-in`}
        >
          {toast}
        </div>
      )}

      {/* COMPACT CONDUIT / CAPACITOR CARRY CHIP (bottom-center while carrying an Electric Tube or Portable Capacitor) */}
      {mode === 'playing' && hud.carryingTube !== null && !hud.hackingActive && (
        <div
          data-testid="tube-carry-chip"
          className="fixed bottom-4 left-1/2 px-4 py-1.5 rounded-ui bg-ui-card border border-ui-accent text-[11px] font-mono-tabular text-ui-ink animate-gp-toast-in"
        >
          {hud.carryingTube === WireType.CAPACITOR ? (
            <>
              <span className="text-ui-accent font-bold">
                {t('hud.carry.capacitor', { pct: Math.round((hud.carryingTubeCharge ?? 0) * 100) })}
              </span>
              <span className="text-ui-dim mx-2">·</span>
              <span>{t('hud.carry.place')}</span>
              <span className="text-ui-dim mx-2">·</span>
              <span className="text-ui-dim">{t('hud.carry.drag')}</span>
            </>
          ) : (
            <>
              <span className="text-ui-accent font-bold">{t('hud.carry.conduit')}</span>
              <span className="text-ui-dim mx-2">·</span>
              <span>{t('hud.carry.place')}</span>
              <span className="text-ui-dim mx-2">·</span>
              <span>{t('hud.carry.rotate')}</span>
              <span className="text-ui-dim mx-2">·</span>
              <span className="text-ui-dim">{t('hud.carry.drag')}</span>
            </>
          )}
        </div>
      )}

      {/* NEURAL LINK ACTIVE BANNER (bottom-center while controlling a hacked enemy) */}
      {mode === 'playing' && hud.hackingActive && (
        <div
          data-testid="neural-hack-banner"
          className={`fixed bottom-4 left-1/2 flex flex-col gap-1.5 min-w-[340px] max-w-[92vw] px-4 py-2.5 rounded-ui bg-ui-card border animate-gp-toast-in ${
            hud.hackingBodyInDanger ? 'border-ui-red' : 'border-ui-accent'
          }`}
        >
          <div className="flex items-center justify-between gap-4 text-xs font-mono-tabular">
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="font-bold text-ui-accent">{t('hud.hack.link')}</span>
              <span className="text-ui-dim" aria-hidden="true">·</span>
              <span className="font-bold text-ui-ink">{hud.hackingUnitName}</span>
            </div>
            <div className="flex items-center gap-2.5 whitespace-nowrap">
              {hud.hackingBodyInDanger && (
                <span className="font-bold text-ui-red">{t('hud.hack.danger')}</span>
              )}
              <span
                className={`font-bold tabular-nums ${
                  hud.hackingBattery / Math.max(0.01, hud.hackingMaxBattery) < 0.2
                    ? 'text-ui-red'
                    : hud.hackingBattery / Math.max(0.01, hud.hackingMaxBattery) < 0.35
                    ? 'text-ui-ink'
                    : 'text-ui-accent'
                }`}
              >
                {hud.hackingBattery.toFixed(1)}s
              </span>
              <span className="text-ui-dim" aria-hidden="true">·</span>
              <span className="text-ui-ink">{t('hud.hack.eject')}</span>
            </div>
          </div>

          <div className="w-full h-1.5 rounded-ui bg-ui-panel overflow-hidden">
            <div
              className="h-full transition-[width] duration-75"
              style={{
                width: `${Math.max(0, Math.min(100, (hud.hackingBattery / Math.max(0.01, hud.hackingMaxBattery)) * 100))}%`,
                backgroundColor:
                  hud.hackingBattery / Math.max(0.01, hud.hackingMaxBattery) < 0.2
                    ? 'var(--ui-red)'
                    : hud.hackingBattery / Math.max(0.01, hud.hackingMaxBattery) < 0.35
                    ? 'var(--ui-ink)'
                    : 'var(--ui-accent)',
              }}
            />
          </div>

          {hud.hackingUnitHint && (
            <div className="text-[11px] font-mono-tabular text-ui-dim truncate">
              {hud.hackingUnitHint}
            </div>
          )}
        </div>
      )}

      {/* Where we are, in the corner: only where the style has no other place for it */}
      {mode === 'playing' && !cutsceneActive && (style === 'theatre' || style === 'neon') && (
        <div className={style === 'theatre' ? 'fixed bottom-3 left-5 th-pencil text-[30px] leading-none text-[#fff6e2] th-ink-shadow' : 'fixed bottom-3 left-4 text-xs font-mono-tabular text-[#9db0de] hud-text-stroke'}>
          {hud.levelName.includes('—') ? hud.levelName.split('—').slice(1).join('—').trim() : hud.levelName}
          {style === 'neon' && <> &nbsp;·&nbsp; {hud.zoneName}</>}
        </div>
      )}

      {mode === 'playing' && !cutsceneActive && (hud.playerCount ?? 1) <= 1 && <RoomHint room={hud.levelName} hint={padInfo && hud.hint ? hintForPad(hud.hint, padInfo.family, padInfo.scheme) : hud.hint ?? ''} deaths={hud.deaths} look={style} />}

      {/* PAUSE MODAL — sleek compact tabbed dialog */}
      {mode === 'paused' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-ui-veil p-4 pointer-events-auto animate-gp-backdrop-in">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('pause.aria')}
            className="w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden rounded-ui bg-ui-card border border-ui-line animate-gp-modal-in"
          >
            {/* Header */}
            <div className="px-6 pt-5 pb-3 border-b border-ui-line">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10.5px] font-mono-tabular text-ui-accent uppercase tracking-normal">
                    {hud.zoneName}
                  </div>
                  <h2 className="font-display text-2xl font-bold text-ui-ink tracking-normal leading-tight">
                    {t('pause.title')}
                  </h2>
                  {goal && <p className="mt-1 text-sm leading-snug text-ui-ink">{goal[lang === 'fr' ? 0 : 1]}</p>}
                </div>
                <div
                  className="inline-flex items-center gap-0.5 p-0.5 rounded-ui bg-ui-card border border-ui-line shrink-0"
                  role="tablist"
                  aria-label={t('pause.aria')}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={pauseTab === 'controls'}
                    onClick={() => setPauseTab('controls')}
                    className={`px-2.5 py-1 rounded-ui text-[11px] font-display font-bold uppercase tracking-normal cursor-pointer transition-colors ${
                      pauseTab === 'controls'
                        ? 'bg-ui-panel text-ui-accent'
                        : 'text-ui-dim hover:text-ui-accent'
                    }`}
                  >
                    {lang === 'fr' ? 'Contrôles' : 'Controls'}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={pauseTab === 'display'}
                    onClick={() => setPauseTab('display')}
                    className={`px-2.5 py-1 rounded-ui text-[11px] font-display font-bold uppercase tracking-normal cursor-pointer transition-colors ${
                      pauseTab === 'display'
                        ? 'bg-ui-panel text-ui-accent'
                        : 'text-ui-dim hover:text-ui-accent'
                    }`}
                  >
                    {t('pause.sound')}
                  </button>
                </div>
              </div>
              {hud.hint && (
                <p className="text-[11px] text-ui-dim mt-1.5 leading-snug line-clamp-2">{hud.hint}</p>
              )}
            </div>

            {/* Body */}
            <div className="px-6 py-4 overflow-y-auto gp-scroll space-y-3">
              {pauseTab === 'controls' ? (
                <>
                  {/* Compact Keyboard Layout + Gamepad status */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-ui-dim">
                      <Gamepad2 className={`w-3.5 h-3.5 ${gamepadName ? 'text-ui-accent' : 'text-ui-dim'}`} />
                      <span className={gamepadName ? 'text-ui-accent font-semibold' : 'text-ui-dim'}>
                        {gamepadName ? gamepadName.split('(')[0].trim() : t('pause.gamepadOff')}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 bg-ui-card p-0.5 rounded-ui border border-ui-line">
                      <button
                        type="button"
                        onClick={() => onChangeKeyboardLayout('azerty')}
                        className={`px-2 py-0.5 rounded-ui text-[10.5px] font-mono-tabular font-bold cursor-pointer transition-colors ${
                          keyboardLayout === 'azerty'
                            ? 'bg-ui-accent text-ui-on'
                            : 'text-ui-dim hover:text-ui-accent'
                        }`}
                      >
                        AZERTY
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeKeyboardLayout('qwerty')}
                        className={`px-2 py-0.5 rounded-ui text-[10.5px] font-mono-tabular font-bold cursor-pointer transition-colors ${
                          keyboardLayout === 'qwerty'
                            ? 'bg-ui-accent text-ui-on'
                            : 'text-ui-dim hover:text-ui-accent'
                        }`}
                      >
                        QWERTY
                      </button>
                    </div>
                  </div>

                  {/* Solo live input switcher */}
                  {mpSlots.length <= 1 && onChangeSoloInputMode && (
                    <div className="p-3 rounded-ui bg-ui-card border border-ui-line space-y-2">
                      <div className="text-[10.5px] font-mono-tabular uppercase tracking-normal text-ui-dim">
                        {t('pause.inputTitle')}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          data-solo-input="auto"
                          onClick={() => onChangeSoloInputMode({ kind: 'auto' })}
                          className={`px-2.5 py-1 rounded-ui text-[11px] font-mono-tabular font-bold border cursor-pointer transition-colors ${
                            soloInputMode.kind === 'auto'
                              ? 'bg-ui-accent border-ui-accent text-ui-on'
                              : 'bg-ui-panel border-ui-line text-ui-dim hover:border-ui-accent'
                          }`}
                        >
                          Auto
                        </button>
                        <button
                          type="button"
                          data-solo-input="kbd"
                          onClick={() => onChangeSoloInputMode({ kind: 'kbd' })}
                          className={`px-2.5 py-1 rounded-ui text-[11px] font-mono-tabular font-bold border cursor-pointer inline-flex items-center gap-1 transition-colors ${
                            soloInputMode.kind === 'kbd'
                              ? 'bg-ui-accent border-ui-accent text-ui-on'
                              : 'bg-ui-panel border-ui-line text-ui-dim hover:border-ui-accent'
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
                              className={`px-2.5 py-1 rounded-ui text-[11px] font-mono-tabular font-bold border inline-flex items-center gap-1 transition-colors ${
                                active
                                  ? 'bg-ui-accent border-ui-accent text-ui-on cursor-pointer'
                                  : connected
                                    ? 'bg-ui-panel border-ui-line text-ui-dim hover:border-ui-accent cursor-pointer'
                                    : 'bg-ui-card border-ui-line text-ui-dim cursor-not-allowed'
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
                      className="p-3 rounded-ui bg-ui-card border border-ui-line space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-mono-tabular uppercase tracking-normal text-ui-accent font-bold">
                          {t('pause.mpControlsTitle')}
                        </span>
                        {onSwapPlayerDevices && mpSlots.length === 2 && (
                          <button
                            type="button"
                            data-mp-swap="0-1"
                            onClick={() => onSwapPlayerDevices(0, 1)}
                            className="px-2 py-0.5 rounded-ui bg-ui-panel border border-ui-line text-[10.5px] font-mono-tabular font-bold text-ui-ink hover:border-ui-accent hover:text-ui-accent inline-flex items-center gap-1 cursor-pointer"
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
                          const crew = castOf(style, mpSlots.map((q, i) => ({ slot: i, colorHex: q.colorHex })));
                          return mpSlots.map((slot, idx) => {
                            const pDeaths = hud.playersHud.find((p) => p.index === idx)?.deaths ?? 0;
                            const mark = crew.get(idx)!;
                            const activeKey = deviceKey(slot);
                            return (
                              <div key={idx} className="flex items-center gap-2">
                                <PlayerToken look={style} mark={mark} size={34} />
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
                                        className={`px-2 py-1 rounded-ui text-[10.5px] font-mono-tabular font-bold border inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                                          selected
                                            ? 'border-transparent'
                                            : 'bg-ui-panel border-ui-line text-ui-dim hover:border-ui-accent hover:text-ui-accent'
                                        }`}
                                        style={selected ? { backgroundColor: mark.ink, color: mark.on } : undefined}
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
                                  className="inline-flex items-center gap-0.5 text-[10.5px] font-mono-tabular text-ui-dim shrink-0"
                                  title={t('hud.deathsAria', { n: pDeaths })}
                                >
                                  <Skull className="w-3 h-3 text-ui-red" aria-hidden="true" />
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
                              className="px-2 py-0.5 rounded-ui bg-ui-panel border border-ui-line text-[10px] font-mono-tabular font-bold text-ui-dim hover:border-ui-accent hover:text-ui-accent inline-flex items-center gap-1 cursor-pointer"
                            >
                              <ArrowLeftRight className="w-2.5 h-2.5" /> P{idx + 1}↔P{idx + 2}
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="text-[10px] text-ui-dim leading-snug">{t('pause.mpSwappedHint')}</div>
                    </div>
                  )}

                  {gamepadName && (
                    <div className="text-[10.5px] font-mono-tabular text-ui-dim leading-snug">
                      {t(padInfo?.scheme === 'classic' ? 'pause.padMapClassic' : 'pause.padMap')}
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* Audio sliders */}
                  <div className="grid grid-cols-2 gap-3 p-3 rounded-ui bg-ui-card border border-ui-line text-[10.5px] font-mono-tabular">
                    <label className="flex flex-col gap-1.5 text-ui-dim">
                      <div className="flex items-center justify-between">
                        <span>{t('pause.music')}</span>
                        <span className="text-ui-accent font-bold">{Math.round(musicVolume * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(musicVolume * 100)}
                        onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                        aria-label={t('pause.musicAria')}
                        className="w-full accent-ui-accent cursor-pointer"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5 text-ui-dim">
                      <div className="flex items-center justify-between">
                        <span>{t('pause.sfx')}</span>
                        <button
                          type="button"
                          onClick={onTestSfx}
                          className="text-ui-accent hover:text-ui-accent underline cursor-pointer"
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
                        className="w-full accent-ui-accent cursor-pointer"
                      />
                    </label>
                  </div>

                  {/* Visual quality toggles */}
                  <div>
                    <div className="text-[10.5px] font-mono-tabular uppercase tracking-normal text-ui-dim mb-2">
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
                          className={`px-2.5 py-1.5 rounded-ui text-[10.5px] font-mono-tabular text-left border transition-colors cursor-pointer whitespace-nowrap truncate ${
                            pipeline[k]
                              ? 'bg-ui-panel border-ui-accent text-ui-ink'
                              : 'bg-ui-card border-ui-line text-ui-dim'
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
            <div className="px-6 py-4 bg-ui-card border-t border-ui-line space-y-2">
              <button
                type="button"
                data-start="true"
                onClick={onResume}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-ui bg-ui-accent text-ui-on font-display font-bold text-sm uppercase tracking-normal hover:bg-ui-accent cursor-pointer transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                {t('pause.resume')}
              </button>
              {onOpenNotebook && (
                <button
                  type="button"
                  onClick={onOpenNotebook}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-ui bg-ui-panel border border-ui-line text-ui-ink font-display font-bold text-sm tracking-normal hover:border-ui-accent hover:text-ui-accent cursor-pointer transition-colors"
                >
                  <NotebookText className="w-4 h-4" />
                  {t('pause.notebook')}
                </button>
              )}
              {onInvite && (
                <button
                  type="button"
                  onClick={onInvite}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-ui bg-ui-panel border border-ui-accent text-ui-ink font-display font-bold text-sm tracking-normal hover:text-ui-accent cursor-pointer transition-colors"
                >
                  <Users className="w-4 h-4" />
                  {t(hud.playerCount > 1 ? 'pause.changePlayers' : 'pause.invite')}
                </button>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex items-center justify-center gap-1.5 py-2 rounded-ui bg-ui-panel border border-ui-line text-ui-ink text-xs font-display font-semibold uppercase tracking-normal hover:border-ui-accent cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t('pause.restart')}
                </button>
                <button
                  type="button"
                  onClick={isPlaytest ? onReturnEditor : onReturnTitle}
                  className="inline-flex items-center justify-center gap-1.5 py-2 rounded-ui bg-ui-panel border border-ui-line text-ui-dim text-xs font-display font-semibold uppercase tracking-normal hover:border-ui-accent hover:text-ui-accent cursor-pointer transition-colors"
                >
                  {isPlaytest ? <Wrench className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
                  {isPlaytest ? t('pause.editor') : t('pause.titleMenu')}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-display font-semibold uppercase tracking-normal">
                {onOpenOptions ? (
                  <button
                    type="button"
                    onClick={onOpenOptions}
                    className="inline-flex items-center gap-1.5 text-ui-dim hover:text-ui-accent cursor-pointer transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-ui-accent" />
                    {t('pause.options')}
                  </button>
                ) : (
                  <span />
                )}
                {onFeedback && (
                  <button type="button" onClick={onFeedback} className="inline-flex items-center gap-1.5 text-ui-accent cursor-pointer transition-colors">
                    <MessageCircle className="w-3.5 h-3.5" />
                    {t('title.feedback')}
                  </button>
                )}
                {!isPlaytest && onEditSector && (
                  <button
                    type="button"
                    onClick={onEditSector}
                    className="inline-flex items-center gap-1.5 text-ui-accent hover:text-ui-accent cursor-pointer transition-colors"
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
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-ui-veil p-4 pointer-events-auto animate-gp-backdrop-in">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isVictory ? t('end.victory') : t('end.defeat')}
            className="w-full max-w-md rounded-ui bg-ui-panel border p-7 text-center animate-gp-modal-in"
            style={{ borderColor: isVictory ? 'var(--ui-accent)' : 'var(--ui-red)' }}
          >
            <div
              className="text-xs font-mono-tabular uppercase tracking-normal mb-1.5"
              style={{ color: isVictory ? 'var(--ui-accent)' : 'var(--ui-red)' }}
            >
              {encore ? t('end.encore', { n: encore.chapter }) : isVictory ? t('end.victory') : t('end.defeat')}
            </div>
            <h2 className="font-display text-3xl font-bold text-ui-ink tracking-normal mb-2">
              {isVictory ? hud.levelName : t('end.damaged')}
            </h2>
            <p className="text-xs text-ui-dim mb-6">
              {isVictory
                ? t(encore ? 'end.encoreText' : 'end.victoryText')
                : t('end.defeatText')}
            </p>

            {/* 3 Tabular Stat Tiles */}
            <div className="grid grid-cols-3 gap-2.5 mb-6 font-mono-tabular">
              <div className="p-3 rounded-ui bg-ui-card border border-ui-line">
                <div className="text-[10px] text-ui-dim uppercase">{t(encore ? 'hud.deaths' : 'hud.score')}</div>
                <div className="text-lg font-bold text-ui-accent mt-1">{encore ? hud.deaths : hud.score}</div>
              </div>
              <div className="p-3 rounded-ui bg-ui-card border border-ui-line">
                <div className="text-[10px] text-ui-dim uppercase">{t(encore ? 'chapter.record' : 'hud.shards')}</div>
                <div className="text-lg font-bold text-ui-ink mt-1">
                  {encore ? `${Math.round(loadBestScores()[encore.id]?.bestTime ?? hud.elapsedTime)}s` : `${hud.shardsCollected}/${hud.shardsTotal}`}
                </div>
              </div>
              <div className="p-3 rounded-ui bg-ui-card border border-ui-line">
                <div className="text-[10px] text-ui-dim uppercase">{t('hud.time')}</div>
                <div className="text-lg font-bold text-ui-ink mt-1">{Math.round(hud.elapsedTime)}s</div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {isVictory && hasNextLevel && !isPlaytest && (
                <button
                  type="button"
                  data-start="true"
                  onClick={onNextLevel}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-ui bg-ui-accent text-ui-on font-display font-bold text-sm uppercase tracking-normal hover:bg-ui-accent cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                  {t('end.next')}
                </button>
              )}

              <button
                type="button"
                data-start={!isVictory || !hasNextLevel || isPlaytest ? 'true' : undefined}
                onClick={onRestart}
                className={`w-full inline-flex items-center justify-center gap-2 py-3 rounded-ui font-display font-bold text-sm uppercase tracking-normal cursor-pointer ${
                  isVictory && hasNextLevel && !isPlaytest
                    ? 'bg-ui-panel border border-ui-line text-ui-ink hover:border-ui-accent'
                    : 'bg-ui-accent text-ui-on hover:bg-ui-accent'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                {isVictory ? t('end.replay') : worldMapContext ? t('end.resumeBeacon') : t('end.retry')}
              </button>

              <button
                type="button"
                onClick={isPlaytest ? onReturnEditor : onReturnTitle}
                className="w-full py-2.5 rounded-ui bg-ui-panel border border-ui-line text-ui-ink font-display font-semibold text-xs uppercase tracking-normal hover:text-ui-accent cursor-pointer"
              >
                {isPlaytest ? t('end.backToEditor') : t(encore ? 'end.toDressing' : 'end.titleMenu')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
