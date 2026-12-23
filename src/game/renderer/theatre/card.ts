// The name of a room or a chapter: a card let down from the flies on two strings, and pulled up again.

import type { GameSimulation } from '../../simulation';
import { t as tr } from '../../i18n';
import { clamp } from '../helpers';
import type { Ctx } from './bake';
import { markOf } from '../players';
import { INK } from './gels';

export function drawNameCard(c: Ctx, sim: GameSimulation, viewW: number, viewH: number): void {
  const sb = sim.sectorBanner!;
  const t = sb.maxTimer - sb.timer;
  const k = clamp(t / 0.55, 0, 1);
  const inn = 1 - Math.pow(1 - k, 3);
  const over = Math.sin(k * Math.PI) * 14;
  const out = clamp(sb.timer / 0.4, 0, 1);
  const room = sb.title.split('—').pop()!.trim();
  const chap = sb.subtitle;
  if (cardState.title !== sb.title) {
    cardState.chapter = cardState.zone !== sim.level.zone;
    cardState.zone = sim.level.zone;
    cardState.title = sb.title;
  }
  const big = cardState.chapter && chap;
  const main = big ? chap : room;
  c.save();
  c.font = `${big ? 230 : 62}px "League Gothic", sans-serif`;
  const w = Math.max(big ? 640 : 220, c.measureText(main).width + (big ? 150 : 64));
  const h = big ? 330 : 84;
  const rest = big ? viewH * 0.13 : 78;
  const y = -h - 40 + (rest + h + 40) * inn * (0.4 + 0.6 * out) + over - (1 - out) * (rest + h) * 0.7;
  c.translate(viewW / 2, y);
  c.rotate(Math.sin(t * 2.4) * 0.018 * Math.exp(-t * 0.8));
  c.strokeStyle = 'rgba(246,236,212,0.8)';
  c.lineWidth = 1.8;
  c.beginPath();
  for (const s of [-1, 1]) {
    c.moveTo(s * (w / 2 - 34), 8);
    c.lineTo(s * (w / 2 - 34) - s * 6, -900);
  }
  c.stroke();
  // shadow on what is behind, thickness, board
  c.fillStyle = 'rgba(8,8,14,0.34)';
  c.fillRect(-w / 2 + 22, 30, w, h);
  c.fillStyle = '#8f836c';
  c.fillRect(-w / 2 + 4, 6, w, h);
  const f = c.createLinearGradient(-w / 2, 0, w / 2, h);
  f.addColorStop(0, '#f6eedb');
  f.addColorStop(1, '#d9ccb0');
  c.fillStyle = f;
  c.fillRect(-w / 2, 0, w, h);
  c.fillStyle = '#fffdf4';
  c.fillRect(-w / 2, 0, w, 4);
  c.fillStyle = INK;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.arc(s * (w / 2 - 34), 12, 4, 0, 7);
    c.fill();
  }
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillText(main, 0, big ? 226 : 64);
  if (big) {
    c.font = '62px "Reenie Beanie", cursive';
    c.fillStyle = '#3b4a78';
    c.save();
    c.translate(0, 292);
    c.rotate(-0.02);
    c.fillText(markOf(sim.player) ? room : `${room} — ${tr('look.who')} ${tr('look.numero')} ${sim.deaths + 1}`, 0, 0);
    c.restore();
  }
  c.restore();
}

const cardState = { zone: -1, title: '', chapter: false };
