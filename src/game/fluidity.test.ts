import assert from 'node:assert/strict';
import test from 'node:test';
import { drawsWithoutCard, ScreenPace, shortCard } from './machine';
import { densityFor, FINENESS, Fluidity } from './fluidity';

/** Plays `n` images at the pace of `ms(level)`, making the changes asked for. Returns the levels gone through. */
function play(f: Fluidity, n: number, ms: (level: number, i: number) => number, period?: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const to = f.note(ms(f.level, i), period);
    if (to === null) continue;
    f.moved(to);
    out.push(to);
  }
  return out;
}

test('a computer that keeps up keeps the full picture, whatever its screen, even with a hitch now and then', () => {
  for (const ms of [16.7, 8.3, 6.9]) assert.deepEqual(play(new Fluidity(), 6000, (_l, i) => (i % 100 === 0 ? 120 : ms)), []);
});

test('one that cannot keep up gets fewer pixels, step by step, and no more than it needs', () => {
  assert.deepEqual(play(new Fluidity(), 6000, (l) => 26 * FINENESS[l] ** 2), [1]);
  assert.deepEqual(play(new Fluidity(), 6000, (l) => 45 * FINENESS[l] ** 2), [2]);
  assert.deepEqual(play(new Fluidity(), 6000, (l) => 34 - l * 4), [2]);
});

test('images that come late one time in five are seen, even when the average is good', () => {
  assert.deepEqual(play(new Fluidity(), 6000, (l, i) => (!l && i % 5 === 0 ? 33.3 : 16.7)), [1]);
});

test('when something else sets the pace, the full picture comes back and is left alone', () => {
  const f = new Fluidity();
  assert.deepEqual(play(f, 9000, () => 33.3), [2, 0]);
  assert.equal(f.level, 0);
});

test('a slow moment that passes changes nothing, nor does a tab left asleep', () => {
  assert.deepEqual(play(new Fluidity(), 3000, (_l, i) => (i > 700 && i < 850 ? 30 : 16.7)), []);
  assert.deepEqual(play(new Fluidity(), 3000, () => 900), []);
});

test('the picture is never taller than 1440 on auto, and the choices of the player hold', () => {
  assert.equal(densityFor('auto', 0, 1080, 1), 1);
  assert.equal(densityFor('auto', 0, 720, 1.5), 1.5);
  assert.equal(Math.round(densityFor('auto', 0, 1440, 1.5) * 1440), 1440);
  assert.equal(Math.round(densityFor('auto', 0, 2160, 1) * 2160), 1440);
  assert.equal(densityFor('fine', 2, 2160, 2), 1.5);
  assert.equal(densityFor('light', 0, 1080, 1), FINENESS[2]);
});

test('the beat of the screen is found, and never taken from a game that is slow', () => {
  const at = (...ms: number[]) => {
    const s = new ScreenPace();
    for (const m of ms) for (let i = 0; i < 120; i++) s.note(m + (i % 7 === 0 ? m : 0));
    return s.hz;
  };
  assert.equal(at(6.94), 144);
  assert.equal(at(16.7, 33), 60);
  assert.equal(at(33, 6.94), 144);
  assert.equal(at(40), 60);
});

test('on a fast screen the game aims at the pace of the screen, and gives up only a little of the picture for it', () => {
  const p = 1000 / 144;
  assert.deepEqual(play(new Fluidity(), 9000, () => p, p), []);
  assert.deepEqual(play(new Fluidity(), 9000, (l) => (l ? p : p * 2), p), [1]);
  assert.deepEqual(play(new Fluidity(), 9000, (l) => p * (l ? 1.6 : 2), p), [1]);
  assert.deepEqual(play(new Fluidity(), 9000, () => 16.7, p), [1, 0], 'something else holds it at 60: the full picture stays');
});

test('the graphics card is named, and what draws in its place is told apart', () => {
  assert.equal(shortCard('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)'), 'NVIDIA GeForce RTX 3060');
  assert.equal(shortCard('ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)'), 'ANGLE Metal Renderer: Apple M1');
  assert.equal(shortCard('GeForce GTX 980, or similar'), 'GeForce GTX 980');
  assert.ok(drawsWithoutCard(shortCard('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)')));
  assert.ok(drawsWithoutCard(shortCard('ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)')));
  assert.ok(!drawsWithoutCard('NVIDIA GeForce RTX 3060') && !drawsWithoutCard(null));
});
