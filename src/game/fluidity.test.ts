import assert from 'node:assert/strict';
import test from 'node:test';
import { densityFor, FINENESS, Fluidity } from './fluidity';

/** Plays `n` images at the pace of `ms(level)`, making the changes asked for. Returns the levels gone through. */
function play(f: Fluidity, n: number, ms: (level: number, i: number) => number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const to = f.note(ms(f.level, i));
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
