import {createPatternRun,PATTERN_CHAPTERS,PATTERN_RUN_LENGTH} from './patternAdventure.js';
import {isLittleExplorer} from './players.js';

const key=player=>'parade_train_v1:'+player;
export function saveParade(player,data) {
  try{
    if(data)localStorage.setItem(key(player),JSON.stringify(data));
    else localStorage.removeItem(key(player));
    return true;
  }catch{return false}
}

// Regenerate the authored rounds. A bookmark never supplies an answer or unlock.
export function readParade(player,progress){
  try{
    const data=JSON.parse(localStorage.getItem(key(player)));
    if(!data)return null;
    const {chapter,seed,recent,index,mistake,hint,assisted}=data;
    if(![chapter,seed,index,assisted].every(n=>Number.isSafeInteger(n)&&n>=0)||
       !PATTERN_CHAPTERS[chapter]||chapter>progress.unlockedChapterIndex||seed>0xffffffff||
       index>=PATTERN_RUN_LENGTH||assisted>index+Number(!!hint)||
       !Array.isArray(recent)||recent.length>8||recent.some(id=>typeof id!=='string'))return null;
    const run=createPatternRun(PATTERN_CHAPTERS[chapter].id,seed,recent,PATTERN_RUN_LENGTH,{little:isLittleExplorer(player)});
    const order=progress.recentMissionIds.slice(-PATTERN_RUN_LENGTH);
    if(!run||run.rounds.some((round,i)=>round.id!==order[i]))return null;
    return {run,chapter,index,recent,mistake:!!(mistake||hint),hint:!!hint,assisted};
  }catch{return null}
}
