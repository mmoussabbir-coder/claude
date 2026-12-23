// How the blocks are laid out in the editor's palette: by what they are for, with a name short enough to stand under
// a small picture.

import { PALETTE_ITEMS, type PaletteCategory, type PaletteItem } from '../../game/types';
import { searchKey } from '../atlas/atlasModel';

export const CATEGORIES: ReadonlyArray<{ id: PaletteCategory; label: string }> = [
  { id: 'terrain', label: 'Terrain' },
  { id: 'hazards', label: 'Dangers' },
  { id: 'wiring', label: 'Courant' },
  { id: 'objects', label: 'Objets' },
  { id: 'enemies', label: 'Ennemis' },
];

export interface BlockGroup {
  category: PaletteCategory;
  title: string;
  /** id → short name. */
  blocks: Record<string, string>;
}

export const BLOCK_GROUPS: readonly BlockGroup[] = [
  {
    category: 'terrain',
    title: 'Murs et sols',
    blocks: {
      tile_solid: 'Mur',
      tile_thin_solid: 'Poutre',
      tile_oneway: 'Sens unique',
      tile_bridge_deck: 'Pont',
      tile_ice: 'Glace',
      tile_sticky: 'Collant',
      tile_crack: 'Fissuré',
      tile_fall: 'Fragile',
      tile_glass: 'Verre',
    },
  },
  {
    category: 'terrain',
    title: 'Pour bouger autrement',
    blocks: {
      tile_bounce: 'Tremplin',
      tile_bumper: 'Flèche turbo',
      tile_convey_l: 'Tapis ←',
      tile_convey_r: 'Tapis →',
      tile_wind: 'Ventilateur',
      tile_antigrav: 'Sans gravité',
      tile_star: 'Étoile',
      tile_tesla_node: 'Câble Tesla',
      tile_kinetic_mem: 'Mémoire',
      tile_dream: 'À traverser',
      tile_portal: 'Portail',
    },
  },
  {
    category: 'terrain',
    title: 'Blocs qui changent',
    blocks: {
      tile_switch_trig: 'Bouton A / B',
      tile_switch_a: 'Bloc A',
      tile_switch_b: 'Bloc B',
      tile_beat_a: 'Rythme 1',
      tile_beat_b: 'Rythme 2',
      tile_cryo_piston: 'Piston glace',
    },
  },
  {
    category: 'terrain',
    title: 'Devant et derrière le décor',
    blocks: { tile_face_front: 'Devant', tile_face_back: 'Derrière', tile_curtain: 'Rideau' },
  },
  {
    category: 'hazards',
    title: 'Ce qui tue',
    blocks: { tile_spike: 'Pics', tile_spike_front: 'Pics devant', tile_spike_back: 'Pics derr.', tile_plasma: 'Plasma', tile_laser: 'Laser', tile_water: 'Eau', tile_electro_wall: 'Mur élec.' },
  },
  {
    category: 'wiring',
    title: 'Donner le courant',
    blocks: { wire_source: 'Source', wire_switch: 'Interrupt.', wire_capacitor: 'Batterie', ent_plate: 'Plaque' },
  },
  {
    category: 'wiring',
    title: 'Le conduire',
    blocks: { wire_conduit: 'Câble', wire_tube_straight: 'Tube droit', wire_tube_elbow: 'Tube coudé', wire_tube_tee: 'Tube en T' },
  },
  {
    category: 'wiring',
    title: 'Portes et ponts',
    blocks: { tile_egate: 'Porte élec.', tile_bridge: 'Pont élec.', tile_keydoor: 'Porte à clé' },
  },
  {
    category: 'objects',
    title: 'Départ et arrivée',
    blocks: { ent_spawn: 'Départ', ent_spawn_slot: 'Joueurs 2 à 8', ent_checkpoint: 'Sauvegarde', ent_exit: 'Sortie' },
  },
  {
    category: 'objects',
    title: 'Plateformes et grappin',
    blocks: { ent_plat_h: 'Mobile ↔', ent_plat_v: 'Mobile ↕', ent_plat_arc: 'En arc', ent_grapple_node: 'Crochet', ent_chase: 'Poursuite' },
  },
  {
    category: 'objects',
    title: 'À ramasser',
    blocks: { ent_shard: 'Éclat', ent_mega_shard: 'Grand éclat', ent_key: 'Clé', ent_dash_crystal: 'Cristal dash', ent_gravity_crystal: 'Cristal gravité' },
  },
  {
    category: 'objects',
    title: 'Pouvoirs à trouver',
    blocks: {
      ent_mod_gravity: 'Gravité',
      ent_mod_dash: 'Dash',
      ent_mod_doublejump: 'Double saut',
      ent_mod_magnet: 'Aimant',
      ent_mod_freeze: 'Gel',
      ent_mod_slowtime: 'Ralenti',
      ent_mod_hacking: 'Piratage',
    },
  },
  {
    category: 'objects',
    title: 'Le reste',
    blocks: { ent_crate: 'Caisse', ent_float_crate: 'Flottante', ent_story_trigger: 'Scène' },
  },
  {
    category: 'enemies',
    title: 'Les bêtes du théâtre',
    blocks: { ent_mite: 'Mite', ent_sac: 'Sac', ent_ciseaux: 'Ciseaux', ent_pate: 'Pâté', ent_aiguille: 'Aiguille', ent_masque: 'Masque' },
  },
  {
    category: 'enemies',
    title: 'Au sol et aux murs',
    blocks: {
      ent_sentinel: 'Sentinelle',
      ent_jumper: 'Sauteur',
      ent_shield: 'Bouclier',
      ent_shooter: 'Tireur',
      ent_turret: 'Tourelle',
      ent_cutter: 'Scie',
      ent_glaive: 'Boomerang',
      ent_dredge: 'Requin du sol',
      ent_parasite: 'Parasite',
    },
  },
  {
    category: 'enemies',
    title: 'En l’air et dans l’eau',
    blocks: {
      ent_drone: 'Drone',
      ent_blinker: 'Téléport.',
      ent_alarm: 'Alarme',
      ent_magnet: 'Aimant',
      ent_lens: 'Miroir laser',
      ent_coil: 'Serpent',
      ent_tether: 'Duo',
      ent_lattice: 'Fractale',
      ent_horizon: 'Trou noir',
      ent_pendulum: 'Pendule',
      ent_manta: 'Poisson',
    },
  },
  { category: 'enemies', title: 'Boss', blocks: { ent_boss: 'Grande Sentinelle' } },
];

const BY_ID = new Map(PALETTE_ITEMS.map((i) => [i.id, i]));
export const itemById = (id: string): PaletteItem | undefined => BY_ID.get(id);

const SHORT = new Map(BLOCK_GROUPS.flatMap((g) => Object.entries(g.blocks)));
export const shortName = (item: PaletteItem): string => SHORT.get(item.id) ?? item.label;

export const itemsOf = (group: BlockGroup): PaletteItem[] => Object.keys(group.blocks).flatMap((id) => BY_ID.get(id) ?? []);

/** The blocks whose name begins with what is typed, then those whose name has it, then those that only speak of it. */
export function findBlocks(text: string): PaletteItem[] {
  const words = searchKey(text).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const all = BLOCK_GROUPS.flatMap(itemsOf);
  const has = (where: string) => words.every((w) => where.includes(w));
  const begins = (i: PaletteItem) => [i.label, shortName(i)].some((n) => searchKey(n).startsWith(words.join(' ')));
  const named = all.filter((i) => has(searchKey(`${i.label} ${shortName(i)}`))).sort((a, b) => Number(begins(b)) - Number(begins(a)));
  return [...named, ...all.filter((i) => !named.includes(i) && has(searchKey(`${i.label} ${i.shortDesc}`)))];
}
