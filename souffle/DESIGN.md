# LE DERNIER SOUFFLE (English: LAST BREATH) — the book everybody works from

A second game, beside La Doublure. Nothing of La Doublure is imported, edited or imitated: no paper, no theatre, no poster, no ink.
Target: somebody who opens it for ten seconds says "wow, what is this?", and after ten minutes still wants to play.

## 1. The rules nobody breaks
- **Nothing religious**: no crosses, no two bars crossing at right angles that could read as one (window bars, valves, swords, masts, sails, tools), no
  pointed or stained church windows, no candelabra altar, no halo, no angel, no chapel, no tomb. Look at every screenshot for it.
- **No human face is ever drawn.** Irène exists by her voice, her tools, her shadow on a wall, her gloved hands.
- **Everything is made the way glass is made.** Three gestures only: a *blown* shape (surface turned around an axis), a *pulled* rod (tapered, along a curve),
  a *gather* (a soft drop). If a shape can't be blown, pulled or gathered it is iron, brick or sand, and stays dark and matte.
- **Light is the colour.** Rooms are dark. Colour comes from hot glass, flames, and light that went through coloured glass. No flat gradient fills, no neon
  outline, no particle confetti, no generic "fantasy glow". Few things, well lit.
- Every motion has weight: anticipation, stretch, settling. Nothing pulses on a sine wave alone.
- One new idea per room, shown before it is asked. Text on screen while playing: at most one short line, never needed to understand.
- 60 images a second on an ordinary laptop; more if the screen is faster. No allocation in the hot loop.
- French first, English too. Simple words. No jargon.

## 2. The story: one night, one cause, no random behaviour
**Before the game.** On the island of Verane, a glassworks burned one furnace for three hundred years. It closes tonight; the workers left by boat at dusk.
Irène, the last glassblower, stayed to finish one piece: a new lens for the lighthouse, because the old one is cracked. In the middle of her
breath, the storm came up and the cracked lens burst: the lighthouse went dark, with the boat still at sea. She put the piece down and ran to the lighthouse with a hand lantern.
**That unfinished piece is Goutte.** Half of Irène's breath is still inside her. That is why she moves, and why she hears Irène's voice.
**The cause of everything:** nobody feeds the furnace, so it is dying. When it is out, everything on the island hardens for good, and Goutte stays unfinished.
**What Goutte wants:** first, to know why she was left. Then, to bring the fire to the lighthouse before the boat reaches the rocks.

Each one she meets wants something that makes sense, and it clashes with hers:
| Who | What it is | What it wants | Why it stands in the way |
|---|---|---|---|
| **Les Pinces** (ch. 1) | the iron arm that carries hot pieces to the cooling oven | to do its job | it sees only heat; anything hot gets put away to cool |
| **Le Chœur** (ch. 2) | the bottles in the cellar, each holding the last breath of a worker | not to be forgotten | helps; one of them, the big demijohn **Basse**, blocks the way because opening the door means the draught that will empty them |
| **Orphée the peacock** (ch. 3) | the exhibition piece, the most beautiful, in the greenhouse | to stay as he is | he has a crack: heat would burst him, so he puts out every flame |
| **Madame Lustre** (ch. 4) | the chandelier of the ballroom, walks on her glass arms | to keep the last flames | they are all she has left; Goutte needs one |
| **Le Reflet** (ch. 4-5) | what Goutte looks like in the mirrors: finished, perfect, cold | to be real | it does everything she does, in the other state |
| **Le Sable** (all along; ch. 6) | the beach the glass was dug from for 300 years | to have itself back | every glass is a piece of it. It is not wicked: it was taken |

**The end.** At the top of the lighthouse Irène holds her lantern at arm's length and has no breath left. Goutte can:
1. *give the breath back*: she sets for ever as the lens, Irène breathes, the light turns, the boat comes in; or
2. *keep it*: she stays soft and leaves; she lights the sand of the whole beach instead, which chooses to become glass (possible only if the player was gentle with Le Sable and freed the bottles).
Boat and Irène are safe in both. The question is only what Goutte becomes.

## 3. The play: one button, two states
Move, jump, and **one button: hot / cold**. Free at any time, instant to the hand (a blend of 0.12 s to the eye).

**HOT** (soft, orange, gives light)
- Runs a little slower, with grip. Clings to brick and glass: walls and ceilings; slides slowly down.
- While clinging, push away from the wall: she **stretches** like glass on a pipe (up to 2.6 tiles). Let go or press jump: she **slings** the other way. The heart of the game.
- Oozes through grates. Lands from any height with a splat. Dies in water (thermal shock).
**COLD** (hard, clear, rings)
- Keeps her speed: slides with almost no friction, on floors and slopes; slides under low ceilings. Jump is lower but carries the speed.
- **Breaks thin panes** when she is fast. Skips over water like a flat stone when fast; sinks and walks on the bottom when slow.
- Bends light beams (prism). Too fast a fall on hard ground **shatters** her.
**The two together:** sling hot, turn cold in the air to keep the speed, cross a pane, turn hot to catch the wall. "High fall: hot. Water: cold."
Generous hand: coyote 0.1 s, jump kept in memory 0.12 s, corner correction, variable jump height. Death to alive again in under 0.7 s, at the last brazier.

Materials: `#` brick (cling), `=` glass block (cling, lets light through), `I` polished iron (no cling), `%` grate (hot passes), `|` `-` thin pane (cold + fast breaks it),
`~` water, `*` embers (make her hot), `:` sand (slow; hot fuses it into a solid glass path, from ch. 5), `/` `\` slopes.
Things: brazier (rebirth), beam + receiver, draught (a hot, hollow Goutte swells and floats), hanging lamp (cling and swing), conveyor, gather (collectable, a drop of coloured glass
that tints her for good, 3 per chapter), a worker's breath (the bottles: memories in one line).

## 4. The image
View: 28 x 15.75 tiles. References to think of: Blaschka's glass sea creatures, a hot shop at night, murrine canes, light through a bottle on a wall. Not "crystals", not "ice".
How it is drawn (WebGL2, `src/render`): back wall and depth → solids → light that passes *through* glass and takes its colour → glass objects written as normal + thickness + tint + heat →
one pass bends what is behind them (a little differently for red, green, blue), adds rim light and absorption → hot glass glows → bloom, film curve, faint grain.
Goutte is a drop with a soft skin. Inside: a big slow bubble (the breath) and two tiny bubbles that read as eyes. They lag, look where she goes, squeeze with fear. That is all her acting, and it is enough.
Palette per chapter: 1 furnace: soot, iron blue, orange. 2 cellar: bottle green, amber. 3 greenhouse: night blue, rose, leaf. 4 ballroom and mirrors: smoke, gold, violet. 5 lighthouse road: slate, sea green, white flash. 6 beach at dawn: sand, pearl, first pink.

## 5. The sound
No sampled library, no chiptune, no pad wash. Everything is struck, rubbed or breathed glass, plus iron, fire and a double bass.
- Goutte cold: each landing is a real struck-glass note, in tune with the music playing. Hot: wet, dull, low. The change: a tiny inhaled crackle.
- Music: glass harmonica (rubbed rims), struck bowls, bowed bass, a furnace heartbeat, breath. It *follows the play*: thin when she is cold, warm and full when hot, builds with speed, holds its breath before a boss.
- A four-note motif, "the breath", unfinished: its last note is missing all game long and arrives only at the end.
- The characters speak in glass: each has an instrument that follows the syllables of its line.

## 6. The bosses: none is a health bar
1. **Les Pinces**: sees only heat. Cold, you are invisible. Make it close on its own cooling pipe three times.
2. **Basse**: a demijohn that inhales and exhales the whole room; ride the breath, tune three necks to release it gently.
3. **Orphée**: opens a fan of glass that splits the light into blades; cold, send his own light back until he sees that you do not want to break him. Won by closing his crack, hot.
4. **Madame Lustre**: walks over the room, her flames are the only light; steal a flame, run, give it back in a better place.
5. **Le Reflet**: does what you do in the other state; a duel against yourself, side by side.
6. **Le Sable**: the whole beach. Run, then stop running.

## 7. Order of work
First, chapter 1 complete to final quality (opening, 14 rooms, Les Pinces, end), then the others, each at that level.

## 8. Who owns what (never edit a folder that isn't yours; ask the lead for a contract change)
`core/` contracts (lead) · `sim/`, `test/` rules and movement · `render/` light and glass · `actors/` how characters and creatures look and move · `audio/` · `levels/` rooms · `story/` words and scenes · `ui/` menus.
Run nothing on port 3141. Take screenshots with the ready-installed Playwright (software WebGL: slow, that is normal). At most one browser per agent at a time. Close what you start.
