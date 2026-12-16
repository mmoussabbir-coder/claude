// Conveyor belt speed, set per belt cell in the studio.
//
// Stored like portal settings, above the rotation bits of the cell's rotation value (bits 2–4), so
// it travels with the room through world compile, resize, copies and saved edits. Code 0 is the
// normal speed, so every belt made before this setting keeps its speed.

/** Speed of a normal belt, in px/s (Nova, robots); crates ride a little slower (see CRATE_FACTOR). */
export const CONVEYOR_BASE_SPEED = 155;
/** Crates are carried at this share of the belt speed (their old 150 vs 155). */
export const CONVEYOR_CRATE_FACTOR = 150 / 155;

const SPEED_SHIFT = 2;
const SPEED_MASK = 7 << SPEED_SHIFT;

export interface ConveyorSpeedOption {
  code: number;
  mult: number;
  label: string;
}

/** The speeds offered in the studio, slowest first. */
export const CONVEYOR_SPEEDS: readonly ConveyorSpeedOption[] = [
  { code: 1, mult: 0.5, label: 'Lent' },
  { code: 2, mult: 0.75, label: 'Doux' },
  { code: 0, mult: 1, label: 'Normal' },
  { code: 3, mult: 1.5, label: 'Rapide' },
  { code: 4, mult: 2, label: 'Turbo' },
];

const MULT_BY_CODE = new Map(CONVEYOR_SPEEDS.map((s) => [s.code, s.mult]));

/** The speed code stored in a conveyor cell's rotation value. */
export function conveyorSpeedCode(value: number | undefined): number {
  const code = ((Math.trunc(Number(value) || 0) & SPEED_MASK) >> SPEED_SHIFT) | 0;
  return MULT_BY_CODE.has(code) ? code : 0;
}

/** Speed multiplier of a conveyor cell (1 = normal). */
export function conveyorSpeed(value: number | undefined): number {
  return MULT_BY_CODE.get(conveyorSpeedCode(value)) ?? 1;
}

/** Same rotation value with another speed. */
export function withConveyorSpeed(value: number | undefined, code: number): number {
  return (Math.trunc(Number(value) || 0) & ~SPEED_MASK) | ((code & 7) << SPEED_SHIFT);
}

export function conveyorSpeedLabel(code: number): string {
  const s = CONVEYOR_SPEEDS.find((o) => o.code === code) ?? CONVEYOR_SPEEDS[2];
  return `${s.label} (${s.mult}×)`;
}
