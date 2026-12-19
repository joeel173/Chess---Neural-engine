import {Chess,type Move} from 'chess.js'
import {evaluate,type Trace} from './model'
import {plain} from './rules'
export type Candidate=ReturnType<typeof plain>&{trace:Trace,direct:Trace,score:number,reply:string,reason:string,pv?:string[],visited?:number,pruned?:number,sample?:string,position?:string,immediate?:string,rootSign?:number,staticScore?:number}
function terminal(c:Chess,sign:number){
 if(c.isCheckmate())return {score:(c.turn()==='w'?-1:1)*sign*100,reason:'Mate'}
 if(c.isDraw())return {score:0,reason:'Tablas'}
}
export function search(c:Chess,w:number[]){
 if(c.isGameOver())return []
 const sign=c.turn()==='w'?1:-1
 const after=(m:Move)=>evaluate(m.after,w,sign)
 const short=c.moves({verbose:true}).map(m=>({m,v:m.san.endsWith('#')?100:after(m).score}))
 .sort((a,b)=>b.v-a.v).slice(0,7)
 const list:Candidate[]=[]
 for(const {m} of short){
  c.move(m)
  const end=terminal(c,sign)
  let trace=after(m),score=end?.score??Infinity,reason=end?.reason??'',reply=''
  if(!end)for(const r of c.moves({verbose:true})){
   const t=after(r)
   c.move(r)
   const status=terminal(c,sign)
   c.undo()
   const v=status?.score??t.score
   if(v<score){score=v;trace=t;reason=status?.reason??'';reply=r.san}
  }
  c.undo()
  list.push({...plain(m),trace,direct:after(m),score,reason,reply})
 }
 return list.sort((a,b)=>b.score-a.score).slice(0,4)
}
