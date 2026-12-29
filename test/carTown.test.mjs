import test from 'node:test';
import assert from 'node:assert/strict';
import * as STREETS from '../src/components/games/cartown/streets.js';
import * as PLAN from '../src/components/games/cartown/carPlan.js';
import * as WORDS from '../src/components/games/cartown/carWords.js';
import { FUEL, KINDS, SIZE, TOWS } from '../src/components/games/cartown/cars.js';
import { makeDriver } from '../src/components/games/cartown/driver.js';
import { makeTraffic } from '../src/components/games/cartown/traffic.js';
import * as JOB from '../src/components/games/cartown/jobs/jobPlan.js';
import { JOB_LINES, JOB_SAY } from '../src/components/games/cartown/jobs/jobWords.js';
import { SPOKEN_LINES } from '../src/data/spokenLines.js';

test('the car finds the way from every stop to every other stop', () => {
  for (const from of STREETS.STOPS)
    for (const dir of [1, -1])
      for (const to of STREETS.STOPS) {
        const way = STREETS.routeTo(STREETS.startAt(from, dir), to.id);
        assert.ok(way && way.far >= 0 && way.far < 400, `${from.id} to ${to.id}`);
      }
});

test('at every crossing there is a way on, and it is joined to the street before', () => {
  for (const leg of Object.values(STREETS.LEGS)) {
    const next = leg.kind === 'turn' ? [] : STREETS.choices(leg.id);
    if (leg.kind !== 'turn') assert.ok(next.length > 0, leg.id);
    for (const { lane } of next) assert.ok(STREETS.LEGS[lane], `${leg.id} to ${lane}`);
  }
});

test('the other cars never bump into each other and never get stuck', () => {
  const traffic = makeTraffic({ many: 9 }),
    still = {};
  for (let i = 0; i < 60 * 240; i += 1) {
    traffic.tick(1 / 60);
    if (i % 12) continue;
    const cars = traffic.cars(),
      spots = cars.map((one) => STREETS.behind(one, 1.6));
    spots.forEach((a, n) =>
      spots
        .slice(n + 1)
        .forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2.2, `two cars in one place after ${i / 60} s`)),
    );
    for (const { i: id, speed } of cars) {
      still[id] = speed < 0.05 ? (still[id] ?? 0) + 0.2 : 0;
      assert.ok(still[id] < 30, `car ${id} waits for ever`);
    }
  }
});

// Presses, stops and changes his mind like a child, with short cars and with long ones that pull something.
function driveAbout(seed, minutes, look) {
  let dice = seed * 7919 + 3;
  const roll = (n) => {
      dice = (dice * 1103515245 + 12345) % 2147483648;
      return Math.floor((dice / 2147483648) * n);
    },
    dt = 1 / 30,
    traffic = makeTraffic({ many: seed % 3 ? 9 : 6 }),
    me = makeDriver(traffic);
  me.size([3, 3.3, 6.5, 8.7, 8.3][seed % 5], 16);
  me.fast(seed % 2 === 1);
  for (let i = 0; i < minutes * 1800; i += 1) {
    if (me.going) {
      if (!roll(1500)) me.go(false);
    } else if (me.held ? me.held.free && !roll(20) : !roll(40)) me.go(true);
    if (!roll(500)) me.aim(roll(3) ? STREETS.STOPS[roll(10)].id : null);
    const ways = me.fork();
    if (ways && !roll(60)) me.choose(ways[roll(ways.length)].lane);
    me.tick(dt);
    look(me, traffic, i, dt);
  }
}
test('his car never gets stuck, never jumps and never stands in another car', () => {
  for (let seed = 1; seed < 31; seed += 1) {
    let still = 0,
      was = null,
      stops = 0,
      at = null;
    driveAbout(seed, 5, (me, traffic, i, dt) => {
      still = me.going && me.speed < 0.03 ? still + dt : 0;
      assert.ok(still < 30, `seed ${seed}: stuck on ${me.way.trail[0]} at ${me.way.s}`);
      const { x, z } = STREETS.behind(me.way, 1, me.zone, 0, {});
      if (was) assert.ok(Math.hypot(x - was.x, z - was.z) < 1.3, `seed ${seed}: a jump on ${me.way.trail[0]}`);
      was = { x, z };
      if (me.at !== at && me.at) stops += 1;
      ({ at } = me);
      if (i % 15) return;
      const mine = STREETS.behind(me.way, 1.2, me.zone, 0, {});
      for (const car of traffic.cars()) {
        const it = STREETS.behind(car, 1.6, null, 0, {});
        assert.ok(Math.hypot(mine.x - it.x, mine.z - it.z) > 1.5, `seed ${seed}: in another car on ${me.way.trail[0]}`);
      }
    });
    assert.ok(stops > 4, `seed ${seed}: only ${stops} stops`);
  }
});
test('it never drives by itself, and a goal is always reached', () => {
  const me = makeDriver(makeTraffic({ many: 9 })),
    start = me.way.s;
  for (let i = 0; i < 3000; i += 1) me.tick(1 / 30);
  assert.equal(me.way.s, start);
  for (const { id } of STREETS.STOPS.slice(1)) {
    me.aim(id);
    me.go(true);
    for (let i = 0; i < 30 * 240 && me.at !== id; i += 1) {
      if (!me.going && me.held?.free) me.go(true);
      me.tick(1 / 30);
    }
    assert.equal(me.at, id);
  }
});

test('stamps and cars are kept, and nonsense is mended', () => {
  let save = PLAN.newTown();
  for (const { id, job } of STREETS.STOPS) {
    save = PLAN.arrive(save, id).save;
    if (job) save = PLAN.jobDone(save, id, 0).save;
  }
  assert.ok(PLAN.hasAll(save));
  assert.deepEqual(PLAN.mendTown(JSON.parse(JSON.stringify(save))), save);
  for (const bad of [
    null,
    3,
    'x',
    [],
    {},
    { car: { kind: 'plane', colour: 4, tow: 'moon' }, at: 'mars', gold: [1, 'fuel', 'fuel'] },
  ]) {
    const mended = PLAN.mendTown(bad);
    assert.ok(KINDS.includes(mended.car.kind));
    assert.ok(STREETS.stopOf(mended.at));
    assert.ok(mended.car.tow === null || TOWS.includes(mended.car.tow));
    assert.equal(new Set(mended.gold).size, mended.gold.length);
  }
});

test('every stop and every car has a name and something to hear', () => {
  for (const { id } of STREETS.STOPS) assert.ok(WORDS.STOP_NAME[id] && WORDS.STOP_SAY[id], id);
  for (const id of KINDS) assert.ok(WORDS.KIND_NAME[id] && WORDS.KIND_SAY[id] && SIZE[id] && FUEL[id], id);
  for (const id of TOWS) assert.ok(WORDS.TOW_NAME[id] && WORDS.TOW_SAY[id], id);
  for (const id of JOB.SIGNS) assert.ok(JOB_SAY[id], id);
  for (const line of [...WORDS.TOWN_LINES, ...JOB_LINES]) assert.ok(SPOKEN_LINES.includes(line), line);
});

const plans = function* (kind) {
  for (const little of [true, false])
    for (let level = 0; level < 3; level += 1)
      for (let seed = 1; seed < 25; seed += 1) yield [JOB.planJob(kind, { little, level, seed }), { little, level, seed }];
};
test('every activity has three rounds that are the same after a turn of the screen', () => {
  for (const kind of JOB.JOB_KINDS)
    for (const [plan, wish] of plans(kind)) {
      assert.equal(plan.rounds.length, JOB.ROUNDS, kind);
      assert.deepEqual(plan, JOB.planJob(kind, wish), kind);
    }
});

test('every activity can be solved', () => {
  for (const [{ rounds }] of plans('digger')) for (const one of rounds) assert.ok(JOB.canFill(one.want, one.scoops));
  for (const [{ rounds }] of plans('engine')) for (const one of rounds) assert.ok(one.need.every((id) => one.bench.includes(id)));
  for (const [{ rounds }] of plans('energy')) for (const one of rounds) assert.ok(one.pumps.includes(one.wants) && one.had < one.full && FUEL[one.car] === one.wants); // prettier-ignore
  for (const [{ rounds }] of plans('tyres')) for (const one of rounds) assert.ok(one.sizes.includes(one.size));
  for (const [{ rounds }] of plans('signs')) for (const one of rounds) assert.ok(one.cards.includes(one.right) && new Set(one.cards).size === one.cards.length); // prettier-ignore
  for (const [{ rounds }] of plans('ramp')) for (const one of rounds) assert.ok(one.high >= 1 && one.high <= one.most && one.start !== one.high); // prettier-ignore
  for (const [{ rounds }] of plans('bus'))
    rounds.forEach((one, i) => {
      assert.equal(one.now, one.had - one.off + one.up);
      assert.ok(one.now <= 10 && one.cards.includes(one.now) && new Set(one.cards).size === one.cards.length);
      if (i) assert.equal(one.had, rounds[i - 1].now, 'who is on the bus stays on the bus');
    });
});

test('his car can always get out of the car park', () => {
  for (const [{ rounds }] of plans('parking'))
    for (const { n, cars } of rounds) {
      const way = JOB.wayOut(n, cars);
      assert.ok(way?.length, 'there is a way');
      let now = cars;
      for (const i of way) now = JOB.slide(n, now, i);
      assert.ok(JOB.isOut(n, now));
    }
});
