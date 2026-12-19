import {ChartNoAxesCombined,Play,Pause,RotateCcw,Crosshair,Lightbulb,SlidersHorizontal} from 'lucide-react'
import type {Candidate} from './search'
import {signals} from './features'
import {fmt} from './Network'
import {good,bad} from './i18n'
import type {Model} from './training'
import {initial} from './model'

export function explanation(item:Candidate){
 if(item.reason)return item.reason==='Tablas'?'The line ends in a draw.':item.score>0?'Forced checkmate in '+item.reason.slice(1)+'.':'The opponent can force checkmate.'
 const values=item.trace.parts
 const ids=signals.map((_,i)=>i).filter(i=>Math.abs(values[i])>.004).sort((a,b)=>Math.abs(values[b])-Math.abs(values[a]))
 if(!ids.length)return 'Both sides are balanced.'
 const a=ids[0],b=ids.find(i=>values[i]*values[a]<0)??ids[1]
 const desc=(i:number)=>values[i]>0?good[i]:bad[i]
 const s=desc(a)+(b!==undefined?(values[a]*values[b]<0?', but ':' and ')+desc(b):'')
 return s[0].toUpperCase()+s.slice(1)+'.'
}
export function Table({m}:{m:Model}){
 return <table><thead><tr>{['Weight','Initial','Previous','Current','Net change'].map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>
 {initial.map((v,i)=><tr key={i}><td>H{i+1}</td><td>{v.toFixed(3)}</td><td>{m.previous[i].toFixed(4)}</td><td>{m.weights[i].toFixed(4)}</td><td>{fmt(m.weights[i]-v,4)}</td></tr>)}</tbody></table>
}
