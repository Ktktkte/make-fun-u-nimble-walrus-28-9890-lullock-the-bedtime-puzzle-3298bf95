// Input: drag the dial with the mouse, or nudge it with the arrow keys.
// Both are capped gentle — a hard flick still only turns the dial slowly,
// because this is a wind-down, not a race. The first gesture also wakes the
// hum, since browsers only allow sound after the player has done something.
import { LULLOCK_CONFIG } from './config.js';

export function createInput() {
  return {
    dragging: false,
    lastAngle: 0,
    keyDirection: 0,
  };
}

function pointerAngle(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height * 0.56;
  return Math.atan2(event.clientY - cy, event.clientX - cx);
}

export function attachInput(canvas, input, puzzle, onFirstGesture) {
  let gestured = false;
  const gesture = () => {
    if (!gestured) {
      gestured = true;
      onFirstGesture();
    }
  };

  canvas.addEventListener('pointerdown', (event) => {
    gesture();
    input.dragging = true;
    input.lastAngle = pointerAngle(canvas, event);
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!input.dragging) return;
    const angle = pointerAngle(canvas, event);
    let delta = angle - input.lastAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    input.lastAngle = angle;
    // A drag asks for a turn; the puzzle caps how fast it may go.
    puzzle.targetSpeed = delta * 60;
  });

  const endDrag = () => {
    input.dragging = false;
    puzzle.targetSpeed = 0;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      gesture();
      event.preventDefault();
      input.keyDirection = event.key === 'ArrowLeft' ? -1 : 1;
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      input.keyDirection = 0;
    }
  });
}

// Each frame, keyboard input asks for a slow steady turn.
export function updateInput(input, puzzle) {
  if (input.keyDirection !== 0 && !input.dragging) {
    puzzle.targetSpeed = input.keyDirection * LULLOCK_CONFIG.maxTurnSpeed * 0.7;
  } else if (!input.dragging && input.keyDirection === 0) {
    puzzle.targetSpeed = 0;
  }
}
