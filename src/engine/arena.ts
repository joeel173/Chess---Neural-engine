import {Chess} from 'chess.js'
import {Position,uci,code} from './board'
import {analyse,type Budget} from './search'
import {evaluatePosition,type Player} from './evaluation'
import {targets,rng,type Example} from './neural'
export const version='arena-1.0'
export type Pool='train'|'validation'|'promotion'|'audit'
const families={
 train:['e4 e5','d4 d5','e4 c5','c4 Nf6','Nf3 d5','g3 d5','e4 c6','d4 Nf6'],
 validation:['e4 d5','c4 e5','d4 f5','e4 Nf6'],
 promotion:['e4 e6','d4 d6','c4 c5','Nf3 Nf6','e4 g6','d4 c5'],
 audit:['e4 d6','Nf3 c5','b3 e5','d4 e6','c4 e6','e4 Nc6']
}
export function opening(pool:Pool,index:number,seed:number){
 const group=families[pool],line=group[index%group.length]
 const random=rng(seed+Math.imul(index+1,9013))
 const b=new Chess()
 for(const s of line.split(' '))b.move(s)
 for(let i=0;i<6;i++){
  const options=b.moves({verbose:true})
  const reasonable=options.filter(m=>m.piece!=='k'&&m.piece!=='q'&&!m.captured&&!m.san.includes('+'))
  const list=reasonable.length?reasonable:options
  if(!list.length)break
  b.move(list[Math.floor(random()*list.length)])
 }
 return {family:line,moves:b.history({verbose:true}).map(m=>m.lan),key:b.fen().split(' ').slice(0,4).join(' ')}
}
export type Job={index:number,seed:number,pool:Pool,a:Player,b:Player,limit:Budget,cap:number,offset:number,legacyA?:boolean,legacyB?:boolean,start?:string[],startFen?:string,hold?:boolean}
export type Outcome='W'|'D'|'L'|'U'
export type Frame={fen:string,last:string,before:string,ply:number,game:number}
export type Match={index:number,family:string,opening:string,result:Outcome,moves:string[],pgn:string,nodes:number,depth:number,elapsed:number,examples:Example[],last?:Frame,startFen?:string}
// Fixed historic policy, same seven-move shortlist and all responses, with a pluggable evaluator.
export function shallow(p:Position,model:Player){
 const side=p.side
 let nodes=0
 const staticScore=()=>{
  nodes++
  const moves=p.moves()
  return !moves.length?(p.check()?-p.side*side*30000:0):p.drawn()?0:evaluatePosition(p,model)*side
 }
 const list=p.moves().map(move=>{p.make(move);const score=staticScore();p.undo();return {move,score}}).sort((a,b)=>b.score-a.score).slice(0,7)
 for(const x of list){
  p.make(x.move)
  const replies=p.moves()
  if(replies.length&&!p.drawn()){
   x.score=Infinity
   for(const r of replies){p.make(r);x.score=Math.min(x.score,staticScore());p.undo()}
  }
  p.undo()
 }
 return {lines:list.sort((a,b)=>b.score-a.score),stats:{nodes,depth:2}}
}
export function compete(job:Job,report?:(f:Frame)=>void):Match{
 const {index,seed,pool,a,b,cap,limit}=job,t=performance.now()
 const pair=(index>>1)+job.offset,white=index%2===0
 const random=rng(seed+Math.imul(index+1,1729))
 const start=job.startFen?{family:'Endgame',moves:[]}:job.start?{family:job.start.slice(0,2).join(' '),moves:job.start}:opening(job.hold?'validation':pool,pair,seed)
 const c=new Chess(job.startFen),p=new Position(c.fen())
 for(const m of start.moves){c.move(m);p.make(code(m))}
 const key=p.fen().split(' ').slice(0,4).join(' ')
 let nodes=0,depth=0,last:Frame|undefined,result:Outcome='U',frameAt=0
 const moves:string[]=[],examples:Example[]=[]
 for(let ply=0;ply<=cap;ply++){
  const turn=(p.side===1)===white
  if(!p.moves().length){result=p.check()?turn?'L':'W':'D';break}
  if(p.drawn()){result='D';break}
  if(ply===cap)break
  const player=turn?a:b
  const r=(turn?job.legacyA:job.legacyB)?shallow(p,player):analyse(p,player,limit)
  if(!r.lines.length)throw Error('Missing root move')
  nodes+=r.stats.nodes;depth+=r.stats.depth
  const pick=pool==='train'&&random()<.1&&Math.abs(r.lines[0].score)<29000?Math.floor(random()*Math.min(3,r.lines.length)):0
  const chosen=uci(r.lines[pick].move),before=p.fen()
  if(pool==='train'){
   const pieces=before.split(' ')[0].replace(/[^a-z]/ig,'').length
   examples.push({fen:before,chosen,game:(job.hold?'hold/':'')+seed+'-'+pair,ply,score:r.lines[0].score*p.side,target:0,phase:pieces<=12?'end':ply<12?'opening':'middle',result:null,source:'self',generation:player.name})
  }
  moves.push(chosen);p.make(code(chosen))
  last={fen:p.fen(),before,last:chosen,game:index+1,ply:ply+1}
  if(report&&performance.now()-frameAt>=90){report(last);frameAt=performance.now()}
 }
 const tag=result==='U'?'*':result==='D'?'1/2-1/2':(result==='W')===white?'1-0':'0-1'
 if(pool!=='train'){
  c.header('Event','Chess Lab '+version,'White',white?a.name:b.name,'Black',white?b.name:a.name,'Result',tag,'Round',String(index+1),'Termination',result==='U'?'ply limit':'normal')
  for(const s of moves)c.move(s)
  if(c.fen()!==p.fen())throw Error('Replay mismatch')
 }
 const reward=tag==='*'?null:tag==='1-0'?1:tag==='0-1'?-1:0
 return {index,family:job.startFen?'Endgame':start.family,opening:key,result,moves,pgn:pool==='train'?'':c.pgn(),depth,nodes,last,examples:targets(examples,reward),elapsed:performance.now()-t,startFen:job.startFen}
}
export function paired(matches:Match[],seed:number){
 const byId=new Map(matches.map(m=>[m.index,m]))
 const points={W:1,D:.5,L:0,U:0}
 const pairs:number[]=[],seen=new Set<string>()
 let wins=0,losses=0,draws=0,caps=0,plus=0,minus=0
 for(const m of matches){
  if(m.result==='W')wins++;else if(m.result==='D')draws++;else if(m.result==='L')losses++;else caps++
  if(m.index%2||seen.has(m.opening))continue
  const other=byId.get(m.index+1)
  if(!other||other.opening!==m.opening||other.result==='U'||m.result==='U')continue
  const point=50*(points[m.result]+points[other.result])
  pairs.push(point);seen.add(m.opening)
  if(point>50)plus++;else if(point<50)minus++
 }
 const random=rng(seed),n=pairs.length,samples:number[]=[]
 if(n>=2)for(let k=0;k<2000;k++){
  let sum=0
  for(let i=0;i<n;i++)sum+=pairs[Math.floor(random()*n)]
  samples.push(sum/n)
 }
 samples.sort((a,b)=>a-b)
 const total=plus+minus
 let term=2**-total,prob=term
 for(let i=1;i<=Math.min(plus,minus);i++){term*=(total+1-i)/i;prob+=term}
 return {n,wins,losses,draws,caps,plus,minus,p:Math.min(1,2*prob),score:n?pairs.reduce((a,b)=>a+b)/n:null,low:samples[50]??null,high:samples[1949]??null}
}
export function verdict(s:ReturnType<typeof paired>,games:number,attempt:number){
 const alpha=.05/(attempt*(attempt+1))
 if(games<200||s.n*2!==games||s.caps||s.p>alpha||s.low===null||s.high===null)return 'Inconclusive'
 return s.low>50&&s.plus>s.minus?'Promoted':s.high<50&&s.minus>s.plus?'Rejected':'Inconclusive'
}
