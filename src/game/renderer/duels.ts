// The three confrontations (simulation/duels.ts): Falot in his basket with the hose, the Bill Poster and his bills,
// the pen that strikes out. World coordinates; drawn over the light, like what runs after her.

import type { GameSimulation } from '../simulation';
import { markOf, REACH, type Duel, type Strike } from '../simulation/duels';
import { getLang } from '../i18n';
import type { GameStyle } from '../style';
import { drawFolk } from './folk';

type C = CanvasRenderingContext2D;
const T = 64;
const FONT = '"League Gothic", "Arial Narrow", sans-serif';
const HAND = '"La Belle Aurore", cursive';
/** The last line of the play, word by word. */
export const LAST_LINE: readonly [readonly string[], readonly string[]] = [['« Tenez', 'la', 'corde,', 'j’arrive', 'jusqu’à', 'vous. »'], ['“Hold', 'the', 'rope,', 'I am', 'coming', 'to you.”']];

const hash = (n: number): number => {
  const x = Math.sin(n * 57.3 + 4.7) * 43758.5453;
  return x - Math.floor(x);
};

export function drawDuels(look: GameStyle, c: C, sim: GameSimulation): void {
  const t = sim.worldTime;
  for (const d of sim.duels) {
    if (!d.on && !d.beaten) gate(c, look, d);
    if (!d.on) continue;
    if (!d.beaten) gate(c, look, d);
    for (const s of d.strikes) strike(c, look, d, s, t, sim.worldSide);
    if (!d.beaten) opponent(c, look, d, sim);
    marks(c, look, d, t, sim.worldSide);
    count(c, look, d);
  }
}

/** The way out stays shut until it is over. */
function gate(c: C, look: GameStyle, d: Duel): void {
  const x = d.right - T * 1.2;
  c.save();
  c.strokeStyle = look === 'encre' ? '#16110f' : look === 'affiche' ? '#15100f' : '#c4281c';
  c.lineWidth = look === 'encre' ? 5 : 7;
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.moveTo(x + i * 17, d.top + T);
    c.lineTo(x + i * 17, d.bottom - T);
    c.stroke();
  }
  c.restore();
}

function opponent(c: C, look: GameStyle, d: Duel, sim: GameSimulation): void {
  const t = sim.worldTime;
  const face = sim.player.x < d.x ? -1 : 1;
  const hurt = t - d.hitT0 < 0.7;
  const shake = hurt ? Math.sin(t * 60) * 5 : 0;
  c.save();
  if (d.kind === 'falot') {
    const swing = Math.sin(t * 1.4) * 0.05 + (hurt ? Math.sin(t * 22) * 0.12 : 0);
    c.translate(d.x + shake, d.top);
    c.rotate(swing);
    const y = d.y - d.top;
    c.strokeStyle = '#1b1216';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-46, 0);
    c.lineTo(-46, y + 20);
    c.moveTo(46, 0);
    c.lineTo(46, y + 20);
    c.stroke();
    drawFolk(c, 'falot', look, 0, y + 58, t, { talk: hurt, facing: face });
    // The basket, and the hose over its edge.
    c.fillStyle = '#7a5227';
    c.strokeStyle = '#1b1216';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-56, y + 18);
    c.lineTo(56, y + 18);
    c.lineTo(46, y + 66);
    c.lineTo(-46, y + 66);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = 'rgba(27,18,22,0.5)';
    c.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.moveTo(i * 20, y + 18);
      c.lineTo(i * 17, y + 66);
      c.stroke();
    }
    const jet = [...d.strikes].reverse().find((s) => s.type === 'jet');
    const a = jet && jet.type === 'jet' ? jet.angle : Math.atan2(sim.player.y - d.y, sim.player.x - d.x);
    c.save();
    c.translate(0, y);
    c.rotate(a - swing);
    c.fillStyle = '#c4281c';
    c.fillRect(-30, -9, 44, 18);
    c.strokeRect(-30, -9, 44, 18);
    c.fillStyle = '#d5a54c';
    c.fillRect(14, -6, 26, 12);
    c.strokeRect(14, -6, 26, 12);
    c.restore();
  } else if (d.kind === 'colleur') {
    c.translate(d.x + shake, d.bottom - T * 2);
    c.scale(1.7, 1.7);
    drawFolk(c, 'colleur', look, 0, 0, t, { talk: false, facing: face });
  } else {
    // A pen, held by nobody.
    const next = d.strikes.find((s) => s.type === 'line' && s.at > t);
    c.translate(d.x + shake, d.y);
    c.rotate(0.6 + (next && next.type === 'line' ? next.angle * 0.4 : Math.sin(t * 2) * 0.15));
    c.fillStyle = '#16110f';
    c.strokeStyle = '#fffdf3';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-13, -40);
    c.lineTo(-10, -210);
    c.lineTo(10, -210);
    c.lineTo(13, -40);
    c.closePath();
    c.stroke();
    c.fill();
    c.fillStyle = '#d9261c';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-8, -26);
    c.lineTo(8, -26);
    c.closePath();
    c.fill();
    c.fillRect(-12, -96, 24, 10);
  }
  c.restore();
}

function strike(c: C, look: GameStyle, d: Duel, s: Strike, t: number, face: number): void {
  if (t < s.t0) return;
  const here = s.side === 2 || s.side === face;
  const warn = t < s.at;
  const k = warn ? (t - s.t0) / Math.max(0.01, s.at - s.t0) : 0;
  c.save();
  c.globalAlpha = here ? 1 : 0.34;
  const red = look === 'affiche' ? '#e0261a' : '#d9261c';
  if (s.type === 'jet' || s.type === 'line') {
    c.translate(s.x, s.y);
    c.rotate(s.angle);
    const from = s.type === 'jet' ? 34 : -REACH;
    if (warn) {
      c.strokeStyle = red;
      c.lineWidth = 2.5 + k * 4;
      c.setLineDash([18, 12]);
      c.lineDashOffset = -t * 90;
      c.beginPath();
      c.moveTo(from, 0);
      c.lineTo(REACH, 0);
      c.stroke();
    } else if (s.type === 'jet') {
      const len = REACH * Math.min(1, (t - s.at) / 0.16);
      if (!here) {
        c.strokeStyle = '#cfe6ee';
        c.lineWidth = 2;
        c.setLineDash([10, 8]);
        c.strokeRect(from, -s.width / 2, len, s.width);
      } else {
        const g = c.createLinearGradient(0, -s.width, 0, s.width);
        g.addColorStop(0, '#7fb8cc');
        g.addColorStop(0.5, '#f4fcff');
        g.addColorStop(1, '#5f9db5');
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(from, -8);
        for (let x = from; x <= len; x += 40) c.lineTo(x, -s.width / 2 - Math.sin(x * 0.05 - t * 40) * 4);
        for (let x = len; x >= from; x -= 40) c.lineTo(x, s.width / 2 + Math.sin(x * 0.06 - t * 38) * 4);
        c.closePath();
        c.fill();
        c.fillStyle = '#f4fcff';
        for (let i = 0; i < 26; i++) {
          const p = (hash(i) + t * 2.6) % 1;
          c.beginPath();
          c.arc(from + p * len, (hash(i + 40) - 0.5) * 80 * (0.4 + p), 3 + hash(i + 9) * 5, 0, 7);
          c.fill();
        }
      }
    } else {
      const u = Math.min(1, (t - s.at) / 0.07);
      const fade = Math.min(1, (s.end - t) / 0.16);
      c.fillStyle = '#16110f';
      c.beginPath();
      const w = (s.width / 2 + 5) * fade;
      for (let x = -REACH; x <= -REACH + 2 * REACH * u; x += 90) c.lineTo(x, -w - hash(Math.round(x) + s.t0) * 7);
      for (let x = -REACH + 2 * REACH * u; x >= -REACH; x -= 90) c.lineTo(x, w + hash(Math.round(x) + s.t0 + 5) * 7);
      c.closePath();
      if (here) c.fill();
      else {
        c.strokeStyle = '#16110f';
        c.lineWidth = 2;
        c.setLineDash([10, 9]);
        c.stroke();
      }
    }
  } else if (s.type === 'bill') {
    const paper = ['#ffd23a', '#ffffff', '#3ad1c0', '#ff8a3a'][s.n % 4];
    if (warn) {
      c.strokeStyle = red;
      c.lineWidth = 4 + k * 5;
      c.setLineDash([22, 14]);
      c.lineDashOffset = -t * 80;
      c.strokeRect(s.x, s.y, s.w, s.h);
      c.globalAlpha *= 0.1 + k * 0.3;
      c.fillStyle = paper;
      c.fillRect(s.x, s.y, s.w, s.h);
    } else {
      const p = Math.min(1, (t - s.at) / 0.09);
      const z = 1.25 - 0.25 * p;
      c.globalAlpha *= Math.min(1, (s.end - t) / 0.12);
      c.translate(s.x + s.w / 2, s.y + s.h / 2);
      c.rotate((hash(s.n) - 0.5) * 0.06);
      c.scale(z, z);
      c.fillStyle = '#15100f';
      c.fillRect(-s.w / 2 + 8, -s.h / 2 + 8, s.w, s.h);
      c.fillStyle = paper;
      c.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
      c.fillStyle = s.n % 2 ? '#e0261a' : '#15100f';
      const en = getLang() === 'en';
      const words = s.w > s.h * 1.6 ? [en ? 'LAST NIGHT TOMORROW' : 'DERNIÈRE DEMAIN'] : en ? ['LAST', 'NIGHT', 'TOMORROW'] : ['DERNIÈRE', 'DEMAIN'];
      const size = (s.h / words.length) * 0.86;
      c.font = `${size}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      words.forEach((w, i) => c.fillText(w, 0, -s.h / 2 + (s.h / words.length) * (i + 0.54), s.w * 0.9));
    }
  } else {
    const y = warn ? s.y + Math.sin(t * 40) * 2 : s.y;
    if (warn) {
      c.strokeStyle = red;
      c.lineWidth = 3;
      c.setLineDash([8, 10]);
      c.beginPath();
      c.moveTo(s.x, s.y + 30);
      c.lineTo(s.x, d.bottom - T * 2);
      c.stroke();
      c.setLineDash([]);
    }
    c.translate(s.x, y);
    c.fillStyle = '#c4281c';
    c.strokeStyle = '#1b1216';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-24, -20);
    c.lineTo(24, -20);
    c.lineTo(17, 24);
    c.lineTo(-17, 24);
    c.closePath();
    if (here) c.fill();
    else c.setLineDash([6, 6]);
    c.stroke();
    c.beginPath();
    c.arc(0, -20, 22, Math.PI, 0);
    c.stroke();
    if (here) {
      c.fillStyle = '#efe6cf';
      c.font = `26px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('FEU', 0, 3);
    }
  }
  c.restore();
}

function marks(c: C, look: GameStyle, d: Duel, t: number, face: number): void {
  const now = markOf(d);
  d.marks.forEach((m, i) => {
    if (i < d.hits && d.kind !== 'rature') return;
    const live = m === now;
    if (!live && d.kind !== 'rature') return;
    const here = m.side === 2 || m.side === face;
    c.save();
    c.translate(m.x, m.y);
    if (live) {
      // A ring that closes in, so that the eye finds it.
      const p = (t * 1.1) % 1;
      c.globalAlpha = 1 - p;
      c.strokeStyle = look === 'theatre' ? '#ffd23a' : look === 'affiche' ? '#1b35ff' : '#d9261c';
      c.lineWidth = 5;
      c.beginPath();
      c.arc(0, 0, 100 - p * 62, 0, 7);
      c.stroke();
      c.globalAlpha = here ? 1 : 0.45;
    }
    if (d.kind === 'falot') bell(c, t, here);
    else if (d.kind === 'colleur') corner(c, t, here);
    else word(c, i, live, i < d.hits, here, t);
    c.restore();
  });
}

function bell(c: C, t: number, here: boolean): void {
  c.rotate(Math.sin(t * 9) * 0.1);
  c.strokeStyle = '#1b1216';
  c.lineWidth = 3.5;
  c.fillStyle = '#c4281c';
  if (!here) c.setLineDash([7, 6]);
  c.beginPath();
  c.arc(0, 0, 29, 0, 7);
  if (here) c.fill();
  c.stroke();
  c.fillStyle = '#f4c95a';
  c.beginPath();
  c.arc(0, 0, 16, 0, 7);
  if (here) c.fill();
  c.stroke();
  c.beginPath();
  c.arc(24, 26, 6, 0, 7);
  if (here) c.fill();
  c.stroke();
}

function corner(c: C, t: number, here: boolean): void {
  const curl = 26 + Math.sin(t * 4) * 4;
  c.strokeStyle = '#15100f';
  c.lineWidth = 4;
  if (!here) c.setLineDash([8, 7]);
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.rect(-34, -34, 68, 68);
  if (here) c.fill();
  c.stroke();
  c.fillStyle = '#1b35ff';
  c.beginPath();
  c.moveTo(34, 34 - curl * 1.6);
  c.lineTo(34 - curl * 1.6, 34);
  c.lineTo(34 - curl * 1.4, 34 - curl * 1.4);
  c.closePath();
  if (here) c.fill();
  c.stroke();
}

function word(c: C, i: number, live: boolean, saved: boolean, here: boolean, t: number): void {
  const text = LAST_LINE[getLang() === 'en' ? 1 : 0][i] ?? '';
  c.font = `${live ? 62 : 48}px ${HAND}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.rotate((hash(i) - 0.5) * 0.16 + (live ? Math.sin(t * 3) * 0.03 : 0));
  c.lineWidth = 9;
  c.strokeStyle = '#fffdf3';
  c.lineJoin = 'round';
  c.strokeText(text, 0, 0);
  c.fillStyle = saved ? '#d9261c' : '#16110f';
  c.globalAlpha *= live || saved ? 1 : 0.35;
  if (!here) c.globalAlpha *= 0.6;
  c.fillText(text, 0, 0);
}

/** How many are left, small, above the room. */
function count(c: C, look: GameStyle, d: Duel): void {
  const n = d.marks.length;
  c.save();
  c.translate((d.left + d.right) / 2 - (n - 1) * 17, d.top + 34);
  for (let i = 0; i < n; i++) {
    c.beginPath();
    c.arc(i * 34, 0, 10, 0, 7);
    c.fillStyle = i < d.hits ? (look === 'affiche' ? '#1b35ff' : '#ffd23a') : 'rgba(0,0,0,0.35)';
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = look === 'encre' ? '#16110f' : look === 'affiche' ? '#15100f' : '#efe6cf';
    c.stroke();
  }
  c.restore();
}
