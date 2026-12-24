import { useEffect, useRef } from 'react';
import Face, { NAMES } from './Face.jsx';
import { TURN_SAY } from './togetherWords.js';

const ORDER = ['askia', 'amari'];

// Whose turn it is, without any reading. Askia is always on the left and
// Amari on the right. The boy whose turn it is has a big face and a wide, lit
// side; the other side is dim and does not answer touches.
//   active  'askia' | 'amari' | null (nobody: both rest)
//   turn    changes whenever a new turn starts, so it is said again
//   say     speaks one line
//   sides   { askia: node, amari: node }, shown only on the lit side
//   cheer   the waiting boy's face gives a little hop when this changes
const TurnSides = ({ active, turn = active, say, sides, cheer = 0 }) => {
  const speak = useRef(say);
  useEffect(() => { speak.current = say; });
  useEffect(() => { if (active) speak.current?.(TURN_SAY[active]); }, [active, turn]);
  return <div className="tg-sides" data-active={active ?? 'none'}>
    {ORDER.map((who) => { const on = active === who; return <section key={who} className="tg-side" data-who={who} data-on={on || undefined} inert={!on || undefined} aria-label={on ? `${NAMES[who]}’s turn` : `${NAMES[who]} is waiting`}>
      <Face key={on ? 'on' : `off-${cheer}`} who={who} className="tg-who" />
      <div className="tg-body">{on ? sides[who] : null}</div>
    </section>; })}
  </div>;
};
export default TurnSides;
