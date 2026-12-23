import { BookOpen, Lightbulb, Map as MapIcon, Pause, Play, Settings, Undo2, Volume2, VolumeX } from 'lucide-react';
import './cue.css';

const ICONS = { options: Settings, hear: Volume2, hint: Lightbulb, undo: Undo2, lessons: BookOpen, map: MapIcon, mute: VolumeX, pause: Pause, go: Play };

// A tool button a child can use without reading. The words stay in the page
// for screen readers and switch users; the picture is what shows.
export default function Cue({ kind, children }) {
  const Icon = ICONS[kind];
  return <span className="cue" data-cue={kind}><Icon aria-hidden="true" strokeWidth={2.7} /><span className="cue-word">{children}</span></span>;
}
