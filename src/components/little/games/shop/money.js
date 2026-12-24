// Money in whole pence, always. Nothing here ever makes a fraction.
export const COINS = Object.freeze([1, 2, 5, 10, 20, 50, 100, 200]);
export const NOTES = Object.freeze([500, 1000]);
export const MONEY = Object.freeze([...COINS, ...NOTES]);
export const isNote = (value) => NOTES.includes(value);

export const sum = (coins) => coins.reduce((total, coin) => total + coin, 0);

// "£0", "7p", "85p", "£2", "£1.50".
export const price = (pence) => {
  if (!pence) return '£0';
  if (pence < 100) return `${pence}p`;
  const left = pence % 100;
  return `£${(pence - left) / 100}${left ? `.${String(left).padStart(2, '0')}` : ''}`;
};

// The biggest coin that still fits. Following it always reaches the end,
// because every coin in a purse is a multiple of the smallest one.
export const bestCoin = (left, coins) => coins.reduce((best, coin) => (coin <= left && coin > best ? coin : best), 0);

// The fewest coins that make an amount, or null when these coins cannot.
export const coinsFor = (pence, coins) => {
  const made = [];
  let left = pence;
  while (left > 0) {
    const coin = bestCoin(left, coins);
    if (!coin) return null;
    made.push(coin);
    left -= coin;
  }
  return made;
};

// How much is still needed, as a picture: one gold pound for each pound, then
// a fifty and the small change.
export const leftAsCoins = (pence) => (pence <= 20 ? Array(pence).fill(1) : coinsFor(pence, [1, 10, 50, 100]));

// Counting up from the price to the money handed over. Each step says where it
// started, which coin was added and where that lands: £3.50, 50p, £4.
export const countUp = (from, coins) => coins.map((coin, i) => { const start = from + sum(coins.slice(0, i)); return { from: start, coin, to: start + coin }; });

export const dice = (seed) => {
  let at = (Math.abs(Math.trunc(seed)) * 2654435761 + 1013904223) % 2147483647 || 1;
  const roll = () => { at = (at * 16807) % 2147483647; return at / 2147483647; };
  roll(); roll();
  return roll;
};
export const pick = (roll, list) => list[Math.floor(roll() * list.length)];
export const shuffled = (roll, list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) { const j = Math.floor(roll() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};
