import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { keysFor, midiOf, newPlay, notesFor, press, songOf, timing } from './tunesPlan.js';

const AHEAD = 4;
const still = (sound, world) => {
  sound.current?.hush();
  world.current?.dance(null);
};
// Learning a song: one key at a time, then the whole band plays it back.
export function useLesson({ big, sound, world, voice, hit, onWhole, onShown }) {
  const [songId, setSongId] = useState(null),
    [play, setPlay] = useState(newPlay),
    [showing, setShowing] = useState(false),
    [slipped, setSlipped] = useState(false);
  const live = useRef(play),
    show = useRef([]),
    song = songOf(songId);
  const notes = useMemo(() => (song ? notesFor(song, big) : []), [big, song]),
    want = song && !showing ? notes[play.at]?.key : undefined;

  const quiet = useCallback(() => {
    show.current.forEach(clearTimeout);
    show.current = [];
    still(sound, world);
  }, [sound, world]);
  useEffect(() => quiet, [quiet]);

  const reset = () => {
    live.current = newPlay();
    setPlay(live.current);
    setShowing(false);
    setSlipped(false);
  };
  const choose = (id) => {
    quiet();
    reset();
    setSongId(id);
    const one = songOf(id);
    world.current?.setKeys(keysFor(one, big));
    world.current?.queue(
      notesFor(one, big)
        .slice(0, AHEAD)
        .map((n) => n.key),
    );
  };
  const leave = () => {
    quiet();
    reset();
    world.current?.queue([]);
    setSongId(null);
  };
  // Then the whole band plays his tune back, in time.
  const playBack = () => {
    const { list, beat, long } = timing(song, big),
      job = (at, run) => show.current.push(setTimeout(run, at * 1000));
    job(2.9, () => {
      const box = sound.current,
        from = (box?.now() ?? 0) + 0.05;
      world.current?.dance(beat);
      for (let i = 0; i * beat < long; i += 1) box?.play(i % 2 ? 'tick' : 'kick', 0, from + i * beat);
      list.forEach(({ key, at }) =>
        job(at, () => {
          sound.current?.play(voice, midiOf(key, song));
          world.current?.jump(key);
          hit(key);
        }),
      );
      job(long + 0.4, () => {
        world.current?.party();
        onShown(songId);
      });
      job(long + 2.8, leave);
    });
  };
  // The page was hidden while the band played it back: it does not carry on without him.
  const rest = useCallback(() => {
    if (!show.current.length) return;
    quiet();
    live.current = newPlay();
    setPlay(live.current);
    setShowing(false);
    setSlipped(false);
    world.current?.queue([]);
    setSongId(null);
  }, [quiet, world]);
  const strike = (key) => {
    if (!song || showing) return;
    const next = press(live.current, key, notes, big);
    live.current = { at: next.at, slips: next.slips };
    setPlay(live.current);
    setSlipped(next.slips >= 2);
    sound.current?.play(voice, midiOf(next.sound, song));
    hit(next.sound);
    if (!next.ok) {
      world.current?.no(key);
      return;
    }
    world.current?.pop();
    world.current?.jump(next.sound, 1.15);
    world.current?.queue(notes.slice(next.at, next.at + AHEAD).map((n) => n.key));
    if (!next.done) return;
    setShowing(true);
    onWhole(songId);
    playBack();
  };
  return { songId, song, notes, at: play.at, want, showing, slipped, choose, leave, rest, strike };
}
