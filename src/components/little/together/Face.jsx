import { artUrl } from '../littleArt.js';
import astronaut from '../../../assets/landing/amari-astronaut-robot.png';
import './together.css';

export const ART = Object.freeze({ askia: artUrl('askia-detective'), amari: astronaut });
export const NAMES = Object.freeze({ askia: 'Askia', amari: 'Amari' });

// A boy's face, close up, in a ring of his own colour.
const Face = ({ who, className = '' }) => <span className={`tg-face ${className}`} data-who={who} aria-hidden="true" style={{ backgroundImage: `url("${ART[who]}")` }} />;
export default Face;
