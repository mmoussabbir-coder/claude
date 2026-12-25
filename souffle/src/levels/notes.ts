// What each room is for, and what the picture should make of it. Written for whoever draws, lights and scores them.

export interface Note {
  /** The one thing this room is about. */
  idea: string;
  shown: string;
  asked: string;
  twist: string;
  /** Composition: where the light is, what is far away, what one remembers. */
  look: string;
  /** 0 to 10. */
  hard: number;
}

export const NOTES: Record<string, Note> = {
  'c1-01': {
    idea: 'Move, jump. Follow the light that left.',
    shown: 'Flat floor from the bench, two low flagstones to stumble on, a pile of moulds: no way to lose.',
    asked: 'A drain two deep: walk in, jump out. Then three steps of crates to the transom.',
    twist: 'The big door is shut and water comes in under it. The way is over it, not through it.',
    look: 'Warm on the left (furnace, bench, her pipe, still swinging a little), cold on the right. One big window half way, exactly where the eye rests: rain, a dark lighthouse, a small lantern going away. Thirty-one empty hooks along the wall by the door, and one coat. Her mug steams on the bench.',
    hard: 0,
  },
  'c1-02': {
    idea: 'Hot, she holds on to brick.',
    shown: 'A block of brick too high to jump. Pressed against it, she sticks: nobody can miss it.',
    asked: 'The chimney breast: two walls four apart, with iron rails where nothing holds.',
    twist: 'At the top, a brick hood over a pocket: by the ceiling, or thrown across.',
    look: 'Tall and narrow like the inside of a bottle. Light comes from below (the hall) and gets bluer upwards. On the iron rails: shears, jacks, paddles, blowing pipes, all hanging, all moving a little when she lands near. No two tools crossing.',
    hard: 1,
  },
  'c1-03': {
    idea: 'Stretch and sling.',
    shown: 'From the balcony a jump reaches the first pier. Its far face looks at a gap no jump can cross.',
    asked: 'The second pier, eleven away.',
    twist: 'A tooth of vault hangs in the last gap: hold it, go on from it. Two throws in a row, the first time one flies.',
    look: 'Dunes of pale sand under a long low vault, piers standing in them like in the sea. Every mistake is a soft fall with a puff of sand. A thin line of sand runs down from the vault: it bends towards her when she passes (Le Sable: never explained). Lamps low, long shadows of the piers on the dunes.',
    hard: 2,
  },
  'c1-04': {
    idea: 'The same throw, and now it matters.',
    shown: 'A pier across black water, with its wall wide open to be caught.',
    asked: 'The second pier, farther, narrower.',
    twist: 'The vault comes down in iron: no going over any more, one throws flat.',
    look: 'Black vats, and the light comes from the water: slow ripples on the brick. Far behind, on a rail, a small iron arm goes by, stops over a forgotten glass that is still hot, takes it with great care, carries it off. The first time one sees Les Pinces; nothing says so. In a hollow at the waterline, something amber.',
    hard: 3,
  },
  'c1-05': {
    idea: 'Cold, she keeps her speed.',
    shown: 'A short slope into a place one tile high. Hot, one crawls. Cold, one is through before one has thought about it.',
    asked: 'A longer slope, and a gap that only speed crosses.',
    twist: 'A slope into the dark, a mouth in the wall on the other side, one long polished bed, and the ramp throws her across the whole hall.',
    look: 'One single line from top left to bottom right, then up. Polished iron-black coal bed that mirrors her. The far side of the hall opens out at the last jump: the furnace, tiny, far below, and all its windows. Dust hanging in one long shaft of light that she cuts.',
    hard: 3,
  },
  'c1-06': {
    idea: 'Cold and fast, she goes through thin glass.',
    shown: 'A slope, and three panes in a row. Crack, crack, crack, a chord.',
    asked: 'A pane that is the floor. Her own cold jump breaks it.',
    twist: 'Under it another, and another: cold to break them, hot to land. The third fall is too high for a cold one.',
    look: 'Racks of colour canes along the back like organ reeds of light, amber, blue, copper green, wine. The well is lit from below, so its three sheets throw three colours on her as she falls. After a pane breaks the colour of the light on everything changes: that is the reward. Behind one more pane, off the well: blue.',
    hard: 4,
  },
  'c1-07': {
    idea: 'Water: under it, or over it.',
    shown: 'Three tiles of water. Hot she would die; cold she walks on the bottom and climbs out.',
    asked: 'A curtain of brick goes down into the second pool. Under it, then.',
    twist: 'A long pond under low arches. Come down the slope and do not jump: she runs on the water like a flat stone.',
    look: 'The calmest room. Wide, low, almost no colour: slate, sea green, one small lamp. Perfect reflections that her skips break one after the other. A long window: in the tower, the lantern is behind the first stair window now. Under water every sound is far.',
    hard: 4,
  },
  'c1-08': {
    idea: 'Cold, she turns light.',
    shown: 'A ray falls across the way. She walks into it cold and it leaves her the way she is going, into a glass eye.',
    asked: 'A ray along the floor, an eye in the vault. Look up.',
    twist: 'Two eyes, one ray, and each stays awake three seconds.',
    look: 'Three small vaulted rooms with ribbed brass moulds like flowers on the walls: when a ray grazes them they throw ribs of light on everything. Dust in the rays. Silence except for her. The rays are pale gold, from holes in the roof between two clouds.',
    hard: 3,
  },
  'c1-09': {
    idea: 'The two together: thrown hot, through the pane cold, on the wall hot.',
    shown: 'One pane between two banks. Fall short and one only climbs back.',
    asked: 'The same over nothing, with a wall to catch behind the pane.',
    twist: 'Standing up: a flue closed by a sheet. Up through it, and catch the side.',
    look: 'Along the back, the row of glory holes: round fire mouths at different heats, from white to dark red, two of them already out. She crosses in front of them as a black shape, then an orange one. Every broken pane falls slowly, glowing.',
    hard: 5,
  },
  'c1-10': {
    idea: 'Belts: hot she goes with them, cold they slip away under her.',
    shown: 'A slow belt against her. One can run up it.',
    asked: 'A fast one under a low arch. No running, no jumping: cold.',
    twist: 'Belts her way, with nothing between them: hot, their speed goes into the jump.',
    look: 'A long gallery like a station at night. Pieces go by on a second belt in the background, set out in a row, each a little colder than the one before: orange, red, brown, clear. At the far left end the oven door, open, a very gentle light. The rail of Les Pinces runs the whole length of the ceiling; its arm passes once, going the other way, busy.',
    hard: 4,
  },
  'c1-11': {
    idea: 'The room to remember: inside the biggest bottle in the world.',
    shown: 'One falls in through the neck, down fifteen tiles of silence. Hot, or it ends badly.',
    asked: 'Up the long side, cold, and let go: down the bed, up the short side, off the lip.',
    twist: 'In the wall across, a place where the glass is thin. She goes through it in full flight, and comes out over the hall.',
    look: 'The whole room is a glass sphere eighteen tiles in radius, lit by the hall through its wall: everything outside is bent, upside down, slow. Inside, no sound but her, and the glass answers: the faster she slides the higher it sings, like a wet finger on a rim. The camera pulls back to 36 tiles wide. When she breaks out: one second without any sound, then the crack runs all round the flask, line by line, and behind her it settles into its cradle with a sigh, in a thousand pieces, while she is still in the air.',
    hard: 5,
  },
  'c1-12': {
    idea: 'Lamps to hold and swing from.',
    shown: 'One lamp, two ledges.',
    asked: 'Three in a row, over nothing.',
    twist: 'The last one is low and the ledge is high: swing for height, not for distance.',
    look: 'The roof of the hall. Under her, very far down, the furnace like a coal in a hand. Only the lamps light the way, and each one she takes swings its light over the beams and makes all the shadows walk. When she goes, it goes on swinging behind her.',
    hard: 5,
  },
  'c1-13': {
    idea: 'All of it once more, going up.',
    shown: 'The lift rises while she stands on it. Iron walls: it is the lift or nothing.',
    asked: 'Through a grate, hot; then from the low patch of brick to the high one, iron everywhere else.',
    twist: 'A lamp, and a sheet of glass for a ceiling.',
    look: 'A tall black shaft with a square of night at the top. The lift’s counterweight, a big lump of old glass, comes down as she goes up and lights the wall with green. Coal dust falls. Higher up one hears the rain on the roof.',
    hard: 5,
  },
  'c1-14': {
    idea: 'Coming back. Nothing to do.',
    shown: 'The first room, entered from above.',
    asked: 'Walk down and look.',
    twist: 'The pipe is still on its rest, black, with a crumb of glass at the end. It is her size.',
    look: 'Same framing as the first picture of the game, two hours later. The furnace is half as bright. The mug is cold. In the window the lantern is a quarter of the way up the tower. Through the arch on the right: a red point, moving on a rail, and a click.',
    hard: 0,
  },
  'c1-15': {
    idea: 'It sees only heat.',
    shown: 'A forgotten goblet is taken and put away, right over her head.',
    asked: 'Three bites on its own pipe: where she was, where she will be, what she has warmed.',
    twist: 'It turns its back on her and starts putting the furnace away.',
    look: 'See pinces.md. Furnace low on the left, oven gently lit on the right, chimney in the middle: the only opening on the sky.',
    hard: 5,
  },
};
