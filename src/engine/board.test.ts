import {it,expect} from 'vitest'
import {Chess} from 'chess.js'
import {code,uci,perft,Position} from './board'
it('perft depths 1..5',()=>{
 const b=new Position(new Chess().fen())
 const t=performance.now()
 const counts=[1,2,3,4,5].map(d=>perft(b,d))
 console.log('PERFT',counts,performance.now()-t)
 expect(counts).toEqual([20,400,8902,197281,4865609])
},120000)
it('cross-checks special moves and seeded lines with the reference',()=>{
 let seed=333
 for(const fen of [new Chess().fen(),'r3k2r/ppp2ppp/2n5/8/8/2N5/PPP2PPP/R3K2R w KQkq - 0 1','7k/P7/8/8/8/8/8/7K w - - 0 1','7k/8/8/3pP3/8/8/8/K7 w - d6 0 1','k3r3/8/8/3pP3/8/8/8/4K3 w - - 0 1','r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1']){
  const ref=new Chess(fen),b=new Position(ref.fen()),key=b.hash
  for(let i=0;i<80;i++){
   const moves=ref.moves({verbose:true})
   expect(b.moves().map(uci).sort()).toEqual(moves.map(m=>m.lan).sort())
   if(!moves.length)break
   const mv=moves[(seed=Math.imul(seed,48271)>>>0)%moves.length]
   ref.move(mv);b.make(code(mv.lan))
   expect(b.fen()).toBe(ref.fen())
   expect(b.hash).toBe(new Position(ref.fen()).hash)
   expect(b.material).toBe(new Position(ref.fen()).material)
  }
  while(b.stack.length)b.undo()
  expect(b.hash).toBe(key)
  expect(b.fen()).toBe(new Chess(fen).fen())
 }
},30000)
it('threefold and fifty move state',()=>{
 const b=new Position(new Chess().fen())
 for(const m of ['g1f3','g8f6','f3g1','f6g8','g1f3','g8f6','f3g1','f6g8'])b.make(code(m))
 expect(b.drawn()).toBe(true);b.undo();expect(b.drawn()).toBe(false)
 b.half=100;expect(b.drawn()).toBe(true)
})
