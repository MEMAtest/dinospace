import { SIGN_COLOURS } from './freeRiders.js';
import { Icon } from './TrainIcons.jsx';

// What the boy whose turn it is can see and touch.
export const Sign = ({ sign, pictures, big }) => <span className="tp-sign" data-big={big || undefined} data-kind={sign.kind} style={{ '--c': SIGN_COLOURS[sign.colour] }}>{pictures[sign.kind] && <img src={pictures[sign.kind]} alt="" draggable={false} />}</span>;
const Figure = ({ look, pictures }) => <img className="tp-figure" src={pictures[`figure-${look}`]} alt="" draggable={false} />;
const Arrow = () => <svg className="tp-arrow" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round"><path d="M8 32h44M36 14l18 18-18 18" /></svg>;
const Carriage = ({ colour, pictures, children, ...rest }) => <span className="tp-train" {...rest}><img src={pictures[`train-${colour}`]} alt="" draggable={false} />{children}</span>;

export function Load({ who, sign, pick, colour, pictures, hint, hold }) {
  if (!pick) {
    return <div className="tp-row">
      <button type="button" className="tp-person" data-key="person" data-shine={hint || undefined} aria-label="Put them on the train" {...hold(undefined)}><Figure look={who.look} pictures={pictures} /><Sign sign={sign} pictures={pictures} /></button>
      <Arrow />
      <Carriage colour={colour} pictures={pictures} data-key="train" />
    </div>;
  }
  return <>
    <div className="tp-row is-top"><Sign sign={sign} pictures={pictures} big /><Arrow /><Carriage colour={colour} pictures={pictures} data-key="train" /></div>
    <div className="tp-row" role="group" aria-label="Who wants to go there?">{who.choices.map((one, i) => <button key={i} type="button" className="tp-person" data-key={one.right ? 'person' : undefined} data-right={one.right || undefined} data-shine={(hint && one.right) || undefined} data-faint={(hint && !one.right) || undefined} aria-label={`Passenger for the ${one.sign.kind}`} {...hold(i)}><Figure look={one.look} pictures={pictures} /><Sign sign={one.sign} pictures={pictures} /></button>)}</div>
  </>;
}

export function Unload({ who, sign, colour, pictures, hint, hold }) {
  return <div className="tp-row">
    <button type="button" className="tp-person is-aboard" data-key="person" data-shine={hint || undefined} aria-label="Help them off the train" {...hold(undefined)}><Figure look={who.look} pictures={pictures} /><img className="tp-under" src={pictures[`train-${colour}`]} alt="" draggable={false} /></button>
    <Arrow />
    <Sign sign={sign} pictures={pictures} big />
  </div>;
}

// Amari holds the button to go and lets go to stop. Askia taps it once and the
// train stops by itself.
export function Drive({ sign, pictures, easy, going, here, hint, go, onHorn, honk, slow, onSlow, seated, onSeat }) {
  return <div className="tp-drive">
    <Sign sign={sign} pictures={pictures} big />
    <button type="button" className="tp-go" data-key="go" data-running={going || undefined} data-here={(here && !easy) || undefined} data-shine={hint || undefined} aria-label={easy ? 'Go' : 'Hold to go, let go to stop'} {...go}><Icon id={here && !easy && going ? 'stop' : 'start'} /><b aria-hidden="true">{here && !easy && going ? 'Stop' : 'Go'}</b></button>
    <button type="button" className="tp-horn" data-key="horn" data-new={honk || undefined} onClick={onHorn} aria-label="Sound the horn"><Icon id="whistle" /></button>
    {!easy && <div className="tp-extra">
      <button type="button" aria-pressed={slow} onClick={onSlow} aria-label="Go slowly"><Icon id="slow" /></button>
      <button type="button" aria-pressed={seated} onClick={onSeat} aria-label={seated ? 'Look from above' : 'Sit in the driver’s seat'}><Icon id={seated ? 'see-board' : 'see-cab'} /></button>
    </div>}
  </div>;
}
