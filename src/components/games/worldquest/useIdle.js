import { useEffect, useState } from 'react';

// True once something has been waiting for a while.
export function useIdle(on, ms) {
  const [idle, setIdle] = useState(false);
  useEffect(() => { if (!on) return undefined; const timer = setTimeout(() => setIdle(true), ms); return () => clearTimeout(timer); }, [ms, on]);
  return Boolean(on && idle);
}
