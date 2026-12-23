import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../shared/Navigation.jsx';
import { GUIDE_LINES, speakGuide } from '../../data/guideVoice.js';
import './journey.css';

const WALKER = { town: '/art/discovery-v2/pip.webp', jungle: '/art/rescue-animals-v2/animal-panda.webp', city: '/art/rescue-animals-v2/animal-kitten.webp', dino: '/art/rescue-animals-v2/animal-chick.webp', space: '/art/discovery-v2/pip.webp', studio: '/art/rescue-animals-v2/animal-bunny.webp' };

// Stops sit on a gentle wave: across a wide screen, down a tall one.
const wide = (i, n) => ({ x: n < 4 ? 50 + (i - (n - 1) / 2) * 33 : 9 + (i * 82) / (n - 1), y: 50 + (i % 2 ? 17 : -13) });
const tall = (i, n) => ({ x: i % 2 ? 69 : 31, y: (n < 4 ? 15 : 9) + (i * (n < 4 ? 66 : 80)) / Math.max(1, n - 1) });
const curve = (points) => points.reduce((d, p, i) => {
  if (!i) return `M${p.x} ${p.y}`;
  const q = points[i - 1], flat = Math.abs(p.x - q.x) > Math.abs(p.y - q.y);
  return `${d} C${flat ? (p.x + q.x) / 2 : q.x} ${flat ? q.y : (p.y + q.y) / 2} ${flat ? (p.x + q.x) / 2 : p.x} ${flat ? p.y : (p.y + q.y) / 2} ${p.x} ${p.y}`;
}, '');

const Scene = ({ kind }) => <svg className="jm-scene" viewBox="0 0 100 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  {kind === 'space' ? <>{Array.from({ length: 46 }, (_, i) => <circle key={i} cx={(i * 37.7) % 100} cy={(i * 23.3) % 58} r={0.16 + (i % 4) * 0.09} fill="#fff" opacity={0.5 + (i % 3) * 0.2} />)}<circle cx="86" cy="11" r="7" fill="#f7b267" /><ellipse cx="86" cy="11" rx="12" ry="2.4" fill="none" stroke="#ffe0b5" strokeWidth="1.1" transform="rotate(-16 86 11)" /><circle cx="10" cy="50" r="13" fill="#4c67d6" opacity=".7" /></>
    : <>
      <circle cx="88" cy="9" r="5" fill="#ffe45c" />
      <g fill="#fff" opacity=".9"><ellipse cx="18" cy="9" rx="7" ry="2.2" /><ellipse cx="22" cy="7.4" rx="4" ry="2.4" /><ellipse cx="60" cy="6" rx="6" ry="1.8" /></g>
      {kind === 'dino' && <path d="M60 34 72 12h6l12 22Z" fill="#a0694a" />}
      {kind === 'dino' && <path d="M71 14q4-4 8 0l-1 3-3-2-3 2Z" fill="#ff7a2f" />}
      <path d="M0 34Q16 20 34 32T70 30T100 33V60H0Z" fill="var(--hill2)" /><path d="M0 42Q24 32 48 41T100 39V60H0Z" fill="var(--hill)" />
      {kind === 'town' && [[4, 33, '#ff8f8f'], [15, 31, '#7fc4ff'], [46, 32, '#ffd166'], [57, 33, '#b79cff'], [90, 32, '#8fd8a8']].map(([x, y, c]) => <g key={x}><path d={`M${x} ${y}h8v9h-8Z`} fill={c} /><path d={`M${x - 1} ${y}l5-5 5 5Z`} fill="#fff" /><path d={`M${x + 1.5} ${y + 2}h2v2h-2ZM${x + 4.7} ${y + 2}h2v2h-2Z`} fill="#fff8d6" /></g>)}
      {kind === 'city' && [[2, 18, 8], [12, 23, 7], [66, 20, 8], [76, 14, 9], [87, 22, 9]].map(([x, y, w], i) => <g key={x}><path d={`M${x} ${y}h${w}V44h-${w}Z`} fill={['#6f86c9', '#c98db0', '#7fb3c9', '#8d7fc9', '#c9a27f'][i]} />{[0, 1, 2, 3].map((r) => <path key={r} d={`M${x + 1.4} ${y + 2 + r * 4}h1.6v2h-1.6ZM${x + w - 3} ${y + 2 + r * 4}h1.6v2h-1.6Z`} fill="#ffe9a8" />)}</g>)}
      {['jungle', 'dino'].includes(kind) && [4, 14, 40, 52, 64, 94].map((x, i) => <g key={x}><path d={`M${x} 46v-7`} stroke="#8a5a34" strokeWidth="1.2" /><circle cx={x} cy={37 - (i % 2)} r={3.6} fill={i % 2 ? '#3f9b4a' : '#57b858'} /><circle cx={x + 2.4} cy="38.6" r="2.4" fill="#4aa84f" /></g>)}
      {kind === 'studio' && [['#ff5d7a', 8], ['#ffc928', 24], ['#4fc3ff', 58], ['#7ee081', 74], ['#c07bff', 92]].map(([c, x], i) => <path key={x} d={`M${x} ${20 + (i % 2) * 6}q5-6 9 0t2 7q-6 6-11 1t0-8Z`} fill={c} opacity=".85" />)}
    </>}
</svg>;

// Shows where the child has been and walks them to the next stop. It opens
// that stop by itself unless they came here to choose.
export default function JourneyMap({ journey, stops, state, choosing, little, soundOn, onToggleSound, cancelNarration, onOpen, onBack, playSfx }) {
  const [portrait, setPortrait] = useState(() => window.innerHeight > window.innerWidth);
  const [walked, setWalked] = useState(!state.from);
  const { at, done, from, round } = state;
  const place = portrait ? tall : wide, spots = stops.map((_, i) => place(i, stops.length));
  const here = Math.max(0, stops.findIndex(({ id }) => id === at)), was = from ? stops.findIndex(({ id }) => id === from) : here;
  const spot = spots[walked ? here : Math.max(0, was)];
  const ways = useRef({ soundOn });
  useEffect(() => { ways.current = { soundOn }; }, [soundOn]);

  useEffect(() => {
    const turn = () => setPortrait(window.innerHeight > window.innerWidth);
    window.addEventListener('resize', turn);
    return () => window.removeEventListener('resize', turn);
  }, []);
  useEffect(() => {
    const say = setTimeout(() => speakGuide(round ? GUIDE_LINES.journeyRound : from ? GUIDE_LINES.journeyNext : choosing ? GUIDE_LINES.journeyChoose : `${journey.title}!`, ways.current), 350);
    const walk = from ? setTimeout(() => { setWalked(true); playSfx?.('swish'); }, 700) : null;
    return () => { clearTimeout(say); clearTimeout(walk); };
  }, [choosing, from, journey.title, playSfx, round]);

  return <div className="jm" data-journey={journey.id} data-scene={journey.scene} data-board-focus="">
    <Scene kind={journey.scene} />
    <header className="little-focus-header game-back-bar jm-top">
      <GameBackButton onClick={onBack} label={little ? 'Back to home' : 'Back to the games'} />
      <h1>{journey.title}</h1>
      <button type="button" className="jm-sound" onClick={() => { cancelNarration?.(); onToggleSound?.(); }} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>{soundOn ? <Volume2 /> : <VolumeX />}</button>
    </header>
    <main className="jm-board" data-tall={portrait || undefined} style={{ '--n': stops.length }}>
      <svg className="jm-road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={curve(spots)} className="jm-road-edge" /><path d={curve(spots)} className="jm-road-way" /></svg>
      {stops.map(({ id, title, icon }, i) => <button key={id} type="button" className="jm-stop" style={{ left: `${spots[i].x}%`, top: `${spots[i].y}%`, animationDelay: `${i * 70}ms` }}
        data-stop={id} data-done={done.includes(id) || round || undefined} aria-current={id === at ? 'step' : undefined} aria-label={`${title}${done.includes(id) ? ', visited' : ''}`}
        data-keep-going={id === at && !choosing ? (from ? 'round' : 'cover') : undefined} onClick={() => onOpen(id)}>
        {icon}<b aria-hidden="true">{title}</b>{(done.includes(id) || round) && <i aria-hidden="true">⭐</i>}
      </button>)}
      <img className="jm-walker" src={WALKER[journey.scene]} alt="" style={{ left: `${spot.x}%`, top: `${spot.y}%` }} />
    </main>
  </div>;
}
