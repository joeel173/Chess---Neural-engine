import {fresh,type Model} from './training'
const key='chess-model-v1'
const valid=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x)
const row=(a:unknown)=>Array.isArray(a)&&a.length===8&&a.every((v,i)=>valid(v)&&v>=(i? -2:6)&&v<=(i?3:11))
export function parseModel(data:string):Model{
 const obj=JSON.parse(data)
 if(obj?.architecture!==undefined&&obj.architecture!=='chess-6-8-1-v1')throw Error('Incompatible architecture')
 if(!obj||!row(obj.weights)||!row(obj.previous))throw Error('Incomplete model')
 const m:Model={...fresh(),...obj}
 if(!obj.guard){
  m.guard={...fresh().guard,candidate:[...m.weights],checked:m.round-m.cut,decision:'Legacy candidate · original model protected'}
  m.weights=[...m.guard.champion]
  m.previous=[...m.weights]
  m.rate=Math.min(.05,m.rate)
 }
 if(m.guard.version!==1||!row(m.guard.champion)||!row(m.guard.candidate)||
 !Number.isSafeInteger(m.guard.checked)||m.guard.checked<0||m.guard.checked>m.round-m.cut||
 !Number.isFinite(m.guard.floor)||m.guard.floor<50||m.guard.floor>100||
 !Number.isFinite(m.guard.holdoutFloor)||m.guard.holdoutFloor<50||m.guard.holdoutFloor>100||
 !Number.isSafeInteger(m.guard.accepted)||m.guard.accepted<0||
 !Array.isArray(m.guard.tests)||m.guard.tests.length>50||
 !m.guard.tests.every(t=>Number.isSafeInteger(t.games)&&t.games>=0&&[t.baseline,t.holdout,t.head].every(v=>Number.isFinite(v)&&v>=0&&v<=100)&&typeof t.accepted==='boolean'))throw Error('Invalid protection state')
 m.weights=[...m.guard.champion]
 m.guard.progress=0
 if(obj.elapsed===undefined)m.baseline=m.round-m.cut
 if(!Number.isInteger(m.baseline)||m.baseline<0||m.baseline>m.round-m.cut)throw Error('Invalid history')
 if(!valid(m.explore)||m.explore<0||m.explore>1||!Number.isInteger(m.maxMoves)||m.maxMoves<2||m.maxMoves>500||!Number.isSafeInteger(m.moves)||m.moves<0||!valid(m.trained)||m.trained<0||m.trained>8640000000000000)throw Error('Invalid settings')
 if(!row(m.weights)||!row(m.previous)||![m.seed,m.round,m.white,m.black,m.draws,m.cut].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=4294967295)||
 m.round!==m.white+m.black+m.draws+m.cut||!valid(m.rate)||m.rate<=0||m.rate>2||!valid(m.elapsed)||m.elapsed<0||
 !Array.isArray(m.history)||m.history.length>1000||!m.history.every(row)||!Array.isArray(m.losses)||m.losses.length>1000||!m.losses.every(v=>valid(v)&&v>=0&&v<=4))throw Error('Invalid weights or statistics')
 return Object.fromEntries(Object.keys(fresh()).map(k=>[k,m[k as keyof Model]])) as Model
}
export function restore(){const data=localStorage.getItem(key);return data?parseModel(data):fresh()}
export function save(m:Model){localStorage.setItem(key,JSON.stringify(m))}
