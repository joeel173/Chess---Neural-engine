import {it,expect} from 'vitest'
import {Chess} from 'chess.js'
import {rankedMoves} from './fastMoves'
import {initial} from './model'
import {value} from './fast'
it('optimized ranking preserves legal moves, scores and game state',()=>{
 for(const fen of [new Chess().fen(),'r3k2r/ppp2ppp/2n5/8/8/2N5/PPP2PPP/R3K2R w KQkq - 0 1','7k/P7/8/8/8/8/8/7K w - - 0 1','7k/8/8/3pP3/8/8/8/K7 w - d6 0 1']){
  const c=new Chess(fen),before=c.fen(),hist=c.history()
  const sign=c.turn()==='w'?1:-1
  const expected=c.moves({verbose:true}).map(m=>({move:{from:m.from,to:m.to,promotion:m.promotion},v:m.san.endsWith('#')?100:value(m.after,initial)*sign})).sort((a,b)=>b.v-a.v)
  expect(rankedMoves(c,initial)).toEqual(expected)
  expect(c.fen()).toBe(before)
  expect(c.history()).toEqual(hist)
 }
})
