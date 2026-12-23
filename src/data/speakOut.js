import { getOfflineVoiceClip } from './offlineVoice.js';

// The one place that reads a line aloud outside the main narrator. Recorded
// clips always win: the whole line first, then sentence by sentence. The
// device voice is only for a line that has no recording at all.
let player = null;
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
  device()?.cancel();
};

export const speakOut = (line) => {
  if (!line) return 'silent';
  stopSpeaking();
  const clips = clipsFor(line);
  if (clips && typeof Audio !== 'undefined') {
    const mine = turn;
    const play = (index) => {
      if (mine !== turn || index >= clips.length) return;
      player = new Audio(clips[index]);
      player.onended = () => play(index + 1);
      player.play().catch(() => {});
    };
    play(0);
    return 'recorded';
  }
  const speech = device();
  if (!speech) return 'silent';
  const utterance = new SpeechSynthesisUtterance(line);
  utterance.lang = 'en-GB';
  utterance.rate = 0.88;
  speech.speak(utterance);
  return 'device';
};
