// The smile counter and the driver's controls on "my own" railway.
import { Icon } from './TrainIcons.jsx';

export const Smiles = ({ count }) => (count > 0 ? <div className="fr-smiles" role="status" aria-label={`${count} happy passengers`} key={count} data-new="">
  <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="#ffd23c" stroke="#e59a00" strokeWidth="4" /><circle cx="22" cy="24" r="5" fill="#39425f" /><circle cx="42" cy="24" r="5" fill="#39425f" /><path d="M16 37q16 22 32 0Z" fill="#8a2f2f" /></svg>
  <b aria-hidden="true">{count}</b>
</div> : null);

// A big horn, and a lever which is pushed up for fast and down for slow.
export const Driver = ({ train, slow, going, onHorn, onLever }) => <>
  <div className="fr-cab" data-train={train} aria-hidden="true"><i /></div>
  <button type="button" className="fr-horn" onClick={onHorn} aria-label="Sound the horn"><Icon id="whistle" /></button>
  <div className="fr-lever" role="group" aria-label="Speed">
    <button type="button" aria-pressed={going && !slow} onClick={() => onLever(false)} aria-label="Go fast"><Icon id="fast" /></button>
    <button type="button" aria-pressed={going && slow} onClick={() => onLever(true)} aria-label="Go slow"><Icon id="slow" /></button>
  </div>
</>;
