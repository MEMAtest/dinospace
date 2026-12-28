import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  CloudRain,
  Delete,
  Maximize2,
  Minimize2,
  Moon,
  Music,
  Paintbrush,
  RotateCw,
  Snowflake,
  Sun,
  Volume2,
  VolumeX,
  WandSparkles,
  Wind,
} from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import HandHint from '../../little/HandHint.jsx';
import ShopHelp from '../../little/games/shop/ShopHelp.jsx';
import { keepVoices } from '../../../data/keepVoices.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { soundClip } from '../../little/games/letters/letterData.js';
import { useCrew } from '../worldquest/useCrew.js';
import {
  ROWS,
  SPELLS,
  TINTS,
  artOf,
  cast,
  learn,
  littleKeys,
  meaning,
  newTry,
  nextWord,
  pressLetter,
  readMagic,
  writeMagic,
} from './magicPlan.js';
import { MAGIC_LINES, SAY, TELL, doneLine, spellLine } from './spellWords.js';
import { createMagicWorld } from './magicWorld.js';
import { isDue, readTricks, saveTricks, wordDone } from './tricks/trickPlan.js';

// If the tricks cannot be loaded, he just goes on with his words.
function NoTricks({ onNext }) {
  useEffect(() => onNext(), [onNext]);
  return null;
}
const WordTricks = lazy(() => import('./tricks/WordTricks.jsx').catch(() => ({ default: NoTricks })));

const SIGN = {
  fly: Wind,
  jump: ArrowUp,
  spin: RotateCw,
  dance: Music,
  big: Maximize2,
  tiny: Minimize2,
  rain: CloudRain,
  snow: Snowflake,
  night: Moon,
  day: Sun,
};
function Picture({ id }) {
  if (!SPELLS[id]) return <img src={`/art/things/${artOf(id)}.webp`} alt="" draggable={false} />;
  const Icon = SIGN[id] ?? Paintbrush;
  return <Icon className="mw-sign" aria-hidden="true" style={TINTS[id] ? { color: TINTS[id] } : undefined} strokeWidth={3} />;
}
const MOST = 10;

function Magic({
  playerId,
  bigKid,
  soundOn,
  onToggleSound,
  playSfx,
  cancelNarration,
  onBack,
  onCelebrate,
  onGameEvent,
  onPhaseChange,
  returned,
  onTrick,
}) {
  const big = Boolean(bigKid),
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const [save, setSave] = useState(() => readMagic(playerId, big)),
    [word, setWord] = useState(() => nextWord(save, big)),
    [spare, setSpare] = useState(() => littleKeys(word, save.level)),
    [state, setState] = useState(newTry),
    [free, setFree] = useState(false),
    [text, setText] = useState(''),
    [busy, setBusy] = useState(false),
    [idle, setIdle] = useState(false),
    [wrong, setWrong] = useState(null),
    [help, setHelp] = useState(false),
    [broken, setBroken] = useState(false);
  const host = useRef(null),
    root = useRef(null),
    world = useRef(null),
    now = useRef({ save, state, busy: false, text: '' }),
    voice = useRef(null),
    { say, then, soon, stop, left } = useCrew(soundOn);

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(MAGIC_LINES, ROWS.flat().map(soundClip)), []);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'mw-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createMagicWorld(canvas, { reduced, onLost: () => setBroken(true) });
      world.current = made;
      const { scene, sky } = now.current.save;
      made.load(scene, sky);
    } catch (error) {
      console.warn('Magic Words needs 3D pictures', error);
      made?.dispose();
      canvas.remove();
      world.current = null;
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      world.current = null;
      made.dispose();
      canvas.remove();
    };
  }, [reduced]);
  useEffect(() => () => voice.current?.pause(), []);
  const greeted = useRef(false);
  useEffect(() => {
    if (greeted.current) return;
    greeted.current = true;
    soon(400, () => {
      if (!returned) say(SAY.hello);
      then(spellLine(word));
    });
  }, [returned, say, soon, then, word]);
  // If he stops for a while, the next letter glows.
  useEffect(() => {
    if (free || busy) return undefined;
    const job = setTimeout(() => setIdle(true), big ? 9000 : 5000);
    return () => clearTimeout(job);
  }, [big, busy, free, state, word]);

  const store = (next) => {
    now.current.save = next;
    setSave(next);
    writeMagic(playerId, next);
  };
  const hold = (value) => {
    now.current.busy = value;
    setBusy(value);
  };
  const letterSound = (letter) => {
    voice.current?.pause();
    const clip = soundOn && soundClip(letter);
    if (!clip) {
      playSfx?.('pop');
      return;
    }
    const audio = new Audio(clip);
    voice.current = audio;
    audio.play().catch(() => {});
  };
  const ask = (id, after) => {
    setWord(id);
    setSpare(littleKeys(id, now.current.save.level));
    now.current.state = newTry();
    setState(now.current.state);
    setIdle(false);
    hold(false);
    (after ? then : say)(spellLine(id));
  };
  // The word does its magic. Returns how long to leave it alone.
  const doMagic = (id, learned) => {
    const known = meaning(id),
      before = now.current.save;
    if (known.kind !== 'thing' && known.kind !== 'sky' && !before.scene.length) {
      say(SAY.first);
      return 1800;
    }
    const next = cast(learned ?? before, known);
    store(next);
    if (known.kind === 'thing') {
      world.current?.make(next.scene, next.scene.at(-1));
      if (next.sky !== before.sky) world.current?.sky(next.sky);
    } else world.current?.spell(known.id, known.kind);
    playSfx?.(known.kind === 'thing' ? 'sparkle' : known.id === 'rain' ? 'splash' : known.id === 'fly' ? 'whoosh' : 'levelup');
    say(doneLine(known.id));
    onGameEvent?.('magicwords', 'level_completed');
    onCelebrate?.('Magic!', 2, 0, 'magicwords', {
      quiet: true,
      rewardToken: rewardClaimToken('magicwords', `word-${next.made}`),
    });
    return known.kind === 'thing' ? 3300 : 2900;
  };
  const type = (letter) => {
    if (now.current.busy || help) return;
    setIdle(false);
    if (free) {
      if (now.current.text.length >= MOST) return;
      now.current.text += letter;
      setText(now.current.text);
      letterSound(letter);
      return;
    }
    const result = pressLetter(now.current.state, letter, word);
    now.current.state = { typed: result.typed, slips: result.slips, missed: result.missed };
    setState(now.current.state);
    if (!result.ok) {
      playSfx?.('boing');
      setWrong({ letter, id: result.missed });
      return;
    }
    letterSound(letter);
    if (!result.done) return;
    hold(true);
    const learned = learn(now.current.save, word, result.missed, big);
    onGameEvent?.('magicwords', 'answer_correct', { correct: true, firstAttempt: result.missed === 0 });
    soon(750, () => {
      const wait = doMagic(word, learned),
        tricks = wordDone(readTricks(playerId));
      saveTricks(playerId, tricks);
      soon(Math.max(wait, left() + 300), () => (isDue(tricks) ? onTrick() : ask(nextWord(now.current.save, big), false)));
    });
  };
  const rub = () => {
    now.current.text = now.current.text.slice(0, -1);
    setText(now.current.text);
    playSfx?.('tap');
  };
  const wave = () => {
    if (now.current.busy) return;
    const typed = now.current.text;
    if (!typed) {
      say(SAY.empty);
      return;
    }
    now.current.text = '';
    setText('');
    if (!meaning(typed)) {
      world.current?.silly(typed);
      playSfx?.('boing');
      say(SAY.silly);
      return;
    }
    hold(true);
    soon(Math.min(1400, doMagic(typed)), () => hold(false));
  };
  const swap = () => {
    stop();
    voice.current?.pause();
    playSfx?.('tap');
    now.current.text = '';
    setText('');
    hold(false);
    if (free) {
      setFree(false);
      ask(word);
    } else {
      setFree(true);
      say(SAY.free);
    }
  };
  const keys = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    const letter = event.key.toLowerCase();
    if (/^[a-z]$/.test(letter)) {
      event.preventDefault();
      type(letter);
    } else if (free && event.key === 'Backspace') {
      event.preventDefault();
      rub();
    } else if (free && event.key === 'Enter') {
      event.preventDefault();
      wave();
    }
  };
  const touch = (event) => {
    if (now.current.busy) return;
    const id = world.current?.tap(event.clientX, event.clientY);
    if (id) {
      playSfx?.('pop');
      if (left() < 50) say(doneLine(id));
    }
  };
  const getRoot = useCallback(() => root.current, []),
    want = free || busy ? null : word[state.typed],
    shine = want && (state.slips >= 2 || idle) ? want : null,
    fade = !free && big && state.slips === 1;
  const Key = (letter) => (
    <button
      key={letter}
      type="button"
      className="mw-key"
      data-letter={letter}
      data-shine={letter === shine || undefined}
      data-fade={(fade && !word.includes(letter)) || undefined}
      data-no={wrong?.letter === letter ? (wrong.id % 2 ? 'a' : 'b') : undefined}
      aria-label={letter}
      onPointerDown={(event) => {
        if (event.pointerType === 'mouse' && event.button) return;
        event.preventDefault();
        type(letter);
      }}
      onClick={(event) => {
        if (event.detail === 0) type(letter);
      }}
    >
      {letter}
    </button>
  );

  return (
    <div
      ref={root}
      className="mw-game"
      data-board-focus=""
      data-free={free || undefined}
      data-little={!big || undefined}
      data-busy={busy || undefined}
      data-word={free ? undefined : word}
      onKeyDown={keys}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={onBack} />
        <h1 className="sr-only">Magic Words</h1>
        <div className="mw-word">
          {free ? (
            <div className="mw-text" role="status" aria-label={text || 'Nothing typed yet'}>
              {text ? [...text].map((letter, i) => <b key={`${i}${letter}`}>{letter}</b>) : <i className="mw-blink" />}
            </div>
          ) : (
            <button
              type="button"
              className="mw-ask"
              data-tell="word"
              aria-label={`${spellLine(word)} Hear it again`}
              onClick={() => {
                if (!busy) say(spellLine(word));
              }}
            >
              <span className="mw-pic" key={word}>
                <Picture id={word} />
              </span>
              <span className="mw-slots" style={{ '--n': word.length }}>
                {[...word].map((letter, i) => (
                  <b
                    key={`${word}${i}`}
                    data-full={i < state.typed || undefined}
                    data-next={(i === state.typed && !busy) || undefined}
                  >
                    {i < state.typed || !big ? letter : ''}
                  </b>
                ))}
              </span>
            </button>
          )}
        </div>
        {big && (
          <button
            type="button"
            className="mw-top mw-mode"
            data-tell="wand"
            aria-pressed={free}
            aria-label={free ? 'Spell the pictures' : 'Type my own words'}
            onClick={swap}
          >
            {free ? (
              <img src={`/art/things/${artOf(SPELLS[word] ? 'cat' : word)}.webp`} alt="" />
            ) : (
              <>
                <b className="mw-abc" aria-hidden="true">
                  abc
                </b>
                <b aria-hidden="true">My word</b>
              </>
            )}
          </button>
        )}
        <button type="button" className="mw-top mw-help" onClick={() => setHelp(true)} aria-label="What does each thing do?">
          <i aria-hidden="true">?</i>
          <b aria-hidden="true">Help</b>
        </button>
        <button
          type="button"
          className="mw-top"
          data-tell="sound"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
          <b aria-hidden="true">Sound</b>
        </button>
      </header>
      <main className="mw-stage" ref={host} onPointerDown={touch}>
        {broken && (
          <p className="mw-broken" role="alert">
            The magic picture cannot be drawn just now. Go back and try again.
          </p>
        )}
        <HandHint
          show={Boolean(shine) && !help}
          mode="tap"
          from={() => root.current?.querySelector(`.mw-key[data-letter="${shine}"]`)}
        />
      </main>
      <div className="mw-keys" data-tell="keys" role="group" aria-label="Letters">
        {big ? (
          ROWS.map((row, i) => (
            <div key={row[0]} className="mw-row">
              {free && i === 2 && (
                <button type="button" className="mw-key mw-rub" aria-label="Rub out" onClick={rub}>
                  <Delete aria-hidden="true" />
                </button>
              )}
              {row.map(Key)}
              {free && i === 2 && (
                <button
                  type="button"
                  className="mw-key mw-wand"
                  data-ready={text.length > 1 || undefined}
                  aria-label="Do the magic"
                  onClick={wave}
                >
                  <WandSparkles aria-hidden="true" />
                </button>
              )}
            </div>
          ))
        ) : (
          <div className="mw-row">{spare.map(Key)}</div>
        )}
      </div>
      {help && (
        <ShopHelp
          root={getRoot}
          say={say}
          tell={TELL}
          onClose={() => {
            setHelp(false);
            stop();
            hold(false);
          }}
        />
      )}
    </div>
  );
}
// Words, and after every few of them a trick with words.
function Turns(props) {
  const [trick, setTrick] = useState(() => isDue(readTricks(props.playerId))),
    [returned, setReturned] = useState(false),
    { onPhaseChange } = props;
  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  const next = useCallback(() => {
    // Even when there was no trick to be seen, it is not asked for again at once.
    const tricks = readTricks(props.playerId);
    if (isDue(tricks)) saveTricks(props.playerId, { ...tricks, words: 0 });
    setReturned(true);
    setTrick(false);
  }, [props.playerId]);
  if (!trick) return <Magic {...props} returned={returned} onTrick={() => setTrick(true)} />;
  return (
    <Suspense fallback={<div className="mw-game" />}>
      <WordTricks {...props} onNext={next} />
    </Suspense>
  );
}
export default function MagicWords(props) {
  return <Turns key={props.playerId} {...props} />;
}
