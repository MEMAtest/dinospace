import { STOP_PIC } from './carWords.js';
import { tyrePic } from './signArt.js';

// The small picture of a stop. The wheel is painted here, because not every tablet has a picture of one.
export default function StopPic({ id }) {
  if (id !== 'tyres') return STOP_PIC[id] ?? null;
  return <img className="br-bridge" src={tyrePic()} alt="" draggable={false} />;
}
