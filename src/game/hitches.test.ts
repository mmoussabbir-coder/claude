import assert from 'node:assert/strict';
import test from 'node:test';
import { Fluidity, rememberedLevel, rememberLevel } from './fluidity';
import { doing, hitches, hitchText, noteFrame } from './hitches';
import { forgetOld, letGo } from './renderer/memory';

test('only the stops felt in play are written down, with what was being done', () => {
  noteFrame(17, 5, 'a', true);
  doing('sauvegarde');
  noteFrame(600, 20, 'a', false);
  assert.equal(hitches().length, 0, 'a pause is not a stop');
  doing('affiche');
  noteFrame(700, 640, 'b', true);
  noteFrame(300, 3, 'c', true);
  assert.deepEqual(hitches().map((h) => [h.room, h.ms, h.own, h.doing]), [['c', 300, 3, ''], ['b', 700, 640, 'affiche']]);
  assert.match(hitchText(), /700 ms \(jeu 640 ms\) {2}b {2}affiche/);
  for (let i = 0; i < 40; i++) noteFrame(200, 1, 'd', true);
  assert.ok(hitches().length <= 14);
});

test('pictures not used for a while are given back, the oldest first', () => {
  const pic = () => ({ width: 500, height: 400 }) as unknown as HTMLCanvasElement;
  const map = new Map([1, 2, 3, 4].map((n) => [String(n), { used: n * 1000, img: pic() }]));
  const all = [...map.values()];
  forgetOld(map, 2, 1500, 10000, (b) => letGo(b.img));
  assert.deepEqual([...map.keys()], ['3', '4']);
  assert.deepEqual(all.map((b) => b.img.width), [1, 1, 500, 500]);
  // What is on the screen is kept, however many there are.
  forgetOld(map, 0, 1500, 4100, (b) => letGo(b.img));
  assert.ok(map.has('3') && map.has('4'));
});

test('the fineness found for a computer is kept from one game to the next', () => {
  const kept = new Map<string, string>();
  (globalThis as unknown as { localStorage: unknown }).localStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) };
  assert.equal(rememberedLevel(), 0);
  rememberLevel(2);
  assert.equal(new Fluidity(rememberedLevel()).level, 2);
  kept.set('gravity_protocol_fineness_v2', JSON.stringify({ level: 1, at: Date.now() - 20 * 86400e3 }));
  assert.equal(rememberedLevel(), 0, 'looked for again after two weeks');
  kept.set('gravity_protocol_fineness_v2', '{broken');
  assert.equal(rememberedLevel(), 0);
});
