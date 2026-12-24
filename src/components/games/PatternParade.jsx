import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Hand, Paintbrush, RotateCcw, Save, Shapes } from 'lucide-react';
import { PATTERN_CHAPTERS, PATTERN_RUN_LENGTH, PATTERN_SHAPES, createPatternRun, seededPatternRunSeed } from '../../data/patternAdventure.js';
import { completePatternChapter, isPatternChapterUnlocked, readPatternProgress, rememberPatternRun } from '../../data/patternAdventureProgress.js';
import { readParade, saveParade } from '../../data/paradeBookmark.js';
import { getOfflineVoiceClip } from '../../data/offlineVoice.js';
import PlayBar, { BarButton } from './older/PlayBar.jsx';
import PictureRow from './older/PictureRow.jsx';
import Confetti, { Dots } from './older/Payoff.jsx';
import { Leader, PatternShape } from './parade/ParadeArt.jsx';
import ParadeRound from './parade/ParadeRound.jsx';
import OwnParade from './parade/OwnParade.jsx';
import { OLDER_WORDS } from './olderWords.js';
import { playMarch } from './parade/march.js';
import './parade/parade.css';

const noop = () => {};
const PROMPT = 'What comes next? Look for the rule.';
// A picture of each chapter's kind of pattern.
const MINI = [['coral', 'blue', 'coral', 'blue'], ['leaf', 'gold', 'gold', 'leaf'], ['plum', 'sun', 'drum', 'plum']];
const WORDS = ['Two', 'Three', 'Long'];

function PatternSession({ onBack = noop, playSfx = noop, speak = noop, soundOn, onToggleSound, cancelNarration = noop, onCelebrate = noop, onGameEvent, onPhaseChange, playerId = 'amari', littleMode = false }) {
  const [progress, setProgress] = useState(() => readPatternProgress(playerId));
  const make = useCallback((chapter, recent) => createPatternRun(PATTERN_CHAPTERS[chapter].id, seededPatternRunSeed(), recent, PATTERN_RUN_LENGTH, { little: littleMode }), [littleMode]);
  const [entry] = useState(() => {
    const saved = readParade(playerId, progress);
    if (saved && (!littleMode || saved.chapter === 0)) return { ...saved, resume: true };
    const chapter = littleMode ? 0 : Math.min(2, progress.unlockedChapterIndex);
    const recent = progress.recentMissionIds;
    return { chapter, recent, run: make(chapter, recent) };
  });
  const [game, setGame] = useState(() => ({ chapter: entry.chapter, run: entry.run, index: entry.index || 0, mistake: !!entry.mistake, hint: !!entry.hint, assisted: entry.assisted || 0 }));
  const [phase, setPhase] = useState('play');
  const [choosing, setChoosing] = useState(false);
  const [result, setResult] = useState(null);
  const recentRef = useRef(entry.recent);
  const roundRef = useRef(null);
  const entered = useRef(false);
  const awarded = useRef(false);
  const { chapter, run, index } = game;
  const round = run.rounds[index];

  const say = useCallback((text) => {
    if (!soundOn || !text || !getOfflineVoiceClip(text)) return;
    cancelNarration();
    speak(text, { premium: false, segments: [text] });
  }, [cancelNarration, soundOn, speak]);

  useEffect(() => {
    if (entered.current) return;
    entered.current = true;
    if (!entry.resume) rememberPatternRun(playerId, entry.run.chapterId, entry.run.rounds.map((r) => r.id));
    onGameEvent?.('pattern', 'start', { level: entry.chapter, round: entry.index || 0, seed: entry.run.seed, item: entry.run.rounds[entry.index || 0].id });
    say(PROMPT);
  }, [entry, playerId, onGameEvent, say]);
  useEffect(() => { onPhaseChange?.(phase === 'finish' ? 'finish' : 'play'); }, [onPhaseChange, phase]);
  useEffect(() => () => cancelNarration(), [cancelNarration]);
  useEffect(() => { if (!soundOn) cancelNarration(); }, [cancelNarration, soundOn]);
  useEffect(() => {
    if (phase === 'play') onGameEvent?.('pattern', 'scene', { level: chapter, round: index, seed: run.seed, item: round.id });
  }, [chapter, index, onGameEvent, phase, round.id, run.seed]);
  useEffect(() => {
    if (phase !== 'play') return;
    saveParade(playerId, { seed: run.seed, chapter, recent: recentRef.current, index, mistake: game.mistake, hint: game.hint, assisted: game.assisted });
  }, [phase, run, index, playerId, chapter, game]);

  const startChapter = (next, replay = false) => {
    if (!PATTERN_CHAPTERS[next] || !isPatternChapterUnlocked(progress, next)) return;
    cancelNarration();
    const recent = readPatternProgress(playerId).recentMissionIds;
    const made = make(next, recent);
    if (!made) return;
    rememberPatternRun(playerId, made.chapterId, made.rounds.map(({ id }) => id));
    setProgress(readPatternProgress(playerId));
    recentRef.current = recent;
    setGame({ chapter: next, run: made, index: 0, mistake: false, hint: false, assisted: 0 });
    setResult(null);
    awarded.current = false;
    setChoosing(false);
    setPhase('play');
    playSfx('click');
    onGameEvent?.('pattern', replay ? 'replay' : 'start', { level: next, round: 0, seed: made.seed, item: made.rounds[0]?.id });
    say(PROMPT);
  };

  const detail = { level: chapter, round: index, seed: run.seed, item: round.id };
  const wrong = (choice) => {
    onGameEvent?.('pattern', 'answer_wrong', { ...detail, response: choice, correct: false, firstAttempt: !game.mistake, independent: !game.mistake && !game.hint });
    playSfx('oops');
    setGame((now) => ({ ...now, mistake: true }));
  };
  const hinted = () => {
    say(round.clue);
    if (game.hint) return;
    setGame((now) => ({ ...now, hint: true, mistake: true, assisted: now.assisted + 1 }));
    onGameEvent?.('pattern', 'hint', { ...detail, hintType: 'clue', hints: 1 });
  };
  const correct = (choice, shown) => {
    const independent = !game.mistake && !game.hint && !shown;
    onGameEvent?.('pattern', 'answer_correct', { ...detail, response: choice, correct: true, firstAttempt: !game.mistake, independent, assisted: game.hint });
    say(round.rule);
  };
  const save = (missionIds, assisted) => {
    const completion = completePatternChapter(playerId, PATTERN_CHAPTERS[chapter].id, missionIds);
    if (!completion) return;
    if (completion.persisted) saveParade(playerId, null);
    setProgress(completion);
    setResult((current) => ({ newlyCompleted: completion.newlyCompleted, persisted: completion.persisted, assisted: current?.assisted ?? assisted, missionIds }));
    if (completion.newlyCompleted && completion.persisted && !awarded.current) {
      awarded.current = true;
      onCelebrate(`${PATTERN_CHAPTERS[chapter].title} complete!`, 4, 0, 'pattern', { quiet: true });
    }
  };
  // Called once the parade has marched out of sight.
  const marched = () => {
    if (index < run.rounds.length - 1) {
      setGame((now) => ({ ...now, index: now.index + 1, mistake: false, hint: false }));
      return;
    }
    // This write happens before the finish picture is drawn.
    save(run.rounds.map(({ id }) => id), game.assisted);
    onGameEvent?.('pattern', 'level_complete', { ...detail, assistedRounds: game.assisted });
    setPhase('finish');
    playSfx('complete');
  };

  const leave = () => {
    cancelNarration();
    onGameEvent?.('pattern', 'leave', detail);
    onBack();
  };

  const items = [
    ...PATTERN_CHAPTERS.map((item, i) => ({
      id: i, label: item.title, word: WORDS[i], locked: !isPatternChapterUnlocked(progress, i),
      done: progress.completedChapterIds.includes(item.id), current: phase !== 'own' && i === chapter,
      art: <span className="pp-mini">{MINI[i].map((token, at) => <PatternShape key={at} token={token} />)}</span>,
    })),
    { id: 'own', label: 'Make your own', word: 'Mine', current: phase === 'own', art: <Paintbrush width="56" height="56" aria-hidden="true" /> },
  ];
  const pick = (id) => {
    setChoosing(false);
    if (id === 'own') {
      cancelNarration();
      setPhase('own');
      say(OLDER_WORDS.own);
      if (soundOn && !getOfflineVoiceClip(OLDER_WORDS.own)) speak(OLDER_WORDS.own);
      return;
    }
    if (id === chapter && phase === 'own') setPhase('play');
    else startChapter(id, progress.completedChapterIds.includes(PATTERN_CHAPTERS[id].id));
  };
  const nextChapter = !littleMode && PATTERN_CHAPTERS[chapter + 1] && isPatternChapterUnlocked(progress, chapter + 1) ? chapter + 1 : chapter;

  return <main className="ob-game pp" data-board-focus="" data-pattern-phase={phase} data-pattern-round={phase === 'play' ? round.id : undefined} data-stop={index + 1}>
    <PlayBar onBack={leave} backLabel={littleMode ? 'Back to home' : 'Back to Thinking & Play'} soundOn={soundOn} onToggleSound={onToggleSound}
      tools={<>
        {phase === 'play' && <BarButton label="Show me" word="Help" data-pattern-help="" onClick={() => roundRef.current?.help()}><Hand aria-hidden="true" /></BarButton>}
        {!littleMode && <BarButton label="Choose a parade" word="Parades" onClick={() => setChoosing(true)}><Shapes aria-hidden="true" /></BarButton>}
      </>}>
      {phase !== 'own' && <Dots total={run.rounds.length} done={phase === 'finish' ? run.rounds.length : index} label={`Parade ${index + 1} of ${run.rounds.length}`} />}
    </PlayBar>

    {phase === 'play' && <ParadeRound ref={roundRef} key={`${run.seed}:${round.id}`} round={round} demo={index === 0} mistake={game.mistake}
      playSfx={playSfx} onWrong={wrong} onHint={hinted} onCorrect={correct} onMarched={marched} />}
    {phase === 'own' && <OwnParade playerId={playerId} playSfx={playSfx} />}
    {phase === 'finish' && <>
      <div className="pp-road">
        <div className="pp-line" style={{ '--cl': 7, '--cp': 3 }}>
          <Leader />
          {Object.keys(PATTERN_SHAPES).slice(0, 6).map((token) => <div key={token} className="pp-float"><PatternShape token={token} /></div>)}
        </div>
      </div>
      <Confetti />
      <Fanfare playSfx={playSfx} />
      <div className="pp-finish">
        {result && !result.persisted
          ? <button type="button" className="ob-next" aria-label="Retry saving chapter" onClick={() => save(result.missionIds, result.assisted)}><Save aria-hidden="true" />Save</button>
          : <button type="button" className="ob-next" data-keep-going="" aria-label={nextChapter === chapter ? 'March again' : 'Next parade'} onClick={() => startChapter(nextChapter, nextChapter === chapter)}>
            {nextChapter === chapter ? <RotateCcw aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
          </button>}
      </div>
    </>}
    {choosing && <PictureRow label="Choose a parade" items={items} onPick={pick} onClose={() => setChoosing(false)} />}
  </main>;
}

function Fanfare({ playSfx }) {
  useEffect(() => playMarch(Object.keys(PATTERN_SHAPES), playSfx), [playSfx]);
  return null;
}

export default function PatternParade(props) {
  return <PatternSession key={props.playerId} {...props} />;
}
