import {activate,dot,initial,predict} from './model'
import {features} from './features'
const cache=new Map<string,number[]>()
export function encoded(fen:string){
 const key=fen.slice(0,fen.indexOf(' '))
 let h=cache.get(key)
 if(!h){
  h=activate(features(fen)).h
  if(cache.size>=24000)cache.delete(cache.keys().next().value!)
  cache.set(key,h)
 }
 return h
}
export function value(fen:string,w:number[]){return dot(encoded(fen),w)}
export function fit(w:number[],batch:{h:number[],target:number}[],rate:number){
 const g=w.map(()=>0)
 let loss=0
 for(const {h,target} of batch){
  const y=predict(h,w),e=y-target
  loss+=e*e
  for(let i=0;i<8;i++)g[i]+=e*(1-y*y)*h[i]/4
 }
 const lr=Math.min(.08,rate)/Math.sqrt(1+batch.length/64)
 return {loss:loss/Math.max(1,batch.length),weights:w.map((v,i)=>{
  const change=lr*(g[i]/Math.max(1,batch.length)+.002*(v-initial[i]))
  return Math.max(i? -2:6,Math.min(i?3:11,v-Math.max(-.01,Math.min(.01,change))))
 })}
}
