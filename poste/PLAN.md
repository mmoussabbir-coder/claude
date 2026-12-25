# Poste restante, the great round: the plan everyone works from

The game grows from 4 chapters, 26 rooms and 2 adversaries to **8 chapters, about 75 rooms and 8 adversaries**. Read `DESIGN.md` first (look, story so far, play), then this. When both disagree, this one is right.

What the player asked for, in their words: more ideas, more time to play, a wider story, bosses more interesting **and harder**, and new ones. What they have said before and still holds:
- Drawn, flat, chalk on black paper. Never glass, never 3D, never realistic. **No purple, no pink.**
- **Nothing religious.** Watch crossing window bars, masts, poles with a crossbar, signs, steeples, fences, crossed strokes: nothing may read as a cross.
- They do not want to read while playing, and do not want help on the screen that makes a boss easy: no arrows, no blinking target, no sentence that says what to do. The rooms before teach the gesture; the boss surprises.
- Bosses must stay readable: every blow is announced by the body of whoever gives it. Hard, but never unfair.
- Do not change how Léon moves (`src/sim/tune.ts`, `walk`, `swim`).

## Story
**The way there (night), chapters 1 to 4.** Léon carries the letter "held for collection" to Margot, at the station, before the 6:10 train.
**The way back (day, then evening), chapters 5 to 8.** Margot has read it. She lets the train go. But Anatole has said that once the train has left he will leave too: he will believe she is on it. She writes an answer. Gaspard will bring her round the mountain by the railway, which has to be cleared: she will be there late in the evening. Somebody must arrive before Anatole goes. The snow bridge of the pass has fallen in the thaw, so Léon cannot go back the way he came: by the thaw, the lake and the mountain.

**Rousse**, the vixen, robs the post on the road every winter. She opens everything, throws away what is not hers into the snow: that is why letters lie everywhere. She is waiting for one letter. She is told "nothing for Rousse". True: the one that comes every winter is addressed to *Églantine, at the sawmill*, her name as a child. The sawmill is closed, so Anatole keeps it: held for collection. Nobody ever told her. (The same fault as with Margot: this is what the game is about. A letter waits, and nobody says so.)

Who says what, and when (scenes; short, each line gives a fact or hides one; nobody ever explains the whole):
1. `1-1` Anatole: as today, plus: "When the train has gone, I will go too. I have nothing left to keep."
2. End of ch. 1, after **Rousse**: "Twenty bags I have opened. Never one for me." "What name?" "Rousse." "I have nothing for Rousse." "They always say that."
3. `2-1` Firmin: as today. `2-7` Gaspard: as today.
4. `3-7` Hortense: as today; if the player brings her letters, she who said "nobody writes to me" gets them.
5. Start of the train room, or just before: the brakes are frozen; at this speed it will not stop at the station, and the station is the end of the line.
6. `4-6` Margot reads (as today) and lets the train go; her answer; the last sack of the station, with one letter in it for "Églantine, at the sawmill. One comes every winter. The sawmill is closed, so Anatole keeps them."
7. ch. 5 **Barnabé** the bear, woken by the thaw: a noise in his den. After the fight he remembers the sawmill, and the little girl there who had red hair and bit.
8. ch. 6 **Ondine** the otter keeps the ferry. The old pike has hooks in his jaw, which is why he breaks everything: Léon takes them out. Nobody is wicked here.
9. ch. 7 **Aristide** the chamois keeps the refuge. Every Sunday for twenty years he has seen a postman stop at the pass, look at the station's lamp, and turn back. The adversary is the slope itself.
10. ch. 8 Rousse has taken the answer. She has not read it: it is not for her. The true duel, in front of the closed sawmill. After: "What did they call you, when you were small?" He gives her the letter. From her mother, who works at the far end of the line, and has kept a bed for her. "Come." There are no more trains. Gaspard: "The line is closed to trains. Not to me."
11. Last room: the village at night. Anatole on his doorstep, his bag in his hand, the lamp out. The answer. He lights it again. Then the plough comes in, Margot steps down. "You can put it out now, Anatole. I am here." Everybody whose letters were delivered is there.

**The letters to find** (one or two per room) are what Rousse threw away. All those of a chapter are for one person: 1 **Berthe** the goose, baker of the village; 2 **Firmin**; 3 **Hortense**; 4 **Gaspard**; 5 **Barnabé**; 6 **Ondine**; 7 **Aristide**; 8 they are Anatole's own, the Sunday letters he never sent, thrown away this very evening: for Margot.

## Chapters
| | name | rooms | teaches | adversary (`boss` kind, room) |
|---|---|---|---|---|
| 1 | Le dernier soir | 10 | snow, the lunge, the bent branch, crows | `fox` Rousse, the first time: she dives too |
| 2 | La route | 10 | crust, snowballs, icicles | `plough`, remade |
| 3 | La forêt | 10 | powder, the eyes, branches | `owl`, remade |
| 4 | Le premier train | 9 | wind, the race | `train`, fought along its roofs, then `4-6` the station |
| 5 | Le dégel | 9 | rotten snow, floes, water that runs | `bear` |
| 6 | Le lac | 9 | swimming, breath, thin ice | `pike` |
| 7 | La montagne | 9 | cold, lamps, a storm that hides everything | `slope`, the avalanche one climbs |
| 8 | La dernière lampe | 9 | everything | `rousse`, then `8-9` the village |

Each room has **one idea of its own**, shown safely, then asked for, then turned over. 40 to 80 tiles wide or tall, 15 to 40 seconds for someone who knows it, one or two mailboxes (one at the start always), one letter off the easy way that asks for something clever. Vary the shapes: tall ones, ones that go down, loops, one with a view. Difficulty about 5/10 at the start of the game, 7.5 at its end, the bosses a notch above. Never a blind jump; never a death one could not see coming.

Existing rooms keep their id and stay as they are unless the plan says otherwise. New ones take the next free numbers; the order is the order of the array. The boss is last (except ch. 4 and 8, where the station and the village follow).

## Adversaries
Three to four blows (`need`), and **a phase per blow that is truly different**: other attacks, another rhythm, and **the ground changes** (snow taken away, crust, thin ice, planks, water, wind...). Blows already given are kept after a fall. A fight won by someone good lasts 60 to 120 seconds without a fall. After a fall one is playing again in under a second. Little waiting: he must always have something to do. The key gesture is one the chapter has taught. The player should discover it, then feel clever; and each phase must ask it in a new way.

## Tiles, things, movers
All in the head of `src/sim/world.ts` and `src/sim/movers.ts`. New ones: `m` rotten snow, `w` `{` `}` water, `i` thin ice, `Y` bent branch, `O` bubble of air, `A` lamp, `V` crow (a dive at it kills nothing: it flies off, throws him up and gives the dive back), `N`/`n` snowball rolling right/left, `X` icicle (hang it under something solid), `F`/`E` floe drifting sideways / up and down. Room options: `slide watch train boss gust cold dark hour path`.

## Files: who owns what
One owner per file. Do not edit a file you do not own; if you need something there, do without, or say exactly what in your report.
- Chapter N: `src/rooms/chN.ts`, `src/chalk/decor/chN.ts` (digits on the map), its boss: `src/sim/boss/KIND.ts`, `src/play/bosses/KIND.ts`, `src/sound/more/KIND.ts`, `test/bots/KIND.ts`, `test/boss-KIND.test.ts`. A boss's drawing used elsewhere too goes into its own file in `src/cast/`.
- Story: `src/play/story.ts`, `src/cast/people.ts`, `src/main.ts`, `src/ui/`, `src/play/save.ts`.
- Picture: `src/chalk/sky.ts`, `src/chalk/ground.ts`, `src/play/show.ts`, `src/play/life.ts`.
- Music: `tools/music.ts`, `public/music`, `src/sound/index.ts`, `src/sound/bank.ts`, `src/sound/more/life.ts`.

## Checks
- `npx tsc --noEmit -p .` (in `poste/`), `npx tsx --test test/FILE.test.ts`. `test/rooms-N.test.ts` proves that every room of chapter N can be crossed, every letter taken, every mailbox left. `test/bosses.test.ts` is true of all bosses. Your bot (`test/bots/KIND.ts`) must win without a fall, by playing like someone who has understood, and without knowing hidden numbers.
- Look with your own eyes: `node tools/look.mjs OUT 1-7` (read its head). Then open the pictures. A room that is proven but ugly or dull is not done.
- The machine has 4 processors for everybody: one heavy command at a time, `nice` in front, `--test-concurrency=1`. Prove one room while you work on it, all of them once at the end.
- Code like the code around: dense, plain words, comments say why. No new package.
