import {it,expect} from 'vitest'
import {decision,qualify,interval} from './protection'
import {fresh,play} from './training'
import {parseModel} from './storage'
import {initial} from './model'
import {fit} from './fast'
import {Chess} from 'chess.js'
it('rejects weaker, tied, capped and weak-evidence candidates',()=>{
 expect(decision('WWWW','WWWW','WWWW',50,50)).toBe(false)
 expect(decision('WWWWWWWW','WWWWWWWW','DDDDDDDD',50,50)).toBe(false)
 expect(decision('WWWWWWWW','WWWWWWWW','WWWWWWWWWW',90,90)).toBe(true)
 expect(decision('WWWWWWWW','WWWWWWWD','WWWWWWWW',100,100)).toBe(false)
 expect(decision('UUWWWWWW','WWWWWWWW','WWWWWWWW',50,50)).toBe(false)
 expect(decision('LLLLLLLL','WWWWWWWW','WWWWWWWW',50,50)).toBe(false)
})
it('persists protected state and rejects damaged gate state',()=>{
 const m=fresh()
 m.guard.candidate=[8,.2,.3,.2,.5,1,.1,.1]
 m.round=16;m.draws=16;m.guard.checked=16
 expect(parseModel(JSON.stringify(m))).toEqual(m)
 expect(()=>parseModel(JSON.stringify({...m,guard:{...m.guard,floor:40}}))).toThrow()
})
it('training changes only the candidate and yields legal synchronized snapshots',()=>{
 const m=fresh(),gen=play(m)
 for(;;){
  const r=gen.next()
  if(r.done){
   expect(r.value.weights).toEqual(initial)
   expect(r.value.guard.candidate).not.toEqual(initial)
   break
  }
  const b=new Chess(r.value.before)
  b.move(r.value.last)
  expect(b.fen()).toBe(r.value.fen)
  expect(r.value.w).toEqual(m.guard.candidate)
 }
})
it('learning steps are bounded even at aggressive requested rates',()=>{
 const m=fresh(),batch=[{h:[1,1,1,1,1,1,1,1],target:-1}]
 const a=fit(m.guard.candidate,batch,2)
 expect(a.weights.every((v,i)=>Math.abs(v-initial[i])<=.011)).toBe(true)
})
it('a qualification round never promotes identical weights',()=>{
 const m=fresh()
 const gen=qualify(m)
 let steps=0
 for(;;){
  const r=gen.next()
  if(r.done){
   expect(r.value.guard.accepted).toBe(0)
   expect(r.value.guard.floor).toBe(50)
   expect(r.value.weights).toEqual(initial)
   expect(r.value.guard.tests).toHaveLength(1)
   console.log('Validation steps',steps,'test',r.value.guard.tests[0])
   break
  }
  expect(r.value.progress).toBeGreaterThanOrEqual(0)
  steps++
 }
},180000)
