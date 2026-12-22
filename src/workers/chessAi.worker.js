import { chooseComputerMove } from '../data/chessGameAi.js';

self.addEventListener('message', (event) => {
  const request = event.data;
  if (!request || typeof request.requestId !== 'string') return;
  const started = performance.now();
  const result = chooseComputerMove({
    history: request.history,
    difficulty: request.difficulty,
    computerColor: request.computerColor,
    seed: request.seed,
  });
  // Let the player see their move settle before the reply.
  setTimeout(() => self.postMessage({ requestId: request.requestId, ...result }),
    Math.max(0, 420 - (performance.now() - started)));
});
