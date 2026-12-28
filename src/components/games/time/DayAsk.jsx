import { Volume2 } from 'lucide-react';
import { timeLabel } from '../../../data/timeLineAdventure.js';
import DayClock from './DayClock.jsx';
import { HandPicture } from './Hands.jsx';
import { EVENTS, clockOf, sameTime } from './dayPlan.js';
import { EVENT_NAME } from './dayWords.js';

const two = (n) => String(n).padStart(2, '0');
// The hour in the red of the short hand, the minutes in the blue of the long one.
export function Digits({ time, now = null, little = false, plain = false }) {
  return (
    <span className="tt-digits" data-plain={plain || undefined} aria-hidden="true">
      <em className="is-hour" data-match={now?.hour === time.hour || undefined}>
        {!plain && <HandPicture hand="hour" />}
        {time.hour}
      </em>
      {!little && (
        <em className="is-minute" data-match={now?.minute === time.minute || undefined}>
          {!plain && <HandPicture hand="minute" />}
          {two(time.minute)}
        </em>
      )}
    </span>
  );
}
const AMOUNT = { 30: ['½', 'half an hour'], 60: ['1', 'one hour'], 120: ['2', 'two hours'], 180: ['3', 'three hours'] };

// What it is time for, and when. A tap says it again.
export function AskCard({ ui, little, time, onAgain }) {
  const { kind, id, digital, gone } = ui,
    at = clockOf(ui.time);
  return (
    <button
      type="button"
      className="tt-card"
      onClick={onAgain}
      data-target={ui.time}
      aria-label={
        kind === 'read'
          ? 'What is it time for? Hear it again'
          : `${EVENT_NAME[id]}, ${kind === 'later' ? `${AMOUNT[gone][1]} later` : timeLabel(at)}. Hear it again`
      }
    >
      <span className="tt-icon" aria-hidden="true">
        {kind === 'read' ? '❓' : EVENTS[id].icon}
      </span>
      {kind === 'later' && (
        <span className="tt-later" aria-hidden="true">
          <b>+{AMOUNT[gone][0]}</b>⏳
        </span>
      )}
      {(kind === 'set' || kind === 'catch') &&
        (digital ? (
          <span className="tt-phone">{`${at.hour}:${two(at.minute)}`}</span>
        ) : (
          <Digits time={at} now={kind === 'set' ? time : null} little={little} />
        ))}
      {kind === 'pick' &&
        (digital ? (
          <span className="tt-phone">{`${at.hour}:${two(at.minute)}`}</span>
        ) : little ? (
          <Digits time={at} little />
        ) : (
          <strong>{timeLabel(at)}</strong>
        ))}
      <Volume2 className="tt-ear" aria-hidden="true" />
    </button>
  );
}

// Clocks to choose from, or things that it could be time for.
export function Choices({ ui, little, onPick }) {
  const clocks = ui.kind === 'pick';
  return (
    <div className="tt-choices" data-clocks={clocks || undefined} data-n={ui.options.length}>
      {ui.options.map((one, i) => {
        const minutes = one.time ?? one,
          time = clockOf(minutes),
          off = ui.wrong.some((t) => sameTime(t, minutes));
        return (
          <button
            key={`${ui.round}-${i}`}
            type="button"
            data-i={i}
            data-time={minutes}
            data-wrong={off || undefined}
            disabled={off}
            onClick={() => onPick(one)}
            aria-label={clocks ? `Clock ${i + 1}` : `${EVENT_NAME[one.id]}, ${timeLabel(time)}`}
          >
            {clocks ? (
              <DayClock time={time} hoursOnly={little} locked small />
            ) : (
              <>
                <span className="tt-icon" aria-hidden="true">
                  {EVENTS[one.id].icon}
                </span>
                <Digits time={time} plain />
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
