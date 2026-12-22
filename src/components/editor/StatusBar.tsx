// The line under the room: what the hand can do now, what is wrong with the room, and the zoom.

import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import type { ValidationIssue } from '../../game/types';
import { DIM, IconButton, LINE, Popover } from '../atlas/ui';

export const StatusBar: React.FC<{
  hint: React.ReactNode;
  coordRef: React.RefObject<HTMLSpanElement | null>;
  size: string;
  issues: readonly ValidationIssue[];
  zoom: number;
  onZoom: (factor: number) => void;
  onFit: () => void;
}> = ({ hint, coordRef, size, issues, zoom, onZoom, onFit }) => {
  const [open, setOpen] = useState(false);
  const errors = issues.some((i) => i.severity === 'error');
  return (
    <footer className={`h-10 shrink-0 pl-4 pr-1.5 flex items-center gap-4 bg-[#0c1228] border-t ${LINE} text-[12px] ${DIM}`}>
      <div className="flex-1 min-w-0 truncate" aria-live="polite">
        {hint}
      </div>
      <span ref={coordRef} className="shrink-0 w-[104px] text-right" />
      <span className="shrink-0">{size}</span>
      <div className="relative shrink-0">
        {issues.length === 0 ? (
          <span className="flex items-center gap-1.5 text-[#8affc8]">
            <CheckCircle2 className="w-4 h-4" />
            Prête à jouer
          </span>
        ) : (
          <button
            type="button"
            data-opener
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className={`h-7 px-2 flex items-center gap-1.5 rounded-md cursor-pointer hover:bg-[#172144] focus-visible:outline-2 focus-visible:outline-[#8affc8] ${errors ? 'text-[#ff9db5]' : 'text-[#ffd98a]'}`}
          >
            <AlertTriangle className="w-4 h-4" />
            {errors ? 'Pas encore jouable' : issues.length === 1 ? '1 conseil' : `${issues.length} conseils`}
          </button>
        )}
        {open && issues.length > 0 && (
          <Popover label="À vérifier dans la salle" onClose={() => setOpen(false)} className="absolute right-0 bottom-full mb-2 w-[340px]">
            <ul className="p-2 space-y-2.5 text-[13px] leading-[18px]">
              {issues.map((i) => (
                <li key={i.message} className="flex gap-2.5">
                  <AlertTriangle className={`mt-px w-4 h-4 shrink-0 ${i.severity === 'error' ? 'text-[#ff9db5]' : 'text-[#ffd98a]'}`} />
                  {i.message}
                </li>
              ))}
            </ul>
          </Popover>
        )}
      </div>
      <div className="shrink-0 flex items-center">
        <IconButton label="Dézoomer" className="!w-8 !h-8" onClick={() => onZoom(1 / 1.2)}>
          <ZoomOut className="w-4 h-4" />
        </IconButton>
        <span className="w-11 text-center text-[#c0cdf0]">{Math.round(zoom * 100)} %</span>
        <IconButton label="Zoomer" className="!w-8 !h-8" onClick={() => onZoom(1.2)}>
          <ZoomIn className="w-4 h-4" />
        </IconButton>
        <IconButton label="Voir toute la salle" hint="0" className="!w-8 !h-8" onClick={onFit}>
          <Maximize2 className="w-4 h-4" />
        </IconButton>
      </div>
    </footer>
  );
};
