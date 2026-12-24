import { useState } from 'react';
import { BookOpen, Check, Gamepad2, Paintbrush, Lock, Play, Settings } from 'lucide-react';
import './studio.css';

const modes = [['Play', Gamepad2], ['Learn', BookOpen]];
const creativeGames = {
  jet: 'Sky Shapes', colormix: 'Colour Mixing Lab', rocketbuilder: 'Rocket Builder',
  writingdesk: 'My Writing Desk', puzzle: 'Puzzle Studio', trace: 'Letter Trace', pattern: 'Pattern Parade',
};
const art = id => `/art/catalog-v3/game-${id}.webp`;
function FirstFlight() {
  const [step, setStep] = useState(0);
  return <div className="studio-sample">
    <p role="status">{step === 3 ? 'Three sides make a triangle!' : 'Tap the green dot.'}</p>
    <div className="studio-flight">
      <svg viewBox="0 0 200 120" aria-hidden="true">
        <path d="M25 90L100 25L175 90Z" fill={step === 3 ? '#e6f5ff' : 'none'} stroke="#aaa6cf" strokeWidth="5" strokeDasharray="6 5"/>
        <path d="M25 90L100 25L175 90Z" pathLength="3" strokeDasharray={step+' 3'} fill="none" stroke="#148563" strokeWidth="6" />
      </svg>
      {['left','top','right'].map((side,i) => <button key={side} disabled={step!==i}
        onClick={() => setStep(i+1)}>{step>i ? <Check/> : i+1}</button>)}
    </div>
    {step===3 && <button onClick={() => setStep(0)}>Try again</button>}
  </div>;
}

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
  const tabs = [...modes, [id === 'jet' ? 'Free draw' : 'Free paint', Paintbrush]];
  const learnText = id === 'jet' ? 'Join the dots to draw a triangle.' : 'Mix two colours in the bowl.';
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
        </div> : id === 'jet' ? <FirstFlight/> : <FirstMix/>}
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
