// The title: the word is the level, and its understudy hangs over it, upside down. The copies stand in a row in the order they were printed; the first place is empty.

import { wornCostume } from '../../../game/doublure/wardrobe';
import React, { useEffect, useRef } from 'react';
import { BLACK, WHITE, noticeFont, typeFont, whenType, type Ctx } from '../../../game/renderer/affiche/ink';
import { STAND, drawNova, type Pose } from '../../../game/renderer/affiche/nova';

const STOCK = '#f6a7bd';
const YELLOW = '#ffd23a';
const OVER = '#f28a4a';

/** A word set to an exact width, its feet on y (or, upside down, hanging from it). */
function word(c: Ctx, text: string, x: number, y: number, w: number, cap: number, wear: number, down: boolean): void {
  c.font = typeFont(100, wear);
  c.textAlign = 'left';
  const m = c.measureText(text);
  const left = m.actualBoundingBoxLeft;
  const natural = m.actualBoundingBoxRight + left;
  c.save();
  c.translate(x, y);
  if (down) c.rotate(Math.PI);
  c.scale(w / natural, cap / 75);
  c.textBaseline = 'alphabetic';
  c.fillText(text, left - (down ? natural : 0), 0);
  c.restore();
}

function paint(c: Ctx, w: number, h: number, copy: number, look: { x: number; y: number }): void {
  c.fillStyle = STOCK;
  c.fillRect(0, 0, w, h);
  const cap = h * 0.235;
  const floor = h - cap - h * 0.02;
  const m = w * 0.018;
  c.fillStyle = BLACK;
  word(c, 'DOUBLURE', m, h - h * 0.02, w - 2 * m, cap, 0, false);
  word(c, 'DOUBLURE', m, h * 0.02, w - 2 * m, cap, 1, true);

  const s = (h * 0.335) / 58;
  const feet = 23 * s;
  const step = w * 0.108;
  const x0 = w * 0.92 - step * 4;
  const pose: Pose = { ...STAND, gx: 0.8, gy: 0 };
  const at = (i: number) => x0 + step * i;
  const draw = (x: number, y: number, flip: number, fill: string, p = pose) => {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    drawNova(c, p, 0, 0, 1, flip, { flat: fill });
    c.restore();
  };
  // Earlier copies, a flat ink each; the place before the first is bare paper.
  draw(at(0), floor - feet, 1, WHITE);
  draw(at(1), floor - feet, 1, YELLOW);
  draw(at(2), floor - feet, 1, OVER);
  c.save();
  c.translate(at(3) + step * 0.1, floor - feet);
  c.scale(s * 1.06, s * 1.06);
  c.translate(0, -1.3);
  const nx = at(3) - look.x;
  const ny = floor - feet - 14 * s - look.y;
  const d = Math.max(1, Math.hypot(nx, ny));
  const id = wornCostume();
  drawNova(c, { ...STAND, gx: -nx / d, gy: -ny / d }, 0, 0, 1, 1, { robe: id ? { id, air: { t: 0.4, wind: 0.1, fall: 0 } } : null });
  c.restore();
  c.fillStyle = BLACK;
  c.font = noticeFont(h * 0.02);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  const ty = floor - 66 * s;
  // The understudies before her, and tonight's.
  const now = Math.max(4, copy);
  for (let i = 0; i < 3; i++) c.fillText(`N° ${now - 3 + i}`, at(i), ty);
  c.fillText(`N° ${now}`, at(3) + step * 0.1, ty - 3 * s);
}

export const TitlePoster: React.FC<{ copy: number }> = ({ copy }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const costume = wornCostume();
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const look = { x: 0, y: window.innerHeight / 2 };
    let queued = 0;
    const draw = () => {
      queued = 0;
      const d = Math.min(2, window.devicePixelRatio || 1);
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) {
        cv.width = Math.round(w * d);
        cv.height = Math.round(h * d);
      }
      const c = cv.getContext('2d');
      if (!c) return;
      c.setTransform(d, 0, 0, d, 0, 0);
      paint(c, w, h, copy, look);
    };
    const ask = () => {
      if (!queued) queued = requestAnimationFrame(draw);
    };
    const move = (e: PointerEvent) => {
      look.x = e.clientX;
      look.y = e.clientY;
      ask();
    };
    whenType(ask);
    ask();
    window.addEventListener('resize', ask);
    window.addEventListener('pointermove', move);
    return () => {
      cancelAnimationFrame(queued);
      window.removeEventListener('resize', ask);
      window.removeEventListener('pointermove', move);
    };
  }, [copy, costume]);
  return <canvas ref={ref} className="absolute inset-0 w-full h-full" aria-hidden="true" />;
};
