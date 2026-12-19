import {it,expect} from 'vitest'
import {summary,duel,lines} from './benchmark'
import {initial} from './model'
import {fresh,play} from './training'
it('scores identical players evenly across reversed colors',()=>{
 const a=lines[0]
 expect(summary(duel(a,initial,true)+duel(a,initial,false)).score).toBe(50)
 expect(summary('WWLLDDUU')).toMatchObject({score:50,cut:2,plus:1,minus:1,p:1})
})
it('runs a full paired benchmark on an independent training session',()=>{
 let m=fresh()
 while(m.round-m.cut<50){const gen=play(m);for(;;){const r=gen.next();if(r.done){m=r.value;break}}}
 const candidate=m.guard.candidate
 expect(candidate).not.toEqual(initial)
 expect(m.weights).toEqual(initial)
 const results=lines.map(a=>duel(a,candidate,true)+duel(a,candidate,false)).join('')
 console.log(results,summary(results))
 expect(results).toMatch(/^[WLDU]{40}$/)
},180000)
