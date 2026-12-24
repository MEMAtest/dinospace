import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Check, Eye, LayoutGrid, RotateCcw, Save } from 'lucide-react';
import SizeIcon from './SizeIcon.jsx';
import { edgeSigns, homeOf, isEdge, layoutFor, piecePath, sideOf, snaps, tabDepth, trayPieces } from './jigsawShape.js';
import { composePicture, copyCanvas, cutPieces, drawGuide, drawPlaced } from './jigsawRender.js';
import { SAY } from './jigsawWords.js';
import { LITTLE_LINES } from '../../../../data/littleGames.js';

const IDLE_HINT = 11000;
const box = ({ x, y, w, h }) => ({ left: x, top: y, width: w, height: h });
const screen = () => ({ w: document.documentElement.clientWidth || window.innerWidth, h: window.innerHeight });

export default function Puzzle({ picture, size, run, reward, harder, onChange, onRestart, onShelf, onFinished, onNext, onHarder, onAgain, speak, playSfx }) {
  const { seed, placed, edges } = run;
  const [view, setView] = useState(screen);
  const [art, setArt] = useState(null);
  const [failed, setFailed] = useState(0);
  const [selected, setSelected] = useState(null);
  const [page, setPage] = useState(0);
  const [peek, setPeek] = useState(false);
  const [armed, setArmed] = useState(false);
  const [hint, setHint] = useState(null);
  const [wrong, setWrong] = useState(0);
  const layout = useMemo(() => layoutFor(view.w, view.h, size), [view, size]);
  const { board, tray, bar, cell, perPage } = layout;
  const signs = useMemo(() => edgeSigns(picture.id, size), [picture.id, size]);
  const solved = placed.length === size;
  const loose = useMemo(() => trayPieces(seed, size, placed, edges), [seed, size, placed, edges]);
  const pages = Math.max(1, Math.ceil(loose.length / perPage));
  const at = Math.min(page, pages - 1);
  const shown = loose.slice(at * perPage, (at + 1) * perPage);
  const scale = Math.min(window.devicePixelRatio || 1, size >= 49 ? 1.5 : 2);

  const root = useRef(null), boardRef = useRef(null), guide = useRef(null), layer = useRef(null), full = useRef(null), float = useRef(null);
  const drag = useRef(null), frame = useRef(0), misses = useRef(0);

  useEffect(() => {
    const resize = () => setView(screen());
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  // Cut the pieces once for this board size.
  useEffect(() => {
    let live = true;
    composePicture(picture, board.w, board.h, scale).then((source) => {
      if (live) setArt({ source, w: board.w, h: board.h, scale, ...cutPieces(source, size, board.w, board.h, signs, scale) });
    }, () => { if (live) setFailed((n) => n || 1); });
    return () => { live = false; };
  }, [picture, size, board.w, board.h, scale, signs, failed]);

  const ready = art && art.w === board.w && art.h === board.h;
  useLayoutEffect(() => {
    if (!ready) return;
    drawGuide(guide.current, art.source, size, board.w, board.h, signs, art.scale);
    copyCanvas(full.current, art.source);
  }, [art, ready, size, board.w, board.h, signs]);
  useLayoutEffect(() => {
    if (ready) drawPlaced(layer.current, art, placed, size, board.w, board.h, art.scale);
  }, [art, ready, placed, size, board.w, board.h]);

  useEffect(() => { speak?.(picture.prompt ?? SAY.build); }, [picture, speak]);

  // A pause at the small sizes makes the right place glow.
  useEffect(() => {
    if (solved || size > 16 || hint !== null) return undefined;
    const timer = setTimeout(() => setHint(selected ?? shown[0] ?? null), IDLE_HINT);
    return () => clearTimeout(timer);
  });
  useEffect(() => {
    if (!armed) return undefined;
    const timer = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(timer);
  }, [armed]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // Latest callbacks, so the celebration runs once per finish.
  const latest = useRef({});
  useEffect(() => { latest.current = { onFinished, speak, playSfx }; });
  useEffect(() => {
    if (!solved) return undefined;
    const timer = setTimeout(() => {
      latest.current.onFinished();
      if (picture.roar) latest.current.playSfx?.('roar');
      latest.current.speak?.(LITTLE_LINES.finish);
    }, 250);
    return () => clearTimeout(timer);
  }, [solved, picture]);

  const place = useCallback((index) => {
    playSfx?.('pop');
    misses.current = 0;
    setHint(null);
    setSelected(null);
    onChange({ placed: [...placed, index], edges: edges && loose.some((i) => i !== index && isEdge(i, size)) });
  }, [edges, loose, onChange, placed, playSfx, size]);
  const miss = (index) => {
    playSfx?.('oops');
    speak?.(LITTLE_LINES.jigsawWrong);
    setWrong((n) => n + 1);
    misses.current += 1;
    if (misses.current >= 2 && size <= 16) setHint(index);
    setSelected(index);
  };

  const onBoard = (x, y) => {
    const r = boardRef.current.getBoundingClientRect();
    return { x: x - r.left, y: y - r.top, rect: r, inside: x >= r.left && x <= r.right && y >= r.top && y <= r.bottom };
  };

  // Right if either the piece or the finger carrying it is over the place.
  const lands = (index, x, y, lift) => snaps(index, onBoard(x, y - lift), size, art.pw, art.ph)
    || (lift > 0 && snaps(index, onBoard(x, y), size, art.pw, art.ph));

  // Dragging moves one element by transform, at most once a frame.
  const paint = () => {
    frame.current = 0;
    const d = drag.current, el = float.current;
    if (!d || !d.moved) return;
    const point = onBoard(d.x, d.y - d.lift);
    let x = d.x - art.outerW / 2, y = d.y - d.lift - art.outerH / 2, grow = 1.08;
    if (lands(d.index, d.x, d.y, d.lift)) {
      const home = homeOf(d.index, size, art.pw, art.ph);
      x = point.rect.left + home.x - art.outerW / 2;
      y = point.rect.top + home.y - art.outerH / 2;
      grow = 1;
    }
    el.style.transform = `translate3d(${x}px,${y}px,0) scale(${grow})`;
  };
  const pickUp = (event, index) => {
    if (drag.current || !ready || event.button > 0) return;
    event.preventDefault();
    try { root.current.setPointerCapture(event.pointerId); } catch { /* the pointer has already gone */ }
    // With many small pieces, carry the piece just above the finger.
    const lift = size >= 25 && event.pointerType !== 'mouse' ? Math.max(36, art.ph * 0.75) : 0;
    drag.current = { index, id: event.pointerId, x: event.clientX, y: event.clientY, x0: event.clientX, y0: event.clientY, moved: false, lift, cell: event.currentTarget };
    setArmed(false);
    setHint((current) => (current === null || current === index ? current : null));
  };
  const move = (event) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    d.x = event.clientX;
    d.y = event.clientY;
    if (!d.moved) {
      if (Math.hypot(d.x - d.x0, d.y - d.y0) < 9) return;
      d.moved = true;
      const el = float.current, source = art.pieces[d.index];
      copyCanvas(el, source);
      el.style.width = `${art.outerW}px`;
      el.style.height = `${art.outerH}px`;
      el.style.display = 'block';
      d.cell.style.opacity = '0';
      playSfx?.('tap');
    }
    if (!frame.current) frame.current = requestAnimationFrame(paint);
  };
  const letGo = (event, cancelled) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    float.current.style.display = 'none';
    d.cell.style.opacity = '';
    if (cancelled) return;
    if (!d.moved) {
      playSfx?.('tap');
      setSelected(d.index);
      return;
    }
    const point = onBoard(event.clientX, event.clientY - d.lift);
    if (lands(d.index, event.clientX, event.clientY, d.lift)) place(d.index);
    else if (point.inside) miss(d.index);
  };
  const tapBoard = (event) => {
    if (selected === null || solved || !ready || placed.includes(selected)) return;
    const point = onBoard(event.clientX, event.clientY);
    if (snaps(selected, point, size, art.pw, art.ph)) place(selected);
    else miss(selected);
  };

  const restart = () => {
    setPeek(false);
    if (placed.length > 2 && !armed && !solved) { setArmed(true); speak?.(SAY.again); return; }
    setArmed(false);
    onRestart();
  };
  const toggleEdges = () => {
    if (!edges) speak?.(SAY.edges);
    setPage(0);
    setSelected(null);
    onChange({ edges: !edges });
  };

  const glow = hint !== null && !solved && !placed.includes(hint) ? hint : null;
  const n = sideOf(size), depth = tabDepth(board.w / n, board.h / n);
  return <div className="jg-play" ref={root} data-size={size} data-solved={solved || undefined}
    onPointerMove={move} onPointerUp={(e) => letGo(e)} onPointerCancel={(e) => letGo(e, true)}>
    <nav className="jg-bar" data-row={!layout.landscape || undefined} style={box(bar)} aria-label="Jigsaw tools">
      <button type="button" className="jg-tool" aria-label="Back to the pictures" onClick={onShelf}><LayoutGrid aria-hidden="true" /><span>Pictures</span></button>
      <button type="button" className="jg-tool" aria-label="Look at the whole picture" aria-pressed={peek} disabled={solved} onClick={() => setPeek((v) => !v)}><Eye aria-hidden="true" /><span>Look</span></button>
      <button type="button" className="jg-tool" data-armed={armed || undefined} aria-label={armed ? 'Yes, start this jigsaw again' : 'Start again'} onClick={restart}>{armed ? <Check aria-hidden="true" /> : <RotateCcw aria-hidden="true" />}<span>{armed ? 'Sure?' : 'Again'}</span></button>
      {size >= 25 && <button type="button" className="jg-tool" aria-label="Edges first" aria-pressed={edges} disabled={solved} onClick={toggleEdges}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" strokeWidth="4" /></svg><span>Edges</span></button>}
      <output className="jg-count" aria-label={`${placed.length} of ${size} pieces in place`}>{placed.length}/{size}</output>
    </nav>

    <div className="jg-board" ref={boardRef} style={box(board)} onPointerUp={tapBoard} data-wrong={wrong % 2 ? 'a' : wrong ? 'b' : undefined}>
      <canvas ref={guide} aria-hidden="true" />
      <canvas ref={layer} aria-hidden="true" />
      {glow !== null && <svg className="jg-glow" viewBox={`0 0 ${board.w} ${board.h}`} aria-hidden="true">
        <path d={piecePath(glow, size, board.w / n, board.h / n, signs)} transform={`translate(${(glow % n) * board.w / n} ${Math.floor(glow / n) * board.h / n})`} strokeWidth={Math.max(4, depth / 4)} />
      </svg>}
      <canvas ref={full} className="jg-full" data-on={peek || solved || undefined} role="img" aria-label={`${picture.name} picture`} onPointerDown={() => setPeek(false)} />
      {!ready && (failed
        ? <button type="button" className="jg-wait" onClick={() => setFailed((v) => v + 1)} aria-label="Try the picture again"><RotateCcw aria-hidden="true" /></button>
        : <span className="jg-wait" role="status" aria-label="Cutting the pieces">🧩</span>)}
    </div>

    <div className="jg-tray" style={box(tray)} data-done={solved || undefined}>
      {!solved && <>
        <div className="jg-cells" style={{ gridTemplateColumns: `repeat(${cell.cols}, ${cell.w}px)`, gridAutoRows: `${cell.h}px` }}>
          {ready && shown.map((index) => <button key={index} type="button" className="jg-piece" data-piece={index}
            aria-label={`Puzzle piece ${index + 1}`} aria-pressed={selected === index} data-hint={glow === index || undefined}
            onPointerDown={(e) => pickUp(e, index)} onClick={(e) => { if (!e.detail) setSelected(index); }}>
            <span ref={(el) => { if (el && el.firstChild !== art.pieces[index]) el.replaceChildren(art.pieces[index]); }} />
          </button>)}
        </div>
        {pages > 1 && <div className="jg-pager">
          <button type="button" aria-label="Earlier pieces" disabled={at === 0} onClick={() => setPage(at - 1)}><ArrowUp aria-hidden="true" /></button>
          <span aria-hidden="true">{at + 1}/{pages}</span>
          <button type="button" aria-label="More pieces" disabled={at === pages - 1} onClick={() => setPage(at + 1)}><ArrowDown aria-hidden="true" /></button>
        </div>}
      </>}
      {solved && <div className="jg-done">
        {reward?.saved && <p className="jg-stars" role="status" aria-label={`${reward.stars} stars`}>{'⭐'.repeat(reward.stars)}</p>}
        {reward && !reward.saved && <button type="button" className="jg-next" onClick={onFinished} aria-label="Save my stars"><Save aria-hidden="true" /><span>Save</span></button>}
        {reward?.saved && <>
          <button type="button" className="jg-next" data-keep-going="chapter" aria-label="Next picture" onClick={onNext}><ArrowRight aria-hidden="true" /><span>Next</span></button>
          {onHarder
            ? <button type="button" className="jg-harder" aria-label={`Same picture, ${harder} pieces`} onClick={onHarder}><SizeIcon count={harder} /><span>{harder}</span></button>
            : <button type="button" className="jg-harder" aria-label="Same picture again" onClick={onAgain}><RotateCcw aria-hidden="true" /><span>Again</span></button>}
          <button type="button" className="jg-home" aria-label="Back to the pictures" onClick={onShelf}><LayoutGrid aria-hidden="true" /><span>Pictures</span></button>
        </>}
      </div>}
    </div>
    <canvas ref={float} className="jg-float" aria-hidden="true" />
  </div>;
}
