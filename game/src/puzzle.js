// The rotating puzzle: a moon dial with six notches and one drifting piece.
// The player turns the dial slowly until the notch that matches the drifting
// piece sits at the top. When it rests there a little while, the piece settles
// on its own — there is no button to press, no snap to rush, no wrong move.
import { DREAM_PIECES, LULLOCK_CONFIG } from './config.js';

const TWO_PI = Math.PI * 2;
const SLOT_ANGLE = TWO_PI / DREAM_PIECES.length;

function wrapAngle(angle) {
  let a = angle % TWO_PI;
  if (a < 0) a += TWO_PI;
  return a;
}

// Shortest signed distance between two angles, in radians.
function angleDistance(a, b) {
  let d = wrapAngle(a - b);
  if (d > Math.PI) d -= TWO_PI;
  return d;
}

export function createPuzzle() {
  return {
    // The dial's current rotation, radians. The player turns this.
    angle: 0.6,
    // How fast the dial is turning right now, eased toward the target speed.
    speed: 0,
    // Speed the player is asking for, capped gentle by config.
    targetSpeed: 0,
    // Index of the piece currently drifting above the dial.
    driftingIndex: 0,
    // Which pieces have settled, in order.
    settled: [],
    // Seconds the matching notch has rested under the drifting piece.
    dwellSeconds: 0,
    // True once the piece is mid-settle, playing its slow sink animation.
    settling: false,
    settlingSeconds: 0,
  };
}

// The notch a piece belongs to sits at this dial angle when it is at the top.
export function notchAngle(pieceIndex) {
  return wrapAngle(pieceIndex * SLOT_ANGLE);
}

// Which notch is nearest the top right now, and how far off it is.
// A notch sits at the top when dial angle + notch angle equals -PI/2.
export function nearestNotch(puzzle) {
  const top = wrapAngle(-Math.PI / 2 - puzzle.angle);
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < DREAM_PIECES.length; i++) {
    const d = Math.abs(angleDistance(notchAngle(i), top));
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  }
  return { index: best, distance: bestDistance };
}

export function driftingPiece(puzzle) {
  return DREAM_PIECES[puzzle.driftingIndex];
}

export function isFinished(puzzle) {
  return puzzle.settled.length >= DREAM_PIECES.length;
}

// Advance the puzzle one frame. Returns 'settled' when a piece just settled,
// 'finished' when the last one did, otherwise null.
export function updatePuzzle(puzzle, dtSeconds) {
  const maxSpeed = LULLOCK_CONFIG.maxTurnSpeed;
  puzzle.targetSpeed = Math.max(-maxSpeed, Math.min(maxSpeed, puzzle.targetSpeed));
  puzzle.speed += (puzzle.targetSpeed - puzzle.speed) * Math.min(1, LULLOCK_CONFIG.turnEase * dtSeconds);
  puzzle.angle = wrapAngle(puzzle.angle + puzzle.speed * dtSeconds);

  if (puzzle.settling) {
    puzzle.settlingSeconds += dtSeconds;
    if (puzzle.settlingSeconds >= 0.9) {
      puzzle.settling = false;
      puzzle.settlingSeconds = 0;
      const finished = isFinished(puzzle);
      return finished ? 'finished' : 'settled';
    }
    return null;
  }

  if (isFinished(puzzle)) return null;

  const near = nearestNotch(puzzle);
  const slack = (LULLOCK_CONFIG.settleSlackDegrees * Math.PI) / 180;
  if (near.index === puzzle.driftingIndex && near.distance < slack) {
    puzzle.dwellSeconds += dtSeconds;
    if (puzzle.dwellSeconds >= LULLOCK_CONFIG.settleDwellSeconds) {
      puzzle.settled.push(puzzle.driftingIndex);
      puzzle.driftingIndex = (puzzle.driftingIndex + 1) % DREAM_PIECES.length;
      // Skip pieces already settled so the next drifting piece is always new.
      while (!isFinished(puzzle) && puzzle.settled.includes(puzzle.driftingIndex)) {
        puzzle.driftingIndex = (puzzle.driftingIndex + 1) % DREAM_PIECES.length;
      }
      puzzle.dwellSeconds = 0;
      puzzle.settling = true;
      puzzle.settlingSeconds = 0;
      return 'settling';
    }
  } else {
    puzzle.dwellSeconds = 0;
  }
  return null;
}
