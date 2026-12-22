// Computes the sounds of the drawn looks away from the thread that draws the game.

import { computeSound } from './recipes';

export interface SoundOrder { key: string; id: string; sampleRate: number; f: number; sec: number; take: number }

const scope = self as unknown as { onmessage: ((e: MessageEvent<SoundOrder>) => void) | null; postMessage(m: unknown, transfer: Transferable[]): void };
scope.onmessage = ({ data: o }) => {
  const data = computeSound(o.id, o.sampleRate, o.f, o.sec, o.take);
  scope.postMessage({ key: o.key, data }, [data.buffer]);
};
