import { useMemo, useState } from 'react';
import { ArrowLeft, Send } from 'lucide-react';
import { PLAYERS } from '../../data/players.js';
import { howItGoes, lastDays, lovedAndLeft, playInWords, readPlayLog, sumPlay } from '../../data/playLog.js';
import { tryTogether } from '../../data/tryTogether.js';
import { PLAY_LENGTHS, readPlayLength, savePlayLength } from '../../data/playTime.js';
import { getGame } from '../../gameCatalog.jsx';
import { artUrl } from '../little/littleArt.js';
import astronaut from '../../assets/landing/amari-crew.webp';
import SaveCopy from './SaveCopy.jsx';
import './grownUps.css';

const FACES = { amari: astronaut, askia: artUrl('askia-detective') };
const time = (minutes) => (minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60 ? `${minutes % 60}m` : ''}`.trim() : `${minutes} min`);
const dayName = (day, style) => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { weekday: style });
const picture = (game) => game?.catalogueArt ?? `/art/catalog-v3/game-${game?.id}.webp`;

const Week = ({ child }) => {
  const week = useMemo(() => {
    const days = lastDays(7);
    return { ...sumPlay(readPlayLog(child.id), days), days };
  }, [child.id]);
  const games = week.games.map((item) => ({ ...item, game: getGame(item.id) })).filter(({ game }) => game);
  const { easy, tricky, answered } = howItGoes(games);
  const most = Math.max(10, ...week.perDay.map(({ minutes }) => minutes));
  const idea = tryTogether(child.id, tricky, new Date().getDate());
  const names = (list) => list.map(({ game }) => game.title).join(', ');
  return <>
    <section className="gu-card gu-week" aria-label={`${child.name} this week`}>
      <h2>This week <b>{time(week.minutes)}</b></h2>
      <ol className="gu-days">
        {week.perDay.map(({ day, minutes }, index) => <li key={day} aria-label={`${dayName(day, 'long')}: ${minutes} minutes`} data-today={index === 6 || undefined}>
          <span className="gu-min">{minutes || ''}</span>
          <span className="gu-bar"><i style={{ height: `${minutes ? Math.max(4, (minutes / most) * 100) : 0}%` }} /></span>
          <span className="gu-day">{index === 6 ? 'Today' : dayName(day, 'short')}</span>
        </li>)}
      </ol>
      {games.length > 0
        ? <ul className="gu-games">{games.slice(0, 4).map(({ id, s, game }) => <li key={id}><img src={picture(game)} alt="" /><span>{game.title}</span><b>{s < 60 ? 'under 1 min' : time(Math.round(s / 60))}</b></li>)}</ul>
        : <p className="gu-empty">Nothing yet. It fills in as {child.name} plays.</p>}
    </section>
    <section className="gu-card gu-going" aria-label="How it is going">
      <h2>How it’s going</h2>
      <dl>
        <div><dt>Finds easy</dt><dd>{easy.length ? names(easy) : answered ? 'Nothing stands out' : 'Too early to say'}</dd></div>
        <div><dt>Needs a hand</dt><dd>{tricky.length ? names(tricky) : answered ? 'Nothing stands out' : 'Too early to say'}</dd></div>
        <div className="gu-idea"><dt>Try together</dt><dd>{idea}</dd></div>
      </dl>
    </section>
  </>;
};

const Row = ({ game, n, s }) => <li><img src={picture(game)} alt="" /><span>{game.title}<small>opened {n} {n === 1 ? 'time' : 'times'}</small></span><b>{s < 60 ? 'under 1 min' : time(Math.round(s / 60))}</b></li>;

// Two weeks at a glance: what is loved, what is left again at once, and the whole list in words to send on.
const TwoWeeks = ({ child }) => {
  const [said, setSaid] = useState('');
  const { loved, left } = useMemo(() => lovedAndLeft(sumPlay(readPlayLog(child.id), lastDays(14)).games.map((item) => ({ ...item, game: getGame(item.id) })).filter(({ game }) => game)), [child.id]);
  const send = async () => {
    const text = playInWords(PLAYERS, lastDays(14), (id) => getGame(id)?.title);
    try {
      if (navigator.share) { await navigator.share({ text }); setSaid(''); return; }
      await navigator.clipboard.writeText(text);
      setSaid('Copied. Paste it into a message.');
    } catch (error) { setSaid(error?.name === 'AbortError' ? '' : text); }
  };
  return <section className="gu-card gu-two" aria-label={`${child.name}, the last two weeks`}>
    <h2>Last two weeks</h2>
    <h3>Loved most</h3>
    {loved.length ? <ol className="gu-games">{loved.map((item) => <Row key={item.id} {...item} />)}</ol> : <p>Nothing yet. It fills in as {child.name} plays.</p>}
    {left.length > 0 && <><h3>Opened, but soon left</h3><ul className="gu-games">{left.map((item) => <Row key={item.id} {...item} />)}</ul></>}
    <div className="gu-save"><button type="button" onClick={send}><Send size={22} aria-hidden="true" /> Send both boys’ list</button></div>
    <p role="status" className="gu-said">{said}</p>
  </section>;
};

const RestTime = () => {
  const [length, setLength] = useState(readPlayLength);
  const choose = (value) => { setLength(value); savePlayLength(value); };
  return <section className="gu-card" aria-label="Rest time">
    <h2>Rest time</h2>
    <p>After this long, they finish their round, then stop for a rest.</p>
    <div className="gu-choice" role="group" aria-label="Minutes before a rest">
      {PLAY_LENGTHS.map((value) => <button key={value} type="button" aria-pressed={value === length} onClick={() => choose(value)}>{value ? `${value} min` : 'Off'}</button>)}
    </div>
  </section>;
};

export default function GrownUps({ player, onBack, children, more, app }) {
  const [childId, setChildId] = useState(player.id);
  const child = PLAYERS.find(({ id }) => id === childId) || player;
  return <div className="gu">
    <header className="gu-top">
      <button type="button" onClick={onBack} aria-label="Back to home"><ArrowLeft size={28} strokeWidth={3} /></button>
      <h1>Grown-ups</h1>
      <div className="gu-who" role="group" aria-label="Whose week">
        {PLAYERS.map((item) => <button key={item.id} type="button" aria-pressed={item.id === childId} onClick={() => setChildId(item.id)}><img src={FACES[item.id]} alt="" />{item.name}</button>)}
      </div>
    </header>
    <main className="gu-main">
      <Week key={childId} child={child} />
      <TwoWeeks key={`two-${childId}`} child={child} />
      <RestTime />
      <SaveCopy />
      {app}
    </main>
    <details className="gu-more">
      <summary>More for {player.name}: stars, voice and learning settings</summary>
      <div className="gu-foot">{children}</div>
      {more}
    </details>
  </div>;
}
