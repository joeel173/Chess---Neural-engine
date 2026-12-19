import {describe,expect,it} from 'vitest'
import {Chess} from 'chess.js'
import {features} from './features'
import {evaluate,initial,predict} from './model'
import {search} from './search'
import {game,demoStart,result} from './rules'
import {fresh,play,type Model} from './training'
const start=new Chess().fen()
function round(m:Model){
 const task=play(m)
 for(;;){const r=task.next();if(r.done)return r.value}
}
describe('Modelo y búsqueda',()=>{
 it('la apertura es simétrica y el avance e4 abre líneas',()=>{
  expect(features(start)).toEqual([0,0,0,0,0,0])
  const f=features(game(start,['e4']).fen())
  expect(f[1]).toBeGreaterThan(0)
  expect(f[2]).toBeGreaterThan(0)
 })
 it('las contribuciones suman el valor y cambian de signo con el punto de vista',()=>{
  const a=evaluate(demoStart,initial)
  expect(a.parts.reduce((n,x)=>n+x,0)).toBeCloseTo(a.score,9)
  expect(a.score).toBeCloseTo(-evaluate(demoStart,initial,-1).score)
 })
 it('elige mate aunque haya otras opciones y conserva el historial',()=>{
  const c=game(start,['f3','e5','g4'])
  expect(search(c,initial)[0].san).toBe('Qh4#')
  expect(c.history()).toEqual(['f3','e5','g4'])
  c.move('Qh4#')
  expect(result(c)).toContain('mate')
  expect(search(c,initial)).toHaveLength(0)
 })
 it('vincula cada traza a la posición tras la respuesta prevista',()=>{
  const c=game(start,['e4'])
  for(const x of search(c,initial)){
   const end=game(c.fen(),[x.san,x.reply])
   expect(x.trace.raw).toEqual(features(end.fen()).map(v=>-v))
   expect(x.trace.score).toBeCloseTo(x.score)
  }
 })
 it('aprende del resultado con reproducibilidad y mide la duración de la demo',()=>{
  const m=round(fresh())
  expect(m.white).toBe(1)
  const h=evaluate('6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',initial).h
  expect(predict(h,m.guard.candidate)).toBeGreaterThan(predict(h,initial))
  expect(m.weights).toEqual(initial)
  expect(m).toEqual(round(fresh()))
  let n=m
  for(let i=1;i<16;i++)n=round(n)
  console.log(n)
  expect(n.round-n.cut).toBeGreaterThanOrEqual(2)
  expect(n.black).toBeGreaterThan(0)
 },30000)
})
it('enroque, promoción, captura al paso y tablas',()=>{
 expect(game(start,['e4','e5','Nf3','Nc6','Bc4','Nf6','O-O']).get('f1')?.type).toBe('r')
 expect(game('7k/P7/8/8/8/8/8/7K w - - 0 1',['a8=R+']).get('a8')?.type).toBe('r')
 expect(game(start,['e4','a6','e5','d5','exd6']).get('d5')).toBeUndefined()
 expect(result(new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'))).toContain('stalemate')
 expect(result(game(start,['Nf3','Nf6','Ng1','Ng8','Nf3','Nf6','Ng1','Ng8']))).toContain('repetition')
})
