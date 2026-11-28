// Lullock's main loop: one slow session from the first turn to goodnight.
// Phases: 'puzzle' while dreams are settling, 'breathing' for the closing
// cue, 'goodnight' once the last breath is out. There is no score, no timer
// and no fail state anywhere in this file — only the dial, the dimming, the
// quieting hum, and the breath.
import { CAPTIONS, DREAM_PIECES } from './config.js';
import { createBreathing, startBreathing, updateBreathing } from './breathing.js';
import { createDimming, updateDimming } from './dimming.js';
import { attachInput, createInput, updateInput } from './input.js';
import { createPuzzle, isFinished, updatePuzzle } from './puzzle.js';
import { drawScene } from './render.js';
import { createLullSound, playSettleChime, startLullSound, toggleLullSound, updateLullSound } from './audio.js';

const canvas = document.getElementById('lullock');
const ctx = canvas.getContext('2d');
const caption = document.getElementById('caption');
const soundButton = document.getElementById('sound-toggle');
const againButton = document.getElementById('again');

const puzzle = createPuzzle();
const dimming = createDimming();
const breathing = createBreathing();
const sound = createLullSound();
const input = createInput();

let phase = 'puzzle';
let lastTime = performance.now();
let captionText = CAPTIONS.welcome;

function setCaption(text) {
  captionText = text;
  caption.textContent = text;
}

function settleCaption() {
  const settled = puzzle.settled.length;
  if (settled === 0) setCaption(CAPTIONS.welcome);
  else if (settled === DREAM_PIECES.length - 1) setCaption(CAPTIONS.lastOne);
  else setCaption(CAPTIONS.settled(settled, DREAM_PIECES.length));
}

attachInput(canvas, input, puzzle, () => startLullSound(sound));

soundButton.addEventListener('click', () => {
  startLullSound(sound);
  const muted = toggleLullSound(sound);
  soundButton.textContent = muted ? 'sound: off' : 'sound: on';
});

againButton.addEventListener('click', () => {
  const fresh = createPuzzle();
  puzzle.angle = fresh.angle;
  puzzle.speed = 0;
  puzzle.targetSpeed = 0;
  puzzle.driftingIndex = fresh.driftingIndex;
  puzzle.settled = [];
  puzzle.dwellSeconds = 0;
  puzzle.settling = false;
  breathing.active = false;
  breathing.done = false;
  phase = 'puzzle';
  againButton.hidden = true;
  setCaption(CAPTIONS.welcome);
});

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const timeSeconds = now / 1000;

  if (phase === 'puzzle') {
    updateInput(input, puzzle);
    const event = updatePuzzle(puzzle, dt);
    updateDimming(dimming, puzzle.settled.length, dt);
    if (event === 'settling') {
      playSettleChime(sound);
      settleCaption();
    } else if (event === 'finished') {
      phase = 'breathing';
      startBreathing(breathing);
      setCaption(CAPTIONS.breathing);
    }
  } else if (phase === 'breathing') {
    updateDimming(dimming, puzzle.settled.length, dt);
    if (updateBreathing(breathing, dt) === 'done') {
      phase = 'goodnight';
      setCaption(CAPTIONS.goodnight);
      againButton.hidden = false;
    }
  }

  updateLullSound(sound, dimming.quiet);
  drawScene(ctx, { width: canvas.width, height: canvas.height, puzzle, dimming, breathing, phase }, timeSeconds);
  requestAnimationFrame(frame);
}

// Screenshot states for the dossier: the maker renders the real app in a
// browser at ?shot=start (bright opening), ?shot=mid (dimmed, most dreams
// settled) and ?shot=end (the closing breathing cue). The game itself never
// reads these in normal play — opening index.html with no query plays the
// full session from the start.
function applyShotMode() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return false;
  if (shot === 'mid') {
    puzzle.settled = [0, 1, 2, 3];
    puzzle.driftingIndex = 4;
    puzzle.angle = 0.6;
    dimming.darkness = 0.39;
    dimming.targetDarkness = 0.39;
    dimming.quiet = 0.67;
    setCaption(CAPTIONS.settled(4, DREAM_PIECES.length));
  } else if (shot === 'end') {
    puzzle.settled = [0, 1, 2, 3, 4, 5];
    phase = 'breathing';
    startBreathing(breathing);
    breathing.phase = 'in';
    breathing.phaseSeconds = 2;
    dimming.darkness = 0.58;
    dimming.targetDarkness = 0.58;
    dimming.quiet = 1;
    setCaption(CAPTIONS.breathing);
  } else {
    setCaption(CAPTIONS.welcome);
  }
  // In a screenshot the frame is drawn once, deterministically, so the
  // capture shows exactly the state above — and the loop does not run, so
  // the state cannot drift before the capture.
  drawScene(ctx, { width: canvas.width, height: canvas.height, puzzle, dimming, breathing, phase }, 4);
  return true;
}

const shotMode = applyShotMode();
setCaption(captionText);
if (!shotMode) requestAnimationFrame(frame);

// Keep the canvas crisp on any desktop window size.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  canvas.style.width = `${1280 * scale}px`;
  canvas.style.height = `${800 * scale}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
