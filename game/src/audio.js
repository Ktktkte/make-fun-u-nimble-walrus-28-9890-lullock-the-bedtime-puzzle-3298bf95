// Soft sound, made entirely in code with the Web Audio API — no audio files.
// A low hum of two detuned sine tones through a low-pass filter, so quiet it
// sits under the room rather than in front of it. As the room darkens the hum
// fades with it, and each settled piece answers with one soft bell note.
import { LULLOCK_CONFIG } from './config.js';

export function createLullSound() {
  return {
    context: null,
    humGain: null,
    started: false,
    muted: false,
    // The hum's current gain, eased toward its target every frame.
    gain: LULLOCK_CONFIG.humStartGain,
  };
}

// Browsers only allow audio after a gesture, so the hum starts on the
// player's first drag or key press, fading in from silence over two seconds.
export function startLullSound(sound) {
  if (sound.started) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContext();
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(filter);
    filter.connect(context.destination);
    const toneA = context.createOscillator();
    toneA.type = 'sine';
    toneA.frequency.value = 110;
    const toneB = context.createOscillator();
    toneB.type = 'sine';
    toneB.frequency.value = 164.8;
    const toneC = context.createOscillator();
    toneC.type = 'sine';
    toneC.frequency.value = 55;
    toneA.connect(gain);
    toneB.connect(gain);
    toneC.connect(gain);
    toneA.start();
    toneB.start();
    toneC.start();
    gain.gain.linearRampToValueAtTime(LULLOCK_CONFIG.humStartGain, context.currentTime + 2);
    sound.context = context;
    sound.humGain = gain;
    sound.started = true;
  } catch (error) {
    // Silence is acceptable: the game stays playable with no sound at all.
    sound.started = false;
  }
}

// Ease the hum toward the gain the room's darkness asks for.
export function updateLullSound(sound, quiet) {
  if (!sound.started || !sound.context || !sound.humGain) return;
  const target = sound.muted
    ? 0
    : LULLOCK_CONFIG.humStartGain + (LULLOCK_CONFIG.humEndGain - LULLOCK_CONFIG.humStartGain) * quiet;
  sound.gain += (target - sound.gain) * 0.02;
  sound.humGain.gain.setTargetAtTime(Math.max(0, sound.gain), sound.context.currentTime, 0.4);
}

// One soft bell note when a dream piece settles: a sine with a slow decay,
// quiet enough never to startle.
export function playSettleChime(sound) {
  if (!sound.started || !sound.context || sound.muted) return;
  try {
    const context = sound.context;
    const notes = [523.25, 587.33, 659.25, 698.46, 783.99, 880];
    const note = notes[Math.floor(Math.random() * notes.length)];
    const oscillator = context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = note;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.06, context.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 2.4);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 2.5);
  } catch (error) {
    // A missed chime is fine; the game goes on quietly.
  }
}

export function toggleLullSound(sound) {
  sound.muted = !sound.muted;
  return sound.muted;
}
