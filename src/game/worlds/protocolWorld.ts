// Gravity Protocol — the campaign world of the Windows demo (chapters 1–4, precision rules)
// Chapters 5 (La Fonderie), 6 (L’Abîme), 7 (La Centrale), 8 (Les Archives), 9 (Labo Cryo), 10 (La Cathédrale),
// 11 (L’Observatoire) and 12 (Les Amarres) are ours, after the demo: see foundryRooms.ts, abyssRooms.ts, centralRooms.ts, archivesRooms.ts,
// cryoLabWorld.ts, glassCathedralWorld.ts, observatoryWorld.ts,
// mooringsWorld.ts.
//
// The free demo is this same world cut after chapter 4, with its own ending (see demoRooms and ../demo.ts).
//
// Layout: chapter 1 sits on a fixed corridor; every other chapter starts 12 columns after the end of the
// one before, and the gap between two chapters is crossed by an airlock
// (see portalSeams.ts).

import type { WorldData, ZoneId } from '../types';
import { getLang, type Lang } from '../i18n';
import { DEMO_CHAPTERS, IS_DEMO } from '../demo';
import { applyRoomEdits, applyTextEdits, codeBaseOf } from '../roomEdits';
import { attachStory, buildStoryCutscene, chainRooms, compileAsciiRoom, type AsciiRoom, type StoryDef } from './asciiRooms';
import { CH1_ROOMS, CH2_ROOMS, CH3_ROOMS, CH4_ROOMS, CHAPTER_LABELS, ROOM_LABELS_EN, SPEAKER_NAMES, STORY } from './protocolRooms';
import { CH5_ROOMS } from './foundryRooms';
import { CH6_ROOMS } from './abyssRooms';
import { CH7_ROOMS } from './centralRooms';
import { CH8_ROOMS } from './archivesRooms';
import { CH9_ROOMS } from './cryoLabWorld';
import { CH10_ROOMS } from './glassCathedralWorld';
import { CH11_ROOMS } from './observatoryWorld';
import { CH12_ROOMS } from './mooringsWorld';

/** The demo has its own id, so its save never mixes with a save of the full game. */
export const PROTOCOL_WORLD_ID = IS_DEMO ? 'world_protocol_demo' : 'world_protocol_c1';

/** Columns left empty between two chapters (bridged by an airlock). */
const CHAPTER_GAP = 12;

const lastOf = <T>(list: T[]) => list[list.length - 1];
const rightEdge = (room: AsciiRoom) => room.x + room.map[0].length;

/** Places every chapter and returns the rooms with their zones. */
function layoutRooms(): Array<{ room: AsciiRoom; zone: ZoneId }> {
  const ch2 = chainRooms(CH2_ROOMS, rightEdge(lastOf(CH1_ROOMS)) + CHAPTER_GAP, -5);
  const ch2End = lastOf(ch2);
  const ch3 = chainRooms(CH3_ROOMS, rightEdge(ch2End) + CHAPTER_GAP, ch2End.y + 3);
  const ch3End = lastOf(ch3);
  const ch4 = chainRooms(CH4_ROOMS, rightEdge(ch3End) + CHAPTER_GAP, ch3End.y + 9);
  const ch4End = lastOf(ch4);
  // Chapter 5 (ours, after the demo): its entrance lines up with Zero Point's last opening (row 5).
  const ch5 = chainRooms(CH5_ROOMS, rightEdge(ch4End) + CHAPTER_GAP, ch4End.y + 5);
  const ch5End = lastOf(ch5);
  // Chapter 6: its entrance lines up with the Assembly Bay's exit (row 11).
  const ch6 = chainRooms(CH6_ROOMS, rightEdge(ch5End) + CHAPTER_GAP, ch5End.y + 11);
  const ch6End = lastOf(ch6);
  // Chapter 7: its entrance lines up with the Edge of the Abyss's exit (row 11).
  const ch7 = chainRooms(CH7_ROOMS, rightEdge(ch6End) + CHAPTER_GAP, ch6End.y + 11);
  const ch7End = lastOf(ch7);
  // Chapter 8: its entrance lines up with the Transformer's exit (row 4).
  const ch8 = chainRooms(CH8_ROOMS, rightEdge(ch7End) + CHAPTER_GAP, ch7End.y + 4);
  const ch8End = lastOf(ch8);
  // Chapter 9: the Labo Cryo's way in (rows 9–11) lines up with the Reading Room's way out (rows 7–9).
  // Far below Les Archives, because its rooms climb about seventy rows: the highest row of the world is the
  // origin of the map, and lifts start their ride according to their row. A chapter rising above all the others
  // would change the timing of every lift in the game (archives.test.ts checks it).
  const ch9 = chainRooms(CH9_ROOMS, rightEdge(ch8End) + CHAPTER_GAP, ch8End.y + 84);
  const ch9End = lastOf(ch9);
  // Chapter 10: its entrance lines up with the Exam's way out (row 8). It goes down, room after room.
  const ch10 = chainRooms(CH10_ROOMS, rightEdge(ch9End) + CHAPTER_GAP, ch9End.y + 8);
  const ch10End = lastOf(ch10);
  // Chapter 11: its entrance lines up with the way out of the Rose Window's last chamber (row 17).
  const ch11 = chainRooms(CH11_ROOMS, rightEdge(ch10End) + CHAPTER_GAP, ch10End.y + 17);
  const ch11End = lastOf(ch11);
  // Chapter 12 climbs about fifty rows: like chapter 9, it starts lower than the room before, so that it never
  // rises above the highest room of the world.
  const ch12 = chainRooms(CH12_ROOMS, rightEdge(ch11End) + CHAPTER_GAP, ch11End.y + 52);
  return [
    ...CH1_ROOMS.map((room) => ({ room, zone: 0 as ZoneId })),
    ...ch2.map((room) => ({ room, zone: 1 as ZoneId })),
    ...ch3.map((room) => ({ room, zone: 3 as ZoneId })),
    ...ch4.map((room) => ({ room, zone: 4 as ZoneId })),
    ...ch5.map((room) => ({ room, zone: 5 as ZoneId })),
    ...ch6.map((room) => ({ room, zone: 2 as ZoneId })),
    ...ch7.map((room) => ({ room, zone: 6 as ZoneId })),
    ...ch8.map((room) => ({ room, zone: 7 as ZoneId })),
    ...ch9.map((room) => ({ room, zone: 2 as ZoneId })),
    ...ch10.map((room) => ({ room, zone: 8 as ZoneId })),
    ...ch11.map((room) => ({ room, zone: 11 as ZoneId })),
    ...ch12.map((room) => ({ room, zone: 10 as ZoneId })),
  ];
}

/** Last room of the demo: its way out to chapter 5 is walled up, and the exit stands in front of it. */
const DEMO_LAST_ROOM = 'pw_f7_examen';

/** Played on the way to the demo's exit, once the last room is behind you. */
const DEMO_FINALE: StoryDef = {
  id: 'st_demo_finale',
  title: ['Fin de la démo', 'End of the demo'],
  roomId: DEMO_LAST_ROOM,
  col: 40,
  row: 7,
  beats: [
    { fx: 'shockwave', color: '#8affc8' },
    { say: 'system', text: ['CHAMP D’APESANTEUR : COUPÉ. ACCÈS À LA FONDERIE : OUVERT.', 'ZERO-G FIELD: CUT. FOUNDRY ACCESS: OPEN.'] },
    { say: 'ai', text: ['Merci, Nova. Descends. C’est en bas que je répare les unités.', 'Thank you, Nova. Come down. That is where I repair the units.'] },
    { say: 'nova', text: ['Et tu en as réparé combien ?', 'How many have you repaired?'] },
    { say: 'ai', text: ['…', '…'] },
    { card: ['FIN DE LA DÉMO', 'END OF THE DEMO'], title: ['À SUIVRE', 'TO BE CONTINUED'], sub: ['La Fonderie t’attend.', 'The Foundry is waiting.'], zone: 4 },
  ],
};

/** The rooms of the demo: the first chapters as they are, the last room closed on the right. */
function demoRooms(all: ReturnType<typeof layoutRooms>): ReturnType<typeof layoutRooms> {
  const chapters = [CH1_ROOMS, CH2_ROOMS, CH3_ROOMS, CH4_ROOMS].slice(0, DEMO_CHAPTERS);
  const count = chapters.reduce((n, rooms) => n + rooms.length, 0);
  return all.slice(0, count).map((placed) => {
    if (placed.room.id !== DEMO_LAST_ROOM) return placed;
    const exitRow = 7;
    const map = placed.room.map.map((line, row) => {
      const closed = `${line.slice(0, -1)}#`;
      return row === exitRow ? `${closed.slice(0, 42)}E${closed.slice(43)}` : closed;
    });
    return { ...placed, room: { ...placed.room, map } };
  });
}

/** The story scenes whose room is in the world (the demo only has the first chapters). */
function storyOf(world: WorldData, demo: boolean): StoryDef[] {
  if (!demo) return STORY;
  const ids = new Set(world.rooms.map((r) => r.level.id));
  return [...STORY.filter((s) => ids.has(s.roomId)), DEMO_FINALE];
}

/** French title (after the "—") and hint of every campaign room, from the room definitions. */
const FR_LABELS = new Map<string, { title: string; hint: string }>(
  [...CH1_ROOMS, ...CH2_ROOMS, ...CH3_ROOMS, ...CH4_ROOMS, ...CH5_ROOMS, ...CH6_ROOMS, ...CH7_ROOMS, ...CH8_ROOMS, ...CH9_ROOMS, ...CH10_ROOMS, ...CH11_ROOMS, ...CH12_ROOMS].map((r) => [
    r.id,
    { title: r.name.includes('—') ? r.name.split('—').slice(1).join('—').trim() : r.name, hint: r.hint ?? '' },
  ])
);

/** "CHAPTER — Room" name and hint of a campaign room in the given language, or null for other rooms. */
export function protocolRoomLabel(roomId: string, lang: Lang = getLang()): { name: string; hint: string } | null {
  const chapter = CHAPTER_LABELS[roomId.slice(0, 4)];
  const fr = FR_LABELS.get(roomId);
  if (!chapter || !fr) return null;
  const en = lang === 'en' ? ROOM_LABELS_EN[roomId] : undefined;
  return { name: `${chapter[lang]} — ${en ? en.name : fr.title}`, hint: en ? en.hint ?? '' : fr.hint };
}

/** Renames every campaign room for the given language (in place). */
export function applyProtocolLabels(world: WorldData, lang: Lang = getLang()): WorldData {
  for (const { level } of world.rooms) {
    const label = protocolRoomLabel(level.id, lang);
    if (!label) continue;
    level.name = label.name;
    level.hint = label.hint;
  }
  return world;
}

/** After a language change (setLang already called): renames the rooms and rebuilds the story cutscenes in place. */
export function relabelProtocolWorld(world: WorldData): WorldData {
  applyProtocolLabels(world, getLang());
  world.cutscenes = storyOf(world, IS_DEMO).map((story) => buildStoryCutscene(story, SPEAKER_NAMES));
  // Your rewritten names / hints and cutscenes stay yours in every language.
  return applyTextEdits(world);
}

export function createProtocolWorld(demo = IS_DEMO): WorldData {
  const placed = demo ? demoRooms(layoutRooms()) : layoutRooms();
  const world: WorldData = {
    id: PROTOCOL_WORLD_ID,
    name: demo ? 'Gravity Protocol — la démo' : 'Gravity Protocol — le jeu',
    startRoomId: 'pw_c1_eveil',
    startAbilities: {
      gravityFlip: false,
      dash: true,
      freeze: false,
      doubleJump: false,
      slowTime: false,
      magnet: false,
      hacking: false,
    },
    rooms: placed.map(({ room, zone }) => compileAsciiRoom(room, zone)),
    cutscenes: [],
    isBuiltIn: true,
  };
  return applyProtocolLabels(attachStory(world, storyOf(world, demo), SPEAKER_NAMES));
}

/** The campaign as the player gets it: the game's rooms with your own room edits laid over them. */
export function loadCampaignWorld(): WorldData {
  const game = createProtocolWorld();
  // Remember the game's version this copy is built from: your edits are what differs from it.
  const codeBase = codeBaseOf(game);
  const world = applyRoomEdits(game);
  world.codeBase = codeBase;
  return world;
}
