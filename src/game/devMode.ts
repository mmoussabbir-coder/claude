// Developer mode: unlocks the legacy chapters, the full World Studio and extra debug controls.
// Turned on with ?dev=1 and off with ?dev=0; the choice is remembered in localStorage.

import { GAME_ONLY } from './demo';

const STORAGE_KEY = 'gravity_protocol_dev_mode_v1';

function readStored(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function store(on: boolean): void {
  try {
    if (on) localStorage.setItem(STORAGE_KEY, '1');
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable */
  }
}

export function isDevMode(): boolean {
  if (GAME_ONLY || typeof window === 'undefined') return false;
  const param = new URLSearchParams(window.location.search).get('dev');
  if (param === '1' || param === '0') {
    store(param === '1');
    return param === '1';
  }
  return readStored();
}
