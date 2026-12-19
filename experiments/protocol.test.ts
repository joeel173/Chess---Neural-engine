import {it,expect} from 'vitest'
import {Chess} from 'chess.js'
import {connect,parse} from './uci'
it('converts UCI side-to-move values and ignores bounds',()=>{
 expect(parse('info depth 4 score cp 20 pv e7e5',-1)?.cp).toBe(-20)
 expect(parse('info depth 7 score mate -2 pv f7f5',-1)?.cp).toBeGreaterThan(29000)
 expect(parse('info score cp 12 lowerbound pv e2e4',1)).toBeUndefined()
})
it('negotiates the local UCI stream with a protocol fixture',async()=>{
 const api=await connect(process.execPath,['experiments/fixture.mjs'])
 try{expect((await api.analyse(new Chess(),100)).best).toBe('e2e4')}finally{api.stop()}
},60000)
