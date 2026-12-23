// The settings a block or an object has: the same controls whether it is about to be placed or already in the room.

import React from 'react';
import { CONVEYOR_SPEEDS } from '../../game/conveyors';
import { orientationsOf } from '../../game/orientation';
import { isPortalTile } from '../../game/portals';
import { isCritter } from '../../game/simulation/critters';
import { reachSpec } from '../../game/reach';
import { TileType, type PaletteItem, type Rotation } from '../../game/types';
import { DIM, INK } from '../atlas/ui';
import { PortalSettingsControls, type PortalBrushSettings } from '../PortalSettings';

export interface ThingValues {
  rotation: Rotation;
  moveDist: number;
  moveSpeed: number;
  arcDeg: number;
  arcRadius: number;
  /** Reach of a fan or an ice piston. */
  reach: number;
  /** Speed code of a belt. */
  belt: number;
  portal: PortalBrushSettings;
  /** Side of the set a creature lives on. */
  face: 0 | 1 | 2;
}

interface MoveRange {
  dist?: { label: string; min: number; max: number; step: number; def: number; zero?: string };
  speed?: { min: number; max: number; step: number; def: number };
}

/** What can be set on the things that move, and what they do when nothing is. */
export const MOVES: Partial<Record<NonNullable<PaletteItem['entityKind']>, MoveRange>> = {
  plat_h: { dist: { label: 'Distance de chaque côté', min: 0.2, max: 12, step: 0.1, def: 1.3 }, speed: { min: 0.1, max: 6, step: 0.05, def: 1.15 } },
  plat_v: { dist: { label: 'Distance de chaque côté', min: 0.2, max: 12, step: 0.1, def: 1.85 }, speed: { min: 0.1, max: 6, step: 0.05, def: 1.05 } },
  zip_track: { dist: { label: 'Longueur du rail', min: 1, max: 12, step: 1, def: 5 } },
  plat_arc: { speed: { min: 0.1, max: 6, step: 0.05, def: 1.2 } },
  chase: { speed: { min: 2, max: 7, step: 0.1, def: 4.1 } },
  grapple_node: { dist: { label: 'Rail de chaque côté', min: 0, max: 12, step: 0.5, def: 0, zero: 'ne bouge pas' }, speed: { min: 0.4, max: 3.2, step: 0.1, def: 1.57 } },
};

export const hasSettings = (item: PaletteItem): boolean =>
  Boolean(
    orientationsOf(item) || (item.entityKind && (MOVES[item.entityKind] || isCritter(item.entityKind))) || item.tileType === TileType.CONVEY_L || item.tileType === TileType.CONVEY_R || (item.layer === 'tile' && reachSpec(item.tileType))
  );

const cells = (n: number) => `${Number(n.toFixed(2)).toLocaleString('fr-FR')} case${n >= 2 ? 's' : ''}`;

export const Slider: React.FC<{
  label: string;
  value: number;
  text: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  /** The hand let go: the change is one step to undo. */
  onDone?: () => void;
}> = ({ label, value, text, min, max, step, onChange, onDone }) => (
  <label className="block">
    <span className="flex items-center justify-between gap-2 text-[12px]">
      <span className={DIM}>{label}</span>
      <span className={INK}>{text}</span>
    </span>
    <input
      type="range"
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      onPointerUp={onDone}
      onKeyUp={onDone}
      onBlur={onDone}
      className="mt-1 w-full h-5 accent-[#8affc8] cursor-pointer"
    />
  </label>
);

export function Choices<T extends string | number>({ label, options, value, onPick }: { label: string; options: ReadonlyArray<{ value: T; label: string; hint?: string }>; value: T; onPick: (value: T) => void }) {
  const short = options.every((o) => o.label.length < 8);
  return (
    <div>
      <div className={`mb-1.5 text-[12px] ${DIM}`}>{label}</div>
      <div role="radiogroup" aria-label={label} className={`grid gap-1 p-1 rounded-lg bg-[#070b19] ${short ? '' : 'grid-cols-2'}`} style={short ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` } : undefined}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            title={o.hint ?? o.label}
            onClick={() => onPick(o.value)}
            className={`min-h-8 px-1.5 py-1 rounded-md text-[12px] leading-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#8affc8] ${o.value === value ? 'bg-[#8affc8] text-[#07131e] font-semibold' : 'text-[#c9d6f7] hover:bg-[#172144]'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const ARCS = [90, 150, 180, 360].map((value) => ({ value, label: value === 360 ? 'Tour' : `${value}°` }));

export const ThingSettings: React.FC<{
  item: PaletteItem;
  values: ThingValues;
  /** A choice made in one go. */
  onPick: (patch: Partial<ThingValues>) => void;
  /** While a slider is held, then when it is let go. */
  onSlide: (patch: Partial<ThingValues>) => void;
  onSlideEnd?: () => void;
  onBelt: (tile: TileType.CONVEY_L | TileType.CONVEY_R) => void;
}> = ({ item, values, onPick, onSlide, onSlideEnd, onBelt }) => {
  const ways = orientationsOf(item);
  const move = item.entityKind ? MOVES[item.entityKind] : undefined;
  const reach = item.layer === 'tile' ? reachSpec(item.tileType) : null;
  const isBelt = item.tileType === TileType.CONVEY_L || item.tileType === TileType.CONVEY_R;
  const isPortal = item.layer === 'tile' && item.tileType !== undefined && isPortalTile(item.tileType);
  return (
    <div className="space-y-3.5">
      {isPortal && <PortalSettingsControls value={values.portal} onChange={(portal) => onPick({ portal })} />}
      {item.entityKind && isCritter(item.entityKind) && (
        <Choices
          label="Vit"
          options={[{ value: 0, label: 'Devant' }, { value: 1, label: 'Derrière' }, { value: 2, label: 'Les deux' }]}
          value={values.face}
          onPick={(face) => onPick({ face: face as 0 | 1 | 2 })}
        />
      )}
      {isBelt && (
        <Choices
          label="Sens"
          options={[
            { value: TileType.CONVEY_L, label: '←', hint: 'Vers la gauche' },
            { value: TileType.CONVEY_R, label: '→', hint: 'Vers la droite' },
          ]}
          value={item.tileType!}
          onPick={(t) => onBelt(t as TileType.CONVEY_L)}
        />
      )}
      {isBelt && <Choices label="Vitesse" options={CONVEYOR_SPEEDS.map((s) => ({ value: s.code, label: s.label, hint: `${s.mult}× la vitesse normale` }))} value={values.belt} onPick={(belt) => onPick({ belt })} />}
      {ways && (
        <Choices
          label={isPortal ? 'Côté par où l’on sort' : item.tileType === TileType.WIND ? 'Souffle vers' : item.entityKind === 'plat_arc' ? 'Côté de l’arc' : 'Sens'}
          options={ways}
          value={values.rotation}
          onPick={(rotation) => onPick({ rotation })}
        />
      )}
      {item.entityKind === 'plat_arc' && (
        <>
          <Slider label="Longueur de l’arc" value={values.arcDeg} text={values.arcDeg >= 360 ? 'tour complet' : `${Math.round(values.arcDeg)}°`} min={15} max={360} step={5} onChange={(arcDeg) => onSlide({ arcDeg })} onDone={onSlideEnd} />
          <Choices label="Tout prêts" options={ARCS} value={Math.round(values.arcDeg)} onPick={(arcDeg) => onPick({ arcDeg })} />
          <Slider label="Rayon" value={values.arcRadius} text={cells(values.arcRadius)} min={0.4} max={10} step={0.1} onChange={(arcRadius) => onSlide({ arcRadius })} onDone={onSlideEnd} />
        </>
      )}
      {move?.dist && (
        <Slider
          label={move.dist.label}
          value={values.moveDist}
          text={values.moveDist === 0 && move.dist.zero ? move.dist.zero : cells(values.moveDist)}
          min={move.dist.min}
          max={move.dist.max}
          step={move.dist.step}
          onChange={(moveDist) => onSlide({ moveDist })}
          onDone={onSlideEnd}
        />
      )}
      {move?.speed && !(item.entityKind === 'grapple_node' && values.moveDist === 0) && (
        <Slider
          label="Vitesse"
          value={values.moveSpeed}
          text={`× ${values.moveSpeed.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}`}
          min={move.speed.min}
          max={move.speed.max}
          step={move.speed.step}
          onChange={(moveSpeed) => onSlide({ moveSpeed })}
          onDone={onSlideEnd}
        />
      )}
      {reach && (
        <Slider
          label={item.tileType === TileType.WIND ? 'Portée du souffle' : 'Blocs de glace poussés'}
          value={values.reach}
          text={`${cells(values.reach)}${values.reach === reach.def ? ' (normal)' : ''}`}
          min={reach.min}
          max={reach.max}
          step={1}
          onChange={(n) => onSlide({ reach: n })}
          onDone={onSlideEnd}
        />
      )}
    </div>
  );
};
