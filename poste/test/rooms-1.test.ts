import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS, WORDS } from '../src/rooms/index.ts';
import { EPILOGUE, SCENES } from '../src/play/story.ts';
import { prove } from './prove.ts';
prove('1-1', '1-2', '1-3', '1-5', '3-1');
test('every thought and every scene belongs to a room, in both languages', () => { for (const w of WORDS) assert.ok(ROOMS.some((r) => r.id === w.room)); for (const s of SCENES) { assert.ok(ROOMS.some((r) => r.id === s.room)); for (const l of [...s.lines, ...EPILOGUE]) assert.ok(l.fr && l.en); } });
