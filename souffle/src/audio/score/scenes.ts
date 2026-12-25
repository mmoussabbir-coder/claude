// The pieces around the hall: the title, the opening, the held breath before a fight, the end of the chapter.
import { type Part, type Section, Vary, beats, chords, line } from './notation.ts';
import { held } from './hall.ts';

const EIGHT = [6, 6, 6, 6, 6, 6, 6, 6];
type Maker = (v: Vary) => Section;
const make = (id: string, tempo: number, list: [string, number][], parts: (v: Vary) => Part[], bars = EIGHT): Maker => v => ({ id, tempo, bars, chords: chords(list), parts: parts(v) });
const L = (text: string, dyn: number | number[], bars = EIGHT) => line(text, dyn, bars);
const rubbed = (layer: Part['layer'], text: string, dyn: number | number[], pan: number, gain = 1, set = {}): Part => ({ layer, player: 'rub', notes: L(text, dyn), pan, gain, set: { rise: 0.22, vibrato: 0.55, finger: 0.45, colour: 0.6, leave: 1.6, ...set } });
const low = (text: string, dyn: number | number[], dark = 0.75): Part => ({ layer: 'base', player: 'bass', notes: L(text, dyn), pan: 0.12, gain: 1, set: { attack: 0.32, dark, vibrato: 0.2 } });
const bowls = (text: string, dyn: number | number[], pan = 0.35, gain = 1): Part => ({ layer: 'cold', player: 'glass:bowl', notes: L(text, dyn), pan, gain, set: { hard: 0.26 } });
const drops = (text: string, dyn: number | number[], pan = -0.4, gain = 0.85): Part => ({ layer: 'cold', player: 'glass:drop', notes: L(text, dyn), pan, gain, set: { hard: 0.42, ring: 1.3 } });
const cello = (text: string, dyn: number | number[], gain = 0.9): Part => ({ layer: 'song', player: 'cello', notes: L(text, dyn), pan: 0.28, gain, set: { attack: 0.16, dark: 0.6, vibrato: 0.55 } });
const table = (text: string, dyn: number | number[], gain = 1, bars = EIGHT): Part[] => {
  const all = held(text, dyn, bars); return [all.filter(n => n.midi < 57), all.filter(n => n.midi >= 57 && n.midi < 63), all.filter(n => n.midi >= 63)].map((notes, i) => ({ layer: 'warm', player: 'rub', notes, pan: [-0.35, 0.3, -0.05][i]!, gain: gain * [0.95, 0.9, 0.8][i]!, set: { rise: 0.4, vibrato: 0.3, finger: 0.3, colour: 0.45, leave: 1.8 } }));
};
const air = (player: 'inhale' | 'exhale', text: string, dyn: number, layer: Part['layer'] = 'song', pan = -0.08): Part => ({ layer, player, notes: L(text, dyn), pan, gain: 0.8 });

const HOME = 'Dsus2=D:D A E', C69 = 'C6/9=C:C G E A D', BBL = 'Bbmaj7=Bb:Bb F D A', GM = 'Gm9=G:G D Bb A F', AS = 'A7sus=A:A E D G';

const SLOW = 46 * 3;
/** The title: one player at a glass, a bass far behind, and bowls for the light that is out. */
export const TITLE: Record<string, Maker> = {
  'title-1': make('title-1', SLOW, [[HOME, 12], [BBL, 12], [GM, 12], [AS, 12]], v => [
    rubbed('song', 'A3:1 D4:2 E4:3 | ~E4:5 _:1 | _:3 F4:1 E4:2 | D4:5 _:1 | D4:1 G4:2 A4:3 | ~A4:3 G4:2 F4:1 | E4:6 | ~E4:3 _:3 |', [0.4, 0.5, 0.6, 0.42], -0.1, 1.15),
    low('_:6 | D2:6 | Bb1:6 | ~Bb1:5 _:1 | G1:6 | ~G1:5 _:1 | A1:6 | ~A1:4 _:2 |', [0.3, 0.42, 0.36]),
    bowls('_:6 | _:3 A5:1 D6:2 | _:6 | _:3 D5:1 A5:2 | _:6 | _:6 | _:2 G5:1 D6:3 | _:3 E6:3 |', 0.34),
    drops('_:6 | _:6 | E6:6 | _:6 | _:4 Bb5:2 | _:6 | _:6 | _:1 A5:2 D6:3 |', 0.22),
    ...table('_ / D3 A3 / D3 F3 A3 / - / D3 F3 Bb3 / - / D3 G3 A3 / -', [0.2, 0.42, 0.3]),
    ...(v.turn ? [cello('_:6 | _:6 | F3:6 | ~A3:5 _:1 | Bb3:4 ~A3:2 | ~G3:6 | ~G3:3 ~E3:3 | ~D3:5 _:1 |', [0.3, 0.45, 0.32])] : []),
  ]),
  'title-2': make('title-2', SLOW, [['Fmaj7/A=A:F A C E G', 6], [BBL, 6], [C69, 6], ['Dm9=D:D A F E', 6], [GM, 6], ['Ebmaj9=Eb:G Bb D F', 6], [AS, 12]], v => [
    rubbed('song', 'C4:1 F4:2 G4:3 | A4:4 F4:2 | G4:3 E4:2 D4:1 | ~D4:5 _:1 | A4:1 D5:2 F5:3 | ~F5:1 D5:3 Bb4:2 | A4:6 | ~A4:3 _:3 |', [0.46, 0.55, 0.72, 0.42], -0.1, 1.1),
    low('A1:5 _:1 | Bb1:5 _:1 | C2:5 _:1 | D2:5 _:1 | G1:5 _:1 | Eb2:5 _:1 | A1:6 | ~A1:4 _:2 |', [0.4, 0.55, 0.42]),
    cello(v.pick(['F3:4 ~E3:2 | ~D3:3 ~F3:3 | ~E3:6 | A3:4 ~F3:2 | ~Bb3:3 ~A3:3 | ~G3:4 ~F3:2 | ~E3:3 ~D3:3 | ~D3:4 _:2 |', '_:3 A3:3 | ~Bb3:4 ~A3:2 | ~G3:6 | F3:3 ~A3:3 | ~D4:6 | ~Bb3:3 ~G3:3 | ~A3:4 ~G3:2 | ~E3:5 _:1 |']), [0.42, 0.56, 0.36]),
    bowls('_:3 C6:3 | _:6 | _:3 G5:1 D6:2 | _:6 | _:3 A5:3 | _:3 D6:3 | _:6 | _:3 D5:1 A5:1 E6:1 |', 0.34),
    ...table('F3 A3 C4 / F3 A3 D4 / G3 A3 E4 / F3 A3 E4 / F3 Bb3 D4 / G3 Bb3 D4 / G3 A3 D4 / -', [0.36, 0.52, 0.32]),
  ]),
  // The bowls take the breath; the rubbed glass only holds the air behind them.
  'title-3': make('title-3', SLOW, [[HOME, 24], [BBL, 12], [HOME, 12]], v => [
    bowls('A4:1 D5:2 E5:3 | _:6 | _:6 | A5:1 D6:2 E6:3 | _:6 | _:3 F5:1 A5:2 | _:6 | _:6 |', [0.4, 0.34, 0.26], 0.1, 1.15),
    drops('_:6 | _:3 A5:3 | _:4 D6:2 | _:6 | _:6 | _:6 | _:2 E6:4 | _:6 |', 0.2),
    low('_:6 | _:6 | D2:6 | ~D2:5 _:1 | Bb1:6 | ~Bb1:4 _:2 | D2:6 | ~D2:3 _:3 |', [0.24, 0.32, 0.24], 0.9),
    rubbed('song', '_:6 | _:6 | _:6 | _:6 | F4:3 E4:3 | D4:5 _:1 | A3:2 D4:4 | E4:5 _:1 |', [0.3, 0.42, 0.3], -0.15, 1, { rise: 0.35 }),
    ...table('_ / D3 A3 / - / - / D3 F3 A3 / - / D3 A3 / -', [0.24, 0.32, 0.18]),
    ...(v.turn % 2 ? [air('exhale', '_:6 | _:6 | _:6 | _:6 | _:6 | _:6 | _:6 | x:5 _:1 |', 0.2)] : []),
  ]),
};

const CALM = 50 * 3;
/** The opening. B natural, not B flat: the only light music of the night. It never reaches its last note, because the lens bursts. */
export const OPENING: Record<string, Maker> = {
  // Irène blows, turns, looks, blows again. Her breath and the glass are one instrument.
  blow: make('blow', CALM, [[HOME, 12], ['G/D=D:G D B A', 12], [HOME, 6], ['Em7=E:E B G D', 6], ['G6=G:G D B E', 6], [AS, 6]], v => [
    air('inhale', 'x:2, _:4 | _:3 x:2 _:1 | _:6 | _:4 x:2 | _:6 | _:6 | _:6 | _:4 x:2 |', 0.36),
    air('exhale', '_:2 x:4 | _:6 | x:5 _:1 | _:6 | x:5 _:1 | _:6 | _:1 x:4 _:1 | _:6 |', 0.3),
    rubbed('song', v.pick(['_:2 A3:1 D4:3 | E4:4 _:2 | B3:1 D4:2 G4:3 | ~G4:3 _:3 | A3:1 D4:2 E4:3 | G4:3 E4:3 | D4:3 B3:3 | A3:4 _:2 |', '_:2 A3:1 D4:3 | E4:4 _:2 | B3:1 D4:2 A4:3 | ~A4:2 G4:3 _:1 | A3:1 D4:2 E4:3 | B4:3 G4:2 E4:1 | D4:2 E4:1 G4:3 | E4:4 _:2 |']), [0.45, 0.52, 0.6, 0.42], -0.08, 1.1, { rise: 0.26 }),
    low('D2:6 | ~D2:5 _:1 | D2:6 | ~D2:5 _:1 | D2:5 _:1 | E2:5 _:1 | G1:5 _:1 | A1:5 _:1 |', [0.32, 0.44, 0.38]),
    ...table('D3 A3 / - / D3 G3 B3 / - / D3 A3 E4 / E3 G3 B3 / D3 G3 B3 / D3 G3 A3', [0.3, 0.44, 0.34]),
    bowls('_:6 | _:3 A5:3 | _:6 | _:3 D6:3 | _:6 | _:3 B5:3 | _:6 | _:3 E6:3 |', 0.24),
    { layer: 'move', player: 'glass:flask', notes: L(v.pick(['D5:1 _:1 A4:1 E5:1 _:2 |', 'A4:1 _:1 D5:1 A4:1 _:2 |']).replace('|', '').repeat(8), 0.26, [48]), pan: -0.3, gain: 0.7, set: { hard: 0.45, ring: 0.8 } },
    { layer: 'move', player: 'iron:block', notes: beats('x.....x..o..x.....x..o..x.....x..o..x.....x.....', 0.2), pan: 0.2, gain: 0.5 },
  ]),
  // After: the furnace alone, its heart slower and slower. The first three notes, cold, and nobody to finish them.
  gone: make('gone', 40 * 3, [[BBL, 12], [GM, 12], [BBL, 12], [HOME, 12]], () => [
    { layer: 'base', player: 'heart', notes: beats('x.....x......x.......x.........x...........x....', 0.42), pan: 0, gain: 0.8 },
    low('_:6 | Bb1:6 | G1:6 | ~G1:4 _:2 | Bb1:6 | ~Bb1:4 _:2 | D2:6 | ~D2:4 _:2 |', [0.28, 0.36, 0.2], 0.95),
    bowls('_:6 | _:6 | _:3 D5:3 | _:6 | _:6 | A4:1 D5:2 E5:3 | _:6 | _:6 |', 0.3, -0.2),
    drops('_:6 | _:6 | _:6 | _:5 A5:1 | _:6 | _:6 | _:4 E6:2 | _:6 |', 0.14),
    ...table('_ / _ / D3 G3 Bb3 / - / D3 F3 A3 / - / D3 A3 / -', [0.1, 0.3, 0.16], 0.9),
  ]),
  // Goutte opens her eyes: small, curious, off the beat, trying the breath by herself.
  wake: make('wake', 52 * 3, [[HOME, 12], [C69, 6], [BBL, 6], [GM, 6], [C69, 6], [HOME, 12]], v => [
    drops('_:3 A5:1 _:2 | D6:2 _:4 | _:1 A5:1 D6:2 _:2 | E6:3 _:3 | _:2 D6:1 G5:1 A5:2 | _:3 G5:1 A5:1 _:1 | A5:1 D6:2 E6:3 | _:6 |', [0.26, 0.4], -0.2, 1.1),
    { layer: 'cold', player: 'glass:flask', notes: L('_:6 | _:4 A4:1 _:1 | _:6 | _:3 F4:1 _:2 | _:6 | _:4 C5:2 | _:6 | _:4 D5:1 A4:1 |', 0.3), pan: 0.3, gain: 0.8, set: { hard: 0.4 } },
    low('_:6 | D2:5 _:1 | C2:5 _:1 | Bb1:5 _:1 | G1:5 _:1 | C2:5 _:1 | D2:6 | ~D2:4 _:2 |', [0.2, 0.42]),
    ...table('_ / D3 A3 / E3 G3 / F3 A3 / F3 Bb3 D4 / G3 D4 / A3 D4 E4 / -', [0.14, 0.42]),
    ...(v.turn ? [rubbed('song', '_:6 | _:6 | _:3 E4:3 | D4:5 _:1 | D4:1 G4:2 A4:3 | _:6 | _:6 | _:6 |', 0.34, -0.1)] : []),
  ]),
};

/** Before a fight: the hall holds its breath. Mostly nothing. */
export const HUSH: Record<string, Maker> = {
  hush: make('hush', 50 * 3, [['D5=D:D A', 24], ['Eb/D=D:G Bb Eb D', 12], ['D5=D:D A', 12]], v => [
    { layer: 'base', player: 'exhale', notes: L('x:9 _:9 x:9 _:21'.replace(/$/, ''), 0.24, [48]), pan: 0, gain: 0.8, set: { lips: 1 } },
    { layer: 'base', player: 'heart', notes: beats('x...........x...........x...........x...........', 0.44), pan: 0, gain: 0.8 },
    low('_:6 | _:6 | D2:6 | ~D2:3 _:3 | Eb2:6 | ~Eb2:3 ~D2:3 | ~D2:5 _:1 | _:6 |', [0.2, 0.36, 0.22], 1),
    { layer: 'cold', player: 'iron:rail', notes: L(v.pick(['_:9 x:3, _:21 x:15', '_:15 x:3, _:12 x:18']), 0.14, [48]), pan: 0.7, gain: 0.7 },
    drops('_:6 | _:3 A5:3 | _:6 | _:6 | _:6 | _:6 | _:4 D6:2 | _:6 |', 0.16),
    { layer: 'peril', player: 'tremolo', notes: L('D2:6 | D2:6 | D2:6 | D2:6 | Eb2:6 | Eb2:6 | D2:6 | D2:6 |', 0.4), pan: -0.3, gain: 0.5, set: { dark: 0.9 } },
  ]),
};

/** The way out: the iron sleeps, the hall lets its shoulders down, and the breath is played whole except for the one note. */
export const END: Record<string, Maker> = {
  release: make('release', 48 * 3, [[BBL, 6], [C69, 6], [HOME, 12], [GM, 6], ['Bb/D=D:Bb D F', 6], ['Ebmaj9=Eb:G Bb D F', 6], [AS, 6]], () => [
    low('Bb1:5 _:1 | C2:5 _:1 | D2:6 | ~D2:4 _:2 | G1:5 _:1 | D2:5 _:1 | Eb2:5 _:1 | A1:5 _:1 |', [0.45, 0.6, 0.5]),
    cello('_:1 D4:2 ~F4:3 | ~E4:4 ~G4:2 | ~A3:1 ~D4:2 ~E4:3 | ~E4:4 _:2 | Bb3:1 ~D4:2 ~A4:3 | ~G4:2 ~F4:4 | ~G4:2 ~F4:1 ~D4:3 | ~E4:5 _:1 |', [0.46, 0.6, 0.72, 0.5], 1.05),
    rubbed('song', '_:6 | _:3 D5:3 | _:6 | A4:1 D5:2 E5:3 | D5:4 Bb4:2 | _:3 D5:3 | Bb4:6 | A4:5 _:1 |', [0.36, 0.5, 0.4], -0.15),
    bowls('_:3 F5:3 | _:6 | _:3 A5:1 D6:2 | _:6 | _:3 D6:3 | _:6 | _:3 G5:3 | _:3 E6:3 |', 0.32),
    ...table('F3 A3 D4 / G3 D4 E4 / A3 D4 E4 / - / F3 Bb3 D4 / F3 Bb3 D4 / G3 Bb3 D4 / G3 A3 D4', [0.42, 0.58, 0.46]),
  ]),
  door: make('door', 44 * 3, [['Dm9=D:D A F E', 6], [BBL, 6], ['Fmaj9=F:F C A E G', 6], [C69, 6], [GM, 6], [BBL, 6], [HOME, 12]], () => [
    low('D2:5 _:1 | Bb1:5 _:1 | F1:5 _:1 | C2:5 _:1 | G1:5 _:1 | Bb1:5 _:1 | D2:6 | ~D2:4 _:2 |', [0.52, 0.6, 0.3]),
    rubbed('song', 'A4:2 D5:4 | ~D5:2 F5:3 E5:1 | C5:3 A4:3 | G4:2 D5:4 | Bb4:3 A4:3 | F4:2 D4:4 | A3:1 D4:2 E4:3 | ~E4:4 _:2 |', [0.5, 0.62, 0.5, 0.34], -0.1, 1.1),
    cello('F3:6 | ~F3:3 ~A3:3 | ~A3:6 | ~G3:4 ~E3:2 | ~D3:3 ~G3:3 | ~F3:6 | ~D3:6 | ~D3:3 _:3 |', [0.4, 0.5, 0.24]),
    bowls('_:3 A5:3 | _:6 | _:3 E6:3 | _:6 | _:3 D6:3 | _:6 | _:6 | _:6 |', 0.3),
    ...table('F3 A3 E4 / F3 A3 D4 / A3 C4 E4 / G3 D4 E4 / F3 Bb3 D4 / F3 A3 D4 / D3 A3 / -', [0.46, 0.54, 0.22]),
  ]),
};
