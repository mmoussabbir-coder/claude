# Les Pinces — room c1-15

Not a fight: a machine at work, and she is the work. Irène wound it tonight for one last piece, so that the piece should cool slowly and not break. It is careful, it is patient, it has one sense. She wins by understanding what that sense is. Numbers are in `pinces.ts`; this file says what they are for.

## What it is
A rail under the ceiling (y = 3), a carriage, an arm of three bars that folds, a two-fingered hand. On the wrist, an iron cup with a **tongue of two metals**: it bends towards heat and reddens. The tongue is the whole face: *where it points is what it knows*. A **cooling pipe** feeds the arm with water, because it handles pieces at a thousand degrees. The pipe goes round the room and passes three times where she can lead it.

## The one rule
**It goes where the heat is. Cold, she isn't there.** Always true, all three phases, no exception. It never guesses, never cheats, never speeds up because the player is doing well.

What changes from phase to phase is *when* the heat is:
1. where she **was**,
2. where she **is going to be**,
3. what she **has warmed**.

## One grab, step by step (phase 1 timings)
| | s | seen | heard |
|---|---|---|---|
| looks | – | the carriage strolls along the rail, the tongue sways | a slow click, every 0.9 s |
| feels | 0.12 | the tongue snaps to her and reddens | one sharp click |
| finds | 0.75 | the hand opens, goes to a point above the target and *draws back* (anticipation: up 0.8 tile, last 0.2 s) | three clicks, faster and faster |
| takes | 0.20 | a straight line to the target | air, then iron |
| holds | 0.90 | shut. If it holds nothing, it opens a little, looks inside, shuts again (it *checks*) | |
| goes back | 1.10 | slowly. Harmless | a sigh of steam |

- The target follows her for as long as she is hot **and in sight** (a straight line from the cup to her that no wall cuts). It freezes in the last 0.2 s of "finds".
- She turns cold: the target stays **where she was at that moment**. It still goes there. Then it forgets.
- She turns hot again during "finds": the target jumps to her, the clock doesn't start again. (Hot is always a decision.)

**If it takes her**
- *Hot*: it doesn't hurt. It closes round her softly, carries her to the belt (1.6 s), lays her down and goes back to its rail. The belt runs to the oven at 2.2 tiles a second, 11 tiles from where it lays her: five seconds to run off it. In the oven, the door comes down, the light goes, she sets: back to the brazier. Press away from the hand while it carries her: she oozes out between the fingers after 0.5 s.
- *Cold*, still between the fingers when they close: she breaks. Back to the brazier. So: turn cold **and leave**.

After a return to the brazier the bites already made stay made. The brazier is at the left, x = 3, and is reborn in under 0.7 s like everywhere.

## Phase 1 — where you were
The upright pipe stands in front of the oven, right of the room, from ceiling to floor. It is wrapped in wet cloth and drips: the wettest thing in sight, lit from behind by the oven.
The room teaches it before the player tries it: as she comes in, **a forgotten hot goblet stands on the floor**; the arm finds it, takes it, lays it on the belt, and the oven shuts on it. Rule, danger and belt, shown in six seconds with nobody at risk. It passes right over her if she is cold.
- To win: be hot within 1.1 tiles of the pipe, turn cold, slide on. It closes on the pipe.
- Natural way: run to the right, hot, turn cold just before the pipe, the slide carries her past it.
- **Bite 1**: a jet of water across the floor on the right. The jaw is bent. The tongue too.

## Phase 2 — where you will be
A bent tongue feels the heat *ahead* of itself: it now aims at **where she would be in 0.55 s** if she kept going. Standing still changes nothing, moving changes everything: whoever runs hot from it, as in phase 1, runs into it. "Finds" is down to 0.55 s (two clicks). A faint red spot shows on the wall where it aims.
The second pipe is a high bend between two brick pillars that hang in the room (6 to 13, seven apart), out of reach of a jump. The stone foot under each lets her reach its lower end. The right side of the floor is under two fingers of water: hot is over there, for now.
- To win: hold the inner face of a pillar, stretch, sling hot towards the bend, turn cold in the air. It closes ahead of her, on the bend; by then she has gone on, cold, to the other pillar or under it. Thrown at 20 tiles a second, 0.55 s ahead is 11 tiles: beyond the bend. So the aim is **cut short at the first iron or brick on her way, and the bend counts as iron**. That is the point: it reasons straight, and the pipe is in the way.
- Also accepted, by design: from the other pillar, and off a jump from a pillar's foot (harder).
- **Bite 2** and the surprise.

## The surprise — it tidies the furnace
The high bend stood over the furnace. Its jet knocks down the **iron screen** that has hidden the fire from the tongue all this time, and it drowns the lamps. Dark. Music stops.
The arm rises behind her, for longer than ever. The tongue goes red to the root. It has found the biggest heat of its life, **and it isn't her**.
It turns its back on her, goes to the furnace, puts in its hand, takes out a lump of glowing glass, carries it across the whole room and lays it on the belt. Straightens it with one finger. Goes back for the next one.
It is funny for about three seconds. Then the furnace drops by a notch, with the sound from the opening. **It is putting the fire away, piece by piece, very well.** Nobody has to say what will happen if it finishes.
From here she isn't running from it. She has to stop it.

## Phase 3 — what you have warmed
The dark room is lit only by what is hot: the lumps going by on the belt, the furnace, and she.
A round trip takes 5.6 s: at the furnace 0 to 1.0, passes the main pipe going right 1.6 to 2.4, at the belt 3.0 to 4.0, passes the main going left 4.5 to 5.2.
The third pipe is the **main**: thick, black, across the middle of the room at y = 12, one jump from the right pillar's foot, three tiles right of the pillar. She can stand on it. Iron: hot, she warms it. It reddens under her, from the inside out.
- Heat of the pipe: +1 per 2.2 s of contact while hot; −1 per 7 s otherwise. It is seen, not counted: black, dull red, cherry, orange.
- If she is hot within 3.2 tiles of the hand as it passes with empty fingers, she is nearer than the furnace: it takes her. So: **hot while it is away, cold while it goes by.** Cold on a wet pipe she slides: short taps, not long waits.
- When the pipe reaches 1 the hand, on its way back, stops. Tongue down. Looks at the pipe. Comes back 0.4 s: a hesitation, the only one it ever has. Opens wide. Takes it.
- Nobody dies of taking time. The furnace stops dropping at its lowest notch (after nine lumps), and the arm then lays its hand on the bare embers and starts again. But the room is darker and darker: that is the only pressure.
- **Bite 3**: the main bends, splits. `boss: 'end'`. The scene `chapter1-end` starts from there, on the same picture, once she is on the floor (or after 2.5 s).

## What this must never become
Three hits in the same place. A bar that empties. An arm that hits the floor at random. Anger. It has never been angry; it stops because it has no water left, and the last thing it does is hold her up, carefully, the way it was built to.

## For the engineer
- Kinds: `tongs` (one), `coolpipe` (three, `bite: 1|2|3`), `goblet` (hot decoy), `belt` (a conveyor), `oven` (kills on touch; its door closes 0.3 s), `screen`, `lump` (up to four at once).
- Events: `{ type: 'boss', what }` with `what` one of `enter, show, feel, find, take, miss, caught, laid, oven, bite1, bite2, dark, turn, lump, warm, hesitate, bite3, end`.
- `tongs.data`: `phase` 0 to 3, `state` (`look feel find take hold back carry lay`), `clock`, `aimX`, `aimY`, `open` 0 to 1, `tongue` 0 to 1, `tongueA` (angle), `sees` ('her' 'lump' 'furnace' 'pipe' 'goblet' ''). `coolpipe.data`: `bitten`, `warm` 0 to 1.
- Same inputs, same result: it has no dice in it. The stroll is a fixed path.
- Heats it compares: goblet 0.8, her 0.7 (1 − distance / 40 of that), warmed pipe 1.2 at full, furnace without the screen 1, lump on the belt 0 (already put away). The highest wins; between equals, the nearest.
