import { DAYS, DAY_IDS, EVENTS, isOpen, nextDay } from './dayPlan.js';
import { DAY_NAME } from './dayWords.js';

// The days that he can live. Behind a cloud is one that will open later.
export default function DayPicker({ save, onOpen }) {
  const next = nextDay(save);
  return (
    <div className="tt-days">
      {DAY_IDS.map((day, i) => {
        const shut = !isOpen(save, day),
          at = save.now?.day === day ? save.now.at : 0;
        return (
          <button
            key={day}
            type="button"
            className="tt-day"
            style={{ '--tilt': `${((i * 7) % 5) - 2}deg` }}
            data-day={day}
            data-shut={shut || undefined}
            data-next={next === day || undefined}
            onClick={() => onOpen(day)}
            aria-label={`${DAY_NAME[day]}${shut ? ', not yet' : ''}`}
          >
            <img src={`/art/days/${day}.webp`} alt="" draggable={false} />
            {shut ? (
              <b aria-hidden="true">☁️</b>
            ) : (
              <span className="tt-row" aria-hidden="true">
                {DAYS[day].map((id, j) => (
                  <i key={id} data-on={j < at || save.days[day] || undefined}>
                    {EVENTS[id].icon}
                  </i>
                ))}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
