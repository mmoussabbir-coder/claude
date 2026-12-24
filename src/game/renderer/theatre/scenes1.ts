// The sets of the first chapter. Each room of the stage is a set from one of the plays this house has given: a garden, a
// courtyard, a library, a forest, the sea… Painted once per room by the two generators of set.ts; what moves in them
// (the pendulum, the sea, the leak) is drawn live.

import type { Ctx } from './bake';
import { mix, rgba, type Gel } from './gels';
import { Shop } from './pieces';

/** What the walls of the room are made of. */
export type Finish = 'boards' | 'hedge' | 'brick' | 'stone' | 'bark' | 'paper' | 'panel' | 'iron' | 'tiles' | 'hull';

export interface Live { g: Ctx; t: number; floor: number; W: number; H: number; gel: Gel; /** The middle of what is on the screen, in the picture. */ mid: number }
export interface SetScene {
  gel: Gel;
  finish: Finish;
  /** Row of the floor the set stands on, and of the ceiling. */
  floor: number;
  top: number;
  back: (s: Shop) => Generator<void>;
  near: (s: Shop) => Generator<void>;
  /** Drawn over the near picture each frame, in its own coordinates. */
  live?: (l: Live) => void;
}

const G = (skyDark: string, skyGlow: string, shade: string, card: string, cardShade: string, dim: string): Gel => ({ motif: 'shaft', skyDark, skyGlow, flats: [mix(skyGlow, skyDark, 0.4), mix(skyGlow, skyDark, 0.62), mix(skyGlow, skyDark, 0.8)], shade, card, cardShade, dim, glass: '#cdeaf4', key: 1 });

/** Spots `n` things over the width, each a little off its place. */
function* spread(s: Shop, n: number, put: (x: number, i: number) => void, jitter = 0.5): Generator<void> {
  for (let i = 0; i < n; i++) {
    put(-s.W / 2 + ((i + 0.5 + (s.rnd() - 0.5) * jitter) / n) * s.W, i);
    yield;
  }
}
const ground = (s: Shop, c: string): void => void s.rect(c, -s.W / 2 - 20, s.floor, s.W + 40, s.H, { shade: 0, flat: true });

const VELVET = '#7c2438';

export const SCENES: Record<string, SetScene> = {
  /* 1. The house curtain, and what waits behind it. */
  pw_c50_rideau: {
    gel: G('#1c1022', '#e8a26a', '#170a1c', '#ecd9b8', '#a4826a', '#d8c2b4'),
    finish: 'boards',
    floor: 12,
    top: 3,
    *back(s) {
      s.cloth('#2a1830', '#5a3440', 0, 60, 620, 0.6);
      yield;
      // The cloth of tonight's play, half lowered: a town, a moon.
      const y = s.floor;
      s.rect('#6d86a8', -430, s.top - 80, 860, y - s.top + 60, { shade: 0 });
      s.moon(210, y - 330, 58);
      yield;
      for (const [x, w, h] of [[-420, 120, 190], [-300, 150, 260], [-140, 110, 170], [-30, 170, 230], [150, 120, 160], [270, 160, 240]]) {
        s.house(x, y - 20, w, h, ['#c98f6a', '#b9786a', '#d0a87a'][Math.abs(x) % 3], { floors: 2, cols: 2, lit: 0.6 });
        yield;
      }
    },
    *near(s) {
      ground(s, '#8a5a44');
      yield;
      const { W, floor, top } = s;
      const h = floor - top + 40;
      for (const [x, w, lean] of [[-W / 2 - 40, 420, -260], [W / 2 - 380, 420, 260]]) {
        s.drape(VELVET, x, top - 30, w, h, lean, { fringe: '#d9a441', tie: 0.62 });
        yield;
      }
      s.drape(VELVET, -90, top - 30, 200, h * 0.46, 0, { fringe: '#d9a441' });
      yield;
      s.pelmet(VELVET, -W / 2 - 40, top, W + 80, Math.round(W / 300), 120);
      yield;
      s.crate(-W * 0.24, floor + 24, 140, 96, 'ACCESSOIRES');
      s.crate(-W * 0.24 + 26, floor - 74, 92, 62, 'NOVA');
      yield;
      s.ladder(W * 0.17, floor + 20, 330, 70);
      s.bucket(W * 0.17 + 120, floor + 24, 0.9, '#8fa0a8', 'S. 4');
    },
  },

  /* 2. Stage left is « the garden side »: somebody took it literally. */
  pw_c51_jardin: {
    gel: G('#1c3a48', '#ffd9a0', '#0a222c', '#e6e8cc', '#86a084', '#d2d8bc'),
    finish: 'hedge',
    floor: 10,
    top: 2,
    *back(s) {
      s.cloth('#3f7488', '#e8c49a', -60, 40, 760, 0.85);
      yield;
      s.cloud(-360, s.top + 90, 0.8);
      s.cloud(260, s.top + 60, 1.05);
      s.moon(-60, s.top + 150, 62);
      yield;
      for (let l = 0; l < 2; l++) {
        const p: number[] = [-s.W / 2 - 20, s.floor + 200];
        for (let i = 0; i <= 12; i++) p.push(-s.W / 2 + (i / 12) * s.W, s.floor - 120 + l * 70 - Math.sin(i * 1.7 + l * 2) * 40);
        s.shape(l ? '#6f9f78' : '#86b09a', [...p, s.W / 2 + 20, s.floor + 200], { shade: 10 });
        yield;
      }
      yield* spread(s, 7, (x, i) => s.topiary(x, s.floor - 20, 0.52, 3, i % 2 ? '#4c8468' : '#5a9272'));
      s.arch(0, s.floor + 10, 190, 260);
    },
    *near(s) {
      ground(s, '#4d7a58');
      const { W, floor } = s;
      s.hedge(-W / 2 - 20, floor + 10, W * 0.3, 84);
      yield;
      s.hedge(W * 0.1, floor + 10, W * 0.42, 96);
      yield;
      for (const [u, k, z] of [[-0.42, 0, 0.98], [-0.29, 2, 1.1], [-0.12, 1, 0.84], [0.13, 1, 0.84], [0.27, 0, 1], [0.42, 2, 1.1]] as const) {
        s.topiary(u * W, floor + 24, z, k, k === 2 ? '#a3c46a' : k === 1 ? '#4c8f74' : '#6aa05e');
        yield;
      }
      s.fountain(0, floor + 20, 1.05);
    },
  },

  /* 3. Stage right is « the courtyard side »: the same somebody. */
  pw_c52_cour: {
    gel: G('#2b1c33', '#ffcf8c', '#1c1026', '#f0ddc0', '#b08a72', '#dcc6b4'),
    finish: 'brick',
    floor: 9,
    top: 2,
    *back(s) {
      s.cloth('#4a3a62', '#d08a6a', 160, 70, 700, 0.85);
      yield;
      let x = -s.W / 2 - 20;
      const cs = ['#c98f7a', '#a98a96', '#c9a27a', '#b77f74'];
      for (let i = 0; x < s.W / 2; i++) {
        const w = 170 + s.rnd() * 90;
        s.house(x, s.floor + 60, w, 230 + s.rnd() * 140, cs[i % 4], { floors: 3, cols: 2, lit: 0.5 });
        x += w + 14;
        yield;
      }
    },
    *near(s) {
      ground(s, '#8a6a5c');
      const { W, floor, top } = s;
      const cs = ['#e0ab7c', '#d98f74', '#d8bd8c'];
      const hs = [[-0.5, 300, 400], [-0.31, 250, 330], [0.13, 280, 420], [0.34, 330, 360]] as const;
      for (const [i, [u, w, h]] of hs.entries()) {
        s.house(u * W, floor + 14, w, h, cs[i % 3], { shutter: ['#5f8f86', '#7c7aa6', '#c9785a'][i % 3], floors: 2, cols: 2, door: i % 2 === 0, lit: 0.55 });
        yield;
      }
      s.washing(-0.31 * W + 250, top + 190, 0.13 * W + 6, top + 150, ['shirt', 'sheet', 'socks', 'trousers', 'shirt']);
      yield;
      s.streetLamp(-0.03 * W, floor + 20, 320);
      // The well
      s.shape('#b8a8a2', [0.06 * W - 70, floor + 26, 0.06 * W - 74, floor - 50, 0.06 * W + 74, floor - 50, 0.06 * W + 70, floor + 26], { shade: 12 });
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) s.pen([0.06 * W - 60 + i * 34 + (r % 2) * 14, floor - 36 + r * 22, 0.06 * W - 32 + i * 34 + (r % 2) * 14, floor - 36 + r * 22], 4, 0.4);
    },
  },

  /* 4. The prompter lives under a library. */
  pw_c53_trou: {
    gel: G('#1f1626', '#ffc884', '#160d1c', '#ecd8b4', '#a07c5c', '#d6bfa8'),
    finish: 'panel',
    floor: 10,
    top: 2,
    *back(s) {
      s.cloth('#3a2a44', '#7a5058', 0, 40, 640, 0.55);
      yield;
      for (let x = -s.W / 2 - 10; x < s.W / 2; x += 250) {
        s.bookcase(x, s.floor + 80, 226, 470, 7);
        yield;
      }
    },
    *near(s) {
      ground(s, '#6d4638');
      const { W, floor, top } = s;
      s.bookcase(-0.49 * W, floor + 20, 280, 430, 5);
      yield;
      s.ladder(-0.49 * W + 190, floor + 24, 400, -60);
      yield;
      s.clock(-0.24 * W, floor + 14, 390);
      yield;
      s.frame(-0.1 * W, top + 150, 130, 160, (x, y) => {
        // Portrait of an actress: her head has been cut out of the canvas.
        s.b.blob(s.mat('#c4574a'), [x - 60, y + 90, x - 44, y + 20, x, y + 6, x + 44, y + 20, x + 60, y + 90], { shade: 8 });
        s.b.egg([s.col('#1c1220'), 'K', 'k'], x, y - 24, 28, 34, 0, { shade: 0, rim: 0 });
      });
      yield;
      s.armchair(0.03 * W, floor + 18, 1.05);
      yield;
      s.frame(0.13 * W, top + 130, 170, 110, (x, y) => {
        s.moon(x + 40, y - 14, 16);
        s.b.blob(s.mat('#4f7a86'), [x - 90, y + 60, x - 90, y + 14, x - 30, y + 24, x + 30, y + 12, x + 90, y + 22, x + 90, y + 60], { shade: 5 });
        s.b.blob(s.mat('#efe0c4'), [x - 44, y + 14, x - 14, y - 26, x - 10, y + 14], { shade: 3 });
      });
      yield;
      s.bookcase(0.2 * W, floor + 20, 300, 300, 4);
      yield;
      s.bookcase(0.38 * W, floor + 20, 300, 440, 5);
    },
    live({ g, t, floor, W }) {
      const h = 390;
      const x = -0.24 * W;
      const y = floor + 14 - h * 0.62 + 6;
      const a = Math.sin(t * 2.6) * 0.16;
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = '#8a6430';
      g.fillRect(-2, 0, 4, h * 0.27);
      g.fillStyle = '#17101a';
      g.beginPath();
      g.arc(0, h * 0.28, 15, 0, 7);
      g.fill();
      g.fillStyle = '#c99a4a';
      g.beginPath();
      g.arc(0, h * 0.28, 12.4, 0, 7);
      g.fill();
      g.restore();
      // Five to eight, and it has been for a while: only the pendulum works.
      g.strokeStyle = '#2a1a1e';
      g.lineCap = 'round';
      for (const [q, l, w] of [[-2.05, 0.55, 6], [2.62, 0.8, 4]] as const) {
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(x, floor + 14 - h * 0.83);
        g.lineTo(x + Math.sin(q) * h * 0.1 * l, floor + 14 - h * 0.83 - Math.cos(q) * h * 0.1 * l);
        g.stroke();
      }
    },
  },

  /* 5. The bare back wall of the stage. The only thing here that is not painted. */
  pw_c54_porte: {
    gel: G('#1e1a24', '#e0a878', '#120d16', '#e6d4bc', '#97816e', '#cdbcae'),
    finish: 'boards',
    floor: 11,
    top: 3,
    *back(s) {
      s.cloth('#4a3a3c', '#6a4c44', 200, 60, 520, 0.42);
      yield;
      const { W, H } = s;
      for (let y = -H / 2; y < H / 2; y += 21) {
        const odd = Math.round((y + H / 2) / 21) % 2;
        for (let x = -W / 2 - 30; x < W / 2; x += 54) {
          const v = s.rnd();
          if (v < 0.12) continue;
          s.b.solid(s.mat(v < 0.5 ? '#a8644e' : v < 0.85 ? '#96584a' : '#c08262'), [x + odd * 27 + 1, y + 1, x + odd * 27 + 51, y + 2, x + odd * 27 + 51, y + 18, x + odd * 27 + 1, y + 18], { shade: 2.4, rim: 1, line: 0.45 });
        }
        if (odd) yield;
      }
    },
    *near(s) {
      ground(s, '#5c4640');
      const { W, floor, top } = s;
      // A radiator, a hose, a board of fuses, the notice that everybody signs and nobody reads.
      for (let i = 0; i < 9; i++) s.b.limb(s.mat('#b9b2a6'), [-0.44 * W + i * 26, floor, 20, -0.44 * W + i * 26, floor - 104, 20], { shade: 5 });
      s.pen([-0.44 * W - 20, floor - 12, -0.44 * W + 230, floor - 12], 9, 0.7);
      yield;
      s.rect('#b8433a', -0.27 * W, floor - 280, 120, 130, { shade: 7 });
      s.b.egg(s.mat('#efe0c4'), -0.27 * W + 60, floor - 215, 48, 48, 0, { shade: 6 });
      for (const r of [38, 27, 16]) {
        const p: number[] = [];
        for (let i = 0; i <= 16; i++) p.push(-0.27 * W + 60 + Math.cos(i / 2.6) * r, floor - 215 + Math.sin(i / 2.6) * r);
        s.pen(p, 6, 0.7, '#c9805a');
      }
      yield;
      s.rect('#f3e8cc', -0.14 * W, floor - 300, 110, 150, { shade: 5 });
      for (let i = 0; i < 9; i++) s.pen([-0.14 * W + 14, floor - 272 + i * 13, -0.14 * W + 50 + s.rnd() * 44, floor - 272 + i * 13], 3.4, i ? 0.55 : 0.95);
      yield;
      s.rect('#5e6a6c', 0.27 * W, floor - 320, 180, 210, { shade: 9 });
      for (let i = 0; i < 12; i++) {
        s.rect(i === 7 ? '#e0a040' : '#39424a', 0.27 * W + 18 + (i % 4) * 38, floor - 296 + Math.floor(i / 4) * 58, 24, 36, { flat: true, shade: 3 });
        s.b.limb(s.mat('#e8dcc4'), [0.27 * W + 30 + (i % 4) * 38, floor - 278 + Math.floor(i / 4) * 58, 6, 0.27 * W + 30 + (i % 4) * 38, floor - (i % 5 ? 292 : 262) + Math.floor(i / 4) * 58, 7], { shade: 1, line: 0.7 });
      }
      s.pen([0.27 * W + 90, floor - 320, 0.27 * W + 80, top - 40], 8, 0.8);
      yield;
      for (const [u, h] of [[0.42, 380], [0.455, 340], [0.49, 400]]) s.rect('#c9a67a', u * W, floor + 20 - h, 26, h, { shade: 5 });
      s.bucket(0.22 * W, floor + 22, 0.9, '#c4483a', 'SABLE');
      s.bucket(-0.3 * W, floor + 22, 0.9, '#c4483a', 'SABLE');
      yield;
      s.streetLamp(-0.03 * W, floor - 400, -60, '#4a4446');
    },
  },

  /* 6. The forest: trees of card in four rows, and the same stag as last year. */
  pw_c55_cote: {
    gel: G('#0f2430', '#d9ecc0', '#081a24', '#ecdcc0', '#9a7f66', '#c8ccb4'),
    finish: 'bark',
    floor: 10,
    top: 2,
    *back(s) {
      s.cloth('#1e4654', '#8fbfa0', 40, 60, 700, 0.9);
      yield;
      yield* spread(s, 9, (x, i) => s.tree(x, s.floor + 40, 0.62, '#5f6e6c', '#7ba890', (i % 3) - 1));
    },
    *near(s) {
      ground(s, '#4a6a50');
      const { W, floor } = s;
      const p: number[] = [-W / 2 - 10, floor + 200];
      for (let i = 0; i <= 40; i++) p.push(-W / 2 + (i / 40) * W, floor - 14 - (i % 2) * 26 - s.rnd() * 16);
      s.board('#5f8a5c', [...p, W / 2 + 10, floor + 200], { shade: 0, rim: 5 });
      yield;
      for (const [u, z, b] of [[-0.44, 0.94, 0.6], [-0.26, 0.8, -0.8], [0.3, 0.84, 0.7], [0.45, 1, -0.5]]) {
        s.tree(u * W, floor + 24, z, '#8a6450', '#6b9a62', b);
        yield;
      }
      s.stag(0.02 * W, floor + 14, 1.12);
      yield;
      for (const [u, z, c] of [[-0.36, 1, '#d98a5a'], [-0.335, 0.7, '#e0b24a'], [0.13, 0.9, '#d98a5a'], [0.37, 1.1, '#e0b24a']] as const) s.mushroom(u * W, floor + 20, z, c);
    },
  },

  /* 7. The sea, by hand: four rows of boards, and somebody at the crank. */
  pw_c56_vol: {
    gel: G('#122236', '#f4d8a0', '#081424', '#e8e0cc', '#8a92a0', '#bcc8cc'),
    finish: 'hull',
    floor: 11,
    top: 2,
    *back(s) {
      s.cloth('#24405e', '#9ab4b0', -120, 100, 760, 0.8);
      yield;
      s.cloud(-300, s.top + 70, 1.1, '#aeb9c6');
      s.cloud(80, s.top + 130, 0.8, '#c2cad0');
      s.cloud(380, s.top + 60, 1.2, '#9aa8b8');
      yield;
      // A lighthouse on its rock.
      const x = 240;
      const y = s.floor - 30;
      s.glow(x, y - 262, 260, '255,220,150', 0.7);
      s.shape('#6d6a7c', [x - 130, y + 90, x - 90, y + 6, x - 30, y - 26, x + 40, y - 22, x + 96, y + 14, x + 140, y + 90], { shade: 14 });
      s.board('#efe4cc', [x - 34, y - 20, x - 22, y - 230, x + 22, y - 230, x + 34, y - 20], { shade: 10 });
      for (const q of [60, 130, 200]) s.b.solid(s.mat('#c4574a'), [x - 32 + q * 0.05, y - q + 22, x + 32 - q * 0.05, y - q + 22, x + 30 - q * 0.05, y - q - 8, x - 30 + q * 0.05, y - q - 8], { shade: 7, line: 0.6 });
      s.rect('#ffe2a0', x - 19, y - 276, 38, 44, { shade: 4 });
      s.board('#c4574a', [x - 30, y - 274, x, y - 308, x + 30, y - 274], { shade: 5 });
    },
    *near(s) {
      // The boat, sailing on nothing much.
      const { W, floor, top } = s;
      void W;
      s.star(-0.36 * W, top + 90, 26);
      s.star(-0.2 * W, top + 60, 18);
      s.star(0.12 * W, top + 80, 22);
      s.star(0.4 * W, top + 50, 26);
      yield;
      void floor;
    },
    live({ g, t, floor, W }) {
      boat(g, -0.05 * W + Math.sin(t * 0.23) * 150, floor - 66 + Math.sin(t * 1.1) * 13, Math.sin(t * 1.1 + 0.8) * 0.06);
      for (const [i, w] of sea().entries()) {
        const step = 190;
        const x = ((t * (26 + i * 13) * (i % 2 ? -1 : 1)) % step) - (i % 2 ? 0 : step);
        const y = floor - 34 + i * 42 + Math.sin(t * 1.25 + i * 1.6) * 9;
        for (let k = -W / 2 - step; k < W / 2 + step * 2; k += w.width / 2 - 1) g.drawImage(w, k + x, y - 80, w.width / 2, w.height / 2);
      }
    },
  },

  /* 7 bis. The same sea, when everybody pushes at once. */
  pw_c65_tempete: {
    gel: G('#1a2a44', '#b9d2da', '#0a1220', '#ece6d6', '#8a94a2', '#c4d0d4'),
    finish: 'hull',
    floor: 12,
    top: 2,
    *back(s) {
      s.cloth('#2c4466', '#a9c8cc', 200, 40, 1100, 0.85);
      yield;
      yield* spread(s, 11, (x, i) => s.cloud(x, s.top + 40 + (i % 3) * 62, 1 + (i % 2) * 0.5, ['#8494aa', '#9dabbd', '#6d7d96'][i % 3]), 0.7);
      yield* spread(s, 4, (x, i) => {
        // Lightning, cut with scissors and hung on a wire.
        const y = s.top + 170 + (i % 2) * 40;
        s.wire(x, y, -s.H / 2);
        s.board('#f2cf5a', [x - 14, y, x + 26, y, x + 6, y + 66, x + 34, y + 62, x - 22, y + 172, x - 4, y + 92, x - 30, y + 96], { shade: 4 });
      }, 0.6);
    },
    *near(s) {
      void s;
      yield;
    },
    live({ g, t, floor, W, H, mid }) {
      // Somebody shakes the thunder sheet, and somebody else works the lamp.
      const beat = t % 5.2;
      const flash = beat < 0.09 || (beat > 0.17 && beat < 0.3) ? 1 : beat < 0.7 ? 0.35 * (0.7 - beat) : 0;
      if (flash > 0) {
        g.fillStyle = `rgba(222,236,255,${(0.4 * flash).toFixed(3)})`;
        g.fillRect(-W / 2, -H / 2, W, H);
      }
      const waves = sea();
      const row = (i: number, y: number, way: number): void => {
        const w = waves[i];
        const step = 190;
        const x = way > 0 ? ((t * way) % step) - step : -((t * -way) % step);
        for (let k = -W / 2 - step; k < W / 2 + step * 2; k += w.width / 2 - 1) g.drawImage(w, k + x, y - 80, w.width / 2, w.height / 2);
      };
      row(0, floor - 92 + Math.sin(t * 1.5) * 16, -60);
      // It comes up beside the boat, has a look, and goes down again: a leap to one side, then to the other.
      const n = Math.floor(t / 7.5);
      const u = (t % 7.5) / 5.4;
      if (u < 1) {
        const way = n % 2 ? -1 : 1;
        whale(g, mid + way * (u - 0.5) * 620, floor + 190 - Math.sin(u * Math.PI) * 330, (u - 0.5) * 0.9, way < 0, t);
      }
      row(1, floor - 30 + Math.sin(t * 1.7 + 1.4) * 15, 84);
      row(2, floor + 34 + Math.sin(t * 1.9 + 2.8) * 12, -118);
      // Rain: threads with a bead, all let down together.
      g.strokeStyle = 'rgba(214,230,240,0.5)';
      g.lineWidth = 2.4;
      g.beginPath();
      for (let i = 0; i < W / 26; i++) {
        const q = Math.sin(i * 78.2) * 4375.5;
        const u = (t * (1.5 + (i % 5) * 0.14) + q - Math.floor(q)) % 1;
        const x = -W / 2 + i * 26 + u * -60;
        const y = -H / 2 + u * (H / 2 + floor);
        g.moveTo(x, y);
        g.lineTo(x - 7, y + 34);
      }
      g.stroke();
    },
  },

  /* 8. Under the stage: what makes the rest go round. */
  pw_c57_peigne: {
    gel: G('#20141a', '#ff9c54', '#150a12', '#ead2b0', '#96705a', '#d2b49c'),
    finish: 'boards',
    floor: 11,
    top: 7,
    *back(s) {
      s.cloth('#3a2024', '#8a4a34', 0, 60, 700, 0.6);
      yield;
      yield* spread(s, 6, (x, i) => s.cog(x, s.floor - 90 - (i % 2) * 60, 90 + s.rnd() * 60, 16, i % 2 ? '#9a6e3c' : '#7e6a5c', s.rnd()));
    },
    *near(s) {
      ground(s, '#54363a');
      const { W, floor, top } = s;
      yield* spread(s, 7, (x) => {
        s.rect('#a0704c', x - 17, top - 90, 34, floor - top + 130, { shade: 7 });
        for (const q of [-1, 1]) s.b.limb(s.mat('#a0704c'), [x + q * 10, top + 70, 16, x + q * 84, top - 20, 16], { shade: 5 });
      }, 0.2);
      for (const u of [-0.33, 0.06, 0.36]) {
        // A drum and its rope
        s.shape('#b9824e', [u * W - 90, floor - 118, u * W - 90, floor - 118, u * W + 90, floor - 118, u * W + 90, floor - 118, u * W + 94, floor - 40, u * W + 90, floor + 18, u * W + 90, floor + 18, u * W - 90, floor + 18, u * W - 90, floor + 18, u * W - 94, floor - 40], { shade: 14 });
        for (let i = 0; i < 9; i++) s.pen([u * W - 66 + i * 16, floor - 116, u * W - 62 + i * 16, floor - 50, u * W - 66 + i * 16, floor + 14], 9, 0.7, '#e6cf9c');
        s.pen([u * W, floor - 116, u * W + 8, top - 60], 7, 0.9, '#e6cf9c');
        yield;
      }
      for (const u of [-0.46, -0.16, 0.2, 0.46]) s.bucket(u * W, floor + 20, 0.85, '#c4483a', 'SABLE');
    },
  },

  /* 9. The wall where the ropes come down. */
  pw_c64_sacs: {
    gel: G('#1a1c28', '#d8b88c', '#0f101a', '#e4d6c0', '#8f8478', '#c4bcb0'),
    finish: 'boards',
    floor: 10,
    top: 2,
    *back(s) {
      s.cloth('#5a4e58', '#a07c6c', 0, 40, 700, 0.6);
      yield;
      for (let x = -s.W / 2; x < s.W / 2; x += 34) {
        s.pen([x, -s.H / 2, x + 2, 0, x, s.H / 2], 6, 0.75, x % 3 ? '#c9ad7c' : '#a88a62');
        if (Math.abs(x) % 102 < 34) s.rect('#7a7c84', x - 13, -200 + s.rnd() * 340, 26, 90 + s.rnd() * 60, { shade: 5 });
        if (x % 5 === 0) yield;
      }
    },
    *near(s) {
      ground(s, '#5a4a48');
      const { W, floor, top } = s;
      // The rail, with the lines tied off and coiled.
      s.rect('#8f6a48', -W / 2 - 10, floor - 150, W + 20, 24, { shade: 5 });
      s.rect('#8f6a48', -W / 2 - 10, floor - 60, W + 20, 20, { shade: 5 });
      yield;
      for (let i = 0; i < W / 76; i++) {
        const x = -W / 2 + 30 + i * 76;
        s.pen([x, top - 60, x + 4, floor - 240, x, floor - 140], 6, 0.9, '#d8c090');
        s.b.limb(s.mat('#c99a5a'), [x, floor - 168, 11, x + 1, floor - 112, 9], { shade: 3 });
        if (s.rnd() < 0.75) {
          for (let k = 0; k < 4; k++) s.pen([x - 14 + k, floor - 138, x - 19 + k * 2, floor - 92, x + k * 2, floor - 68 - k * 3, x + 17 - k * 2, floor - 92, x + 12 - k, floor - 138], 6, 0.95, k % 2 ? '#c9ad7c' : '#e6d2a0');
        }
        if (i % 6 === 2) {
          s.rect('#efe3c6', x - 24, floor - 214, 48, 28, { shade: 2, far: 0.4 });
          s.g.fillStyle = s.ink(0.85);
          s.g.font = '700 20px "League Gothic", sans-serif';
          s.g.textAlign = 'center';
          s.g.fillText(['LUNE', 'FORÊT', 'MER', 'COUR', 'JARDIN'][Math.floor(i / 6) % 5], x, floor - 192);
        }
        if (i % 4 === 0) yield;
      }
    },
  },

  /* 10. The roofs, and a leak that is not painted. */
  pw_c58_echelle: {
    gel: G('#141a34', '#c8c0e0', '#0b0f22', '#e2d8d4', '#8c8496', '#bcb8c8'),
    finish: 'tiles',
    floor: 25,
    top: 2,
    *back(s) {
      s.cloth('#1a2450', '#7a78a8', 60, -140, 700, 0.75);
      yield;
      s.moon(150, s.top + 170, 84);
      s.cloud(-190, s.top + 210, 1);
      s.star(-60, s.top + 90, 16);
      s.star(300, s.top + 330, 18);
      s.star(-320, s.top + 100, 20);
      yield;
      for (const [k, c] of [[0.42, '#7c7ea8'], [0.62, '#666a98'], [0.84, '#545884']] as const) {
        s.roofs(s.top + (s.floor - s.top) * k, c, 190, 150, { lit: 0.5 });
        yield;
      }
    },
    *near(s) {
      const { W, floor, top } = s;
      s.roofs(top + (floor - top) * 0.66, '#7d7196', 320, 230, { lit: 0.8 });
      yield;
      s.roofs(floor - 40, '#6a5f84', 380, 260, { lit: 0.8 });
      yield;
      s.ladder(-0.02 * W, floor + 10, 420, 60);
      // A cat that is only an outline
      const x = 0.2 * W;
      const y = top + (floor - top) * 0.66 - 236;
      s.shape('#2c2740', [x - 40, y + 30, x - 46, y - 6, x - 28, y - 34, x - 34, y - 66, x - 30, y - 88, x - 16, y - 74, x + 2, y - 74, x + 14, y - 88, x + 18, y - 62, x + 10, y - 40, x + 26, y - 8, x + 24, y + 30], { shade: 0 });
      for (const q of [-18, 2]) s.b.dot('#ffe08a', x + q, y - 60, 4, 5);
      yield;
    },
    live({ g, t, floor, W }) {
      // The leak, and Anselme's bucket.
      const x = -0.13 * W;
      pail(g, x, floor + 84);
      const u = (t * 0.8) % 1;
      g.fillStyle = 'rgba(200,226,240,0.9)';
      g.beginPath();
      const y = floor - 660 + u * u * 690;
      g.ellipse(x, y, 3.4, 7 + u * 5, 0, 0, 7);
      g.fill();
      if (u < 0.2) {
        g.strokeStyle = `rgba(200,226,240,${(0.8 * (1 - u * 5)).toFixed(2)})`;
        g.lineWidth = 2.4;
        g.beginPath();
        g.ellipse(x, floor - 34, 8 + u * 70, 3 + u * 16, 0, 0, 7);
        g.stroke();
      }
    },
  },

  /* 11. A corridor for a comedy with doors. */
  pw_c59_battantes: {
    gel: G('#2a1626', '#ffbf80', '#1a0c18', '#f2ddc2', '#b08672', '#e0c4b4'),
    finish: 'paper',
    floor: 11,
    top: 6,
    *back(s) {
      const { W, H, g } = s;
      s.cloth('#8a4a58', '#a45c5c', 0, 20, 800, 0.4);
      for (let x = -W / 2; x < W / 2; x += 58) {
        g.fillStyle = rgba(s.col('#e6b08c'), 0.42);
        g.fillRect(x, -H / 2, 24, H);
        for (let y = -H / 2 + 30; y < H / 2; y += 62) s.b.blob(s.mat('#f0c89a', 0.1), [x + 34, y, x + 41, y - 13, x + 48, y, x + 41, y + 13], { shade: 0, line: 0.5 });
        if (x % 4 === 0) yield;
      }
      yield;
    },
    *near(s) {
      ground(s, '#6d3c48');
      const { W, floor } = s;
      s.rect('#8a5046', -W / 2 - 10, floor - 74, W + 20, 90, { shade: 6, flat: true });
      s.rect('#d9a878', -W / 2 - 10, floor - 86, W + 20, 13, { shade: 3, flat: true });
      yield;
      const cs = ['#5f8f86', '#d0a24e', '#7c6aa6', '#c96a55', '#6a86a8', '#a87a4e'];
      yield* spread(s, 6, (x, i) => {
        s.door(x, floor + 8, 112, 262, cs[i % 6], String(11 + i), i === 1 || i === 4);
        s.sconce(x + W / 12, floor - 190);
      }, 0);
    },
  },

  /* 12. The palace, from the street. */
  pw_c60_facade: {
    gel: G('#1c2038', '#ffd9a4', '#10142a', '#efe2ca', '#a8947e', '#d4c8bc'),
    finish: 'stone',
    floor: 16,
    top: 2,
    *back(s) {
      s.cloth('#2c3a68', '#c08a84', -80, 90, 800, 0.8);
      yield;
      s.moon(-260, s.top + 120, 56);
      yield;
      // Domes and towers of a town for opera.
      for (const [x, w, h, c] of [[-420, 150, 230, '#8a7ea0'], [-230, 110, 320, '#9a86a0'], [-60, 190, 250, '#8a7ea0'], [180, 120, 360, '#a08c9c'], [340, 180, 260, '#8a7ea0']] as const) {
        s.rect(c, x, s.floor - h, w, h + 100, { shade: 12 });
        s.shape(c, [x - 8, s.floor - h, x, s.floor - h - w * 0.4, x + w / 2, s.floor - h - w * 0.66, x + w, s.floor - h - w * 0.4, x + w + 8, s.floor - h], { shade: 14 });
        s.b.limb(s.mat('#d9a441'), [x + w / 2, s.floor - h - w * 0.62, 6, x + w / 2, s.floor - h - w * 0.62 - 44, 3], { shade: 1 });
        for (let i = 0; i < 3; i++) s.window(x + w * (0.25 + i * 0.25), s.floor - h + 40, 18, 46, s.rnd() < 0.6);
        yield;
      }
    },
    *near(s) {
      ground(s, '#6c5c62');
      const { W, floor } = s;
      const h = 380;
      s.rect('#d6c0a2', -W * 0.46, floor - h, W * 0.92, h + 30, { shade: 12 });
      yield;
      for (let i = 0; i < 6; i++) {
        const x = -W * 0.38 + (i * W * 0.76) / 5;
        if (i === 2 || i === 3) s.door(x, floor + 8, 110, 250, '#5f7f8c', undefined, i === 3);
        else s.window(x, floor - 210, 84, 160, i % 2 === 0, '#6f8f86');
        yield;
      }
      for (let i = 0; i < 7; i++) {
        s.column(-W * 0.45 + (i * W * 0.9) / 6, floor + 6, 48, h - 40);
        yield;
      }
      s.rect('#e6d8bc', -W * 0.48, floor - h - 60, W * 0.96, 46, { shade: 8 });
      s.balustrade(-W * 0.48, floor - h - 56, W * 0.96, 78);
      yield;
      s.board('#e6d8bc', [-W * 0.18, floor - h - 132, 0, floor - h - 250, W * 0.18, floor - h - 132], { shade: 10 });
      s.clock(0, floor - h + 172, 0.01);
      s.b.egg(s.mat('#f6ead0'), 0, floor - h - 176, 34, 34, 0, { shade: 5 });
      s.pen([0, floor - h - 176, -12, floor - h - 192], 5, 0.9);
      s.pen([0, floor - h - 176, 8, floor - h - 200], 4, 0.9);
      for (const u of [-0.4, 0.4]) s.streetLamp(u * W, floor + 20, 250);
    },
  },

  /* 13. The store. Masks, hats, and long things under covers (see ../store). */
  pw_c61_magasin: {
    gel: G('#1e1620', '#d8a878', '#140c14', '#e0ccb0', '#8c725e', '#c4aea0'),
    finish: 'panel',
    floor: 10,
    top: 2,
    *back(s) {
      s.cloth('#5a4048', '#8a5f54', 0, 60, 660, 0.55);
      yield;
      for (let x = -s.W / 2 - 10; x < s.W / 2; x += 190) {
        s.rect('#7a5846', x, s.floor - 380, 180, 440, { shade: 8 });
        for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) {
          const c = ['#b9836a', '#7c8c96', '#c9a464', '#8a7a9c', '#a86a62'][Math.floor(s.rnd() * 5)];
          s.rect(c, x + 12 + k * 54, s.floor - 366 + r * 92 + 26, 48, 52, { flat: true, shade: 4, line: 0.7 });
          s.rect('#efe3c6', x + 24 + k * 54, s.floor - 366 + r * 92 + 44, 24, 13, { flat: true, shade: 1, line: 0.5 });
        }
        yield;
      }
    },
    *near(s) {
      ground(s, '#4a3436');
      const { W, floor, top } = s;
      for (const [u, d, z, q, c] of [[-0.45, 60, 0.8, 1, '#efe0c4'], [-0.4, 118, 0.62, 0, '#e0a06a'], [0.43, 70, 0.8, 0, '#efe0c4'], [0.48, 130, 0.6, 1, '#9ab0a0']] as const) s.mask(u * W, top + d, z, q === 1, c);
      yield;
      s.crate(-0.36 * W, floor + 22, 150, 90, 'PERRUQUES');
      s.crate(-0.36 * W + 18, floor - 70, 110, 64, 'BARBES');
      yield;
      s.crate(0.3 * W, floor + 22, 170, 96, 'ACTE II');
      // A hat stand
      const x = -0.12 * W;
      s.b.limb(s.mat('#8a5b3c'), [x, floor + 20, 12, x, floor - 210, 9], { shade: 3 });
      for (const q of [-1, 1]) s.pen([x, floor - 180, x + q * 34, floor - 196, x + q * 40, floor - 224], 7, 0.95, '#8a5b3c');
      s.shape('#3f3a52', [x - 64, floor - 214, x - 20, floor - 214, x - 24, floor - 262, x - 58, floor - 262], { shade: 6 });
      s.b.limb(s.mat('#3f3a52'), [x - 80, floor - 214, 9, x - 4, floor - 214, 9], { shade: 2 });
      s.shape('#c96a55', [x + 10, floor - 218, x + 14, floor - 252, x + 42, floor - 262, x + 66, floor - 246, x + 72, floor - 218], { shade: 6 });
      yield;
    },
  },

  /* 14. Every set of the chapter, stacked against the wall for the night. */
  pw_c62_noir: {
    gel: G('#120c18', '#c46a48', '#0a060e', '#d8c8b8', '#7c6c6c', '#b4a49c'),
    finish: 'iron',
    floor: 10,
    top: 3,
    *back(s) {
      s.cloth('#3c2636', '#8a4a40', 0, 60, 800, 0.6);
      yield;
      yield* spread(s, 9, (x, i) => {
        const c = ['#7fae9a', '#d9a27c', '#6d86a8', '#a88a6a'][i % 4];
        s.board(c, [x - 90, s.floor - 330, x + 110, s.floor - 350, x + 130, s.floor + 60, x - 76, s.floor + 60], { shade: 12 });
        if (i % 4 === 0) s.topiary(x + 16, s.floor + 40, 0.6, 3);
        else if (i % 4 === 1) s.window(x + 14, s.floor - 240, 46, 80, false, '#5f8f86');
        else if (i % 4 === 2) s.b.egg(s.mat('#f6e6b8'), x + 20, s.floor - 230, 40, 40, 0, { shade: 8 });
        else for (let k = 0; k < 4; k++) s.pen([x - 60, s.floor - 290 + k * 60, x + 110, s.floor - 300 + k * 60], 6, 0.5);
      });
    },
    *near(s) {
      ground(s, '#38282e');
      const { W, floor, top } = s;
      yield* spread(s, 8, (x, i) => {
        // An emergency lamp in its cage
        s.glow(x, top + 80, 260, '255,110,64', 0.5);
        s.b.egg(s.mat('#ff8a5a'), x, top + 82, 17, 21, 0, { shade: 3 });
        s.board('#4a4850', [x - 28, top + 62, x + 28, top + 62, x + 16, top + 36, x - 16, top + 36], { shade: 4 });
        s.pen([x - 24, top + 62, x - 22, top + 92, x, top + 112, x + 22, top + 92, x + 24, top + 62], 5, 0.95);
        s.pen([x, top + 62, x, top + 112], 4, 0.9);
        s.pen([x, top + 36, x + 2, top - 60], 6, 0.9);
        if (i % 2) s.rect('#5a4a50', x + 60, floor - 320, 46, 360, { shade: 7 });
        else s.ladder(x + 40, floor + 20, 330, 26, '#8a7460');
      }, 0.2);
    },
  },

  /* 15. The last scene: a staircase of lamps, for whoever is left standing. */
  pw_c63_salut: {
    gel: G('#1c1230', '#ffd690', '#120a22', '#f2e2c4', '#a88a7c', '#dccabc'),
    finish: 'boards',
    floor: 13,
    top: 2,
    *back(s) {
      s.cloth('#3a2458', '#a85c6a', 0, 60, 760, 0.85);
      yield;
      // The rays of a sun made of planks
      const { g, floor } = s;
      for (let i = 0; i < 15; i++) {
        const a = -Math.PI + (i / 14) * Math.PI;
        const b = a + 0.12;
        g.fillStyle = rgba(s.col(i % 2 ? '#f0b85a' : '#e08a5a'), 0.75);
        g.beginPath();
        g.moveTo(Math.cos(a) * 120, floor - 30 + Math.sin(a) * 120);
        g.lineTo(Math.cos(a) * 900, floor - 30 + Math.sin(a) * 900);
        g.lineTo(Math.cos(b) * 900, floor - 30 + Math.sin(b) * 900);
        g.lineTo(Math.cos(b) * 120, floor - 30 + Math.sin(b) * 120);
        g.fill();
      }
      yield;
      s.glow(0, floor - 30, 420, '255,214,140', 0.7);
      const p: number[] = [];
      for (let i = 0; i <= 30; i++) p.push(Math.cos(Math.PI + (i / 30) * Math.PI) * 150, floor - 30 + Math.sin(Math.PI + (i / 30) * Math.PI) * 150);
      s.board('#f4c65a', p, { shade: 18 });
      yield;
      for (const [x, d, r] of [[-400, 70, 28], [-250, 130, 18], [-140, 50, 22], [150, 60, 24], [270, 130, 18], [420, 80, 28]]) s.star(x, s.top + d, r);
    },
    *near(s) {
      ground(s, '#6a3c50');
      const { W, floor, top } = s;
      const n = 7;
      for (let i = n; i > 0; i--) {
        const w = 300 + i * 120;
        const y = floor - (n - i) * 40;
        s.rect(i % 2 ? '#d9a86a' : '#e6c08a', -w / 2, y - 40, w, 60 + (n - i) * 40, { shade: 5, far: 0.4 });
        for (let x = -w / 2 + 24; x < w / 2; x += 46) {
          s.glow(x, y - 20, 34, '255,220,150', 0.5);
          s.b.egg(s.mat('#fff0c0', -0.2), x, y - 20, 6.4, 6.4, 0, { shade: 0, line: 0.7 });
        }
        yield;
      }
      for (const [x, w, lean] of [[-W / 2 - 40, 380, -220], [W / 2 - 340, 380, 220]]) {
        s.drape(VELVET, x, top - 30, w, floor - top + 60, lean, { fringe: '#d9a441', tie: 0.62 });
        yield;
      }
      s.pelmet(VELVET, -W / 2 - 40, top, W + 80, Math.round(W / 320), 100);
    },
  },
};
export const sceneOf = (roomId: string): SetScene | null => SCENES[roomId] ?? null;

/* ------------------------------------------------------------------ what moves */

let rows: HTMLCanvasElement[] | null = null;
/** Three rows of the sea, each a sheet two wide that repeats every 190 px. */
function sea(): HTMLCanvasElement[] {
  if (rows) return rows;
  const gel = SCENES.pw_c56_vol.gel;
  rows = ['#4f8296', '#3d6c86', '#2e5674'].map((c, i) => {
    const cv = document.createElement('canvas');
    cv.width = 190 * 8 + 2;
    cv.height = 640;
    const g = cv.getContext('2d')!;
    g.scale(2, 2);
    g.beginPath();
    g.rect(0, 0, 761, 320);
    g.clip();
    g.translate(380, 0);
    new Shop(g, gel, 760, 320, 0, 0, 0.12 + (2 - i) * 0.08, 5 + i).wave(80, c, 190, 58, 0, 300);
    return cv;
  });
  return rows;
}

let ship: HTMLCanvasElement | null = null;
function boat(g: Ctx, x: number, y: number, a: number): void {
  if (!ship) {
    ship = document.createElement('canvas');
    ship.width = 720;
    ship.height = 720;
    const c = ship.getContext('2d')!;
    c.scale(2, 2);
    c.translate(180, 290);
    const s = new Shop(c, SCENES.pw_c56_vol.gel, 360, 360, 0, 0, 0.2, 3);
    s.b.limb(s.mat('#8a5b3c'), [6, 0, 12, 2, -250, 7], { shade: 3 });
    s.shape('#f0e4cc', [14, -240, 60, -190, 110, -90, 116, -40, 116, -40, 60, -30, 12, -34, 12, -34], { shade: 12 });
    s.shape('#d9745a', [-6, -226, -40, -150, -84, -46, -84, -46, -40, -36, -6, -38, -6, -38], { shade: 10 });
    for (const q of [[20, -190, 60, -150, 92, -90], [18, -130, 60, -96, 108, -70]]) s.pen(q, 4, 0.4);
    s.shape('#a8704a', [-150, -30, -150, -30, -60, -16, 60, -16, 160, -40, 160, -40, 132, 20, 96, 56, -90, 56, -128, 20], { shade: 14 });
    for (const q of [2, 22, 40]) s.pen([-134, q - 6, 0, q + 6, 134, q - 12], 4, 0.5);
    s.board('#e0b24a', [2, -250, 46, -262, 2, -276], { shade: 3 });
    // Its crew is a bucket.
    s.bucket(-70, -14, 0.7, '#8fa0a8');
  }
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.drawImage(ship, -180, -290, 360, 360);
  g.restore();
}

let beast: HTMLCanvasElement | null = null;
/** A whale on a stick. It is made of sixteen boards and one good eye. */
function whale(g: Ctx, x: number, y: number, a: number, left: boolean, t: number): void {
  if (!beast) {
    beast = document.createElement('canvas');
    beast.width = 1240;
    beast.height = 760;
    const c = beast.getContext('2d')!;
    c.scale(2, 2);
    c.translate(330, 210);
    const s = new Shop(c, SCENES.pw_c65_tempete.gel, 620, 380, 0, 0, 0.16, 9);
    // Tail, body, belly, fin.
    s.shape('#93b2bd', [-190, 6, -250, -34, -296, -104, -296, -104, -262, -96, -246, -74, -232, -108, -200, -126, -200, -126, -206, -70, -176, -28], { shade: 10 });
    s.shape('#b4d0d6', [-214, 16, -150, -46, -40, -92, 90, -98, 196, -64, 246, 0, 236, 60, 160, 110, 10, 122, -120, 84], { shade: 22 });
    s.shape('#e4e0d0', [236, 34, 200, 60, 90, 70, -40, 60, -40, 60, 0, 112, 90, 116, 178, 98, 230, 60], { shade: 9 });
    for (let i = 0; i < 7; i++) s.pen([204 - i * 34, 62 + (i % 2) * 2, 192 - i * 34, 88, 170 - i * 34, 106], 4, 0.55);
    s.pen([240, 30, 190, 44, 140, 34], 6, 0.9);
    for (const [px, py] of [[-120, -34], [-40, -72], [60, -84], [150, -66], [-150, 30], [-60, 10]]) s.b.dot('#4b6a7a', px, py, 5);
    s.pen([-30, -88, -44, 0, -30, 84], 4, 0.35);
    s.pen([92, -96, 84, -30, 98, 20], 4, 0.35);
    s.shape('#7d9fac', [30, 74, 66, 84, 60, 132, 22, 160, 22, 160, 16, 110], { shade: 8 });
    s.board('#f6efdc', [150, -22, 164, -36, 186, -36, 200, -22, 196, 2, 176, 10, 154, 2], { shade: 0 });
  }
  g.save();
  g.translate(x, y);
  g.scale(left ? -1 : 1, 1);
  g.rotate(a);
  // The stick somebody holds, below.
  g.fillStyle = '#5a4436';
  g.fillRect(6, 60, 14, 300);
  g.drawImage(beast, -330, -210, 620, 380);
  g.fillStyle = '#1b1418';
  g.beginPath();
  g.ellipse(176 + Math.sin(t * 0.6) * 9, -12 + Math.cos(t * 0.43) * 5, 8, 9.5, 0, 0, 7);
  g.fill();
  // Its spout: strips of silk in front of a fan.
  g.strokeStyle = 'rgba(214,236,240,0.85)';
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.beginPath();
  for (let i = -2; i <= 2; i++) {
    const w = Math.sin(t * 9 + i * 1.7) * 7;
    g.moveTo(62 + i * 3, -100);
    g.quadraticCurveTo(62 + i * 10, -150, 62 + i * 26 + w, -164 + Math.abs(i) * 16);
  }
  g.stroke();
  g.restore();
}

let tub: HTMLCanvasElement | null = null;
/** A bucket, and the bucket under the bucket. */
function pail(g: Ctx, x: number, y: number): void {
  if (!tub) {
    tub = document.createElement('canvas');
    tub.width = 320;
    tub.height = 320;
    const c = tub.getContext('2d')!;
    c.scale(2, 2);
    c.translate(80, 140);
    const s = new Shop(c, SCENES.pw_c58_echelle.gel, 160, 160, 0, 0, 0.1, 4);
    s.bucket(0, 0, 0.95, '#6f8a94');
    s.bucket(2, -38, 0.75, '#c4483a');
  }
  g.drawImage(tub, x - 80, y - 140, 160, 160);
}
