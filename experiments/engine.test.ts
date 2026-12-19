import {it,expect} from 'vitest'
import {writeFileSync} from 'node:fs'
import {compete,paired,shallow} from '../src/engine/arena'
import {Position,uci} from '../src/engine/board'
import {analyse} from '../src/engine/search'
import {classic} from '../src/engine/evaluation'
import {train,create} from '../src/engine/neural'
import {puzzles} from '../src/engine/tactics'
import {search} from '../src/search'
import {initial} from '../src/model'
import {Chess} from 'chess.js'
it('1000 game CPU smoke test, model ablations and paired diagnostic',()=>{
 const t=performance.now(),seed=731,limit={depth:1,nodes:300,ms:0,quiet:false}
 const settings={seed,limit,offset:0,cap:160}
 const outcomes={W:0,D:0,L:0,U:0}
 const data=[]
 for(let index=0;index<1000;index++){
  const m=compete({...settings,index,a:classic,b:classic,pool:'train',hold:Math.floor(index/2)%5===0})
  data.push(...m.examples);outcomes[m.result]++
 }
 const generated=performance.now()-t
 const seen=new Set<string>(),samples=data.filter(x=>{const key=x.fen.split(' ').slice(0,4).join(' ');if(seen.has(key))return false;seen.add(key);return true})
 const fit=train(create('features',seed),samples,seed,3),trained=performance.now()-t
 const player={name:'Trial · 731',mode:'neural' as const,net:fit.net}
 const original={name:'Original',mode:'legacy' as const,weights:initial}
 const trials=puzzles.map(x=>{
  const c=new Chess(x.fen),r=search(c,initial)[0]
  const opts={depth:x.depth,nodes:x.nodes,ms:0}
  const move=[r.from+r.to+(r.promotion??''),uci(analyse(new Position(x.fen),original,opts).lines[0].move),uci(shallow(new Position(x.fen),player).lines[0].move),uci(analyse(new Position(x.fen),player,opts).lines[0].move),uci(analyse(new Position(x.fen),classic,opts).lines[0].move)]
  return {theme:x.theme,move,ok:move.map(m=>x.solutions.includes(m))}
 })
 const scores=trials[0].ok.map((_,i)=>trials.filter(x=>x.ok[i]).length)
 const result={settings,outcomes,generated,trained,before:fit.before,after:fit.after,steps:fit.steps,train:fit.train,validation:fit.validation,positions:data.length,scores,trials,player}
 writeFileSync('experiments/smoke.json',JSON.stringify(result,null,2))
 console.log('smoke',scores,outcomes,fit.before,fit.after,generated,trained)
 const games=Array.from({length:40},(_,index)=>compete({...settings,seed:1459,cap:240,index,a:player,b:classic,pool:'validation'}))
 const stats=paired(games,1459)
 writeFileSync('experiments/diagnostic.json',JSON.stringify({seed:1459,cap:240,limit,stats,games},null,2))
 console.log('paired',stats)
 expect(games.length).toBe(40)
},1200000)
