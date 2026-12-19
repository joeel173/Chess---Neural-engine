import type {Chess,Square,PieceSymbol} from 'chess.js'
import {value} from './fast'
type Raw={from:number,to:number,promotion?:PieceSymbol}
type Internal={_moves:()=>Raw[],_makeMove:(m:Raw)=>void,_undoMove:()=>void}
const square=(n:number)=>('abcdefgh'[n&7]+(8-(n>>4))) as Square
// Pinned chess.js 1.4 adapter. Uses the same legal generator and reversible
// move operations as its public verbose API, without constructing SAN/FEN twice.
export function rankedMoves(c:Chess,w:number[],jitter:()=>number=()=>0){
 const engine=c as unknown as Internal
 const sign=c.turn()==='w'?1:-1
 const list=engine._moves()
 return list.map(raw=>{
  engine._makeMove(raw)
  let score:number
  try{
   score=c.isCheck()&&!engine._moves().length?100:value(c.fen(),w)*sign+jitter()
  }finally{engine._undoMove()}
  return {move:{from:square(raw.from),to:square(raw.to),promotion:raw.promotion},v:score!}
 }).sort((a,b)=>b.v-a.v)
}
