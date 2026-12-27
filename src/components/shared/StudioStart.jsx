import { useState } from 'react';
import { BookOpen, Check, Gamepad2, Paintbrush, Lock, Play, Settings } from 'lucide-react';
import './studio.css';

const modes = [['Play', Gamepad2], ['Learn', BookOpen]];
const creativeGames = {
  colormix: 'Colour Mixing Lab', bigtrace: 'Draw and Drive', storymaker: 'Story Movies', jigsaws: 'Jigsaws', pattern: 'Pattern Parade',
};
const art = id => `/art/catalog-v3/game-${id}.webp`;
function FirstMix() {
  const [paint, setPaint] = useState([]);
  return <div className="studio-sample studio-first-mix">
    <p role="status">{paint.length===2 ? 'Red and blue make purple!' : paint.length ? 'Now tap '+(paint[0]==='Red'?'blue':'red')+'.' : 'Tap a paint pot.'}</p>
    <div>{['Red','Blue'].map((name,i) => <button key={name} disabled={paint.includes(name)}
      onClick={() => setPaint([...paint,name])}><span style={{background:i?'#327ad4':'#ef4256'}}/>{name}</button>)}
      <span className="mix-demo" style={{backgroundColor:paint.length===2?'#8f57c9':paint[0]==='Blue'?'#327ad4':paint[0]?'#ef4256':'#fff'}}/>
    </div>
    {paint.length===2 && <button onClick={() => setPaint([])}>Try again</button>}
  </div>;
}

export default function StudioStart({ id, onFree, disabled, playLabel,  description, levels, selected, onSelect, onPlay, onOptions, onLaunchGame, children }) {
  const [mode, setMode] = useState('Play');
  const title = creativeGames[id];
  const tabs = [...modes, ['Free paint', Paintbrush]];
  const learnText = 'Mix two colours in the bowl.';
  const playing = mode === 'Play';
  return <main className="studio-start" data-board-focus="">
    <section>
      <header><h1>{title}</h1><p>{playing ? description : learnText}</p></header>
      <div className="studio-hero"><img src={art(id)} alt="" /></div>
      <div className="studio-controls">
        <div className="studio-pill" role="group" aria-label="Choose an activity">
          {tabs.map(([name, Icon], index) => <button key={name} type="button" aria-pressed={name === mode} onClick={index === 2 ? onFree : () => setMode(name)}><Icon aria-hidden="true"/>{name}</button>)}
        </div>
        {playing ? <div className="studio-level">
          <strong>Level</strong>
          <div className="studio-pill" role="group" aria-label="Choose a level">
            {levels.map(({ title: name, locked, done }, i) => <button key={name} type="button" aria-label={`Level ${i+1} · ${name}${locked ? ' · Locked' : done ? ' · Complete' : ''}`}
              aria-pressed={i === selected} disabled={locked} onClick={() => onSelect(i)}>{i+1}{locked ? <Lock/> : done ? <Check/> : null}</button>)}
          </div>
          <span>{levels[selected].title}</span>
        </div> : <FirstMix/>}
        {children}
        <div className="studio-actions">
          <button data-keep-going="cover" type="button" className="studio-go" disabled={disabled} onClick={onPlay}><Play fill="currentColor" aria-hidden="true"/> {playLabel || 'Start game'}</button>
          <button type="button" aria-label="Options" onClick={onOptions}><Settings aria-hidden="true"/></button>
        </div>
      </div>
    </section>
    {onLaunchGame && <aside><h2>More games for you</h2>
      <nav aria-label="More games">{Object.entries(creativeGames).filter(([key]) => key !== id).map(([key,name]) =>
        <button type="button" key={key} onClick={() => onLaunchGame(key,{replace:true})}><img alt="" src={art(key)}/>{name}</button>)}</nav>
    </aside>}
  </main>;
}
