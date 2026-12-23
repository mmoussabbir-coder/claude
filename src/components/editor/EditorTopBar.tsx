// The bar over the room: which room it is, undo, how it looks, and the one strong button, Jouer.

import React, { useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, Eye, FileJson, FolderInput, Globe, Keyboard, LogOut, Map as MapIcon, MoreHorizontal, Play, Redo2, RotateCcw, Save, Share2, SlidersHorizontal, Undo2, Users } from 'lucide-react';
import type { AutosaveState } from '../atlas/AtlasTopBar';
import { joinRoomName, ROOM_NAME_MAX, shortRoomName, softCase, splitRoomName } from '../atlas/atlasModel';
import { Button, DIM, IconButton, MenuItem, MenuLine, Popover } from '../atlas/ui';
import type { RoomNavLink } from '../../game/worldSchema';

export interface ViewChoice {
  label: string;
  about: string;
  on: boolean;
  onToggle: () => void;
}

export interface EditorTopBarProps {
  name: string;
  onRename: (name: string) => void;
  /** The room is part of a world: there is a map to go back to, and rooms before and after. */
  inWorld: boolean;
  nav: { prev: RoomNavLink | null; next: RoomNavLink | null };
  onGoTo: (roomId: string) => void;
  onMap: () => void;
  onExit: () => void;
  autosave?: AutosaveState;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  views: ViewChoice[];
  settingsOpen: boolean;
  onSettings: () => void;
  onSave: () => void;
  onShare: () => void;
  onCode: () => void;
  onStartFrom: () => void;
  onRestore?: () => void;
  onKeys: () => void;
  /** Why the room cannot be played yet. */
  blocked?: string;
  onPlay: () => void;
  onPlayWorld?: () => void;
  onPlayWorldTogether?: () => void;
  onPlayTogether: () => void;
}

const savedText = (state: AutosaveState | undefined): string =>
  state === undefined ? 'Pense à enregistrer (Ctrl+S)' : state === 'pending' ? 'Enregistrement…' : state === 'error' ? 'Pas enregistré : le navigateur est plein' : 'Enregistré';

export const EditorTopBar: React.FC<EditorTopBarProps> = (p) => {
  const [open, setOpen] = useState<'view' | 'more' | 'play' | null>(null);
  const toggle = (which: 'view' | 'more' | 'play') => setOpen((v) => (v === which ? null : which));
  const close = () => setOpen(null);
  const then = (act: () => void) => () => {
    close();
    act();
  };
  const { chapter, short } = splitRoomName(p.name);
  // An empty name is only being typed: the room keeps the last one.
  const [typed, setTyped] = useState<string | null>(null);
  const step = (dir: 'prev' | 'next', Icon: React.FC<{ className?: string }>) => {
    const to = p.nav[dir];
    const word = dir === 'prev' ? 'précédente' : 'suivante';
    return (
      <IconButton label={to ? `Salle ${word} : ${shortRoomName(to.name)}` : `Pas de salle ${word}`} data-room-nav={dir} disabled={!to} onClick={() => to && p.onGoTo(to.roomId)}>
        <Icon className="w-5 h-5" />
      </IconButton>
    );
  };

  return (
    <header className="relative z-40 h-14 shrink-0 px-3 flex items-center gap-1.5 bg-[#0c1228] border-b border-[#94aae6]/14">
      {p.inWorld ? (
        <Button tone="quiet" title="Retour à la carte du monde" className="!px-2.5" onClick={p.onMap}>
          <MapIcon className="w-[18px] h-[18px]" />
          Carte
        </Button>
      ) : (
        <IconButton label="Retour à l’accueil" data-pad-skip-default="true" onClick={p.onExit}>
          <ArrowLeft className="w-[18px] h-[18px]" />
        </IconButton>
      )}

      <div className="flex items-center min-w-0">
        {p.inWorld && step('prev', ChevronLeft)}
        <div className="w-[230px] min-w-0 px-1">
          <input
            type="text"
            aria-label="Nom de la salle"
            title="Nom de la salle"
            value={typed ?? short}
            maxLength={Math.max(8, ROOM_NAME_MAX - (chapter ? chapter.length + 3 : 0))}
            onChange={(e) => {
              setTyped(e.target.value);
              if (e.target.value.trim()) p.onRename(joinRoomName(chapter, e.target.value));
            }}
            onBlur={() => setTyped(null)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === 'Escape') && e.currentTarget.blur()}
            className="block w-full h-7 px-1.5 rounded-md bg-transparent border border-transparent font-display text-[15px] font-semibold text-white truncate hover:border-[#94aae6]/25 focus:outline-none focus:border-[#8affc8] focus:bg-[#070b19]"
          />
          <span role="status" className={`block px-1.5 text-[12px] leading-4 truncate ${p.autosave === 'error' ? 'text-[#ff9db5]' : DIM}`}>
            {chapter ? `${softCase(chapter)} · ` : ''}
            {savedText(p.autosave)}
          </span>
        </div>
        {p.inWorld && step('next', ChevronRight)}
      </div>

      <div className="flex-1" />

      <IconButton label="Annuler" hint="Ctrl+Z" disabled={!p.canUndo} onClick={p.onUndo}>
        <Undo2 className="w-[18px] h-[18px]" />
      </IconButton>
      <IconButton label="Rétablir" hint="Ctrl+Y" disabled={!p.canRedo} onClick={p.onRedo}>
        <Redo2 className="w-[18px] h-[18px]" />
      </IconButton>

      <div className="relative ml-2">
        <Button tone="quiet" className={`!px-2.5 ${open === 'view' ? 'bg-[#1b2750] text-white' : ''}`} data-opener aria-expanded={open === 'view'} onClick={() => toggle('view')}>
          <Eye className="w-[18px] h-[18px]" />
          Affichage
        </Button>
        {open === 'view' && (
          <Popover label="Affichage" onClose={close} className="absolute right-0 top-full mt-2 w-[320px]">
            {p.views.map((v) => (
              <MenuItem key={v.label} checked={v.on} onClick={v.onToggle}>
                {v.label}
                <span className={`block text-[12px] leading-4 ${DIM}`}>{v.about}</span>
              </MenuItem>
            ))}
          </Popover>
        )}
      </div>

      <Button tone="quiet" className={`!px-2.5 ${p.settingsOpen ? 'bg-[#1b2750] text-white' : ''}`} data-opener aria-expanded={p.settingsOpen} onClick={p.onSettings}>
        <SlidersHorizontal className="w-[18px] h-[18px]" />
        Réglages
      </Button>

      <div className="relative">
        <IconButton label="Plus de choix" data-opener aria-expanded={open === 'more'} on={open === 'more'} onClick={() => toggle('more')}>
          <MoreHorizontal className="w-[18px] h-[18px]" />
        </IconButton>
        {open === 'more' && (
          <Popover label="Plus de choix" onClose={close} className="absolute right-0 top-full mt-2 w-[310px]">
            <MenuItem icon={<Share2 className="w-4 h-4" />} onClick={then(p.onShare)}>
              Partager avec un code
            </MenuItem>
            <MenuItem icon={<FileJson className="w-4 h-4" />} onClick={then(p.onCode)}>
              Fichier de la salle
            </MenuItem>
            <MenuItem icon={<FolderInput className="w-4 h-4" />} onClick={then(p.onStartFrom)}>
              Repartir d’une autre salle
            </MenuItem>
            {p.onRestore && (
              <MenuItem icon={<RotateCcw className="w-4 h-4" />} onClick={then(p.onRestore)}>
                Remettre comme dans le jeu
              </MenuItem>
            )}
            <MenuLine />
            <MenuItem icon={<Save className="w-4 h-4" />} keys="Ctrl+S" onClick={then(p.onSave)}>
              Enregistrer
            </MenuItem>
            <MenuItem icon={<Keyboard className="w-4 h-4" />} keys="?" onClick={then(p.onKeys)}>
              Souris et clavier
            </MenuItem>
            <MenuItem icon={<LogOut className="w-4 h-4" />} onClick={then(p.onExit)}>
              Quitter l’éditeur
            </MenuItem>
          </Popover>
        )}
      </div>

      <div className="relative ml-2 flex">
        <Button tone="strong" title={p.blocked ?? 'Essayer cette salle (P)'} className={`!rounded-r-none ${p.blocked ? '!bg-[#ff9db5]' : ''}`} onClick={p.onPlay}>
          <Play className="w-3.5 h-3.5 fill-current" />
          Jouer
        </Button>
        <button
          type="button"
          data-opener
          aria-expanded={open === 'play'}
          aria-label="Autres façons de jouer"
          title="Autres façons de jouer"
          onClick={() => toggle('play')}
          className="w-8 h-9 ml-px grid place-items-center rounded-r-lg bg-[#8affc8] text-[#07131e] cursor-pointer hover:bg-[#a9ffd8] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
        {open === 'play' && (
          <Popover label="Jouer" onClose={close} className="absolute right-0 top-full mt-2 w-[310px]">
            <MenuItem icon={<Play className="w-4 h-4" />} keys="P" onClick={then(p.onPlay)}>
              Cette salle
            </MenuItem>
            {p.onPlayWorld && (
              <MenuItem icon={<Globe className="w-4 h-4" />} onClick={then(p.onPlayWorld)}>
                Le monde, à partir de cette salle
              </MenuItem>
            )}
            {p.onPlayWorldTogether && (
              <MenuItem icon={<Users className="w-4 h-4" />} onClick={then(p.onPlayWorldTogether)}>
                Le monde à plusieurs, à partir d’ici
              </MenuItem>
            )}
            <MenuItem icon={<Users className="w-4 h-4" />} onClick={then(p.onPlayTogether)}>
              Cette salle à plusieurs
            </MenuItem>
            <p className={`px-2.5 pt-1.5 pb-1 text-[12px] leading-[17px] ${DIM}`}>Maj+P commence là où est la souris, sans refaire toute la salle.</p>
          </Popover>
        )}
      </div>
    </header>
  );
};
