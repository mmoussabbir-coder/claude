// Where a cutscene speech bubble points (ported from the Windows demo).
//
// When the speaker is visible in the scene, its line appears in a bubble above it instead of the
// bottom dialogue box: Nova above her own head, Helios and Perigee above the terminal they speak
// through, and Echo above the old Nova carcass that holds the recording.

import type { CutsceneSpeakerId } from './types';

/** The parts of the simulation the anchors read. */
export interface AnchorSource {
  player: { x: number; y: number; h: number };
  storyTriggers: ReadonlyArray<{ cutsceneId?: string; prop?: string; x: number; y: number }>;
  camera: { x: number; y: number };
  cameraZoom: number;
}

/** World position (px) the bubble's tail points at, or null to use the bottom dialogue box. */
export function speakerAnchor(sim: AnchorSource | null, cutsceneId: string, speaker: CutsceneSpeakerId): { x: number; y: number } | null {
  if (!sim) return null;
  if (speaker === 'nova') return { x: sim.player.x, y: sim.player.y - sim.player.h * 0.5 - 18 };
  const trigger = sim.storyTriggers.find((t) => t.cutsceneId === cutsceneId);
  if (!trigger?.prop) return null;
  const x = trigger.x + 56;
  const y = trigger.y + 32;
  if (trigger.prop === speaker) return { x, y: y - (speaker === 'miette' ? 74 : 142) };
  if (speaker === 'echo' && trigger.prop === 'nova_carcass') return { x, y: y - 46 };
  if ((speaker === 'ai' || speaker === 'perigee') && trigger.prop === 'terminal') return { x, y: y - 84 };
  return null;
}

/**
 * World px → screen px, with the same camera framing and zoom as the renderer. viewW / viewH are the
 * screen size (css px); viewScale is the play canvas zoom-out (screen px per world px, see viewScale).
 */
export function worldToScreen(
  sim: AnchorSource,
  x: number,
  y: number,
  viewW: number,
  viewH: number,
  viewScale = 1
): { x: number; y: number } {
  const z = Math.max(0.65, Math.min(2, sim.cameraZoom || 1));
  const w = viewW / viewScale;
  const h = viewH / viewScale;
  const camX = sim.camera.x + (z === 1 ? 0 : (w - w / z) * 0.5);
  const camY = sim.camera.y + (z === 1 ? 0 : (h - h / z) * 0.5);
  return { x: (x - camX) * z * viewScale, y: (y - camY) * z * viewScale };
}
