import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../shared/Navigation.jsx';
import './beatLab.css';

const STEPS = 8;
const TRACKS = [
  { id: 'drum', label: '🥁 Drum', tone: '#ef4444', dancer: '🦖', name: 'Drum' },
  { id: 'clap', label: '👏 Clap', tone: '#f97316', dancer: '🤖', name: 'Clap' },
  { id: 'synth', label: '🎹 Synth', tone: '#38bdf8', dancer: '🚀', name: 'Synth' },
  { id: 'bell', label: '🔔 Bell', tone: '#facc15', dancer: '🌟', name: 'Bell' },
];

const NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

const PIANO_KEYS = [
  { note: 'C', solfege: 'Do', key: 'A', freq: 261.63, tone: '#fecaca' },
  { note: 'D', solfege: 'Re', key: 'S', freq: 293.66, tone: '#fed7aa' },
  { note: 'E', solfege: 'Mi', key: 'D', freq: 329.63, tone: '#fef08a' },
  { note: 'F', solfege: 'Fa', key: 'F', freq: 349.23, tone: '#bbf7d0' },
  { note: 'G', solfege: 'So', key: 'G', freq: 392.0, tone: '#bae6fd' },
  { note: 'A', solfege: 'La', key: 'H', freq: 440.0, tone: '#ddd6fe' },
  { note: 'B', solfege: 'Ti', key: 'J', freq: 493.88, tone: '#fbcfe8' },
  { note: 'C+', solfege: 'Do', key: 'K', freq: 523.25, tone: '#fde68a' },
];

const GUITAR_STRINGS = [
  { note: 'E', freq: 164.81, thick: 6 },
  { note: 'A', freq: 220.0, thick: 5 },
  { note: 'D', freq: 293.66, thick: 4.5 },
  { note: 'G', freq: 392.0, thick: 4 },
  { note: 'B', freq: 493.88, thick: 3 },
  { note: 'E+', freq: 659.25, thick: 2.5 },
];

const UKE_STRINGS = [
  { note: 'G', freq: 392.0, thick: 4 },
  { note: 'C', freq: 261.63, thick: 5 },
  { note: 'E', freq: 329.63, thick: 3.5 },
  { note: 'A', freq: 440.0, thick: 2.8 },
];

// Preloaded kid-friendly play-along songs (note names match Piano, Guitar & Ukulele!)
const SONGS = [
  {
    id: 'happy',
    title: '☀️ Happy Groove',
    vibe: 'Upbeat clap-along pop riff (Pharrell style!)',
    tempoMs: 360,
    notes: ['C', 'E', 'G', 'A', 'G', 'E', 'C', 'C', 'E', 'G', 'A', 'G', 'C+', 'A', 'G', 'E'],
  },
  {
    id: 'twinkle',
    title: '⭐ Twinkle Star',
    vibe: 'Classic starry bedtime melody',
    tempoMs: 420,
    notes: ['C', 'C', 'G', 'G', 'A', 'A', 'G', 'F', 'F', 'E', 'E', 'D', 'D', 'C'],
  },
  {
    id: 'joy',
    title: '🎹 Ode to Joy',
    vibe: 'Famous triumphant melody',
    tempoMs: 390,
    notes: ['E', 'E', 'F', 'G', 'G', 'F', 'E', 'D', 'C', 'C', 'D', 'E', 'E', 'D', 'D'],
  },
  {
    id: 'dino',
    title: '🦖 Dino Parade',
    vibe: 'Bouncy stomping dinosaur march',
    tempoMs: 350,
    notes: ['C', 'D', 'E', 'G', 'G', 'A', 'G', 'E', 'F', 'E', 'D', 'C'],
  },
];

const PRESETS = {
  dino: [
    [1, 0, 0, 0, 1, 0, 1, 0],
    [0, 0, 1, 0, 0, 0, 1, 0],
    [1, 0, 1, 1, 0, 1, 0, 0],
    [0, 1, 0, 0, 1, 0, 0, 1],
  ],
  moon: [
    [1, 0, 1, 0, 1, 0, 0, 0],
    [0, 0, 0, 1, 0, 0, 0, 1],
    [0, 1, 0, 1, 0, 1, 1, 0],
    [1, 0, 0, 0, 1, 0, 1, 0],
  ],
  party: [
    [1, 0, 1, 0, 1, 0, 1, 0],
    [0, 1, 0, 1, 0, 1, 0, 1],
    [1, 1, 0, 1, 1, 0, 1, 0],
    [0, 0, 1, 0, 0, 1, 0, 1],
  ],
};

const emptyGrid = () => TRACKS.map(() => Array(STEPS).fill(0));
const key = (id) => `${id || 'amari'}_beatlab_v1`;

function readBeat(playerId) {
  try {
    const raw = JSON.parse(localStorage.getItem(key(playerId)));
    if (Array.isArray(raw) && raw.length === TRACKS.length && raw.every((r) => Array.isArray(r) && r.length === STEPS)) return raw;
  } catch { /* ignore */ }
  return PRESETS.dino.map((r) => [...r]);
}

function triggerSound(ctx, trackId, stepIdx) {
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  if (trackId === 'drum') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.start(now); osc.stop(now + 0.17);
  } else if (trackId === 'clap') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.08);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.start(now); osc.stop(now + 0.1);
  } else if (trackId === 'synth') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(NOTES[stepIdx % NOTES.length], now);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.start(now); osc.stop(now + 0.23);
  } else {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(NOTES[(stepIdx + 3) % NOTES.length] * 2, now);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.start(now); osc.stop(now + 0.3);
  }
}

// Rich harmonic Web Audio synthesis for Piano, Acoustic Guitar, and Ukulele!
function playInstrumentNote(ctx, instrument, freq) {
  if (!ctx) return;
  const now = ctx.currentTime;
  const main = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  if (instrument === 'piano') {
    main.type = 'triangle';
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
  } else if (instrument === 'guitar') {
    main.type = 'sawtooth';
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.55);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
  } else {
    main.type = 'triangle';
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 3, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3200, now);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
  }

  main.frequency.setValueAtTime(freq, now);
  main.connect(filter);
  overtone.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  main.start(now); overtone.start(now);
  main.stop(now + 0.75); overtone.stop(now + 0.75);
}

const noteFreqByName = (name) => PIANO_KEYS.find((k) => k.note === name)?.freq || 261.63;

export default function BeatLab({
  playerId = 'amari', playSfx, soundOn = true, onToggleSound, onBack, onCelebrate, onPhaseChange,
}) {
  const [instrument, setInstrument] = useState('piano'); // 'piano' | 'guitar' | 'ukulele' | 'beats'
  const [grid, setGrid] = useState(() => readBeat(playerId));
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(-1);
  const [bpm, setBpm] = useState(118);
  const [popped, setPopped] = useState([false, false, false, false]);
  const [hitIdx, setHitIdx] = useState(-1);
  const [savedMsg, setSavedMsg] = useState('');

  // Play-Along Song state
  const [songId, setSongId] = useState('happy'); // default to Happy Groove so kids immediately see how to play along!
  const [songIdx, setSongIdx] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(false);

  const audioRef = useRef(null);
  const demoTimersRef = useRef([]);
  const gridRef = useRef(grid);
  const soundRef = useRef(soundOn);

  useEffect(() => { gridRef.current = grid; }, [grid]);
  useEffect(() => { soundRef.current = soundOn; }, [soundOn]);
  useEffect(() => { onPhaseChange?.('play'); }, [onPhaseChange]);

  const activeSong = SONGS.find((s) => s.id === songId) || null;
  const targetNote = activeSong ? activeSong.notes[songIdx] : null;

  const ensureAudio = useCallback(() => {
    if (!audioRef.current && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioRef.current = new AC();
    }
    if (audioRef.current?.state === 'suspended') audioRef.current.resume().catch(() => {});
    return audioRef.current;
  }, []);

  const stopDemo = useCallback(() => {
    demoTimersRef.current.forEach((t) => clearTimeout(t));
    demoTimersRef.current = [];
    setDemoPlaying(false);
  }, []);

  useEffect(() => () => {
    stopDemo();
    audioRef.current?.close?.().catch(() => {});
  }, [stopDemo]);

  useEffect(() => {
    if (!playing) return undefined;
    let current = 0;
    const ms = Math.round((60000 / bpm) / 2);
    const runBeat = () => {
      const idx = current % STEPS;
      setStep(idx);
      const ctx = soundRef.current ? ensureAudio() : null;
      const activeTracks = TRACKS.map((t, rowIdx) => {
        const on = Boolean(gridRef.current[rowIdx][idx]);
        if (on && ctx) triggerSound(ctx, t.id, idx);
        return on;
      });
      setPopped(activeTracks);
      current += 1;
    };
    const timer = setInterval(runBeat, ms);
    return () => clearInterval(timer);
  }, [playing, bpm, ensureAudio]);

  const strumNote = useCallback((kind, freq, idx, noteName = '') => {
    if (soundRef.current) playInstrumentNote(ensureAudio(), kind, freq);
    setHitIdx(idx);
    setTimeout(() => setHitIdx((c) => (c === idx ? -1 : c)), 180);

    // Advance Play-Along song when the child hits the glowing target note!
    if (activeSong && noteName && (noteName === targetNote || noteName.replace('+', '') === targetNote?.replace('+', ''))) {
      const next = songIdx + 1;
      if (next >= activeSong.notes.length) {
        setSongIdx(0);
        playSfx?.('success');
        onCelebrate?.(`You played ${activeSong.title}!`, 5, 100, 'beatlab');
      } else {
        setSongIdx(next);
      }
    }
  }, [activeSong, ensureAudio, onCelebrate, playSfx, songIdx, targetNote]);

  // Play Piano with physical keyboard keys A-K!
  useEffect(() => {
    if (instrument !== 'piano') return undefined;
    const onKeyDown = (e) => {
      if (e.repeat) return;
      const found = PIANO_KEYS.findIndex((k) => `Key${k.key}` === e.code);
      if (found >= 0) strumNote('piano', PIANO_KEYS[found].freq, found, PIANO_KEYS[found].note);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [instrument, strumNote]);

  const playSongDemo = () => {
    if (!activeSong) return;
    if (demoPlaying) { stopDemo(); return; }
    ensureAudio();
    setDemoPlaying(true);
    setSongIdx(0);
    const kind = instrument === 'beats' ? 'piano' : instrument;
    activeSong.notes.forEach((n, i) => {
      const t = setTimeout(() => {
        const keyIndex = PIANO_KEYS.findIndex((k) => k.note === n);
        if (soundRef.current) playInstrumentNote(ensureAudio(), kind, noteFreqByName(n));
        setHitIdx(keyIndex);
        setSongIdx(i);
        setTimeout(() => setHitIdx((c) => (c === keyIndex ? -1 : c)), 220);
        if (i === activeSong.notes.length - 1) {
          setTimeout(() => { setDemoPlaying(false); setSongIdx(0); }, activeSong.tempoMs);
        }
      }, i * activeSong.tempoMs);
      demoTimersRef.current.push(t);
    });
  };

  const toggleCell = (r, c) => {
    const next = grid.map((row, ri) => (ri === r ? row.map((v, ci) => (ci === c ? (v ? 0 : 1) : v)) : row));
    setGrid(next);
    try { localStorage.setItem(key(playerId), JSON.stringify(next)); } catch { /* ignore */ }
    if (next[r][c] && soundRef.current) {
      triggerSound(ensureAudio(), TRACKS[r].id, c);
      setPopped(TRACKS.map((_, i) => i === r));
      setTimeout(() => setPopped([false, false, false, false]), 180);
    }
  };

  const loadPreset = (name) => {
    const next = PRESETS[name].map((r) => [...r]);
    setGrid(next);
    try { localStorage.setItem(key(playerId), JSON.stringify(next)); } catch { /* ignore */ }
    playSfx?.('pop');
    setPlaying(true);
  };

  const handleSave = () => {
    try { localStorage.setItem(key(playerId), JSON.stringify(grid)); } catch { /* ignore */ }
    playSfx?.('sparkle');
    setSavedMsg('★ Saved!');
    setTimeout(() => setSavedMsg(''), 2000);
    onCelebrate?.('Awesome music!', 2, 0, 'beatlab', { quiet: true });
  };

  const strumAll = (kind, list) => {
    list.forEach((s, i) => setTimeout(() => strumNote(kind, s.freq, i), i * 55));
  };

  return (
    <div className="bl-game">
      <header className="bl-header">
        <GameBackButton label="Back" onClick={() => { stopDemo(); setPlaying(false); onBack?.(); }} />
        <span className="bl-title">🎵 Music &amp; Sound Lab {savedMsg && `· ${savedMsg}`}</span>
        <div className="bl-actions">
          <button
            type="button"
            className={`bl-pill ${playing ? 'is-stop' : 'is-go'}`}
            onClick={() => { ensureAudio(); setPlaying((p) => !p); }}
          >
            {playing ? '⏹ Stop Beat' : '▶ Backing Beat'}
          </button>
          <button type="button" className="bl-pill" onClick={() => setBpm((b) => (b === 118 ? 148 : b === 148 ? 92 : 118))}>
            {bpm >= 140 ? '🚀 Fast' : bpm <= 95 ? '🐢 Slow' : '🎵 Medium'}
          </button>
          <button type="button" className="bl-pill" onClick={handleSave}>💾 Save</button>
          <button type="button" className="bb-sound" aria-label={soundOn ? 'Mute sound' : 'Turn sound on'} onClick={onToggleSound}>
            {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </header>

      <div className="bl-mode-tabs" role="tablist" aria-label="Choose an instrument">
        <button type="button" role="tab" className="bl-mode-tab" aria-selected={instrument === 'piano'} onClick={() => { stopDemo(); setInstrument('piano'); }}>🎹 Piano</button>
        <button type="button" role="tab" className="bl-mode-tab" aria-selected={instrument === 'guitar'} onClick={() => { stopDemo(); setInstrument('guitar'); }}>🎸 Guitar</button>
        <button type="button" role="tab" className="bl-mode-tab" aria-selected={instrument === 'ukulele'} onClick={() => { stopDemo(); setInstrument('ukulele'); }}>🪕 Ukulele</button>
        <button type="button" role="tab" className="bl-mode-tab" aria-selected={instrument === 'beats'} onClick={() => { stopDemo(); setInstrument('beats'); }}>🥁 Beat Maker</button>
      </div>

      {/* Play-Along Song Studio for Piano, Guitar & Ukulele */}
      {instrument !== 'beats' ? (
        <section className="bl-song-studio" aria-label="Play-along songs">
          <div className="bl-song-bar">
            <button
              type="button"
              className={`bl-song-pill ${!songId ? 'is-active' : ''}`}
              onClick={() => { stopDemo(); setSongId(''); setSongIdx(0); }}
            >
              🆓 Free Play
            </button>
            {SONGS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`bl-song-pill ${songId === s.id ? 'is-active' : ''}`}
                onClick={() => { stopDemo(); setSongId(s.id); setSongIdx(0); }}
              >
                {s.title}
              </button>
            ))}
          </div>

          {activeSong && (
            <div className="bl-song-guide">
              <div className="bl-song-meta">
                <div>
                  <strong>{activeSong.title}</strong>
                  <small>{activeSong.vibe} · Note {songIdx + 1} of {activeSong.notes.length}</small>
                </div>
                <div className="bl-song-btns">
                  <button type="button" className={`bl-pill ${demoPlaying ? 'is-stop' : 'is-go'}`} onClick={playSongDemo}>
                    {demoPlaying ? '⏹ Stop Demo' : '▶ Listen Demo'}
                  </button>
                  <button type="button" className="bl-pill" onClick={() => { stopDemo(); setSongIdx(0); }}>🔄 Restart</button>
                </div>
              </div>
              <div className="bl-song-notes" aria-label="Song notes">
                {activeSong.notes.map((n, i) => (
                  <span
                    key={`${n}-${i}`}
                    className={`bl-note-chip ${i < songIdx ? 'is-done' : i === songIdx ? 'is-now' : ''}`}
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      ) : (
        <div className="bl-stage" aria-label="Beat Maker Band">
          {TRACKS.map((t, i) => (
            <div key={t.id} className={`bl-dancer ${popped[i] ? 'is-pop' : ''}`}>
              <span>{t.dancer}</span>
              <small>{t.name}</small>
            </div>
          ))}
        </div>
      )}

      <main className="bl-body">
        {instrument === 'piano' && (
          <div className="bl-piano" role="group" aria-label="Playable Rainbow Piano">
            {PIANO_KEYS.map((k, idx) => {
              const isTarget = !demoPlaying && targetNote === k.note;
              return (
                <button
                  key={k.note}
                  type="button"
                  className={`bl-piano-key ${hitIdx === idx ? 'is-hit' : ''} ${isTarget ? 'is-target' : ''}`}
                  style={{ '--tone': k.tone }}
                  onPointerDown={(e) => { e.preventDefault(); strumNote('piano', k.freq, idx, k.note); }}
                >
                  {isTarget && <em className="bl-tap-badge">▼ TAP</em>}
                  <span>{k.note}</span>
                  <small>{k.solfege}</small>
                </button>
              );
            })}
          </div>
        )}

        {(instrument === 'guitar' || instrument === 'ukulele') && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, margin: 'auto', width: '100%' }}>
            <div className={`bl-strings-board ${instrument === 'ukulele' ? 'is-uke' : ''}`} role="group" aria-label={`Playable ${instrument} strings`}>
              {(instrument === 'guitar' ? GUITAR_STRINGS : UKE_STRINGS).map((s, idx) => {
                const isTarget = !demoPlaying && targetNote && s.note.replace('+', '') === targetNote.replace('+', '');
                return (
                  <button
                    key={s.note}
                    type="button"
                    className={`bl-string ${hitIdx === idx ? 'is-hit' : ''} ${isTarget ? 'is-target' : ''}`}
                    style={{ '--thick': `${s.thick}px` }}
                    onPointerDown={(e) => { e.preventDefault(); strumNote(instrument, s.freq, idx, s.note); }}
                    onPointerEnter={(e) => { if (e.buttons > 0) strumNote(instrument, s.freq, idx, s.note); }}
                  >
                    <span className="bl-string-note">{s.note}</span>
                    <span className="bl-string-wire" />
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="bl-pad"
              onClick={() => strumAll(instrument, instrument === 'guitar' ? GUITAR_STRINGS : UKE_STRINGS)}
            >
              🎶 Strum Whole Chord!
            </button>
          </div>
        )}

        {instrument === 'beats' && (
          <>
            <div className="bl-grid" role="grid" aria-label="8-step beat maker">
              {TRACKS.map((track, r) => (
                <div key={track.id} className="bl-row" role="row">
                  <button
                    type="button"
                    className="bl-track-label"
                    onClick={() => { if (soundRef.current) triggerSound(ensureAudio(), track.id, r); }}
                  >
                    {track.label}
                  </button>
                  {grid[r].map((on, c) => (
                    <button
                      key={c}
                      type="button"
                      className="bl-cell"
                      style={{ '--tone': track.tone }}
                      data-on={on ? 'true' : undefined}
                      data-now={playing && step === c ? 'true' : undefined}
                      aria-label={`${track.label} beat ${c + 1}`}
                      aria-pressed={Boolean(on)}
                      onClick={() => toggleCell(r, c)}
                    />
                  ))}
                </div>
              ))}
            </div>

            <div className="bl-bottom">
              <div className="bl-pads" aria-label="Live sound pads">
                <button type="button" className="bl-pad" onClick={() => { playSfx?.('roar'); setPopped([true, false, false, false]); }}>🦖 Roar!</button>
                <button type="button" className="bl-pad" onClick={() => { playSfx?.('launch'); setPopped([false, false, true, false]); }}>🚀 Zoom!</button>
                <button type="button" className="bl-pad" onClick={() => { playSfx?.('sparkle'); setPopped([false, false, false, true]); }}>🌟 Sparkle!</button>
                <button type="button" className="bl-pad" onClick={() => { playSfx?.('whistle'); setPopped([false, true, false, false]); }}>🎺 Toot!</button>
              </div>
              <div className="bl-presets" aria-label="Groove presets">
                <button type="button" className="bl-pill" onClick={() => loadPreset('dino')}>🦕 Dino Stomp</button>
                <button type="button" className="bl-pill" onClick={() => loadPreset('moon')}>🌙 Moon Bounce</button>
                <button type="button" className="bl-pill" onClick={() => loadPreset('party')}>🎉 Party Pop</button>
                <button type="button" className="bl-pill" onClick={() => { setPlaying(false); setGrid(emptyGrid()); }}>🗑️ Clear</button>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
