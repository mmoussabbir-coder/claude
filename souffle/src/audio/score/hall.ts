// Chapter 1, the melting hall. Six to the bar, because a glassblower never stops turning the pipe.
//
// "The breath" is A, D, E: a short note, a longer one, the longest, going up like a chest that fills. The fourth note, F sharp, is the third of
// the chord: it alone would say whether this story is a sad one or a happy one. So it is never played, and where it should come there is a
// rest. Home, in this hall, is D without its third. F natural goes by inside other harmonies, but never as the answer to the breath.
import { type Note, type Part, type Section, Vary, beats, chords, line, tidy, turning } from './notation.ts';

const BAR = 6, EIGHT = [6, 6, 6, 6, 6, 6, 6, 6];
/** Held glass chords, one group a bar: "D3 A3 E4 / C3 G3 E4 / ..." ; a dash holds the chord before for one more bar. */
export function held(text: string, dyn: number | number[], bars = EIGHT, gap = 0.5): Note[] {
  const groups = text.split('/').map(s => s.trim()), out: Note[] = []; const cells: { notes: string; at: number; dur: number }[] = []; let at = 0;
  groups.forEach((g, i) => { const len = bars[i % bars.length]!; if (g === '-') cells[cells.length - 1]!.dur += len; else if (g.includes('>')) { const [a, b] = g.split('>') as [string, string]; cells.push({ notes: a.trim(), at, dur: len / 2 }, { notes: b.trim(), at: at + len / 2, dur: len / 2 }); } else cells.push({ notes: g, at, dur: len }); at += len; });
  const d = typeof dyn === 'number' ? [dyn, dyn] : dyn;
  // Notes common to two chords are kept under the finger; the others move.
  const open = new Map<string, Note>();
  for (const c of cells) {
    const names = c.notes === '_' ? [] : c.notes.split(/\s+/);
    for (const k of [...open.keys()]) if (!names.includes(k)) open.delete(k);
    for (const n of names) {
      const o = open.get(n); if (o && o.dur + c.dur <= 13) { o.dur += c.dur; continue; }
      const x = c.at / at * (d.length - 1), j = Math.min(d.length - 2, Math.floor(x)), v = d[j]! + (d[j + 1]! - d[j]!) * (x - j);
      const note = line(`${n}:${c.dur}`, v)[0]!; note.at = c.at; open.set(n, note); out.push(note);
    }
  }
  for (const n of out) n.dur -= gap;
  return out;
}
const warm = (text: string, dyn: number | number[], gain = 1): Part[] => {
  // Three players around one table: low, middle, high.
  const all = held(text, dyn), lo: Note[] = [], mid: Note[] = [], hi: Note[] = [];
  for (const n of all) (n.midi < 56 ? lo : n.midi < 62 ? mid : hi).push(n);
  // They do not come in together: the chord opens like a hand, and differently from bar to bar. A wash of sound is what this must never be.
  const enter = (notes: Note[], by: number[]): void => { for (const n of notes) { const d = by[Math.floor(n.at / BAR) % by.length]!; if (n.dur - d > 1.4) { n.at += d; n.dur -= d; } } };
  enter(mid, [1, 2, 1, 0]); enter(hi, [2, 1, 3, 2, 3]);
  return [[lo, -0.35, 0.3, 0.95], [mid, 0.3, 0.24, 0.9], [hi, -0.05, 0.2, 0.8]].map(([notes, pan, rise, g]) => ({ layer: 'warm', player: 'rub', notes: notes as Note[], pan: pan as number, gain: gain * (g as number), set: { rise: rise as number, vibrato: 0.35, finger: 0.3, colour: 0.45, leave: 1.3 } }));
};
const bass = (text: string, dyn: number | number[], dark = 0.6): Part => ({ layer: 'base', player: 'bass', notes: line(text, dyn, EIGHT), pan: 0.12, gain: 1, set: { attack: 0.2, dark, vibrato: 0.25 } });
const voice = (text: string, dyn: number | number[], set = {}): Part => ({ layer: 'song', player: 'rub', notes: line(text, dyn, EIGHT), pan: -0.12, gain: 1.1, set: { rise: 0.13, vibrato: 0.6, finger: 0.45, colour: 0.6, leave: 1.0, ...set } });
const cello = (text: string, dyn: number | number[], gain = 1): Part => ({ layer: 'song', player: 'cello', notes: line(text, dyn, EIGHT), pan: 0.28, gain, set: { attack: 0.11, dark: 0.5, vibrato: 0.6 } });
const bowls = (text: string, dyn: number | number[], pan = 0.4, gain = 1): Part => ({ layer: 'cold', player: 'glass:bowl', notes: line(text, dyn, EIGHT), pan, gain: gain * 1.4, set: { hard: 0.38 } });
const sky = (text: string, dyn: number | number[]): Part => ({ layer: 'high', player: 'rub', notes: line(text, dyn, EIGHT), pan: 0.45, gain: 0.8, set: { rise: 0.5, vibrato: 0.3, finger: 0.2, colour: 0.25, leave: 2 } });

/** The thin glass figure that is left when she is cold. It breathes: holes, never the same bar twice. */
function clear(s: { bars: number[]; chords: Section['chords'] }, v: Vary, dyn: number | number[], full = 0.6): Part[] {
  const figures = [[0, 2, 4, -1, 3, -1], [1, -1, 3, 4, -1, 2], [0, -1, 2, 5, -1, 3], [2, 4, -1, 3, 1, -1], [0, 3, -1, 5, 4, -1]], last = [0, 3, 5, -1, -1, -1];
  let f = v.pick(figures);
  const a = turning(s, b => { if (b % 2 === 0) f = v.pick(figures); return b % 4 === 3 ? last : f; }, 69, 89, dyn).filter(() => v.chance(full + 0.25));
  const low = turning(s, b => (b % 2 === 0 ? [0, -1, -1, -1, -1, -1] : [-1, -1, -1, v.chance(0.6) ? 1 : -1, -1, -1]), 57, 70, dyn);
  return [{ layer: 'cold', player: 'glass:drop', free: true, notes: a, pan: -0.45, gain: 1.1, set: { hard: 0.5, ring: 1.25 } }, { layer: 'cold', player: 'glass:bowl', free: true, notes: low, pan: 0.35, gain: 1.1, set: { hard: 0.32 } }];
}
/** Work: the pipe turning on its rail, a block of wet wood, feet in the sand, plucked bass. */
function work(s: { bars: number[]; chords: Section['chords'] }, v: Vary, dyn: number, level: 1 | 2 | 3): Part[] {
  const n = s.bars.length, rep = (f: (b: number) => string): string => Array.from({ length: n }, (_, b) => f(b)).join('');
  const fill = (b: number): boolean => b % 4 === 3;
  const block = beats(rep(b => fill(b) ? v.pick(['x..x.x', 'x.xx.o', 'x...xx']) : v.pick(['x....o', 'x..o..', 'x....o'])), dyn);
  const pipe = beats(rep(b => fill(b) ? v.pick(['..xo.x', '.x.x.o']) : v.pick(['..x..x', '..x.o.', '..xo.x'])), dyn * 0.62);
  const pad = beats(rep(() => v.pick(['.oxoox', 'o.xo.x', '.ox.ox'])), dyn * 0.5);
  const spin = turning(s, b => fill(b) ? [0, 2, 4, 3, 2, 1] : v.pick([[0, 2, 1, 3, 2, 1], [0, 1, 2, 3, 1, 2], [0, 2, 3, 1, 3, 2]]), 62, 79, dyn * 0.8);
  const steps = turning(s, b => b % 2 ? [0, -1, -1, -1, 1, -1] : [0, -1, -1, 1, -1, -1], 38, 50, dyn);
  const out: Part[] = [
    { layer: 'move', player: 'iron:block', notes: block, pan: 0.1, gain: 0.8 },
    { layer: 'move', player: 'glass:flask', free: true, notes: spin, pan: -0.25, gain: 1, set: { hard: 0.5, ring: 0.7, damp: 0.25 } },
    { layer: 'move', player: 'pizz', free: true, notes: steps, pan: 0.05, gain: 0.7 },
  ];
  if (level > 1) out.push({ layer: 'move', player: 'iron:pipe', notes: pipe, pan: 0.5, gain: 0.45, set: { damp: 0.55 } }, { layer: 'move', player: 'iron:paddle', notes: pad, pan: -0.55, gain: 0.45 });
  if (level > 2) out.push({ layer: 'move', player: 'iron:barrel', notes: beats(rep(b => fill(b) ? 'x..x.x' : 'x..o..'), dyn), pan: 0, gain: 0.5 });
  return out;
}
/** The furnace's heart, and a bow that trembles: only heard when something is about to go wrong. */
function dread(s: { bars: number[] }, roots: string, dyn: number): Part[] {
  return [
    { layer: 'peril', player: 'heart', notes: beats(s.bars.map(() => 'x..o..').join(''), dyn), pan: 0, gain: 0.9 },
    { layer: 'peril', player: 'tremolo', notes: line(roots, [dyn * 0.55, dyn * 0.8, dyn * 0.6], s.bars), pan: -0.3, gain: 0.55, set: { dark: 0.8 } },
  ];
}

const T = 58 * 3;
type Maker = (v: Vary) => Section;
const make = (id: string, list: [string, number][] | ((v: Vary) => [string, number][]), parts: (s: { bars: number[]; chords: Section['chords'] }, v: Vary) => Part[], tempo = T): Maker => v => {
  const s = { bars: EIGHT, chords: chords(typeof list === 'function' ? list(v) : list) }; return tidy({ id, tempo, ...s, parts: parts(s, v) });
};
const HOME = 'Dsus2=D:D A E', C69 = 'C6/9=C:C G E A D', BBL = 'Bbmaj7=Bb:Bb F D A', FA = 'F/A=A:A F C', GM = 'Gm9=G:G D Bb A F', DM = 'Dm9=D:D A F E C', DF = 'Dm/F=F:D A F', EM = 'Em7b5=E:E G Bb D', AS = 'A7sus=A:A E D G', A7 = 'A7=A:A E C# G', AO = 'Asus=A:A E D';

export const HALL: Record<string, Maker> = {
  // Embers. A pedal, and the first breath, which nobody answers but the bowls.
  embers: make('embers', [[HOME, 24], [BBL, 12], [GM, 6], [AS, 6]], (s, v) => [
    bass('D2:6 | ~D2:5 _:1 | D2:6 | ~D2:4 _:2 | Bb1:6 | ~Bb1:5 _:1 | G1:6 | A1:5 _:1 |', [0.35, 0.45, 0.5, 0.4], 0.75),
    voice('_:6 | A3:1 D4:2 E4:3 | ~E4:3 _:3 | _:6 | F4:1 Bb4:2 C5:3 | ~C5:4 _:2 | Bb4:2 A4:1 G4:3 | E4:5 _:1 |', [0.3, 0.42, 0.4, 0.55, 0.36]),
    bowls('_:6 | _:6 | _:3 A5:1 D6:2 | E6:6 | _:6 | _:4 F5:1 A5:1 | C6:6 | _:3 G5:3 |', 0.32),
    ...clear(s, v, [0.12, 0.2], 0.25),
    ...warm('D3 A3 / - / D3 A3 E4 / - / D3 F3 C4 / - / D3 F3 Bb3 / D3 G3 A3', [0.22, 0.4, 0.34]),
    ...work(s, v, 0.34, 1), ...dread(s, 'D2:6 | D2:6 | D2:6 | D2:6 | Bb1:6 | Bb1:6 | G1:6 | A1:6 |', 0.45),
    sky('_:6 | _:6 | A5:6 | ~A5:6 | _:6 | F5:6 | ~F5:4 _:2 | E5:5 _:1 |', 0.3),
  ]),
  // The bass goes down step by step from D to F; the breath is heard on D, then on G.
  pipe: make('pipe', v => [[HOME, 6], [C69, 6], [BBL, 6], [FA, 6], [GM, 6], [DF, 6], [EM, 6], [AS, 3], [v.turn % 2 ? AS : A7, 3]], (s, v) => [
    bass('D2:5 _:1 | C2:5 _:1 | Bb1:5 _:1 | A1:5 _:1 | G1:5 _:1 | F1:3 F2:3, | E1:5 _:1 | A1:3 ~A2:2 _:1 |', [0.5, 0.45, 0.55, 0.5]),
    voice(v.pick(['A3:1 D4:2 E4:3 | ~E4:3 _:3 | D4:1 F4:2 A4:3 | A4:3 G4:1 F4:2 | D4:1 G4:2 A4:3 | A4:2 F4:1 D4:3 | E4:3 G4:2 Bb4:1 | A4:4 _:2 |', 'A3:1 D4:2 E4:3 | ~E4:4 _:2 | F4:3 A4:3 | C5:2 A4:1 F4:3 | D4:1 G4:2 A4:3 | F4:1 A4:2 D5:3 | Bb4:3 G4:2 E4:1 | A4:4 _:2 |']), [0.45, 0.55, 0.62, 0.45]),
    bowls(v.pick(['_:6 | _:3 E5:1 G5:1 D6:1 | _:6 | _:3 C6:3 | _:6 | _:3 A5:1 D6:2 | _:6 | E6:3 D6:3 |', '_:6 | _:4 G5:1 A5:1 | E6:6 | _:6 | _:3 Bb5:1 D6:2 | _:6 | _:3 G5:1 Bb5:2 | A5:6 |']), 0.34),
    ...clear(s, v, [0.24, 0.34, 0.26]),
    ...warm(`D3 A3 E4 / G3 D4 E4 / F3 A3 E4 / F3 A3 C4 / F3 Bb3 D4 / F3 A3 D4 / G3 Bb3 D4 / ${v.turn % 2 ? 'G3 A3 D4' : 'G3 A3 D4 > G3 A3 C#4'}`, [0.36, 0.5, 0.42]),
    ...work(s, v, 0.45, 2), ...dread(s, 'D2:6 | C2:6 | Bb1:6 | A1:6 | G1:6 | F1:6 | E1:6 | A1:6 |', 0.5),
    sky('_:3 E5:3 | ~E5:3 D5:3 | A5:6 | _:3 C6:3 | D6:6 | ~D6:3 A5:3 | G5:6 | A5:4 _:2 |', [0.26, 0.36, 0.28]),
  ]),
  // The tune, low, sung by the bass high on its string. It begins with the breath, in F.
  tune: make('tune', [['Fmaj9=F:F C A E G', 6], ['C/E=E:C G E D', 6], [DM, 6], [BBL, 6], [GM, 6], ['C9sus=C:C G F Bb D', 6], ['Fmaj7/A=A:F A C E', 6], [AO, 3], [A7, 3]], (s, v) => [
    bass(`F1:5 _:1 | E1:4 G1:2, | D2:5 _:1 | Bb1:5 _:1 | G1:5 _:1 | C2:4 Bb1:2, | A1:5 _:1 | ${v.pick(['A1:3 E2:3,', 'A1:5 _:1'])} |`, [0.5, 0.55, 0.62, 0.55]),
    cello('C4:1 ~F4:2 ~G4:3 | _:1 G4:2 ~E4:3 | F4:3 ~E4:1 ~D4:2 | ~D4:5 ~C4:1 | Bb3:1 ~D4:2 ~A4:3! | G4:3 ~F4:1 ~D4:2 | E4:3 ~C4:2 ~D4:1 | ~E4:5 _:1 |', [0.5, 0.58, 0.55, 0.75, 0.55], 1.05),
    voice(v.pick(['A4:6 | G4:3 C5:3 | A4:3 C5:3 | _:1 F5:2 E5:3 | D5:6 | _:2 D5:1 C5:3 | _:3 A4:3 | D5:3 C#5:3 |', '_:6 | _:3 G4:1 C5:2 | A4:6 | _:1 A4:2 F5:3 | D5:6 | _:3 C5:3 | A4:3 C5:3 | D5:3 C#5:3 |']), [0.28, 0.36, 0.44, 0.34], { rise: 0.22 }),
    bowls('_:3 C6:1 E6:2 | _:6 | _:3 E6:3 | _:6 | _:3 D6:1 F6:2 | _:6 | _:3 C6:3 | E6:6 |', 0.3, 0.45),
    ...clear(s, v, [0.24, 0.36, 0.26], 0.5),
    ...warm('F3 A3 E4 / G3 C4 D4 / F3 A3 E4 / F3 A3 D4 / F3 Bb3 D4 / G3 Bb3 D4 / A3 C4 E4 / A3 D4 E4 > A3 C#4 E4', [0.4, 0.52, 0.46]),
    ...work(s, v, 0.5, 2), ...dread(s, 'F1:6 | E1:6 | D2:6 | Bb1:6 | G1:6 | C2:6 | A1:6 | A1:6 |', 0.5),
    sky('C6:6 | _:3 G5:3 | A5:6 | ~A5:6 | D6:4 _:2 | G5:6 | E5:3 C6:3 | A5:5 _:1 |', 0.3),
  ]),
  // The pipe again, an octave up, and the ground gives way under its second half.
  again: make('again', [[HOME, 6], [C69, 6], [BBL, 6], [FA, 6], ['Ebmaj7=Eb:G Bb D Eb', 6], ['Bb/D=D:Bb D F', 6], ['A7/C#=C#:A E G C#', 6], [HOME, 6]], (s, v) => [
    bass('D2:5 _:1 | C2:5 _:1 | Bb1:5 _:1 | A1:5 _:1 | Eb2:5 _:1 | D2:5 _:1 | C#2:5 _:1 | D2:3 A1:2 _:1 |', [0.5, 0.55, 0.65, 0.5]),
    voice('A4:1 D5:2 E5:3 | ~E5:4 D5:1 C5:1 | D5:1 A4:2 F4:3 | C5:3 A4:3 | G4:1 Bb4:2 D5:3 | D5:2 C5:1 Bb4:3 | A4:3 G4:2 E4:1 | ~E4:4 _:2 |', [0.45, 0.55, 0.5, 0.65, 0.4]),
    cello(v.pick(['_:6 | _:3 G3:1 ~A3:2 | ~D4:6 | _:3 C4:3 | Bb3:3 ~G3:3 | F3:3 ~Bb3:3 | ~A3:6 | _:6 |', '_:6 | E3:3 ~G3:3 | F3:3 ~A3:3 | ~C4:4 _:2 | Eb4:3 ~D4:3 | Bb3:4 ~C4:1 ~D4:1 | ~C#4:4 _:2 | _:1 A3:1 ~D4:4 |']), [0.36, 0.5, 0.42], 0.85),
    bowls('_:6 | _:3 G5:3 | _:6 | _:3 F5:1 C6:2 | _:3 G5:1 D6:2 | _:6 | _:6 | _:1 A5:1 D6:1 E6:3 |', 0.36),
    ...clear(s, v, [0.26, 0.38, 0.24]),
    ...warm('A3 D4 E4 / G3 D4 E4 / A3 D4 F4 / A3 C4 F4 / G3 Bb3 D4 / F3 Bb3 D4 / E3 G3 A3 / E3 A3 D4', [0.42, 0.54, 0.4]),
    ...work(s, v, 0.5, v.chance(0.5) ? 3 : 2), ...dread(s, 'D2:6 | C2:6 | Bb1:6 | A1:6 | Eb2:6 | D2:6 | C#2:6 | D2:6 |', 0.55),
    sky('_:6 | D6:6 | A5:6 | _:3 F5:3 | G5:6 | F5:6 | E5:6 | A5:5 _:1 |', 0.3),
  ]),
  // The breath climbs: on G, on A, on B flat, on B. Each time it asks a step higher.
  climb: make('climb', [[GM, 6], ['Am9=A:A E C G B', 6], [BBL, 6], ['G/B=B:G D B F', 6], ['Cm9=C:C G Eb Bb D', 6], ['C#dim=C#:E G Bb C#', 6], [DM, 6], ['A7sus=A:A E D G', 6]], (s, v) => [
    bass('G1:5 _:1 | A1:5 _:1 | Bb1:5 _:1 | B1:5 _:1 | C2:3 ~C2:3! | C#2:6! | D2:5 _:1 | A1:3 G1:3, |', [0.42, 0.55, 0.72, 0.78, 0.55]),
    voice('D4:1 G4:2 A4:3 | E4:1 A4:2 B4:3 | F4:1 Bb4:2 C5:3 | G4:1 B4:2 D5:3 | Eb5:3 D5:1 C5:2 | E5:3! Bb4:3 | D5:3 A4:3 | D5:2 A4:1 G4:2 _:1 |', [0.4, 0.5, 0.62, 0.78, 0.45]),
    cello(v.pick(['Bb3:6 | C4:6 | D4:6 | ~F4:6 | Eb4:3 ~G4:3 | ~G4:3 ~E4:3 | ~F4:6 | D4:5 _:1 |', '_:3 D3:1 ~G3:2 | _:3 E3:1 ~A3:2 | _:3 F3:1 ~Bb3:2 | _:3 G3:1 ~B3:2 | ~C4:3 ~D4:1 ~Eb4:2 | ~E4:6 | ~F4:3 ~D4:3 | ~E4:4 _:2 |']), [0.4, 0.55, 0.72, 0.5], 0.95),
    bowls('_:5 G5:1 | _:5 A5:1 | _:5 Bb5:1 | _:3 D6:3 | _:3 G5:1 Eb6:2 | _:3 E6:3 | _:6 | _:6 |', 0.38),
    ...clear(s, v, [0.24, 0.42, 0.28], 0.65),
    ...warm('F3 Bb3 D4 / G3 C4 E4 / Bb3 D4 F4 / G3 D4 F4 / G3 Bb3 Eb4 / G3 Bb3 E4 / A3 D4 F4 / G3 A3 D4', [0.38, 0.62, 0.42]),
    ...work(s, v, 0.55, 3), ...dread(s, 'G1:6 | A1:6 | Bb1:6 | B1:6 | C2:6 | C#2:6 | D2:6 | A1:6 |', 0.62),
    sky('_:6 | _:3 E5:3 | F5:6 | G5:6 | G5:6 | Bb5:6 | A5:6 | E5:4 _:2 |', [0.24, 0.4, 0.26]),
  ]),
  // Held breath. Air, one line, and time.
  still: make('still', [[HOME, 18], [BBL, 12], [HOME, 18]], (s, v) => [
    { layer: 'base', player: 'exhale', notes: line('_:3 x:9 _:15 x:9 _:12', 0.32), pan: 0.1, gain: 0.7 },
    bass('_:6 | _:6 | _:6 | Bb1:6 | ~Bb1:4 _:2 | D2:6 | ~D2:6 | ~D2:3 _:3 |', [0.2, 0.3, 0.26], 0.9),
    voice(v.pick(['_:6 | A4:1 D5:2 E5:3 | ~E5:5 _:1 | _:6 | _:6 | A3:2 D4:4 | E4:6 | ~E4:3 _:3 |', '_:6 | A3:1 D4:2 E4:3 | ~E4:5 _:1 | _:6 | _:3 F4:3 | E4:6 | ~E4:6 | _:6 |']), [0.3, 0.4, 0.3], { rise: 0.3 }),
    bowls('_:6 | _:6 | _:3 A5:3 | _:6 | _:2 F5:1 A5:3 | _:6 | _:4 D5:1 A5:1 | E6:6 |', 0.28),
    { layer: 'cold', player: 'glass:drop', notes: line('_:3 D6:3 | _:6 | _:6 | _:5 A5:1 | _:6 | _:3 E6:3 | _:6 | _:6 |', 0.18, EIGHT), pan: -0.5, gain: 0.8, set: { hard: 0.4, ring: 1.3 } },
    ...warm('_ / D3 A3 / - / F3 A3 / - / D3 A3 E4 / - / _', [0.2, 0.3, 0.2]),
    ...work(s, v, 0.26, 1), ...dread(s, 'D2:6 | D2:6 | D2:6 | Bb1:6 | Bb1:6 | D2:6 | D2:6 | D2:6 |', 0.42),
    sky('_:6 | _:6 | A5:6 | ~A5:4 _:2 | _:6 | _:3 E5:3 | ~E5:6 | ~E5:3 _:3 |', 0.26),
  ]),
  // The tune in C, given back to the glass, high; the bass walks in the opposite direction.
  glass: make('glass', [['Cmaj9=C:C G E D', 6], ['G/B=B:G D B', 6], ['Am9=A:A E C G', 6], ['Fmaj7=F:F C A E', 6], [DM, 6], ['G9sus=G:G D C F A', 6], ['C/E=E:C G E', 6], [AO, 3], [A7, 3]], (s, v) => [
    bass('C2:5 _:1 | B1:5 _:1 | A1:3 G1:3, | F1:5 _:1 | D2:5 _:1 | G1:3 ~G2:2 _:1 | E1:3 E2:3, | A1:5 _:1 |', [0.5, 0.58, 0.55]),
    voice('G4:1 C5:2 D5:3 | _:1 D5:2 B4:3 | C5:3 B4:1 A4:2 | ~A4:5 G4:1 | F4:1 A4:2 E5:3! | D5:3 C5:1 A4:2 | G4:3 E4:2 A4:1 | D5:3 C#5:3 |', [0.48, 0.55, 0.52, 0.7, 0.5]),
    cello(v.pick(['E3:6 | ~D3:3 ~G3:3 | C4:3 ~A3:3 | _:1 C4:2 ~E4:3 | ~D4:3 ~F3:3 | ~A3:3 ~C4:3 | ~G3:6 | A3:3 ~E3:3 |', '_:3 G3:3 | ~G3:3 ~B3:3 | ~C4:6 | A3:3 ~C4:3 | F3:1 ~A3:2 ~D4:3 | ~C4:6 | ~E4:3 ~C4:3 | ~D4:3 ~E4:3 |']), [0.4, 0.5, 0.45], 0.85),
    bowls('_:3 G5:1 E6:2 | _:6 | _:6 | _:3 C6:1 E6:2 | _:6 | _:3 F5:1 C6:2 | _:6 | _:3 E6:3 |', 0.34),
    ...clear(s, v, [0.28, 0.38, 0.28]),
    ...warm('G3 C4 E4 / G3 B3 D4 / G3 C4 E4 / A3 C4 E4 / A3 C4 F4 / G3 C4 F4 / G3 C4 E4 / A3 D4 E4 > A3 C#4 E4', [0.42, 0.56, 0.46]),
    ...work(s, v, 0.55, 3), ...dread(s, 'C2:6 | B1:6 | A1:6 | F1:6 | D2:6 | G1:6 | E1:6 | A1:6 |', 0.52),
    sky('G5:6 | D6:6 | C6:6 | _:3 A5:3 | A5:6 | C6:6 | G5:6 | E5:5 _:1 |', 0.3),
  ]),
  // Everything at once, the breath twice as slow and in canon; then the place of the missing note, empty.
  full: make('full', [[DM, 6], [BBL, 6], [GM, 6], ['Am7=A:A E C G', 6], [BBL, 6], [C69, 6], [HOME, 12]], (s, v) => [
    bass('D2:5 _:1 | Bb1:5 _:1 | G1:5 _:1 | A1:3 A2:3, | Bb1:5 _:1 | C2:3 ~C2:3! | D2:6! | ~D2:3 _:3 |', [0.6, 0.68, 0.8, 0.55]),
    voice('A4:2 D5:4 | E5:5 D5:1 | Bb4:2 D5:4 | E5:3 C5:3 | D5:1 F5:2 A5:3! | G5:3 E5:3 | A4:1 D5:2 E5:3 | ~E5:3 _:3 |', [0.55, 0.62, 0.78, 0.6]),
    cello('_:6 | A3:2 ~D4:4 | ~D4:3 ~Bb3:3 | C4:3 ~E4:3 | F4:2 ~D4:1 ~F4:3 | ~G4:3 ~E4:3 | ~D4:6 | ~A3:2 _:4 |', [0.5, 0.62, 0.74, 0.5], 1),
    bowls('_:3 A5:3 | _:3 D6:3 | _:3 D6:3 | _:3 C6:3 | _:3 F6:3 | _:3 E6:3 | _:3 A5:1 D6:1 E6:1 | _:6 |', [0.36, 0.5]),
    ...clear(s, v, [0.32, 0.46, 0.2], 0.7),
    ...warm('D3 A3 F4 / F3 A3 D4 / F3 Bb3 D4 / G3 C4 E4 / A3 D4 F4 / G3 D4 E4 / A3 D4 E4 / -', [0.5, 0.66, 0.5]),
    ...work(s, v, 0.62, 3).map(p => ({ ...p, notes: p.notes.filter(n => n.at < 7 * BAR + 1) })), ...dread(s, 'D2:6 | Bb1:6 | G1:6 | A1:6 | Bb1:6 | C2:6 | D2:6 | D2:6 |', 0.6),
    sky('A5:6 | D6:6 | ~D6:6 | C6:6 | F5:6 | G5:6 | A5:6 | ~A5:4 _:2 |', [0.32, 0.42, 0.3]),
  ]),
};
/** Orders that make sense, one after the other: the second time round is another walk through the same rooms. */
export const HALL_ORDERS: string[][] = [
  ['embers', 'pipe', 'tune', 'again', 'climb', 'still', 'glass', 'full'],
  ['still', 'again', 'glass', 'climb', 'pipe', 'tune', 'full', 'embers'],
  ['pipe', 'climb', 'still', 'tune', 'again', 'glass', 'full', 'still'],
];
