import { Suspense, useEffect, useState } from 'react';
import { Clapperboard, Pencil, Play } from 'lucide-react';
import { lazyGame } from '../../../lazyGame.js';
import { ANIMALS_IN } from '../../../data/animalNeeds.js';
import { pictureOf, readStories, shelfOf, titleOf } from './storyPlan.js';
import { PopUpCards } from '../popup/PopUpCards.jsx';
import { taleOf } from '../popup/popPlan.js';
import './storyStudio.css';

const Books = lazyGame(() => import('../StorybookStudio.jsx'));
const Movies = lazyGame(() => import('./StoryMovies.jsx'), ANIMALS_IN.StoryMovies);
const PopUps = lazyGame(() => import('../popup/PopUps.jsx'), ANIMALS_IN.PopUps);

const Scene = ({ story }) => (
  <span
    className="stories-focus-cover ss-scene"
    style={story.place ? { backgroundImage: `url(${pictureOf('place', story.place)})` } : undefined}
  >
    <img src={pictureOf('hero', story.hero, story.colour)} alt="" draggable={false} />
  </span>
);
// The first card on the shelf: a story of his own.
function MakeCard({ draft, onOpen }) {
  const begun = Boolean(draft.hero);
  return (
    <div className="stories-focus-book-card ss-make">
      <button
        type="button"
        className="stories-focus-book"
        onClick={() => onOpen()}
        aria-label={begun ? 'Carry on with your film' : 'Make a film'}
      >
        <Scene story={begun ? draft : { hero: 'dragon', colour: 'green', place: 'castle' }} />
        <i aria-hidden="true">{begun ? <Pencil /> : <Clapperboard />}</i>
        <span>
          <strong>{begun ? 'Carry on' : 'Make a film'}</strong>
        </span>
      </button>
    </div>
  );
}
const MyFilms = ({ films, onOpen }) =>
  films.length > 0 && (
    <>
      <h2 className="pick-book">My films</h2>
      <section className="stories-focus-library ss-films" aria-label="My films">
        {films.map(({ id, ...story }) => (
          <div className="stories-focus-book-card" key={id}>
            <button
              type="button"
              className="stories-focus-book"
              onClick={() => onOpen(id)}
              aria-label={`Watch ${titleOf(story)}`}
            >
              <Scene story={story} />
              <i aria-hidden="true">
                <Play />
              </i>
              <span>
                <strong>{titleOf(story)}</strong>
              </span>
            </button>
          </div>
        ))}
      </section>
    </>
  );

// Storybook Studio: books to read, pop-up books to play in, and films he makes himself.
export default function StoryStudio(props) {
  // `films` is null among the books; in the film studio it says which film to show first, if any.
  const [films, setFilms] = useState(null),
    open = (id) => {
      props.cancelNarration?.();
      props.playSfx?.('whoosh');
      setFilms({ watch: id ?? null });
    };
  // The pop-up book that is open.
  const [tale, setTale] = useState(null),
    openTale = (id) => {
      props.cancelNarration?.();
      props.playSfx?.('whoosh');
      setTale(id);
    };
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [films, tale]);
  if (tale)
    return (
      <Suspense fallback={null}>
        <PopUps {...props} key={tale} tale={taleOf(tale)} onBack={() => setTale(null)} />
      </Suspense>
    );
  if (films)
    return (
      <Suspense fallback={null}>
        <Movies {...props} watch={films.watch} onLeave={props.onBack} onBack={() => setFilms(null)} />
      </Suspense>
    );
  const save = readStories(props.playerId);
  return (
    <Suspense fallback={null}>
      <Books
        {...props}
        makeCard={<MakeCard draft={save.draft} onOpen={open} />}
        popUps={<PopUpCards playerId={props.playerId} onOpen={openTale} />}
        myFilms={<MyFilms films={shelfOf(save)} onOpen={open} />}
      />
    </Suspense>
  );
}
