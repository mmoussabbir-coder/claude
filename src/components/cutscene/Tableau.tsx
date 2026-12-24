import React, { useEffect, useRef } from 'react';
import { audioEngine as audio } from '../../game/audio';
import { due } from '../../game/renderer/scenes/cues';
import { letters } from '../../game/renderer/stagecraft';
import { drawTableau, prepareTableau, type Tableau as Name } from '../../game/renderer/tableaux';

/** Paints the layers of a picture before it is needed, one at a time, so that nothing stops when it comes up. */
export function usePrepared(name: Name | null): void {
  useEffect(() => {
    if (!name) return;
    letters();
    let left = 40;
    const id = window.setInterval(() => {
      if (left-- <= 0 || !prepareTableau(name)) window.clearInterval(id);
    }, 70);
    return () => window.clearInterval(id);
  }, [name]);
}

/** A full picture of the story, moving a little, under the dialogue. */
export const Tableau: React.FC<{ name: Name }> = ({ name }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const since = useRef({ name: '' as Name | '', at: 0 });
  useEffect(() => {
    since.current = { name, at: performance.now() };
    letters();
    let raf = 0;
    let heard = -1;
    let frame = 0;
    let ready = false;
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
        // The next shots of the film, a layer from time to time.
        if (!ready && ++frame % 5 === 0) ready = !prepareTableau(name, age);
      }
      raf = requestAnimationFrame(paint);
    };
    paint();
    return () => cancelAnimationFrame(raf);
  }, [name]);
  return <canvas ref={ref} className="tableau" aria-hidden="true" />;
};
