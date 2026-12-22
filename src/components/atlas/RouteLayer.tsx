// The way from the start to the end of the world, drawn over the map, with its steps listed below.

import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { OptimalPathStep, WorldOptimalPathResult } from '../../game/worldSchema';
import { ABILITY_NAMES, shortRoomName } from './atlasModel';
import { DIM, IconButton } from './ui';

const GOLD = '#ffd166';

const tagOf = (st: OptimalPathStep): string | null =>
  st.action === 'start'
    ? 'Départ'
    : st.action === 'pickup' && st.abilityKey
      ? `+ ${ABILITY_NAMES[st.abilityKey]}`
      : st.action === 'key'
        ? '+ Clé'
        : st.action === 'boss'
          ? 'Boss'
          : st.action === 'exit'
            ? 'Sortie'
            : null;

/** Drawn inside the moving part of the map: only the zoom counts here. */
export const RouteLine = React.memo<{ path: WorldOptimalPathResult; z: number }>(({ path, z }) => {
  if (!path.reachable || path.waypoints.length < 2) return null;
  const points = path.waypoints.map((p) => `${(p.globalCol * z).toFixed(1)},${(p.globalRow * z).toFixed(1)}`).join(' ');
  let lastX = -Infinity;
  return (
    <svg className="absolute left-0 top-0 w-px h-px overflow-visible pointer-events-none">
      <polyline points={points} fill="none" stroke="#070b18" strokeOpacity={0.7} strokeWidth={6} strokeLinejoin="round" />
      <polyline points={points} fill="none" stroke={GOLD} strokeWidth={2.5} strokeDasharray="7 5" strokeLinejoin="round" />
      {path.steps.map((st) => {
        const x = st.globalCol * z;
        const y = st.globalRow * z;
        const tag = tagOf(st);
        // Far away the numbers would pile up: only those with room for themselves show.
        if (!tag && Math.abs(x - lastX) < 26) return null;
        lastX = x;
        const w = (tag?.length ?? 0) * 6.8 + 16;
        return (
          <g key={`${st.order}_${st.roomId}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <circle r={11} fill={GOLD} stroke="#070b18" strokeWidth={2} />
            <text y={4.2} textAnchor="middle" fontSize={12} fontWeight={700} fill="#1f1605">
              {st.order}
            </text>
            {tag && z > 1.6 && (
              <g transform="translate(0 25)">
                <rect x={-w / 2} y={-10} width={w} height={20} rx={6} fill="#0b1024" />
                <text y={4.2} textAnchor="middle" fontSize={12} fontWeight={600} fill={GOLD}>
                  {tag}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
});

export const RouteSteps: React.FC<{
  path: WorldOptimalPathResult;
  selectedId: string | null;
  onGoTo: (step: OptimalPathStep) => void;
  onClose: () => void;
}> = ({ path, selectedId, onGoTo, onClose }) => (
  <div className="flex items-center gap-3 h-12 pl-5 pr-2 border-t border-[#94aae6]/14 bg-[#0c1228]">
    {path.reachable ? (
      <>
        <span className="text-[13px] font-semibold text-[#ffd166] whitespace-nowrap">Du départ à la sortie</span>
        <span className={`text-[12px] whitespace-nowrap ${DIM}`}>
          {path.steps.length} étapes, environ {path.totalTiles} cases
        </span>
        <div className="flex-1 min-w-0 flex items-center gap-0.5 overflow-x-auto gp-scroll">
          {path.steps.map((st) => {
            const tag = st.action === 'traverse' || st.action === 'start' ? null : tagOf(st);
            return (
              <button
                key={`${st.order}_${st.roomId}`}
                type="button"
                onClick={() => onGoTo(st)}
                className={`h-8 px-2.5 rounded-lg text-[12px] whitespace-nowrap cursor-pointer ${
                  st.roomId === selectedId ? 'bg-[#1c2850] text-white' : 'text-[#c9d6f7] hover:bg-[#172144]'
                }`}
              >
                {st.order}. {shortRoomName(st.roomName)}
                {tag && <span className="ml-1.5 text-[#ffd166]">{tag}</span>}
              </button>
            );
          })}
        </div>
      </>
    ) : (
      <span className="flex-1 flex items-center gap-2 text-[13px] text-[#c9d6f7]">
        <AlertTriangle className="w-4 h-4 shrink-0 text-[#ffd98a]" />
        {/Aucun portail/.test(path.reason ?? '')
          ? 'Ce monde n’a pas encore de fin : ajoute une sortie ou un boss dans une salle.'
          : 'Pas de chemin trouvé. Ce calcul ne connaît pas toutes les façons de passer : essaie en jouant.'}
      </span>
    )}
    <IconButton label="Cacher le chemin" onClick={onClose}>
      <X className="w-4 h-4" />
    </IconButton>
  </div>
);
