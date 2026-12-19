import {it,expect} from 'vitest'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {compete,paired} from '../src/engine/arena'
import {create} from '../src/engine/neural'
import {classic} from '../src/engine/evaluation'
import {initial} from '../src/model'
it('frozen exploratory comparison on separate audit openings',()=>{
 const {player,settings}=JSON.parse(readFileSync('experiments/smoke.json','utf8'))
 const limit=settings.limit
 for(const [i,b] of [{name:'Seed · 731',mode:'neural' as const,net:create('features',731)},classic,{name:'Original',mode:'legacy' as const,weights:initial}].entries()){
  const seed=9317+i,file='experiments/audit-'+seed+'.json'
  if(existsSync(file))continue
  const games=Array.from({length:200},(_,index)=>compete({offset:0,seed,limit,cap:240,index,a:player,b,pool:'audit'}))
  const stats=paired(games,seed)
  writeFileSync(file,JSON.stringify({seed,cap:240,a:player,b,limit,stats,games},null,2))
  console.log('audit',seed,stats)
  expect(games.length).toBe(200)
 }
},1200000)
