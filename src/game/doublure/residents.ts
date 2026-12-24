// Who is at work in which room, and at what. They are part of the picture only: nobody can be bumped into, and nothing
// here is known to the rules of the game. renderer/residents.ts makes them move.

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
   * doors: goes in by one door and out by another, along the corridor, in a hurry.
   */
  job: 'stay' | 'pop' | 'chase' | 'crank' | 'cheer' | 'doors';
  /** Seconds this one is behind the others (doors, cheers). */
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
  pw_c58_echelle: [{ who: 'horn', at: [6, 20], job: 'stay' }],
  pw_c59_battantes: [
    { who: 'miette', at: [4, 11], job: 'pop' },
    { who: 'pelagie', at: [14, 11], to: 23, job: 'doors' },
    { who: 'falot', at: [14, 11], to: 23, job: 'doors', late: 1.1 },
  ],
  pw_c60_facade: [{ who: 'pelagie', at: [4, 16], to: 6, job: 'stay' }],
  pw_c61_magasin: [{ who: 'horn', at: [4, 2], job: 'stay' }],
  pw_c62_noir: [{ who: 'falot', at: [4, 10], job: 'crank' }],
  // Chapter 2
  pw_d50_trappes: [{ who: 'horn', at: [6, 3], job: 'stay' }],
  pw_d1_battement: [{ who: 'miette', at: [4, 5], job: 'stay' }],
  pw_d4_mur: [{ who: 'pelagie', at: [4, 5], job: 'stay' }],
  pw_d51_double_fond: [{ who: 'falot', at: [5, 13], to: 8, job: 'stay' }],
  pw_d7_ressort: [{ who: 'horn', at: [3, 3], job: 'stay' }],
  pw_d9_puits: [{ who: 'miette', at: [9, 21], job: 'pop' }],
  pw_d54_mites: [{ who: 'pelagie', at: [5, 11], to: 8, job: 'stay' }],
  pw_d52_quatre_temps: [{ who: 'falot', at: [5, 10], to: 7, job: 'stay' }, { who: 'horn', at: [3, 2], job: 'stay' }],
  pw_d14_fleche: [{ who: 'pelagie', at: [5, 5], job: 'stay' }],
  pw_d53_monte_plats: [{ who: 'horn', at: [6, 2], job: 'stay' }],
  pw_d55_maison: [
    { who: 'pelagie', at: [5, 50], to: 6, job: 'stay' },
    { who: 'falot', at: [20, 50], to: 23, job: 'stay' },
    { who: 'miette', at: [6, 43], job: 'stay' },
    { who: 'horn', at: [20, 5], job: 'stay' },
  ],
  pw_c63_salut: [
    { who: 'horn', at: [53, 2], job: 'stay' },
    { who: 'pelagie', at: [51, 13], job: 'cheer' },
    { who: 'falot', at: [56, 13], job: 'cheer', late: 0.35 },
    { who: 'miette', at: [53, 13], job: 'cheer', late: 0.15 },
  ],
};
