// What one hears during the films of the story: seconds from the start of the picture, and a sound of the look being worn.

import type { EffectName } from '../../audio/looks/effects';
import type { Scene } from './index';

/** [seconds, sound, loudness, pitch] */
export type Cue = readonly [number, EffectName | 'applause', number?, number?];

const steps = (from: number, every: number, n: number, gain = 0.8, pitch = 1): Cue[] => Array.from({ length: n }, (_, i) => [from + i * every, 'walk', gain, pitch * (i % 2 ? 1.08 : 1)] as const);

export const CUES: Partial<Record<Scene, readonly Cue[]>> = {
  lever: [
    [0.4, 'far1', 0.9], ...steps(0.9, 0.34, 3, 0.6, 0.8), [2.5, 'tubeTurn', 0.7], [3.2, 'tubeTurn', 0.8, 1.08], [3.85, 'tubeTurn', 0.8, 1.16],
    [4.12, 'switchOn', 0.6], [4.5, 'glitch', 0.5], [4.86, 'switchOn', 1], [5, 'hum', 0.8],
    [6.35, 'camera', 0.6], [6.8, 'pose', 0.6], [7.3, 'pose', 0.6, 1.2], [8, 'pose', 0.7, 1.4], [9.4, 'shard', 0.5],
    [11.9, 'gateOpen', 1], [12.3, 'grappleSnap', 0.9], [12.6, 'bounce', 0.7], [13.5, 'tubeSnap', 0.5, 1.3], [13.9, 'starTurn', 1.2], [14.3, 'starTurn', 1.2], [14.7, 'starTurn', 1.2],
    [16.2, 'heart1', 1], [16.5, 'heart2', 1], [17.1, 'heart1', 1.1], [17.4, 'heart2', 1.1],
    [17.6, 'sceneStart', 1.6, 0.8], [17.7, 'gateOpen', 1.1, 0.8], [18.4, 'applause'],
  ],
  peinte: [[0.3, 'switchOff', 0.8], [0.6, 'camera', 1], [1.5, 'crumbleReform', 0.7]],
  ombre_loin: [[0.5, 'far1', 0.7], [1.6, 'starTurn', 0.8], [2.7, 'starTurn', 0.8], [4.4, 'switchOff', 1.1]],
  ombre_falot: [[0.8, 'warn', 0.7], [1, 'gateClose', 1, 0.7], [1.6, 'gateClose', 1, 0.62], [2.2, 'gateClose', 1, 0.55], [3.08, 'slam', 1.3, 0.8]],
  ombre_pelagie: [[0.3, 'lineDone', 0.8], [1, 'gust', 0.5, 1.4], [2.6, 'grappleSnap', 0.6, 0.8]],
  ombre_anselme: [[1, 'zip', 0.9, 0.8], [1.7, 'zip', 1, 0.95], [2.4, 'zip', 1.1, 1.1], [3.5, 'grappleRelease', 1.2]],
  ombre_miette: [[0.95, 'advance', 0.7], [1.5, 'lineDone', 0.7], [2.1, 'lineDone', 0.7], [2.75, 'place', 1]],
  ombre_vrai: [[0.3, 'far3', 0.8], [2.6, 'heart1', 1.1], [2.9, 'heart2', 1.1], [3.5, 'heart1', 1.2], [3.8, 'heart2', 1.2], [4.05, 'gust', 0.7, 0.8], [5, 'heart1', 1.3], [5.3, 'heart2', 1.3], [6, 'heart1', 1.4], [6.3, 'heart2', 1.4], [10.2, 'grappleRelease', 1.2], [11.15, 'dreamEnter', 1.3, 0.8], [11.3, 'land', 0.8], ...steps(13.2, 0.49, 7, 0.9), [13.1, 'far1', 0.6], [16.4, 'door', 0.6]],
  servante: [...steps(0.8, 0.3, 6, 0.7), ...steps(2.7, 0.36, 6, 0.6, 1.1), [4.4, 'door', 0.9, 0.85], [5.2, 'dreamEnter', 0.7, 0.8], [6.6, 'starTurn', 0.9], [7.4, 'starTurn', 0.9], [8, 'starTurn', 0.9], [8.5, 'starTurn', 0.9], [8.9, 'starTurn', 0.9], [9.2, 'starTurn', 0.9], [9.6, 'gust', 0.6]],
  abat_jour: [[0.8, 'camera', 0.7], [2.1, 'place', 1], [3.05, 'crystal', 0.8], [3.3, 'grappleSnap', 0.8], [4.4, 'gateClose', 0.8, 0.8], [5.6, 'land', 0.7], [6.1, 'hum', 1]],
  page: [[0.1, 'advance', 1], [3.9, 'erase', 1.4], [4.3, 'erase', 1.1, 1.2]],
  porte: [[0.2, 'far1', 0.6]],
  porte_ouverte: [[0.05, 'door', 1.2], [0.5, 'gust', 0.6]],
  tous: [[0.05, 'grappleSnap', 1.1, 0.8], [1.15, 'grappleSnap', 1.1, 0.95], [2.25, 'grappleSnap', 1.1, 1.05], [3.35, 'grappleSnap', 1.2, 1.2], [4.4, 'bridge', 1.1], [5.8, 'reform', 0.7], [6.3, 'reform', 0.7, 1.1], [6.8, 'reform', 0.7, 1.2], [7.4, 'checkpoint', 0.9]],
  jour: [[1.1, 'glitch', 0.5], [1.5, 'glitch', 0.4], [2, 'switchOff', 0.9], [3, 'door', 1.2], [4.6, 'victory', 0.8], ...steps(5.4, 0.4, 9, 0.6)],
  rang_a: [[1.6, 'sceneStart', 1.5, 0.8], [1.7, 'gateOpen', 0.9, 0.8], ...steps(2.9, 0.25, 6, 0.5, 1.3)],
  trieste: [[0.1, 'far2', 0.8, 0.8], [0.8, 'far2', 0.8, 0.8], [1.5, 'far2', 0.8, 0.8], [2.2, 'far2', 0.8, 0.8], [2.9, 'far2', 0.8, 0.8], [3.6, 'far2', 0.8, 0.8], [4.5, 'gust', 0.5, 0.7], ...steps(4.8, 0.36, 8, 0.7)],
};

/** What is due between two moments of the film. */
export const due = (scene: string, from: number, to: number): readonly Cue[] => (CUES[scene as Scene] ?? []).filter(([at]) => at > from && at <= to);
