import { useCallback, useState } from 'react';
import '../railway/bigRailway.css';
import './carTown.css';
import { readTown, writeTown } from './carPlan.js';
import CarJob from './CarJob.jsx';
import CarRide from './CarRide.jsx';

// Car Town: he drives through the streets, and at every stop there is something to do.
// The ride and the job take turns, so that there is only ever one 3D picture.
export default function CarTown(props) {
  const { playerId } = props,
    [save, setSave] = useState(() => readTown(playerId)),
    [job, setJob] = useState(null), // the stop where he is busy
    [news, setNews] = useState(null); // what to say when he comes back to his car
  const store = useCallback(
    (next) => {
      writeTown(playerId, next);
      setSave(next);
    },
    [playerId],
  );
  if (job)
    return (
      <CarJob
        key={job}
        game={props}
        save={save}
        store={store}
        stop={job}
        onHome={(told) => {
          setNews(told ?? 'quiet');
          setJob(null);
        }}
      />
    );
  return <CarRide game={props} save={save} store={store} news={news} onJob={setJob} />;
}
