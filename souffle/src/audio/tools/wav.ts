import { writeFileSync } from 'node:fs';
/** 16-bit WAV, one or two channels. */
export function wav(path: string, sr: number, ...ch: Float32Array[]): void {
  const n = ch[0]!.length, c = ch.length, b = Buffer.alloc(44 + n * c * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  let p = 44;
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, ch[k]![i]!)) * 32767), p); p += 2; }
  writeFileSync(path, b);
}
