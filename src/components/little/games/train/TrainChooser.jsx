import { LANDS } from './track.js';
import { LAND_NAMES } from './trainWords.js';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import { Volume2, VolumeX } from 'lucide-react';

// The city comes first, being the one children ask for.
const ORDER = ['city', ...LANDS.map(({ id }) => id).filter((id) => id !== 'city')];
// One word under each picture.
const WORD = { city: 'City', meadow: 'Meadow', dino: 'Dinos', snow: 'Snow', beach: 'Beach', jungle: 'Jungle', moon: 'Moon', candy: 'Candy' };
const art = (id) => `/art/train/map-${id}.webp`;

const Missions = () => <svg viewBox="0 0 160 100" aria-hidden="true">
  <rect width="160" height="100" rx="14" fill="#8fd766" />
  <rect x="22" y="22" width="116" height="60" rx="30" fill="none" stroke="#9a6233" strokeWidth="13" strokeDasharray="4 6" />
  <rect x="22" y="22" width="116" height="60" rx="30" fill="none" stroke="#f1f5ff" strokeWidth="3" />
  {[[52, 52], [80, 50], [108, 52]].map(([x, y]) => <path key={x} d={`M${x} ${y - 13}l4 8.500 9.5 1.3-7 6.500 1.800 9.400-8.300-4.600-8.300 4.600 1.800-9.400-7-6.500 9.5-1.3z`} fill="#ffd23c" stroke="#e59a00" strokeWidth="2" />)}
  <g transform="translate(58 6)"><rect x="0" y="6" width="18" height="18" rx="4" fill="#e53935" /><rect x="14" y="11" width="24" height="13" rx="6" fill="#e53935" /><rect x="28" y="2" width="6" height="11" fill="#39425f" /><circle cx="8" cy="25" r="6" fill="#39425f" /><circle cx="30" cy="25" r="5" fill="#39425f" /></g>
</svg>;
const Own = () => <svg viewBox="0 0 160 100" aria-hidden="true">
  <rect width="160" height="100" rx="14" fill="#bfe6ff" />
  <path d="M0 58h160v28a14 14 0 0 1-14 14H14A14 14 0 0 1 0 86Z" fill="#8fd766" />
  {[[10, 22, 24, '#e8896b'], [38, 10, 22, '#5e93d6'], [64, 30, 22, '#f2c14e']].map(([x, y, w, colour]) => <g key={x}><rect x={x} y={y} width={w} height={62 - y} rx="3" fill={colour} />{[0, 1, 2].map((i) => <path key={i} d={`M${x + 4} ${y + 8 + i * 10}h${w - 8}`} stroke="#fff3b0" strokeWidth="4" strokeDasharray="5 3" />)}</g>)}
  <path d="M8 84C40 62 66 96 92 76S128 62 122 46" fill="none" stroke="#9a6233" strokeWidth="11" strokeDasharray="4 5" />
  <path d="M8 84C40 62 66 96 92 76S128 62 122 46" fill="none" stroke="#f1f5ff" strokeWidth="3" />
  <path d="M121 45c-3-12 9-14 10-3l3 14 10 2c7 2 9 6 8 13l-3 17h-22l-13-18c-3-6 3-9 8-4l4 4Z" fill="#ffd9b8" stroke="#8a4b2d" strokeWidth="3" strokeLinejoin="round" />
</svg>;

export default function TrainChooser({ big, resume, onResume, onBig, onMissions, onOwn, onBack, soundOn, onSound }) {
  return <div className="tc-screen" data-board-focus="" data-little-game="trainbuilder" data-screen="choose">
    <header className="little-focus-header game-back-bar">
      <GameBackButton onClick={onBack} label={big ? 'Back to Creative Lab' : 'Back to home'} />
      <h1 className="sr-only">Train Builder</h1>
      <span className="tc-gap" />
      <button type="button" className="tb-sound" onClick={onSound} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>{soundOn ? <Volume2 /> : <VolumeX />}</button>
    </header>
    <main className="tc-main">
      <button type="button" className="tc-big" onClick={onBig} aria-label="Big Railway: drive over the whole island">
        <img src="/art/train/big-railway.webp" alt="" draggable={false} /><i aria-hidden="true">▶</i><b aria-hidden="true">Big Railway</b></button>
      <div className="tc-modes" data-resume={resume ? '' : undefined}>
        {resume && <button type="button" className="tc-mode is-resume" onClick={onResume} aria-label={`Carry on in ${LAND_NAMES[resume.land]}`}>
          <img src={art(resume.land)} alt="" draggable={false} /><i aria-hidden="true">▶</i><b aria-hidden="true">Continue</b></button>}
        <button type="button" className="tc-mode" onClick={onMissions} aria-label="Missions"><Missions /><b aria-hidden="true">Missions</b></button>
        <button type="button" className="tc-mode is-own" onClick={() => onOwn()} aria-label="Build my own railway"><Own /><b aria-hidden="true">My own</b></button>
      </div>
      <div className="tc-lands" role="group" aria-label="Build your own railway in">
        {ORDER.map((id) => <button key={id} type="button" data-land={id} onClick={() => onOwn(id)} aria-label={`Build your own in ${LAND_NAMES[id]}`}>
          <img src={art(id)} alt="" draggable={false} /><b aria-hidden="true">{WORD[id]}</b></button>)}
      </div>
    </main>
  </div>;
}
