import React, { useEffect, useRef } from 'react';
import { audioEngine as audio } from '../../game/audio';
import { due } from '../../game/renderer/scenes/cues';
import { drawTableau, type Tableau as Name } from '../../game/renderer/tableaux';

/** A full picture of the story, moving a little, under the dialogue. */
export const Tableau: React.FC<{ name: Name }> = ({ name }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const since = useRef({ name: '' as Name | '', at: 0 });
  useEffect(() => {
    since.current = { name, at: performance.now() };
    let raf = 0;
    let heard = -1;
    const paint = () => {
      const cv = ref.current;
      const c = cv?.getContext('2d', { alpha: false });
      if (cv && c) {
        const k = Math.min(1.5, window.devicePixelRatio || 1);
        const w = Math.round(window.innerWidth * k);
        const h = Math.round(window.innerHeight * k);
        if (cv.width !== w || cv.height !== h) {
          cv.width = w;
          cv.height = h;
        }
        const now = performance.now();
        const age = (now - since.current.at) / 1000;
        drawTableau(c, name, w, h, now / 1000, age);
        // After a pause in another tab, what was missed is not played all at once.
        if (age - heard < 0.5 || heard < 0) for (const [, sound, gain, pitch] of due(name, heard, age)) audio.film(sound, gain, pitch);
        heard = age;
      }
      raf = requestAnimationFrame(paint);
    };
    paint();
    return () => cancelAnimationFrame(raf);
  }, [name]);
  return <canvas ref={ref} className="tableau" aria-hidden="true" />;
};
