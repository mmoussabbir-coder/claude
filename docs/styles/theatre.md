# The model theatre

**The whole game is one stage model in pale card, built and lit by hand; somebody keeps a follow spot on a puppet with a lamp for a head, and each time she breaks lets the next one down.**

## Rules

1. **Nothing is painted, everything is lit.** The set is always the same pale card (`#e9e8dd`). A chapter only changes the gels in front of the lamps. Shadows are never a darker version of the light: they lean to the other side of the wheel.
2. **Three things have a colour of their own.**
   - Red lacquer `#c8281f` (lit `#ff6a4d`, dark `#7a1512`) kills. Always pointed or hooked, always with a bare tip. Nothing else may be red (the old parts listed at the end still break this).
   - Yellow enamel `#f4b62c` is Nova. Brass `#c79a4b` / `#f6dc9c` helps her (key = dash, plumb bob = flip, ring and pulley = grapple).
   - Ink `#17151a` outlines what can be touched. Scenery has no outline.
3. **Matter says the rule.** Pale board: solid. Clear sheet with white edges: ice. Plank on two strings: will drop. Torn brown paper on a frame: can be dashed through. Dashed outline: not there now. What floats hangs on a thread.
4. **Two lamps draw the picture.** The house light hangs on the side gravity comes from; a flip swings it over, and every shadow, string and pale edge changes side. The follow spot has a hard edge, arrives a little late, and closes on her when she falls.
5. **Cut shadows, few planes.** Back cloth (0.5), one near set piece (0.8), playfield with real box depth. The front edge drawn is the edge that blocks.
6. **Two voices in type.** League Gothic: letters cut out of board (names, numbers, menus). Reenie Beanie: the pencil of the Heart (room names, notes, its lines). Both OFL, in `src/assets/fonts`.
7. **Interface = things hung in front of the set.** Card tags on strings, cut shadow, square corners. Deaths are not counted as failures: the tag says which Nova is on stage.

| Chapter gel | light | middle | dark | shadow |
|---|---|---|---|---|
| 1 Fall | `#cfe6ea` | `#457493` | `#0a2038` | `#05142a` |
| 2 Lab | `#e9f0c6` | `#6d927c` | `#10292c` | `#071a1e` |
| 3 Core | `#ffb45c` | `#8c4d63` | `#1f1130` | `#140923` |
| 4 Point Zero | `#3d4a68` | `#384152` | `#0a0c16` | `#04050c` |
| 12 Moorings | `#ffcaa4` | `#8a6382` | `#251f3e` | `#120e26` |

## Several players

Player 1 alone is the usual marionette. In company each player wears her own enamelled lampshade: eight shapes, her colour, her number painted on it. Each has her own spotlight, strings and fallen puppets. Waiting to come back, she hangs in a hoop.

Who is who is decided in one place, `src/game/renderer/players.ts` (shape and number by slot, ink by chosen colour), for the game, the HUD, the lobbies, the results and the map. Numbers rise above the heads only when players hide each other, and wait at the edge of the screen for those out of view. `players.test.ts` checks that the inks stay apart, also for the colour-blind.

## Why it fits the story

The Heart replays the same descent with one Nova after another: that is a rehearsal. The spot is its attention, the pencil its voice, the strings its hand. The earlier Novas hang in the wings. N-0's false sky is a painted cloth with lamps behind the holes, and the stars she collects are tin ones that fell from it.

## The twelve chapters

1. **The Fall**: a shaft cut in nested cards. Steel blue.
2. **The Lab**: tall folding screens, the earlier Novas on their rail, a metronome that knocks with the boxes. Mercury green.
3. **The Core**: footlights and the mouth of a furnace. Amber on plum.
4. **Point Zero**: black box, painted sky, a card moon; the wind is silk ribbons. White on black.
5. **The Foundry**: the furnace again, seen from the side; rows of red cut waves. Tungsten.
6. **The Abyss**: the shaft by night; loose pieces of the painted sky to dash through. Deep blue.
7. **The Power Plant**: the lighting desk of the theatre itself, its cables as rails. Grey-green, straw.
8. **The Control Room**: columns and bells. Dust and candle.
9. **Cryo**: sheets of clear film, the coldest gel. Ice blue.
10. **The Cathedral**: columns, and coloured gels as stained glass, the only place where colours mix.
11. **The Observatory**: the painted sky lit from the front; its big tin stars turn. Violet.
12. **The Moorings**: the fly floor, all ropes; a ship that is a cut-out and never left. Dawn rose on indigo.

## What it does badly, what worries me

- Nova is 32 px high at 720p. The spot finds her at once, but the finer acting (filament, key, number on the chest) is only visible large.
- The spot is brightest around her, so a far danger is dimmer than before; the red is drawn again over the shadows to make up for it.
- Every wall is the same card: long corridors with few openings are plain. They need more flats, pins and pencil notes.
- Six set motifs serve twelve chapters. 5 to 11 have their gels but still borrow their scenery.
- The title and the chapter card are stronger than an average room: rooms should be composed one by one, not by seed.
- Still in the old neon look: portals, tesla nodes and wiring, electro wall, laser and energy gates, cryo piston, kinetic blocks, light bridges, key doors, pressure plates, enemies and boss, exit door; pause, options, full map, chapter select, saves, multiplayer and editor screens.

## Powers and devices

Magnet, slow time, anchors, plates, waves, hurt: `src/game/renderer/theatre/powers.ts`. The list shared by the three printed looks, and when each is drawn, is in `src/game/renderer/powers.ts`.
