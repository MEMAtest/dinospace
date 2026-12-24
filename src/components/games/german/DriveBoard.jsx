import { GERMAN_DRIVE_COMMANDS, GERMAN_DRIVE_GRID_SIZE } from '../../../data/germanRouteFlow.js';

const LABELS = { Geradeaus: 'Move forward', Zurück: 'Move back', Links: 'Move left', Rechts: 'Move right', Langsam: 'Slow', Halt: 'Stop' };
const TURN = { Geradeaus: 0, Rechts: 90, Zurück: 180, Links: -90 };

// The road and the six big things he can tell the car to do.
export default function DriveBoard({ route, state, heading, locked, missed, onMove, onCar }) {
  const cell = 100 / GERMAN_DRIVE_GRID_SIZE;
  return <div className="gg-drive">
    <div className="gg-road" role="grid" aria-label="Four by four garage driving grid">
      {Array.from({ length: GERMAN_DRIVE_GRID_SIZE ** 2 }, (_, i) => {
        const x = i % GERMAN_DRIVE_GRID_SIZE;
        const y = Math.floor(i / GERMAN_DRIVE_GRID_SIZE);
        const goal = route.goal[0] === x && route.goal[1] === y;
        return <div key={i} role="gridcell" data-goal={goal || undefined} aria-label={`Column ${x + 1}, row ${y + 1}${goal ? ', star destination' : ''}`}>{goal ? '⭐' : ''}</div>;
      })}
      {state && <button type="button" className="gg-driver" aria-label="Hear the words again" onClick={onCar}
        style={{ left: `${state.position[0] * cell}%`, top: `${state.position[1] * cell}%`, width: `${cell}%`, height: `${cell}%`, transitionDuration: `${state.moveDurationMs || 260}ms` }}>
        <svg viewBox="0 0 100 100" aria-hidden="true" style={{ transform: `rotate(${heading}deg)` }}>
          <rect x="14" y="20" width="14" height="22" rx="6" fill="#1f2937" /><rect x="72" y="20" width="14" height="22" rx="6" fill="#1f2937" /><rect x="14" y="62" width="14" height="22" rx="6" fill="#1f2937" /><rect x="72" y="62" width="14" height="22" rx="6" fill="#1f2937" />
          <rect x="22" y="8" width="56" height="86" rx="22" fill="#ef4444" stroke="#7f1d1d" strokeWidth="4" /><rect x="31" y="30" width="38" height="22" rx="8" fill="#bae6fd" /><circle cx="36" cy="16" r="5" fill="#fef08a" /><circle cx="64" cy="16" r="5" fill="#fef08a" />
        </svg>
      </button>}
    </div>
    <div className="gg-wheel" aria-label="Driving controls">
      {GERMAN_DRIVE_COMMANDS.map((command) => <button key={command.id} type="button" data-command={command.id} data-miss={missed === command.id || undefined}
        disabled={locked} aria-label={LABELS[command.id]} onClick={() => onMove(command.id)}>
        {command.kind === 'move'
          ? <svg viewBox="0 0 100 100" aria-hidden="true" style={{ transform: `rotate(${TURN[command.id]}deg)` }}><path d="M50 6L90 50H66V94H34V50H10Z" fill="#fff" /></svg>
          : <span aria-hidden="true">{command.icon}</span>}
      </button>)}
    </div>
  </div>;
}
