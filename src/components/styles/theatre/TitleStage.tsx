import React, { useEffect, useRef } from 'react';
import { paintTitle, type TitleHand } from '../../../game/renderer/theatre/title';

/** The stage behind the title menu. It covers the game canvas, which is not drawn meanwhile. */
export const TitleStage: React.FC = () => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext('2d');
    if (!cv || !c) return;
    let raf = 0;
    let t0 = -1;
    let last = 0;
    const hand: TitleHand = { x: innerWidth * 0.5, y: innerHeight * 0.4, tx: 0, ty: 0, seen: -99 };
    const move = (e: PointerEvent) => {
      hand.tx = e.clientX;
      hand.ty = e.clientY;
      hand.seen = last;
    };
    window.addEventListener('pointermove', move);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (t0 < 0) t0 = now;
      const t = (now - t0) / 1000;
      const dt = Math.min(0.05, t - last);
      last = t;
      const k = Math.min(1.5, window.devicePixelRatio || 1);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) {
        cv.width = Math.round(w * k);
        cv.height = Math.round(h * k);
      }
      // left alone, the lamp wanders along the letters
      const alone = t - hand.seen > 3 || hand.tx < w * 0.3;
      const gx = alone ? w * (0.64 + 0.17 * Math.sin(t * 0.32)) : hand.tx;
      const gy = alone ? h * (0.4 + 0.05 * Math.sin(t * 0.53)) : Math.min(h * 0.62, hand.ty);
      const e = 1 - Math.exp(-dt * 2.6);
      hand.x += (gx - hand.x) * e;
      hand.y += (gy - hand.y) * e;
      c.setTransform(k, 0, 0, k, 0, 0);
      paintTitle(c, w, h, k, t, hand);
    };
    let alive = true;
    const start = () => alive && (raf = requestAnimationFrame(frame));
    document.fonts.load('100px "League Gothic"').then(start, start);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
    };
  }, []);
  return <canvas ref={ref} className="fixed inset-0 -z-10 w-full h-full" aria-hidden="true" />;
};
