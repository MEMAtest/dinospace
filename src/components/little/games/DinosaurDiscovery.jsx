import { speakOut, stopSpeaking } from '../../../data/speakOut.js';
import Cue from '../../shared/Cue.jsx';
import { useEffect, useRef, useState } from 'react';
import { FocusMenu } from '../../shared/FocusMenu.jsx';
import { collectDiscoverySticker, DISCOVERY_CREATURES, DISCOVERY_HABITATS, readDiscoveryStickers } from '../../../data/dinosaurDiscovery.js';
import { DinoSticker } from '../../shared/StickerArt.jsx';
import Expedition from './Expedition.jsx';
import {nextFriend} from './expeditionPace.js';

import ShadowDino from '../ShadowDino.jsx';
import './dinosaurDiscovery.css';

const PAGE_SIZE = 4;
const CreatureArt = ({ creature, large = false }) => (
  <span className={`dinosaur-discovery__art${large ? ' dinosaur-discovery__art--large' : ''}`} aria-hidden="true">
    {creature.shadow ? <ShadowDino kind={creature.shadow} />
      : creature.image ? <img src={creature.image} alt="" draggable={false} />
        : <DinoSticker species={creature.id} size={large ? 250 : 105} />}
  </span>
);

const CreatureTile = ({ creature, onClick, collected }) => (
  <button type="button" className="dinosaur-discovery__tile" onClick={onClick} data-creature={creature.id}>
    <CreatureArt creature={creature} />
    <span>{creature.name}</span>
    {collected && <span className="dinosaur-discovery__stamp"><span className="sr-only">Sticker collected</span>★</span>}
  </button>
);

function getAlbum(playerId) {
  try {
    return { stickers: readDiscoveryStickers(window.localStorage, playerId), unavailable: false };
  } catch {
    return { stickers: [], unavailable: true };
  }
}

export default function DinosaurDiscovery({ playerId, bigKid, onLaunchGame, onBack, soundOn, onToggleSound, playSfx, cancelNarration, onPhaseChange }) {
  const resumeKey=playerId+'_expedition_friend_v1';
  const [creature, setCreature] = useState(()=>{
    try{
      const last=DISCOVERY_CREATURES.find(item=>item.id===localStorage.getItem(resumeKey))||DISCOVERY_CREATURES[0];
      // Everything found last time: start with a dinosaur they have not met yet.
      const met=getAlbum(playerId).stickers,fresh=nextFriend(DISCOVERY_CREATURES,last.id,met);
      return met.includes(last.id)&&!met.includes(fresh.id)?fresh:last;
    }
    catch{return DISCOVERY_CREATURES[0];}
  });
  const [habitatId, setHabitatId] = useState(()=>DISCOVERY_HABITATS.find(place=>place.creatures.includes(creature)).id);
  const [page, setPage] = useState(()=>Math.floor(DISCOVERY_HABITATS.find(place=>place.id===habitatId).creatures.indexOf(creature)/PAGE_SIZE));
  const [showAlbum, setShowAlbum] = useState(false);
  const [panel, setPanel] = useState(null);
  const [album, setAlbum] = useState(() => getAlbum(playerId));
  const titleRef = useRef(null);
  const moveFocus = useRef(false);
  const habitat = DISCOVERY_HABITATS.find(item => item.id === habitatId);
  const maxPage = Math.ceil(habitat.creatures.length / PAGE_SIZE) - 1;
  const collected = DISCOVERY_CREATURES.filter(item => album.stickers.includes(item.id));

  useEffect(() => stopSpeaking, []);
  useEffect(() => {
    if (!soundOn) stopSpeaking();
  }, [soundOn]);
  useEffect(() => {
    if (moveFocus.current) {
      moveFocus.current = false;
      titleRef.current?.focus({ preventScroll: true });
      titleRef.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [creature, showAlbum]);

  const say = line => {
    if (!soundOn) return;
    cancelNarration?.();
    speakOut(line);
  };

  const selectHabitat = item => {
    setHabitatId(item.id);
    setPage(0);
    say(item.name);
  };

  const visit = item => {
    moveFocus.current = true;
    setCreature(item);
    const place=DISCOVERY_HABITATS.find(h=>h.creatures.includes(item));
    setHabitatId(place.id);
    setPage(Math.floor(place.creatures.indexOf(item)/PAGE_SIZE));
    try{localStorage.setItem(resumeKey,item.id);}catch{/* A visit still works with storage blocked. */}
    say(`Meet ${item.spokenName || item.name}.`);
  };

  const showStickers = () => {
    moveFocus.current = true;
    setAlbum(getAlbum(playerId));
    setCreature(null);
    setShowAlbum(true);
    setPanel(null);
    say('Your sticker book.');
  };

  const collect = id => {
    try {
      const stickers = collectDiscoverySticker(window.localStorage, playerId, id);
      setAlbum({ stickers, unavailable: false });
      playSfx?.('success');
      return true;
    } catch {
      return false;
    }
  };

  const returnToHabitats = () => {
    moveFocus.current = true;
    stopSpeaking();
    setShowAlbum(false);
    setCreature(null);
  };

  const leave = () => { stopSpeaking(); onBack?.(); };
  const backLabel = bigKid ? 'Back to Explore & Languages' : 'Go home';
  const shelfOptions = [
    ...(showAlbum ? [{ label: 'Back to habitats', action: () => { setPanel(null); returnToHabitats(); } }]
      : []),
    { label: 'Facts and picture credits', action: () => setPanel('credits') },
    { label: soundOn ? 'Turn sound off' : 'Turn sound on', action: () => { onToggleSound?.(); setPanel(null); } },
    { label: backLabel, action: leave },
  ];

  if(creature) return <Expedition key={playerId+creature.id} playerId={playerId} creature={creature}
    next={nextFriend(DISCOVERY_CREATURES,creature.id,album.stickers)} visit={visit}
    titleRef={titleRef} onPhaseChange={onPhaseChange} onChoose={returnToHabitats} onPaint={onLaunchGame} little={!bigKid}
    onAlbum={showStickers} collected={album.stickers.includes(creature.id)} collect={collect} say={say} soundOn={soundOn} toggle={onToggleSound}
    art={<CreatureArt creature={creature}/>}/>;

  return <div className="focus-game dinosaur-discovery discovery-focus" data-board-focus="" data-habitat={habitatId}>
    <main className={`focus-game-body${panel ? ' is-menu' : ''}`}>
      <header className="focus-game-heading">
        <h1 tabIndex={-1} ref={titleRef}>{panel === 'credits' ? 'Facts and picture credits' : showAlbum ? 'My sticker book' : 'Dinosaur Discovery World'}</h1>
      </header>
      {panel === 'options' ? <FocusMenu choices={shelfOptions} onBack={() => setPanel(null)} /> : panel === 'credits' ? <>
        <p className="focus-game-message">Original Dino Space illustrations. Creature facts are based on museum references.</p>
        <ul className="space-y-2 underline">
          <li><a href="https://www.nhm.ac.uk/discover/dino-directory.html" target="_blank" rel="noreferrer">Natural History Museum dinosaur directory</a></li>
          <li><a href="https://www.nhm.ac.uk/discover/what-is-a-plesiosaur.html" target="_blank" rel="noreferrer">Natural History Museum guide to plesiosaurs</a></li>
          <li><a href="https://www.nhm.ac.uk/discover/what-is-an-ichthyosaur.html" target="_blank" rel="noreferrer">Natural History Museum guide to ichthyosaurs</a></li>
          <li><a href="https://www.amnh.org/explore/ology/ology-cards/358-pteranodon-longiceps" target="_blank" rel="noreferrer">American Museum of Natural History Pteranodon card</a></li>
        </ul>
        <button type="button" className="focus-game-button mt-3" onClick={() => setPanel(null)}>Back to discovery</button>
      </> : <>
        {showAlbum ? <>
          <p className="focus-game-message discovery-sticker-count" role="status">{album.unavailable ? 'This browser could not read your sticker book.' : <>Stickers <strong data-creature-sticker-count>{collected.length}/{DISCOVERY_CREATURES.length}</strong></>}</p>
          {collected.length > 0 && <div className="dinosaur-discovery__grid dinosaur-discovery__catalogue" aria-label="Collected creatures">
            {collected.map(item => <CreatureTile key={item.id} creature={item} onClick={() => visit(item)} collected />)}
          </div>}
        </> : <>
          <div className="dinosaur-discovery__habitats" role="group" aria-label="Choose a habitat">
            {DISCOVERY_HABITATS.map(item => <button key={item.id} type="button" aria-pressed={item === habitat} onClick={() => selectHabitat(item)}>
              <span aria-hidden="true">{item.icon}</span>{item.name}</button>)}
          </div>
          <p className="discovery-habitat-prompt">{habitat.group} · Tap a friend to play!</p>
          <div className="dinosaur-discovery__grid dinosaur-discovery__catalogue" aria-label="Creatures in this habitat">
            {habitat.creatures.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(item => <CreatureTile key={item.id} creature={item} onClick={() => visit(item)} collected={album.stickers.includes(item.id)} />)}
          </div>
          {maxPage > 0 && <div className="dinosaur-discovery__pages">
            <button type="button" className="focus-game-button" onClick={() => setPage((page + maxPage) % (maxPage + 1))}>← Previous</button>
            <span aria-live="polite">{page + 1} / {maxPage + 1}</span>
            <button type="button" className="focus-game-button" onClick={() => setPage((page + 1) % (maxPage + 1))}>More →</button>
          </div>}
        </>}
        <div className="focus-game-actions mt-3">
          {!showAlbum && <button type="button" className="focus-game-button discovery-sticker-book" onClick={showStickers}>My sticker book</button>}
          <button type="button" className="focus-game-button" onClick={() => setPanel('options')}><Cue kind="options">Options</Cue></button>
          <button type="button" className={showAlbum ? 'focus-game-button' : 'focus-game-button discovery-local-back'} onClick={showAlbum ? returnToHabitats : leave}>{showAlbum ? 'Back to habitats' : 'Back'}</button>
        </div>
      </>}
    </main>
  </div>;
}
