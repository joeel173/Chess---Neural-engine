import {it,expect} from 'vitest'
import {Chess} from 'chess.js'
import {Position} from './board'
import {create,gradient,train,validate,type Example} from './neural'
import {classic,evaluatePosition} from './evaluation'
import {compete,verdict,paired,opening,type Job,type Match} from './arena'
const fen='8/8/2k5/8/4P3/4K3/8/7R w - - 0 1'
const mirror='7r/8/4k3/4p3/8/2K5/8/8 b - - 0 1'
const example=(i:number):Example=>({game:'g'+i,fen,chosen:'e4e5',ply:i,result:1,target:.65,score:400,generation:'g0',phase:'end',source:'self'})
for(const kind of ['features','sparse'] as const)it(kind+' gradients, mirrored scores, validation and reproducibility',()=>{
 const net=create(kind),a={...classic,net,mode:'neural' as const}
 expect(evaluatePosition(new Position(fen),a)).toBe(-evaluatePosition(new Position(mirror),a))
 const g=new Float64Array(net.params.length),e=example(1)
 gradient(net,e,g)
 for(const i of [g.findIndex(x=>Math.abs(x)>1e-8),g.length-1]){
  const original=net.params[i],h=1e-5
  const cost=(x:number)=>{net.params[i]=x;return gradient(net,e,new Float64Array(g.length))}
  expect((cost(original+h)-cost(original-h))/(2*h)).toBeCloseTo(g[i],7)
  net.params[i]=original
 }
 const data=Array.from({length:20},(_,i)=>example(i)),fit=train(net,data,3)
 expect(fit.net.params).toEqual(train(net,data,3).net.params)
 expect(fit.after).toBeLessThan(fit.before)
 expect(fit.net.params[net.params.length-1]).not.toBe(net.params.at(-1))
 expect(fit.net.params[g.findIndex(x=>Math.abs(x)>1e-8)]).not.toBe(net.params[g.findIndex(x=>Math.abs(x)>1e-8)])
 expect(()=>validate({...net,params:[NaN]})).toThrow()
})
const job:Job={index:0,seed:42,pool:'validation',limit:{nodes:500,depth:2,ms:0},cap:24,a:classic,b:classic,offset:0}
it('mirrored games, PGN, draw/cap separation and independent opening families',()=>{
 const a=compete(job),b=compete({...job,index:1})
 expect(a.moves).toEqual(b.moves)
 const c=new Chess();c.loadPgn(a.pgn)
 expect(c.fen()).toBe(a.last?.fen)
 const end=compete({...job,startFen:'7k/6Q1/6K1/8/8/8/8/8 b - - 0 1'})
 expect(end.result).toBe('W')
 expect(compete({...job,startFen:'7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'}).result).toBe('D')
 const families=new Set<string>()
 for(const pool of ['train','validation','promotion','audit'] as const){
  const set=new Set(Array.from({length:12},(_,i)=>opening(pool,i,42).family))
  for(const s of set){expect(families.has(s)).toBe(false);families.add(s)}
 }
})
it('inconclusive, rejected, promoted, duplicate and incomplete pairs',()=>{
 const fixture=(result:string)=>Array.from({length:200},(_,index)=>({index,result,opening:String(index>>1)} as Match))
 for(const [x,y] of [['W','Promoted'],['L','Rejected'],['D','Inconclusive'],['U','Inconclusive']])expect(verdict(paired(fixture(x),1),200,1)).toBe(y)
 const m=fixture('W');m[0].result='U'
 expect(verdict(paired(m,1),200,1)).toBe('Inconclusive')
 m[2].opening=m[3].opening='2'
 expect(paired(m,1).n).toBe(98)
})
it('seeded training on actual self-play samples',()=>{
 const t=performance.now(),games=Array.from({length:10},(_,index)=>compete({...job,index,cap:96,pool:'train',limit:{depth:1,nodes:300,ms:0,quiet:false}}))
 const generated=performance.now()-t
 const data=games.flatMap(x=>x.examples)
 const fit=train(create('features'),data,42)
 console.log('self play seed 42',games.map(m=>m.result).join(''),data.length,generated,performance.now()-t,fit.before,fit.after,fit.steps,fit.train,fit.validation)
 expect(fit.after).toBeLessThanOrEqual(fit.before)
 expect(games.filter(x=>x.result==='U').every(x=>x.examples.every(e=>e.result===null))).toBe(true)
},60000)
