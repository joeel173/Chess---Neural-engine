import {features,units} from './features'
export const initial=[8.9,.46,.39,.45,.61,1.3,.28,.21]
export const hidden=[
 [1,0,0,0,0,0],
 [0,1,.12,.08,0,0],
 [0,.16,1,.11,0,0],
 [0,.1,.08,1,.1,0],
 [0,0,.1,.1,1,.12],
 [.18,0,.08,0,0,1],
 [.25,.62,.44,.51,-.14,.18],
 [-.12,-.16,.22,.11,.73,.62]
]
export function dot(a:number[],b:number[]){return a.reduce((n,x,i)=>n+x*b[i],0)}
export function activate(raw:number[]){
 const x=raw.map((v,i)=>v/units[i])
 const z=hidden.map(row=>dot(row,x))
 const h=z.map(u=>Math.tanh(u))
 return {x,z,h}
}
export function evaluate(fen:string,w:number[],sign=1){
 const raw=features(fen).map(v=>v*sign)
 return forward(raw,w)
}
export function forward(raw:number[],w:number[]){
 const {x,z,h}=activate(raw)
 const score=dot(h,w)
 // Exact decomposition along a straight path from the zero vector.
 const effective=raw.map((_,i)=>hidden.reduce((s,row,j)=>s+row[i]*w[j]*(z[j]===0?1:h[j]/z[j]),0)/units[i])
 const parts=effective.map((v,i)=>v*raw[i])
 return {raw,x,z,h,score,effective,parts,w}
}
export type Trace=ReturnType<typeof evaluate>
export const predict=(h:number[],w:number[])=>Math.tanh(dot(h,w)/4)
export function learn(w:number[],samples:number[][],target:number,rate=.65){
 const gradient=w.map(()=>0)
 let loss=0
 for(const h of samples){
  const y=predict(h,w),e=y-target
  loss+=e*e
  h.forEach((v,i)=>gradient[i]+=e*(1-y*y)*v/4)
 }
 const n=Math.max(1,samples.length)
 return {weights:w.map((v,i)=>Math.max(i===0?6:-2,Math.min(i===0?11:3,v-rate*gradient[i]/n))),loss:loss/n}
}
