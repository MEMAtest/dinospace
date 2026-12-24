import AdventureStart from '../shared/AdventureStart.jsx';

const collections = [
  { id: 'dinojigsaw', name: 'Dino Jigsaw', detail: 'Build a dinosaur', icon: '/art/catalog-v3/game-dinojigsaw.webp' },
  { id: 'puzzle', name: 'Puzzle Pop', detail: 'Explore new places', icon: '/art/catalog-v3/game-puzzle.webp' },
];

export default function PuzzleStudio({ onLaunchGame, ...props }) {
  return <AdventureStart title="Puzzle Studio" choices={collections}
    onSelect={id => onLaunchGame(id, { replace: true })} {...props} />;
}
