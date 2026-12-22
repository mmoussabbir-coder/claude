import type React from 'react';
import { useCallback, useRef, useState } from 'react';
import { cloneWorld } from '../../game/worldSchema';
import type { WorldData } from '../../game/types';

const STEPS = 40;
/** Letters typed in the same field without a pause make one step, not one per letter. */
const SAME_FIELD_MS = 1500;

/** Undo and redo for everything the Atlas does to a world. */
export function useWorldHistory(world: WorldData, onChangeWorld: (next: WorldData) => void) {
  const past = useRef<WorldData[]>([]);
  const future = useRef<WorldData[]>([]);
  const last = useRef<{ field: string; at: number } | null>(null);
  const [counts, setCounts] = useState({ past: 0, future: 0 });
  const worldRef = useRef(world);
  worldRef.current = world;
  const changeRef = useRef(onChangeWorld);
  changeRef.current = onChangeWorld;

  const refresh = () => setCounts({ past: past.current.length, future: future.current.length });

  const commit = useCallback((next: WorldData, field?: string) => {
    const now = Date.now();
    const sameField = field !== undefined && last.current?.field === field && now - last.current.at < SAME_FIELD_MS;
    last.current = field === undefined ? null : { field, at: now };
    if (!sameField) {
      past.current.push(cloneWorld(worldRef.current));
      if (past.current.length > STEPS) past.current.shift();
    }
    future.current = [];
    refresh();
    worldRef.current = next;
    changeRef.current(next);
  }, []);

  const step = useCallback((from: React.RefObject<WorldData[]>, to: React.RefObject<WorldData[]>): WorldData | null => {
    const target = from.current.pop();
    if (!target) return null;
    last.current = null;
    to.current.push(cloneWorld(worldRef.current));
    refresh();
    worldRef.current = target;
    changeRef.current(target);
    return target;
  }, []);

  const undo = useCallback(() => step(past, future), [step]);
  const redo = useCallback(() => step(future, past), [step]);
  return { commit, undo, redo, counts, worldRef };
}
