import ConsolidatedHub from '../shared/ConsolidatedHub.jsx';
import ShadowMatch from '../little/games/ShadowMatch.jsx';
import DinoDetective from './DinoDetective.jsx';
import DinosaurDiscovery from '../little/games/DinosaurDiscovery.jsx';

const MODES = [
  { id: 'shadowmatch', emoji: '🦕', title: 'Stage 1: Shadow Match', desc: 'Spot which dinosaur matches each mystery shadow!', component: ShadowMatch },
  { id: 'dino', emoji: '🔍', title: 'Stage 2: Dino Detective', desc: 'Follow footprints and field clues to find hidden dinosaurs!', component: DinoDetective },
  { id: 'dinodiscovery', emoji: '🌋', title: 'Stage 3: 3D Dino World', desc: 'Explore Land, Sea & Sky and feed 3D dinosaurs!', component: DinosaurDiscovery },
];

export default function DinoExpedition(props) {
  return (
    <ConsolidatedHub
      title="🦕 Dino Expedition"
      subtitle="Follow the 3-stage Dinosaur Ranger adventure!"
      gradient="from-emerald-500 via-green-600 to-teal-700"
      modes={MODES}
      props={props}
    />
  );
}
