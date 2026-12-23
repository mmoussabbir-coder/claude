// Recorded-music cues (ported from the Windows demo).
//
// The demo can play recorded tracks listed in `music/music.json`:
//   { "tracks": { "ch1_base": { "file": "ch1_base.ogg", "loopStart": 0, "loopEnd": 96, "gain": 1 }, … } }
// Chapters 1–3 have a base track plus an intensity layer that fades in while the player moves. When no
// manifest or no track exists for a cue, the synthesized zone sequencer keeps playing — which is the
// case in the shipped demo (it contains no music folder).

import type { ZoneId } from '../types';

export interface MusicTrack {
  file: string;
  loopStart?: number;
  loopEnd?: number;
  gain?: number;
}

export interface MusicManifest {
  tracks: Record<string, MusicTrack>;
}

/** Zones that have a recorded chapter theme. */
const ZONE_CUES: Partial<Record<ZoneId, string>> = { 0: 'ch1', 1: 'ch2', 3: 'ch3' };

/** Quiet rooms where the chapter theme gives way to the rest theme. */
const REST_ROOMS = new Set(['pw_d11_repos', 'pw_d19_repos', 'pw_e5_repos', 'pw_e7d_veille', 'pw_f54_rue', 'pw_g54_fumoir', 'pw_l52_souffleuse', 'pw_m53_page', 'pw_n53_porte']);

/** Rooms where somebody is found out: the slow theme. */
const HEART_ROOMS = new Set(['pw_e8_coeur', 'pw_i53_regie', 'pw_j53_affiche', 'pw_k53_manuscrit']);

export function musicCueFor(screen: 'title' | 'play' | 'ending', zone: ZoneId, roomId: string | null): string | null {
  if (screen === 'title') return 'menu';
  if (screen === 'ending') return 'ending';
  if (roomId && HEART_ROOMS.has(roomId)) return 'heart';
  if (roomId && REST_ROOMS.has(roomId)) return 'rest';
  if (roomId && (roomId.startsWith('pw_i') || roomId === 'pw_n52_traversee' || roomId.startsWith('pw_fin_'))) return 'finale';
  return ZONE_CUES[zone] ?? null;
}

/** Track names behind a cue: chapter themes are a base and an intensity layer. */
export function cueTracks(cue: string): { base: string; layer?: string } {
  return cue === 'ch1' || cue === 'ch2' || cue === 'ch3' ? { base: `${cue}_base`, layer: `${cue}_layer` } : { base: cue };
}
