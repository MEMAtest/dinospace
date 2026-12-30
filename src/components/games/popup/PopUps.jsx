// The pop-up book screen: the book on its table, the words underneath, and what he can do next.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Shuffle, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { useWholeTaps } from '../../shared/useWholeTaps.js';
import HandHint from '../../little/HandHint.jsx';
import ShopHelp from '../../little/games/shop/ShopHelp.jsx';
import { keepVoices } from '../../../data/keepVoices.js';
import { useCrew } from '../worldquest/useCrew.js';
import { useNarrator } from '../story/useNarrator.js';
import { wordsIn } from '../story/storyWords.js';
import { bookOf, endsOf, micePages, readShelf, targetsOf } from './popPlan.js';
import { COUNT, SAY, TELL, taleLines } from './popWords.js';
import { createPopWorld } from './popWorld.js';
import { useCalmTaps } from './useCalmTaps.js';
import { usePopUp } from './usePopUp.js';
import './popUps.css';

// Every word lights up as it is read.
function Words({ list, at }) {
  let n = 0;
  return list.map((line, i) => (
    <span key={i} className="pu-line">
      {wordsIn(line).map((word) => {
        const mine = n;
        n += 1;
        return (
          <span key={mine} data-lit={at === mine || undefined}>
            {word}
          </span>
        );
      })}
    </span>
  ));
}
const Star = ({ on }) => (
  <svg viewBox="0 0 48 48" data-on={on || undefined} aria-hidden="true">
    <path d="M24 3 L30 17 L45 18.5 L33.5 28.5 L37 43.5 L24 35.5 L11 43.5 L14.5 28.5 L3 18.5 L18 17 Z" />
  </svg>
);
export const Stars = ({ n, of }) => (
  <span className="pu-stars" role="img" aria-label={`${n} of ${of} endings found`}>
    {Array.from({ length: of }, (_, i) => (
      <Star key={i} on={i < n} />
    ))}
  </span>
);

export default function PopUps({
  tale,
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
}) {
  const reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const root = useRef(null),
    host = useRef(null),
    mark = useRef(null),
    world = useRef(null),
    noise = useRef(playSfx),
    rubbing = useRef(null),
    [shelf, setShelf] = useState(() => readShelf(playerId)),
    [pics, setPics] = useState({}),
    [broken, setBroken] = useState(false),
    [help, setHelp] = useState(false),
    [idle, setIdle] = useState(false);
  const crew = useCrew(soundOn),
    narrator = useNarrator(soundOn),
    book = usePopUp({ tale, playerId, shelf, setShelf, world, narrator, playSfx, onCelebrate, onGameEvent }),
    { page, part, job, ready, turned } = book,
    { ends, mice } = bookOf(shelf, tale.id),
    all = endsOf(tale),
    over = Boolean(page.end) && ready;
  useEffect(() => {
    noise.current = playSfx;
  });
  useEffect(() => onPhaseChange?.('play'), [onPhaseChange]);
  useEffect(() => keepVoices([...taleLines(tale), ...COUNT, ...Object.values(SAY)]), [tale]);

  const open = useRef(null);
  useEffect(() => {
    open.current = book;
  });
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'pu-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createPopWorld(canvas, {
        reduced,
        paint: tale.cover.paint,
        who: tale.who,
        sfx: (name) => noise.current?.(name),
        onLost: () => setBroken(true),
      });
      made.pages((id) => tale.pages[id]);
      world.current = made;
      canvas.world = made;
    } catch (error) {
      console.warn('The pop-up books need 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
    }
    // The first page opens as soon as the book lies on the table.
    const { stop } = open.current,
      begin = setTimeout(() => {
        open.current.show(open.current.way);
        // Pictures for the choices that have none of their own.
        const wanted = Object.values(tale.pages).flatMap(({ ask }) =>
          (ask ?? []).map(({ pic }) => pic).filter((pic) => pic[0] === '*'),
        );
        if (made) setPics(Object.fromEntries(wanted.map((pic) => [pic, made.picture(pic.slice(1))])));
      }, 60);
    return () => {
      clearTimeout(begin);
      stop();
      world.current = null;
      made?.dispose();
      canvas.remove();
    };
  }, [reduced, tale]);

  // If he stops for a while, a hand shows the next thing to touch.
  useEffect(() => {
    const timer = setTimeout(() => setIdle(true), bigKid ? 8000 : 5000);
    return () => {
      clearTimeout(timer);
      setIdle(false);
    };
  }, [bigKid, job, part, ready, turned]);
  const pointAt = () => {
    if (part === 'job') {
      const [key] = targetsOf(page.job, job),
        at = key && world.current?.where(key),
        box = host.current?.getBoundingClientRect();
      if (!at || !box || !mark.current) return null;
      mark.current.style.translate = `${at.x}px ${at.y}px`;
      return mark.current;
    }
    return ready ? root.current?.querySelector('.pu-pick, .pu-next') : null;
  };

  const local = (x, y) => {
      const box = host.current.getBoundingClientRect();
      return [x - box.left, y - box.top];
    },
    taps = useWholeTaps(turned, (x, y) => {
      const key = world.current?.pick(...local(x, y));
      if (key) book.tap(key);
    });
  const rub = (event) => {
    const was = rubbing.current;
    if (!was || was.id !== event.pointerId) return;
    const far = Math.hypot(event.clientX - was.x, event.clientY - was.y);
    if (far < 26) return;
    rubbing.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    const key = world.current?.pick(...local(event.clientX, event.clientY));
    if (key) book.rub(key, far / (Math.min(window.innerWidth, window.innerHeight) * 2.2));
  };
  const steady = useSteadyTaps([turned, over, help].join()),
    calm = useCalmTaps([turned, ready].join()),
    getRoot = useCallback(() => root.current, []);
  const line = part === 'job' ? [page.job.line] : part === 'then' ? [page.then] : page.words,
    // While the choices are being named, their pictures light up instead.
    at = part === 'ask' || !book.follow ? -1 : narrator.at;
  const closeHelp = () => {
      setHelp(false);
      book.wake();
    },
    quiet = () => {
      cancelNarration?.();
      onToggleSound?.();
    };
  return (
    <div
      ref={root}
      className="pu-game"
      data-board-focus=""
      data-page={book.id}
      data-part={part}
      data-little={!bigKid || undefined}
      onPointerDownCapture={(event) => {
        calm.down(event);
        steady.onPointerDownCapture(event);
      }}
      onClickCapture={steady.onClickCapture}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={onBack} label="Back to books" />
        <h1 className="pu-title">{tale.title}</h1>
        <span className="pu-mice" data-tell="mice" key={mice.length} data-some={mice.length > 0 || undefined}>
          <img src="/art/things/mouse.webp" alt="" draggable={false} />
          <b>
            <span className="sr-only">Mice found: </span>
            {mice.length}/{micePages(tale).length}
          </b>
        </span>
        <button
          type="button"
          className="pu-top pu-help"
          aria-label="What does each thing do?"
          onClick={() => {
            book.wait();
            setHelp(true);
          }}
        >
          <i aria-hidden="true">?</i>
        </button>
        <button
          type="button"
          className="pu-top"
          data-tell="sound"
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
          onClick={quiet}
        >
          {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
        </button>
      </header>
      <main
        ref={host}
        className="pu-stage"
        {...taps}
        onPointerDown={(event) => {
          taps.onPointerDown(event);
          rubbing.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        }}
        onPointerMove={rub}
        onPointerUp={(event) => {
          taps.onPointerUp(event);
          rubbing.current = null;
        }}
        onPointerCancel={(event) => {
          taps.onPointerCancel(event);
          rubbing.current = null;
        }}
      >
        <i ref={mark} className="pu-mark" aria-hidden="true" />
        {broken && (
          <p className="pu-broken" role="alert">
            The book cannot stand up just now. You can still read the story.
          </p>
        )}
        {page.job?.many && part === 'job' && (
          <span className="pu-dots" aria-hidden="true">
            {Array.from({ length: page.job.many }, (_, i) => (
              <i key={i} data-on={i < job.n || undefined} />
            ))}
          </span>
        )}
        {page.job?.rub && part === 'job' && (
          <span className="pu-bar" aria-hidden="true">
            <i style={{ width: `${Math.round(job.rub * 100)}%` }} />
          </span>
        )}
      </main>
      <section className="pu-desk" aria-label="The story" data-asking={(ready && Boolean(page.ask)) || undefined}>
        {book.way.length > 1 && !over ? (
          <button type="button" className="pu-back" aria-label="Page before" onClick={book.back}>
            <ArrowLeft aria-hidden="true" />
          </button>
        ) : (
          <i className="pu-gap" aria-hidden="true" />
        )}
        <div className="pu-mid">
          <button
            type="button"
            className="pu-words"
            data-tell="words"
            aria-label={`Hear it again: ${line.join(' ')}`}
            onClick={book.hear}
          >
            <Words list={line} at={at} />
          </button>
          {ready && page.ask && (
            <div className="pu-picks" data-tell="picks" role="group" aria-label="What happens next?">
              {page.ask.map(({ to, word, pic }, i) => (
                <button
                  key={to}
                  type="button"
                  className="pu-pick"
                  data-lit={book.lit === i || undefined}
                  onClick={(event) => calm.ok(event) && book.pick(to)}
                >
                  {pic[0] === '*' ? (
                    pics[pic] ? (
                      <img src={pics[pic]} alt="" draggable={false} />
                    ) : (
                      <i aria-hidden="true" />
                    )
                  ) : (
                    <img
                      src={pic[0] === '@' ? `/art/things/${pic.slice(1)}.webp` : `/art/story/${pic}.webp`}
                      alt=""
                      draggable={false}
                    />
                  )}
                  <b>{word}</b>
                </button>
              ))}
            </div>
          )}
          {over && (
            <div className="pu-over">
              <Stars n={ends.length} of={all.length} />
              <button type="button" className="pu-again" onClick={book.again}>
                <Shuffle aria-hidden="true" />
                {ends.length < all.length ? 'Another ending' : 'Read again'}
              </button>
              <button type="button" className="pu-books" onClick={onBack}>
                <BookOpen aria-hidden="true" />
                Books
              </button>
            </div>
          )}
        </div>
        {ready && page.next ? (
          <button type="button" className="pu-next" data-tell="next" aria-label="Next page" onClick={book.next}>
            <ArrowRight aria-hidden="true" />
          </button>
        ) : (
          <i className="pu-gap" aria-hidden="true" />
        )}
      </section>
      <HandHint show={idle && !help && !over} mode="tap" from={pointAt} />
      {help && <ShopHelp root={getRoot} say={crew.say} tell={TELL} onClose={closeHelp} />}
      <span className="sr-only" aria-live="polite">
        {crew.line}
      </span>
    </div>
  );
}
