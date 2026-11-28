// Lullock tuning: one slow session, six dream pieces, no hurry anywhere.
// Every pace here is deliberately slow: the dial never spins fast, the room
// never darkens in a jump, the hum never drops in a step, and each breath is
// four seconds in and six seconds out.
export const LULLOCK_CONFIG = {
  pieceCount: 6,
  // The dial turns at most this fast, radians per second, however hard you drag.
  maxTurnSpeed: 0.55,
  // How quickly the dial eases toward where you leave it.
  turnEase: 3.2,
  // Seconds the matching notch must sit under the drifting piece before it settles.
  settleDwellSeconds: 1.4,
  // Degrees of slack around a perfect alignment that still counts.
  settleSlackDegrees: 7,
  // Breathing cue: three slow breaths, in for 4s, out for 6s.
  breathInSeconds: 4,
  breathOutSeconds: 6,
  breathCount: 3,
  // Dimming: darkness 0 at the start, up to this at the last settled piece.
  maxDarkness: 0.58,
  // The hum starts at this gain and fades to this as the room darkens.
  humStartGain: 0.05,
  humEndGain: 0.012,
};

// The six dream pieces, in the order they drift down. Each is a small
// hand-drawn glyph, named for the quiet thing it stands for.
export const DREAM_PIECES = [
  { key: 'moon', label: 'the moon', hue: '#e8e2c8' },
  { key: 'star', label: 'a star', hue: '#d7ddf5' },
  { key: 'cloud', label: 'a cloud', hue: '#c3cde6' },
  { key: 'feather', label: 'a feather', hue: '#e2d5e8' },
  { key: 'wave', label: 'a wave', hue: '#b9d2de' },
  { key: 'lantern', label: 'a lantern', hue: '#ecd9ae' },
];

export const CAPTIONS = {
  welcome: 'Drag the dial slowly, or use the arrow keys. There is no hurry here.',
  settled: (settled, total) =>
    `${settled} of ${total} dreams settled — the room grows darker, the hum grows softer.`,
  lastOne: 'One dream left, drifting down. Turn it home, gently.',
  breathing: 'Now breathe with the circle. In… and out…',
  goodnight: 'Goodnight. The room is dark, the hum is quiet, and you are done.',
};
