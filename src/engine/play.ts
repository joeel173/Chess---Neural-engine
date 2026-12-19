import {Chess} from 'chess.js'
import {Position,uci,code} from './board'
import {analyse,MATE,type Budget} from './search'
import {type Player,evaluatePosition} from './evaluation'
import {plain} from '../rules'
import {evaluate,initial} from '../model'
import type {Candidate} from '../search'
export function rootFrom(c:Chess){
 const history=c.history({verbose:true})
 const p=new Position(history[0]?.before??c.fen())
 for(const m of history)p.make(code(m.lan))
 if(p.fen()!==c.fen())throw Error('Position mismatch')
 return p
}
export function runPlay(c:Chess,model:Player,limits:Budget){
 const result=analyse(rootFrom(c),model,limits)
 const sign=c.turn()==='w'?1:-1,w=model.weights??initial
 const list:Candidate[]=result.lines.slice(0,4).map(l=>{
  const copy=new Chess(c.fen())
  const path=l.pv.map(m=>copy.move(uci(m)))
  const root=path[0],reply=path[1],mate=Math.abs(l.score)>29000
  return {...plain(root),direct:evaluate(root.after,w,sign),trace:evaluate(reply?.after??root.after,w,sign),score:l.score/100,
   reason:mate?(l.score<0?'−':'')+'M'+Math.ceil((MATE-Math.abs(l.score))/2):'',reply:reply?.san??'',
   pv:path.map(x=>x.san),visited:l.visited,pruned:l.pruned,sample:l.sample,position:reply?.after??root.after,immediate:root.after,rootSign:sign,
   staticScore:evaluatePosition(new Position(copy.fen()),model)*sign/100}
 })
 return {list,stats:result.stats,model}
}
