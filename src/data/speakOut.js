import { getOfflineVoiceClip } from './offlineVoice.js';

// The one place that reads a line aloud outside the main narrator. Recorded
// clips always win: the whole line first, then sentence by sentence. The
// device voice is only for a line that has no recording at all.
let player = null;
let spoken = null; // held on to, or some browsers forget to say that it ended
let turn = 0;

const device = () => (typeof window !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined' ? window.speechSynthesis : null);
const sentences = (line) => line.match(/[^.!?]+[.!?]+/g)?.map((part) => part.trim()) ?? [];

export const clipsFor = (line, find = (text) => getOfflineVoiceClip(text, 'en-US')) => {
  const whole = find(line);
  if (whole) return [whole];
  const parts = sentences(line).map(find);
  return parts.length > 1 && parts.every(Boolean) ? parts : null;
};

export const stopSpeaking = () => {
  turn += 1;
  player?.pause();
  player = null;
  spoken = null;
  device()?.cancel();
};

// Tells `onEnd` when the line is over, or could not be played. The device voice also tells
// `onStart` and `onAt` (which letter it has reached). After a stop it tells nobody.
export const speakOut = (line, { onStart, onAt, onEnd } = {}) => {
  if (!line) return 'silent';
  stopSpeaking();
  const clips = clipsFor(line);
  if (clips && typeof Audio !== 'undefined') {
    const mine = turn;
    const play = (index) => {
      if (mine !== turn) return;
      if (index >= clips.length) {
        onEnd?.();
        return;
      }
      player = new Audio(clips[index]);
      player.onended = () => play(index + 1);
      player.play().catch(() => mine === turn && onEnd?.());
    };
    play(0);
    return 'recorded';
  }
  const speech = device();
  if (!speech) return 'silent';
  const utterance = new SpeechSynthesisUtterance(line);
  utterance.lang = 'en-GB';
  utterance.rate = 0.88;
  const mine = turn;
  const tell = (run) => (event) => mine === turn && run?.(event);
  utterance.onstart = tell(onStart);
  utterance.onboundary = tell((event) => event.name !== 'sentence' && onAt?.(event.charIndex));
  utterance.onend = tell(onEnd);
  utterance.onerror = tell(onEnd);
  spoken = utterance;
  speech.speak(spoken);
  return 'device';
};
