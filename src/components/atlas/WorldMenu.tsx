// The list of worlds behind the world's name: the game, your worlds, a new one.

import React, { useState } from 'react';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { DRAFT_TEMPLATES, type DraftSummary, type StudioWorldChoice } from '../../game/studioWorlds';
import type { WorldData } from '../../game/types';
import { DIM, FIELD, IconButton, Label, MenuLine, Popover } from './ui';

const ROW = 'w-full px-2.5 py-2 flex items-center gap-2.5 rounded-lg text-left cursor-pointer hover:bg-[#22305f] focus-visible:outline-2 focus-visible:outline-[#8affc8]';

const Row: React.FC<{ title: string; detail?: string; current?: boolean; icon?: React.ReactNode; onClick: () => void }> = ({ title, detail, current, icon, onClick }) => (
  <button type="button" onClick={onClick} aria-current={current || undefined} className={`${ROW} ${current ? 'bg-[#1c2850]' : ''}`}>
    {icon}
    <span className="min-w-0 flex-1">
      <span className="block text-[13px] font-semibold truncate">{title}</span>
      {detail && <span className={`block text-[12px] ${DIM}`}>{detail}</span>}
    </span>
    {current && <span className="w-2 h-2 rounded-full bg-[#8affc8] shrink-0" title="Ouvert" />}
  </button>
);

export const WorldMenu: React.FC<{
  world: WorldData;
  isGameWorld: boolean;
  drafts: DraftSummary[];
  onOpenWorld?: (choice: StudioWorldChoice) => void;
  onDeleteDraft?: (id: string) => void;
  onRename: (name: string) => void;
  onClose: () => void;
}> = ({ world, isGameWorld, drafts, onOpenWorld, onDeleteDraft, onRename, onClose }) => {
  const [models, setModels] = useState(false);
  const open = (choice: StudioWorldChoice) => {
    onClose();
    onOpenWorld?.(choice);
  };
  return (
    <Popover label="Mondes" onClose={onClose} className="absolute left-0 top-full mt-2 w-[360px] max-h-[calc(100vh-90px)] overflow-y-auto gp-scroll">
      {!isGameWorld && (
        <>
          <div className="px-2.5 pt-1.5 pb-2">
            <Label text="Nom de ce monde">
              <input type="text" value={world.name} maxLength={44} onChange={(e) => onRename(e.target.value)} className={`${FIELD} h-9 font-semibold`} />
            </Label>
          </div>
          <MenuLine />
        </>
      )}
      {onOpenWorld && (
        <>
          <Row title="Gravity Protocol" detail="Le monde du jeu : ce que tu changes ici change la partie" current={isGameWorld} onClick={() => open({ kind: 'game' })} />
          <div className={`px-2.5 pt-3 pb-1 text-[12px] ${DIM}`}>Mes mondes, à part du jeu</div>
          {drafts.map((d) => (
            <div key={d.id} className="flex items-center gap-1">
              <div className="flex-1 min-w-0">
                <Row
                  title={d.name}
                  detail={`${d.rooms} salle${d.rooms > 1 ? 's' : ''}${d.updatedAt ? `, modifié le ${new Date(d.updatedAt).toLocaleDateString('fr-FR')}` : ''}`}
                  current={!isGameWorld && d.id === world.id}
                  onClick={() => open({ kind: 'draft', id: d.id })}
                />
              </div>
              {onDeleteDraft && (
                <IconButton
                  label={`Supprimer « ${d.name} »`}
                  className="hover:!text-[#ff9db5]"
                  onClick={() => {
                    if (window.confirm(`Supprimer le monde « ${d.name} » ? Il sera effacé pour toujours (le jeu n’est pas touché).`)) onDeleteDraft(d.id);
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                </IconButton>
              )}
            </div>
          ))}
          <Row title="Nouveau monde" detail="Une salle vide pour commencer" icon={<Plus className="w-4 h-4 text-[#8affc8] shrink-0" />} onClick={() => open({ kind: 'new' })} />
          <button type="button" aria-expanded={models} onClick={() => setModels((v) => !v)} className={`${ROW} text-[13px]`}>
            <ChevronDown className={`w-4 h-4 ${DIM} transition-transform ${models ? '' : '-rotate-90'}`} />
            Partir d’un modèle
          </button>
          {models && (
            <div className="pl-6">
              {DRAFT_TEMPLATES.map((tpl) => (
                <Row key={tpl.id} title={tpl.label} detail={tpl.detail} onClick={() => open({ kind: 'template', template: tpl.id })} />
              ))}
            </div>
          )}
        </>
      )}
    </Popover>
  );
};
