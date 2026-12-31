import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import HandHint from '../../HandHint.jsx';
import { speakGuide, stopGuide } from '../../../../data/guideVoice.js';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import { MONEY, coinsFor, leftAsCoins, price, sum } from './money.js';
import { GOODS, SHOPS, earned, hatFor, hintLevel, leftToPay, makeCustomer, newRound, nextStep, pay, perDay, petFor, serve, slotsLeft, takeBack, treatsFor, wanted } from './shopPlan.js';
import { banked, buy, dayDone, readShop, writeShop } from './shopStore.js';
import { LOOKS } from './shopModels.js';
import { createShopWorld } from './shopWorld.js';
import { COUNT, SAY, SHOP_NAMES, TELL, THANKS, asks, goodName, poundsLine, sayTime } from './shopWords.js';
import { Icon } from './ShopIcons.jsx';
import { Coin, Count, Slots } from './ShopPay.jsx';
import { Shops, Treats } from './ShopCards.jsx';
import ShopHelp from './ShopHelp.jsx';
import { isJob, jobDone, jobKind } from './jobs/jobPlan.js';
import { JOB_NAMES } from './jobs/jobWords.js';
import { useShopJob } from './jobs/useShopJob.js';
import TogetherShop from './TogetherShop.jsx';
import TogetherButton from '../../together/TogetherButton.jsx';
import { luckOf } from '../../../../data/luck.js';
import './shop.css';
import './togetherShop.css';

const JOB_PIC = { scales: '⚖️', shelf: '🧺', gift: '🎁', bags: '🛍️' };
const MAKE_PIC = { fruit: '🍉', toys: '🧸', bakery: '🎂', space: '🚀', dino: '🥚', ices: '🍦', garden: '🌷' };
const jobPic = (kind, shop) => JOB_PIC[kind] ?? MAKE_PIC[shop];
const centreOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

const Shop = ({ playerId, bigKid, playSfx, soundOn, onToggleSound, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange, onTogether }) => {
  const big = Boolean(bigKid);
  const [save, setSave] = useState(() => readShop(playerId, big));
  // His own place in the line of customers.
  const [luck] = useState(() => luckOf(playerId, 'shop'));
  const now = useRef(save);
  const [round, setRound] = useState(null), play = useRef(null);
  // enter → serve → pay → bye, with a job in between, and at the end of the day treat → bring.
  const [stage, setStage] = useState('enter'), stageNow = useRef('enter');
  const [spots, setSpots] = useState(null), [pictures, setPictures] = useState({});
  const [broken, setBroken] = useState(false), [worlds, setWorlds] = useState(0);
  const [panel, setPanel] = useState(null);
  const [nudge, setNudge] = useState(0), [touches, setTouches] = useState(0), [ghost, setGhost] = useState(null), [holding, setHolding] = useState(false);
  const host = useRef(null), game = useRef(null), world = useRef(null), drawer = useRef(null), goodButtons = useRef({}), coinButtons = useRef({}), bagSpot = useRef(null), paySpot = useRef(null);
  const reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);

  // ---- speaking ----------------------------------------------------------
  const sound = useRef(soundOn), until = useRef(0), talk = useRef(null), said = useRef({});
  useEffect(() => { sound.current = soundOn; if (!soundOn) stopGuide(); }, [soundOn]);
  const say = useCallback((line) => { clearTimeout(talk.current); until.current = performance.now() + sayTime(line); speakGuide(line, { soundOn: sound.current }); }, []);
  // Waits for the line before it, unless something newer is said first.
  const sayNext = useCallback((line) => { clearTimeout(talk.current); talk.current = setTimeout(() => say(line), Math.max(0, until.current - performance.now())); }, [say]);
  const few = useCallback((id, times = 2) => { said.current[id] = (said.current[id] ?? 0) + 1; return said.current[id] <= times; }, []);

  // ---- things that happen a little later -----------------------------------
  const jobs = useRef(new Set());
  const soon = useCallback((ms, run) => { const job = setTimeout(() => { jobs.current.delete(job); run(); }, ms); jobs.current.add(job); }, []);
  const stopJobs = useCallback(() => { jobs.current.forEach(clearTimeout); jobs.current.clear(); clearTimeout(talk.current); }, []);
  useEffect(() => () => { stopJobs(); stopGuide(); }, [stopJobs]);

  const store = useCallback((next) => { now.current = next; writeShop(playerId, next); setSave(next); }, [playerId]);
  const show = useCallback((next) => { play.current = next; setRound(next); }, []);
  const go = useCallback((next) => { stageNow.current = next; setStage(next); }, []);
  const awake = useRef(false);
  const touched = useCallback(() => { awake.current = true; setNudge(0); setTouches((n) => n + 1); }, []);
  useEffect(() => { onPhaseChange?.('play'); }, [onPhaseChange]);

  // ---- the next customer -----------------------------------------------------
  const flow = useRef({});
  const dress = useCallback((v) => world.current?.setShop({ shop: v.shop, stock: v.stock[v.shop], decor: v.decor[v.shop], paint: v.paint[v.shop] }), []);
  const next = useCallback(() => {
    const v = now.current, w = world.current;
    if (!w) return;
    if (dayDone(v, big)) { flow.current.evening(); return; }
    if (isJob(v)) { flow.current.job(v); return; }
    const customer = makeCustomer({ big, level: v.level, atLevel: v.atLevel, shop: v.shop, stock: v.stock[v.shop], day: v.day + luck, served: v.served + luck });
    show(newRound(customer)); go('enter'); setNudge(0); w.write('');
    playSfx?.('doorbell');
    if (few('open', 1) && !v.served) say(SAY.open);
    w.enter(customer.pet, () => { go('serve'); sayNext(asks(customer)); }, hatFor(v.served + luck));
  }, [big, few, go, luck, playSfx, say, sayNext, show]);

  // Another customer or job is done. A day nobody played earns no stars.
  const moveOn = useCallback((after) => {
    store(after);
    if (!dayDone(after, big) || !awake.current) return;
    awake.current = false;
    onCelebrate?.('The shop had a lovely day!', 2, 0, 'shop', { quiet: true, rewardToken: rewardClaimToken('shop', `day-${after.day}`) });
    onGameEvent?.('shop', 'level_completed');
  }, [big, onCelebrate, onGameEvent, store]);

  // ---- the other jobs: weighing, tidying, wrapping and sharing out --------------
  const jobOver = useCallback(() => moveOn(jobDone(now.current)), [moveOn]);
  const chore = useShopJob({ luck, world, on: stage === 'job', big, paused: Boolean(panel) || broken, say, sayTime, playSfx, soon, touched, onDone: jobOver, onLeft: next });
  const { begin: beginJob, event: jobEvent, mark: jobMark, pointing: jobHand, job, table, again } = chore;

  const finish = useCallback((done) => {
    const v = now.current, w = world.current;
    go('bye');
    playSfx?.('till');
    w.openTill(); w.clearRack({ to: done.customer.kind === 'change' ? 'pet' : 'till' });
    w.mood('happy'); w.cheer();
    say(THANKS[v.served % THANKS.length]);
    const after = banked(v, { total: earned(done), wrong: done.wrong }, big);
    moveOn(after);
    soon(1150, () => w.leave(() => soon(700, next)));
  }, [big, go, moveOn, next, playSfx, say, soon]);

  const toPay = useCallback((after) => {
    const { customer } = after, w = world.current, { kind } = customer;
    if (after.phase === 'done') {
      // Finding the right thing was the whole puzzle, so the money is easy.
      const coins = kind === 'afford' ? customer.money : coinsFor(customer.total, customer.coins);
      go('bye'); w.write(price(earned(after)));
      w.give(coins, () => finish(after));
      return;
    }
    go('pay'); setNudge(0);
    w.openTill();
    playSfx?.('till');
    if (kind === 'change') w.give([customer.given], () => {});
    w.write(kind === 'match' ? '' : kind === 'add' ? '?' : price(customer.total));
    if (few(kind, kind === 'match' ? 2 : 3)) sayNext(kind === 'match' ? SAY.coin : SAY[kind]); else if (kind === 'match' && customer.coins.length > 1 && few('shape', 2)) sayNext(SAY.shape);
  }, [few, finish, go, playSfx, sayNext]);

  // ---- one thing into the bag, one coin into the till --------------------------
  const giveGood = useCallback((name) => {
    const w = world.current, old = play.current;
    if (!w || stageNow.current !== 'serve' || !old) return false;
    const { round: after, ok, full } = serve(old, name);
    show(after);
    if (!ok) {
      const { kind } = after.customer;
      playSfx?.('oops'); w.refuse(name);
      say(kind === 'cheaper' ? SAY.costsMore : kind === 'afford' ? SAY.tooDear : hintLevel(after) >= 3 ? SAY.shiny : SAY.notThat);
      return true;
    }
    setNudge(0); playSfx?.('pop');
    if (after.customer.kind === 'match' && after.customer.wants.length > 1) say(COUNT[after.bag.length - 1]);
    if (full) { stageNow.current = 'packing'; w.toBag(name, () => soon(420, () => toPay(after))); } else w.toBag(name);
    return true;
  }, [playSfx, say, show, soon, toPay]);

  const giveCoin = useCallback((value, from) => {
    const w = world.current, old = play.current;
    if (!w || stageNow.current !== 'pay' || !old) return;
    const { round: after, ok, done, idle } = pay(old, value), little = after.customer.kind === 'match';
    if (idle) return;
    show(after);
    if (!ok) { playSfx?.('oops'); w.refuseCoin(value, from); say(hintLevel(after) >= 3 ? SAY.shiny : little ? SAY.notFit : SAY.tooMuch); return; }
    setNudge(0); playSfx?.('coin');
    w.layCoin(value, from, { till: little });
    if (little && after.customer.slots.length > 1) say(COUNT[after.paid.length - 1]);
    // Each whole pound or half is said as he lands on it: "Four pounds!"
    const landed = little ? null : poundsLine((after.customer.kind === 'change' ? after.customer.total : 0) + sum(after.paid));
    if (landed) say(landed);
    if (!little && after.paid.length === 9 && !done && after.customer.coins.some((coin) => coin > value && coin <= leftToPay(after)) && few('bigger', 2)) say(SAY.bigger);
    if (done) { stageNow.current = 'packing'; const change = after.customer.kind === 'change'; if (!little) w.write(price(change ? after.customer.target : after.customer.total)); soon(little ? 750 : change ? 2400 : landed ? 1300 : 950, () => finish(after)); }
  }, [few, finish, playSfx, say, show, soon]);

  // ---- the end of the day --------------------------------------------------------
  const evening = useCallback(() => {
    go('treat'); show(null);
    playSfx?.('levelup-big'); world.current?.party();
    say(SAY.treat);
  }, [go, playSfx, say, show]);
  useEffect(() => { flow.current.evening = evening; flow.current.next = next; flow.current.job = (v) => { show(null); go('job'); setNudge(0); playSfx?.('whoosh'); beginJob(v); }; }, [beginJob, evening, go, next, playSfx, show]);
  const choose = (treat) => {
    if (stageNow.current !== 'treat') return;
    touched();
    const after = buy(now.current, treat, big), w = world.current, morning = () => { say(SAY.newDay); soon(1500, next); };
    store(after); go('bring');
    if (treat.type === 'good' || treat.type === 'decor') { playSfx?.('whistle'); say(SAY.arrive); w.bring(treat, () => { playSfx?.('success'); soon(500, morning); }); return; }
    playSfx?.('success'); dress(after); w.party();
    if (treat.type === 'shop') { say(`${SHOP_NAMES[treat.id]}!`); soon(1700, morning); } else soon(900, morning);
  };
  const visit = (id) => {
    touched(); setPanel(null);
    if (id === now.current.shop || ['treat', 'bring'].includes(stageNow.current)) { stopGuide(); return; }
    stopJobs(); world.current?.job.leave(); playSfx?.('doorbell');
    store({ ...now.current, shop: id }); dress(now.current);
    say(`${SHOP_NAMES[id]}!`); show(null); go('enter');
    soon(900, next);
  };

  // ---- the 3D shop, made once ------------------------------------------------------
  const act = useRef({});
  useEffect(() => {
    const canvas = document.createElement('canvas'), box = host.current;
    canvas.className = 'sh-canvas'; canvas.setAttribute('aria-hidden', 'true');
    box.prepend(canvas);
    let made = null;
    try {
      made = createShopWorld(canvas, {
        big, reduced,
        onJob: jobEvent,
        onPoke: (id, good) => act.current.poke?.(id, good),
        onFrame: (moved) => { if (moved) setSpots(world.current?.spots() ?? null); },
        onLost: () => { if (worlds < 2) setWorlds(worlds + 1); else setBroken(true); },
      });
      world.current = made; canvas.shop = made;
      made.setInset(drawer.current.offsetHeight);
      dress(now.current);
      const all = Object.fromEntries([...MONEY.map((value) => [`coin-${value}`, made.snap('coin', value)])]);
      queueMicrotask(() => { if (world.current !== made) return; setPictures((old) => ({ ...old, ...all })); flow.current.next(); });
    } catch (error) {
      console.warn('The shop needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
    }
    const watch = new ResizeObserver(() => made?.setInset(drawer.current?.offsetHeight ?? 0));
    watch.observe(drawer.current);
    return () => { watch.disconnect(); stopJobs(); world.current = null; made?.dispose(); canvas.remove(); };
  }, [big, dress, jobEvent, reduced, stopJobs, worlds]);

  // Pictures are taken of the real toys, once each.
  useEffect(() => {
    const w = world.current;
    if (!w) return;
    const need = GOODS[save.shop].map((id) => ['good', id]);
    for (let i = 0; i < perDay(save.day, big); i += 1) need.push(['friend', petFor(save.served + luck - save.today + i)]);
    if (stage === 'treat') need.push(...treatsFor(save).filter(({ type }) => type !== 'paint').map(({ type, id }) => [type, id]));
    if (panel === 'shops') need.push(...SHOPS.map((id) => ['shop', id]));
    setPictures((old) => { const fresh = need.filter(([kind, id]) => !old[`${kind}-${id}`]); return fresh.length ? { ...old, ...Object.fromEntries(fresh.map(([kind, id]) => [`${kind}-${id}`, w.snap(kind, id)])) } : old; });
  }, [big, panel, save, stage, worlds, luck]);

  useEffect(() => { act.current.poke = (id, good) => { touched(); if (id === 'case' && giveGood(good)) return; playSfx?.({ till: 'till', train: 'whistle', door: 'doorbell', pet: 'chime', bag: 'swish', balloons: 'pop', fish: 'splash', clock: 'clack', lamps: 'sparkle', bunting: 'swish', plant: 'swish', shutter: 'clack', case: 'pop' }[id] ?? 'tap'); }; });

  // ---- help that grows ------------------------------------------------------------------
  const working = !panel && !holding && !broken && round && (stage === 'serve' || stage === 'pay');
  const level = working || (holding && round) ? Math.max(hintLevel(round), nudge) : 0;
  const right = working ? nextStep(round, GOODS[save.shop].slice(0, save.stock[save.shop])) : null;
  const fresh = save.served === 0 || (save.today === 0 && stage === 'pay' && save.served < 6);
  useEffect(() => {
    if (!working || nudge >= 3) return undefined; // The next thing glows; he is the one who gives it.
    const wait = !big ? (fresh ? 2600 : 5200) : fresh ? 4200 : 9000;
    const timer = setTimeout(() => {
      setNudge(big && !fresh ? nudge + 1 : 3);
    }, wait);
    return () => clearTimeout(timer);
  }, [big, fresh, nudge, round, stage, touches, working]);
  const shineGood = working && level >= 3 ? right?.good : null;
  const fadeGoods = working && stage === 'serve' && level >= 2;
  useEffect(() => {
    const w = world.current;
    if (!w) return;
    w.shine(shineGood ? [shineGood] : []);
    w.fade(fadeGoods ? GOODS[save.shop].filter((name) => !wanted(round).includes(name)) : []);
  }, [fadeGoods, round, save.shop, save.stock, shineGood, worlds]);

  // ---- dragging ---------------------------------------------------------------------------
  const drag = useRef(null), skip = useRef(false);
  // The finger is gone without letting go: a call came in, or the screen was turned.
  const dropped = (kind, id) => {
    const gone = (event) => { const d = drag.current; if (d?.pointer !== event.pointerId) return; drag.current = null; setGhost(null); setHolding(false); if (d.on && kind === 'good') world.current?.putBack(id); };
    return { onPointerCancel: gone, onLostPointerCapture: gone };
  };
  const grab = (kind, id) => ({
    onPointerDown: (event) => { if (event.button) return; skip.current = false; if (drag.current) return; /* one finger at a time */ drag.current = { kind, id, pointer: event.pointerId, x: event.clientX, y: event.clientY, on: false }; try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* the finger already left */ } },
    onPointerMove: (event) => {
      const d = drag.current;
      if (!d || d.pointer !== event.pointerId) return;
      if (!d.on && Math.hypot(event.clientX - d.x, event.clientY - d.y) < 9) return;
      if (!d.on) { d.on = true; touched(); setHolding(true); }
      if (kind === 'good') world.current?.hold(id, event.clientX, event.clientY); else setGhost({ value: id, x: event.clientX, y: event.clientY, w: event.currentTarget.offsetWidth });
    },
    onPointerUp: (event) => {
      const d = drag.current;
      if (d?.pointer !== event.pointerId) return;
      drag.current = null; setGhost(null); setHolding(false);
      if (!d.on) return;
      skip.current = true;
      const { clientX: x, clientY: y } = event, box = host.current.getBoundingClientRect();
      if (kind === 'coin') { if (y < drawer.current.getBoundingClientRect().top + 24 || d.y - y > 90) giveCoin(id, { x, y }); return; }
      // Anywhere off the shelf is near enough to the bag.
      const off = y - box.top > spots.shelfFoot || (spots.wide && x - box.left < spots.goods[0].x - spots.unit * 0.8);
      if (!(off && giveGood(id))) world.current?.putBack(id);
    },
    ...dropped(kind, id),
    onClick: (event) => {
      if (skip.current) { skip.current = false; return; }
      touched();
      if (kind === 'coin') { giveCoin(id, centreOf(event.currentTarget)); return; }
      // Nobody is asking just now, so the toy only does a little jump.
      if (!giveGood(id)) { playSfx?.('tap'); world.current?.wiggle(id); }
    },
  });

  const root = useCallback(() => game.current, []);

  // ---- what to draw --------------------------------------------------------------------------
  const customer = round?.customer, inShop = Boolean(customer) && stage !== 'enter' && stage !== 'bye', coinsOut = stage === 'pay';
  const look = LOOKS[save.shop], left = coinsOut && customer.kind !== 'match' ? leftToPay(round) : 0;
  const first = save.served - save.today, long = perDay(save.day, big);
  const hear = () => { touched(); if (customer) say(coinsOut && customer.kind !== 'match' ? SAY[customer.kind] : asks(customer)); };
  const hand = working && level >= 3 ? (right?.good ? 'good' : 'coin') : null;
  const thing = (name, on, key = name) => <span key={key} data-on={on || undefined}><img src={pictures[`good-${name}`]} alt="" draggable={false} />{big && <em>{price(customer.tags[name])}</em>}</span>;
  const bubble = () => {
    const { kind, wants, options, money, slots } = customer, served = [...round.bag];
    if (kind === 'match') return coinsOut ? <span className="sh-row is-coins" data-many={slots.length}>{slots.map((value, i) => <Coin key={i} value={value} pictures={pictures} size={i < slots.length - slotsLeft(round).length ? 0.42 : 1} />)}</span> : <span className="sh-row" data-many={wants.length}>{wants.map((name, i) => thing(name, i < served.length, i))}</span>;
    if (coinsOut && level >= 1) return <span className="sh-left"><b>{price(left)}</b><span className="sh-pennies" data-many={leftAsCoins(left).length > 10 || left > 20 || undefined} style={{ '--row': left > 20 ? 6 : 10, ...(leftAsCoins(left).length < 5 ? { '--p': 'clamp(26px,4.4vmin,42px)' } : left > 20 ? { '--p': 'clamp(21px,3.2vmin,29px)' } : {}) }}>{leftAsCoins(left).map((value, i) => <Coin key={i} value={value} pictures={pictures} size={1} />)}</span></span>;
    if (kind === 'afford') return <span className="sh-left"><span className="sh-row is-coins" data-many={money.length}>{money.map((value, i) => <Coin key={i} value={value} pictures={pictures} />)}</span>{level >= 1 && <b>{price(sum(money))}</b>}</span>;
    if (kind === 'cheaper') return <span className="sh-row is-choice">{options.map((name) => <span key={name} className="sh-option">{thing(name, false)}{level >= 1 && <span className="sh-pennies">{leftAsCoins(customer.tags[name]).map((value, i) => <Coin key={i} value={value} pictures={pictures} size={1} />)}</span>}</span>)}</span>;
    return <span className="sh-row">{wants.map((name) => thing(name, served.includes(name) && !coinsOut))}{coinsOut && kind === 'change' && <><i>➜</i><span><Coin value={customer.given} pictures={pictures} size={0.9} /></span></>}</span>;
  };

  return <div ref={game} className="sh-game" data-board-focus="" data-little-game="shop" data-stage={stage} data-shop={save.shop} data-big={big || undefined} style={{ '--drawer-wood': look.top, '--air': look.air }}>
    <header className="little-focus-header game-back-bar">
      <GameBackButton onClick={onBack} label={big ? 'Back to Maths Missions' : 'Back to home'} />
      <h1 className="sr-only">The Shop</h1>
      <div className="sh-day" data-tell="day" role="img" aria-label={`${save.today} of ${long} customers served today${big ? `, ${price(save.taken)} in the till` : ''}`}>
        {Array.from({ length: long }, (_, i) => (isJob({ day: save.day, today: i }) ? <span key={i} data-on={i < save.today || undefined}>{jobPic(jobKind({ day: save.day, today: i }, luck), save.shop)}</span> : <img key={i} src={pictures[`friend-${petFor(first + luck + i)}`]} alt="" data-on={i < save.today || undefined} />))}<Icon id="gift" />
        {big && <b>{price(save.taken)}</b>}
      </div>
      <button type="button" className="sh-top" data-tell="shops" disabled={stage === 'treat' || stage === 'bring' || broken} onClick={() => { touched(); playSfx?.('tap'); setPanel('shops'); say(SAY.shops); }} aria-label="Choose a shop"><Icon id="shops" /><b aria-hidden="true">Shops</b></button>
      <button type="button" className="sh-top sh-ask" onClick={() => { touched(); setPanel('help'); }} disabled={stage === 'treat' || broken} aria-label="What does each thing do?"><i aria-hidden="true">?</i><b aria-hidden="true">Help</b></button>
      <button type="button" className="sh-top" data-tell="sound" onClick={() => { cancelNarration?.(); onToggleSound?.(); }} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}><Icon id={soundOn ? 'on' : 'off'} /><b aria-hidden="true">Sound</b></button>
    </header>
    <main className="sh-stage" ref={host}>
      {broken && <div className="sh-broken"><Icon id="shops" /><p>The shop is resting on this tablet.</p></div>}
      {stage === 'job' && !broken && <>
        <div className="sh-table" role="button" tabIndex={0} aria-label={job ? `${JOB_NAMES[job.kind]}. ${job.line}` : ''} {...table} />
        <button type="button" className="sh-hear" data-tell="job" onClick={again} aria-label="Hear it again"><i aria-hidden="true">{jobPic(job?.kind, save.shop)}</i><Icon id="on" /></button>
        <i className="sh-mark" ref={jobMark} />
      </>}
      {spots && !broken && stage !== 'job' && <>
        <i className="sh-spot" data-tell="goods" style={{ left: spots.goods[0].x - spots.unit * 0.6, top: spots.shelfTop, width: spots.unit * 3.6, height: spots.shelfFoot - spots.shelfTop }} />
        {inShop && spots && <button type="button" className="sh-order" data-tell="order" data-wide={spots.wide || undefined} data-nudge={level || undefined} key={`${save.served}-${round.wrong > 0 && !coinsOut ? round.wrong : ''}`} onClick={hear} aria-label={`Hear again: ${asks(customer)}`} style={{ '--x': `${spots.bubble.x}px`, '--y': `${spots.wide ? spots.bubble.y : spots.shelfFoot + 5}px`, '--tip': `${spots.bubble.y - spots.shelfFoot}px`, '--unit': `${spots.unit}px` }}>{bubble()}</button>}
        {spots.goods.map(({ id, x, y, foot }) => <button key={id} ref={(el) => { goodButtons.current[id] = el; }} type="button" className="sh-good" aria-label={`${goodName(id)}${big && customer ? `, ${price(customer.tags[id])}` : ''}`} data-faint={(fadeGoods && !wanted(round).includes(id)) || undefined}
          style={{ left: x, top: y, width: Math.max(48, spots.unit * 1.14), height: Math.max(48, spots.unit * 1.16) }} {...grab('good', id)}>{big && customer?.tags && <em key={customer.tags[id]} style={{ top: foot - y + Math.max(48, spots.unit * 1.16) / 2 }}>{price(customer.tags[id])}</em>}</button>)}
        <i className="sh-spot" ref={bagSpot} data-tell="bag" style={{ left: spots.bag.x - spots.unit * 0.45, top: spots.bag.y - spots.unit * 0.5, width: spots.unit * 0.9, height: spots.unit }} />
        <i className="sh-spot" data-tell="till" style={{ left: spots.till.x - spots.unit * 0.5, top: spots.till.y - spots.unit * 0.55, width: spots.unit, height: spots.unit * 1.1 }} />
        <i className="sh-spot" ref={paySpot} style={{ left: (big ? spots.rack.x : spots.till.x) - 20, top: (big ? spots.rack.y : spots.till.y) - 20, width: 40, height: 40 }} />
      </>}
      {!broken && !coinsOut && !['treat', 'bring', 'job'].includes(stage) && <TogetherButton label="Play together: Askia and Amari" onClick={() => { cancelNarration?.(); playSfx?.('tap'); onTogether(); }} />}
      <div key={`${save.shop}${stage === 'job'}`} className="sh-curtain" aria-hidden="true" style={{ '--a': look.edge[0], '--b': look.edge[1] }} />
      <div ref={drawer} className="sh-drawer" data-open={coinsOut || undefined} inert={!coinsOut || undefined}>
        {round && customer.kind === 'match' && <Slots round={round} pictures={pictures} />}
        {round && big && <div className="sh-tally">
          {['pay', 'add', 'change'].includes(customer.kind) && <Count round={round} pictures={pictures} reveal={level >= 1} />}
          <button type="button" className="sh-undo" data-tell="undo" disabled={!round.paid.length} onClick={() => { touched(); if (stageNow.current !== 'pay') return; playSfx?.('tap'); show(takeBack(play.current)); world.current?.liftCoin(); }} aria-label="Take the last coin back"><Icon id="undo" /><b aria-hidden="true">{TELL.undo.word}</b></button>
        </div>}
        <div className="sh-coins" data-tell="coins" data-many={customer?.coins.length}>{customer?.coins.map((value) => <button key={value} ref={(el) => { if (el) coinButtons.current[value] = el; else delete coinButtons.current[value]; }} type="button" aria-label={price(value)} data-shine={(level >= 3 && right?.coin === value) || undefined}
            data-faint={(coinsOut && level >= 2 && (customer.kind === 'match' ? !slotsLeft(round).includes(value) : value > left)) || undefined} data-held={ghost?.value === value || undefined} {...grab('coin', value)}><Coin value={value} pictures={pictures} /></button>)}</div>
      </div>
      {ghost && <img className="sh-ghost" src={pictures[`coin-${ghost.value}`]} alt="" style={{ left: ghost.x, top: ghost.y, width: ghost.w }} />}
    </main>
    {stage === 'treat' && !broken && <Treats list={treatsFor(save)} pictures={pictures} paint={look.wall[0]} onPick={choose} />}
    {panel === 'shops' && <Shops at={save.shop} open={save.open} pictures={pictures} onPick={visit} onLocked={() => { playSfx?.('oops'); say(SAY.locked); }} onClose={() => { setPanel(null); stopGuide(); }} />}
    {panel === 'help' && <ShopHelp root={root} say={say} onClose={() => { setPanel(null); stopGuide(); }} />}
    <HandHint key={`job${jobHand}`} show={jobHand} mode="tap" from={() => (jobMark.current?.hidden ? null : jobMark.current)} />
    <HandHint key={`${hand}-${right?.good ?? right?.coin}-${round?.paid.length}-${round?.bag.length}`} show={Boolean(hand)} mode="drag"
      from={() => (hand === 'good' ? goodButtons.current[right?.good] : coinButtons.current[right?.coin])} to={() => (hand === 'good' ? bagSpot.current : paySpot.current)} />
  </div>;
};

export default function TheShop(props) {
  // Two boys on one tablet; leaving comes back to the ordinary shop.
  const [pair, setPair] = useState(false);
  return pair ? <TogetherShop key={props.playerId} {...props} onLeave={() => setPair(false)} />
    : <Shop key={props.playerId} {...props} onTogether={() => setPair(true)} />;
}
