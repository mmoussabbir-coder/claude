import assert from 'node:assert/strict';
import test from 'node:test';
import { applyBrushAt } from './editorLogic.ts';
import { createEmptyLevel, parseLevelJson, serializeLevelJson, validateLevel } from './levelSchema.ts';
import {
  MAX_ONLINE_PLAYERS,
  ONLINE_COLOR_HEXES,
  isAllowedColorHex,
  isValidRoomCode,
  normalizeRoomCode,
  sanitizeDisplayName,
} from './onlineProtocol.ts';
import {
  decodeSharedLevel,
  decodeSharedWorld,
  detectShareCodeKind,
  encodeLevelForShare,
  encodeWorldMetadataForShare,
  encodeWorldRoomForShare,
  formatShareCode,
  formatWorldCode,
  generateShareCode,
  isValidShareCode,
  normalizeShareCode,
  stripUndefinedDeep,
} from './shareCode.ts';
import { GameSimulation } from './simulation.ts';
import { PALETTE_ITEMS, TILE_SIZE, TileType } from './types.ts';
import { createStarterWorld } from './worldSchema.ts';

test('share codes exclude ambiguous characters and normalize cleanly', () => {
  for (let i = 0; i < 40; i++) {
    const code = generateShareCode();
    assert.equal(code.length, 6);
    assert.ok(isValidShareCode(code), `generated invalid code: ${code}`);
    assert.doesNotMatch(code, /[0O1I]/);
    assert.equal(formatShareCode(code), `GP-${code}`);
    assert.equal(normalizeShareCode(` gp-${code.toLowerCase()} `), code);
  }
  assert.equal(isValidShareCode('GP-AB23CD'), false);
  assert.equal(isValidShareCode('AB23CD'), true);
  assert.equal(normalizeShareCode('GP-a2b3c4'), 'A2B3C4');
  assert.equal(isValidShareCode('A0B1CI'), false);
  // A code that happens to start with GP or GW stays whole.
  assert.equal(normalizeShareCode('GWFGU3'), 'GWFGU3');
  assert.equal(normalizeShareCode('gp-GWFGU3'), 'GWFGU3');
  assert.equal(formatShareCode('GPAB23'), 'GP-GPAB23');
  assert.equal(detectShareCodeKind('GWFGU3'), 'unknown');
  assert.equal(detectShareCodeKind('GW-ABCD23'), 'world');
  assert.equal(detectShareCodeKind('gp ABCD23'), 'level');
});

test('encodeLevelForShare / decodeSharedLevel round-trip preserves tiles, wires, rotations, entities and abilities', () => {
  const level = createEmptyLevel('Cloud Test Room', 2, 24, 12);
  const initialEntities = level.entities.length;
  level.hint = 'Use the tube wisely';
  level.tiles[5][6] = TileType.PORTAL_A;
  level.wires[5][6] = 2;
  level.rotations![5][6] = 131; // Packed rotation + portal metadata
  level.tiles[4][6] = TileType.TESLA_NODE;
  level.entities.push({
    id: 'ent_1',
    kind: 'crate',
    col: 8,
    row: 9,
    rotation: 1,
    moveDist: 2.5,
    moveSpeed: 1.75,
  });
  level.abilities.doubleJump = true;
  level.abilities.magnet = true;

  const code = 'A2B3C4';
  const payload = encodeLevelForShare(level, {
    code,
    ownerUid: 'uid_test_1',
    authorName: 'NovaPilot',
    visibility: 'public',
  });

  assert.equal(payload.tilesRows.length, level.rows);
  assert.equal(payload.wiresRows.length, level.rows);
  assert.equal(payload.rotationsRows.length, level.rows);
  assert.equal(payload.entities.length, initialEntities + 1);

  const decoded = decodeSharedLevel(payload as unknown as Record<string, unknown>);
  assert.equal(decoded.ok, true);
  if (!decoded.ok) return;
  assert.equal(decoded.level.name, 'Cloud Test Room');
  assert.equal(decoded.level.hint, 'Use the tube wisely');
  assert.equal(decoded.level.zone, 2);
  assert.equal(decoded.level.cols, 24);
  assert.equal(decoded.level.rows, 12);
  assert.equal(decoded.level.tiles[5][6], TileType.PORTAL_A);
  assert.equal(decoded.level.wires[5][6], 2);
  assert.equal(decoded.level.rotations![5][6], 131);
  assert.equal(decoded.level.tiles[4][6], TileType.TESLA_NODE);
  assert.equal(decoded.level.abilities.doubleJump, true);
  assert.equal(decoded.level.abilities.magnet, true);
  assert.equal(decoded.level.entities.length, initialEntities + 1);
  const crate = decoded.level.entities.find((e) => e.id === 'ent_1');
  assert.ok(crate);
  assert.equal(crate.kind, 'crate');
  assert.equal(crate.moveDist, 2.5);
  assert.equal(crate.moveSpeed, 1.75);
});

test('decodeSharedLevel rejects corrupted row grids', () => {
  const res = decodeSharedLevel({ cols: 24, rows: 12, tilesRows: ['0'], wiresRows: [], rotationsRows: [] });
  assert.equal(res.ok, false);
});

test('onlineProtocol keeps 8-player cap and 10 distinct colors', () => {
  assert.equal(MAX_ONLINE_PLAYERS, 8);
  assert.equal(ONLINE_COLOR_HEXES.length, 10);
  assert.equal(new Set(ONLINE_COLOR_HEXES).size, 10);
  for (const hex of ONLINE_COLOR_HEXES) {
    assert.equal(isAllowedColorHex(hex), true);
    assert.equal(isAllowedColorHex(hex.toUpperCase()), true);
  }
  assert.equal(isAllowedColorHex('#123456'), false);
  assert.equal(normalizeRoomCode(' ab-23x '), 'AB23');
  assert.equal(isValidRoomCode('AB23'), true);
  assert.equal(isValidRoomCode('A0O1'), false);
  assert.equal(sanitizeDisplayName('  Hello\u0007World  '), 'HelloWorld');
  assert.equal(sanitizeDisplayName('   ', 'Fallback'), 'Fallback');
});

test('editor spawn_slot auto-assigns P2-P8, survives JSON and cloud share codes, validates, and spawns players accurately', () => {
  const spawnSlotItem = PALETTE_ITEMS.find((p) => p.id === 'ent_spawn_slot')!;
  assert.ok(spawnSlotItem);

  let lvl = createEmptyLevel('MP Arena', 1, 28, 12);
  lvl = applyBrushAt(lvl, 6, 9, spawnSlotItem);
  lvl = applyBrushAt(lvl, 10, 9, spawnSlotItem);
  lvl = applyBrushAt(lvl, 14, 9, spawnSlotItem);

  const slots = lvl.entities
    .filter((e) => e.kind === 'spawn_slot')
    .map((e) => e.playerSlot)
    .sort();
  assert.deepEqual(slots, [2, 3, 4]);

  // JSON round-trip preserves spawn_slot and playerSlot
  const parsed = parseLevelJson(serializeLevelJson(lvl));
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.deepEqual(
    parsed.level.entities
      .filter((e) => e.kind === 'spawn_slot')
      .map((e) => ({ col: e.col, row: e.row, playerSlot: e.playerSlot })),
    [
      { col: 6, row: 9, playerSlot: 2 },
      { col: 10, row: 9, playerSlot: 3 },
      { col: 14, row: 9, playerSlot: 4 },
    ]
  );

  // Cloud share code round-trip preserves spawn_slot
  const encoded = encodeLevelForShare(lvl, {
    code: 'M8K4P2',
    ownerUid: 'uid_mp_1',
    authorName: 'Host',
    visibility: 'public',
  });
  const decoded = decodeSharedLevel(encoded as unknown as Record<string, unknown>);
  assert.equal(decoded.ok, true);
  if (!decoded.ok) return;
  assert.equal(decoded.level.entities.filter((e) => e.kind === 'spawn_slot').length, 3);

  // Validation rejects solid overlap on spawn_slot
  const bad = structuredClone(lvl);
  bad.tiles[9][6] = TileType.SOLID;
  const errs = validateLevel(bad).filter((i) => i.severity === 'error');
  assert.ok(errs.some((e) => e.message.includes('joueur 2')));

  // Simulation spawns P2/P3/P4 directly at their custom pads
  const sim = new GameSimulation(lvl);
  sim.loadLevel(lvl, true, {
    multiplayer: {
      mode: 'race',
      solidPlayers: false,
      slots: [
        { index: 0, colorHex: '#ff4d5a', inputKind: 'kbd_p1' },
        { index: 1, colorHex: '#ff9429', inputKind: 'kbd_p2' },
        { index: 2, colorHex: '#ffe033', inputKind: 'pad', padIndex: 0 },
        { index: 3, colorHex: '#2ee56e', inputKind: 'pad', padIndex: 1 },
      ],
    },
  });
  assert.equal(sim.players.length, 4);
  assert.equal(sim.players[1].x, (6 + 0.5) * TILE_SIZE);
  assert.equal(sim.players[2].x, (10 + 0.5) * TILE_SIZE);
  assert.equal(sim.players[3].x, (14 + 0.5) * TILE_SIZE);
});

test('world share codes (GW-XXXXXX) normalize, detect kind, and round-trip full WorldData', () => {
  assert.equal(formatWorldCode('A4K8M2'), 'GW-A4K8M2');
  assert.equal(normalizeShareCode(' gw-a4k8m2 '), 'A4K8M2');
  assert.equal(detectShareCodeKind('GW-A4K8M2'), 'world');
  assert.equal(detectShareCodeKind('GP-A4K8M2'), 'level');
  assert.equal(detectShareCodeKind('A4K8M2'), 'unknown');

  const world = createStarterWorld();
  world.name = 'Atlas Test World';
  world.startAbilities.doubleJump = true;
  world.cutscenes = [
    {
      id: 'cs_intro',
      title: 'Intro',
      steps: [
        {
          id: 'st_1',
          type: 'dialogue',
          speaker: 'nova',
          name: 'Nova',
          text: 'Bienvenue dans le monde !',
          mood: 'calm',
        },
      ],
    },
  ];
  const spawnSlotItem = PALETTE_ITEMS.find((p) => p.id === 'ent_spawn_slot')!;
  world.rooms[0].level = applyBrushAt(world.rooms[0].level, 8, 10, spawnSlotItem);

  const meta = encodeWorldMetadataForShare(world, {
    code: 'W7K3P9',
    ownerUid: 'uid_world_1',
    authorName: 'Architect',
    visibility: 'public',
  });
  assert.equal(meta.roomCount, world.rooms.length);
  const roomDocs = world.rooms.map((r, i) => encodeWorldRoomForShare(r, i) as unknown as Record<string, unknown>);
  const decoded = decodeSharedWorld(meta as unknown as Record<string, unknown>, roomDocs);
  assert.equal(decoded.ok, true);
  if (!decoded.ok) return;
  assert.equal(decoded.world.name, 'Atlas Test World');
  assert.equal(decoded.world.rooms.length, world.rooms.length);
  assert.equal(decoded.world.startRoomId, world.startRoomId);
  assert.equal(decoded.world.startAbilities.doubleJump, true);
  assert.equal(decoded.world.cutscenes.length, 1);
  const step0 = decoded.world.cutscenes[0].steps[0];
  assert.equal(step0.type, 'dialogue');
  if (step0.type === 'dialogue') {
    assert.equal(step0.text, 'Bienvenue dans le monde !');
  }
  assert.equal(decoded.world.rooms[0].worldCol, world.rooms[0].worldCol);
  assert.equal(decoded.world.rooms[0].worldRow, world.rooms[0].worldRow);
  assert.equal(
    decoded.world.rooms[0].level.entities.filter((e) => e.kind === 'spawn_slot').length,
    1
  );
});

test('continuous world saveSpawnPx preserves custom P2 spawn_slot pad positions', () => {
  const spawnSlotItem = PALETTE_ITEMS.find((p) => p.id === 'ent_spawn_slot')!;
  let lvl = createEmptyLevel('Continuous MP', 0, 28, 12);
  lvl = applyBrushAt(lvl, 9, 9, spawnSlotItem);

  const sim = new GameSimulation(lvl);
  sim.loadLevel(lvl, true, {
    worldMode: true,
    continuousWorld: {
      level: lvl,
      regions: [
        {
          id: lvl.id,
          name: lvl.name,
          zone: lvl.zone,
          localCol0: 0,
          localRow0: 0,
          worldCol: 0,
          worldRow: 0,
          cols: lvl.cols,
          rows: lvl.rows,
          tileEntities: [],
          startAbilities: lvl.abilities,
        },
      ],
      roomIndexGrid: new Int16Array(lvl.cols * lvl.rows).fill(0),
      worldCol0: 0,
      worldRow0: 0,
      saveSpawnPx: { x: 4 * TILE_SIZE, y: 9 * TILE_SIZE },
      activeRegionId: lvl.id,
    } as never,
    multiplayer: {
      mode: 'coop',
      solidPlayers: false,
      slots: [
        { index: 0, colorHex: '#ff4d5a', inputKind: 'kbd_p1' },
        { index: 1, colorHex: '#ff9429', inputKind: 'kbd_p2' },
      ],
    },
  });
  assert.equal(sim.players.length, 2);
  assert.equal(sim.players[1].x, (9 + 0.5) * TILE_SIZE);
});

function findUndefinedPaths(value: unknown, path = '$'): string[] {
  if (value === undefined) return [path];
  if (value === null || typeof value !== 'object') return [];
  const hits: string[] = [];
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      hits.push(...findUndefinedPaths(value[i], `${path}[${i}]`));
    }
    return hits;
  }
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    hits.push(...findUndefinedPaths(v, `${path}.${k}`));
  }
  return hits;
}

test('stripUndefinedDeep removes nested undefined keys/items while preserving falsy primitives', () => {
  const input = {
    zero: 0,
    empty: '',
    flag: false,
    nil: null,
    undef: undefined,
    nested: { a: 1, b: undefined, list: [1, undefined, { x: 'ok', y: undefined }] },
  };
  const cleaned = stripUndefinedDeep(input) as Record<string, unknown>;
  assert.deepEqual(findUndefinedPaths(cleaned), []);
  assert.equal('undef' in cleaned, false);
  assert.equal(cleaned.zero, 0);
  assert.equal(cleaned.empty, '');
  assert.equal(cleaned.flag, false);
  assert.equal(cleaned.nil, null);
  assert.deepEqual(cleaned.nested, { a: 1, list: [1, { x: 'ok' }] });
});

test('world share payloads for starter world and cutscene steps with explicit undefined contain zero undefined values', () => {
  const world = createStarterWorld();
  world.cutscenes.push({
    id: 'cs_undef_regression',
    title: 'Undefined regression',
    steps: [
      {
        id: 'st_fx',
        type: 'fx',
        effect: 'shockwave',
        col: 4,
        row: 5,
        color: undefined,
        durationSec: undefined,
      },
      {
        id: 'st_actor',
        type: 'actor',
        actorId: 'a1',
        actorKind: 'echo',
        action: 'spawn',
        col: 3,
        row: 6,
        targetCol: undefined,
        targetRow: undefined,
        facing: undefined,
        mood: undefined,
        label: undefined,
        color: undefined,
        moveDx: undefined,
        moveDy: undefined,
        duration: 0.4,
      } as never,
      {
        id: 'st_vid',
        type: 'media_video',
        url: 'https://example.com/clip.mp4',
        duration: 1.5,
        title: undefined,
        caption: undefined,
      } as never,
      {
        id: 'st_img',
        type: 'media_image',
        url: 'https://example.com/frame.png',
        duration: 1.2,
        title: undefined,
        caption: undefined,
      } as never,
    ],
  });

  const meta = encodeWorldMetadataForShare(world, {
    code: 'NMK3ZZ',
    ownerUid: 'uid_test_undef',
    authorName: 'Mario Switch',
    visibility: 'public',
  });
  assert.deepEqual(findUndefinedPaths(meta, 'meta'), []);

  world.rooms.forEach((room, idx) => {
    const encodedRoom = encodeWorldRoomForShare(room, idx);
    assert.deepEqual(findUndefinedPaths(encodedRoom, `rooms[${idx}]`), []);
  });
});

