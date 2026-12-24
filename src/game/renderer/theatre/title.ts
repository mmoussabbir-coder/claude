// The title: seven letters cut out of board, standing (or hanging) on the stage, and the lamp that finds them.
// The lamp is held by hand: it drifts, and it follows the pointer, late. Shadows do the rest.

import { wornCostume } from '../../doublure/wardrobe';
import type { PlayerState } from '../../simulation';
import { getLang } from '../../i18n';
import { canvas, fibreOver, rng, setDensity, type Ctx } from './bake';
import { GELS, INK, mix, rgba } from './gels';
import { SKIN, paintPuppet, paintPuppetHung, postureOf, stringPoints } from './puppet';

const gel = GELS[0];
interface Baked { w: number; h: number; k: number; back: HTMLCanvasElement; faces: HTMLCanvasElement; mask: HTMLCanvasElement; floor: number; lip: number; x0: number; x1: number }
let baked: Baked | null = null;
let light: [HTMLCanvasElement, Ctx] | null = null;
let cut: [HTMLCanvasElement, Ctx] | null = null;

const WORD = 'DOUBLURE';
/** The letter that is not standing: it hangs from its strings, waiting to go on. */
const HUNG = 5;
const FONT = '"League Gothic", Impact, sans-serif';

function bake(w: number, h: number, k: number): Baked {
  setDensity(k);
  const lip = h * 0.8;
  const floor = h * 0.7;
  const x0 = Math.max(w * 0.325, 400);
  const x1 = w - Math.max(36, w * 0.035);
  const [back, b] = canvas(w * k, h * k);
  b.scale(k, k);
  const g0 = b.createLinearGradient(0, 0, 0, floor);
  g0.addColorStop(0, mix(gel.flats[2], gel.shade, 0.25));
  g0.addColorStop(1, mix(gel.flats[0], gel.skyGlow, 0.35));
  b.fillStyle = g0;
  b.fillRect(0, 0, w, h);
  // the seams of the cloth
  for (let i = 1; i < 6; i++) {
    b.fillStyle = rgba(gel.shade, 0.16);
    b.fillRect((i * w) / 6 + 14, 0, 2, floor);
    b.fillStyle = 'rgba(255,255,255,0.10)';
    b.fillRect((i * w) / 6 + 16, 0, 2, floor);
  }
  // stage boards, running to the middle of the cloth
  const fg = b.createLinearGradient(0, floor - 34, 0, lip);
  fg.addColorStop(0, mix(gel.cardShade, gel.shade, 0.45));
  fg.addColorStop(1, mix(gel.card, gel.cardShade, 0.25));
  b.fillStyle = fg;
  b.fillRect(0, floor - 34, w, lip - floor + 34);
  b.strokeStyle = rgba(gel.shade, 0.5);
  b.lineWidth = 1.6;
  b.beginPath();
  for (let i = -8; i < 26; i++) {
    const x = (i / 18) * w;
    b.moveTo(x, lip);
    b.lineTo(w * 0.62 + (x - w * 0.62) * 0.72, floor - 34);
  }
  b.stroke();
  fibreOver(b, 0, 0, w, h, 1);

  const [faces, f] = canvas(w * k, h * k);
  const [mask, m] = canvas(w * k, h * k);
  f.scale(k, k);
  m.scale(k, k);
  // letters
  f.font = `400px ${FONT}`;
  f.textBaseline = 'alphabetic';
  f.textAlign = 'left';
  const gap = 20;
  const ws = [...WORD].map((c) => {
    const q = f.measureText(c);
    return { l: q.actualBoundingBoxLeft, w: q.actualBoundingBoxLeft + q.actualBoundingBoxRight, a: q.actualBoundingBoxAscent };
  });
  const total = ws.reduce((s, q) => s + q.w, 0) + gap * (WORD.length - 1);
  const sx = (x1 - x0) / total;
  const H = h * 0.44;
  const rnd = rng(5);
  let x = x0;
  [...WORD].forEach((ch, i) => {
    const q = ws[i];
    const sy = H / 290;
    const hung = i === HUNG;
    const lift = hung ? 58 : 0;
    const base = floor + 12 + (i % 2) * 5;
    const tilt = (rnd() - 0.5) * 0.02;
    const put = (g: Ctx, dx: number, dy: number, fill: string | CanvasGradient) => {
      g.save();
      g.translate(x + (q.w * sx) / 2 + dx, base - lift + dy);
      g.rotate(tilt);
      g.scale(sx, sy);
      g.font = `400px ${FONT}`;
      g.fillStyle = fill;
      g.fillText(ch, -q.w / 2 + q.l, 0);
      g.restore();
    };
    put(m, 0, 0, '#000');
    if (hung) {
      for (const s of [-1, 1]) {
        const hx = x + (q.w * sx) / 2 + s * q.w * sx * 0.3;
        for (const [g, c, lw] of [[f, 'rgba(250,242,222,0.75)', 1.6], [m, 'rgba(0,0,0,0.7)', 2.4]] as const) {
          g.strokeStyle = c;
          g.lineWidth = lw;
          g.beginPath();
          g.moveTo(hx, base - lift - q.a * sy + 6);
          g.lineTo(hx, 0);
          g.stroke();
        }
      }
    }
    for (let d = 13; d > 0; d--) put(f, d * 0.95, -d * 0.4, mix(gel.cardShade, gel.shade, 0.25 + d * 0.02));
    put(f, 0, 0, '#efe9da');
    x += q.w * sx + gap * sx;
  });
  // LA, smaller, let down in front of the first letter
  {
    const s = (h * 0.13) / 290;
    let lx = x0 + 6;
    for (const [i, ch] of [...'LA'].entries()) {
      const width = f.measureText(ch).width * s * 1.15;
      for (const [g, c, lw] of [[f, 'rgba(250,242,222,0.75)', 1.4], [m, 'rgba(0,0,0,0.7)', 2]] as const) {
        g.strokeStyle = c;
        g.lineWidth = lw;
        g.beginPath();
        g.moveTo(lx + width / 2, h * 0.08);
        g.lineTo(lx + width / 2, 0);
        g.stroke();
      }
      const letter = (g: Ctx, d: number, fill: string) => {
        g.save();
        g.translate(lx + d, h * 0.2 + i * 5 - d * 0.4);
        g.rotate(i ? 0.03 : -0.025);
        g.scale(s * 1.15, s);
        g.fillStyle = fill;
        g.fillText(ch, 0, 0);
        g.restore();
      };
      letter(m, 0, '#000');
      for (let d = 7; d > 0; d--) letter(f, d * 0.9, mix(gel.cardShade, gel.shade, 0.3));
      letter(f, 0, '#efe9da');
      lx += width + 10;
    }
  }
  // the earlier ones, up in the flies
  for (const [px, py, s, i] of [[0.25, 0.07, 1.4, 1], [0.44, 0.135, 1.55, 2], [0.72, 0.05, 1.4, 4], [0.93, 0.11, 1.5, 3]] as const) {
    const X = x0 + (x1 - x0) * px;
    const Y = h * py;
    paintPuppetHung(f, X, Y, -20, s, mix(gel.flats[2], gel.shade, 0.3), mix(gel.flats[1], gel.flats[0], 0.3), gel.shade, i, false);
    paintPuppetHung(m, X, Y, -20, s, '#000000', '#000000', '#000000', i, false);
  }
  return { w, h, k, back, faces, mask, floor, lip, x0, x1 };
}

const actor = { runCycle: 0, dashTimer: 0, state: 'idle', dashDirX: 1, dashDirY: 0, gravDir: 1, grappleActive: null, wallSlideDir: 0, vy: 0, vx: 0 } as unknown as PlayerState;

export interface TitleHand { x: number; y: number; tx: number; ty: number; seen: number }

export function paintTitle(c: Ctx, w: number, h: number, k: number, t: number, hand: TitleHand): void {
  if (!baked || baked.w !== w || baked.h !== h || baked.k !== k) baked = bake(w, h, k);
  const B = baked;
  const L = 0.5;
  const lw = Math.round(w * L);
  const lh = Math.round(h * L);
  if (!light || light[0].width !== lw || light[0].height !== lh) {
    light = canvas(lw, lh);
    cut = canvas(lw, lh);
  }
  const intro = Math.min(1, t / 1.6);
  const on = t < 0.35 ? 0 : t < 0.45 ? 0.6 : t < 0.55 ? 0.1 : Math.min(1, (t - 0.55) * 2.5);
  const sx = hand.x;
  const sy = hand.y;
  const R = h * 0.36;
  // the lamp stands in the house, a little under the middle: shadows open upwards and outwards
  const px = w * 0.6 + (sx - w * 0.6) * 0.35;
  const py = h * 0.86 - (sy - h * 0.4) * 0.35;
  const S = 1.17;
  const [lc, l] = light;
  const [cc, q] = cut!;
  l.globalCompositeOperation = 'source-over';
  l.fillStyle = mix(gel.shade, gel.dim, 0.3 + 0.12 * intro);
  l.fillRect(0, 0, lw, lh);
  const disc = (g: Ctx, x: number, y: number, r: number, a: number) => {
    const rg = g.createRadialGradient(x * L, y * L, 0, x * L, y * L, r * L);
    rg.addColorStop(0, `rgba(255,240,210,${a})`);
    rg.addColorStop(0.955, `rgba(255,226,182,${a * 0.86})`);
    rg.addColorStop(1, 'rgba(255,220,180,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, lw, lh);
  };
  q.globalCompositeOperation = 'source-over';
  q.clearRect(0, 0, lw, lh);
  // on the cloth, further away, the disc is wider
  disc(q, px + (sx - px) * S, py + (sy - py) * S, R * 1.16, 0.95 * on);
  q.globalCompositeOperation = 'destination-out';
  q.globalAlpha = 0.88;
  q.drawImage(B.mask, (px - px * S) * L, (py - py * S) * L, w * S * L, h * S * L);
  q.globalAlpha = 1;
  // nothing of the cloth's light on the floor
  q.clearRect(0, (B.floor - 34) * L, lw, lh);
  l.globalCompositeOperation = 'lighter';
  l.drawImage(cc, 0, 0);
  // on the floor: a flattened pool, and the letters' feet
  q.globalCompositeOperation = 'source-over';
  q.clearRect(0, 0, lw, lh);
  q.save();
  q.beginPath();
  q.rect(0, (B.floor - 34) * L, lw, (B.lip - B.floor + 34) * L);
  q.clip();
  q.fillStyle = `rgba(255,234,196,${0.85 * on})`;
  q.beginPath();
  q.ellipse(sx * L, (B.floor + 14) * L, R * 0.95 * L, (B.lip - B.floor) * 0.72 * L, 0, 0, 7);
  q.fill();
  q.restore();
  l.drawImage(cc, 0, 0);
  l.globalCompositeOperation = 'source-over';

  c.drawImage(B.back, 0, 0, w, h);
  c.globalCompositeOperation = 'multiply';
  c.imageSmoothingEnabled = true;
  c.drawImage(lc, 0, 0, w, h);
  c.globalCompositeOperation = 'source-over';

  // the letters: ambient, then the same faces again inside the disc
  c.drawImage(B.faces, 0, 0, w, h);
  shadeFaces(c, B, sx, sy, R, on);

  // the lip of the stage
  const lg = c.createLinearGradient(0, B.lip, 0, h);
  lg.addColorStop(0, mix(gel.card, gel.cardShade, 0.3));
  lg.addColorStop(1, mix(gel.cardShade, gel.shade, 0.12));
  c.fillStyle = lg;
  c.fillRect(0, B.lip, w, h - B.lip);
  c.fillStyle = '#fffaf0';
  c.fillRect(0, B.lip, w, 5);
  c.fillStyle = rgba(gel.shade, 0.25);
  c.fillRect(0, B.lip + 5, w, 3);
  // TONIGHT: cut through the lip
  c.save();
  c.font = `100px ${FONT}`;
  c.textBaseline = 'alphabetic';
  const ph = (h - B.lip) * 0.5;
  c.translate(B.x0, B.lip + 20 + ph);
  c.scale((ph / 72) * 1.3, ph / 72);
  const bill = getLang() === 'en' ? 'TONIGHT, 8.30' : 'CE SOIR, 20 H 30';
  c.fillStyle = 'rgba(255,255,255,0.8)';
  c.fillText(bill, 0.5, 2.4);
  c.fillStyle = '#0d1a28';
  c.fillText(bill, 0, 0);
  c.restore();

  // Nova, on her mark
  const nx = B.x0 + (B.x1 - B.x0) * 0.555;
  const s = Math.max(1.5, h / 390);
  const ny = B.lip - 14 - 23 * s;
  const drop = 1 - Math.pow(1 - Math.min(1, Math.max(0, (t - 0.9) / 0.9)), 3);
  const y = ny - (1 - drop) * h * 0.8;
  const pose = postureOf(actor, t);
  const dx = sx - nx;
  const look = Math.max(-0.5, Math.min(0.3, -0.12 + ((sy - y) / h) * 0.6));
  pose.head = pose.head * 0.4 + look;
  const face = dx >= 0 ? 1 : -1;
  const glow = drop > 0.98 ? 1 : 0.15;
  c.fillStyle = 'rgba(6,12,22,0.42)';
  c.beginPath();
  c.ellipse(nx - dx * 0.03, B.lip - 12, 30 * s * 0.8, 5, 0, 0, 7);
  c.fill();
  c.strokeStyle = 'rgba(250,242,222,0.62)';
  c.lineWidth = 1.5;
  c.beginPath();
  for (const p of stringPoints(pose)) {
    c.moveTo(nx + p[0] * s * face, y + p[1] * s);
    c.lineTo(nx + p[0] * s * face * 0.7, 0);
  }
  c.stroke();
  c.save();
  c.translate(nx, y);
  c.scale(s * face, s);
  const id = wornCostume();
  paintPuppet(c, pose, SKIN(glow, true), glow, { spin: t * 0.8, eyes: { x: 0.5 + 0.3 * Math.sin(t * 0.7), y: 0, open: (t * 0.29) % 1 > 0.965 ? 0.1 : 1, kind: 'plain' }, robe: id ? { id, air: { t, wind: 0.1, fall: 0 } } : null });
  c.restore();

  // the wing where the menu is: a black leg, straight edge
  const leg = B.x0 - 46;
  const wg = c.createLinearGradient(0, 0, leg, 0);
  wg.addColorStop(0, '#0b0f18');
  wg.addColorStop(1, '#111a28');
  c.fillStyle = 'rgba(4,8,16,0.4)';
  c.fillRect(leg, 0, 16, B.lip);
  c.fillStyle = wg;
  c.fillRect(0, 0, leg, B.lip);
  c.fillStyle = 'rgba(255,244,220,0.22)';
  c.fillRect(leg - 2, 0, 2, B.lip);
  if (intro < 0.4) {
    c.fillStyle = `rgba(6,8,14,${1 - intro / 0.4})`;
    c.fillRect(0, 0, w, h);
  }
  void INK;
}

let faceCv: [HTMLCanvasElement, Ctx] | null = null;
function shadeFaces(c: Ctx, B: Baked, sx: number, sy: number, R: number, on: number): void {
  const w = Math.round(B.w * B.k);
  const h = Math.round(B.h * B.k);
  if (!faceCv || faceCv[0].width !== w || faceCv[0].height !== h) faceCv = canvas(w, h);
  const [cv, g] = faceCv;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = mix(gel.shade, gel.dim, 0.62);
  g.fillRect(0, 0, w, h);
  g.fillStyle = `rgba(255,246,226,${on.toFixed(3)})`;
  g.beginPath();
  g.arc(sx * B.k, sy * B.k, R * B.k, 0, 7);
  g.fill();
  g.globalCompositeOperation = 'multiply';
  g.drawImage(B.faces, 0, 0);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(B.faces, 0, 0);
  c.drawImage(cv, 0, 0, B.w, B.h);
}
