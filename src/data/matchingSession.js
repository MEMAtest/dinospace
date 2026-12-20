import {buildSeededMemoryDeck} from './memoryMatchProgress.js';
import {createShadowTargetQueue,makeShadowChoices,SHADOW_DINO_KINDS} from './shadowMatchProgression.js';

const integer=(n,max=0xffffffff)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
export function memorySession(level, saved) {
  if (!saved || saved.id!==level.id || !integer(saved.seed) || !saved.seed ||
    !integer(saved.moves) || !integer(saved.seconds) || typeof saved.peek!=='boolean' ||
    !Array.isArray(saved.pairs) || saved.pairs.length>=level.emojis.length ||
    saved.moves<saved.pairs.length || new Set(saved.pairs).size!==saved.pairs.length ||
    saved.pairs.some(x=>!level.emojis.includes(x))) return null;
  const deck=buildSeededMemoryDeck(level,saved.seed);
  if(saved.open!==null && (!integer(saved.open,deck.length-1)||saved.pairs.includes(deck[saved.open].emoji))) return null;
  return {...saved, deck:deck.map((card,i)=>({...card,matched:saved.pairs.includes(card.emoji),flipped:i===saved.open}))};
}

export function readSession(key,validate){
  try {return validate(JSON.parse(localStorage.getItem(key)))} catch {return null}
}

export function shadowSession(config,saved) {
  if(!saved || saved.kinds!==config.kinds || !integer(saved.round, config.choices.length-1) ||
    !integer(saved.mistakes) || !Array.isArray(saved.boards) || saved.boards.length!==config.choices.length) return null;
  const kinds=SHADOW_DINO_KINDS.slice(0,config.kinds);
  return saved.boards.every((board,i)=>{
    if(!board) return false;
    const {target,choices}=board;
    return Array.isArray(choices) &&
    choices.length===config.choices[i] && new Set(choices).size===choices.length &&
    choices.includes(target) && choices.every(k=>kinds.includes(k));
  }) ? saved : null;
}

export function newShadows(config,previous) {
  const kinds=SHADOW_DINO_KINDS.slice(0,config.kinds);
  return createShadowTargetQueue(config,previous).map((target,i)=>({
    target,choices:makeShadowChoices(target,kinds,config.choices[i],config.similar)
  }));
}
