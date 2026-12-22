// Props of chapters 4 to 11. Same code as props.ts: red kills, brass helps, pale card carries.

import type { GravityRenderer } from '../../renderer';
import type { GameSimulation } from '../../simulation';
import type { OrbitState } from '../../simulation/orbit';
import { TILE_SIZE, TileType, type Rotation } from '../../types';
import { clamp } from '../helpers';
import { DREAM_BOTTOM, DREAM_LEFT, DREAM_RIGHT, DREAM_TOP, type DreamWell } from '../dreamEdges';
import { WIND_REACH } from '../../reach';
import { hash, sprite } from './bake';
import { BRASS, BRASS_DARK, BRASS_LIGHT, INK, RED, RED_DARK, RED_LIGHT, mix } from './gels';

const T = TILE_SIZE;
type C = CanvasRenderingContext2D;

/** Rows of cut waves on a crank, one behind the other: red lacquer kills, blue silk is only water. */
export function drawLiquidTile(this: GravityRenderer, c: C, x: number, y: number, tiles: number[][], col: number, r: number, isPlasma: boolean, frozen: boolean, time: number): void {
  const kind = isPlasma ? TileType.PLASMA : TileType.WATER;
  const top = tiles[r - 1]?.[col] !== kind;
  if (!isPlasma && frozen) {
    c.fillStyle = 'rgba(222,244,246,0.72)';
    c.fillRect(x, y, T, T);
    c.fillStyle = '#ffffff';
    if (top) c.fillRect(x, y, T, 5);
    c.fillStyle = 'rgba(255,255,255,0.5)';
    c.beginPath();
    c.moveTo(x + 8, y + T);
    c.lineTo(x + 40, y);
    c.lineTo(x + 54, y);
    c.lineTo(x + 22, y + T);
    c.fill();
    return;
  }
  const tones = isPlasma ? [RED_DARK, RED, '#a51e17'] : ['#2c5a78', '#4f8fae', '#3a7494'];
  const lip = isPlasma ? RED_LIGHT : '#cfeaf2';
  c.save();
  c.globalAlpha = isPlasma ? 1 : 0.82;
  c.beginPath();
  c.rect(x, y - (top ? 14 : 0), T, T + (top ? 14 : 0));
  c.clip();
  if (!top) {
    c.fillStyle = tones[2];
    c.fillRect(x, y, T, T);
  }
  for (let k = 0; k < 3; k++) {
    const base = y + (top ? 10 : -20) + k * (isPlasma ? 17 : 21);
    const shift = Math.sin(time * 1.5 + k * 2.1) * 12 + k * 21;
    const L = 32;
    const crest = isPlasma ? 15 : 7;
    const wave = () => {
      c.beginPath();
      c.moveTo(x - 1, y + T + 1);
      const a = Math.floor((x - shift) / L) - 1;
      for (let i = a; i < a + 5; i++) {
        const px = i * L + shift;
        if (i === a) c.lineTo(px, base);
        // plasma: hooked teeth; water: round scallops
        if (isPlasma) {
          c.quadraticCurveTo(px + L * 0.55, base - 2, px + L * 0.62, base - crest);
          c.quadraticCurveTo(px + L * 0.72, base - 1, px + L, base);
        } else c.quadraticCurveTo(px + L / 2, base - crest * 2, px + L, base);
      }
      c.lineTo(x + T * 2, y + T + 1);
    };
    if (!top && k === 0) continue;
    wave();
    c.fillStyle = tones[k];
    c.fill();
    c.strokeStyle = k === 0 && !isPlasma ? 'rgba(255,255,255,0.35)' : lip;
    c.lineWidth = k === 1 ? 2.6 : 1.6;
    c.stroke();
  }
  c.restore();
}

/** Boards moved by the bell: a full disc or an open ring cut out of the front. */
export function drawSwitchBlockTile(this: GravityRenderer, c: C, x: number, y: number, isA: boolean, solid: boolean, ghost: boolean): void {
  const on = solid && !ghost;
  sprite(c, `switch${+isA}${+on}`, x, y, [-2, -2, T + 4, T + 4], (g) => {
    const mark = (col: string) => {
      g.beginPath();
      g.arc(32, 33, 13, 0, 7);
      if (isA) {
        g.fillStyle = col;
        g.fill();
      } else {
        g.strokeStyle = col;
        g.lineWidth = 5;
        g.stroke();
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
      return;
    }
    const col = isA ? BRASS_LIGHT : '#efe9da';
    g.strokeStyle = 'rgba(16,14,20,0.55)';
    g.lineWidth = 4.4;
    g.strokeRect(5, 5, T - 10, T - 10);
    g.strokeStyle = col;
    g.globalAlpha = 0.72;
    g.lineWidth = 1.8;
    g.setLineDash([9, 5]);
    g.strokeRect(5, 5, T - 10, T - 10);
    g.setLineDash([]);
    g.globalAlpha = 0.45;
    mark(col);
  });
}

/** The bell. Its clapper points to the boards that are there. */
export function drawSwitchTriggerTile(this: GravityRenderer, c: C, x: number, y: number, isOn: boolean, time: number, flash: number): void {
  c.save();
  c.translate(x + 32, y + 32);
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(0, -30);
  c.lineTo(0, -20);
  c.stroke();
  c.rotate(flash > 0 ? Math.sin(time * 46) * 0.34 * Math.min(1, flash / 0.42) : Math.sin(time * 1.4) * 0.03);
  const bell = () => {
    c.beginPath();
    c.moveTo(-5, -22);
    c.bezierCurveTo(-18, -18, -14, 4, -24, 15);
    c.lineTo(24, 15);
    c.bezierCurveTo(14, 4, 18, -18, 5, -22);
    c.closePath();
  };
  bell();
  c.lineWidth = 5;
  c.lineJoin = 'round';
  c.stroke();
  const f = c.createLinearGradient(-20, 0, 22, 0);
  f.addColorStop(0, BRASS);
  f.addColorStop(0.3, BRASS_LIGHT);
  f.addColorStop(1, BRASS_DARK);
  c.fillStyle = f;
  c.fill();
  c.beginPath();
  c.arc(0, -2, 7, 0, 7);
  c.lineWidth = 3.4;
  if (isOn) {
    c.fillStyle = INK;
    c.fill();
  } else c.stroke();
  c.fillStyle = INK;
  c.beginPath();
  c.arc(isOn ? -5 : 5, 20, 6, 0, 7);
  c.fill();
  c.restore();
}

/** A piece of the painted sky, loose: a dash goes through the cloth. The holes shine when she is in it. */
export function drawDreamBlockTile(this: GravityRenderer, c: C, x: number, y: number, time: number, edges = 15, well: DreamWell | null = null): void {
  const col = Math.round(x / T);
  const row = Math.round(y / T);
  const inside = well && well.strength > 0.9 ? 1 : 0;
  c.fillStyle = inside ? '#2e3a66' : '#1c2447';
  c.fillRect(x, y, T + 0.5, T + 0.5);
  // folds
  const fold = Math.sin(time * 1.1 + x * 0.021) * 8;
  c.fillStyle = 'rgba(120,140,200,0.13)';
  c.fillRect(x + 12 + fold * 0.5, y, 16, T);
  c.fillStyle = 'rgba(4,6,18,0.22)';
  c.fillRect(x + 40 + fold * 0.5, y, 14, T);
  for (let i = 0; i < 2; i++) {
    const sx = x + 8 + hash(col, row, i) * 48;
    const sy = y + 8 + hash(col, row, i + 4) * 48;
    const s = hash(col, row, i + 8) < 0.25 ? 3 : 1.7;
    c.fillStyle = `rgba(255,226,166,${inside ? 0.35 : 0.16})`;
    c.beginPath();
    c.arc(sx, sy, s * 3, 0, 7);
    c.fill();
    c.fillStyle = '#fff3d0';
    c.beginPath();
    c.arc(sx, sy, s, 0, 7);
    c.fill();
  }
  // stitched hem, gold thread
  const hem = (x0: number, y0: number, w: number, h: number) => {
    c.fillStyle = INK;
    c.fillRect(x0, y0, w, h);
    c.fillStyle = BRASS_LIGHT;
    if (w > h) for (let i = 0; i < 4; i++) c.fillRect(x0 + 3 + i * 16, y0 + h / 2 - 1.3, 10, 2.6);
    else for (let i = 0; i < 4; i++) c.fillRect(x0 + w / 2 - 1.3, y0 + 3 + i * 16, 2.6, 10);
  };
  if (edges & DREAM_TOP) hem(x, y, T, 7);
  if (edges & DREAM_BOTTOM) hem(x, y + T - 7, T, 7);
  if (edges & DREAM_LEFT) hem(x, y, 7, T);
  if (edges & DREAM_RIGHT) hem(x + T - 7, y, 7, T);
}

/** A sprung brass plate: the arrow is where it throws her. */
export function drawTurboBumperTile(this: GravityRenderer, c: C, x: number, y: number, rot: Rotation, _time: number, flash: number): void {
  c.save();
  c.translate(x + 32, y + 32);
  c.rotate([-0.25, 0.25, 0.75, -0.75][rot & 3] * Math.PI);
  c.translate(flash * 9, 0);
  c.fillStyle = INK;
  c.beginPath();
  c.arc(0, 0, 27, 0, 7);
  c.fill();
  c.fillStyle = flash > 0.2 ? BRASS_LIGHT : BRASS;
  c.beginPath();
  c.arc(0, 0, 24.5, 0, 7);
  c.fill();
  c.fillStyle = INK;
  c.beginPath();
  c.moveTo(-15, -5);
  c.lineTo(1, -5);
  c.lineTo(1, -14);
  c.lineTo(18, 0);
  c.lineTo(1, 14);
  c.lineTo(1, 5);
  c.lineTo(-15, 5);
  c.fill();
  c.restore();
}

/** A big tin star on its rod: she goes round it. A dying one is tarnished and burns down. */
export function drawStarTile(this: GravityRenderer, c: C, x: number, y: number, time: number, dying: boolean, lit: number, held: OrbitState | null): void {
  const on = lit >= 1;
  const left = held ? clamp(1 - held.time / held.hold, 0, 1) : 1;
  const flick = held && left < 0.3 ? 0.55 + 0.45 * Math.sin(time * 42) : 1;
  c.save();
  c.translate(x + 32, y + 32);
  if (on) {
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 78);
    g.addColorStop(0, `rgba(255,${dying ? 180 : 230},${dying ? 110 : 178},${0.6 * flick})`);
    g.addColorStop(1, 'rgba(255,210,140,0)');
    c.fillStyle = g;
    c.fillRect(-78, -78, 156, 156);
  }
  c.save();
  c.rotate(held ? held.spin * time * 2.4 : time * 0.25);
  c.strokeStyle = `rgba(255,246,222,${on ? (held ? 0.95 * flick : 0.5) : 0.16})`;
  c.lineWidth = held ? 3 : 2;
  c.setLineDash([7, 9]);
  c.beginPath();
  c.arc(0, 0, held ? 56 : 48, 0, 7);
  c.stroke();
  c.restore();
  c.rotate(time * 0.35);
  const star = () => {
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      c.lineTo(Math.cos(a) * (i % 2 ? 8 : i % 4 ? 18 : 28), Math.sin(a) * (i % 2 ? 8 : i % 4 ? 18 : 28));
    }
    c.closePath();
  };
  star();
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.stroke();
  c.fillStyle = on ? (dying ? '#e59a4a' : '#fff0c8') : '#6d675d';
  c.fill();
  c.fillStyle = on ? 'rgba(150,90,30,0.4)' : 'rgba(20,18,22,0.35)';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 ? 18 : 28;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    c.lineTo(Math.cos(a + 0.39) * 8, Math.sin(a + 0.39) * 8);
    c.fill();
  }
  if (!on) {
    c.rotate(-time * 0.35);
    c.strokeStyle = BRASS_LIGHT;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * lit);
    c.stroke();
  }
  c.restore();
}

/** Nothing weighs here: a veil of tulle, scraps going up, and a stitched border. The silk of the wind machines too. */
export function drawZeroGFieldsUnlit(this: GravityRenderer, c: C, sim: GameSimulation, camX: number, camY: number, vw: number, vh: number): void {
  const tiles = sim.tiles;
  const rows = tiles.length;
  const cols = tiles[0]?.length ?? 0;
  const c0 = Math.max(0, Math.floor(camX / T) - 1);
  const c1 = Math.min(cols - 1, Math.ceil((camX + vw) / T) + 1);
  const r0 = Math.max(0, Math.floor(camY / T) - 1);
  const r1 = Math.min(rows - 1, Math.ceil((camY + vh) / T) + 1);
  const t = sim.worldTime;
  const m = WIND_REACH.max;
  const edge = (v: number | undefined) => v !== TileType.ANTIGRAV && v !== TileType.SOLID;
  const lines: Array<[number, number, number, number]> = [];
  for (let r = Math.max(0, r0 - m); r <= Math.min(rows - 1, r1 + m); r++) {
    for (let col = Math.max(0, c0 - m); col <= Math.min(cols - 1, c1 + m); col++) {
      const tile = tiles[r][col];
      if (tile === TileType.WIND) {
        this.drawWindStream(c, sim, col, r, t);
        continue;
      }
      if (tile !== TileType.ANTIGRAV || r < r0 || r > r1 || col < c0 || col > c1) continue;
      const x = col * T;
      const y = r * T;
      c.fillStyle = 'rgba(236,240,255,0.17)';
      c.fillRect(x, y, T, T);
      const h = hash(col, r, 3);
      const by = y + T - ((t * (14 + h * 14) + h * 300) % T);
      const a = t * (0.6 + h) + h * 9;
      c.fillStyle = 'rgba(255,250,236,0.8)';
      c.beginPath();
      const px = x + 8 + h * 46;
      for (let i = 0; i < 4; i++) c.lineTo(px + Math.cos(a + i * 1.57) * (i % 2 ? 2 : 4.5), by + Math.sin(a + i * 1.57) * (i % 2 ? 2 : 4.5));
      c.fill();
      if (edge(tiles[r - 1]?.[col])) lines.push([x, y, x + T, y]);
      if (edge(tiles[r + 1]?.[col])) lines.push([x, y + T, x + T, y + T]);
      if (edge(tiles[r]?.[col - 1])) lines.push([x, y, x, y + T]);
      if (edge(tiles[r]?.[col + 1])) lines.push([x + T, y, x + T, y + T]);
    }
  }
  if (!lines.length) return;
  c.save();
  c.strokeStyle = 'rgba(255,250,236,0.92)';
  c.lineWidth = 3;
  c.setLineDash([10, 6]);
  c.beginPath();
  for (const l of lines) {
    c.moveTo(l[0], l[1]);
    c.lineTo(l[2], l[3]);
  }
  c.stroke();
  c.restore();
  void mix;
}

/** Green felt nailed on the sides that hold her: hands and feet of wood do not slip on it. */
export function drawFelt(c: CanvasRenderingContext2D, x: number, y: number, open: { n: boolean; e: boolean; s: boolean; w: boolean }): void {
  const sides = [[open.n, x + T / 2, y, 0], [open.e, x + T, y + T / 2, 1], [open.s, x + T / 2, y + T, 2], [open.w, x, y + T / 2, 3]] as const;
  for (const [on, cx, cy, turn] of sides) {
    if (!on) continue;
    c.save();
    c.translate(cx, cy);
    c.rotate((turn * Math.PI) / 2);
    c.fillStyle = '#23331d';
    c.fillRect(-T / 2, 0, T, 15);
    c.fillStyle = '#5f8a3c';
    c.beginPath();
    c.moveTo(-T / 2, -3);
    c.lineTo(T / 2, -3);
    for (let i = 0; i < 8; i++) c.lineTo(T / 2 - i * 8 - 4, i % 2 ? 13 : 9), c.lineTo(T / 2 - i * 8 - 8, 7);
    c.closePath();
    c.fill();
    c.fillStyle = '#8fbb5e';
    c.fillRect(-T / 2, -3, T, 2.5);
    c.fillStyle = '#f6dc9c';
    for (const nx of [-20, 0, 20]) c.fillRect(nx - 1.5, 2, 3, 3);
    c.restore();
  }
}
