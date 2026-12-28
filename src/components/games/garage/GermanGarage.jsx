import { useCallback, useEffect, useState } from 'react';
import { keepVoices } from '../../../data/keepVoices.js';
import { getGermanAudioPath } from '../../../data/germanAudio.js';
import { ALL_WORDS, readGarage, writeGarage } from './garagePlan.js';
import { GARAGE_LINES } from './garageWords.js';
import GarageRace from './GarageRace.jsx';
import GarageJob from './jobs/GarageJob.jsx';
import WordHunt from './WordHunt.jsx';
import Workshop from './Workshop.jsx';

// Build it, then race it: the garage and the race share one save, and one set of pictures.
function Garage(props) {
  const { playerId, onPhaseChange } = props,
    [save, setSave] = useState(() => readGarage(playerId)),
    [racing, setRacing] = useState(false),
    [hunting, setHunting] = useState(false),
    [working, setWorking] = useState(null), // a job for the town: 'home' or 'build' is where he goes afterwards
    [building, setBuilding] = useState(false),
    [chosen, setChosen] = useState(null),
    [pictures, setPictures] = useState(null);
  const store = useCallback(
    (next) => {
      setSave(next);
      writeGarage(playerId, next);
    },
    [playerId],
  );
  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(GARAGE_LINES, [...ALL_WORDS, 'Hallo', 'Ja', 'Danke', 'Super', 'Toll'].map(getGermanAudioPath)), []);
  const car = chosen ?? save.cars.at(-1) ?? null,
    shared = { game: props, save, store, pictures };
  if (hunting)
    return (
      <WordHunt
        {...shared}
        car={car}
        onHome={(race) => {
          setHunting(false);
          setBuilding(false);
          setRacing(race);
        }}
      />
    );
  if (working && car)
    return (
      <GarageJob
        key={working.n}
        {...shared}
        car={car}
        onHome={(done) => {
          setBuilding(done && working.next === 'build');
          setWorking(null);
        }}
      />
    );
  return racing && car ? (
    <GarageRace
      {...shared}
      car={car}
      onGarage={(job) => {
        setBuilding(false);
        if (job) setWorking({ next: 'build', n: save.jobs });
        setRacing(false);
      }}
    />
  ) : (
    <Workshop
      {...shared}
      starting={building}
      chosen={car}
      onChoose={setChosen}
      onPictures={setPictures}
      onHunt={() => setHunting(true)}
      onRace={() => setRacing(true)}
      onJob={() => setWorking({ next: 'home', n: save.jobs })}
    />
  );
}
export default function GermanGarage(props) {
  return <Garage key={props.playerId} {...props} />;
}
