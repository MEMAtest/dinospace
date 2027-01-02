import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Film, Pencil, Play, Plus, Square, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import HandHint from '../../little/HandHint.jsx';
import ShopHelp from '../../little/games/shop/ShopHelp.jsx';
import { stopGuide } from '../../../data/guideVoice.js';
import { keepVoices } from '../../../data/keepVoices.js';
import { soundClip } from '../../little/games/letters/letterData.js';
import { ROWS } from '../magicwords/magicPlan.js';
import { useCrew } from '../worldquest/useCrew.js';
import { choicesFor, isPageDone, ownWords, pictureOf, stepsFor, titleOf, wordOf } from './storyPlan.js';
import { GUIDE_SAYS, SAY, TELL } from './storyWords.js';
import { createStoryWorld } from './storyWorld.js';
import { useNarrator } from './useNarrator.js';
import { useStory } from './useStory.js';
import StoryWordsLine from './StoryWordsLine.jsx';
import FilmShelf from './FilmShelf.jsx';
import { Letters, OwnPage, Tiles } from './StoryTray.jsx';

const WritingDesk = lazy(() => import('../../../rehearsal/DigitalSkillGame.jsx').then((m) => ({ default: m.WritingDeskGame })));
// The little picture for each page on the strip of film.
const FRAME = { who: 'hero', where: 'place', can: 'verb', met: 'friend', oh: 'trouble', end: 'ending' };

function Studio(props) {
  const {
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
    onDesk,
    watch,
  } = props;
  const big = Boolean(bigKid),
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const root = useRef(null),
    host = useRef(null),
    world = useRef(null),
    voice = useRef(null),
    [help, setHelp] = useState(false),
    [broken, setBroken] = useState(false),
    [idle, setIdle] = useState(false);
  const crew = useCrew(soundOn),
    narrator = useNarrator(soundOn);

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(GUIDE_SAYS, ROWS.flat().map(soundClip)), []);
  // The film set opens before the story does, so the first page finds it ready.
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'sm-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createStoryWorld(canvas, { reduced, onLost: () => setBroken(true) });
      world.current = made;
    } catch (error) {
      console.warn('Story Movies needs 3D pictures', error);
      canvas.remove();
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
  const letterSound = (letter) => {
    // He is typing already: the guide stops talking, so that the letter can be heard.
    crew.stop();
    stopGuide();
    voice.current?.pause();
    const clip = soundOn && soundClip(letter);
    if (!clip) {
      playSfx?.('pop');
      return;
    }
    voice.current = new Audio(clip);
    voice.current.play().catch(() => {});
  };
  const s = useStory({ playerId, big, world, crew, narrator, playSfx, letterSound, onCelebrate, onGameEvent, watch });
  const { mode, pageId, slot, spell, story, scene, full } = s,
    writing = mode === 'write',
    own = pageId === 'own' && writing,
    lineId = writing || mode === 'act' ? pageId : scene;

  // If he stops for a while, a hand shows the next thing to press.
  useEffect(() => {
    const job = setTimeout(() => setIdle(true), big ? 9000 : 5000);
    return () => {
      clearTimeout(job);
      setIdle(false);
    };
  }, [big, full, mode, slot, spell]);
  const want = spell && !spell.done ? wordOf(spell.id).toLowerCase()[spell.typed] : null,
    shine = want && (spell.slips >= 2 || idle) ? want : null;
  const getRoot = useCallback(() => root.current, []);
  const pointAt = () => {
    const find = (what) => root.current?.querySelector(what);
    if (mode === 'ready') return find('.sm-play');
    if (full) return find('.sm-stop');
    return shine ? find(`.sm-keys [data-key="${shine}"]`) : find('.sm-tile');
  };
  const keys = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat || s.shelf || help) return;
    const { key } = event;
    if (/^[a-z]$/i.test(key)) s.type(key.toLowerCase());
    else if (own && (key === 'Backspace' || key === ' ' || key === '!' || key === '?')) {
      event.preventDefault();
      s.type(key === 'Backspace' ? 'back' : key);
    } else if (own && key === 'Enter' && event.target.tagName !== 'BUTTON') s.action();
  };
  // Keys count wherever the focus is: the button he pressed last may be gone by now.
  const typing = useRef(keys);
  useEffect(() => {
    typing.current = keys;
  });
  useEffect(() => {
    const press = (event) => typing.current(event);
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, []);
  const steps = stepsFor(big, story);
  // The second tap of a double tap must not press whatever has just appeared under the finger.
  const steady = useSteadyTaps([mode, s.shelf, s.crammed, help, own, slot, Boolean(spell)].join());

  return (
    <div
      ref={root}
      className="sm-game"
      data-board-focus=""
      data-mode={mode}
      data-page={lineId}
      data-little={!big || undefined}
      data-typing={own || Boolean(spell) || undefined}
      onPointerDownCapture={steady.onPointerDownCapture}
      onClickCapture={steady.onClickCapture}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={onBack} />
        <h1 className="sr-only">Story Movies</h1>
        <ol className="sm-strip" aria-label="Pages of your story">
          {steps.map((id) => {
            const done = id === 'own' ? Boolean(story.own?.trim()) : isPageDone(id, story),
              here = lineId === id,
              pic = FRAME[id] && story[FRAME[id]],
              // A page can be opened when everything before it is written.
              ready = writing && steps.slice(0, steps.indexOf(id)).every((one) => isPageDone(one, story));
            return (
              <li key={id}>
                <button
                  type="button"
                  data-done={done || undefined}
                  aria-current={here ? 'step' : undefined}
                  aria-label={`Page ${steps.indexOf(id) + 1}`}
                  disabled={!ready || here}
                  onClick={() => s.open(id)}
                >
                  {pic ? (
                    <img src={pictureOf(FRAME[id], pic, story.colour)} alt="" draggable={false} />
                  ) : (
                    <b>{id === 'own' ? 'abc' : steps.indexOf(id) + 1}</b>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          className="sm-top sm-shelf"
          data-tell="shelf"
          aria-label="My films"
          onClick={() => s.showShelf(true)}
        >
          <Film aria-hidden="true" />
          <b aria-hidden="true">My films</b>
        </button>
        <button
          type="button"
          className="sm-top sm-help"
          aria-label="What does each thing do?"
          onClick={() => {
            s.rest();
            setHelp(true);
          }}
        >
          <i aria-hidden="true">?</i>
          <b aria-hidden="true">Help</b>
        </button>
        <button
          type="button"
          className="sm-top"
          data-tell="sound"
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
        >
          {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
          <b aria-hidden="true">Sound</b>
        </button>
      </header>
      <main
        ref={host}
        className="sm-stage"
        onPointerDown={(event) => {
          if (writing && world.current?.tap(event.clientX, event.clientY)) playSfx?.('pop');
        }}
      >
        {broken && (
          <p className="sm-broken" role="alert">
            The film set cannot be drawn just now. You can still write your story.
          </p>
        )}
        {mode === 'film' && <i key={scene} className="sm-fade" aria-hidden="true" />}
        <div className="sm-curtain" data-shut={(!writing && mode !== 'act' && ['title', 'over'].includes(scene)) || undefined}>
          <i aria-hidden="true" />
          <i aria-hidden="true" />
          {!writing && mode !== 'act' && (
            <p className="sm-title" data-over={scene === 'over' || undefined}>
              {scene === 'over' ? 'The End' : titleOf(story)}
            </p>
          )}
        </div>
        {mode === 'ready' && (
          <button type="button" className="sm-play" aria-label="Play my film" onClick={() => s.play(s.film)}>
            <Play aria-hidden="true" />
          </button>
        )}
        {mode === 'film' && (
          <button type="button" className="sm-cut" aria-label="Stop the film" onClick={s.cut}>
            <Square aria-hidden="true" />
          </button>
        )}
      </main>
      <section className="sm-desk" aria-label="Your story">
        {mode !== 'ready' && !['title', 'over'].includes(lineId) && (
          <StoryWordsLine
            key={lineId}
            pageId={lineId}
            story={story}
            slot={slot}
            lit={narrator.at}
            writing={own}
            typed={spell && { slot: spell.slot, word: wordOf(spell.id), at: spell.typed, show: spell.show }}
            onSlot={writing && !own ? s.tapSlot : undefined}
            onStop={writing ? s.action : undefined}
            ready={full}
          />
        )}
        {writing && !own && spell && (
          <Letters keys={spell.keys} want={shine} dim={spell.slips === 1} wrong={s.wrong} onKey={s.type} />
        )}
        {writing && !own && !spell && slot && (
          <Tiles
            key={slot}
            slot={slot}
            list={choicesFor(slot, big, story, s.save.made)}
            now={story[slot]}
            hero={story.hero}
            colour={story.colour}
            onPick={s.pick}
          />
        )}
        {own && <OwnPage text={story.own ?? ''} parts={ownWords(story.own ?? '')} onKey={s.type} onSkip={s.skipOwn} />}
        {mode === 'ready' && (
          <div className="sm-next">
            {/* A story he has not finished waits here for him; it is never lost to one tap. */}
            <button type="button" onClick={() => (s.started ? s.open(s.save.draft.page) : s.newFilm())}>
              {s.started ? <Pencil aria-hidden="true" /> : <Plus aria-hidden="true" />}
              {s.started ? 'Carry on' : 'New film'}
            </button>
            <button type="button" onClick={() => s.showShelf(true)}>
              <Film aria-hidden="true" />
              My films
            </button>
          </div>
        )}
      </section>
      <HandHint
        show={(idle || Boolean(shine)) && !help && !s.shelf && !own && mode !== 'act' && mode !== 'film'}
        mode="tap"
        from={pointAt}
      />
      {s.shelf && (
        <FilmShelf
          save={s.save}
          onNew={s.newFilm}
          onCarryOn={() => s.open(s.save.draft.page)}
          onOpen={s.play}
          onBin={s.bin}
          crammed={s.crammed}
          onArm={(what) => crew.say(what === 'new' ? SAY.unfinished : SAY.sure)}
          onDesk={big ? onDesk : undefined}
          onClose={() => s.showShelf(false)}
        />
      )}
      {help && <ShopHelp root={getRoot} say={crew.say} tell={TELL} onClose={() => setHelp(false)} />}
      <span className="sr-only" aria-live="polite">
        {crew.line}
      </span>
    </div>
  );
}

// The old writing desk stays open to him, with everything he wrote there. Its Back is the
// app's own, so unsaved writing is still asked about.
export default function StoryMovies(props) {
  const [desk, setDesk] = useState(false);
  if (desk)
    return (
      <div className="sm-room">
        <nav className="game-back-bar shared-game-exit" aria-label="Game navigation">
          <GameBackButton onClick={props.onLeave ?? props.onBack} />
          <span className="exit-title">My Writing Desk</span>
        </nav>
        <Suspense fallback={null}>
          <WritingDesk {...props} />
        </Suspense>
      </div>
    );
  return <Studio key={props.playerId} {...props} onDesk={() => setDesk(true)} />;
}
