import ConsolidatedHub from '../shared/ConsolidatedHub.jsx';
import PatternParade from './PatternParade.jsx';
import OddOneOut from './OddOneOut.jsx';
import SpotDifference from './SpotDifference.jsx';

const MODES = [
  { id: 'pattern', emoji: '🔷', title: 'Pattern Parade', desc: 'Spot the pattern and pick what comes next!', component: PatternParade },
  { id: 'oddoneout', emoji: '🔍', title: 'Odd One Out', desc: 'Find the one that does not belong!', component: OddOneOut },
  { id: 'spot', emoji: '👀', title: 'Spot the Difference', desc: 'Look closely and tap what changed!', component: SpotDifference },
];

export default function BrainArcade(props) {
  return (
    <ConsolidatedHub
      title="🧠 Brain Arcade"
      subtitle="Patterns, Odd One Out, and Spot the Difference!"
      gradient="from-emerald-500 via-teal-500 to-cyan-600"
      modes={MODES}
      props={props}
    />
  );
}
