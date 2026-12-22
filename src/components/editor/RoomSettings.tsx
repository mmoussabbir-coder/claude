// The settings of the room itself: its look, its size, what the player can do in it.

import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Users, X } from 'lucide-react';
import { MAX_COLS, MAX_ROWS, MIN_COLS, MIN_ROWS, type ResizeSides } from '../../game/levelSchema';
import type { GameStyle } from '../../game/style';
import { ZONE_LIST, type LevelData } from '../../game/types';
import type { RoomNavDir, RoomNavLink } from '../../game/worldSchema';
import { ABILITY_NAMES, ABILITY_ORDER, shortRoomName, zoneName } from '../atlas/atlasModel';
import { Button, DIM, FIELD, Fold, IconButton, INK, Switch } from '../atlas/ui';
import { StylePicker } from '../StylePicker';
import { Choices } from './ThingSettings';

type Section = 'size' | 'powers' | 'hint' | 'around' | 'scenes' | 'together';
const OPEN_KEY = 'gp_editor_open_settings';
const ARROWS: Record<RoomNavDir, React.FC<{ className?: string }>> = { left: ArrowLeft, right: ArrowRight, up: ArrowUp, down: ArrowDown };

export const RoomSettings: React.FC<{
  level: LevelData;
  onCommit: (level: LevelData) => void;
  onHint: (hint: string) => void;
  onApplyStyleToAll?: (style: GameStyle) => void;
  onResize: (cols: number, rows: number, sides: ResizeSides) => void;
  /** Rooms that touch this one (none outside a world). */
  around: RoomNavLink[];
  onGoTo: (roomId: string) => void;
  onOpenPassages?: () => void;
  onShowCell: (col: number, row: number) => void;
  sceneTitle: (sceneId: string | undefined) => string;
  showPlaces: boolean;
  onShowPlaces: () => void;
  onPlayTogether: () => void;
  onClose: () => void;
}> = (p) => {
  const { level } = p;
  const [open, setOpen] = useState<Section[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(OPEN_KEY) ?? '[]') as Section[];
    } catch {
      return [];
    }
  });
  const fold = (id: Section, title: string, children: React.ReactNode, count?: number) => (
    <Fold
      title={title}
      count={count}
      open={open.includes(id)}
      onToggle={() => {
        const next = open.includes(id) ? open.filter((s) => s !== id) : [...open, id];
        setOpen(next);
        try {
          localStorage.setItem(OPEN_KEY, JSON.stringify(next));
        } catch {
          // Storage closed: remembered until the editor is left.
        }
      }}
    >
      {children}
    </Fold>
  );
  const scenes = level.entities.filter((e) => e.kind === 'story_trigger');
  const places = level.entities.filter((e) => e.kind === 'spawn_slot').length;

  return (
    <aside
      aria-label="Réglages de la salle"
      onPointerDown={(e) => e.stopPropagation()}
      className="absolute top-3 right-3 bottom-3 z-20 w-[324px] flex flex-col rounded-xl bg-[#101836] ring-1 ring-[#94aae6]/20 shadow-[0_18px_50px_rgba(0,0,0,0.5)] overflow-hidden"
    >
      <div className="h-12 shrink-0 pl-5 pr-2 flex items-center justify-between">
        <h2 className={`text-[15px] font-semibold ${INK}`}>Réglages de la salle</h2>
        <IconButton label="Fermer" onClick={p.onClose}>
          <X className="w-4 h-4" />
        </IconButton>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto gp-scroll">
        <div className="px-5 pb-5 space-y-5">
          <StylePicker level={level} onChange={p.onCommit} onApplyToAll={p.onApplyStyleToAll} />
          <div>
            <div className={`mb-1.5 text-[12px] ${DIM}`}>Ambiance</div>
            <div className="grid grid-cols-2 gap-1">
              {ZONE_LIST.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  aria-pressed={level.zone === z.id}
                  onClick={() => level.zone !== z.id && p.onCommit({ ...level, zone: z.id, updatedAt: Date.now() })}
                  className={`h-9 px-2 flex items-center gap-2 rounded-lg text-left text-[12px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#8affc8] ${level.zone === z.id ? 'bg-[#22305f] text-white ring-2 ring-[#8affc8]' : 'text-[#c0cdf0] hover:bg-[#172144]'}`}
                >
                  <span className="w-5 h-5 shrink-0 rounded-md" style={{ background: `linear-gradient(135deg, ${z.wall} 50%, ${z.accent} 50%)` }} />
                  <span className="leading-[14px]">{zoneName(z.id)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {fold('size', 'Taille', <SizeForm key={`${level.cols}x${level.rows}`} level={level} onResize={p.onResize} />)}
        {fold(
          'powers',
          'Pouvoirs du joueur',
          <div className="space-y-2.5">
            {ABILITY_ORDER.map((key) => (
              <div key={key} className={`flex items-center justify-between text-[13px] ${INK}`}>
                {ABILITY_NAMES[key]}
                <Switch on={Boolean(level.abilities[key])} label={ABILITY_NAMES[key]} onChange={(on) => p.onCommit({ ...level, abilities: { ...level.abilities, [key]: on }, updatedAt: Date.now() })} />
              </div>
            ))}
          </div>
        )}
        {fold(
          'hint',
          'Conseil au joueur',
          <textarea aria-label="Conseil au joueur" rows={3} value={level.hint} onChange={(e) => p.onHint(e.target.value)} className={`${FIELD} py-2 leading-[18px]`} />
        )}
        {p.onOpenPassages &&
          fold(
            'around',
            'Salles voisines',
            <>
              {p.around.length === 0 ? (
                <p className={`text-[13px] leading-[18px] ${DIM}`}>Aucune salle ne touche celle-ci. On en ajoute sur la carte.</p>
              ) : (
                <>
                  <ul className="-mx-2">
                    {p.around.map((r) => {
                      const Arrow = r.dir ? ARROWS[r.dir] : ArrowRight;
                      return (
                        <li key={r.roomId}>
                          <button type="button" onClick={() => p.onGoTo(r.roomId)} className={`w-full h-9 px-2 flex items-center gap-2.5 rounded-lg text-left text-[13px] cursor-pointer hover:bg-[#172144] ${INK}`}>
                            <Arrow className={`w-4 h-4 shrink-0 ${DIM}`} />
                            <span className="truncate">{shortRoomName(r.name)}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <Button className="w-full" title="Ouvre les murs là où la salle d’à côté est ouverte" onClick={p.onOpenPassages}>
                    Ouvrir les passages entre elles
                  </Button>
                </>
              )}
            </>,
            p.around.length
          )}
        {scenes.length > 0 &&
          fold(
            'scenes',
            'Scènes d’histoire',
            <ul className="-mx-2">
              {scenes.map((e) => (
                <li key={e.id}>
                  <button type="button" onClick={() => p.onShowCell(e.col, e.row)} className={`w-full min-h-9 px-2 py-1 rounded-lg text-left text-[13px] cursor-pointer hover:bg-[#172144] ${INK}`}>
                    {p.sceneTitle(e.cutsceneId)}
                  </button>
                </li>
              ))}
            </ul>,
            scenes.length
          )}
        {fold(
          'together',
          'À plusieurs',
          <>
            <p className={`text-[13px] leading-[18px] ${DIM}`}>
              {places === 0 ? 'Tout le monde part autour du départ du joueur 1. Pour choisir, pose des « Départs joueurs 2 à 8 » (Objets).' : `${places} place${places > 1 ? 's' : ''} de départ sur 7. Les autres joueurs partent autour du joueur 1.`}
            </p>
            <div className={`flex items-center justify-between text-[13px] ${INK}`}>
              Montrer où chacun commence
              <Switch on={p.showPlaces} label="Montrer où chacun commence" onChange={p.onShowPlaces} />
            </div>
            <Button className="w-full" onClick={p.onPlayTogether}>
              <Users className="w-4 h-4" />
              Essayer à plusieurs
            </Button>
          </>
        )}
      </div>
    </aside>
  );
};

const SizeForm: React.FC<{ level: LevelData; onResize: (cols: number, rows: number, sides: ResizeSides) => void }> = ({ level, onResize }) => {
  const [cols, setCols] = useState(String(level.cols));
  const [rows, setRows] = useState(String(level.rows));
  const [x, setX] = useState<'left' | 'right'>('right');
  const [y, setY] = useState<'top' | 'bottom'>('bottom');
  useEffect(() => {
    setCols(String(level.cols));
    setRows(String(level.rows));
  }, [level.cols, level.rows]);
  const read = (text: string, min: number, max: number, now: number) => (text.trim() && Number.isFinite(Number(text)) ? Math.max(min, Math.min(max, Math.round(Number(text)))) : now);
  const c = read(cols, MIN_COLS, MAX_COLS, level.cols);
  const r = read(rows, MIN_ROWS, MAX_ROWS, level.rows);
  const changes = c !== level.cols || r !== level.rows;
  const field = (label: string, value: string, set: (v: string) => void, min: number, max: number) => (
    <label className="flex-1">
      <span className={`block mb-1.5 text-[12px] ${DIM}`}>
        {label} <span className="text-[#7485b3]">({min} à {max})</span>
      </span>
      <input type="number" min={min} max={max} value={value} onChange={(e) => set(e.target.value)} className={`${FIELD} h-9`} />
    </label>
  );
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (changes) onResize(c, r, { x, y });
      }}
    >
      <p className={`text-[13px] leading-[18px] ${DIM}`}>Le plus simple : tire une des quatre poignées autour de la salle.</p>
      <div className="flex gap-3">
        {field('Largeur', cols, setCols, MIN_COLS, MAX_COLS)}
        {field('Hauteur', rows, setRows, MIN_ROWS, MAX_ROWS)}
      </div>
      {c !== level.cols && (
        <Choices
          label={c > level.cols ? 'Ajouter les colonnes' : 'Retirer les colonnes'}
          options={[
            { value: 'left', label: 'à gauche' },
            { value: 'right', label: 'à droite' },
          ]}
          value={x}
          onPick={(v) => setX(v as 'left')}
        />
      )}
      {r !== level.rows && (
        <Choices
          label={r > level.rows ? 'Ajouter les lignes' : 'Retirer les lignes'}
          options={[
            { value: 'top', label: 'en haut' },
            { value: 'bottom', label: 'en bas' },
          ]}
          value={y}
          onPick={(v) => setY(v as 'top')}
        />
      )}
      {changes && (
        <Button type="submit" className="w-full">
          Passer à {c} × {r}
        </Button>
      )}
    </form>
  );
};
