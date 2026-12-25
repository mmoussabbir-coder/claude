// Reads the score the way a strict teacher would: notes that rub a semitone against each other for too long, and notes foreign to the chord.
import { section, sectionNames } from '../score/index.ts';
import { chordAt } from '../score/notation.ts';
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], nm = (m: number): string => NAMES[m % 12]! + (Math.floor(m / 12) - 1);
const sings = (p: string): boolean => /^(rub|bass|cello|glass|pizz|tremolo|blow)/.test(p);
let bad = 0; const seen = new Set<string>();
for (const id of sectionNames) for (let seed = 1; seed < 9; seed++) {
  const s = section(id, seed * 911, seed % 4), all = s.parts.filter(p => sings(p.player)).flatMap(p => p.notes.map(n => ({ ...n, who: `${p.layer}/${p.player}`, hold: /^(rub|bass|cello)/.test(p.player) })));
  for (const n of all) if (n.hold && n.dur >= 2) { const c = chordAt(s.chords, n.at + 0.01); if (!c.pcs.includes(n.midi % 12)) { const k = `${id} at ${n.at}: ${nm(n.midi)} (${n.who}, ${n.dur}) is not in ${c.name}`; if (!seen.has(k)) { seen.add(k); console.log(k); } } }
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i]!, b = all[j]!, d = Math.abs(a.midi - b.midi); if (d !== 1 && d !== 13) continue; if (!a.hold && !b.hold) continue;
    const over = Math.min(a.at + a.dur, b.at + b.dur) - Math.max(a.at, b.at); if (over < (d === 13 ? 1.5 : 0.9)) continue;
    const k = `${id} at ${Math.max(a.at, b.at)}: ${nm(a.midi)} (${a.who}) against ${nm(b.midi)} (${b.who}) for ${over.toFixed(1)}`; if (!seen.has(k)) { seen.add(k); console.log(k); bad++; }
  }
}
console.log(`${bad} clashes`);
