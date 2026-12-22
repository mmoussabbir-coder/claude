import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Box } from './atlasModel';

/** The map's view: a cell (col, row) shows at x + col·z, y + row·z pixels. */
export interface Camera {
  x: number;
  y: number;
  z: number;
}

/** 100 % on the zoom button. */
export const FULL_Z = 5;
/** Low enough for the whole campaign to fit in a small window. */
const MIN_Z = 0.04;
const MAX_Z = 40;
/** Time for the view to cover about two thirds of the way to where it goes. */
const GLIDE_MS = 65;

export const clampZ = (z: number) => Math.min(MAX_Z, Math.max(MIN_Z, z));

const calmMotion = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useCamera(viewport: React.RefObject<HTMLDivElement | null>) {
  const [cam, setCam] = useState<Camera>({ x: 0, y: 0, z: FULL_Z });
  const now = useRef(cam);
  const goal = useRef(cam);
  const raf = useRef(0);

  const show = useCallback((c: Camera) => {
    now.current = c;
    setCam(c);
  }, []);

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    goal.current = now.current;
  }, []);

  const go = useCallback(
    (to: Camera, smooth = true) => {
      goal.current = to;
      if (!smooth || calmMotion()) {
        cancelAnimationFrame(raf.current);
        raf.current = 0;
        show(to);
        return;
      }
      if (raf.current) return;
      let last = performance.now();
      const tick = (t: number) => {
        const k = 1 - Math.exp(-Math.max(1, t - last) / GLIDE_MS);
        last = t;
        const c = now.current;
        const g = goal.current;
        // x, y and z move at the same pace: the point under the pointer stays under it while zooming.
        const next = { x: c.x + (g.x - c.x) * k, y: c.y + (g.y - c.y) * k, z: c.z + (g.z - c.z) * k };
        const done = Math.abs(g.x - next.x) < 0.4 && Math.abs(g.y - next.y) < 0.4 && Math.abs(g.z - next.z) < g.z * 0.002;
        show(done ? g : next);
        raf.current = done ? 0 : requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    },
    [show]
  );
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const size = useCallback(() => {
    const el = viewport.current;
    return { w: el?.clientWidth || 800, h: el?.clientHeight || 600 };
  }, [viewport]);

  /** Zooms around a point of the map (its centre when none is given). */
  const zoomBy = useCallback(
    (factor: number, px?: number, py?: number) => {
      const { w, h } = size();
      const vx = px ?? w / 2;
      const vy = py ?? h / 2;
      const g = goal.current;
      const z = clampZ(g.z * factor);
      go({ x: vx - ((vx - g.x) * z) / g.z, y: vy - ((vy - g.y) * z) / g.z, z });
    },
    [go, size]
  );

  const panBy = useCallback(
    (dx: number, dy: number) => {
      const g = goal.current;
      go({ ...g, x: g.x + dx, y: g.y + dy });
    },
    [go]
  );

  /** The zoom at which about five rooms fill the width: big enough to recognise each one. */
  const comfortable = useCallback(() => Math.min(9, Math.max(5.2, size().w / 130)), [size]);

  const fitZ = useCallback(
    (box: Box) => {
      const { w, h } = size();
      return Math.min((w - 120) / Math.max(1, box.col1 - box.col0), (h - 150) / Math.max(1, box.row1 - box.row0));
    },
    [size]
  );

  const lookAt = useCallback(
    (col: number, row: number, z: number, smooth = true) => {
      const { w, h } = size();
      go({ x: w / 2 - col * z, y: h / 2 - row * z, z }, smooth);
    },
    [go, size]
  );

  const frameAll = useCallback(
    (box: Box, smooth = true) => {
      lookAt((box.col0 + box.col1) / 2, (box.row0 + box.row1) / 2, clampZ(Math.min(8, fitZ(box))), smooth);
    },
    [fitZ, lookAt]
  );

  /**
   * Shows a chapter: whole when its rooms stay big enough, else at a comfortable size around `focus`,
   * without showing emptiness past the chapter's ends.
   */
  const frameChapter = useCallback(
    (box: Box, focus: Box, smooth = true) => {
      const z = comfortable();
      if (fitZ(box) >= z * 0.8) return frameAll(box, smooth);
      const { w, h } = size();
      const place = (lo: number, hi: number, at: number, view: number) => {
        // Room for the "+" around the last room.
        const half = (view / 2 - 56) / z;
        return hi - lo <= half * 2 ? (lo + hi) / 2 : Math.min(hi - half, Math.max(lo + half, at));
      };
      lookAt(place(box.col0, box.col1, (focus.col0 + focus.col1) / 2, w), place(box.row0, box.row1, (focus.row0 + focus.row1) / 2, h), z, smooth);
    },
    [comfortable, fitZ, frameAll, lookAt, size]
  );

  const camera = useMemo(
    () => ({ now, goal, stop, go, zoomBy, panBy, lookAt, frameAll, frameChapter, comfortable, size }),
    [stop, go, zoomBy, panBy, lookAt, frameAll, frameChapter, comfortable, size]
  );
  return { cam, camera };
}
