import {it,expect} from 'vitest'
import {readFileSync,writeFileSync} from 'node:fs'
import {paired} from '../src/engine/arena'
it('reports paired score for a deeper search',()=>{
 const packs=[0,1,2,3].map(i=>JSON.parse(readFileSync('experiments/depth/high-'+i+'.json','utf8')))
 const games=packs.flatMap(x=>x.games)
 const stats=paired(games,13671)
 expect(games.length).toBe(40)
 const avgDepth=games.reduce((s,m)=>s+m.depth,0)/games.reduce((s,m)=>s+m.moves.length,0)
 console.log(stats,avgDepth)
 writeFileSync('experiments/depth/high-summary.json',JSON.stringify({stats,avgDepth},null,2))
})
