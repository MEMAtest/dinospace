import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import { speakGuide, stopGuide } from '../../../../data/guideVoice.js';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import { IDS, NOTE_COLOURS, NOTE_NAMES, PITCHED, PLAYERS, ROUNDS_PER_STAR, answer, learn, makeRound, patternTimes, playerOf } from './bandPlan.js';
import { BEAT_BAR, BEAT_STEP, SLOTS, beatsFor, createTransport, emptySong, isEmpty, listSource, songSource, soundsAt, stepTime, tapCell } from './song.js';
import { readBand, writeBand } from './bandStore.js';
import { PRAISE, SAY, TELL, sayTime } from './bandWords.js';
import { createBandSound } from './sound.js';
import { Icon, Mini } from './BandArt.jsx';
import BandStage from './BandStage.jsx';
import SongGrid from './SongGrid.jsx';
import BandHelp from './BandHelp.jsx';
import Tap from './Tap.jsx';
import './band.css';

const BEAT_SECONDS = BEAT_STEP * 4;
const seconds = () => performance.now() / 1000;

const Band = ({ playerId, bigKid, soundOn, onToggleSound, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange }) => {
  const big = Boolean(bigKid);
  const [save, setSave] = useState(() => readBand(playerId, big)), now = useRef(save);
  const [mode, setMode] = useState('play'), modeNow = useRef('play');
  const [voice, setVoice] = useState('xylo'), [lit, setLit] = useState(null), [beat, setBeat] = useState(false);
  // In the copy game: listen → turn → cheer. `ready` waits for the Again button.
  const [turn, setTurn] = useState('listen'), turnNow = useRef('listen');
  const [round, setRound] = useState(null), play = useRef(null);
  const [nudge, setNudge] = useState(0), [touches, setTouches] = useState(0);
  const [playing, setPlaying] = useState(false), [step, setStep] = useState(null), [page, setPage] = useState(0), [spare, setSpare] = useState(null);
  const [help, setHelp] = useState(false);
  const game = useRef(null), stage = useRef(null), sound = useRef(null), tune = useRef(null), drums = useRef(null), loop = useRef(null);
  const reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);

  const store = useCallback((next) => { now.current = next; writeBand(playerId, next); setSave(next); }, [playerId]);
  const goTurn = useCallback((next) => { turnNow.current = next; setTurn(next); }, []);
  const show = useCallback((next) => { play.current = next; setRound(next); }, []);

  // ---- things that happen a little later ---------------------------------
  const jobs = useRef(new Set());
  const soon = useCallback((ms, run) => { const job = setTimeout(() => { jobs.current.delete(job); run(); }, ms); jobs.current.add(job); }, []);
  const stopJobs = useCallback(() => { jobs.current.forEach(clearTimeout); jobs.current.clear(); }, []);

  // ---- speaking: never over the band --------------------------------------
  const loud = useRef(soundOn), said = useRef(new Set());
  useEffect(() => { loud.current = soundOn; sound.current?.setOn(soundOn); if (!soundOn) stopGuide(); }, [soundOn]);
  const say = useCallback((line) => { if (!tune.current?.busy()) speakGuide(line, { soundOn: loud.current }); }, []);

  // ---- the sound and its two clocks ------------------------------------------
  const lights = useRef(null);
  const light = useCallback((who, note) => { clearTimeout(lights.current); setLit({ who, note }); lights.current = setTimeout(() => setLit(null), 280); }, []);
  const run = useCallback(() => {
    if (loop.current) return;
    const spin = { frame: 0, clock: 0 };
    const busy = () => tune.current?.busy() || drums.current?.busy();
    const tick = () => { tune.current?.tick(); drums.current?.tick(); };
    const draw = () => {
      tune.current?.frame(); drums.current?.frame();
      if (busy()) spin.frame = requestAnimationFrame(draw); else { clearInterval(spin.clock); loop.current = null; }
    };
    loop.current = spin;
    tick();
    spin.clock = setInterval(tick, 25);
    spin.frame = requestAnimationFrame(draw);
  }, []);
  const halt = useCallback(() => {
    tune.current?.stop(); drums.current?.stop();
    if (loop.current) { cancelAnimationFrame(loop.current.frame); clearInterval(loop.current.clock); loop.current = null; }
  }, []);
  useEffect(() => {
    const engine = createBandSound({ on: loud.current });
    sound.current = engine;
    const clock = () => engine.now();
    tune.current = createTransport({
      now: clock,
      sound: (event) => (event.sounds ?? [event]).forEach(({ who, note }) => engine.play(who, note, event.time)),
      look: (event) => {
        if (event.sounds) { setStep(event.step); event.sounds.forEach(({ who, note }) => stage.current?.perform(who, note)); return; }
        if (event.who !== 'none') { stage.current?.perform(event.who, event.note); light(event.who, event.note); }
      },
    });
    drums.current = createTransport({ now: clock, sound: (event) => event.sounds.forEach((who) => engine.play(who, 0, event.time)), look: () => {} });
    return () => { stopJobs(); halt(); stopGuide(); clearTimeout(lights.current); engine.dispose(); sound.current = null; };
  }, [halt, light, stopJobs]);
  const wake = () => { if (!document.hidden) sound.current?.wake(); };

  const quiet = useCallback(() => {
    stopJobs(); halt(); sound.current?.hush(); stopGuide();
    setPlaying(false); setStep(null); setBeat(false); setLit(null);
  }, [halt, stopJobs]);

  // A tablet put down or a hidden page goes silent at once.
  useEffect(() => {
    const away = () => {
      if (!document.hidden) return;
      quiet();
      if (modeNow.current === 'copy') goTurn('ready');
      sound.current?.sleep();
    };
    document.addEventListener('visibilitychange', away);
    window.addEventListener('pagehide', away);
    return () => { document.removeEventListener('visibilitychange', away); window.removeEventListener('pagehide', away); };
  }, [goTurn, quiet]);

  useEffect(() => { onPhaseChange?.('play'); }, [onPhaseChange]);
  useEffect(() => { const hello = setTimeout(() => say(TELL.animal.line), 450); jobs.current.add(hello); return () => clearTimeout(hello); }, [say]);

  // ---- copy the tune -------------------------------------------------------------
  const listen = useCallback((r, line) => {
    stopJobs(); tune.current.stop(); goTurn('listen'); setNudge(0);
    if (line) say(line);
    soon(line ? sayTime(line) : 450, () => {
      stopGuide();
      const start = sound.current.now() + 0.15;
      const events = patternTimes(r).map((event) => ({ ...event, time: start + event.time }));
      // A silent last event leaves a breath before the child's turn.
      events.push({ who: 'none', time: events.at(-1).time + 0.45 });
      tune.current.play(listSource(events), { onEnd: () => {
        goTurn('turn'); setTouches((n) => n + 1);
        if (!said.current.has('turn')) { said.current.add('turn'); say(SAY.turn); }
      } });
      run();
    });
  }, [goTurn, run, say, soon, stopJobs]);

  const newRound = useCallback(() => {
    const v = now.current, r = makeRound({ level: v.level, big, rounds: v.rounds });
    show(r);
    if (r.kind === 'notes') setVoice(r.pattern[0].who);
    const line = r.kind === 'notes' ? SAY.colours : r.kind === 'rhythm' ? SAY.rhythm : TELL.copy.line;
    const first = !said.current.has(r.kind);
    said.current.add(r.kind);
    listen(r, first ? line : null);
  }, [big, listen, show]);

  const cheer = useCallback((done) => {
    goTurn('cheer'); setNudge(0);
    const v = now.current, rounds = v.rounds + 1;
    store({ ...v, ...learn(v, done.wrong, big), rounds });
    if (rounds % ROUNDS_PER_STAR === 0) {
      onCelebrate?.('What a band!', 2, 0, 'band', { quiet: true, rewardToken: rewardClaimToken('band', `copy-${rounds / ROUNDS_PER_STAR}`) });
      onGameEvent?.('band', 'level_completed');
    }
    soon(550, () => {
      stage.current?.cheer();
      const start = sound.current.now() + 0.05;
      [0, 2, 3, 4].forEach((note, i) => sound.current.play('xylo', note, start + i * 0.11));
    });
    soon(1500, () => say(PRAISE[(rounds - 1) % PRAISE.length]));
    soon(3300, newRound);
  }, [big, goTurn, newRound, onCelebrate, onGameEvent, say, soon, store]);

  const copyTap = (who, note) => {
    const old = play.current;
    const result = answer(old, { who, note, time: seconds() });
    setNudge(0); setTouches((n) => n + 1);
    show(result.round);
    if (result.miss) {
      goTurn('listen');
      soon(800, () => listen(result.round, result.round.wrong === 1 ? SAY.miss : null));
    } else if (result.done) cheer(result.round);
  };

  // ---- playing ------------------------------------------------------------------------
  const sing = useCallback((who, note) => { sound.current?.play(who, note); stage.current?.perform(who, note); light(who, note); }, [light]);
  const walk = useRef({}), nagged = useRef(-1);
  const hit = (who) => {
    const { pitched } = playerOf(who);
    stopGuide();
    if (modeNow.current === 'copy') {
      const r = play.current;
      if (turnNow.current !== 'turn' || !r) { stage.current?.wiggle(who); return; }
      // In a colour round the animals only practise; the colours are the answer.
      sing(who, r.kind === 'notes' && who === r.pattern[0].who ? r.pattern[r.at].note : 0);
      if (r.kind !== 'notes') copyTap(who, 0);
      return;
    }
    if (pitched) setVoice(who);
    // Each tap on a pitched animal walks on up the scale.
    const note = pitched ? (walk.current[who] = ((walk.current[who] ?? -1) + 1) % 5) : 0;
    sing(who, note);
  };
  const key = (note) => {
    stopGuide();
    if (modeNow.current !== 'copy') { sing(voice, note); return; }
    if (turnNow.current !== 'turn' || play.current?.kind !== 'notes') return;
    const who = play.current.pattern[0].who;
    sing(who, note);
    copyTap(who, note);
  };
  const toggleBeat = () => {
    stopGuide();
    if (drums.current.busy()) { drums.current.stop(); setBeat(false); return; }
    drums.current.play(songSource({ start: sound.current.now() + 0.08, every: BEAT_STEP, beats: BEAT_BAR.length, read: (i) => (BEAT_BAR[i] ? [BEAT_BAR[i]] : []) }));
    setBeat(true); run();
  };

  const again = useCallback(() => {
    const r = play.current;
    if (!r) { newRound(); return; }
    if (turnNow.current === 'cheer') return;
    const fresh = { ...r, at: 0, taps: [] };
    show(fresh);
    listen(fresh, null);
  }, [listen, newRound, show]);

  // ---- hints, only when the child is stuck ---------------------------------------------
  useEffect(() => {
    if (mode !== 'copy' || turn !== 'turn' || help) return undefined;
    const glowSoon = setTimeout(() => setNudge(1), big ? 11000 : 6500);
    const replay = setTimeout(() => { if (nagged.current !== now.current.rounds) { nagged.current = now.current.rounds; again(); } }, big ? 24000 : 16000);
    return () => { clearTimeout(glowSoon); clearTimeout(replay); };
  }, [again, big, help, mode, touches, turn]);

  // ---- make a song --------------------------------------------------------------------
  const song = save.songs[save.slot];
  const setSong = (next) => store({ ...now.current, songs: now.current.songs.map((old, i) => (i === now.current.slot ? next : old)) });
  const stopSong = () => { tune.current.stop(); sound.current.hush(); setPlaying(false); setStep(null); };
  const go = () => {
    stopGuide();
    if (playing) { stopSong(); return; }
    if (isEmpty(song)) say(TELL.grid.line);
    tune.current.play(songSource({ start: sound.current.now() + 0.1, every: stepTime(big), beats: beatsFor(big), read: (i) => soundsAt(now.current.songs[now.current.slot], i) }));
    setPlaying(true); run();
  };
  const tapBox = (row, b) => {
    stopGuide(); setSpare(null);
    const next = tapCell(now.current.songs[now.current.slot], row, b);
    setSong(next);
    if (!playing && next[row][b]) sing(IDS[row], next[row][b] - 1);
  };
  const clear = () => { stopGuide(); if (isEmpty(song)) return; setSpare(song); setSong(emptySong(big)); sound.current.play('shaker'); };
  const undo = () => { if (!spare) return; setSong(spare); setSpare(null); sound.current.play('xylo', 2); };
  const slot = (i) => { stopGuide(); setSpare(null); store({ ...now.current, slot: i }); sound.current.play('xylo', i * 2); };

  // ---- moving between the three ways to play ------------------------------------------------
  const choose = (next) => {
    quiet();
    modeNow.current = next; setMode(next); setNudge(0); setSpare(null);
    if (next === 'copy') { said.current.delete('animals'); newRound(); return; }
    show(null); goTurn('listen');
    say(TELL[next].line);
  };
  const openHelp = () => {
    quiet();
    if (modeNow.current === 'copy') goTurn('ready');
    setHelp(true);
  };
  const root = useCallback(() => game.current, []);

  // ---- what to draw --------------------------------------------------------------------------
  const want = mode === 'copy' && turn === 'turn' && round && (round.wrong > 0 || nudge) ? round.pattern[round.at] : null;
  const noteRound = mode === 'copy' && round?.kind === 'notes';
  const keys = mode === 'play' || noteRound;
  const board = noteRound ? round.pattern[0].who : voice;
  const stars = Math.floor(save.rounds / ROUNDS_PER_STAR), pips = turn === 'cheer' && save.rounds % ROUNDS_PER_STAR === 0 && save.rounds ? ROUNDS_PER_STAR : save.rounds % ROUNDS_PER_STAR;
  const modes = [['play', 'Play freely'], ['copy', 'Copy the tune'], ['song', 'Make a song']];

  return <div ref={game} className="bd-game" data-board-focus="" data-little-game="band" data-mode={mode} data-turn={mode === 'copy' ? turn : undefined} data-beat={beat || undefined} data-big={big || undefined}
    style={{ '--beat': `${BEAT_SECONDS}s` }} onPointerDownCapture={wake} onPointerUpCapture={wake} onKeyDownCapture={wake}>
    <header className="little-focus-header game-back-bar">
      <GameBackButton onClick={onBack} label={big ? 'Back to Creative Lab' : 'Back to home'} />
      <h1 className="sr-only">The Band</h1>
      <nav className="bd-modes" aria-label="Ways to play">
        {modes.map(([id, label]) => <button key={id} type="button" className="bd-btn" data-tell={id} aria-label={label} aria-pressed={mode === id} onClick={() => choose(id)}><Icon id={id} /><b aria-hidden="true">{TELL[id].word}</b></button>)}
      </nav>
      <button type="button" className="bd-btn bd-ask" data-tell="help" aria-label="What does each thing do?" onClick={openHelp}><i aria-hidden="true">?</i><b aria-hidden="true">Help</b></button>
      <button type="button" className="bd-btn" data-tell="sound" aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'} onClick={() => { cancelNarration?.(); onToggleSound?.(); }}><Icon id={soundOn ? 'on' : 'off'} /><b aria-hidden="true">Sound</b></button>
    </header>
    <main className="bd-main">
      <BandStage ref={stage} reduced={reduced} glow={want && round.kind !== 'notes' ? want.who : null} press={(id) => hit(id)} />
      {mode === 'song' && <SongGrid song={song} step={step} page={page} onPage={(next) => { setPage(next); if (playing) stopSong(); }} tapCell={tapBox} tapHead={(r) => { stopGuide(); sing(IDS[r], PLAYERS[r].pitched ? 2 : 0); }} />}
      <div className="bd-shelf">
        {mode === 'play' && <Tap className="bd-btn bd-beat" data-tell="beat" aria-label={beat ? 'Stop the beat' : 'Start a beat'} aria-pressed={beat} run={() => toggleBeat()}><Icon id="beat" /><b aria-hidden="true">Beat</b></Tap>}
        {mode === 'copy' && <button type="button" className="bd-btn bd-again" data-tell="again" data-pulse={turn === 'ready' || undefined} aria-label="Hear the tune again" disabled={turn === 'cheer'} onClick={again}><Icon id="again" /><b aria-hidden="true">Again</b></button>}
        {mode === 'copy' && round && <div className="bd-dots" role="img" aria-label={`${round.at} of ${round.pattern.length} copied`}>
          {round.pattern.map((_, i) => <i key={i} data-on={i < round.at || turn === 'cheer' || undefined} />)}
        </div>}
        {keys && <div className="bd-keys" data-tell="notes">
          <span className="bd-which" aria-hidden="true"><Mini id={board} /></span>
          {NOTE_COLOURS.map((colour, note) => <Tap key={colour} className="bd-key" data-note={note} aria-label={`${NOTE_NAMES[note]} note`} style={{ '--c': colour, '--n': note }}
            data-lit={(lit?.who === board && lit.note === note) || undefined} data-glow={(noteRound && want?.note === note) || undefined} run={() => key(note)}><i /></Tap>)}
        </div>}
        {mode === 'copy' && <div className="bd-stars" role="img" aria-label={`${stars} stars`}>
          <span><Icon id="gold" /><b>{stars}</b></span>
          <span className="bd-pips">{Array.from({ length: ROUNDS_PER_STAR }, (_, i) => <i key={i} data-on={i < pips || undefined} />)}</span>
        </div>}
        {mode === 'song' && <>
          <button type="button" className="bd-btn bd-go" data-tell="go" aria-label={playing ? 'Stop the song' : 'Play the song'} onClick={go}><Icon id={playing ? 'stop' : 'go'} /><b aria-hidden="true">{playing ? 'Stop' : 'Go'}</b></button>
          <div className="bd-slots" data-tell="songs">
            {SLOTS.map((name, i) => <button key={name} type="button" className="bd-btn" aria-label={`${name} song`} aria-current={save.slot === i || undefined} data-full={!isEmpty(save.songs[i]) || undefined} onClick={() => slot(i)}><Icon id={name} /><b aria-hidden="true">{name[0].toUpperCase() + name.slice(1)}</b></button>)}
          </div>
          {spare
            ? <button type="button" className="bd-btn bd-undo" data-tell="undo" aria-label="Bring the song back" onClick={undo}><Icon id="undo" /><b aria-hidden="true">Undo</b></button>
            : <button type="button" className="bd-btn" data-tell="clear" aria-label="Empty this song" disabled={isEmpty(song)} onClick={clear}><Icon id="clear" /><b aria-hidden="true">Clear</b></button>}
        </>}
      </div>
    </main>
    {help && <BandHelp root={root} say={say} onClose={() => { setHelp(false); stopGuide(); }} />}
  </div>;
};

export default function TheBand(props) {
  return <Band key={props.playerId} {...props} />;
}
