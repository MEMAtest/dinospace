// 100% verified German vocabulary & phrases for kids (ages 3–7).
// Every noun includes its grammatical article (der / die / das) using standard
// German primary-school colour coding: der = blue, die = pink, das = green.

export const ARTICLE_TONE = {
  der: { bg: '#dbeafe', border: '#3b82f6', text: '#1d4ed8' },
  die: { bg: '#fce7f3', border: '#ec4899', text: '#be185d' },
  das: { bg: '#dcfce7', border: '#22c55e', text: '#15803d' },
};

export const GERMAN_COLOURS = [
  { id: 'rot', de: 'Rot', en: 'Red', hex: '#ef4444', dark: '#b91c1c' },
  { id: 'blau', de: 'Blau', en: 'Blue', hex: '#3b82f6', dark: '#1d4ed8' },
  { id: 'gruen', de: 'Grün', en: 'Green', hex: '#22c55e', dark: '#15803d' },
  { id: 'gelb', de: 'Gelb', en: 'Yellow', hex: '#facc15', dark: '#ca8a04' },
  { id: 'orange', de: 'Orange', en: 'Orange', hex: '#f97316', dark: '#c2410c' },
  { id: 'lila', de: 'Lila', en: 'Purple', hex: '#a855f7', dark: '#7e22ce' },
  { id: 'rosa', de: 'Rosa', en: 'Pink', hex: '#f472b6', dark: '#db2777' },
  { id: 'schwarz', de: 'Schwarz', en: 'Black', hex: '#334155', dark: '#0f172a' },
  { id: 'weiss', de: 'Weiß', en: 'White', hex: '#f8fafc', dark: '#94a3b8' },
];

export const GERMAN_CAR_PARTS = [
  { id: 'rad', article: 'das', word: 'Rad', full: 'das Rad', en: 'the wheel', emoji: '🛞' },
  { id: 'licht', article: 'das', word: 'Licht', full: 'das Licht', en: 'the headlight', emoji: '💡' },
  { id: 'tuer', article: 'die', word: 'Tür', full: 'die Tür', en: 'the door', emoji: '🚪' },
  { id: 'fenster', article: 'das', word: 'Fenster', full: 'das Fenster', en: 'the window', emoji: '🪟' },
  { id: 'lenkrad', article: 'das', word: 'Lenkrad', full: 'das Lenkrad', en: 'the steering wheel', emoji: '🎛️' },
  { id: 'motor', article: 'der', word: 'Motor', full: 'der Motor', en: 'the engine', emoji: '⚙️' },
];

export const GERMAN_PACKS = [
  {
    id: 'vehicles',
    title: 'Fahrzeuge',
    enTitle: 'Vehicles',
    icon: '🚗',
    roadSky: 'linear-gradient(180deg, #38bdf8 0%, #bae6fd 58%, #86efac 58%, #22c55e 100%)',
    roadDecor: ['🌲', '⛽', '🚦', '🏔️'],
    items: [
      { id: 'auto', article: 'das', word: 'Auto', full: 'das Auto', en: 'the car', emoji: '🚗' },
      { id: 'bus', article: 'der', word: 'Bus', full: 'der Bus', en: 'the bus', emoji: '🚌' },
      { id: 'zug', article: 'der', word: 'Zug', full: 'der Zug', en: 'the train', emoji: '🚆' },
      { id: 'flugzeug', article: 'das', word: 'Flugzeug', full: 'das Flugzeug', en: 'the aeroplane', emoji: '✈️' },
      { id: 'fahrrad', article: 'das', word: 'Fahrrad', full: 'das Fahrrad', en: 'the bicycle', emoji: '🚲' },
      { id: 'rakete', article: 'die', word: 'Rakete', full: 'die Rakete', en: 'the rocket', emoji: '🚀' },
      { id: 'feuerwehrwagen', article: 'der', word: 'Feuerwehrwagen', full: 'der Feuerwehrwagen', en: 'the fire truck', emoji: '🚒' },
    ],
  },
  {
    id: 'animals',
    title: 'Tiere',
    enTitle: 'Animals',
    icon: '🦁',
    roadSky: 'linear-gradient(180deg, #fbbf24 0%, #fef08a 58%, #a3e635 58%, #65a30d 100%)',
    roadDecor: ['🌴', '🦒', '🐘', '🌻'],
    items: [
      { id: 'hund', article: 'der', word: 'Hund', full: 'der Hund', en: 'the dog', emoji: '🐶' },
      { id: 'katze', article: 'die', word: 'Katze', full: 'die Katze', en: 'the cat', emoji: '🐱' },
      { id: 'loewe', article: 'der', word: 'Löwe', full: 'der Löwe', en: 'the lion', emoji: '🦁' },
      { id: 'pferd', article: 'das', word: 'Pferd', full: 'das Pferd', en: 'the horse', emoji: '🐴' },
      { id: 'kuh', article: 'die', word: 'Kuh', full: 'die Kuh', en: 'the cow', emoji: '🐮' },
      { id: 'hase', article: 'der', word: 'Hase', full: 'der Hase', en: 'the rabbit', emoji: '🐰' },
      { id: 'vogel', article: 'der', word: 'Vogel', full: 'der Vogel', en: 'the bird', emoji: '🐦' },
      { id: 'fisch', article: 'der', word: 'Fisch', full: 'der Fisch', en: 'the fish', emoji: '🐠' },
    ],
  },
  {
    id: 'places',
    title: 'Orte',
    enTitle: 'Places',
    icon: '🏰',
    roadSky: 'linear-gradient(180deg, #60a5fa 0%, #dbeafe 58%, #4ade80 58%, #16a34a 100%)',
    roadDecor: ['🏘️', '🌳', '⛅', '🗼'],
    items: [
      { id: 'haus', article: 'das', word: 'Haus', full: 'das Haus', en: 'the house', emoji: '🏠' },
      { id: 'schule', article: 'die', word: 'Schule', full: 'die Schule', en: 'the school', emoji: '🏫' },
      { id: 'park', article: 'der', word: 'Park', full: 'der Park', en: 'the park', emoji: '🏞️' },
      { id: 'bahnhof', article: 'der', word: 'Bahnhof', full: 'der Bahnhof', en: 'the train station', emoji: '🚉' },
      { id: 'strand', article: 'der', word: 'Strand', full: 'der Strand', en: 'the beach', emoji: '🏖️' },
      { id: 'zoo', article: 'der', word: 'Zoo', full: 'der Zoo', en: 'the zoo', emoji: '🦁' },
      { id: 'wald', article: 'der', word: 'Wald', full: 'der Wald', en: 'the forest', emoji: '🌲' },
      { id: 'feuerwehr', article: 'die', word: 'Feuerwehr', full: 'die Feuerwehr', en: 'the fire station', emoji: '🚒' },
    ],
  },
  {
    id: 'food',
    title: 'Essen',
    enTitle: 'Food',
    icon: '🍎',
    roadSky: 'linear-gradient(180deg, #f472b6 0%, #fbcfe8 58%, #86efac 58%, #16a34a 100%)',
    roadDecor: ['🍏', '🌻', '🏡', '🌈'],
    items: [
      { id: 'apfel', article: 'der', word: 'Apfel', full: 'der Apfel', en: 'the apple', emoji: '🍎' },
      { id: 'banane', article: 'die', word: 'Banane', full: 'die Banane', en: 'the banana', emoji: '🍌' },
      { id: 'brot', article: 'das', word: 'Brot', full: 'das Brot', en: 'the bread', emoji: '🍞' },
      { id: 'kaese', article: 'der', word: 'Käse', full: 'der Käse', en: 'the cheese', emoji: '🧀' },
      { id: 'pizza', article: 'die', word: 'Pizza', full: 'die Pizza', en: 'the pizza', emoji: '🍕' },
      { id: 'eis', article: 'das', word: 'Eis', full: 'das Eis', en: 'the ice cream', emoji: '🍦' },
    ],
  },
  {
    id: 'numbers',
    title: 'Zahlen',
    enTitle: 'Numbers',
    icon: '🔢',
    roadSky: 'linear-gradient(180deg, #818cf8 0%, #e0e7ff 58%, #34d399 58%, #059669 100%)',
    roadDecor: ['⭐', '🎈', '🌲', '🏁'],
    items: [
      { id: 'eins', word: 'eins', full: 'eins', en: 'one', emoji: '1️⃣' },
      { id: 'zwei', word: 'zwei', full: 'zwei', en: 'two', emoji: '2️⃣' },
      { id: 'drei', word: 'drei', full: 'drei', en: 'three', emoji: '3️⃣' },
      { id: 'vier', word: 'vier', full: 'vier', en: 'four', emoji: '4️⃣' },
      { id: 'fuenf', word: 'fünf', full: 'fünf', en: 'five', emoji: '5️⃣' },
      { id: 'sechs', word: 'sechs', full: 'sechs', en: 'six', emoji: '6️⃣' },
      { id: 'sieben', word: 'sieben', full: 'sieben', en: 'seven', emoji: '7️⃣' },
      { id: 'acht', word: 'acht', full: 'acht', en: 'eight', emoji: '8️⃣' },
      { id: 'neun', word: 'neun', full: 'neun', en: 'nine', emoji: '9️⃣' },
      { id: 'zehn', word: 'zehn', full: 'zehn', en: 'ten', emoji: '🔟' },
    ],
  },
  {
    id: 'greetings',
    title: 'Grüße',
    enTitle: 'Greetings',
    icon: '👋',
    roadSky: 'linear-gradient(180deg, #38bdf8 0%, #fef08a 58%, #4ade80 58%, #16a34a 100%)',
    roadDecor: ['☀️', '🌈', '🌳', '🏡'],
    items: [
      { id: 'hallo', word: 'Hallo!', full: 'Hallo!', en: 'Hello!', emoji: '👋' },
      { id: 'tschuess', word: 'Tschüss!', full: 'Tschüss!', en: 'Goodbye!', emoji: '🚀' },
      { id: 'danke', word: 'Danke!', full: 'Danke!', en: 'Thank you!', emoji: '🙏' },
      { id: 'bitte', word: 'Bitte!', full: 'Bitte!', en: 'Please!', emoji: '😊' },
      { id: 'ja', word: 'Ja!', full: 'Ja!', en: 'Yes!', emoji: '✅' },
      { id: 'nein', word: 'Nein!', full: 'Nein!', en: 'No!', emoji: '❌' },
      { id: 'morgen', word: 'Guten Morgen!', full: 'Guten Morgen!', en: 'Good morning!', emoji: '🌅' },
    ],
  },
];

export const ROAD_TRIP_PACK_IDS = ['vehicles', 'animals', 'places', 'food'];

export const GERMAN_PRAISE_PHRASES = [
  'Super gemacht!',
  'Toll!',
  'Klasse!',
  'Wunderbar!',
  'Fantastisch!',
  'Sehr gut!',
];

export function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Speaks clean, natural German using the browser's native de-DE voice.
export function speakGerman(text, soundOn = true) {
  if (!soundOn || !text || typeof window === 'undefined' || !window.speechSynthesis) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'de-DE';
    utter.rate = 0.9;
    utter.pitch = 1.05;
    const voices = window.speechSynthesis.getVoices?.() || [];
    const deVoice = voices.find((v) => v.lang?.toLowerCase().startsWith('de'));
    if (deVoice) utter.voice = deVoice;
    window.speechSynthesis.speak(utter);
  } catch {
    /* ignore speech errors on restricted devices */
  }
}

export function stopGermanSpeech() {
  try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
}
