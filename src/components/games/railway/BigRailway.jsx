import { useCallback, useState } from 'react';
import { readRailway, writeRailway } from './railPlan.js';
import RailJob from './RailJob.jsx';
import RailRide from './RailRide.jsx';
import './bigRailway.css';

// The Big Railway: he drives over the whole island, and at every stop there is something to do.
// The ride and the job take turns, so that there is only ever one 3D picture.
function Railway(props) {
  const { playerId } = props,
    [save, setSave] = useState(() => readRailway(playerId)),
    [job, setJob] = useState(null), // the stop where he is busy
    [news, setNews] = useState(null); // what to say when he comes back to his train
  const store = useCallback(
    (next) => {
      writeRailway(playerId, next);
      setSave(next);
    },
    [playerId],
  );
  if (job)
    return (
      <RailJob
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
  return <RailRide game={props} save={save} store={store} news={news} onJob={setJob} />;
}
export default function BigRailway(props) {
  return <Railway key={props.playerId} {...props} />;
}
