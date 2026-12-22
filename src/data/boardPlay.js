import {getBoardResult} from './cosmicTactics.js';

export function cosmicDraft(data) {
  if(!data || !Number.isSafeInteger(data.seed) || data.seed<0 || data.seed>0xffffffff ||
     !Number.isSafeInteger(data.round) || data.round<1 || data.round>1000000 ||
     !Array.isArray(data.board) || data.board.length!==9 ||
     !data.board.every(m=>m===null || m==='X' || m==='O')) return null;
  const x=data.board.filter(m=>m==='X').length;
  const o=data.board.filter(m=>m==='O').length;
  if(!x || (x!==o && x!==o+1)) return null;
  const result=getBoardResult(data.board);
  if(result.winner || result.draw) return null;
  return {board:data.board,round:data.round,seed:data.seed,turn:x===o?'X':'O'};
}

// Offsets measured in board cells, relative to the destination.
export function chessTravel(move,side) {
  const sign=side==='white'?1:-1;
  return {x:(move.from.charCodeAt(0)-move.to.charCodeAt(0))*sign,
          y:(Number(move.to[1])-Number(move.from[1]))*sign};
}
