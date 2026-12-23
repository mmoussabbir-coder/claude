import React, { useEffect, useRef } from 'react';
import { drawTableau, type Tableau as Name } from '../../game/renderer/tableaux';

/** A full picture of the story, moving a little, under the dialogue. */
export const Tableau: React.FC<{ name: Name }> = ({ name }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const since = useRef({ name: '' as Name | '', at: 0 });
  useEffect(() => {
    since.current = { name, at: performance.now() };
    let raf = 0;
    const paint = () => {
      const cv = ref.current;
      const c = cv?.getContext('2d', { alpha: false });
      if (cv && c) {
        const k = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.round(window.innerWidth * k);
        const h = Math.round(window.innerHeight * k);
        if (cv.width !== w || cv.height !== h) {
          cv.width = w;
          cv.height = h;
        }
        const now = performance.now();
        drawTableau(c, name, w, h, now / 1000, (now - since.current.at) / 1000);
      }
      raf = requestAnimationFrame(paint);
    };
    paint();
    return () => cancelAnimationFrame(raf);
  }, [name]);
  return <canvas ref={ref} className="tableau" aria-hidden="true" />;
};
