// While playing online: the code of the room, who is in it (each as drawn in the game, with her rooms won in a race),
// and three greetings.

import React from 'react';
import type { OnlineRoomSnapshot } from '../game/onlineProtocol';
import { t, useLang } from '../game/i18n';
import { castOf } from '../game/renderer/players';
import { PlayerToken } from './PlayerToken';
import { useStyle } from './styles/look';

const EMOTES = ['👋', '⚡', '🎉'] as const;

export const OnlineChip: React.FC<{
  room: OnlineRoomSnapshot;
  selfId: string | null;
  onEmote: (emote: string) => void;
  onLobby: () => void;
  onLeave: () => void;
}> = ({ room, selfId, onEmote, onLobby, onLeave }) => {
  const fr = useLang() === 'fr';
  const look = useStyle();
  const cast = castOf(look, room.players.map((p) => ({ slot: p.slotIndex, colorHex: p.colorHex })));
  const host = room.players.find((p) => p.id === selfId)?.isHost;
  return (
    <div data-testid="online-room-chip" className="fixed bottom-4 right-4 z-40 flex items-center gap-2 px-2.5 py-1 rounded-ui bg-ui-card border border-ui-line text-ui-ink pointer-events-auto">
      <span className="text-[12px] font-mono-tabular font-bold">{room.code}</span>
      <span className="flex items-center gap-0.5">
        {room.players.map((p) => (
          <span key={p.id} title={p.name} className={`flex items-center ${room.mode === 'race' ? 'pr-1' : ''} ${p.id === selfId ? 'border-b-2 border-ui-ink' : 'border-b-2 border-transparent'} ${p.connected ? '' : 'opacity-35'}`}>
            <PlayerToken look={look} mark={cast.get(p.slotIndex)!} size={30} label={`P${p.slotIndex + 1} ${p.name}`} />
            {room.mode === 'race' && <b className="text-[14px] tabular-nums" aria-label={t('mp.hudWins', { n: p.raceRoomWins })}>{p.raceRoomWins}</b>}
          </span>
        ))}
      </span>
      <span className="flex items-center gap-1 pl-1.5 border-l border-ui-line">
        {EMOTES.map((emote) => (
          <button key={emote} type="button" onClick={() => onEmote(emote)} aria-label={`Emote ${emote}`} className="w-6 h-6 rounded-ui hover:bg-ui-panel text-xs leading-none flex items-center justify-center cursor-pointer">
            {emote}
          </button>
        ))}
      </span>
      <button type="button" onClick={host ? onLobby : onLeave} className={`px-2 py-0.5 rounded-ui bg-ui-panel border border-ui-line text-[11px] font-mono-tabular cursor-pointer ${host ? 'hover:border-ui-accent hover:text-ui-accent' : 'hover:border-ui-red hover:text-ui-red'}`}>
        {host ? (fr ? 'Salon' : 'Lobby') : fr ? 'Quitter' : 'Leave'}
      </button>
    </div>
  );
};
