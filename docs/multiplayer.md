# Multiplayer

Up to 8 players on one screen, in co-op or as a race. It works in the campaign (title screen →
**Multiplayer**) and from the editor (**À plusieurs** in a room's toolbar, **Jouer ici à plusieurs** in
the world atlas).

## Joining (the lobby)

| Who | Join | Leave |
| --- | --- | --- |
| Controller | A | B |
| Left half of the keyboard (ZQSD / WASD, Space jump, Left Shift dash, F gravity, R back to anchor) | Space | Backspace |
| Right half (arrows, K jump, L dash, J gravity, O back to anchor; also Numpad 0 / . / 1 / 3) | K | Backspace |

- If only one player is on the keyboard, the whole keyboard is theirs (both sets of keys).
- **Tab** or **Y** switches the mode.
- **Page Up / Page Down** or **LB / RB** pick the chapter.
- **Enter** or **Start** starts the game. At least 2 players are needed.

## Rules

- Every player is in the same room.
  - The first one into the next room brings the others along: they appear where the leader is.
  - Until they find a floor in the new room, a death takes them back to its entrance.
- **Co-op**: one death restarts the room for everyone. The death counts only for the player who died.
- **Race**: a death sends back only the one who died. The first player into a room nobody has entered yet
  scores a point.
- The ↻ button next to the players (or **Restart** in the pause menu) restarts the room for everyone.
  Use it when a puzzle can no longer be solved.
- The camera follows the middle of the group. A player out of view gets their tag at the edge of the
  screen, pointing their way.
- Nothing is saved, and story scenes are skipped. A game together is nobody's progress.
- Player 1 is Nova as she is. The others are drawn in their color.

## How it works

`src/game/multiplayer/session.ts` gives each player a `GameSimulation` of their own, so Nova moves exactly
as she does alone.

Each frame, what one simulation changes in the shared world is sent to the others as an event:

| Event | What it carries |
| --- | --- |
| `switch` | a selector toggle |
| `crack` | a cracked wall broken |
| `crystal` / `crystalBack` | a dash crystal taken, or back |
| `collect` | a shard or a power module (everyone gets the power) |

Remote events are applied quietly: no sound, no freeze frame, no shake, no message.

After a death, every simulation takes the room's state from one of them (`resync`).

Other files:

| File | What it does |
| --- | --- |
| `multiplayer/devices.ts` | reads each player's controller or half of the keyboard |
| `multiplayer/quietAudio.ts` | lets only player 1's simulation play the room's sounds; the others play only their own Nova's |
| `renderer/worldPass.ts` (`drawPlayers`) | draws the other players, colored, with their tags |
| `GameSimulation.cameraGroupFocus` | the point the camera follows |

Tests: `src/game/multiplayer.test.ts`.

## Not shared yet (v1)

- Enemies, keys and doors run in each player's simulation on their own.
  - A turret aims at each player separately. The shots fired at another player are drawn too, ringed in
    that player's color.
  - The campaign has only 3 turrets, no keys and no other enemies. This matters more in worlds made in
    the editor.
- Moving platforms follow the clock, so they are in the same place for everyone.
- The minimap and the HUD's numbers (deaths, shards) are player 1's.

## Online (next step)

The events above are what would go over the network: `session.frameEvents` holds the frame's events,
and `session.applyRemote(events)` plays the ones received.

Playing online needs a small relay server that the players' browsers connect to, to pass the events and
the other players' positions along. Where to host it is still to decide.
