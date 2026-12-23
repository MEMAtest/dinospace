import Cue from './Cue.jsx';
import { Check, Play, Settings } from 'lucide-react';
import './adventure.css';

export default function AdventureStart({ title, prompt, picture, choices = [], selected, onSelect, onOptions, onStart, disabled, label, children }) {
  return <main data-board-focus="" className="adventure-start">
    <section>
      <figure>{picture}</figure>
      <div className="adventure-panel">
        <h1>{title}</h1>
        <p>{prompt}</p>
        {choices.length > 0 && <div role="group" aria-label="Choose how to play">
          {choices.map(({ id, name, detail, icon }) =>
            <button type="button" key={id} aria-pressed={selected === id}
              onClick={() => selected !== id && onSelect(id)}>
              <img src={icon} alt="" />
              <span>{name}<small>{detail}</small></span>
              {selected === id && <Check aria-hidden="true" strokeWidth={4} />}
            </button>)}
        </div>}
        {children}
        <button data-keep-going="cover" type="button" className="adventure-play" onClick={onStart} disabled={disabled}>
          <Play aria-hidden="true" fill="currentColor" />{label}
        </button>
        <button type="button" className="adventure-options" onClick={onOptions}><Cue kind="options">Options</Cue></button>
      </div>
    </section>
  </main>;
}
