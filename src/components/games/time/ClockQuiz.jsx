import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { formatClock, timeLabel } from '../../../data/timeLineAdventure.js';
import HandHint from '../../little/HandHint.jsx';
import Confetti, { Dots } from '../older/Payoff.jsx';
import DayClock from './DayClock.jsx';
import { HandPicture } from './Hands.jsx';
import { QUIZ_WORDS, quizPlan } from './clockQuiz.js';

const noop = () => {};
const REST = { hour: 3, minute: 0 };

// Five quick questions. A wrong pick wobbles, the hand to look at lights up,
// and after a second one the answer shines.
export default function ClockQuiz({ chapter, little, seed, say, sayTime, playSfx = noop, onAnswer = noop, onDone }) {
  const [plan] = useState(() => quizPlan({ chapter, little, seed }));
  const [at, setAt] = useState(0), [wrong, setWrong] = useState([]), [right, setRight] = useState(false), [idle, setIdle] = useState(false);
  const best = useRef(null), timers = useRef([]), later = useCallback((fn, ms) => { timers.current.push(setTimeout(fn, ms)); }, []);
  const q = plan[at], shine = wrong.length > 1 || (little && wrong.length > 0);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (at === 0) { say(QUIZ_WORDS.start); const timer = setTimeout(() => say(QUIZ_WORDS[plan[0].ask]), 1300); return () => clearTimeout(timer); }
    say(QUIZ_WORDS[plan[at].ask]); return undefined;
  }, [at, plan, say]);
  useEffect(() => { if (right) return undefined; const timer = setTimeout(() => setIdle(true), 9000); return () => clearTimeout(timer); }, [at, right, wrong]);
  const pick = (id) => {
    if (right || wrong.includes(id)) return;
    setIdle(false); onAnswer(q, id, wrong.length === 0);
    if (id !== q.right) { setWrong((list) => [...list, id]); playSfx('oops'); say(q.kind === 'read' ? QUIZ_WORDS.look : QUIZ_WORDS[q.right === 'hour' ? 'short' : 'long']); return; }
    setRight(true); playSfx('success');
    if (q.kind === 'read') sayTime(q.target); else say(QUIZ_WORDS[id === 'hour' ? 'short' : 'long']);
    later(() => {
      if (at + 1 === plan.length) { say(QUIZ_WORDS.done); playSfx('complete'); later(onDone, 1500); return; }
      setAt(at + 1); setWrong([]); setRight(false);
    }, 2900);
  };
  const options = q.kind === 'read' ? q.options.map((time) => ({ id: formatClock(time), name: timeLabel(time), face: little ? <b>{time.hour}</b> : <span>{timeLabel(time)}</span> }))
    : [{ id: 'hour', name: 'The short, fat hand', face: <HandPicture hand="hour" /> }, { id: 'minute', name: 'The long, thin hand', face: <HandPicture hand="minute" /> }];
  return <>
    <div className="tt-face"><DayClock time={q.target ?? REST} locked glow={right || wrong.length ? (q.kind === 'read' ? 'hour' : q.right) : null} /></div>
    <div className="tt-quiz" data-quiz={at + 1} data-kind={q.kind}>
      <button type="button" className="tt-asks" onClick={() => say(QUIZ_WORDS[q.ask])} aria-label={`${QUIZ_WORDS[q.ask]} Hear it again`}><strong>{QUIZ_WORDS[q.ask]}</strong><Volume2 aria-hidden="true" /></button>
      <div className="tt-picks">{options.map(({ id, name, face }) => <button key={`${at}-${id}`} ref={id === q.right ? best : undefined} type="button" aria-label={name} data-answer={id} data-wrong={wrong.includes(id) || undefined}
        data-right={(right && id === q.right) || undefined} data-shine={(shine && !right && id === q.right) || undefined} onClick={() => pick(id)}>{face}</button>)}</div>
      <Dots total={plan.length} done={at + Number(right)} label={`Question ${at + 1} of ${plan.length}`} />
    </div>
    {right && <Confetti key={at} />}
    <HandHint show={idle && !right} mode="tap" from={() => best.current} />
  </>;
}
