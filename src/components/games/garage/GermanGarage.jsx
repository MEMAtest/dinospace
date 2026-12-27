import { useCallback, useEffect, useState } from 'react';
import { keepVoices } from '../../../data/keepVoices.js';
import { getGermanAudioPath } from '../../../data/germanAudio.js';
import { ALL_WORDS, readGarage, writeGarage } from './garagePlan.js';
import { GARAGE_LINES } from './garageWords.js';
import GarageRace from './GarageRace.jsx';
import WordHunt from './WordHunt.jsx';
import Workshop from './Workshop.jsx';

// Build it, then race it: the garage and the race share one save, and one set of pictures.
function Garage(props) {
  const { playerId, onPhaseChange } = props,
    [save, setSave] = useState(() => readGarage(playerId)),
    [racing, setRacing] = useState(false),
    [hunting, setHunting] = useState(false),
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
  return racing && car ? (
    <GarageRace
      {...shared}
      car={car}
      onGarage={(build) => {
        setBuilding(build);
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
    />
  );
}
export default function GermanGarage(props) {
  return <Garage key={props.playerId} {...props} />;
}
