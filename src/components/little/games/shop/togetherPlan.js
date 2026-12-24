import { BIG_LEVELS, GOODS, LITTLE_COINS, LITTLE_LEVELS, newRound, pay, pricesFor } from './shopPlan.js';
import { sum } from './money.js';

// Two brothers, one shop. One is the shopkeeper and one the customer:
//   choose (customer) → find (shopkeeper) → pay (customer)
//   → change (shopkeeper, only when Amari is) → done (both).
// Nothing here is ever saved.
export const MOST = 3;
export const ROUND = 3;
export const other = (who) => (who === 'askia' ? 'amari' : 'askia');

// Each thing costs what suits the shopkeeper. Amari reads real prices at his
// own shop level. Askia has one coin on each thing, from the coins he knows.
export function priceList({ keeper, shop, stock, amari, askia }) {
  const names = GOODS[shop].slice(0, stock);
  if (keeper === 'amari') { const prices = pricesFor(amari.level, shop, amari.day); return Object.fromEntries(names.map((name, i) => [name, prices[i]])); }
  const coins = LITTLE_COINS.slice(0, LITTLE_LEVELS[askia.level].shapes);
  return Object.fromEntries(names.map((name, i) => [name, coins[i % coins.length]]));
}

// The notes Askia hands over: always a bit more than the price, so there is
// always change to find, and never more than five pounds of it.
export function notesFor(total) {
  const given = (Math.floor(total / 500) + 1) * 500, notes = Array(Math.floor(given / 1000)).fill(1000);
  return given % 1000 ? [...notes, 500] : notes;
}

export const newTurn = ({ keeper = 'amari', served = 0 } = {}) => ({ keeper, served, phase: 'choose', order: [], bag: [], round: null, stuck: 0 });
export const activeOf = ({ phase, keeper }) => (phase === 'done' ? null : phase === 'choose' || phase === 'pay' ? other(keeper) : keeper);

// ---- the customer asks --------------------------------------------------
export function choose(state, name) {
  if (state.phase !== 'choose' || state.order.length >= MOST) return state;
  const order = [...state.order, name];
  return { ...state, order, phase: order.length === MOST ? 'find' : 'choose' };
}
export const unchoose = (state, index) => (state.phase === 'choose' ? { ...state, order: state.order.filter((_, i) => i !== index) } : state);
export const ready = (state) => (state.phase === 'choose' && state.order.length ? { ...state, phase: 'find' } : state);

// ---- the shopkeeper finds it ---------------------------------------------
export function wantedNow({ order, bag }) {
  const left = [...order];
  for (const name of bag) left.splice(left.indexOf(name), 1);
  return left;
}
export const totalOf = (names, tags) => sum(names.map((name) => tags[name]));
export function scan(state, name, tags, coins) {
  if (state.phase !== 'find') return { state, ok: false, idle: true };
  if (!wantedNow(state).includes(name)) return { state: { ...state, stuck: state.stuck + 1 }, ok: false };
  const next = { ...state, stuck: 0, bag: [...state.bag, name] };
  if (wantedNow(next).length) return { state: next, ok: true };
  const total = totalOf(next.bag, tags);
  const customer = next.keeper === 'amari' ? { kind: 'match', slots: notesFor(total), coins: [500, 1000], total } : { kind: 'pay', total, target: total, coins };
  return { state: { ...next, phase: 'pay', round: { ...newRound(customer), phase: 'pay' } }, ok: true };
}
export const coinsForPay = ({ keeper }, amari) => (keeper === 'amari' ? BIG_LEVELS[amari.level].coins : [50, 100, 200]);

// ---- money, one coin or note at a time -----------------------------------
export function money(state, coin, amari) {
  if (!['pay', 'change'].includes(state.phase)) return { state, ok: false, idle: true };
  const { round, ok, done } = pay(state.round, coin);
  if (!ok) return { state: { ...state, round, stuck: state.stuck + 1 }, ok };
  const next = { ...state, round, stuck: 0 };
  if (!done) return { state: next, ok };
  if (state.phase === 'change' || state.keeper !== 'amari') return { state: { ...next, phase: 'done', served: state.served + 1 }, ok, done };
  // Amari checks what he was given, and counts up to the change.
  const { total, slots } = round.customer, given = sum(slots);
  const customer = { kind: 'change', total, given, money: slots, target: given - total, coins: coinsForPay(state, amari), wants: state.order };
  return { state: { ...next, phase: 'change', round: { ...newRound(customer), phase: 'pay' } }, ok, done };
}

export const nextTurn = (state, swap = false) => newTurn({ keeper: swap ? other(state.keeper) : state.keeper, served: state.served });
export const roundWon = ({ phase, served }) => phase === 'done' && served > 0 && served % ROUND === 0;
