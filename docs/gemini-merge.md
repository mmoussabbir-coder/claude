# Merging the AI Studio (Gemini) version

On 21 December 2026 the user sent a version of the game made with Google AI Studio (Gemini). That
version started from this repository around commit `c38eb0a` (16 December), before chapters 7 and 8.

It was merged as a three-way merge:
- the base is `c38eb0a`;
- the AI Studio version was imported as is on branch `gemini-import`;
- ours is `feat/demo-reconstruction`, without the first same-screen multiplayer, which was reverted.

## Kept from the AI Studio version

- **Local multiplayer**, 2 to 8 players (one simulation, several players):
  - co-op and race;
  - rescue bubbles;
  - solid players;
  - **team chain**;
  - sync plates;
  - multi spawn pads;
  - echo twin;
  - camera framing the group.
- **Online multiplayer** with room codes, up to 8 players:
  - `server.ts`, a WebSocket relay;
  - `src/game/onlineClient.ts` and `src/game/onlineProtocol.ts`.
- **Level and world sharing** with GP- / GW- codes (Firebase).
- Options, save slots, first-launch screen, ending credits, race summary, ghosts.
- Audio and lighting rework.

## Kept from ours

- **All rooms and chapters.** The AI Studio chapters 7 (Le Cœur) and 8 (Le Cryo-Abysse) are not in the
  game. Its small edits to existing rooms (extra shards, chapter 6's ending) were not taken either.
  - Our chapter 7 is La Centrale and our chapter 8 is Les Archives.
  - Room ids are unchanged, so studio edits still apply.
- **The room solver** and its scripts (its cryo additions served the dropped chapter).

## Differences settled

| What | AI Studio | Now |
| --- | --- | --- |
| Zones 6 and 7 | Solar Glasshouse, Bio-Abyss | La Centrale, Les Archives (ours) |
| Its 4 new biomes | zones 6–9 | zones 8–11 (free for editor worlds) |
| ASCII `:` | horizontal energy gate | Tesla wire (ours); the gate is now `` ` `` |

The AI Studio version also added these ASCII legend entries, kept as is:

| Character | Block |
| --- | --- |
| `\|` | energy gate |
| `_` | bridge |
| `}` `!` `{` | cryo piston facing right, down and left |
| `J` | kinetic memory |

It also added two room options, `wireRuns` and `reaches`.

The AI Studio version's new entities are kept:
- `spawn_slot`: start pads for P2 to P8;
- plate options `soloHoldSec` and `syncGroup`.

## Fixed after the merge

- Online rooms could not pick chapter 8: the server capped the chapter at 7. It now uses
  `MAX_ONLINE_CHAPTER`.
- A share code drawn at random that starts with GP or GW was cut short, because those letters were taken
  for the prefix. A test caught it about one run in thirteen.
- `esbuild` was raised to ^0.27 so that `npm install` works without `--legacy-peer-deps`.

## Running

`npm run dev` starts the game and the online server on http://localhost:3000.
