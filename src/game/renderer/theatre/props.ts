// Everything that stands or hangs in a set. These functions replace the GravityRenderer methods of the same name.
// The code of the props: red lacquer kills and nothing else is red; brass helps; a thing that floats hangs on strings;
// plain wood is a plank that will drop; brown paper on a frame can be torn through.

import type { GravityRenderer } from '../../renderer';
import type { GameSimulation } from '../../simulation';
import { TILE_SIZE, TileType, type Rotation, type StoryProp, type ZoneTheme } from '../../types';
import { t as tr } from '../../i18n';
import { clamp } from '../helpers';
import { drawLetter, drawTicket } from '../letters';
import { windStreamCells } from '../precisionFx';
import { hash, sprite, type Ctx } from './bake';
import { BRASS, BRASS_DARK, BRASS_LIGHT, INK, RED, RED_DARK, RED_LIGHT, WOOD, WOOD_DARK, mix, rgba } from './gels';
import { FLATSKIN, SKIN, paintShade } from './puppet';
import { isCard, isGlass } from './walls';

const T = TILE_SIZE;
type C = CanvasRenderingContext2D;
/** The simulation being drawn (set by the stage): lets a prop find the ceiling its strings go to. */
export const now: { sim: GameSimulation | null } = { sim: null };

/** Underside of the first board above a point (or a height out of sight). */
function ceilingAbove(x: number, y: number, dir = -1): number {
  const tiles = now.sim?.tiles;
  if (!tiles) return y + dir * 300;
  const c = Math.floor(x / T);
  let r = Math.floor(y / T);
  for (let i = 0; i < 16; i++) {
    r += dir;
    const v = tiles[r]?.[c];
    if (isCard(v) || isGlass(v)) return dir < 0 ? (r + 1) * T : r * T;
  }
  return y + dir * 900;
}

export function thread(c: C, x: number, y: number, dx = 0, alpha = 0.6, dir = -1): void {
  const top = ceilingAbove(x, y, dir);
  c.strokeStyle = `rgba(16,14,20,${(alpha * 0.55).toFixed(3)})`;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + dx, top);
  c.stroke();
  c.strokeStyle = `rgba(250,242,222,${alpha.toFixed(3)})`;
  c.lineWidth = 1.3;
  c.stroke();
}

const inked = (c: C, path: () => void, fill: string, w = 3): void => {
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = w;
  path();
  c.stroke();
  c.fillStyle = fill;
  path();
  c.fill();
};

const turned = (c: C, x: number, y: number, rot: number, f: () => void): void => {
  c.save();
  c.translate(x + T / 2, y + T / 2);
  c.rotate((rot * Math.PI) / 2);
  c.translate(-T / 2, -T / 2);
  f();
  c.restore();
};

/* ------------------------------------------------------------------ what kills */

/** Folded tin teeth, lacquered red: two facets each, a bare metal tip. */
export function drawSpikeTile(this: GravityRenderer, c: C, x: number, y: number, rot: Rotation, _theme: ZoneTheme): void {
  sprite(c, `spike${rot}`, x, y, [-4, -4, T + 8, T + 8], (g) => {
    turned(g, 0, 0, rot, () => {
      const W = T / 3;
      // light always falls from above, whatever way the teeth point
      const litLeft = rot === 0 || rot === 3 || rot === 2;
      for (let i = -1; i < 3; i++) {
        const a = i * W + W / 2;
        g.fillStyle = mix(RED_DARK, INK, 0.45);
        g.beginPath();
        g.moveTo(Math.max(0, a), T - 6);
        g.lineTo(clamp(a + W / 2, 0, T), 33);
        g.lineTo(Math.min(T, a + W), T - 6);
        g.fill();
      }
      for (let i = 0; i < 3; i++) {
        const a = i * W;
        const tip = i === 1 ? 19 : 25;
        const m = a + W * (0.5 + (i - 1) * 0.08);
        g.strokeStyle = INK;
        g.lineWidth = 2.6;
        g.lineJoin = 'round';
        g.beginPath();
        g.moveTo(a + 0.5, T);
        g.lineTo(m, tip);
        g.lineTo(a + W - 0.5, T);
        g.stroke();
        g.fillStyle = litLeft ? RED_LIGHT : RED_DARK;
        g.beginPath();
        g.moveTo(a + 0.5, T);
        g.lineTo(m, tip);
        g.lineTo(m, T);
        g.fill();
        g.fillStyle = litLeft ? RED : RED_LIGHT;
        g.beginPath();
        g.moveTo(m, T);
        g.lineTo(m, tip);
        g.lineTo(a + W - 0.5, T);
        g.fill();
        g.fillStyle = '#fff1e4';
        g.beginPath();
        g.moveTo(m, tip - 1);
        g.lineTo(m + 2.7, tip + 10);
        g.lineTo(m - 2.7, tip + 10);
        g.fill();
      }
      g.fillStyle = RED_DARK;
      g.fillRect(0, T - 6, T, 6);
      g.fillStyle = rgba(RED_LIGHT, 0.7);
      g.fillRect(0, T - 6, T, 1.6);
    });
  });
}

/* -------------------------------------------------------------- floors that are not walls */

/** A plank on two strings. It shakes, the strings let go, it drops. */
export function drawFallTile(this: GravityRenderer, c: C, x: number, y: number, alpha = 1, shaking = false, ghostOnly = false, time = 0, col = 0): void {
  if (ghostOnly) {
    // the two strings hang there with nothing on them
    c.save();
    c.globalAlpha = 0.7;
    for (const dx of [9, T - 9]) {
      thread(c, x + dx, y - 24, 0, 0.35);
      c.strokeStyle = BRASS;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x + dx, y - 20, 4, 0, 7);
      c.stroke();
    }
    c.setLineDash([3, 6]);
    c.strokeStyle = rgba(WOOD, 0.7);
    c.lineWidth = 1.6;
    c.strokeRect(x + 2, y + 1, T - 4, 15);
    c.restore();
    return;
  }
  const falling = alpha < 0.99;
  if (!falling) for (const dx of [9, T - 9]) thread(c, x + dx + (shaking ? Math.sin(time * 70 + dx) * 1.6 : 0), y + 2, 0, 0.75);
  c.save();
  c.globalAlpha = Math.min(1, alpha * 1.4);
  if (falling) {
    c.translate(x + T / 2, y + 8);
    c.rotate((col % 2 ? -1 : 1) * (1 - alpha) * 0.7);
    c.translate(-x - T / 2, -y - 8);
  }
  sprite(c, `plank${col % 3}`, x, y, [-3, -8, T + 6, 32], (g) => {
    const v = col % 3;
    g.fillStyle = INK;
    g.fillRect(-0.5, -1, T + 1, 20);
    g.fillStyle = mix(WOOD_DARK, INK, 0.25);
    g.fillRect(1, 8, T - 2, 9);
    const f = g.createLinearGradient(0, 0, 0, 13);
    f.addColorStop(0, mix(WOOD, '#ffffff', 0.35));
    f.addColorStop(0.3, '#c89f6c');
    f.addColorStop(1, '#8f6538');
    g.fillStyle = f;
    g.fillRect(1, 0, T - 2, 12);
    g.strokeStyle = 'rgba(70,40,18,0.55)';
    g.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(1, 4 + i * 3);
      g.bezierCurveTo(20, 3 + i * 3 + v, 40, 6 + i * 3 - v, T - 1, 4 + i * 3);
      g.stroke();
    }
    g.fillStyle = 'rgba(255,248,226,0.95)';
    g.fillRect(1, 0, T - 2, 2);
    for (const dx of [9, T - 9]) {
      g.strokeStyle = INK;
      g.lineWidth = 4.4;
      g.beginPath();
      g.arc(dx, -2, 4, 0, 7);
      g.stroke();
      g.strokeStyle = BRASS;
      g.lineWidth = 2.2;
      g.stroke();
    }
  });
  c.restore();
}

/** Brown paper stretched on a frame, already torn: it gives way to a dash. */
export function drawCrackedWallTile(this: GravityRenderer, c: C, x: number, y: number, col: number, row: number, tiles: number[][]): void {
  const same = (cc: number, rr: number) => tiles[rr]?.[cc] === TileType.CRACK;
  const N = same(col, row - 1);
  const S = same(col, row + 1);
  const W = same(col - 1, row);
  const E = same(col + 1, row);
  const v = Math.floor(hash(col, row, 4) * 4);
  sprite(c, `crack${+N}${+S}${+W}${+E}${v}`, x, y, [0, 0, T, T], (g) => {
    const f = g.createLinearGradient(0, 0, T, T);
    f.addColorStop(0, '#c4935c');
    f.addColorStop(1, '#9d6c3e');
    g.fillStyle = f;
    g.fillRect(0, 0, T, T);
    // the cross brace shows through the paper
    g.strokeStyle = 'rgba(80,46,20,0.28)';
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(-4, -4);
    g.lineTo(T + 4, T + 4);
    g.stroke();
    // tears: dark star-shaped slits with the paper curling back
    const cx = 32 + (hash(col, row, 1) - 0.5) * 22;
    const cy = 32 + (hash(col, row, 2) - 0.5) * 22;
    const n = 6;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2 + v;
      const r = i % 2 ? 5 + hash(col + i, row, 6) * 4 : 19 + hash(col, row + i, 7) * 19;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    const star = () => {
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.closePath();
    };
    g.save();
    g.translate(1.6, 2.2);
    star();
    g.strokeStyle = '#efc999';
    g.lineWidth = 4;
    g.lineJoin = 'round';
    g.stroke();
    g.restore();
    star();
    g.fillStyle = '#1e130c';
    g.fill();
    // frame: battens on the outer sides
    g.fillStyle = '#e8cfa2';
    const b = 7;
    if (!N) g.fillRect(0, 0, T, b);
    if (!S) g.fillRect(0, T - b, T, b);
    if (!W) g.fillRect(0, 0, b, T);
    if (!E) g.fillRect(T - b, 0, b, T);
    g.fillStyle = 'rgba(50,28,12,0.45)';
    if (!N) g.fillRect(0, b, T, 2);
    if (!W) g.fillRect(b, 0, 2, T);
    if (!E) g.fillRect(T - b - 2, 0, 2, T);
    if (!S) g.fillRect(0, T - b - 2, T, 2);
    g.fillStyle = BRASS_DARK;
    for (const [px, py, on] of [[3.5, 14, !W], [3.5, 50, !W], [T - 3.5, 14, !E], [T - 3.5, 50, !E], [14, 3.5, !N], [50, 3.5, !N]] as const) {
      if (!on) continue;
      g.beginPath();
      g.arc(px, py, 1.8, 0, 7);
      g.fill();
    }
  });
}

/** A cloth flap that only opens one way: its arrow says which. */
export function drawOneWayTile(this: GravityRenderer, c: C, x: number, y: number, rot: Rotation): void {
  sprite(c, `oneway${rot}`, x, y, [-2, -2, T + 4, T + 4], (g) =>
    turned(g, 0, 0, rot, () => {
      g.fillStyle = INK;
      g.fillRect(0, 0, T, 12);
      g.fillStyle = BRASS;
      g.fillRect(1, 1, T - 2, 9);
      g.fillStyle = BRASS_LIGHT;
      g.fillRect(1, 0, T - 2, 3);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = rgba('#efe4cc', 0.55 - i * 0.02);
        g.beginPath();
        g.moveTo(i * 16 + 1, 12);
        g.lineTo(i * 16 + 15, 12);
        g.lineTo(i * 16 + 8, 27);
        g.fill();
      }
    }),
  );
}

/** A thin card shelf. */
export function drawThinSolidTile(this: GravityRenderer, c: C, x: number, y: number, _col: number, _row: number, _tiles: number[][], _rotations: number[][] | undefined, rot: Rotation): void {
  sprite(c, `thin${rot & 3}`, x, y, [0, 0, T, T], (g) =>
    turned(g, 0, 0, rot & 3, () => {
      g.fillStyle = INK;
      g.fillRect(0, 0, T, 19);
      g.fillStyle = '#b9ac93';
      g.fillRect(0, 1, T, 16);
      g.fillStyle = '#fffaf0';
      g.fillRect(0, 0, T, 6);
      g.fillStyle = 'rgba(20,18,30,0.35)';
      g.fillRect(0, 6, T, 3);
    }),
  );
}

/** A drum skin on a spring. */
export function drawBouncePadTile(this: GravityRenderer, c: C, x: number, y: number, rot: Rotation, time: number, anim: number): void {
  const k = anim > 0 ? clamp(anim / 0.36, 0, 1) : 0;
  const lift = k > 0 ? Math.sin(k * Math.PI) * 12 * Math.cos(k * 14) : Math.sin(time * 3) * 0.6;
  turned(c, x, y, rot, () => {
    const top = 46 - lift;
    c.strokeStyle = INK;
    c.lineWidth = 6;
    const coil = () => {
      c.beginPath();
      for (let i = 0; i <= 6; i++) c.lineTo(i % 2 ? 46 : 18, 62 - ((62 - top - 6) * i) / 6);
    };
    coil();
    c.stroke();
    c.strokeStyle = BRASS;
    c.lineWidth = 3;
    coil();
    c.stroke();
    inked(c, () => { c.beginPath(); c.roundRect(4, top - 2, 56, 9, 4); }, BRASS);
    c.fillStyle = '#fbf1d8';
    c.fillRect(6, top - 3, 52, 4);
    c.fillStyle = INK;
    c.fillRect(8, 60, 48, 4);
  });
}

/** One tile of a safety net: a long row of drum skins (8 or more) is strung as a single net, from `x0` to `x1`. `dip` is how
 *  far it gives at a place. */
export function drawNetTile(c: C, x: number, y: number, x0: number, x1: number, time: number, dip: (x: number) => number): void {
  const top = (q: number): number => y + 38 + Math.sin(((q - x0) / (x1 - x0)) * Math.PI) * 7 + Math.sin(time * 1.6 + q * 0.012) * 1.2 + dip(q);
  const mesh = (): void => {
    c.beginPath();
    for (let q = 0; q < 4; q++) {
      const a = x + q * 16;
      for (const [u, v] of [[a, a + 16], [a + 16, a]]) {
        c.moveTo(u, top(u));
        c.lineTo(v, top(v) + 13);
        c.lineTo(u, top(u) + 26);
      }
    }
  };
  const edge = (): void => {
    c.beginPath();
    for (let q = 0; q <= 8; q++) c.lineTo(x + q * 8, top(x + q * 8));
  };
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(23,16,26,0.75)';
  c.lineWidth = 5;
  mesh();
  c.stroke();
  c.strokeStyle = '#f0dcae';
  c.lineWidth = 2.6;
  mesh();
  c.stroke();
  c.lineCap = 'butt';
  c.strokeStyle = INK;
  c.lineWidth = 11;
  edge();
  c.stroke();
  c.strokeStyle = '#d0503e';
  c.lineWidth = 7;
  edge();
  c.stroke();
  c.strokeStyle = '#fbf1d8';
  c.lineWidth = 2;
  c.translate(0, -2);
  edge();
  c.stroke();
  c.restore();
}

/** Boards that come and go on the beat: I or II cut out of the front. Off beat only the wire frame is left. */
export function drawBeatBlockTile(this: GravityRenderer, c: C, x: number, y: number, isA: boolean, solid: boolean, ghostOverlap: boolean, _time: number, beatTimer: number, beatPeriod: number): void {
  const left = Math.max(0, beatPeriod - beatTimer);
  const soon = left < 0.36 ? 1 - left / 0.36 : 0;
  const on = solid && !ghostOverlap;
  c.save();
  if (on && soon > 0) {
    c.translate(Math.sin(left * 90) * 1.4 * soon, 0);
  }
  sprite(c, `beat${+isA}${+on}`, x, y, [-2, -2, T + 4, T + 4], (g) => {
    const mark = (f: string) => {
      g.fillStyle = f;
      for (const dx of isA ? [0] : [-9, 9]) {
        g.fillRect(32 + dx - 4, 18, 8, 28);
        g.fillRect(32 + dx - 7, 16, 14, 4);
        g.fillRect(32 + dx - 7, 44, 14, 4);
      }
    };
    if (on) {
      g.fillStyle = INK;
      g.fillRect(0, 0, T, T);
      const f = g.createLinearGradient(0, 0, 0, T);
      f.addColorStop(0, isA ? BRASS_LIGHT : '#e9e2d2');
      f.addColorStop(0.25, isA ? '#d8ad5c' : '#bcb3a2');
      f.addColorStop(1, isA ? '#94682d' : '#7c756c');
      g.fillStyle = f;
      g.fillRect(2, 1, T - 4, T - 3);
      g.fillStyle = '#fffaf0';
      g.fillRect(1, 0, T - 2, 5);
      g.strokeStyle = 'rgba(30,20,14,0.5)';
      g.lineWidth = 2;
      g.strokeRect(9, 11, T - 18, T - 20);
      mark('#231a15');
    } else {
      const col = isA ? BRASS_LIGHT : '#efe9da';
      g.strokeStyle = 'rgba(16,14,20,0.55)';
      g.lineWidth = 4.4;
      g.strokeRect(5, 5, T - 10, T - 10);
      g.strokeStyle = rgba(col, 0.72);
      g.lineWidth = 1.8;
      g.setLineDash([9, 5]);
      g.strokeRect(5, 5, T - 10, T - 10);
      g.setLineDash([]);
      g.globalAlpha = 0.5;
      mark(col);
    }
  });
  if (!on && soon > 0) {
    c.globalAlpha = soon * 0.4;
    c.fillStyle = isA ? BRASS_LIGHT : '#fffaf0';
    c.fillRect(x + 6, y + 6, T - 12, T - 12);
  }
  c.restore();
}

/* ---------------------------------------------------------------- the wind machine */

export function drawWindTurbineTile(this: GravityRenderer, c: C, x: number, y: number, rot: Rotation, time: number, frozen: boolean): void {
  sprite(c, 'fanbox', x, y, [0, 0, T, T], (g) => {
    g.fillStyle = '#e7dcc6';
    g.fillRect(0, 0, T, T);
    g.fillStyle = 'rgba(30,24,30,0.28)';
    g.fillRect(0, T - 4, T, 4);
    g.fillStyle = '#fffaf0';
    g.fillRect(0, 0, T, 4);
    g.fillStyle = '#1c1a20';
    g.beginPath();
    g.arc(32, 32, 26, 0, 7);
    g.fill();
    g.strokeStyle = BRASS_DARK;
    g.lineWidth = 3;
    g.stroke();
  });
  c.save();
  c.translate(x + 32, y + 32);
  c.rotate(frozen ? 0.3 : time * 12);
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    c.fillStyle = i % 2 ? BRASS : BRASS_LIGHT;
    c.beginPath();
    c.moveTo(0, -3);
    c.quadraticCurveTo(13, -15, 23, -6);
    c.lineTo(22, 3);
    c.quadraticCurveTo(11, 0, 0, 3);
    c.fill();
  }
  c.fillStyle = INK;
  c.beginPath();
  c.arc(0, 0, 5, 0, 7);
  c.fill();
  c.restore();
  void rot;
}

/** The wind is silk: ribbons tied to the machine, as long as the air pushes. */
export function drawWindStream(this: GravityRenderer, c: C, sim: GameSimulation, col: number, row: number, time: number): void {
  const [dx, dy] = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const)[(sim.rotations[row]?.[col] ?? 0) & 3];
  const cells = windStreamCells(sim, col, row);
  if (!cells) return;
  const len = cells * T;
  const ox = col * T + 32 + dx * 30;
  const oy = row * T + 32 + dy * 30;
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const lane = (i ? 14 : -15) + (hash(col, row, i) - 0.5) * 8;
    const L = len * (i ? 0.97 : 0.8 + hash(col, row, 5) * 0.12);
    const ph = hash(col, row, i + 8) * 6;
    const n = 18;
    const pts: Array<[number, number]> = [];
    for (let k = 0; k <= n; k++) {
      const u = k / n;
      const s = lane * (1 + u * 0.15) + Math.sin(u * L * 0.021 - time * 11 + ph) * (2 + u * 13) + Math.sin(u * L * 0.05 - time * 17 + ph) * u * 4;
      pts.push([ox + dx * u * L - dy * s, oy + dy * u * L + dx * s]);
    }
    for (const [w, style] of [[5.6, 'rgba(20,18,26,0.28)'], [3.4, 'rgba(252,244,226,0.85)']] as const) {
      const nx = -dy;
      const ny = dx;
      c.fillStyle = style;
      c.beginPath();
      pts.forEach((p, k) => {
        const h = (w / 2) * (1 - (k / n) * 0.55);
        if (k) c.lineTo(p[0] + nx * h, p[1] + ny * h);
        else c.moveTo(p[0] + nx * h, p[1] + ny * h);
      });
      for (let k = n; k >= 0; k--) {
        const h = (w / 2) * (1 - (k / n) * 0.55);
        c.lineTo(pts[k][0] - nx * h, pts[k][1] - ny * h);
      }
      c.fill();
    }
  }
  c.restore();
}

/* ------------------------------------------------------------ what helps: brass, hung on a thread */

const ring = (c: C, prog: number): void => {
  c.strokeStyle = 'rgba(16,14,20,0.6)';
  c.lineWidth = 5;
  c.beginPath();
  c.arc(0, 0, 15, 0, 7);
  c.stroke();
  c.strokeStyle = BRASS_LIGHT;
  c.lineWidth = 2.4;
  c.beginPath();
  c.arc(0, 0, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(prog, 0, 1));
  c.stroke();
};

/** A winding key: it gives the dash back. */
export function drawDashCrystalVisual(this: GravityRenderer, c: C, cx: number, cy: number, active: boolean, prog: number, time: number, kind: 'dash' | 'gravity' = 'dash'): void {
  if (kind === 'gravity') {
    this.drawGravityCrystalVisual(c, cx, cy, active, prog, time);
    return;
  }
  const sway = Math.sin(time * 1.6 + cx) * 3;
  thread(c, cx + sway, cy - 20, -sway, active ? 0.7 : 0.35);
  c.save();
  c.translate(cx + sway, cy);
  if (!active) {
    ring(c, prog);
    c.restore();
    return;
  }
  const turn = Math.cos(time * 2.1 + cx * 0.02);
  c.scale(Math.abs(turn) * 0.75 + 0.25, 1);
  const bow = () => {
    c.beginPath();
    c.ellipse(-8.5, -9, 7.4, 8, -0.35, 0, 7);
    c.moveTo(16, -9);
    c.ellipse(8.5, -9, 7.4, 8, 0.35, 0, 7);
  };
  c.strokeStyle = INK;
  c.lineWidth = 9;
  bow();
  c.stroke();
  c.fillStyle = INK;
  c.fillRect(-5, -8, 10, 30);
  c.fillRect(-1, 11, 12, 9);
  c.strokeStyle = turn > 0 ? BRASS_LIGHT : BRASS;
  c.lineWidth = 5;
  bow();
  c.stroke();
  c.fillStyle = turn > 0 ? BRASS_LIGHT : BRASS;
  c.fillRect(-3, -7, 6, 27);
  c.fillRect(0, 13, 9, 5);
  c.restore();
}

/** A plumb line: the weight of one gravity flip. It hangs the way she could fall next. */
export function drawGravityCrystalVisual(this: GravityRenderer, c: C, cx: number, cy: number, active: boolean, prog: number, time: number): void {
  const g = now.sim?.player.gravDir ?? 1;
  const a = Math.sin(time * 1.5 + cx * 0.01) * 0.12;
  // it "falls" towards the other side: that is what it does for her
  const dir = -g;
  thread(c, cx, cy - dir * 22, 0, active ? 0.8 : 0.35, -dir);
  c.save();
  c.translate(cx, cy);
  if (dir < 0) c.scale(1, -1);
  if (!active) {
    ring(c, prog);
    c.restore();
    return;
  }
  c.rotate(a);
  const bob = () => {
    c.beginPath();
    c.moveTo(-4, -18);
    c.lineTo(4, -18);
    c.lineTo(5, -12);
    c.bezierCurveTo(15, -10, 15, 2, 8, 8);
    c.lineTo(0, 26);
    c.lineTo(-8, 8);
    c.bezierCurveTo(-15, 2, -15, -10, -5, -12);
    c.closePath();
  };
  inked(c, bob, BRASS, 4.5);
  c.save();
  bob();
  c.clip();
  c.fillStyle = BRASS_DARK;
  c.fillRect(4, -20, 14, 50);
  c.fillStyle = BRASS_LIGHT;
  c.fillRect(-8, -20, 5, 50);
  c.fillStyle = INK;
  c.fillRect(-16, 7, 32, 2.4);
  c.restore();
  c.restore();
}

/** The charge she carries: the same plumb bob, tied to her, pointing where F would send her. */
export function drawGravChargeCue(this: GravityRenderer, c: C, sim: GameSimulation, x: number, y: number, _vFlip: number, player = sim.player): void {
  const p = player;
  if (p.gravCharge > 0) {
    const dir = -p.gravDir;
    const bx = x - p.facing * 20 - clamp(p.vx * 0.012, -9, 9);
    const by = y + dir * (30 + Math.sin(sim.worldTime * 5) * 2);
    c.save();
    c.strokeStyle = 'rgba(250,242,222,0.9)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(x - p.facing * 5, y + 5 * p.gravDir);
    c.quadraticCurveTo(x - p.facing * 18, y, bx, by);
    c.stroke();
    c.translate(bx, by);
    c.scale(0.5, 0.5 * dir);
    inked(c, () => {
      c.beginPath();
      c.moveTo(-5, -2);
      c.lineTo(5, -2);
      c.bezierCurveTo(15, 2, 14, 12, 8, 18);
      c.lineTo(0, 36);
      c.lineTo(-8, 18);
      c.bezierCurveTo(-14, 12, -15, 2, -5, -2);
      c.closePath();
    }, BRASS_LIGHT, 7);
    c.restore();
  }
  if (p.flipDeniedTimer > 0) {
    // the string that does not answer: a dead tug
    const k = p.flipDeniedTimer / 0.35;
    c.strokeStyle = `rgba(250,242,222,${k.toFixed(3)})`;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x, y - 34 * p.gravDir);
    for (let i = 1; i < 8; i++) c.lineTo(x + (i % 2 ? 7 : -7) * k, y - (34 + i * 9) * p.gravDir);
    c.stroke();
  }
}

/** An admission ticket on its thread, with a light behind it; the key; a card from S. */
export function drawShardOrKeyVisual(this: GravityRenderer, c: C, cx: number, cy: number, kind: 'shard' | 'mega_shard' | 'key', time: number, phase: number): void {
  if (kind === 'key') {
    c.save();
    c.translate(cx, cy);
    c.strokeStyle = INK;
    c.lineWidth = 7;
    const k = () => {
      c.beginPath();
      c.arc(-8, 0, 7, 0, 7);
      c.moveTo(-1, 0);
      c.lineTo(16, 0);
      c.moveTo(10, 0);
      c.lineTo(10, 7);
      c.moveTo(16, 0);
      c.lineTo(16, 7);
    };
    k();
    c.stroke();
    c.strokeStyle = BRASS_LIGHT;
    c.lineWidth = 3.4;
    k();
    c.stroke();
    c.restore();
    return;
  }
  if (kind === 'mega_shard') {
    thread(c, cx, cy - 14, 0, 0.6);
    return drawLetter(c, cx, cy, time);
  }
  const s = 1;
  thread(c, cx, cy - 16 * s, 0, 0.6);
  c.save();
  c.translate(cx, cy);
  c.scale(s, s);
  const glow = c.createRadialGradient(0, 0, 2, 0, 0, 34);
  glow.addColorStop(0, 'rgba(255,238,190,0.75)');
  glow.addColorStop(1, 'rgba(255,220,150,0)');
  c.fillStyle = glow;
  c.fillRect(-34, -34, 68, 68);
  drawTicket(c, 0, 0, time + phase, { paper: '#fff1cc', ink: INK, band: '#c0341f' });
  c.restore();
}

/* ----------------------------------------------------------------- the ghost light */

/** The single bulb left burning on an empty stage. A new Nova is let down next to the last one lit. */
export function drawCheckpointVisual(this: GravityRenderer, c: C, cx: number, floorY: number, isAct: boolean, time: number, _theme: ZoneTheme, deploy?: number): void {
  const lit = clamp(deploy ?? (isAct ? 1 : 0), 0, 1);
  const x = cx + 16;
  c.save();
  if (lit > 0.02) {
    const g = c.createRadialGradient(x, floorY - 96, 2, x, floorY - 96, 90);
    g.addColorStop(0, `rgba(255,232,178,${(0.75 * lit).toFixed(3)})`);
    g.addColorStop(0.3, `rgba(255,214,140,${(0.24 * lit).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = g;
    c.fillRect(x - 90, floorY - 186, 180, 180);
  }
  c.strokeStyle = INK;
  c.lineWidth = 7;
  const stand = () => {
    c.beginPath();
    c.moveTo(x, floorY - 82);
    c.lineTo(x, floorY - 8);
    c.moveTo(x - 17, floorY - 2);
    c.quadraticCurveTo(x, floorY - 16, x + 17, floorY - 2);
  };
  stand();
  c.stroke();
  c.strokeStyle = '#8f8a80';
  c.lineWidth = 3;
  stand();
  c.stroke();
  c.fillStyle = INK;
  c.fillRect(x - 6, floorY - 88, 12, 12);
  c.fillStyle = BRASS;
  c.fillRect(x - 4, floorY - 86, 8, 9);
  c.fillStyle = lit > 0.02 ? mix('#6f6a5c', '#fff6dd', lit) : '#6f6a5c';
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.beginPath();
  c.arc(x, floorY - 98, 9.5, 0, 7);
  c.stroke();
  c.fill();
  c.strokeStyle = lit > 0.5 ? '#d07a22' : '#26221c';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(x - 4, floorY - 92);
  c.lineTo(x - 2, floorY - 100 - Math.sin(time * 30) * 0.3 * lit);
  c.lineTo(x, floorY - 96);
  c.lineTo(x + 2, floorY - 100);
  c.lineTo(x + 4, floorY - 92);
  c.stroke();
  // the cage
  c.strokeStyle = 'rgba(30,26,28,0.85)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.ellipse(x, floorY - 98, 14, 17, 0, 0, 7);
  c.ellipse(x, floorY - 98, 5, 17, 0, 0, 7);
  c.moveTo(x - 14, floorY - 98);
  c.lineTo(x + 14, floorY - 98);
  c.stroke();
  c.restore();
}

/* ------------------------------------------------------------------- story props */

export function drawStoryProp(this: GravityRenderer, c: C, sim: GameSimulation, prop: StoryProp, x: number, y: number, read: boolean): void {
  if (prop === 'terminal') {
    // a music stand with a sheet of the prompt book on it, under a small lamp
    c.strokeStyle = INK;
    c.lineWidth = 7;
    const leg = () => {
      c.beginPath();
      c.moveTo(x, y - 44);
      c.lineTo(x, y - 10);
      c.moveTo(x - 15, y - 1);
      c.lineTo(x, y - 12);
      c.lineTo(x + 15, y - 1);
    };
    leg();
    c.stroke();
    c.strokeStyle = '#8f8a80';
    c.lineWidth = 3;
    leg();
    c.stroke();
    c.save();
    c.translate(x, y - 56);
    c.rotate(-0.12);
    c.fillStyle = INK;
    c.fillRect(-24, -18, 48, 34);
    c.fillStyle = read ? '#cfc4ac' : '#fff6de';
    c.fillRect(-21, -19, 20, 30);
    c.fillRect(1, -19, 20, 30);
    c.fillStyle = 'rgba(40,30,30,0.6)';
    for (let i = 0; i < 5; i++) {
      c.fillRect(-18, -14 + i * 5, 14 - (i % 3) * 3, 1.6);
      c.fillRect(4, -14 + i * 5, 13 - ((i + 1) % 3) * 3, 1.6);
    }
    c.fillStyle = BRASS;
    c.fillRect(-26, 11, 52, 5);
    c.restore();
    return;
  }
  // an earlier Nova, taken down and left there
  const k = { ...SKIN(0, false), shade: '#9a7f42', shadeLight: '#c0a566', shadeDark: '#5e4a26', wood: '#a08c74', woodDark: '#6c5a49' };
  c.save();
  c.translate(x, y);
  for (const [px, py, a, w, l] of [[-22, -5, 1.45, 6, 17], [-10, -8, 0.5, 15, 18], [16, -4, 1.7, 7, 15], [28, -4, 1.5, 5, 14]] as const) {
    c.save();
    c.translate(px, py);
    c.rotate(a);
    c.fillStyle = INK;
    c.beginPath();
    c.roundRect(-w / 2 - 1.6, -l / 2 - 1.6, w + 3.2, l + 3.2, 4);
    c.fill();
    c.fillStyle = k.wood;
    c.beginPath();
    c.roundRect(-w / 2, -l / 2, w, l, 3);
    c.fill();
    c.restore();
  }
  c.save();
  c.translate(6, -10);
  c.rotate(-1.85);
  c.translate(0, 9);
  paintShade(c, k, !read && Math.sin(sim.worldTime * 4) > 0.2 ? 0.7 : 0, -0.6);
  c.restore();
  c.restore();
  void FLATSKIN;
}

/** A card tag hung over a prop that can be read. */
export function drawReadPrompt(this: GravityRenderer, c: C, x: number, y: number, time: number): void {
  const label = tr('prompt.read');
  c.save();
  c.font = '24px "League Gothic", sans-serif';
  const w = Math.ceil(c.measureText(label).width) + 46;
  c.translate(x, y - 40);
  c.rotate(Math.sin(time * 2) * 0.03);
  c.strokeStyle = 'rgba(250,242,222,0.8)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(0, 18);
  c.lineTo(0, -60);
  c.stroke();
  c.fillStyle = INK;
  c.fillRect(-w / 2 - 2, 14, w + 4, 34);
  c.fillStyle = '#efe5cf';
  c.fillRect(-w / 2, 14, w, 31);
  c.fillStyle = INK;
  c.beginPath();
  c.moveTo(-w / 2 + 16, 21);
  c.lineTo(-w / 2 + 24, 31);
  c.lineTo(-w / 2 + 18.5, 31);
  c.lineTo(-w / 2 + 18.5, 39);
  c.lineTo(-w / 2 + 13.5, 39);
  c.lineTo(-w / 2 + 13.5, 31);
  c.lineTo(-w / 2 + 8, 31);
  c.fill();
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(label, -w / 2 + 34, 31);
  c.restore();
}

/** Moving platform: a pale board flown on four strings. */
export function drawPlatformVisual(this: GravityRenderer, c: C, x: number, y: number, w: number, h: number): void {
  for (const dx of [-w / 2 + 8, w / 2 - 8]) thread(c, x + dx, y - h / 2, 0, 0.7);
  c.fillStyle = INK;
  c.fillRect(x - w / 2 - 1.5, y - h / 2 - 1, w + 3, h + 2.5);
  c.fillStyle = '#b7aa92';
  c.fillRect(x - w / 2, y - h / 2, w, h);
  c.fillStyle = BRASS;
  c.fillRect(x - w / 2, y + h / 2 - 4, w, 4);
  c.fillStyle = '#fffaf0';
  c.fillRect(x - w / 2, y - h / 2, w, 5);
}

/** A block of glass, thin. */
export function drawCryoGlassTile(this: GravityRenderer, c: C, x: number, y: number, state: string, crack: number): void {
  if (state === 'broken') return;
  c.save();
  c.fillStyle = 'rgba(214,240,240,0.34)';
  c.fillRect(x, y, T, T);
  c.strokeStyle = 'rgba(255,255,255,0.9)';
  c.lineWidth = 3;
  c.strokeRect(x + 1.5, y + 1.5, T - 3, T - 3);
  c.fillStyle = 'rgba(255,255,255,0.3)';
  c.beginPath();
  c.moveTo(x + 10, y + T - 8);
  c.lineTo(x + 36, y + 8);
  c.lineTo(x + 50, y + 8);
  c.lineTo(x + 24, y + T - 8);
  c.fill();
  if (crack > 0) {
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      c.moveTo(x + 32, y + 32);
      c.lineTo(x + 32 + Math.cos(a) * 34 * crack, y + 32 + Math.sin(a) * 34 * crack);
    }
    c.stroke();
  }
  c.restore();
}

/** Crate: a card box, taped. */
export function drawCrateVisual(this: GravityRenderer, c: C, x: number, y: number, floating: boolean): void {
  if (floating) thread(c, x, y - 24, 0, 0.7);
  sprite(c, 'crate', x, y, [-28, -28, 56, 56], (g) => {
    g.fillStyle = INK;
    g.fillRect(-25, -25, 50, 50);
    const f = g.createLinearGradient(-24, -24, 24, 24);
    f.addColorStop(0, '#d9b27c');
    f.addColorStop(1, '#96683a');
    g.fillStyle = f;
    g.fillRect(-23, -23, 46, 46);
    g.fillStyle = 'rgba(245,232,200,0.75)';
    g.fillRect(-6, -23, 12, 46);
    g.fillStyle = '#ffeecb';
    g.fillRect(-23, -23, 46, 3);
  });
}
