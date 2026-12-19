import {Position} from './board'
import {input,forward,describe,base,type Net,type Kind} from './evaluation'
export type Example={fen:string,game:string,ply:number,chosen:string,target:number,score:number,phase:string,result:number|null,source:'self'|'teacher',generation:string}
export function rng(seed:number){let x=seed|0;return ()=>{x=(Math.imul(x,1664525)+1013904223)|0;return (x>>>0)/4294967296}}
export function create(kind:Kind,seed=42,width=32):Net{
 const random=rng(seed),d=kind==='features'?64:773
 const params=Array.from({length:(d+2)*width},(_,i)=>(random()-.5)*(i>=(d+1)*width?.012:Math.sqrt(24/(d+width))))
 return {kind,width,params}
}
export function validate(n:Net){
 if(!n||!['features','sparse'].includes(n.kind)||n.width!==32||!Array.isArray(n.params)||n.params.length!==(n.kind==='features'?66:775)*32||!n.params.every(x=>Number.isFinite(x)&&Math.abs(x)<100))throw Error('Invalid network')
}
export function gradient(n:Net,e:Example,g:Float64Array){
 const p=new Position(e.fen),v=describe(p)
 const xs=[input(p,n.kind,v,1),input(p,n.kind,v,-1)]
 const [a,b]=xs.map(x=>forward(n,x))
 const prediction=Math.tanh((base(v)+100*(a.y-b.y))/400),error=prediction-e.target
 const d=xs[0].length,o=(d+1)*n.width
 for(const [k,out] of [a,b].entries()){
  const dy=error*(1-prediction**2)*.25*(k?-1:1)*(1-out.y**2)
  for(let j=0;j<n.width;j++){
   const off=j*(d+1)
   g[o+j]+=dy*out.h[j]
   const dz=dy*n.params[o+j]*(1-out.h[j]**2)
   for(let i=0;i<d;i++)if(xs[k][i])g[off+i]+=dz*xs[k][i]
   g[off+d]+=dz
  }
 }
 return .5*error*error
}
export function train(net:Net,data:Example[],seed:number,epochs=5,learningRate=.002){
 if(data.length<8)throw Error('Collect more examples before fitting')
 validate(net)
 const rnd=rng(seed),ids=[...new Set(data.map(x=>x.game))].sort()
 if(ids.length<2)throw Error('At least two independent games required')
 const explicit=ids.filter(x=>x.startsWith('hold/'))
 const valid=new Set(explicit.length?explicit:ids.filter((_,i)=>i%5===0))
 const train=data.filter(e=>!valid.has(e.game)),test=data.filter(e=>valid.has(e.game))
 if(!train.length||!test.length)throw Error('Missing fit or validation data')
 const w=net.params.slice(),model={...net,params:w}
 const g=new Float64Array(w.length),m=g.slice(),v=g.slice()
 const loss=()=>{g.fill(0);return test.reduce((s,e)=>s+gradient(model,e,g),0)/test.length}
 let step=0,best=loss(),before=best,params=w.slice(),stale=0,steps=0
 for(let epoch=0;epoch<epochs;epoch++){
  for(let i=train.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[train[i],train[j]]=[train[j],train[i]]}
  const rate=learningRate/Math.sqrt(1+epoch*.4)
  for(let k=0;k<train.length;k+=32){
   const batch=train.slice(k,k+32);g.fill(0)
   for(const e of batch)gradient(model,e,g)
   const scale=1/Math.max(batch.length,Math.sqrt(g.reduce((a,b)=>a+b*b,0)))
   step++
   const c1=1-.9**step,c2=1-.999**step
   for(let i=0;i<w.length;i++){
    const x=g[i]*scale
    m[i]=.9*m[i]+.1*x;v[i]=.999*v[i]+.001*x*x
    w[i]-=rate*(m[i]/c1/(Math.sqrt(v[i]/c2)+1e-8)+.0001*w[i])
   }
  }
  const now=loss()
  if(!Number.isFinite(now))throw Error('Non-finite training loss')
  if(now<best){best=now;params=w.slice();steps=step;stale=0}else if(++stale>=2)break
 }
 const result={...net,params};validate(result)
 return {net:result,before,after:best,steps,train:train.length,validation:test.length}
}
// Backwards lambda returns. Every value is from White's perspective.
export function targets(game:Example[],result:number|null){
 let future=result??Math.tanh((game.at(-1)?.score??0)/400)
 for(let i=game.length-1;i>=0;i--){
  const search=Math.tanh(game[i].score/400)
  const next=game[i+1]?Math.tanh(game[i+1].score/400):future
  future=.997*(.25*next+.75*future)
  game[i].target=result===null?.55*search+.45*future:.35*search+.45*future+.2*result
  game[i].result=result
 }
 return game
}
