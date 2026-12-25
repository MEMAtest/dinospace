import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Music, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import HandHint from '../../little/HandHint.jsx';
import ShopHelp from '../../little/games/shop/ShopHelp.jsx';
import { createBandSound } from '../../little/games/band/sound.js';
import { keepVoices } from '../../../data/keepVoices.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { useCrew } from '../worldquest/useCrew.js';
import { COLOURS, SONGS, SOUNDS, keysFor, letterOf, midiOf, newPlay, nextSong, notesFor, played, press, readTunes, songOf, timing, writeTunes } from './tunesPlan.js';
import { TUNE_LINES, SAY, SOUND_WORD, TELL, songLine, soundLine } from './tunesWords.js';
import { TUNE_VOICES } from './instruments.js';
import { createPartyWorld } from './partyWorld.js';

const SONG_ART = { twinkle: 'star', mary: 'sheep', macdonald: 'cow', row: 'boat', london: 'bridge', baabaa: 'blacksheep', frere: 'bell', jingle: 'tree', birthday: 'cake', joy: 'heart' };
const SOUND_ART = { piano: 'piano', guitar: 'guitar', bells: 'bells', cat: 'cat', robot: 'robot' };
const Pic = ({ id }) => <img src={`/art/things/${id}.webp`} alt="" draggable={false} />;
const AHEAD = 4;

function Party({ playerId, bigKid, soundOn, onToggleSound, playSfx, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange }) {
  const big = Boolean(bigKid), reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const [save, setSave] = useState(() => readTunes(playerId)), [mode, setMode] = useState('free'), [songId, setSongId] = useState(null), [play, setPlay] = useState(newPlay), [down, setDown] = useState([]), [help, setHelp] = useState(false), [broken, setBroken] = useState(false), [stuck, setStuck] = useState(false);
  const song = songOf(songId), notes = useMemo(() => (song ? notesFor(song, big) : []), [big, song]), keys = useMemo(() => keysFor(song, big), [big, song]);
  const host = useRef(null), root = useRef(null), board = useRef(null), world = useRef(null), sound = useRef(null), live = useRef(play), fingers = useRef(new Map()), show = useRef([]);
  const { say, soon, stop } = useCrew(soundOn), want = mode === 'song' ? notes[play.at]?.key : undefined;

  useEffect(() => { onPhaseChange?.('play'); }, [onPhaseChange]);
  useEffect(() => keepVoices(TUNE_LINES), []);
  useEffect(() => { sound.current = createBandSound({ instruments: TUNE_VOICES }); return () => { sound.current?.dispose(); sound.current = null; }; }, []);
  useEffect(() => { sound.current?.setOn(soundOn); }, [soundOn]);
  useEffect(() => { const hide = () => { if (document.hidden) sound.current?.sleep(); else sound.current?.wake(); }; document.addEventListener('visibilitychange', hide); return () => document.removeEventListener('visibilitychange', hide); }, []);
  useEffect(() => {
    const canvas = document.createElement('canvas'); canvas.className = 'pp-canvas'; canvas.setAttribute('aria-hidden', 'true'); host.current.prepend(canvas); let made = null;
    try { made = createPartyWorld(canvas, { reduced, onLost: () => setBroken(true) }); world.current = made; made.setKeys(keysFor(null, true)); } catch (error) { console.warn('Piano Party is playing without its stage', error); made?.dispose(); canvas.remove(); world.current = null; queueMicrotask(() => setBroken(true)); return undefined; }
    return () => { world.current = null; made.dispose(); canvas.remove(); };
  }, [reduced]);
  useEffect(() => { world.current?.setKeys(keys); }, [keys]);
  const clearShow = useCallback(() => { show.current.forEach(clearTimeout); show.current = []; sound.current?.hush(); world.current?.dance(null); }, []);
  useEffect(() => clearShow, [clearShow]);
  const greeted = useRef(false);
  useEffect(() => { if (greeted.current) return; greeted.current = true; soon(400, () => say(SAY.hello)); }, [say, soon]);
  // If he stops for a while the next key gets a pointing hand.
  useEffect(() => { if (want === undefined) return undefined; const job = setTimeout(() => setStuck(true), big ? 4500 : 2600); return () => clearTimeout(job); }, [big, play, want]);

  const press1 = (key, slid) => {
    const box = sound.current; box?.wake(); const ring = (one) => { box?.play(save.sound, midiOf(one, song)); setDown((all) => [...all.slice(-5), { key: one, id: performance.now() + Math.random() }]); };
    if (mode === 'show') return;
    if (mode === 'free') { ring(key); world.current?.jump(key); return; }
    if (slid) return;
    const now = press(live.current, key, notes, big); live.current = { at: now.at, slips: now.slips }; setPlay(live.current); setStuck(false); ring(now.sound);
    if (!now.ok) { world.current?.no(key); if (now.slips >= 2) setStuck(true); return; }
    world.current?.pop(); world.current?.jump(now.sound, 1.15); world.current?.queue(notes.slice(now.at, now.at + AHEAD).map((n) => n.key));
    if (now.done) finish();
  };
  const finish = () => {
    setMode('show'); const next = played(save, songId); setSave(next); writeTunes(playerId, next); onGameEvent?.('tunes', 'level_completed');
    // Then the whole band plays his tune back, in time.
    soon(900, () => say(SAY.listen)); const { list, beat, long } = timing(song, big), wait = 2.9;
    const job = (at, run) => show.current.push(setTimeout(run, at * 1000));
    job(wait, () => {
      const box = sound.current; world.current?.dance(beat); const from = (box?.now() ?? 0) + 0.05;
      for (let i = 0; i * beat < long; i += 1) box?.play(i % 2 ? 'tick' : 'kick', 0, from + i * beat);
      list.forEach(({ key, at }) => job(at, () => { sound.current?.play(save.sound, midiOf(key, song)); world.current?.jump(key); setDown((all) => [...all.slice(-5), { key, id: performance.now() + Math.random() }]); }));
      job(long + 0.4, () => { world.current?.party(); playSfx?.('complete'); say(SAY.done); onCelebrate?.('What a song!', 2, 0, 'tunes', { quiet: true, rewardToken: rewardClaimToken('tunes', `${songId}-${next.played[songId]}`) }); });
      job(long + 2.8, () => { world.current?.dance(null); setSongId(null); setMode('free'); });
    });
  };
  const choose = (id) => { stop(); clearShow(); sound.current?.wake(); playSfx?.('tap'); const one = songOf(id); live.current = newPlay(); setPlay(live.current); setSongId(id); setMode('song'); setStuck(false); say(songLine(one)); world.current?.setKeys(keysFor(one, big)); world.current?.queue(notesFor(one, big).slice(0, AHEAD).map((n) => n.key)); };
  const leave = () => { stop(); clearShow(); world.current?.queue([]); setSongId(null); setMode('free'); setStuck(false); };
  const change = () => { const next = SOUNDS[(SOUNDS.indexOf(save.sound) + 1) % SOUNDS.length], value = { ...save, sound: next }; setSave(value); writeTunes(playerId, value); sound.current?.wake(); say(soundLine(next)); [0, 2, 4].forEach((key, i) => sound.current?.play(next, midiOf(key), sound.current.now() + 0.05 + i * 0.13)); };

  // Every finger is followed on its own, so he can play two keys or slide along.
  const keyAt = (event) => { const box = board.current.getBoundingClientRect(), n = Math.floor((event.clientX - box.left) / box.width * keys.length); return event.clientY > box.top - 12 && n >= 0 && n < keys.length ? keys[n] : null; };
  const touch = (event) => { if (event.pointerType === 'mouse' && event.button) return; event.preventDefault(); const key = keyAt(event); if (key === null) return; board.current.setPointerCapture?.(event.pointerId); fingers.current.set(event.pointerId, key); press1(key, false); };
  const slide = (event) => { if (!fingers.current.has(event.pointerId)) return; const key = keyAt(event); if (key !== null && key !== fingers.current.get(event.pointerId)) { fingers.current.set(event.pointerId, key); press1(key, true); } };
  const lift = (event) => fingers.current.delete(event.pointerId);
  const typed = (event) => { const n = Number(event.key) - 1; if (event.repeat || !keys[n] && keys[n] !== 0) return; press1(keys[n], false); };
  const getRoot = useCallback(() => root.current, []), suggest = nextSong(save), last = down.at(-1);

  return <div ref={root} className="pp-game" data-board-focus="" data-mode={mode} data-voice={save.sound} onKeyDown={typed}>
    <header className="little-focus-header game-back-bar">
      <GameBackButton onClick={mode === 'free' ? onBack : leave} label={mode === 'free' ? 'Back' : 'Back to the songs'} />
      <h1 className="sr-only">Piano Party</h1>{mode === 'song' ? <div className="pp-bar" role="img" aria-label={`${play.at} of ${notes.length} notes`}><Pic id={SONG_ART[songId]} /><i><u style={{ width: `${play.at / notes.length * 100}%` }} /></i></div> : <span className="pp-gap" />}
      <button type="button" className="pp-voice" data-tell="voice" disabled={mode === 'show'} onClick={change} aria-label={`Playing the ${SOUND_WORD[save.sound]}. Change it`}><Pic id={SOUND_ART[save.sound]} /><i aria-hidden="true">{SOUNDS.map((id) => <u key={id} data-on={id === save.sound || undefined} />)}</i></button>
      {mode === 'free' && <button type="button" className="pp-top pp-ask" onClick={() => setHelp(true)} aria-label="What does each thing do?"><i aria-hidden="true">?</i><b aria-hidden="true">Help</b></button>}
      <button type="button" className="pp-top" data-tell="sound" onClick={() => { cancelNarration?.(); onToggleSound?.(); }} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>{soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}<b aria-hidden="true">Sound</b></button>
    </header>
    <main className="pp-stage" ref={host}>
      {broken && <span className="pp-plain" aria-hidden="true"><Music /></span>}
      {mode === 'free' && <div className="pp-songs" data-tell="songs" role="group" aria-label="Songs">{SONGS.map(({ id, word }) => <button key={id} type="button" className="pp-song" data-next={id === suggest || undefined} aria-label={save.played[id] ? `${word}, played` : word} onClick={() => choose(id)}><Pic id={SONG_ART[id]} />{save.played[id] > 0 && <span aria-hidden="true">★</span>}</button>)}</div>}
      <HandHint show={stuck && want !== undefined && !help} mode="tap" from={() => root.current?.querySelector(`.pp-key[data-key="${want}"]`)} />
    </main>
    <div className="pp-keys" ref={board} data-tell="keys" role="group" aria-label="Keys" onPointerDown={touch} onPointerMove={slide} onPointerUp={lift} onPointerCancel={lift}>
      {keys.map((key) => { const hit = down.findLast((one) => one.key === key); return <button key={key} type="button" className="pp-key" data-key={key} data-want={want === key || undefined} data-dim={(want !== undefined && want !== key) || undefined} style={{ '--c': COLOURS[key] }} aria-label={`${letterOf(key, song)}${key === 7 ? ', high' : ''}`} onClick={(event) => { if (event.detail === 0) press1(key, false); }}>
        <span key={hit?.id ?? 0} className={hit ? 'is-hit' : ''} data-last={hit && hit === last ? '' : undefined}>{big ? letterOf(key, song) : ''}</span></button>; })}
    </div>
    {help && <ShopHelp root={getRoot} say={say} tell={TELL} onClose={() => { setHelp(false); stop(); }} />}
  </div>;
}
export default function PianoParty(props) { return <Party key={props.playerId} {...props} />; }
