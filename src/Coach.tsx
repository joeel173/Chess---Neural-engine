import {useState,useMemo} from 'react'
import {Chess} from 'chess.js'
import {Play,Pause,Square,SlidersHorizontal,Activity} from 'lucide-react'
import {initial,evaluate} from './model'
import {fresh,type Model} from './training'
import {parseModel} from './storage'
import {Table} from './Panels'
import {Board} from './Board'
import {Network} from './Network'
import {rates,states} from './i18n'
export const games=(m:Model)=>m.round-m.cut
const colors=['#56ead3','#a58aff','#f8ae73','#75baff','#fb8ca6','#95dd84','#ffe893','#b7c8e0']
const time=(s:number)=>[Math.floor(s/3600),Math.floor(s/60)%60,Math.floor(s)%60].map(n=>String(n).padStart(2,'0')).join(':')
function Chart({lines,title,offset}:{lines:number[][],title:string,offset:number}){
 const [disabled,set]=useState<number[]>([]),[hover,at]=useState(-1)
 const all=lines.flatMap((l,i)=>disabled.includes(i)?[]:l),min=Math.min(0,...all),max=Math.max(.001,...all),n=lines[0].length
 const points=(l:number[])=>l.map((v,i)=>[100*i/Math.max(1,n-1),97-94*(v-min)/(max-min)].join(',')).join(' ')
 return <div className="chart"><h3>{title}{lines.length===1?<strong>{lines[0].at(-1)?.toFixed(4)??'—'}</strong>:<span>{lines.map((_,i)=><button key={i} style={{color:colors[i],opacity:disabled.includes(i)?.3:1}} onClick={()=>set(disabled.includes(i)?disabled.filter(k=>k!==i):[...disabled,i])}>H{i+1}</button>)}</span>}</h3>
 <div className="graph"><label>{max.toFixed(2)}</label><label>{min.toFixed(2)}</label>
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" onMouseLeave={()=>at(-1)} onMouseMove={e=>at(Math.round(e.nativeEvent.offsetX/e.currentTarget.clientWidth*(n-1)))}>
 <defs><linearGradient id="wash" x2="0" y2="1"><stop stopColor="#52ebcd" stopOpacity=".23"/><stop offset="1" stopColor="#52ebcd" stopOpacity="0"/></linearGradient></defs>
 {lines.map((l,i)=>disabled.includes(i)||!l.length?null:<g key={i}>{lines.length===1&&<polygon points={'0,100 '+points(l)+' 100,100'} fill="url(#wash)"/>}<polyline vectorEffect="non-scaling-stroke" points={points(l)} strokeWidth="2" fill="none" stroke={colors[i]}/></g>)}
 </svg><div className="split"><small>{n?'#'+(offset+1):'—'}</small><small>{n?'#'+(offset+n):'—'}</small></div>
 {hover>=0&&hover<n&&<div className="tip">#{offset+hover+1} {lines.map((l,i)=>!disabled.includes(i)&&<span key={i} style={{color:colors[i]}}> {l[hover].toFixed(3)}</span>)}</div>}</div></div>
}
type Props={m:Model,origin:Model,state:string,demo:boolean,visible:boolean,live:any,start:(n:number)=>void,pause:()=>void,stop:()=>void,goal:number,base:number,rate:number,setRate:(r:number)=>void,manage:()=>void,motion:boolean}
export function Coach({m,origin,state,demo,visible,live,start,pause,stop,goal,base,rate,setRate,manage,motion}:Props){
 const [target,set]=useState('50'),[custom,count]=useState('25'),[range,filter]=useState(100)
 const n=games(m),run=state==='running',paused=state==='paused',limit=Number(target==='Custom'?custom:target)
 const ok=Number.isInteger(limit)&&limit>=0&&limit<=1000000&&(target!=='Custom'||limit>0)
 const c=useMemo(()=>{const b=new Chess(live?.before);if(live)b.move(live.last);return b},[live])
 const trace=evaluate(c.fen(),live?.w??m.weights)
 const session=n-games(origin),seconds=Math.max(0,((Math.max(live?.elapsed??0,m.elapsed))-origin.elapsed)/1000),gps=seconds?session/seconds:0
 const done=demo?m.round:n-base,stat=[m.white,m.black,m.draws,m.cut]
 const history=m.history.slice(-range),loss=m.losses.slice(-range)
 return <>
 <div className="metrics">{['Games Played','Games / Sec','Prediction Error','Elapsed Time'].map((l,i)=><div key={l}><small>{l}</small><b>{[n,gps.toFixed(2),m.losses.at(-1)?.toFixed(4)??'—',time(seconds)][i]}</b><span>{['+'+session+' this session','Session average','Last completed game','Active session'][i]}</span></div>)}</div>
 <div className="lab">
 <section className="monitor"><h2><i className="led"/>Live Self-Play <small>{live?'#'+live.game:'Ready'}</small></h2>
 <Board c={c} side="w" orientation="w" locked play={()=>{}} demo end="" thinking={false} score={trace.score} motion={motion&&rate>0&&rate<=2}/>
 <div className="split"><span>Move {live?.ply??0} · {live?.last??'—'}</span><b>{live?.lastResult?'Last · '+live.lastResult:'White vs Black'}</b></div></section>
 <section className="stream"><h2><Activity/>Neural Network <small>{live?.change?'Weight update':'White perspective'}</small></h2>
 {visible&&<Network trace={trace} epoch={live?.game+'-'+live?.ply+'-'+live?.complete} fire={run&&motion} beat={rate?Math.max(45,345/rate):75} tech={false} delta={live?.change??undefined}/>}
 <div className="split"><span>{rate?'Playback speed':'Live sampled view'}</span><div className="speeds">{rates.map(s=><button key={s} disabled={demo} aria-pressed={rate===parseInt(s)||!rate&&s==='MAX'} onClick={()=>setRate(parseInt(s)||0)}>{s}</button>)}</div></div></section>
 <section className="controlsLab"><div className="split"><h2>Training</h2><strong>{run&&m.guard.decision.startsWith('Validation')?'Validating':states[state]}</strong></div>
 <small title="Only candidates that pass the baseline, holdout and champion tests enter Play.">{m.guard.decision} · {m.guard.accepted} promotions</small>
 <label>Training target</label>
 <select disabled={demo||run||paused} value={target} onChange={e=>set(e.target.value)}>{demo?<option>24 episodes</option>:<>{[10,50,100,500,1000,5000,10000].map(v=><option key={v} value={v}>{v.toLocaleString('en-US')} games</option>)}<option value="0">Continuous</option><option>Custom</option></>}</select>
 {target==='Custom'&&<input type="number" value={custom} disabled={run||paused} onChange={e=>count(e.target.value)}/>}
 <div className="split"><small>{goal?done+' / '+goal:run?'Continuous':'Progress'}</small><small>{goal?Math.round(done/goal*100)+'%':''} {goal&&session>2&&run&&gps?' · '+time((goal-done)/gps)+' left':''}</small></div>
 <progress value={goal?done:run?undefined:0} max={goal||1}/>
 <div className="controls"><button className="primary" data-testid="train" disabled={demo||!ok} onClick={()=>run?pause():start(limit)}>{run?<Pause/>:<Play/>}{run?'Pause':paused?'Resume':'Start Training'}</button>
 <button disabled={demo||!run&&!paused} onClick={stop}><Square/>Stop</button></div>
 <button disabled={demo} onClick={manage}><SlidersHorizontal/>Model Manager</button>
 <div className="split"><small>Total moves · {m.moves+(live&&!live.complete?live.ply:0)}</small><small>Updates · {n}</small></div>
 <h3>Game Outcomes</h3><div className="outcomes">{stat.map((x,i)=><i key={i} style={{width:100*x/Math.max(1,m.round)+'%',background:colors[i]}}/>)}</div>
 <div className="results">{stat.map((v,i)=><span key={i} style={{color:colors[i]}}>{['White','Black','Draws','Discarded'][i]} {v}</span>)}</div></section></div>
 <div className="charts"><Chart title="Candidate Prediction Error" lines={[loss]} offset={n-loss.length}/><Chart title="Candidate Weights · Δ" lines={initial.map((v,i)=>history.map(a=>a[i]-v))} offset={n-history.length}/></div>
 <div className="split filters"><span>History · Completed games</span>{[50,100,500,1000].map(v=><button key={v} aria-pressed={range===v} onClick={()=>filter(v)}>{v===1000?'All available':'Last '+v}</button>)}</div>
 </>
}
export function Manager({m,replace,busy,close}:{m:Model,replace:(m:Model)=>void,busy:boolean,close:()=>void}){
 const [note,msg]=useState(''),[config,set]=useState(m)
 const data=()=>JSON.stringify({architecture:'chess-6-8-1-v1',...m},null,2)
 function load(s:string){try{const a=parseModel(s);replace(a);set(a);msg('Model loaded')}catch{msg('Incompatible model')}}
 return <div className="manager"><p>6 → 8 → 1 · 8 trainable weights · {games(m)} games · Last update {m.trained?new Date(m.trained).toLocaleString('en-US'):'—'}</p>
 <p>Play uses the protected champion. Training adjusts a separate candidate. Baseline floor {m.guard.floor.toFixed(2)}% · Holdout floor {m.guard.holdoutFloor.toFixed(2)}%.</p>
 <Table m={m}/>
 <details><summary>Candidate and validation history</summary>
 <p>Candidate weights · {m.guard.candidate.map(v=>v.toFixed(4)).join(' · ')}</p>
 <p>Evaluation every 128 completed games and at the end of a training target. Inconclusive candidates keep learning. Strong evidence of a loss restores the champion. Protection applies to fixed one-ply tests and cannot guarantee performance on every position.</p>
 <table><thead><tr>{['Games','Original','Holdout','Champion','Result'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{m.guard.tests.map((t,i)=><tr key={i}><td>{t.games}</td><td>{t.baseline.toFixed(2)}%</td><td>{t.holdout.toFixed(2)}%</td><td>{t.head.toFixed(2)}%</td><td>{t.accepted?'Promoted':'Retained'}</td></tr>)}</tbody></table>
 </details>
 <details><summary>Advanced Settings</summary><div className="controls">
 {(['seed','rate','explore','maxMoves'] as const).map((k,i)=><label key={k}>{['Random Seed','Learning Rate','Exploration Rate','Max Moves (plies)'][i]}<input type="number" step="any" value={config[k]} onChange={e=>set({...config,[k]:e.target.valueAsNumber})}/></label>)}
 <button disabled={busy} onClick={()=>load(JSON.stringify({...m,seed:config.seed,rate:config.rate,explore:config.explore,maxMoves:config.maxMoves}))}>Apply</button></div></details>
 <div className="controls">
 <button onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data()],{type:'application/json'}));a.download='Chess-'+games(m)+'.json';a.click();msg('Export requested');setTimeout(()=>URL.revokeObjectURL(a.href),3000)}}>Export Model</button>
 <button disabled={busy} onClick={()=>document.getElementById('json')?.click()}>Import Model</button>
 <input hidden id="json" type="file" accept=".json" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(f)try{load(f.size<500000?await f.text():'')}catch{msg('Read error')}}}/>
 <button onClick={()=>{localStorage.setItem('saved-net',data());msg('Checkpoint saved')}}>Save Checkpoint</button>
 <button disabled={busy||!localStorage.getItem('saved-net')} onClick={()=>load(localStorage.getItem('saved-net')!)}>Restore Checkpoint</button>
 <button disabled={busy} onClick={()=>msg('reset')}>Reset Model</button></div>
 {note==='reset'?<div className="controls">Reset training history and weights?<button onClick={()=>{replace(fresh(m.seed));close()}}>Confirm</button><button onClick={()=>msg('')}>Cancel</button></div>:<small>{note}</small>}</div>
}
