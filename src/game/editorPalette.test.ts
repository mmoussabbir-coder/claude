import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK_GROUPS, findBlocks, itemsOf } from '../components/editor/blockGroups';
import { PALETTE_ITEMS } from './types';

test('every block stands once in the palette, under its own tab', () => {
  const shown = BLOCK_GROUPS.flatMap((g) => itemsOf(g).map((i) => ({ i, g })));
  assert.deepEqual(shown.map((x) => x.i.id).sort(), PALETTE_ITEMS.map((i) => i.id).sort());
  for (const { i, g } of shown) assert.equal(i.category, g.category, i.id);
  assert.equal(BLOCK_GROUPS.reduce((n, g) => n + Object.keys(g.blocks).length, 0), PALETTE_ITEMS.length);
});

test('the search forgives accents and capitals, and names come first', () => {
  assert.equal(findBlocks('ETOILE')[0].id, 'tile_star');
  assert.equal(findBlocks('cle')[0].id, 'ent_key');
  assert.ok(findBlocks('grappin').some((i) => i.id === 'ent_grapple_node'));
  assert.deepEqual(findBlocks('  '), []);
  assert.deepEqual(findBlocks('zzz'), []);
});
