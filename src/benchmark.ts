import {Chess} from 'chess.js'
import {initial,activate,dot} from './model'
import {features} from './features'
import {value as fastValue} from './fast'
import {rankedMoves} from './fastMoves'
export const lines=['e4 e5 Nf3 Nc6 Bb5','e4 c5 Nf3 d6 d4 cxd4 Nxd4','e4 e6 d4 d5 Nc3','e4 c6 d4 d5 e5','d4 d5 c4 e6 Nc3','d4 Nf6 c4 g6 Nc3 Bg7','d4 Nf6 c4 e6 Nc3 Bb4','c4 e5 Nc3 Nf6','Nf3 d5 g3 c5','e4 d5 exd5 Qxd5 Nc3','e4 e5 f4 exf4','e4 e5 Nf3 Nf6','d4 f5 g3 Nf6','e4 d6 d4 Nf6 Nc3 g6','d4 d5 Bf4 Nf6','e4 c5 Nc3 Nc6 f4','e4 e5 Bc4 Nf6 d3','d4 Nf6 c4 c5 d5','e4 g6 d4 Bg7','c4 c5 Nc3 Nc6']
export function* duelSteps(line:string,w:number[],white:boolean,opponent=initial){
 const c=new Chess()
 for(const san of line.split(' '))c.move(san)
 for(let i=0;i<200;i++){
  if(c.isGameOver())break
  const side=c.turn()==='w',weights=side===white?w:opponent
  c.move(rankedMoves(c,weights)[0].move)
  yield i
 }
 if(c.isCheckmate())return (c.turn()==='w')===white?'L':'W'
 return c.isDraw()?'D':'U'
}
export function duel(line:string,w:number[],white:boolean,opponent=initial){
 const task=duelSteps(line,w,white,opponent)
 for(;;){const r=task.next();if(r.done)return r.value}
}
export function summary(s:string){
 const count=(c:string)=>s.split(c).length-1
 const wins=count('W'),loss=count('L'),draw=count('D'),cut=count('U')
 let plus=0,minus=0
 for(let i=0;i+1<s.length;i+=2){
  const pair=s.slice(i,i+2)
  if(pair.includes('U'))continue
  const net=[...pair].reduce((v,x)=>v+(x==='W'?1:x==='L'?-1:0),0)
  if(net>0)plus++
  if(net<0)minus++
 }
 const n=plus+minus
 let term=2**-n,sum=term
 for(let i=1;i<=Math.min(plus,minus);i++){term*=(n-i+1)/i;sum+=term}
 return {wins,loss,draw,cut,plus,minus,score:100*(wins+.5*(draw+cut))/s.length,p:Math.min(1,2*sum)}
}
