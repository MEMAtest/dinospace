import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Ear, Hand, Music, Play, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import HandHint from '../../little/HandHint.jsx';
import ShopHelp from '../../little/games/shop/ShopHelp.jsx';
import { keepVoices } from '../../../data/keepVoices.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { useCrew } from '../worldquest/useCrew.js';
import { COLOURS, SONGS, keysFor, midiOf, nextSong, played, readTunes, songOf, writeTunes } from './tunesPlan.js';
import {
  afterCopy,
  canJoin,
  hasRoom,
  newSong,
  openSong,
  pitchOf,
  readMusic,
  songNow,
  studioKeys,
  toggleOff,
  withSong,
  withoutSong,
  writeMusic,
} from './studioPlan.js';
import { PRAISE, SAY, SOUND_WORD, TABS, TELL, TUNE_LINES, beatLine, songLine, soundLine } from './tunesWords.js';
import { createMusicSound } from './sound.js';
import { createPartyWorld } from './partyWorld.js';
import { stopGuide } from '../../../data/guideVoice.js';
import { useStudio } from './useStudio.js';
import { useLesson } from './useLesson.js';
import { useCopy } from './useCopy.js';
import Keyboard from './Keyboard.jsx';
import { BeatPicker, InstrumentPicker, MusicShelf, Pic, Tool } from './MusicPickers.jsx';
import { BeatButton, Players, StudioBar } from './StudioBar.jsx';

const SONG_ART = {
  twinkle: 'star',
  mary: 'sheep',
  macdonald: 'cow',
  row: 'boat',
  london: 'bridge',
  baabaa: 'blacksheep',
  frere: 'bell',
  jingle: 'tree',
  birthday: 'cake',
  joy: 'heart',
};
const TAB_ART = { free: Hand, learn: Music, copy: Copy, make: Sparkles };
const JUST_PLAY = Object.freeze({ ...newSong(), beat: null });
const calm = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

function Party({
  playerId,
  bigKid,
  soundOn,
  onToggleSound,
  playSfx,
  cancelNarration,
  onBack,
  onCelebrate,
  onGameEvent,
  onPhaseChange,
}) {
  const big = Boolean(bigKid),
    reduced = useMemo(() => calm(), []);
  const [save, setSave] = useState(() => readTunes(playerId)),
    [music, setMusic] = useState(() => readMusic(playerId, big)),
    [mode, setMode] = useState('free'),
    [open, setOpen] = useState(null),
    [down, setDown] = useState([]),
    [spots, setSpots] = useState([]),
    [broken, setBroken] = useState(false),
    [stuckAt, setStuckAt] = useState(null);
  const host = useRef(null),
    root = useRef(null),
    world = useRef(null),
    sound = useRef(null),
    book = useRef(music);
  const { say, soon, stop: hushVoice } = useCrew(soundOn);

  const keepMusic = useCallback(
    (next) => {
      book.current = next;
      setMusic(next);
      writeMusic(playerId, next);
    },
    [playerId],
  );
  const hit = useCallback((key) => setDown((all) => [...all.slice(-5), { key, id: performance.now() + Math.random() }]), []);
  // The drums have no notes, so a tune is played on the piano instead.
  const tunes = mode === 'learn' || mode === 'copy',
    voice = tunes && save.sound === 'drums' ? 'piano' : save.sound;

  const studio = useStudio({
    first: JUST_PLAY,
    sound,
    world,
    keep: (song) => {
      if (mode !== 'make') return;
      const fresh = book.current.now === null;
      keepMusic(withSong(book.current, song));
      const id = book.current.now;
      if (!fresh || !id) return;
      onGameEvent?.('tunes', 'level_completed');
      onCelebrate?.('What a song!', 2, 0, 'tunes', { quiet: true, rewardToken: rewardClaimToken('tunes', `made-${id}`) });
    },
    onAdded: (who, first) => {
      if (first) world.current?.jump(who, 1.3);
      say(SAY.added);
    },
    onNothing: () => say(SAY.empty),
  });
  const lesson = useLesson({
    big,
    sound,
    world,
    voice,
    hit,
    onWhole: (id) => {
      const next = played(save, id);
      setSave(next);
      writeTunes(playerId, next);
      onGameEvent?.('tunes', 'level_completed');
      onCelebrate?.('What a song!', 2, 0, 'tunes', {
        quiet: true,
        rewardToken: rewardClaimToken('tunes', `${id}-${next.played[id] ?? 1}`),
      });
      soon(900, () => say(SAY.listen));
    },
    onShown: () => {
      playSfx?.('complete');
      say(SAY.done);
    },
  });
  const copy = useCopy({
    big,
    sound,
    world,
    voice,
    hit,
    onTurn: () => say(SAY.turn),
    onMiss: () => say(SAY.miss),
    onDone: (wrong) => {
      const next = afterCopy(book.current, wrong, big);
      keepMusic(next);
      playSfx?.('complete');
      soon(500, () => say(PRAISE[next.rounds % PRAISE.length]));
      onGameEvent?.('tunes', 'level_completed');
      onCelebrate?.('Well done!', 2, 0, 'tunes', { quiet: true, rewardToken: rewardClaimToken('tunes', `copy-${next.rounds}`) });
    },
  });

  const { song, songId, want: asked, at } = lesson,
    { round, stage } = copy,
    making = mode === 'make';
  const keys = useMemo(() => {
    if (mode === 'make') return studioKeys(big);
    if (mode === 'copy' && round) return round.keys;
    return keysFor(song, big);
  }, [big, mode, round, song]);
  const players = useMemo(() => {
    const here = Object.keys(studio.song.parts);
    return here.includes(voice) || !canJoin(studio.song, voice) ? here : [...here, voice];
  }, [studio.song, voice]);
  const want = songId ? asked : mode === 'copy' ? copy.want : undefined;

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(TUNE_LINES), []);
  useEffect(() => {
    sound.current = createMusicSound();
    return () => {
      sound.current?.dispose();
      sound.current = null;
    };
  }, []);
  useEffect(() => {
    sound.current?.setOn(soundOn);
  }, [soundOn]);
  const stopBand = studio.stop,
    restLesson = lesson.rest;
  useEffect(() => {
    const hide = () => {
      if (!document.hidden) return;
      stopBand();
      restLesson();
      hushVoice();
      stopGuide();
      sound.current?.sleep();
    };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, [hushVoice, restLesson, stopBand]);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'mp-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createPartyWorld(canvas, { reduced, onLost: () => setBroken(true), onSpots: setSpots });
      world.current = made;
      made.setKeys(keysFor(null, true));
    } catch (error) {
      console.warn('Music Party is playing without its stage', error);
      made?.dispose();
      canvas.remove();
      world.current = null;
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      world.current = null;
      made.dispose();
      canvas.remove();
    };
  }, [reduced]);
  useEffect(() => {
    if (making) {
      world.current?.setKeys(players, true);
      world.current?.choose(voice);
      world.current?.rest(studio.song.off);
    } else world.current?.setKeys(keys);
  }, [keys, making, players, studio.song.off, voice]);
  const greeted = useRef(false);
  useEffect(() => {
    if (greeted.current) return;
    greeted.current = true;
    soon(400, () => say(SAY.hello));
  }, [say, soon]);
  // If he stops for a while, a hand points at the next key.
  const place = want === undefined ? null : `${songId}-${at}-${round?.at}-${want}`;
  useEffect(() => {
    if (place === null) return undefined;
    const job = setTimeout(() => setStuckAt(place), big ? 4500 : 2600);
    return () => clearTimeout(job);
  }, [big, place]);
  const stuck = place !== null && (stuckAt === place || lesson.slipped);

  const play = (key, slid) => {
    sound.current?.wake();
    if (songId) {
      if (!slid) lesson.strike(key);
      return;
    }
    if (mode === 'copy' && (stage === 'hear' || stage === 'miss')) return;
    if (mode === 'copy' && stage === 'turn') {
      if (!slid) copy.strike(key);
      return;
    }
    sound.current?.play(voice, pitchOf(voice, key));
    hit(key);
    world.current?.jump(making ? voice : key, making ? 0.8 : 1);
    if (making) studio.press(key);
  };
  const go = (next) => {
    // Anything he was recording is kept before the band packs up.
    studio.stop();
    hushVoice();
    playSfx?.('tap');
    sound.current?.wake();
    if (songId) lesson.leave();
    copy.reset();
    setMode(next);
    studio.open(next === 'make' ? songNow(book.current) : JUST_PLAY);
    if (next === 'learn') say(SAY.learn);
    if (next === 'make') say(SAY.make);
    if (next === 'copy') say(SAY.copy);
  };
  const leave = () => {
    studio.stop();
    onBack?.();
  };
  const learn = (id) => {
    hushVoice();
    sound.current?.wake();
    playSfx?.('tap');
    lesson.choose(id);
    say(songLine(songOf(id)));
  };
  const pick = (id) => {
    setOpen(null);
    const next = { ...save, sound: id };
    setSave(next);
    writeTunes(playerId, next);
    sound.current?.wake();
    say(soundLine(id));
    // A little taste of it, unless the band is already playing.
    if (!studio.now.on)
      (id === 'drums' ? [0, 1, 0] : [0, 2, 4]).forEach((key, i) =>
        sound.current?.play(id, id === 'drums' ? key : midiOf(key), sound.current.now() + 0.05 + i * 0.16),
      );
  };
  const pickBeat = (beat) => {
    setOpen(null);
    hushVoice();
    studio.change({ ...studio.song, beat: beat?.id ?? null });
    if (beat) {
      say(beatLine(beat));
      if (!studio.now.on) studio.play();
    } else if (!making) studio.stop();
  };
  const record = () => {
    // Pressing the red button again means he has finished. The band plays on, with him in it.
    if (studio.take()) {
      hushVoice();
      studio.enough();
      studio.settle();
      return;
    }
    hushVoice();
    if (studio.record(voice)) say(SAY.ready);
    else say(SAY.full);
  };
  const openMine = (id) => {
    setOpen(null);
    if (id === null && !hasRoom(book.current)) {
      say(SAY.shelf);
      return;
    }
    keepMusic(openSong(book.current, id));
    studio.open(songNow(book.current));
    if (id === null) say(SAY.make);
    else studio.play();
  };
  const bin = (id) => {
    const here = book.current.now === id;
    keepMusic(withoutSong(book.current, id));
    if (here) studio.open(newSong());
  };
  const getRoot = useCallback(() => root.current, []),
    suggest = nextSong(save),
    close = () => setOpen(null),
    busy = lesson.showing || studio.now.armed;

  return (
    <div ref={root} className="mp-game" data-board-focus="" data-mode={mode}>
      <header className="little-focus-header game-back-bar mp-head">
        <GameBackButton onClick={songId ? lesson.leave : leave} label={songId ? 'Back to the songs' : 'Back'} />
        <h1 className="sr-only">Music Party</h1>
        {songId ? (
          <div className="mp-bar" role="img" aria-label={`${at} of ${lesson.notes.length} notes`}>
            <Pic id={SONG_ART[songId]} />
            <i>
              <u style={{ width: `${(at / lesson.notes.length) * 100}%` }} />
            </i>
          </div>
        ) : (
          <nav className="mp-tabs" aria-label="Games">
            {TABS.map(({ id, word }) => {
              const Icon = TAB_ART[id];
              return (
                <button
                  key={id}
                  type="button"
                  data-tell={id}
                  data-tab={id}
                  aria-current={mode === id ? 'page' : undefined}
                  onClick={() => mode !== id && go(id)}
                >
                  <Icon aria-hidden="true" />
                  <b>{word}</b>
                </button>
              );
            })}
          </nav>
        )}
        <button
          type="button"
          className="mp-voice"
          data-tell="voice"
          disabled={busy || stage === 'hear'}
          onClick={() => setOpen('voice')}
          aria-label={`Playing the ${SOUND_WORD[voice].toLowerCase()}. Pick another`}
        >
          <Tool id={voice} />
        </button>
        {!songId && (
          <button type="button" className="mp-top mp-ask" onClick={() => setOpen('help')} aria-label="What does each thing do?">
            <i aria-hidden="true">?</i>
            <b aria-hidden="true">Help</b>
          </button>
        )}
        <button
          type="button"
          className="mp-top"
          data-tell="sound"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
          <b aria-hidden="true">Sound</b>
        </button>
      </header>
      <main className="mp-stage" ref={host}>
        {broken && (
          <span className="mp-plain" aria-hidden="true">
            <Music />
          </span>
        )}
        {mode === 'learn' && !songId && (
          <div className="mp-songs" data-tell="songs" role="group" aria-label="Songs">
            {SONGS.map(({ id, word }) => (
              <button
                key={id}
                type="button"
                className="mp-song"
                data-next={id === suggest || undefined}
                aria-label={save.played[id] ? `${word}, played` : word}
                onClick={() => learn(id)}
              >
                <Pic id={SONG_ART[id]} />
                {save.played[id] > 0 && <span aria-hidden="true">★</span>}
              </button>
            ))}
          </div>
        )}
        {mode === 'free' && (
          <div className="mp-corner">
            <BeatButton beat={studio.song.beat} onClick={() => setOpen('beat')} />
            {studio.now.on && (
              <button
                type="button"
                className="mp-tool mp-go"
                data-on="true"
                aria-label="Stop the beat"
                onClick={() => pickBeat(null)}
              >
                <i aria-hidden="true" />
                <b aria-hidden="true">Stop</b>
              </button>
            )}
          </div>
        )}
        {mode === 'copy' && (
          <div className="mp-copy" data-stage={stage}>
            {round && (
              <ol aria-label={`${round.at} of ${round.notes.length} notes`}>
                {round.notes.map((key, i) => (
                  <li key={i} style={i < round.at || stage === 'done' ? { background: COLOURS[key] } : undefined} />
                ))}
              </ol>
            )}
            {(stage === 'wait' || stage === 'done') && (
              <button
                type="button"
                className="mp-start"
                aria-label={stage === 'done' ? 'Next tune' : 'Hear the tune'}
                onClick={() => {
                  hushVoice();
                  copy.start(book.current.level, 500);
                }}
              >
                <Play aria-hidden="true" />
              </button>
            )}
            {stage === 'hear' && <Ear className="mp-ear" aria-hidden="true" />}
            {stage === 'turn' && (
              <button
                type="button"
                className="mp-tool mp-again"
                data-tell="hear"
                aria-label="Hear it again"
                onClick={() => copy.hear(300)}
              >
                <Ear aria-hidden="true" />
                <b aria-hidden="true">Again</b>
              </button>
            )}
          </div>
        )}
        {making && !broken && (
          <Players
            spots={spots}
            song={studio.song}
            onTap={(id) => {
              studio.change(toggleOff(studio.song, id));
              world.current?.jump(id, 0.7);
            }}
          />
        )}
        {making && studio.now.count > 0 && (
          <b key={studio.now.count} className="mp-count" aria-hidden="true">
            {studio.now.count}
          </b>
        )}
        <HandHint show={stuck && !open} mode="tap" from={() => root.current?.querySelector(`.mp-key[data-key="${want}"]`)} />
      </main>
      {making && (
        <StudioBar
          studio={studio}
          voice={voice}
          onBeat={() => setOpen('beat')}
          onRecord={record}
          onGo={() => {
            hushVoice();
            if (studio.now.on) studio.stop();
            else studio.play();
          }}
          onUndo={studio.undo}
          onShelf={() => {
            studio.stop();
            setOpen('shelf');
          }}
        />
      )}
      <Keyboard
        keys={keys}
        voice={voice}
        song={song}
        big={big}
        want={want}
        down={down}
        quiet={lesson.showing || (mode === 'copy' && (stage === 'hear' || stage === 'miss'))}
        onPress={play}
      />
      {open === 'voice' && (
        <InstrumentPicker
          now={voice}
          tunes={tunes}
          parts={making ? studio.song.parts : undefined}
          onPick={pick}
          onClose={close}
        />
      )}
      {open === 'beat' && <BeatPicker now={studio.song.beat} onPick={pickBeat} onClose={close} />}
      {open === 'shelf' && (
        <MusicShelf
          save={music}
          onNew={() => openMine(null)}
          onOpen={openMine}
          onBin={bin}
          onArm={() => say(SAY.sure)}
          onClose={close}
        />
      )}
      {open === 'help' && (
        <ShopHelp
          root={getRoot}
          say={say}
          tell={TELL}
          onClose={() => {
            close();
            hushVoice();
          }}
        />
      )}
    </div>
  );
}
export default function MusicParty(props) {
  return <Party key={props.playerId} {...props} />;
}
