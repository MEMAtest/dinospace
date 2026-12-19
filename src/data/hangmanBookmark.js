import { HANGMAN_LEVELS, hangmanLettersForLevel, makeHangmanQueue } from './hangmanLevels.js';
import { isHangmanLevelUnlocked } from './hangmanProgress.js';

export function rescueKeys(word, level, seed, index) {
  let state = (seed + index) >>> 0;
  return hangmanLettersForLevel(word, level, () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  });
}

export const SHIELDS = 6;
export function readHangmanBookmark(player, progress, taught, storage) {
  try {
    const data = JSON.parse((storage ?? localStorage).getItem(player + '_hangman_bookmark_v1'));
    const { level, seed, recent, index, id, saved, firstTry, guesses, helped, retried, clueOnly } = data;
    const int = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
    if (!isHangmanLevelUnlocked(progress, level) || !int(seed, 4294967295)
      || !Array.isArray(recent) || recent.length > 8 || recent.some(w => typeof w !== 'string' || !/^[A-Z]{3,7}$/.test(w))
      || !Array.isArray(saved) || saved.length > HANGMAN_LEVELS[level].target
      || new Set(saved).size !== saved.length || !int(firstTry, saved.length)
      || !Array.isArray(guesses) || guesses.length > 26 || new Set(guesses).size !== guesses.length
      || ![helped, retried, clueOnly].every(value => typeof value === 'boolean')) return null;

    // Rebuild the shuffled words and keyboard. Never restore prompts, reward values or unlocks.
    const words = makeHangmanQueue(level, taught, { seed, recent });
    const attempt = HANGMAN_LEVELS[level].id + '-' + seed;
    if (progress.transactions[attempt] || !int(index, words.length - 1) || words[index].id !== id
      || saved.some(item => !words.some(w => w.id === item))) return null;
    const word = words[index].word;
    const keys = rescueKeys(word, level, seed, index);
    if (guesses.some(letter => !keys.includes(letter))) return null;
    const mistakes = guesses.filter(letter => !word.includes(letter)).length;
    const solved = [...word].every(letter => guesses.includes(letter));
    if (mistakes > SHIELDS || (solved && mistakes === SHIELDS) || saved.includes(id) !== solved
      || (saved.length === HANGMAN_LEVELS[level].target && !solved)
      || (solved && (retried || helped || mistakes) && firstTry === saved.length)) return null;
    return {
      level, seed, recent, index, saved, firstTry, clueOnly,
      round: { guessedLetters: guesses, hintsUsed: Number(helped), hadMistake: retried || mistakes > 0,
        repeated: false, roundState: solved ? 'won' : mistakes === SHIELDS ? 'lost' : 'playing' },
    };
  } catch { return null; }
}
