import { ACTIVITIES, activityFor } from './dayMaths.js';
import askiaArt from '../../../assets/little/askia-detective.webp';
import amariArt from '../../../assets/memory-match/astronaut-amari-v1-card.webp';

// The day behind the clock: the sky turns, and so does what he is doing.
export default function DayScene({ day, little }) {
  const hour = day / 60;
  const activity = activityFor(day);
  const night = activity === 'night';
  const dusk = (hour >= 6 && hour < 8) || (hour >= 17 && hour < 20);
  // The sun crosses from six to eighteen; the moon takes the other half.
  const sunUp = hour >= 6 && hour < 18;
  const across = sunUp ? (hour - 6) / 12 : ((hour + 6) % 24) / 12;
  return <div className="tt-scene" aria-hidden="true" data-activity={activity} data-night={night || undefined}>
    <i className="tt-sky is-dusk" style={{ opacity: dusk ? 1 : 0 }} />
    <i className="tt-sky is-night" style={{ opacity: night ? 1 : 0 }} />
    <i className={`tt-orb ${sunUp ? 'is-sun' : 'is-moon'}`} style={{ transform: `translate(${8 + across * 78}vw, ${34 - Math.sin(across * Math.PI) * 30}vh)` }} />
    <i className="tt-ground" />
    <div className="tt-life">
      <img src={little ? askiaArt : amariArt} alt="" draggable="false" />
      <span key={activity}>{ACTIVITIES[activity].picture}</span>
    </div>
  </div>;
}
