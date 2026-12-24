// Who is at work in which room, and at what. They are part of the picture only: nobody can be bumped into, and nothing
// here is known to the rules of the game. renderer/residents.ts makes them move. Whoever speaks in a scene is in its room,
// and stands on a floor that is there from both sides of the set (doublure/story.test.ts).

export type Who = 'pelagie' | 'miette' | 'falot' | 'horn';
export interface Resident {
  who: Who;
  /** Where they stand: column, and the row whose bottom they stand on (the horn hangs from its row). */
  at: readonly [number, number];
  /** They walk up and down as far as this column. */
  to?: number;
  /**
   * stay: at one's own work. pop: out of a hatch in the floor when somebody comes, and down again.
   * chase: runs after whoever runs, and gives up at `to`. crank: turns a winch. cheer: waits for the end of the room.
   */
  job: 'stay' | 'pop' | 'chase' | 'crank' | 'cheer';
  /** Seconds this one is behind the others (cheers). */
  late?: number;
}

export const RESIDENTS: Record<string, readonly Resident[]> = {
  pw_c50_rideau: [{ who: 'horn', at: [7, 3], job: 'stay' }, { who: 'miette', at: [15, 11], job: 'pop' }],
  pw_c51_jardin: [{ who: 'horn', at: [3, 2], job: 'stay' }],
  pw_c52_cour: [{ who: 'pelagie', at: [5, 9], to: 8, job: 'stay' }],
  pw_c53_trou: [{ who: 'miette', at: [6, 10], job: 'stay' }],
  pw_c54_porte: [{ who: 'horn', at: [6, 3], job: 'stay' }],
  pw_c55_cote: [{ who: 'miette', at: [6, 10], job: 'pop' }],
  pw_c56_vol: [{ who: 'horn', at: [4, 2], job: 'stay' }],
  pw_c65_tempete: [{ who: 'horn', at: [3, 2], job: 'stay' }, { who: 'pelagie', at: [2, 11], job: 'crank' }, { who: 'falot', at: [64, 11], job: 'cheer' }],
  pw_c57_peigne: [{ who: 'falot', at: [3, 11], to: 8, job: 'chase' }],
  pw_c64_sacs: [{ who: 'horn', at: [4, 2], job: 'stay' }, { who: 'falot', at: [43, 10], to: 45, job: 'stay' }],
  pw_c58_echelle: [{ who: 'horn', at: [6, 21], job: 'stay' }],
  pw_c59_battantes: [{ who: 'miette', at: [4, 11], job: 'pop' }, { who: 'pelagie', at: [8, 11], job: 'stay' }, { who: 'falot', at: [10, 11], job: 'stay' }],
  pw_c60_facade: [{ who: 'pelagie', at: [4, 16], to: 6, job: 'stay' }],
  pw_c61_magasin: [{ who: 'horn', at: [4, 2], job: 'stay' }],
  pw_c62_noir: [{ who: 'falot', at: [4, 10], job: 'crank' }],
  pw_c63_salut: [
    { who: 'horn', at: [53, 2], job: 'stay' },
    { who: 'pelagie', at: [51, 13], job: 'cheer' },
    { who: 'falot', at: [56, 13], job: 'cheer', late: 0.35 },
    { who: 'miette', at: [53, 13], job: 'cheer', late: 0.15 },
  ],
  // Chapter 2
  pw_d50_trappes: [{ who: 'horn', at: [6, 3], job: 'stay' }],
  pw_d1_battement: [{ who: 'miette', at: [4, 5], job: 'stay' }],
  pw_d4_mur: [{ who: 'pelagie', at: [2, 5], job: 'stay' }],
  pw_d51_double_fond: [{ who: 'falot', at: [5, 13], to: 8, job: 'stay' }],
  pw_d7_ressort: [{ who: 'horn', at: [3, 3], job: 'stay' }],
  pw_d9_puits: [{ who: 'miette', at: [9, 21], job: 'pop' }],
  pw_d54_mites: [{ who: 'pelagie', at: [5, 11], to: 8, job: 'stay' }],
  pw_d52_quatre_temps: [{ who: 'falot', at: [5, 10], to: 7, job: 'stay' }, { who: 'horn', at: [3, 2], job: 'stay' }],
  pw_d14_fleche: [{ who: 'pelagie', at: [3, 5], job: 'stay' }],
  pw_d56_lapin: [{ who: 'falot', at: [5, 13], to: 3, job: 'stay' }],
  pw_d53_monte_plats: [{ who: 'horn', at: [6, 2], job: 'stay' }],
  pw_d55_maison: [
    { who: 'pelagie', at: [5, 50], to: 6, job: 'stay' },
    { who: 'falot', at: [20, 50], to: 23, job: 'stay' },
    { who: 'miette', at: [6, 43], job: 'stay' },
    { who: 'horn', at: [20, 5], job: 'stay' },
  ],
  pw_d20_machine: [{ who: 'pelagie', at: [34, 5], job: 'stay' }],
  // Chapter 3
  pw_e50_contrepoids: [{ who: 'horn', at: [3, 3], job: 'stay' }],
  pw_e51_plafond: [{ who: 'miette', at: [7, 11], job: 'pop' }, { who: 'falot', at: [9, 11], job: 'stay' }],
  pw_e53_deux_sacs: [{ who: 'miette', at: [7, 13], job: 'pop' }],
  pw_e57_ballon: [{ who: 'pelagie', at: [4, 13], job: 'crank' }, { who: 'miette', at: [69, 13], job: 'cheer' }],
  pw_e54_perches: [{ who: 'pelagie', at: [7, 12], to: 8, job: 'stay' }],
  pw_e55_corde: [{ who: 'miette', at: [22, 13], job: 'pop' }],
  pw_e56_vertige: [{ who: 'horn', at: [61, 2], job: 'stay' }],
  // Chapter 4
  pw_f1_apesanteur: [{ who: 'horn', at: [3, 5], job: 'stay' }],
  pw_f8_slalom: [{ who: 'falot', at: [6, 9], job: 'stay' }],
  pw_f51_volets: [{ who: 'miette', at: [6, 26], job: 'pop' }],
  pw_f15_souffle: [{ who: 'pelagie', at: [6, 9], to: 7, job: 'stay' }],
  pw_f56_trapeze: [{ who: 'miette', at: [4, 9], job: 'pop' }, { who: 'pelagie', at: [71, 9], job: 'cheer' }],
  pw_f52_evacuation: [{ who: 'falot', at: [7, 10], to: 9, job: 'stay' }],
  pw_f54_rue: [{ who: 'pelagie', at: [41, 12], to: 43, job: 'stay' }, { who: 'horn', at: [40, 1], job: 'stay' }],
  // Chapter 5
  pw_g1_chaine: [{ who: 'horn', at: [3, 2], job: 'stay' }],
  pw_g2_contre: [{ who: 'miette', at: [1, 13], job: 'pop' }],
  pw_g55_ciseaux: [{ who: 'pelagie', at: [5, 9], job: 'stay' }],
  pw_g51_epreuves: [{ who: 'miette', at: [6, 12], job: 'pop' }],
  pw_g11_laminoir: [{ who: 'falot', at: [1, 13], to: 2, job: 'stay' }],
  // Chapter 6
  pw_h1_lisiere: [{ who: 'horn', at: [3, 2], job: 'stay' }],
  pw_h3_diagonale: [{ who: 'miette', at: [6, 13], job: 'pop' }],
  pw_h50_affiches: [{ who: 'falot', at: [7, 12], to: 8, job: 'stay' }],
  pw_h55_machine: [{ who: 'pelagie', at: [4, 13], job: 'stay' }],
  pw_h8_tempo: [{ who: 'miette', at: [1, 13], job: 'pop' }],
  // Chapter 7
  pw_i1_prise: [{ who: 'horn', at: [3, 3], job: 'stay' }],
  pw_i2_jaillissement: [{ who: 'falot', at: [6, 13], job: 'stay' }],
  pw_i51_facade: [{ who: 'miette', at: [6, 27], job: 'pop' }],
  pw_i55_treuils: [{ who: 'horn', at: [7, 3], job: 'stay' }],
  pw_i10_rythme: [{ who: 'pelagie', at: [1, 4], job: 'stay' }],
  // Chapter 8
  pw_j1_selecteur: [{ who: 'horn', at: [3, 2], job: 'stay' }],
  pw_j50_ferme: [{ who: 'miette', at: [7, 11], job: 'pop' }],
  pw_j51_etages: [{ who: 'falot', at: [2, 5], job: 'stay' }],
  pw_j14_cheminee: [{ who: 'miette', at: [7, 28], job: 'pop' }],
  pw_j54_colleur: [{ who: 'horn', at: [4, 1], job: 'stay' }, { who: 'miette', at: [7, 13], job: 'pop' }],
  // Chapter 9
  pw_k1_lac: [{ who: 'horn', at: [3, 1], job: 'stay' }, { who: 'miette', at: [5, 11], job: 'pop' }],
  pw_k50_bavures: [{ who: 'miette', at: [7, 10], job: 'pop' }],
  pw_k51_interligne: [{ who: 'falot', at: [7, 10], job: 'stay' }],
  pw_k52_rature: [{ who: 'horn', at: [5, 2], job: 'stay' }],
  pw_k15_tour: [{ who: 'pelagie', at: [7, 19], to: 8, job: 'stay' }],
  // Chapter 10
  pw_l1_premier: [{ who: 'horn', at: [3, 5], job: 'stay' }],
  pw_l55_corvin: [{ who: 'miette', at: [5, 17], job: 'pop' }],
  pw_l50_verso: [{ who: 'pelagie', at: [7, 12], to: 9, job: 'stay' }],
  pw_l9_echo: [{ who: 'falot', at: [6, 11], to: 8, job: 'stay' }],
  // Chapter 11
  pw_m1_premiere: [{ who: 'horn', at: [3, 1], job: 'stay' }],
  pw_m4_constellation: [{ who: 'pelagie', at: [6, 12], job: 'stay' }],
  pw_m9_cadran: [{ who: 'falot', at: [6, 11], to: 7, job: 'stay' }],
  pw_m51_barre: [{ who: 'horn', at: [5, 2], job: 'stay' }],
  pw_m52_rature: [{ who: 'horn', at: [4, 1], job: 'stay' }],
  // Chapter 12
  pw_n1_crochet: [{ who: 'horn', at: [3, 1], job: 'stay' }, { who: 'falot', at: [4, 11], to: 6, job: 'stay' }],
  pw_n50_deux_bouts: [{ who: 'pelagie', at: [7, 12], to: 8, job: 'stay' }],
  pw_n12_songe: [{ who: 'miette', at: [6, 11], job: 'pop' }],
  pw_n51_coulisse: [{ who: 'pelagie', at: [23, 12], job: 'stay' }, { who: 'falot', at: [25, 12], job: 'stay' }, { who: 'miette', at: [27, 12], job: 'pop' }],
  pw_n53_porte: [{ who: 'horn', at: [16, 2], job: 'stay' }, { who: 'pelagie', at: [17, 12], job: 'stay' }, { who: 'falot', at: [19, 12], job: 'stay' }, { who: 'miette', at: [21, 12], job: 'pop' }],
};
