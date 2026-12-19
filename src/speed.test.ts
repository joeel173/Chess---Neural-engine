import {it,expect} from 'vitest'
import {duel,lines} from './benchmark'
import {Chess} from 'chess.js'
import {activate,dot} from './model'
import {features} from './features'
function oldDuel(line:string,w:number[],white:boolean){
 const c=new Chess()
 for(const san of line.split(' '))c.move(san)
 for(let i=0;i<200&&!c.isGameOver();i++){
  const side=c.turn()==='w',weights=side===white?w:initial
  const choices=c.moves({verbose:true})
  let best=choices[0],value=-Infinity
  for(const move of choices){
   const score=move.san.endsWith('#')?100:dot(activate(features(move.after)).h,weights)*(side?1:-1)
   if(score>value){best=move;value=score}
  }
  c.move(best)
 }
 return c.isCheckmate()?((c.turn()==='w')===white?'L':'W'):c.isDraw()?'D':'U'
}
import {initial} from './model'
it('preserves benchmark outcomes while accelerating repeat positions',()=>{
 const selected=lines.slice(0,6)
 let t=performance.now()
 const old=selected.map(line=>oldDuel(line,initial,true)+oldDuel(line,initial,false)).join('')
 const before=performance.now()-t
 t=performance.now()
 const now=selected.map(line=>duel(line,initial,true)+duel(line,initial,false)).join('')
 const after=performance.now()-t
 expect(now).toBe(old)
 console.log('Same 12 benchmark games · old',before.toFixed(0),'ms · cached',after.toFixed(0),'ms')
},180000)
