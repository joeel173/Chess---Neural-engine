import {useEffect,useRef,useState} from 'react'
import {summary,lines} from './benchmark'
import type {Model} from './training'
type Run={games:number,date:number,results:string,weights:number[]}
const key='paired-benchmark-v1'
export function Benchmark({model}:{model:Model}){
 const [rows,set]=useState<Run[]>(()=>JSON.parse(localStorage.getItem(key)||'[]'))
 const [live,update]=useState<Run|null>(null),[error,warn]=useState('')
 const worker=useRef<Worker|null>(null)
 useEffect(()=>()=>worker.current?.terminate(),[])
 function stop(){worker.current?.terminate();worker.current=null;update(null)}
 function start(){
  const snap={games:model.round-model.cut,date:Date.now(),weights:[...model.weights],results:''}
  const job=new Worker(new URL('./benchmark.worker.ts',import.meta.url),{type:'module'})
  worker.current=job;update(snap);warn('')
  job.onerror=()=>{stop();warn('Test interrupted. Please retry.')}
  job.onmessage=({data})=>{
   if(worker.current!==job)return
   const item={...snap,results:data}
   if(data.length===lines.length*2){
    const next=[item,...rows].slice(0,100)
    stop();set(next)
    try{localStorage.setItem(key,JSON.stringify(next))}catch{warn('History could not be saved.')}
   }else update(item)
  }
  job.postMessage(snap.weights)
 }
 const r=rows[0],s=r&&summary(r.results)
 return <section className="manager" style={{width:'min(700px,78vw)',display:'grid',gap:'1rem'}}>
 <p>Protected v1 vs. original · 20 openings, both colors · 40 games</p>
 <p>{model.guard.accepted} promotions · {model.guard.decision}. Candidate training updates only enter Play after validation.</p>
 <div className="split"><b>{live?'Testing '+live.results.length+' / 40':'Protected v1 · '+(model.round-model.cut)+' training games'}</b>
 <button className="primary" onClick={live?stop:start}>{live?'Stop test':'Run benchmark'}</button></div>
 {live&&<><progress max={40} value={live.results.length}/><p>Testing a frozen copy at {live.games} games. Closing this window stops the test.</p></>}
 {error}
 {s&&<><div className="split"><h2 style={{color:'var(--mint)',fontSize:'1.85rem'}}>{s.score.toFixed(2)}%</h2><b>{s.score===50?'Even score':s.p>=.05||s.cut?'Inconclusive':s.plus>s.minus&&s.score>50?'Stronger on this set':s.minus>s.plus&&s.score<50?'Weaker on this set':'Mixed results'}</b></div>
 <p>Last test at {r.games} training games · {s.wins} wins · {s.loss} losses · {s.draw} draws · {s.cut} capped</p>
 <p>Opening pairs won / lost · {s.plus} / {s.minus} · Two-sided sign test p = {s.p.toPrecision(3)}</p>
 <h3>Score history · 50% is level</h3>
 <svg viewBox="0 0 640 114" style={{width:'100%'}}><path d="M8 57H632" stroke="#90a5bc" strokeDasharray="4 5"/>
 {rows.slice(0,20).reverse().map((row,i,a)=>{
 const x=12+i*616/Math.max(1,a.length-1),v=summary(row.results).score
 return <g key={row.date}><title>{row.games} games · {v}%</title><path d={'M'+x+' 57V'+(107-v)} stroke={v>=50?'#54e9d1':'#ffb978'} strokeWidth="9"/><circle cx={x} cy={107-v} r="4" fill="white"/></g>
 })}</svg>
 <div style={{maxHeight:'145px',overflow:'auto'}}><table><thead><tr>{['Date','Trained','W','L','D','Cap','Score'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{rows.map(row=>{const v=summary(row.results);return <tr key={row.date}><td>{new Date(row.date).toLocaleString('en-GB')}</td><td>{row.games}</td><td>{v.wins}</td><td>{v.loss}</td><td>{v.draw}</td><td>{v.cut}</td><td>{v.score.toFixed(2)}%</td></tr>})}</tbody></table></div></>}
 <p>Fast one-ply search for both sides. A win scores 1, a draw or 200-ply cap scores ½. Capped pairs are excluded from the sign test. Same weights repeat the same test. Results apply to these openings only.</p>
 </section>
}
