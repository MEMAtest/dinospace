// How a crossword is read: its words, across and down, and their numbers. No pictures here.
export const sideOf = (grid) => Math.sqrt(grid.length);
// Every word of three letters or more: { way: 'across' | 'down', n: its number, cells, word }.
export function slotsOf(grid) {
  const N = sideOf(grid),
    out = [];
  let n = 0;
  for (let i = 0; i < grid.length; i += 1) {
    if (grid[i] === '.') continue;
    const [r, c] = [Math.floor(i / N), i % N],
      run = (step, room) => {
        const cells = [i];
        while (cells.length < room && grid[i + step * cells.length] !== '.') cells.push(i + step * cells.length);
        return cells;
      },
      across = c && grid[i - 1] !== '.' ? [] : run(1, N - c),
      down = r && grid[i - N] !== '.' ? [] : run(N, N - r),
      ways = [
        ['across', across],
        ['down', down],
      ].filter(([, cells]) => cells.length > 2);
    if (!ways.length) continue;
    n += 1;
    ways.forEach(([way, cells]) => out.push({ way, n, cells, word: cells.map((j) => grid[j]).join('') }));
  }
  return out;
}
