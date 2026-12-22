// Chapters and their rooms, in order, with a small picture of each: the quick way to a room.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Flag, PanelLeftClose, Search, X } from 'lucide-react';
import type { WorldRoom } from '../../game/types';
import { hasChapters, searchKey, shortRoomName, type RoomGroup } from './atlasModel';
import { RoomThumb } from './roomPictures';
import { DIM, FIELD, IconButton } from './ui';

const RoomRow: React.FC<{
  room: WorldRoom;
  detail?: string;
  selected: boolean;
  start: boolean;
  edited: boolean;
  onGo: () => void;
  onOpen: () => void;
}> = ({ room, detail, selected, start, edited, onGo, onOpen }) => {
  const ref = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: 'nearest' });
  }, [selected]);
  return (
    <button
      ref={ref}
      type="button"
      aria-current={selected || undefined}
      onClick={onGo}
      onDoubleClick={onOpen}
      className={`w-full h-[46px] pl-2 pr-3 flex items-center gap-3 rounded-lg text-left cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#8affc8] ${
        selected ? 'bg-[#1c2850] text-white' : 'text-[#c9d6f7] hover:bg-[#141d3e]'
      }`}
    >
      <RoomThumb level={room.level} className={`w-14 h-[34px] rounded shrink-0 ${selected ? 'ring-2 ring-[#8affc8]' : ''}`} />
      <span className="flex-1 min-w-0">
        <span className="block text-[13px] truncate">{shortRoomName(room.level.name)}</span>
        {detail && <span className={`block text-[12px] truncate ${DIM}`}>{detail}</span>}
      </span>
      {start && <Flag className="w-3.5 h-3.5 shrink-0 text-[#8affc8] fill-current" aria-label="Départ" />}
      {edited && <span title="Tu as modifié cette salle" className="w-2 h-2 rounded-full bg-[#ffd166] shrink-0" />}
    </button>
  );
};

export const RoomList: React.FC<{
  /** In the world's order, for a world without chapters. */
  rooms: WorldRoom[];
  groups: RoomGroup[];
  selectedId: string | null;
  startId: string;
  editedIds: ReadonlySet<string>;
  onGoToRoom: (roomId: string) => void;
  onGoToChapter: (group: RoomGroup) => void;
  onOpen: (roomId: string) => void;
  onHide: () => void;
}> = ({ rooms, groups, selectedId, startId, editedIds, onGoToRoom, onGoToChapter, onOpen, onHide }) => {
  const [query, setQuery] = useState('');
  const current = groups.find((g) => g.rooms.some((r) => r.level.id === selectedId)) ?? null;
  const [openKey, setOpenKey] = useState<string | null>(current?.key ?? groups[0]?.key ?? null);
  // The list follows you: going to a room anywhere opens its chapter.
  const currentKey = current?.key ?? null;
  useEffect(() => {
    if (currentKey) setOpenKey(currentKey);
  }, [currentKey, selectedId]);

  const chapters = hasChapters(groups);
  const total = rooms.length;
  const found = useMemo(() => {
    const words = searchKey(query).split(/\s+/).filter(Boolean);
    if (!words.length) return null;
    return groups.flatMap((g) =>
      g.rooms.filter((r) => words.every((w) => searchKey(`${g.title} ${shortRoomName(r.level.name)}`).includes(w))).map((room) => ({ room, group: g }))
    );
  }, [query, groups]);

  const row = (room: WorldRoom, detail?: string) => (
    <RoomRow
      key={room.level.id}
      room={room}
      detail={detail}
      selected={room.level.id === selectedId}
      start={room.level.id === startId}
      edited={editedIds.has(room.level.id)}
      onGo={() => onGoToRoom(room.level.id)}
      onOpen={() => onOpen(room.level.id)}
    />
  );

  return (
    <nav aria-label="Salles du monde" className="w-[248px] shrink-0 flex flex-col min-h-0 bg-[#0c1228] border-r border-[#94aae6]/14">
      <div className="pl-3 pr-2 pt-3 pb-2 flex items-center gap-1.5">
        {total > 8 ? (
          <div className="relative flex-1">
            <Search className={`absolute left-2.5 top-2.5 w-4 h-4 pointer-events-none ${DIM}`} />
            <input
              type="text"
              aria-label="Chercher une salle"
              placeholder="Chercher une salle"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setQuery('');
                if (e.key === 'Enter' && found?.[0]) onGoToRoom(found[0].room.level.id);
              }}
              className={`${FIELD} h-9 pl-8.5 pr-8`}
            />
            {query && (
              <button type="button" aria-label="Effacer la recherche" onClick={() => setQuery('')} className={`absolute right-1 top-1 w-7 h-7 grid place-items-center rounded-md cursor-pointer hover:text-white ${DIM}`}>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : (
          <h2 className="flex-1 pl-2 text-[13px] font-semibold text-[#eaf1ff]">
            {total} salle{total > 1 ? 's' : ''}
          </h2>
        )}
        <IconButton label="Cacher la liste" onClick={onHide}>
          <PanelLeftClose className="w-4 h-4" />
        </IconButton>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto gp-scroll px-2 pb-3">
        {found ? (
          found.length ? (
            found.map(({ room, group }) => row(room, chapters ? group.title : undefined))
          ) : (
            <p className={`px-3 py-4 text-[13px] ${DIM}`}>Aucune salle ne porte ce nom.</p>
          )
        ) : chapters ? (
          groups.map((g) => {
            const open = g.key === openKey;
            return (
              <div key={g.key}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => {
                    if (open) return setOpenKey(null);
                    setOpenKey(g.key);
                    onGoToChapter(g);
                  }}
                  className="w-full h-10 px-2 flex items-center gap-2.5 rounded-lg text-left text-[13px] font-semibold text-[#eaf1ff] cursor-pointer hover:bg-[#141d3e] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#8affc8]"
                >
                  <span className="w-5 text-right tabular-nums" style={{ color: g.color }}>
                    {g.index}
                  </span>
                  <span className="flex-1 min-w-0 truncate">{g.title}</span>
                  <span className={`text-[12px] font-normal tabular-nums ${DIM}`}>{g.rooms.length}</span>
                  <ChevronDown className={`w-4 h-4 ${DIM} transition-transform ${open ? '' : '-rotate-90'}`} />
                </button>
                {open && <div className="pb-2">{g.rooms.map((r) => row(r))}</div>}
              </div>
            );
          })
        ) : (
          rooms.map((r) => row(r))
        )}
      </div>
    </nav>
  );
};
