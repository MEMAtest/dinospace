import { SKINS } from './marbleSkinList.js';
import { SAY } from './marbleWords.js';

// The marbles he has, and those he can still win: a star and how many walls are left to do.
export default function MarbleShelf({ pictures, walls, skin, say, playSfx, onPick, onClose }) {
  return (
    <div className="mr-shelf" role="dialog" aria-label="Choose your marble" onClick={onClose}>
      <div onClick={(event) => event.stopPropagation()}>
        <button type="button" className="mr-shut" onClick={onClose} aria-label="Close" autoFocus>
          <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round">
            <path d="M18 18 46 46M46 18 18 46" />
          </svg>
        </button>
        {SKINS.map(({ id, need }) => {
          const open = need <= walls;
          return (
            <button
              key={id}
              type="button"
              className="mr-ball"
              data-skin={id}
              data-locked={!open || undefined}
              aria-pressed={skin === id}
              aria-label={open ? `${id} marble` : `${id} marble. ${need - walls} more walls to win it`}
              onClick={() => {
                if (open) onPick(id);
                else {
                  playSfx?.('tap');
                  say(SAY.locked);
                }
              }}
            >
              <img src={pictures[id]} alt="" draggable={false} />
              {!open && (
                <i aria-hidden="true">
                  <svg viewBox="0 0 64 64">
                    <path
                      d="m32 5 8 17 19 2-14 13 4 19-17-10-17 10 4-19L5 24l19-2Z"
                      fill="#ffcf2e"
                      stroke="#f59e0b"
                      strokeWidth="3"
                    />
                  </svg>
                  {need - walls}
                </i>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
