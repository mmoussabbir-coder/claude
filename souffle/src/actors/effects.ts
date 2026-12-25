import type { GameEvent } from '../core/types.ts';
import type { Frame } from '../render/index.ts';
import type { World } from '../sim/index.ts';
export interface Effects { room(): void; event(e: GameEvent, w: World): void; draw(w: World, f: Frame, time: number, dt: number): void }
export function createEffects(): Effects { return { room() {}, event() {}, draw() {} }; }
