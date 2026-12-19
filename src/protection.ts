import {initial} from './model'
import {lines,duelSteps,summary} from './benchmark'
import type {Model} from './training'
export const interval=128
export const holdouts=['b3 d5 Bb2 Nf6 e3','g3 d5 Bg2 e5 d3','e4 e5 Nc3 Nf6 Bc4','d4 d5 Nf3 Nf6 e3','c4 Nf6 g3 e6 Bg2','e4 e6 d4 d5 Nd2','d4 Nf6 Bg5 e6 e4','e4 c5 Nf3 Nc6 Bb5']
export const guardState=()=>({version:1,champion:[...initial],candidate:[...initial],floor:50,holdoutFloor:50,checked:0,tests:[] as {games:number,baseline:number,holdout:number,head:number,accepted:boolean}[],accepted:0,decision:'Protected · original model',progress:0})
export function decision(base:string,hold:string,head:string,floor:number,holdFloor:number){
 const b=summary(base),h=summary(hold),v=summary(head)
 return !b.cut&&!h.cut&&!v.cut&&b.score>=Math.max(50,floor)&&h.score>=Math.max(50,holdFloor)&&v.score>50&&v.plus>v.minus&&v.p<=.1
}
export function* qualify(m:Model){
 const g=m.guard,candidate=[...g.candidate],champion=[...g.champion]
 const completed=m.round-m.cut
 const groups=[{positions:lines,opponent:initial},{positions:holdouts,opponent:initial},{positions:holdouts,opponent:champion}]
 const results=['','','']
 const total=groups.reduce((n,x)=>n+x.positions.length*2,0)
 let done=0
 for(let k=0;k<groups.length;k++)for(const line of groups[k].positions)for(const white of [true,false]){
  const gen=duelSteps(line,candidate,white,groups[k].opponent)
  for(;;){
   const r=gen.next()
   if(r.done){results[k]+=r.value;done++;break}
   yield {progress:done/total,label:'Validation · '+done+' / '+total}
  }
 }
 const [base,hold,head]=results.map(summary)
 const accepted=decision(...results as [string,string,string],g.floor,g.holdoutFloor)
 const test={games:completed,baseline:base.score,holdout:hold.score,head:head.score,accepted}
 const nextGuard={...g,checked:completed,progress:0,decision:accepted?'Promoted · passed all checks':head.p<=.025&&head.score<50&&!head.cut?'Rejected · restored champion':'Inconclusive · candidate retained',accepted:g.accepted+(accepted?1:0),tests:[...g.tests,test].slice(-50)}
 if(accepted){
  nextGuard.champion=candidate
  nextGuard.floor=base.score
  nextGuard.holdoutFloor=hold.score
 }else if(head.p<=.025&&head.score<50&&!head.cut) nextGuard.candidate=[...champion]
 return {...m,weights:[...nextGuard.champion],previous:[...m.weights],guard:nextGuard}
}
