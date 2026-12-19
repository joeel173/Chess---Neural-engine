import {it,expect} from 'vitest'
import {Chess} from 'chess.js'
import {Position,uci} from './board'
import {analyse} from './search'
import {classic} from './evaluation'
import {rootFrom} from './play'
it('a defended pawn is poisoned, quiescence sees the recapture',()=>{
 const fen='3rk3/8/8/3p4/8/8/8/3QK3 w - - 0 1'
 const at=(quiet:boolean)=>analyse(new Position(fen),classic,{nodes:25000,depth:1,ms:0,quiet}).lines.find(l=>uci(l.move)==='d1d5')!
 const stable=at(true)
 expect(uci(stable.pv[1])).toBe('d8d5')
 expect(at(false).score-stable.score).toBeGreaterThan(300)
})
it('enforces node limits even when the first iteration cannot finish',()=>{
 const c=new Chess()
 for(const n of [1,5,21,250,2500]){
  const p=rootFrom(c),r=analyse(p,classic,{nodes:n,depth:7,ms:0})
  expect(r.stats.nodes).toBeLessThanOrEqual(n)
  expect(p.fen()).toBe(c.fen())
  expect(c.moves({verbose:true}).map(m=>m.lan)).toContain(uci(r.lines[0].move))
 }
})
it('respects game history at the root and searches forced evasions',()=>{
 const c=new Chess()
 for(const m of ['Nf3','Nf6','Ng1','Ng8','Nf3','Nf6','Ng1','Ng8'])c.move(m)
 expect(rootFrom(c).drawn()).toBe(true)
 const fen='6k1/8/8/8/8/8/6PP/r5K1 w - - 0 1'
 const r=analyse(new Position(fen),classic,{nodes:6000,depth:3,ms:0})
 expect(uci(r.lines[0].move)).toBe('g1f2')
})
