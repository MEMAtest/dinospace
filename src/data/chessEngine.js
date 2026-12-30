// A small, quick chess player. It works out what is good on a board; what it says about that is somebody else's job.
// The board is 0x88: sixteen places in a row, of which the first eight count. White is above nothing, black below it.
const P = 1,
  N = 2,
  B = 3,
  R = 4,
  Q = 5,
  K = 6,
  LETTERS = ' pnbrqk',
  VALUE = [0, 100, 320, 332, 500, 940, 0],
  STEPS = {
    [N]: [33, 31, 18, 14, -33, -31, -18, -14],
    [B]: [17, 15, -17, -15],
    [R]: [16, 1, -16, -1],
    [Q]: [17, 15, -17, -15, 16, 1, -16, -1],
    [K]: [17, 15, -17, -15, 16, 1, -16, -1],
  },
  MATE = 30000;
// Where a piece likes to stand, seen from its own side, the far row first.
const LIKES = {
  [P]: '0000000055555555122332211122221100244200110110110122002200000000'
    .split('')
    .map((c, i) => (i < 8 || i > 55 ? 0 : Number(c) * 9)),
  [N]: [
    -50, -30, -20, -20, -20, -20, -30, -50, -30, -10, 5, 5, 5, 5, -10, -30, -20, 8, 14, 18, 18, 14, 8, -20, -20, 8, 18, 22, 22,
    18, 8, -20, -20, 4, 16, 20, 20, 16, 4, -20, -20, 6, 14, 14, 14, 14, 6, -20, -30, -12, 2, 6, 6, 2, -12, -30, -50, -28, -20,
    -20, -20, -20, -28, -50,
  ],
  [B]: [
    -20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 8, 12, 12, 8, 0, -10, -10, 8, 8, 14, 14, 8, 8,
    -10, -10, 4, 14, 14, 14, 14, 4, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 10, 2, 4, 4, 2, 10, -10, -20, -10, -14, -10, -10,
    -14, -10, -20,
  ],
  [R]: [
    4, 6, 6, 8, 8, 6, 6, 4, 14, 18, 18, 18, 18, 18, 18, 14, -4, 0, 0, 0, 0, 0, 0, -4, -4, 0, 0, 0, 0, 0, 0, -4, -4, 0, 0, 0, 0, 0,
    0, -4, -4, 0, 0, 0, 0, 0, 0, -4, -4, 0, 0, 0, 0, 0, 0, -4, -2, 0, 4, 10, 10, 6, 0, -2,
  ],
  [Q]: [
    -20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, -5, 0,
    5, 5, 5, 5, 0, -5, -10, 0, 5, 5, 5, 5, 0, -10, -10, 0, 0, 0, 0, 0, 0, -10, -20, -10, -10, -2, -5, -10, -10, -20,
  ],
  [K]: [
    -40, -45, -45, -50, -50, -45, -45, -40, -40, -45, -45, -50, -50, -45, -45, -40, -40, -45, -45, -50, -50, -45, -45, -40, -35,
    -40, -40, -50, -50, -40, -40, -35, -25, -35, -35, -40, -40, -35, -35, -25, -12, -22, -25, -28, -28, -25, -22, -12, 10, 8, -8,
    -16, -16, -8, 10, 12, 18, 28, 12, -6, 0, -4, 34, 22,
  ],
};
// At the end of a game the king comes to the middle.
const KING_END = Array.from({ length: 64 }, (_, i) => 28 - 9 * (Math.abs((i % 8) - 3.5) + Math.abs(Math.floor(i / 8) - 3.5)));
const nameOf = (at) => 'abcdefgh'[at & 7] + (8 - (at >> 4)),
  placeOf = (name) => (8 - Number(name[1])) * 16 + 'abcdefgh'.indexOf(name[0]);
// What a move keeps in one number: from, to, what it becomes, and what kind of move it is.
const EP = 1,
  CASTLE = 2,
  DOUBLE = 4,
  pack = (from, to, up = 0, kind = 0) => from | (to << 7) | (up << 14) | (kind << 17),
  from = (m) => m & 127,
  to = (m) => (m >> 7) & 127,
  up = (m) => (m >> 14) & 7,
  kind = (m) => m >> 17;
// Two numbers for every piece on every place make a name for the whole board.
let seed = 20261230;
const odd = () => {
    seed = (Math.imul(seed ^ (seed >>> 15), 2246822507) + 3266489909) | 0;
    return (seed ^ (seed >>> 13)) | 0;
  },
  NAMES = Array.from({ length: 13 }, () => Int32Array.from({ length: 128 }, odd)),
  TURN = odd(),
  RIGHTS = Int32Array.from({ length: 16 }, odd),
  PASSED = Int32Array.from({ length: 128 }, odd);

export function createEngine(fen) {
  const board = new Int8Array(128),
    kings = [0, 0], // white, black
    past = [];
  let side = 1,
    rights = 0, // 1 K, 2 Q, 4 k, 8 q
    passed = -1,
    key = 0;
  const [rows, turn, may, ep] = fen.split(' ');
  rows.split('/').forEach((row, y) => {
    let x = 0;
    for (const c of row) {
      if (c >= '1' && c <= '8') x += Number(c);
      else {
        const low = c.toLowerCase(),
          type = LETTERS.indexOf(low),
          at = y * 16 + x;
        board[at] = c === low ? -type : type;
        if (type === K) kings[c === low ? 1 : 0] = at;
        x += 1;
      }
    }
  });
  side = turn === 'b' ? -1 : 1;
  for (const [i, c] of [...'KQkq'].entries()) if (may.includes(c)) rights |= 1 << i;
  if (ep && ep !== '-') passed = placeOf(ep);
  const stamp = () => {
    key = side < 0 ? TURN : 0;
    for (let i = 0; i < 128; i += 1) if (!(i & 0x88) && board[i]) key ^= NAMES[board[i] + 6][i];
    key ^= RIGHTS[rights] ^ (passed >= 0 ? PASSED[passed] : 0);
  };
  stamp();

  // Can `by` take what stands at `at`?
  function hit(at, by) {
    for (const d of by > 0 ? [17, 15] : [-17, -15]) if (!((at + d) & 0x88) && board[at + d] === P * by) return true;
    for (const d of STEPS[N]) if (!((at + d) & 0x88) && board[at + d] === N * by) return true;
    for (let n = 0; n < 8; n += 1) {
      const d = STEPS[Q][n];
      for (let i = at + d, far = 0; !(i & 0x88); i += d, far += 1) {
        const v = board[i] * by;
        if (!board[i]) continue;
        if (v === Q || (v === B && n < 4) || (v === R && n > 3) || (v === K && !far)) return true;
        break;
      }
    }
    return false;
  }
  const inCheck = (who = side) => hit(kings[who > 0 ? 0 : 1], -who);
  // Every move, also the ones that leave the king in danger: `play` refuses those.
  function moves(takes = false) {
    const list = [];
    for (let at = 0; at < 128; at += 1) {
      if (at & 0x88) {
        at += 7;
        continue;
      }
      const v = board[at] * side;
      if (v <= 0) continue;
      if (v === P) {
        const ahead = -16 * side,
          row = at >> 4,
          last = row === (side > 0 ? 1 : 6),
          put = (t, how = 0) => {
            if (last) for (const u of takes ? [Q] : [Q, N, R, B]) list.push(pack(at, t, u));
            else list.push(pack(at, t, 0, how));
          };
        if (!board[at + ahead] && (!takes || last)) {
          put(at + ahead);
          if (!takes && row === (side > 0 ? 6 : 1) && !board[at + ahead * 2]) put(at + ahead * 2, DOUBLE);
        }
        for (const d of [ahead - 1, ahead + 1]) {
          const t = at + d;
          if (t & 0x88) continue;
          if (board[t] * side < 0) put(t);
          else if (t === passed) list.push(pack(at, t, 0, EP));
        }
        continue;
      }
      const far = v === B || v === R || v === Q;
      for (const d of STEPS[v]) {
        for (let t = at + d; !(t & 0x88); t += d) {
          if (!board[t]) {
            if (!takes) list.push(pack(at, t));
          } else {
            if (board[t] * side < 0) list.push(pack(at, t));
            break;
          }
          if (!far) break;
        }
      }
      if (v === K && !takes) {
        const [short, long] = side > 0 ? [1, 2] : [4, 8];
        if (rights & short && !board[at + 1] && !board[at + 2] && !hit(at, -side) && !hit(at + 1, -side))
          list.push(pack(at, at + 2, 0, CASTLE));
        if (rights & long && !board[at - 1] && !board[at - 2] && !board[at - 3] && !hit(at, -side) && !hit(at - 1, -side))
          list.push(pack(at, at - 2, 0, CASTLE));
      }
    }
    return list;
  }
  const lose = { 112: 2, 119: 1, 116: 3, 0: 8, 7: 4, 4: 12 }; // a king or rook that moves, or is taken: no castling there
  function play(m) {
    const f = from(m),
      t = to(m),
      piece = board[f],
      how = kind(m),
      spot = how === EP ? t + 16 * side : t,
      gone = board[spot];
    past.push([m, piece, gone, rights, passed, key, spot]);
    if (gone) {
      key ^= NAMES[gone + 6][spot];
      board[spot] = 0;
    }
    board[f] = 0;
    board[t] = up(m) ? up(m) * side : piece;
    key ^= NAMES[piece + 6][f] ^ NAMES[board[t] + 6][t];
    if (how === CASTLE) {
      const [a, b] = t > f ? [t + 1, t - 1] : [t - 2, t + 1],
        rook = board[a];
      board[a] = 0;
      board[b] = rook;
      key ^= NAMES[rook + 6][a] ^ NAMES[rook + 6][b];
    }
    if (piece * side === K) kings[side > 0 ? 0 : 1] = t;
    key ^= RIGHTS[rights] ^ (passed >= 0 ? PASSED[passed] : 0);
    rights &= ~((lose[f] ?? 0) | (lose[t] ?? 0));
    passed = how === DOUBLE ? (f + t) / 2 : -1;
    key ^= RIGHTS[rights] ^ (passed >= 0 ? PASSED[passed] : 0) ^ TURN;
    side = -side;
    if (!hit(kings[side < 0 ? 0 : 1], side)) return true;
    back();
    return false;
  }
  function back() {
    const [m, piece, gone, r, p, k0, spot] = past.pop(),
      f = from(m),
      t = to(m);
    side = -side;
    board[t] = 0;
    board[f] = piece;
    if (gone) board[spot] = gone;
    if (kind(m) === CASTLE) {
      const [a, b] = t > f ? [t + 1, t - 1] : [t - 2, t + 1];
      board[a] = board[b];
      board[b] = 0;
    }
    if (piece * side === K) kings[side > 0 ? 0 : 1] = f;
    rights = r;
    passed = p;
    key = k0;
  }
  // How good the board is for whoever is to move.
  function worth() {
    let sum = 0,
      men = 0;
    const bishops = [0, 0],
      files = [new Int8Array(10), new Int8Array(10)];
    for (let i = 0; i < 128; i += 1) {
      if (i & 0x88) {
        i += 7;
        continue;
      }
      const v = board[i];
      if (!v) continue;
      const type = Math.abs(v),
        s = v > 0 ? 1 : -1;
      if (type !== P && type !== K) men += VALUE[type];
      if (type === B) bishops[s > 0 ? 0 : 1] += 1;
      if (type === P) files[s > 0 ? 0 : 1][(i & 7) + 1] += 1;
      if (type === K) continue;
      const row = s > 0 ? i >> 4 : 7 - (i >> 4);
      sum += s * (VALUE[type] + LIKES[type][row * 8 + (i & 7)]);
    }
    const end = men < 2600;
    for (const s of [1, -1]) {
      const n = s > 0 ? 0 : 1,
        at = kings[n],
        place = (s > 0 ? at >> 4 : 7 - (at >> 4)) * 8 + (at & 7);
      sum += s * (end ? KING_END[place] : LIKES[K][place]);
      if (bishops[n] > 1) sum += s * 28;
      for (let x = 1; x < 9; x += 1) {
        const many = files[n][x];
        if (many > 1) sum -= s * 14 * (many - 1);
        if (many && !files[n][x - 1] && !files[n][x + 1]) sum -= s * 11;
      }
    }
    return sum * side;
  }

  // ---- thinking ahead ------------------------------------------------------------------------
  let nodes = 0,
    until = Infinity,
    most = Infinity,
    stop = false;
  const known = new Map(),
    quiet = new Int32Array(128 * 128),
    killers = [];
  const clock = () => globalThis.performance?.now?.() ?? Date.now();
  const tick = () => {
    nodes += 1;
    if (nodes >= most || (!(nodes & 511) && clock() > until)) stop = true;
    return stop;
  };
  const rank = (list, first, ply) =>
    list
      .map((m) => {
        const taken = Math.abs(board[to(m)]) || (kind(m) === EP ? P : 0);
        let v = quiet[from(m) * 128 + to(m)];
        if (taken) v = 1e8 + VALUE[taken] * 16 - Math.abs(board[from(m)]);
        if (up(m) === Q) v += 9e7;
        if (killers[ply]?.includes(m)) v += 1e7;
        return [m === first ? 1e9 : v, m];
      })
      .sort((a, b) => b[0] - a[0])
      .map(([, m]) => m);
  // Only what is being taken, until it is quiet: otherwise it would stop in the middle of a fight.
  function calm(low, high, deep = 0) {
    if (tick()) return 0;
    const now = worth();
    if (now >= high) return high;
    let best = Math.max(low, now);
    if (deep > 9) return best;
    for (const m of rank(moves(true), 0, 99)) {
      if (!up(m) && now + VALUE[Math.abs(board[to(m)])] + 180 < best) continue;
      if (!play(m)) continue;
      const v = -calm(-high, -best, deep + 1);
      back();
      if (stop) return 0;
      if (v >= high) return high;
      if (v > best) best = v;
    }
    return best;
  }
  function search(depth, low, high, ply) {
    if (ply && past.some((one, i) => one[5] === key && (past.length - i) % 2 === 0)) return 0;
    const check = inCheck();
    if (depth <= 0 && !check) return calm(low, high);
    if (tick()) return 0;
    const old = known.get(key);
    if (old && old.depth >= depth && ply) {
      if (old.how === 0 || (old.how > 0 ? old.v >= high : old.v <= low)) return old.v;
    }
    // If standing still is already good enough, this is not worth more time.
    if (depth >= 3 && !check && ply && worth() >= high && high < MATE - 200) {
      side = -side;
      const was = [passed, key];
      key ^= TURN ^ (passed >= 0 ? PASSED[passed] : 0);
      passed = -1;
      const v = -search(depth - 3, -high, -high + 1, ply + 1);
      side = -side;
      [passed, key] = was;
      if (stop) return 0;
      if (v >= high && !lonely()) return high;
    }
    let best = -Infinity,
      top = 0,
      tried = 0;
    const start = low;
    for (const m of rank(moves(), old?.m, ply)) {
      const loud = board[to(m)] || up(m);
      if (!play(m)) continue;
      tried += 1;
      const deep = depth - 1 + (check ? 1 : 0),
        less = tried > 4 && depth >= 3 && !loud && !check ? 1 : 0;
      let v = tried === 1 ? -search(deep, -high, -low, ply + 1) : -search(deep - less, -low - 1, -low, ply + 1);
      if (tried > 1 && v > low && (v < high || less)) v = -search(deep, -high, -low, ply + 1);
      back();
      if (stop) return 0;
      if (v > best) {
        best = v;
        top = m;
      }
      low = Math.max(low, v);
      if (low >= high) {
        if (!loud) {
          quiet[from(m) * 128 + to(m)] += depth * depth;
          killers[ply] = [m, killers[ply]?.[0]];
        }
        break;
      }
    }
    if (!tried) return check ? -MATE + ply : 0;
    if (known.size > 300000) known.clear();
    known.set(key, { depth, v: best, m: top, how: best >= high ? 1 : best <= start ? -1 : 0 });
    return best;
  }
  // Only a king and pawns left: there standing still can be the best that there is.
  const lonely = () => {
    for (let i = 0; i < 128; i += 1) if (!(i & 0x88) && board[i] * side > P && board[i] * side < K) return false;
    return true;
  };
  const words = (m) => ({ from: nameOf(from(m)), to: nameOf(to(m)), ...(up(m) ? { promotion: LETTERS[up(m)] } : {}) });
  const legal = () =>
    moves().filter((m) => {
      if (!play(m)) return false;
      back();
      return true;
    });
  return {
    legal: () => legal().map(words),
    inCheck: () => inCheck(),
    worth,
    count(depth) {
      if (!depth) return 1;
      let sum = 0;
      for (const m of moves())
        if (play(m)) {
          sum += this.count(depth - 1);
          back();
        }
      return sum;
    },
    // Every move with how good it is, the best one first. `seen`: boards that have been there, which nobody wants again.
    think({ depth = 4, ms = 1000, maxNodes = Infinity, seen = [] } = {}) {
      let list = legal().map((m) => ({ m, v: 0 })),
        done = 0;
      nodes = 0;
      stop = false;
      until = clock() + ms;
      most = maxNodes;
      const old = new Set(seen);
      for (let d = 1; d <= depth && list.length; d += 1) {
        const next = [];
        let low = -Infinity;
        for (const { m } of list) {
          play(m);
          // The first few are looked at fully, so that they can be compared.
          const wide = next.length < 3 ? -Infinity : low - 60;
          let v = -search(d - 1, -Infinity, -wide, 1);
          if (old.has(key)) v = Math.min(v, 0);
          back();
          if (stop) break;
          next.push({ m, v });
          low = Math.max(low, v);
        }
        if (stop) {
          // What was seen of the next step only counts when the best one so far is among it.
          if (next.length > 1) {
            const seenNow = new Set(next.map(({ m }) => m));
            list = [...next.sort((a, b) => b.v - a.v), ...list.filter(({ m }) => !seenNow.has(m))];
          }
          break;
        }
        list = next.sort((a, b) => b.v - a.v);
        done = d;
        if (Math.abs(list[0].v) > MATE - 100) break;
      }
      return { moves: list.map(({ m, v }) => ({ ...words(m), score: v })), depth: done, nodes };
    },
    key: () => key,
  };
}
export const isMate = (score) => score > MATE - 200;
// The names of the boards in a list of FENs, for `seen`.
export const keysOf = (fens) => fens.map((fen) => createEngine(fen).key());

// Five players, from one who only plays to one who thinks hard. `slip`: how much worse a move may be, and how often.
export const LEVELS = Object.freeze([
  { id: 'easy', depth: 1, ms: 200, slip: 260, often: 0.75 },
  { id: 'light', depth: 2, ms: 300, slip: 140, often: 0.5 },
  { id: 'medium', depth: 3, ms: 600, slip: 60, often: 0.35 },
  { id: 'hard', depth: 5, ms: 1200, slip: 12, often: 0.3 },
  { id: 'expert', depth: 12, ms: 2600, slip: 0, often: 0 },
]);
export function chooseMove(fen, level = 2, { random = Math.random, seen = [], ms } = {}) {
  const one = LEVELS[Math.min(LEVELS.length - 1, Math.max(0, level))],
    { moves, depth, nodes } = createEngine(fen).think({ depth: one.depth, ms: ms ?? one.ms, seen });
  if (!moves.length) return null;
  const near = moves.filter(({ score }) => score >= moves[0].score - one.slip),
    pick = one.slip && !isMate(moves[0].score) && random() < one.often ? near[Math.floor(random() * near.length)] : moves[0];
  return { ...pick, best: moves[0], depth, nodes };
}
