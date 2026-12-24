import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import HandHint from '../../HandHint.jsx';
import { speakGuide, stopGuide } from '../../../../data/guideVoice.js';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import {
  CHALLENGES, CHALLENGE_BY_ID, COLOUR_BY_ID, COLOURS, GRID_BIG, GRID_LITTLE,
  LITTLE_COLOURS, LITTLE_PIECES, PIECE_BY_ID, PIECE_TABS, PIECES, WORLD_BY_ID, WORLDS,
} from './blockCatalog.js';
import {
  SLOT_COUNT, challengeStepState, creationAbilities, morphPlacedBlock, paintBlock,
  placeBlock, readBlocks, removeBlock, rotatePlacedBlock, writeBlocks,
} from './blockStore.js';
import { createBlockWorld } from './blockWorld.js';
import { PieceIcon, ToolIcon } from './BlockIcons.jsx';
import BlockHelp from './BlockHelp.jsx';
import { CHALLENGE_DONE_LINE, LAB_START, SKY_LINES, TELL, TEST_LINES } from './blockWords.js';
import './blockBuilder.css';

const worldArt = (id) => `/art/blocks/world-${id}.webp`;

const BlockBuilder = ({
  playerId, bigKid, playSfx, soundOn, onToggleSound, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange,
}) => {
  const big = Boolean(bigKid);
  const gridSize = big ? GRID_BIG : GRID_LITTLE;
  const [save, setSave] = useState(() => readBlocks(playerId));
  const saveRef = useRef(save);

  // 'hub' | 'free' | 'challenge'
  const [mode, setMode] = useState('hub');
  const [challengeId, setChallengeId] = useState('bridge');
  const [stepIdx, setStepIdx] = useState(0);
  const [challengeBlocks, setChallengeBlocks] = useState([]);

  const [tool, setTool] = useState('build'); // 'build' | 'edit' | 'paint' | 'erase'
  const [tab, setTab] = useState('blocks');
  const [pieceId, setPieceId] = useState('cube');
  const [colourId, setColourId] = useState('red');
  const [rot, setRot] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [playMode, setPlayMode] = useState(false);
  const [launched, setLaunched] = useState(false);
  const [adventure, setAdventure] = useState(null); // { id: 'groceries'|'train'|'eggs'|'party', progress: number, target: number, items?: array }
  const [modal, setModal] = useState(null); // 'worlds' | 'challenges' | 'creations' | 'adventures' | null
  const [help, setHelp] = useState(false);
  const [broken, setBroken] = useState(false);
  const [banner, setBanner] = useState('');
  const [idle, setIdle] = useState(true);

  const gameRef = useRef(null);
  const stageRef = useRef(null);
  const hintRef = useRef(null);
  const worldRef = useRef(null);
  const historyRef = useRef([]);
  const soundRef = useRef(soundOn);
  const explainedRef = useRef(new Set());
  const reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);

  useEffect(() => { soundRef.current = soundOn; }, [soundOn]);
  useEffect(() => { onPhaseChange?.(mode === 'hub' ? 'start' : 'play'); }, [mode, onPhaseChange]);

  const slot = save.slots[save.slot] ?? save.slots[0];
  const activeChallenge = mode === 'challenge' ? CHALLENGE_BY_ID[challengeId] : null;
  const activeStep = activeChallenge?.steps?.[stepIdx] ?? null;
  const activeWorldId = activeChallenge ? activeChallenge.world : slot.world;
  const worldMeta = WORLD_BY_ID[activeWorldId] ?? WORLDS[0];
  const activeBlocks = mode === 'challenge' ? challengeBlocks : slot.blocks;
  const abilities = useMemo(() => creationAbilities(activeBlocks), [activeBlocks]);
  const selectedBlock = useMemo(() => activeBlocks.find((b) => b.id === selectedId) ?? null, [activeBlocks, selectedId]);

  const chState = useMemo(
    () => (activeChallenge ? challengeStepState(challengeBlocks, challengeId, stepIdx, gridSize) : null),
    [activeChallenge, challengeBlocks, challengeId, stepIdx, gridSize],
  );

  const visiblePieces = useMemo(
    () => (big ? PIECES.filter((p) => p.tab === tab) : LITTLE_PIECES),
    [big, tab],
  );
  const visibleColours = big ? COLOURS : LITTLE_COLOURS;
  const visibleChallenges = big ? CHALLENGES : CHALLENGES.filter((c) => c.little);

  const speakLine = useCallback((line) => speakGuide(line, { soundOn: soundRef.current }), []);
  const explain = useCallback((id) => {
    if (!TELL[id] || explainedRef.current.has(id)) return;
    explainedRef.current.add(id);
    speakLine(TELL[id].line);
  }, [speakLine]);

  useEffect(() => {
    speakLine(LAB_START.hub);
    return () => stopGuide();
  }, [speakLine]);

  const commit = useCallback((updater) => {
    const prev = saveRef.current;
    const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
    saveRef.current = next;
    writeBlocks(playerId, next);
    setSave(next);
    return next;
  }, [playerId]);

  const updateSlot = useCallback((updater, pushUndo = false) => {
    commit((prev) => {
      const current = prev.slots[prev.slot];
      if (pushUndo) historyRef.current = [...historyRef.current.slice(-29), current.blocks];
      const nextSlot = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
      const slots = prev.slots.map((entry, idx) => (idx === prev.slot ? nextSlot : entry));
      return { ...prev, slots };
    });
  }, [commit]);

  const flashBanner = useCallback((text) => {
    setBanner(text);
    setTimeout(() => setBanner((curr) => (curr === text ? '' : curr)), 2600);
  }, []);

  // Keyboard shortcuts: R to turn piece/selected block, Arrow keys / WASD to drive in Test mode!
  useEffect(() => {
    if (mode === 'hub') return undefined;
    const keys = new Set();
    const syncDrive = () => {
      const fwd = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
      const turn = (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0) - (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0);
      worldRef.current?.setDriveInput(fwd, turn);
    };
    const onKeyDown = (e) => {
      if (playMode) {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
          keys.add(e.code);
          syncDrive();
        }
      } else if (e.code === 'KeyR' && !modal) {
        setRot((r) => (r + 1) % 4);
      }
    };
    const onKeyUp = (e) => {
      if (keys.delete(e.code)) syncDrive();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [mode, playMode, modal]);

  useEffect(() => {
    if (!activeStep) return;
    setTool('build');
    setPieceId(activeStep.piece);
    setColourId(activeStep.colour);
    speakLine(activeStep.title);
  }, [activeStep, speakLine]);

  const checkChallengeProgress = useCallback((nextBlocks) => {
    if (!activeChallenge) return;
    const nextState = challengeStepState(nextBlocks, challengeId, stepIdx, gridSize);
    if (nextState.allDone) {
      if (!saveRef.current.doneChallenges[challengeId]) {
        commit((prev) => ({ ...prev, doneChallenges: { ...prev.doneChallenges, [challengeId]: true } }));
        onCelebrate?.(`${activeChallenge.name} complete!`, 3, 0, 'blockbuilder', {
          quiet: true,
          rewardToken: rewardClaimToken('blockbuilder', `ch-${challengeId}`),
        });
        onGameEvent?.('blockbuilder', 'level_completed');
      }
      playSfx?.('complete');
      speakLine(CHALLENGE_DONE_LINE);
      flashBanner(`★ ${activeChallenge.name} complete!`);
    } else if (nextState.stepDone && stepIdx < activeChallenge.steps.length - 1) {
      playSfx?.('sparkle');
      setTimeout(() => setStepIdx((i) => Math.min(i + 1, activeChallenge.steps.length - 1)), 420);
    }
  }, [activeChallenge, challengeId, stepIdx, gridSize, commit, onCelebrate, onGameEvent, playSfx, speakLine, flashBanner]);

  const applyBlocksChange = useCallback((nextBlocks) => {
    if (!nextBlocks) return;
    if (mode === 'challenge') {
      historyRef.current = [...historyRef.current.slice(-29), challengeBlocks];
      setChallengeBlocks(nextBlocks);
    } else {
      updateSlot({ blocks: nextBlocks }, true);
    }
  }, [mode, challengeBlocks, updateSlot]);

  const handlersRef = useRef({});
  handlersRef.current = {
    place(candidate) {
      setIdle(false);
      if (mode === 'challenge') {
        const nextBlocks = placeBlock(challengeBlocks, candidate, gridSize);
        if (!nextBlocks) return;
        historyRef.current = [...historyRef.current.slice(-29), challengeBlocks];
        playSfx?.('clack');
        setChallengeBlocks(nextBlocks);
        setSelectedId(nextBlocks[nextBlocks.length - 1]?.id ?? null);
        checkChallengeProgress(nextBlocks);
        return;
      }
      const current = saveRef.current.slots[saveRef.current.slot];
      const nextBlocks = placeBlock(current.blocks, candidate, gridSize);
      if (!nextBlocks) return;
      playSfx?.('clack');
      updateSlot({ blocks: nextBlocks }, true);
      setSelectedId(nextBlocks[nextBlocks.length - 1]?.id ?? null);
      if (nextBlocks.length === 10 && saveRef.current.milestones === 0) {
        commit((prev) => ({ ...prev, milestones: 1 }));
        playSfx?.('sparkle');
        flashBanner('★ Awesome creation!');
        onCelebrate?.('Awesome creation!', 2, 0, 'blockbuilder', {
          quiet: true,
          rewardToken: rewardClaimToken('blockbuilder', 'build-10'),
        });
        onGameEvent?.('blockbuilder', 'level_completed');
      }
    },
    erase(blockId) {
      setIdle(false);
      const nextBlocks = removeBlock(activeBlocks, blockId);
      if (!nextBlocks) return;
      playSfx?.('pop');
      applyBlocksChange(nextBlocks);
      if (selectedId === blockId) setSelectedId(null);
    },
    paint(blockId) {
      setIdle(false);
      const nextBlocks = paintBlock(activeBlocks, blockId, colourId);
      if (!nextBlocks) return;
      playSfx?.('chime');
      applyBlocksChange(nextBlocks);
    },
    selectBlock(blockId) {
      setIdle(false);
      setSelectedId(blockId);
      if (blockId) playSfx?.('tap');
    },
    touch() { setIdle(false); },
  };

  useEffect(() => {
    if (mode === 'hub') return undefined;
    const canvas = document.createElement('canvas');
    canvas.className = 'bb-canvas';
    canvas.setAttribute('aria-label', '3D Build Lab');
    const host = stageRef.current;
    host.prepend(canvas);
    let made = null;
    try {
      made = createBlockWorld(canvas, {
        gridSize,
        reduced,
        onPlace: (c) => handlersRef.current.place(c),
        onErase: (id) => handlersRef.current.erase(id),
        onPaint: (id) => handlersRef.current.paint(id),
        onSelectBlock: (id) => handlersRef.current.selectBlock(id),
        onTouch: () => handlersRef.current.touch(),
      });
      worldRef.current = made;
    } catch (error) {
      console.warn('Build Lab needs 3D WebGL', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
    }
    return () => {
      worldRef.current = null;
      made?.dispose();
      canvas.remove();
    };
  }, [mode, gridSize, reduced]);

  useEffect(() => { worldRef.current?.setWorld(activeWorldId); }, [activeWorldId, mode]);
  useEffect(() => { worldRef.current?.setNight(save.night); }, [save.night, mode]);
  useEffect(() => { worldRef.current?.setPlayMode(playMode); }, [playMode, mode]);
  useEffect(() => { worldRef.current?.setSelectedBlock(selectedId); }, [selectedId, mode]);
  useEffect(() => { worldRef.current?.setTool(tool, pieceId, colourId, rot); }, [tool, pieceId, colourId, rot, mode]);
  useEffect(() => { worldRef.current?.setBlocks(activeBlocks); }, [activeBlocks, mode]);
  useEffect(() => { worldRef.current?.setBlueprint(chState?.remaining ?? []); }, [chState, mode]);

  // Turn the currently selected placed block right in place!
  const handleTurnSelected = () => {
    if (!selectedBlock) return;
    const next = rotatePlacedBlock(activeBlocks, selectedBlock.id, gridSize);
    if (next) {
      playSfx?.('tap');
      applyBlocksChange(next);
    } else {
      playSfx?.('oops');
      flashBanner('Not enough room to turn here!');
    }
  };

  const handleDeleteSelected = () => {
    if (!selectedBlock) return;
    handlersRef.current.erase(selectedBlock.id);
  };

  // Pick a colour: if in Edit mode with a block selected, repaint it immediately!
  const handlePickColour = (nextColour) => {
    setColourId(nextColour);
    playSfx?.('tap');
    if (tool === 'edit' && selectedBlock) {
      const next = paintBlock(activeBlocks, selectedBlock.id, nextColour);
      if (next) {
        playSfx?.('chime');
        applyBlocksChange(next);
      }
      return;
    }
    if (tool === 'erase') setTool('build');
  };

  // Pick a piece:
  // - If in Edit mode with a block selected, swap THAT placed block's shape!
  // - If tapping the ALREADY-SELECTED rotatable piece in Build mode, spin it 90°!
  const handlePickPiece = (p) => {
    if (tool === 'edit' && selectedBlock) {
      const next = morphPlacedBlock(activeBlocks, selectedBlock.id, p.id, gridSize);
      if (next) {
        playSfx?.('clack');
        applyBlocksChange(next);
      } else {
        playSfx?.('oops');
      }
      return;
    }
    if (tool === 'build' && pieceId === p.id && p.rotatable) {
      setRot((r) => (r + 1) % 4);
      playSfx?.('tap');
      return;
    }
    setPieceId(p.id);
    setTool('build');
    playSfx?.('tap');
  };

  const handleSnapNextGhost = () => {
    if (!chState?.remaining?.length) return;
    const nextGhost = chState.remaining[0];
    handlersRef.current.place({
      kind: nextGhost.kind,
      x: nextGhost.x,
      y: nextGhost.y,
      z: nextGhost.z,
      colour: nextGhost.colour,
      rot: nextGhost.rot,
    });
  };

  const finishAdventure = useCallback((advId, title) => {
    playSfx?.('complete');
    speakLine(`Hooray! You finished ${title}! Shiny Gold Bricks are unlocked!`);
    flashBanner(`🏆 ${title} done! ✨ Gold Bricks unlocked!`);
    onCelebrate?.(`${title} complete!`, 3, 0, 'blockbuilder', {
      quiet: true,
      rewardToken: rewardClaimToken('blockbuilder', `adv-${advId}`),
    });
    onGameEvent?.('blockbuilder', 'level_completed');
    setAdventure(null);
    worldRef.current?.clearAdventure();
  }, [playSfx, speakLine, flashBanner, onCelebrate, onGameEvent]);

  const startAdventure = useCallback((advId) => {
    setModal(null);
    setSelectedId(null);
    setPlayMode(true);
    worldRef.current?.clearAdventure();
    if (advId === 'groceries') {
      setLaunched(true);
      worldRef.current?.setLaunch(true);
      setAdventure({
        id: 'groceries',
        title: 'Space Groceries Run',
        progress: 0,
        target: 4,
        items: [
          { id: 'apple', label: '🍎 Space Apple', x: '22%', y: '28%' },
          { id: 'milk', label: '🥛 Star Milk', x: '72%', y: '26%' },
          { id: 'cheese', label: '🧀 Moon Cheese', x: '28%', y: '56%' },
          { id: 'berry', label: '🫐 Cosmic Berry', x: '70%', y: '58%' },
        ],
      });
      playSfx?.('launch');
      speakLine('Space Groceries Run! Tap the floating space snacks to deliver them to the Space Station!');
    } else if (advId === 'train') {
      worldRef.current?.setSupplyTrain(true);
      setAdventure({ id: 'train', title: 'LEGO Supply Train', progress: 0, target: 3, stations: ['Meadow Station', 'Dino Station', 'Moon Depot'] });
      playSfx?.('whistle');
      speakLine('All aboard the LEGO Supply Train! Tap Load Cargo at each station!');
    } else if (advId === 'eggs') {
      setAdventure({ id: 'eggs', title: 'Dino Egg Rescue', progress: 0, target: 3 });
      worldRef.current?.spawnRescueEggs(() => {
        playSfx?.('sparkle');
        setAdventure((curr) => {
          if (!curr || curr.id !== 'eggs') return curr;
          const next = curr.progress + 1;
          if (next >= curr.target) {
            setTimeout(() => finishAdventure('eggs', 'Dino Egg Rescue'), 300);
          }
          return { ...curr, progress: next };
        });
      });
      playSfx?.('pop');
      speakLine('Dino Egg Rescue! Drive your rover to collect all three glowing Dino Eggs!');
    } else if (advId === 'party') {
      commit({ night: true });
      setAdventure({ id: 'party', title: 'Night Party House', progress: 0, target: 3 });
      playSfx?.('chime');
      speakLine('Party time! Your lights are glowing. Tap Fireworks to celebrate with your Mini Figures!');
    }
  }, [commit, finishAdventure, playSfx, speakLine]);

  const handleSaveChallengeToFreeBuild = () => {
    const chId = challengeId;
    playSfx?.('sparkle');
    updateSlot({ world: activeWorldId, title: activeChallenge?.name || 'My Build', blocks: challengeBlocks }, false);
    setMode('free');
    setPlayMode(false);
    setSelectedId(null);
    const map = { rocket: 'groceries', bridge: 'train', rover: 'eggs', house: 'party' };
    if (map[chId]) startAdventure(map[chId]);
    else flashBanner('Saved to My Creations! Keep building!');
  };

  const handleUndo = () => {
    explain('undo');
    const prevBlocks = historyRef.current.pop();
    if (!prevBlocks) return;
    playSfx?.('swish');
    setSelectedId(null);
    if (mode === 'challenge') setChallengeBlocks(prevBlocks);
    else updateSlot({ blocks: prevBlocks }, false);
  };

  const handleClear = () => {
    explain('clear');
    if (!activeBlocks.length) return;
    playSfx?.('whoosh');
    setSelectedId(null);
    if (mode === 'challenge') {
      historyRef.current = [...historyRef.current.slice(-29), challengeBlocks];
      setChallengeBlocks([]);
      setStepIdx(0);
    } else {
      updateSlot({ blocks: [] }, true);
    }
  };

  const handleToggleNight = () => {
    const next = !save.night;
    commit({ night: next });
    playSfx?.('chime');
    speakLine(next ? SKY_LINES.night : SKY_LINES.day);
  };

  const handleToggleTest = () => {
    const next = !playMode;
    setPlayMode(next);
    setSelectedId(null);
    setLaunched(next && abilities.hasFly);
    playSfx?.(next ? (abilities.hasFly ? 'launch' : 'sparkle') : 'tap');
    if (!next) speakLine(TEST_LINES.off);
    else if (abilities.hasFly) speakLine(TEST_LINES.fly);
    else if (abilities.hasWheels) speakLine(TEST_LINES.drive);
    else speakLine(TEST_LINES.alive);
  };

  const handleToggleLaunch = () => {
    const next = !launched;
    setLaunched(next);
    worldRef.current?.setLaunch(next);
    playSfx?.(next ? 'launch' : 'whoosh');
  };

  const startFreeBuild = (slotIdx = save.slot) => {
    playSfx?.('pop');
    historyRef.current = [];
    setPlayMode(false);
    setSelectedId(null);
    commit({ slot: slotIdx });
    setMode('free');
    setModal(null);
    speakLine(big ? LAB_START.freeBig : LAB_START.freeLittle);
  };

  const startChallenge = (id) => {
    playSfx?.('pop');
    historyRef.current = [];
    setPlayMode(false);
    setSelectedId(null);
    setChallengeId(id);
    setStepIdx(0);
    setChallengeBlocks([]);
    setMode('challenge');
    setModal(null);
  };

  const driveBind = (fwd, turn) => ({
    onPointerDown: (e) => { e.preventDefault(); worldRef.current?.setDriveInput(fwd, turn); },
    onPointerUp: () => worldRef.current?.setDriveInput(0, 0),
    onPointerLeave: () => worldRef.current?.setDriveInput(0, 0),
    onPointerCancel: () => worldRef.current?.setDriveInput(0, 0),
  });

  const rootFn = useCallback(() => gameRef.current, []);
  const hintTargetFn = useCallback(() => hintRef.current, []);
  const activePiece = PIECE_BY_ID[pieceId] ?? PIECES[0];
  const activeHex = COLOUR_BY_ID[colourId]?.hex ?? '#f5e6c8';

  return (
    <div ref={gameRef} className="bb-game">
      <header className="bb-header">
        <div className="bb-brand">
          <GameBackButton
            label="Back"
            onClick={() => {
              if (mode !== 'hub') {
                setPlayMode(false);
                setSelectedId(null);
                setMode('hub');
              } else {
                cancelNarration?.();
                stopGuide();
                onBack?.();
              }
            }}
          />
          <span className="bb-crumb">DinoSpace › Build Lab</span>
          {activeChallenge && (
            <>
              <span className="bb-challenge-pill">{activeChallenge.name}</span>
              <span className="bb-step-count">{stepIdx + 1} of {activeChallenge.steps.length}</span>
              <div className="bb-step-dots" aria-label="Build steps">
                {activeChallenge.steps.map((st, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="bb-step-dot"
                    aria-current={idx === stepIdx ? 'step' : undefined}
                    data-done={chState?.completedSteps?.[idx] ? 'true' : undefined}
                    onClick={() => setStepIdx(idx)}
                  >
                    <PieceIcon id={st.piece} hex={COLOUR_BY_ID[st.colour]?.hex} />
                    {chState?.completedSteps?.[idx] && <i>✓</i>}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="bb-top-actions">
          {mode !== 'hub' && (
            <>
              <button
                type="button"
                className="bb-chip"
                onClick={() => {
                  playSfx?.('pop');
                  setPlayMode(false);
                  setSelectedId(null);
                  setAdventure(null);
                  worldRef.current?.clearAdventure?.();
                  if (mode === 'challenge') {
                    setStepIdx(0);
                    setChallengeBlocks([]);
                    historyRef.current = [];
                  } else {
                    applyBlocksChange([]);
                  }
                  flashBanner('Board cleared — ready to build fresh!');
                }}
                aria-label="Clear all blocks and start fresh"
              >
                <span>🔄 Start Fresh</span>
              </button>
              <button type="button" className="bb-chip" data-tell="modes" onClick={() => { explain('modes'); setPlayMode(false); setSelectedId(null); setMode('hub'); }}>
                <ToolIcon id="modes" />
                <span>Modes</span>
              </button>
            </>
          )}
          {mode === 'free' && (
            <>
              <button type="button" className="bb-chip" onClick={() => { playSfx?.('tap'); setModal('adventures'); }}>
                <span>🚀 Missions</span>
              </button>
              <button type="button" className="bb-chip" data-tell="worlds" onClick={() => { explain('worlds'); setModal('worlds'); }}>
                <ToolIcon id="worlds" />
                <span>{worldMeta.name}</span>
              </button>
            </>
          )}
          <button type="button" className="bb-sound" aria-label={soundOn ? 'Mute sound' : 'Turn sound on'} onClick={onToggleSound}>
            {soundOn ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
        </div>
      </header>

      {mode === 'hub' ? (
        <main className="bb-hub">
          <div className="bb-hub-title">
            <h1>Build Lab</h1>
            <p>Pick, place, snap and bring anything to life!</p>
          </div>
          <div className="bb-hub-cards">
            <button type="button" className="bb-hub-card" onClick={() => startFreeBuild(save.slot)}>
              <div className="bb-hub-art"><PieceIcon id="brick4" hex="#7c3aed" /></div>
              <h2>Free Build</h2>
              <p>Create anything from scratch with unlimited building pieces.</p>
            </button>
            <button type="button" className="bb-hub-card" onClick={() => setModal('challenges')}>
              <div className="bb-hub-art"><PieceIcon id="beam4" hex="#f5e6c8" /></div>
              <h2>Build Challenges</h2>
              <p>Follow simple picture steps to build bridges, rockets, houses and rovers.</p>
            </button>
            <button type="button" className="bb-hub-card" onClick={() => setModal('creations')}>
              <div className="bb-hub-art"><PieceIcon id="person" hex="#3b82f6" /></div>
              <h2>My Creations</h2>
              <p>Save, revisit, change and test all of your favourite builds.</p>
            </button>
          </div>
        </main>
      ) : (
        <>
          <div className="bb-workspace">
            <main
              ref={stageRef}
              className="bb-stage"
              data-night={save.night ? 'true' : undefined}
              style={{ backgroundImage: `url(${worldArt(activeWorldId)})` }}
            >
              {broken && <div className="bb-broken"><p>Build Lab needs 3D graphics to play.</p></div>}
              {banner && <div className="bb-banner" role="status">{banner}</div>}

              {/* Ongoing LEGO Mission HUD & Tappable Space Groceries */}
              {adventure && (
                <>
                  <div className="bb-adv-panel" role="status">
                    <b>{adventure.title}: {adventure.progress} / {adventure.target}</b>
                    {adventure.id === 'train' && (
                      <button
                        type="button"
                        className="bb-quick-btn is-turn"
                        onClick={() => {
                          playSfx?.('whistle');
                          const next = adventure.progress + 1;
                          if (next >= adventure.target) finishAdventure('train', 'LEGO Supply Train');
                          else setAdventure({ ...adventure, progress: next });
                        }}
                      >
                        📦 Load at {adventure.stations[adventure.progress]}!
                      </button>
                    )}
                    {adventure.id === 'party' && (
                      <button
                        type="button"
                        className="bb-quick-btn is-turn"
                        onClick={() => {
                          playSfx?.('confetti');
                          worldRef.current?.launchFirework();
                          const next = adventure.progress + 1;
                          if (next >= adventure.target) finishAdventure('party', 'Night Party House');
                          else setAdventure({ ...adventure, progress: next });
                        }}
                      >
                        🎆 Fireworks!
                      </button>
                    )}
                    <button
                      type="button"
                      className="bb-quick-btn is-del"
                      onClick={() => { setAdventure(null); worldRef.current?.clearAdventure(); }}
                    >
                      ✕
                    </button>
                  </div>

                  {adventure.id === 'groceries' && adventure.items?.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="bb-grocery"
                      style={{ left: item.x, top: item.y }}
                      onClick={() => {
                        playSfx?.('sparkle');
                        const rest = adventure.items.filter((i) => i.id !== item.id);
                        const next = adventure.progress + 1;
                        if (next >= adventure.target) finishAdventure('groceries', 'Space Groceries Run');
                        else setAdventure({ ...adventure, progress: next, items: rest });
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                </>
              )}

              {/* Instant in-place editor for the block you just placed or selected! */}
              {!playMode && !banner && selectedBlock && mode === 'free' && (
                <div className="bb-quick-edit" role="toolbar" aria-label="Edit selected block">
                  <span>{PIECE_BY_ID[selectedBlock.kind]?.name}</span>
                  <button type="button" className="bb-quick-btn is-turn" onClick={handleTurnSelected}>↻ Turn</button>
                  <button type="button" className="bb-quick-btn is-del" onClick={handleDeleteSelected}>✕ Remove</button>
                </div>
              )}

              <div ref={hintRef} className="bb-hint-spot" />
              <HandHint show={idle && activeBlocks.length === 0 && !modal && !help} from={hintTargetFn} mode="tap" />

              <div className="bb-side">
                <button type="button" data-tell="spin" onClick={() => { explain('spin'); playSfx?.('tap'); worldRef.current?.spinCamera(); }}>
                  <ToolIcon id="spin" />
                  <b>View</b>
                </button>
                <button type="button" data-tell="night" aria-pressed={save.night} onClick={handleToggleNight}>
                  <ToolIcon id={save.night ? 'day' : 'night'} />
                  <b>{save.night ? 'Day' : 'Night'}</b>
                </button>
                <button type="button" className="bb-play" data-tell="test" aria-pressed={playMode} onClick={handleToggleTest}>
                  <ToolIcon id={playMode ? 'stop' : 'play'} />
                  <b>{playMode ? 'Build' : 'Test'}</b>
                </button>
                <button type="button" className="bb-ask" data-tell="help" aria-label="Help tour" onClick={() => { setPlayMode(false); setHelp(true); }}>
                  <i aria-hidden="true">?</i>
                  <b>Help</b>
                </button>
              </div>

              {/* Interactive Test mode controls: Drive wheels, Launch rockets, LEGO explorers! */}
              {playMode && (
                <div className="bb-test-controls" role="toolbar" aria-label="Test controls">
                  {abilities.hasWheels && (
                    <>
                      <button type="button" className="bb-drive-btn" aria-label="Turn left" {...driveBind(0.8, 1)}>◀</button>
                      <button type="button" className="bb-drive-btn" aria-label="Drive forward" {...driveBind(1, 0)}>▲</button>
                      <button type="button" className="bb-drive-btn" aria-label="Drive backward" {...driveBind(-1, 0)}>▼</button>
                      <button type="button" className="bb-drive-btn" aria-label="Turn right" {...driveBind(0.8, -1)}>▶</button>
                      <button type="button" className="bb-action-pill is-honk" onClick={() => playSfx?.('whistle')}>📣 Honk!</button>
                    </>
                  )}
                  {abilities.hasFly && (
                    <button type="button" className="bb-action-pill" onClick={handleToggleLaunch}>
                      {launched ? '⬇ Land' : '🚀 Launch!'}
                    </button>
                  )}
                  {!abilities.hasWheels && !abilities.hasFly && (
                    <span className="bb-test-badge">🧑‍🚀 Mini Figures are exploring your build!</span>
                  )}
                </div>
              )}
            </main>

            {mode === 'challenge' && activeStep && (
              <aside className="bb-step-card" aria-label="Current build step">
                <div className="bb-step-head">
                  <span className="bb-step-badge">Step {stepIdx + 1}</span>
                  <button type="button" className="bb-speak-btn" aria-label="Read step aloud" onClick={() => speakLine(activeStep.title)}>
                    <Volume2 size={20} />
                  </button>
                </div>
                <div className="bb-step-preview">
                  <PieceIcon id={activeStep.piece} hex={COLOUR_BY_ID[activeStep.colour]?.hex} />
                </div>
                <p className="bb-step-text">{activeStep.title}</p>
                <div className="bb-step-nav">
                  <button type="button" aria-label="Previous step" disabled={stepIdx === 0} onClick={() => setStepIdx((i) => Math.max(0, i - 1))}>←</button>
                  <button type="button" aria-label="Next step" disabled={stepIdx >= activeChallenge.steps.length - 1} onClick={() => setStepIdx((i) => Math.min(activeChallenge.steps.length - 1, i + 1))}>→</button>
                </div>
              </aside>
            )}
          </div>

          {!playMode && mode === 'challenge' && activeChallenge && (
            <section className="bb-tray" aria-label="Step pieces">
              <div className="bb-challenge-tray">
                <div className="bb-pieces">
                  {[...new Set(activeChallenge.steps.map((s) => s.piece))].map((pid) => {
                    const p = PIECE_BY_ID[pid];
                    const col = activeChallenge.steps.find((s) => s.piece === pid)?.colour || 'cream';
                    return (
                      <button
                        key={pid}
                        type="button"
                        className="bb-piece"
                        aria-pressed={pieceId === pid}
                        onClick={() => { setPieceId(pid); setColourId(col); setTool('build'); playSfx?.('tap'); }}
                      >
                        <PieceIcon id={pid} hex={COLOUR_BY_ID[col]?.hex} />
                        <b>{p?.name}</b>
                      </button>
                    );
                  })}
                </div>
                <div className="bb-tools">
                  <button type="button" className="bb-tool" data-tell="undo" disabled={!historyRef.current.length} onClick={handleUndo}>
                    <ToolIcon id="undo" />
                    <b>Undo</b>
                  </button>
                  {chState?.allDone ? (
                    <button type="button" className="bb-place-btn is-done" onClick={handleSaveChallengeToFreeBuild}>
                      🚀 Start Mission!
                    </button>
                  ) : (
                    <button type="button" className="bb-place-btn" data-tell="place" onClick={handleSnapNextGhost}>
                      Place block
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {!playMode && mode === 'free' && (
            <section className="bb-tray" aria-label="Building tools and blocks">
              <div className="bb-bar">
                <div className="bb-tools">
                  <button type="button" className="bb-tool" data-tell="build" aria-pressed={tool === 'build'} onClick={() => { setTool('build'); explain('build'); playSfx?.('tap'); }}>
                    <ToolIcon id="build" />
                    <b>Build</b>
                  </button>
                  <button type="button" className="bb-tool" data-tell="edit" aria-pressed={tool === 'edit'} onClick={() => { setTool('edit'); explain('edit'); playSfx?.('tap'); }}>
                    <ToolIcon id="edit" />
                    <b>Edit</b>
                  </button>
                  <button type="button" className="bb-tool" data-tell="paint" aria-pressed={tool === 'paint'} onClick={() => { setTool('paint'); explain('paint'); playSfx?.('tap'); }}>
                    <ToolIcon id="paint" />
                    <b>Paint</b>
                  </button>
                  <button type="button" className="bb-tool" data-tell="erase" aria-pressed={tool === 'erase'} onClick={() => { setTool('erase'); explain('erase'); playSfx?.('tap'); }}>
                    <ToolIcon id="erase" />
                    <b>Erase</b>
                  </button>
                  {big && activePiece.rotatable && tool === 'build' && (
                    <button type="button" className="bb-tool" data-tell="rotate" onClick={() => { explain('rotate'); playSfx?.('tap'); setRot((r) => (r + 1) % 4); }}>
                      <ToolIcon id="rotate" />
                      <b>Turn</b>
                    </button>
                  )}
                  <button type="button" className="bb-tool" data-tell="undo" disabled={!historyRef.current.length} onClick={handleUndo}>
                    <ToolIcon id="undo" />
                    <b>Undo</b>
                  </button>
                  <button type="button" className="bb-tool" data-tell="clear" disabled={!activeBlocks.length} onClick={handleClear}>
                    <ToolIcon id="clear" />
                    <b>Clear</b>
                  </button>
                </div>

                <div className="bb-swatches" role="group" aria-label="Block colours">
                  {visibleColours.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className="bb-swatch"
                      style={{ backgroundColor: c.hex }}
                      aria-label={c.name}
                      aria-pressed={colourId === c.id}
                      onClick={() => handlePickColour(c.id)}
                    />
                  ))}
                </div>
              </div>

              <div className="bb-pieces-row">
                {big && (
                  <div className="bb-tabs" role="tablist" aria-label="Piece categories">
                    {PIECE_TABS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        role="tab"
                        className="bb-tab"
                        data-tell={t.id}
                        aria-selected={tab === t.id}
                        onClick={() => { setTab(t.id); setTool('build'); explain(t.id); playSfx?.('tap'); }}
                      >
                        {t.word}
                      </button>
                    ))}
                  </div>
                )}

                <div className="bb-pieces" role="group" aria-label="Choose a piece">
                  {visiblePieces.map((p) => {
                    const isSelected = tool === 'build' && pieceId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className="bb-piece"
                        aria-pressed={isSelected}
                        onClick={() => handlePickPiece(p)}
                      >
                        {isSelected && p.rotatable && <span className="bb-piece-rot">↻ {rot * 90}°</span>}
                        <PieceIcon id={p.id} hex={activeHex} />
                        <b>{p.name}</b>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {modal === 'adventures' && (
        <div className="bb-modal" role="dialog" aria-label="Build Lab Missions" onClick={() => setModal(null)}>
          <div className="bb-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="bb-sheet-head">
              <h2>LEGO Build Missions</h2>
              <button type="button" className="bb-close" aria-label="Close" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="bb-grid">
              <button type="button" className="bb-card" onClick={() => startAdventure('groceries')}>
                <span style={{ fontSize: 36 }}>🚀</span>
                <span>Space Groceries Run</span>
              </button>
              <button type="button" className="bb-card" onClick={() => startAdventure('train')}>
                <span style={{ fontSize: 36 }}>🚂</span>
                <span>LEGO Supply Train</span>
              </button>
              <button type="button" className="bb-card" onClick={() => startAdventure('eggs')}>
                <span style={{ fontSize: 36 }}>🥚</span>
                <span>Dino Egg Rescue</span>
              </button>
              <button type="button" className="bb-card" onClick={() => startAdventure('party')}>
                <span style={{ fontSize: 36 }}>🎆</span>
                <span>Night Party House</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {modal === 'worlds' && (
        <div className="bb-modal" role="dialog" aria-label="Choose a world" onClick={() => setModal(null)}>
          <div className="bb-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="bb-sheet-head">
              <h2>Choose a World</h2>
              <button type="button" className="bb-close" aria-label="Close" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="bb-grid">
              {WORLDS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  className="bb-card"
                  aria-current={slot.world === w.id ? 'true' : undefined}
                  onClick={() => { playSfx?.('pop'); updateSlot({ world: w.id }, false); setModal(null); speakLine(`${w.name}!`); }}
                >
                  <img className="bb-world-thumb" src={worldArt(w.id)} alt={w.name} loading="lazy" />
                  <span>{w.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {modal === 'challenges' && (
        <div className="bb-modal" role="dialog" aria-label="Build Challenges" onClick={() => setModal(null)}>
          <div className="bb-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="bb-sheet-head">
              <h2>Build Challenges</h2>
              <button type="button" className="bb-close" aria-label="Close" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="bb-grid">
              {visibleChallenges.map((ch) => (
                <button key={ch.id} type="button" className="bb-card" onClick={() => startChallenge(ch.id)}>
                  {save.doneChallenges[ch.id] && <span className="bb-badge">★ Done</span>}
                  <img className="bb-world-thumb" src={worldArt(ch.world)} alt={ch.name} loading="lazy" />
                  <span>{ch.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {modal === 'creations' && (
        <div className="bb-modal" role="dialog" aria-label="My Creations" onClick={() => setModal(null)}>
          <div className="bb-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="bb-sheet-head">
              <h2>My Creations</h2>
              <button type="button" className="bb-close" aria-label="Close" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="bb-grid">
              {Array.from({ length: SLOT_COUNT }, (_, idx) => {
                const entry = save.slots[idx];
                const w = WORLD_BY_ID[entry.world] ?? WORLDS[0];
                return (
                  <button
                    key={idx}
                    type="button"
                    className="bb-card"
                    aria-current={save.slot === idx ? 'true' : undefined}
                    onClick={() => startFreeBuild(idx)}
                  >
                    <span className="bb-badge">{entry.blocks.length} blocks</span>
                    <img className="bb-world-thumb" src={worldArt(w.id)} alt={w.name} loading="lazy" />
                    <span>{entry.title || `Build ${idx + 1}`}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {help && <BlockHelp root={rootFn} say={speakLine} onClose={() => { setHelp(false); stopGuide(); }} />}
    </div>
  );
};

export default BlockBuilder;
