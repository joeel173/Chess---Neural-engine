import {expect,it} from 'vitest'
import {Chess} from 'chess.js'
import {puzzles,solve} from './tactics'
import {classic} from './evaluation'
it('checks fixture legality and proves the three mate distances',()=>{
 for(const [i,t] of puzzles.entries()){
  const b=new Chess(t.fen)
  expect(new Chess(t.fen.replace(' w ',' b ').replace(' b KQkq',' w KQkq')).inCheck(),t.theme).toBe(false)
  const moves=b.moves({verbose:true}).map(m=>m.lan)
  for(const s of t.solutions)expect(moves,t.theme).toContain(s)
  const r=solve(i,classic);console.log(t.theme,r.pass,r.found,r.stats.pv,r.stats.depth)
  if(i<3)expect(r.pass).toBe(true)
 }
},60000)
