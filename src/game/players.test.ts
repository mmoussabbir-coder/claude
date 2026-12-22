import assert from 'node:assert/strict';
import test from 'node:test';
import { CHAPTERS } from './renderer/affiche/ink';
import { PAGES } from './renderer/encre/ink';
import { GELS } from './renderer/theatre/gels';
import { beyondEdge, castOf, lumOf, PLAYER_COLOURS, PLAYER_INKS, spreadLabels } from './renderer/players';

type Rgb = [number, number, number];
const linear = (hex: string): Rgb =>
  [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
/** How the three kinds of colour blindness see (Machado 2009, full strength). */
const EYES: Record<string, number[][]> = {
  usual: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const oklab = ([r, g, b]: Rgb): Rgb => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const seen = (hex: string, eye: number[][]): Rgb => {
  const c = linear(hex);
  return oklab(eye.map((q) => Math.max(0, Math.min(1, q[0] * c[0] + q[1] * c[1] + q[2] * c[2]))) as Rgb);
};
const far = (a: string, b: string, eye = EYES.usual): number => {
  const [p, q] = [seen(a, eye), seen(b, eye)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};
const contrast = (a: string, b: string): number => (Math.max(lumOf(a), lumOf(b)) + 0.05) / (Math.min(lumOf(a), lumOf(b)) + 0.05);

const LOOKS = ['theatre', 'affiche', 'encre'] as const;
/** What the contour of a player is made of: ink, and paper round it. */
const EDGE = { theatre: ['#17151a', '#fff1c4'], affiche: ['#15100f', '#ffffff'], encre: ['#16110f', '#fffdf3'] };
const DANGER = { theatre: '#c8281f', affiche: '#ff3a1d', encre: '#d9261c' };
const eight = (from = 0) => Array.from({ length: 8 }, (_, slot) => ({ slot, colorHex: PLAYER_COLOURS[(slot + from) % 10].hex }));

test('eight players: eight numbers, eight shapes, eight inks', () => {
  for (const look of LOOKS) for (let from = 0; from < 10; from++) {
    const cast = [...castOf(look, eight(from)).values()];
    assert.equal(new Set(cast.map((m) => m.n)).size, 8);
    assert.equal(new Set(cast.map((m) => m.slot % 8)).size, 8);
    assert.equal(new Set(cast.map((m) => m.ink)).size, 8);
  }
});

test('the inks of a look stay apart, for colour-blind eyes too', () => {
  for (const look of LOOKS) for (const [name, eye] of Object.entries(EYES)) {
    const inks = PLAYER_INKS[look];
    for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) {
      const d = far(inks[i], inks[j], eye);
      assert.ok(d > 0.1, `${look}: ${PLAYER_COLOURS[i].label} and ${PLAYER_COLOURS[j].label} are ${d.toFixed(3)} apart (${name})`);
    }
  }
});

test('nobody wears the red that kills', () => {
  for (const look of LOOKS) for (const [i, ink] of PLAYER_INKS[look].entries()) assert.ok(far(ink, DANGER[look]) > 0.09, `${look}: ${PLAYER_COLOURS[i].label}`);
});

test('the number reads on its ink', () => {
  for (const look of LOOKS) for (let from = 0; from < 10; from += 5) for (const m of castOf(look, eight(from)).values()) assert.ok(contrast(m.ink, m.on) >= 3, `${look} ${m.n} on ${m.ink}: ${contrast(m.ink, m.on).toFixed(2)}`);
});

test('every player stands out from the ground of every chapter', () => {
  const grounds = {
    theatre: Object.values(GELS).flatMap((g) => [g.skyGlow, g.flats[0], g.card]),
    affiche: Object.values(CHAPTERS).flatMap((k) => [k.stock, k.a, k.b]),
    encre: Object.values(PAGES).map((p) => p.paper),
  };
  for (const look of LOOKS) for (const ground of grounds[look]) for (const ink of PLAYER_INKS[look]) {
    // Either her colour or the line round it: one of them always cuts her out.
    const best = Math.max(contrast(ink, ground), ...EDGE[look].map((e) => contrast(e, ground)));
    assert.ok(best >= 3, `${look}: ${ink} on ${ground} ${best.toFixed(2)}`);
  }
});

test('two who picked the same colour do not end up alike', () => {
  for (const look of LOOKS) {
    const cast = castOf(look, Array.from({ length: 8 }, (_, slot) => ({ slot, colorHex: '#4f8cff' })));
    assert.equal(new Set([...cast.values()].map((m) => m.ink)).size, 8);
    assert.equal(cast.get(0)!.ink, PLAYER_INKS[look][5], 'the first keeps her blue');
    // Somebody whose colour nobody else wants always has it.
    const mixed = castOf(look, [{ slot: 0, colorHex: '#4f8cff' }, { slot: 1, colorHex: '#4f8cff' }, { slot: 2, colorHex: '#b366ff' }]);
    assert.equal(mixed.get(2)!.ink, PLAYER_INKS[look][6]);
  }
});

test('the first look keeps the colours of the lobby', () => {
  for (const [slot, m] of castOf('neon', eight())) assert.equal(m.ink, PLAYER_COLOURS[slot].hex);
});

test('signs over a crowd never cover one another', () => {
  const heads = Array.from({ length: 8 }, (_, i) => ({ x: 400 + i * 10, y: 300, w: 27, up: -1 as const }));
  const at = spreadLabels(heads).map((o) => o.x);
  for (let i = 1; i < 8; i++) assert.ok(at[i] - at[i - 1] >= 27);
  // Against the edge of the view the whole line is pushed inside.
  const edge = spreadLabels(heads, 3, 34, heads[0].x, Infinity);
  assert.ok(edge[0].x - 27 / 2 >= heads[0].x);
  const apart = spreadLabels([{ x: 0, y: 0, w: 27, up: -1 }, { x: 200, y: 0, w: 27, up: -1 }]);
  assert.deepEqual(apart, [{ x: 0, crowded: false }, { x: 200, crowded: false }]);
});

test('a sign at the edge points at who left the view', () => {
  assert.equal(beyondEdge(600, 300, 1280, 720), null);
  const e = beyondEdge(2000, 300, 1280, 720)!;
  assert.ok(e.x < 1280 && e.x > 1200 && Math.abs(e.a) < 0.01);
  assert.ok(beyondEdge(600, -400, 1280, 720, 34, 78)!.y === 78);
});
