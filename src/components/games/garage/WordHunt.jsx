import { useCallback, useEffect, useRef, useState } from 'react';
import { Flag, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import HandHint from '../../little/HandHint.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import animals from '../../../assets/german-garage/scenes/animals.webp';
import foods from '../../../assets/german-garage/scenes/foods.webp';
import vehicles from '../../../assets/german-garage/scenes/vehicles.webp';
import { HUNTS, factsOf, finishHunt, huntCards, huntDeck, isNew, nextHunt } from './garagePlan.js';
import { SAY, meaning } from './garageWords.js';
import { wordFace } from './garageFaces.js';
import { useGarageVoice } from './useGarageVoice.js';
import './wordHunt.css';

const SCENES = {
  friend: { art: animals, name: 'Animals', shows: ['Hund', 'Katze', 'Kuh'] },
  ride: { art: vehicles, name: 'Things that go', shows: ['Auto', 'Zug', 'Rakete'] },
  food: { art: foods, name: 'Food', shows: ['Banane', 'Pizza', 'Eis'] },
  place: { name: 'Places', shows: ['Haus', 'Strand', 'Wald'] },
};
const PRAISE = ['Super', 'Toll', 'Ja'];

// He hears a German word and finds its picture. A new word is always shown to him first.
export default function WordHunt({ game, save, store, pictures, car, onHome }) {
  const { bigKid, soundOn, onToggleSound, playSfx, cancelNarration, onCelebrate, onGameEvent } = game,
    little = !bigKid;
  const [kind, setKind] = useState(null),
    [round, setRound] = useState(null),
    [slips, setSlips] = useState([]),
    [locked, setLocked] = useState(false),
    [stuck, setStuck] = useState(false),
    [touches, setTouches] = useState(0);
  const root = useRef(null),
    { tell, left, soon, stop } = useGarageVoice(soundOn, null);
  const word = round?.deck[round.at],
    done = Boolean(round) && round.at >= round.deck.length,
    fresh = Boolean(word) && !round.met.includes(word),
    helped = fresh || slips.length > 1 || stuck;
  const face = useCallback((one, px = 220) => wordFace(one, pictures ?? {}, px).toDataURL(), [pictures]);

  const ask = useCallback(
    (next, first) => {
      const one = next.deck[next.at];
      tell([...(first ? [SAY.find] : []), { de: one }, ...(next.met.includes(one) ? [] : [meaning(one), { de: one }])]);
    },
    [tell],
  );
  const greeted = useRef(false);
  useEffect(() => {
    if (greeted.current) return;
    greeted.current = true;
    tell([SAY.hunt]);
  }, [tell]);
  // If he stops for a while the right picture glows.
  useEffect(() => {
    if (!word || locked) return undefined;
    const job = setTimeout(() => setStuck(true), little ? 9000 : 14000);
    return () => clearTimeout(job);
  }, [little, locked, touches, word]);

  const begin = (next) => {
    const deck = huntDeck(save, next, little),
      made = { deck, at: 0, met: deck.filter((one) => !isNew(save, one)), cards: huntCards(deck[0], little), answers: [] };
    stop();
    playSfx?.('tap');
    setKind(next);
    setSlips([]);
    setStuck(false);
    setLocked(false);
    setRound(made);
    ask(made, true);
  };
  const pick = (one) => {
    if (locked || slips.includes(one)) return;
    setTouches((n) => n + 1);
    if (one !== word) {
      // He hears what he tapped, then the word again.
      playSfx?.('boing');
      setSlips((all) => [...all, one]);
      tell([{ de: one }, SAY.again, { de: word }]);
      return;
    }
    setLocked(true);
    playSfx?.('correct');
    tell([{ de: word }, { de: PRAISE[round.at % PRAISE.length] }]);
    const next = {
      ...round,
      at: round.at + 1,
      met: [...new Set([...round.met, word])],
      answers: [...round.answers, [word, !helped && !slips.length]],
    };
    soon(left() + 250, () => {
      setSlips([]);
      setStuck(false);
      setLocked(false);
      if (next.at < next.deck.length) {
        next.cards = huntCards(next.deck[next.at], little);
        setRound(next);
        ask(next, false);
        return;
      }
      setRound(next);
      const kept = finishHunt(save, next.answers);
      store(kept);
      playSfx?.('levelup-big');
      tell([SAY.found]);
      onGameEvent?.('german', 'level_completed', { level: kept.hunts });
      onCelebrate?.('So many German words!', 2, 0, 'german', {
        quiet: true,
        rewardToken: rewardClaimToken('german', `hunt-${kept.hunts}`),
      });
    });
  };
  const back = () => {
    stop();
    if (!round) {
      onHome(false);
      return;
    }
    setRound(null);
    setKind(null);
    tell([SAY.hunt]);
  };
  const steady = useSteadyTaps(`${kind}-${round?.at}`, 350, true),
    scene = SCENES[kind];
  return (
    <div
      ref={root}
      className="wp-game gg-game gh-game"
      data-board-focus=""
      data-kind={kind ?? 'pick'}
      style={scene?.art ? { '--scene': `url(${scene.art})` } : undefined}
      {...steady}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={back} label={round ? 'Back to the pictures' : 'Back to your cars'} />
        <h1 className="sr-only">Find the German words</h1>
        {round ? (
          <ol className="gh-stars" aria-label={`${round.at} of ${round.deck.length} found`}>
            {round.deck.map((_, i) => (
              <li key={i} data-on={i < round.at || undefined} aria-hidden="true">
                ★
              </li>
            ))}
          </ol>
        ) : (
          <span className="gg-gap" />
        )}
        <button
          type="button"
          className="wp-sound"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      <main className="gh-main">
        {!round && (
          <div className="gh-kinds">
            {HUNTS.map((id) => (
              <button
                key={id}
                type="button"
                className="gh-kind"
                data-next={id === nextHunt(save) || undefined}
                data-kind={id}
                aria-label={SCENES[id].name}
                onClick={() => begin(id)}
              >
                {SCENES[id].shows.map((one) => (
                  <img key={one} src={face(one, 160)} alt="" draggable={false} />
                ))}
              </button>
            ))}
          </div>
        )}
        {word && (
          <>
            <button
              type="button"
              className="gh-ask"
              aria-label={`Hear it again: ${word}`}
              onClick={() => {
                setTouches((n) => n + 1);
                if (!locked) ask(round, false);
              }}
            >
              <Volume2 aria-hidden="true" />
              <b lang="de">{word}</b>
              {(fresh || !soundOn) && <small>{factsOf(word).en}</small>}
            </button>
            <div className="gh-cards" role="group" aria-label="Pictures" data-count={round.cards.length}>
              {round.cards.map((one) => (
                <button
                  key={`${round.at}-${one}`}
                  type="button"
                  className="gh-card"
                  data-word={one}
                  data-wrong={slips.includes(one) || undefined}
                  data-right={(locked && one === word) || undefined}
                  data-glow={(helped && !locked && one === word) || undefined}
                  aria-label={factsOf(one).en}
                  onClick={() => pick(one)}
                >
                  <img src={face(one)} alt="" draggable={false} />
                  <b lang="de">{slips.includes(one) || (locked && one === word) ? one : ''}</b>
                </button>
              ))}
            </div>
          </>
        )}
        {done && (
          <div className="gh-won">
            <ul>
              {[...new Set(round.deck)].map((one, i) => (
                <li key={one} style={{ '--i': i }}>
                  <button type="button" onClick={() => tell([{ de: one }])} aria-label={`Hear ${one}`}>
                    <img src={face(one)} alt="" draggable={false} />
                    <b lang="de">{one}</b>
                  </button>
                </li>
              ))}
            </ul>
            <div className="gg-go">
              <button type="button" className="wp-go gg-hunt" onClick={() => begin(nextHunt(save))} aria-label="Find more words">
                <RotateCcw aria-hidden="true" />
              </button>
              {car && (
                <button type="button" className="wp-go gg-race" onClick={() => onHome(true)} aria-label="Race your car">
                  <Flag aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}
        <HandHint
          show={helped && !locked && Boolean(word)}
          mode="tap"
          from={() => root.current?.querySelector(`.gh-card[data-word="${word}"]`)}
        />
      </main>
    </div>
  );
}
