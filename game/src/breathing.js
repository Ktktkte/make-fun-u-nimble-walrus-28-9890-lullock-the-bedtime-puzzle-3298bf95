// The closing breathing cue: after the last dream settles, the puzzle fades
// and a single soft circle takes the stage. It swells as you breathe in for
// four seconds, and shrinks as you breathe out for six, three slow breaths in
// all, then rests on a quiet goodnight. Nothing else asks anything of you.
import { LULLOCK_CONFIG } from './config.js';

export function createBreathing() {
  return {
    active: false,
    done: false,
    elapsedSeconds: 0,
    breathIndex: 0,
    phase: 'in',
    phaseSeconds: 0,
  };
}

export function startBreathing(breathing) {
  breathing.active = true;
  breathing.done = false;
  breathing.elapsedSeconds = 0;
  breathing.breathIndex = 0;
  breathing.phase = 'in';
  breathing.phaseSeconds = 0;
}

export function totalBreathSeconds() {
  return (LULLOCK_CONFIG.breathInSeconds + LULLOCK_CONFIG.breathOutSeconds) * LULLOCK_CONFIG.breathCount;
}

// Advance the cue one frame. Returns 'done' on the final breath out.
export function updateBreathing(breathing, dtSeconds) {
  if (!breathing.active || breathing.done) return null;
  breathing.elapsedSeconds += dtSeconds;
  breathing.phaseSeconds += dtSeconds;
  const phaseLength =
    breathing.phase === 'in' ? LULLOCK_CONFIG.breathInSeconds : LULLOCK_CONFIG.breathOutSeconds;
  if (breathing.phaseSeconds >= phaseLength) {
    breathing.phaseSeconds = 0;
    if (breathing.phase === 'in') {
      breathing.phase = 'out';
    } else {
      breathing.phase = 'in';
      breathing.breathIndex += 1;
      if (breathing.breathIndex >= LULLOCK_CONFIG.breathCount) {
        breathing.done = true;
        breathing.active = false;
        return 'done';
      }
    }
  }
  return null;
}

// How full the breathing circle is right now, 0 at empty lungs, 1 at full.
export function breathFullness(breathing) {
  const inLength = LULLOCK_CONFIG.breathInSeconds;
  const outLength = LULLOCK_CONFIG.breathOutSeconds;
  if (breathing.phase === 'in') {
    const t = Math.min(1, breathing.phaseSeconds / inLength);
    return 0.35 + 0.65 * (t * t * (3 - 2 * t));
  }
  const t = Math.min(1, breathing.phaseSeconds / outLength);
  return 1 - 0.65 * (t * t * (3 - 2 * t));
}

export function breathWord(breathing) {
  return breathing.phase === 'in' ? 'breathe in…' : 'breathe out…';
}
