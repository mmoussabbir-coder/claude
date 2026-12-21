import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Globe,
  LogOut,
  Play,
  Plus,
  Trophy,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { ChapterInfo } from '../game/chapterStats';
import { useLang, zoneLabel } from '../game/i18n';
import { onlineClient } from '../game/onlineClient';
import { MAX_ONLINE_PLAYERS, normalizeRoomCode, type OnlineGameMode, type OnlineRoomSnapshot } from '../game/onlineProtocol';
import { formatShareCode, normalizeShareCode } from '../game/shareCode';
import { fetchSharedLevelByCode } from '../game/sharedLevelsApi';
import type { LevelData } from '../game/types';
import { MP_COLOR_PALETTE } from './MultiplayerJoinModal';

interface OnlineLobbyModalProps {
  chapters: ChapterInfo[];
  onClose: () => void;
}

export const OnlineLobbyModal: React.FC<OnlineLobbyModalProps> = ({ chapters, onClose }) => {
  const lang = useLang();
  const fr = lang === 'fr';

  const [connStatus, setConnStatus] = useState(onlineClient.getStatus());
  const [room, setRoom] = useState<OnlineRoomSnapshot | null>(onlineClient.room);
  const [selfId, setSelfId] = useState<string | null>(onlineClient.selfId);

  const [name, setName] = useState('Pilote');
  const [colorHex, setColorHex] = useState<string>(MP_COLOR_PALETTE[3].hex);
  const [joinCode, setJoinCode] = useState('');
  const [mode, setMode] = useState<OnlineGameMode>('coop');
  const [chapterIndex, setChapterIndex] = useState(1);
  const [customCodeInput, setCustomCodeInput] = useState('');
  const [loadedCustom, setLoadedCustom] = useState<{ code: string; level: LevelData } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const unsub = onlineClient.subscribe((ev) => {
      if (ev.type === 'status') setConnStatus(ev.status);
      else if (ev.type === 'room') {
        setRoom(ev.room);
        setSelfId(ev.selfId);
      } else if (ev.type === 'error') {
        setError(ev.message);
        setBusy(false);
      } else if (ev.type === 'started') {
        onClose();
      }
    });
    return unsub;
  }, [onClose]);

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
    try {
      await onlineClient.createRoom({
        name: name.trim() || 'Hôte',
        colorHex,
        mode,
        chapterIndex,
        solidPlayers: false,
        customCode: loadedCustom?.code ?? null,
        customLevel: loadedCustom?.level ?? null,
      });
    } catch {
      setError(fr ? 'Connexion au serveur WebSocket impossible.' : 'Could not connect to WebSocket server.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async () => {
    const code = normalizeRoomCode(joinCode);
    if (code.length !== 4) {
      setError(fr ? 'Entre un code de salon à 4 caractères.' : 'Enter a 4-character room code.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onlineClient.joinRoom({
        code,
        name: name.trim() || 'Pilote',
        colorHex,
      });
    } catch {
      setError(fr ? 'Connexion au serveur WebSocket impossible.' : 'Could not connect to WebSocket server.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050814]/92 p-4 pointer-events-auto animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={fr ? 'Multijoueur en ligne' : 'Online Multiplayer'}
        className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-xl bg-[#0d132b] border border-[#57d2ff]/80 shadow-[0_24px_72px_rgba(2,4,14,0.94)] overflow-hidden animate-gp-modal-in"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#25305c] shrink-0">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-[#57d2ff]" />
            <div>
              <h2 className="font-display text-lg font-bold text-white tracking-wide">
                {fr ? 'Multijoueur en Ligne (Salon à Code)' : 'Online Multiplayer (Room Code)'}
              </h2>
              <p className="text-xs text-[#95a8d4]">
                {fr
                  ? 'Jusqu’à 8 joueurs en temps réel · Aucune limite de manettes locales'
                  : 'Up to 8 players in real time · No local gamepad hardware limits'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-mono-tabular uppercase border ${
                connStatus === 'connected'
                  ? 'border-[#8affc8]/60 text-[#8affc8] bg-[#10262a]'
                  : 'border-[#323e73] text-[#8ea1cf] bg-[#0a0f24]'
              }`}
            >
              {connStatus === 'connected' ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {connStatus === 'connected' ? (fr ? 'Connecté' : 'Live') : connStatus === 'connecting' ? '...' : fr ? 'Hors ligne' : 'Offline'}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={fr ? 'Fermer' : 'Close'}
              className="w-8 h-8 flex items-center justify-center rounded-md bg-[#161e40] border border-[#323e73] text-[#c2d2f4] hover:border-[#8affc8] hover:text-white cursor-pointer"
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
              <div className="p-4 rounded-lg bg-[#090d1f] border border-[#25305c] grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-mono-tabular uppercase tracking-wider text-[#9db0dc] mb-1.5">
                    {fr ? 'Ton pseudo' : 'Your nickname'}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value.slice(0, 20))}
                    maxLength={20}
                    placeholder="Pilote"
                    className="w-full h-10 px-3 rounded-lg bg-[#070b1a] border border-[#323e73] text-sm text-white focus:outline-none focus:border-[#57d2ff]"
                  />
                </div>
                <div>
                  <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#9db0dc] mb-1.5">
                    {fr ? 'Couleur (10 choix)' : 'Color (10 choices)'}
                  </div>
                  <div className="grid grid-cols-5 gap-2 place-items-center">
                    {MP_COLOR_PALETTE.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setColorHex(c.hex)}
                        aria-label={c.label}
                        title={c.label}
                        className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                          colorHex === c.hex ? 'scale-110 ring-2 ring-white' : 'opacity-80 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Create vs Join */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Create */}
                <div className="p-4 rounded-xl bg-[#090d1f] border border-[#8affc8]/50 space-y-3 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="font-display text-sm font-bold text-[#8affc8] uppercase tracking-wider flex items-center gap-1.5">
                      <Plus className="w-4 h-4" /> {fr ? 'Créer un salon' : 'Create Room'}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setMode('coop')}
                        className={`py-2 rounded-md text-xs font-display font-bold uppercase border cursor-pointer ${
                          mode === 'coop' ? 'bg-[#13293f] border-[#8affc8] text-white' : 'bg-[#0e142d] border-[#293464] text-[#9eb1dc]'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5 inline mr-1" /> Co-op
                      </button>
                      <button
                        type="button"
                        onClick={() => setMode('race')}
                        className={`py-2 rounded-md text-xs font-display font-bold uppercase border cursor-pointer ${
                          mode === 'race' ? 'bg-[#2a1a42] border-[#facc15] text-white' : 'bg-[#0e142d] border-[#293464] text-[#9eb1dc]'
                        }`}
                      >
                        <Trophy className="w-3.5 h-3.5 inline mr-1" /> {fr ? 'Course' : 'Race'}
                      </button>
                    </div>

                    <select
                      aria-label={fr ? 'Chapitre' : 'Chapter'}
                      value={loadedCustom ? 'custom' : String(chapterIndex)}
                      onChange={(e) => {
                        if (e.target.value === 'custom') return;
                        setLoadedCustom(null);
                        setChapterIndex(Number(e.target.value));
                      }}
                      className="w-full h-9 px-2.5 rounded-md bg-[#070b1a] border border-[#323e73] text-xs text-white focus:outline-none focus:border-[#8affc8]"
                    >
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

                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={customCodeInput}
                        onChange={(e) => setCustomCodeInput(e.target.value.toUpperCase())}
                        placeholder={fr ? 'Ou code niveau (GP-...)' : 'Or level code (GP-...)'}
                        className="flex-1 h-8 px-2.5 rounded bg-[#070b1a] border border-[#2b3668] text-[11px] font-mono-tabular text-white uppercase focus:outline-none focus:border-[#57d2ff]"
                      />
                      <button
                        type="button"
                        onClick={() => void handleLoadSharedForRoom()}
                        disabled={busy}
                        className="h-8 px-2.5 rounded bg-[#141e40] border border-[#3e4c8a] text-[11px] text-[#57d2ff] hover:border-[#57d2ff] cursor-pointer"
                      >
                        OK
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleCreate()}
                    className="w-full h-10 rounded-lg bg-[#8affc8] text-[#07131e] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#a6ffd6] cursor-pointer disabled:opacity-50"
                  >
                    {fr ? 'Ouvrir le salon' : 'Open Room'}
                  </button>
                </div>

                {/* Join */}
                <div className="p-4 rounded-xl bg-[#090d1f] border border-[#57d2ff]/50 space-y-3 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="font-display text-sm font-bold text-[#57d2ff] uppercase tracking-wider flex items-center gap-1.5">
                      <Globe className="w-4 h-4" /> {fr ? 'Rejoindre avec un code' : 'Join by Code'}
                    </div>
                    <p className="text-xs text-[#9eb1dc] leading-relaxed">
                      {fr
                        ? 'Demande le code à 4 lettres/chiffres à l’hôte du salon et rejoins instantanément.'
                        : 'Ask the room host for the 4-character code and join instantly.'}
                    </p>
                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) => {
                        setJoinCode(normalizeRoomCode(e.target.value));
                        setError(null);
                      }}
                      placeholder="AB23"
                      maxLength={4}
                      className="w-full h-12 px-4 rounded-lg bg-[#070b1a] border border-[#323e73] text-center font-mono-tabular font-bold text-xl tracking-[0.4em] text-white uppercase focus:outline-none focus:border-[#57d2ff]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleJoin()}
                    className="w-full h-10 rounded-lg bg-[#57d2ff] text-[#07131e] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#7ddcff] cursor-pointer disabled:opacity-50"
                  >
                    {fr ? 'Rejoindre' : 'Join Room'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* Active Room Lobby */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#090d1f] border border-[#57d2ff]">
                <div>
                  <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#9db0dc]">
                    {fr ? 'Code du salon' : 'Room Code'}
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-3xl font-mono-tabular font-bold tracking-[0.25em] text-white">
                      {room.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyCode()}
                      className="h-8 px-2.5 rounded bg-[#141e40] border border-[#3e4c8a] text-xs text-[#8affc8] hover:border-[#8affc8] inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? (fr ? 'Copié' : 'Copied') : fr ? 'Copier' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-display font-bold uppercase tracking-wider text-[#facc15]">
                    {room.mode === 'race' ? (fr ? 'Course' : 'Race') : 'Co-op'} · {room.players.length}/{MAX_ONLINE_PLAYERS}
                  </div>
                  <div className="text-xs font-mono-tabular text-[#c2d2f4]">
                    {room.customLevelName
                      ? `${room.customCode ?? ''} ${room.customLevelName}`.trim()
                      : `Ch.${room.chapterIndex}`}
                  </div>
                </div>
              </div>

              {/* Player Slots */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {Array.from({ length: MAX_ONLINE_PLAYERS }, (_, idx) => {
                  const pl = room.players[idx];
                  if (!pl) {
                    return (
                      <div
                        key={idx}
                        className="rounded-lg border border-dashed border-[#2b376b] bg-[#080c1c] p-3 text-xs font-mono-tabular text-[#5d6fa3] min-h-[82px] flex items-center justify-center"
                      >
                        P{idx + 1} · {fr ? 'En attente...' : 'Waiting...'}
                      </div>
                    );
                  }
                  const isMe = pl.id === selfId;
                  return (
                    <div
                      key={pl.id}
                      className="rounded-lg border p-3 bg-[#0b1129] space-y-2 min-h-[82px]"
                      style={{ borderColor: pl.colorHex }}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-mono-tabular font-bold text-[#07131e]"
                          style={{ backgroundColor: pl.colorHex }}
                        >
                          P{idx + 1} {isMe ? (fr ? '(toi)' : '(you)') : ''}
                        </span>
                        {pl.isHost && <Crown className="w-3.5 h-3.5 text-[#facc15]" />}
                      </div>
                      <div className="flex items-center justify-between text-xs text-white font-mono-tabular">
                        <span className="truncate">{pl.name}</span>
                        <span className={`text-[10px] font-bold ${pl.connected ? (pl.ready ? 'text-[#8affc8]' : 'text-[#9db0dc]') : 'text-[#ff6a98]'}`}>
                          {!pl.connected ? 'OFF' : pl.ready ? (fr ? 'PRÊT' : 'READY') : '...'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* My Color Switcher inside lobby */}
              {selfPlayer && (
                <div className="p-3 rounded-lg bg-[#090d1f] border border-[#25305c] flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#9db0dc]">
                    {fr ? 'Ma couleur :' : 'My color:'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {MP_COLOR_PALETTE.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => onlineClient.updatePlayer({ colorHex: c.hex })}
                        aria-label={c.label}
                        title={c.label}
                        className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                          selfPlayer.colorHex.toLowerCase() === c.hex.toLowerCase()
                            ? 'scale-110 ring-2 ring-white'
                            : 'opacity-80 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onlineClient.leaveRoom()}
                  className="h-10 px-4 rounded-lg bg-[#141a36] border border-[#4a2b3d] text-[#f472b6] text-xs font-display font-bold uppercase inline-flex items-center gap-1.5 hover:border-[#ff4b6e] cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  {fr ? 'Quitter le salon' : 'Leave Room'}
                </button>

                <div className="flex items-center gap-2.5">
                  {selfPlayer && (
                    <button
                      type="button"
                      onClick={() => onlineClient.updatePlayer({ ready: !selfPlayer.ready })}
                      className={`h-10 px-4 rounded-lg font-display font-bold text-xs uppercase border cursor-pointer ${
                        selfPlayer.ready
                          ? 'bg-[#13293f] border-[#8affc8] text-[#8affc8]'
                          : 'bg-[#141e40] border-[#4b59a5] text-white'
                      }`}
                    >
                      {selfPlayer.ready ? (fr ? 'Prêt ✓' : 'Ready ✓') : fr ? 'Je suis prêt' : 'Ready up'}
                    </button>
                  )}
                  {isHost && (
                    <button
                      type="button"
                      onClick={() => onlineClient.startMatch()}
                      className="h-10 px-5 rounded-lg bg-[#8affc8] text-[#07131e] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#a6ffd6] inline-flex items-center gap-2 cursor-pointer"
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
            <div className="px-3.5 py-2.5 rounded-lg bg-[#2e1222] border border-[#ff4b6e]/70 text-xs text-[#ffb3c6]">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
