import { finishRun, makeRun, nextRow, numberLine, passed, showOf, take, tierOf, wayRound } from './runPlan.js';
import { RUN_END, RUN_SAY } from './raceWords.js';

// One of the other drives, from the start to the finish. `show` is given what the board on the screen needs.
export function createRunGame({ kind, save, big, world, talk, sfx, event, show, point, end }) {
  let run = makeRun(kind, { tier: tierOf(save), turn: Math.floor(save.races / 6), big }),
    cells = null,
    clean = 0,
    all = false;
  const { say, then, soon } = talk,
    steer = (way) => say(way < 0 ? RUN_SAY.left : RUN_SAY.right),
    tell = () => show({ ...run, clean }),
    goal = () => {
      if (kind === 'course') say(RUN_SAY.course);
      else run.lines.forEach((line, i) => (i ? then(line) : say(line)));
    },
    // Which button would help him now.
    help = () => {
      const lane = world().laneNow();
      if (!cells) return null;
      if (cells[0]?.log) return 'jump';
      const want = cells.findIndex((one) => one?.right),
        way = want < 0 ? wayRound(cells, lane) : Math.sign(want - lane);
      return way ? (way < 0 ? 'left' : 'right') : null;
    },
    sprint = () => {
      if (all) return;
      all = true;
      point(null);
      world().sprint();
    };
  const on = {
    row({ i, lane }) {
      cells = nextRow(run, i, lane);
      if (cells) world().row(i, cells);
    },
    near({ log }) {
      if (kind !== 'course') return;
      if (log) say(RUN_SAY.jump);
      else {
        // Amari has a moment to find the way by himself.
        soon(big ? 800 : 0, () => {
          const way = cells && !cells[0]?.log ? wayRound(cells, world()?.laneNow() ?? 1) : 0;
          if (way) steer(way);
        });
      }
    },
    take({ id }) {
      const result = take(run, id);
      run = result.run;
      point(null);
      tell();
      event(result.ok ? 'answer_correct' : 'answer_incorrect', { correct: result.ok, item: `${kind}-${id}` });
      if (!result.ok) {
        sfx('boing');
        say(RUN_SAY.wrong);
        return;
      }
      sfx('success');
      if (kind === 'count') say(numberLine(id));
      else if (kind !== 'word') say(numberLine(run.got.filter((one) => one === id).length));
      if (!result.done) return;
      if (kind === 'word') say(`${run.word[0].toUpperCase()}${run.word.slice(1)}!`);
      then(RUN_SAY.all);
      soon(500, sprint);
    },
    past({ clean: well }) {
      if (kind === 'course') {
        if (well) {
          clean += 1;
          sfx('chime');
        }
        cells = null;
        tell();
        return;
      }
      run = passed(run);
      if (run.missed === 2) say(RUN_SAY.look);
    },
    stuck({ log }) {
      run = { ...run, slips: run.slips + 1 };
      if (log) say(RUN_SAY.press);
      else {
        const way = cells ? wayRound(cells, world().laneNow()) : 0;
        if (way) steer(way);
      }
      point(help());
    },
    idle() {
      goal();
      point(help());
    },
    last() {
      if (kind === 'course') then(RUN_SAY.through);
      sprint();
    },
    hop: () => sfx('whoosh'),
    knocked() {
      sfx('pop');
      point(null);
    },
    won() {
      const done = finishRun(save, run.slips);
      end({ ...done, line: RUN_END[done.stars] });
    },
  };
  return {
    job: { kind, show: showOf(kind), need: run.need, rows: run.rows ?? null, trailer: kind !== 'course' },
    begin() {
      tell();
      goal();
    },
    goal,
    // Says whether this was something for this drive.
    heard(name, detail) {
      if (!on[name]) return false;
      on[name](detail ?? {});
      return true;
    },
  };
}
