import { useEffect, useRef, useState } from 'react';
import { NOTE_COLOURS, NOTE_NAMES, PLAYERS, petArt } from './bandPlan.js';
import { gridLayout } from './song.js';
import { Icon, Mini } from './BandArt.jsx';
import Tap from './Tap.jsx';

const FLAT = { drum: '#a855f7', shaker: '#14b8a6' };

// Five animals by eight or sixteen beats. On a tall screen it turns, with the
// animals across the top and the tune running downwards.
export default function SongGrid({ song, step, page, onPage, tapCell, tapHead }) {
  const box = useRef(null), [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const beats = song[0].length, { turned, perPage, cellW, cellH } = gridLayout(size.w - 12, size.h - 12, beats);
  const pages = Math.ceil(beats / perPage), shown = step === null ? Math.min(page, pages - 1) : Math.floor(step / perPage);
  const list = Array.from({ length: perPage }, (_, i) => shown * perPage + i);
  const head = (r) => <Tap key={`h${r}`} className="bd-head" data-player={PLAYERS[r].id} aria-label={PLAYERS[r].name} run={() => tapHead(r)}>
    <img src={petArt(PLAYERS[r].pet)} alt="" draggable={false} /><Mini id={PLAYERS[r].id} />
  </Tap>;
  const cell = (r, b) => {
    const { id, pitched, name } = PLAYERS[r], value = song[r][b];
    return <Tap key={`${r}-${b}`} className="bd-cell" data-cell={`${r}-${b}`} data-on={value || undefined} data-now={step === b || undefined} data-fourth={b % 4 === 0 || undefined}
      aria-label={`${name}, box ${b + 1}${value ? `, ${pitched ? NOTE_NAMES[value - 1] : 'on'}` : ', empty'}`} style={value ? { '--c': pitched ? NOTE_COLOURS[value - 1] : FLAT[id] } : undefined} run={() => tapCell(r, b)}>
      {value > 0 && (pitched ? <i style={{ height: `${28 + value * 9}%` }} /> : <Mini id={id} />)}
    </Tap>;
  };
  const tracks = turned ? { gridTemplateColumns: `repeat(5, ${cellW}px)`, gridTemplateRows: `60px repeat(${perPage}, ${cellH}px)` } : { gridTemplateColumns: `60px repeat(${perPage}, ${cellW}px)`, gridTemplateRows: `repeat(5, ${cellH}px)` };
  return <div className="bd-gridbox">
    <div className="bd-gridfit" ref={box}>{size.w > 0 && <div className="bd-grid" data-tell="grid" data-turned={turned || undefined} style={tracks}>
      {turned ? [PLAYERS.map((_, r) => head(r)), list.map((b) => PLAYERS.map((_, r) => cell(r, b)))] : PLAYERS.map((_, r) => [head(r), list.map((b) => cell(r, b))])}
    </div>}</div>
    {pages > 1 && <button type="button" className="bd-more" data-tell="more" aria-label={`Show part ${((shown + 1) % pages) + 1} of the song`} onClick={() => onPage((shown + 1) % pages)}>
      <Icon id="more" /><b aria-hidden="true">{shown + 1}/{pages}</b>
    </button>}
  </div>;
}
