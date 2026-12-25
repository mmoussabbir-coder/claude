# How far she goes: numbers for drawing rooms

All measured by playing the rules (`npx tsx souffle/src/sim/measure.ts`, `-v` for the paths). In tiles and seconds. **Bold = what to design with** (a margin is already taken off).

## Her size, and where things go
| | wide | tall | |
|---|---|---|---|
| hot | 0.76 | 1.12 | needs **2 tiles** of height. Does not enter a gap one tile high |
| cold | 0.76 | 0.84 | slides through a **gap one tile high** |
| hot, already in a one-tile gap | 0.76 | squashed | crawls out at 3.3 tiles/s, cannot jump in there |
| the end of a stretch | 0.76 | 0.80 | can be stretched *into* a one-tile gap |

- `start`, `exits[].at`: **whole numbers name a cell**, she stands on its floor. Anything with decimals is the exact middle of her body.
- Point things (brazier, gather, breath, lamp, beam, receiver, prism): whole numbers = middle of that cell.
- Wide things (draught, conveyor, cart, door): x, y is the **top left corner**, then w, h.
- Exits: `from`..`to` are the rows (or columns) of the opening, both included; those border cells must be air. A `down` side with no exit is a deadly pit. Upwards the top row goes on for ever: a wall that touches row 0 can't be jumped over. Left and right without an exit are iron.
- `|` stands in the middle of its cell, `-` is flush with the top of its cell (0.2 thick). A pane breaks as a whole: every touching `|` in the column, or `-` in the row.

## Jumps
| | height | shortest tap | in the air | running, flat to flat |
|---|---|---|---|---|
| hot (runs at 7.4) | 3.14 → **step of 3** | 1.5 | 0.79 s | 5.9 → **gap of 5** |
| cold (runs at 8.6) | 2.12 → **step of 2** | 1.0 | 0.68 s | 5.8 → **gap of 5** |
| cold at 12 / 16 / 20 | same 2.12 | | 0.68 s | 8.0 / 10.7 / 13.4 → **gap of 7 / 10 / 13** |
| hot, off a wall | 2.7 | | | back at the same height 5.5 away → **shaft up to 5 wide** |
- The gap numbers count from edge to edge; the generous hand (0.1 s after the edge) adds about 0.6.
- One brick wall alone can be climbed by jumping (about 5 tiles/s). **To forbid climbing: iron, sand or embers.**
- Full speed after 0.13 s hot; hot stops in 0.35 tile.

## Holding on (hot, on brick, glass, panes, melted sand; not iron, sand, embers)
- Walls: she takes them when pressed against them near the top of a jump or falling, and always when thrown at them. She stays still 0.35 s, then creeps down 0.9 tile/s (6.5 with down held).
- Ceilings: **with up held**, or thrown at them. She stays as long as wanted and creeps along at 2.2 tiles/s. A brick ceiling over a pit is therefore a slow road; make it iron if it shouldn't be.

## The stretch and the sling
Hold a direction away from the surface: she is pulled that way, up to 2.6 tiles, full in 0.38 s (half in 0.11). Let go, or jump: **the hold snaps and she flies the way she was pulled** — away from the wall, never into it. From a wall: up, up-away, away, down-away. From a ceiling: down and the two diagonals. Not from the floor.
Full pull = 20.3 tiles/s. From the middle of where she held (the pull itself is included):

| sling | rises | back at the same height | 4 tiles below |
|---|---|---|---|
| **up** (wall) | 9.5 → **8** | 1 to 3 away | |
| **up-away**, hot, forward held | 5.9 → **5** (8.2 across) | 12.7 → **12** | 14.4 |
| **up-away**, cold right after | 5.9 → **5** (8.7 across) | 15.3 → **14** | 17.2 |
| **away**, hot | 0 (flat for the first 5) | 5.4 | 12.5 → **12** |
| **away**, cold right after | 0 | 5.4 | 13.0 → **12** |
| **down-away** (wall or ceiling) | – | – | 4.1, at 45° |
| **down** (ceiling) | – | – | straight down |
| up-away, half a pull (0.1 s) | 3.1 | 6.8 | |
- Turning cold *while* pulled also slings her, already cold.
- The top of the "up" sling is thrown 1 tile away from the wall, so she can take the same wall again.
- Something in the way shortens the pull and so the speed: she needs **3.5 free tiles** for a full one.
- The aim helps by up to 11 degrees towards a lamp or a drop of colour.

## Cold and speed
- Pane breaks at **11 tiles/s** or more, across or down. A cold run (8.6) is not enough: it takes a slope, a sling, or a fall. **A cold fall of 1.5 breaks a lying pane, so does her own cold jump.** She keeps 93 % of her speed.
- Slopes (cold, holding forward), speed at the foot:

| height | from rest | arriving at 8.6 |
|---|---|---|
| 1 | 12.0 | 12.9 |
| 2 | 15.6 | 16.1 |
| 3 | 18.3 | 18.6 |
| 4 | 20.5 | 21.1 |
| 6 | 24.7 | 24.9 |
| 8 and more | 27 (the most) | 27 |
- Going up a slope takes the same away: 10 climbs 1 high, 14 climbs 2, 17 climbs 3, 20 climbs 4. Above 9 she **flies off the top of a ramp** with her speed. Cold and slow she cannot walk up a slope. Hot she walks both ways.
- Flat slide, hands off: 8.6 → 21 tiles, 12 → 41, 16 → 71. In a room, a slide does not stop by itself. From 12 she can still break a pane for 6 tiles, from 16 for 36.
- Cold against a wall she bounces back at a quarter of her speed; turning hot within 0.12 s of the knock still catches it.
- **Fall that breaks her: 7 tiles** onto brick, glass, iron, melted sand (6.5 is safe → **6**). A sling or jump upwards counts from its top. Sand, embers, water, slopes and panes don't break her. Hot: any height.

## Water
- Hot: dies (she has 0.05 s to turn cold).
- Cold at 9.5 or more, falling on it: skips. Holding forward: 10 → 1 skip, 3 tiles; 13 → 3 skips, 9; 16 → 5 skips, 16; 20 → 6 skips, 23; 25 → 8 skips, 36. Jump pressed as she touches: a big skip (1.8 high) that costs no speed.
- Slower she sinks. On the bottom: walks at 4.4, jumps 3.7 high. Out of water 1 / 2 / 3 deep her feet get 0.85 / 0.55 / 0.2 above the surface, so a bank level with the surface can be climbed from **3 deep**, not more.

## The rest
- Grate: hot she sinks through at 1.6 tiles/s, moves inside at 4.2 in every direction (up 3.4) and may jump out of it. A sling loses about 7 tiles/s for each tile of grate. Cold: solid ground. Turned cold inside it, she comes out before it closes.
- Embers: solid; touched, she is hot, and stays so while she touches.
- Sand: hot at half speed, jump 0.86; cold, it brakes her hard. Softens every fall. From chapter 5, hot, it melts under her in 0.1 s into slippery glass.
- Draught: carries her (hot) at its `speed`; an up-draught holds her bobbing at its top edge. She leaves it swollen and falls slowly for half a second.
- Lamp: `len` 3 to 5 feels best. Hang on hot, push with the swing: the first reaches 40°, the second 75° (at most 80°). Let go with jump (speed + 10 upwards) or by turning cold (exact speed). She hangs 0.5 below the lamp.
- Cart: iron unless `matter: 'brick'` (then she can hold it). Jumping off adds its speed. It waits rather than crush her. Doors too.
- Light: cold, the ray goes to her heart and leaves in the direction **held or last held** (8). With up or down held she stands still and only turns the light: up+right without moving. Hot, it goes through her unchanged. It stops on brick, iron, sand, embers, slopes, iron carts and doors.
- Dead to alive: 0.55 s. Panes, melted sand, carts and doors are as they were; drops and bottles stay taken.

## Can it be finished?
`npx tsx souffle/src/sim/prove.ts <room id>` looks for a way from the start to an exit and says how long it took (see `walker.ts`).
