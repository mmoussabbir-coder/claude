// Small shared helpers for renderer.

export const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
export const coordHash = (c: number, r: number) => ((c * 73856093) ^ (r * 19349663)) >>> 0;
