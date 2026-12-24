import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Box, Rocket, Trash2, Undo2 } from 'lucide-react';
import DrawingPaper from './DrawingPaper.jsx';
import { Sample, Tap, Thumb } from './StudioBits.jsx';
import { CLEAN_LINE, HELLO_LINE, MATERIAL_LINES, PAINTS, SIZES, STAMP_LINE } from './studioWords.js';
import './artStudio.css';
import { STAMP_SCALES, stampPath, STAMPS, TEXTURES } from '../../data/colouringEffects.js';
import { COLOURING_PICTURES } from '../../data/colouringPictures.js';
import { BLANK_SHEET, newSheet } from '../../data/creativeCanvasState.js';
import { changeSheet, clearSheet, isEmpty, openStudio, paintRegion, PICTURE_IDS, saveStudio, undoSheet } from '../../data/studioPaper.js';
import { speakGuide, stopGuide } from '../../data/guideVoice.js';

// The 3D view and its libraries load only when a child asks for them.
const ColouringRelief = lazy(() => import('./ColouringRelief.jsx'));

// Undo still works after a visit to paint mixing or the jet.
const kept = new Map();
const SAVE_AFTER_MS = 300;

export default function ArtStudio({ playerId = 'amari', littleMode, onBack, onLaunchGame, playSfx, speak, soundOn, onPhaseChange }) {
  const [state, setState] = useState(() => ({ art: openStudio(playerId), history: kept.get(playerId) || {} }));
  const [tool, setTool] = useState('brush');
  const [colour, setColour] = useState(PAINTS[0][0]);
  const [material, setMaterial] = useState('smooth');
  const [size, setSize] = useState(1);
  const [stamp, setStamp] = useState('star');
  const [relief, setRelief] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const current = useRef(state);
  const pending = useRef(null);
  const shelf = useRef(null);
  const { art, history } = state;
  const sheet = art.sheets[art.template] || newSheet();
  const picture = COLOURING_PICTURES[art.template];
  const show3d = relief && Boolean(picture);

  const say = useCallback((line) => speakGuide(line, { speak, soundOn }), [speak, soundOn]);
  const flush = useCallback(() => {
    if (!pending.current) return;
    clearTimeout(pending.current);
    pending.current = null;
    setSaveFailed(!saveStudio(playerId, current.current.art));
  }, [playerId]);
  // Changes are worked out from the latest sheet, so fast tapping loses none.
  const apply = useCallback((change) => {
    const next = change(current.current.art, current.current.history);
    if (next.art === current.current.art) return false;
    current.current = next;
    kept.set(playerId, next.history);
    setState(next);
    clearTimeout(pending.current);
    pending.current = setTimeout(flush, SAVE_AFTER_MS);
    return true;
  }, [flush, playerId]);

  useEffect(() => { onPhaseChange?.('studio'); }, [onPhaseChange]);
  useEffect(() => {
    const timer = setTimeout(() => speakGuide(HELLO_LINE, { speak, soundOn }), 500);
    return () => { clearTimeout(timer); stopGuide(); };
    // Said once on arrival.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
      flush();
    };
  }, [flush]);
  useEffect(() => {
    shelf.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, []);

  const edit = (next) => apply((a, h) => changeSheet(a, h, next));
  const region = (id, erase) => {
    const now = current.current.art.sheets[current.current.art.template] || newSheet();
    const next = paintRegion(now, id, { colour, material, erase });
    if (next !== now && edit(next)) playSfx?.('pop');
  };
  const choosePicture = (template) => {
    apply((a, h) => (a.template === template ? { art: a, history: h } : { art: { ...a, template }, history: h }));
    if (template === BLANK_SHEET) setRelief(false);
  };
  const chooseColour = (value, name) => {
    setColour(value);
    if (tool === 'eraser') setTool('brush');
    say(name);
  };
  const chooseMaterial = (id) => {
    setMaterial(id);
    if (tool === 'eraser') setTool('brush');
    say(MATERIAL_LINES[id]);
  };
  const clear = () => {
    if (!apply(clearSheet)) return;
    playSfx?.('swish');
    say(CLEAN_LINE);
  };
  const pressed = (on) => ({ 'aria-pressed': on });

  return <main className="art-studio" data-board-focus="" data-art-studio="" data-little={littleMode || undefined} data-picture={art.template}
    onContextMenu={(e) => e.preventDefault()}>
    <nav className="studio-shelf" aria-label="Pictures">
      <button type="button" className="studio-back" aria-label="Go back" onClick={() => { flush(); onBack?.(); }}><ArrowLeft aria-hidden="true"/></button>
      <div ref={shelf} className="studio-pictures">
        {PICTURE_IDS.map((id) => <button key={id} type="button" data-sheet={id} aria-label={COLOURING_PICTURES[id]?.label || 'Blank paper'}
          {...pressed(id === art.template)} onClick={() => choosePicture(id)}>
          <Thumb picture={COLOURING_PICTURES[id]} sheet={art.sheets[id]}/>
        </button>)}
      </div>
    </nav>

    <div className="studio-paper">
      {show3d ? <Suspense fallback={<div className="studio-wait" role="status" aria-label="Making 3D"><Box aria-hidden="true"/></div>}>
        <ColouringRelief key={art.template} picture={picture} sheet={sheet} onPaint={(id) => region(id, tool === 'eraser')}/>
      </Suspense> : <DrawingPaper key={art.template} sheet={sheet} picture={picture} tool={tool} colour={colour} material={material}
        size={SIZES[size][tool === 'eraser' ? 'eraser' : 'brush']} stamp={stamp} stampScale={STAMP_SCALES[size]}
        onChange={edit} onRegion={region} onStamp={() => playSfx?.('pop')}/>}
      {saveFailed && <span className="studio-unsaved" role="alert" aria-label="This device could not save the picture">💾⚠️</span>}
    </div>

    <div className="studio-tools">
      <div className="studio-grid" role="group" aria-label="Colours">
        {PAINTS.map(([value, name]) => <Tap key={value} className="studio-blob" aria-label={`${name} paint`} style={{ '--ink': value }}
          {...pressed(colour === value && tool !== 'eraser')} onTap={() => chooseColour(value, name)}><i/></Tap>)}
        <button type="button" className="studio-pot" aria-label="Mix colours" onClick={() => { flush(); onLaunchGame?.('colormix', { replace: true }); }}>
          <img src="/art/catalog-v3/game-colormix.webp" alt=""/><span>Mix</span>
        </button>
      </div>
      {tool === 'stamp' ? <div className="studio-grid" role="group" aria-label="Stamps">
        {STAMPS.map((item) => <Tap key={item.id} aria-label={`${item.label} stamp`} {...pressed(stamp === item.id)}
          onTap={() => { setStamp(item.id); say(STAMP_LINE); }}>
          <Sample colour={colour} material={material} path={stampPath(item.id)} viewBox="-36 -36 72 72"/>
        </Tap>)}
      </div> : null}
      <div className="studio-grid" role="group" aria-label="Paint textures">
        {TEXTURES.map((item) => <Tap key={item.id} aria-label={`${item.label} paint`} data-material-button={item.id}
          {...pressed(material === item.id && tool !== 'eraser')} onTap={() => chooseMaterial(item.id)}>
          <Sample colour={colour} material={item.id}/>
        </Tap>)}
      </div>
    </div>

    <div className="studio-bar" role="toolbar" aria-label="Tools">
      <Tap className="studio-big studio-undo" aria-label="Undo" disabled={!history[art.template]?.length} onTap={() => apply(undoSheet)}>
        <Undo2 aria-hidden="true"/><span>Undo</span>
      </Tap>
      <div className="studio-group">
        <Tap aria-label="Brush" {...pressed(tool === 'brush')} onTap={() => setTool('brush')}>
          <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 52C18 36 24 62 36 50S46 40 56 46" fill="none" stroke={colour} strokeWidth="9" strokeLinecap="round"/><path d="M26 34 48 8l10 9-24 24Z" fill="#f2b857" stroke="#302459" strokeWidth="3" strokeLinejoin="round"/><path d="m26 34 8 7-13 5Z" fill={colour} stroke="#302459" strokeWidth="3" strokeLinejoin="round"/></svg>
        </Tap>
        <Tap aria-label="Rubber" {...pressed(tool === 'eraser')} onTap={() => setTool('eraser')}>
          <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 40 36 10l22 18-27 30H20Z" fill="#ff9db8" stroke="#302459" strokeWidth="3" strokeLinejoin="round"/><path d="M8 40 20 58h11l5-6-18-23Z" fill="#fff" stroke="#302459" strokeWidth="3" strokeLinejoin="round"/><path d="M34 58h24" stroke="#302459" strokeWidth="4" strokeLinecap="round"/></svg>
        </Tap>
        <Tap aria-label="Stamps" {...pressed(tool === 'stamp')} onTap={() => setTool('stamp')}>
          <Sample colour={colour} material={material} path={stampPath(stamp)} viewBox="-36 -36 72 72"/>
        </Tap>
      </div>
      <div className="studio-group" role="group" aria-label="Size">
        {SIZES.map((item, i) => <Tap key={item.label} aria-label={`${item.label} size`} {...pressed(size === i)} onTap={() => setSize(i)}>
          <b style={{ width: 10 + i * 13, height: 10 + i * 13, background: tool === 'eraser' ? '#ff9db8' : colour }}/>
        </Tap>)}
      </div>
      <div className="studio-group">
        <button type="button" aria-label="Fly the jet" onClick={() => { flush(); onLaunchGame?.('jet', { replace: true }); }}>
          <Rocket aria-hidden="true"/><span>Jet</span>
        </button>
        <Tap className="studio-3d" aria-label="3D picture" disabled={!picture} {...pressed(show3d)} onTap={() => setRelief((on) => !on)}>
          <Box aria-hidden="true"/><span>3D</span>
        </Tap>
      </div>
      <Tap className="studio-big studio-clear" aria-label="Clear" data-empty={isEmpty(sheet) || undefined} onTap={clear}>
        <Trash2 aria-hidden="true"/><span>Clear</span>
      </Tap>
    </div>
  </main>;
}
