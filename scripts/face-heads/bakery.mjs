// Turns sculpted parts into a data file that a game can load: points, ways and colours in small numbers.
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

// Of every point: where it is (3 x 16 bits), how it faces and its colour with the soft shadow in it (6 x 8 bits).
// `turned`: made looking towards +z, used looking towards +x. `reach` is the furthest point, in the sizes of the game.
export function pack(parts, { size = 1, turned = false, reach = 2 } = {}) {
  const n = parts.reduce((sum, one) => sum + one.light.length, 0),
    spots = new Int16Array(n * 3),
    ways = new Int8Array(n * 3),
    tones = new Uint8Array(n * 3),
    index = [],
    zones = [],
    fine = 32000 / reach;
  let at = 0;
  for (const one of parts) {
    for (let i = 0; i < one.light.length; i += 1) {
      const three = (list) =>
          turned ? [list[i * 3 + 2], list[i * 3 + 1], -list[i * 3]] : [list[i * 3], list[i * 3 + 1], list[i * 3 + 2]],
        soft = 0.55 + 0.45 * one.light[i];
      three(one.spots).forEach((v, m) => (spots[(at + i) * 3 + m] = Math.round(v * size * fine)));
      three(one.normals).forEach((v, m) => (ways[(at + i) * 3 + m] = Math.round(v * 127)));
      for (let m = 0; m < 3; m += 1) tones[(at + i) * 3 + m] = Math.round(Math.sqrt(one.colours[i * 3 + m] * soft) * 255);
    }
    for (const v of one.index) index.push(v + at);
    if (one.zone) zones.push([one.zone, at, one.light.length]);
    at += one.light.length;
  }
  if (n > 65535) throw new Error('too many points for one shape');
  const text = (array) => Buffer.from(array.buffer, array.byteOffset, array.byteLength).toString('base64');
  return {
    n,
    fine,
    zones,
    corners: index.length,
    spots: text(spots),
    ways: text(ways),
    tones: text(tones),
    index: text(Uint16Array.from(index)),
  };
}
// `node bake.mjs torso leg` makes only those again. Three at work at once.
export async function bakery(jobs, me, file) {
  if (!isMainThread) {
    for (const name of workerData) parentPort.postMessage([name, jobs[name]()]);
    return;
  }
  const old = existsSync(file) ? (await import(`${file.href}?${Date.now()}`)).SHAPES : {},
    wanted = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(jobs),
    made = {},
    hands = [0, 1, 2].map((n) => wanted.filter((_, i) => i % 3 === n)).filter((list) => list.length);
  await Promise.all(
    hands.map(
      (list) =>
        new Promise((done, no) => {
          const one = new Worker(new URL(me), { workerData: list });
          one.on('message', ([name, shape]) => {
            made[name] = shape;
            console.log(name, shape.n ?? '', shape.n ? `points ${shape.corners / 3} corners` : '');
          });
          one.on('error', no);
          one.on('exit', done);
        }),
    ),
  );
  const all = Object.fromEntries(
      Object.keys(jobs).flatMap((name) => ((made[name] ?? old[name]) ? [[name, made[name] ?? old[name]]] : [])),
    ),
    code = `// Made by a script in scripts/. Do not change it by hand.\nexport const SHAPES = ${JSON.stringify(all)};\n`;
  await writeFile(file, code);
  console.log(Math.round(code.length / 1024), 'KB');
}
