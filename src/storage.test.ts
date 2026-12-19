import {it,expect} from 'vitest'
import {fresh} from './training'
import {parseModel} from './storage'
it('conserva pesos históricos sin inventar mediciones de tiempo',()=>{
 const old={seed:42,weights:[8,.4,.6,.4,.3,1,.1,.4],previous:fresh().weights,white:6,black:2,draws:0,round:10,cut:2,losses:[.4]}
 const m=parseModel(JSON.stringify(old))
 expect(m.guard.candidate).toEqual(old.weights)
 expect(m.weights).toEqual(fresh().weights)
 expect(m.baseline).toEqual(8)
 expect(parseModel(JSON.stringify(m))).toEqual(m)
})
it('rechaza arquitecturas distintas, estadísticas inconsistentes y pesos fuera de rango',()=>{
 for(const bad of [{architecture:'otro'},{white:100},{weights:[9]},{weights:[99,0,0,0,0,0,0,0]}])
 expect(()=>parseModel(JSON.stringify({...fresh(),...bad}))).toThrow()
})
