import assert from 'node:assert/strict';
import test from 'node:test';
import { campaignStyle, GAME_STYLES, styleOfRoom, withStyle } from './style';
import { createEmptyLevel, parseLevelJson, serializeLevelJson } from './levelSchema';
import { decodeSharedLevel, encodeLevelForShare } from './shareCode';
import { createProtocolWorld } from './worlds/protocolWorld';

test('every campaign room has the look of its part of the story, in order', () => {
  const worn = createProtocolWorld().rooms.map((r) => campaignStyle(r.level.id));
  assert.ok(worn.every(Boolean));
  assert.deepEqual(worn.filter((s, i) => s !== worn[i - 1]), ['theatre', 'affiche', 'encre']);
});

test('a room keeps the look chosen for it, and forgets it when it goes back to its own', () => {
  const room = { id: 'pw_c1_eveil' };
  assert.equal(styleOfRoom(withStyle(room, 'encre')), 'encre');
  assert.equal('style' in withStyle(withStyle(room, 'encre'), 'theatre'), false);
  assert.equal(styleOfRoom({ id: 'custom_x' }), 'neon', 'worlds made before the looks do not change');
});

test('the look survives a file and a share code', () => {
  for (const style of GAME_STYLES) {
    const level = { ...createEmptyLevel('Essai'), style };
    const file = parseLevelJson(serializeLevelJson(level));
    assert.ok(file.ok && file.level.style === style);
    const sent = encodeLevelForShare(level, { code: 'ABC234', ownerUid: 'u', authorName: 'a', visibility: 'public' });
    assert.equal('style' in sent, false, 'the online rules refuse a field they do not know');
    const got = decodeSharedLevel(sent as unknown as Record<string, unknown>);
    assert.ok(got.ok && got.level.style === style && got.level.entities.length === level.entities.length);
  }
});
