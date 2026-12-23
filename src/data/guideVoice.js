import { getOfflineVoiceClip } from './offlineVoice.js';

// Short spoken starts for the free-play screens. A recorded clip is used as
// soon as one is packaged; until then the device reads the line, so a child
// who cannot read is never left with a silent screen.
export const GUIDE_LINES = Object.freeze({
  rocketbuilder: 'Let’s build a rocket! Tap a part to put it on.',
  rocketready: 'Your rocket is ready. Press the big button to launch!',
  dinodiscovery: 'Tap the ground and the dinosaur will walk there. Can you find some food?',
  colormix: 'Let’s paint! Pick a colour and draw. Mix two colours to make a new one.',
  storybooks: 'Story time! Tap a picture to choose a book.',
  home: 'What shall we play? Tap a picture!',
  timeteller: 'The short red hand shows the hour.',
});

const deviceSpeech = () => (typeof window !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined' ? window.speechSynthesis : null);

export const stopGuide = () => deviceSpeech()?.cancel();

export const speakGuide = (line, { speak, soundOn = true } = {}) => {
  if (!soundOn || !line) return 'silent';
  if (getOfflineVoiceClip(line, 'en-US')) {
    speak?.(line);
    return 'packaged';
  }
  const speech = deviceSpeech();
  if (!speech) return 'silent';
  speech.cancel();
  const utterance = new SpeechSynthesisUtterance(line);
  utterance.lang = 'en-GB';
  utterance.rate = 0.88;
  speech.speak(utterance);
  return 'device';
};
