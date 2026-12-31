import { useCallback, useEffect, useRef } from 'react';
import { solveCards } from './cardSolve.js';

// Asks for a way to win. It thinks beside the game; a tablet that cannot do that looks a little less far.
export function useSolver() {
  const worker = useRef(null),
    asked = useRef(new Map()),
    count = useRef(0);
  useEffect(() => {
    const waiting = asked.current;
    return () => {
      worker.current?.terminate();
      worker.current = null;
      waiting.forEach((done) => done([]));
      waiting.clear();
    };
  }, []);
  return useCallback((kind, table) => {
    const alone = () => solveCards(kind, table, 1200).steps;
    try {
      if (!worker.current) {
        const made = new Worker(new URL('../../../workers/cardSolver.worker.js', import.meta.url), { type: 'module' }),
          settle = (id, steps) => {
            asked.current.get(id)?.(steps);
            asked.current.delete(id);
          };
        made.onmessage = ({ data }) => settle(data.id, data.answer.steps);
        made.onerror = () => [...asked.current.keys()].forEach((id) => settle(id, []));
        worker.current = made;
      }
      return new Promise((done) => {
        const id = (count.current += 1),
          limit = setTimeout(() => {
            asked.current.delete(id);
            done([]);
          }, 2500);
        asked.current.set(id, (steps) => {
          clearTimeout(limit);
          done(steps);
        });
        worker.current.postMessage({ id, kind, table, most: 14000 });
      });
    } catch {
      return Promise.resolve(alone());
    }
  }, []);
}
