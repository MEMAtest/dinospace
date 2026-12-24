import { useEffect, useState } from 'react';
import Face from './Face.jsx';

export const Swap = () => <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#334a68" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 24h38L40 13M52 41H14l10 11" /></svg>;

// The two of them cheering, then "again" or "change jobs". The buttons wait a
// moment, so a finger already on the glass does not skip the cheer.
const Party = ({ won, label, next, onNext, onSwap }) => {
  const [ready, setReady] = useState(false);
  useEffect(() => { const timer = setTimeout(() => setReady(true), 900); return () => clearTimeout(timer); }, []);
  return <div className="tg-party" role="dialog" aria-label={label} data-won={won || undefined}>
    <div className="tg-faces"><Face who="askia" /><span aria-hidden="true">{won ? '🎁' : '⭐'}</span><Face who="amari" /></div>
    <div className="tg-choices">
      {next && <button type="button" onClick={() => ready && onNext()} aria-label={next} data-next=""><span aria-hidden="true">▶</span><b aria-hidden="true">Again</b></button>}
      <button type="button" onClick={() => ready && onSwap()} aria-label="Change jobs" data-swap=""><Swap /><b aria-hidden="true">Swap</b></button>
    </div>
  </div>;
};
export default Party;
