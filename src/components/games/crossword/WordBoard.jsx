import { useLayoutEffect, useRef, useState } from 'react';

// The stone board of a crossword. Only the part with words is shown.
export default function WordBoard({ grid, cells, slots, slot, at, wrong, told, done, junior = false, peek = false, onPick }) {
  const box = useRef(null),
    [size, setSize] = useState(0),
    N = Math.sqrt(grid.length),
    white = [...grid].flatMap((v, i) => (v === '.' ? [] : [i])),
    rows = white.map((i) => Math.floor(i / N)),
    cols = white.map((i) => i % N),
    [top, bottom, left, right] = junior
      ? [Math.min(...rows), Math.max(...rows), Math.min(...cols), Math.max(...cols)]
      : [0, N - 1, 0, N - 1],
    [wide, high] = [right - left + 1, bottom - top + 1];
  useLayoutEffect(() => {
    const host = box.current,
      fit = () => {
        const { clientWidth: w, clientHeight: h } = host,
          // The frame around the tiles, and for the little ones the gaps between them.
          rim = junior ? 58 : Math.min(w, h) * 0.05 + 14,
          gap = junior ? 5 : 0;
        setSize(Math.max(12, Math.min((w - rim) / wide - gap, (h - rim) / high - gap, junior ? 124 : 92)));
      },
      eye = new ResizeObserver(fit);
    fit();
    eye.observe(host);
    return () => eye.disconnect();
  }, [high, junior, wide]);
  const numbers = new Map(slots.map((s) => [s.cells[0], s.n])),
    line = new Set(slot?.cells ?? []);
  return (
    <div ref={box} className="cw-place" aria-hidden={peek || undefined}>
      {size > 0 && (
        <div className="cw-frame" data-junior={junior || undefined} style={{ '--c': `${size}px` }}>
          <div
            className="cw-board"
            role="grid"
            aria-label="Crossword"
            style={{ gridTemplate: `repeat(${high}, 1fr) / repeat(${wide}, 1fr)` }}
          >
            {Array.from({ length: wide * high }, (_, k) => {
              const i = (top + Math.floor(k / wide)) * N + left + (k % wide);
              if (grid[i] === '.') return <i key={i} aria-hidden="true" />;
              return (
                <button
                  key={i}
                  type="button"
                  role="gridcell"
                  tabIndex={-1}
                  disabled={peek}
                  data-at={(!peek && !done && i === at) || undefined}
                  data-line={(!peek && !done && line.has(i)) || undefined}
                  data-wrong={wrong?.has(i) || undefined}
                  data-told={told?.includes(i) || undefined}
                  data-done={done || undefined}
                  style={done ? { animationDelay: `${(Math.floor(i / N) + (i % N)) * 55}ms` } : undefined}
                  aria-label={`Row ${Math.floor(i / N) + 1}, column ${(i % N) + 1}, ${cells[i] || 'empty'}`}
                  onClick={() => onPick?.(i)}
                >
                  {!junior && numbers.has(i) && <small>{numbers.get(i)}</small>}
                  {cells[i] && <b key={cells[i]}>{cells[i]}</b>}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
