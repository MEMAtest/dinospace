// Looks for a way to win at Solitaire here, so that the cards never stop moving.
import { solveCards } from '../components/games/solitaire/cardSolve.js';

self.addEventListener('message', ({ data }) => {
  self.postMessage({ id: data.id, answer: solveCards(data.kind, data.table, data.most) });
});
