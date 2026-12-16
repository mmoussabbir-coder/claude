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
} from './worldSchema';

export type StudioWorldChoice =
  | { kind: 'game' }
  | { kind: 'draft'; id: string }
  | { kind: 'template'; template: DraftTemplateId };

export interface DraftSummary {
  id: string;
  name: string;
  rooms: number;
  updatedAt?: number;
}

export type DraftTemplateId = 'proto_ch1' | 'proto_ch2' | 'proto_ch3' | 'proto_ch4' | 'proto_ch5' | 'starter';

export interface DraftTemplate {
  id: DraftTemplateId;
  label: string;
  detail: string;
  create: () => WorldData;
}

/** The old prototype worlds (before the demo campaign) and the small starter, as draft templates. */
export const DRAFT_TEMPLATES: DraftTemplate[] = [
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
  return { ...world, id: `draft_${now.toString(36)}`, name: `Brouillon — ${template.label}`, isBuiltIn: false, updatedAt: now };
}

export function summarizeDraft(world: WorldData): DraftSummary {
  return { id: world.id, name: world.name, rooms: world.rooms.length, updatedAt: world.updatedAt };
}
