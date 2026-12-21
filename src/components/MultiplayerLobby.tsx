// The multiplayer lobby: players join with their controller or a half of the keyboard, pick co-op or race,
// a chapter (or the editor's room), and start. See game/multiplayer/session.ts for the rules.
import React, { useEffect, useRef, useState } from 'react';
import { Gamepad2, Keyboard, Play, Users, X } from 'lucide-react';
import { evaluateGamepadSnapshot } from '../game/controls';
import { t, useLang } from '../game/i18n';
import { KEYBOARD_HELP, isPad, padIndexOf, type DeviceId } from '../game/multiplayer/devices';
import { MAX_PLAYERS, PLAYER_COLORS, type MultiMode } from '../game/multiplayer/session';

export interface LobbyChapter {
  index: number;
  title: string;
  unlocked: boolean;
}

export interface LobbyStart {
  devices: DeviceId[];
  mode: MultiMode;
  /** Null when the lobby was opened for one room (from the editor). */
  chapterIndex: number | null;
}

interface Props {
  /** The chapters to pick from, or null when the room is already chosen (roomLabel). */
  chapters: LobbyChapter[] | null;
  initialChapter?: number | null;
  roomLabel?: string;
  onStart: (cfg: LobbyStart) => void;
  onClose: () => void;
}

/** With one keyboard player, the whole keyboard is theirs. */
export function finalDevices(devices: DeviceId[]): DeviceId[] {
  const kbds = devices.filter((d) => !isPad(d));
  return kbds.length === 1 ? devices.map((d) => (isPad(d) ? d : 'kbd')) : devices;
}

function deviceLabel(d: DeviceId): string {
  if (d === 'kbd') return t('mp.kbd');
  if (d === 'kbdL') return t('mp.kbdL');
  if (d === 'kbdR') return t('mp.kbdR');
  return t('mp.pad', { n: padIndexOf(d) + 1 });
}

export const MultiplayerLobby: React.FC<Props> = ({ chapters, initialChapter, roomLabel, onStart, onClose }) => {
  const lang = useLang();
  const [devices, setDevices] = useState<DeviceId[]>([]);
  const [mode, setMode] = useState<MultiMode>('coop');
  const unlocked = chapters?.filter((c) => c.unlocked) ?? [];
  const [chapterIndex, setChapterIndex] = useState<number | null>(
    chapters ? (initialChapter && unlocked.some((c) => c.index === initialChapter) ? initialChapter : unlocked[0]?.index ?? null) : null
  );
  const [warn, setWarn] = useState(false);

  // The latest state for the input loop (keyboard and controller handlers live outside React's renders).
  const live = useRef({ devices, mode, chapterIndex });
  live.current = { devices, mode, chapterIndex };

  const start = () => {
    const cur = live.current;
    if (cur.devices.length < 2) {
      setWarn(true);
      return;
    }
    onStart({ devices: finalDevices(cur.devices), mode: cur.mode, chapterIndex: cur.chapterIndex });
  };
  const startRef = useRef(start);
  startRef.current = start;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const join = (d: DeviceId) =>
    setDevices((cur) => (cur.includes(d) || cur.length >= MAX_PLAYERS ? cur : [...cur, d]));
  const leave = (d: DeviceId) => setDevices((cur) => cur.filter((x) => x !== d));
  const toggleMode = () => setMode((m) => (m === 'coop' ? 'race' : 'coop'));
  const stepChapter = (dir: number) =>
    setChapterIndex((cur) => {
      if (cur === null || unlocked.length === 0) return cur;
      const i = unlocked.findIndex((c) => c.index === cur);
      return unlocked[(i + dir + unlocked.length) % unlocked.length].index;
    });
  const stepChapterRef = useRef(stepChapter);
  stepChapterRef.current = stepChapter;

  // Keyboard: Space and K join a half each, Backspace takes the last keyboard player out.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const used = ['Space', 'KeyK', 'Backspace', 'Enter', 'NumpadEnter', 'Tab', 'Escape', 'PageUp', 'PageDown'];
      if (!used.includes(e.code)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Space') join('kbdL');
      else if (e.code === 'KeyK') join('kbdR');
      else if (e.code === 'Backspace') {
        const kb = [...live.current.devices].reverse().find((d) => !isPad(d));
        if (kb) leave(kb);
      } else if (e.code === 'Enter' || e.code === 'NumpadEnter') startRef.current();
      else if (e.code === 'Tab') toggleMode();
      else if (e.code === 'PageUp') stepChapterRef.current(-1);
      else if (e.code === 'PageDown') stepChapterRef.current(1);
      else if (e.code === 'Escape') closeRef.current();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  // Controllers: A joins, B leaves, Y switches the mode, LB / RB the chapter, Start starts.
  useEffect(() => {
    const prev = new Map<number, boolean[]>();
    let raf = 0;
    const poll = () => {
      const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
      for (let i = 0; i < pads.length; i++) {
        const pad = pads[i];
        if (!pad) continue;
        const before = prev.get(i);
        const res = evaluateGamepadSnapshot(pad, before ?? [], 'precision');
        prev.set(i, res.nextButtons);
        if (!before) continue; // the first look only learns what is already held
        const pressed = (b: number) => res.nextButtons[b] && !before[b];
        const id = `pad${i}` as DeviceId;
        if (pressed(0)) join(id);
        if (pressed(1)) {
          if (live.current.devices.includes(id)) leave(id);
          else if (live.current.devices.length === 0) closeRef.current();
        }
        if (pressed(3)) toggleMode();
        if (pressed(4)) stepChapterRef.current(-1);
        if (pressed(5)) stepChapterRef.current(1);
        if (pressed(9)) startRef.current();
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (devices.length >= 2) setWarn(false);
  }, [devices.length]);

  const chapter = chapters?.find((c) => c.index === chapterIndex) ?? null;
  const kbdCount = devices.filter((d) => !isPad(d)).length;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#050816]/80 backdrop-blur-sm p-4" role="dialog" aria-label={t('mp.title')} data-lang={lang}>
      <div className="w-full max-w-3xl rounded-2xl border border-[#2a3770] bg-[#0a1027] shadow-[0_24px_80px_rgba(0,0,0,0.6)] p-6 text-[#edf6ff]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-2xl tracking-wider uppercase flex items-center gap-2">
              <Users className="w-6 h-6 text-[#38f9d7]" />
              {t('mp.title')}
            </h2>
            <p className="text-sm text-[#93a4d1] mt-1">{t('mp.sub')}</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-[#161e3d] cursor-pointer" aria-label={t('common.back')}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-4 text-sm text-[#c2d2f4]">{t('mp.join')}</p>
        <p className="text-xs text-[#7183b4]">{t('mp.leave')}</p>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: MAX_PLAYERS }, (_, i) => {
            const d = devices[i];
            const color = PLAYER_COLORS[i];
            const shown: DeviceId | undefined = d && kbdCount === 1 && !isPad(d) ? 'kbd' : d;
            return (
              <div
                key={i}
                className="rounded-xl border p-3 h-24 flex flex-col justify-between"
                style={{ borderColor: d ? color : '#1e2853', background: d ? `${color}14` : '#080c1c' }}
              >
                <span className="font-mono-tabular text-sm font-bold" style={{ color: d ? color : '#5a6896' }}>
                  {t('mp.player', { n: i + 1 })}
                </span>
                {shown ? (
                  <span className="text-xs text-[#dfe8ff] flex items-start gap-1.5">
                    {isPad(shown) ? <Gamepad2 className="w-4 h-4 shrink-0" /> : <Keyboard className="w-4 h-4 shrink-0" />}
                    <span>
                      {deviceLabel(shown)}
                      {!isPad(shown) && (
                        <span className="block text-[10px] text-[#93a4d1] leading-tight">{KEYBOARD_HELP[shown as 'kbd' | 'kbdL' | 'kbdR'][lang]}</span>
                      )}
                    </span>
                  </span>
                ) : (
                  <span className="text-xs text-[#5a6896]">{t('mp.empty')}</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-5 grid sm:grid-cols-2 gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-[#7183b4] mb-1.5">{t('mp.mode')}</div>
            <div className="flex gap-2">
              {(['coop', 'race'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`flex-1 h-10 rounded-lg font-display font-semibold text-sm uppercase tracking-wider cursor-pointer border ${
                    mode === m ? 'bg-[#8affc8] text-[#07131e] border-[#8affc8]' : 'bg-[#111936] border-[#323e73] text-[#c2d2f4] hover:border-[#8affc8]'
                  }`}
                >
                  {t(m === 'coop' ? 'mp.coop' : 'mp.race')}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#93a4d1] mt-1.5">{t(mode === 'coop' ? 'mp.coopHelp' : 'mp.raceHelp')}</p>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-[#7183b4] mb-1.5">{t('mp.chapter')}</div>
            {chapters ? (
              <select
                value={chapterIndex ?? ''}
                onChange={(e) => setChapterIndex(Number(e.target.value))}
                className="w-full h-10 rounded-lg bg-[#111936] border border-[#323e73] px-3 text-sm cursor-pointer"
              >
                {unlocked.map((c) => (
                  <option key={c.index} value={c.index}>
                    {c.index}. {c.title}
                  </option>
                ))}
              </select>
            ) : (
              <div className="h-10 flex items-center text-sm text-[#c2d2f4]">{t('mp.fromRoom', { room: roomLabel ?? '' })}</div>
            )}
            {chapter && <p className="text-xs text-[#93a4d1] mt-1.5">{chapter.title}</p>}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4">
          <p className={`text-xs ${warn ? 'text-[#ff8aa8]' : 'text-[#7183b4]'}`}>{warn ? t('mp.needTwo') : `${t('mp.startHint')}${chapters ? t('mp.chapterHint') : ''}`}</p>
          <button
            type="button"
            onClick={start}
            className="h-11 inline-flex items-center gap-2 px-6 rounded-lg bg-[#8affc8] text-[#07131e] font-display font-bold text-sm tracking-wider uppercase hover:bg-[#a6ffd6] cursor-pointer disabled:opacity-50"
            disabled={devices.length < 2}
          >
            <Play className="w-4 h-4 fill-current" />
            {t('mp.start')} ({devices.length})
          </button>
        </div>
      </div>
    </div>
  );
};
