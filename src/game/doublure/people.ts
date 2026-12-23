import type { CutsceneSpeakerId } from '../types';

/** Names shown above their lines [fr, en]. */
export const SPEAKERS: Record<CutsceneSpeakerId, readonly [string, string]> = {
  nova: ['La Doublure', 'The Understudy'],
  anselme: ['Anselme, régisseur', 'Anselme, stage manager'],
  miette: ['Miette, souffleuse', 'Miette, prompter'],
  pelagie: ['Pélagie, habilleuse', 'Pélagie, dresser'],
  falot: ['Brigadier Falot', 'Fire Officer Falot'],
  colleur: ['Le Colleur', 'The Bill Poster'],
  suzanne: ['La dame au parapluie', 'The lady with the umbrella'],
  system: ['Écriteau', 'Notice'],
  ai: ['Une voix', 'A voice'],
  perigee: ['Une voix', 'A voice'],
  echo: ['Une voix', 'A voice'],
  sentinel: ['La Rature', 'The Strikeout'],
};
