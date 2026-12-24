import { useState } from 'react';
import { KEEP, MISSIONS, PLACE_IDS, missionsIn, FINDS } from './questPlan.js';
import { PLACE_WORDS, SAY, TALK, TELL, WORD } from './questWords.js';
import { Icon } from './QuestIcons.jsx';

const Shut = ({ onClose }) => <button type="button" className="wq-shut" onClick={onClose} aria-label="Close">✕</button>;

// Every mission is a stamp. Tapping a stamp plays that mission again.
export function Passport({ save, pictures, onPick, onLocked, onClose }) {
  return <div className="wq-book is-passport" role="dialog" aria-label={TELL.passport.word}>
    <Shut onClose={onClose} />
    <div className="wq-pages">{PLACE_IDS.map((place) => { const all = missionsIn(place), next = all.find(({ id }) => !save.done[id]); return <section key={place} data-place={place} aria-label={PLACE_WORDS[place].word}>
      <h2>{PLACE_WORDS[place].word}</h2>
      <div className="wq-stamps">{all.map(({ id }, i) => { const got = save.done[id], open = got || id === next?.id; return <button key={id} type="button" data-got={got ? '' : undefined} data-next={!got && open ? '' : undefined} style={{ '--turn': `${[-7, 5, -3, 8, -5][i]}deg` }} aria-label={`${TALK[id].title}${got ? ', done' : open ? ', next' : ', not yet'}`}
        onClick={() => (open ? onPick(id) : onLocked())}>{open ? <img src={pictures[KEEP[id]]} alt="" /> : <Icon id="lock" />}</button>; })}</div>
    </section>; })}</div>
  </div>;
}

// Shelves of what he has found. Each one tells its fact.
export function Museum({ save, pictures, say, onClose }) {
  const [at, setAt] = useState(null);
  const tap = (id) => { setAt(id); say(save.done[id] ? TALK[id].facts[0] : SAY.empty); };
  return <div className="wq-book is-museum" role="dialog" aria-label={TELL.museum.word}>
    <Shut onClose={onClose} />
    <div className="wq-shelves">{PLACE_IDS.map((place) => <div key={place} className="wq-shelf" data-place={place}>{missionsIn(place).map(({ id }) => <button key={id} type="button" data-got={save.done[id] ? '' : undefined} data-on={at === id || undefined} onClick={() => tap(id)} aria-label={save.done[id] ? WORD[KEEP[id]] : 'Not found yet'}>
      <img src={pictures[KEEP[id]]} alt="" /><b aria-hidden="true">{save.done[id] ? WORD[KEEP[id]] : '?'}</b></button>)}</div>)}</div>
    {at && save.done[at] && <p className="wq-fact" aria-live="polite">{TALK[at].facts[0]}</p>}
  </div>;
}

// Mission complete: three things he found out, then the stamp.
export function Report({ id, pictures, told, stamped, onHear, onNext }) {
  const { place } = MISSIONS[id];
  return <div className="wq-report" data-place={place} role="dialog" aria-label={`${TALK[id].title}: what we found out`}>
    <div className="wq-finds">{FINDS[id].map((pic, i) => <button key={i} type="button" data-on={i <= told || undefined} data-now={i === told && !stamped ? '' : undefined} disabled={i > told} onClick={() => onHear(i)} aria-label={TALK[id].facts[i]}><img src={pictures[pic]} alt="" /><span>{i <= told ? TALK[id].facts[i] : ''}</span></button>)}</div>
    {stamped && <div className="wq-stamped" aria-hidden="true"><img src={pictures[KEEP[id]]} alt="" /></div>}
    {stamped && <button type="button" className="wq-go" data-keep-going="" onClick={onNext} aria-label="Back to the globe"><Icon id="globe" /><Icon id="next" /></button>}
  </div>;
}
