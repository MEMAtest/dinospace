import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import jungle from '../../../../assets/little/bg-dino.webp';
import { SHELF, getLetter, soundClip } from './letterData.js';
import { ROUND_LETTERS, choiceCount, choicesFor, meet, planSet, readSounds, writeSounds } from './firstSounds.js';
import { PRAISE, SAY } from './letterWords.js';
import useSayChain from './useSayChain.js';
import './firstSounds.css';

// Sound first where there is a clip; otherwise a word that starts the same way.
const soundOf = (item) => {
  const clip = soundClip(item.letter);
  return clip ? { sound: clip, wait: 260 } : item.example && { line: item.example.line, wait: 260 };
};

const receipt = (playerId) => `${playerId}-${Date.now()}`;
const newSet = (save) => {
  const seed = (Date.now() % 100000) + 1;
  return { seed, letters: planSet(save, seed), count: choiceCount(save), at: 0 };
};

const FirstSounds = ({ playerId, soundOn, onToggleSound, speak, cancelNarration, onBack, onCelebrate, onPhaseChange }) => {
  const [save, setSave] = useState(() => readSounds(playerId));
  const [set, setSet] = useState(() => newSet(save));
  const [found, setFound] = useState(false);
  const [wrong, setWrong] = useState({ letter: null, n: 0 });
  const [naming, setNaming] = useState(null);
  const [happy, setHappy] = useState(false);
  const [shelf, setShelf] = useState(false);
  const [open, setOpen] = useState(null);
  const { say, stop } = useSayChain({ speak, cancelNarration, soundOn });
  const timer = useRef(null), asked = useRef(false), saved = useRef(save), locked = useRef(false);

  const letter = set.letters[set.at];
  const item = getLetter(letter);
  const choices = choicesFor(letter, set.count, set.seed + set.at * 17);

  const keep = useCallback((next) => { saved.current = next; setSave(next); writeSounds(playerId, next); }, [playerId]);

  useEffect(() => { onPhaseChange?.('play'); }, [onPhaseChange]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // The question: the sound, then each picture says its name, then the sound again.
  const ask = useCallback((full) => {
    const now = getLetter(letter);
    const list = choicesFor(letter, set.count, set.seed + set.at * 17);
    const first = !asked.current;
    asked.current = true;
    say([
      { run: () => setNaming(null), wait: first ? 250 : 0 },
      soundOf(now),
      first && { line: SAY.same },
      ...(full ? list.map((id) => ({ run: () => setNaming(id), line: getLetter(id).line })) : []),
      full && { run: () => setNaming(null), wait: 0 },
      full && soundOf(now),
    ]);
  }, [letter, say, set.at, set.count, set.seed]);

  useEffect(() => {
    if (shelf || happy) return;
    ask(true);
  }, [ask, shelf, happy]);

  const advance = () => {
    locked.current = false;
    setFound(false);
    setNaming(null);
    setWrong({ letter: null, n: 0 });
    if (set.at + 1 < set.letters.length) { setSet({ ...set, at: set.at + 1 }); return; }
    const done = { ...saved.current, sets: saved.current.sets + 1 };
    keep(done);
    setHappy(true);
    say([{ line: PRAISE[done.sets % PRAISE.length] }]);
    onCelebrate?.('You found all the sounds!', 2, 0, undefined, { quiet: true, rewardToken: rewardClaimToken('firstletters', receipt(playerId)) });
  };

  const choose = (id) => {
    if (locked.current) return;
    if (id !== letter) {
      setNaming(null);
      setWrong((old) => ({ letter: id, n: old.n + 1 }));
      say([{ line: getLetter(id).line, wait: 300 }, soundOf(item)]);
      return;
    }
    locked.current = true;
    setFound(true);
    setNaming(null);
    keep(meet(saved.current, letter));
    say([{ line: item.line }, soundClip(letter) && soundOf(item)]);
    timer.current = setTimeout(advance, 2400);
  };

  const again = () => { setSet(newSet(saved.current)); setHappy(false); };

  const openShelf = () => {
    clearTimeout(timer.current);
    locked.current = false;
    setFound(false);
    setNaming(null);
    setOpen(null);
    setShelf(true);
    say([{ line: SAY.shelf }]);
  };
  const closeShelf = () => { stop(); setShelf(false); };
  const tell = (id) => {
    const now = getLetter(id);
    setOpen(id);
    keep(meet(saved.current, id));
    say([soundClip(id) && { sound: soundClip(id), wait: 320 }, { line: now.line }]);
  };
  const leave = () => { stop(); clearTimeout(timer.current); onBack?.(); };

  const shown = shelf && open ? getLetter(open) : null;

  return <div className="fs" data-shelf={shelf || undefined}>
    <img className="fs-scene" src={jungle} alt="" />
    <header className="fs-top">
      {shelf ? <button type="button" className="fs-round" onClick={closeShelf} aria-label="Back to the game"><ArrowLeft size={32} strokeWidth={3} /></button>
        : <GameBackButton onClick={leave} label="Back" />}
      {!shelf && <span className="fs-stars" role="img" aria-label={`Letter ${set.at + 1} of ${ROUND_LETTERS}`}>
        {set.letters.map((id, i) => <i key={id} data-on={i < set.at || (i === set.at && found) || happy || undefined}>★</i>)}
      </span>}
      <span className="fs-tools">
        <button type="button" className="fs-round" onClick={onToggleSound} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>{soundOn ? <Volume2 size={28} /> : <VolumeX size={28} />}</button>
        {!shelf && <button type="button" className="fs-round fs-abc" onClick={openShelf} aria-label="All the letters"><b aria-hidden="true">abc</b></button>}
      </span>
    </header>

    {shelf ? <main className="fs-shelf">
      <div className="fs-show" aria-live="polite">
        {shown ? <button type="button" key={shown.letter} className="fs-show-card" onClick={() => tell(shown.letter)} aria-label={`${shown.letter}, ${shown.name}`}>
          <b>{shown.letter}</b><span aria-hidden="true">{shown.emoji}</span>
        </button> : <span className="fs-point" aria-hidden="true">👇</span>}
      </div>
      <div className="fs-letters" role="group" aria-label="Letters">
        {SHELF.map((each) => <button key={each.letter} type="button" onClick={() => tell(each.letter)} aria-label={`Letter ${each.letter}`} aria-pressed={open === each.letter}>
          {each.letter}{each.letter in save.met && <i aria-hidden="true">★</i>}
        </button>)}
      </div>
    </main> : happy ? <main className="fs-happy">
      <div className="fs-parade">
        {set.letters.map((id, i) => <span key={id} style={{ animationDelay: `${i * 130}ms` }}><b>{id}</b><i aria-hidden="true">{getLetter(id).emoji}</i></span>)}
      </div>
      <button type="button" className="fs-go" data-keep-going="round" onClick={again} aria-label="More letters">▶</button>
    </main> : <main className="fs-play">
      <div className="fs-ask">
        <button type="button" key={letter} className="fs-letter" data-found={found || undefined} onClick={() => !found && ask(false)} aria-label={`Hear the letter ${letter} again`}>
          <b>{letter}</b><Volume2 aria-hidden="true" />
        </button>
        {!soundClip(letter) && item.example && <span className="fs-like" aria-hidden="true">{item.example.emoji}</span>}
      </div>
      <div className="fs-cards" data-count={choices.length} key={`${set.seed}-${set.at}`}>
        {choices.map((id) => {
          const each = getLetter(id);
          return <button key={id} type="button" className="fs-card" onClick={() => choose(id)} aria-label={each.name}
            data-right={(found && id === letter) || undefined} data-faded={(found && id !== letter) || undefined} data-naming={naming === id || undefined}
            data-hint={(!found && wrong.n > 0 && wrong.letter !== letter && choices.includes(wrong.letter) && id === letter) || undefined}>
            <span key={wrong.letter === id ? wrong.n : 0} data-wobble={wrong.letter === id || undefined} aria-hidden="true">{each.emoji}</span>
          </button>;
        })}
      </div>
    </main>}
  </div>;
};

export default FirstSounds;
