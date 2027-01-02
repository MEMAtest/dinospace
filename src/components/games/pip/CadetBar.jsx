// The commands along the bottom, with Undo and Hint.
import { WORDS } from './cadetProgram.js';
import { Icon } from './cadetIcons.jsx';

export default function CadetBar({ ui, mission, play, nudge }) {
  const off = ui.status === 'running' || ui.status === 'won',
    keys = mission.commands,
    boxes = mission.mode === 'repeat' || mission.extra === 'loops';
  return (
    <nav className="cc-bar" aria-label="Commands" data-n={keys.length + (boxes ? 1 : 0)}>
      <p className="cc-bar-name">Commands:</p>
      <div className="cc-keys" data-nudge={nudge || undefined}>
        {keys.map((command) => (
          <button
            key={command}
            type="button"
            data-key={command}
            disabled={off}
            onClick={() => play.press(command)}
            aria-label={WORDS[command]}
          >
            <Icon name={command} />
            <span>{WORDS[command]}</span>
          </button>
        ))}
        {boxes && (
          <button
            type="button"
            className="cc-repeat"
            data-key="repeat"
            disabled={off}
            aria-pressed={ui.open !== null}
            onClick={play.box}
            aria-label="Repeat"
          >
            <Icon name="repeat" />
            <span>Repeat</span>
          </button>
        )}
      </div>
      <div className="cc-helps">
        <button type="button" data-key="undo" disabled={off || !ui.past.length} onClick={play.undo}>
          <Icon name="undo" />
          <span>Undo</span>
        </button>
        <button type="button" className="cc-hint" data-key="hint" disabled={off} onClick={play.help}>
          <Icon name="hint" />
          <span>Hint</span>
        </button>
      </div>
    </nav>
  );
}
