import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../components/shared/Navigation.jsx';
import { speakGuide, stopGuide } from '../data/guideVoice.js';
import { BOT_CHIPS, SPRINT_TRACKS, createAstroSprintWorld } from './astroSprintWorld.js';
import './astroSprint.css';

export default function AstroSprint({
  playSfx, soundOn = true, onToggleSound, onBack, openPuzzles, onCelebrate, onGameEvent, onPhaseChange,
}) {
  const [phase, setPhase] = useState('setup'); // 'setup' | 'play' | 'done'
  const [trackId, setTrackId] = useState('meadow');
  const [chip, setChip] = useState('magnet');
  const [runKey, setRunKey] = useState(0);
  const [counts, setCounts] = useState({ egg: 0, star: 0, gem: 0, score: 0 });
  const [progress, setProgress] = useState(0);
  const [codeTape, setCodeTape] = useState([]);
  const [bumpedHint, setBumpedHint] = useState('');

  const stageRef = useRef(null);
  const worldRef = useRef(null);
  const soundRef = useRef(soundOn);
  const reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);

  useEffect(() => { soundRef.current = soundOn; }, [soundOn]);
  useEffect(() => { onPhaseChange?.(phase === 'play' ? 'play' : 'start'); }, [phase, onPhaseChange]);

  const speak = useCallback((line) => speakGuide(line, { soundOn: soundRef.current }), []);

  useEffect(() => {
    speak('Welcome to Astro Sprint! Pick a track and a bot chip, then press Go!');
    return () => stopGuide();
  }, [speak]);

  const handlersRef = useRef({});
  useEffect(() => {
    handlersRef.current = {
      pickup(kind) {
        playSfx?.(kind === 'egg' ? 'sparkle' : kind === 'gem' ? 'pop' : 'chime');
        const pts = kind === 'egg' ? 50 : kind === 'gem' ? 30 : 20;
        setCounts((c) => ({ ...c, [kind]: c[kind] + 1, score: c.score + pts }));
      },
      boost() { playSfx?.('launch'); },
      bump() {
        playSfx?.('oops');
        setBumpedHint('🧱 Brick wall! Steer ◀ / ▶ or ⬆ JUMP!');
        setTimeout(() => setBumpedHint(''), 1800);
      },
      progress(p) { setProgress(p); },
      finish() {
        setPhase('done');
        playSfx?.('complete');
        speak('Woohoo! You finished the Astro Sprint!');
        onCelebrate?.('Astro Sprint complete!', 3, 0, 'codecadets', { quiet: true });
        onGameEvent?.('codecadets', 'level_completed');
      },
    };
  });

  useEffect(() => {
    if (phase !== 'play') return undefined;
    const canvas = document.createElement('canvas');
    canvas.className = 'as-canvas';
    canvas.setAttribute('aria-label', '3D Astro Sprint Track');
    const host = stageRef.current;
    host.prepend(canvas);
    let made = null;
    try {
      made = createAstroSprintWorld(canvas, {
        trackId,
        chip,
        reduced,
        onPickup: (k) => handlersRef.current.pickup(k),
        onBoost: () => handlersRef.current.boost(),
        onBump: () => handlersRef.current.bump(),
        onProgress: (p) => handlersRef.current.progress(p),
        onFinish: () => handlersRef.current.finish(),
      });
      worldRef.current = made;
    } catch (err) {
      console.warn('Astro Sprint needs WebGL', err);
      canvas.remove();
    }
    return () => {
      worldRef.current = null;
      made?.dispose();
      canvas.remove();
    };
  }, [phase, trackId, chip, runKey, reduced]);

  const pushCodeMove = useCallback((symbol) => {
    setCodeTape((prev) => [...prev.slice(-7), symbol]);
  }, []);

  // Keyboard controls: Left/Right/A/D to steer, Up/W for turbo, Space/Jump to hover-jump!
  useEffect(() => {
    if (phase !== 'play') return undefined;
    const onKey = (down) => (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { worldRef.current?.setInput({ left: down }); if (down && !e.repeat) pushCodeMove('◀'); }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') { worldRef.current?.setInput({ right: down }); if (down && !e.repeat) pushCodeMove('▶'); }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') { worldRef.current?.setInput({ forward: down }); if (down && !e.repeat) pushCodeMove('⚡'); }
      if (e.code === 'Space') { e.preventDefault(); worldRef.current?.setInput({ jump: down }); if (down && !e.repeat) pushCodeMove('⬆'); }
    };
    const kd = onKey(true);
    const ku = onKey(false);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, [phase, pushCodeMove]);

  const startSprint = (nextTrack = trackId) => {
    setTrackId(nextTrack);
    setCounts({ egg: 0, star: 0, gem: 0, score: 0 });
    setCodeTape([]);
    setBumpedHint('');
    setProgress(0);
    setRunKey((k) => k + 1);
    setPhase('play');
    playSfx?.('launch');
    speak('Go Pip! Steer left and right around bricks, or press Jump to hop over!');
  };

  const hold = (key, symbol) => ({
    onPointerDown: (e) => { e.preventDefault(); worldRef.current?.setInput({ [key]: true }); if (symbol) pushCodeMove(symbol); },
    onPointerUp: () => worldRef.current?.setInput({ [key]: false }),
    onPointerLeave: () => worldRef.current?.setInput({ [key]: false }),
    onPointerCancel: () => worldRef.current?.setInput({ [key]: false }),
  });

  const nextTrackId = SPRINT_TRACKS[(SPRINT_TRACKS.findIndex((t) => t.id === trackId) + 1) % SPRINT_TRACKS.length].id;

  return (
    <div className="as-game">
      <header className="as-header">
        <GameBackButton label="Back" onClick={() => { stopGuide(); onBack?.(); }} />
        <div className="as-hud">
          {openPuzzles && (
            <button type="button" className="as-stat" style={{ cursor: 'pointer', color: '#ffffff', background: '#4f46e5', borderColor: '#818cf8' }} onClick={() => { stopGuide(); openPuzzles(); }}>
              🧩 Puzzles
            </button>
          )}
          <span className="as-stat">🥚 {counts.egg}</span>
          <span className="as-stat">⭐ {counts.star}</span>
          <span className="as-stat">💎 {counts.gem}</span>
          <div className="as-bar-wrap" aria-label="Track progress">
            <div className="as-bar-fill" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <button type="button" className="bb-sound" aria-label={soundOn ? 'Mute sound' : 'Turn sound on'} onClick={onToggleSound}>
            {soundOn ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
        </div>
      </header>

      <main
        ref={stageRef}
        className="as-stage"
        style={{ backgroundImage: `url(${(SPRINT_TRACKS.find((t) => t.id === trackId) ?? SPRINT_TRACKS[0]).backdrop})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
      >
        {phase === 'setup' && (
          <div className="as-overlay">
            <div className="as-card">
              <h1>🚀 Pip’s Astro Sprint</h1>
              <p>Steer, jump and hover to collect Dino Eggs, Stars and Treasure!</p>
              <div className="as-row" role="group" aria-label="Choose a track">
                {SPRINT_TRACKS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="as-pick"
                    aria-pressed={trackId === t.id}
                    onClick={() => { setTrackId(t.id); playSfx?.('tap'); }}
                  >
                    <span>{t.id === 'meadow' ? '🌿' : t.id === 'dino' ? '🌋' : '🌈'}</span>
                    <b>{t.name}</b>
                  </button>
                ))}
              </div>
              <div className="as-row" role="group" aria-label="Pick a bot chip">
                {BOT_CHIPS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="as-pick"
                    aria-pressed={chip === c.id}
                    onClick={() => { setChip(c.id); playSfx?.('tap'); }}
                  >
                    <span>{c.icon}</span>
                    <b>{c.name}</b>
                    <small>{c.desc}</small>
                  </button>
                ))}
              </div>
              <button type="button" className="as-go-btn" onClick={() => startSprint(trackId)}>
                GO! 🚀
              </button>
            </div>
          </div>
        )}

        {phase === 'done' && (
          <div className="as-overlay">
            <div className="as-card">
              <h1>🏆 Finish Line!</h1>
              <p>Amazing driving, Astro Cadet! You scored {counts.score} points!</p>
              <div className="as-row">
                <div className="as-pick"><span>🥚</span><b>{counts.egg} Eggs</b></div>
                <div className="as-pick"><span>⭐</span><b>{counts.star} Stars</b></div>
                <div className="as-pick"><span>💎</span><b>{counts.gem} Gems</b></div>
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button type="button" className="as-go-btn" onClick={() => startSprint(nextTrackId)}>
                  Next Track →
                </button>
                <button type="button" className="as-pick" style={{ padding: '0 22px', height: 58 }} onClick={() => setPhase('setup')}>
                  Change Chip
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === 'play' && (
          <>
            {codeTape.length > 0 && (
              <div className="as-code-tape" aria-label="Your code moves">
                <b>Code:</b>
                {codeTape.map((sym, i) => <span key={i}>{sym}</span>)}
              </div>
            )}
            {bumpedHint && <div className="as-bump-pill" role="status">{bumpedHint}</div>}
            {/* Ergonomic unified bottom-centre cluster: ◀  [⬆ JUMP]  ▶  ⚡ */}
            <div className="as-controls">
              <div className="as-pad as-cluster">
                <button type="button" className="as-btn" aria-label="Steer left" {...hold('left', '◀')}>◀</button>
                <button type="button" className="as-btn as-jump" aria-label="Jump and hover" {...hold('jump', '⬆')}>
                  <span>⬆</span>
                  <span>JUMP</span>
                </button>
                <button type="button" className="as-btn" aria-label="Steer right" {...hold('right', '▶')}>▶</button>
                <button type="button" className="as-btn as-turbo" aria-label="Turbo forward" {...hold('forward', '⚡')}>⚡</button>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
