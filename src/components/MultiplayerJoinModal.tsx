import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Gamepad2, Globe, Keyboard, Link2, Play, Shield, Trophy, UserMinus, Users, X } from 'lucide-react';
import {
  KeyboardLayout,
  assignPlayerInputDevice,
  deviceKey,
  listInputDeviceChoices,
  pollAllBrowserGamepads,
  swapPlayerInputDevices,
  type InputDeviceChoice,
  type MultiGamepadPollResult,
} from '../game/controls';
import { t, useLang, zoneLabel } from '../game/i18n';
import type { ChapterInfo } from '../game/chapterStats';
import type { MultiplayerMode, PlayerSlotConfig } from '../game/types';
import { campaignStyle, type GameStyle } from '../game/style';
import { castOf, PLAYER_COLOURS } from '../game/renderer/players';
import { groundOf } from '../game/renderer/playerFigures';
import { ColourPicker, PlayerFigure } from './PlayerToken';

export const MAX_LOCAL_PLAYERS = 8;

export const MP_COLOR_PALETTE = PLAYER_COLOURS;

export interface MultiplayerLaunchConfig {
  mode: Exclude<MultiplayerMode, 'none'>;
  slots: PlayerSlotConfig[];
  solidPlayers: boolean;
  chainedPlayers?: boolean;
  chapterIndex: number;
  /** Go on with the game where it stands, instead of starting a chapter. */
  here?: boolean;
}

/** Where the game stands: the room, and how to call the place. */
export interface HerePlace {
  roomId: string;
  look: GameStyle;
  name: string;
}

interface MultiplayerJoinModalProps {
  chapters: ChapterInfo[];
  initialConfig: MultiplayerLaunchConfig;
  keyboardLayout: KeyboardLayout;
  onStart: (cfg: MultiplayerLaunchConfig) => void;
  onClose: () => void;
  hideChapterPick?: boolean;
  targetLabel?: string;
  /** The game under way, which several players can take up from where it is. */
  here?: HerePlace | null;
  /** Friends who are not in the room: the online lobby. */
  onOnline?: () => void;
  /** The look of the room to play, when it is not a chapter of the story. */
  look?: GameStyle;
  scopeToggle?: {
    value: 'room' | 'world';
    onChange: (next: 'room' | 'world') => void;
    roomName: string;
    worldName: string;
  };
}

export const MultiplayerJoinModal: React.FC<MultiplayerJoinModalProps> = ({
  chapters,
  initialConfig,
  keyboardLayout,
  onStart,
  onClose,
  hideChapterPick = false,
  targetLabel,
  here = null,
  onOnline,
  look: roomLook,
  scopeToggle,
}) => {
  const lang = useLang();
  const fr = lang === 'fr';
  const [mpMode, setMpMode] = useState<'coop' | 'race'>(initialConfig.mode);
  const [slots, setSlots] = useState<PlayerSlotConfig[]>(() =>
    initialConfig.slots.length >= 2
      ? initialConfig.slots
      : [
          { index: 0, colorHex: MP_COLOR_PALETTE[0].hex, inputKind: 'kbd_p1' },
          { index: 1, colorHex: MP_COLOR_PALETTE[1].hex, inputKind: 'kbd_p2' },
        ]
  );
  const [solidPlayers, setSolidPlayers] = useState<boolean>(initialConfig.solidPlayers);
  const [chainedPlayers, setChainedPlayers] = useState<boolean>(Boolean(initialConfig.chainedPlayers));
  const [chapterIndex, setChapterIndex] = useState<number>(initialConfig.chapterIndex || 1);
  const [fromHere, setFromHere] = useState<boolean>(Boolean(here));
  const [connectedPads, setConnectedPads] = useState<MultiGamepadPollResult[]>([]);
  const prevButtonsRef = useRef<Record<number, boolean[]>>({});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const reindex = (list: PlayerSlotConfig[]): PlayerSlotConfig[] =>
    list.map((s, idx) => ({ ...s, index: idx }));

  const firstUnusedColor = (current: PlayerSlotConfig[]): string => {
    const used = new Set(current.map((s) => s.colorHex));
    return MP_COLOR_PALETTE.find((c) => !used.has(c.hex))?.hex ?? MP_COLOR_PALETTE[current.length % MP_COLOR_PALETTE.length].hex;
  };

  // Poll all connected gamepads so pressing A joins a free slot and pressing B leaves that gamepad's slot.
  useEffect(() => {
    let raf = 0;
    const poll = () => {
      const pads = pollAllBrowserGamepads(prevButtonsRef.current, 'precision');
      const nextMap: Record<number, boolean[]> = {};
      for (const p of pads) nextMap[p.padIndex] = p.nextButtons;
      prevButtonsRef.current = nextMap;
      setConnectedPads(pads);

      for (const p of pads) {
        if (p.edges.confirm) {
          setSlots((prev) => {
            if (prev.some((s) => s.inputKind === 'pad' && s.padIndex === p.padIndex)) return prev;
            if (prev.length >= MAX_LOCAL_PLAYERS) return prev;
            return reindex([
              ...prev,
              {
                index: prev.length,
                colorHex: firstUnusedColor(prev),
                inputKind: 'pad',
                padIndex: p.padIndex,
              },
            ]);
          });
        } else if (p.edges.back) {
          setSlots((prev) => {
            const idx = prev.findIndex((s) => s.inputKind === 'pad' && s.padIndex === p.padIndex);
            if (idx < 0) return prev;
            return reindex(prev.filter((_, i) => i !== idx));
          });
        }
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, []);

  const hasKbdP1 = slots.some((s) => s.inputKind === 'kbd_p1');
  const hasKbdP2 = slots.some((s) => s.inputKind === 'kbd_p2');
  const unassignedPads = connectedPads.filter(
    (pad) => !slots.some((s) => s.inputKind === 'pad' && s.padIndex === pad.padIndex)
  );

  const addKbdSlot = (kind: 'kbd_p1' | 'kbd_p2') => {
    setSlots((prev) => {
      if (prev.length >= MAX_LOCAL_PLAYERS || prev.some((s) => s.inputKind === kind)) return prev;
      return reindex([...prev, { index: prev.length, colorHex: firstUnusedColor(prev), inputKind: kind }]);
    });
  };

  const addPadSlot = (padIndex: number) => {
    setSlots((prev) => {
      if (prev.length >= MAX_LOCAL_PLAYERS || prev.some((s) => s.inputKind === 'pad' && s.padIndex === padIndex)) return prev;
      return reindex([
        ...prev,
        { index: prev.length, colorHex: firstUnusedColor(prev), inputKind: 'pad', padIndex },
      ]);
    });
  };

  const removeSlot = (slotIdx: number) => {
    setSlots((prev) => reindex(prev.filter((_, i) => i !== slotIdx)));
  };

  // Taking somebody's colour gives her yours: two players never look alike.
  const cycleColor = (slotIdx: number, hex: string) => {
    setSlots((prev) => prev.map((s, i) => (i === slotIdx ? { ...s, colorHex: hex } : s.colorHex === hex ? { ...s, colorHex: prev[slotIdx].colorHex } : s)));
  };

  const assignDevice = (slotIdx: number, target: InputDeviceChoice) => {
    setSlots((prev) => reindex(assignPlayerInputDevice(prev, slotIdx, target)));
  };

  const swapPair = (idxA: number, idxB: number) => {
    setSlots((prev) => reindex(swapPlayerInputDevices(prev, idxA, idxB)));
  };

  const connectedPadIndices = connectedPads.map((p) => p.padIndex);
  const deviceChoices = listInputDeviceChoices(slots, connectedPadIndices);
  const moveHint = keyboardLayout === 'azerty' ? 'ZQSD' : 'WASD';
  const shortDeviceLabel = (c: InputDeviceChoice) =>
    c.kind === 'kbd_p1'
      ? t('pause.mpDeviceKbdP1', { move: moveHint })
      : c.kind === 'kbd_p2'
        ? t('pause.mpDeviceKbdP2')
        : t('pause.mpDevicePad', { n: c.padIndex + 1 });

  const inputLabel = (s: PlayerSlotConfig): string => {
    if (s.inputKind === 'kbd_p1') {
      return t('mp.input.kbdP1', { move: keyboardLayout === 'azerty' ? 'ZQSD' : 'WASD' });
    }
    if (s.inputKind === 'kbd_p2') return t('mp.input.kbdP2');
    if (s.inputKind === 'pad') return t('mp.input.pad', { n: (s.padIndex ?? 0) + 1 });
    return t('mp.input.kbdSolo');
  };

  // Everybody is shown as she will be drawn in the chapter chosen above.
  const goesOn = Boolean(here) && fromHere;
  const chapter = hideChapterPick || goesOn ? null : chapters.find((c) => c.index === chapterIndex);
  const look = (chapter && campaignStyle(chapter.firstRoomId)) ?? (goesOn ? here?.look : roomLook) ?? 'neon';
  const ground = groundOf(look, chapter ? { id: chapter.firstRoomId, zone: chapter.zone } : null);
  const cast = castOf(look, slots.map((s, i) => ({ slot: i, colorHex: s.colorHex })));
  const taken = new Map(slots.map((s, i) => [s.colorHex, i]));

  const canStart = slots.length >= 2 && slots.length <= MAX_LOCAL_PLAYERS;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ui-veil p-4 pointer-events-auto animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('mp.title')}
        className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-ui bg-ui-panel border border-ui-line animate-gp-modal-in overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-ui-line shrink-0">
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-ui-accent" />
            <div>
              <h2 className="font-display text-xl font-bold tracking-normal text-ui-ink">{t('mp.title')}</h2>
              <p className="text-xs text-ui-dim">{t('mp.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-ui border border-ui-line text-ui-ink hover:border-ui-accent hover:text-ui-accent cursor-pointer text-xs uppercase tracking-normal"
          >
            <X className="w-4 h-4" /> {t('settings.close')}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto gp-scroll p-6 space-y-5">
          {/* 8 Player Slots Grid (2x4 on desktop) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: MAX_LOCAL_PLAYERS }, (_, idx) => {
              const slot = slots[idx];
              // Only the next free seat offers its buttons: the others would repeat them.
              if (!slot && idx > slots.length)
                return (
                  <div key={idx} className="rounded-ui border border-dashed border-ui-line bg-ui-card p-3 text-xs font-mono-tabular text-ui-dim">
                    P{idx + 1} · {t('mp.emptySlot')}
                  </div>
                );
              if (!slot) {
                return (
                  <div
                    key={idx}
                    className="rounded-ui border border-dashed border-ui-line bg-ui-card p-3 flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-xs font-mono-tabular uppercase tracking-normal text-ui-dim">
                        P{idx + 1} · {t('mp.emptySlot')}
                      </div>
                      <p className="text-[11px] text-ui-dim mt-1.5 leading-relaxed">{t('mp.joinHint')}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {!hasKbdP1 && (
                        <button
                          type="button"
                          onClick={() => addKbdSlot('kbd_p1')}
                          className="grow py-1.5 px-2.5 rounded-ui bg-ui-panel border border-ui-line text-xs font-mono-tabular text-ui-accent hover:border-ui-accent cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <Keyboard className="w-3.5 h-3.5" /> {t('mp.addKbdP1')}
                        </button>
                      )}
                      {!hasKbdP2 && (
                        <button
                          type="button"
                          onClick={() => addKbdSlot('kbd_p2')}
                          className="grow py-1.5 px-2.5 rounded-ui bg-ui-panel border border-ui-line text-xs font-mono-tabular text-ui-dim hover:border-ui-accent cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <Keyboard className="w-3.5 h-3.5" /> {t('mp.addKbdP2')}
                        </button>
                      )}
                      {unassignedPads.map((pad) => (
                        <button
                          key={pad.padIndex}
                          type="button"
                          onClick={() => addPadSlot(pad.padIndex)}
                          className="grow py-1.5 px-2.5 rounded-ui bg-ui-panel border border-ui-accent text-xs font-mono-tabular text-ui-accent hover:border-ui-accent cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <Gamepad2 className="w-3.5 h-3.5" /> {t('mp.addPad', { n: pad.padIndex + 1 })}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }

              const mark = cast.get(idx)!;
              return (
                <div
                  key={idx}
                  className="rounded-ui border border-ui-line p-3 bg-ui-card flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-sm font-display font-bold text-ui-ink">{t('mp.slotTitle', { n: idx + 1 })}</span>
                      <button
                        type="button"
                        onClick={() => removeSlot(idx)}
                        className="p-1 rounded-ui border border-ui-line text-ui-ink hover:border-ui-red hover:text-ui-accent cursor-pointer"
                        title={t('mp.remove')}
                        aria-label={t('mp.remove')}
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="rounded-ui shrink-0" style={{ backgroundColor: ground }}>
                        <PlayerFigure look={look} mark={mark} w={72} h={84} />
                      </div>
                      <div className="flex-1" role="group" aria-label={t('mp.colorLabel')}>
                        <ColourPicker look={look} value={slot.colorHex} onPick={(hex) => cycleColor(idx, hex)} taken={taken} small />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1 mt-2.5">
                      {deviceChoices.map((c) => {
                        const k = deviceKey(c);
                        const selected = deviceKey(slot) === k;
                        const chipText =
                          c.kind === 'kbd_p1'
                            ? moveHint
                            : c.kind === 'kbd_p2'
                              ? (fr ? 'Flèches' : 'Arrows')
                              : `Pad ${c.padIndex + 1}`;
                        return (
                          <button
                            key={k}
                            type="button"
                            data-lobby-slot={idx}
                            data-lobby-device={k}
                            onClick={() => assignDevice(idx, c)}
                            aria-pressed={selected}
                            title={shortDeviceLabel(c)}
                            className={`px-1.5 py-1 rounded-ui text-[10.5px] font-mono-tabular font-bold border inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                              selected
                                ? 'border-transparent'
                                : 'bg-ui-panel border-ui-line text-ui-dim hover:border-ui-accent hover:text-ui-accent'
                            }`}
                            style={selected ? { backgroundColor: mark.ink, color: mark.on } : undefined}
                          >
                            {c.kind === 'pad' ? (
                              <Gamepad2 className="w-3 h-3 shrink-0" />
                            ) : (
                              <Keyboard className="w-3 h-3 shrink-0" />
                            )}
                            {chipText}
                          </button>
                        );
                      })}
                    </div>
                    <div className="text-[10px] text-ui-dim mt-1.5 leading-snug">{inputLabel(slot)}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mode + Chapter Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-ui bg-ui-card border border-ui-line space-y-2">
              <div className="text-[11px] font-mono-tabular uppercase tracking-normal text-ui-dim">
                {t('mp.modeLabel')}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMpMode('coop')}
                  className={`p-2.5 rounded-ui border text-left transition-colors cursor-pointer ${
                    mpMode === 'coop'
                      ? 'bg-ui-panel border-ui-accent text-ui-ink'
                      : 'bg-ui-panel border-ui-line text-ui-dim hover:text-ui-accent'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-normal text-ui-accent">
                    <Users className="w-3.5 h-3.5" /> {t('mp.modeCoop')}
                  </div>
                  <div className="text-[11px] text-ui-dim mt-1 leading-snug">{t('mp.modeCoopDesc')}</div>
                </button>
                <button
                  type="button"
                  onClick={() => setMpMode('race')}
                  className={`p-2.5 rounded-ui border text-left transition-colors cursor-pointer ${
                    mpMode === 'race'
                      ? 'bg-ui-panel border-ui-line text-ui-ink'
                      : 'bg-ui-panel border-ui-line text-ui-dim hover:text-ui-accent'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-normal text-ui-ink">
                    <Trophy className="w-3.5 h-3.5" /> {t('mp.modeRace')}
                  </div>
                  <div className="text-[11px] text-ui-dim mt-1 leading-snug">{t('mp.modeRaceDesc')}</div>
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-ui bg-ui-card border border-ui-line flex flex-col justify-between gap-3">
              {hideChapterPick ? (
                <div>
                  <div className="text-[11px] font-mono-tabular uppercase tracking-normal text-ui-dim mb-2">
                    {fr ? 'Où jouer ?' : 'Play where?'}
                  </div>
                  {scopeToggle ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => scopeToggle.onChange('room')}
                        className={`p-2 rounded-ui border text-left cursor-pointer transition-colors ${
                          scopeToggle.value === 'room'
                            ? 'bg-ui-panel border-ui-accent text-ui-ink'
                            : 'bg-ui-panel border-ui-line text-ui-dim hover:text-ui-accent'
                        }`}
                      >
                        <div className="text-xs font-display font-bold uppercase text-ui-dim">
                          {fr ? 'Cette salle seule' : 'This room alone'}
                        </div>
                        <div className="text-[10.5px] text-ui-dim truncate mt-0.5">{scopeToggle.roomName}</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => scopeToggle.onChange('world')}
                        className={`p-2 rounded-ui border text-left cursor-pointer transition-colors ${
                          scopeToggle.value === 'world'
                            ? 'bg-ui-panel border-ui-accent text-ui-ink'
                            : 'bg-ui-panel border-ui-line text-ui-dim hover:text-ui-accent'
                        }`}
                      >
                        <div className="text-xs font-display font-bold uppercase text-ui-accent">
                          {fr ? 'Le monde, dès cette salle' : 'The world, from this room'}
                        </div>
                        <div className="text-[10.5px] text-ui-dim truncate mt-0.5">{scopeToggle.worldName}</div>
                      </button>
                    </div>
                  ) : (
                    <div className="px-3 py-2 rounded-ui bg-ui-panel border border-ui-line text-xs font-display font-bold text-ui-ink truncate">
                      {targetLabel || (fr ? 'Niveau personnalisé' : 'Custom level')}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <div className="text-[11px] font-mono-tabular uppercase tracking-normal text-ui-dim mb-2">
                    {t(here ? 'mp.where' : 'mp.chapterPick')}
                  </div>
                  {here && (
                    <button
                      type="button"
                      onClick={() => setFromHere(true)}
                      aria-pressed={goesOn}
                      className={`w-full px-3 py-2.5 mb-2 rounded-ui border text-left cursor-pointer ${
                        goesOn ? 'bg-ui-accent border-ui-accent text-ui-on' : 'bg-ui-panel border-ui-line text-ui-ink hover:border-ui-accent'
                      }`}
                    >
                      <div className="text-sm font-display font-bold">{t('mp.here')}</div>
                      <div className="text-xs mt-0.5">{here.name}</div>
                    </button>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {chapters.map((ch) => (
                      <button
                        key={ch.index}
                        type="button"
                        onClick={() => {
                          setChapterIndex(ch.index);
                          setFromHere(false);
                        }}
                        title={ch.title || zoneLabel(ch.zone)}
                        className={`px-2.5 py-1.5 rounded-ui text-xs font-mono-tabular font-bold border cursor-pointer ${
                          !goesOn && chapterIndex === ch.index
                            ? 'bg-ui-accent border-ui-accent text-ui-on'
                            : 'bg-ui-panel border-ui-line text-ui-ink hover:border-ui-accent'
                        }`}
                      >
                        Ch.{ch.index} · {ch.title || zoneLabel(ch.zone)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setSolidPlayers((v) => !v)}
                  aria-pressed={solidPlayers}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-ui border text-left cursor-pointer transition-colors ${
                    solidPlayers
                      ? 'bg-ui-panel border-ui-accent text-ui-ink'
                      : 'bg-ui-panel border-ui-line text-ui-dim hover:text-ui-accent'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <Shield className={`w-4 h-4 mt-0.5 shrink-0 ${solidPlayers ? 'text-ui-dim' : 'text-ui-dim'}`} />
                    <div>
                      <div className="text-xs font-display font-bold">{t('mp.solidPlayers')}</div>
                      <div className="text-[10.5px] text-ui-dim">{t('mp.solidHint')}</div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-ui text-[10px] font-mono-tabular font-bold uppercase ${
                      solidPlayers ? 'bg-ui-accent text-ui-on' : 'bg-ui-panel text-ui-dim'
                    }`}
                  >
                    {t(solidPlayers ? 'settings.on' : 'settings.off')}
                  </span>
                </button>

                <button
                  type="button"
                  data-chained-toggle="true"
                  onClick={() => setChainedPlayers((v) => !v)}
                  aria-pressed={chainedPlayers}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-ui border text-left cursor-pointer transition-colors ${
                    chainedPlayers
                      ? 'bg-ui-panel border-ui-line text-ui-ink'
                      : 'bg-ui-panel border-ui-line text-ui-dim hover:text-ui-accent'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <Link2 className={`w-4 h-4 mt-0.5 shrink-0 ${chainedPlayers ? 'text-ui-ink' : 'text-ui-dim'}`} />
                    <div>
                      <div className="text-xs font-display font-bold">{t('mp.chainedPlayers')}</div>
                      <div className="text-[10.5px] text-ui-dim">{t('mp.chainedHint')}</div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-ui text-[10px] font-mono-tabular font-bold uppercase ${
                      chainedPlayers ? 'bg-ui-solid text-ui-on' : 'bg-ui-panel text-ui-dim'
                    }`}
                  >
                    {t(chainedPlayers ? 'settings.on' : 'settings.off')}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-ui-card border-t border-ui-line shrink-0">
          <div className="text-xs text-ui-dim font-mono-tabular">
            {canStart ? t('mp.leaveHint') : t('mp.needTwo')}
          </div>
          <div className="flex items-center gap-2.5">
            {slots.length >= 2 && (
              <button
                type="button"
                data-lobby-swap="0-1"
                onClick={() => swapPair(0, 1)}
                className="h-10 px-3 rounded-ui bg-ui-panel border border-ui-line text-ui-ink text-xs font-display font-semibold uppercase tracking-normal hover:border-ui-accent hover:text-ui-accent inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" /> {t('pause.mpSwapBtn', { a: 1, b: 2 })}
              </button>
            )}
            {onOnline && (
              <button
                type="button"
                onClick={onOnline}
                className="h-10 px-4 rounded-ui bg-ui-panel border border-ui-line text-ui-ink text-xs font-display font-semibold tracking-normal hover:border-ui-accent hover:text-ui-accent inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" /> {t('mp.withOnline')}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-ui bg-ui-panel border border-ui-line text-ui-ink text-xs font-display font-semibold uppercase tracking-normal hover:text-ui-accent cursor-pointer"
            >
              {t('common.back')}
            </button>
            <button
              type="button"
              data-start="true"
              disabled={!canStart}
              onClick={() => canStart && onStart({ mode: mpMode, slots, solidPlayers, chainedPlayers, chapterIndex, here: goesOn })}
              className={`h-10 px-5 rounded-ui inline-flex items-center gap-2 font-display font-bold text-sm uppercase tracking-normal transition-all ${
                canStart
                  ? 'bg-ui-accent text-ui-on hover:bg-ui-accent cursor-pointer'
                  : 'bg-ui-panel text-ui-dim cursor-not-allowed'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              {t(mpMode === 'race' ? 'mp.startRace' : 'mp.startCoop', { n: slots.length })}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
