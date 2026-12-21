import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Gamepad2, Keyboard, Link2, Play, Plus, Shield, Trophy, UserMinus, Users, X } from 'lucide-react';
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

export const MAX_LOCAL_PLAYERS = 8;

export const MP_COLOR_PALETTE: ReadonlyArray<{ hex: string; label: string }> = [
  { hex: '#ff4d5a', label: 'Red' },
  { hex: '#ff9429', label: 'Orange' },
  { hex: '#ffe033', label: 'Yellow' },
  { hex: '#2ee56e', label: 'Green' },
  { hex: '#22e6f0', label: 'Cyan' },
  { hex: '#4f8cff', label: 'Blue' },
  { hex: '#b366ff', label: 'Purple' },
  { hex: '#ff66c4', label: 'Pink' },
  { hex: '#c48a5a', label: 'Brown' },
  { hex: '#f8fafc', label: 'White' },
];

export interface MultiplayerLaunchConfig {
  mode: Exclude<MultiplayerMode, 'none'>;
  slots: PlayerSlotConfig[];
  solidPlayers: boolean;
  chainedPlayers?: boolean;
  chapterIndex: number;
}

interface MultiplayerJoinModalProps {
  chapters: ChapterInfo[];
  initialConfig: MultiplayerLaunchConfig;
  keyboardLayout: KeyboardLayout;
  onStart: (cfg: MultiplayerLaunchConfig) => void;
  onClose: () => void;
  hideChapterPick?: boolean;
  targetLabel?: string;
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

  const cycleColor = (slotIdx: number, hex: string) => {
    setSlots((prev) => prev.map((s, i) => (i === slotIdx ? { ...s, colorHex: hex } : s)));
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

  const canStart = slots.length >= 2 && slots.length <= MAX_LOCAL_PLAYERS;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050814]/92 p-4 pointer-events-auto animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('mp.title')}
        className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-xl bg-[#0d132b] border border-[#4b59a5] shadow-[0_24px_72px_rgba(2,4,14,0.94)] animate-gp-modal-in overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#25305c] shrink-0">
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-[#8affc8]" />
            <div>
              <h2 className="font-display text-xl font-bold tracking-wide text-white">{t('mp.title')}</h2>
              <p className="text-xs text-[#95a8d4]">{t('mp.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-md border border-[#323e73] text-[#c2d2f4] hover:border-[#8affc8] hover:text-white cursor-pointer text-xs uppercase tracking-wider"
          >
            <X className="w-4 h-4" /> {t('settings.close')}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto gp-scroll p-6 space-y-5">
          {/* Mode + Chapter Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg bg-[#090d1f] border border-[#25305c] space-y-2">
              <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#9db0dc]">
                {t('mp.modeLabel')}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMpMode('coop')}
                  className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    mpMode === 'coop'
                      ? 'bg-[#13293f] border-[#8affc8] text-white'
                      : 'bg-[#0e142d] border-[#293464] text-[#9eb1dc] hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#8affc8]">
                    <Users className="w-3.5 h-3.5" /> {t('mp.modeCoop')}
                  </div>
                  <div className="text-[11px] text-[#a9bbe3] mt-1 leading-snug">{t('mp.modeCoopDesc')}</div>
                </button>
                <button
                  type="button"
                  onClick={() => setMpMode('race')}
                  className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    mpMode === 'race'
                      ? 'bg-[#2a1a42] border-[#facc15] text-white'
                      : 'bg-[#0e142d] border-[#293464] text-[#9eb1dc] hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#facc15]">
                    <Trophy className="w-3.5 h-3.5" /> {t('mp.modeRace')}
                  </div>
                  <div className="text-[11px] text-[#a9bbe3] mt-1 leading-snug">{t('mp.modeRaceDesc')}</div>
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-[#090d1f] border border-[#25305c] flex flex-col justify-between gap-3">
              {hideChapterPick ? (
                <div>
                  <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#9db0dc] mb-2">
                    {fr ? 'Zone de test' : 'Test target'}
                  </div>
                  {scopeToggle ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => scopeToggle.onChange('room')}
                        className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                          scopeToggle.value === 'room'
                            ? 'bg-[#13293f] border-[#57d2ff] text-white'
                            : 'bg-[#0e142d] border-[#293464] text-[#9eb1dc] hover:text-white'
                        }`}
                      >
                        <div className="text-xs font-display font-bold uppercase text-[#57d2ff]">
                          {fr ? 'Cette salle' : 'This room'}
                        </div>
                        <div className="text-[10.5px] text-[#a9bbe3] truncate mt-0.5">{scopeToggle.roomName}</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => scopeToggle.onChange('world')}
                        className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                          scopeToggle.value === 'world'
                            ? 'bg-[#0e2629] border-[#8affc8] text-white'
                            : 'bg-[#0e142d] border-[#293464] text-[#9eb1dc] hover:text-white'
                        }`}
                      >
                        <div className="text-xs font-display font-bold uppercase text-[#8affc8]">
                          {fr ? 'Monde continu' : 'Full world'}
                        </div>
                        <div className="text-[10.5px] text-[#a9bbe3] truncate mt-0.5">{scopeToggle.worldName}</div>
                      </button>
                    </div>
                  ) : (
                    <div className="px-3 py-2 rounded-lg bg-[#101733] border border-[#2b3668] text-xs font-display font-bold text-white truncate">
                      {targetLabel || (fr ? 'Niveau personnalisé' : 'Custom level')}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#9db0dc] mb-2">
                    {t('mp.chapterPick')}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {chapters.map((ch) => (
                      <button
                        key={ch.index}
                        type="button"
                        onClick={() => setChapterIndex(ch.index)}
                        title={ch.title || zoneLabel(ch.zone)}
                        className={`px-2.5 py-1.5 rounded text-xs font-mono-tabular font-bold border cursor-pointer ${
                          chapterIndex === ch.index
                            ? 'bg-[#8affc8] border-[#8affc8] text-[#07131e]'
                            : 'bg-[#101733] border-[#2b3668] text-[#c2d2f4] hover:border-[#57d2ff]'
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
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg border text-left cursor-pointer transition-colors ${
                    solidPlayers
                      ? 'bg-[#172840] border-[#57d2ff] text-white'
                      : 'bg-[#0e142d] border-[#293464] text-[#9eb1dc] hover:text-white'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <Shield className={`w-4 h-4 mt-0.5 shrink-0 ${solidPlayers ? 'text-[#57d2ff]' : 'text-[#6c7fae]'}`} />
                    <div>
                      <div className="text-xs font-display font-bold">{t('mp.solidPlayers')}</div>
                      <div className="text-[10.5px] text-[#8ea1cf]">{t('mp.solidHint')}</div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono-tabular font-bold uppercase ${
                      solidPlayers ? 'bg-[#57d2ff] text-[#07131e]' : 'bg-[#161e3d] text-[#8ea1cf]'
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
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg border text-left cursor-pointer transition-colors ${
                    chainedPlayers
                      ? 'bg-[#2a2210] border-[#facc15] text-white'
                      : 'bg-[#0e142d] border-[#293464] text-[#9eb1dc] hover:text-white'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <Link2 className={`w-4 h-4 mt-0.5 shrink-0 ${chainedPlayers ? 'text-[#facc15]' : 'text-[#6c7fae]'}`} />
                    <div>
                      <div className="text-xs font-display font-bold">{t('mp.chainedPlayers')}</div>
                      <div className="text-[10.5px] text-[#8ea1cf]">{t('mp.chainedHint')}</div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono-tabular font-bold uppercase ${
                      chainedPlayers ? 'bg-[#facc15] text-[#07131e]' : 'bg-[#161e3d] text-[#8ea1cf]'
                    }`}
                  >
                    {t(chainedPlayers ? 'settings.on' : 'settings.off')}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* 8 Player Slots Grid (2x4 on desktop) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: MAX_LOCAL_PLAYERS }, (_, idx) => {
              const slot = slots[idx];
              if (!slot) {
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-dashed border-[#2b376b] bg-[#080c1c] p-3.5 flex flex-col justify-between min-h-[168px]"
                  >
                    <div>
                      <div className="text-xs font-mono-tabular uppercase tracking-widest text-[#5d6fa3]">
                        P{idx + 1} · {t('mp.emptySlot')}
                      </div>
                      <p className="text-[11px] text-[#7f90bd] mt-1.5 leading-relaxed">{t('mp.joinHint')}</p>
                    </div>
                    <div className="flex flex-col gap-1.5 mt-2.5">
                      {!hasKbdP1 && (
                        <button
                          type="button"
                          onClick={() => addKbdSlot('kbd_p1')}
                          className="w-full py-1.5 px-2.5 rounded bg-[#141e40] border border-[#3e4c8a] text-xs font-mono-tabular text-[#8affc8] hover:border-[#8affc8] cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> {t('mp.addKbdP1')}
                        </button>
                      )}
                      {!hasKbdP2 && (
                        <button
                          type="button"
                          onClick={() => addKbdSlot('kbd_p2')}
                          className="w-full py-1.5 px-2.5 rounded bg-[#141e40] border border-[#3e4c8a] text-xs font-mono-tabular text-[#57d2ff] hover:border-[#57d2ff] cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> {t('mp.addKbdP2')}
                        </button>
                      )}
                      {unassignedPads.map((pad) => (
                        <button
                          key={pad.padIndex}
                          type="button"
                          onClick={() => addPadSlot(pad.padIndex)}
                          className="w-full py-1.5 px-2.5 rounded bg-[#141e40] border border-[#38f9d7]/60 text-xs font-mono-tabular text-[#38f9d7] hover:border-[#38f9d7] cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <Gamepad2 className="w-3.5 h-3.5" /> {t('mp.addPad', { n: pad.padIndex + 1 })}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={idx}
                  className="rounded-xl border p-3.5 bg-[#0b1129] flex flex-col justify-between min-h-[168px]"
                  style={{ borderColor: slot.colorHex }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className="px-2 py-0.5 rounded text-xs font-mono-tabular font-bold text-[#07131e]"
                        style={{ backgroundColor: slot.colorHex }}
                      >
                        P{idx + 1} · {t('mp.slotTitle', { n: idx + 1 })}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeSlot(idx)}
                        className="p-1 rounded border border-[#323e73] text-[#c2d2f4] hover:border-[#ff4b6e] hover:text-[#ff4b6e] cursor-pointer"
                        title={t('mp.remove')}
                        aria-label={t('mp.remove')}
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1 mt-2">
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
                            className={`px-2 py-1 rounded text-[10.5px] font-mono-tabular font-bold border inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                              selected
                                ? 'text-[#07131e] border-transparent'
                                : 'bg-[#101733] border-[#263260] text-[#9cb0dc] hover:border-[#8affc8] hover:text-white'
                            }`}
                            style={selected ? { backgroundColor: slot.colorHex } : undefined}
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
                    <div className="text-[10px] text-[#7f93c4] mt-1.5 leading-snug">{inputLabel(slot)}</div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#1e2853]">
                    <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#8ea1cf] mb-1.5">
                      {t('mp.colorLabel')}
                    </div>
                    <div className="grid grid-cols-5 gap-2 place-items-center">
                      {MP_COLOR_PALETTE.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => cycleColor(idx, c.hex)}
                          aria-label={c.label}
                          title={c.label}
                          className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                            slot.colorHex === c.hex ? 'scale-110 ring-2 ring-white' : 'opacity-80 hover:opacity-100 hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#090d1f] border-t border-[#25305c] shrink-0">
          <div className="text-xs text-[#9eb1dc] font-mono-tabular">
            {canStart ? t('mp.leaveHint') : t('mp.needTwo')}
          </div>
          <div className="flex items-center gap-2.5">
            {slots.length >= 2 && (
              <button
                type="button"
                data-lobby-swap="0-1"
                onClick={() => swapPair(0, 1)}
                className="h-10 px-3 rounded-lg bg-[#14224a] border border-[#4f6ac4] text-[#9be8ff] text-xs font-display font-semibold uppercase tracking-wider hover:border-[#8affc8] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" /> {t('pause.mpSwapBtn', { a: 1, b: 2 })}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg bg-[#141a36] border border-[#323e73] text-[#c5d4f5] text-xs font-display font-semibold uppercase tracking-wider hover:text-white cursor-pointer"
            >
              {t('common.back')}
            </button>
            <button
              type="button"
              data-start="true"
              disabled={!canStart}
              onClick={() => canStart && onStart({ mode: mpMode, slots, solidPlayers, chainedPlayers, chapterIndex })}
              className={`h-10 px-5 rounded-lg inline-flex items-center gap-2 font-display font-bold text-sm uppercase tracking-wider transition-all ${
                canStart
                  ? 'bg-[#8affc8] text-[#07131e] hover:bg-[#a6ffd6] cursor-pointer shadow-[0_8px_24px_rgba(138,255,200,0.28)]'
                  : 'bg-[#1a2244] text-[#6474a5] cursor-not-allowed'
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
