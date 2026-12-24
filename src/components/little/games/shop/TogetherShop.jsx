import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import HandHint from '../../HandHint.jsx';
import Face, { ART } from '../../together/Face.jsx';
import TurnSides from '../../together/TurnSides.jsx';
import { PAIR_SAY } from '../../together/togetherWords.js';
import { speakGuide, stopGuide } from '../../../../data/guideVoice.js';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import { MONEY, price, sum } from './money.js';
import { GOODS, hintLevel, nextStep, takeBack } from './shopPlan.js';
import { readShop } from './shopStore.js';
import { LOOKS } from './shopModels.js';
import { createShopWorld } from './shopWorld.js';
import { SAY, THANKS, oneOf, poundsLine, sayTime } from './shopWords.js';
import { ROUND, activeOf, choose, coinsForPay, money, newTurn, nextTurn, other, priceList, ready, roundWon, scan, totalOf, unchoose, wantedNow } from './togetherPlan.js';
import { Choose, Find, Money } from './TogetherPanels.jsx';
import { Icon } from './ShopIcons.jsx';
import './shop.css';
import './togetherShop.css';

// The Shop for two. It reads each boy's saved shop to suit him, and writes
// nothing back: no levels, no takings, no records.
const TogetherShop = ({ playerId, bigKid, playSfx, soundOn, onToggleSound, cancelNarration, onLeave, onCelebrate }) => {
  const [mine] = useState(() => readShop(playerId, Boolean(bigKid)));
  const [boys] = useState(() => ({ amari: readShop('amari', true), askia: readShop('askia', false) }));
  const shop = mine.shop, names = useMemo(() => GOODS[shop].slice(0, mine.stock[shop]), [mine, shop]);
  const [state, setState] = useState(() => newTurn()), now = useRef(state);
  // While something is still flying, the last step stays on screen.
  const [held, setHeld] = useState(null), busy = useRef(false);
  const view = held ?? state;
  const [pictures, setPictures] = useState({}), [worlds, setWorlds] = useState(0), [broken, setBroken] = useState(false);
  const [nudge, setNudge] = useState(0), [touches, setTouches] = useState(0), [ghost, setGhost] = useState(null), [wrong, setWrong] = useState(0);
  const [party, setParty] = useState(null);
  const host = useRef(null), world = useRef(null), root = useRef(null);
  const reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const tags = useMemo(() => priceList({ keeper: view.keeper, shop, stock: names.length, amari: boys.amari, askia: boys.askia }), [boys, names.length, shop, view.keeper]);

  const sound = useRef(soundOn), until = useRef(0), talk = useRef(null);
  useEffect(() => { sound.current = soundOn; if (!soundOn) stopGuide(); }, [soundOn]);
  const say = useCallback((line) => { clearTimeout(talk.current); until.current = performance.now() + sayTime(line); speakGuide(line, { soundOn: sound.current }); }, []);
  const sayNext = useCallback((line) => { clearTimeout(talk.current); talk.current = setTimeout(() => say(line), Math.max(0, until.current - performance.now())); }, [say]);
  const jobs = useRef(new Set());
  const soon = useCallback((ms, run) => { const job = setTimeout(() => { jobs.current.delete(job); run(); }, ms); jobs.current.add(job); }, []);
  useEffect(() => { const waiting = jobs.current; return () => { waiting.forEach(clearTimeout); waiting.clear(); clearTimeout(talk.current); stopGuide(); }; }, []);

  // ---- the 3D shop ------------------------------------------------------
  useEffect(() => {
    const canvas = document.createElement('canvas'), box = host.current;
    canvas.className = 'sh-canvas'; canvas.setAttribute('aria-hidden', 'true');
    box.prepend(canvas);
    let made = null;
    try {
      made = createShopWorld(canvas, { big: true, reduced, faces: ART, onLost: () => { if (worlds < 2) setWorlds(worlds + 1); else setBroken(true); } });
      world.current = made;
      made.setShop({ shop, stock: mine.stock[shop], decor: mine.decor[shop], paint: mine.paint[shop] });
      const shots = Object.fromEntries([...MONEY.map((value) => [`coin-${value}`, made.snap('coin', value)]), ...names.map((name) => [`good-${name}`, made.snap('good', name)])]);
      queueMicrotask(() => { if (world.current !== made) return; setPictures(shots); made.enter(other(now.current.keeper)); });
    } catch (error) {
      console.warn('The shop needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
    }
    return () => { world.current = null; made?.dispose(); canvas.remove(); };
  }, [mine, names, reduced, shop, worlds]);

  // ---- one step on --------------------------------------------------------
  const commit = useCallback((next, show, wait = 900) => {
    now.current = next; setState(next); setNudge(0);
    if (!show) return;
    busy.current = true; setHeld(show);
    soon(wait, () => { busy.current = false; setHeld(null); });
  }, [soon]);
  const touched = () => { setNudge(0); setTouches((n) => n + 1); };
  const oops = (line) => { setWrong((n) => n + 1); playSfx?.('oops'); say(line); };

  const finish = (next, show, wait) => {
    const w = world.current;
    commit(next, show, wait);
    soon(wait, () => {
      w?.openTill(); w?.clearRack({ to: next.keeper === 'amari' ? 'pet' : 'till' }); w?.mood('happy'); w?.cheer(); w?.party();
      const won = roundWon(next);
      playSfx?.(won ? 'levelup-big' : 'till');
      say(won ? PAIR_SAY.done : THANKS[next.served % THANKS.length]);
      // The boy who is logged in gets his usual stars, once for each round.
      if (won) onCelebrate?.(PAIR_SAY.done, 2, 0, 'shop', { quiet: true, rewardToken: rewardClaimToken('shop', `together-${Date.now()}-${next.served}`) });
      setParty({ won, ready: false });
      soon(900, () => setParty({ won, ready: true }));
    });
  };

  const pickThing = (name) => {
    const old = now.current, w = world.current;
    if (busy.current || !w) return;
    touched();
    if (old.phase === 'choose') {
      const next = choose(old, name);
      if (next === old) return;
      playSfx?.('pop'); w.wiggle(name); say(oneOf(name));
      commit(next, next.phase === 'choose' ? null : { ...old, order: next.order }, 1500);
      return;
    }
    const { state: next, ok, idle } = scan(old, name, tags, coinsForPay(old, boys.amari));
    if (idle) return;
    if (!ok) { commit(next); w.refuse(name); oops(SAY.notThat); return; }
    playSfx?.('till'); w.toBag(name); w.write(price(totalOf(next.bag, tags)));
    commit(next, next.phase === 'find' ? null : { ...old, bag: next.bag }, 1700);
  };
  const giveCoin = (value, from) => {
    const old = now.current, w = world.current;
    if (busy.current || !w) return;
    touched();
    const { state: next, ok, done, idle } = money(old, value, boys.amari);
    if (idle) return;
    const little = old.round.customer.kind === 'match';
    if (!ok) { commit(next); w.refuseCoin(value, from); oops(little ? SAY.notFit : SAY.tooMuch); return; }
    playSfx?.('coin'); w.layCoin(value, from, { till: little });
    const coins = [...old.round.paid, value];
    const landed = little ? null : poundsLine((old.phase === 'change' ? old.round.customer.total : 0) + sum(coins));
    if (landed) say(landed);
    if (!done) { commit(next); return; }
    const show = { ...old, round: { ...old.round, paid: coins, phase: 'done' } };
    if (next.phase === 'done') finish(next, show, old.phase === 'change' ? 2400 : 1300);
    else commit(next, show, 1400);
  };
  const undo = () => {
    const old = now.current;
    if (busy.current || !old.round?.paid.length) return;
    touched(); playSfx?.('tap'); world.current?.liftCoin();
    commit({ ...old, round: takeBack(old.round) });
  };
  const remove = (index) => { if (busy.current) return; touched(); playSfx?.('tap'); commit(unchoose(now.current, index)); };
  const allChosen = () => { if (busy.current) return; touched(); playSfx?.('success'); commit(ready(now.current)); };
  const restart = (swap) => {
    const w = world.current;
    if (busy.current || !w || (party && !party.ready)) return;
    const next = nextTurn(now.current, swap);
    touched(); setParty(null); playSfx?.('doorbell'); w.write('');
    if (swap) say(PAIR_SAY.swap);
    busy.current = true; commit(next);
    // One walks out with the bag, and the next customer walks in.
    w.leave(() => soon(500, () => { w.enter(other(next.keeper)); busy.current = false; }));
  };

  // ---- what to say at each new step ------------------------------------------
  const active = party ? null : activeOf(view), turn = `${view.served}-${view.keeper}-${view.phase}`;
  useEffect(() => {
    if (view.phase === 'choose') sayNext(PAIR_SAY.like);
    else if (view.phase === 'find') sayNext(PAIR_SAY.find);
    else if (view.phase === 'pay') sayNext(PAIR_SAY.pay);
    else if (view.phase === 'change') sayNext(SAY.change);
  }, [sayNext, turn, view.phase]);

  // ---- help that grows --------------------------------------------------------
  const working = active && !held && !broken;
  const level = working ? Math.max(hintLevel(view), view.round ? hintLevel(view.round) : 0, nudge) : 0;
  let key = null;
  if (working && view.phase === 'choose') key = view.order.length ? 'ready' : `good-${names[view.served % names.length]}`;
  else if (working && view.phase === 'find') key = `good-${wantedNow(view)[0]}`;
  else if (working && view.round) key = `coin-${nextStep(view.round)?.coin}`;
  useEffect(() => {
    if (!working || nudge >= 3) return undefined;
    const timer = setTimeout(() => setNudge((n) => (n ? 3 : 1)), nudge ? 4000 : active === 'askia' ? 5000 : 9000);
    return () => clearTimeout(timer);
  }, [active, nudge, touches, turn, working]);

  // ---- tap, or drag up into the shop -------------------------------------------
  const drag = useRef(null), skip = useRef(false);
  const hold = (kind, id) => {
    const act = (from) => (kind === 'good' ? pickThing(id) : giveCoin(id, from));
    return {
      onPointerDown: (event) => { if (event.button || busy.current) return; skip.current = false; drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, on: false }; try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* the finger already left */ } },
      onPointerMove: (event) => {
        const d = drag.current;
        if (!d || d.pointer !== event.pointerId || (!d.on && Math.hypot(event.clientX - d.x, event.clientY - d.y) < 9)) return;
        d.on = true; setGhost({ turn, src: pictures[`${kind}-${id}`], x: event.clientX, y: event.clientY, w: event.currentTarget.querySelector('img')?.offsetWidth });
      },
      onPointerUp: (event) => {
        const d = drag.current; drag.current = null; setGhost(null);
        if (!d?.on) return;
        skip.current = true;
        if (d.y - event.clientY > 50) act({ x: event.clientX, y: event.clientY });
      },
      onPointerCancel: () => { drag.current = null; setGhost(null); },
      onClick: (event) => {
        if (skip.current) { skip.current = false; return; }
        const r = event.currentTarget.getBoundingClientRect();
        act({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      },
    };
  };

  const help = { key, level };
  const panel = !active || broken ? null
    : view.phase === 'choose' ? <Choose view={view} names={names} pictures={pictures} help={help} hold={hold} onRemove={remove} onReady={allChosen} />
      : view.phase === 'find' ? <Find view={view} names={names} tags={tags} pictures={pictures} help={help} hold={hold} />
        : view.round ? <Money view={view} pictures={pictures} help={help} hold={hold} onUndo={undo} /> : null;
  const inRound = view.served % ROUND || (view.phase === 'done' ? ROUND : 0);
  const look = LOOKS[shop];

  return <div ref={root} className="sh-game tg-game" data-board-focus="" data-little-game="shop" data-together="" data-phase={view.phase} data-keeper={view.keeper} style={{ '--air': look.air }}>
    <header className="little-focus-header game-back-bar">
      <GameBackButton onClick={onLeave} label="Back to the shop" />
      <h1 className="sr-only">The Shop, together</h1>
      <div className="tg-dots" role="img" aria-label={`${inRound} of ${ROUND} customers served`}>{Array.from({ length: ROUND }, (_, i) => <i key={i} data-on={i < inRound || undefined}>★</i>)}<Icon id="gift" /></div>
      <button type="button" className="sh-top tg-swap" disabled={view.phase !== 'choose' || view.order.length > 0 || Boolean(held)} onClick={() => restart(true)} aria-label="Change jobs"><Swap /><b aria-hidden="true">Swap</b></button>
      <button type="button" className="sh-top" onClick={() => { cancelNarration?.(); onToggleSound?.(); }} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}><Icon id={soundOn ? 'on' : 'off'} /><b aria-hidden="true">Sound</b></button>
    </header>
    <main className="sh-stage" ref={host}>
      {broken && <div className="sh-broken"><Icon id="shops" /><p>The shop is resting on this tablet.</p></div>}
      <div className="tg-jobs" aria-label={`${view.keeper === 'amari' ? 'Amari' : 'Askia'} is the shopkeeper`} role="img"><Face who={view.keeper} /><Icon id="shops" /></div>
    </main>
    <TurnSides active={active} turn={turn} say={say} cheer={wrong} sides={{ askia: active === 'askia' ? panel : null, amari: active === 'amari' ? panel : null }} />
    {party && <div className="tg-party" role="dialog" aria-label={PAIR_SAY.done} data-won={party.won || undefined}>
      <div className="tg-faces"><Face who="askia" /><span aria-hidden="true">{party.won ? '🎁' : '⭐'}</span><Face who="amari" /></div>
      <div className="tg-choices">
        <button type="button" onClick={() => restart(false)} aria-label="Next customer" data-next=""><span aria-hidden="true">▶</span><b aria-hidden="true">Again</b></button>
        <button type="button" onClick={() => restart(true)} aria-label="Change jobs" data-swap=""><Swap /><b aria-hidden="true">Swap</b></button>
      </div>
    </div>}
    {ghost && ghost.turn === turn && active && <img className="sh-ghost" src={ghost.src} alt="" style={{ left: ghost.x, top: ghost.y, width: ghost.w }} />}
    <HandHint key={`${key}-${turn}-${view.bag.length}-${view.round?.paid.length}`} show={Boolean(key) && level >= 3} mode="tap" from={() => root.current?.querySelector(`.tg-side[data-on] [data-key="${key}"]`)} />
  </div>;
};

const Swap = () => <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#334a68" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 24h38L40 13M52 41H14l10 11" /></svg>;

export default TogetherShop;
