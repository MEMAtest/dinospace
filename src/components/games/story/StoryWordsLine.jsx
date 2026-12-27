import { Clapperboard } from 'lucide-react';
import { sentence } from './storyPlan.js';
import { SLOT_WORD, wordsIn } from './storyWords.js';

// His sentence, in big letters. Gaps wait for his words; a word he picked can
// be tapped and changed; and the full stop is the button that starts the film.
export default function StoryWordsLine({ pageId, story, slot, typed, lit = -1, writing, onSlot, onStop, ready }) {
  const parts = sentence(pageId, story).reduce(
    (all, one) => {
      const from = all.count;
      return { count: from + Math.max(1, wordsIn(one.text).length), list: [...all.list, { ...one, from }] };
    },
    { count: 0, list: [] },
  ).list;
  // Once it is written, the full stop sits right after the last word.
  const dot = !onStop && !/[!?]$/.test(parts.at(-1)?.text ?? '');
  return (
    <p
      className="sm-line"
      data-tell="words"
      data-own={pageId === 'own' || undefined}
      data-long={(pageId === 'own' && (story.own?.length ?? 0) > 36) || undefined}
      data-dot={dot || undefined}
    >
      {parts.map((one, i) => {
        const lights = wordsIn(one.text).map((word, j) => (
          <span key={j} data-lit={lit === one.from + j || undefined}>
            {word}
          </span>
        ));
        if (one.slot === 'own')
          return (
            <span key={i} className="sm-magic">
              {lights}
            </span>
          );
        if (!one.slot || !onSlot) return <span key={i}>{one.text ? lights : <i className="sm-hole" />}</span>;
        const open = slot === one.slot;
        return (
          <button
            key={i}
            type="button"
            className="sm-chip"
            data-slot={one.slot}
            data-open={open || undefined}
            data-empty={!one.id || undefined}
            aria-label={one.id ? `${one.text}. Change it` : `${SLOT_WORD[one.slot]}. Not chosen yet`}
            onClick={() => onSlot(one.slot)}
          >
            {open && typed ? (
              <span className="sm-typed">
                {[...typed.word].map((letter, j) => (
                  <b key={j} data-on={j < typed.at || undefined} data-next={j === typed.at || undefined}>
                    {j < typed.at || typed.show ? letter : ''}
                  </b>
                ))}
              </span>
            ) : one.id ? (
              lights
            ) : (
              <i className="sm-hole" />
            )}
          </button>
        );
      })}
      {writing && <i className="sm-caret" aria-hidden="true" />}
      {onStop && (
        <button
          type="button"
          className="sm-stop"
          data-tell="action"
          disabled={!ready}
          data-ready={ready || undefined}
          aria-label="Full stop. Action!"
          onClick={onStop}
        >
          <i aria-hidden="true" />
          <Clapperboard aria-hidden="true" />
        </button>
      )}
    </p>
  );
}
