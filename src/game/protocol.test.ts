// Protocol campaign (recovered from the Windows demo): world data, airlocks and precision rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createProtocolWorld, loadCampaignWorld, protocolRoomLabel, PROTOCOL_WORLD_ID, relabelProtocolWorld } from './worlds/protocolWorld';
import { accumulateRoomStats, buildChapterClear, chapterOfRoom, chaptersOf, formatDuration, shardTotal, summarizeChapters } from './chapterStats';
import { cloneWorld, compileWorldToContinuousPlayfield, parseWorldJson, serializeWorldJson, validateWorld } from './worldSchema';
import { validateLevel } from './levelSchema';
import { getPortalSeams } from './portalSeams';
import { GameSimulation, InputState } from './simulation';
import { TILE_SIZE } from './types';
import { setLang } from './i18n';
import { speakerAnchor, worldToScreen } from './cutsceneAnchors';
import { roomSpawnPoint, withEntranceSpawn } from './chapterStats';
import { applyRoomEdits, discardRoomEdit, editedRoomIds, storeRoomEdits } from './roomEdits';
import { DRAFT_TEMPLATES, createBlankWorld, draftFromTemplate, nextBlankWorldName } from './studioWorlds';
import { viewScaleFor } from './viewScale';
import { isWordless, scrambleTail } from '../components/cutscene/DialogueParts';

const idle: InputState = {
  left: false,
  right: false,
  up: false,
  down: false,
  jumpHeld: false,
  dashHeld: false,
  magnetAttract: false,
  magnetRepel: false,
};

function startCampaign(): GameSimulation {
  const world = createProtocolWorld();
  const compiled = compileWorldToContinuousPlayfield(world, null);
  const sim = new GameSimulation(compiled.level);
  sim.loadLevel(compiled.level, true, { worldMode: true, continuousWorld: compiled });
  return sim;
}

test('Protocol world: 204 precision rooms in 12 chapters (the demo’s 4 + La Fonderie + L’Abîme + La Centrale + Les Archives + Labo Cryo + La Cathédrale + L’Observatoire + Les Amarres), 35 story scenes, no overlaps', () => {
  setLang('fr');
  const world = createProtocolWorld();
  assert.equal(world.id, PROTOCOL_WORLD_ID);
  assert.equal(world.rooms.length, 204);
  assert.equal(world.cutscenes.length, 35);
  assert.equal(world.startRoomId, 'pw_c1_eveil');
  assert.equal(world.startAbilities.dash, true);
  assert.equal(world.startAbilities.gravityFlip, false, 'Gravity is earned in chapter 3');

  const zoneByPrefix: Record<string, number> = { pw_c: 0, pw_d: 1, pw_e: 3, pw_f: 4, pw_g: 5, pw_h: 2, pw_i: 6, pw_j: 7, pw_k: 2, pw_l: 8, pw_m: 11, pw_n: 10 };
  const counts: Record<number, number> = {};
  const ids = new Set<string>();
  for (const { level } of world.rooms) {
    assert.equal(level.precision, true, `${level.id} must use precision rules`);
    assert.equal(level.zone, zoneByPrefix[level.id.slice(0, 4)], `${level.id} zone`);
    assert.ok(!ids.has(level.id), `duplicate room ${level.id}`);
    ids.add(level.id);
    counts[level.zone] = (counts[level.zone] ?? 0) + 1;
  }
  assert.deepEqual(counts, { 0: 15, 1: 22, 2: 31, 3: 20, 4: 15, 5: 15, 6: 15, 7: 15, 8: 16, 10: 20, 11: 20 });

  // Rooms never overlap in world space.
  for (let i = 0; i < world.rooms.length; i++) {
    for (let j = i + 1; j < world.rooms.length; j++) {
      const a = world.rooms[i];
      const b = world.rooms[j];
      const overlap =
        a.worldCol < b.worldCol + b.level.cols &&
        b.worldCol < a.worldCol + a.level.cols &&
        a.worldRow < b.worldRow + b.level.rows &&
        b.worldRow < a.worldRow + a.level.rows;
      assert.ok(!overlap, `${a.level.id} overlaps ${b.level.id}`);
    }
  }

  // Each story scene has a trigger inside its room, and props only on terminals / carcasses.
  for (const scene of world.cutscenes) {
    const room = world.rooms.find((r) => r.level.entities.some((e) => e.kind === 'story_trigger' && e.cutsceneId === scene.id));
    assert.ok(room, `no trigger for ${scene.id}`);
    const trig = room.level.entities.find((e) => e.cutsceneId === scene.id)!;
    assert.ok(trig.col >= 0 && trig.col < room.level.cols && trig.row >= 0 && trig.row < room.level.rows, `${scene.id} trigger out of room`);
    assert.ok(scene.steps.length > 0);
  }
  const props = world.rooms.flatMap((r) => r.level.entities.filter((e) => e.prop).map((e) => e.prop));
  assert.equal(props.length, 17);
  assert.ok(props.every((p) => p === 'terminal' || p === 'nova_carcass'));
  // Only chapter openings and turning points are played to you; logs and terminals wait for Up.
  const forced = world.rooms.flatMap((r) => r.level.entities.filter((e) => e.kind === 'story_trigger' && !e.optional).map((e) => e.cutsceneId));
  assert.deepEqual(forced, ['st_c1_wake', 'st_c2_lab', 'st_c3_core', 'st_c3_finale', 'st_c4_zero', 'st_c5_foundry', 'st_c5_finale', 'st_c6_abyss', 'st_c6_finale', 'st_c7_centrale', 'st_c7_finale', 'st_c8_archives', 'st_c8_finale', 'st_c9_cryo', 'st_c10_cathedrale', 'st_c11_observatoire', 'st_c11_finale', 'st_c12_amarres', 'st_c12_finale']);
  for (const id of forced) {
    const lines = world.cutscenes.find((c) => c.id === id)!.steps.filter((s) => s.type === 'dialogue').length;
    assert.ok(lines <= 5, `${id}: a scene you must watch stays short (${lines} lines)`);
  }
});

test('Protocol world: room names follow the language', () => {
  assert.deepEqual(protocolRoomLabel('pw_c1_eveil', 'fr'), {
    name: 'LA CHUTE — Éveil',
    hint: 'Espace : SAUTER. Les pics tuent, mais tu reviens aussitôt.',
  });
  assert.equal(protocolRoomLabel('pw_c1_eveil', 'en')?.name, 'THE FALL — Awakening');
  assert.equal(protocolRoomLabel('pw_f7_examen', 'en')?.name, 'ZERO POINT — The Exam');
  assert.equal(protocolRoomLabel('pw_g4_selecteur', 'fr')?.name, 'LA FONDERIE — Le Sélecteur');
  assert.equal(protocolRoomLabel('pw_g4_selecteur', 'en')?.name, 'THE FOUNDRY — The Selector');
  assert.equal(protocolRoomLabel('room_elsewhere', 'en'), null);
});

test('Protocol world: compiled playfield keeps precision and links each chapter by an airlock', () => {
  const sim = startCampaign();
  assert.equal(sim.level.precision, true, 'The continuous playfield must keep precision rules');
  assert.equal(sim.continuousRegions.length, 204);
  const seams = getPortalSeams(sim);
  const links = new Set(seams.map((s) => `${s.a.zone}->${s.b.zone}`));
  for (const link of ['0->1', '1->3', '3->4', '4->5', '5->2', '2->6', '6->7', '7->2', '2->8', '8->11']) assert.ok(links.has(link), `missing airlock ${link} (have ${[...links].join(', ')})`);
  for (const s of seams) {
    assert.equal(s.a.side, 'right');
    assert.equal(s.b.side, 'left');
    assert.ok(s.a.x <= s.b.x, 'airlocks bridge a gap left to right');
    assert.ok(s.a.y1 > s.a.y0);
    assert.equal(s.b.y1 - s.b.y0, s.a.y1 - s.a.y0, 'both ends of an airlock are the same height');
  }
});

test('Precision rules: every hit respawns instantly, without touching the hull', () => {
  const sim = startCampaign();
  const hp = sim.player.hp;
  sim.damagePlayer(false);
  assert.ok(sim.celesteRespawn, 'A hit starts the respawn sequence');
  assert.equal(sim.player.hp, hp, 'No hull damage in precision worlds');

  sim.celesteRespawn = null;
  sim.assist.invincible = true;
  sim.damagePlayer(true);
  assert.equal(sim.celesteRespawn, null, 'Assist invincibility ignores hits');
});

test('Precision rules: a gravity flip needs a charge from a violet crystal', () => {
  const sim = startCampaign();
  sim.level.abilities.gravityFlip = true;
  const p = sim.player;
  p.flipCd = 0;
  p.gravCharge = 0;
  const dir = p.gravDir;
  sim.triggerFlip();
  assert.equal(p.gravDir, dir, 'No charge, no flip');
  assert.ok(p.flipDeniedTimer > 0, 'A refused flip is signalled');

  p.gravCharge = 1;
  p.flipCd = 0;
  sim.triggerFlip();
  assert.equal(p.gravDir, -dir, 'A charge pays for one flip');
  assert.equal(p.gravCharge, 0, 'The charge is spent');
  assert.ok(p.gravPickupLock > 0, 'Crystals cannot be re-taken in the same instant');
  assert.equal(sim.fxEvents.at(-1)?.kind, 'flip');
});

test('Gravity crystal: grants one charge, then recharges', () => {
  const sim = startCampaign();
  const crystal = sim.dashCrystals.find((d) => d.kind === 'gravity');
  assert.ok(crystal, 'The campaign has gravity crystals');
  const p = sim.player;
  p.gravCharge = 0;
  p.gravPickupLock = 0;
  p.x = crystal.x;
  p.y = crystal.y;
  p.vx = 0;
  p.vy = 0;
  sim.step(1 / 60, idle);
  assert.equal(p.gravCharge, 1);
  assert.equal(crystal.active, false);
  assert.equal(sim.fxEvents.at(-1)?.kind, 'crystal');

  // Held charge: touching the crystal again does nothing; it comes back after 2.4 s.
  crystal.respawnTimer = 0.05;
  for (let i = 0; i < 6; i++) sim.step(1 / 60, idle);
  assert.equal(crystal.active, true, 'The crystal recharges');
  sim.step(1 / 60, idle);
  assert.equal(crystal.active, true, 'Already holding a charge: the crystal is left alone');
});

test('Air dash: one per jump, refilled by landing or a dash crystal', () => {
  const sim = startCampaign();
  const p = sim.player;
  p.grounded = false;
  p.y -= TILE_SIZE * 3;
  p.dashCd = 0;
  sim.triggerDash({ ...idle, right: true });
  assert.ok(p.dashTimer > 0, 'First air dash fires');
  assert.equal(p.airDashUsed, true);

  p.dashTimer = 0;
  p.dashCd = 0;
  sim.triggerDash({ ...idle, right: true });
  assert.equal(p.dashTimer, 0, 'A second air dash is refused');

  sim.refillDash(true);
  sim.triggerDash({ ...idle, right: true });
  assert.ok(p.dashTimer > 0, 'Refilled dash fires again');
});

test('Protocol chapters: 12 groups in order, shard totals add up, locked until reached', () => {
  setLang('fr');
  const world = createProtocolWorld();
  const chapters = chaptersOf(world);
  assert.deepEqual(chapters.map((c) => c.index), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(chapters.map((c) => c.roomIds.length), [15, 22, 20, 15, 15, 15, 15, 15, 16, 16, 20, 20]);
  assert.equal(chapters[0].firstRoomId, world.startRoomId);
  const perChapter = chapters.reduce((sum, c) => sum + shardTotal(world, c), 0);
  assert.equal(perChapter, shardTotal(world, null));
  assert.equal(chapterOfRoom(chapters, chapters[2].roomIds[3])?.index, 3);

  const summary = summarizeChapters(world, null, {});
  assert.deepEqual(summary.map((c) => c.unlocked), [true, ...Array(11).fill(false)]);
  assert.ok(summary.every((c) => !c.cleared && c.deaths === 0));
});

test('Protocol chapter stats: per-room deaths and time, chapter clear summary', () => {
  setLang('fr');
  const world = createProtocolWorld();
  const [ch1] = chaptersOf(world);
  const [a, b] = ch1.roomIds;
  let save = {
    worldId: world.id,
    currentRoomId: a,
    saveRoomId: a,
    saveSpawnX: 0,
    saveSpawnY: 0,
    collectedEntityIds: [],
    unlockedAbilities: {},
    visitedRoomIds: [a],
    playedCutscenes: [],
    elapsedTime: 0,
    deaths: 0,
    roomEnter: { roomId: a, time: 0, deaths: 0 },
    updatedAt: 0,
  } as unknown as Parameters<typeof accumulateRoomStats>[0];
  save = { ...save, ...accumulateRoomStats(save, 12.5, 3, b) };
  assert.deepEqual(save.roomStats?.[a], { deaths: 3, time: 12.5 });
  assert.equal(save.roomEnter?.roomId, b);
  save = { ...save, ...accumulateRoomStats(save, 20, 4, a) };
  assert.deepEqual(save.roomStats?.[b], { deaths: 1, time: 7.5 });

  const clear = buildChapterClear(world, ch1, { ...save, chapterRun: { index: 1, startTime: 0, startDeaths: 0 } }, 20, 4, {});
  assert.equal(clear.index, 1);
  assert.equal(clear.deaths, 4);
  assert.equal(formatDuration(65), '1:05');
});

test('Protocol language switch renames rooms and rebuilds cutscenes in place', () => {
  setLang('fr');
  const world = createProtocolWorld();
  const firstLine = () => world.cutscenes.flatMap((c) => c.steps).find((s) => s.type === 'dialogue');
  const frName = world.rooms[0].level.name;
  const frLine = firstLine();
  setLang('en');
  relabelProtocolWorld(world);
  assert.notEqual(world.rooms[0].level.name, frName);
  assert.equal(world.rooms[0].level.name, protocolRoomLabel(world.rooms[0].level.id, 'en')?.name);
  assert.notDeepEqual(firstLine(), frLine);
  assert.equal(world.cutscenes.length, 35);
  setLang('fr');
  relabelProtocolWorld(world);
  assert.equal(world.rooms[0].level.name, frName);
  assert.deepEqual(firstLine(), frLine);
});

test('Cutscene bubbles: Nova above her head, voices above their story prop, else the dialogue box', () => {
  const sim = {
    player: { x: 500, y: 300, h: 40 },
    storyTriggers: [
      { cutsceneId: 'st_term', prop: 'terminal', x: 1000, y: 200 },
      { cutsceneId: 'st_carc', prop: 'nova_carcass', x: 2000, y: 400 },
      { cutsceneId: 'st_none', x: 0, y: 0 },
    ],
    camera: { x: 400, y: 100 },
    cameraZoom: 1,
  };
  assert.deepEqual(speakerAnchor(sim, 'st_none', 'nova'), { x: 500, y: 262 });
  assert.deepEqual(speakerAnchor(sim, 'st_term', 'ai'), { x: 1056, y: 148 });
  assert.deepEqual(speakerAnchor(sim, 'st_term', 'perigee'), { x: 1056, y: 148 });
  assert.equal(speakerAnchor(sim, 'st_term', 'echo'), null, 'Echo speaks through the carcass, not the terminal');
  assert.deepEqual(speakerAnchor(sim, 'st_carc', 'echo'), { x: 2056, y: 386 });
  assert.equal(speakerAnchor(sim, 'st_none', 'system'), null);
  assert.equal(speakerAnchor(null, 'st_term', 'ai'), null);

  assert.deepEqual(worldToScreen(sim, 500, 300, 1280, 720), { x: 100, y: 200 });
  const zoomed = { ...sim, cameraZoom: 2 };
  assert.deepEqual(worldToScreen(zoomed, 400 + 320, 100 + 180, 1280, 720), { x: 0, y: 0 }, 'zoom keeps the view centred');
});

test('Cutscene text: Perigee scrambles the last letters while typing, wordless lines', () => {
  const s = scrambleTail('Hello world', 7, true);
  assert.equal(s.length, 7);
  assert.equal(s.slice(0, 4), 'Hell');
  assert.equal(s[5], ' ', 'spaces stay spaces');
  assert.ok(!/[ow]/.test(s.slice(4)), 'tail letters are replaced');
  assert.equal(scrambleTail('Hello', 5, false), 'Hello', 'finished lines are clean');
  assert.ok(isWordless('…') && isWordless('. . .') && !isWordless('Oh…'));
});

test('Room edits: your changes to campaign rooms are laid over the game, untouched rooms follow the game', () => {
  const mem = new Map<string, string>();
  const g = globalThis as { localStorage?: unknown };
  const previous = g.localStorage;
  g.localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  };
  try {
    const original = createProtocolWorld();
    const id = original.id;
    assert.equal(storeRoomEdits(original, createProtocolWorld()), 0, 'an unchanged campaign stores nothing');
    const reordered = createProtocolWorld();
    reordered.rooms = reordered.rooms.map((r) => ({ worldRow: r.worldRow, worldCol: r.worldCol, level: Object.fromEntries(Object.entries(r.level).reverse()) as typeof r.level }));
    assert.equal(storeRoomEdits(original, reordered), 0, 'the studio reordering fields is not a change');
    assert.deepEqual(editedRoomIds(id), []);

    const edited = createProtocolWorld();
    const [first, second, third] = edited.rooms;
    first.level.tiles[1][1] = first.level.tiles[1][1] === 0 ? 1 : 0;
    first.level.name = 'renamed in the studio';
    edited.rooms = edited.rooms.filter((r) => r !== third);
    edited.rooms.push({ ...JSON.parse(JSON.stringify(second)), level: { ...JSON.parse(JSON.stringify(second.level)), id: 'my_room' }, worldCol: 9999 });
    assert.equal(storeRoomEdits(original, edited), 4, 'one edited, one renamed, one added, one removed');

    const campaign = applyRoomEdits(createProtocolWorld());
    const room = campaign.rooms.find((r) => r.level.id === first.level.id)!;
    assert.equal(room.level.tiles[1][1], first.level.tiles[1][1], 'the edited tile is there');
    assert.equal(room.level.name, 'renamed in the studio', 'a name you rewrote is kept');
    assert.equal(campaign.rooms[1].level.name, original.rooms[1].level.name, 'other names still follow the game');
    assert.ok(!campaign.rooms.some((r) => r.level.id === third.level.id), 'removed room stays removed');
    assert.ok(campaign.rooms.some((r) => r.level.id === 'my_room'), 'added room is there');
    assert.equal(campaign.rooms.length, original.rooms.length);

    discardRoomEdit(id, first.level.id);
    const back = applyRoomEdits(createProtocolWorld()).rooms.find((r) => r.level.id === first.level.id)!;
    assert.deepEqual(back.level.tiles, original.rooms[0].level.tiles, 'restored room is the game version');
    discardRoomEdit(id, third.level.id);
    discardRoomEdit(id, 'my_room');
    assert.deepEqual(editedRoomIds(id), []);
    assert.equal(mem.size === 0 || mem.get('gravity_protocol_room_edits_v1') === '{}', true, 'nothing left behind');
  } finally {
    g.localStorage = previous;
  }
});

test('Game world edits: cutscenes, start room and rewritten texts are kept, also across a language switch', () => {
  const mem = new Map<string, string>();
  const g = globalThis as { localStorage?: unknown };
  const previous = g.localStorage;
  g.localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  };
  try {
    setLang('fr');
    const original = createProtocolWorld();
    const edited = createProtocolWorld();
    const scene = edited.cutscenes[0];
    const line = scene.steps.find((s) => s.type === 'dialogue')!;
    if (line.type === 'dialogue') line.text = 'Ma propre réplique.';
    edited.cutscenes = edited.cutscenes.filter((c) => c.id !== edited.cutscenes[1].id);
    edited.cutscenes.push({ id: 'cs_mine', title: 'Ma scène', steps: [] });
    edited.startRoomId = edited.rooms[3].level.id;
    edited.rooms[2].level.hint = 'Mon indice.';
    assert.equal(storeRoomEdits(original, edited), 5, 'edited scene, removed scene, added scene, start room, hint');

    const campaign = loadCampaignWorld();
    assert.equal(campaign.startRoomId, edited.rooms[3].level.id);
    assert.equal(campaign.cutscenes.length, original.cutscenes.length, 'one removed, one added');
    assert.ok(campaign.cutscenes.some((c) => c.id === 'cs_mine'));
    assert.ok(!campaign.cutscenes.some((c) => c.id === original.cutscenes[1].id));
    const kept = campaign.cutscenes.find((c) => c.id === scene.id)!.steps.find((s) => s.type === 'dialogue');
    assert.equal(kept?.type === 'dialogue' && kept.text, 'Ma propre réplique.');
    assert.equal(campaign.rooms[2].level.hint, 'Mon indice.');

    // A language switch rebuilds names and cutscenes: your own stay yours.
    setLang('en');
    relabelProtocolWorld(campaign);
    assert.equal(campaign.rooms[2].level.hint, 'Mon indice.');
    assert.notEqual(campaign.rooms[4].level.name, original.rooms[4].level.name, 'untouched rooms are translated');
    const afterSwitch = campaign.cutscenes.find((c) => c.id === scene.id)!.steps.find((s) => s.type === 'dialogue');
    assert.equal(afterSwitch?.type === 'dialogue' && afterSwitch.text, 'Ma propre réplique.');
    assert.ok(campaign.cutscenes.some((c) => c.id === 'cs_mine'));
    assert.ok(!campaign.cutscenes.some((c) => c.id === original.cutscenes[1].id));
  } finally {
    setLang('fr');
    g.localStorage = previous;
  }
});

test('Game world: every room passes the editor checks, and a JSON export of the game imports back', () => {
  const world = createProtocolWorld();
  for (const { level } of world.rooms) {
    const errors = validateLevel(level).filter((i) => i.severity === 'error' && /taille de la salle/i.test(i.message));
    assert.deepEqual(errors, [], `${level.id} (${level.cols}×${level.rows}) is refused by the editor`);
  }
  const back = parseWorldJson(serializeWorldJson(world));
  assert.ok(back.ok, back.ok ? '' : `the game's JSON export does not import back: ${back.error}`);
  if (back.ok) assert.equal(back.world.rooms.length, world.rooms.length);

  // The atlas flags no error on the game: rooms entered from a neighbour need no spawn of their own.
  const errors = validateWorld(world).filter((i) => i.severity === 'error');
  assert.deepEqual(errors.map((e) => e.message), []);
  const noStartSpawn = createProtocolWorld();
  const start = noStartSpawn.rooms.find((r) => r.level.id === noStartSpawn.startRoomId)!;
  start.level.entities = start.level.entities.filter((e) => e.kind !== 'spawn');
  assert.ok(validateWorld(noStartSpawn).some((i) => i.severity === 'error' && /salle de départ/.test(i.message)), 'the start room still needs one');
  assert.ok(validateLevel(world.rooms[1].level).some((i) => /départ du joueur/.test(i.message)), 'a lone level still needs one');

  // Testing such a room alone: Nova comes in at the entrance, on a safe floor.
  for (const { level } of world.rooms) {
    const tested = withEntranceSpawn(level);
    const sp = tested.entities.filter((e) => e.kind === 'spawn');
    assert.equal(sp.length, 1, level.id);
    assert.equal(tested.tiles[sp[0].row][sp[0].col], 0, `${level.id}: spawn in the air`);
    assert.ok(level.entities.filter((e) => e.kind === 'spawn').length <= 1, 'the room itself is not changed');
  }
});

test('Studio worlds: a draft from a template is its own world, never the game', () => {
  const a = draftFromTemplate('proto_ch1', 1000)!;
  const b = draftFromTemplate('starter', 2000)!;
  assert.ok(a.id.startsWith('draft_') && b.id.startsWith('draft_') && a.id !== b.id);
  assert.notEqual(a.id, createProtocolWorld().id);
  assert.equal(a.isBuiltIn, false);
  assert.equal(a.name, DRAFT_TEMPLATES.find((t) => t.id === 'proto_ch1')!.label);
  assert.ok(a.rooms.length > 0);
  assert.equal(draftFromTemplate('nope' as never), null);
  assert.equal(DRAFT_TEMPLATES.length, 10);
});

test('Studio worlds: a new world is a playable empty room of its own, with a name not yet taken', () => {
  const w = createBlankWorld('Nouveau monde', 3000);
  assert.ok(w.id.startsWith('draft_'));
  assert.equal(w.isBuiltIn, false);
  assert.equal(w.rooms.length, 1);
  assert.equal(w.startRoomId, w.rooms[0].level.id);
  assert.equal(w.rooms[0].level.entities.filter((e) => e.kind === 'spawn').length, 1);
  assert.equal(w.rooms[0].level.entities.filter((e) => e.kind === 'exit').length, 1);
  assert.deepEqual(validateWorld(w).filter((i) => i.severity === 'error'), [], 'nothing wrong for the studio to flag');
  const parsed = parseWorldJson(serializeWorldJson(w));
  assert.ok(parsed.ok, 'it survives saving');
  const sim = new GameSimulation(compileWorldToContinuousPlayfield(w).level);
  assert.equal(sim.outcome, 'none');
  assert.equal(nextBlankWorldName([]), 'Nouveau monde');
  assert.equal(nextBlankWorldName(['Nouveau monde']), 'Nouveau monde 2');
  assert.equal(nextBlankWorldName(['Nouveau monde', 'Nouveau monde 2']), 'Nouveau monde 3');
});

test('Camera: the play view shows 16 rows of tiles (one room), never zooms in, and bubbles follow the zoom-out', () => {
  assert.equal(viewScaleFor(1080), 1, 'full HD: a room already fits at full size');
  assert.equal(viewScaleFor(1024), 1);
  assert.equal(viewScaleFor(769), 769 / 1024, 'a smaller window: about 75 %');
  assert.equal(viewScaleFor(400), 0.6, 'tiny windows: never below 0.6');
  assert.equal(viewScaleFor(0), 1);
  const sim = { player: { x: 0, y: 0, h: 40 }, storyTriggers: [], camera: { x: 400, y: 100 }, cameraZoom: 1 };
  // At half scale the screen shows twice the world: world (400 + 1280, 100 + 720) is the bottom-right corner.
  assert.deepEqual(worldToScreen(sim, 400 + 1280, 100 + 720, 640, 360, 0.5), { x: 640, y: 360 });
});

test('Testing the world from any campaign room: Nova appears on a safe floor, never inside walls', () => {
  const world = createProtocolWorld();
  for (const { level } of world.rooms) {
    const p = roomSpawnPoint(level);
    const col = Math.floor(p.x / 64);
    const row = Math.floor((p.y + 24) / 64) - 1;
    assert.equal(level.tiles[row]?.[col], 0, `${level.id}: body cell is free`);
    assert.equal(level.tiles[row - 1]?.[col], 0, `${level.id}: head cell is free`);
    assert.ok(![0, 9, 10, 11, 12, 13, 14, 26, 27, 28].includes(level.tiles[row + 1]?.[col]), `${level.id}: floor is solid and harmless`);
  }
  const walled = { ...world.rooms[0].level, entities: [], tiles: world.rooms[0].level.tiles.map((r) => r.map(() => 1)) };
  walled.tiles[5][1] = 0;
  walled.tiles[4][1] = 0;
  walled.tiles[5][0] = 0;
  const p = roomSpawnPoint(walled);
  assert.deepEqual([Math.floor(p.x / 64), Math.floor((p.y + 24) / 64) - 1], [1, 5], 'finds the entrance in the left wall');
});

test('Game world edits: a game update arriving while the studio is open is not taken for your edits', () => {
  const mem = new Map<string, string>();
  const g = globalThis as { localStorage?: unknown };
  const previous = g.localStorage;
  g.localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  };
  try {
    // The studio opened the game as it was...
    const opened = loadCampaignWorld();
    assert.ok(opened.codeBase, 'the copy remembers the game version it came from');
    const studio = cloneWorld(opened);
    assert.ok(studio.codeBase, 'and keeps it when copied');
    studio.rooms = studio.rooms.slice(0, -1); // (as if the last room did not exist yet)
    studio.codeBase = { ...studio.codeBase!, rooms: Object.fromEntries(Object.entries(studio.codeBase!.rooms).filter(([id]) => studio.rooms.some((r) => r.level.id === id))) };
    // ...then the game changed: a room was added and a scene rewritten.
    const updated = createProtocolWorld();
    const scene = updated.cutscenes[0].steps.find((s) => s.type === 'dialogue');
    if (scene?.type === 'dialogue') scene.text = 'New line from the update.';
    assert.equal(storeRoomEdits(updated, studio), 0, 'nothing of the update is stored as yours');
    assert.deepEqual(editedRoomIds(opened.id), []);

    // A real edit made in that same studio is still stored.
    studio.rooms[0].level.tiles[1][1] = studio.rooms[0].level.tiles[1][1] === 0 ? 1 : 0;
    assert.equal(storeRoomEdits(updated, studio), 1, 'your own change is kept');
  } finally {
    g.localStorage = previous;
  }
});
