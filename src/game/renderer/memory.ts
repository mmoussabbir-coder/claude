// The pictures of the rooms are large and live in the memory of the graphics card. The browser gives that memory back
// only when it next tidies up, sometimes minutes later and hundreds of megabytes at once: the game stops meanwhile.
// So a picture that has served is given back by hand, at once.

/** The picture will not be used again: its memory is free from now on. It stays a valid (tiny) picture. */
export function letGo(...pictures: Array<HTMLCanvasElement | null | undefined>): void {
  for (const cv of pictures) if (cv && cv.width > 1) cv.width = cv.height = 1;
}

/** Forgets the entries that have waited longest, down to `most`, but never one used in the last `rest` milliseconds. */
export function forgetOld<V extends { used: number }>(kept: Map<string, V>, most: number, rest: number, now: number, free: (v: V) => void): void {
  if (kept.size <= most) return;
  const old = [...kept].filter(([, v]) => now - v.used > rest).sort((a, b) => a[1].used - b[1].used);
  for (const [k, v] of old.slice(0, kept.size - most)) {
    kept.delete(k);
    free(v);
  }
}
