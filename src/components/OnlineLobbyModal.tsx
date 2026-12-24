import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Globe,
  LogOut,
  Play,
  DoorOpen,
  Trophy,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { ChapterInfo } from '../game/chapterStats';
import { t, useLang, zoneLabel } from '../game/i18n';
import { GAME_ONLY } from '../game/demo';
import { onlineClient, playsByPage } from '../game/onlineClient';
import { MAX_ONLINE_PLAYERS, normalizeRoomCode, type OnlineGameMode, type OnlineRoomSnapshot } from '../game/onlineProtocol';
import { formatShareCode, normalizeShareCode } from '../game/shareCode';
import { fetchSharedLevelByCode } from '../game/sharedLevelsApi';
import type { LevelData } from '../game/types';
import { campaignStyle, styleOfRoom } from '../game/style';
import { castOf } from '../game/renderer/players';
import { groundOf } from '../game/renderer/playerFigures';
import { MP_COLOR_PALETTE, type HerePlace } from './MultiplayerJoinModal';
import { ColourPicker, PlayerFigure } from './PlayerToken';

interface OnlineLobbyModalProps {
  chapters: ChapterInfo[];
  /** The game under way: the host can take everybody there. */
  here?: HerePlace | null;
  /** The room whose address was opened. */
  invitedTo?: string;
  onClose: () => void;
}

/** The name and colour of last time. */
const KEPT = 'la_doublure_online_';
function remembered(what: 'name' | 'color'): string | null {
  try {
    return localStorage.getItem(KEPT + what);
  } catch {
    return null;
  }
}
function remember(name: string, color: string): void {
  try {
    localStorage.setItem(`${KEPT}name`, name.trim());
    localStorage.setItem(`${KEPT}color`, color);
  } catch {
    /* storage unavailable */
  }
}

/** What went wrong, in the player's words. */
const REFUSED: Record<string, readonly [string, string]> = {
  NOT_FOUND: ['Aucune partie avec ce code. Vérifie-le, ou demande si le salon est encore ouvert.', 'No game with that code. Check it, or ask whether the room is still open.'],
  BLOCKED: ['Salon trouvé, mais l’un des deux réseaux bloque la connexion directe. Essaie avec le partage de connexion d’un téléphone.', 'Room found, but one of the two networks blocks the direct connection. Try sharing a phone’s connection.'],
  ROOM_FULL: ['Ce salon est complet (8 joueurs).', 'That room is full (8 players).'],
  INVALID_CODE: ['Le code fait 4 lettres ou chiffres.', 'The code is 4 letters or digits.'],
};
const noOnline = (fr: boolean): string =>
  playsByPage()
    ? fr
      ? 'Ici, le jeu en ligne marche pour les personnes connectées à leur compte Claude et invitées à cette page. Sans compte, tout le reste marche, et on peut jouer à plusieurs sur le même ordinateur.'
      : 'Here, online play works for people signed in to their Claude account and invited to this page. Without an account everything else works, including several players on one computer.'
    : fr
      ? 'Le jeu en ligne ne répond pas. Vérifie ta connexion et réessaie dans une minute.'
      : 'Online play is not answering. Check your connection and try again in a minute.';

export const OnlineLobbyModal: React.FC<OnlineLobbyModalProps> = ({ chapters, here = null, invitedTo = '', onClose }) => {
  const lang = useLang();
  const fr = lang === 'fr';

  const [connStatus, setConnStatus] = useState(onlineClient.getStatus());
  const [room, setRoom] = useState<OnlineRoomSnapshot | null>(onlineClient.room);
  const [selfId, setSelfId] = useState<string | null>(onlineClient.selfId);

  const [name, setName] = useState(() => remembered('name') ?? '');
  const [colorHex, setColorHex] = useState<string>(() => MP_COLOR_PALETTE.find((c) => c.hex === remembered('color'))?.hex ?? MP_COLOR_PALETTE[3].hex);
  const [joinCode, setJoinCode] = useState(invitedTo);
  const [openRooms, setOpenRooms] = useState(onlineClient.openRooms);
  const [mode, setMode] = useState<OnlineGameMode>('coop');
  const [chapterIndex, setChapterIndex] = useState(() => (here && chapters.find((c) => c.roomIds.includes(here.roomId))?.index) || 1);
  const [fromHere, setFromHere] = useState(Boolean(here));
  const [customCodeInput, setCustomCodeInput] = useState('');
  const [loadedCustom, setLoadedCustom] = useState<{ code: string; level: LevelData } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const unsub = onlineClient.subscribe((ev) => {
      if (ev.type === 'status') {
        setConnStatus(ev.status);
        if (ev.status === 'disconnected') setBusy(false);
      }
      else if (ev.type === 'room') {
        setRoom(ev.room);
        setSelfId(ev.selfId);
        if (ev.room) setBusy(false);
      } else if (ev.type === 'error') {
        setError(REFUSED[ev.code]?.[fr ? 0 : 1] ?? noOnline(fr));
        setBusy(false);
      } else if (ev.type === 'open_rooms') {
        setOpenRooms(ev.rooms);
      } else if (ev.type === 'started') {
        onClose();
      }
    });
    return unsub;
  }, [onClose, fr]);

  // On a page, the open rooms show by themselves.
  useEffect(() => {
    if (playsByPage()) onlineClient.connect().catch(() => setError(noOnline(fr)));
  }, [fr]);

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

  const selfPlayer = room?.players.find((p) => p.id === selfId) ?? null;
  // Everybody is shown as she will be drawn in the chapter, or the level, chosen for the room.
  const chapter = chapters.find((c) => c.index === (room?.chapterIndex ?? chapterIndex));
  const custom = room ? room.customLevel ?? null : loadedCustom?.level ?? null;
  const look = custom ? styleOfRoom(custom) : (chapter && campaignStyle(chapter.firstRoomId)) ?? 'neon';
  const ground = groundOf(look, custom ?? (chapter ? { id: chapter.firstRoomId, zone: chapter.zone } : null));
  const cast = castOf(look, (room?.players ?? []).map((p) => ({ slot: p.slotIndex, colorHex: p.colorHex })));
  const taken = new Map((room?.players ?? []).filter((p) => p.id !== selfId).map((p) => [p.colorHex.toLowerCase(), p.slotIndex]));
  const isHost = Boolean(selfPlayer?.isHost);

  const handleLoadSharedForRoom = async () => {
    const clean = normalizeShareCode(customCodeInput);
    if (clean.length !== 6) {
      setError(fr ? 'Code de niveau invalide (6 caractères).' : 'Invalid level code (6 characters).');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetchSharedLevelByCode(clean);
      if (!res.ok) {
        setError(fr ? 'Niveau introuvable pour ce code.' : 'Level not found for that code.');
        return;
      }
      const formatted = formatShareCode(clean);
      setLoadedCustom({ code: formatted, level: res.level });
      if (room && isHost) {
        onlineClient.updateSettings({ customCode: formatted, customLevel: res.level });
      }
    } catch {
      setError(fr ? 'Impossible de charger ce code de niveau.' : 'Failed to load shared level code.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async () => {
    setBusy(true);
    setError(null);
    remember(name, colorHex);
    try {
      await onlineClient.createRoom({
        name: name.trim() || (fr ? 'Hôte' : 'Host'),
        colorHex,
        mode,
        chapterIndex,
        solidPlayers: false,
        startRoomId: fromHere && here && !loadedCustom ? here.roomId : null,
        customCode: loadedCustom?.code ?? null,
        customLevel: loadedCustom?.level ?? null,
      });
    } catch {
      setError(noOnline(fr));
      setBusy(false);
    }
  };

  const handleJoin = async (which = joinCode) => {
    const code = normalizeRoomCode(which);
    if (code.length !== 4) {
      setError(fr ? 'Entre un code de salon à 4 caractères.' : 'Enter a 4-character room code.');
      return;
    }
    setBusy(true);
    setError(null);
    remember(name, colorHex);
    try {
      await onlineClient.joinRoom({
        code,
        name: name.trim() || (fr ? 'Invité' : 'Guest'),
        colorHex,
      });
    } catch {
      setError(noOnline(fr));
      setBusy(false);
    }
  };

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      // Where the game has its own address, the friend only has to open it.
      await navigator.clipboard.writeText(playsByPage() ? room.code : `${window.location.origin}${window.location.pathname}?salon=${room.code}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ui-veil p-4 pointer-events-auto animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={fr ? 'Multijoueur en ligne' : 'Online Multiplayer'}
        className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-ui bg-ui-panel border border-ui-accent overflow-hidden animate-gp-modal-in"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-ui-line shrink-0">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-ui-dim" />
            <div>
              <h2 className="font-display text-lg font-bold text-ui-ink tracking-normal">
                {fr ? 'Jouer en ligne' : 'Play online'}
              </h2>
              <p className="text-xs text-ui-dim">
                {fr
                  ? 'Jusqu’à 8 joueurs, chacun chez soi. Ouvre un salon, ou rejoins celui d’un ami.'
                  : 'Up to 8 players, each at home. Open a room, or join a friend’s.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-ui text-[10px] font-mono-tabular uppercase border ${
                connStatus === 'connected'
                  ? 'border-ui-accent text-ui-accent bg-ui-panel'
                  : 'border-ui-line text-ui-dim bg-ui-card'
              }`}
            >
              {connStatus === 'connected' ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {connStatus === 'connected' ? (fr ? 'Connecté' : 'Live') : connStatus === 'connecting' ? '...' : fr ? 'Hors ligne' : 'Offline'}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={fr ? 'Fermer' : 'Close'}
              className="w-8 h-8 flex items-center justify-center rounded-ui bg-ui-panel border border-ui-line text-ui-ink hover:border-ui-accent hover:text-ui-accent cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto gp-scroll p-6 space-y-5">
          {!room ? (
            <>
              {/* Profile & 10-color picker */}
              <div className="p-4 rounded-ui bg-ui-card border border-ui-line grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-mono-tabular uppercase tracking-normal text-ui-dim mb-1.5">
                    {fr ? 'Ton nom dans le jeu' : 'Your name in the game'}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value.slice(0, 20))}
                    maxLength={20}
                    placeholder={fr ? 'Ton prénom' : 'Your name'}
                    className="w-full h-10 px-3 rounded-ui bg-ui-card border border-ui-line text-sm text-ui-ink focus:outline-none focus:border-ui-accent"
                  />
                </div>
                <div>
                  <div className="text-[11px] font-mono-tabular uppercase tracking-normal text-ui-dim mb-1.5">
                    {fr ? 'Couleur' : 'Colour'}
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="rounded-ui" style={{ backgroundColor: ground }}>
                      <PlayerFigure look={look} mark={castOf(look, [{ slot: 0, colorHex }]).get(0)!} w={70} h={80} />
                    </div>
                    <ColourPicker look={look} value={colorHex} onPick={setColorHex} className="flex-1" />
                  </div>
                </div>
              </div>

              {/* Create vs Join */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Create */}
                <div className="p-4 rounded-ui bg-ui-card border border-ui-accent space-y-3 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="font-display text-sm font-bold text-ui-accent uppercase tracking-normal flex items-center gap-1.5">
                      <DoorOpen className="w-4 h-4" /> {fr ? 'Créer un salon' : 'Create Room'}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setMode('coop')}
                        className={`py-2 rounded-ui text-xs font-display font-bold uppercase border cursor-pointer ${
                          mode === 'coop' ? 'bg-ui-panel border-ui-accent text-ui-ink' : 'bg-ui-panel border-ui-line text-ui-dim'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5 inline mr-1" /> Co-op
                      </button>
                      <button
                        type="button"
                        onClick={() => setMode('race')}
                        className={`py-2 rounded-ui text-xs font-display font-bold uppercase border cursor-pointer ${
                          mode === 'race' ? 'bg-ui-panel border-ui-line text-ui-ink' : 'bg-ui-panel border-ui-line text-ui-dim'
                        }`}
                      >
                        <Trophy className="w-3.5 h-3.5 inline mr-1" /> {fr ? 'Course' : 'Race'}
                      </button>
                    </div>

                    <select
                      aria-label={fr ? 'Chapitre' : 'Chapter'}
                      value={loadedCustom ? 'custom' : fromHere && here ? 'here' : String(chapterIndex)}
                      onChange={(e) => {
                        if (e.target.value === 'custom') return;
                        setLoadedCustom(null);
                        setFromHere(e.target.value === 'here');
                        if (e.target.value === 'here') setChapterIndex(chapters.find((c) => c.roomIds.includes(here!.roomId))?.index ?? 1);
                        else setChapterIndex(Number(e.target.value));
                      }}
                      className="w-full h-9 px-2.5 rounded-ui bg-ui-card border border-ui-line text-xs text-ui-ink focus:outline-none focus:border-ui-accent"
                    >
                      {here && (
                        <option value="here">
                          {t('mp.here')} · {here.name}
                        </option>
                      )}
                      {chapters.map((ch) => (
                        <option key={ch.index} value={ch.index}>
                          Ch.{ch.index} · {ch.title || zoneLabel(ch.zone)}
                        </option>
                      ))}
                      {loadedCustom && (
                        <option value="custom">
                          {loadedCustom.code} · {loadedCustom.level.name}
                        </option>
                      )}
                    </select>

                    <div className={GAME_ONLY ? 'hidden' : 'flex gap-1.5'}>
                      <input
                        type="text"
                        value={customCodeInput}
                        onChange={(e) => setCustomCodeInput(e.target.value.toUpperCase())}
                        placeholder={fr ? 'Ou code niveau (GP-...)' : 'Or level code (GP-...)'}
                        className="flex-1 h-8 px-2.5 rounded-ui bg-ui-card border border-ui-line text-[11px] font-mono-tabular text-ui-ink uppercase focus:outline-none focus:border-ui-accent"
                      />
                      <button
                        type="button"
                        onClick={() => void handleLoadSharedForRoom()}
                        disabled={busy}
                        className="h-8 px-2.5 rounded-ui bg-ui-panel border border-ui-line text-[11px] text-ui-dim hover:border-ui-accent cursor-pointer"
                      >
                        OK
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleCreate()}
                    className="w-full h-10 rounded-ui bg-ui-accent text-ui-on font-display font-bold text-xs uppercase tracking-normal hover:bg-ui-accent cursor-pointer disabled:opacity-50"
                  >
                    {busy ? (fr ? 'Un instant…' : 'One moment…') : fr ? 'Ouvrir le salon' : 'Open Room'}
                  </button>
                </div>

                {/* Join */}
                <div className="p-4 rounded-ui bg-ui-card border border-ui-accent space-y-3 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="font-display text-sm font-bold text-ui-dim uppercase tracking-normal flex items-center gap-1.5">
                      <Globe className="w-4 h-4" /> {fr ? 'Rejoindre avec un code' : 'Join by Code'}
                    </div>
                    <p className="text-xs text-ui-dim leading-relaxed">
                      {fr
                        ? 'Ton ami ouvre un salon et te donne son code de 4 caractères.'
                        : 'Your friend opens a room and gives you its 4-character code.'}
                    </p>
                    {openRooms.length > 0 && (
                      <ul className="space-y-1.5" aria-label={fr ? 'Salons ouverts' : 'Open rooms'}>
                        {openRooms.slice(0, 4).map((r) => (
                          <li key={r.code}>
                            <button
                              type="button"
                              disabled={busy || r.players >= MAX_ONLINE_PLAYERS}
                              onClick={() => void handleJoin(r.code)}
                              className="w-full px-3 py-2 flex items-center justify-between gap-2 rounded-ui bg-ui-panel border border-ui-line text-sm text-ui-ink hover:border-ui-accent cursor-pointer disabled:opacity-50"
                            >
                              <span className="truncate">{fr ? `Rejoindre ${r.host}` : `Join ${r.host}`}</span>
                              <span className="shrink-0 text-xs text-ui-dim">{r.players}/{MAX_ONLINE_PLAYERS}{r.playing ? (fr ? ', en jeu' : ', playing') : ''}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) => {
                        setJoinCode(normalizeRoomCode(e.target.value));
                        setError(null);
                      }}
                      placeholder="AB23"
                      maxLength={4}
                      className="w-full h-12 px-4 rounded-ui bg-ui-card border border-ui-line text-center font-mono-tabular font-bold text-xl tracking-normal text-ui-ink uppercase focus:outline-none focus:border-ui-accent"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleJoin()}
                    className="w-full h-10 rounded-ui bg-ui-accent text-ui-on font-display font-bold text-xs uppercase tracking-normal hover:bg-ui-accent cursor-pointer disabled:opacity-50"
                  >
                    {busy ? (fr ? 'Je cherche…' : 'Looking…') : fr ? 'Rejoindre' : 'Join Room'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* Active Room Lobby */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-ui bg-ui-card border border-ui-accent">
                <div>
                  <div className="text-[10px] font-mono-tabular uppercase tracking-normal text-ui-dim">
                    {fr ? 'Code du salon' : 'Room Code'}
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-3xl font-mono-tabular font-bold tracking-normal text-ui-ink">
                      {room.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyCode()}
                      className="h-8 px-2.5 rounded-ui bg-ui-panel border border-ui-line text-xs text-ui-accent hover:border-ui-accent inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? (fr ? 'Copié' : 'Copied') : playsByPage() ? (fr ? 'Copier' : 'Copy') : fr ? 'Copier le lien à envoyer' : 'Copy the link to send'}
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-display font-bold uppercase tracking-normal text-ui-ink">
                    {room.mode === 'race' ? (fr ? 'Course' : 'Race') : 'Co-op'} · {room.players.length}/{MAX_ONLINE_PLAYERS}
                  </div>
                  <div className="text-xs font-mono-tabular text-ui-ink">
                    {room.customLevelName
                      ? `${room.customCode ?? ''} ${room.customLevelName}`.trim()
                      : `${fr ? 'Chapitre' : 'Chapter'} ${room.chapterIndex}${room.startRoomId ? (fr ? ', partie en cours' : ', game under way') : ''}`}
                  </div>
                </div>
              </div>

              {/* Player Slots */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {Array.from({ length: MAX_ONLINE_PLAYERS }, (_, idx) => {
                  const pl = room.players.find((q) => q.slotIndex === idx);
                  if (!pl) {
                    return (
                      <div
                        key={idx}
                        className="rounded-ui border border-dashed border-ui-line bg-ui-card p-3 text-xs font-mono-tabular text-ui-dim min-h-[82px] flex items-center justify-center"
                      >
                        P{idx + 1} · {fr ? 'En attente...' : 'Waiting...'}
                      </div>
                    );
                  }
                  const isMe = pl.id === selfId;
                  return (
                    <div
                      key={pl.id}
                      className={`rounded-ui border p-3 bg-ui-card space-y-2 min-h-[82px] ${isMe ? 'border-ui-accent' : 'border-ui-line'}`}
                    >
                      <div className="flex justify-center rounded-ui" style={{ backgroundColor: ground }}>
                        <PlayerFigure look={look} mark={cast.get(idx)!} w={76} h={84} className={pl.connected ? '' : 'opacity-40'} />
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-mono-tabular font-bold text-ui-ink">
                          P{idx + 1} {isMe ? (fr ? '(toi)' : '(you)') : ''}
                        </span>
                        {pl.isHost && <Crown className="w-3.5 h-3.5 text-ui-ink" />}
                      </div>
                      <div className="flex items-center justify-between text-xs text-ui-ink font-mono-tabular">
                        <span className="truncate">{pl.name}</span>
                        <span className={`text-[10px] font-bold ${pl.connected ? (pl.ready ? 'text-ui-accent' : 'text-ui-dim') : 'text-ui-red'}`}>
                          {!pl.connected ? 'OFF' : pl.ready ? (fr ? 'PRÊT' : 'READY') : '...'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* My Color Switcher inside lobby */}
              {selfPlayer && (
                <div className="p-3 rounded-ui bg-ui-card border border-ui-line flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] font-mono-tabular uppercase tracking-normal text-ui-dim">
                    {fr ? 'Ma couleur :' : 'My color:'}
                  </span>
                  <ColourPicker look={look} value={selfPlayer.colorHex} taken={taken} onPick={(hex) => onlineClient.updatePlayer({ colorHex: hex })} />
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onlineClient.leaveRoom()}
                  className="h-10 px-4 rounded-ui bg-ui-panel border border-ui-red text-ui-red text-xs font-display font-bold uppercase inline-flex items-center gap-1.5 hover:border-ui-red cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  {fr ? 'Quitter le salon' : 'Leave Room'}
                </button>

                <div className="flex items-center gap-2.5">
                  {selfPlayer && (
                    <button
                      type="button"
                      onClick={() => onlineClient.updatePlayer({ ready: !selfPlayer.ready })}
                      className={`h-10 px-4 rounded-ui font-display font-bold text-xs uppercase border cursor-pointer ${
                        selfPlayer.ready
                          ? 'bg-ui-panel border-ui-accent text-ui-accent'
                          : 'bg-ui-panel border-ui-line text-ui-ink'
                      }`}
                    >
                      {selfPlayer.ready ? (fr ? 'Prêt ✓' : 'Ready ✓') : fr ? 'Je suis prêt' : 'Ready up'}
                    </button>
                  )}
                  {isHost && (
                    <button
                      type="button"
                      onClick={() => onlineClient.startMatch()}
                      className="h-10 px-5 rounded-ui bg-ui-accent text-ui-on font-display font-bold text-xs uppercase tracking-normal hover:bg-ui-accent inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      {fr ? `Lancer (${room.players.length})` : `Start (${room.players.length})`}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="px-3.5 py-2.5 rounded-ui bg-ui-panel border border-ui-red text-xs text-ui-red">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
