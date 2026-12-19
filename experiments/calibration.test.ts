import {it} from 'vitest'
import {readFileSync,writeFileSync} from 'node:fs'
import {Position} from '../src/engine/board'
import {describe,base,residual} from '../src/engine/evaluation'
import {create} from '../src/engine/neural'
it('post hoc residual saturation on 100 distinct audit starts',()=>{
 const {games,a}=JSON.parse(readFileSync('experiments/audit-9317.json','utf8'))
 const starts=[...new Set<string>(games.map((g:{opening:string})=>g.opening))]
 const result=[create('features',731),a.net].map(n=>{
  const pairs=starts.map(s=>{
   const p=new Position(s+' 0 5'),v=describe(p)
   return {base:base(v),residual:residual(p,v,n).cp}
  })
  return {N:pairs.length,meanAbs:pairs.reduce((s,x)=>s+Math.abs(x.residual),0)/pairs.length,extreme:pairs.filter(x=>Math.abs(x.residual)>=190).length,
  reversed:pairs.filter(x=>x.base*(x.base+x.residual)<0).length}
 })
 console.log(result)
 writeFileSync('experiments/calibration.json',JSON.stringify(result,null,2))
})
