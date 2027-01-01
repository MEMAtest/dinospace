import { BoxSelect, Check, Copy, Eraser, Hand, Play, RotateCw, Square, Trash2, Undo2 } from 'lucide-react';

export const Tool = ({ icon, word, label, className = '', ...rest }) => {
  const Icon = icon;
  return (
    <button type="button" className={`bk-tool ${className}`} aria-label={label ?? word} {...rest}>
      <Icon aria-hidden="true" />
      <b aria-hidden="true">{word}</b>
    </button>
  );
};

// The buttons beside the board. Each one works on the next block he taps; Turn starts
// with the one he has just put down. The hand, for moving and copying, is only for the big one.
export function SideTools({ big, tool, going, ready, undoable, onUndo, onTool, onGo }) {
  return (
    <nav className="bk-right" aria-label="Tools">
      <Tool icon={Undo2} word="Undo" className="bk-undo" disabled={!undoable} onClick={onUndo} />
      <Tool icon={RotateCw} word="Turn" label="Turn a block" aria-pressed={tool === 'turn'} onClick={() => onTool('turn')} />
      {big && (
        <Tool icon={Hand} word="Move" label="Move or copy blocks" aria-pressed={tool === 'pick'} onClick={() => onTool('pick')} />
      )}
      <Tool
        icon={Eraser}
        word="Rub out"
        label="Take a block off"
        className="bk-off"
        aria-pressed={tool === 'off'}
        onClick={() => onTool('off')}
      />
      <Tool
        icon={going ? Square : Play}
        word={going ? 'Stop' : 'Go'}
        label={going ? 'Stop' : 'Bring it to life'}
        className="bk-go"
        aria-pressed={going}
        data-ready={(ready && !going) || undefined}
        onClick={onGo}
      />
    </nav>
  );
}

// Only while he is rubbing out. It wants two taps, and Undo brings it all back.
export const ClearAll = ({ clearing, onClear }) => (
  <Tool
    icon={Trash2}
    word={clearing ? 'Sure?' : 'Clear all'}
    label={clearing ? 'Yes, clear it all' : 'Clear it all'}
    className="bk-clear"
    data-armed={clearing || undefined}
    onClick={onClear}
  />
);

// Shown once he has picked some blocks.
export function PickBar({ onWhole, onCopy, onDone }) {
  return (
    <div className="bk-pickbar" role="group" aria-label="Picked blocks">
      <Tool icon={BoxSelect} word="All of it" label="Pick everything joined on" onClick={onWhole} />
      <Tool icon={Copy} word="Copy" label="Copy the picked blocks" onClick={onCopy} />
      <Tool icon={Check} word="Done" className="bk-done" onClick={onDone} />
    </div>
  );
}

export const SteeringWheel = () => (
  <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#283247" strokeLinecap="round">
    <circle cx="32" cy="32" r="25" strokeWidth="8" />
    <path d="M8 28q24-12 48 0M32 34v22M28 36 13 44M36 36l15 8" strokeWidth="7" />
    <circle cx="32" cy="33" r="9" fill="#ef4444" strokeWidth="4" />
  </svg>
);
