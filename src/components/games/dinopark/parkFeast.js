import { Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { createDino } from '../dinos/dinoActor.js';
import { clamp, smooth } from '../dinos/stage.js';
import { buildFood, makePatch } from './parkFood.js';

const GRAB = 2.3, // how near he must ride to pick something up
  EVERY = 0.55; // seconds between two pieces, so each one can be counted aloud

// Three places with food, somebody hungry, and the pile he carries.
export function makeFeast(stage, places, table) {
  const { k, solid, glow, scene, burst } = stage,
    floaters = {};
  for (const food of ['plants', 'meat', 'fish']) {
    const g = bake(buildFood(k, food), solid, glow);
    g.scale.setScalar(2.9);
    g.visible = false;
    scene.add(g);
    floaters[food] = g;
  }
  let guest = null,
    patches = [],
    pile = [],
    flying = [],
    cap = 99,
    need = 1,
    last = 0,
    sent = -9;
  const v = new Vector3();
  const mouth = () => {
    guest.body.updateMatrixWorld(true);
    return new Vector3(1.25, 1.9, 0).applyMatrix4(guest.body.matrixWorld);
  };
  const fly = (bit, to, time, high = 3) =>
    new Promise((done) => {
      flying.push({ bit, from: bit.g.position.clone(), to, t: 0, time: stage.reduced ? time * 0.6 : time, high, done });
    });
  const homeward = (bit) => {
    bit.state = 'fly';
    return fly(bit, bit.home, 0.8, 4).then(() => {
      bit.state = 'home';
    });
  };
  function clear() {
    guest?.leave();
    guest = null;
    // The boys may leave in the middle of a meal: whoever waits for it must not wait for ever.
    flying.forEach(({ done }) => done());
    flying = [];
    pile = [];
    patches.forEach(({ g, bits }) =>
      [g, ...bits.map((bit) => bit.g)].forEach((one) => {
        one.traverse((m) => m.userData.baked && m.geometry.dispose());
        one.removeFromParent();
      }),
    );
    patches = [];
    Object.values(floaters).forEach((g) => {
      g.visible = false;
    });
  }
  return {
    clear,
    begin({ dino, foods, want, have }, most) {
      clear();
      cap = most;
      need = want - have;
      patches = foods.map((food, i) => makePatch(stage, food, ...places[i]));
      guest = createDino(stage, dino, { size: 1.05, seed: 9 });
      [guest.x, guest.z, guest.turn, guest.face, guest.wait] = [table[0], table[1], 2.2, 2.2, 999];
      scene.add(guest.body);
    },
    need: () => need,
    carried: () => pile.length,
    kind: () => pile[0]?.food ?? null,
    placeOf: (food) => {
      const one = patches.find((each) => each.food === food);
      return one ? [one.x, one.z] : null;
    },
    places: () =>
      patches.map(({ food, x, z, bits }) => ({
        food,
        x,
        z,
        bits: bits.filter((b) => b.state === 'home').map((b) => [b.g.position.x, b.g.position.z]),
      })),
    // After a meal he must ride away a little, or pick up something new.
    apart: (clock) => clock - sent > 0.6,
    // Picks up what he rides over. A new kind of food takes the place of the old one.
    pick(mount, clock) {
      if (clock - last < EVERY || pile.length >= Math.min(cap, 10)) return 0;
      const bit = patches
        .flatMap(({ bits }) => bits)
        .filter((one) => one.state === 'home')
        .map((one) => [Math.hypot(one.home.x - mount.x, one.home.z - mount.z), one])
        .sort((a, b) => a[0] - b[0])[0];
      if (!bit || bit[0] > GRAB + mount.big * 0.4) return 0;
      const [, one] = bit;
      if (pile.length && pile[0].food !== one.food) {
        pile.forEach(homeward);
        pile = [];
      }
      last = sent = clock;
      one.state = 'pile';
      one.lift = 0;
      pile.push(one);
      return pile.length;
    },
    async serve({ yuck, eaten }, _food, ate) {
      await new Promise((done) => setTimeout(done, 650)); // time to come and stand beside it
      if (!guest) return;
      const bits = pile;
      pile = [];
      for (let i = 0; i < (yuck ? 1 : eaten); i += 1) {
        const bit = bits[i];
        bit.state = 'fly';
        await fly(bit, mouth(), 0.42, 2.4);
        if (!guest) return;
        if (yuck) {
          guest.roar = 1;
          burst(mouth(), 8, { colours: ['#b6e36a', '#ffffff'], speed: 4 });
        } else {
          bit.state = 'gone';
          bit.g.visible = false;
          guest.eat = 0.6;
          burst(mouth(), 6, { colours: ['#ffd23c', '#8dff9e'], speed: 3 });
          ate(i + 1);
        }
      }
      sent = stage.clock();
      if (!yuck) need -= eaten;
      if (!yuck) guest.joy = 1.6;
      await Promise.all(bits.filter((bit) => bit.state !== 'gone').map(homeward));
    },
    tick(dt, clock, mount, [seatX, seatY]) {
      if (!guest) return;
      if (!guest.to) {
        const to = Math.atan2(-(mount.z - guest.z), mount.x - guest.x);
        guest.face = to;
      }
      guest.wait = 999;
      guest.tick(dt, clock);
      patches.forEach(({ food, x, z, bits }) => {
        const g = floaters[food];
        g.visible = Math.hypot(x - mount.x, z - mount.z) > 9.5;
        g.position.set(x, 5.4 + (stage.reduced ? 0 : Math.sin(clock * 2 + x) * 0.35), z - 3.5);
        g.rotation.y = stage.reduced ? 0 : Math.sin(clock * 0.9 + x) * 0.5;
        bits.forEach((bit) => {
          if (bit.state === 'home')
            bit.g.position.copy(bit.home).setY(0.1 + (stage.reduced ? 0 : Math.abs(Math.sin(clock * 2 + bit.seed)) * 0.16));
        });
      });
      // The pile on his back, two and two.
      pile.forEach((bit, i) => {
        bit.lift = Math.min(1, bit.lift + dt * 4);
        const b = mount.big;
        v.set(seatX - 0.62 / b - (i % 2 ? 0.42 : 0) / b, seatY + (0.05 + Math.floor(i / 2) * 0.58) / b, (i % 2 ? 0.2 : -0.2) / b);
        v.applyMatrix4(mount.body.matrixWorld);
        bit.g.position.lerpVectors(bit.home, v, smooth(bit.lift));
        bit.g.position.y += Math.sin(bit.lift * Math.PI) * 1.6;
        bit.g.rotation.y = mount.turn;
      });
      flying = flying.filter((one) => {
        one.t = Math.min(1, one.t + dt / one.time);
        const e = clamp(one.t, 0, 1);
        one.bit.g.position.lerpVectors(one.from, one.to, e);
        one.bit.g.position.y += Math.sin(e * Math.PI) * one.high;
        one.bit.g.rotation.x = e * 6.28;
        if (e < 1) return true;
        one.done();
        return false;
      });
    },
  };
}
