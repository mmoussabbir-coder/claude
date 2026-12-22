# The Engineer's Notebook

**In one sentence:** the station is a book of coloured paper kept by N-0, the first unit, in brush and black ink; every Nova is a
blot of that ink in a worker's dungarees, and every one that falls is struck out in red and drawn again.

## Rules

| What | How it is drawn | Never |
|---|---|---|
| **What holds** | Solid black, cut in section like an architect's drawing, with one thin line in reserve inside the edge. Thick walls hold small rooms: a stove, a bath, coats, beds. | A solid edge drawn anywhere but on the blocking edge |
| **What kills** | Red: slashes of a pen, all ending in points. The Heart corrects in red. | Red for anything else, except the strike over a dead Nova and the Heart's own voice |
| **What helps** | White gouache: crystals, shards, lamps, wind, anchors, power lines, breakable walls. Ready = painted; spent = outline only. | White as decoration on what cannot be used (a planet or a sun is only paler paper) |
| **What holds for a while** | Outlined, paper inside: planks, bare beats. | |
| **Scenery** | The same paper, inked with water. One large motif in each room, no pure black. | A second motif to fill a gap |

**Order of work:** masses first, then line, then hatching. Hatching only does two jobs: the shadow a wall throws (constant depth, one
direction) and the turn of a round form. It is never a texture. Large bare paper stays bare: that is where one plays.

**Colours.** One paper and one ink by chapter; the greys are the two mixed. Red `#d9261c` (deep `#8e140f`), white `#fffdf3`.

**Light.** One lamp, up and to the left. When gravity turns over, the page does too: the hatching changes side, the notes read upside down.

**Line.** Brush, tapered, slightly unsure. Only Nova and what matters are alive (three takes, slowly swapped). Walls never boil.

**Type.** Mansalva, a print hand, for what the station says (menus, HUD, chapter names). La Belle Aurore, N-0's cursive, only for what she
wrote. A note tells something true about the room, or something she had to put somewhere. No filler. Both fonts are OFL.

**Nova** is a round blot, and the brush that made it left on one side: that loose stroke is her hair. It hangs the way gravity goes, streams
back when she runs, and makes a silhouette that is never symmetrical and never upright. Two white eyes do the acting. Dungarees with two
clear legs, boots, N-0's rope over the shoulder and coiled at the hip. She wears her own HUD: dungarees white = dash ready, in outline = dash
spent; end of the hair white = one gravity flip held. The HUD counts drafts, not deaths: `n° 7`, with the 6 struck out.
Never a hood, a point on top of the head, or a robe.

**Death and return** (0.5 s, timing unchanged): red stroke, blot, a smaller blot falls at the last safe place, contour stroke by stroke, ink. The
struck draft stays where she fell (the last 14).

## Several players

Player 1 alone is the usual Nova. In company each player has her own haircut, a scarf and dungarees washed in her colour, and her number on a dab of the same ink above her head.

Who is who is decided in one place, `src/game/renderer/players.ts` (shape and number by slot, ink by chosen colour), for the game, the HUD, the lobbies, the results and the map. Numbers rise above the heads only when players hide each other, and wait at the edge of the screen for those out of view. `players.test.ts` checks that the inks stay apart, also for the colour-blind.

## Why it fits the story

Dying and coming back is the story, so the page keeps it. The Heart does not kill in anger, it corrects: red ink is care that became a
cage. N-0 "stayed to hold the rope"; hers is the hand that drew the station, the rope Nova carries, and the last page, where she holds the
ship's hawser. The rooms inside the walls are the crew who left.

## Twelve chapters

| | Paper | Ink | Motif |
|---|---|---|---|
| 1 The Fall | ice `#a9c4c9` | `#101418` | two cliffs, a hanging lift, earlier Novas frozen in the ice |
| 2 The Lab | celadon `#c9cda6` | `#15150f` | a pendulum that swings on the beat of the blocks |
| 3 The Core | sulphur `#e3ab45` | `#1a0f0a` | the great wheel, turning |
| 4 Point Zero | wash blue `#7f9cc4` | `#0c1020` | the ringed planet; the station's outside |
| 5 The Foundry | brick `#d98f5c` | `#1b0e0a` | a ladle on chains |
| 6 The Abyss | sea green `#86b0a2` | `#0c1513` | the ribs of something older than the station |
| 7 Power Plant | insulating yellow `#d8c35a` | `#17130b` | columns of insulators |
| 8 The Archives | kraft `#d6c6a8` | `#17120e` | shelves, drawers |
| 9 Cryo | frost `#c5d3dc` | `#10141a` | three pods; the middle one is empty |
| 10 Glass Cathedral | honey `#e6c9a0` | `#1a100c` | a rose window |
| 11 Observatory | dusk `#9f9fbd` | `#100f1b` | an orrery |
| 12 The Moorings | evening `#e2b49c` | `#1a0f12` | the ship, the sun, N-0 holding the hawser |

Five rooms (one each in chapters 1 to 4 and 12) were composed by eye and have notes. The other 199 follow the same rules by code, with the
chapter's one motif placed automatically: each still needs an eye, and notes of its own.

## What it does badly, what worries me

- **Repetition.** One motif by chapter is strong for one room and thin for twenty. It needs three or four motifs a chapter.
- **The rooms in the walls** come from one box of about twenty drawings. After an hour the player will know the stove.
- **Nova over a dark part of the scenery** (hub of the wheel, shaded side of the planet) reads less fast than on bare paper. The line of
  reserve around her saves it; the motif should be composed away from the path.
- **White has two strengths.** A breakable wall is a very large white surface and can pull the eye more than the crystal beside it.
- **Menus are only dressed.** Title, HUD, pause and chapter card are drawn for this; options, lobby and sharing are the old layouts in ink
  and paper, still made of framed boxes.
- **Still in the old drawing** (none of it is in the campaign): enemies other than the turret, the boss and its bar, switched wires,
  levers, plates and crates of the old worlds, three editor tiles (energy gate, bridge, key door), the room editor.
- **Local co-op** was dressed (rope between chained players, white respawn ring) but not judged in play; its counters are only recoloured.
- **Colour blindness:** no rule rests on colour alone (points kill, solid masses hold, small filled objects help), but it was not tested
  with players.

Code: `src/game/renderer/look/` (canvas), `src/components/ink.tsx` and `src/ink.css` (interface). The former renderer is kept, uncalled,
as `renderFormer` in `src/game/renderer.ts`.

## Powers and devices

Magnet, slow time, anchors, plates, waves, hurt: `src/game/renderer/encre/powers.ts`. The list shared by the three printed looks, and when each is drawn, is in `src/game/renderer/powers.ts`.
