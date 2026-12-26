import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS, WORDS } from '../src/rooms/index.ts';
import { HOME, NIGHT, SCENES } from '../src/play/story.ts';
test('every thought and every scene belongs to a room, in both languages', () => { for (const w of WORDS) assert.ok(ROOMS.some((r) => r.id === w.room), w.room); for (const s of SCENES) { assert.ok(ROOMS.some((r) => r.id === s.room), s.room); for (const l of s.lines) assert.ok(l.fr && l.en); } for (const l of [...NIGHT, ...HOME.door, ...HOME.rousse, ...HOME.end]) assert.ok(l.fr && l.en); });
test('no two rooms have the same name or the same number', () => { assert.equal(new Set(ROOMS.map((r) => r.id)).size, ROOMS.length); assert.equal(new Set(ROOMS.map((r) => r.name[0])).size, ROOMS.length); });
