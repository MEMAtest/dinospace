const tone = (frequency, start, duration, gain = 0.11, waveform = 'sine') => ({
  kind: 'tone', frequency, start, duration, gain, waveform,
});

const sweep = (from, to, start, duration, gain = 0.1, waveform = 'triangle') => ({
  kind: 'sweep', from, to, start, duration, gain, waveform,
});

const arpeggio = (frequencies, { gap = 0.095, duration = 0.145, gain = 0.11, lastDuration = duration, waveform = 'sine' } = {}) => frequencies.map((frequency, index) => tone(
  frequency,
  index * gap,
  index === frequencies.length - 1 ? lastDuration : duration,
  gain,
  index === frequencies.length - 1 ? 'triangle' : waveform,
));

const cue = (priority, notes) => Object.freeze({
  priority,
  notes: Object.freeze(notes.map((note) => Object.freeze(note))),
});

const successNotes = arpeggio([523.25, 659.25, 783.99], { gain: 0.12 });
const gentleWrongNotes = [tone(440, 0, 0.11, 0.07), tone(349.23, 0.12, 0.13, 0.065, 'triangle')];

// Small, fully procedural cues. All oscillators pass through the hook's master
// gain, so muting also silences notes which have already been scheduled.
export const GAME_SOUND_CUES = Object.freeze({
  click: cue(0, [tone(659.25, 0, 0.045, 0.045, 'triangle')]),
  tap: cue(0, [tone(587.33, 0, 0.05, 0.05, 'triangle')]),
  'chess-move': cue(0.2, [tone(196, 0, 0.075, 0.07), tone(293.66, 0.015, 0.085, 0.045, 'triangle')]),
  flip: cue(0.25, [tone(587.33, 0, 0.06, 0.06, 'triangle'), tone(783.99, 0.045, 0.07, 0.055)]),
  'card-flip': cue(0.25, [tone(659.25, 0, 0.055, 0.06, 'triangle'), tone(880, 0.045, 0.07, 0.05)]),
  pop: cue(0.3, [tone(587.33, 0, 0.075, 0.06), tone(783.99, 0.065, 0.11, 0.075, 'triangle')]),
  chime: cue(0.4, arpeggio([783.99, 987.77], { gap: 0.1, duration: 0.16, gain: 0.085 })),
  sparkle: cue(0.5, arpeggio([880, 1046.5, 1318.51], { gap: 0.075, duration: 0.12, gain: 0.065 })),
  swish: cue(0.3, [sweep(760, 420, 0, 0.18, 0.055)]),
  siren: cue(1.1, [sweep(587.33, 880, 0, 0.24, 0.05, 'sine'), sweep(880, 587.33, 0.26, 0.24, 0.05, 'sine'), sweep(587.33, 880, 0.52, 0.24, 0.05, 'sine'), sweep(880, 587.33, 0.78, 0.24, 0.05, 'sine')]),
  whistle: cue(1.2, [tone(622.25, 0, 0.2, 0.045, 'triangle'), tone(783.99, 0, 0.2, 0.04, 'triangle'), tone(622.25, 0.27, 0.46, 0.05, 'triangle'), tone(783.99, 0.27, 0.46, 0.045, 'triangle')]),
  horn: cue(1.2, [tone(392, 0, 0.13, 0.05, 'triangle'), tone(493.88, 0, 0.13, 0.045, 'triangle'), tone(392, 0.19, 0.3, 0.055, 'triangle'), tone(493.88, 0.19, 0.3, 0.05, 'triangle')]),
  chuff: cue(0.05, [sweep(210, 95, 0, 0.09, 0.035, 'triangle')]),
  clack: cue(0.25, [tone(392, 0, 0.045, 0.06, 'triangle'), tone(523.25, 0.04, 0.05, 0.045, 'triangle')]),
  clank: cue(0.45, [tone(329.63, 0, 0.07, 0.08, 'triangle'), tone(659.25, 0.06, 0.12, 0.06, 'triangle'), tone(987.77, 0.07, 0.14, 0.03, 'sine')]),
  // The marble run: bells in a five-note scale, and bars that play up or down it.
  ...Object.fromEntries([523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51].map((note, i) => [`bell${i}`, cue(0.5, [tone(note, 0, 0.26, 0.09), tone(note * 2, 0, 0.16, 0.035), tone(note * 3, 0, 0.07, 0.014)])])),
  ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].flatMap((col) => [['Up', [0, 1, 2]], ['Down', [2, 1, 0]]].map(([way, order]) => [`tune${way}${col}`, cue(0.48, order.map((step, i) => tone(261.63 * 2 ** ([0, 2, 4, 5, 7, 9, 11][(col * 3 + step) % 7] / 12 + Math.floor((col * 3 + step) / 7)), i * 0.13, 0.1, 0.075, 'triangle')))]))),
  tunnel: cue(0.4, [0, 1, 2, 3].map((i) => tone(261.63 + (i % 2) * 65, i * 0.1, 0.08, 0.05 - i * 0.007, 'sine'))),
  rise: cue(0.45, [0, 1, 2, 3, 4, 5].map((i) => tone([392, 440, 493.88, 587.33, 659.25, 783.99][i], i * 0.24, 0.2, 0.045, 'sine'))),
  boom: cue(0.7, [sweep(174.61, 65.41, 0, 0.26, 0.11, 'triangle'), sweep(329.63, 98, 0, 0.14, 0.06, 'sine'), sweep(392, 880, 0.12, 0.3, 0.035, 'sine')]),
  tock: cue(0.04, [tone(329.63, 0, 0.035, 0.035, 'triangle')]),
  boing: cue(0.42, [sweep(220, 587.33, 0, 0.13, 0.075), sweep(587.33, 392, 0.13, 0.12, 0.05, 'sine')]),
  whee: cue(0.4, [sweep(440, 880, 0, 0.28, 0.045, 'sine'), sweep(880, 587.33, 0.28, 0.22, 0.04, 'sine')]),
  swirl: cue(0.4, [0, 1, 2, 3, 4].map((i) => sweep(783.99 - i * 90, 523.25 - i * 60, i * 0.26, 0.22, 0.035, 'sine'))),
  whirr: cue(0.38, [0, 1, 2, 3].map((i) => tone(293.66 + i * 48, i * 0.17, 0.06, 0.05, 'triangle'))),
  plop: cue(0.6, [sweep(392, 130.81, 0, 0.16, 0.08, 'sine'), sweep(196, 329.63, 0.2, 0.09, 0.05, 'sine'), sweep(220, 349.23, 0.42, 0.06, 0.03, 'sine')]),
  till: cue(2.4, [tone(130.81, 0, 0.06, 0.05, 'triangle'), tone(1567.98, 0.05, 0.36, 0.06), tone(2093, 0.05, 0.3, 0.035), tone(1567.98, 0.17, 0.4, 0.04)]),
  coin: cue(0.5, [tone(1975.53, 0, 0.06, 0.045), tone(2637.02, 0.055, 0.2, 0.05)]),
  doorbell: cue(1.2, [tone(1318.51, 0, 0.3, 0.05), tone(1046.5, 0.2, 0.38, 0.05)]),
  whoosh: cue(0.35, [sweep(1046.5, 392, 0, 0.23, 0.065, 'sine')]),
  launch: cue(0.6, [sweep(392, 783.99, 0, 0.26, 0.075), tone(987.77, 0.2, 0.09, 0.055, 'triangle')]),
  welcome: cue(0.65, arpeggio([392, 493.88, 587.33], { gap: 0.11, duration: 0.2, lastDuration: 0.25, gain: 0.07 })),
  roar: cue(0.4, [sweep(196, 130.81, 0, 0.28, 0.06, 'triangle'), sweep(261.63, 174.61, 0.06, 0.22, 0.035, 'sine')]),
  // Funny Faces: one small call for every animal, and what a mirror does.
  trumpet: cue(0.4, [sweep(233.08, 466.16, 0, 0.16, 0.05, 'sawtooth'), sweep(466.16, 415.3, 0.15, 0.3, 0.045, 'sawtooth')]),
  woof: cue(0.4, [sweep(330, 165, 0, 0.1, 0.08, 'square'), sweep(349, 175, 0.2, 0.12, 0.08, 'square')]),
  squeak: cue(0.4, [sweep(1046.5, 1568, 0, 0.07, 0.05, 'sine'), sweep(1174.66, 1760, 0.12, 0.08, 0.05, 'sine')]),
  hoot: cue(0.4, [sweep(330, 293.66, 0, 0.16, 0.09, 'sine'), sweep(330, 277.18, 0.24, 0.3, 0.09, 'sine')]),
  croak: cue(0.4, [sweep(110, 164.81, 0, 0.09, 0.07, 'sawtooth'), sweep(110, 220, 0.12, 0.13, 0.07, 'sawtooth')]),
  neigh: cue(0.4, [sweep(880, 659.25, 0, 0.12, 0.05, 'triangle'), sweep(932.33, 587.33, 0.11, 0.14, 0.05, 'triangle'), sweep(830.61, 440, 0.24, 0.24, 0.045, 'triangle')]),
  chomp: cue(0.5, [sweep(240, 90, 0, 0.06, 0.12, 'square'), sweep(260, 100, 0.13, 0.07, 0.11, 'square'), tone(880, 0.22, 0.12, 0.06)]),
  shutter: cue(0.6, [tone(1760, 0, 0.018, 0.07, 'square'), tone(990, 0.05, 0.03, 0.06, 'square')]),
  splash: cue(0.35, [sweep(987.77, 329.63, 0, 0.19, 0.05), tone(261.63, 0.04, 0.12, 0.04)]),
  countdown: cue(0.3, [tone(783.99, 0, 0.095, 0.06, 'triangle')]),
  confetti: cue(0.7, [sweep(523.25, 1046.5, 0, 0.21, 0.055), ...arpeggio([783.99, 1046.5], { gap: 0.09, duration: 0.11, gain: 0.05 })]),
  combo: cue(1.5, arpeggio([659.25, 783.99, 987.77], { gap: 0.075, duration: 0.11, gain: 0.08 })),
  streak: cue(1.6, arpeggio([587.33, 783.99, 987.77, 1174.66], { gap: 0.075, duration: 0.11, gain: 0.075 })),
  wrong: cue(1, gentleWrongNotes),
  oops: cue(1, gentleWrongNotes.map((note) => ({ ...note, gain: note.gain * 0.78 }))),
  success: cue(3, successNotes),
  levelup: cue(4, arpeggio([523.25, 659.25, 783.99, 1046.5], { gap: 0.085, duration: 0.13, lastDuration: 0.22, gain: 0.1 })),
  'levelup-big': cue(5, arpeggio([523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98], { gap: 0.09, duration: 0.14, lastDuration: 0.3, gain: 0.095 })),
  complete: cue(6, arpeggio([523.25, 659.25, 783.99, 1046.5, 1318.51], { gap: 0.12, duration: 0.18, lastDuration: 0.38, gain: 0.09 })),
});

export const getGameSoundCue = (name) => GAME_SOUND_CUES[name] || null;

// Calls made in one event turn are coalesced to the most meaningful cue. This
// keeps success/fanfare above adjacent tap, launch, and reward sounds.
export const selectGameSoundCue = (names = []) => names
  .map((name, index) => ({ name, index, cue: getGameSoundCue(name) }))
  .filter(({ cue: found }) => found)
  .sort((a, b) => b.cue.priority - a.cue.priority || b.index - a.index)[0]?.name || null;
