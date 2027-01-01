// Reads a head that scripts/face-heads has sculpted: a line of words, then the numbers of every part.
import { BufferAttribute, BufferGeometry } from 'three';

export function readHead(buffer) {
  const long = new DataView(buffer).getUint32(0, true),
    words = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, long))),
    from = 4 + long,
    parts = words.parts.map(({ n, big, spots, normals, tint, coat, index, corners, ...one }) => {
      const shape = new BufferGeometry(),
        flat = new Int16Array(buffer, from + spots, n * 4),
        places = new Float32Array(n * 3);
      for (let i = 0; i < n; i += 1) for (let m = 0; m < 3; m += 1) places[i * 3 + m] = flat[i * 4 + m] * big;
      shape.setAttribute('position', new BufferAttribute(places, 3));
      // The way it faces, and how much of it goes down with the jaw.
      shape.setAttribute('facing', new BufferAttribute(new Int8Array(buffer, from + normals, n * 4), 4, true));
      // The colour is kept as its square root, and with it how much light gets there.
      shape.setAttribute('tint', new BufferAttribute(new Uint8Array(buffer, from + tint, n * 4), 4, true));
      // How the fur lies, and how long it is.
      shape.setAttribute('coat', new BufferAttribute(new Int8Array(buffer, from + coat, n * 4), 4, true));
      shape.setIndex(new BufferAttribute(new Uint16Array(buffer, from + index, corners), 1));
      shape.computeBoundingSphere();
      return { ...one, shape };
    });
  return { ...words, parts };
}
// The files lie with the face tracker, and the tablet keeps them through every update (public/sw.js).
export const headAddress = (id) => `/face/heads1/${id}.bin`;
// The file is packed small; the browser unpacks it.
export async function openHead(address) {
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(`${address} did not come`);
  return readHead(await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

let fetched = false;
// Brings all heads onto the tablet, one after another, while he is already playing. From then on everybody is there at
// once, also without the internet.
export async function keepHeads(ids) {
  if (fetched || navigator.connection?.saveData) return;
  fetched = true;
  for (const id of ids) {
    try {
      const answer = await fetch(headAddress(id), { priority: 'low' });
      if (!answer.ok) throw new Error(`${id} did not come`);
      await answer.arrayBuffer();
    } catch {
      fetched = false; // the next time, then
      return;
    }
  }
}
