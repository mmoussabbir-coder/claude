import React, { useState } from 'react';
import { ArrowLeft, ChevronDown, ClipboardPaste, Clapperboard, FileDown, Import, Keyboard, MoreHorizontal, Play, Plus, Redo2, Save, Settings2, Undo2, Users } from 'lucide-react';
import type { DraftSummary, StudioWorldChoice } from '../../game/studioWorlds';
import type { WorldData } from '../../game/types';
import { Button, DIM, IconButton, MenuItem, MenuLine, Popover } from './ui';
import { WorldMenu } from './WorldMenu';

export type AutosaveState = 'idle' | 'pending' | 'saved' | 'error';

export type TopBarAction = 'addApart' | 'paste' | 'importRoom' | 'settings' | 'scenes' | 'file' | 'save' | 'keys';

interface AtlasTopBarProps {
  world: WorldData;
  isGameWorld: boolean;
  drafts: DraftSummary[];
  autosaveState?: AutosaveState;
  canUndo: boolean;
  canRedo: boolean;
  canPaste: boolean;
  onBack: () => void;
  onOpenWorld?: (choice: StudioWorldChoice) => void;
  onDeleteDraft?: (id: string) => void;
  onRename: (name: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onAction: (action: TopBarAction) => void;
  onShare?: () => void;
  onPlay: () => void;
  onPlayTogether?: () => void;
}

/** What the line under the world's name says about saving: nothing to do, unless storage is full. */
const savedText = (state: AutosaveState | undefined): string =>
  state === undefined ? 'Pas encore enregistré tout seul' : state === 'pending' ? 'Enregistrement…' : 'Enregistré';

export const AtlasTopBar: React.FC<AtlasTopBarProps> = (p) => {
  const [open, setOpen] = useState<'worlds' | 'more' | 'play' | null>(null);
  const toggle = (which: 'worlds' | 'more' | 'play') => setOpen((v) => (v === which ? null : which));
  const close = () => setOpen(null);
  const act = (action: TopBarAction) => {
    close();
    p.onAction(action);
  };
  const full = p.autosaveState === 'error';

  return (
    <header className="relative z-40 h-14 shrink-0 px-3 flex items-center gap-2 bg-[#0c1228] border-b border-[#94aae6]/14">
      <IconButton label="Retour à l’accueil" data-pad-skip-default="true" onClick={p.onBack}>
        <ArrowLeft className="w-[18px] h-[18px]" />
      </IconButton>

      <div className="relative min-w-0">
        <button
          type="button"
          data-opener
          aria-expanded={open === 'worlds'}
          aria-label={`Monde : ${p.world.name}. Changer de monde`}
          title="Changer de monde"
          onClick={() => toggle('worlds')}
          className={`max-w-full h-11 pl-2.5 pr-2 flex items-center gap-2.5 rounded-lg text-left cursor-pointer hover:bg-[#172144] focus-visible:outline-2 focus-visible:outline-[#8affc8] ${open === 'worlds' ? 'bg-[#172144]' : ''}`}
        >
          <span className="min-w-0">
            <span className="block font-display text-[15px] leading-5 font-semibold text-white truncate">{p.isGameWorld ? 'Gravity Protocol' : p.world.name || 'Sans nom'}</span>
            <span role="status" className={`block text-[12px] leading-4 truncate ${full ? 'text-[#ff9db5]' : DIM}`}>
              {full ? 'Pas enregistré : le navigateur est plein. Télécharge le fichier du monde.' : `${p.isGameWorld ? 'Le jeu' : 'Mon monde'}, ${savedText(p.autosaveState).toLowerCase()}`}
            </span>
          </span>
          <ChevronDown className={`w-4 h-4 shrink-0 ${DIM}`} />
        </button>
        {open === 'worlds' && (
          <WorldMenu
            world={p.world}
            isGameWorld={p.isGameWorld}
            drafts={p.drafts}
            onOpenWorld={p.onOpenWorld}
            onDeleteDraft={p.onDeleteDraft}
            onRename={p.onRename}
            onClose={close}
          />
        )}
      </div>

      <div className="flex-1" />

      <IconButton label="Annuler" hint="Ctrl+Z" disabled={!p.canUndo} onClick={p.onUndo}>
        <Undo2 className="w-[18px] h-[18px]" />
      </IconButton>
      <IconButton label="Rétablir" hint="Ctrl+Y" disabled={!p.canRedo} onClick={p.onRedo}>
        <Redo2 className="w-[18px] h-[18px]" />
      </IconButton>

      <div className="relative ml-1">
        <IconButton label="Plus de choix" data-opener aria-expanded={open === 'more'} on={open === 'more'} onClick={() => toggle('more')}>
          <MoreHorizontal className="w-[18px] h-[18px]" />
        </IconButton>
        {open === 'more' && (
          <Popover label="Plus de choix" onClose={close} className="absolute right-0 top-full mt-2 w-[288px]">
            <MenuItem icon={<Plus className="w-4 h-4" />} onClick={() => act('addApart')}>
              Ajouter une salle à part
            </MenuItem>
            <MenuItem icon={<ClipboardPaste className="w-4 h-4" />} keys="Ctrl+V" disabled={!p.canPaste} onClick={() => act('paste')}>
              Coller la salle copiée
            </MenuItem>
            <MenuItem icon={<Import className="w-4 h-4" />} onClick={() => act('importRoom')}>
              Reprendre une salle existante
            </MenuItem>
            <MenuLine />
            <MenuItem icon={<Clapperboard className="w-4 h-4" />} onClick={() => act('scenes')}>
              Scènes <span className={`ml-1 ${DIM}`}>{p.world.cutscenes.length}</span>
            </MenuItem>
            <MenuItem icon={<Settings2 className="w-4 h-4" />} onClick={() => act('settings')}>
              Réglages du monde
            </MenuItem>
            <MenuItem icon={<FileDown className="w-4 h-4" />} onClick={() => act('file')}>
              Fichier du monde
            </MenuItem>
            {p.autosaveState === undefined && (
              <MenuItem icon={<Save className="w-4 h-4" />} onClick={() => act('save')}>
                Enregistrer
              </MenuItem>
            )}
            <MenuLine />
            <MenuItem icon={<Keyboard className="w-4 h-4" />} onClick={() => act('keys')}>
              Souris et clavier
            </MenuItem>
          </Popover>
        )}
      </div>

      {p.onShare && (
        <Button tone="quiet" title="Donner ce monde à d’autres joueurs avec un code" onClick={p.onShare}>
          Partager
        </Button>
      )}

      <div className="relative flex">
        <Button tone="strong" className={p.onPlayTogether ? 'rounded-r-none' : ''} title="Jouer ce monde depuis le départ" onClick={p.onPlay}>
          <Play className="w-3.5 h-3.5 fill-current" />
          Jouer
        </Button>
        {p.onPlayTogether && (
          <button
            type="button"
            data-opener
            aria-expanded={open === 'play'}
            aria-label="Autres façons de jouer"
            title="Autres façons de jouer"
            onClick={() => toggle('play')}
            className="h-9 w-8 grid place-items-center rounded-r-lg bg-[#8affc8] text-[#07131e] border-l border-[#07131e]/25 hover:bg-[#a9ffd8] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#8affc8]"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        )}
        {open === 'play' && (
          <Popover label="Autres façons de jouer" onClose={close} className="absolute right-0 top-full mt-2 w-[248px]">
            <MenuItem
              icon={<Play className="w-4 h-4" />}
              onClick={() => {
                close();
                p.onPlay();
              }}
            >
              Jouer seul depuis le départ
            </MenuItem>
            <MenuItem
              icon={<Users className="w-4 h-4" />}
              onClick={() => {
                close();
                p.onPlayTogether?.();
              }}
            >
              Jouer à plusieurs
            </MenuItem>
          </Popover>
        )}
      </div>
    </header>
  );
};
