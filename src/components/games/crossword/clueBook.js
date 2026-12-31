// Every word that can be in a big crossword, with its clue: { WORD: clue }.
import { A_TO_L } from './cluesAtoL.js';
import { M_TO_Z } from './cluesMtoZ.js';

export const CLUES = Object.freeze({ ...A_TO_L, ...M_TO_Z });
