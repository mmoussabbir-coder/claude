# Le Tirage (the print run)

**The station prints its own posters, one per room, by inking its spare parts and pressing them on coloured stock; Nova is one of those parts, and every time she dies the next copy is pulled.**

## Rules

- **A room is a sheet.** One screen, one composition, flat: no parallax, no gradient, no glow, no vignette. The room's name is set huge in the air, its number is painted on its thickest wall. Nothing decorates; what is on the sheet is a part (washer, gear, fan, flange, strip, bearing), a word, or light.
- **Four inks a chapter.** Coloured stock; two inks, A and B, of about the same lightness; the third colour where they cross (chosen, not computed); a dark key ink. Plates are 5 px out of register. A bare white is used for light and cuts.
- **Two inks belong to the game, never to the scenery.** Blue `#1b35ff`: Nova and what gives her something. Red `#ff3a1d` with white teeth and a black edge: what kills.
- **Square holds, round helps, pointed kills.** Colour is never the only sign. Solid ground is the key ink, cut exactly on the edge that blocks. A block that is not there now is only its cut line.
- **Halftone means light**, and nothing else. No outline except the white trap around Nova and tokens.
- **Gravity.** A squeegee is pulled from the old floor to the new one (0.3 s); behind it inks A and B have changed places and the register has slid the other way. The room tells you which way is down.
- **Death.** Her plates come apart (red, blue, black), a fresh sheet slides over with the next number, and she is printed again: paper, blue, black. The spoiled copy stays on the sheet, pale, with its number, where she fell.
- **Type.** Climate Crisis, one alphabet cast five times, each more worn: the type wears with the chapters and with each room's spoiled copies. B612, drawn for aircraft screens, for everything to be read. Both under the Open Font License.
- **Nova.** A washer for a head; its hole slides to where she looks and is her whole face (it shuts and opens on return). Cut-paper coat, two strips for legs, a stores tag on a string.

## Several players

Player 1 alone keeps the round head. In company each head is a different machine part (washer, gear, square plate, wing nut, flange with three ears, wheel with a cross, nut, half round) in her ink, with her number cut in it.

Who is who is decided in one place, `src/game/renderer/players.ts` (shape and number by slot, ink by chosen colour), for the game, the HUD, the lobbies, the results and the map. Numbers rise above the heads only when players hide each other, and wait at the edge of the screen for those out of view. `players.test.ts` checks that the inks stay apart, also for the colour-blind.

## Why it fits the story

Nova is a unit among units (N-0 left, N-7 wakes). A print run says it without a line: same plate, another copy, never quite in register. The rooms are built from the same parts box she came from. The last chapter's poster gives N-0 back her place, printed four metres high in two pale inks, holding the rope of the last ship.

## Twelve chapters

| | Stock / A / B / crossing / key | Parts |
|---|---|---|
| 1 La Chute | mint `#bfe4d2` / pink `#f6a7bd` / `#92cfae` / `#c58496` / `#0d3a37` | washers, flanges |
| 2 Le Labo | yellow `#f6cf3a` / `#e59fcb` / `#b9c94a` / `#a8704f` / `#2f1240` | pendulum, strips |
| 3 Le Noyau | pink `#f7a3b4` / `#ffc62e` / `#e97b98` / `#ea8d33` / `#420a22` | gears; words upside down |
| 4 Point Zéro | off-white `#e9edee` / `#cbd2d6` / `#f3e93a` / `#c4c13a` / `#17161b` | fans; letters blown over |
| 5 La Fonderie | clay, orange, brown-black | chains, gears, connecting rods |
| 6 L'Abîme | night stock, lilac walls: a negative | big washers; the dream is a hole in the sheet |
| 7 La Centrale | acid yellow-green, orange | bearings, windings |
| 8 Les Archives | manila, terracotta, sage | perforated strips |
| 9 Labo Cryo | cold grey, pink, slate | fins, flanges |
| 10 La Cathédrale | amber, coral, wine | rose-window fans |
| 11 L'Observatoire | dark green, salmon walls: a negative | bearings as orbits, halftone stars |
| 12 Les Amarres | lilac `#cdbbea` / `#ffe08a` / `#efa3b8` / `#f2a66e` / `#2b1645` | shackles, hull, portholes; the most worn type |

## What it does badly

- Five rooms have a composition of their own. The other 199 or so are laid out by rule: correct, coherent, less surprising. Each deserves ten minutes of a person.
- Nova is small against very loud sheets. Her white trap and reserved blue carry it, but this must be played by someone who has never seen it.
- The new copy covers the screen for about a third of a second at every death. Good the first time; perhaps too much the fiftieth. It may have to become a strip rather than a sheet in hard rooms.
- It is cheerful before it is lonely. The quiet of the story has to come from emptier sheets and from music.

## Powers and devices

Magnet, slow time, anchors, plates, waves, hurt: `src/game/renderer/affiche/powers.ts`. The list shared by the three printed looks, and when each is drawn, is in `src/game/renderer/powers.ts`.
