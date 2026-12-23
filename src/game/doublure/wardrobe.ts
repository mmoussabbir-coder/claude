// Miette's trunk: what the tickets are exchanged for. A costume changes nothing but how she looks.

import { mirrorSaveToPlatform } from '../platform';
import type { Pair } from './campaign';

export type CostumeId = 'casque' | 'pelote' | 'cocotte' | 'antennes' | 'critique' | 'couronne' | 'suzanne' | 'vedette';

export interface Costume {
  id: CostumeId;
  name: Pair;
  /** What is written on its label. */
  label: Pair;
  /** Tickets it costs. The last one is not for sale: it is given for the encores. */
  tickets: number;
  encores?: number;
}

export const COSTUMES: readonly Costume[] = [
  { id: 'casque', name: ['Le casque de Falot', 'Falot’s Helmet'], label: ['Prêté. Article 12 : à rendre propre.', 'On loan. Article 12: return it clean.'], tickets: 6 },
  { id: 'pelote', name: ['La pelote', 'The Pincushion'], label: ['Pélagie la cherche depuis mardi.', 'Pélagie has been looking for it since Tuesday.'], tickets: 14 },
  { id: 'cocotte', name: ['Le chapeau du colleur', 'The Billposter’s Hat'], label: ['Plié dans la critique du 12. Elle n’était pas bonne.', 'Folded out of the review of the 12th. It was not a good one.'], tickets: 24 },
  { id: 'antennes', name: ['La mite', 'The Moth'], label: ['Fourrure véritable. Ne pas demander de qui.', 'Real fur. Do not ask whose.'], tickets: 36 },
  { id: 'critique', name: ['Le critique', 'The Critic'], label: ['Rit devant, pleure derrière. Se porte sur le côté.', 'Laughs in front, weeps behind. Worn to one side.'], tickets: 48 },
  { id: 'couronne', name: ['La reine du deuxième acte', 'The Queen of Act Two'], label: ['Carton doré, rideau de douche.', 'Gilded cardboard, shower curtain.'], tickets: 62 },
  { id: 'suzanne', name: ['Le costume de Suzanne', 'Suzanne’s Costume'], label: ['Taille : exactement la tienne.', 'Size: exactly yours.'], tickets: 80 },
  { id: 'vedette', name: ['La vedette', 'The Star'], label: ['Pour qui a répondu à tous les rappels.', 'For whoever has answered every encore.'], tickets: 0, encores: 12 },
];

export const owned = (tickets: number, encores: number): CostumeId[] => COSTUMES.filter((c) => (c.encores ? encores >= c.encores : tickets >= c.tickets)).map((c) => c.id);

const KEY = 'gravity_protocol_costume_v1';
let worn: CostumeId | null | undefined;

/** What she has on, or null for her own clothes. */
export function wornCostume(): CostumeId | null {
  if (worn !== undefined) return worn;
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { id?: string } | null;
    worn = COSTUMES.find((c) => c.id === kept?.id)?.id ?? null;
  } catch {
    worn = null;
  }
  return worn;
}
export function wear(id: CostumeId | null): void {
  worn = id;
  try {
    const json = JSON.stringify({ id, updatedAt: Date.now() });
    localStorage.setItem(KEY, json);
    mirrorSaveToPlatform(KEY, json);
  } catch {
    // She is dressed until the page closes.
  }
}

/** What has been brought back so far, over every run: starting again takes nothing out of the trunk. */
export interface Trunk { tickets: number; chapters: number[] }
const TRUNK_KEY = 'gravity_protocol_trunk_v1';

export function trunk(): Trunk {
  try {
    const raw = JSON.parse(localStorage.getItem(TRUNK_KEY) ?? 'null') as Partial<Trunk> | null;
    return { tickets: Number.isFinite(raw?.tickets) ? Number(raw!.tickets) : 0, chapters: Array.isArray(raw?.chapters) ? raw!.chapters.filter((n) => Number.isInteger(n)) : [] };
  } catch {
    return { tickets: 0, chapters: [] };
  }
}

/** Puts in what a run has found, and says what that has just opened. */
export function fillTrunk(chapters: ReadonlyArray<{ index: number; got: number; total: number }>): { trunk: Trunk; costumes: CostumeId[]; encores: number[] } {
  const was = trunk();
  const now: Trunk = {
    tickets: Math.max(was.tickets, chapters.reduce((n, c) => n + c.got, 0)),
    chapters: [...new Set([...was.chapters, ...chapters.filter((c) => c.total > 0 && c.got >= c.total).map((c) => c.index)])].sort((a, b) => a - b),
  };
  const costumes = COSTUMES.filter((c) => !c.encores && c.tickets > was.tickets && c.tickets <= now.tickets).map((c) => c.id);
  const encores = now.chapters.filter((n) => !was.chapters.includes(n));
  if (now.tickets !== was.tickets || encores.length) {
    try {
      const json = JSON.stringify({ ...now, updatedAt: Date.now() });
      localStorage.setItem(TRUNK_KEY, json);
      mirrorSaveToPlatform(TRUNK_KEY, json);
    } catch {
      // Kept until the page closes.
    }
  }
  return { trunk: now, costumes, encores };
}
