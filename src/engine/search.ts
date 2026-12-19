import {Position,uci,price} from './board'
import {evaluatePosition,type Player} from './evaluation'
export const MATE=30000
export type Budget={depth:number,nodes:number,ms:number,tt?:boolean,order?:boolean,quiet?:boolean}
export type Line={move:number,score:number,pv:number[],visited:number,pruned:number,sample?:string}
type Entry={d:number,v:number,flag:'lower'|'upper'|'exact',pv:number[],context:bigint}
const stop=Symbol('budget')
const stored=(v:number,ply:number)=>Math.abs(v)>29000?v+Math.sign(v)*ply:v
const open=(v:number,ply:number)=>stored(v,-ply)
export function analyse(p:Position,model:Player,limits:Budget){
 const start=performance.now(),deadline=limits.ms?start+limits.ms:Infinity
 let nodes=0,depth=0,cuts=0,hits=0,qnodes=0,seldepth=0
 let sample:string|undefined
 const table=new Map<bigint,Entry>(),killers:number[][]=[],history=new Int32Array(4096)
 const mate=(v:number)=>Math.abs(v)>29000
 const capture=(m:number)=>!!p.b[m>>6&63]||!!(m>>12)||((m>>6&63)===p.ep&&Math.abs(p.b[m&63])===1)
 function ordered(list:number[],hint:number,ply:number){
  if(limits.order===false)return list
  const k=killers[ply]??[]
  const weight=(m:number)=>m===hint?1e8:capture(m)?1e6+price[Math.abs(p.b[m>>6&63])]*10-price[Math.abs(p.b[m&63])]+price[m>>12]*10:k.includes(m)?500000:history[m&4095]
  return list.sort((a,b)=>weight(b)-weight(a))
 }
 function visit(d:number,alpha:number,beta:number,ply:number,path:number[],q:number,context:bigint):number{
  if(nodes>=limits.nodes||(!(nodes%32)&&performance.now()>=deadline))throw stop
  nodes++;seldepth=Math.max(seldepth,ply)
  const check=p.check()
  if(p.drawn())return check&&!p.moves().length?-MATE+ply:0
  const key=p.hash,entry=limits.tt===false?undefined:table.get(key)
  const low=alpha
  if(d>0&&entry&&entry.d>=d&&entry.context===context){
   const v=open(entry.v,ply)
   if(entry.flag==='exact'||entry.flag==='upper'&&v<=alpha||entry.flag==='lower'&&v>=beta){
    hits++;path.push(...entry.pv);return v
   }
  }
  let moves=p.moves()
  if(!moves.length)return check?-MATE+ply:0
  let best=-Infinity
  if(d<=0){
   qnodes++
   if(!check){
    best=evaluatePosition(p,model)*p.side
    if(limits.quiet===false||q>=7||best>=beta)return best
    alpha=Math.max(alpha,best);moves=moves.filter(capture)
   }
   if(q>=16&&check){
    // No stand-pat in check even at the emergency extension cap.
    for(const m of moves){
     p.make(m)
     try{const v=-evaluatePosition(p,model)*p.side;if(v>best){best=v;path.splice(0,path.length,m)}}finally{p.undo()}
    }
    return best
   }
  }
  for(const m of ordered(moves,entry?.pv[0]??0,ply)){
   const tail:number[]=[]
   p.make(m)
   let v:number
   try{v=-visit(d-1,-beta,-alpha,ply+1,tail,d<=0?q+1:0,p.half?BigInt.asUintN(64,context*1099511628211n^key):0n)}
   finally{p.undo()}
   if(v>best){best=v;path.splice(0,path.length,m,...tail)}
   if(v>alpha)alpha=v
   if(alpha>=beta){
    cuts++
    if(!sample&&moves.length>1){
     const idx=moves.indexOf(m)
     if(idx+1<moves.length)sample='Ply '+(ply+1)+' · '+uci(m)+' cut '+(moves.length-idx-1)+' unsearched'
    }
    if(d>0&&!capture(m)){
     const a=killers[ply]??=[]
     if(a[0]!==m){a.unshift(m);a.length=Math.min(2,a.length)}
     history[m&4095]+=d*d
    }
    break
   }
  }
  if(d>0&&limits.tt!==false&&table.size<65536)
   table.set(key,{d,v:stored(best,ply),flag:best<=low?'upper':best>=beta?'lower':'exact',pv:path.slice(),context})
  return best
 }
 const root=p.moves()
 let result:Line[]=[],partial:Line[]=[],fallback=false
 if(root.length&&!p.drawn()){
  let order=ordered(root,0,0)
  for(let d=1;d<=limits.depth;d++){
   const completed:Line[]=[]
   try{
    for(const m of order){
     sample=undefined
     const pv:number[]=[],before=nodes,k=cuts,key=p.hash
     p.make(m)
     let score:number
     try{score=-visit(d-1,-Infinity,Infinity,1,pv,0,p.half?key:0n)}finally{p.undo()}
     completed.push({move:m,score,pv:[m,...pv],visited:nodes-before,pruned:cuts-k,sample})
    }
   }catch(e){if(e!==stop)throw e;partial=completed;break}
   result=completed.sort((a,b)=>b.score-a.score)
   depth=d;order=result.map(x=>x.move)
   if(mate(result[0].score)&&MATE-Math.abs(result[0].score)<=d)break
  }
  if(!depth){
   fallback=true
   // Never exceed the node budget by silently rescoring the entire root.
   result=partial.length?partial.sort((a,b)=>b.score-a.score):[{move:order[0],pv:[order[0]],score:0,visited:0,pruned:0}]
  }
 }
 const elapsed=performance.now()-start
 return {lines:result,stats:{depth,seldepth,nodes,hits,cuts,qnodes,elapsed,nps:Math.round(1000*nodes/Math.max(.01,elapsed)),fallback,pv:result[0]?.pv.map(uci)??[]}}
}
export type Stats=ReturnType<typeof analyse>['stats']
export const presets:Record<string,Budget>={
 Beginner:{depth:1,nodes:800,ms:100,quiet:false},Casual:{depth:2,nodes:4000,ms:250},
 Intermediate:{depth:4,nodes:40000,ms:500},Advanced:{depth:6,nodes:120000,ms:1000},
 Expert:{depth:9,nodes:500000,ms:2000},'Maximum Strength':{depth:15,nodes:3000000,ms:5000}
}
