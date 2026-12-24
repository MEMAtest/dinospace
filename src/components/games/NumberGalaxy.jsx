import ConsolidatedHub from '../shared/ConsolidatedHub.jsx';
import CountTheStars from './CountTheStars.jsx';
import MakeTen from './MakeTen.jsx';
import NumberLineJump from './NumberLineJump.jsx';
import AdditionAdventure from './AdditionAdventure.jsx';
import SubtractionStation from './SubtractionStation.jsx';

const MODES = [
  { id: 'counting', emoji: '⭐', title: 'Count the Stars', desc: 'Tap and count glowing stars across space!', component: CountTheStars },
  { id: 'make10', emoji: '🔟', title: 'Make 10', desc: 'Fill the rings to make ten!', component: MakeTen },
  { id: 'numberline', emoji: '🐸', title: 'Number Line Jump', desc: 'Hop along the line to reach the answer!', component: NumberLineJump },
  { id: 'addition', emoji: '➕', title: 'Addition Adventure', desc: 'Add numbers together to power up!', component: AdditionAdventure },
  { id: 'subtraction', emoji: '➖', title: 'Subtraction Station', desc: 'Take away and count what is left!', component: SubtractionStation },
];

export default function NumberGalaxy(props) {
  return (
    <ConsolidatedHub
      title="🚀 Number Galaxy"
      subtitle="Travel from planet to planet and master numbers!"
      gradient="from-orange-500 via-amber-500 to-indigo-600"
      modes={MODES}
      props={props}
    />
  );
}
