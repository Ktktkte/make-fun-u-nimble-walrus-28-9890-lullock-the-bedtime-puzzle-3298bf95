// Dimming: the room darkens one smooth step per settled dream, never in a
// jump. The target darkness comes from how many pieces have settled; the
// current darkness eases toward it every frame, so the fade is always gradual.
import { DREAM_PIECES, LULLOCK_CONFIG } from './config.js';

export function createDimming() {
  return { darkness: 0, targetDarkness: 0, quiet: 0 };
}

export function targetDarknessFor(settledCount) {
  const fraction = settledCount / DREAM_PIECES.length;
  return fraction * LULLOCK_CONFIG.maxDarkness;
}

export function updateDimming(dimming, settledCount, dtSeconds) {
  dimming.targetDarkness = targetDarknessFor(settledCount);
  // Ease slowly: about a second and a half to close most of the gap.
  const rate = 0.7;
  dimming.darkness += (dimming.targetDarkness - dimming.darkness) * Math.min(1, rate * dtSeconds);
  // Quiet tracks darkness: 0 in full light, 1 in the darkest room.
  dimming.quiet = dimming.darkness / LULLOCK_CONFIG.maxDarkness;
  return dimming;
}

// How bright the scene still is, 1 at the start down toward the dim end.
export function brightness(dimming) {
  return 1 - dimming.darkness;
}
