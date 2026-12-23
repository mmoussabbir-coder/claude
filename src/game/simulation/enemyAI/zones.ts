// Where each enemy can be touched, and what a touch does. One list for all of them: the play, the drawings and the
// tests read the same one.

import type { EnemyEntity } from '../../simulation';

/** What a dash does there: `kill` destroys it, `armour` throws her back, `pass` nothing. */
export type DashMeets = 'kill' | 'armour' | 'pass';

export interface Zone {
  x: number;
  y: number;
  /** Second end, for a cord. */
  x2?: number;
  y2?: number;
  r: number;
  /** Kills who touches it without a dash. */
  hurts: boolean;
  dash: DashMeets;
}

const TAU = Math.PI * 2;
const apart = (a: number, b: number): number => Math.abs(((((a - b) % TAU) + TAU + Math.PI) % TAU) - Math.PI);

/** `from`: where she comes from, for those that are open on one side only. */
export function zonesOf(e: EnemyEntity, from: { x: number; y: number }): Zone[] {
  const body = (dash: DashMeets = 'kill', hurts = true, r = e.radius): Zone => ({ x: e.x, y: e.y, r, hurts, dash });
  switch (e.kind) {
    case 'shield':
      return [body((from.x - e.x) * e.facing > -6 && e.aegisPower > 0.35 ? 'armour' : 'kill')];
    case 'cutter':
      return [body(e.state === 'overheat' ? 'kill' : 'armour')];
    case 'boss':
      return [body(e.state === 'overheat' ? 'kill' : 'armour')];
    case 'coil':
      return e.coilSegs.map((s, i) => ({ x: s.x, y: s.y, r: i === 0 ? 16 : 13, hurts: true, dash: 'kill' as const }));
    case 'tether': {
      const [a, b] = e.tetherNodes;
      if (!a || !b) return [];
      return [
        { x: a.x, y: a.y, x2: b.x, y2: b.y, r: 3, hurts: true, dash: 'kill' },
        { x: a.x, y: a.y, r: 14, hurts: true, dash: 'kill' },
        { x: b.x, y: b.y, r: 14, hurts: true, dash: 'kill' },
      ];
    }
    case 'lattice': {
      const closed = e.latticePhase !== 'strike';
      return [body('kill', true, 15), ...e.latticeShards.filter((s) => s.alive).map((s) => ({ x: s.x, y: s.y, r: 12, hurts: true, dash: closed ? ('armour' as const) : ('pass' as const) }))];
    }
    case 'horizon':
      return [body(apart(Math.atan2(from.y - e.y, from.x - e.x), e.horizonGateAngle) < e.horizonGateHalfSpan + 0.3 ? 'kill' : 'armour', true, 22)];
    case 'pendulum': {
      const b = bobOf(e);
      return [
        { x: e.x, y: e.pendPivotY + 8, r: 18, hurts: false, dash: 'kill' },
        { x: b.x, y: b.y, r: 15, hurts: true, dash: 'armour' },
      ];
    }
    case 'dredge':
      // In the ground, only its fin sticks out.
      return e.state === 'breach' ? [body('kill', true, 20)] : [{ x: e.x, y: e.floorY - e.surface * 8, r: 9, hurts: true, dash: 'armour' }];
    default:
      return [body()];
  }
}

export const bobOf = (e: EnemyEntity): { x: number; y: number } => ({
  x: e.x + Math.sin(e.pendTheta) * e.pendBaseArmLen,
  y: e.pendPivotY + Math.cos(e.pendTheta) * e.pendBaseArmLen,
});

/** Its weak side shows now: the looks draw it in the colour of what helps. */
export const isOpen = (e: EnemyEntity): boolean =>
  e.state === 'overheat' || (e.kind === 'lattice' && e.latticePhase === 'strike') || (e.kind === 'dredge' && e.state === 'breach') || (e.kind === 'shooter' && e.shooterCoolingTimer > 0);
