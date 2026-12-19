import {Chess} from 'chess.js'
import {initial,predict} from './model'
import {encoded,fit,value} from './fast'
import {guardState} from './protection'
import {rankedMoves} from './fastMoves'
export const fresh=(seed=42)=>({seed,moves:0,trained:0,explore:.12,maxMoves:224,baseline:0,rate:.05,elapsed:0,history:[] as number[][],weights:[...initial],previous:[...initial],round:0,white:0,black:0,draws:0,cut:0,losses:[] as number[],guard:guardState()})
export type Model=ReturnType<typeof fresh>
export function random(seed:number){
 let state=seed>>>0
 return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
}
const endings=[
 '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
 '2r3k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1',
 '6k1/4rppp/8/4P3/8/8/5PPP/3R2K1 w - - 0 1',
 '8/6k1/4P3/3K4/8/8/8/8 w - - 0 1'
]
const opening=['e4','d4','c4','Nf3','g3','b3']
export function* play(m:Model){
 const rnd=random(m.seed+Math.imul(m.round,7919))
 const c=m.round%4===0?new Chess(endings[(m.round/4)%4]):new Chess()
 const learnerWhite=m.round%2===0
 const w=[...m.guard.candidate]
 const rival=m.round%3===0?initial:m.guard.champion
 if(m.round%4!==0){
  c.move(opening[Math.floor(rnd()*opening.length)])
  // Broad legal opening perturbations, independent of validation positions.
  for(let i=0,n=2+Math.floor(rnd()*7);i<n&&!c.isGameOver();i++){
   const ranked=rankedMoves(c,initial,()=>rnd()*.8)
   c.move(ranked[Math.floor(rnd()*Math.min(5,ranked.length))].move)
  }
 }
 const samples:{h:number[],target:number}[]=[]
 let lastH:number[]|null=null,ply=0
 while(!c.isGameOver()&&ply<m.maxMoves){
  const sign=c.turn()==='w'?1:-1,learner=(sign===1)===learnerWhite,weights=learner?w:rival
  const h=encoded(c.fen())
  if(lastH)samples.push({h:lastH,target:predict(h,w)*.995})
  lastH=h
  const ranked=rankedMoves(c,weights)
  const pick=learner&&ranked[0].v<90&&rnd()<m.explore?Math.floor(rnd()*Math.min(4,ranked.length)):0
  const move=c.move(ranked[pick].move)
  ply++
  yield {ply,fen:c.fen(),last:move.san,before:move.before,game:m.round+1,w}
 }
 const next={...m,moves:m.moves+ply,round:m.round+1}
 if(!c.isGameOver()){next.cut++;return next}
 const target=c.isCheckmate()?(c.turn()==='w'?-1:1):0
 if(target===1)next.white++;else if(target===-1)next.black++;else next.draws++
 if(lastH)samples.push({h:lastH,target})
 // Combine a bootstrapped target, a discounted result, and a small initial prior.
 const batch=samples.slice(-128).map((sample,i,a)=>({
  h:sample.h,target:.45*sample.target+.5*target*Math.pow(.995,a.length-1-i)+.05*predict(sample.h,initial)
 }))
 const update=fit(w,batch,m.rate)
 next.guard={...m.guard,candidate:update.weights}
 next.history=[...m.history,update.weights].slice(-1000)
 next.losses=[...m.losses,update.loss].slice(-1000)
 return next
}
