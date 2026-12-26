// Compact, data-first Year 1 curriculum catalogue. The quest shell can add
// modules here without adding another home-screen card for every topic.

const freeze = (value) => Object.freeze(value);

export const YEAR_ONE_JOURNEY = freeze([
  freeze({
    term: 'Autumn 1',
    unit: 'The Brain',
    areas: ['Science', 'PSHE'],
    outcome: 'Notice how learning, memory and healthy choices help the brain.',
    evidence: 'school_long_term_plan',
  }),
  freeze({
    term: 'Autumn 2',
    unit: 'Treasure Islands',
    areas: ['Geography', 'History', 'Science', 'DT'],
    outcome: 'Use maps, plans, keys and N/E/S/W; recognise human and physical features.',
    evidence: 'school_parent_letter',
  }),
  freeze({
    term: 'Spring 1',
    unit: 'A Day in the Life',
    areas: ['Geography', 'History', 'DT'],
    outcome: 'Describe a place and notice how everyday life changes over time.',
    evidence: 'school_parent_letter',
  }),
  freeze({
    term: 'Spring 2',
    unit: 'Time Travellers',
    areas: ['History', 'Science'],
    outcome: 'Order events and use photographs, objects and interviews as clues about the past.',
    evidence: 'school_parent_letter',
  }),
  freeze({
    term: 'Summer 1',
    unit: 'Green Fingers',
    areas: ['Science', 'Geography'],
    outcome: 'Name plant parts, observe growth and connect plants with weather and place.',
    evidence: 'school_parent_letter',
  }),
  freeze({
    term: 'Summer 2',
    unit: 'The Earth: Our Home',
    areas: ['Science', 'Geography'],
    outcome: 'Predict, observe and compare results; describe features using maps and globes.',
    evidence: 'school_long_term_plan',
  }),
]);

export const CONTINENTS = freeze([
  {
    id: 'africa',
    name: 'Africa',
    emoji: '🦒',
    position: { left: '49%', top: '47%' },
    colour: '#fb923c',
    examples: ['Kenya', 'Egypt'],
    clue: 'A continent with hot deserts, grasslands and many different animals.',
  },
  {
    id: 'antarctica',
    name: 'Antarctica',
    emoji: '🐧',
    position: { left: '51%', top: '83%' },
    colour: '#bfdbfe',
    examples: ['No countries'],
    clue: 'A very cold continent at the bottom of our map.',
  },
  {
    id: 'asia',
    name: 'Asia',
    emoji: '🐼',
    position: { left: '76%', top: '29%' },
    colour: '#a78bfa',
    examples: ['Japan', 'India'],
    clue: 'The largest continent, with countries such as Japan and India.',
  },
  {
    id: 'europe',
    name: 'Europe',
    emoji: '🏰',
    position: { left: '47%', top: '24%' },
    colour: '#60a5fa',
    examples: ['United Kingdom', 'France'],
    clue: 'A continent where we can find the United Kingdom and France.',
  },
  {
    id: 'north-america',
    name: 'North America',
    emoji: '🦅',
    position: { left: '19%', top: '27%' },
    colour: '#34d399',
    examples: ['Canada', 'Mexico'],
    clue: 'A continent that includes Canada, the United States and Mexico.',
  },
  {
    id: 'south-america',
    name: 'South America',
    emoji: '🦙',
    position: { left: '28%', top: '63%' },
    colour: '#f472b6',
    examples: ['Brazil', 'Peru'],
    clue: 'A continent that includes Brazil and the Amazon rainforest.',
  },
  {
    id: 'australia',
    name: 'Australia',
    emoji: '🦘',
    position: { left: '80%', top: '61%' },
    colour: '#facc15',
    examples: ['Australia'],
    clue: 'The continent of Australia. Oceania is a wider region that includes Australia, New Zealand and Pacific islands.',
  },
]);

export const OCEANS = freeze([
  {
    id: 'pacific',
    name: 'Pacific Ocean',
    emoji: '🌊',
    position: { left: '10%', top: '48%' },
    clue: 'The biggest ocean, between the Americas and Asia/Oceania.',
  },
  {
    id: 'atlantic',
    name: 'Atlantic Ocean',
    emoji: '🐋',
    position: { left: '38%', top: '43%' },
    clue: 'The ocean between the Americas and Europe/Africa.',
  },
  {
    id: 'indian',
    name: 'Indian Ocean',
    emoji: '🐚',
    position: { left: '65%', top: '50%' },
    clue: 'The ocean between Africa, Asia and Australia.',
  },
  {
    id: 'southern',
    name: 'Southern Ocean',
    emoji: '🧊',
    position: { left: '51%', top: '73%' },
    clue: 'The ocean that circles Antarctica.',
  },
  {
    id: 'arctic',
    name: 'Arctic Ocean',
    emoji: '🐻‍❄️',
    position: { left: '52%', top: '12%' },
    clue: 'The ocean around the North Pole.',
  },
]);

// The United Kingdom is made up of four countries. These seas are named in
// the England KS1 geography programme and are used here as simple location
// practice, not as a political-border map.
export const UK_SURROUNDING_SEAS = freeze([
  { id: 'atlantic-uk', name: 'Atlantic Ocean', clue: 'The Atlantic Ocean is west of the United Kingdom.' },
  { id: 'north-sea', name: 'North Sea', clue: 'The North Sea is east of Great Britain.' },
  { id: 'irish-sea', name: 'Irish Sea', clue: 'The Irish Sea lies between Great Britain and Ireland.' },
  { id: 'english-channel', name: 'English Channel', clue: 'The English Channel is south of England.' },
]);

const continentRounds = freeze([
  {
    id: 'continent-africa',
    type: 'continent',
    prompt: 'Find Africa on the map.',
    answer: 'africa',
    explanation: 'Africa is between the Atlantic and Indian Oceans. Kenya and Egypt are in Africa.',
  },
  {
    id: 'continent-asia',
    type: 'continent',
    prompt: 'Find Asia on the map.',
    answer: 'asia',
    explanation: 'Asia is the largest continent. Japan and India are in Asia.',
  },
  {
    id: 'continent-europe',
    type: 'continent',
    prompt: 'Find Europe on the map.',
    answer: 'europe',
    explanation: 'Europe is north of Africa. The United Kingdom and France are in Europe.',
  },
  {
    id: 'continent-americas',
    type: 'continent',
    prompt: 'Find North America on the map.',
    answer: 'north-america',
    explanation: 'Canada and Mexico are in North America.',
  },
  {
    id: 'continent-south',
    type: 'continent',
    prompt: 'Find South America on the map.',
    answer: 'south-america',
    explanation: 'Brazil and Peru are in South America.',
  },
  {
    id: 'continent-australia',
    type: 'continent',
    prompt: 'Find Australia on the map.',
    answer: 'australia',
    explanation:
      'Australia is the continent. Oceania is a wider region that includes Australia, New Zealand and Pacific islands.',
  },
  {
    id: 'continent-antarctica',
    type: 'continent',
    prompt: 'Find Antarctica on the map.',
    answer: 'antarctica',
    explanation: 'Antarctica is the cold continent at the bottom of the map. It has no countries.',
  },
]);

const oceanRounds = freeze([
  {
    id: 'ocean-pacific',
    type: 'ocean',
    prompt: 'Which ocean is the biggest?',
    answer: 'pacific',
    explanation: 'The Pacific Ocean is the biggest ocean.',
  },
  {
    id: 'ocean-arctic',
    type: 'ocean',
    prompt: 'Which ocean is around the North Pole?',
    answer: 'arctic',
    explanation: 'The Arctic Ocean is around the North Pole.',
  },
  {
    id: 'ocean-southern',
    type: 'ocean',
    prompt: 'Which ocean circles Antarctica?',
    answer: 'southern',
    explanation: 'The Southern Ocean circles Antarctica.',
  },
  {
    id: 'ocean-atlantic',
    type: 'ocean',
    prompt: 'Which ocean is between America and Africa?',
    answer: 'atlantic',
    explanation: 'The Atlantic Ocean sits between these continents.',
  },
  {
    id: 'ocean-indian',
    type: 'ocean',
    prompt: 'Which ocean is between Africa, Asia and Australia?',
    answer: 'indian',
    explanation: 'The Indian Ocean is between Africa, Asia and Australia.',
  },
]);

const countryRounds = freeze([
  {
    id: 'country-japan',
    type: 'country',
    prompt: 'Japan is in which continent?',
    answer: 'asia',
    explanation: 'Japan is an island country in Asia.',
  },
  {
    id: 'country-brazil',
    type: 'country',
    prompt: 'Brazil is in which continent?',
    answer: 'south-america',
    explanation: 'Brazil is a country in South America.',
  },
  {
    id: 'country-kenya',
    type: 'country',
    prompt: 'Kenya is in which continent?',
    answer: 'africa',
    explanation: 'Kenya is a country in Africa.',
  },
  {
    id: 'country-australia',
    type: 'country',
    prompt: 'Australia is on which continent?',
    answer: 'australia',
    explanation: 'Australia is the continent. Oceania is a wider region around it.',
  },
]);

const mapSkillRounds = freeze([
  {
    id: 'map-key-harbour',
    type: 'map-key',
    prompt: 'Which sign on the map shows the harbour?',
    options: [
      { id: 'harbour-symbol', label: 'A tiny anchor', emoji: '⚓' },
      { id: 'tree-symbol', label: 'A tree symbol', emoji: '🌳' },
      { id: 'school-symbol', label: 'A school symbol', emoji: '🏫' },
    ],
    answer: 'harbour-symbol',
    explanation: 'A map key explains symbols. An anchor can show a harbour.',
    wrongFeedback: 'A map key explains symbols. Look for the symbol that sailors use.',
  },
  {
    id: 'map-east',
    type: 'direction',
    prompt: 'Which way is east on our map?',
    options: [
      { id: 'east', label: 'Right →', emoji: '➡️' },
      { id: 'west', label: 'Left ←', emoji: '⬅️' },
      { id: 'south', label: 'Down ↓', emoji: '⬇️' },
    ],
    answer: 'east',
    explanation: 'With north at the top, east is to the right.',
    wrongFeedback: 'Check the north arrow: east is to the right when north is at the top.',
  },
  {
    id: 'map-physical',
    type: 'feature',
    prompt: 'Which one did nature make?',
    options: [
      { id: 'beach', label: 'Beach', emoji: '🏖️' },
      { id: 'school', label: 'School', emoji: '🏫' },
      { id: 'road', label: 'Road', emoji: '🛣️' },
    ],
    answer: 'beach',
    explanation: 'A beach is a natural physical feature. A school and road are human-made features.',
    wrongFeedback: 'Physical features are natural. A beach is made by nature; buildings and roads are human-made.',
  },
  {
    id: 'map-route-treasure',
    type: 'route',
    prompt: 'Take the boat to the treasure!',
    start: { row: 2, col: 0 },
    target: { row: 0, col: 2 },
    path: ['north', 'east', 'north', 'east'],
    blocked: ['2-1', '1-2', '0-0'],
    explanation: 'You followed north, east, north, east. A compass and map help us describe a route.',
    wrongFeedback: 'That way reaches water or leaves the map. Use the north arrow and follow the clear squares.',
  },
]);

const ukRounds = freeze([
  {
    id: 'uk-england-capital',
    type: 'uk-place',
    prompt: 'What is the capital city of England?',
    options: [
      { id: 'london', label: 'London', emoji: '🇬🇧' },
      { id: 'cardiff', label: 'Cardiff', emoji: '🗺️' },
      { id: 'edinburgh', label: 'Edinburgh', emoji: '🏰' },
    ],
    answer: 'london',
    explanation: 'London is the capital city of England and of the United Kingdom.',
    wrongFeedback: 'England is one of the four UK countries. Its capital city is London.',
  },
  {
    id: 'uk-wales-capital',
    type: 'uk-place',
    prompt: 'What is the capital city of Wales?',
    options: [
      { id: 'cardiff', label: 'Cardiff', emoji: '🐉' },
      { id: 'belfast', label: 'Belfast', emoji: '⛴️' },
      { id: 'london', label: 'London', emoji: '🏰' },
    ],
    answer: 'cardiff',
    explanation: 'Cardiff is the capital city of Wales.',
    wrongFeedback: 'Wales is one of the four UK countries. Its capital city is Cardiff.',
  },
  {
    id: 'uk-scotland-capital',
    type: 'uk-place',
    prompt: 'What is the capital city of Scotland?',
    options: [
      { id: 'edinburgh', label: 'Edinburgh', emoji: '🏰' },
      { id: 'london', label: 'London', emoji: '🏰' },
      { id: 'cardiff', label: 'Cardiff', emoji: '🗺️' },
    ],
    answer: 'edinburgh',
    explanation: 'Edinburgh is the capital city of Scotland.',
    wrongFeedback: 'Scotland is one of the four UK countries. Its capital city is Edinburgh.',
  },
  {
    id: 'uk-ni-capital',
    type: 'uk-place',
    prompt: 'What is the capital city of Northern Ireland?',
    options: [
      { id: 'belfast', label: 'Belfast', emoji: '⛴️' },
      { id: 'edinburgh', label: 'Edinburgh', emoji: '🏰' },
      { id: 'london', label: 'London', emoji: '🏰' },
    ],
    answer: 'belfast',
    explanation: 'Belfast is the capital city of Northern Ireland.',
    wrongFeedback: 'Northern Ireland is one of the four UK countries. Its capital city is Belfast.',
  },
]);

const ukSeaRounds = freeze([
  {
    id: 'uk-sea-west',
    type: 'uk-place',
    prompt: 'Which ocean is west of the UK?',
    options: [
      { id: 'atlantic-uk', label: 'Atlantic Ocean', emoji: '🌊' },
      { id: 'north-sea', label: 'North Sea', emoji: '🐚' },
      { id: 'english-channel', label: 'English Channel', emoji: '⛵' },
    ],
    answer: 'atlantic-uk',
    explanation: 'The Atlantic Ocean is west of the United Kingdom.',
    wrongFeedback: 'Use the compass: west is left on a north-up map. The Atlantic Ocean is west of the UK.',
  },
  {
    id: 'uk-sea-east',
    type: 'uk-place',
    prompt: 'Which sea is east of Great Britain?',
    options: [
      { id: 'north-sea', label: 'North Sea', emoji: '🌊' },
      { id: 'irish-sea', label: 'Irish Sea', emoji: '🐋' },
      { id: 'atlantic-uk', label: 'Atlantic Ocean', emoji: '⛵' },
    ],
    answer: 'north-sea',
    explanation: 'The North Sea is east of Great Britain.',
    wrongFeedback: 'The North Sea is on the east side of Great Britain.',
  },
  {
    id: 'uk-sea-between',
    type: 'uk-place',
    prompt: 'Which sea is between Britain and Ireland?',
    options: [
      { id: 'irish-sea', label: 'Irish Sea', emoji: '🌊' },
      { id: 'north-sea', label: 'North Sea', emoji: '🧊' },
      { id: 'english-channel', label: 'English Channel', emoji: '⛵' },
    ],
    answer: 'irish-sea',
    explanation: 'The Irish Sea lies between Great Britain and Ireland.',
    wrongFeedback: 'Look for the sea between the two land areas: it is the Irish Sea.',
  },
  {
    id: 'uk-sea-south',
    type: 'uk-place',
    prompt: 'Which waterway is south of England?',
    options: [
      { id: 'english-channel', label: 'English Channel', emoji: '⛵' },
      { id: 'irish-sea', label: 'Irish Sea', emoji: '🐋' },
      { id: 'north-sea', label: 'North Sea', emoji: '🐚' },
    ],
    answer: 'english-channel',
    explanation: 'The English Channel is south of England.',
    wrongFeedback: 'The English Channel is the waterway south of England.',
  },
]);

const mapConceptRounds = freeze([
  {
    id: 'map-globe',
    type: 'feature',
    prompt: 'Which one is round like the Earth?',
    options: [
      { id: 'globe', label: 'A globe', emoji: '🌎' },
      { id: 'flat-map', label: 'A flat map', emoji: '🗺️' },
      { id: 'ruler', label: 'A ruler', emoji: '📏' },
    ],
    answer: 'globe',
    explanation: 'A globe is a round model of Earth. A flat map spreads places onto a page or screen.',
    wrongFeedback: 'Earth is round, so a globe is the round model. A map is usually flat.',
  },
  {
    id: 'map-flat-purpose',
    type: 'feature',
    prompt: 'Why might an explorer use a flat map?',
    options: [
      { id: 'spread-page', label: 'It can spread out on a page', emoji: '🗺️' },
      { id: 'shows-thoughts', label: 'It shows people’s thoughts', emoji: '💭' },
      { id: 'makes-weather', label: 'It makes the weather', emoji: '☀️' },
    ],
    answer: 'spread-page',
    explanation: 'A flat map can show places on a page, although it cannot show a round Earth perfectly.',
    wrongFeedback: 'Maps show places. A flat map is easy to spread out and label.',
  },
  {
    id: 'map-aerial-view',
    type: 'feature',
    prompt: 'What does an aerial photograph show?',
    options: [
      { id: 'place-from-above', label: 'A real place from above', emoji: '📷' },
      { id: 'future-place', label: 'A place in the future', emoji: '🔮' },
      { id: 'inside-thoughts', label: 'People’s thoughts', emoji: '💭' },
    ],
    answer: 'place-from-above',
    explanation: 'An aerial photograph is a photograph taken from above a place. It shows real details at that time.',
    wrongFeedback: 'Aerial means from the air or above. Choose the answer about a real place viewed from above.',
  },
  {
    id: 'map-plan-view',
    type: 'feature',
    prompt: 'Which picture is a plan view?',
    options: [
      { id: 'simple-above', label: 'A simple drawing from above', emoji: '✏️' },
      { id: 'side-photo', label: 'A side-on portrait', emoji: '🧍' },
      { id: 'sound-recording', label: 'A sound recording', emoji: '🎧' },
    ],
    answer: 'simple-above',
    explanation: 'A plan is a simple drawing or map seen from above. It can use symbols and a key.',
    wrongFeedback: 'A plan view is a simple drawing from above, often with symbols.',
  },
  {
    id: 'map-digital',
    type: 'feature',
    prompt: 'What can a map on a tablet do?',
    options: [
      { id: 'zoom-search', label: 'Zoom and search places', emoji: '📱' },
      { id: 'change-history', label: 'Change the past', emoji: '⏳' },
      { id: 'grow-plants', label: 'Grow a plant', emoji: '🌱' },
    ],
    answer: 'zoom-search',
    explanation: 'A digital map can be explored on a screen. Many digital maps let people zoom and search.',
    wrongFeedback: 'Digital maps are maps on screens. Think about actions such as zooming and searching.',
  },
]);

const placeWeatherRounds = freeze([
  {
    id: 'weather-not-climate',
    type: 'feature',
    prompt: 'It is raining today. What is that?',
    options: [
      { id: 'weather', label: 'Weather', emoji: '🌧️' },
      { id: 'climate', label: 'Climate', emoji: '📅' },
      { id: 'continent', label: 'A continent', emoji: '🌍' },
    ],
    answer: 'weather',
    explanation: 'Weather describes what the air is like now or over a short time, such as today’s rain.',
    wrongFeedback: 'A single day or shower tells us about weather. Climate describes usual patterns over many years.',
  },
  {
    id: 'climate-pattern',
    type: 'feature',
    prompt: 'What does climate describe?',
    options: [
      { id: 'usual-pattern', label: 'Usual weather over many years', emoji: '📅' },
      { id: 'one-raindrop', label: 'One raindrop', emoji: '💧' },
      { id: 'map-symbol', label: 'One map symbol', emoji: '🔑' },
    ],
    answer: 'usual-pattern',
    explanation: 'Climate is the usual pattern of weather in a place over a long time.',
    wrongFeedback: 'Climate is about usual weather patterns over many years, not one moment.',
  },
  {
    id: 'island-careful-claim',
    type: 'feature',
    prompt: 'Which one is true about islands?',
    options: [
      { id: 'often-warm-changeable', label: 'A tropical island is often warm, but its weather can still change.', emoji: '🏝️' },
      { id: 'always-same', label: 'Every island has the same weather every day.', emoji: '☀️' },
      { id: 'all-hot', label: 'Every island is hot.', emoji: '🔥' },
    ],
    answer: 'often-warm-changeable',
    explanation: 'Some tropical places are often warm, but weather can change. We should not say every island is the same.',
    wrongFeedback: 'Geographers make careful comparisons. Places can have patterns, but daily weather can change.',
  },
  {
    id: 'local-weather-boundary',
    type: 'feature',
    prompt: 'Today was cool and rainy at school. What do we know?',
    options: [
      { id: 'today-only', label: 'That day’s weather was cool and rainy.', emoji: '🌧️' },
      { id: 'whole-climate', label: 'We know the whole climate now.', emoji: '📅' },
      { id: 'all-world', label: 'The whole world was rainy.', emoji: '🌍' },
    ],
    answer: 'today-only',
    explanation:
      'One observation tells us about that place and time. More observations are needed to describe a climate pattern.',
    wrongFeedback: 'Keep the claim close to the evidence: one observation tells us about that day, not every day.',
  },
]);

const historyRounds = freeze([
  {
    id: 'history-photos',
    type: 'evidence',
    prompt: 'What shows us a seaside holiday long ago?',
    options: [
      { id: 'old-photo', label: 'An old photograph', emoji: '📷' },
      { id: 'new-toy', label: 'A toy bought yesterday', emoji: '🧸' },
      { id: 'guess', label: 'A wild guess', emoji: '💭' },
    ],
    answer: 'old-photo',
    explanation: 'An old photograph can show visible details, but it cannot tell us everything people thought or felt.',
    wrongFeedback: 'Choose a clue made at the time. A source can help, but every source has limits.',
  },
  {
    id: 'history-castle',
    type: 'evidence',
    prompt: 'What can tell us about an old castle?',
    options: [
      { id: 'castle-artefact', label: 'An artefact found there', emoji: '🏺' },
      { id: 'weather-app', label: 'Today’s weather app', emoji: '📱' },
      { id: 'future-map', label: 'A map of a future city', emoji: '🛸' },
    ],
    answer: 'castle-artefact',
    explanation: 'An artefact is one object from the past. Historians compare it with other sources.',
    wrongFeedback: 'Look for something connected to the castle in the past. Historians compare more than one clue.',
  },
  {
    id: 'history-communication',
    type: 'sequence',
    prompt: 'How did people send messages? Oldest first!',
    items: [
      { id: 'letter', label: 'Handwritten letter', emoji: '✉️', order: 1 },
      { id: 'telephone', label: 'Landline telephone', emoji: '☎️', order: 2 },
      { id: 'smartphone', label: 'Smartphone message', emoji: '📱', order: 3 },
    ],
    explanation: 'A handwritten letter is older than a landline telephone, which is older than a smartphone message.',
  },
  {
    id: 'history-light',
    type: 'sequence',
    prompt: 'Put the lights in order. Oldest first!',
    items: [
      { id: 'fire', label: 'Fire', emoji: '🔥', order: 1 },
      { id: 'candle', label: 'Candle', emoji: '🕯️', order: 2 },
      { id: 'lightbulb', label: 'Electric lightbulb', emoji: '💡', order: 3 },
    ],
    explanation: 'People used fire before candles, and electric lightbulbs came later.',
  },
  {
    id: 'history-source-limit',
    type: 'evidence',
    prompt: 'What can an old photo of a house show us?',
    options: [
      { id: 'appearance', label: 'What it looked like', emoji: '🏠' },
      { id: 'every-thought', label: 'Every person’s thoughts', emoji: '💭' },
      { id: 'tomorrow', label: 'What happens tomorrow', emoji: '🔮' },
    ],
    answer: 'appearance',
    explanation: 'A photograph is useful evidence for what a place looked like, but it cannot show every thought.',
    wrongFeedback: 'Sources have limits: a photograph can show what we see, not someone’s thoughts.',
  },
  {
    id: 'history-local-school',
    type: 'evidence',
    prompt: 'What can show us how a school has changed?',
    options: [
      { id: 'photos-interview', label: 'Old photos and an interview', emoji: '📸' },
      { id: 'one-guess', label: 'One modern guess', emoji: '🎲' },
      { id: 'tomorrow-weather', label: 'Tomorrow’s weather', emoji: '☁️' },
    ],
    answer: 'photos-interview',
    explanation: 'Photographs and an interview give different clues. Memories and pictures can both leave things out.',
    wrongFeedback: 'Local historians compare clues connected to the place, such as photographs and people’s memories.',
  },
]);

const historyChallengeRounds = freeze([
  ...historyRounds,
  {
    id: 'history-journey',
    type: 'sequence',
    prompt: 'Put these messages in order. Oldest first!',
    items: [
      { id: 'handwritten-letter', label: 'Handwritten letter', emoji: '✉️', order: 1 },
      { id: 'typewriter', label: 'Typewriter', emoji: '⌨️', order: 2 },
      { id: 'landline', label: 'Landline telephone', emoji: '☎️', order: 3 },
      { id: 'smartphone-message', label: 'Smartphone message', emoji: '📱', order: 4 },
    ],
    explanation: 'A handwritten letter came before typewriters, landline telephones and smartphone messages.',
  },
]);

const historyPersonalRounds = freeze([
  {
    id: 'history-personal-sequence',
    type: 'sequence',
    prompt: 'Which comes first? Put them in order.',
    items: [
      { id: 'baby', label: 'Baby', emoji: '👶', order: 1 },
      { id: 'child', label: 'Child', emoji: '🧒', order: 2 },
      { id: 'adult', label: 'Adult', emoji: '🧑', order: 3 },
    ],
    explanation: 'A personal timeline starts with being a baby, then a child, then an adult. People grow at different rates.',
  },
  {
    id: 'history-school-photos',
    type: 'sequence',
    prompt: 'Put the school photos in order. Oldest first!',
    items: [
      { id: 'school-1990', label: 'School photo: 1990', emoji: '📷', order: 1 },
      { id: 'school-2010', label: 'School photo: 2010', emoji: '📸', order: 2 },
      { id: 'school-2025', label: 'School photo: 2025', emoji: '🖼️', order: 3 },
    ],
    explanation: 'Dates help us order sources. 1990 came before 2010, and 2010 came before 2025.',
  },
  {
    id: 'history-interview-limit',
    type: 'evidence',
    prompt: 'Someone tells us about their old school. What do we learn?',
    options: [
      { id: 'their-memory', label: 'Their own experience', emoji: '🗣️' },
      { id: 'everyones-life', label: 'Everyone’s life', emoji: '🌍' },
      { id: 'future-events', label: 'Future events', emoji: '🔮' },
    ],
    answer: 'their-memory',
    explanation:
      'An interview can share one person’s memory. Historians compare it with photographs and other clues before making a wider claim.',
    wrongFeedback: 'One interview tells us about that person’s memory, not everyone’s experience.',
  },
  {
    id: 'history-compare-sources',
    type: 'evidence',
    prompt: 'Two clues do not match. What should a time detective do?',
    options: [
      { id: 'check-more', label: 'Compare more sources', emoji: '🔎' },
      { id: 'choose-favourite', label: 'Pick the favourite answer', emoji: '🎲' },
      { id: 'ignore-both', label: 'Ignore both clues', emoji: '🙈' },
    ],
    answer: 'check-more',
    explanation: 'Sources can show different details. Check dates, ask another question and compare another photograph or plan.',
    wrongFeedback: 'When clues differ, compare more evidence and check when each source was made.',
  },
  {
    id: 'history-photo-limit',
    type: 'evidence',
    prompt: 'An old photo shows a shop. What do we know?',
    options: [
      { id: 'looks-like', label: 'We can describe how it looked.', emoji: '🏪' },
      { id: 'knows-thoughts', label: 'We know every shopper’s thoughts.', emoji: '💭' },
      { id: 'knows-all-history', label: 'We know everything about the shop.', emoji: '📚' },
    ],
    answer: 'looks-like',
    explanation: 'A photograph is useful for visible details, but it does not tell us everything about people or events.',
    wrongFeedback: 'A photograph can show visible details. It cannot show every thought or tell the whole story.',
  },
  {
    id: 'history-local-change',
    type: 'evidence',
    prompt: 'Which two clues show how a street has changed?',
    options: [
      { id: 'old-photo-new-map', label: 'An old photo and a modern map', emoji: '🗺️' },
      { id: 'two-guesses', label: 'Two guesses', emoji: '🎲' },
      { id: 'future-story', label: 'A story about tomorrow', emoji: '🔮' },
    ],
    answer: 'old-photo-new-map',
    explanation:
      'An old photo can show what the street looked like, while a modern map can show today’s layout. Comparing them helps us notice change.',
    wrongFeedback: 'Choose sources connected to the street and made at different times.',
  },
]);

const scienceRounds = freeze([
  {
    id: 'science-plant',
    type: 'classify',
    prompt: 'Which one is a plant?',
    options: [
      { id: 'oak', label: 'Oak tree', emoji: '🌳' },
      { id: 'fox', label: 'Fox', emoji: '🦊' },
      { id: 'rock', label: 'Rock', emoji: '🪨' },
    ],
    answer: 'oak',
    explanation: 'An oak tree is a plant. It grows and needs light and water.',
    wrongFeedback: 'A plant grows. A fox is an animal and a rock is not living.',
  },
  {
    id: 'science-animal',
    type: 'classify',
    prompt: 'Which one is an animal?',
    options: [
      { id: 'frog', label: 'Frog', emoji: '🐸' },
      { id: 'fern', label: 'Fern', emoji: '🌿' },
      { id: 'glass', label: 'Glass', emoji: '🥛' },
    ],
    answer: 'frog',
    explanation: 'A frog is an animal. Animals move, feed and grow.',
    wrongFeedback: 'A fern is a plant and glass is a material. A frog is the animal.',
  },
  {
    id: 'science-material',
    type: 'classify',
    prompt: 'What is a window made of?',
    options: [
      { id: 'clear-glass', label: 'Clear glass', emoji: '🪟' },
      { id: 'wool', label: 'Wool', emoji: '🧶' },
      { id: 'brick', label: 'Brick', emoji: '🧱' },
    ],
    answer: 'clear-glass',
    explanation: 'Clear glass is transparent, so we can see through it. The window is the object; glass is its material.',
    wrongFeedback: 'Think about the property the object needs. A window needs a transparent material.',
  },
  {
    id: 'science-season',
    type: 'classify',
    prompt: 'Which season is the warmest?',
    options: [
      { id: 'summer', label: 'Summer', emoji: '☀️' },
      { id: 'winter', label: 'Winter', emoji: '❄️' },
      { id: 'autumn', label: 'Autumn', emoji: '🍂' },
    ],
    answer: 'summer',
    explanation: 'Summer often has the warmest days, although weather can change.',
    wrongFeedback: 'Winter is usually colder. Summer often has the warmest days.',
  },
  {
    id: 'science-plant-needs',
    type: 'classify',
    prompt: 'What does a green plant need to grow?',
    options: [
      { id: 'water-light', label: 'Water and light', emoji: '💧' },
      { id: 'television', label: 'A television', emoji: '📺' },
      { id: 'sandwich', label: 'A sandwich', emoji: '🥪' },
    ],
    answer: 'water-light',
    explanation: 'Plants need water and light to grow.',
    wrongFeedback: 'Plants need water and light, not a television or a sandwich.',
  },
  {
    id: 'science-plant-part',
    type: 'classify',
    prompt: 'Which part of a plant drinks water?',
    options: [
      { id: 'roots', label: 'Roots', emoji: '🌱' },
      { id: 'flower', label: 'Flower', emoji: '🌸' },
      { id: 'leaf', label: 'Leaf', emoji: '🍃' },
    ],
    answer: 'roots',
    explanation: 'Roots take in water from the soil and help hold the plant in place.',
    wrongFeedback: 'Look below the soil: roots take in water and hold the plant.',
  },
  {
    id: 'science-enquiry',
    type: 'classify',
    prompt: 'How can we see a plant change?',
    options: [
      { id: 'observe-record', label: 'Observe and record', emoji: '🔎' },
      { id: 'guess-once', label: 'Guess once', emoji: '🎲' },
      { id: 'hide-it', label: 'Hide the plant', emoji: '🙈' },
    ],
    answer: 'observe-record',
    explanation: 'Scientists observe closely and record changes over time.',
    wrongFeedback: 'A fair investigation needs careful observations and records, not one guess.',
  },
  {
    id: 'science-water-test',
    type: 'investigation',
    prompt: 'Two plants. Only one gets water. What will happen?',
    predictions: [
      { id: 'watered-grows', label: 'The watered seedling grows better', emoji: '🌱' },
      { id: 'same-growth', label: 'They grow the same', emoji: '🤔' },
    ],
    observation: 'After seven days, the watered seedling is green and taller. The seedling without water has wilted.',
    options: [
      { id: 'water-matters', label: 'Water helped the seedling grow', emoji: '💧' },
      { id: 'water-never-matters', label: 'Water never matters', emoji: '🚫' },
      { id: 'no-observation', label: 'We learned nothing', emoji: '🙈' },
    ],
    answer: 'water-matters',
    explanation:
      'Your prediction came first. Then you compared it with the observation. This test gives evidence that growing seedlings need water.',
    wrongFeedback: 'Use what was observed: the watered seedling grew better in this test.',
  },
]);

const animalRounds = freeze([
  {
    id: 'science-animal-mammal',
    type: 'classify',
    prompt: 'Which animal is a mammal?',
    options: [
      { id: 'rabbit', label: 'Rabbit', emoji: '🐇' },
      { id: 'trout', label: 'Trout', emoji: '🐟' },
      { id: 'frog', label: 'Frog', emoji: '🐸' },
    ],
    answer: 'rabbit',
    explanation: 'A rabbit is a mammal. Trout are fish and frogs are amphibians.',
    wrongFeedback: 'A rabbit is a mammal. Look at the group names: fish, amphibians, reptiles, birds and mammals.',
  },
  {
    id: 'science-animal-bird',
    type: 'classify',
    prompt: 'Which animal is a bird?',
    options: [
      { id: 'robin', label: 'Robin', emoji: '🐦' },
      { id: 'lizard', label: 'Lizard', emoji: '🦎' },
      { id: 'cat', label: 'Cat', emoji: '🐈' },
    ],
    answer: 'robin',
    explanation: 'A robin is a bird. A lizard is a reptile and a cat is a mammal.',
    wrongFeedback: 'A robin is a bird. A lizard is a reptile and a cat is a mammal.',
  },
  {
    id: 'science-animal-food',
    type: 'classify',
    prompt: 'Which animal is a herbivore?',
    options: [
      { id: 'cow', label: 'Cow', emoji: '🐄' },
      { id: 'lion', label: 'Lion', emoji: '🦁' },
      { id: 'fox', label: 'Fox', emoji: '🦊' },
    ],
    answer: 'cow',
    explanation: 'A cow is a herbivore because it eats plants. A lion is a carnivore and a fox can eat both plants and animals.',
    wrongFeedback: 'Herbivores eat plants. A cow is the herbivore here.',
  },
  {
    id: 'science-animal-omnivore',
    type: 'classify',
    prompt: 'What do we call an animal that eats plants and meat?',
    options: [
      { id: 'omnivore', label: 'Omnivore', emoji: '🐻' },
      { id: 'herbivore', label: 'Herbivore', emoji: '🐰' },
      { id: 'carnivore', label: 'Carnivore', emoji: '🦁' },
    ],
    answer: 'omnivore',
    explanation: 'An omnivore eats plants and other animals.',
    wrongFeedback: 'An omnivore eats both plants and other animals.',
  },
  {
    id: 'science-sense-eyes',
    type: 'classify',
    prompt: 'What do we see with?',
    options: [
      { id: 'eyes', label: 'Eyes', emoji: '👀' },
      { id: 'ears', label: 'Ears', emoji: '👂' },
      { id: 'nose', label: 'Nose', emoji: '👃' },
    ],
    answer: 'eyes',
    explanation: 'We use our eyes to see. Ears help with hearing and the nose helps with smelling.',
    wrongFeedback: 'Eyes are linked with seeing. Ears help us hear and noses help us smell.',
  },
  {
    id: 'science-sense-ears',
    type: 'classify',
    prompt: 'What do we hear with?',
    options: [
      { id: 'ears', label: 'Ears', emoji: '👂' },
      { id: 'hands', label: 'Hands', emoji: '🖐️' },
      { id: 'tongue', label: 'Tongue', emoji: '👅' },
    ],
    answer: 'ears',
    explanation: 'We use our ears to hear sounds.',
    wrongFeedback: 'Ears are linked with hearing sounds.',
  },
  {
    id: 'science-animal-compare',
    type: 'classify',
    prompt: 'Which pair are both animals?',
    options: [
      { id: 'frog-robin', label: 'Frog and robin', emoji: '🐸🐦' },
      { id: 'fern-rock', label: 'Fern and rock', emoji: '🌿🪨' },
      { id: 'glass-tree', label: 'Glass and tree', emoji: '🪟🌳' },
    ],
    answer: 'frog-robin',
    explanation: 'A frog is an amphibian and a robin is a bird. They are both animals.',
    wrongFeedback: 'Look for two living animals, not a plant, rock, material or object.',
  },
]);

const plantRounds = freeze([
  {
    id: 'science-plant-daisy',
    type: 'classify',
    prompt: 'Which one is a flower?',
    options: [
      { id: 'daisy', label: 'Daisy', emoji: '🌼' },
      { id: 'rabbit', label: 'Rabbit', emoji: '🐇' },
      { id: 'brick', label: 'Brick', emoji: '🧱' },
    ],
    answer: 'daisy',
    explanation: 'A daisy is a common flowering plant. A rabbit is an animal and a brick is a material.',
    wrongFeedback: 'A flowering plant has flowers. A daisy is the plant.',
  },
  {
    id: 'science-plant-evergreen',
    type: 'classify',
    prompt: 'Which tree keeps its leaves in winter?',
    options: [
      { id: 'evergreen', label: 'An evergreen tree', emoji: '🌲' },
      { id: 'deciduous', label: 'A deciduous tree', emoji: '🍂' },
      { id: 'no-tree', label: 'No tree', emoji: '🚫' },
    ],
    answer: 'evergreen',
    explanation:
      'Evergreen trees usually keep leaves throughout the year. Deciduous trees lose their leaves at a season each year.',
    wrongFeedback: 'Evergreen means the tree usually keeps its leaves. Deciduous trees lose leaves each year.',
  },
  {
    id: 'science-plant-stem',
    type: 'classify',
    prompt: 'Which part holds a plant up?',
    options: [
      { id: 'stem', label: 'Stem', emoji: '🌿' },
      { id: 'petal', label: 'Petal', emoji: '🌸' },
      { id: 'seed', label: 'Seed', emoji: '🌰' },
    ],
    answer: 'stem',
    explanation: 'The stem helps support the plant and carries water to other parts.',
    wrongFeedback: 'The stem supports the plant and carries water. Petals and seeds have different jobs.',
  },
]);

const materialRounds = freeze([
  {
    id: 'science-object-material',
    type: 'classify',
    prompt: 'What is a wooden chair made of?',
    options: [
      { id: 'wood', label: 'Wood', emoji: '🪵' },
      { id: 'chair', label: 'Chair', emoji: '🪑' },
      { id: 'sit', label: 'Sit', emoji: '🧍' },
    ],
    answer: 'wood',
    explanation: 'A chair is an object. Wood is the material it can be made from.',
    wrongFeedback: 'The object is the chair. The material is wood.',
  },
  {
    id: 'science-material-waterproof',
    type: 'classify',
    prompt: 'Which one keeps the rain out?',
    options: [
      { id: 'plastic', label: 'Plastic', emoji: '🧥' },
      { id: 'paper', label: 'Paper', emoji: '📄' },
      { id: 'sponge', label: 'Sponge', emoji: '🧽' },
    ],
    answer: 'plastic',
    explanation: 'Plastic can be waterproof, so it can help keep rain out. The exact material and design still matter.',
    wrongFeedback: 'A raincoat needs a material that keeps water out. Plastic can be waterproof.',
  },
  {
    id: 'science-material-absorbent',
    type: 'classify',
    prompt: 'Which one soaks up a spill?',
    options: [
      { id: 'paper', label: 'Paper', emoji: '📄' },
      { id: 'glass', label: 'Glass', emoji: '🪟' },
      { id: 'metal', label: 'Metal', emoji: '🥄' },
    ],
    answer: 'paper',
    explanation: 'Paper can absorb water. Glass and metal are usually not absorbent.',
    wrongFeedback: 'Absorbent materials soak up liquid. Paper is the best choice here.',
  },
  {
    id: 'science-material-shape',
    type: 'classify',
    prompt: 'How can you change the shape of clay?',
    options: [
      { id: 'squash', label: 'Squash it', emoji: '👐' },
      { id: 'listen', label: 'Listen to it', emoji: '👂' },
      { id: 'count', label: 'Count it', emoji: '🔢' },
    ],
    answer: 'squash',
    explanation: 'Squashing, bending, twisting or stretching can change the shape of some materials.',
    wrongFeedback: 'Some materials change shape when we squash, bend, twist or stretch them.',
  },
  {
    id: 'science-material-group',
    type: 'classify',
    prompt: 'Which two things are made of metal?',
    options: [
      { id: 'spoon-key', label: 'Spoon and key', emoji: '🥄🔑' },
      { id: 'balloon-shirt', label: 'Balloon and shirt', emoji: '🎈👕' },
      { id: 'book-window', label: 'Book and window', emoji: '📖🪟' },
    ],
    answer: 'spoon-key',
    explanation: 'A spoon and a key can both be made from metal. We group objects by a property or material.',
    wrongFeedback: 'Group objects using their material. A spoon and key can both be metal.',
  },
]);

const seasonalRounds = freeze([
  {
    id: 'science-season-record',
    type: 'classify',
    prompt: 'Where can we write down the weather each day?',
    options: [
      { id: 'weather-chart', label: 'A weather chart', emoji: '📊' },
      { id: 'single-guess', label: 'One guess', emoji: '🎲' },
      { id: 'story-only', label: 'A story with no dates', emoji: '📖' },
    ],
    answer: 'weather-chart',
    explanation: 'A dated weather chart lets us compare observations across days.',
    wrongFeedback: 'To compare weather, record observations with dates in a chart or table.',
  },
  {
    id: 'science-season-spring',
    type: 'classify',
    prompt: 'What happens in spring?',
    options: [
      { id: 'buds-open', label: 'Buds opening', emoji: '🌱' },
      { id: 'always-snow', label: 'Snow every day', emoji: '❄️' },
      { id: 'no-daylight', label: 'No daylight', emoji: '🌑' },
    ],
    answer: 'buds-open',
    explanation:
      'Plants may grow new leaves or flowers in spring. Weather varies, so this is an observation to check, not a promise for every day.',
    wrongFeedback: 'Buds opening can be a spring change. Keep seasonal statements as observations, because weather varies.',
  },
  {
    id: 'science-season-daylight',
    type: 'investigation',
    prompt: 'Are winter days longer or shorter than summer days?',
    predictions: [
      { id: 'winter-shorter', label: 'Usually shorter in winter', emoji: '🌙' },
      { id: 'winter-longer', label: 'Usually longer in winter', emoji: '☀️' },
    ],
    observation: 'Our daylight record shows 8 hours on a winter day and 16 hours on a summer day.',
    options: [
      { id: 'shorter-supported', label: 'The winter day was shorter', emoji: '🌙' },
      { id: 'longer-supported', label: 'The winter day was longer', emoji: '☀️' },
      { id: 'not-comparable', label: 'The record cannot compare them', emoji: '🤔' },
    ],
    answer: 'shorter-supported',
    explanation:
      'The record supports the prediction that this winter day had fewer daylight hours than this summer day. Records help us compare observations.',
    wrongFeedback: 'Read the record: 8 winter hours is fewer than 16 summer hours.',
  },
]);

const workingScientificallyRounds = freeze([
  {
    id: 'science-enquiry-question',
    type: 'classify',
    prompt: 'Which question can a scientist test?',
    options: [
      { id: 'paper-absorb', label: 'Which paper absorbs more water?', emoji: '💧' },
      { id: 'best-ever', label: 'What is the best thing ever?', emoji: '🏆' },
      { id: 'magic-answer', label: 'Can magic answer it?', emoji: '✨' },
    ],
    answer: 'paper-absorb',
    explanation: 'A simple question can be tested by observing and recording what happens.',
    wrongFeedback: 'Choose a question that can be explored with an observation or simple test.',
  },
  {
    id: 'science-fair-test',
    type: 'classify',
    prompt: 'We test two paper towels. What must stay the same?',
    options: [
      { id: 'same-water', label: 'The amount of water', emoji: '💧' },
      { id: 'different-everything', label: 'Everything different', emoji: '🎲' },
      { id: 'no-record', label: 'No record', emoji: '🙈' },
    ],
    answer: 'same-water',
    explanation:
      'Keeping the amount of water the same makes the comparison fairer. We can change one thing and observe the result.',
    wrongFeedback: 'Keep important conditions the same so the comparison is fair.',
  },
  {
    id: 'science-observe-tool',
    type: 'classify',
    prompt: 'What helps us see a tiny leaf?',
    options: [
      { id: 'hand-lens', label: 'Hand lens', emoji: '🔎' },
      { id: 'pillow', label: 'Pillow', emoji: '🛏️' },
      { id: 'whistle', label: 'Whistle', emoji: '📯' },
    ],
    answer: 'hand-lens',
    explanation: 'A hand lens magnifies small details so we can observe closely.',
    wrongFeedback: 'A hand lens helps us see small details.',
  },
  {
    id: 'science-record-data',
    type: 'classify',
    prompt: 'How can we count red leaves and green leaves?',
    options: [
      { id: 'tally-table', label: 'A tally table', emoji: '📋' },
      { id: 'secret-guess', label: 'A secret guess', emoji: '🤫' },
      { id: 'blank-page', label: 'A blank page', emoji: '📄' },
    ],
    answer: 'tally-table',
    explanation: 'A tally table helps us count and compare groups of observations.',
    wrongFeedback: 'Use a table or tally to record and compare observations.',
  },
  {
    id: 'science-observe-conclusion',
    type: 'investigation',
    prompt: 'Which makes a longer shadow, a small bead or a tall block?',
    predictions: [
      { id: 'tall-block', label: 'The tall block', emoji: '🧱' },
      { id: 'small-bead', label: 'The small bead', emoji: '⚪' },
    ],
    observation: 'With the objects the same distance from the lamp, the tall block made the longer shadow.',
    options: [
      { id: 'block-supported', label: 'The tall block made the longer shadow', emoji: '🧱' },
      { id: 'bead-supported', label: 'The bead made the longer shadow', emoji: '⚪' },
      { id: 'not-recorded', label: 'There was no observation', emoji: '🙈' },
    ],
    answer: 'block-supported',
    explanation: 'We made a prediction, observed the test and used the result to answer the question.',
    wrongFeedback: 'Use the observation: the tall block made the longer shadow in this test.',
  },
]);

export const CURRICULUM_MODULES = freeze([
  freeze({
    id: 'continents',
    area: 'geography',
    title: 'Continents & Oceans',
    subtitle: 'Explore our shared world',
    icon: '🌍',
    colour: 'from-sky-500 to-indigo-600',
    status: 'live',
    schoolTopics: ['Treasure Islands', 'A Day in the Life', 'Green Fingers', 'The Earth: Our Home'],
    vocabulary: ['continent', 'ocean', 'country', 'map key', 'globe', 'aerial view', 'climate'],
    skills: [
      'geography:continents',
      'geography:ocean-names',
      'geography:country-location',
      'geography:map-key',
      'geography:directions',
      'geography:features',
      'geography:uk-places',
    ],
    rounds: {
      starter: freeze([...continentRounds.slice(0, 7), ...mapSkillRounds.slice(0, 2)]),
      growing: freeze([...continentRounds, ...oceanRounds.slice(0, 3), ...mapSkillRounds, ...ukRounds.slice(0, 2)]),
      challenge: freeze([
        ...ukRounds,
        ...ukSeaRounds,
        ...oceanRounds,
        ...mapSkillRounds,
        ...mapConceptRounds,
        ...placeWeatherRounds,
        ...countryRounds,
      ]),
    },
  }),
  freeze({
    id: 'time-detectives',
    area: 'history',
    title: 'Time Detectives',
    subtitle: 'Put clues from the past in order',
    icon: '🕰️',
    colour: 'from-amber-500 to-orange-600',
    status: 'live',
    schoolTopics: ['A Day in the Life', 'Time Travellers'],
    vocabulary: ['past', 'present', 'evidence', 'sequence', 'memory', 'source'],
    skills: ['history:chronology', 'history:evidence'],
    rounds: {
      starter: historyRounds.slice(0, 5),
      growing: freeze([...historyRounds, ...historyPersonalRounds.slice(0, 2)]),
      challenge: freeze([...historyPersonalRounds, ...historyChallengeRounds]),
    },
  }),
  freeze({
    id: 'nature-lab',
    area: 'science',
    title: 'Nature Lab',
    subtitle: 'Sort, predict, observe and explain',
    icon: '🔬',
    colour: 'from-emerald-500 to-teal-600',
    status: 'live',
    schoolTopics: ['The Brain', 'Time Travellers', 'Green Fingers', 'The Earth: Our Home'],
    vocabulary: ['plant', 'animal', 'material', 'observe', 'season', 'sense', 'evidence'],
    skills: ['science:classification', 'science:plants', 'science:materials', 'science:seasons', 'science:enquiry'],
    rounds: {
      starter: freeze([...scienceRounds.slice(0, 4), ...animalRounds.slice(0, 2)]),
      growing: freeze([
        ...scienceRounds,
        ...animalRounds.slice(0, 5),
        ...plantRounds,
        ...materialRounds.slice(0, 3),
        ...seasonalRounds.slice(0, 2),
        ...workingScientificallyRounds.slice(0, 4),
      ]),
      challenge: freeze([
        ...workingScientificallyRounds.slice(-1),
        ...seasonalRounds.slice(-1),
        ...scienceRounds.slice(-1),
        ...animalRounds,
        ...plantRounds,
        ...materialRounds,
        ...seasonalRounds.slice(0, -1),
        ...workingScientificallyRounds.slice(0, -1),
        ...scienceRounds.slice(0, -1),
      ]),
    },
  }),
]);

export const getCurriculumModule = (moduleId) =>
  CURRICULUM_MODULES.find((module) => module.id === moduleId) || CURRICULUM_MODULES[0];
