import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../shared/Navigation.jsx';
import {
  ARTICLE_TONE,
  GERMAN_CAR_PARTS,
  GERMAN_COLOURS,
  GERMAN_PACKS,
  GERMAN_PRAISE_PHRASES,
  ROAD_TRIP_PACK_IDS,
  pickRandom,
  shuffle,
  speakGerman,
  stopGermanSpeech,
} from '../../data/germanCurriculum.js';
import './germanGarage.css';

const ROAD_GOAL = 5;

// Live customisable SVG car that updates colour & fitted parts in real time!
function CustomCar({ colour, fittedParts, headlightsOn = true, bouncing = false, small = false }) {
  const fill = colour?.hex || '#ef4444';
  const dark = colour?.dark || '#b91c1c';
  const hasWheels = fittedParts.has('rad');
  const hasLight = fittedParts.has('licht');
  const hasDoor = fittedParts.has('tuer');
  const hasWindow = fittedParts.has('fenster');
  const hasWheel = fittedParts.has('lenkrad');
  const hasMotor = fittedParts.has('motor');

  return (
    <svg
      viewBox="0 0 260 135"
      className={`gg2-car ${bouncing ? 'is-bounce' : ''} ${small ? 'is-small' : ''}`}
      aria-label={`${colour?.de || 'Rot'} Auto`}
    >
      {/* Ground shadow */}
      <ellipse cx="130" cy="122" rx="102" ry="10" fill="rgba(15, 23, 42, 0.28)" />

      {/* Headlight beam when fitted */}
      {hasLight && headlightsOn && (
        <polygon points="232,76 260,62 260,96 232,86" fill="rgba(254, 240, 138, 0.48)" />
      )}

      {/* Exhaust puff when motor fitted */}
      {hasMotor && (
        <g className="gg2-puff">
          <circle cx="16" cy="96" r="6" fill="#e2e8f0" opacity="0.8" />
          <circle cx="6" cy="92" r="4" fill="#f8fafc" opacity="0.6" />
        </g>
      )}

      {/* Lower body */}
      <path
        d="M28 84 C28 66 42 58 64 56 L194 56 C220 56 238 66 238 84 L238 98 C238 105 232 108 224 108 L40 108 C32 108 28 104 28 98 Z"
        fill={fill}
        stroke={dark}
        strokeWidth="3.5"
      />

      {/* Glossy roof cabin */}
      <path
        d="M66 58 L88 26 C94 18 104 16 118 16 L154 16 C168 16 178 20 186 30 L204 58 Z"
        fill={fill}
        stroke={dark}
        strokeWidth="3.5"
      />

      {/* Top sheen */}
      <path d="M96 24 H162" stroke="rgba(255,255,255,0.55)" strokeWidth="5" strokeLinecap="round" />

      {/* Windows */}
      <path
        d="M78 54 L94 28 C98 23 104 22 114 22 L128 22 L128 54 Z"
        fill={hasWindow ? '#bae6fd' : '#334155'}
        stroke={dark}
        strokeWidth="2.5"
      />
      <path
        d="M136 22 L152 22 C163 22 170 25 176 32 L192 54 L136 54 Z"
        fill={hasWindow ? '#e0f2fe' : '#334155'}
        stroke={dark}
        strokeWidth="2.5"
      />

      {/* Steering wheel silhouette inside window */}
      {hasWheel && (
        <g transform="translate(154, 42)">
          <circle cx="0" cy="0" r="8" fill="none" stroke="#1e293b" strokeWidth="3" />
          <line x1="-6" y1="0" x2="6" y2="0" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}

      {/* Door outline & handle */}
      <path
        d="M116 58 V104 M168 58 V104"
        stroke={hasDoor ? dark : 'rgba(255,255,255,0.25)'}
        strokeWidth="2.5"
        strokeDasharray={hasDoor ? 'none' : '4 4'}
      />
      {hasDoor && <rect x="126" y="70" width="16" height="5" rx="2.5" fill="#f8fafc" stroke={dark} strokeWidth="1.5" />}

      {/* Racing stripe */}
      <rect x="34" y="83" width="198" height="6" rx="3" fill="rgba(255,255,255,0.45)" />

      {/* Headlight */}
      <ellipse
        cx="231"
        cy="79"
        rx="7"
        ry="9"
        fill={hasLight ? '#fef08a' : '#475569'}
        stroke={hasLight ? '#eab308' : '#1e293b'}
        strokeWidth="2.5"
      />

      {/* Tail light */}
      <rect x="28" y="73" width="7" height="14" rx="3" fill="#fb7185" />

      {/* Wheels */}
      {hasWheels ? (
        <>
          <g className="gg2-wheel">
            <circle cx="74" cy="106" r="20" fill="#1e293b" />
            <circle cx="74" cy="106" r="10" fill="#e2e8f0" />
            <circle cx="74" cy="106" r="4" fill="#64748b" />
          </g>
          <g className="gg2-wheel">
            <circle cx="190" cy="106" r="20" fill="#1e293b" />
            <circle cx="190" cy="106" r="10" fill="#e2e8f0" />
            <circle cx="190" cy="106" r="4" fill="#64748b" />
          </g>
        </>
      ) : (
        <>
          <circle cx="74" cy="106" r="18" fill="none" stroke="#94a3b8" strokeWidth="3" strokeDasharray="6 6" />
          <circle cx="190" cy="106" r="18" fill="none" stroke="#94a3b8" strokeWidth="3" strokeDasharray="6 6" />
        </>
      )}
    </svg>
  );
}

function makeRoadGate(pack, prevId = '') {
  const pool = pack.items.filter((i) => i.id !== prevId);
  const target = pickRandom(pool.length ? pool : pack.items);
  const distractors = shuffle(pack.items.filter((i) => i.id !== target.id)).slice(0, 2);
  const lanes = shuffle([target, ...distractors]);
  return { target, lanes, y: 0 };
}

export default function GermanGarage({
  onBack, playSfx, soundOn = true, onToggleSound, onCelebrate, onPhaseChange,
}) {
  const [tab, setTab] = useState('garage'); // 'garage' | 'road' | 'safari'
  const [showEnglish, setShowEnglish] = useState(true);

  // Car customisation state (persists seamlessly between Garage & Road Trips!)
  const [carColour, setCarColour] = useState(GERMAN_COLOURS[0]);
  const [fittedParts, setFittedParts] = useState(() => new Set(['rad', 'licht', 'tuer', 'fenster', 'lenkrad', 'motor']));
  const [garageTask, setGarageTask] = useState('paint'); // 'paint' | 'parts'
  const [paintGoal, setPaintGoal] = useState(() => GERMAN_COLOURS[1]); // Blau
  const [partGoal, setPartGoal] = useState(() => GERMAN_CAR_PARTS[0]);
  const [garageFeedback, setGarageFeedback] = useState('');
  const [sparkle, setSparkle] = useState(false);

  // Road Trip state (rotates through Vehicles -> Animals -> Places -> Food!)
  const [tripIndex, setTripIndex] = useState(0);
  const [carLane, setCarLane] = useState(1); // 0 = Links, 1 = Mitte, 2 = Rechts
  const [turbo, setTurbo] = useState(false);
  const [roadScore, setRoadScore] = useState(0);
  const [roadBanner, setRoadBanner] = useState('');
  const [tripDone, setTripDone] = useState(false);
  const [gate, setGate] = useState(() => makeRoadGate(GERMAN_PACKS[0]));

  // Word Safari state
  const [safariPackId, setSafariPackId] = useState('vehicles');
  const [safariQuiz, setSafariQuiz] = useState(false);
  const [safariTarget, setSafariTarget] = useState(null);
  const [safariFeedback, setSafariFeedback] = useState('');

  const laneRef = useRef(carLane);
  const soundRef = useRef(soundOn);
  useEffect(() => { laneRef.current = carLane; }, [carLane]);
  useEffect(() => { soundRef.current = soundOn; }, [soundOn]);
  useEffect(() => { onPhaseChange?.('play'); }, [onPhaseChange]);
  useEffect(() => () => stopGermanSpeech(), []);

  const roadPackId = ROAD_TRIP_PACK_IDS[tripIndex % ROAD_TRIP_PACK_IDS.length];
  const roadPack = GERMAN_PACKS.find((p) => p.id === roadPackId) || GERMAN_PACKS[0];
  const safariPack = GERMAN_PACKS.find((p) => p.id === safariPackId) || GERMAN_PACKS[0];

  const say = useCallback((deText) => {
    speakGerman(deText, soundRef.current);
  }, []);

  // Speak initial prompt when switching to Garage or Road
  const startRoadTrip = useCallback((nextIdx = tripIndex) => {
    const packId = ROAD_TRIP_PACK_IDS[nextIdx % ROAD_TRIP_PACK_IDS.length];
    const pack = GERMAN_PACKS.find((p) => p.id === packId) || GERMAN_PACKS[0];
    const firstGate = makeRoadGate(pack);
    setTripIndex(nextIdx);
    setRoadScore(0);
    setTripDone(false);
    setCarLane(1);
    setGate(firstGate);
    setRoadBanner(`Fahr zu: ${firstGate.target.full}!`);
    setTab('road');
    playSfx?.('launch');
    say(`Los geht's! Fahr zu ${firstGate.target.full}!`);
  }, [playSfx, say, tripIndex]);

  // Move car left/right in Road Trip with German direction speech
  const steer = useCallback((delta) => {
    setCarLane((prev) => {
      const next = Math.max(0, Math.min(2, prev + delta));
      if (next !== prev) {
        playSfx?.('tap');
        say(delta < 0 ? 'Links!' : 'Rechts!');
      }
      return next;
    });
  }, [playSfx, say]);

  // Keyboard support for Road Trip (ArrowLeft/Right, A/D)
  useEffect(() => {
    if (tab !== 'road' || tripDone) return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') steer(-1);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') steer(1);
      else if (e.key === 'ArrowUp' || e.key === ' ') { setTurbo(true); setTimeout(() => setTurbo(false), 600); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, tripDone, steer]);

  // Smooth gate animation loop during Road Trip
  useEffect(() => {
    if (tab !== 'road' || tripDone) return undefined;
    const stepMs = 45;
    const timer = setInterval(() => {
      setGate((curr) => {
        const speed = turbo ? 3.2 : 1.55;
        const nextY = curr.y + speed;
        if (nextY >= 86) {
          const hit = curr.lanes[laneRef.current];
          if (hit && hit.id === curr.target.id) {
            playSfx?.('success');
            const praise = pickRandom(GERMAN_PRAISE_PHRASES);
            setRoadScore((prev) => {
              const nextScore = prev + 1;
              if (nextScore >= ROAD_GOAL) {
                setTripDone(true);
                setRoadBanner(`🏆 ${praise} Fahrt geschafft!`);
                say(`${praise} Das war ${curr.target.full}! Fahrt geschafft!`);
                onCelebrate?.(`${praise} ${roadPack.title} complete!`, 5, 100, 'german');
              } else {
                const nextGate = makeRoadGate(roadPack, curr.target.id);
                setRoadBanner(`${praise} Jetzt: ${nextGate.target.full}!`);
                say(`${praise} Jetzt fahr zu ${nextGate.target.full}!`);
                setGate(nextGate);
              }
              return nextScore;
            });
            return curr;
          }
          // Missed gate — gentle German nudge and replay the same target!
          playSfx?.('boing');
          setRoadBanner(`Fast! Das war ${hit?.full}. Versuch nochmal: ${curr.target.full}!`);
          say(`Das ist ${hit?.full}. Fahr zu ${curr.target.full}!`);
          return { ...curr, y: 0 };
        }
        return { ...curr, y: nextY };
      });
    }, stepMs);
    return () => clearInterval(timer);
  }, [tab, tripDone, turbo, roadPack, playSfx, say, onCelebrate]);

  // Garage: spray-paint the car!
  const handlePaintCar = (c) => {
    setCarColour(c);
    setSparkle(true);
    setTimeout(() => setSparkle(false), 550);
    playSfx?.('sparkle');
    if (c.id === paintGoal.id) {
      const praise = pickRandom(GERMAN_PRAISE_PHRASES);
      setGarageFeedback(`${praise} Das Auto ist jetzt ${c.de}!`);
      say(`${praise} Das Auto ist ${c.de}!`);
      const next = pickRandom(GERMAN_COLOURS.filter((x) => x.id !== c.id));
      setPaintGoal(next);
      onCelebrate?.(`Das Auto ist ${c.de}!`, 2, 0, 'german', { quiet: true });
    } else {
      setGarageFeedback(`Das Auto ist ${c.de}! (Gesucht: ${paintGoal.de})`);
      say(`Das ist ${c.de}. Lackiere das Auto ${paintGoal.de}!`);
    }
  };

  // Garage: fit a car part!
  const handleFitPart = (part) => {
    setFittedParts((prev) => new Set([...prev, part.id]));
    setSparkle(true);
    setTimeout(() => setSparkle(false), 550);
    playSfx?.('pop');
    if (part.id === partGoal.id) {
      const praise = pickRandom(GERMAN_PRAISE_PHRASES);
      setGarageFeedback(`${praise} Du hast ${part.full} eingebaut!`);
      say(`${praise} Das ist ${part.full}!`);
      const next = pickRandom(GERMAN_CAR_PARTS.filter((p) => p.id !== part.id));
      setPartGoal(next);
      onCelebrate?.(`Super! ${part.full}!`, 2, 0, 'german', { quiet: true });
    } else {
      setGarageFeedback(`Das ist ${part.full}! (Gesucht: ${partGoal.full})`);
      say(`Das ist ${part.full}. Finde ${partGoal.full}!`);
    }
  };

  // Word Safari quiz helper
  const startSafariQuiz = (pack = safariPack) => {
    const next = pickRandom(pack.items);
    setSafariQuiz(true);
    setSafariTarget(next);
    setSafariFeedback(`Finde: ${next.full}!`);
    say(`Finde ${next.full}!`);
  };

  const tapSafariItem = (item) => {
    if (!safariQuiz) {
      playSfx?.('chime');
      setSafariFeedback(`${item.full}${showEnglish ? ` = ${item.en}` : ''}`);
      say(item.full);
      return;
    }
    if (safariTarget && item.id === safariTarget.id) {
      const praise = pickRandom(GERMAN_PRAISE_PHRASES);
      playSfx?.('success');
      const next = pickRandom(safariPack.items.filter((i) => i.id !== item.id));
      setSafariTarget(next);
      setSafariFeedback(`${praise} Das war ${item.full}! Jetzt: ${next.full}`);
      say(`${praise} Finde ${next.full}!`);
      onCelebrate?.(`${praise} ${item.full}!`, 2, 0, 'german', { quiet: true });
    } else {
      playSfx?.('boing');
      setSafariFeedback(`Das ist ${item.full}. Versuch nochmal: ${safariTarget?.full}!`);
      say(`Das ist ${item.full}. Finde ${safariTarget?.full}!`);
    }
  };

  return (
    <div className="gg2-game">
      <header className="gg2-header">
        <GameBackButton label="Back" onClick={() => { stopGermanSpeech(); onBack?.(); }} />
        <span className="gg2-title">🇩🇪 German Garage</span>
        <div className="gg2-header-actions">
          <button
            type="button"
            className="gg2-pill"
            onClick={() => setShowEnglish((v) => !v)}
            aria-pressed={showEnglish}
          >
            🇬🇧 Hints: {showEnglish ? 'On' : 'Off'}
          </button>
          <button type="button" className="bb-sound" aria-label={soundOn ? 'Mute sound' : 'Turn sound on'} onClick={onToggleSound}>
            {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </header>

      <nav className="gg2-tabs" role="tablist" aria-label="German Garage modes">
        <button type="button" role="tab" className="gg2-tab" aria-selected={tab === 'garage'} onClick={() => { stopGermanSpeech(); setTab('garage'); }}>
          🎨 Werkstatt {showEnglish && <small>(Garage)</small>}
        </button>
        <button type="button" role="tab" className="gg2-tab" aria-selected={tab === 'road'} onClick={() => startRoadTrip(tripIndex)}>
          🏎️ Autobahn {showEnglish && <small>(Road Trip)</small>}
        </button>
        <button type="button" role="tab" className="gg2-tab" aria-selected={tab === 'safari'} onClick={() => { stopGermanSpeech(); setTab('safari'); setSafariQuiz(false); }}>
          🗣️ Wörter-Safari {showEnglish && <small>(Words)</small>}
        </button>
      </nav>

      {/* MODE 1: DIE WERKSTATT (Interactive Paint & Car Parts Garage) */}
      {tab === 'garage' && (
        <main className="gg2-body">
          <div className="gg2-garage-bay">
            <div className="gg2-mission-bar">
              <button
                type="button"
                className="gg2-speak-btn"
                onClick={() => say(garageTask === 'paint' ? `Lackiere das Auto ${paintGoal.de}!` : `Baue ${partGoal.full} ein!`)}
              >
                🔊
              </button>
              <div className="gg2-mission-text">
                {garageTask === 'paint' ? (
                  <>
                    <strong>Lackiere das Auto <span className="gg2-hl">{paintGoal.de}</span>!</strong>
                    {showEnglish && <small>Paint the car {paintGoal.en} — or pick any colour you like!</small>}
                  </>
                ) : (
                  <>
                    <strong>Baue <span className="gg2-hl">{partGoal.full}</span> ein!</strong>
                    {showEnglish && <small>Fit {partGoal.en} onto your car!</small>}
                  </>
                )}
              </div>
              <div className="gg2-subtabs">
                <button type="button" className={`gg2-subtab ${garageTask === 'paint' ? 'is-on' : ''}`} onClick={() => { setGarageTask('paint'); say(`Lackiere das Auto ${paintGoal.de}!`); }}>🎨 Farben</button>
                <button type="button" className={`gg2-subtab ${garageTask === 'parts' ? 'is-on' : ''}`} onClick={() => { setGarageTask('parts'); setFittedParts(new Set(['rad'])); say(`Baue ${partGoal.full} ein!`); }}>🔧 Teile</button>
              </div>
            </div>

            <div className={`gg2-car-stage ${sparkle ? 'is-sparkle' : ''}`}>
              <CustomCar colour={carColour} fittedParts={fittedParts} bouncing={sparkle} />
              <div className="gg2-car-badge" style={{ borderColor: carColour.hex }}>
                Dein Auto: <strong>{carColour.de}</strong> {showEnglish && `(${carColour.en})`}
              </div>
              {garageFeedback && <div className="gg2-toast" role="status">{garageFeedback}</div>}
            </div>

            {garageTask === 'paint' ? (
              <div className="gg2-paint-shelf" role="group" aria-label="German paint colours">
                {GERMAN_COLOURS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`gg2-paint-can ${carColour.id === c.id ? 'is-selected' : ''}`}
                    onClick={() => handlePaintCar(c)}
                  >
                    <span className="gg2-swatch" style={{ background: c.hex, borderColor: c.dark }} />
                    <strong>{c.de}</strong>
                    {showEnglish && <small>{c.en}</small>}
                  </button>
                ))}
              </div>
            ) : (
              <div className="gg2-parts-shelf" role="group" aria-label="German car parts">
                {GERMAN_CAR_PARTS.map((p) => {
                  const tone = ARTICLE_TONE[p.article];
                  const fitted = fittedParts.has(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`gg2-part-card ${fitted ? 'is-fitted' : ''}`}
                      onClick={() => handleFitPart(p)}
                    >
                      <span className="gg2-part-emoji">{p.emoji}</span>
                      <span className="gg2-article" style={{ background: tone.bg, color: tone.text, borderColor: tone.border }}>
                        {p.article}
                      </span>
                      <strong>{p.word}</strong>
                      {showEnglish && <small>{p.en}</small>}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="gg2-garage-footer">
              <button
                type="button"
                className="gg2-drive-cta"
                onClick={() => startRoadTrip(tripIndex)}
              >
                🏎️ Auf die Straße! — Drive to {roadPack.icon} {roadPack.title} {showEnglish && `(${roadPack.enTitle})`} →
              </button>
            </div>
          </div>
        </main>
      )}

      {/* MODE 2: AUTOBAHN-RENNEN (Interactive 3-Lane Road Trip with Rotating Worlds!) */}
      {tab === 'road' && (
        <main className="gg2-body gg2-road-wrap">
          <div className="gg2-road-topbar">
            <div className="gg2-trip-pills" role="group" aria-label="Choose road trip world">
              {ROAD_TRIP_PACK_IDS.map((pid, idx) => {
                const p = GERMAN_PACKS.find((x) => x.id === pid);
                return (
                  <button
                    key={pid}
                    type="button"
                    className={`gg2-trip-pill ${roadPackId === pid ? 'is-active' : ''}`}
                    onClick={() => startRoadTrip(idx)}
                  >
                    {p.icon} {p.title}
                  </button>
                );
              })}
            </div>
            <div className="gg2-road-score">⭐ {roadScore} / {ROAD_GOAL}</div>
          </div>

          <div className="gg2-road-prompt">
            <button type="button" className="gg2-speak-btn" onClick={() => say(`Fahr zu ${gate.target.full}!`)}>🔊</button>
            <div>
              <strong>{roadBanner || `Fahr zu: ${gate.target.full}!`}</strong>
              {showEnglish && !tripDone && <small>Steer into: {gate.target.en}</small>}
            </div>
          </div>

          <div className="gg2-highway" style={{ background: roadPack.roadSky }}>
            {/* Roadside scenery */}
            <div className="gg2-scenery gg2-scenery--left" aria-hidden="true">
              {roadPack.roadDecor.map((d, i) => <span key={i}>{d}</span>)}
            </div>
            <div className="gg2-scenery gg2-scenery--right" aria-hidden="true">
              {roadPack.roadDecor.slice().reverse().map((d, i) => <span key={i}>{d}</span>)}
            </div>

            {/* 3-lane asphalt */}
            <div className={`gg2-asphalt ${turbo ? 'is-turbo' : ''}`}>
              <div className="gg2-lane-line gg2-lane-line--1" />
              <div className="gg2-lane-line gg2-lane-line--2" />

              {/* Approaching 3-lane German word gates */}
              {!tripDone && (
                <div className="gg2-gates-row" style={{ top: `${Math.min(78, gate.y)}%` }}>
                  {gate.lanes.map((item, idx) => (
                    <button
                      key={`${item.id}-${idx}`}
                      type="button"
                      className={`gg2-gate ${carLane === idx ? 'is-aligned' : ''}`}
                      onClick={() => setCarLane(idx)}
                    >
                      <span className="gg2-gate-emoji">{item.emoji}</span>
                      <span className="gg2-gate-word">{item.full}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Player's custom-painted car! */}
              <div className="gg2-player-car" style={{ left: `${carLane * 33.33 + 16.66}%` }}>
                <CustomCar colour={carColour} fittedParts={fittedParts} small bouncing={turbo} />
              </div>
            </div>

            {tripDone && (
              <div className="gg2-trip-done">
                <h2>🏆 Super gemacht!</h2>
                <p>You explored <strong>{roadPack.title}</strong> ({roadPack.enTitle}) in your <strong>{carColour.de}</strong> car!</p>
                <div className="gg2-done-btns">
                  <button
                    type="button"
                    className="gg2-drive-cta"
                    onClick={() => {
                      setTripIndex((i) => (i + 1) % ROAD_TRIP_PACK_IDS.length);
                      setTab('garage');
                      setGarageFeedback('Pick a new colour for your next road trip!');
                      say('Willkommen zurück in der Werkstatt! Wähle eine neue Farbe!');
                    }}
                  >
                    🎨 Zurück in die Werkstatt (Repaint &amp; Next World!)
                  </button>
                  <button
                    type="button"
                    className="gg2-pill"
                    onClick={() => startRoadTrip((tripIndex + 1) % ROAD_TRIP_PACK_IDS.length)}
                  >
                    🏎️ Next Trip Directly →
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="gg2-road-controls">
            <button type="button" className="gg2-steer-btn" onClick={() => steer(-1)}>◀ Links</button>
            <button
              type="button"
              className="gg2-steer-btn is-turbo"
              onClick={() => { setTurbo(true); playSfx?.('launch'); say('Schneller!'); setTimeout(() => setTurbo(false), 650); }}
            >
              ⚡ Turbo!
            </button>
            <button type="button" className="gg2-steer-btn" onClick={() => steer(1)}>Rechts ▶</button>
          </div>
        </main>
      )}

      {/* MODE 3: WÖRTER-SAFARI (Tap-to-Hear & Listen-and-Find Word Studio) */}
      {tab === 'safari' && (
        <main className="gg2-body">
          <div className="gg2-safari-bar">
            <div className="gg2-trip-pills" role="group" aria-label="Word packs">
              {GERMAN_PACKS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`gg2-trip-pill ${safariPackId === p.id ? 'is-active' : ''}`}
                  onClick={() => { setSafariPackId(p.id); setSafariQuiz(false); setSafariFeedback(''); }}
                >
                  {p.icon} {p.title}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={`gg2-subtab ${safariQuiz ? 'is-on' : ''}`}
              onClick={() => (safariQuiz ? setSafariQuiz(false) : startSafariQuiz(safariPack))}
            >
              {safariQuiz ? '📖 Explore Words' : '🎯 Listen & Find!'}
            </button>
          </div>

          <div className="gg2-safari-prompt">
            {safariQuiz && safariTarget ? (
              <>
                <button type="button" className="gg2-speak-btn" onClick={() => say(`Finde ${safariTarget.full}!`)}>🔊</button>
                <strong>{safariFeedback || `Finde: ${safariTarget.full}!`}</strong>
              </>
            ) : (
              <>
                <span className="gg2-legend">
                  <b style={{ color: '#60a5fa' }}>der</b> · <b style={{ color: '#f472b6' }}>die</b> · <b style={{ color: '#4ade80' }}>das</b>
                </span>
                <span>{safariFeedback || `Tap any ${safariPack.title} card to hear it in German!`}</span>
              </>
            )}
          </div>

          <div className="gg2-safari-grid">
            {safariPack.items.map((item) => {
              const tone = item.article ? ARTICLE_TONE[item.article] : null;
              return (
                <button key={item.id} type="button" className="gg2-word-card" onClick={() => tapSafariItem(item)}>
                  <span className="gg2-word-emoji">{item.emoji}</span>
                  {tone && (
                    <span className="gg2-article" style={{ background: tone.bg, color: tone.text, borderColor: tone.border }}>
                      {item.article}
                    </span>
                  )}
                  <strong>{item.word}</strong>
                  {showEnglish && !safariQuiz && <small>{item.en}</small>}
                </button>
              );
            })}
          </div>
        </main>
      )}
    </div>
  );
}
