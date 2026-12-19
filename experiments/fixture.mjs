// Protocol fixture only. It has no chess engine and cannot be used for labels.
import {createInterface} from 'node:readline'
createInterface({input:process.stdin}).on('line',s=>{
 if(s==='uci')console.log('id name Protocol fixture\nuciok')
 if(s==='isready')console.log('readyok')
 if(s.startsWith('go '))console.log('info depth 1 multipv 1 score cp 18 pv e2e4\nbestmove e2e4')
})
