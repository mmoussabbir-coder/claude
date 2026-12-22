# The sound of each look

**Each look has its own players, its own music and its own effects. `neon` keeps the first sound of the game, untouched.** Everything is computed: no recorded file.

## Theatre: a small mechanical orchestra under the stage

- Players: music box, toy piano, plucked strings, double bass, wheezy reed organ, singing saw, small bells; pegs, spoons, cogs, cloth, tin.
- Time limps: waltzes (chapters 1 and 3 use 3 and 4 beats), 7 beats for the lab, 6 for the sky. D minor and near it, with the lowered second (bII) for what is sinister.
- Effects: wood, string, cloth, tin, bells, counterweights. Death is strings that snap and limbs that fall in a heap.

## Poster: the print shop is the rhythm section

- Players: upright and slapped bass, clavinet, muted horn and brass, paper on a comb; press, claps, stapler, ink rollers, guillotine, stamps.
- Few big shapes, syncopated, dorian and mixolydian: 87 to 136 beats a minute, a 5-beat archive, a 12/8 print run for the ending.
- Effects: paper cuts, stamps, press, rollers, staples, type metal.

## Notebook: one piano, one string, a pen

- Players: felt piano, a solo bowed string; breath, nib, page, a clock, drops of ink.
- Slow (50 to 78, except the orrery and the boss), much silence. Minor and dorian, then **major from the last chapter on** (`La dernière corde`): memory and grief open on hope.
- Effects: nib, pages, drops of ink, breath, taut rope, felt piano.

## Rules

- **Nova's motif is in every piece of every look**: `5, 1 2 3 7, 1` (up from the fifth to home, two steps more, down to the note under home, and home).
- One score per place (zones 0 to 11) and per scene (title, ending, finale, rest, heart, boss). A chapter is a variation of its look: other key, speed, order and players (`vary.ts`). A piece lasts 77 to 251 s, then comes back in another order when it has one.
- **Notes stay in the scale of the piece or in its chord.** Chromatic steps lead to the next chord; anything else resolves by step. `audio.test.ts` checks it.
- The music answers the game: standing still thins it (`need`), slow time plays it at 0.8 behind the existing filter, the boss has its own piece (faster in overdrive), a pause keeps the place.
- **An effect says the same thing in every look**: same moment, same loudness, near the same length. Pitched effects take the key of the piece being played.
- The two passages of the story follow the picture: both read `renderer/passageTimes.ts`.

## Where things are (`src/game/audio/looks/`)

| | |
|---|---|
| `dsp.ts` | the instruments and materials, as pure functions |
| `score.ts`, `vary.ts`, `*Music.ts` | how a score is written, and the scores |
| `band.ts` | who plays, where they sit, how loud |
| `matter.ts`, `effects.ts`, `moments.ts` | materials, effects of each look, which engine method plays which effect |
| `passages.ts` | the two passages, and the short signature heard in the editor |
| `bank.ts`, `dspWorker.ts` | computes sounds ahead of time in a worker, and forgets old ones (48 MB at most) |
| `player.ts`, `sound.ts` | plays the scores; one look's music, effects and room |
| `levels.ts`, `trims.ts` | measured levels: do not set by ear |

`audioEngine.setStyle(style, passage)` puts a look on; `audioEngine.previewStyle(style)` plays its signature.

To add a sound method to the engine, add it to `MOMENTS` too: the tests refuse one that would stay neon in every look.
