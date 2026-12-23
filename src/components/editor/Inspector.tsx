// The settings of what is chosen in the room: its object, its cable and its block, each if it has any.

import React from 'react';
import { X } from 'lucide-react';
import { audioEngine } from '../../game/audio';
import { conveyorSpeedCode, withConveyorSpeed } from '../../game/conveyors';
import { isPortalTile, levelPortalNetwork, movePortalInLoop, packPortal, PORTAL_CHANNELS, readPortal, upgradeLegacyPortal, withRotation, type PortalNetwork } from '../../game/portals';
import { reachSpec, tileReach, withReach } from '../../game/reach';
import { cloneLevel } from '../../game/levelSchema';
import { PALETTE_ITEMS, TileType, WireType, type AbilityKey, type LevelData, type PaletteItem, type PlacedEntity, type Rotation, type WorldData } from '../../game/types';
import { ABILITY_NAMES, ABILITY_ORDER } from '../atlas/atlasModel';
import { Button, DIM, FIELD, IconButton, INK, Label } from '../atlas/ui';
import { PortalChannelSwatch } from '../PortalSettings';
import { hasSettings, MOVES, ThingSettings, type ThingValues } from './ThingSettings';

const SLOT_COLORS = ['#ff4d5a', '#ff9429', '#ffe033', '#2ee56e', '#22e6f0', '#4f8cff', '#b366ff', '#ff66c4'];

/** The palette's entries for what stands in a cell, top first. */
export function thingsAt(level: LevelData, col: number, row: number): { ent: PlacedEntity | null; items: PaletteItem[] } {
  // A start and a scene can share a cell: the scene is the one with something to set.
  const here = level.entities.filter((e) => e.col === col && e.row === row);
  const ent = here.find((e) => e.kind === 'story_trigger') ?? here[0] ?? null;
  const wire = level.wires[row]?.[col] ?? WireType.NONE;
  const tile = level.tiles[row]?.[col] ?? TileType.AIR;
  const items = [
    ent && PALETTE_ITEMS.find((p) => p.entityKind === ent.kind && (!ent.abilityKey || p.abilityKey === ent.abilityKey)),
    wire !== WireType.NONE && PALETTE_ITEMS.find((p) => p.layer === 'wire' && p.wireType === wire),
    tile !== TileType.AIR && PALETTE_ITEMS.find((p) => p.layer === 'tile' && p.tileType === (isPortalTile(tile) ? TileType.PORTAL_A : tile)),
  ].filter((i): i is PaletteItem => Boolean(i));
  return { ent, items };
}

const isSet = (item: PaletteItem) => hasSettings(item) || item.entityKind === 'spawn_slot' || item.entityKind === 'ability_pickup' || item.entityKind === 'story_trigger';
export const cellHasSettings = (level: LevelData, col: number, row: number): boolean => thingsAt(level, col, row).items.some(isSet);

export interface InspectorProps {
  level: LevelData;
  col: number;
  row: number;
  /** The panel leaves the side where the chosen cell is. */
  side: 'left' | 'right';
  world: WorldData | null;
  worldPortals: PortalNetwork | null;
  shortName: (roomId: string | null) => string;
  onCommit: (level: LevelData) => void;
  onSlide: (level: LevelData) => void;
  onSlideEnd: () => void;
  onOpenMap: () => void;
  onNotice: (text: string) => void;
  onClose: () => void;
}

export const Inspector: React.FC<InspectorProps> = (p) => {
  const { level, col, row } = p;
  const { ent, items } = thingsAt(level, col, row);
  const shown = items.filter(isSet);
  if (shown.length === 0) return null;
  const tile = level.tiles[row][col] as TileType;
  const cell = level.rotations?.[row]?.[col] ?? 0;
  const portal = readPortal(tile, cell);

  const withEntity = (patch: Partial<PlacedEntity>): LevelData => ({ ...level, entities: level.entities.map((e) => (e.id === ent?.id ? { ...e, ...patch } : e)), updatedAt: Date.now() });
  const withCell = (value: number, nextTile: TileType = tile): LevelData => {
    const next = cloneLevel(level);
    next.rotations![row][col] = value;
    next.tiles[row][col] = nextTile;
    next.updatedAt = Date.now();
    return next;
  };

  const valuesOf = (item: PaletteItem): ThingValues => {
    const move = item.entityKind ? MOVES[item.entityKind] : undefined;
    return {
      rotation: ((item.layer === 'entity' ? ent?.rotation ?? (item.entityKind === 'room_door' ? 1 : 0) : cell) & 3) as Rotation,
      moveDist: ent?.moveDist ?? move?.dist?.def ?? 0,
      moveSpeed: ent?.moveSpeed ?? move?.speed?.def ?? 1,
      arcDeg: ent?.arcDeg ?? 150,
      arcRadius: ent?.arcRadius ?? 2.2,
      reach: tileReach(tile, cell),
      face: ent?.face ?? 0,
      belt: conveyorSpeedCode(cell),
      portal: { channel: portal.channel, exitOnly: portal.exitOnly, world: portal.world },
    };
  };
  const apply = (item: PaletteItem, patch: Partial<ThingValues>): LevelData => {
    if (item.layer === 'entity') return withEntity(patch as Partial<PlacedEntity>);
    if (patch.rotation !== undefined) return withCell(withRotation(cell, patch.rotation));
    if (patch.belt !== undefined) return withCell(withConveyorSpeed(cell, patch.belt));
    if (patch.reach !== undefined && reachSpec(tile)) return withCell(withReach(tile, cell, patch.reach));
    if (patch.portal) {
      // Another colour or another scope: it goes to the end of its new loop.
      const stays = patch.portal.channel === portal.channel && patch.portal.world === portal.world;
      return withCell(packPortal({ rot: portal.rot, ...patch.portal, place: stays ? portal.place : 0 }));
    }
    return level;
  };

  return (
    <aside
      aria-label="Réglages de ce qui est choisi"
      data-testid="editor-inspector-panel"
      onPointerDown={(e) => e.stopPropagation()}
      className={`absolute top-3 ${p.side === 'left' ? 'left-3' : 'right-3'} z-20 w-[296px] max-h-[calc(100%-24px)] overflow-y-auto gp-scroll rounded-xl bg-[#101836] ring-1 ring-[#94aae6]/20 shadow-[0_18px_50px_rgba(0,0,0,0.5)]`}
    >
      {shown.map((item, i) => (
        <section key={item.id} className={`px-4 pt-3 pb-4 ${i > 0 ? 'border-t border-[#94aae6]/14' : ''}`}>
          <div className="flex items-center justify-between gap-2 -mr-1.5">
            <h2 className={`text-[14px] font-semibold ${INK}`}>{item.label}</h2>
            {i === 0 && (
              <IconButton label="Fermer" hint="Échap" className="!w-8 !h-8" onClick={p.onClose}>
                <X className="w-4 h-4" />
              </IconButton>
            )}
          </div>
          <div className="mt-2 space-y-3.5">
            {hasSettings(item) && (
              <ThingSettings
                item={item.tileType === TileType.CONVEY_L || item.tileType === TileType.CONVEY_R ? { ...item, tileType: tile } : item}
                values={valuesOf(item)}
                onPick={(patch) => {
                  audioEngine.tubeRotate();
                  p.onCommit(apply(item, patch));
                }}
                onSlide={(patch) => p.onSlide(apply(item, patch))}
                onSlideEnd={p.onSlideEnd}
                onBelt={(t) => p.onCommit(withCell(cell, t))}
              />
            )}
            {item.tileType === TileType.PORTAL_A && <PortalWay {...p} />}
            {ent && item.entityKind === 'spawn_slot' && <SlotPicker {...p} ent={ent} />}
            {ent && item.entityKind === 'ability_pickup' && (
              <Label text="Pouvoir donné">
                <select value={ent.abilityKey ?? 'gravityFlip'} onChange={(e) => p.onCommit(withEntity({ abilityKey: e.target.value as AbilityKey }))} className={`${FIELD} h-9`}>
                  {ABILITY_ORDER.map((k) => (
                    <option key={k} value={k}>
                      {ABILITY_NAMES[k]}
                    </option>
                  ))}
                </select>
              </Label>
            )}
            {ent && item.entityKind === 'story_trigger' &&
              (p.world ? (
                <>
                  <Label text="Scène à jouer">
                    <select value={ent.cutsceneId ?? ''} onChange={(e) => p.onCommit(withEntity({ cutsceneId: e.target.value || undefined }))} className={`${FIELD} h-9`}>
                      <option value="">Aucune pour l’instant</option>
                      {p.world.cutscenes.map((cs) => (
                        <option key={cs.id} value={cs.id}>
                          {cs.title}
                        </option>
                      ))}
                    </select>
                  </Label>
                  <Button className="w-full" onClick={p.onOpenMap}>
                    Écrire les scènes, sur la carte
                  </Button>
                </>
              ) : (
                <p className={`text-[12px] leading-[17px] ${DIM}`}>Une scène ne se joue que dans un monde.</p>
              ))}
          </div>
        </section>
      ))}
    </aside>
  );
};

const SlotPicker: React.FC<InspectorProps & { ent: PlacedEntity }> = ({ level, ent, onCommit, onNotice }) => {
  const mine = Math.max(2, Math.min(8, Math.round(Number(ent.playerSlot) || 2)));
  const give = (slot: number) => {
    if (slot === mine) return;
    const taken = level.entities.some((e) => e.kind === 'spawn_slot' && e.id !== ent.id && e.playerSlot === slot);
    onCommit({
      ...level,
      entities: level.entities.map((e) => (e.id === ent.id ? { ...e, playerSlot: slot } : e.kind === 'spawn_slot' && e.playerSlot === slot ? { ...e, playerSlot: mine } : e)),
      updatedAt: Date.now(),
    });
    onNotice(taken ? `Les joueurs ${mine} et ${slot} ont échangé leurs places` : `Place du joueur ${slot}`);
  };
  return (
    <div>
      <div className={`mb-1.5 text-[12px] ${DIM}`}>Place du joueur</div>
      <div className="grid grid-cols-7 gap-1" role="radiogroup" aria-label="Place du joueur">
        {[2, 3, 4, 5, 6, 7, 8].map((slot) => (
          <button
            key={slot}
            type="button"
            role="radio"
            aria-checked={slot === mine}
            onClick={() => give(slot)}
            className="h-9 rounded-lg text-[14px] font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white"
            style={slot === mine ? { background: SLOT_COLORS[slot - 1], color: '#07131e' } : { boxShadow: `inset 0 0 0 1.5px ${SLOT_COLORS[slot - 1]}`, color: '#eaf1ff' }}
          >
            {slot}
          </button>
        ))}
      </div>
    </div>
  );
};

/** Where the portal leads, and its place in the loop when there are several. */
const PortalWay: React.FC<InspectorProps> = ({ level, col, row, world, worldPortals, shortName, onCommit }) => {
  const tile = level.tiles[row][col];
  const portal = readPortal(tile, level.rotations?.[row]?.[col]);
  const net = levelPortalNetwork(level);
  const node = net.at(col, row);
  if (!node) return null;
  const loop = portal.world ? [] : net.loopOf(node);
  const place = loop.indexOf(node);
  const color = PORTAL_CHANNELS[portal.channel];
  const move = (delta: -1 | 1) => {
    const next = cloneLevel(level);
    if (portal.legacy) next.rotations![row][col] = upgradeLegacyPortal(tile, next.rotations![row][col]);
    if (!movePortalInLoop(next, col, row, delta)) return;
    next.updatedAt = Date.now();
    audioEngine.tubeRotate();
    onCommit(next);
  };
  let to: string;
  if (portal.exitOnly) to = 'Sortie seule : on y arrive par le portail d’avant.';
  else if (portal.world) {
    const room = world?.rooms.find((r) => r.level.id === level.id);
    const here = room && worldPortals?.at(col + room.worldCol, row + room.worldRow);
    const d = here && worldPortals ? worldPortals.destinationOf(here) : null;
    to = !world ? 'Ne sert que dans un monde.' : d ? `Mène à ${d.area === level.id ? 'cette salle' : `« ${shortName(d.area)} »`}.` : `Ne mène nulle part : pose un autre portail ${color.name} relié, dans une autre salle.`;
  } else {
    const d = net.destinationOf(node);
    to = d ? `Mène à la case ${d.col}, ${d.row}.` : `Ne mène nulle part : pose un 2e portail ${color.name}.`;
  }
  return (
    <div className="space-y-3">
      <p className={`text-[13px] leading-[18px] ${INK}`}>{to}</p>
      {loop.length > 2 && (
        <div>
          <div className={`mb-1 text-[12px] ${DIM}`}>Ordre de la boucle</div>
          <ol className="text-[13px]">
            {loop.map((n, i) => (
              <li key={`${n.col},${n.row}`} className={`h-8 px-2 flex items-center gap-2 rounded-md ${n === node ? 'bg-[#22305f] text-white' : 'text-[#c0cdf0]'}`}>
                <span className={`w-4 text-right ${DIM}`}>{i + 1}</span>
                <PortalChannelSwatch channel={n.settings.channel} size={16} hollow={n.settings.exitOnly} />
                case {n.col}, {n.row}
                {n === node ? ' (celui-ci)' : ''}
              </li>
            ))}
          </ol>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            <Button disabled={place <= 0} onClick={() => move(-1)}>
              Plus tôt
            </Button>
            <Button disabled={place >= loop.length - 1} onClick={() => move(1)}>
              Plus tard
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
