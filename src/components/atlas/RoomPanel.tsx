// The selected room, beside the map: open it, play it, name it, dress it. The rest is folded.

import React, { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronLeft, ChevronRight, Eye, Flag, MoreHorizontal, Pencil, Play, Plus, Unlink, Users, X } from 'lucide-react';
import { audioEngine } from '../../game/audio';
import { GAME_STYLES, styleOfRoom, type GameStyle } from '../../game/style';
import { ZONE_LIST, type CutsceneSequence, type LevelData, type ZoneId } from '../../game/types';
import type { RoomNavLink } from '../../game/worldSchema';
import { STYLE_NAMES, useRoomPictures } from '../StylePicker';
import { ABILITY_NAMES, countContents, joinRoomName, ROOM_NAME_MAX, shortRoomName, softCase, splitRoomName, zoneName, type Neighbour } from './atlasModel';
import { Button, DIM, FIELD, Fold, IconButton, INK, Label, LINE, Switch } from './ui';

export type RoomSection = 'passages' | 'scenes' | 'more';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;

const StyleRow: React.FC<{ level: LevelData; onStyle: (style: GameStyle) => void }> = ({ level, onStyle }) => {
  const worn = styleOfRoom(level);
  const pictures = useRoomPictures(level);
  return (
    <div>
      <div className={`mb-1.5 text-[12px] ${DIM}`}>Style</div>
      <div className="grid grid-cols-4 gap-2">
        {GAME_STYLES.map((st) => (
          <button
            key={st}
            type="button"
            aria-pressed={worn === st}
            title={STYLE_NAMES[st].about}
            onClick={() => {
              audioEngine.previewStyle(st);
              if (worn !== st) onStyle(st);
            }}
            className={`text-[12px] text-center cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8affc8] ${worn === st ? 'text-white font-semibold' : 'text-[#9dadd6] hover:text-white'}`}
          >
            <canvas
              ref={(el) => {
                pictures.current[st] = el;
              }}
              width={192}
              height={128}
              className={`block w-full aspect-[3/2] rounded-md mb-1 bg-[#0a1024] ${worn === st ? 'ring-2 ring-[#8affc8]' : 'ring-1 ring-[#94aae6]/20'}`}
            />
            {STYLE_NAMES[st].name}
          </button>
        ))}
      </div>
    </div>
  );
};

export interface RoomPanelProps {
  level: LevelData;
  col: number;
  row: number;
  isStart: boolean;
  /** Game world: this room carries your changes. */
  edited: boolean;
  neighbours: Neighbour[];
  nav: { prev: RoomNavLink | null; next: RoomNavLink | null };
  cutscenes: CutsceneSequence[];
  openSections: ReadonlySet<RoomSection>;
  onToggleSection: (section: RoomSection) => void;
  onClose: () => void;
  onOpen: () => void;
  onPlay: () => void;
  onPlayTogether?: () => void;
  onMenu: (x: number, y: number) => void;
  onEdit: (field: string | undefined, change: (level: LevelData) => LevelData) => void;
  onStyle: (style: GameStyle) => void;
  onRestore?: () => void;
  onGoTo: (roomId: string) => void;
  onPassage: (roomId: string, open: boolean) => void;
  onRepair: () => void;
  onNudge: (dx: number, dy: number) => void;
  onMakeStart: () => void;
  onNewScene: () => void;
  onLinkScene: (sceneId: string) => void;
  onEditScene: (sceneId: string) => void;
  onWatchScene: (scene: CutsceneSequence) => void;
  onUnlinkScene: (triggerId: string) => void;
}

export const RoomPanel: React.FC<RoomPanelProps> = (p) => {
  const { level } = p;
  const { enemies, shards, powers } = countContents(level);
  const triggers = level.entities.filter((e) => e.kind === 'story_trigger');
  const facts = [`${level.cols} × ${level.rows} cases`];
  if (enemies) facts.push(plural(enemies, 'ennemi'));
  if (shards) facts.push(plural(shards, 'éclat'));
  for (const k of powers) facts.push(`donne « ${ABILITY_NAMES[k]} »`);
  const isOpen = (s: RoomSection) => p.openSections.has(s);
  const { chapter, short } = splitRoomName(level.name);
  // What is being typed: an empty name, or a chapter with spaces at the end, is not yet the room's.
  const [typed, setTyped] = useState<{ chapter?: string; short?: string }>({});
  const rename = (part: { chapter?: string; short?: string }) => {
    setTyped(part);
    if (part.short === undefined || part.short.trim()) p.onEdit('name', (l) => ({ ...l, name: joinRoomName(part.chapter ?? chapter, part.short ?? short) }));
  };

  return (
    <aside aria-label="Salle choisie" className="w-[312px] shrink-0 flex flex-col min-h-0 bg-[#0c1228] border-l border-[#94aae6]/14">
      <div className="flex-1 min-h-0 overflow-y-auto gp-scroll">
        <div className="px-5 pt-4 pb-5 space-y-5">
          <div>
            <div className="flex items-center gap-0.5 -ml-2 -mr-2.5">
              <input
                type="text"
                aria-label="Nom de la salle"
                title="Nom de la salle"
                value={typed.short ?? short}
                maxLength={Math.max(8, ROOM_NAME_MAX - (chapter ? chapter.length + 3 : 0))}
                onChange={(e) => rename({ short: e.target.value })}
                onBlur={() => setTyped({})}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                className="flex-1 min-w-0 h-9 px-2 rounded-lg bg-transparent border border-transparent font-display text-[16px] font-semibold text-white truncate hover:border-[#94aae6]/25 focus:outline-none focus:border-[#8affc8] focus:bg-[#070b19]"
              />
              <IconButton
                label="Actions sur la salle"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  p.onMenu(r.right - 264, r.bottom + 6);
                }}
              >
                <MoreHorizontal className="w-[18px] h-[18px]" />
              </IconButton>
              <IconButton label="Fermer" onClick={p.onClose}>
                <X className="w-4 h-4" />
              </IconButton>
            </div>
            <p className={`mt-0.5 flex flex-wrap gap-x-2 text-[12px] leading-[18px] ${DIM}`}>
              <span>{(chapter ? `${softCase(chapter)}. ` : '') + facts.join(', ')}</span>
              {p.isStart && (
                <span className="inline-flex items-center gap-1 text-[#8affc8] whitespace-nowrap">
                  <Flag className="w-3 h-3 fill-current" />
                  Départ
                </span>
              )}
            </p>
            {p.edited && (
              <p className="mt-1.5 text-[12px] leading-[18px] text-[#ffd98a]">
                Tu as modifié cette salle.{' '}
                {p.onRestore && (
                  <button type="button" onClick={p.onRestore} className="underline underline-offset-2 cursor-pointer hover:text-white">
                    La remettre comme dans le jeu
                  </button>
                )}
              </p>
            )}
          </div>

          <div className="flex gap-2">
            <Button className="flex-1" data-start="true" title="Ouvrir la salle pour la construire (double-clic sur la carte)" onClick={p.onOpen}>
              <Pencil className="w-3.5 h-3.5" />
              Ouvrir
            </Button>
            <Button className="flex-1" title="Jouer le monde à partir de cette salle" onClick={p.onPlay}>
              <Play className="w-3.5 h-3.5 fill-current" />
              Jouer ici
            </Button>
            {p.onPlayTogether && (
              <IconButton label="Jouer ici à plusieurs" className="bg-[#1c2850] enabled:hover:bg-[#26356a]" onClick={p.onPlayTogether}>
                <Users className="w-4 h-4" />
              </IconButton>
            )}
          </div>

          <StyleRow level={level} onStyle={p.onStyle} />

          <Label text="Ambiance">
            <select
              value={level.zone}
              onChange={(e) => {
                const zone = Number(e.target.value) as ZoneId;
                p.onEdit(undefined, (l) => ({ ...l, zone }));
              }}
              className={`${FIELD} h-9`}
            >
              {ZONE_LIST.map((zt) => (
                <option key={zt.id} value={zt.id}>
                  {zoneName(zt.id)}
                </option>
              ))}
            </select>
          </Label>
        </div>

        <Fold title="Passages" count={p.neighbours.length} open={isOpen('passages')} onToggle={() => p.onToggleSection('passages')}>
          {p.neighbours.length === 0 ? (
            <p className={`text-[13px] ${DIM}`}>Aucune salle ne touche celle-ci. Ajoute-en une avec un « + » sur la carte, ou glisse une salle contre elle.</p>
          ) : (
            <ul className="space-y-1 -mx-2">
              {p.neighbours.map((n) => (
                <li key={n.room.level.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    title={`Aller à « ${n.room.level.name} »`}
                    onClick={() => p.onGoTo(n.room.level.id)}
                    className="flex-1 min-w-0 px-2 py-1.5 rounded-lg text-left cursor-pointer hover:bg-[#172144]"
                  >
                    <span className={`block text-[13px] truncate ${INK}`}>{shortRoomName(n.room.level.name)}</span>
                    <span className={`block text-[12px] ${DIM}`}>
                      {n.side}, {n.open > 0 ? 'ouvert' : 'fermé'}
                    </span>
                  </button>
                  <span className="pr-2">
                    <Switch
                      on={n.open > 0}
                      label={n.open > 0 ? `Fermer le passage vers « ${shortRoomName(n.room.level.name)} »` : `Ouvrir un passage vers « ${shortRoomName(n.room.level.name)} »`}
                      onChange={(on) => p.onPassage(n.room.level.id, on)}
                    />
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Button className="w-full" title="Ouvre et aligne les passages avec les salles voisines, et referme ceux qui donnent dans le vide" onClick={p.onRepair}>
            Ouvrir les passages
          </Button>
        </Fold>

        <Fold title="Scènes" count={triggers.length} open={isOpen('scenes')} onToggle={() => p.onToggleSection('scenes')}>
          {triggers.length === 0 ? (
            <p className={`text-[13px] ${DIM}`}>Aucune scène ne se lance dans cette salle.</p>
          ) : (
            <ul className="space-y-1">
              {triggers.map((tr) => {
                const cs = p.cutscenes.find((c) => c.id === tr.cutsceneId);
                return (
                  <li key={tr.id} className="flex items-center -mr-2.5">
                    <div className="flex-1 min-w-0">
                      <div className={`text-[13px] truncate ${INK}`}>{cs ? cs.title : 'Scène introuvable'}</div>
                      <div className={`text-[12px] ${DIM}`}>
                        {cs ? `${plural(cs.steps.length, 'plan')}, ` : ''}case {tr.col}, {tr.row}
                      </div>
                    </div>
                    {cs && (
                      <>
                        <IconButton label="Voir la scène" onClick={() => p.onWatchScene(cs)}>
                          <Eye className="w-4 h-4" />
                        </IconButton>
                        <IconButton label="Modifier la scène" onClick={() => p.onEditScene(cs.id)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </IconButton>
                      </>
                    )}
                    <IconButton label="Ne plus la lancer dans cette salle" onClick={() => p.onUnlinkScene(tr.id)}>
                      <Unlink className="w-3.5 h-3.5" />
                    </IconButton>
                  </li>
                );
              })}
            </ul>
          )}
          <Button className="w-full" onClick={p.onNewScene}>
            <Plus className="w-4 h-4" />
            Nouvelle scène ici
          </Button>
          {p.cutscenes.length > 0 && (
            <select aria-label="Lancer ici une scène du monde" value="" onChange={(e) => e.target.value && p.onLinkScene(e.target.value)} className={`${FIELD} h-9`}>
              <option value="">Lancer ici une scène du monde</option>
              {p.cutscenes.map((cs) => (
                <option key={cs.id} value={cs.id}>
                  {cs.title}
                </option>
              ))}
            </select>
          )}
        </Fold>

        <Fold title="Avancé" open={isOpen('more')} onToggle={() => p.onToggleSection('more')}>
          <Label text="Chapitre">
            <input
              type="text"
              value={typed.chapter ?? chapter}
              maxLength={24}
              placeholder="Aucun"
              title="Les salles qui se suivent dans la même ambiance forment un chapitre, du nom donné à la première"
              onChange={(e) => rename({ chapter: e.target.value })}
              onBlur={() => setTyped({})}
              className={`${FIELD} h-9`}
            />
          </Label>
          <Label text="Conseil affiché au joueur">
            <textarea
              rows={3}
              value={level.hint}
              maxLength={140}
              placeholder="Par exemple : saute avec Espace"
              onChange={(e) => {
                const hint = e.target.value;
                p.onEdit('hint', (l) => ({ ...l, hint }));
              }}
              className={`${FIELD} py-2 leading-5 resize-none`}
            />
          </Label>
          <div>
            <div className={`mb-1.5 text-[12px] ${DIM}`}>
              Place sur la carte : colonne {p.col}, ligne {p.row}
            </div>
            <div className="flex gap-1.5">
              {(
                [
                  ['Pousser à gauche', -1, 0, ArrowLeft],
                  ['Pousser vers le haut', 0, -1, ArrowUp],
                  ['Pousser vers le bas', 0, 1, ArrowDown],
                  ['Pousser à droite', 1, 0, ArrowRight],
                ] as const
              ).map(([label, dx, dy, Icon]) => (
                <Button key={label} className="flex-1 !px-0" aria-label={label} title={label} onClick={() => p.onNudge(dx, dy)}>
                  <Icon className="w-4 h-4" />
                </Button>
              ))}
            </div>
          </div>
          <Button className="w-full" disabled={p.isStart} onClick={p.onMakeStart}>
            <Flag className="w-3.5 h-3.5" />
            {p.isStart ? 'Le monde commence ici' : 'Commencer le monde ici'}
          </Button>
        </Fold>
      </div>

      <div className={`shrink-0 h-12 px-2 flex items-center border-t ${LINE}`}>
        <NavButton dir="prev" link={p.nav.prev} onGoTo={p.onGoTo} />
        <NavButton dir="next" link={p.nav.next} onGoTo={p.onGoTo} />
      </div>
    </aside>
  );
};

/** data-atlas-room-nav: the controller's shoulder buttons press these two. */
const NavButton: React.FC<{ dir: 'prev' | 'next'; link: RoomNavLink | null; onGoTo: (roomId: string) => void }> = ({ dir, link, onGoTo }) => (
  <button
    type="button"
    data-atlas-room-nav={dir}
    disabled={!link}
    title={link ? `Salle ${dir === 'prev' ? 'précédente' : 'suivante'} : ${link.name}` : undefined}
    onClick={() => link && onGoTo(link.roomId)}
    className={`flex-1 min-w-0 h-9 px-2 flex items-center gap-1.5 rounded-lg text-[13px] cursor-pointer enabled:hover:bg-[#172144] enabled:hover:text-white disabled:opacity-35 disabled:cursor-default focus-visible:outline-2 focus-visible:outline-[#8affc8] ${DIM} ${
      dir === 'next' ? 'justify-end' : ''
    }`}
  >
    {dir === 'prev' && <ChevronLeft className="w-4 h-4 shrink-0" />}
    <span className="truncate">{link ? shortRoomName(link.name) : dir === 'prev' ? 'Première salle' : 'Dernière salle'}</span>
    {dir === 'next' && <ChevronRight className="w-4 h-4 shrink-0" />}
  </button>
);
