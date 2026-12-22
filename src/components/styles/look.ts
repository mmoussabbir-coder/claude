// Which style the interface wears. The style's colours, fonts and shapes are CSS variables under
// [data-style] (index.css and styles.css); what cannot be said in variables is a component per style.

import { useSyncExternalStore } from 'react';
import type { GameStyle } from '../../game/style';

let worn: GameStyle = 'neon';
const listeners = new Set<() => void>();

export function wearStyle(style: GameStyle): void {
  if (style === worn && document.documentElement.dataset.style === style) return;
  worn = style;
  document.documentElement.dataset.style = style;
  listeners.forEach((l) => l());
}

export const wornStyle = (): GameStyle => worn;

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const useStyle = (): GameStyle => useSyncExternalStore(subscribe, wornStyle);
