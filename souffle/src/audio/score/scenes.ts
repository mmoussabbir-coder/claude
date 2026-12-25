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
const air = (text: string, dyn: number): Part => ({ layer: 'song', player: 'exhale', notes: L(text, dyn), pan: -0.08, gain: 0.8 });

const HOME = 'Dsus2=D:D A E', C69 = 'C6/9=C:C G E A D', BBL = 'Bbmaj7=Bb:Bb F D A', GM = 'Gm9=G:G D Bb A F', AS = 'A7sus=A:A E D G';

const SLOW = 46 * 3;
/** The title: one player at a glass, a bass far behind, and bowls for the light that is out. */
export const TITLE: Record<string, Maker> = {
  'title-1': make('title-1', SLOW, [[HOME, 12], [BBL, 12], [GM, 12], [AS, 12]], v => [
    rubbed('song', 'A3:1 D4:2 E4:3 | ~E4:5 _:1 | _:3 F4:1 E4:2 | D4:5 _:1 | D4:1 G4:2 A4:3 | ~A4:3 G4:2 F4:1 | E4:6 | ~E4:3 _:3 |', [0.4, 0.5, 0.6, 0.42], -0.1, 1.15),
    low('_:6 | D2:6 | Bb1:6 | ~Bb1:5 _:1 | G1:6 | ~G1:5 _:1 | A1:6 | ~A1:4 _:2 |', [0.3, 0.42, 0.36]),
    bowls('_:6 | _:3 A5:1 D6:2 | _:6 | _:3 D5:1 A5:2 | _:6 | _:6 | _:2 G5:1 D6:3 | _:3 E6:3 |', 0.34),
    drops('_:6 | _:6 | E6:6 | _:6 | _:4 D6:2 | _:6 | _:6 | _:1 A5:2 D6:3 |', 0.22),
    ...table('_ / D3 A3 / D3 F3 A3 / - / D3 F3 Bb3 / - / D3 G3 A3 / -', [0.2, 0.42, 0.3]),
    ...(v.turn ? [cello('_:6 | _:6 | F3:6 | ~A3:5 _:1 | Bb3:6 | ~G3:6 | ~G3:3 ~E3:3 | ~D3:5 _:1 |', [0.3, 0.45, 0.32])] : []),
  ]),
  'title-2': make('title-2', SLOW, [['Fmaj7/A=A:F A C E G', 6], [BBL, 6], [C69, 6], ['Dm9=D:D A F E C', 6], [GM, 6], ['Ebmaj9=Eb:G Bb D F Eb', 6], [AS, 12]], v => [
    rubbed('song', 'C4:1 F4:2 G4:3 | A4:4 F4:2 | G4:3 E4:2 D4:1 | ~D4:5 _:1 | A4:1 D5:2 F5:3 | ~F5:1 D5:3 Bb4:2 | A4:6 | ~A4:3 _:3 |', [0.46, 0.55, 0.72, 0.42], -0.1, 1.1),
    low('A1:5 _:1 | Bb1:5 _:1 | C2:5 _:1 | D2:5 _:1 | G1:5 _:1 | Eb2:5 _:1 | A1:6 | ~A1:4 _:2 |', [0.4, 0.55, 0.42]),
    cello(v.pick(['F3:6 | ~D3:3 ~F3:3 | ~E3:6 | A3:4 ~F3:2 | ~Bb3:6 | ~G3:4 ~F3:2 | ~E3:3 ~D3:3 | ~D3:4 _:2 |', '_:3 A3:3 | ~D4:4 ~C4:2 | ~G3:6 | F3:3 ~A3:3 | ~D4:6 | ~Bb3:3 ~G3:3 | ~A3:4 ~G3:2 | ~E3:5 _:1 |']), [0.42, 0.56, 0.36]),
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
    ...(v.turn % 2 ? [air('_:6 | _:6 | _:6 | _:6 | _:6 | _:6 | _:6 | x:5 _:1 |', 0.2)] : []),
  ]),
};

/** Tempo that makes so many units last so many seconds: the scenes are scored to the picture. */
const fit = (units: number, seconds: number): number => units * 60 / seconds;
const bars = (n: number): number[] => Array.from({ length: n }, () => 6);
/**
 * The opening (48.6 s, cut like the scene). B natural, not B flat: the only light music of the night. The breath rises for the third time over
 * the note that calls the answer, the answer is due on the next beat, and on that beat the lens bursts.
 */
export const OPENING: Record<string, Maker> = {
  blow: make('blow', fit(48, 16.8), [[HOME, 18], ['G/D=D:G D B A', 6], ['Em7=E:E B G D', 6], ['G6=G:G D B E', 6], ['Dsus2/A=A:A E D', 12]], () => [
    rubbed('song', '_:6 | A3:1 D4:2 E4:3 | ~E4:4 _:2 | B3:1 D4:2 G4:3 | ~G4:3 E4:3 | D4:3 B3:2 _:1 | A3:1 D4:2 E4:3 | ~E4:6 |', [0.3, 0.4, 0.5, 0.52, 0.85], -0.08, 1.15, { rise: 0.24 }),
    low('_:6 | D2:6 | ~D2:5 _:1 | D2:5 _:1 | E2:5 _:1 | G1:5 _:1 | A1:6 | ~A1:6 |', [0.24, 0.4, 0.44, 0.75]),
    cello('_:6 | _:6 | _:6 | _:6 | _:3 G3:3 | ~B3:4 ~A3:2 | ~A3:6 | ~A3:6 |', [0.3, 0.3, 0.42, 0.75], 0.8),
    ...table('_ / D3 A3 / - / D3 G3 B3 / E3 G3 B3 / D3 G3 B3 / D3 A3 E4 / D3 A3 E4 A4', [0.16, 0.36, 0.42, 0.74], 1, bars(8)),
    bowls('_:6 | _:3 A5:3 | _:6 | _:3 D6:3 | _:3 B5:3 | _:6 | _:3 A5:1 D6:2 | E6:6 |', [0.2, 0.26, 0.5]),
    { layer: 'move', player: 'glass:flask', notes: L('_:6 | _:6 | D5:1 _:1 A4:1 E5:1 _:2 | B4:1 _:1 D5:1 G4:1 _:2 | E5:1 _:1 B4:1 D5:1 _:2 | B4:1 _:1 D5:1 G5:1 _:2 | A4:1 D5:1 E5:1 A4:1 D5:1 E5:1 | A5:1 D5:1 E5:1 A5:1 E5:1 A5:1 |', [0.16, 0.24, 0.26, 0.5]), pan: -0.3, gain: 0.8, set: { hard: 0.45, ring: 0.8 } },
  ]),
  // After: the furnace alone, its heart slower and slower. Room is left for her voice; what answers goes down, like somebody leaving.
  gone: make('gone', fit(48, 25.2), [[HOME, 12], [BBL, 12], [GM, 12], [BBL, 6], [HOME, 6]], () => [
    { layer: 'base', player: 'heart', notes: beats('.......x....x....x.....x....x...x...x.....x.....', 0.36), pan: 0, gain: 0.8 },
    low('_:6 | _:6 | Bb1:6 | ~Bb1:5 _:1 | G1:6 | ~G1:5 _:1 | _:6 | _:6 |', [0.2, 0.36, 0.42, 0.2], 0.95),
    rubbed('song', '_:6 | _:6 | _:6 | _:2 F4:2 D4:2 | C4:3 ~A3:3 | Bb3:6 | _:6 | _:6 |', [0.3, 0.42, 0.2], -0.1, 0.9, { rise: 0.35 }),
    cello('_:6 | _:6 | _:6 | _:6 | _:3 D3:3 | ~F3:4 ~D3:2 | _:6 | _:6 |', [0.3, 0.4, 0.3], 0.8),
    bowls('_:6 | _:6 | _:6 | _:6 | _:6 | _:6 | _:4 A4:2 | _:6 |', 0.24, -0.2),
  ]),
  // Goutte opens her eyes: small, curious, off the beat. She tries the breath by herself (the scene plays it); then the hall answers.
  wake: make('wake', fit(48, 18.6), [[HOME, 18], [BBL, 6], [GM, 6], [C69, 6], [HOME, 12]], () => [
    { layer: 'cold', player: 'glass:flask', notes: L('_:6 | _:6 | _:4 D5:1 _:1 | _:3 F4:1 A4:2 | _:6 | _:4 C5:2 | _:6 | _:4 D5:1 A4:1 |', 0.32), pan: 0.3, gain: 0.8, set: { hard: 0.4 } },
    drops('_:6 | _:6 | _:6 | _:1 A5:1 D6:2 _:2 | _:2 D6:1 G5:1 A5:2 | _:3 G5:1 A5:1 _:1 | A5:1 D6:2 E6:3 | _:6 |', [0.26, 0.4], -0.2, 1.1),
    low('_:6 | _:6 | D2:5 _:1 | Bb1:5 _:1 | G1:5 _:1 | C2:5 _:1 | D2:6 | ~D2:4 _:2 |', [0.2, 0.42]),
    ...table('_ / D3 A3 / - / F3 A3 / F3 Bb3 D4 / G3 D4 / A3 D4 E4 / -', [0.12, 0.42]),
  ]),
};

/** Before a fight: the hall holds its breath. Mostly nothing. */
export const HUSH: Record<string, Maker> = {
  hush: make('hush', 50 * 3, [['D5=D:D A', 24], ['Eb/D=D:G Bb Eb D', 12], ['D5=D:D A', 12]], v => [
    { layer: 'base', player: 'exhale', notes: L('x:9 _:9 x:9 _:21', 0.24, [48]), pan: 0, gain: 0.8, set: { lips: 1 } },
    { layer: 'base', player: 'heart', notes: beats('x...........x...........x...........x...........', 0.44), pan: 0, gain: 0.8 },
    low('_:6 | _:6 | D2:6 | ~D2:3 _:3 | Eb2:6 | ~Eb2:5 _:1 | D2:5 _:1 | _:6 |', [0.2, 0.36, 0.22], 1),
    { layer: 'cold', player: 'iron:rail', notes: L(v.pick(['_:9 x:3, _:21 x:15', '_:15 x:3, _:12 x:18']), 0.14, [48]), pan: 0.7, gain: 0.7 },
    drops('_:6 | _:3 A5:3 | _:6 | _:6 | _:6 | _:6 | _:4 D6:2 | _:6 |', 0.16),
    { layer: 'peril', player: 'tremolo', notes: L('D2:6 | D2:6 | D2:6 | D2:6 | Eb2:6 | Eb2:6 | D2:6 | D2:6 |', 0.4), pan: -0.3, gain: 0.5, set: { dark: 0.9 } },
  ]),
};

/** The way out (55.8 s with the machine's last movements before it, see `pinces.ts`): the chimney, the sea, being heard, going on. */
export const END: Record<string, Maker> = {
  // The steam fills her like a sail. The breath climbs from step to step and is cut by the open sky.
  rise: make('rise', fit(24, 8.4), [[GM, 6], [BBL, 6], [C69, 6], [HOME, 6]], () => [
    low('G1:6 | Bb1:6 | C2:6! | D2:6! |', [0.4, 0.62, 0.95], 0.4),
    { layer: 'song', player: 'rub', notes: line('D4:1 G4:2 A4:3 | F4:1 Bb4:2 C5:3 | G4:1 C5:2 D5:3 | A4:1 D5:2 E5:3 |', [0.45, 0.65, 0.95], bars(4)), pan: -0.1, gain: 1.15, set: { rise: 0.12, vibrato: 0.6, finger: 0.4, colour: 0.7, leave: 0.5 } },
    { layer: 'song', player: 'cello', notes: line('Bb3:3 ~D4:3 | ~D4:3 ~F4:3 | ~E4:3 ~G4:3 | ~A4:6 |', [0.4, 0.65, 0.95], bars(4)), pan: 0.3, gain: 1, set: { attack: 0.1, dark: 0.35, vibrato: 0.5 } },
    { layer: 'move', player: 'glass:flask', notes: line('G4:0.5 A4:0.5 Bb4:0.5 D5:0.5 G4:0.5 Bb4:0.5 D5:0.5 F5:0.5 Bb4:0.5 D5:0.5 F5:0.5 A5:0.5 | Bb4:0.5 D5:0.5 F5:0.5 A5:0.5 D5:0.5 F5:0.5 A5:0.5 Bb5:0.5 F5:0.5 A5:0.5 D6:0.5 F5:0.5 | C5:0.5 E5:0.5 G5:0.5 A5:0.5 E5:0.5 G5:0.5 A5:0.5 D6:0.5 G5:0.5 A5:0.5 C6:0.5 E6:0.5 | D5:0.5 E5:0.5 A5:0.5 D6:0.5 E5:0.5 A5:0.5 D6:0.5 E6:0.5 A5:0.5 D6:0.5 E6:0.5 A6:0.5 |', [0.24, 0.4, 0.62], bars(4)), pan: -0.35, gain: 0.8, set: { hard: 0.5, ring: 0.8 } },
    { layer: 'move', player: 'iron:barrel', notes: beats('x..x..x..x..x..x.xx.xxxx', 0.55), pan: 0, gain: 0.6 },
    ...table('D3 G3 Bb3 / F3 Bb3 D4 / G3 C4 E4 / A3 D4 E4', [0.4, 0.6, 0.85], 1, bars(4)),
  ], bars(4)),
  // Rain, then everything at once: the dark lighthouse, the boat, the lantern. The widest tune of the chapter.
  sea: make('sea', fit(36, 15), [[HOME, 12], [BBL, 6], ['Fmaj9=F:F C A E G', 6], [GM, 6], ['Ebmaj9=Eb:G Bb D F Eb', 6]], () => [
    { layer: 'high', player: 'rub', notes: line('_:3 A5:9 D6:5 _:19', 0.26), pan: 0.4, gain: 0.8, set: { rise: 0.6, vibrato: 0.3, colour: 0.2, leave: 2 } },
    { layer: 'base', player: 'bass', notes: line('_:6 | _:6 | Bb1:5 _:1 | F1:5 _:1 | G1:5 _:1 | Eb2:5 _:1 |', [0.3, 0.6, 0.72, 0.6], bars(6)), pan: 0.12, gain: 1, set: { attack: 0.3, dark: 0.6, vibrato: 0.25 } },
    { layer: 'song', player: 'cello', notes: line('_:6 | _:6 | _:1 D4:2 ~F4:3 | ~E4:4 ~C4:2 | Bb3:1 ~D4:2 ~A4:3! | ~G4:3 ~F4:3 |', [0.4, 0.56, 0.8, 0.6], bars(6)), pan: 0.25, gain: 1.1, set: { attack: 0.14, dark: 0.45, vibrato: 0.65 } },
    { layer: 'song', player: 'rub', notes: line('_:6 | _:6 | _:3 A4:3 | C5:3 A4:3 | D5:6 | Bb4:3 D5:3 |', [0.3, 0.46, 0.4], bars(6)), pan: -0.15, gain: 0.95, set: { rise: 0.24, vibrato: 0.5, finger: 0.35, colour: 0.5, leave: 1.6 } },
    { layer: 'cold', player: 'glass:bowl', notes: line('_:6 | _:6 | _:3 F5:3 | _:3 E6:3 | _:3 D6:3 | _:6 |', 0.32, bars(6)), pan: 0.4, gain: 1, set: { hard: 0.3 } },
    ...table('_ / _ / F3 A3 D4 / F3 A3 C4 / F3 Bb3 D4 / G3 Bb3 D4', [0.3, 0.62, 0.5], 1, bars(6)),
  ], bars(6)),
  // The rain finds three notes (the scene plays them), the lantern stops, she rings back. Then B natural, from the opening: she has been heard.
  heard: make('heard', fit(30, 12), [[HOME, 18], ['G/D=D:G D B A', 12]], () => [
    { layer: 'base', player: 'bass', notes: line('D2:6 | ~D2:4 _:2 | _:6 | D2:6 | ~D2:5 _:1 |', [0.26, 0.3, 0.42], bars(5)), pan: 0.12, gain: 1, set: { attack: 0.4, dark: 0.85, vibrato: 0.2 } },
    { layer: 'song', player: 'rub', notes: line('_:6 | _:6 | _:6 | _:1 B3:2 D4:3 | ~G4:5 _:1 |', [0.3, 0.42], bars(5)), pan: -0.1, gain: 1.05, set: { rise: 0.35, vibrato: 0.6, finger: 0.45, colour: 0.6, leave: 1.8 } },
    ...table('_ / _ / _ / D3 G3 B3 / -', [0.2, 0.44], 1, bars(5)),
    { layer: 'cold', player: 'glass:bowl', notes: line('_:6 | _:6 | _:6 | _:4 B5:2 | _:3 D6:3 |', 0.26, bars(5)), pan: 0.4, gain: 1, set: { hard: 0.28 } },
  ], bars(5)),
  // Off again, faster; down the roof, down the hatch; and at the bottom a colour that was not there before.
  down: make('down', fit(18, 6.4), [[C69, 6], [GM, 6], ['Eb#11=Eb:G D A Bb', 6]], () => [
    { layer: 'move', player: 'pizz', notes: line('C2:2 G2:1 C3:2 _:1 | G1:2 D2:1 G2:1 _:2 | Eb2:5 _:1 |', 0.6, bars(3)), pan: 0.05, gain: 0.95 },
    { layer: 'move', player: 'glass:flask', notes: line('G5:1 E5:1 D5:1 C5:1 G4:1 E5:1 | D5:0.5 Bb4:0.5 A4:0.5 G4:0.5 F4:0.5 D4:0.5 _:3 | _:6 |', [0.4, 0.5], bars(3)), pan: -0.3, gain: 0.9, set: { hard: 0.5, ring: 0.7 } },
    { layer: 'move', player: 'iron:block', notes: beats('x..x.xx..xxx......', 0.36), pan: 0.15, gain: 0.7 },
    ...table('_ / _ / G3 A3 D4', 0.42, 1, bars(3)),
    { layer: 'cold', player: 'glass:bottle', notes: line('_:12 A4:2 D5:2 G5:2', 0.4), pan: -0.4, gain: 1, set: { hard: 0.3, ring: 2.5 } },
  ], bars(3)),
};
