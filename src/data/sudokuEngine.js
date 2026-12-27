// Clean, deterministic-safe Sudoku & Kidoku generator/validator
// Supports 4x4 (2x2 boxes), 6x6 (2x3 boxes), and 9x9 (3x3 boxes).

export const KIDOKU_ICONS = ['🦖', '🚀', '⭐', '🪐', '🚒', '🦕'];

const CONFIGS = {
  kidoku4_pic: { size: 4, boxR: 2, boxC: 2, holes: 6, symbols: 'pictures', label: 'Picture 4×4' },
  kidoku4_num: { size: 4, boxR: 2, boxC: 2, holes: 7, symbols: 'numbers', label: 'Numbers 4×4' },
  kidoku6: { size: 6, boxR: 2, boxC: 3, holes: 15, symbols: 'numbers', label: 'Junior 6×6' },
  sudoku_easy: { size: 9, boxR: 3, boxC: 3, holes: 36, symbols: 'numbers', label: 'Easy 9×9' },
  sudoku_medium: { size: 9, boxR: 3, boxC: 3, holes: 46, symbols: 'numbers', label: 'Medium 9×9' },
  sudoku_hard: { size: 9, boxR: 3, boxC: 3, holes: 54, symbols: 'numbers', label: 'Hard 9×9' },
};

export function getSudokuConfig(modeId) {
  return CONFIGS[modeId] || CONFIGS.kidoku4_pic;
}

function shuffle(arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function isValidMove(board, r, c, val, size, boxR, boxC) {
  for (let i = 0; i < size; i += 1) {
    if (i !== c && board[r][i] === val) return false;
    if (i !== r && board[i][c] === val) return false;
  }
  const sr = Math.floor(r / boxR) * boxR;
  const sc = Math.floor(c / boxC) * boxC;
  for (let rr = sr; rr < sr + boxR; rr += 1) {
    for (let cc = sc; cc < sc + boxC; cc += 1) {
      if ((rr !== r || cc !== c) && board[rr][cc] === val) return false;
    }
  }
  return true;
}

// Generates a valid completed grid via randomized Latin-pattern + band/stack/symbol shuffling
function generateSolvedGrid(size, boxR, boxC) {
  const nums = shuffle(Array.from({ length: size }, (_, i) => i + 1));
  const pattern = (r, c) => (boxC * (r % boxR) + Math.floor(r / boxR) + c) % size;

  const rowBands = shuffle(Array.from({ length: size / boxR }, (_, i) => i));
  const rows = rowBands.flatMap((b) => shuffle(Array.from({ length: boxR }, (_, i) => b * boxR + i)));

  const colStacks = shuffle(Array.from({ length: size / boxC }, (_, i) => i));
  const cols = colStacks.flatMap((s) => shuffle(Array.from({ length: boxC }, (_, i) => s * boxC + i)));

  return rows.map((r) => cols.map((c) => nums[pattern(r, c)]));
}

// Fast backtracking solver that stops as soon as it finds `limit` solutions (2 = check uniqueness)
function countSolutions(board, size, boxR, boxC, limit = 2) {
  let emptyR = -1;
  let emptyC = -1;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (board[r][c] === 0) {
        emptyR = r;
        emptyC = c;
        break;
      }
    }
    if (emptyR !== -1) break;
  }
  if (emptyR === -1) return 1;

  let count = 0;
  for (let val = 1; val <= size; val += 1) {
    if (isValidMove(board, emptyR, emptyC, val, size, boxR, boxC)) {
      board[emptyR][emptyC] = val;
      count += countSolutions(board, size, boxR, boxC, limit - count);
      board[emptyR][emptyC] = 0;
      if (count >= limit) return count;
    }
  }
  return count;
}

export function generatePuzzle(modeId) {
  const cfg = getSudokuConfig(modeId);
  const { size, boxR, boxC, holes } = cfg;
  const solution = generateSolvedGrid(size, boxR, boxC);
  const puzzle = solution.map((row) => [...row]);

  const coords = shuffle(
    Array.from({ length: size * size }, (_, i) => [Math.floor(i / size), i % size]),
  );

  let removed = 0;
  for (const [r, c] of coords) {
    if (removed >= holes) break;
    const backup = puzzle[r][c];
    puzzle[r][c] = 0;

    // For 4x4 & 6x6 & easy/med 9x9, enforce unique solution!
    const testCopy = puzzle.map((row) => [...row]);
    if (countSolutions(testCopy, size, boxR, boxC, 2) === 1) {
      removed += 1;
    } else {
      puzzle[r][c] = backup;
    }
  }

  return {
    modeId,
    ...cfg,
    solution,
    given: puzzle.map((row) => row.map((v) => v !== 0)),
    board: puzzle.map((row) => [...row]),
  };
}

export function isBoardSolved(board, solution) {
  return board.every((row, r) => row.every((val, c) => val === solution[r][c]));
}
