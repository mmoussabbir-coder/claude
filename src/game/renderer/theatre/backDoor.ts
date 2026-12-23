// The door at the back of the set, the one the stage manager asks her not to open: shut, with light under it, then wide open.

import { getLang } from '../../i18n';
import { clamp } from '../helpers';
import { BRASS, BRASS_DARK, BRASS_LIGHT, INK } from './gels';

type C = CanvasRenderingContext2D;

const W = 104;
const H = 204;

/** `since`: seconds since she opened it, below 0 while it is shut. */
export function drawBackDoor(c: C, x: number, floorY: number, time: number, since: number): void {
  const u = since < 0 ? 0 : clamp(since / 0.55, 0, 1);
  const open = 1 - Math.pow(1 - u, 3);
  const swell = 0.75 + 0.25 * Math.sin(time * 2.6);
  c.save();
  c.translate(x, floorY);

  // The light it lets out, on the boards and on the cloth around it.
  const g = c.createRadialGradient(0, -H / 2, 30, 0, -H / 2, 210);
  g.addColorStop(0, `rgba(255,214,138,${(0.2 + 0.3 * open) * (since < 0 ? swell : 1)})`);
  g.addColorStop(1, 'rgba(255,214,138,0)');
  c.fillStyle = g;
  c.fillRect(-220, -H - 130, 440, H + 130);

  // Frame: a flat of its own, with its thickness.
  c.fillStyle = 'rgba(6,8,14,0.45)';
  c.fillRect(-W / 2 - 4, -H - 6, W + 34, H + 6);
  c.fillStyle = '#2b2119';
  c.fillRect(-W / 2 - 14, -H - 14, W + 28, H + 14);
  c.fillStyle = '#4a382a';
  c.fillRect(-W / 2 - 14, -H - 14, W + 28, 5);
  c.fillRect(-W / 2 - 14, -H - 14, 5, H + 14);

  // What is behind: a warm house, and heads that wait.
  c.save();
  c.beginPath();
  c.rect(-W / 2, -H, W, H);
  c.clip();
  const back = c.createLinearGradient(0, -H, 0, 0);
  back.addColorStop(0, '#5a2f1c');
  back.addColorStop(0.55, '#e7a24f');
  back.addColorStop(1, '#ffe7b0');
  c.fillStyle = back;
  c.fillRect(-W / 2, -H, W, H);
  for (let row = 0; row < 3; row++) {
    c.fillStyle = ['#8c4f26', '#5e3219', '#2e1a12'][row];
    const y = -92 + row * 36;
    for (let i = -2; i <= 2; i++) {
      const hx = i * 30 + (row % 2) * 15;
      const hy = y + Math.sin(time * 1.3 + i * 2 + row) * 1.5;
      c.beginPath();
      c.arc(hx, hy, 10 + row, 0, 7);
      c.fill();
      c.beginPath();
      c.ellipse(hx, hy + 27 + row * 2, 18 + row * 2, 18, 0, Math.PI, 0);
      c.fill();
      c.fillRect(hx - 18 - row * 2, hy + 26 + row * 2, 36 + row * 4, 60);
    }
  }
  c.restore();

  // The leaf turns on its left hinges, towards us.
  const w = W * (1 - open) + 26 * open;
  const lean = 16 * open;
  const left = -W / 2;
  const leaf = (x0: number, y0: number, x1: number, y1: number): void => {
    const px = (a: number): number => left - (open > 0 ? w * open * 0.9 : 0) + a * w;
    const drop = (a: number): number => (open ? (1 - a) * lean : 0);
    c.beginPath();
    c.moveTo(px(x0), -H + y0 * H - drop(x0) * (1 - y0));
    c.lineTo(px(x1), -H + y0 * H - drop(x1) * (1 - y0));
    c.lineTo(px(x1), -H + y1 * H + drop(x1) * y1);
    c.lineTo(px(x0), -H + y1 * H + drop(x0) * y1);
    c.closePath();
    c.fill();
  };
  c.fillStyle = '#1d3a35';
  leaf(0, 0, 1, 1);
  c.fillStyle = '#2f5b50';
  leaf(0.03, 0.012, 0.97, 0.985);
  c.fillStyle = '#23463f';
  leaf(0.14, 0.2, 0.86, 0.5);
  leaf(0.14, 0.58, 0.86, 0.92);
  c.fillStyle = '#3d7263';
  leaf(0.14, 0.2, 0.86, 0.215);
  leaf(0.14, 0.58, 0.86, 0.595);
  c.fillStyle = BRASS_DARK;
  leaf(0.8, 0.5, 0.95, 0.575);
  c.fillStyle = BRASS;
  leaf(0.81, 0.505, 0.93, 0.555);
  c.fillStyle = BRASS_LIGHT;
  leaf(0.83, 0.512, 0.89, 0.53);

  if (open < 0.05) {
    // Light under it and down its edge.
    c.fillStyle = `rgba(255,224,150,${0.55 + 0.45 * swell})`;
    c.fillRect(-W / 2, -5, W, 5);
    c.fillRect(W / 2 - 3, -H, 3, H);
    c.fillStyle = `rgba(255,224,150,${0.26 * swell})`;
    c.beginPath();
    c.moveTo(-W / 2, 0);
    c.lineTo(W / 2, 0);
    c.lineTo(W / 2 + 34, 20);
    c.lineTo(-W / 2 - 34, 20);
    c.fill();
    // The card he pinned on it.
    c.save();
    c.translate(0, -H + 26);
    c.rotate(-0.05);
    c.fillStyle = 'rgba(8,10,14,0.4)';
    c.fillRect(-39, -9, 82, 27);
    c.fillStyle = '#f3e8cc';
    c.fillRect(-42, -13, 84, 27);
    c.fillStyle = INK;
    c.font = '20px "League Gothic", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(getLang() === 'en' ? 'DO NOT OPEN' : 'NE PAS OUVRIR', 0, 2);
    c.restore();
  } else {
    // The light falls out onto the stage.
    c.fillStyle = `rgba(255,224,150,${0.3 * open})`;
    c.beginPath();
    c.moveTo(-W / 2, 0);
    c.lineTo(W / 2, 0);
    c.lineTo(W / 2 + 90, 60);
    c.lineTo(-W / 2 - 40, 60);
    c.fill();
  }
  c.restore();
}
