import {it,expect} from 'vitest'
import {Chess} from 'chess.js'
import {Position,uci} from './board'
import {analyse,MATE} from './search'
import {classic} from './evaluation'
import {initial} from '../model'
import {search} from '../search'
it('mate in one, forced evasion, terminal and budget restoration',()=>{
 const c=new Chess();for(const m of ['f3','e5','g4'])c.move(m)
 const b=new Position(c.fen()),before=b.hash
 const move=analyse(b,classic,{nodes:4000,depth:3,ms:0}).lines[0]
 expect(uci(move.move)).toBe('d8h4');expect(move.score).toBe(MATE-1)
 expect(b.hash).toBe(before)
 const r=analyse(b,classic,{nodes:2,depth:4,ms:0})
 expect(r.stats.fallback).toBe(true);expect(b.hash).toBe(before)
 c.move('Qh4#')
 expect(analyse(new Position(c.fen()),classic,{nodes:100,depth:2,ms:0}).lines).toEqual([])
})
it('agrees across ordering and hash variants, PV is legal',()=>{
 const c=new Chess('8/8/2k5/8/4P3/4K3/8/7R w - - 0 1')
 let ref:number|undefined
 for(const extra of [{tt:false,order:false},{tt:false},{}]){
  const r=analyse(new Position(c.fen()),classic,{nodes:500000,depth:4,ms:0,...extra})
  expect(r.stats.depth).toBe(4)
  ref??=r.lines[0].score;expect(r.lines[0].score).toBe(ref)
  const verify=new Chess(c.fen())
  for(const s of r.stats.pv)verify.move(s)
  console.log(extra,r.stats)
 }
},60000)
it('compares legacy and all-root search, generates tactical fixtures',()=>{
 for(const fen of [new Chess().fen(),'8/8/8/8/8/4K3/5Q2/7k w - - 0 1','7k/8/5K2/8/8/8/3Q4/8 w - - 0 1','7k/8/4K3/8/8/8/3Q4/8 w - - 0 1','7k/8/3K4/8/8/8/3Q4/8 w - - 0 1']){
  const c=new Chess(fen),t=performance.now(),a=search(c,initial)
  const elapsed=performance.now()-t
  const r=analyse(new Position(fen),classic,{nodes:90000,depth:5,ms:0})
  console.log(fen,a[0]?.san,elapsed,r.stats,r.lines.filter(l=>l.score>=MATE-5).map(l=>[uci(l.move),l.score]))
  expect(r.lines.length).toBe(c.moves().length)
 }
},90000)
