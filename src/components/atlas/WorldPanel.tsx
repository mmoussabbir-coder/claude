// The world's own settings, shown in place of the room: what Nova knows at the start, where it
// begins, and what deserves a look.

import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { AbilityKey, WorldData, WorldValidationIssue } from '../../game/types';
import { ABILITY_NAMES, ABILITY_ORDER, shortRoomName } from './atlasModel';
import { Button, DIM, IconButton, INK, LINE, Switch } from './ui';

export const PanelShell: React.FC<{ title: string; wide?: boolean; before?: React.ReactNode; onClose: () => void; children: React.ReactNode }> = ({ title, wide, before, onClose, children }) => (
  <aside aria-label={title} className={`${wide ? 'w-[372px]' : 'w-[312px]'} shrink-0 flex flex-col min-h-0 bg-[#0c1228] border-l border-[#94aae6]/14`}>
    <div className={`shrink-0 h-14 pr-2.5 flex items-center gap-1 ${before ? 'pl-2.5' : 'pl-5'}`}>
      {before}
      <h2 className="flex-1 min-w-0 font-display text-[16px] font-semibold text-white truncate">{title}</h2>
      <IconButton label="Fermer" onClick={onClose}>
        <X className="w-4 h-4" />
      </IconButton>
    </div>
    <div className="flex-1 min-h-0 overflow-y-auto gp-scroll">{children}</div>
  </aside>
);

export const WorldPanel: React.FC<{
  world: WorldData;
  chapters: number;
  onClose: () => void;
  onGoTo: (roomId: string) => void;
  onPower: (key: AbilityKey, on: boolean) => void;
  onRepairAll: () => void;
}> = ({ world, chapters, onClose, onGoTo, onPower, onRepairAll }) => {
  const start = world.rooms.find((r) => r.level.id === world.startRoomId);
  return (
    <PanelShell title="Réglages du monde" onClose={onClose}>
      <p className={`px-5 -mt-2 pb-5 text-[12px] ${DIM}`}>
        {world.rooms.length} salle{world.rooms.length > 1 ? 's' : ''}
        {chapters > 1 && ` en ${chapters} chapitres`}
      </p>
      <section className="px-5 pb-5">
        <h3 className={`text-[13px] font-semibold ${INK}`}>Salle de départ</h3>
        <button
          type="button"
          disabled={!start}
          onClick={() => start && onGoTo(start.level.id)}
          className="mt-1 text-[13px] text-[#8affc8] cursor-pointer hover:underline underline-offset-2"
        >
          {start ? start.level.name : 'Aucune'}
        </button>
        <p className={`mt-1 text-[12px] leading-[18px] ${DIM}`}>Pour en changer : clic droit sur une salle, puis « Commencer le monde ici ».</p>
      </section>

      <section className={`px-5 py-5 border-t ${LINE}`}>
        <h3 className={`text-[13px] font-semibold ${INK}`}>Pouvoirs au départ</h3>
        <p className={`mt-1 mb-2 text-[12px] leading-[18px] ${DIM}`}>Ce que Nova sait faire dès le début. Les autres se trouvent dans les salles.</p>
        {ABILITY_ORDER.map((k) => (
          <Switch key={k} on={Boolean(world.startAbilities[k])} label={ABILITY_NAMES[k]} onChange={(on) => onPower(k, on)}>
            <span className={`w-[232px] py-2 text-left text-[13px] ${INK}`}>{ABILITY_NAMES[k]}</span>
          </Switch>
        ))}
      </section>

      <section className={`px-5 py-5 border-t ${LINE}`}>
        <h3 className={`text-[13px] font-semibold ${INK}`}>Passages</h3>
        <p className={`mt-1 mb-3 text-[12px] leading-[18px] ${DIM}`}>Ouvre et aligne les passages entre les salles qui se touchent, et referme ceux qui donnent dans le vide.</p>
        <Button className="w-full" onClick={onRepairAll}>
          Ouvrir tous les passages
        </Button>
      </section>
    </PanelShell>
  );
};

export const IssueList: React.FC<{ world: WorldData; issues: WorldValidationIssue[]; onGoTo: (roomId: string) => void }> = ({ world, issues, onGoTo }) => (
  <ul className="mt-1 -mx-2">
    {[...issues]
      .sort((a, b) => Number(b.severity === 'error') - Number(a.severity === 'error'))
      .map((i, n) => {
        const room = i.roomId ? world.rooms.find((r) => r.level.id === i.roomId) : null;
        const body = (
          <>
            <AlertTriangle className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${i.severity === 'error' ? 'text-[#ff8aa6]' : 'text-[#ffd98a]'}`} />
            <span className="min-w-0">
              {room && <span className="block text-[13px] font-semibold truncate">{shortRoomName(room.level.name)}</span>}
              <span className={`block text-[12px] leading-[18px] ${room ? DIM : ''}`}>{i.message.replace(/^\[[^\]]*\]\s*/, '')}</span>
            </span>
          </>
        );
        const cls = `w-full px-2 py-1.5 flex gap-2.5 text-left rounded-lg ${INK}`;
        return (
          <li key={n}>
            {room ? (
              <button type="button" onClick={() => onGoTo(room.level.id)} className={`${cls} cursor-pointer hover:bg-[#172144]`}>
                {body}
              </button>
            ) : (
              <div className={cls}>{body}</div>
            )}
          </li>
        );
      })}
  </ul>
);
