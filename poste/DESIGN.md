# Poste restante

**Status:** complete from the first evening to the last picture: four chapters, 26 rooms, two adversaries, seven scenes. The user picked the chalk style ("Style 3 craie") on 25 December. Two looks were turned down before: glass, and 3D felt (too realistic, reads as generated). The game is flat, drawn, 2D.

A precision platformer drawn in chalk and pastel on black paper. Nothing religious (watch window bars, fences, poles, masts, signs).

## Picture (`src/chalk`, `src/hare`, `src/play/show.ts`)
- Everything is made of strokes. A `Pen` collects shapes and strokes; the graphics card lays them, then the tooth of the paper eats into them. The black of the paper is a colour: leave it bare.
- A room is drawn once into tiles when it opens. Only what moves is redrawn every picture. The sky turns around the sun, about ten times a second.
- Colours mean something. White and pale blue: snow, he can dive. Hot orange-red: brambles, they kill. Red: his scarf and the letters' seals. Yellow: people are there (windows, lanterns, mailboxes). No purple.
- Under the snow the picture turns cold and the music goes far away.

## Story (`src/play/story.ts`, people in `src/cast`)
Léon, a hare, is the last postman of a valley. Tonight the post office closes. One letter is left: it was "held for collection", so its addressee had to come and ask for it, and nobody ever told her. At 6:10 the first train takes away whatever is left. The letter is for Margot, who keeps the station and leaves on that same train, because the station closes too.

Who wrote it? Nobody says it; the player puts it together:
1. Anatole, the old badger who taught Léon the job: "Let it go with the train." (1-1)
2. Firmin the marmot: twenty years ago a postman went out with a letter, came back with the same one, and said it snowed too hard. It was not snowing. (2-1)
3. Gaspard the boar, plough driver: a postman rode with him to the station every Sunday. There is no post on Sundays. (2-7)
4. Hortense the owl: two lamps, one at the station, one at the post office, each waiting for the other to go out. (3-7)
5. Margot knows the hand: it was on every parcel. "I have brought you thousands of letters. Not one was from me. This one is." The train comes; she goes the other way. (4-6, then the last picture)

A scene stops the play, comes nearer, and can be skipped. His own thoughts (`WORDS` in `src/rooms`) show only when he stands still: nobody reads while jumping.

## Play (`src/sim`, 120 steps a second, no picture in it)
Run, jump, and one button of its own: dive. While it is held, snow is water. He goes in, steers, and bursts out with speed; a jump at the moment he comes out gives more. In the air the same button is a lunge, given back by the ground, by snow or by a snowflake. Mailboxes are checkpoints. Letters are optional and count once he has landed with them.

Each chapter brings something: **1** snow, and the avalanche to outrun; **2** crust (`c`), hard until one falls on it with the dive held; **3** powder (`o`), which falls soon after it is touched, and the owl who watches (`watch`): hide under the snow or a tall fir; **4** wind (`< > ~`), which does not exist under the snow, and the train to race.

Adversaries (`src/sim/boss.ts`): the plough, whose driver is asleep (dive under the blade, come up behind, ring the bell three times); the owl, who strikes where she thinks he is (stay under the snow, she gets stuck, touch her). Blows given are kept after a fall.

`src/sim/solve.ts` plays each room with real button presses. `test/rooms-*.test.ts` (side by side, `node --test`) prove that every room can be crossed, every letter reached, and every mailbox left again; `test/boss.test.ts` beats both adversaries with a plain player (`test/bots.ts`).

## Sound (`src/sound`, `tools/music.ts`)
Noises are built in the browser from snow, chalk, tin and paper. Each chapter has its own tune and each adversary too: waltz, road, forest (five to the bar), dawn (the first evening's tune, note for note, over major chords), home. Rendered to `public/music` by `npx tsx tools/music.ts <dir>` then encoded with ffmpeg. The song part is heard when he goes, only the strings wait when he stops.

## Checks
`/?script&room=1-3` gives `window.quick([[seconds, {x, y, jump, dive}], ...])`. `#fps` shows the speed.
