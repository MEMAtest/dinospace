// Asks the chess computer something and waits for the answer. An old tablet without workers thinks for itself, and shorter.
export function createThinker() {
  const waiting = new Map();
  let worker = null,
    n = 0;
  async function here(job, ask) {
    const [{ chooseMove, keysOf }, { advise, judge }] = await Promise.all([
      import('../../../data/chessEngine.js'),
      import('./coach.js'),
    ]);
    if (job === 'move') return chooseMove(ask.fen, ask.level, { ms: 250, seen: keysOf(ask.seen) });
    return job === 'advise' ? advise(ask.fen, { ms: 250, seen: ask.seen }) : judge(ask.fen, ask.move, { ms: 150 });
  }
  const answer = (id, value) => {
      const one = waiting.get(id);
      if (!one) return;
      waiting.delete(id);
      clearTimeout(one.late);
      one.then(value);
    },
    alone = (id) => {
      const one = waiting.get(id);
      if (one) here(one.job, one.ask).then((value) => answer(id, value));
    },
    broken = () => {
      worker?.terminate();
      worker = null;
      [...waiting.keys()].forEach(alone);
    };
  try {
    worker = new Worker(new URL('../../../workers/chessEngine.worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => answer(data.id, data.answer);
    worker.onerror = broken;
  } catch {
    worker = null;
  }
  return {
    ask(job, ask, then) {
      n += 1;
      const id = n;
      waiting.set(id, { job, ask, then, late: setTimeout(broken, 9000) });
      if (worker) worker.postMessage({ id, job, seen: [], ...ask });
      else alone(id);
    },
    // Nobody waits for the answers any more.
    forget() {
      waiting.forEach(({ late }) => clearTimeout(late));
      waiting.clear();
    },
    dispose() {
      this.forget();
      worker?.terminate();
      worker = null;
    },
  };
}
