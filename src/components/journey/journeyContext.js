import { createContext } from 'react';

// Filled while a child is inside one stop of a journey: { title, open }.
export const JourneyContext = createContext(null);
