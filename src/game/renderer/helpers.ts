// Small shared helpers for renderer.

export const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
export const coordHash = (c: number, r: number) => ((c * 73856093) ^ (r * 19349663)) >>> 0;

const rgbs = new Map<string, readonly [number, number, number]>();
export function rgbOf(colour: string): readonly [number, number, number] {
  let out = rgbs.get(colour);
  if (!out) {
    const hex = /^#([0-9a-f]{6})/i.exec(colour);
    const v = hex ? [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)) : (colour.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map(Number);
    if (rgbs.size > 600) rgbs.clear();
    rgbs.set(colour, (out = [v[0] / 255, v[1] / 255, v[2] / 255]));
  }
  return out;
}
