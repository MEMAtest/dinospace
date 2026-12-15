import { useState } from 'react';
import { BookOpen, Check, Circle, Diamond, Gamepad2, Lock, Play, Settings, Square, Star, Target, Triangle } from 'lucide-react';
import './studio.css';

const modes = [['Play', Gamepad2], ['Learn', BookOpen], ['Practice', Target]];
const games = {
  spot: 'Spot the Difference', pattern: 'Pattern Parade', memory: 'Memory Match',
  oddoneout: 'Odd One Out', shadowmatch: 'Shadow Match', chess: 'Chess', tictactoe: 'Cosmic Tic-Tac-Toe',
};
const art = id => `/art/catalog-v3/game-${id}.webp`;
const shapes = [[Circle, 'circle', '#ec826b'], [Square, 'square', '#6ca9ee'], [Star, 'star', '#ffc545'], [Diamond, 'diamond', '#9576d8'], [Triangle, 'triangle', '#57bc96']];

function Shape({ id }) {
  const [Icon, name, color] = shapes[id];
  return <Icon aria-label={name} role="img" fill={color} color={color} />;
}

// Isolated sample rounds never write to the chapter or reward stores.
function Sample({ spot, guided }) {
  const [step, setStep] = useState(0);
  const [pick, setPick] = useState(null);
  const offset = step % shapes.length;
  const a = offset, b = (offset + 1) % 5, c = (offset + 2) % 5;
  const answer = [1, 0, 2][step % 3];
  const row = spot ? [a,b,c] : [a,b,a,b,a];
  const choices = spot ? row.map((id,i) => i === answer ? (offset + 3) % 5 : id)
    : [[c,b,a],[b,a,c],[a,c,b]][step % 3];
  const solved = pick === answer;
  const question = spot ? 'Tap the shape that changed below.' : 'Which shape comes next?';
  return <div className="studio-sample">
    <p role="status">{solved ? (spot ? 'Yes! That shape changed.' : 'Yes! The pair repeats.') :
      pick !== null ? (spot ? 'That one stayed the same. Try again.' : 'Look at the first two again.') : question}</p>
    <div>{row.map((id,i) => <Shape key={i} id={id} />)}{!spot && (solved ? <Shape id={b}/> : <strong>?</strong>)}</div>
    <div>{choices.map((id,i) => <button key={i} type="button" disabled={solved}
      aria-label={`Try ${shapes[id][1]}`} data-right={(guided || solved) && i === answer || undefined}
      onClick={() => setPick(i)}><Shape id={id}/>{(guided || solved) && i === answer && <Check aria-hidden="true"/>}</button>)}</div>
    {solved && <button type="button" onClick={() => { setStep(step + 1); setPick(null); }}>Try another</button>}
  </div>;
}

export default function StudioStart({ id, description, levels, selected, onSelect, onPlay, onOptions, onLaunchGame, children }) {
  const [mode, setMode] = useState('Play');
  const title = games[id];
  const playing = mode === 'Play';
  return <main className="studio-start" data-board-focus="">
    <section>
      <header><h1>{title}</h1><p>{playing ? description : mode === 'Learn' ?
        (id === 'spot' ? 'Compare each shape with the one below it.' : 'The first two shapes repeat in order.') : 'Try a quick round without scoring.'}</p></header>
      <div className="studio-hero"><img src={art(id)} alt="" /></div>
      <div className="studio-controls">
        <div className="studio-pill" role="group" aria-label="Choose an activity">
          {modes.map(([name, Icon]) => <button key={name} type="button" aria-pressed={name === mode} onClick={() => setMode(name)}><Icon aria-hidden="true"/>{name}</button>)}
        </div>
        {playing ? <div className="studio-level">
          <strong>Level</strong>
          <div className="studio-pill" role="group" aria-label="Choose a level">
            {levels.map(({ title: name, locked, done }, i) => <button key={name} type="button" aria-label={`Level ${i+1} · ${name}${locked ? ' · Locked' : done ? ' · Complete' : ''}`}
              aria-pressed={i === selected} disabled={locked} onClick={() => onSelect(i)}>{i+1}{locked ? <Lock/> : done ? <Check/> : null}</button>)}
          </div>
          <span>{levels[selected].title}</span>
        </div> : <Sample key={mode} spot={id === 'spot'} guided={mode === 'Learn'}/>}
        {children}
        <div className="studio-actions">
          <button type="button" className="studio-go" onClick={onPlay}><Play fill="currentColor" aria-hidden="true"/>Start game</button>
          <button type="button" aria-label="Options" onClick={onOptions}><Settings aria-hidden="true"/></button>
        </div>
      </div>
    </section>
    {onLaunchGame && <aside><h2>More games for you</h2>
      <nav aria-label="More games">{Object.entries(games).filter(([key]) => key !== id).map(([key,name]) =>
        <button type="button" key={key} onClick={() => onLaunchGame(key,{replace:true})}><img alt="" src={art(key)}/>{name}</button>)}</nav>
    </aside>}
  </main>;
}
