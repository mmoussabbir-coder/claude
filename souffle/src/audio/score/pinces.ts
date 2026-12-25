// Les Pinces. A machine that does its work: sevens and a five, so the ear never knows where the next step falls, and it always falls right.
// Two musics lie on top of each other. While she is hot, it sees her: iron, bow, bass ("warm", "move"). The moment she turns cold it has lost
// her, and only a tick, a drop of glass and somebody holding their breath are left ("cold"). Turning is what plays this piece.
import { type Note, type Part, type Section, Vary, beats, chords, line, turning } from './notation.ts';

const UNEVEN = [7, 7, 7, 5, 7, 7, 7, 5];
type Maker = (v: Vary) => Section;
const L = (text: string, dyn: number | number[], up = 0): Note[] => line(text, dyn, UNEVEN, up);
/** One pattern of 26 units, twice, the second time with another ending. */
const twice = (a: string, end = a.slice(19)): string => { if (a.length !== 26 || end.length !== 7) throw new Error(`Pattern of ${a.length}+${end.length}`); return a + a.slice(0, 19) + end; };

/** `up`: semitones above D. */
function machine(id: string, tempo: number, up: number, force: number, stage: 1 | 2 | 3): Maker {
  const N = ['D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B', 'C', 'Db'], n = (k: number): string => N[(k + up) % 12]!;
  return v => {
    const list = chords([[`I=${n(0)}:${n(0)} ${n(7)} ${n(2)}`, 14], [`II=${n(0)}:${n(1)} ${n(5)} ${n(8)} ${n(0)}`, 12], [`I=${n(0)}:${n(0)} ${n(7)} ${n(2)}`, 14], stage === 1 ? [`IV=${n(0)}:${n(5)} ${n(8)} ${n(0)}`, 12] : [`VII=${n(0)}:${n(11)} ${n(2)} ${n(5)} ${n(8)}`, 12]]);
    const s = { bars: UNEVEN, chords: list }, f = force;
    // The arm: two weights, not a drum kit. Iron on iron at the ends, wood and barrel under it.
    const arm = twice('X...x..x.....xX...x..x.x..', v.pick(['x..xx.X', 'X.x.x..', 'x...X.x']));
    const steel = twice('..x...x..x.x....x...x...x.', v.pick(['.x..x.x', '..x..x.'])), under = twice('X......x...x..X......x....', 'x...x..');
    const out: Part[] = [
      { layer: 'base', player: 'iron:barrel', notes: beats(under, 0.6 * f), pan: 0, gain: 0.95 },
      { layer: 'base', player: 'pizz', notes: L('D2:2 _:5 | D2:1 _:3 A1:1 _:2 | Eb2:2 _:5 | D2:1 _:4 | D2:2 _:5 | D2:1 _:3 A1:1 _:2 | Eb2:2 _:3 D2:1 _:1 | C2:1 _:2 C#2:1 _:1 |', 0.6 * f, up), pan: 0.08, gain: 0.9 },
      // Seen.
      { layer: 'warm', player: 'iron:clamp', notes: beats(twice('X.............X...........', '.......'), 0.6 * f), pan: -0.35, gain: 0.8 },
      { layer: 'warm', player: 'iron:plate', notes: beats(arm, 0.5 * f), pan: 0.35, gain: 0.62, set: { damp: 0.5 } },
      { layer: 'warm', player: 'iron:rail', notes: beats(steel, 0.34 * f), pan: 0.6, gain: 0.42, set: { damp: 0.35, tune: up + (up > 4 ? -7 : 5) } },
      { layer: 'warm', player: 'bass', notes: L(v.pick(['D2:1! _:1 D2:1 _:1 D2:1 Eb2:1 D2:1 | D2:1! _:1 D2:1 _:1 A2:2 _:1 | Eb2:1! _:1 Eb2:1 _:1 Eb2:1 D2:1 Eb2:1 | G2:2! _:1 Eb2:2 | D2:1! _:1 D2:1 _:1 D2:1 Eb2:1 D2:1 | D2:1! _:1 D2:1 _:1 A2:2 _:1 | Eb2:1! _:1 G2:1 _:1 Bb2:2 _:1 | A2:2! Eb2:1 D2:1 _:1 |', 'D2:1! _:1 D2:1 D2:1 _:1 D2:1 _:1 | A2:2! _:1 D2:1 _:1 D2:1 Eb2:1 | Eb2:1! _:1 Eb2:1 Eb2:1 _:1 G2:1 _:1 | Eb2:1! D2:1 _:1 C2:2 | D2:1! _:1 D2:1 D2:1 _:1 D2:1 _:1 | A2:2! _:1 D2:1 _:1 D2:1 Eb2:1 | G2:2! _:1 Eb2:1 _:1 Bb2:1 _:1 | A2:1! G2:1 Eb2:1 D2:2 |']), [0.55 * f, 0.7 * f, 0.6 * f, 0.75 * f], up), pan: 0.14, gain: 0.85, set: { attack: 0.03, dark: 0.35, vibrato: 0 } },
      // Lost.
      { layer: 'cold', player: 'iron:jacks', notes: beats(twice('x......x......x......x....', 'x......'), 0.22), pan: 0.55, gain: 0.5 },
      { layer: 'cold', player: 'glass:tube', notes: L(v.pick(['_:7 | _:4 A5:3 | _:7 | _:5 | _:2 D6:5 | _:7 | _:4 G5:3 | _:5 |', '_:4 D6:3 | _:7 | _:2 Eb6:5 | _:5 | _:7 | _:4 A5:3 | _:7 | _:5 |']), 0.3, up > 5 ? up - 12 : up), pan: -0.5, gain: 0.8, set: { hard: 0.35, ring: 1.2 } },
      { layer: 'cold', player: 'inhale', notes: L('_:7 | _:7 | _:7 | x:5 | _:7 | _:7 | _:7 | _:5 |', 0.2), pan: -0.1, gain: 0.7 },
      // The breath, bent out of shape: the last step falls where it should rise.
      { layer: 'song', player: 'cello', notes: L(v.pick(['_:7 | A3:2 ~D4:2 ~Eb4:3 | ~Eb4:7 | _:5 | _:7 | A3:2 ~D4:2 ~Ab4:3 | ~G4:5 ~Eb4:2 | ~D4:3 _:2 |', 'A3:2 ~D4:2 ~Eb4:3 | ~D4:4 _:3 | Bb3:2 ~Eb4:2 ~G4:3 | ~G4:2 ~Eb4:3 | A3:2 ~D4:2 ~Eb4:3 | ~A4:4 ~G4:3 | ~Eb4:7 | ~D4:3 _:2 |']), [0.5 * f, 0.66 * f, 0.76 * f, 0.56 * f], up > 5 ? up - 12 : up), pan: 0.25, gain: 0.95, set: { attack: 0.08, dark: 0.3, vibrato: 0.5 } },
      // A crowd of glasses that swells and is cut.
      { layer: 'warm', player: 'rub', notes: L('_:7 | _:7 | Eb4+G4:5 _:2 | _:5 | _:7 | _:7 | Bb3+Eb4:4 _:3 | A3+D4:4 _:1 |', 0.5 * f, up > 5 ? up - 12 : up), pan: -0.3, gain: 0.7, set: { rise: 0.35, colour: 0.7, vibrato: 0.2, leave: 0.35 } },
      { layer: 'move', player: 'glass:flask', notes: turning(s, b => stage > 1 ? v.pick([[0, 2, 1, 3, 2, 3, 1], [0, 1, 3, 2, 3, 1, 2]]) : b % 2 ? [0, -1, 2, -1, 3, 1, -1] : [0, -1, 2, 1, -1, 3, -1], 62, 79, 0.42 * f), pan: -0.4, gain: 0.7, set: { hard: 0.55, ring: 0.55, damp: 0.3 } },
      { layer: 'move', player: 'iron:block', notes: beats(twice('x.x.x..x.x.x.xx.x.x..x.xx.', 'x.x.xx.'), 0.42 * f), pan: 0.2, gain: 0.55 },
      { layer: 'move', player: 'iron:paddle', notes: beats(twice('.o.o.o..o.o.o..o.o.oo..o.o', '.o.o.oo'), 0.4 * f), pan: -0.6, gain: 0.35 },
      { layer: 'peril', player: 'heart', notes: beats(twice('x...x..x...x..x...x..x..x.', 'x..x...'), 0.6), pan: 0, gain: 0.85 },
      { layer: 'peril', player: 'tremolo', notes: L('D2:7 | D2:7 | Eb2:7 | Eb2:5 | D2:7 | D2:7 | Eb2:7 | D2:5 |', 0.5, up), pan: -0.35, gain: 0.7, set: { dark: 0.5 } },
      { layer: 'high', player: 'rub', notes: L('A5:7 | ~A5:7 | G5:7 | ~G5:5 | A5:7 | ~A5:7 | G5:7 | _:5 |', 0.3, up > 5 ? up - 12 : up), pan: 0.45, gain: 0.7, set: { rise: 0.5, vibrato: 0.5, colour: 0.2, leave: 1.2 } },
    ];
    if (stage > 1) out.push({ layer: 'warm', player: 'chain', notes: L('_:7 | _:7 | _:7 | x:3 _:2 | _:7 | _:7 | _:7 | x:4 _:1 |', 0.4), pan: 0.6, gain: 0.5 });
    if (stage > 2) out.push({ layer: 'song', player: 'glass:tube', notes: L('D5:2 _:2 A5:3 | _:7 | Eb5:2 _:2 Bb5:3 | _:5 | D5:2 _:2 A5:3 | _:7 | G5:2 _:2 Eb5:3 | D5:5 |', 0.46, up > 5 ? up - 12 : up), pan: -0.15, gain: 0.8, set: { hard: 0.6, ring: 0.7 } });
    return { id, bars: UNEVEN, tempo, chords: list, parts: out };
  };
}

export const PINCES: Record<string, Maker> = {
  'pinces-1': machine('pinces-1', 262, 0, 0.85, 1),
  'pinces-2': machine('pinces-2', 274, 3, 0.95, 2),
  'pinces-3': machine('pinces-3', 290, 7, 1.05, 3),
  // It has just bitten its own pipe. Four bars of almost nothing: the longest silence in the game is the loudest thing in this fight.
  'pinces-gap': v => ({ id: 'pinces-gap', bars: [7, 7, 7, 5], tempo: 262, chords: chords([['D5=D:D A E', 26]]), parts: [
    { layer: 'base', player: 'heart', notes: beats('.......x......x....x..x...', 0.4), pan: 0, gain: 0.8 },
    { layer: 'cold', player: 'iron:jacks', notes: beats('..............x......x..x.', 0.2), pan: 0.5, gain: 0.5 },
    { layer: 'cold', player: 'glass:bowl', notes: line(v.pick(['_:4 D5:22', '_:5 A4:21']), 0.3), pan: -0.3, gain: 0.8 },
    { layer: 'base', player: 'inhale', notes: line('_:17 x:8 _:1', 0.34), pan: 0, gain: 0.9 },
  ] }),
  // Won: the machine runs down, beat after longer beat, and under it the hall's own harmony comes back.
  'pinces-won': (): Section => ({ id: 'pinces-won', bars: [6, 6, 6, 6, 6, 6, 6, 6], tempo: 156, chords: chords([['Ebmaj7=Eb:G Bb D Eb', 12], ['Bbmaj7=Bb:Bb F D A', 12], ['C6/9=C:C G E A D', 6], ['A7sus=A:A E D G', 6], ['Dsus2=D:D A E', 12]]), parts: [
    { layer: 'base', player: 'iron:plate', notes: beats('X..x...x.....x........x...........o.............', 0.4), pan: 0.35, gain: 0.55, set: { damp: 0.4 } },
    { layer: 'base', player: 'iron:barrel', notes: beats('X.....x........x............x...................', 0.5), pan: 0, gain: 0.8 },
    { layer: 'base', player: 'bass', notes: line('Eb2:11 _:1 Bb1:11 _:1 C2:6 A1:5 _:1 D2:10 _:2', [0.55, 0.45, 0.5, 0.4]), pan: 0.12, gain: 1, set: { attack: 0.3, dark: 0.7 } },
    { layer: 'song', player: 'rub', notes: line('_:12 F4:3 D4:3 A3:6 _:3 G4:3 E4:6 A3:1 D4:2 E4:7 _:2', [0.4, 0.55, 0.45]), pan: -0.1, gain: 1.1, set: { rise: 0.25, vibrato: 0.6, colour: 0.6, leave: 1.8 } },
    { layer: 'song', player: 'rub', notes: line('G3+Bb3+D4:11 _:1 F3+A3+D4:11 _:1 G3+D4:6 G3+D4:5 _:1 D3+A3:11 _:1', [0.46, 0.5, 0.32]), pan: 0.2, gain: 0.8, set: { rise: 0.45, vibrato: 0.3, colour: 0.45, leave: 1.8 } },
    { layer: 'song', player: 'glass:bowl', notes: line('_:27 G5:3 _:3 D6:9 _:6', 0.34), pan: 0.4, gain: 0.9 },
  ] }),
};
