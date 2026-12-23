# The enemies, in every look

Rules of play (tests: `src/game/enemies.test.ts`)
- An attack is always announced (`chargeAmt` 0 to 1), at least 0.45 s, and it goes where the mark says.
- A dash destroys and is given back; armour only throws her back. The cold holds an enemy still and harmless.
- Nothing is left to chance: the same moves give the same enemy.

Drawings
- `renderer/creatures.ts` says what is announced and when, once for the three printed looks; the first look has its own drawings and takes only the missing announcements (`neonTells`).
- `theatre/creatures.ts`: shadow puppets of black card, eyes pierced for the lamp. Red lacquer kills, brass is where to strike.
- `affiche/creatures.ts`: a few flat offcuts on a white sticker. Red and pointed kills, blue is where to strike.
- `encre/creatures.ts`: beasts of the margins, wash and hatching. Red kills, white is where to strike.
- A new kind of enemy must be given a body in each of the three files, or the project does not compile.
