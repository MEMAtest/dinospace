import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronsUp, Lightbulb, Undo2, X } from 'lucide-react';
import DoneCard from '../../shared/fine/DoneCard.jsx';
import FineTop from '../../shared/fine/FineTop.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { keepVoices } from '../../../data/keepVoices.js';
import { isGrown } from '../../../data/players.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { useTalk } from '../dinos/useTalk.js';
import PlayMenu from '../gamestable/PlayMenu.jsx';
import { readModes, writeMode } from '../gamestable/playModes.js';
import { clock } from '../sudoku/sudokuPlan.js';
import CardTable from './CardTable.jsx';
import { SUIT_PATHS } from './cardArt.js';
import { CARD_LINES, SAY, sayHint } from './cardWords.js';
import { DAILY, NAMES, hintWords, keepGame, newGame, readCards, today, waiting, writeCards } from './solitairePlan.js';
import { useSolitaire } from './useSolitaire.js';
import './solitaire.css';

const card = (x, turn, colour, path) =>
  `<g transform='translate(${x} 50) rotate(${turn})'><rect x='-21' y='-31' width='42' height='62' rx='6' fill='#fffaf2' stroke='#c7b193' stroke-width='1.5'/><g transform='translate(-14 -14) scale(.28)'><path fill='${colour}' d='${path}'/></g></g>`;
const letter = (x, turn, text) =>
  `<g transform='translate(${x} 50) rotate(${turn})'><rect x='-21' y='-31' width='42' height='62' rx='6' fill='#fffaf2' stroke='#c7b193' stroke-width='1.5'/><text y='13' text-anchor='middle' font-family='Georgia,serif' font-weight='700' font-size='37' fill='${x > 50 ? '#a52a1e' : '#2b211a'}'>${text}</text></g>`;
const ROYAL = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>${letter(35, -11, 'A')}${letter(64, 9, 'K')}</svg>`,
)}`;
const TWO = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>${card(35, -11, '#2b211a', SUIT_PATHS[0])}${card(64, 9, '#a52a1e', SUIT_PATHS[1])}</svg>`,
)}`;

function Play({ playerId, kind, day, help, soundOn, onToggleSound, playSfx, onCelebrate, onGameEvent, onHome }) {
  const junior = kind === 0,
    talk = useTalk(soundOn),
    { say } = talk;
  const won = useCallback(
    (game) => {
      if (junior) say(SAY.won);
      if (isGrown(playerId)) return;
      onGameEvent?.('solitaire', 'round_completed', { level: kind + 1 });
      onCelebrate?.('Every card is home!', 2, 0, 'solitaire', {
        quiet: true,
        rewardToken: rewardClaimToken('solitaire', `${kind}-${game.seed}-${readCards(playerId).done[kind]}`),
      });
    },
    [junior, kind, onCelebrate, onGameEvent, playerId, say],
  );
  const it = useSolitaire({ playerId, kind, day, help, playSfx, onWon: won }),
    { game, hint, end } = it,
    steady = useSteadyTaps(`${Boolean(end)}`),
    words = hint?.loud ? hintWords(game, hint) : '';
  const [fresh] = useState(!game.moves);
  useEffect(() => {
    if (junior && fresh) queueMicrotask(() => say(SAY.begin));
  }, [fresh, junior, say]);
  useEffect(() => {
    if (junior && hint?.loud) queueMicrotask(() => say(sayHint(hint)));
  }, [hint, junior, say]);
  const keys = (event) => {
    if (end || event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === 'z') it.undo();
    else if (key === 'h') it.ask();
    else if (key === 'd') it.turn();
    else return;
    event.preventDefault();
  };
  return (
    <div className="fine-game sc-game" data-board-focus="" data-fine="" onKeyDown={keys} {...steady}>
      <FineTop title="Solitaire" label="Back to the start" onBack={onHome} soundOn={soundOn} onToggleSound={onToggleSound} />
      <main>
        <CardTable
          key={`${game.kind}-${game.seed}-${Boolean(end)}`}
          kind={kind}
          table={game.table}
          hint={hint}
          still={Boolean(end) || it.running}
          onTap={it.tap}
          onPut={it.put}
          onTurn={it.turn}
        />
        <aside className="fs-side sc-side">
          <h2 className="fs-name">Solitaire</h2>
          <dl className="fs-facts">
            <div>
              <dt>{game.day ? 'Today’s cards' : 'Cards'}</dt>
              <dd>{NAMES[kind]}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>{clock(it.secs)}</dd>
            </div>
            <div>
              <dt>Moves</dt>
              <dd>{game.moves}</dd>
            </div>
          </dl>
          <div className="sc-talk">
            {words && (
              <div className="fs-words" role="status">
                <Lightbulb aria-hidden="true" />
                <p>{words}</p>
                <button type="button" onClick={it.shut} aria-label="Close">
                  <X aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
          {it.ready && (
            <button type="button" className="fs-big fs-dark sc-finish" onClick={it.finish}>
              <ChevronsUp aria-hidden="true" />
              Lay down the rest
            </button>
          )}
          <div className="fs-tools">
            <button type="button" onClick={it.undo} disabled={!game.past.length || Boolean(end) || it.running}>
              <Undo2 aria-hidden="true" />
              Undo
            </button>
            <button
              type="button"
              className={`fs-dark ${it.busy ? 'fs-busy' : ''}`}
              onClick={it.ask}
              disabled={Boolean(end) || it.running}
            >
              <Lightbulb aria-hidden="true" />
              Hint
            </button>
          </div>
        </aside>
        {end && (
          <DoneCard
            title={end.record ? 'A new best time!' : 'You won!'}
            facts={[
              ['Time', clock(end.secs)],
              ['Moves', end.moves],
              ['Won', end.done],
            ]}
            again="Deal again"
            onAgain={it.again}
            onHome={onHome}
          />
        )}
      </main>
    </div>
  );
}

// Solitaire: for the little ones with twenty-four cards, and the real one.
export default function Solitaire(props) {
  const { playerId, bigKid, soundOn, onToggleSound, playSfx, onBack, onPhaseChange, daily = false } = props,
    grown = isGrown(playerId),
    [mode, setMode] = useState(() => readModes(playerId, !bigKid).cards),
    [playing, setPlaying] = useState(daily ? 'day' : null),
    kind = mode.who === 'junior' && !grown ? 0 : 1 + mode.level,
    talk = useTalk(soundOn),
    { say } = talk;
  const change = (part) => {
    playSfx?.('tap');
    setMode(writeMode(playerId, !bigKid, 'cards', part));
  };
  useEffect(() => onPhaseChange?.('play'), [onPhaseChange]);
  useEffect(() => (grown ? undefined : keepVoices(CARD_LINES)), [grown]);
  useEffect(() => {
    if (!playing && !grown) queueMicrotask(() => say(SAY.menu));
  }, [grown, playing, say]);
  const waits = useMemo(() => (playing ? null : waiting(readCards(playerId), kind)), [kind, playerId, playing]);
  const behind = useMemo(() => waits?.table ?? newGame(kind, { random: () => 0.31 }).table, [kind, waits]);
  const begin = (fresh) => {
    playSfx?.('pop');
    say();
    if (fresh) writeCards(playerId, keepGame(readCards(playerId), kind, null));
    setPlaying('on');
  };
  if (playing) {
    const day = playing === 'day' ? today() : null;
    return (
      <Play
        key={`${kind}-${playing}`}
        {...props}
        kind={day ? DAILY : kind}
        day={day}
        help={mode.help}
        onHome={daily ? onBack : () => setPlaying(null)}
      />
    );
  }
  return (
    <div className="fine-game sc-game" data-board-focus="" data-fine="">
      <FineTop title="Solitaire" label="Back" onBack={onBack} soundOn={soundOn} onToggleSound={onToggleSound} />
      <main className="sc-first">
        <CardTable key={kind} kind={kind} table={behind} peek />
        <PlayMenu
          title="Solitaire"
          games={
            grown
              ? []
              : [
                  { id: 'junior', name: 'Junior', picture: TWO },
                  { id: 'big', name: 'Grown-ups', picture: ROYAL },
                ]
          }
          value={mode.who}
          onGame={(who) => change({ who })}
          levels={kind ? NAMES.slice(1) : null}
          level={mode.level}
          onLevel={(level) => change({ level })}
          help={mode.help}
          helpNames={['Shows me hints', 'On my own']}
          onHelp={(help) => change({ help })}
          resume={Boolean(waits?.moves)}
          onPlay={() => begin(false)}
          onNew={() => begin(true)}
        />
      </main>
    </div>
  );
}
