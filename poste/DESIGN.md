# Poste restante

**Status:** the user picked the chalk style ("Style 3 craie") on 25 December. First playable trial: six rooms, "Le dernier soir" to the avalanche. Two looks were turned down before: glass, and 3D felt (too realistic, reads as generated). The game is flat, drawn, 2D.

A precision platformer drawn in chalk and pastel on black paper. Nothing religious (watch window bars, fences, poles, masts, signs).

## Picture (`src/chalk`, `src/hare`, `src/play/show.ts`)
- Everything is made of strokes. A `Pen` collects shapes and strokes; the graphics card lays them, then the tooth of the paper eats into them. The black of the paper is a colour: leave it bare.
- A room is drawn once into tiles when it opens. Only what moves is redrawn every picture. The sky turns around the sun, about ten times a second.
- Colours mean something. White and pale blue: snow, he can dive. Hot orange-red: brambles, they kill. Red: his scarf and the letters' seals. Yellow: people are there (windows, lanterns, mailboxes). No purple.
- Under the snow the picture turns cold and the music goes far away.

## Story
Léon, a hare, is the last postman of a valley. Tonight the post office closes for good. One letter is left in the "poste restante" box: it has waited twenty years. He decides to deliver it before the first train takes the mail away. On the way, each person he meets knows a piece of who wrote it and to whom. It was written by the old postmaster who taught him the job, and who never dared deliver it himself.

His thoughts show only when he stands still (`WORDS` in `src/rooms/ch1.ts`): nobody reads while jumping.

## Play (`src/sim`, 120 steps a second, no picture in it)
Run, jump, and one button of its own: dive. While it is held, snow is water. He goes in, steers, and bursts out with speed; a jump at the moment he comes out gives more. In the air the same button is a lunge, given back by the ground, by snow or by a snowflake. Mailboxes are checkpoints. Letters are optional and count once he has landed with them.

`src/sim/solve.ts` plays each room with real button presses. `test/rooms.test.ts` proves that every room can be crossed, every letter reached, and every mailbox left again.

## Sound (`src/sound`, `tools/music.ts`)
Noises are built in the browser from snow, chalk, tin and paper. Music is a plucked and bowed waltz, rendered to `public/music` by `npx tsx tools/music.ts <dir>` then encoded with ffmpeg. The song part is heard when he goes, only the strings wait when he stops.

## Checks
`/?script&room=1-3` gives `window.quick([[seconds, {x, y, jump, dive}], ...])`. `#fps` shows the speed.

## Adversaries (ideas)
The avalanche (outrun, 1-6), the snowplough, the great owl, the night train.
