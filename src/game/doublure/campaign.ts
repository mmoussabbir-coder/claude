// LA DOUBLURE, the campaign: twelve performances, made of new rooms (chapters/*.ts) and of the best rooms of the
// first version of the game (../worlds), which keep their id, so that rooms the player has edited stay edited.
//
// Rooms are chained left to right: the way out of one lines up with the way into the next, whatever their heights.

import type { WorldData, ZoneId } from '../types';
import { getLang, type Lang } from '../i18n';
import { DEMO_CHAPTERS, IS_DEMO } from '../demo';
import { beasts } from './draw';
import { BEASTS, TICKETS } from './furnishings';
import { applyRoomEdits, applyTextEdits, carryRoomEdits, codeBaseOf } from '../roomEdits';
import { attachStory, buildStoryCutscene, compileAsciiRoom, type AsciiRoom, type StoryDef } from '../worlds/asciiRooms';
import { CH1_ROOMS, CH2_ROOMS, CH3_ROOMS, CH4_ROOMS } from '../worlds/protocolRooms';
import { CH5_ROOMS } from '../worlds/foundryRooms';
import { CH6_ROOMS } from '../worlds/abyssRooms';
import { CH7_ROOMS } from '../worlds/centralRooms';
import { CH8_ROOMS } from '../worlds/archivesRooms';
import { CH9_ROOMS } from '../worlds/cryoLabWorld';
import { CH10_ROOMS } from '../worlds/glassCathedralWorld';
import { CH11_ROOMS } from '../worlds/observatoryWorld';
import { CH12_ROOMS } from '../worlds/mooringsWorld';
import { CHAPTERS } from './chapters';
import { SPEAKERS } from './people';

/** The demo has its own id, so its save never mixes with a save of the full game. */
export const CAMPAIGN_ID = IS_DEMO ? 'world_doublure_demo' : 'world_doublure';

export type Pair = readonly [string, string];

/** A room of the campaign: a new one, or one of the first game under a new name. */
export type CampaignRoom =
  | (Omit<AsciiRoom, 'x' | 'y' | 'name' | 'hint'> & { name: Pair; hint?: Pair })
  | { old: string; name: Pair; hint?: Pair };

export interface CampaignChapter {
  /** Number of the performance. */
  number: number;
  title: Pair;
  /** One line under the title. */
  sub: Pair;
  zone: ZoneId;
  rooms: CampaignRoom[];
  story: StoryDef[];
}

const OLD = new Map<string, Omit<AsciiRoom, 'x' | 'y'>>(
  [CH1_ROOMS, CH2_ROOMS, CH3_ROOMS, CH4_ROOMS, CH5_ROOMS, CH6_ROOMS, CH7_ROOMS, CH8_ROOMS, CH9_ROOMS, CH10_ROOMS, CH11_ROOMS, CH12_ROOMS].flatMap((l) => l.map((r) => [r.id, r] as const))
);

const idOf = (r: CampaignRoom): string => ('old' in r ? r.old : r.id);

/** Row of the lowest way through on one side of a room. */
function opening(map: string[], side: 0 | 1): number {
  for (let r = map.length - 1; r >= 0; r--) {
    const ch = side ? map[r][map[r].length - 1] : map[r][0];
    if (ch === '.' || ch === ':') return r;
  }
  return -1;
}

const GAP = 12;

interface Placed { room: AsciiRoom; zone: ZoneId }

function layout(chapters: readonly CampaignChapter[]): Placed[] {
  const out: Placed[] = [];
  let x = 0;
  let floor = 0;
  chapters.forEach((ch, i) => {
    if (i) x += GAP;
    ch.rooms.forEach((def, j) => {
      const base = 'old' in def ? OLD.get(def.old) : def;
      if (!base) throw new Error(`campaign: room ${idOf(def)} not found`);
      const inRow = opening(base.map, 0);
      const outRow = opening(base.map, 1);
      const y = i === 0 && j === 0 ? 0 : floor - inRow;
      const id = idOf(def);
      const extra = [...((base as AsciiRoom).extra ?? []), ...(BEASTS[id] ? beasts(BEASTS[id]) : [])];
      if (TICKETS[id]) extra.push({ kind: 'shard', col: TICKETS[id][0], row: TICKETS[id][1], rotation: 0 });
      out.push({ room: { ...(base as AsciiRoom), extra, name: def.name[0], hint: def.hint?.[0], x, y }, zone: ch.zone });
      x += base.map[0].length;
      floor = y + outRow;
    });
  });
  return out;
}

const LABELS = new Map(CHAPTERS.flatMap((ch) => ch.rooms.map((r) => [idOf(r), { chapter: ch.title, name: r.name, hint: r.hint }] as const)));

/** "CHAPTER — Room" name and hint of a campaign room in the given language, or null for other rooms. */
export function roomLabel(roomId: string, lang: Lang = getLang()): { name: string; hint: string } | null {
  const l = LABELS.get(roomId);
  if (!l) return null;
  const k = lang === 'en' ? 1 : 0;
  return { name: `${l.chapter[k]} — ${l.name[k]}`, hint: l.hint?.[k] ?? '' };
}

function label(world: WorldData, lang: Lang = getLang()): WorldData {
  for (const { level } of world.rooms) Object.assign(level, roomLabel(level.id, lang) ?? {});
  return world;
}

const played = (demo: boolean): readonly CampaignChapter[] => (demo ? CHAPTERS.slice(0, DEMO_CHAPTERS) : CHAPTERS);
const storyOf = (demo: boolean): StoryDef[] => played(demo).flatMap((c) => c.story);

/** After a language change: renames the rooms and says the story again in the new language. */
export function relabelCampaign(world: WorldData): WorldData {
  label(world);
  world.cutscenes = storyOf(IS_DEMO).map((s) => buildStoryCutscene(s, SPEAKERS));
  return applyTextEdits(world);
}

export function createCampaign(demo = IS_DEMO): WorldData {
  const chapters = played(demo);
  const first = chapters[0].rooms[0];
  const world: WorldData = {
    id: CAMPAIGN_ID,
    name: demo ? 'La Doublure — la démo' : 'La Doublure — le jeu',
    startRoomId: idOf(first),
    startAbilities: { gravityFlip: false, dash: true, freeze: false, doubleJump: false, slowTime: false, magnet: false, hacking: false },
    rooms: layout(chapters).map(({ room, zone }) => compileAsciiRoom(room, zone)),
    cutscenes: [],
    isBuiltIn: true,
  };
  return label(attachStory(world, storyOf(demo), SPEAKERS));
}

/** Where rooms were redrawn before this story: they come back with the drawing the player gave them. */
const FORMER_CAMPAIGNS = ['world_protocol_c1'];

/** The campaign as the player gets it: the game's rooms with their own room edits laid over them. */
export function loadCampaign(): WorldData {
  const game = carryRoomEdits(createCampaign(), FORMER_CAMPAIGNS);
  const codeBase = codeBaseOf(game);
  const world = applyRoomEdits(game);
  world.codeBase = codeBase;
  return world;
}
