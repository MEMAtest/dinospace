import ConsolidatedHub from '../../shared/ConsolidatedHub.jsx';
import RescueStreet from './RescueStreet.jsx';
import FireRescue from './FireRescue.jsx';
import LadderRescue from './LadderRescue.jsx';

const MODES = [
  { id: 'rescuestreet', emoji: '🚒', title: 'Rescue Street', desc: 'Drive the fire engine down the street and help everyone!', component: RescueStreet },
  { id: 'firerescue', emoji: '🔥', title: 'Fire Hose Spray', desc: 'Aim the water hose to put out the flames!', component: FireRescue },
  { id: 'ladder', emoji: '🪜', title: 'Ladder Rescue', desc: 'Count the floors and lift the ladder to save the animals!', component: LadderRescue },
];

export default function RescueHQ(props) {
  return (
    <ConsolidatedHub
      title="🚒 Rescue HQ"
      subtitle="Drive, spray flames, and climb ladders to save the animals!"
      gradient="from-red-500 via-orange-500 to-amber-500"
      modes={MODES}
      props={props}
    />
  );
}
