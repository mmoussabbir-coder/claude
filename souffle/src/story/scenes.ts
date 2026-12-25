// Scenes: shots made of the same things as the game, played by the real renderer.
// A shot is a place, a camera, some props whose values move along keys, and a few sounds and lines at set seconds.
// Nothing here draws. `valueAt` reads a track at a time; a value without a track stays what `data` says.

import { BENCH, PINCES } from '../levels/bench.ts';

/** How a value travels from its key to the next one. 'settle' goes a little past and comes back, as something heavy does. */
export type Ease = 'hold' | 'linear' | 'in' | 'out' | 'inOut' | 'settle';
/** Seconds from the start of the shot, value, way to the next key (inOut if not said). */
export type Key = readonly [t: number, value: number, ease?: Ease];

/**
 * What can be put in a shot. All positions in tiles, all amounts 0 to 1 unless said.
 * - goutte: x, y, warmth, stretchX, stretchY (1 = round), neck (thread to the pipe, tiles long), swell (the big bubble's size, 0 none, 1 hers),
 *   eyes (0 the two small bubbles are still inside the big one, 1 at the front and open), lookX, lookY (-1 to 1), tremble
 * - pipe: x, y (cool end), toX, toY (hot end), turn (radians, about its own axis), glow (hot end)
 * - gloves: x, y, x2, y2 (left, right: thick leather, no arm beyond the cuff), grip, fade
 * - shadow: x, y (her feet), size, blur, lean (-1 to 1), pose: 'blow' 'listen' 'lay' 'go'. On the wall, thrown by the furnace. No profile of a face: the hood of the oilskin or the back of the head
 * - lantern: x, y, light, swing (radians)
 * - furnace: fire (1 = a working day), door (open)
 * - window: seen from inside; rain, wind
 * - lighthouse: x, y (its foot), size (tiles high), lamp, beam (radians, swept), burst (0 to 1: the lens breaking inside the lamp room), climber (the lantern behind the stair windows, 0 foot to 1 top)
 * - boat: x, y, light, roll (radians)
 * - sky: flash (lightning), rain
 * - tongs: x, y (the hand), open, eye (its tongue: 0 cold, 1 has found), x2, y2 (the carriage on its rail)
 * - coolpipe: leak
 * - steam: x, y, amount, up (speed, tiles a second)
 * - chimney, roof: still pieces of the set
 */
export type PropKind =
  | 'goutte' | 'pipe' | 'gloves' | 'shadow' | 'lantern' | 'furnace' | 'window' | 'lighthouse' | 'boat' | 'sky'
  | 'tongs' | 'coolpipe' | 'steam' | 'chimney' | 'roof';

export interface Prop {
  id: string;
  make: PropKind;
  /** 0 the plane she plays on, 1 the back wall, above 1 outside and far away, below 0 close to the eye. */
  depth: number;
  data: Record<string, number | string>;
  tracks?: Record<string, readonly Key[]>;
}

export interface Shot {
  id: string;
  seconds: number;
  /** A room of the game, or a place made for scenes. */
  set: { room: string } | 'dark' | 'sea' | 'chimney' | 'roof';
  /** How it comes in from the shot before. 'on' = same take, the camera simply goes on. */
  enter: 'cut' | 'on' | 'dissolve' | 'black';
  /** Centre of the view, and its width in tiles (28 = as in play). */
  camera: { x: readonly Key[]; y: readonly Key[]; w: readonly Key[]; shake?: readonly Key[] };
  /** Everything that isn't lit by fire or glass, 0 to 1. */
  ambient: readonly Key[];
  props: Prop[];
  lines: { at: number; id: string }[];
  /** `from` in tiles across the picture's centre: -14 left, 14 right. */
  sounds: { at: number; name: SceneSound; power: number; from?: number }[];
  /** What a person sees and understands, in a line: the test of the shot. */
  see: string;
}

export type SceneSound =
  | 'inhale' | 'breathIn-glass' | 'pipe-turn' | 'furnace-bed' | 'rain-on-glass' | 'thunder-far' | 'thunder-near' | 'lens-burst' | 'silence'
  | 'pipe-laid' | 'lantern-lit' | 'boots-away' | 'door-wind' | 'door-shut' | 'furnace-drop' | 'glass-sag' | 'glass-thread' | 'splat' | 'bubble-part' | 'eyes-open'
  | 'tongs-click' | 'tongs-find' | 'tongs-sigh' | 'iron-bend' | 'pipe-burst' | 'water-run' | 'steam-rise' | 'whoosh-up' | 'turnCold' | 'rain-open' | 'sea'
  | 'raindrop-note' | 'glass-ring' | 'motif-3' | 'steps-stop' | 'steps-fast' | 'slide-roof' | 'fall-dark';

export interface Scene {
  id: string;
  skippable: boolean;
  /** Seconds a key must be held to skip; a ring closes round the two small bubbles meanwhile. */
  skipHold: number;
  shots: Shot[];
  /** Where play starts again. `seamless`: the last picture is the first picture of play. */
  next: { room: string; at: { x: number; y: number }; heat: 'hot' | 'cold'; seamless: boolean };
}

export function ease(kind: Ease, t: number): number {
  switch (kind) {
    case 'hold': return 0;
    case 'linear': return t;
    case 'in': return t * t * t;
    case 'out': return 1 - (1 - t) ** 3;
    case 'inOut': return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
    case 'settle': return 1 - Math.exp(-5.5 * t) * Math.cos(9 * t) * (1 - t);
  }
}

/** The value of a track at `t` seconds. Allocates nothing. */
export function valueAt(keys: readonly Key[], t: number): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i];
    if (t < b[0]) {
      const a = keys[i - 1];
      return a[1] + (b[1] - a[1]) * ease(a[2] ?? 'inOut', (t - a[0]) / (b[0] - a[0]));
    }
  }
  return keys[keys.length - 1][1];
}

export const lengthOf = (scene: Scene): number => scene.shots.reduce((sum, s) => sum + s.seconds, 0);

const still = (v: number): readonly Key[] => [[0, v]];

// ---------------------------------------------------------------- the opening

const { mouth, pipeFrom, pipeEnd, floor, window: win, door } = BENCH;
/** Where the piece hangs while it is being blown: just past the end of the pipe. */
const piece = { x: pipeEnd.x + 0.9, y: pipeEnd.y + 0.1 };
const pipe = { x: pipeFrom.x, y: pipeFrom.y, toX: pipeEnd.x, toY: pipeEnd.y, turn: 0, glow: 0.7 };
const outside = { x: win.x + 0.9, y: win.y + 1.3, size: 2.1 };

export const OPENING: Scene = {
  id: 'opening',
  skippable: true,
  skipHold: 0.7,
  shots: [
    {
      id: 'breath', seconds: 7.4, set: 'dark', enter: 'black',
      see: 'Black. Someone breathes in. A bead of orange light; a bubble opens in it. Somebody is blowing glass.',
      camera: { x: still(piece.x), y: still(piece.y), w: [[0, 5], [7.4, 6.4]] },
      ambient: still(0),
      props: [
        { id: 'pipe', make: 'pipe', depth: 0, data: { ...pipe, glow: 0 }, tracks: { turn: [[0, 0, 'linear'], [7.4, 9.5]], glow: [[1.6, 0], [3.2, 0.8]] } },
        { id: 'goutte', make: 'goutte', depth: 0, data: { x: piece.x, y: piece.y, warmth: 0, eyes: 0, swell: 0, neck: 0.1 },
          tracks: {
            warmth: [[1.4, 0, 'out'], [3, 1]],
            // The breath comes in two pushes and a rest: a person, not a pump.
            swell: [[2.4, 0, 'out'], [4.2, 0.42], [4.7, 0.4, 'out'], [6.8, 0.78]],
            stretchX: [[2.4, 0.86], [4.2, 1.02], [4.7, 0.99], [6.8, 1.1]],
            stretchY: [[2.4, 0.9], [6.8, 1.04]],
          } },
      ],
      sounds: [
        { at: 0.3, name: 'inhale', power: 0.8 },
        { at: 1.4, name: 'furnace-bed', power: 0.3, from: -6 },
        { at: 2.4, name: 'breathIn-glass', power: 0.9 },
        { at: 3, name: 'pipe-turn', power: 0.3 },
      ],
      lines: [{ at: 4.6, id: 'open-1' }],
    },
    {
      id: 'bench', seconds: 7, set: { room: 'c1-01' }, enter: 'on',
      see: 'The camera backs off: two thick gloves turning a pipe, a large shadow on the wall, a furnace. Behind, a window; far away a lighthouse goes round, and there is the small light of a boat.',
      camera: { x: [[0, piece.x], [6, 14.6]], y: [[0, piece.y], [6, 7.9]], w: [[0, 6.4], [6, 25]] },
      ambient: [[0, 0], [5, 0.16]],
      props: [
        { id: 'furnace', make: 'furnace', depth: 0, data: { x: mouth.x, y: mouth.y, fire: 1, door: 1 } },
        { id: 'pipe', make: 'pipe', depth: 0, data: pipe, tracks: { turn: [[0, 9.5, 'linear'], [7, 18.4]] } },
        { id: 'gloves', make: 'gloves', depth: -0.2, data: { x: 7.4, y: 8, x2: 9.6, y2: 8.15, grip: 0.7, fade: 1 },
          tracks: { grip: [[0, 0.7], [2, 0.9], [4, 0.6], [6, 0.9]] } },
        { id: 'goutte', make: 'goutte', depth: 0, data: { x: piece.x, y: piece.y, warmth: 1, eyes: 0, swell: 0.78, stretchX: 1.1, stretchY: 1.04, neck: 0.1 },
          tracks: { swell: [[0, 0.78], [2, 0.76], [6.4, 0.84]] } },
        { id: 'shadow', make: 'shadow', depth: 1, data: { x: 9.2, y: 13, size: 8.6, blur: 0.35, lean: 0.25, pose: 'blow' },
          tracks: { lean: [[0, 0.25], [3, 0.32], [6, 0.24]] } },
        { id: 'window', make: 'window', depth: 1, data: { x: win.x, y: win.y, rain: 0.5, wind: 0.5 } },
        { id: 'lighthouse', make: 'lighthouse', depth: 3, data: { ...outside, lamp: 1, beam: 0, burst: 0 }, tracks: { beam: [[0, -1.2, 'linear'], [7, 5.4]] } },
        { id: 'boat', make: 'boat', depth: 4, data: { x: win.x - 1.4, y: win.y + 1.1, light: 0.8, roll: 0 },
          tracks: { roll: [[0, -0.1], [1.6, 0.12], [3.4, -0.14], [5, 0.1], [7, -0.1]] } },
      ],
      sounds: [
        { at: 0, name: 'rain-on-glass', power: 0.4, from: 5 },
        { at: 5.4, name: 'thunder-far', power: 0.5, from: 9 },
      ],
      lines: [],
    },
    {
      id: 'burst', seconds: 6, set: { room: 'c1-01' }, enter: 'cut',
      see: 'The window fills the picture. The beam comes round. A flash; up there the light breaks into sparks, and the beam goes out. Only the boat’s small light is left, rocking.',
      camera: { x: [[0, win.x - 0.4], [6, win.x]], y: still(win.y + 0.3), w: [[0, 9.5], [2.2, 9], [6, 7.4]], shake: [[2.1, 0, 'hold'], [2.2, 0.5, 'out'], [3.1, 0]] },
      ambient: still(0.08),
      props: [
        { id: 'window', make: 'window', depth: 1, data: { x: win.x, y: win.y, rain: 0.6, wind: 0.7 }, tracks: { wind: [[0, 0.7], [1.6, 1], [6, 0.9]] } },
        { id: 'lighthouse', make: 'lighthouse', depth: 3, data: { ...outside, lamp: 1, beam: 0, burst: 0 },
          tracks: {
            beam: [[0, -0.6, 'linear'], [2.4, 1.6, 'hold']],
            burst: [[2.3, 0, 'out'], [3.6, 1]],
            // It doesn't go out like a switch: it flares, the oil catches at it twice, and that is all.
            lamp: [[2.3, 1, 'out'], [2.45, 1.8, 'out'], [2.9, 0.3], [3.1, 0.55], [3.5, 0.12], [3.8, 0.2, 'out'], [4.3, 0]],
          } },
        { id: 'boat', make: 'boat', depth: 4, data: { x: win.x - 1.4, y: win.y + 1.1, light: 0.9, roll: 0 },
          tracks: { roll: [[0, 0.12], [1.5, -0.18], [3.2, 0.22], [4.8, -0.2], [6, 0.15]] } },
        { id: 'sky', make: 'sky', depth: 5, data: { rain: 0.8, flash: 0 }, tracks: { flash: [[2, 0, 'hold'], [2.05, 1, 'out'], [2.2, 0.2], [2.26, 0.8, 'out'], [2.9, 0]] } },
      ],
      sounds: [
        { at: 2.15, name: 'thunder-near', power: 1, from: 3 },
        { at: 2.35, name: 'lens-burst', power: 0.7, from: 2 },
        { at: 3.8, name: 'silence', power: 0.6 },
      ],
      lines: [{ at: 4.1, id: 'open-2' }],
    },
    {
      id: 'choice', seconds: 8.6, set: { room: 'c1-01' }, enter: 'cut',
      see: 'The gloves have stopped turning. They lay the pipe on its rest, very slowly, the way you put a child to bed. One stays open beside the glass, not touching it, then goes.',
      camera: { x: [[0, 11.6], [8.6, 12.2]], y: still(8.5), w: [[0, 12], [8.6, 10.4]] },
      ambient: still(0.12),
      props: [
        { id: 'furnace', make: 'furnace', depth: 0, data: { x: mouth.x, y: mouth.y, fire: 0.95, door: 1 } },
        { id: 'pipe', make: 'pipe', depth: 0, data: { ...pipe, y: pipe.y - 0.5, toY: pipe.toY - 0.5, turn: 18.4 },
          tracks: { y: [[2.2, pipe.y - 0.5], [4.1, pipe.y, 'settle'], [4.6, pipe.y]], toY: [[2, pipe.toY - 0.5], [4.1, pipe.toY, 'settle'], [4.8, pipe.toY]] } },
        { id: 'goutte', make: 'goutte', depth: 0, data: { x: piece.x, y: piece.y - 0.5, warmth: 1, eyes: 0, swell: 0.84, stretchX: 1.1, stretchY: 1.04, neck: 0.1, tremble: 0 },
          tracks: { y: [[2, piece.y - 0.5], [4.1, piece.y, 'settle'], [5, piece.y + 0.06]], tremble: [[0, 0.5], [2, 0]], stretchY: [[4.2, 1.04, 'settle'], [5.4, 1.12]] } },
        { id: 'gloves', make: 'gloves', depth: -0.2, data: { x: 7.4, y: 7.5, x2: 9.6, y2: 7.65, grip: 0.9, fade: 1 },
          tracks: {
            y: [[2.2, 7.5], [4.1, 8, 'hold'], [4.6, 8, 'in'], [5.8, 11.6]],
            y2: [[2.1, 7.65], [4.1, 8.15], [5.2, 9.1, 'hold'], [7.3, 9.1, 'in'], [8.4, 12.4]],
            x2: [[4.1, 9.6], [5.2, piece.x + 0.1, 'hold'], [7.3, piece.x + 0.1, 'in'], [8.4, piece.x - 2.4]],
            grip: [[1.8, 0.9], [4.1, 0.8], [5.2, 0]],
          } },
        { id: 'shadow', make: 'shadow', depth: 1, data: { x: 9.2, y: 13, size: 8.6, blur: 0.4, lean: 0.2, pose: 'listen' }, tracks: { lean: [[0, 0.5, 'out'], [0.8, 0.2]] } },
      ],
      sounds: [
        { at: 0, name: 'furnace-bed', power: 0.5, from: -5 },
        { at: 0.2, name: 'rain-on-glass', power: 0.6, from: 6 },
        { at: 4, name: 'pipe-laid', power: 0.5, from: -2 },
      ],
      lines: [{ at: 0.5, id: 'open-3' }, { at: 5, id: 'open-4' }],
    },
    {
      id: 'lantern', seconds: 6.6, set: { room: 'c1-01' }, enter: 'cut',
      see: 'A hand lantern is lit. The big shadow grows, slides along the wall to the door and is gone. A gust. A moment later the lantern goes by outside the window, small, running, in the rain.',
      camera: { x: [[0, 17], [3.2, 24.5], [6.6, 21]], y: still(7.9), w: [[0, 26], [3.4, 28], [6.6, 24]], shake: [[3, 0, 'hold'], [3.05, 0.25, 'out'], [3.6, 0]] },
      ambient: [[0, 0.16], [3, 0.2], [6, 0.12]],
      props: [
        { id: 'furnace', make: 'furnace', depth: 0, data: { x: mouth.x, y: mouth.y, fire: 0.9, door: 1 }, tracks: { fire: [[3, 0.9, 'out'], [3.2, 1.05], [4.4, 0.85]] } },
        { id: 'pipe', make: 'pipe', depth: 0, data: { ...pipe, turn: 18.4 } },
        { id: 'goutte', make: 'goutte', depth: 0, data: { x: piece.x, y: piece.y + 0.06, warmth: 1, eyes: 0, swell: 0.84, stretchX: 1.06, stretchY: 1.12, neck: 0.15 },
          tracks: { stretchY: [[0, 1.12], [6.6, 1.2]], neck: [[0, 0.15], [6.6, 0.32]], y: [[0, piece.y + 0.06], [6.6, piece.y + 0.24]] } },
        { id: 'shadow', make: 'shadow', depth: 1, data: { x: 15, y: 13, size: 8.8, blur: 0.4, lean: 0.4, pose: 'go' },
          tracks: { x: [[0.5, 15, 'in'], [3.1, door.x - 1]], size: [[0.4, 8.8], [3.1, 11.5]], blur: [[0.4, 0.4], [3.1, 1]] } },
        { id: 'lantern', make: 'lantern', depth: 0.4, data: { x: 16, y: 11, light: 0, swing: 0 },
          tracks: { light: [[0.1, 0, 'out'], [0.6, 1, 'hold'], [3.1, 0]], x: [[0.5, 16, 'in'], [3.1, door.x]], swing: [[0.5, 0], [1.2, 0.3], [1.9, -0.3], [2.6, 0.35], [3.1, -0.2]] } },
        { id: 'window', make: 'window', depth: 1, data: { x: win.x, y: win.y, rain: 0.9, wind: 0.9 } },
        { id: 'lantern-out', make: 'lantern', depth: 2.4, data: { x: win.x + 3, y: win.y + 1.4, light: 0, swing: 0 },
          tracks: { light: [[4.1, 0, 'out'], [4.4, 0.7, 'hold'], [6.4, 0]], x: [[4.1, win.x - 2.4, 'linear'], [6.4, win.x + 2.6]], y: [[4.1, win.y + 1.5], [4.7, win.y + 1.35], [5.3, win.y + 1.5], [5.9, win.y + 1.3], [6.4, win.y + 1.4]] } },
      ],
      sounds: [
        { at: 0.1, name: 'lantern-lit', power: 0.5, from: 1 },
        { at: 0.6, name: 'boots-away', power: 0.6, from: 6 },
        { at: 2.9, name: 'door-wind', power: 0.8, from: 13 },
        { at: 3.5, name: 'door-shut', power: 0.9, from: 13 },
      ],
      lines: [],
    },
    {
      id: 'fall', seconds: 6.4, set: { room: 'c1-01' }, enter: 'cut',
      see: 'Nobody. The furnace sinks by a notch. Nobody turns the pipe, so the glass sags, hangs by a thread, and drops.',
      camera: { x: [[0, 10.6], [4.6, 12], [5.5, 12.4]], y: [[0, 9], [4.4, 9.6, 'in'], [5.1, 11.4, 'settle'], [6.4, 11.4]], w: [[0, 15], [6.4, 13]] },
      ambient: [[0, 0.12], [2, 0.09]],
      props: [
        { id: 'furnace', make: 'furnace', depth: 0, data: { x: mouth.x, y: mouth.y, fire: 0.85, door: 1 }, tracks: { fire: [[0.9, 0.85, 'out'], [1.2, 0.9, 'in'], [1.7, 0.6, 'settle'], [2.6, 0.62]] } },
        { id: 'pipe', make: 'pipe', depth: 0, data: { ...pipe, turn: 18.4 }, tracks: { glow: [[1, 0.7], [6, 0.25]], toY: [[4.3, pipeEnd.y, 'settle'], [5.6, pipeEnd.y - 0.08]] } },
        { id: 'goutte', make: 'goutte', depth: 0, data: { x: piece.x, y: piece.y + 0.24, warmth: 1, eyes: 0, swell: 0.84, stretchX: 1.06, stretchY: 1.2, neck: 0.32 },
          tracks: {
            // Slow, slower, then all at once.
            x: [[1.4, piece.x], [4.1, floor.x]],
            y: [[1.2, piece.y + 0.24, 'in'], [4.3, piece.y + 2.1, 'in'], [4.75, floor.y - 0.5]],
            neck: [[1.2, 0.32, 'in'], [4.2, 1.9, 'out'], [4.4, 0]],
            stretchY: [[1.2, 1.2], [4.2, 1.55, 'hold'], [4.75, 0.42, 'settle'], [6, 1]],
            stretchX: [[1.2, 1.06], [4.2, 0.84, 'hold'], [4.75, 1.75, 'settle'], [6, 1]],
          } },
      ],
      sounds: [
        { at: 1.2, name: 'furnace-drop', power: 0.7, from: -5 },
        { at: 1.6, name: 'glass-sag', power: 0.5 },
        { at: 3.8, name: 'glass-thread', power: 0.5 },
        { at: 4.75, name: 'splat', power: 0.8 },
      ],
      lines: [],
    },
    {
      id: 'eyes', seconds: 6.6, set: { room: 'c1-01' }, enter: 'on',
      see: 'On the floor. Two tiny bubbles leave the big one, come to the front, and open. She looks at the pipe above, at the furnace, then at the door where the light went. The camera comes back to playing distance: it is your turn.',
      camera: { x: [[0, 12.4], [2.6, 12.4], [6.4, 15]], y: [[0, 11.4], [3, 11.6], [6.4, 8.1]], w: [[0, 13], [1.6, 8], [3.6, 8], [6.4, 28]] },
      ambient: [[0, 0.09], [6.4, 0.16]],
      props: [
        { id: 'furnace', make: 'furnace', depth: 0, data: { x: mouth.x, y: mouth.y, fire: 0.62, door: 1 } },
        { id: 'pipe', make: 'pipe', depth: 0, data: { ...pipe, turn: 18.4, glow: 0.25 }, tracks: { glow: [[0, 0.25], [4, 0]] } },
        { id: 'window', make: 'window', depth: 1, data: { x: win.x, y: win.y, rain: 0.9, wind: 0.7 } },
        { id: 'lighthouse', make: 'lighthouse', depth: 3, data: { ...outside, lamp: 0, beam: 0, burst: 1, climber: 0 } },
        { id: 'goutte', make: 'goutte', depth: 0, data: { x: floor.x, y: floor.y - 0.45, warmth: 1, eyes: 0, swell: 0.84, stretchX: 1, stretchY: 1, lookX: 0, lookY: 0 },
          tracks: {
            swell: [[0.5, 0.84], [1.7, 1]],
            eyes: [[0.9, 0], [2.1, 1]],
            lookX: [[2.4, 0, 'out'], [2.6, -0.1, 'hold'], [3.2, -0.1, 'out'], [3.4, -0.9, 'hold'], [4.1, -0.9, 'out'], [4.4, 1]],
            lookY: [[2.4, 0, 'out'], [2.6, -1, 'hold'], [3.2, -1, 'out'], [3.4, 0.1]],
            stretchY: [[4, 1], [4.25, 0.9, 'settle'], [5, 1.06], [5.6, 1]],
            stretchX: [[4, 1], [4.25, 1.08, 'settle'], [5, 0.97], [5.6, 1]],
          } },
      ],
      sounds: [
        { at: 0.9, name: 'bubble-part', power: 0.4 },
        { at: 2, name: 'eyes-open', power: 0.5 },
        { at: 4.4, name: 'motif-3', power: 0.35 },
      ],
      lines: [],
    },
  ],
  next: { room: 'c1-01', at: { x: floor.x, y: floor.y - 0.5 }, heat: 'hot', seamless: true },
};

// ---------------------------------------------------------------- the end of chapter 1

const { mainPipe, hood, mouth: fire2 } = PINCES;
/** The world outside: 1 unit = 1 tile of this set. She sits on the rim of the chimney, on the left; the sea is to the right. */
const rim = { x: 6, y: 9.4 };
const tower = { x: 24.5, y: 12.2, size: 5.4 };
const courlis = { x: 17.4, y: 12.9 };

export const CHAPTER1_END: Scene = {
  id: 'chapter1-end',
  skippable: true,
  skipHold: 0.7,
  shots: [
    {
      id: 'held', seconds: 6, set: { room: 'c1-15' }, enter: 'on',
      see: 'The iron hand is shut on its own pipe. It pulls once, twice. Water runs down its arm. The red goes out of it. On the floor the water sets off towards the furnace.',
      camera: { x: [[0, mainPipe.x], [6, mainPipe.x - 1]], y: [[0, mainPipe.y + 1.5], [6, mainPipe.y + 3]], w: [[0, 24], [6, 19]], shake: [[0.8, 0, 'hold'], [0.85, 0.3, 'out'], [1.4, 0, 'hold'], [2.3, 0.18, 'out'], [2.8, 0]] },
      ambient: still(0.08),
      props: [
        { id: 'tongs', make: 'tongs', depth: 0, data: { x: mainPipe.x, y: mainPipe.y, x2: mainPipe.x, y2: PINCES.railY, open: 0.12, eye: 1 },
          tracks: { y: [[0.8, mainPipe.y, 'out'], [1, mainPipe.y - 0.5, 'settle'], [1.8, mainPipe.y], [2.3, mainPipe.y - 0.25, 'settle'], [3, mainPipe.y]], eye: [[1.5, 1], [2.4, 0.5], [3, 0.6, 'out'], [5, 0.08]] } },
        { id: 'coolpipe', make: 'coolpipe', depth: 0, data: { x: mainPipe.x, y: mainPipe.y, leak: 1 } },
        { id: 'furnace', make: 'furnace', depth: 0, data: { x: fire2.x, y: fire2.y, fire: 0.4, door: 1 } },
        { id: 'goutte', make: 'goutte', depth: 0, data: { x: mainPipe.x + 3.2, y: PINCES.floorY - 0.45, warmth: 0, eyes: 1, swell: 1, stretchX: 1, stretchY: 1, lookX: -0.7, lookY: -0.7 },
          tracks: { warmth: [[4.2, 0], [4.5, 1]] } },
      ],
      sounds: [
        { at: 0, name: 'pipe-burst', power: 0.9 }, { at: 0.8, name: 'iron-bend', power: 0.7 }, { at: 1.2, name: 'water-run', power: 0.6 },
        { at: 2.3, name: 'iron-bend', power: 0.4 }, { at: 3.6, name: 'tongs-click', power: 0.3 },
      ],
      lines: [],
    },
    {
      id: 'hand', seconds: 8, set: { room: 'c1-15' }, enter: 'on',
      see: 'She has turned hot. The arm feels it. It lets go of the pipe, comes down, opens flat beside her, and waits. She climbs on. It lifts her like an egg: it is only doing its job. Half way up, it has no strength left, and stops.',
      camera: { x: [[0, mainPipe.x - 1], [3, mainPipe.x + 1.6], [8, hood.x]], y: [[0, mainPipe.y + 3], [3, PINCES.floorY - 3], [8, hood.y + 3.4]], w: [[0, 19], [3, 13], [8, 15]] },
      ambient: still(0.08),
      props: [
        { id: 'tongs', make: 'tongs', depth: 0, data: { x: mainPipe.x, y: mainPipe.y, x2: mainPipe.x, y2: PINCES.railY, open: 0.12, eye: 0.08 },
          tracks: {
            eye: [[0.3, 0.08, 'out'], [0.8, 0.45, 'hold'], [6.6, 0.45, 'out'], [7.6, 0]],
            open: [[0.9, 0.12, 'settle'], [1.6, 1]],
            x: [[1.4, mainPipe.x], [2.8, mainPipe.x + 2.4, 'hold'], [4.8, mainPipe.x + 2.4], [6.6, hood.x]],
            x2: [[1.4, mainPipe.x], [2.6, mainPipe.x + 2.4, 'hold'], [4.7, mainPipe.x + 2.4], [6.5, hood.x]],
            y: [[1.4, mainPipe.y], [2.8, PINCES.floorY - 0.2, 'hold'], [4.8, PINCES.floorY - 0.2], [6.6, hood.y + 4.6, 'settle'], [7.6, hood.y + 4.9]],
          } },
        { id: 'goutte', make: 'goutte', depth: 0, data: { x: mainPipe.x + 3.2, y: PINCES.floorY - 0.45, warmth: 1, eyes: 1, swell: 1, stretchX: 1, stretchY: 1, lookX: -0.6, lookY: -0.6 },
          tracks: {
            // She leans away first, looks at it, then goes.
            stretchX: [[2.6, 1, 'out'], [2.9, 0.86], [3.7, 1]],
            x: [[3.8, mainPipe.x + 3.2], [4.4, mainPipe.x + 2.4, 'hold'], [4.8, mainPipe.x + 2.4], [6.6, hood.x]],
            y: [[3.8, PINCES.floorY - 0.45, 'out'], [4.1, PINCES.floorY - 1.3, 'in'], [4.4, PINCES.floorY - 0.65, 'hold'], [4.8, PINCES.floorY - 0.65], [6.6, hood.y + 4.15, 'settle'], [7.6, hood.y + 4.45]],
            lookX: [[3.1, -0.6, 'out'], [3.3, 0, 'hold'], [5, 0]], lookY: [[3.1, -0.6], [3.3, 0.7, 'hold'], [5, 0.7], [5.6, -1]],
          } },
        { id: 'furnace', make: 'furnace', depth: 0, data: { x: fire2.x, y: fire2.y, fire: 0.4, door: 1 } },
        { id: 'coolpipe', make: 'coolpipe', depth: 0, data: { x: mainPipe.x, y: mainPipe.y, leak: 0.8 } },
      ],
      sounds: [
        { at: 0.6, name: 'tongs-click', power: 0.35 }, { at: 1, name: 'tongs-sigh', power: 0.6 }, { at: 2.9, name: 'tongs-click', power: 0.3 },
        { at: 4.3, name: 'splat', power: 0.25 }, { at: 6.8, name: 'tongs-sigh', power: 0.8 }, { at: 7.6, name: 'silence', power: 0.5 },
      ],
      lines: [],
    },
    {
      id: 'steam', seconds: 4.4, set: { room: 'c1-15' }, enter: 'cut',
      see: 'The water reaches the furnace. White, everywhere. The fire drops, but it holds. Steam rushes to the chimney: she is hollow and hot, it fills her like a sail and takes her off the open hand.',
      camera: { x: [[0, (fire2.x + hood.x) / 2], [2, hood.x]], y: [[0, PINCES.floorY - 4], [2.6, hood.y + 2, 'in'], [4.4, hood.y - 5]], w: [[0, 24], [2.4, 17]], shake: [[0.8, 0, 'hold'], [0.9, 0.5, 'out'], [2.6, 0.1]] },
      ambient: [[0, 0.08], [0.9, 0.3], [3, 0.14]],
      props: [
        { id: 'furnace', make: 'furnace', depth: 0, data: { x: fire2.x, y: fire2.y, fire: 0.4, door: 1 }, tracks: { fire: [[0.7, 0.4, 'out'], [0.9, 0.9, 'out'], [1.6, 0.12], [3, 0.24]] } },
        { id: 'steam', make: 'steam', depth: -0.1, data: { x: fire2.x + 1, y: PINCES.floorY - 1, amount: 0, up: 9 }, tracks: { amount: [[0.7, 0, 'out'], [1.3, 1], [4.4, 0.8]] } },
        { id: 'tongs', make: 'tongs', depth: 0, data: { x: hood.x, y: hood.y + 4.9, x2: hood.x, y2: PINCES.railY, open: 1, eye: 0 } },
        { id: 'goutte', make: 'goutte', depth: 0, data: { x: hood.x, y: hood.y + 4.45, warmth: 1, eyes: 1, swell: 1, stretchX: 1, stretchY: 1, lookX: 0, lookY: 0.8 },
          tracks: { swell: [[1.2, 1, 'out'], [2, 1.7]], stretchX: [[1.2, 1], [2, 1.35], [3.2, 1.1]], stretchY: [[1.2, 1], [2, 1.3], [3.2, 1.5]], y: [[1.7, hood.y + 4.45, 'in'], [4.2, hood.y - 9]] } },
      ],
      sounds: [{ at: 0.7, name: 'steam-rise', power: 1, from: -6 }, { at: 1.9, name: 'whoosh-up', power: 0.8 }],
      lines: [],
    },
    {
      id: 'chimney', seconds: 4, set: 'chimney', enter: 'cut',
      see: 'Up the chimney, faster and faster, three hundred years of soot going by, towards a small grey round.',
      // The set is a brick shaft 5 tiles wide and 60 high; its top is y = 0.
      camera: { x: still(2.5), y: [[0, 46, 'in'], [4, 4]], w: [[0, 14], [4, 18]], shake: [[0, 0.12], [4, 0.2]] },
      ambient: [[0, 0.04], [4, 0.2]],
      props: [
        { id: 'chimney', make: 'chimney', depth: 0, data: { x: 0, y: 0, w: 5, h: 60 } },
        { id: 'steam', make: 'steam', depth: 0.1, data: { x: 2.5, y: 60, amount: 0.8, up: 16 } },
        { id: 'goutte', make: 'goutte', depth: 0, data: { x: 2.5, y: 46, warmth: 1, eyes: 1, swell: 1.7, stretchX: 1.1, stretchY: 1.5, lookX: 0, lookY: -1 },
          tracks: { y: [[0, 47, 'in'], [4, 1]], x: [[0, 2.5], [1, 3.1], [2, 2], [3, 2.9], [4, 2.5]] } },
      ],
      sounds: [{ at: 0, name: 'whoosh-up', power: 1 }],
      lines: [],
    },
    {
      id: 'rim', seconds: 4, set: 'roof', enter: 'cut',
      see: 'Out, into the rain. She turns cold just in time, with a clear ring, and lands sitting on the rim. She is very small.',
      camera: { x: still(rim.x + 1), y: [[0, rim.y - 2], [4, rim.y - 0.6]], w: [[0, 15], [4, 11]] },
      ambient: still(0.22),
      props: [
        { id: 'roof', make: 'roof', depth: 0, data: { x: rim.x, y: rim.y } },
        { id: 'sky', make: 'sky', depth: 5, data: { rain: 1, flash: 0 } },
        { id: 'steam', make: 'steam', depth: 0.1, data: { x: rim.x, y: rim.y, amount: 0.7, up: 7 }, tracks: { amount: [[0, 0.8], [3.4, 0.1]] } },
        { id: 'goutte', make: 'goutte', depth: 0, data: { x: rim.x, y: rim.y, warmth: 1, eyes: 1, swell: 1.5, stretchX: 0.9, stretchY: 1.4, lookX: 0, lookY: -1 },
          tracks: {
            warmth: [[0.7, 1], [0.85, 0]], swell: [[0.6, 1.5], [0.9, 1]], stretchY: [[0.6, 1.4], [0.9, 1]], stretchX: [[0.6, 0.9], [0.9, 1]],
            y: [[0, rim.y, 'out'], [0.8, rim.y - 3.6, 'in'], [1.7, rim.y - 0.5]], x: [[0, rim.x], [1.7, rim.x + 1.1]],
            lookY: [[1.7, 0.6], [2.6, -0.4], [3.4, 0]], lookX: [[2.6, 0], [3.6, 0.9]],
          } },
      ],
      sounds: [{ at: 0, name: 'rain-open', power: 0.8 }, { at: 0.75, name: 'turnCold', power: 0.8 }, { at: 1.7, name: 'glass-ring', power: 0.7 }],
      lines: [],
    },
    {
      id: 'sees', seconds: 11, set: 'roof', enter: 'on',
      see: 'The camera backs off and she shows us: the sea, black. Lightning: a dark lighthouse, and two reefs like jaws with a boat outside them. Dark again, and three lights are left in the world: the boat, the small lantern climbing the tower window after window, and she.',
      camera: { x: [[0, rim.x + 1], [5, 15]], y: [[0, rim.y - 0.6], [5, 8.6]], w: [[0, 11], [5, 28]] },
      ambient: [[0, 0.22], [5, 0.12]],
      props: [
        { id: 'roof', make: 'roof', depth: 0, data: { x: rim.x, y: rim.y } },
        { id: 'sky', make: 'sky', depth: 5, data: { rain: 1, flash: 0 }, tracks: { flash: [[4.9, 0, 'hold'], [4.95, 1, 'out'], [5.15, 0.3], [5.2, 0.9, 'out'], [6.4, 0]] } },
        { id: 'lighthouse', make: 'lighthouse', depth: 3, data: { ...tower, lamp: 0, beam: 0, burst: 1, climber: 0.2 },
          // Behind the wall between two windows, then there again: a step, a rest, a step.
          tracks: { climber: [[0, 0.2], [2.4, 0.22], [3, 0.22], [6, 0.25], [7, 0.25], [9.6, 0.285], [11, 0.285]] } },
        { id: 'boat', make: 'boat', depth: 4, data: { ...courlis, light: 0.9, roll: 0 }, tracks: { roll: [[0, 0.2], [1.7, -0.22], [3.6, 0.24], [5.4, -0.26], [7.3, 0.2], [9, -0.2], [11, 0.16]] } },
        { id: 'goutte', make: 'goutte', depth: 0, data: { x: rim.x + 1.1, y: rim.y - 0.5, warmth: 0, eyes: 1, swell: 1, stretchX: 1, stretchY: 1, lookX: 0.9, lookY: 0 },
          tracks: { lookY: [[2, 0], [2.6, 0.4, 'hold'], [6.8, 0.4], [7.3, -0.05]], stretchY: [[5, 1, 'out'], [5.1, 0.88, 'settle'], [6.2, 1], [7.6, 1], [8.4, 1.1]] } },
      ],
      sounds: [
        { at: 0, name: 'sea', power: 0.5, from: 8 }, { at: 5.6, name: 'thunder-far', power: 0.7, from: 8 },
      ],
      lines: [{ at: 8, id: 'end-1' }],
    },
    {
      id: 'heard', seconds: 12, set: 'roof', enter: 'on',
      see: 'Rain falls on her and each drop is a note. Three of them make the beginning of a tune. In the tower the lantern stops. It comes to the window. She rings again, on purpose.',
      camera: { x: [[0, 15], [6, 14.6]], y: [[0, 8.6], [6, 8.9]], w: [[0, 28], [12, 23]] },
      ambient: still(0.12),
      props: [
        { id: 'roof', make: 'roof', depth: 0, data: { x: rim.x, y: rim.y } },
        { id: 'sky', make: 'sky', depth: 5, data: { rain: 0.7, flash: 0 }, tracks: { rain: [[0, 1], [3, 0.5]] } },
        { id: 'lighthouse', make: 'lighthouse', depth: 3, data: { ...tower, lamp: 0, beam: 0, burst: 1, climber: 0.285 }, tracks: { climber: [[0, 0.285], [1.6, 0.29]] } },
        { id: 'boat', make: 'boat', depth: 4, data: { ...courlis, light: 0.9, roll: 0 }, tracks: { roll: [[0, 0.16], [2, -0.2], [4, 0.2], [6, -0.18], [8, 0.2], [10, -0.16], [12, 0.14]] } },
        { id: 'goutte', make: 'goutte', depth: 0, data: { x: rim.x + 1.1, y: rim.y - 0.5, warmth: 0, eyes: 1, swell: 1, stretchX: 1, stretchY: 1.1, lookX: 0.9, lookY: -0.05, tremble: 0 },
          tracks: {
            tremble: [[0.8, 0, 'hold'], [0.82, 0.5, 'out'], [1.3, 0, 'hold'], [1.5, 0.5, 'out'], [2, 0, 'hold'], [2.3, 0.7, 'out'], [3, 0, 'hold'], [7, 0.9, 'out'], [8.2, 0]],
            stretchY: [[6.5, 1.1, 'out'], [6.9, 0.85, 'settle'], [7.8, 1.12], [9, 1]],
            lookX: [[10.6, 0.9], [11.2, 0.4]], lookY: [[10.6, -0.05], [11.2, 0.5]],
          } },
      ],
      sounds: [
        { at: 0.8, name: 'raindrop-note', power: 0.5, from: -8 }, { at: 1.5, name: 'raindrop-note', power: 0.6, from: -8 }, { at: 2.3, name: 'raindrop-note', power: 0.8, from: -8 },
        { at: 2.7, name: 'steps-stop', power: 0.4, from: 9 }, { at: 3.2, name: 'silence', power: 0.8 },
        { at: 7, name: 'motif-3', power: 0.8, from: -8 },
      ],
      lines: [{ at: 4, id: 'end-2' }, { at: 8.6, id: 'end-3' }],
    },
    {
      id: 'down', seconds: 6.4, set: 'roof', enter: 'on',
      see: 'The lantern sets off again, faster. She leans over the edge, looks back at it once, and lets herself go: down the wet roof, through the coal hatch, into the dark. At the bottom something green catches the light.',
      camera: { x: [[0, 14.6], [2, 11], [4.6, 13.4]], y: [[0, 8.9], [2, 9.6], [3.6, 13, 'in'], [5, 24]], w: [[0, 23], [2.4, 18], [5, 16]] },
      ambient: [[0, 0.12], [3.8, 0.12], [4.8, 0]],
      props: [
        // The roof falls away to the right of the chimney, 45 degrees, from (8, 11) to (13, 16): the open hatch is there.
        { id: 'roof', make: 'roof', depth: 0, data: { x: rim.x, y: rim.y, hatchX: 13.4, hatchY: 16.2 } },
        { id: 'sky', make: 'sky', depth: 5, data: { rain: 0.6, flash: 0 } },
        { id: 'lighthouse', make: 'lighthouse', depth: 3, data: { ...tower, lamp: 0, beam: 0, burst: 1, climber: 0.29 }, tracks: { climber: [[0.2, 0.29, 'linear'], [6.4, 0.46]] } },
        { id: 'boat', make: 'boat', depth: 4, data: { ...courlis, light: 0.9, roll: 0.1 } },
        { id: 'goutte', make: 'goutte', depth: 0, data: { x: rim.x + 1.1, y: rim.y - 0.5, warmth: 0, eyes: 1, swell: 1, stretchX: 1, stretchY: 1, lookX: 0.4, lookY: 0.5 },
          tracks: {
            lookX: [[0.6, 0.4], [0.9, 0.9, 'hold'], [1.5, 0.9], [1.8, 0.5]], lookY: [[0.6, 0.5], [0.9, -0.05, 'hold'], [1.5, -0.05], [1.8, 0.8]],
            x: [[1.9, rim.x + 1.1, 'in'], [2.5, 8.6, 'in'], [3.6, 13.4, 'linear'], [4.8, 13.9]],
            y: [[1.9, rim.y - 0.5, 'in'], [2.5, 11.1, 'in'], [3.6, 16.1, 'in'], [5, 26]],
          } },
      ],
      sounds: [
        { at: 0.2, name: 'steps-fast', power: 0.4, from: 9 }, { at: 2.4, name: 'slide-roof', power: 0.7, from: -3 }, { at: 3.7, name: 'fall-dark', power: 0.8 },
        { at: 5.4, name: 'glass-ring', power: 0.5 },
      ],
      lines: [],
    },
  ],
  next: { room: 'c2-01', at: { x: 4, y: 4 }, heat: 'cold', seamless: false },
};

export const SCENES: Scene[] = [OPENING, CHAPTER1_END];
