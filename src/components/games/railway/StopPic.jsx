import { bridgePic } from './bridgePic.js';
import { STOP_PIC } from './railWords.js';

// The small picture of a stop. The bridge has one of our own, because the usual one is a dark photo of the night.
export default function StopPic({ id }) {
  if (id !== 'bridge') return STOP_PIC[id] ?? null;
  return <img className="br-bridge" src={bridgePic()} alt="" draggable={false} />;
}
