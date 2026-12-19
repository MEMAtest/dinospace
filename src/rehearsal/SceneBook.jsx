import { useEffect, useRef, useState } from 'react';
import friends from '../assets/game-scenes/pip-friends.webp';
import places from '../assets/game-scenes/pip-worlds.webp';
import explorer from '../assets/landing/amari-astronaut-robot.png';
import {
  actions,
  freshPage,
  heroes,
  loadScenes,
  locations,
  pageLimit,
  sentence,
  storeScenes,
  storyLine,
} from './sceneBook.js';

const backdrop = (src, i) => ({
  backgroundImage: 'url("' + src + '")',
  backgroundPosition: (i % 2 ? 'right' : 'left') + (i > 1 ? ' bottom' : ' top'),
});
const icons = ['🏃', '📖', '🚀'];
function Friend({ hero }) {
  return hero === 0 ? (
    <img alt="" src={explorer} draggable="false" />
  ) : (
    <span className="scene-sprite" style={backdrop(friends, hero === 1 ? 1 : 0)} />
  );
}
function Scene({ page }) {
  return (
    <div className="scene-land" style={backdrop(places, page.place)} aria-hidden="true">
      <div key={page.hero + '-' + page.action} className={'scene-cast scene-motion-' + page.action}>
        <Friend hero={page.hero} />
        <b>{icons[page.action]}</b>
      </div>
    </div>
  );
}
export default function SceneBook({
  player,
  openProjects,
  openCards,
  projectsLabel = 'Writing projects',
  soundOn = true,
  onToggleSound,
  registerDirty,
  onPhaseChange,
}) {
  const [book, setBook] = useState(() => loadScenes(player));
  const [at, setAt] = useState(0);
  const [reader, setReader] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [notice, setNotice] = useState('');
  const [quiet, setQuiet] = useState(false);
  const active = useRef(null);
  const muted = !soundOn || quiet;
  const { pages } = book;
  const page = pages[at];
  const status = book.blocked
    ? 'Cannot open your saved story. It is safe to try again later.'
    : book.failed
      ? 'Not saved. Keep this page open.'
      : book.raw
        ? 'Saved on this device'
        : 'Pick pictures to make a sentence';
  function stop() {
    if (active.current) {
      active.current = null;
      window.speechSynthesis?.cancel();
    }
    setPlaying(false);
  }
  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => {
    const unsubscribe = registerDirty?.(() => Boolean(book.failed));
    return () => {
      if (unsubscribe) unsubscribe();
      else registerDirty?.(null);
    };
  }, [registerDirty, book.failed]);
  useEffect(() => {
    return () => {
      if (active.current) {
        active.current = null;
        window.speechSynthesis?.cancel();
      }
    };
  }, [muted]);
  function read(index, all) {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setNotice('Read aloud is unavailable on this device.');
      return;
    }
    const line = new SpeechSynthesisUtterance(storyLine(pages[index]));
    line.lang = 'en-GB';
    line.rate = 0.86;
    active.current = line;
    setPlaying(true);
    line.onend = () => {
      if (active.current !== line) return;
      active.current = null;
      if (all && index + 1 < pages.length) {
        setAt(index + 1);
        read(index + 1, true);
      } else setPlaying(false);
    };
    line.onerror = () => {
      if (active.current !== line) return;
      active.current = null;
      setPlaying(false);
      setNotice('Voice unavailable. You can still turn the pages.');
    };
    window.speechSynthesis.speak(line);
  }
  function save(next) {
    stop();
    if (book.blocked) return;
    const raw = storeScenes(player, next, book.raw);
    setBook({ pages: next, raw: raw ?? book.raw, failed: raw === null });
  }
  const edit = (change) => save(pages.map((p, i) => (i === at ? { ...p, ...change } : p)));
  const turn = (index) => {
    stop();
    setAt(index);
  };
  const add = () => {
    save([...pages, freshPage(pages.length)]);
    setAt(pages.length);
  };
  const choices = [
    ['hero', 'Who?', heroes, (i) => <Friend hero={i} />],
    ['place', 'Where?', locations, (i) => <span className="scene-sprite" style={backdrop(places, i)} />],
    ['action', 'Doing what?', actions.map((a) => a[0]), (i) => icons[i]],
  ];
  return (
    <section className="scene-studio" data-writing-screen="story" data-reading={reader} aria-label="Story Studio">
      <header>
        <button
          disabled={book.failed}
          onClick={
            reader
              ? () => {
                  stop();
                  setReader(false);
                }
              : openProjects
          }
        >
          {reader ? 'Edit story' : projectsLabel}
        </button>
        <h1>
          {openCards ? <button disabled={book.failed} onClick={openCards}>Postcards</button> : <>Story <em>Studio</em></>}
        </h1>
        <button
          aria-label={muted ? 'Sound on' : 'Mute story'}
          onClick={() => {
            stop();
            if (onToggleSound) onToggleSound();
            else setQuiet(!quiet);
          }}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      </header>
      <div className="scene-layout">
        <div className="scene-spread">
          <div className="scene-book">
            <Scene page={page} />
            {at > 0 && (
              <button aria-label="Previous page" onClick={() => turn(at - 1)}>
                ‹
              </button>
            )}
            {at + 1 < pages.length && (
              <button aria-label="Next page" onClick={() => turn(at + 1)}>
                ›
              </button>
            )}
          </div>
          <nav aria-label="Story pages">
            {pages.map((p, i) => (
              <button
                key={i}
                aria-label={'Page ' + (i + 1)}
                aria-current={at === i ? 'page' : undefined}
                onClick={() => turn(i)}
              >
                <Scene page={p} />
                <b>{i + 1}</b>
              </button>
            ))}
            {!reader && pages.length < pageLimit && (
              <button disabled={book.blocked} aria-label="Add page" onClick={add}>
                ＋
              </button>
            )}
          </nav>
        </div>
        <div className="scene-work">
          {!reader && (
            <div className="scene-choices">
              {choices.map(([field, title, labels, picture]) => (
                <fieldset key={field} disabled={book.blocked}>
                  <legend>{title}</legend>
                  {labels.map((label, i) => (
                    <button
                      key={i}
                      aria-label={label}
                      title={label}
                      aria-pressed={page[field] === i}
                      onClick={() => edit({ [field]: i })}
                    >
                      {picture(i)}
                    </button>
                  ))}
                </fieldset>
              ))}
            </div>
          )}
          {reader ? (
            <p className="scene-text">{storyLine(page)}</p>
          ) : (
            <>
              <div className="scene-line" aria-live="polite">
                {sentence(page).map((word, i) => (
                  <span key={i}>
                    {word}
                    {i === 2 ? '.' : ''}
                  </span>
                ))}
              </div>
              <input
                aria-label="Write your own sentence"
                maxLength={180}
                disabled={book.blocked}
                value={page.words}
                onChange={(e) => edit({ words: e.target.value })}
                placeholder="Or write your own sentence here…"
              />
            </>
          )}
          <small role="status">
            {notice || status}
            {book.failed && <button onClick={() => save(pages)}>Retry save</button>}
          </small>
          <div className="scene-actions">
            <button
              disabled={muted}
              onClick={() => {
                setNotice('');
                if (playing) stop();
                else read(at, reader);
              }}
            >
              {playing ? 'Stop' : muted ? 'Sound off' : '🔊 Read aloud'}
            </button>
            <button
              className="scene-read"
              onClick={() => {
                stop();
                if (!reader) {
                  setReader(true);
                  setAt(0);
                  if (!muted) read(0, true);
                } else if (at + 1 < pages.length) setAt(at + 1);
                else setReader(false);
              }}
            >
              {!reader ? '▶ Read my story' : at + 1 < pages.length ? 'Next page →' : 'Edit my story'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
