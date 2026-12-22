// What the World Studio can open: the game's own world, or a draft.
//
// The game's world is the campaign the player gets (protocolWorld + your edits, saved as you go).
// Drafts are separate worlds kept in the library: the old prototype chapters, the starter, or your
// own. Opening a template makes a new draft from it; it never touches the game.

import type { WorldData } from './types';
import {
  createChapterFiveWorld,
  createChapterFourWorld,
  createChapterThreeWorld,
  createChapterTwoWorld,
  createGrandWorld,
  createStarterWorld,
  createWorldRoomLevel,
} from './worldSchema';
import { createCryoLabWorld } from './worlds/cryoLabWorld';
import { createCathedralWorld } from './worlds/glassCathedralWorld';
import { createObservatoryWorld } from './worlds/observatoryWorld';
import { createMooringsWorld } from './worlds/mooringsWorld';

export type StudioWorldChoice =
  | { kind: 'game' }
  | { kind: 'draft'; id: string }
  | { kind: 'template'; template: DraftTemplateId }
  /** A brand-new world of your own, with a single empty room to start from. */
  | { kind: 'new' };

export interface DraftSummary {
  id: string;
  name: string;
  rooms: number;
  updatedAt?: number;
}

export type DraftTemplateId = 'cryo_lab' | 'cathedral' | 'observatory' | 'moorings' | 'proto_ch1' | 'proto_ch2' | 'proto_ch3' | 'proto_ch4' | 'proto_ch5' | 'starter';

export interface DraftTemplate {
  id: DraftTemplateId;
  label: string;
  detail: string;
  create: () => WorldData;
}

/** The Labo Cryo, the Glass Cathedral, the old prototype worlds (before the demo campaign) and the small starter, as draft templates. */
export const DRAFT_TEMPLATES: DraftTemplate[] = [
  { id: 'cryo_lab', label: 'Labo Cryo — apprendre le gel', detail: '16 salles : lac, cascade, rails laser, pistons, vent', create: createCryoLabWorld },
  { id: 'cathedral', label: 'La Cathédrale de Verre — portails et mémoire', detail: '16 salles : portails, verre, blocs mémoire', create: createCathedralWorld },
  { id: 'observatory', label: 'L’Observatoire — les étoiles', detail: '20 salles : étoiles, étoiles mourantes, et tout le reste', create: createObservatoryWorld },
  { id: 'moorings', label: 'Les Amarres — le grappin', detail: '20 salles : crochets, balanciers, chariots, et tout le reste', create: createMooringsWorld },
  { id: 'proto_ch1', label: 'Prototype 1 — Orbital Citadel', detail: '16 salles, boss et énigmes', create: createGrandWorld },
  { id: 'proto_ch2', label: 'Prototype 2 — Labyrinthe d’Obsidienne', detail: '36 salles, sans gravité inversée', create: createChapterTwoWorld },
  { id: 'proto_ch3', label: 'Prototype 3 — Ascension de Titane', detail: '16 salles de plateforme', create: createChapterThreeWorld },
  { id: 'proto_ch4', label: 'Prototype 4 — Réseau Tesla', detail: '12 écrans compacts', create: createChapterFourWorld },
  { id: 'proto_ch5', label: 'Prototype 5 — Zéro Absolu', detail: '24 écrans, cryo et chrono', create: createChapterFiveWorld },
  { id: 'starter', label: 'Monde vide de départ', detail: '3 salles', create: createStarterWorld },
];

/** A new draft made from a template: its own id, so it never collides with the template or the game. */
export function draftFromTemplate(id: DraftTemplateId, now = Date.now()): WorldData | null {
  const template = DRAFT_TEMPLATES.find((t) => t.id === id);
  if (!template) return null;
  const world = template.create();
  return { ...world, id: `draft_${now.toString(36)}`, name: template.label, isBuiltIn: false, updatedAt: now };
}

export function summarizeDraft(world: WorldData): DraftSummary {
  return { id: world.id, name: world.name, rooms: world.rooms.length, updatedAt: world.updatedAt };
}

/** A new world of your own: one empty room (floor, start point), nothing else. Kept in the library like a draft. */
export function createBlankWorld(name: string, now = Date.now()): WorldData {
  const id = `draft_${now.toString(36)}`;
  const room = createWorldRoomLevel(`${id}_r1`, 'Salle 1', 0, 40, 16);
  room.style = 'theatre';
  // An exit at the far end, so the world can be finished (and the studio has nothing to warn about).
  room.entities.push({ id: `${id}_exit`, kind: 'exit', col: room.cols - 3, row: room.rows - 3 });
  return {
    id,
    name,
    startRoomId: room.id,
    startAbilities: { gravityFlip: true, dash: true, freeze: false, slowTime: false, magnet: false, doubleJump: false, hacking: false },
    rooms: [{ level: room, worldCol: 0, worldRow: 0 }],
    cutscenes: [],
    isBuiltIn: false,
    updatedAt: now,
  };
}

/** "Nouveau monde", then "Nouveau monde 2", 3… so two new worlds never share a name. */
export function nextBlankWorldName(existingNames: string[]): string {
  const taken = new Set(existingNames);
  if (!taken.has('Nouveau monde')) return 'Nouveau monde';
  let n = 2;
  while (taken.has(`Nouveau monde ${n}`)) n++;
  return `Nouveau monde ${n}`;
}
