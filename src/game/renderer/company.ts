// What surrounds the players when there are several, in the three printed looks: a sign over the heads that hide one
// another, a sign at the edge of the view for those who left it, the names of the online ones, the spark of the one who
// rides a wire. Each is made of what the look is made of.

import type { RenderableOnlinePeer } from '../onlineClient';
import type { GameSimulation, PlayerState } from '../simulation';
import type { GravityRenderer } from '../renderer';
import type { GameStyle } from '../style';
import { drawPart } from './affiche/nova';
import { drawDab } from './encre/nova';
import { beyondEdge, GUEST, markOf, markOfPeer, noteFont, spreadLabels, type PlayerMark } from './players';

type Ctx = CanvasRenderingContext2D;

/** Ink, paper and lift of the small signs of each look. */
const DRESS: Record<Exclude<GameStyle, 'neon'>, { ink: string; paper: string }> = {
  theatre: { ink: '#17151a', paper: '#f6ecd4' },
  affiche: { ink: '#15100f', paper: '#ffffff' },
  encre: { ink: '#16110f', paper: '#fffdf3' },
};
type Printed = keyof typeof DRESS;

/** Her number alone, about 26 px wide at size 1: an offcut of her head, an enamel plate, a dab of gouache. */
export function drawSign(c: Ctx, look: Printed, mark: PlayerMark, x: number, y: number, size = 1): void {
  if (look === 'encre') return drawDab(c, mark, x, y, size * 0.92, DRESS.encre.paper);
  c.save();
  c.translate(x, y);
  if (look === 'affiche') {
    c.scale(size * 0.64, size * 0.64);
    drawPart(c, mark, { trap: true });
  } else {
    c.scale(size, size);
    c.fillStyle = DRESS.theatre.ink;
    c.beginPath();
    c.roundRect(-10.5, -13, 21, 26, 4);
    c.fill();
    c.fillStyle = mark.ink;
    c.beginPath();
    c.roundRect(-8.7, -11.2, 17.4, 22.4, 2.6);
    c.fill();
    c.fillStyle = mark.on;
    c.font = '22px "League Gothic", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillText(mark.n, 0, 8);
  }
  c.restore();
}

/** Somebody who plays on another machine, as the drawings of the players want her. One object each: they remember things about her. */
const guests = new Map<string, PlayerState>();
export function guestOf(sim: GameSimulation, peer: RenderableOnlinePeer): PlayerState {
  let g = guests.get(peer.id);
  if (!g) {
    if (guests.size > 32) guests.clear();
    g = {} as PlayerState;
    guests.set(peer.id, g);
  }
  Object.assign(g, sim.player, {
    playerIndex: GUEST + peer.slotIndex,
    colorHex: peer.colorHex,
    x: peer.x, y: peer.y, vx: peer.vx || 0, vy: peer.vy || 0,
    facing: peer.facing, gravDir: peer.gravDir || 1, visualFlip: peer.visualFlip || 1, tiltAngle: peer.tiltAngle || 0,
    sx: peer.sx || 1, sy: peer.sy || 1, state: peer.state, runCycle: peer.runCycle ?? 0,
    grounded: peer.state === 'idle' || peer.state === 'run',
    dashTimer: peer.dashActive ? 0.1 : 0,
    dashDirX: Math.sign(peer.vx) || peer.facing, dashDirY: 0,
    airDashUsed: false, gravCharge: 0, freezeTimer: 0, invuln: 0, hitFlash: 0, wallSlideDir: 0, skidding: false, pushingCrate: null,
    grappleActive: null, orbit: null, teslaSurf: null, bubbleRespawn: null, hackedEnemyId: null, carriedTube: null, slamming: false,
  });
  return g;
}

/** She rides a wire: her head alone, carried by the current. */
export function drawSpark(c: Ctx, look: Printed, p: PlayerState, mark: PlayerMark, time: number): void {
  const s = p.teslaSurf;
  if (!s) return;
  const { paper, ink } = DRESS[look];
  const trail = s.trail.length > 1 ? s.trail : [{ x: p.x, y: p.y }, { x: p.x - s.dirX * 60, y: p.y - s.dirY * 60 }];
  c.save();
  c.lineCap = look === 'affiche' ? 'butt' : 'round';
  c.lineJoin = 'round';
  for (const [col, w] of [[mark.pale ? ink : paper, 15], [mark.ink, 9]] as const) {
    c.strokeStyle = col;
    // Thinner and thinner behind her.
    for (let i = 0; i < trail.length - 1; i++) {
      const k = 1 - i / trail.length;
      c.lineWidth = Math.max(1.5, w * k);
      c.beginPath();
      c.moveTo(trail[i].x, trail[i].y);
      c.lineTo(trail[i + 1].x, trail[i + 1].y);
      c.stroke();
    }
  }
  // Short straight sparks round her, a new set ten times a second.
  const tick = Math.floor(time * 10);
  for (const [col, w] of [[ink, 6], [paper, 2.8]] as const) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + tick * 0.7;
      const r = 21 + ((tick * 7 + i * 5) % 4) * 1.5;
      c.moveTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
      c.lineTo(p.x + Math.cos(a) * (r + 8), p.y + Math.sin(a) * (r + 8));
    }
    c.stroke();
  }
  c.restore();
  drawSign(c, look, mark, p.x, p.y, 1.15);
}

interface Seen {
  x: number;
  y: number;
  up: 1 | -1;
  mark: PlayerMark;
  name: string;
  emote?: string;
  hidden: boolean;
}

function name(c: Ctx, look: Printed, text: string, x: number, y: number): void {
  const { paper, ink } = DRESS[look];
  c.font = noteFont(look, 11);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = paper;
  c.lineWidth = 5;
  c.strokeText(text, x, y);
  c.fillStyle = ink;
  c.fillText(text, x, y);
}

/** How high above her centre something can be written without touching her head, by look and haircut. */
const OVER: Record<Printed, readonly number[]> = {
  theatre: [48, 53, 50, 52, 51, 53, 55, 48],
  affiche: [44, 48, 44, 40, 48, 48, 45, 44],
  encre: [53, 63, 57, 51, 51, 57, 52, 52],
};

/** Everything written over and around the players. `view` is what the camera shows, in world pixels. */
export function drawCompany(rd: GravityRenderer, c: Ctx, sim: GameSimulation, view: { x: number; y: number; w: number; h: number }): void {
  if (rd.look === 'neon' || rd.hidePlayer || sim.victoryAscension) return;
  const look = rd.look;
  const seen: Seen[] = [];
  for (const p of sim.players) {
    const mark = markOf(p);
    // Alone at this screen, she knows which one she is: only the others are named.
    if (mark) seen.push({ x: p.x, y: p.y, up: p.gravDir < 0 ? 1 : -1, mark, name: '', hidden: !!p.teslaSurf });
  }
  for (const q of rd.remotePeers) {
    const mark = markOfPeer(q);
    if (mark) seen.push({ x: q.x, y: q.y, up: q.gravDir < 0 ? 1 : -1, mark, name: (q.name || '').slice(0, 14), emote: q.emote, hidden: false });
  }
  if (!seen.length) return;
  const z = sim.cameraZoom || 1;
  const inside: Seen[] = [];
  const put: Array<{ x: number; y: number }> = [];
  for (const s of seen) {
    // The bar of the counters is up there: signs stay under it.
    const e = beyondEdge(s.x - view.x, s.y - view.y, view.w, view.h, 34 / z, 78 / z);
    if (!e) {
      inside.push(s);
      continue;
    }
    // Several gone the same way: one under the other.
    for (let k = 0; k < 8 && put.some((q) => Math.abs(q.x - e.x) < 34 / z && Math.abs(q.y - e.y) < 32 / z); k++) e.y += (e.y > view.h / 2 ? -34 : 34) / z;
    put.push(e);
    c.save();
    c.translate(view.x + e.x, view.y + e.y);
    c.scale(1 / z, 1 / z);
    c.save();
    c.rotate(e.a);
    c.beginPath();
    c.moveTo(18, -9);
    c.lineTo(30, 0);
    c.lineTo(18, 9);
    c.closePath();
    c.lineJoin = 'round';
    c.strokeStyle = DRESS[look].paper;
    c.lineWidth = 7;
    c.stroke();
    c.fillStyle = DRESS[look].ink;
    c.fill();
    c.restore();
    drawSign(c, look, s.mark, 0, 0, 1.1);
    c.restore();
  }
  const shown = inside.filter((s) => !s.hidden);
  const W = look === 'encre' ? 27 : look === 'affiche' ? 29 : 23;
  // Signs keep their size on the screen when the camera steps back.
  const at = spreadLabels(shown.map((s) => ({ x: s.x, y: s.y, w: W / z, up: s.up })), 3 / z, 34, view.x + 6 / z, view.x + view.w - 6 / z);
  shown.forEach((s, i) => {
    const o = at[i];
    // A crowd writes on one line, clear of the tallest of them.
    const over = (o.crowded ? 54 : OVER[look][s.mark.slot % 8] - 12) + 12 / z;
    const y = s.y + s.up * over;
    // In ink the number is only written there; the two others wear it, and need it above only when they hide each other.
    if (look === 'encre' || o.crowded) {
      if (o.crowded) {
        c.strokeStyle = DRESS[look].ink;
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(o.x, y);
        c.lineTo(s.x, s.y + s.up * 38);
        c.stroke();
      }
      drawSign(c, look, s.mark, o.x, y, 1 / z);
    }
    if (s.name) name(c, look, s.name, o.crowded ? o.x : s.x, y + s.up * (look === 'encre' || o.crowded ? (22 + (o.crowded ? (i % 3) * 13 : 0)) / z : 6));
    if (s.emote) {
      c.font = '700 20px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = DRESS[look].ink;
      // Over the names, which stand on up to three lines in a crowd.
      c.fillText(s.emote, o.crowded ? o.x : s.x, y + s.up * (o.crowded ? 48 + 20 * z : 44 * z) / z);
    }
  });
}
