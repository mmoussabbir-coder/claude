// The sets of the third chapter: the flies, right at the top, where a theatre keeps its sky. The roofs, the clouds on
// their shelves, the thunder, the birds, a drawing room put away upside down… and one rope nobody will name.

import type { Ctx } from './bake';
import { mix, rgba } from './gels';
import { Shop } from './pieces';
import { G, ground, spread, type SetScene } from './scene';
import { at, crescent, dress, hand, painted, pendant, pipe, placed, word } from './shelf';

const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ what is kept up there */

/** A rope hanging from the flies, thick enough to be one. */
function rope(s: Shop, x: number, y0: number, y1: number, w = 7, c = '#cfae78'): void {
  s.b.limb(s.mat(c), [x, y0, w, x + 1, y1, w], { shade: w * 0.3 });
  for (let y = y0 + 6; y < y1 - 6; y += 15) s.pen([x - w * 0.8, y + 5, x + w * 0.8, y], 2, 0.42);
}
/** A sack of sand at the end of a rope, with what it holds up written on it. */
function sack(s: Shop, x: number, y: number, k: number, name?: string, c = '#c2a06c'): void {
  rope(s, x, -s.H / 2 - 20, y - 92 * k, 5 * k);
  s.pen(at(x, y, k, [-9, -92, 0, -78, 9, -92]), 6 * k, 0.9, '#e0c896');
  s.shape(c, at(x, y, k, [-12, -84, -20, -92, 0, -88, 20, -92, 12, -82, 30, -58, 44, -20, 36, 4, 0, 10, -36, 4, -44, -20, -30, -58]), { shade: 10 * k });
  s.pen(at(x, y, k, [-14, -80, 0, -75, 14, -80]), 5 * k, 0.8, '#8c5a3a');
  for (const q of [-18, 12]) s.pen(at(x, y, k, [q, -60, q * 1.3, -34, q * 1.1, -8]), 3 * k, 0.3);
  if (name) word(s, name, x, y - 28 * k, 25 * k, 0.8);
}
/** A line wound on itself and hung from a peg. */
function coil(s: Shop, x: number, y: number, r: number, c = '#cfae78'): void {
  s.b.egg(s.mat('#7a4c34'), x, y - r * 1.2, 8, 8, 0, { shade: 2 });
  for (let i = 0; i < 4; i++) s.b.stroke(Array.from({ length: 26 }, (_, q) => (q % 2 ? y + Math.sin(((q >> 1) / 12) * TAU) * (r * 1.16 - i * r * 0.13) : x + Math.cos(((q >> 1) / 12) * TAU + i * 0.4) * (r - i * r * 0.16))), r * 0.15, s.col(mix(c, '#6a4a2c', (i % 2) * 0.35)), 0.95);
  s.b.limb(s.mat(mix(c, '#6a4a2c', 0.2)), [x - r * 0.3, y - r * 0.9, r * 0.1, x + r * 0.3, y - r * 0.72, r * 0.1], { shade: 1 });
}
/** A parcel label on its string. */
function ticket(s: Shop, x: number, y: number, t: string, turn = 0.05, size = 26): void {
  s.g.save();
  s.g.translate(x, y);
  s.g.rotate(turn);
  const w = t.length * size * 0.42 + 34;
  s.pen([0, -size * 1.5, 2, -size * 0.7], 2.6, 0.8);
  s.board('#f3e6c6', [-w / 2 + 10, -size * 0.8, w / 2, -size * 0.8, w / 2, size * 0.8, -w / 2 + 10, size * 0.8, -w / 2, 0], { shade: 3, far: 0.4 });
  s.b.dot(s.ink(0.9), -w / 2 + 11, 0, 4);
  word(s, t, 6, 1, size, 0.88);
  s.g.restore();
}
/** A bird cut out of thin board. `up`: where its wing is, −1 to 1. */
function bird(s: Shop, x: number, y: number, k: number, c: string, up: number, left = false): void {
  const m = left ? -1 : 1;
  const p = (l: number[]): number[] => l.map((v, i) => (i % 2 ? y + v * k : x + v * k * m));
  s.board(mix(c, '#2a2038', 0.3), p([-10, -4, -34, -30 * up - 14, -58, -44 * up - 8, -28, 2]), { shade: 3, far: 0.4 });
  s.shape(c, p([-74, -10, -46, -6, -20, -14, 14, -18, 36, -26, 52, -18, 48, -4, 26, 10, -8, 14, -40, 6, -72, 10]), { shade: 6, far: 0.4 });
  s.b.solid(s.mat('#f0a83c'), p([50, -18, 74, -12, 50, -8]), { shade: 0 });
  s.b.dot('#17101a', x + 40 * k * m, y - 17 * k, 3.6 * k);
  s.board(mix(c, '#ffffff', 0.16), p([-26, -8, 8, -10, -16, -44 * up - 14, -46, -64 * up - 8, -60, -52 * up - 2]), { shade: 5, far: 0.3 });
}
/** A cloud put away on a shelf, not hung. */
function shelved(s: Shop, x: number, y: number, k: number, c: string): void {
  s.shape(c, at(x, y, k, [-104, 0, -122, -18, -112, -46, -84, -50, -70, -84, -28, -94, -4, -72, 26, -92, 66, -78, 78, -50, 108, -44, 120, -18, 104, 0, 104, 0, -104, 0]), { shade: 13 * k, rim: 4, far: 0.5 });
  for (const q of [[-86, -20, -66, -36, -44, -24], [-18, -30, 6, -48, 30, -32], [54, -20, 74, -34, 94, -20]]) s.pen(at(x, y, k, q), 4 * k, 0.32);
}
/** A window of the house over the way; `who` stands behind the curtain. */
function flatWindow(s: Shop, x: number, y: number, w: number, h: number, lit: boolean, who = 0): void {
  s.rect('#d8c6a4', x - w / 2 - 9, y - h - 9, w + 18, h + 18, { shade: 4, far: 0.4 });
  const p = s.rect(lit ? '#ffd890' : '#33405c', x - w / 2, y - h, w, h, { flat: true, shade: lit ? 4 : 9, rim: 0 });
  if (lit) s.glow(x, y - h / 2, w * 1.5, '255,206,120', 0.35);
  s.b.inside(p, () => {
    if (who === 1) s.b.blob([s.ink(0.7), 'K', 'k'], [x - 26, y + 4, x - 24, y - 34, x - 12, y - 48, x - 15, y - 66, x, y - 78, x + 15, y - 66, x + 12, y - 48, x + 24, y - 34, x + 26, y + 4], { shade: 0, rim: 0, line: 0 });
    if (who === 2) {
      s.b.blob([s.ink(0.8), 'K', 'k'], [x - 28, y + 2, x - 26, y - 26, x - 6, y - 36, x + 8, y - 52, x + 10, y - 66, x + 16, y - 56, x + 26, y - 57, x + 32, y - 66, x + 33, y - 46, x + 22, y - 34, x + 26, y + 2], { shade: 0, rim: 0, line: 0 });
      s.pen([x - 24, y - 6, x - 40, y - 14, x - 36, y - 34], 7, 0.8);
    }
    for (const q of [-1, 1]) s.b.blob(s.mat(lit ? '#f0b070' : '#4a5878'), [x + q * w * 0.52, y - h - 4, x + q * w * 0.16, y - h - 4, x + q * w * 0.26, y - h * 0.5, x + q * w * 0.4, y + 4, x + q * w * 0.52, y + 4], { shade: 3, line: 0.6 });
  });
  s.rect('#c9b48e', x - w / 2 - 16, y + 4, w + 32, 12, { shade: 3, far: 0.3 });
}
/** Washing, not all of it anybody's size. */
function line(s: Shop, x0: number, y0: number, x1: number, y1: number, what: readonly (readonly [string, string])[]): void {
  const sag = (u: number): number => y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * 34;
  s.pen([x0, y0, (x0 + x1) / 2, sag(0.5) + 6, x1, y1], 3.4, 0.9, '#efe2c4');
  what.forEach(([k, c], i) => {
    const u = (i + 0.7) / (what.length + 0.4);
    const x = x0 + (x1 - x0) * u;
    const y = sag(u);
    if (k === 'shirt') s.shape(c, at(x, y, 1, [-30, 0, -58, 34, -44, 48, -26, 32, -28, 92, 28, 92, 26, 32, 44, 48, 58, 34, 30, 0, 0, 9]), { shade: 6, far: 0.6 });
    else if (k === 'long') s.shape(c, at(x, y, 1, [-24, 0, -30, 70, -34, 132, -8, 134, 0, 48, 8, 134, 34, 132, 30, 70, 24, 0]), { shade: 6, far: 0.6 });
    else if (k === 'sheet') s.shape(c, at(x, y, 1, [-54, 0, -54, 0, -50, 60, -56, 118, -20, 110, 14, 120, 54, 112, 50, 60, 54, 0, 54, 0]), { shade: 8, far: 0.6 });
    else for (const q of [-13, 13]) s.shape(c, at(x + q, y, 1, [-9, 0, 9, 0, 8, 38, 24, 48, 22, 60, -6, 60, -10, 44]), { shade: 3, far: 0.5 });
    for (const q of k === 'sock' ? [-13, 13] : [-22, 22]) s.b.limb(s.mat('#d9a86a'), [x + q, y - 9, 3.4, x + q, y + 9, 3.4], { shade: 0 });
  });
}
/** Something under a dust sheet. */
function ghost(s: Shop, x: number, y: number, w: number, h: number, c = '#d9d0c2'): void {
  const p = [x - w * 0.5, y, x - w * 0.46, y - h * 0.46, x - w * 0.34, y - h * 0.86, x - w * 0.1, y - h, x + w * 0.16, y - h * 0.95, x + w * 0.36, y - h * 0.74, x + w * 0.46, y - h * 0.4, x + w * 0.52, y, x + w * 0.36, y - 10, x + w * 0.2, y + 2, x + w * 0.02, y - 10, x - w * 0.16, y + 2, x - w * 0.34, y - 9];
  s.shape(c, p, { shade: 15 });
  for (const q of [-0.3, -0.1, 0.12, 0.32]) s.pen([x + w * q * 0.6, y - h * 0.86, x + w * q * 0.9, y - h * 0.46, x + w * q * 1.16, y - 12], 4, 0.26);
}
/** A painted backdrop on its roller. */
function backdrop(s: Shop, x: number, y0: number, w: number, h: number, sky: string, paint: (l: number, t: number, w: number, h: number) => void): void {
  for (const q of [-0.4, 0.4]) rope(s, x + q * w, -s.H / 2 - 20, y0, 4);
  const p = s.rect(sky, x - w / 2, y0, w, h, { shade: 12, rim: 2 });
  s.b.inside(p, () => paint(x - w / 2, y0, w, h));
  for (const y of [y0, y0 + h]) {
    s.b.limb(s.mat('#b98a58'), [x - w / 2 - 20, y, 11, x + w / 2 + 20, y, 11], { shade: 4 });
    for (const q of [-1, 1]) s.b.egg(s.mat('#d9a441'), x + q * (w / 2 + 24), y, 10, 14, 0, { shade: 3 });
  }
}
/** A theatre balloon: silk, a rope net, and a basket that has carried mostly laundry. */
function aerostat(s: Shop, x: number, y: number, k: number, a: string, b: string): void {
  for (const q of [-30, -10, 10, 30]) s.pen(at(x, y, k, [q * 1.9, 60, q, 132]), 2.6, 0.85, '#e8d8b0');
  s.shape(a, at(x, y, k, [0, -112, 62, -96, 98, -46, 94, 10, 54, 62, 22, 84, -22, 84, -54, 62, -94, 10, -98, -46, -62, -96]), { shade: 20 * k });
  for (const q of [-1, 1]) s.b.blob(s.mat(b), at(x, y, k, [q * 18, -110, q * 44, -92, q * 58, -44, q * 54, 12, q * 24, 80, q * 8, 82, q * 22, 10, q * 26, -46]), { shade: 8 * k, line: 0.6 });
  s.pen(at(x, y, k, [-97, -24, -50, -8, 0, -4, 50, -8, 97, -24]), 7 * k, 0.9, '#f0d894');
  s.board('#b98a58', at(x, y, k, [-34, 130, 34, 130, 28, 170, -28, 170]), { shade: 6, far: 0.5 });
}

/* ------------------------------------------------------------------ the rooms */

export const SCENES_3: Record<string, SetScene> = {
  /* 1. The fly floor: every line in the theatre ends here, and each says what it holds up. */
  pw_e50_contrepoids: {
    gel: G('#1b1a34', '#f2bd86', '#100f20', '#ecd8b6', '#94809a', '#cbbcc4'),
    finish: 'boards',
    floor: 11,
    top: 3,
    *back(s) {
      s.cloth('#2a2a56', '#a0607a', 80, 60, 760, 0.75);
      yield;
      const { W, H } = s;
      for (let x = -W / 2 + 20, i = 0; x < W / 2; x += 52 + s.rnd() * 34, i++) {
        const y = s.top + 120 + s.rnd() * (s.floor - s.top - 160);
        rope(s, x, -H / 2, y, 4.5, '#b89a72');
        s.shape('#8f7458', at(x, y + 60, 0.62, [-12, -84, 12, -84, 40, -30, 34, 8, -34, 8, -40, -30]), { shade: 6 });
        if (i % 5 === 4) yield;
      }
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#4a3a4e');
      // The rail where the lines are made fast, and their coils.
      s.rect('#8a5b3c', -W / 2 - 10, floor - 118, W + 20, 30, { shade: 6 });
      yield* spread(s, 9, (x, i) => {
        s.b.limb(s.mat('#d9a86a'), [x - 7, floor - 146, 8, x + 3, floor - 76, 6], { shade: 2 });
        if (i % 3 !== 1) coil(s, x + 4, floor - 52, 34 + (i % 2) * 7, i % 2 ? '#d8b980' : '#c49a62');
      }, 0.2);
      for (const [u, v, k, t] of [[-0.37, 0.52, 1.3, 'LUNE'], [-0.2, 0.36, 1.05, 'PLUIE'], [0.09, 0.44, 1.2, 'FORÊT'], [0.36, 0.33, 1.1, 'PALAIS']] as const) {
        sack(s, u * W, top + (floor - top) * v, k, t);
        yield;
      }
      // The winch: two men, or one who is late.
      const x = -0.06 * W;
      const y = floor - 238;
      for (const q of [-104, 104]) s.board('#9a6c46', [x + q - 13, y, x + q + 13, y, x + q * 1.36 + 15, floor + 20, x + q * 1.36 - 15, floor + 20], { shade: 5 });
      s.b.limb(s.mat('#c99a62'), [x - 112, y + 10, 44, x + 112, y + 10, 44], { shade: 12 });
      for (let i = -8; i <= 8; i++) s.pen([x + i * 11 - 3, y - 32, x + i * 11 + 4, y + 10, x + i * 11 - 2, y + 53], 7, 0.75, i % 2 ? '#e6cb94' : '#c8a468');
      s.cog(x - 122, y + 10, 76, 16, '#b98a43', 0.1);
      yield;
      pendant(s, 0.24 * W, top + 120, '#5f7f78', 280);
    },
  },

  /* 2. The roofs: a town that only exists above the third floor. */
  pw_c12_cheminee: {
    gel: G('#2a1838', '#ffae74', '#180d24', '#e6cdb8', '#96708a', '#ccb0b4'),
    finish: 'tiles',
    floor: 20,
    top: 2,
    *back(s) {
      s.cloth('#43285e', '#d9745e', 60, -60, 800, 0.85);
      yield;
      s.moon(0.27 * s.W, s.top + 210, 84);
      yield;
      s.roofs(s.floor - 330, '#6a4a78', 240, 230, { lit: 0.3 });
      yield;
      s.roofs(s.floor - 90, '#7a4a62', 280, 240, { lit: 0.6 });
    },
    *near(s) {
      const { W, floor } = s;
      s.roofs(floor + 60, '#a85a4e', 330, 230, { lit: 0.7 });
      yield;
      for (const [u, h, w] of [[-0.3, 540, 92], [0.02, 400, 74], [0.31, 620, 98]] as const) {
        s.chimney(u * W, floor + 20, w, h);
        yield;
      }
      // A weather fish: it has always shown the way to the harbour.
      const x = 0.02 * W;
      const y = floor - 480;
      s.b.limb(s.mat('#4c4650'), [x, y + 60, 5, x, y - 36, 4], { shade: 1 });
      s.shape('#d9a441', at(x, y - 52, 1, [-62, -26, -38, -4, 0, -26, 42, -20, 66, 2, 42, 20, 0, 24, -38, 4, -62, 28, -52, 0]), { shade: 6 });
      s.b.dot(s.ink(0.95), x + 44, y - 55, 4.5);
      yield;
      // Two cats, who think it is a real roof.
      for (const [u, v, c] of [[-0.3, -590, '#241a2c'], [0.31, -668, '#3a2838']] as const) s.shape(c, at(u * W + 6, floor + v, 1, [-30, 26, -26, -12, -8, -30, 4, -46, 4, -66, 14, -54, 26, -54, 36, -66, 37, -42, 26, -28, 28, 26]), { shade: 4 });
      line(s, -0.3 * W + 50, floor - 420, 0.02 * W - 40, floor - 340, [['shirt', '#e8dcc4'], ['sock', '#c4574a'], ['long', '#8fa8b8']]);
    },
    live({ g, t, floor, W }) {
      // Smoke, in puffs of cotton pulled along a thread; and eyes that open now and then.
      for (const [u, h, n] of [[-0.3, 640, 0], [0.31, 720, 0.5]] as const) for (let i = 0; i < 5; i++) {
        const v = (t * 0.09 + i / 5 + n) % 1;
        g.globalAlpha = Math.sin(v * Math.PI) * 0.5;
        g.fillStyle = '#e8cfc8';
        g.beginPath();
        g.arc(u * W + 22 + Math.sin(v * 7 + i) * 14 + v * 60, floor - h + 60 - v * 230, 13 + v * 30, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
      for (const [u, v, p] of [[-0.3, -590, 0], [0.31, -668, 2.4]] as const) if ((t + p) % 5 > 0.22) {
        g.fillStyle = '#f4d060';
        for (const q of [12, 24]) {
          g.beginPath();
          g.ellipse(u * W + 6 + q, floor + v - 42, 2.6, 3.4, 0, 0, 7);
          g.fill();
        }
      }
    },
  },

  /* 3. A drawing room, put away as it was: nobody turned it over. Whoever falls up is at home in it. */
  pw_e51_plafond: {
    gel: G('#17302e', '#ffd9a0', '#0d1c1c', '#ecd2b8', '#9a7a72', '#cdb4a8'),
    finish: 'paper',
    floor: 12,
    top: 2,
    *back(s) {
      const { W, H, g } = s;
      s.cloth('#2f5e5a', '#4f7f74', 0, 0, 760, 0.5);
      for (let x = -W / 2; x < W / 2; x += 74) {
        g.fillStyle = rgba(s.col('#9ac0a4'), 0.22);
        g.fillRect(x, -H / 2, 37, H);
      }
      yield;
      // The skirting is up there, the moulding down here.
      s.rect('#e6d8b8', -W / 2 - 10, s.top - 30, W + 20, 84, { shade: 6, flat: true });
      s.rect('#c9b78e', -W / 2 - 10, s.floor - 78, W + 20, 18, { shade: 4, flat: true });
      yield;
      g.save();
      g.scale(1, -1);
      yield* spread(s, 6, (x, i) => {
        const y = -(s.top + 300 + (i % 2) * 50);
        s.rect('#d9a441', x - 70, y - 50, 140, 100, { shade: 6 });
        const p = s.rect(['#7a94a4', '#a87a5a', '#6a8a6a'][i % 3], x - 58, y - 38, 116, 76, { flat: true, shade: 8, rim: 0 });
        s.b.inside(p, () => {
          s.b.blob(s.mat('#3a2c3a'), [x - 24, y + 40, x - 20, y + 12, x - 9, y + 4, x - 13, y - 14, x, y - 24, x + 13, y - 14, x + 9, y + 4, x + 20, y + 12, x + 24, y + 40], { shade: 3 });
        });
      }, 0.2);
      g.restore();
    },
    *near(s) {
      const { W, floor, top, g } = s;
      // The ceiling of that room is our floor, rosettes and all, and its chandelier stands up.
      ground(s, '#d8cbb0');
      s.rect('#efe4ca', -W / 2 - 10, floor - 14, W + 20, 26, { shade: 4, flat: true });
      for (const u of [-0.28, 0.24]) {
        const x = u * W;
        s.b.egg(s.mat('#efe4ca'), x, floor - 12, 92, 17, 0, { shade: 4 });
        // A bowl of frosted glass with a fringe of beads, that has never held so much dust.
        s.b.limb(s.mat('#d9a441'), [x, floor - 14, 9, x, floor - 74, 6], { shade: 2 });
        s.glow(x, floor - 150, 240, '255,222,150', 0.6);
        s.shape('#f6d9a4', [x - 104, floor - 164, x - 104, floor - 164, x - 90, floor - 112, x - 46, floor - 78, x, floor - 70, x + 46, floor - 78, x + 90, floor - 112, x + 104, floor - 164, x + 104, floor - 164], { shade: 14 });
        for (const q of [-0.6, -0.2, 0.2, 0.6]) s.pen([x + q * 60, floor - 82, x + q * 92, floor - 116, x + q * 110, floor - 156], 5, 0.7, '#d98a5a');
        s.b.limb(s.mat('#d9a441'), [x - 108, floor - 166, 8, x + 108, floor - 166, 8], { shade: 2 });
        yield;
      }
      g.save();
      g.scale(1, -1);
      const y = -(top - 4);
      // A carpet, an armchair, a lamp with a fringe, tea for two: all of it nailed down.
      s.rect('#a8483e', -0.3 * W, y - 8, 0.5 * W, 16, { shade: 3, far: 0.4 });
      s.armchair(-0.22 * W, y, 1.1, '#b8604e');
      yield;
      s.clock(-0.36 * W, y, 300);
      yield;
      const x = -0.08 * W;
      s.b.egg(s.mat('#8a5b3c'), x, y - 96, 92, 15, 0, { shade: 4 });
      s.b.limb(s.mat('#8a5b3c'), [x, y - 90, 11, x, y - 10, 9], { shade: 3 });
      for (const q of [-1, 1]) s.b.limb(s.mat('#8a5b3c'), [x, y - 20, 9, x + q * 44, y, 7], { shade: 2 });
      s.shape('#f4ead6', at(x, y - 104, 1, [-34, 0, -44, -24, -30, -50, 0, -58, 30, -50, 40, -26, 64, -44, 52, -12, 30, 0]), { shade: 6, far: 0.4 });
      for (const q of [-66, 66]) s.shape('#f4ead6', at(x + q, y - 104, 1, [-14, 0, -20, -24, 20, -24, 14, 0]), { shade: 3, far: 0.3 });
      yield;
      s.armchair(0.06 * W, y, 1.1, '#b8604e');
      const l = 0.17 * W;
      s.b.limb(s.mat('#d9a441'), [l, y, 7, l, y - 250, 5], { shade: 2 });
      s.b.egg(s.mat('#d9a441'), l, y - 4, 44, 10, 0, { shade: 3 });
      s.glow(l, y - 262, 260, '255,214,140', 0.6);
      s.shape('#e8a45a', [l - 84, y - 236, l - 84, y - 236, l - 44, y - 330, l + 44, y - 330, l + 84, y - 236, l + 84, y - 236], { shade: 10 });
      for (let i = 0; i < 12; i++) s.pen([l - 78 + i * 14, y - 234, l - 78 + i * 14, y - 214], 4, 0.9, '#f4dca0');
      yield;
      s.rect('#7a4c34', 0.27 * W, y - 260, 250, 262, { shade: 9 });
      for (let r = 0; r < 3; r++) {
        s.rect('#2f2028', 0.27 * W + 14, y - 246 + r * 80, 222, 66, { flat: true, shade: 5, rim: 0 });
        let q = 0.27 * W + 20;
        for (let i = 0; i < 9; i++) {
          const w = 15 + s.rnd() * 9;
          const h = 42 + s.rnd() * 20;
          s.rect(['#c4574a', '#d9a441', '#5f8a8a', '#8a6aa6', '#e8dcc0'][i % 5], q, y - 181 + r * 80 - h, w, h, { flat: true, shade: 2, rim: 1 });
          q += w + 1;
        }
      }
      g.restore();
    },
  },

  /* 4. The service stairs: a yard with neighbours at every window. They never miss a rehearsal. */
  pw_c14_escalier: {
    gel: G('#122632', '#ffd08a', '#0a161e', '#e2c4a4', '#8c6e68', '#c0a89c'),
    finish: 'brick',
    floor: 17,
    top: 1,
    *back(s) {
      s.cloth('#1e4256', '#3c6470', -40, -120, 720, 0.45);
      yield;
      s.rect('#8a5a52', -s.W / 2 - 10, s.top - 60, s.W + 20, s.H + 200, { shade: 0, flat: true });
      for (let y = s.top - 40; y < s.floor + 80; y += 22) for (let x = -s.W / 2 + ((y / 22) % 2) * 20; x < s.W / 2; x += 46) if (s.rnd() < 0.3) s.rect(s.rnd() < 0.5 ? '#9c6a5c' : '#7a4c48', x, y, 38, 15, { flat: true, shade: 1, rim: 0, line: 0.4 });
      yield;
      for (let r = 0; r < 4; r++) {
        for (let i = 0; i < 6; i++) flatWindow(s, -s.W / 2 + 110 + i * 300, s.top + 190 + r * 270, 104, 150, (i * 3 + r * 5) % 4 !== 1, (i * 2 + r) % 3);
        yield;
      }
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#3a3440');
      // The stairs themselves, flight after flight.
      const l = 0.04 * W;
      const r = 0.4 * W;
      for (let i = 0; i < 4; i++) {
        const y = floor - i * 236;
        const [a, b] = i % 2 ? [r, l] : [l, r];
        s.board('#4c5660', [a, y + 14, b, y - 222, b, y - 198, a, y + 38], { shade: 5 });
        for (let k = 1; k < 9; k++) s.rect('#7c8690', a + ((b - a) * k) / 9 - 24, y - (236 * k) / 9 + 4, 48, 10, { shade: 2, far: 0.3 });
        s.b.limb(s.mat('#5f6a74'), [a, y - 82, 5, b, y - 318, 5], { shade: 1 });
        s.rect('#66707a', b - 64, y - 226, 128, 15, { shade: 4 });
        yield;
      }
      line(s, -0.44 * W, top + 180, 0.02 * W, top + 250, [['long', '#e8dcc4'], ['shirt', '#c4574a'], ['sock', '#d9a441'], ['sheet', '#dfe6e4']]);
      yield;
      line(s, -0.42 * W, top + 520, 0.03 * W, top + 460, [['sheet', '#e8d4c4'], ['sock', '#6a9a92'], ['shirt', '#8a6aa6'], ['long', '#d98a5a']]);
      yield;
      for (const [u, v, c] of [[-0.36, 0, '#c96f4a'], [-0.26, 0, '#b8604e']] as const) {
        s.shape('#5f8a5a', at(u * W, floor + v - 44, 1, [-46, 4, -58, -34, -30, -30, -24, -70, 0, -44, 20, -78, 28, -36, 58, -38, 46, 4]), { shade: 8 });
        s.board(c, at(u * W, floor + v + 14, 1, [-34, -60, 34, -60, 25, 0, -25, 0]), { shade: 6 });
      }
      s.streetLamp(-0.12 * W, floor + 14, 330);
    },
  },

  /* 5. The cloud store. Clean, dry, by order of temper. */
  pw_e52_passerelles: {
    gel: G('#1e3358', '#fff0c8', '#101d36', '#e8dcc8', '#8a8ea6', '#c4c6d0'),
    finish: 'boards',
    floor: 25,
    top: 2,
    *back(s) {
      s.cloth('#3a6296', '#c8d2cc', -80, -160, 940, 0.8);
      yield;
      for (let r = 0; r < 7; r++) {
        const y = s.top + 150 + r * 215;
        s.rect('#8a7a7c', -s.W / 2 - 10, y, s.W + 20, 15, { shade: 4, far: 0.6 });
        yield* spread(s, 6, (x, i) => shelved(s, x, y, 0.72 + ((i * 7 + r) % 4) * 0.07, ['#e8e8e0', '#c4d0d8', '#f0d8c4', '#a8b8c8'][(i + r) % 4]));
      }
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#4a5470');
      const shelves: readonly (readonly [number, readonly (readonly [string, string])[]])[] = [
        [-40, [['ORAGE', '#66708a'], ['GROS GRAIN', '#7c8698']]],
        [330, [['BRUME', '#d4dadc'], ['CRACHIN', '#a4b4c0']]],
        [690, [['BEAU TEMPS', '#fbf6e8'], ['MOUTONS', '#f0ead8']]],
        [1050, [['AURORE', '#f4c0a4'], ['CRÉPUSCULE', '#c88a9c']]],
      ];
      for (const [h, two] of shelves) {
        const y = floor - h - 60;
        if (h > 0) {
          for (const u of [-0.4, -0.05, 0.08, 0.42]) s.board('#a5784e', [u * W - 26, y + 14, u * W + 26, y + 14, u * W + 20, y + 34, u * W - 16, y + 78, u * W - 26, y + 78], { shade: 4 });
          s.rect('#c99c6c', -0.46 * W, y, 0.94 * W, 22, { shade: 5 });
        }
        for (const [i, [t, c]] of two.entries()) {
          const x = (i ? 0.25 : -0.22) * W;
          shelved(s, x, y, 1.7, c);
          ticket(s, x + 20, y + (h > 0 ? 58 : -36), t, i ? -0.05 : 0.05, 30);
          yield;
        }
      }
      s.ladder(0.3 * W, floor + 20, 640, -70);
    },
    live({ g, t, floor, W }) {
      // It rains a little out of the drizzle: somebody forgot to wring it.
      g.strokeStyle = 'rgba(214,232,244,0.6)';
      g.lineWidth = 2.6;
      g.beginPath();
      for (let i = 0; i < 9; i++) {
        const u = (t * 1.1 + i * 0.37) % 1;
        const x = 0.25 * W - 120 + i * 32;
        g.moveTo(x, floor - 384 + u * 260);
        g.lineTo(x - 2, floor - 370 + u * 260);
      }
      g.stroke();
    },
  },

  /* 6. The aviary: one great cage, and birds that go round in it on threads. */
  pw_d21_spirale: {
    gel: G('#12302a', '#ffe09a', '#0a1c18', '#e4d8b2', '#80926e', '#bcc4a0'),
    finish: 'bark',
    floor: 22,
    top: 1,
    *back(s) {
      s.cloth('#1c5046', '#9ab07a', 0, -100, 760, 0.8);
      yield;
      yield* spread(s, 9, (x, i) => {
        const y = s.floor + 60 - ((i * 211) % 900);
        s.shape(i % 2 ? '#3f7a5c' : '#5a9068', at(x, y, 1.5, [-70, 60, -86, 0, -50, -50, 0, -74, 54, -48, 84, 4, 66, 62]), { shade: 12 });
      });
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#3a4a34');
      const R = W * 0.4;
      const crown = top + 260;
      // Bars that meet in a dome.
      for (const u of [-1, -0.9, -0.76, -0.59, -0.4, -0.2, 0, 0.2, 0.4, 0.59, 0.76, 0.9, 1]) {
        s.b.stroke([u * R, floor + 20, u * R, crown + 120, u * R * 0.82, crown - 60, u * R * 0.4, crown - 160, 0, crown - 196], 7, s.col('#d9a441'), 0.95);
        if (u > -1 && u < 1) continue;
        yield;
      }
      s.rect('#c08a34', -R - 14, floor - 26, R * 2 + 28, 44, { shade: 8 });
      s.b.egg(s.mat('#f0c56a'), 0, crown - 206, 18, 22, 0, { shade: 4 });
      rope(s, 0, -s.H / 2, crown - 224, 7);
      yield;
      // A perch, two who will not fly, and their newspaper.
      for (const q of [-0.5, 0.24]) s.pen([q * R, crown + 330, q * R, crown + 40], 3, 0.8, '#e8d8a8');
      s.b.limb(s.mat('#a5744a'), [-0.56 * R, crown + 336, 9, 0.3 * R, crown + 334, 9], { shade: 3 });
      bird(s, -0.3 * R, crown + 312, 0.95, '#d9745a', -0.3);
      bird(s, 0.06 * R, crown + 312, 0.95, '#6a9ab0', -0.3, true);
      ticket(s, 0.62 * R, floor - 200, 'NE PAS NOURRIR', -0.08, 26);
    },
    live({ g, t, top, W, H }) {
      // They turn, one above the other, all the way up.
      for (let i = 0; i < 7; i++) {
        const a = t * 0.5 + i * 0.9;
        const x = Math.cos(a) * W * 0.29;
        const y = top + 520 + i * 118 + Math.sin(a * 2) * 12;
        const near = Math.sin(a);
        const k = 0.72 + near * 0.18;
        g.strokeStyle = 'rgba(240,226,180,0.4)';
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(x, -H / 2);
        g.lineTo(x, y - 14);
        g.stroke();
        const flap = Math.floor((t * 5 + i * 1.7) % 4);
        placed(g, x, y, 0, () => {
          g.scale((near > 0 ? -k : k) * (0.35 + Math.abs(near) * 0.65), k);
          painted(g, `bird|${i % 3}|${flap === 3 ? 1 : flap}`, 190, 170, SCENES_3.pw_d21_spirale.gel, (s) => bird(s, 0, 10, 0.95, ['#e8b84e', '#d9745a', '#f0e6d0'][i % 3], [-0.7, 0.1, 0.9][flap === 3 ? 1 : flap]));
        });
      }
    },
  },

  /* 7. Bad weather, by hand. */
  pw_e53_deux_sacs: {
    gel: G('#1a1c34', '#d8d2f0', '#0e0f1e', '#dcd4cc', '#7c7a94', '#b8b4c4'),
    finish: 'iron',
    floor: 14,
    top: 3,
    *back(s) {
      s.cloth('#2c3058', '#6a6a94', 60, -40, 800, 0.55);
      yield;
      yield* spread(s, 7, (x, i) => s.cloud(x, s.top + 90 + ((i * 97) % 170), 1.1 + (i % 3) * 0.2, ['#5a6284', '#6c7496', '#4c5474'][i % 3]));
      yield* spread(s, 4, (x, i) => {
        const y = s.top + 210 + (i % 2) * 60;
        s.wire(x, y);
        s.board('#f4d060', at(x, y, 1.2, [-16, 0, 26, 0, 6, 56, 34, 56, -22, 160, -4, 82, -34, 82]), { shade: 4 });
      }, 0.7);
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#3a3c50');
      // The wind: a drum of slats turned against a sheet. The drum is drawn live.
      const w = -0.3 * W;
      for (const q of [-120, 120]) s.board('#8a5b3c', [w + q * 0.4 - 11, floor - 170, w + q * 0.4 + 11, floor - 170, w + q + 14, floor + 20, w + q - 14, floor + 20], { shade: 5 });
      ticket(s, w, floor - 340, 'VENT', 0.04, 34);
      yield;
      // The rain: dried peas in a long box that tips.
      const r = 0.02 * W;
      s.board('#7a5236', [r - 12, floor - 150, r + 12, floor - 150, r + 40, floor + 20, r - 40, floor + 20], { shade: 5 });
      ticket(s, r, floor - 300, 'PLUIE', -0.05, 34);
      yield;
      // The cannon balls that roll down a gutter: thunder that comes nearer.
      const b = 0.34 * W;
      for (const [q, h] of [[-190, 330], [0, 240], [180, 150]] as const) s.rect('#7a5236', b + q - 10, floor - h, 20, h + 20, { shade: 4 });
      s.board('#a5744a', [b - 230, floor - 366, b + 220, floor - 150, b + 220, floor - 122, b - 230, floor - 338], { shade: 6 });
      s.bucket(b + 250, floor + 20, 1.1, '#6a7484');
      yield;
      s.rect('#6a5a4a', 0.12 * W, top + 60, 190, 20, { shade: 4 });
      for (const q of [20, 170]) s.wire(0.12 * W + q, top + 60, 3);
      pendant(s, -0.13 * W, top + 90, '#8a7a5a', 260);
    },
    live({ g, t, floor, top, W, gel }) {
      const w = -0.3 * W;
      placed(g, w, floor - 172, t * 1.1, () => painted(g, 'wind', 250, 250, gel, (s) => {
        s.b.egg(s.mat('#c9a472'), 0, 0, 108, 108, 0, { shade: 12 });
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          s.b.limb(s.mat(i % 2 ? '#8a5b3c' : '#a06c48'), [Math.cos(a) * 44, Math.sin(a) * 44, 6, Math.cos(a) * 112, Math.sin(a) * 112, 9], { shade: 2 });
        }
        s.b.egg(s.mat('#d9a441'), 0, 0, 22, 22, 0, { shade: 4 });
      }));
      const tip = Math.sin(t * 0.7) * 0.3;
      placed(g, 0.02 * W, floor - 162, tip, () => painted(g, 'rain', 400, 110, gel, (s) => {
        s.rect('#b98a58', -180, -30, 360, 60, { shade: 8, far: 0.3 });
        for (let i = 0; i < 9; i++) s.pen([-150 + i * 38, -26, -146 + i * 38, 26], 4, 0.45);
      }));
      // A ball, on its way down; then a flash behind, as is only right.
      const u = (t * 0.24) % 1;
      const b = 0.34 * W;
      if (u < 0.6) {
        const v = (u / 0.6) ** 1.6;
        g.fillStyle = '#1b1a26';
        g.beginPath();
        g.arc(b - 220 + v * 440, floor - 384 + v * 211, 20, 0, 7);
        g.fill();
        g.fillStyle = 'rgba(230,226,250,0.35)';
        g.beginPath();
        g.arc(b - 226 + v * 440, floor - 391 + v * 211, 6, 0, 7);
        g.fill();
      }
      // The thunder sheet shakes when the ball lands.
      const s0 = u > 0.6 && u < 0.86 ? Math.sin(t * 46) * 5 * (0.86 - u) * 4 : Math.sin(t * 0.8) * 0.8;
      placed(g, 0.12 * W + 95, top + 78, s0 * 0.008, () => {
        g.transform(1, 0, s0 * 0.02, 1, 0, 0);
        painted(g, 'sheet', 220, 660, gel, (s) => {
          s.rect('#aeb4c6', -78, 6, 156, 300, { shade: 14, far: 0.4 });
          for (let i = 0; i < 5; i++) s.pen([-60 + i * 30, 20, -52 + i * 28, 150, -62 + i * 31, 292], 6, 0.35, i % 2 ? '#ffffff' : '#5a607a');
          word(s, 'TONNERRE', 0, 262, 34, 0.7);
        });
      });
    },
  },

  /* 8. Behind the clock of the lobby, seen from inside. It stopped at ten past eleven. */
  pw_d5_horloge: {
    gel: G('#1c2430', '#ffd694', '#10151e', '#e2c8a0', '#94785c', '#c4ae92'),
    finish: 'panel',
    floor: 22,
    top: 3,
    *back(s) {
      s.cloth('#2c3c50', '#8a6a4e', -80, 60, 720, 0.7);
      yield;
      for (const [x, y, r, n, c] of [[-0.34, 0.3, 190, 26, '#7a6450'], [0.36, 0.12, 150, 20, '#6a6a70'], [0.2, 0.86, 220, 28, '#7a6450'], [-0.36, 0.86, 130, 18, '#6a6a70']] as const) {
        s.cog(x * s.W, s.top + (s.floor - s.top) * y, r, n, c, r);
        yield;
      }
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#443840');
      const y = floor - 620;
      const x = -0.03 * W;
      s.glow(x, y, 520, '255,224,160', 0.7);
      s.b.egg(s.mat('#c08a3c'), x, y, 262, 262, 0, { shade: 16 });
      s.b.egg(s.mat('#f8ecd0'), x, y, 232, 232, 0, { shade: 9 });
      yield;
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * TAU;
        const big = i % 5 === 0;
        s.b.limb(s.mat('#2a2028'), [x + Math.cos(a) * (big ? 186 : 206), y + Math.sin(a) * (big ? 186 : 206), big ? 7 : 2.6, x + Math.cos(a) * 218, y + Math.sin(a) * 218, big ? 7 : 2.6], { shade: 0 });
      }
      yield;
      // Eleven, and ten minutes.
      const h = ((11 + 10 / 60) / 12) * TAU - Math.PI / 2;
      const m = (10 / 60) * TAU - Math.PI / 2;
      s.b.limb(s.mat('#2a2028'), [x - Math.cos(h) * 34, y - Math.sin(h) * 34, 13, x + Math.cos(h) * 118, y + Math.sin(h) * 118, 6], { shade: 2 });
      s.b.limb(s.mat('#2a2028'), [x - Math.cos(m) * 40, y - Math.sin(m) * 40, 10, x + Math.cos(m) * 184, y + Math.sin(m) * 184, 4], { shade: 2 });
      s.b.egg(s.mat('#d9a441'), x, y, 21, 21, 0, { shade: 4 });
      // Dust, and somebody's web, between the hands.
      s.pen([x - 44, y - 104, x - 6, y - 92, x + 96, y - 52], 2, 0.4);
      s.pen([x - 26, y - 62, x + 4, y - 54, x + 58, y - 32], 2, 0.4);
      yield;
      for (const [u, v, r, n, c, a] of [[-0.3, -210, 92, 16, '#b98a43', 0.1], [-0.12, -120, 66, 12, '#8f8a84', 0.3], [0.13, -190, 104, 18, '#c99a4a', 0], [0.33, -110, 70, 13, '#9a7a5a', 0.2]] as const) {
        s.cog(u * W, floor + v, r, n, c, a);
        yield;
      }
      // Its pendulum does not move at all.
      s.b.limb(s.mat('#a5744a'), [x, y + 250, 8, x, floor - 130, 8], { shade: 2 });
      s.b.egg(s.mat('#e0ac4a'), x, floor - 104, 56, 56, 0, { shade: 12 });
      ticket(s, x + 4, floor - 104, 'EN PANNE', -0.06, 28);
      pipe(s, [-W / 2 - 20, top + 60, W / 2 + 20, top + 60], 16, '#9a7a5a');
    },
  },

  /* 9. The balloon of the second act: a whole day, painted from left to right. */
  pw_e57_ballon: {
    gel: G('#1c3a5c', '#ffeec0', '#12243e', '#e8d8c0', '#8a90a4', '#c4c4c8'),
    finish: 'hull',
    floor: 17,
    top: 2,
    *back(s) {
      const { g, W, H } = s;
      const f = g.createLinearGradient(-W / 2, 0, W / 2, 0);
      for (const [q, c] of [[0, '#f0a68c'], [0.16, '#f4d0a0'], [0.32, '#8cc4d0'], [0.52, '#6aaccc'], [0.68, '#e89a6c'], [0.8, '#8a4f7c'], [0.92, '#2a2a5a'], [1, '#1c1f48']] as const) f.addColorStop(q, c);
      g.fillStyle = f;
      g.fillRect(-W / 2, -H / 2, W, H);
      yield;
      for (let i = 0; i < 90; i++) {
        const x = -W / 2 + s.rnd() * W;
        const y = -H / 2 + s.rnd() * H;
        g.fillStyle = s.rnd() < 0.5 ? 'rgba(255,250,232,0.07)' : 'rgba(20,30,70,0.05)';
        g.beginPath();
        g.ellipse(x, y, 120 + s.rnd() * 260, 8 + s.rnd() * 20, (s.rnd() - 0.5) * 0.1, 0, 7);
        g.fill();
      }
      yield;
      // The hills, down there.
      for (const [y, c, h] of [[s.floor - 130, '#7c9ab0', 90], [s.floor - 40, '#5a8094', 80]] as const) {
        const p: number[] = [-W / 2 - 60, s.floor + 300];
        for (let i = 0; i <= 14; i++) p.push(-W / 2 - 40 + (i / 14) * (W + 80), y - Math.abs(Math.sin(i * 1.9)) * h);
        p.push(W / 2 + 60, s.floor + 300);
        s.shape(c, p, { shade: 14, more: 0.04 });
        yield;
      }
    },
    *near(s) {
      const { W, floor, top } = s;
      // Morning, noon, evening, night.
      const sun = (x: number, y: number, r: number, c: string, awake: boolean): void => {
        s.glow(x, y, r * 3.4, '255,222,140', 0.6);
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU;
          s.board(i % 2 ? c : mix(c, '#ffffff', 0.3), [x + Math.cos(a - 0.13) * r * 1.08, y + Math.sin(a - 0.13) * r * 1.08, x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.5, x + Math.cos(a + 0.13) * r * 1.08, y + Math.sin(a + 0.13) * r * 1.08], { shade: 2, far: 0.4 });
        }
        s.b.egg(s.mat(c), x, y, r, r, 0, { shade: r * 0.16 });
        for (const q of [-1, 1]) {
          if (awake) s.b.dot(s.ink(0.9), x + q * r * 0.34, y - r * 0.1, r * 0.075, r * 0.1);
          else s.pen([x + q * r * 0.34 - r * 0.14, y - r * 0.1, x + q * r * 0.34, y - r * 0.03, x + q * r * 0.34 + r * 0.14, y - r * 0.1], 5, 0.8);
          s.b.dot('rgba(224,104,60,0.35)', x + q * r * 0.52, y + r * 0.2, r * 0.15);
        }
        s.pen([x - r * 0.26, y + r * 0.3, x, y + r * (awake ? 0.46 : 0.36), x + r * 0.26, y + r * 0.3], 6, 0.8);
      };
      sun(-0.4 * W, floor - 250, 78, '#f4a05a', false);
      yield;
      sun(-0.05 * W, top + 330, 92, '#f8d05a', true);
      yield;
      s.moon(0.4 * W, top + 330, 92);
      yield;
      for (const [u, v, k, c] of [[-0.27, 0.42, 1.5, '#fbeee0'], [-0.16, 0.7, 1.2, '#ffffff'], [0.07, 0.62, 1.7, '#fffaf0'], [0.2, 0.42, 1.3, '#f4c4a8'], [0.3, 0.76, 1.5, '#b88aa8']] as const) {
        s.cloud(u * W, top + (floor - top) * v, k, c);
        yield;
      }
      for (let i = 0; i < 9; i++) s.star((0.27 + ((i * 0.37) % 0.21)) * W, top + 90 + ((i * 173) % 620), 11 + (i % 3) * 6);
      yield;
      // Rooftops, very small: it is a long way down.
      for (let i = 0; i < 20; i++) {
        const x = -W / 2 + ((i + 0.1 + s.rnd() * 0.3) / 20) * W;
        const h = 6 + s.rnd() * 26;
        const w = 92 + s.rnd() * 46;
        const y = floor + 20 - h;
        s.rect(['#e0c49a', '#d8a888', '#c8c0b4', '#e6d2b0'][i % 4], x, y, w, h + 90, { shade: 5, far: 0.3 });
        s.board(['#b8503e', '#7a5a86', '#c4703e'][i % 3], [x - 12, y + 3, x + 16, y - 40, x + w - 16, y - 40, x + w + 12, y + 3], { shade: 5, far: 0.3 });
        s.rect('#8a4c3c', x + w * 0.62, y - 66, 16, 30, { shade: 2, far: 0.2 });
        for (const q of [0.16, 0.6]) s.rect((i + (q > 0.5 ? 1 : 0)) % 3 ? '#ffdc90' : '#4a4a66', x + w * q, y + 14, w * 0.2, 18, { flat: true, shade: 0, rim: 0, line: 0.5 });
        if (i % 7 === 6) yield;
      }
    },
    live({ g, t, top, W, gel }) {
      // The other passengers of the sky, on their way elsewhere.
      for (const [u, v, k, n] of [[-0.3, 250, 0.62, 0], [0.13, 210, 0.5, 1], [0.31, 520, 0.46, 2]] as const) {
        placed(g, u * W + Math.sin(t * 0.16 + n * 2) * 70, top + v + Math.sin(t * 0.9 + n) * 9, Math.sin(t * 0.7 + n) * 0.03, () => {
          g.scale(k, k);
          painted(g, `aero|${n}`, 260, 340, gel, (s) => aerostat(s, 0, -30, 1, ['#e0b24a', '#6a9a92', '#d9745a'][n], ['#c4483a', '#f0dcae', '#4f6a90'][n]));
        });
      }
      for (let i = 0; i < 5; i++) {
        const x = -0.2 * W + ((t * 34 + i * 74) % (0.5 * W));
        placed(g, x, top + 470 + Math.abs(i - 2) * 26 + Math.sin(t * 1.4 + i) * 6, 0, () => {
          g.scale(0.42, 0.42);
          const flap = Math.floor((t * 5 + i) % 3);
          painted(g, `gull|${flap}`, 190, 170, gel, (s) => bird(s, 0, 10, 0.95, '#f8f4ea', [-0.7, 0.1, 0.9][flap]));
        });
      }
    },
  },

  /* 10. Countries, rolled up. One lets down the one that is wanted. */
  pw_e54_perches: {
    gel: G('#2c1c20', '#ffc88a', '#1a1014', '#ead0ae', '#9c7860', '#ceb49c'),
    finish: 'boards',
    floor: 13,
    top: 2,
    *back(s) {
      s.cloth('#4a2c34', '#94604c', 0, 40, 760, 0.65);
      yield;
      const { W } = s;
      for (let i = 0; i < 9; i++) {
        const y = s.top + 30 + ((i * 131) % 260);
        const x = -W / 2 + ((i + 0.5) / 9) * W;
        for (const q of [-110, 110]) rope(s, x + q, -s.H / 2, y, 3.4, '#a88a66');
        s.b.limb(s.mat(['#b8604e', '#5f8a8a', '#c99a4a', '#7a6a94'][i % 4]), [x - 150, y, 25, x + 150, y + 4, 25], { shade: 8 });
        for (const q of [-120, 0, 120]) s.pen([x + q, y - 26, x + q + 6, y, x + q, y + 27], 5, 0.8, '#f0dcae');
        if (i % 3 === 2) yield;
      }
    },
    *near(s) {
      const { W, top, floor } = s;
      ground(s, '#4a3430');
      const w = 0.2 * W;
      const h = (floor - top) * 0.62;
      backdrop(s, -0.37 * W, top + 60, w, h, '#8cc0cc', (x, y) => {
        s.b.egg(s.mat('#f8d05a'), x + w * 0.74, y + h * 0.24, 38, 38, 0, { shade: 5 });
        for (const [i, c] of ['#4f8aa0', '#3f7490', '#2f5e7c'].entries()) s.b.blob(s.mat(c), [x - 20, y + h + 20, x - 20, y + h * (0.56 + i * 0.14), x + w * 0.2, y + h * (0.52 + i * 0.14), x + w * 0.42, y + h * (0.6 + i * 0.13), x + w * 0.66, y + h * (0.52 + i * 0.14), x + w * 0.86, y + h * (0.59 + i * 0.13), x + w + 20, y + h * (0.54 + i * 0.14), x + w + 20, y + h + 20], { shade: 6 });
        s.b.solid(s.mat('#fbf4e2'), [x + w * 0.3, y + h * 0.52, x + w * 0.36, y + h * 0.24, x + w * 0.5, y + h * 0.5], { shade: 3 });
        s.b.blob(s.mat('#a8583e'), [x + w * 0.26, y + h * 0.54, x + w * 0.54, y + h * 0.53, x + w * 0.48, y + h * 0.62, x + w * 0.31, y + h * 0.62], { shade: 4 });
      });
      yield;
      backdrop(s, -0.12 * W, top + 130, w, h, '#e8b478', (x, y) => {
        // The desert, and the only camel the painter had seen.
        for (const [i, c] of ['#d98a54', '#c4703e'].entries()) s.b.blob(s.mat(c), [x - 20, y + h + 20, x - 20, y + h * (0.6 + i * 0.16), x + w * 0.3, y + h * (0.5 + i * 0.18), x + w * 0.6, y + h * (0.62 + i * 0.14), x + w + 20, y + h * (0.5 + i * 0.16), x + w + 20, y + h + 20], { shade: 8 });
        for (const [q, k] of [[0.22, 1], [0.44, 0.7]] as const) s.b.solid(s.mat('#e8c48a'), [x + w * q - 70 * k, y + h * 0.6, x + w * q, y + h * 0.6 - 104 * k, x + w * q + 70 * k, y + h * 0.6], { shade: 12 * k });
        s.b.blob(s.mat('#8a5236'), at(x + w * 0.72, y + h * 0.8, 0.9, [-50, 0, -46, -34, -58, -46, -36, -50, -22, -78, -6, -50, 8, -78, 24, -48, 40, -58, 44, -92, 68, -94, 66, -80, 54, -74, 50, -40, 36, -28, 40, 0, 28, 0, 22, -22, -28, -22, -36, 0]), { shade: 5 });
      });
      yield;
      backdrop(s, 0.13 * W, top + 40, w, h, '#4a5a86', (x, y) => {
        // A castle by night; every window is a bit of yellow paper.
        s.b.egg(s.mat('#f6e6b8'), x + w * 0.2, y + h * 0.2, 34, 34, 0, { shade: 5 });
        for (const [q, v, z] of [[0.3, 0.4, 44], [0.5, 0.2, 58], [0.72, 0.34, 48]] as const) {
          s.b.solid(s.mat('#6a5a80'), [x + w * q - z / 2, y + h, x + w * q - z / 2, y + h * v + 40, x + w * q + z / 2, y + h * v + 40, x + w * q + z / 2, y + h], { shade: 8 });
          s.b.solid(s.mat('#c4574a'), [x + w * q - z / 2 - 9, y + h * v + 42, x + w * q, y + h * v - 34, x + w * q + z / 2 + 9, y + h * v + 42], { shade: 5 });
          for (let i = 0; i < 3; i++) s.b.solid(s.mat('#ffd870'), [x + w * q - 7, y + h * v + 70 + i * 60, x + w * q + 7, y + h * v + 70 + i * 60, x + w * q + 7, y + h * v + 92 + i * 60, x + w * q - 7, y + h * v + 92 + i * 60], { shade: 0 });
        }
        s.b.blob(s.mat('#33405c'), [x - 20, y + h + 20, x - 20, y + h * 0.84, x + w * 0.4, y + h * 0.76, x + w + 20, y + h * 0.86, x + w + 20, y + h + 20], { shade: 6 });
      });
      yield;
      backdrop(s, 0.38 * W, top + 110, w, h, '#a8c490', (x, y) => {
        for (let i = 0; i < 7; i++) {
          const q = x + ((i + 0.4) / 7) * w;
          const k = 0.8 + (i % 3) * 0.22;
          s.b.limb(s.mat('#6d4c3a'), [q, y + h + 10, 13 * k, q + 4, y + h * 0.3, 8 * k], { shade: 3 });
          s.b.blob(s.mat(['#4f8a5c', '#6aa06a', '#3f7450'][i % 3]), at(q, y + h * 0.3, k, [-62, 26, -70, -14, -40, -54, 4, -66, 46, -48, 66, -8, 54, 30, 0, 40]), { shade: 9 });
        }
      });
      yield;
      ticket(s, 0.255 * W, floor - 150, 'NE PAS PLIER', 0.07, 30);
      s.bucket(0.02 * W, floor + 20, 1, '#6a9a92', 'COLLE');
      s.bucket(0.26 * W, floor + 20, 0.9, '#d9a441');
    },
  },

  /* 11. Where the snow is kept, in a net, till the last act… or till somebody pulls the string. */
  pw_e7b_chute: {
    gel: G('#1c3048', '#f4f2e4', '#101e30', '#dfe0dc', '#7c8ca0', '#b8c4d0'),
    finish: 'stone',
    floor: 22,
    top: 3,
    *back(s) {
      s.cloth('#2c4a6c', '#9ab0c4', 0, -60, 760, 0.7);
      yield;
      yield* spread(s, 6, (x, i) => {
        // Fir trees, flat, in the distance.
        const y = s.floor + 60 - (i % 3) * 70;
        for (let k = 0; k < 4; k++) s.board(['#3f6470', '#4c7480'][i % 2], [x - 92 + k * 15, y - k * 86, x, y - 150 - k * 86, x + 92 - k * 15, y - k * 86], { shade: 7 });
      });
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#dfe8ec');
      s.shape('#f4f8f8', [-W / 2 - 40, floor + 60, -W / 2 - 40, floor - 60, -0.3 * W, floor - 96, -0.08 * W, floor - 30, 0.16 * W, floor - 74, 0.38 * W, floor - 24, W / 2 + 40, floor - 80, W / 2 + 40, floor + 60], { shade: 12 });
      yield;
      // The net: it sags, and it leaks.
      const y = top + 150;
      s.shape('#f8fbfb', [-0.4 * W, y, -0.32 * W, y + 74, -0.12 * W, y + 156, 0.1 * W, y + 166, 0.3 * W, y + 84, 0.4 * W, y, 0.2 * W, y - 34, 0, y - 16, -0.2 * W, y - 38], { shade: 18 });
      for (let i = 0; i < 9; i++) {
        const u = -0.38 + (i / 8) * 0.76;
        s.pen([u * W, y - 6, (u + 0.05) * W, y + 80 * (1 - Math.abs(u) * 1.5), (u + 0.1) * W, y + 168 * (1 - Math.abs(u + 0.1) * 1.9)], 3, 0.75, '#c8a468');
        s.pen([u * W, y - 6, (u - 0.05) * W, y + 80 * (1 - Math.abs(u) * 1.5), (u - 0.1) * W, y + 168 * (1 - Math.abs(u - 0.1) * 1.9)], 3, 0.75, '#c8a468');
      }
      for (const u of [-0.4, 0.4]) rope(s, u * W, -s.H / 2, y, 7);
      ticket(s, 0.02 * W, y + 226, 'NEIGE — NE PAS TIRER', -0.03, 28);
      yield;
      // A snowman with a fireman's bucket, and a sledge.
      const x = -0.09 * W;
      s.b.egg(s.mat('#f8fbfb'), x, floor - 74, 82, 76, 0, { shade: 15 });
      s.b.egg(s.mat('#f8fbfb'), x + 3, floor - 190, 56, 54, 0, { shade: 11 });
      for (const q of [-18, 20]) s.b.dot(s.ink(0.95), x + q, floor - 202, 5.5);
      s.b.solid(s.mat('#e8803c'), [x + 2, floor - 192, x + 50, floor - 182, x + 3, floor - 176], { shade: 1 });
      s.pen([x - 18, floor - 164, x + 2, floor - 156, x + 24, floor - 166], 5, 0.85);
      s.b.stroke([x - 48, floor - 142, x, floor - 128, x + 52, floor - 144], 18, s.col('#c4483a'), 0.95);
      s.b.limb(s.mat('#c4483a'), [x + 38, floor - 138, 11, x + 58, floor - 84, 13], { shade: 3 });
      s.g.save();
      s.g.translate(x + 4, floor - 226);
      s.g.rotate(3.3);
      s.bucket(0, 60, 1.05, '#c4483a');
      s.g.restore();
      yield;
      const l = 0.13 * W;
      s.b.stroke([l - 120, floor - 36, l + 80, floor - 34, l + 120, floor - 52, l + 124, floor - 84], 11, s.col('#a5623a'), 0.95);
      for (const q of [-80, 0, 70]) s.b.limb(s.mat('#a5623a'), [l + q, floor - 38, 6, l + q, floor - 72, 6], { shade: 1 });
      s.rect('#c98a52', l - 116, floor - 86, 214, 17, { shade: 4 });
    },
    live({ g, t, top, floor, W }) {
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 46; i++) {
        const u = (t * (0.05 + (i % 5) * 0.011) + i * 0.137) % 1;
        const x = -0.36 * W + ((i * 0.618) % 1) * 0.72 * W + Math.sin(t * 0.9 + i * 2) * 22;
        const y = top + 300 + u * (floor - top - 340);
        const turn = Math.abs(Math.cos(t * 1.6 + i));
        g.globalAlpha = Math.min(1, u * 9, (1 - u) * 9) * 0.92;
        // Paper, so it turns as it comes down.
        g.fillRect(x, y, 3 + 6 * turn, 7);
      }
      g.globalAlpha = 1;
    },
  },

  /* 12. Everything is under a sheet, except one shoe. */
  pw_e55_corde: {
    gel: G('#141a2c', '#cfdcf0', '#0b0f1c', '#d8cdbc', '#78747e', '#a8a6b0'),
    finish: 'boards',
    floor: 14,
    top: 2,
    *back(s) {
      const { W, top, floor } = s;
      s.cloth('#1e2842', '#3c4662', 0, -60, 700, 0.4);
      yield;
      // The underside of the roof: boards side by side, all leaning the same way.
      for (let x = -W / 2 - 300, i = 0; x < W / 2 + 100; x += 92, i++) {
        s.board(['#3c4052', '#474a5a', '#41404e'][i % 3], [x, floor + 60, x + 210, top - 80, x + 300, top - 80, x + 90, floor + 60], { shade: 3, flat: true, rim: 2 });
        if (i % 6 === 5) yield;
      }
      yield;
      yield* spread(s, 7, (x, i) => ghost(s, x, floor + 20, 170 + (i % 3) * 50, 150 + ((i * 53) % 130), '#8f8f9c'));
    },
    *near(s) {
      const { W, floor, top, g } = s;
      ground(s, '#34323e');
      // A skylight, and what comes down through it, right on the place.
      const x = -0.05 * W;
      s.board('#7a8298', [x - 190, top - 30, x - 40, top - 30, x - 60, top + 44, x - 220, top + 44], { shade: 0 });
      s.b.solid(['#e6eefa', 'W', 'p'], [x - 178, top - 20, x - 52, top - 20, x - 68, top + 34, x - 204, top + 34], { shade: 0 });
      const f = g.createLinearGradient(0, top, 0, floor);
      f.addColorStop(0, 'rgba(214,228,250,0.5)');
      f.addColorStop(1, 'rgba(214,228,250,0.1)');
      g.fillStyle = f;
      g.beginPath();
      g.moveTo(x - 200, top + 30);
      g.lineTo(x - 60, top + 30);
      g.lineTo(x + 170, floor + 10);
      g.lineTo(x - 110, floor + 10);
      g.fill();
      yield;
      // Thirty pegs, twenty-nine coils. The bare one still has its label.
      s.rect('#6a4c3a', -W / 2 - 10, top + 210, W + 20, 26, { shade: 5 });
      for (let i = 0; i < 12; i++) {
        const q = -W / 2 + ((i + 0.5) / 12) * W;
        if (i === 6) {
          s.b.egg(s.mat('#c99a62'), q, top + 222, 10, 10, 0, { shade: 3 });
          ticket(s, q + 4, top + 292, 'LA TRAVERSÉE', 0.06, 26);
        } else coil(s, q, top + 292, 40 + (i % 3) * 5, '#a8906a');
        if (i % 4 === 3) yield;
      }
      ghost(s, -0.36 * W, floor + 16, 270, 240);
      yield;
      ghost(s, 0.2 * W, floor + 16, 210, 300);
      ghost(s, 0.34 * W, floor + 20, 330, 190, '#cfc6ba');
      yield;
      dress(s, -0.21 * W, floor - 250, 240, '#8a94b0');
    },
    live({ g, t, top, floor, W }) {
      // Dust in the light.
      for (let i = 0; i < 26; i++) {
        const u = (i * 0.618 + t * 0.012 * (1 + (i % 3))) % 1;
        const y = top + 60 + u * (floor - top - 70);
        const x = -0.05 * W - 130 + u * 170 + Math.sin(t * 0.5 + i * 1.7) * 62;
        g.fillStyle = `rgba(236,242,255,${(0.35 + Math.sin(t + i) * 0.25).toFixed(2)})`;
        g.fillRect(x, y, 3, 3);
      }
    },
  },

  /* 13. The house, from where the rope started. That is how high it is. */
  pw_e56_vertige: {
    gel: G('#2a0f1c', '#ffcf86', '#170810', '#eccfae', '#a07060', '#d2ac9a'),
    finish: 'panel',
    floor: 14,
    top: 2,
    *back(s) {
      const { W, H, floor, top, g } = s;
      s.cloth('#3c1424', '#7a2a34', 0, 120, 900, 0.75);
      yield;
      // Rows of seats, seen from above: rings, smaller and smaller, very far down.
      for (let r = 9; r > 0; r--) {
        const q = r / 9;
        g.save();
        g.translate(0, floor - 130);
        g.scale(1, 0.4);
        s.b.egg(s.mat(r % 2 ? '#a83a44' : '#6a1e2e', 0.02 + (1 - q) * 0.16), 0, 0, W * 0.5 * q, W * 0.5 * q, 0, { shade: 10, rim: 5 });
        g.restore();
        if (r > 2) for (let i = 0; i < 40 * q; i++) {
          const a = (i / (40 * q)) * TAU;
          s.b.dot(rgba(s.col('#e8a86a'), 0.5), Math.cos(a) * W * 0.475 * q, floor - 130 + Math.sin(a) * W * 0.19 * q, 9 * q + 2, 6 * q + 1);
        }
        yield;
      }
      s.glow(0, floor - 130, 420, '255,216,150', 0.5);
      // The boxes along each side
      for (let i = 0; i < 12; i++) {
        const x = -W / 2 + ((i + 0.5) / 12) * W;
        const y = top + 60 + Math.abs(i - 5.5) * 12;
        s.rect('#d9a441', x - W / 26, y + 96, W / 13, 22, { shade: 5, far: 0.5 });
        s.shape('#5a1826', [x - W / 30, y + 96, x - W / 30, y + 96, x - W / 30, y + 30, x, y, x + W / 30, y + 30, x + W / 30, y + 96, x + W / 30, y + 96], { shade: 6, far: 0.4 });
        s.glow(x, y + 70, 70, '255,206,130', 0.45);
      }
      void H;
    },
    *near(s) {
      const { W, floor, top } = s;
      // No ground here: only the drop.
      for (const [u, k] of [[-0.34, 1], [-0.12, 0.8], [0.18, 0.9]] as const) sack(s, u * W, top + 260 * k, k);
      yield;
      // The iron ring it was tied to, what is left of the line, and the mark it has worn in the wood.
      const x = 0.41 * W;
      s.rect('#8a5b3c', x - 40, floor - 210, 58, 240, { shade: 7 });
      s.pen([x - 34, floor - 166, x - 12, floor - 160, x + 14, floor - 168], 12, 0.6);
      s.b.stroke([x - 24, floor - 150, x - 42, floor - 128, x - 24, floor - 106, x - 6, floor - 128, x - 24, floor - 150], 8, s.col('#a9a4ae'), 0.95);
      rope(s, x - 24, floor - 112, floor - 40, 8);
      for (const q of [-10, -3, 4, 11]) s.pen([x - 24 + q * 0.4, floor - 42, x - 24 + q, floor - 24, x - 24 + q * 1.5, floor - 8], 3, 0.95, '#e0c896');
    },
    live({ g, t, top, W, H, gel }) {
      // The chandelier, from the wrong side.
      const a = Math.sin(t * 0.62) * 0.035;
      placed(g, -0.02 * W, -H / 2 - 260, a, () => {
        g.strokeStyle = '#1b1018';
        g.lineWidth = 9;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, 600 + top);
        g.stroke();
        g.strokeStyle = '#c99a4a';
        g.lineWidth = 5;
        g.stroke();
        g.translate(0, H / 2 + 260 + top + 330);
        painted(g, 'lustre', 760, 420, gel, (s) => {
          for (const [r, y, n] of [[330, 40, 14], [220, -30, 10], [110, -90, 6]] as const) {
            for (const q of [-1, -0.5, 0.5, 1]) s.pen([0, -170, q * r * 0.5, (y - 170) / 2, q * r, y], 4, 0.8, '#e8c878');
            s.b.stroke(Array.from({ length: 34 }, (_, i) => (i % 2 ? y + Math.sin(((i >> 1) / 16) * TAU) * r * 0.2 : Math.cos(((i >> 1) / 16) * TAU) * r)), 13, s.col('#d9a441'), 0.95);
            for (let i = 0; i < n; i++) {
              const b = (i / n) * TAU;
              const [x, v] = [Math.cos(b) * r, y + Math.sin(b) * r * 0.2];
              s.glow(x, v - 28, 62, '255,226,160', 0.55);
              s.b.limb(s.mat('#fbf4e2'), [x, v, 6, x, v - 24, 5], { shade: 1 });
              s.b.blob(['#fff0b0', 'W', 'p'], [x - 5, v - 28, x, v - 46, x + 5, v - 28, x, v - 23], { shade: 0, line: 0.5 });
              s.b.blob(s.mat('#dfeef4'), [x, v + 10, x + 7, v + 26, x, v + 38, x - 7, v + 26], { shade: 2, line: 0.6 });
            }
          }
          s.b.egg(s.mat('#f0c56a'), 0, -172, 20, 16, 0, { shade: 4 });
        });
      });
    },
  },
};
export type { Ctx };
