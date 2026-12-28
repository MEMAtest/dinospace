import WritingDesk from './WritingDesk.jsx';
import './studio.css';
export const WritingDeskGame=({playerId,registerDirty,...gameProps})=><div className="studio-shell writing-focus-shell" data-board-focus=""><main><WritingDesk {...gameProps} player={playerId} registerDirty={registerDirty}/></main></div>;
