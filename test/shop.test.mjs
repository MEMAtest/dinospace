import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { COINS, MONEY, NOTES, bestCoin, countUp, coinsFor, dice, leftAsCoins, price, sum } from '../src/components/little/games/shop/money.js';
import { BIG_LEVELS, DECOR, GOODS, LITTLE_LEVELS, SHELF, SHOPS, earned, firstStock, hintLevel, learn, leftToPay, levelsFor, makeCustomer, newRound, nextStep, pay, PETS, hatFor, perDay, petFor, pricesFor, serve, slotsLeft, takeBack, treatsFor, wanted } from '../src/components/little/games/shop/shopPlan.js';
import { banked, buy, dayDone, newShop, readShop, validShop, writeShop } from '../src/components/little/games/shop/shopStore.js';
import { SAY, SHOP_LINES, TELL, THANKS, asks, goodName, poundsLine, POUNDS, sayTime } from '../src/components/little/games/shop/shopWords.js';
import { clipsFor } from '../src/data/speakOut.js';
import { SPOKEN_LINES } from '../src/data/spokenLines.js';

const memory = () => { const data = new Map(); return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }; };
const wholePence = (value) => Number.isSafeInteger(value) && value >= 0;
// Many customers at one level, in every shop and with every size of stock.
function* crowd(big, level, many) {
  for (let n = 0; n < many; n += 1) yield makeCustomer({ big, level, atLevel: n % 12, shop: SHOPS[n % SHOPS.length], stock: firstStock(big) + (n % (SHELF - firstStock(big) + 1)), day: 1 + (n % 60), served: n * 3 + (n % 7) });
}
const follow = (round) => { const step = nextStep(round); return step.good ? serve(round, step.good) : pay(round, step.coin); };
const finishWell = (start) => { let round = start, steps = 0; while (round.phase !== 'done') { const next = follow(round); assert.ok(next.ok, `the hint was refused: ${JSON.stringify(round)}`); round = next.round; steps += 1; assert.ok(steps < 60); } return round; };

test('money is whole pence and is written the British way', () => {
  assert.deepEqual([1, 20, 99, 100, 150, 205, 390].map(price), ['1p', '20p', '99p', '£1', '£1.50', '£2.05', '£3.90']);
  for (let pence = 1; pence <= 600; pence += 1) {
    assert.equal(sum(coinsFor(pence, COINS)), pence);
    const shown = leftAsCoins(pence);
    assert.equal(sum(shown), pence);
    assert.ok(shown.length <= 24, `${pence} shows ${shown.length}`);
  }
  assert.equal(coinsFor(3, [2, 5]), null);
  assert.equal(bestCoin(4, [5, 10]), 0);
});

test('every level offers coins that can always finish, whatever is paid first', () => {
  for (const { step, coins, low, high, give = [] } of BIG_LEVELS) {
    assert.equal(Math.min(...coins), step);
    for (const value of [...coins, ...give]) assert.ok(MONEY.includes(value) && value % step === 0);
    assert.ok(low % step === 0 && high % step === 0 && low < high && coins.length <= 5);
  }
});

test('the shelf has six different prices, cheap and dear, that stay all day', () => {
  for (let level = 0; level < BIG_LEVELS.length; level += 1) for (const shop of SHOPS) for (let day = 1; day <= 80; day += 1) {
    const prices = pricesFor(level, shop, day), { low, high, step } = BIG_LEVELS[level];
    assert.equal(new Set(prices).size, SHELF);
    assert.ok(prices.every((one) => wholePence(one) && one >= low && one <= high && one % step === 0));
    assert.deepEqual(pricesFor(level, shop, day), prices);
  }
});

test('thousands of Amari’s customers can always be paid, with the coins on offer', () => {
  for (let level = 0; level < BIG_LEVELS.length; level += 1) {
    const kinds = new Set();
    for (const customer of crowd(true, level, 2400)) {
      const { kind, wants, tags, total, target, coins } = customer;
      kinds.add(kind);
      assert.ok(wholePence(total) && total > 0 && wholePence(target) && Object.values(tags).every(wholePence));
      if (kind === 'pay') assert.equal(target, tags[wants[0]]);
      if (kind === 'add') { assert.notEqual(wants[0], wants[1]); assert.equal(target, tags[wants[0]] + tags[wants[1]]); }
      if (kind === 'change') { assert.equal(customer.given, total + target); assert.ok(target > 0 && target <= 500 && NOTES.includes(customer.given) && total === tags[wants[0]]); }
      if (['pay', 'add', 'change'].includes(kind)) assert.equal(sum(coinsFor(target, coins)), target);
      if (kind === 'cheaper') { const [a, b] = customer.options.map((name) => tags[name]); assert.notEqual(a, b); assert.equal(tags[wants[0]], Math.min(a, b)); assert.ok(coinsFor(total, coins)); }
      if (kind === 'afford') { const purse = sum(customer.money); assert.ok(customer.money.every((coin) => MONEY.includes(coin)) && customer.money.length <= 8, customer.money.join()); assert.ok(wanted(newRound(customer)).length); assert.ok(Object.values(tags).some((one) => one > purse)); }
      const done = finishWell(newRound(customer));
      assert.ok(wholePence(earned(done)) && earned(done) > 0);
    }
    assert.deepEqual([...kinds].sort(), [...new Set(BIG_LEVELS[level].kinds)].sort(), `level ${level + 1}`);
  }
});

test('every level opens with its own new idea', () => {
  for (let level = 0; level < BIG_LEVELS.length; level += 1) for (const shop of SHOPS) for (let stock = firstStock(true); stock <= SHELF; stock += 1) for (let day = 1; day < 40; day += 1) assert.equal(makeCustomer({ big: true, level, atLevel: 0, shop, stock, day, served: day * 5 }).kind, BIG_LEVELS[level].kinds[0]);
});

test('any muddle of right and wrong tries can still be finished, and hints grow', () => {
  const random = dice(99);
  for (const big of [true, false]) for (let level = 0; level < levelsFor(big).length; level += 1) for (const customer of crowd(big, level, 700)) {
    let round = newRound(customer);
    for (let i = 0; i < 14 && round.phase !== 'done'; i += 1) {
      const before = round, names = customer.tags ? Object.keys(customer.tags) : Object.values(GOODS).flat();
      const { round: after, ok } = round.phase === 'serve' ? serve(round, names[Math.floor(random() * names.length)]) : pay(round, customer.coins[Math.floor(random() * customer.coins.length)]);
      if (!ok) { assert.equal(after.wrong, before.wrong + 1); assert.deepEqual([after.bag, after.paid, after.phase], [before.bag, before.paid, before.phase]); if (before.stuck < 3) assert.equal(hintLevel(after), hintLevel(before) + 1); }
      if (after.phase === 'pay' && big) assert.ok(leftToPay(after) > 0 && leftToPay(after) <= customer.target);
      round = random() < 0.12 ? takeBack(after) : after;
    }
    const done = round.phase === 'done' ? round : finishWell(round);
    if (['pay', 'add', 'change'].includes(customer.kind)) assert.equal(sum(done.paid), customer.target);
    if (customer.kind === 'change') assert.equal(customer.total + sum(done.paid), customer.given);
    if (!big) assert.equal(done.paid.length, customer.wants.length);
  }
});

test('any right combination of coins counts', () => {
  const customer = { kind: 'pay', wants: ['apple'], tags: { apple: 10 }, coins: [1, 2, 5, 10], total: 10, target: 10 };
  for (const way of [[10], [5, 5], [2, 2, 1, 5], Array(10).fill(1), [5, 2, 2, 1]]) {
    let round = serve(newRound(customer), 'apple').round;
    way.forEach((coin, i) => { const next = pay(round, coin); assert.ok(next.ok); assert.equal(next.done, i === way.length - 1); round = next.round; });
    assert.equal(round.phase, 'done');
  }
  const round = pay(serve(newRound(customer), 'apple').round, 5).round;
  assert.equal(pay(round, 10).ok, false);
  assert.equal(leftToPay(takeBack(round)), 10);
});

test('Askia counts to five at most, one coin for each thing, with only things on the shelf', () => {
  const most = [0, 0, 0, 0, 0];
  for (let level = 0; level < LITTLE_LEVELS.length; level += 1) for (const customer of crowd(false, level, 1500)) {
    const { wants, slots, coins } = customer;
    assert.ok(wants.length >= 1 && wants.length <= 5 && new Set(wants).size === 1);
    assert.equal(slots.length, wants.length);
    assert.ok(new Set(slots).size === 1 && coins.includes(slots[0]) && coins.length <= 3);
    most[level] = Math.max(most[level], wants.length);
    const round = { ...newRound(customer), phase: 'pay' };
    assert.equal(slotsLeft(pay(round, slots[0]).round).length, slots.length - 1);
    for (const coin of coins.filter((one) => one !== slots[0])) assert.equal(pay(round, coin).ok, false);
  }
  assert.deepEqual(most, [1, 2, 3, 4, 5]);
});

test('customers take turns, ask for different things, and are the same after a reload', () => {
  for (const big of [true, false]) for (let stock = firstStock(big); stock <= SHELF; stock += 1) {
    let last = null;
    for (let served = 0; served < 200; served += 1) {
      const ask = { big, level: 0, atLevel: served, shop: 'toys', stock, day: 1 + Math.floor(served / 5), served }, customer = makeCustomer(ask);
      assert.deepEqual(makeCustomer(ask), customer);
      assert.ok(GOODS.toys.slice(0, stock).includes(customer.wants[0]));
      assert.notEqual(customer.wants[0], last); last = customer.wants[0];
      assert.notEqual(petFor(served), petFor(served + 1));
    }
  }
});

test('levels rise gently, fall kindly, and never leave the list', () => {
  for (const big of [true, false]) {
    let state = { level: 0, streak: 0, atLevel: 0 };
    for (let i = 0; i < 100; i += 1) state = learn(state, { wrong: 0, helped: false }, big);
    assert.equal(state.level, levelsFor(big).length - 1);
    for (let i = 0; i < 100; i += 1) state = learn(state, { wrong: 4, helped: false }, big);
    assert.equal(state.level, 0);
  }
  const start = { level: 2, streak: 0, atLevel: 0 }, well = { wrong: 0, helped: false };
  const after = (n) => { let state = start; for (let i = 0; i < n; i += 1) state = learn(state, well, true); return state.level; };
  assert.deepEqual([after(3), after(4), after(7), after(8)], [2, 3, 3, 4]);
  assert.equal(learn(start, { wrong: 5, helped: false }, true).level, 2);
  // Rounds the shop played by itself change nothing.
  let watched = start;
  for (let i = 0; i < 20; i += 1) watched = learn(watched, { wrong: 0, helped: true }, true);
  assert.deepEqual([watched.level, watched.streak], [2, 0]);
});

test('hundreds of days: three treats every evening, and every save is valid', () => {
  for (const big of [true, false]) for (let seed = 1; seed < 12; seed += 1) {
    const random = dice(seed);
    let save = newShop(big), counted = 0;
    for (let day = 1; day <= 120; day += 1) {
      while (!dayDone(save, big)) {
        const customer = makeCustomer({ big, level: save.level, atLevel: save.atLevel, shop: save.shop, stock: save.stock[save.shop], day: save.day, served: save.served }), total = earned(finishWell(newRound(customer)));
        counted += total;
        save = banked(save, { total, wrong: Math.floor(random() * 4), helped: random() < 0.1 }, big);
        assert.ok(validShop(save, big));
      }
      assert.equal(save.today, perDay(save.day, big));
      const treats = treatsFor(save);
      assert.equal(treats.length, 3);
      assert.equal(new Set(treats.map(({ type, id }) => type + id)).size, 3);
      save = buy(save, treats[Math.floor(random() * 3)], big);
      assert.ok(validShop(save, big), JSON.stringify(save));
      assert.deepEqual([save.today, save.taken, save.day], [0, 0, day + 1]);
    }
    assert.equal(save.till, counted);
    assert.deepEqual([...save.open].sort(), [...SHOPS].sort());
  }
  assert.equal(new Set(treatsFor(newShop(false)).map(({ type }) => type)).size, 3);
});

test('each child has their own save, and a damaged one becomes a fresh shop', () => {
  const storage = memory();
  let save = newShop(true);
  save = buy({ ...save, today: 3 }, { type: 'shop', id: 'space' }, true);
  writeShop('amari', save, storage);
  assert.deepEqual(readShop('amari', true, storage), save);
  assert.deepEqual(readShop('askia', false, storage), newShop(false));
  assert.ok(storage.getItem('amari_shop_v1'));
  const spoil = [
    (v) => { v.version = 2; }, (v) => { v.shop = 'bank'; }, (v) => { v.shop = 'dino'; }, (v) => { v.open = []; }, (v) => { v.open = ['space', 'fruit']; }, (v) => { v.open.push('space'); }, (v) => { v.open.push('toys'); },
    (v) => { v.stock.fruit = 0; }, (v) => { v.stock.fruit = 7; }, (v) => { v.stock.fruit = 4.5; }, (v) => { delete v.stock.space; }, (v) => { v.stock = null; }, (v) => { v.stock.toString = 3; },
    (v) => { v.decor.fruit = ['dragon']; }, (v) => { v.decor.fruit = ['plant', 'plant']; }, (v) => { v.decor.space = 'plant'; }, (v) => { v.paint.fruit = -1; }, (v) => { v.paint.fruit = 6; },
    (v) => { v.level = 10; }, (v) => { v.level = '1'; }, (v) => { v.streak = 4; }, (v) => { v.atLevel = -1; }, (v) => { v.served = null; }, (v) => { v.day = 0; }, (v) => { v.today = 6; }, (v) => { v.taken = 1.5; }, (v) => { v.till = -5; }, (v) => { v.till = 0.1; }, (v) => { delete v.till; }, (v) => { v.extra = true; },
  ];
  for (const harm of spoil) {
    const v = JSON.parse(JSON.stringify(save)); harm(v);
    storage.setItem('amari_shop_v1', JSON.stringify(v));
    assert.deepEqual(readShop('amari', true, storage), newShop(true), harm.toString());
  }
  for (const text of ['', 'oops', 'null', '[]', '7', '{', '{}']) { storage.setItem('amari_shop_v1', text); assert.deepEqual(readShop('amari', true, storage), newShop(true)); }
  const locked = { getItem() { throw Error('no'); }, setItem() { throw Error('no'); } };
  assert.deepEqual(readShop('amari', true, locked), newShop(true));
  assert.equal(writeShop('amari', save, locked), false);
  // Amari's later levels are not levels for Askia.
  assert.equal(validShop({ ...newShop(false), level: 7 }, false), false);
});

test('everything said is one short recorded line, and nothing is spoken that is not listed', () => {
  assert.equal(new Set(SHOP_LINES).size, SHOP_LINES.length);
  assert.ok(SHOP_LINES.length < 215, String(SHOP_LINES.length));
  for (const line of SHOP_LINES) { assert.ok(SPOKEN_LINES.includes(line)); assert.match(line, /^[A-Z].*[.!?]$/); assert.ok(line.split(/\s+/).length <= 17, line); assert.ok(line.replace(/[^a-z]/gi, '').length > 2); assert.ok(sayTime(line) < 6500); }
  const listed = (text) => (SHOP_LINES.includes(text) ? text : null);
  for (const big of [true, false]) for (let level = 0; level < levelsFor(big).length; level += 1) for (const customer of crowd(big, level, 400)) assert.ok(clipsFor(asks(customer), listed), asks(customer));
  for (const line of [...Object.values(SAY), ...THANKS]) assert.ok(SHOP_LINES.includes(line));
  assert.ok(Object.values(GOODS).flat().every((id) => goodName(id)) && DECOR.length === 6);
});

test('every button on the screen has a word, a picture and a line that says why', () => {
  const folder = new URL('../src/components/little/games/shop/', import.meta.url), screen = ['TheShop.jsx', 'ShopPay.jsx'].map((file) => readFileSync(new URL(file, folder), 'utf8')).join('\n');
  const used = [...screen.matchAll(/data-tell="([a-z]+)"/g)].map(([, id]) => id);
  for (const id of used) assert.ok(TELL[id], id);
  for (const id of Object.keys(TELL)) assert.ok(id === 'help' || used.includes(id), id);
  for (const { word, line } of Object.values(TELL)) assert.ok(!/\s/.test(word) && line.split(/\s+/).length >= 8, line);
});

test('Amari only ever sees shop prices in pounds, whole ones first', () => {
  BIG_LEVELS.forEach(({ low, step, kinds }, level) => {
    assert.ok(low >= 100 && kinds.includes('change'));
    if (level < 3) assert.equal(step, 100);
    if (level >= 3 && level < 6) assert.equal(step, 50);
    for (const customer of crowd(true, level, 300)) for (const tag of Object.values(customer.tags)) assert.match(price(tag), /^£/);
  });
  assert.deepEqual([...LITTLE_LEVELS.keys()].flatMap((level) => [...crowd(false, level, 60)].flatMap(({ coins }) => coins)).every((coin) => [50, 100, 200].includes(coin)), true);
});

test('counting up from the price lands on the note: £3.50, £4, £5', () => {
  assert.deepEqual(countUp(350, [50, 100]).map(({ from, to }) => [price(from), price(to)]), [['£3.50', '£4'], ['£4', '£5']]);
  for (const customer of crowd(true, 3, 400)) {
    if (customer.kind !== 'change') continue;
    const steps = countUp(customer.total, finishWell(newRound(customer)).paid);
    assert.equal(steps.at(-1).to, customer.given);
    steps.slice(1).forEach((step, i) => assert.equal(step.from, steps[i].to));
  }
});

test('pounds and halves are said out loud, and nothing odd is', () => {
  assert.equal(POUNDS.length, 20);
  assert.deepEqual([50, 100, 150, 200, 350, 1000].map(poundsLine), ['Fifty pence!', 'That is one pound!', 'One pound fifty!', 'Two pounds!', 'Three pounds fifty!', 'Ten pounds!']);
  assert.deepEqual([0, 5, 370, 1050, 1100].map(poundsLine), [null, null, null, null, null]);
});

test('a shop from before the new ones is kept, and the new shops can be opened', () => {
  // All five old shops were open. Nothing is lost, and the ice cream shop comes next.
  const open = ['fruit', 'toys', 'bakery', 'space', 'dino'], all = (v) => Object.fromEntries(open.map((id) => [id, v]));
  const old = { ...newShop(true), shop: 'dino', open, stock: all(6), decor: all(['plant']), paint: all(2), day: 9, served: 40, till: 9000 };
  const storage = memory(); writeShop('amari', old, storage);
  assert.deepEqual(readShop('amari', true, storage), old);
  assert.deepEqual(treatsFor(old).filter(({ type }) => type === 'shop').map(({ id }) => id)[0], 'ices');
  const next = buy(old, { type: 'shop', id: 'ices' }, true);
  assert.ok(validShop(next, true) && next.shop === 'ices' && next.stock.dino === 6);
});

test('all twelve animals come shopping, and not always with the same hat', () => {
  const who = new Set(), hats = new Set();
  for (let served = 0; served < 96; served += 1) { who.add(petFor(served)); hats.add(`${petFor(served)}${hatFor(served)}`); }
  assert.equal(who.size, PETS.length);
  assert.ok(hats.size > 40, String(hats.size));
});
