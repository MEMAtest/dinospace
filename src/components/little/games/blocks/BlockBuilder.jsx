import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Blocks, Copy, Eraser, Globe2, House, Lightbulb, Moon, Paintbrush, Play, RotateCcw, RotateCw, Square, Star, Sun, Undo2, Volume2, VolumeX,
} from 'lucide-react';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import HandHint from '../../HandHint.jsx';
import { stopGuide } from '../../../../data/guideVoice.js';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import { COLOURS, GRID, PIECE, PIECES, worldArt } from './blockCatalog.js';
import { canPlace, compare, paintAt, place, removeAt, turnFor } from './blockLogic.js';
import { centred, CHALLENGES, STARTS } from './blockPlans.js';
import { readSave, writeSave } from './blockStore.js';
import { SAY } from './blockWords.js';
import { createBlockWorld } from './blockWorld.js';
import BlockPickers from './BlockPickers.jsx';

const NONE = [];
const UNDOS = 40;
const Tool = ({ icon, word, label, className = '', ...rest }) => {
  const Icon = icon;
  return (
  <button type="button" className={`bk-tool ${className}`} aria-label={label ?? word} {...rest}>
    <Icon aria-hidden="true" /><b aria-hidden="true">{word}</b>
  </button>
  );
};

export default function BlockBuilder({ playerId, bigKid, playSfx, speak, soundOn, onToggleSound, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange }) {
  const big = Boolean(bigKid);
  const size = big ? GRID.big : GRID.little;
  const [save, setSave] = useState(() => readSave(playerId, size));
  const saved = useRef(save);
  const [copying, setCopying] = useState(null); // { id, target, blocks }
  const [tool, setTool] = useState('add');
  const [piece, setPiece] = useState('block');
  const [colour, setColour] = useState('red');
  const [going, setGoing] = useState(false);
  const [open, setOpen] = useState(null);
  const [icons, setIcons] = useState({});
  const [thumbs, setThumbs] = useState({});
  const [undoable, setUndoable] = useState(0);
  const [broken, setBroken] = useState(false);
  const [touched, setTouched] = useState(false);
  const host = useRef(null), world = useRef(null), history = useRef({}), build = useRef(false), aimSpot = useRef(null);
  const told = useRef(new Set()), alive = useRef(null);
  useEffect(() => () => clearTimeout(alive.current), []);

  const blocks = copying ? copying.blocks : save.builds[save.world] ?? NONE;
  const context = copying ? 'copy' : save.world;
  const result = copying ? compare(copying.target, copying.blocks, size) : null;
  const done = Boolean(result?.done);
  const fixed = PIECE[piece].fixed;

  const sound = useRef(soundOn);
  useEffect(() => { sound.current = soundOn; }, [soundOn]);
  const say = useCallback((line) => { if (sound.current) speak?.(line); }, [speak]);
  // How a tool works is said once, so it never nags.
  const tell = (line) => { if (!told.current.has(line)) { told.current.add(line); say(line); } };

  const store = useCallback((change) => {
    const next = { ...saved.current, ...change };
    saved.current = next;
    writeSave(playerId, next);
    setSave(next);
  }, [playerId]);

  const setBlocks = (next) => {
    if (copying) setCopying({ ...copying, blocks: next });
    else store({ builds: { ...saved.current.builds, [saved.current.world]: next } });
  };

  const win = (state) => {
    playSfx?.('complete');
    say(SAY.copied);
    // What he has built comes alive by itself.
    clearTimeout(alive.current);
    alive.current = setTimeout(() => { if (world.current) { const acts = world.current.live(true); setGoing(true); if (acts.some((one) => ['drive', 'fly', 'hover'].includes(one))) tell(SAY.steer); } }, 1900);
    if (!saved.current.done.includes(state.id)) {
      store({ done: [...saved.current.done, state.id] });
      onCelebrate?.('You copied it!', 3, 0, 'blockbuilder', { quiet: true, rewardToken: rewardClaimToken('blockbuilder', `copy-${state.id}`) });
      onGameEvent?.('blockbuilder', 'level_completed');
    }
  };

  // Every change can be undone, and is saved at once.
  const change = (next) => {
    const stack = history.current[context] ?? [];
    history.current[context] = [...stack.slice(1 - UNDOS), blocks];
    setUndoable(history.current[context].length);
    setGoing(false);
    setTouched(true);
    setBlocks(next);
    if (copying && compare(copying.target, next, size).done) win(copying);
  };

  const candidate = (hit) => {
    const [x, y, z] = hit.cell;
    return { k: piece, x, y, z, c: fixed ?? colour, r: turnFor(blocks, piece, x, y, z, size) };
  };

  // Building together: the next block glows, and a tap anywhere adds it.
  const together = Boolean(copying) && !big, nextOne = together && !done ? result.missing[0] : null;
  const act = useRef({});
  useEffect(() => {
    act.current = {
      aim(hit) {
        aimSpot.current = hit;
        if (nextOne && !going) return { block: nextOne };
        if (!hit || going || done) return null;
        if (tool !== 'add') return { mark: hit.index };
        const block = candidate(hit);
        return canPlace(blocks, block, size) ? { block } : null;
      },
      tap(hit) {
        setTouched(true);
        if (nextOne && !going) { playSfx?.('clack'); change([...blocks, nextOne]); return; }
        if (going || done) { playSfx?.('boing'); return; }
        const next = tool === 'add' ? place(blocks, candidate(hit), size)
          : tool === 'off' ? removeAt(blocks, hit.index) : paintAt(blocks, hit.index, colour);
        if (!next) { if (tool === 'add') playSfx?.('oops'); return; }
        playSfx?.(tool === 'add' ? 'clack' : tool === 'off' ? 'pop' : 'chime');
        change(next);
      },
      drop(left) { if (left % 4 === 0) playSfx?.(left ? 'tap' : 'sparkle'); },
    };
  });

  useEffect(() => {
    onPhaseChange?.('play');
    const canvas = document.createElement('canvas');
    canvas.className = 'bk-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Your blocks. Tap to add one.');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createBlockWorld(canvas, {
        size,
        reduced: Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
        onAim: (hit) => act.current.aim?.(hit),
        onTap: (hit) => act.current.tap?.(hit),
        onDrop: (left) => act.current.drop?.(left),
        onLost: () => setBroken(true),
      });
      world.current = made;
    } catch (error) {
      console.warn('Block Builder needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
    }
    return () => { world.current = null; made?.dispose(); canvas.remove(); stopGuide(); };
  }, [size, onPhaseChange]);

  const greeted = useRef(false);
  useEffect(() => {
    if (greeted.current) return;
    greeted.current = true;
    if (!blocks.length) say(SAY.start);
  }, [blocks.length, say]);

  useEffect(() => { world.current?.setWorld(save.world); }, [save.world]);
  useEffect(() => { world.current?.setNight(save.night); }, [save.night]);
  useEffect(() => {
    world.current?.setBlocks(blocks, build.current);
    build.current = false;
    if (nextOne) world.current?.preview(nextOne);
    // Only a new block, not every redraw, moves the glow on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks, together]);

  // Little pictures of each piece, in the colour now chosen.
  useEffect(() => {
    if (!world.current) return;
    setIcons(Object.fromEntries(PIECES.map((p) => [p.id, world.current.picture([{ k: p.id, x: 0, y: 0, z: 0, c: p.fixed ?? colour, r: 0 }], 96)])));
  }, [colour, size]);

  const openPicker = (which) => {
    setGoing(false);
    world.current?.live(false);
    playSfx?.('tap');
    if (world.current && which !== 'worlds') {
      const list = which === 'start' ? STARTS.map((s) => [s.id, s.make().filter((b) => b.y > 0 || !['tree', 'dino', 'person', 'lamp'].includes(b.k))]) : CHALLENGES.map((c) => [c.id, c.blocks]);
      const kept = which === 'start' ? save.kept[save.world] : null;
      if (kept) list.push(['kept', kept]);
      setThumbs({ ...Object.fromEntries(list.map(([id, items]) => [id, world.current.picture(items, 220)])) });
    }
    setOpen(which);
    say(which === 'worlds' ? SAY.worlds : SAY.choose);
  };

  // A ready-made build (or the one before it) replaces the board; the old one is
  // kept so it can be brought back.
  const replace = (next, animate) => {
    setOpen(null);
    // An untouched ready-made is not worth keeping over the child's own build.
    const own = blocks.length && !STARTS.some((s) => JSON.stringify(centred(s.make(), size)) === JSON.stringify(blocks));
    if (own) store({ kept: { ...saved.current.kept, [save.world]: blocks } });
    build.current = animate;
    setTool('add');
    change(next);
  };

  const undo = () => {
    const last = history.current[context]?.pop();
    if (!last) return;
    setUndoable(history.current[context].length);
    setGoing(false);
    playSfx?.('swish');
    setBlocks(last);
  };

  const startCopy = (challenge) => {
    setOpen(null);
    history.current.copy = [];
    setUndoable(0);
    const target = centred(challenge.blocks, size);
    setCopying({ id: challenge.id, target, blocks: NONE, picture: thumbs[challenge.id] });
    setTool('add');
    setPiece(target[0].k);
    setColour(target[0].c === 'white' && PIECE[target[0].k].fixed ? colour : target[0].c);
    say(big ? SAY.copy : SAY.together);
  };
  const leaveCopy = () => {
    clearTimeout(alive.current);
    setCopying(null);
    setGoing(false);
    setTool('add');
    setUndoable(history.current[save.world]?.length ?? 0);
  };

  // The bulb shows the next block to add, or the one that does not belong.
  const hint = () => {
    if (!result || done) return;
    setGoing(false);
    say(SAY.hint);
    playSfx?.('sparkle');
    if (result.extra.length) {
      setTool('off');
      world.current?.flag(result.extra[0]);
      return;
    }
    const next = result.missing[0];
    setTool('add');
    setPiece(next.k);
    if (!PIECE[next.k].fixed) setColour(next.c);
    world.current?.preview(next);
  };

  const toggleGo = () => {
    if (going) {
      world.current?.live(false);
      setGoing(false);
      playSfx?.('tap');
      return;
    }
    if (!blocks.length) { playSfx?.('oops'); say(SAY.start); return; }
    const acts = world.current?.live(true) ?? [];
    setGoing(true);
    playSfx?.(acts.includes('fly') || acts.includes('hover') ? 'launch' : acts.includes('drive') ? 'whistle' : 'sparkle');
    if (acts.some((one) => ['drive', 'fly', 'hover'].includes(one))) say(SAY.steer);
    else if (acts.length) say(SAY.alive);
    if (!copying && blocks.length >= 8 && !save.cheered) {
      store({ cheered: true });
      onCelebrate?.('It’s alive!', 2, 0, 'blockbuilder', { quiet: true, rewardToken: rewardClaimToken('blockbuilder', 'first-go') });
      onGameEvent?.('blockbuilder', 'level_completed');
    }
  };

  const choose = (nextPiece) => { setPiece(nextPiece); setTool('add'); setGoing(false); world.current?.live(false); playSfx?.('tap'); };
  const paintWith = (id) => { setColour(id); setTool((t) => (t === 'off' ? 'add' : t)); setGoing(false); world.current?.live(false); playSfx?.('tap'); };
  const pickTool = (next) => {
    setGoing(false);
    world.current?.live(false);
    playSfx?.('tap');
    const value = tool === next ? 'add' : next;
    setTool(value);
    if (value !== 'add') tell(value === 'off' ? SAY.off : SAY.paint);
  };

  const rootRef = useRef(null);
  const shelfPieces = copying ? PIECES.filter((p) => copying.target.some((b) => b.k === p.id)) : PIECES;
  const shelfColours = copying ? COLOURS.filter((c) => copying.target.some((b) => b.c === c.id && !PIECE[b.k].fixed)) : COLOURS;

  return (
    <div ref={rootRef} className={`bk ${big ? '' : 'bk-little'}`} data-together={together || undefined}>
      <div className="bk-back">
        <GameBackButton label="Back" onClick={() => { if (copying) { leaveCopy(); return; } cancelNarration?.(); stopGuide(); onBack?.(); }} />
      </div>
      <button type="button" className="bk-sound" aria-label={soundOn ? 'Mute sound' : 'Turn sound on'} onClick={onToggleSound}>
        {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
      </button>

      <nav className="bk-left" aria-label="Start and places">
        {!copying && <Tool icon={House} word="Start" label="Ready-made builds" onClick={() => openPicker('start')} />}
        {!copying && <Tool icon={Globe2} word="World" onClick={() => openPicker('worlds')} />}
        <Tool icon={big ? Copy : Blocks} word={big ? 'Copy' : 'Build'} label={big ? 'Copy a picture' : 'Build a picture together'} aria-pressed={Boolean(copying)} onClick={() => (copying ? leaveCopy() : openPicker('copy'))} />
        <Tool icon={save.night ? Sun : Moon} word={save.night ? 'Day' : 'Night'} onClick={() => { store({ night: !save.night }); playSfx?.('chime'); say(save.night ? SAY.day : SAY.night); }} />
      </nav>

      <main ref={host} className="bk-stage" data-night={save.night || undefined} data-off={tool === 'off' || undefined} style={{ backgroundImage: `url(${worldArt(copying ? 'meadow' : save.world)})` }}>
        {broken && <p className="bk-broken">The blocks cannot be drawn just now. Go back and try again.</p>}
        <button type="button" className="bk-turn is-left" aria-label="Turn the view left" onClick={() => { world.current?.turn(-Math.PI / 4); playSfx?.('tap'); }}><RotateCcw aria-hidden="true" /></button>
        <button type="button" className="bk-turn is-right" aria-label="Turn the view right" onClick={() => { world.current?.turn(Math.PI / 4); playSfx?.('tap'); }}><RotateCw aria-hidden="true" /></button>
        <span className="bk-spot" />
        {copying && (
          <div className="bk-target" data-done={done || undefined}>
            <img src={copying.picture} alt="The picture to copy" draggable={false} />
            <span className="bk-pips" aria-label={`${result.found} of ${result.total} blocks right`}>
              {copying.target.map((_, i) => <i key={i} data-on={i < result.found || undefined} />)}
            </span>
            {done
              ? <button type="button" className="bk-next" aria-label="More pictures" onClick={() => openPicker('copy')}><Star aria-hidden="true" /><b aria-hidden="true">More</b></button>
              : big && <button type="button" className="bk-hint" aria-label="Show me the next block" onClick={hint}><Lightbulb aria-hidden="true" /></button>}
          </div>
        )}
      </main>

      <nav className="bk-right" aria-label="Tools">
        <Tool icon={Undo2} word="Undo" disabled={!undoable} onClick={undo} />
        <Tool icon={Paintbrush} word="Paint" aria-pressed={tool === 'paint'} onClick={() => pickTool('paint')} />
        <Tool icon={Eraser} word="Off" label="Take a block off" className="bk-off" aria-pressed={tool === 'off'} onClick={() => pickTool('off')} />
        <Tool icon={going ? Square : Play} word={going ? 'Stop' : 'Go'} label={going ? 'Stop' : 'Bring it to life'} className="bk-go" aria-pressed={going} onClick={toggleGo} />
      </nav>

      <div className="bk-shelf">
        <div className="bk-pieces" role="group" aria-label="Pieces">
          {shelfPieces.map((p) => (
            <button key={p.id} type="button" className="bk-piece" aria-label={p.word} aria-pressed={tool === 'add' && piece === p.id} onClick={() => choose(p.id)}>
              {icons[p.id] && <img src={icons[p.id]} alt="" draggable={false} />}
              <b aria-hidden="true">{p.word}</b>
            </button>
          ))}
        </div>
        <div className="bk-colours" role="group" aria-label="Colours">
          {shelfColours.map((c) => (
            <button key={c.id} type="button" className="bk-colour" aria-label={c.id} aria-pressed={colour === c.id} onClick={() => paintWith(c.id)}><i style={{ background: c.hex }} /></button>
          ))}
        </div>
      </div>

      <BlockPickers open={open} thumbs={thumbs} save={save} hasBlocks={blocks.length > 0} onClose={() => setOpen(null)}
        onStart={(s) => { replace(centred(s.make(), size), true); playSfx?.('pop'); }}
        onEmpty={() => { replace(NONE, false); playSfx?.('whoosh'); }}
        onOld={() => { replace(save.kept[save.world], false); playSfx?.('pop'); }}
        onWorld={(id) => { setOpen(null); store({ world: id }); setUndoable(history.current[id]?.length ?? 0); playSfx?.('pop'); }}
        onCopy={startCopy} />
      <HandHint show={!touched && !blocks.length && !open} mode="tap" from={() => rootRef.current?.querySelector('.bk-spot')} />
    </div>
  );
}
