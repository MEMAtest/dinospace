import { SOUND_SAFARI_WORDS } from '../../data/soundSafariAdventure.js';
import safariArt from '../../assets/sound-safari/word-pictures-v1.webp';

export function WordCell({ word, label, fallback }) {
  const cell = SOUND_SAFARI_WORDS.findIndex(item => item.id === word.toLowerCase());
  if (cell < 0) return fallback;
  return <span className="word-cell" role={label ? 'img' : undefined} aria-label={label}
    style={{ backgroundImage: 'url(' + safariArt + ')', backgroundSize: '300% 600%',
      backgroundPosition: (cell % 3) * 50 + '% ' + Math.floor(cell / 3) * 20 + '%' }} />;
}
