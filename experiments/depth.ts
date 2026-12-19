import {readFileSync,writeFileSync} from 'node:fs'
import {compete} from '../src/engine/arena'
import {create} from '../src/engine/neural'
export function chunk(id:number,nodes=1200){
 const {player}=JSON.parse(readFileSync('experiments/smoke.json','utf8'))
 const b={name:'Seed · 731',mode:'neural' as const,net:create('features',731)}
 const limit={depth:2,nodes,ms:0},seed=13671
 const games=Array.from({length:10},(_,i)=>compete({offset:0,seed,limit,cap:240,index:10*id+i,a:player,b,pool:'audit'}))
 writeFileSync('experiments/depth/'+(nodes===1200?'part':'high')+'-'+id+'.json',JSON.stringify({seed,cap:240,a:player,b,limit,games},null,2))
}
