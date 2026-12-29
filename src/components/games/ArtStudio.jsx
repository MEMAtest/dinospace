import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Trash2, Undo2 } from 'lucide-react';
import DrawingPaper from './DrawingPaper.jsx';
import { Sample, Tap } from './StudioBits.jsx';
import { MATERIAL_LINES, PAINTS, SIZES, STUDIO_LINES, STUDIO_SAY } from './studioWords.js';
import ArtShelf from './art/ArtShelf.jsx';
import { PaintPots, StickerSheet, TexturePots, WishCard } from './art/ArtTools.jsx';
import MixBowl from './art/MixBowl.jsx';
import { lifeOf } from './art/artLands.js';
import { readArt, writeArt } from './art/artStore.js';
import { wishesFor, wishState } from './art/artWishes.js';
import { hexOf, keepPaint } from './art/paintMixer.js';
import { stickerUrl } from './art/stickerArt.js';
import './artStudio.css';
import './art/artBits.css';
import { STAMP_SCALES, stampPath } from '../../data/colouringEffects.js';
import { COLOURING_PICTURES } from '../../data/colouringPictures.js';
import { isSticker } from '../../data/artStickers.js';
import { BLANK_SHEET, newSheet } from '../../data/creativeCanvasState.js';
import { changeSheet, clearSheet, isEmpty, openStudio, paintRegion, saveStudio, undoSheet } from '../../data/studioPaper.js';
import { rewardClaimToken } from '../../data/playerRewards.js';
import { speakGuide, stopGuide } from '../../data/guideVoice.js';
import { keepVoices } from '../../data/keepVoices.js';

// The 3D world loads only when a child waves the wand.
const LivingArt = lazy(() => import('./art/LivingArt.jsx'));

// Undo still works after a visit to paint mixing.
const kept = new Map();
const SAVE_AFTER_MS = 300;

export default function ArtStudio({ playerId = 'amari', littleMode, onBack, onLaunchGame, playSfx, speak, soundOn, onPhaseChange, onCelebrate, onGameEvent }) {
  // `wish` holds a sheet of its own, so a wish never paints over his pictures.
  const [state, setState] = useState(() => ({ art: openStudio(playerId), history: kept.get(playerId) || {}, wish: null }));
  const [mine, setMine] = useState(() => readArt(playerId));
  const [tab, setTab] = useState('pictures');
  const [tool, setTool] = useState('brush');
  const [colour, setColour] = useState(PAINTS[0][0]);
  const [material, setMaterial] = useState('smooth');
  const [size, setSize] = useState(1);
  const [stamp, setStamp] = useState('pic-dog');
  const [mixing, setMixing] = useState(false);
  const [alive, setAlive] = useState(false);
  const [helped, setHelped] = useState(null); // the sheet he has been looking at for a while
  const [saveFailed, setSaveFailed] = useState(false);
  const current = useRef(state);
  const pending = useRef(null);
  const wishes = wishesFor(littleMode);
  const { art, history, wish } = state;
  const open = wish ? wish.art : art;
  const past = wish ? wish.history : history;
  const sheet = open.sheets[open.template] || newSheet();
  const picture = COLOURING_PICTURES[open.template];
  const wishNow = wish ? wishState(wish.one, sheet) : null;
  const joy = Boolean(wishNow?.done);

  const say = useCallback((line) => speakGuide(line, { speak, soundOn }), [speak, soundOn]);
  const flush = useCallback(() => {
    if (!pending.current) return;
    clearTimeout(pending.current);
    pending.current = null;
    setSaveFailed(!saveStudio(playerId, current.current.art));
  }, [playerId]);
  const put = useCallback((next) => {
    const changed = next.art !== current.current.art;
    current.current = next;
    kept.set(playerId, next.history);
    setState(next);
    if (!changed) return;
    clearTimeout(pending.current);
    pending.current = setTimeout(flush, SAVE_AFTER_MS);
  }, [flush, playerId]);
  // Changes are worked out from the latest sheet, so fast tapping loses none.
  const apply = useCallback((change) => {
    const now = current.current, from = now.wish ?? now;
    const next = change(from.art, from.history);
    if (next.art === from.art) return false;
    put(now.wish ? { ...now, wish: { ...now.wish, ...next } } : { ...now, ...next });
    return true;
  }, [put]);
  const remember = (change) => {
    const next = { ...mine, ...change };
    setMine(next);
    writeArt(playerId, next);
  };

  useEffect(() => { onPhaseChange?.('studio'); }, [onPhaseChange]);
  useEffect(() => keepVoices(STUDIO_LINES), []);
  useEffect(() => {
    const timer = setTimeout(() => speakGuide(STUDIO_SAY.hello, { speak, soundOn }), 500);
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
  // After a little while, what a wish still needs begins to glow.
  useEffect(() => {
    if (!wish || mixing || alive) return undefined;
    const timer = setTimeout(() => setHelped(sheet), littleMode ? 3500 : 8000);
    return () => clearTimeout(timer);
  }, [alive, littleMode, mixing, sheet, wish]);

  // ---- painting ---------------------------------------------------------------------------------
  const edit = (next) => {
    const now = current.current, was = now.wish && wishState(now.wish.one, now.wish.art.sheets[now.wish.one.picture]).done;
    const done = apply((a, h) => changeSheet(a, h, next));
    if (done && now.wish && !was && wishState(now.wish.one, next).done) granted(now.wish.one, next);
    else if (done) keepWish();
    return done;
  };
  // A wish he has begun waits for him, also after another card or a new visit.
  const keepWish = () => {
    const { wish: on } = current.current;
    if (on) remember({ begun: { ...mine.begun, [on.one.id]: on.art.sheets[on.one.picture].colours } });
  };
  // The wish has come true. On an empty sheet of his own the picture stays for good.
  const granted = (one, painted) => {
    const now = current.current;
    playSfx?.('levelup');
    say(STUDIO_SAY.thanks);
    if (isEmpty(now.art.sheets[one.picture])) put({ ...now, art: { ...now.art, sheets: { ...now.art.sheets, [one.picture]: painted } } });
    const { [one.id]: _, ...begun } = mine.begun;
    remember({ begun, wishes: [...new Set([...mine.wishes, one.id])] });
    onCelebrate?.('A wish came true!', 3, 0, 'artstudio', { quiet: true, rewardToken: rewardClaimToken('artstudio', one.id) });
    onGameEvent?.('artstudio', 'level_completed');
  };
  const region = (id, erase) => {
    const now = current.current.wish ?? current.current, from = now.art.sheets[now.art.template] || newSheet();
    const next = paintRegion(from, id, { colour, material, erase });
    if (next !== from && edit(next)) playSfx?.('pop');
  };
  const clear = () => {
    if (!apply(clearSheet)) return;
    keepWish();
    playSfx?.('swish');
    say(STUDIO_SAY.clean);
  };

  // ---- choosing ---------------------------------------------------------------------------------
  const choosePicture = (template) => {
    const now = current.current;
    put({ ...now, wish: null, art: now.art.template === template ? now.art : { ...now.art, template } });
    playSfx?.('tap');
  };
  const chooseWish = (one) => {
    say(one.say);
    if (wish?.one.id === one.id && !joy) return;
    put({ ...current.current, wish: { one, art: { template: one.picture, sheets: { [one.picture]: { ...newSheet(), colours: mine.begun[one.id] ?? {} } } }, history: {} } });
    setTool('brush');
    setMaterial('smooth');
  };
  const chooseTab = (next) => {
    setTab(next);
    playSfx?.('tap');
    if (next === 'wishes' && !wish) say(STUDIO_SAY.wishes);
  };
  const chooseColour = (value, name, mixed) => {
    setColour(value);
    if (tool === 'eraser' || (tool === 'stamp' && isSticker(stamp))) setTool('brush');
    say(mixed ? `${name}!` : name);
  };
  const chooseMaterial = (id) => {
    setMaterial(id);
    if (tool === 'eraser') setTool('brush');
    say(MATERIAL_LINES[id]);
  };
  const takePaint = (hex) => {
    remember({ own: keepPaint(mine.own, hex) });
    setColour(hex);
    if (tool !== 'brush') setTool('brush');
    setMixing(false);
    playSfx?.('chime');
  };
  const wave = () => {
    if (!picture && isEmpty(sheet)) {
      say(STUDIO_SAY.empty);
      return;
    }
    flush();
    playSfx?.('chime');
    if (!mine.woke.includes(open.template)) remember({ woke: [...mine.woke, open.template] });
    setAlive(true);
  };

  // ---- what glows: only while a wish waits, and only after a pause --------------------------------
  const helping = Boolean(wish) && helped === sheet && !joy;
  const ready = helping && tool === 'brush' ? wishNow.left.filter((part) => wish.one.want[part] === colour) : [];
  const nextInk = helping && !ready.length ? wish.one.want[wishNow.left[0]] : null;
  const needs = wish?.one.mixes.find((name) => !mine.own.includes(hexOf(name)) && wishNow.left.some((part) => wish.one.want[part] === hexOf(name))) ?? null;
  const pressed = (on) => ({ 'aria-pressed': on });

  if (alive) return <main className="art-studio" data-alive="" data-board-focus="" data-art-studio="" onContextMenu={(e) => e.preventDefault()}>
    <Suspense fallback={<div className="live-wait" role="status" aria-label="Waking up"><i/><i/><i/></div>}>
      <LivingArt id={open.template} sheet={sheet} art={art} soundOn={soundOn} say={say} playSfx={playSfx} onBack={() => { stopGuide(); setAlive(false); }}/>
    </Suspense>
  </main>;

  return <main className="art-studio" data-board-focus="" data-art-studio="" data-little={littleMode || undefined} data-picture={open.template}
    data-wish={wish?.one.id} onContextMenu={(e) => e.preventDefault()}>
    <ArtShelf art={art} wishes={wishes} wish={wish?.one} done={mine.wishes} woke={mine.woke} tab={tab} onTab={chooseTab} onPicture={choosePicture} onWish={chooseWish}
      onBack={() => { flush(); onBack?.(); }}/>

    <div className="studio-paper">
      <DrawingPaper key={wish ? wish.one.id : open.template} sheet={sheet} picture={picture} tool={tool} colour={colour} material={material}
        size={SIZES[size][tool === 'eraser' ? 'eraser' : 'brush']} stamp={stamp} stampScale={STAMP_SCALES[size]} glow={ready} ground={picture && lifeOf(open.template).land} fills={Boolean(wish)}
        onChange={edit} onRegion={region} onStamp={() => playSfx?.('pop')}/>
      {saveFailed && <span className="studio-unsaved" role="alert" aria-label="This device could not save the picture">💾⚠️</span>}
    </div>

    <div className="studio-tools">
      {wish && <WishCard wish={wish.one} state={wishNow} own={mine.own} joy={joy} onSay={() => say(joy ? STUDIO_SAY.wand : wish.one.say)}/>}
      <PaintPots colour={colour} erasing={tool === 'eraser'} own={mine.own} glow={nextInk} glowMix={Boolean(needs && nextInk === hexOf(needs))}
        onColour={chooseColour} onMix={() => { say(STUDIO_SAY.mix); setMixing(true); }}/>
      {tool === 'stamp' && <StickerSheet stamp={stamp} colour={colour} material={material} onStamp={(id) => { setStamp(id); say(STUDIO_SAY.stamp); }}/>}
      {!(tool === 'stamp' || (wish && littleMode)) && <TexturePots colour={colour} material={material} erasing={tool === 'eraser'} onMaterial={chooseMaterial}/>}
    </div>

    <div className="studio-bar" role="toolbar" aria-label="Tools">
      <Tap className="studio-big studio-undo" aria-label="Undo" disabled={!past[open.template]?.length} onTap={() => { if (apply(undoSheet)) keepWish(); }}><Undo2 aria-hidden="true"/></Tap>
      <div className="studio-group">
        <Tap aria-label="Brush" {...pressed(tool === 'brush')} onTap={() => setTool('brush')}>
          <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 52C18 36 24 62 36 50S46 40 56 46" fill="none" stroke={colour} strokeWidth="9" strokeLinecap="round"/><path d="M26 34 48 8l10 9-24 24Z" fill="#f2b857" stroke="#302459" strokeWidth="3" strokeLinejoin="round"/><path d="m26 34 8 7-13 5Z" fill={colour} stroke="#302459" strokeWidth="3" strokeLinejoin="round"/></svg>
        </Tap>
        <Tap aria-label="Rubber" {...pressed(tool === 'eraser')} onTap={() => setTool('eraser')}>
          <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 40 36 10l22 18-27 30H20Z" fill="#ff9db8" stroke="#302459" strokeWidth="3" strokeLinejoin="round"/><path d="M8 40 20 58h11l5-6-18-23Z" fill="#fff" stroke="#302459" strokeWidth="3" strokeLinejoin="round"/><path d="M34 58h24" stroke="#302459" strokeWidth="4" strokeLinecap="round"/></svg>
        </Tap>
        <Tap aria-label="Stickers" {...pressed(tool === 'stamp')} onTap={() => setTool('stamp')}>
          {isSticker(stamp) ? <img src={stickerUrl(stamp)} alt="" draggable={false}/> : <Sample colour={colour} material={material} path={stampPath(stamp)} viewBox="-36 -36 72 72"/>}
        </Tap>
      </div>
      <div className="studio-group" role="group" aria-label="Size">
        {SIZES.map((item, i) => <Tap key={item.label} aria-label={`${item.label} size`} {...pressed(size === i)} onTap={() => setSize(i)}>
          <b style={{ width: 10 + i * 13, height: 10 + i * 13, background: tool === 'eraser' ? '#ff9db8' : colour }}/>
        </Tap>)}
      </div>
      <button type="button" className="studio-big studio-wand" aria-label="Magic wand: wake the picture up" data-glow={joy || undefined} onClick={wave}>
        <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 57 33 31" stroke="#302459" strokeWidth="10" strokeLinecap="round"/><path d="M8 57 33 31" stroke="#7a52e0" strokeWidth="5.5" strokeLinecap="round"/><path d="M41 5l5.6 11.3 12.4 1.8-9 8.8 2.1 12.4L41 33.400l-11.100 5.900 2.100-12.400-9-8.800 12.400-1.800Z" fill="#ffd23c" stroke="#302459" strokeWidth="3" strokeLinejoin="round"/><path d="M36 17l4-6" stroke="#fff" strokeWidth="3" strokeLinecap="round"/><path d="M14 12v10M9 17h10M56 44v10M51 49h10" stroke="#fff" strokeWidth="3.500" strokeLinecap="round"/></svg>
      </button>
      <Tap className="studio-big studio-clear" aria-label="Clear" data-empty={isEmpty(sheet) || undefined} onTap={clear}><Trash2 aria-hidden="true"/></Tap>
    </div>
    {mixing && <MixBowl paints={PAINTS} want={needs} say={say} playSfx={playSfx} onTake={takePaint} onClose={() => setMixing(false)}
      onLab={() => { flush(); onLaunchGame?.('colormix', { replace: true }); }}/>}
  </main>;
}
