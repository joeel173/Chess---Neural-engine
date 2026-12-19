import {it,expect} from 'vitest'
import {writeFileSync} from 'node:fs'
import {Chess} from 'chess.js'
import {compete} from '../src/engine/arena'
import {Position} from '../src/engine/board'
import {classic,evaluatePosition} from '../src/engine/evaluation'
import {create,train} from '../src/engine/neural'
import {analyse} from '../src/engine/search'
it('compares architecture and legal move generation on identical positions',()=>{
 const seed=410
 const examples=Array.from({length:20},(_,index)=>compete({a:classic,b:classic,pool:'train',limit:{depth:1,nodes:300,ms:0,quiet:false},cap:160,seed,index,offset:0,hold:(index>>1)%5===0})).flatMap(g=>g.examples)
 const data=examples.slice(0,500).map(e=>[new Position(e.fen),new Chess(e.fen)] as const)
 function measure(fn:(i:number)=>number){
  const times=[]
  let total=0
  for(let i=0;i<6;i++){
   const t=performance.now();total=0
   for(let j=0;j<data.length;j++)total+=fn(j)
   if(i)times.push(performance.now()-t)
  }
  return {total,median:times.sort((a,b)=>a-b)[2]}
 }
 const reference=measure(i=>data[i][1].moves({verbose:true}).length),legal=measure(i=>data[i][0].moves().length)
 expect(legal.total).toBe(reference.total)
 const models=['features','sparse'].map(kind=>{
  const net=create(kind as 'features'|'sparse',seed)
  const t=performance.now(),fit=train(net,examples,seed,3),ms=performance.now()-t
  const p={name:kind,mode:'neural' as const,net:fit.net}
  return {kind,before:fit.before,after:fit.after,retained:fit.steps,ms,inference:measure(i=>evaluatePosition(data[i][0],p))}
 })
 const ordering=[{tt:false,order:false},{tt:false},{}].map(options=>{
  const trials=Array.from({length:5},()=>analyse(new Position('8/8/2k5/8/4P3/4K3/8/7R w - - 0 1'),classic,{nodes:500000,depth:4,ms:0,...options}))
  return {options,score:trials[0].lines[0].score,stats:trials.map(r=>r.stats).sort((a,b)=>a.elapsed-b.elapsed)[2]}
 })
 const report={examples:examples.length,positions:data.length,reference,legal,models,ordering}
 console.log(report)
 writeFileSync('experiments/performance.json',JSON.stringify(report,null,2))
},120000)
