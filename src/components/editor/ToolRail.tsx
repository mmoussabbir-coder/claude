// What the hand does in the room. Each tool has its name under it and its key beside the name.

import React from 'react';
import { Brush, Eraser, MousePointer2, PaintBucket, Pipette, RotateCw, Square } from 'lucide-react';
import type { EditorTool } from '../../game/types';
import { LINE } from '../atlas/ui';

export const TOOLS: ReadonlyArray<{ id: EditorTool; label: string; key: string; about: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'select', label: 'Choisir', key: 'S', about: 'Choisir, déplacer, copier et régler ce qui est posé', icon: MousePointer2 },
  { id: 'brush', label: 'Pinceau', key: 'B', about: 'Poser le bloc en main', icon: Brush },
  { id: 'rect', label: 'Rectangle', key: 'U', about: 'Poser un rectangle du bloc en main', icon: Square },
  { id: 'fill', label: 'Remplir', key: 'G', about: 'Remplir tout un espace fermé', icon: PaintBucket },
  { id: 'erase', label: 'Gomme', key: 'X', about: 'Effacer (le clic droit efface avec tous les outils)', icon: Eraser },
  { id: 'rotate', label: 'Tourner', key: 'T', about: 'Tourner ce qui est posé', icon: RotateCw },
  { id: 'eyedropper', label: 'Pipette', key: 'I', about: 'Prendre en main un bloc de la salle (ou Alt + clic)', icon: Pipette },
];

export const toolLabel = (tool: EditorTool): string => TOOLS.find((t) => t.id === tool)?.label ?? '';

export const ToolRail: React.FC<{ tool: EditorTool; onTool: (tool: EditorTool) => void }> = ({ tool, onTool }) => (
  <nav aria-label="Outils" className={`w-[76px] shrink-0 py-2 px-1.5 flex flex-col gap-1 overflow-y-auto gp-scroll bg-[#0c1228] border-r ${LINE}`}>
    {TOOLS.map((t) => {
      const on = tool === t.id;
      return (
        <button
          key={t.id}
          type="button"
          aria-pressed={on}
          aria-label={t.label}
          title={`${t.about} (${t.key})`}
          onClick={() => onTool(t.id)}
          className={`relative h-[58px] shrink-0 flex flex-col items-center justify-center gap-1.5 rounded-lg cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#8affc8] ${
            on ? 'bg-[#8affc8] text-[#07131e]' : 'text-[#c0cdf0] hover:bg-[#172144] hover:text-white'
          }`}
        >
          <t.icon className="w-5 h-5" />
          <span className={`text-[12px] leading-none ${on ? 'font-semibold' : ''}`}>{t.label}</span>
          <span aria-hidden="true" className={`absolute right-1.5 top-1 text-[12px] leading-none ${on ? 'text-[#07131e]/70' : 'text-[#7485b3]'}`}>
            {t.key}
          </span>
        </button>
      );
    })}
  </nav>
);
